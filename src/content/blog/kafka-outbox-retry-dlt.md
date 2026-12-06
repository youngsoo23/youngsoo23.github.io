---
title: "Outbox, Retry, DLT로 결제 완료 이벤트가 유실되지 않게 하는 흐름 직접 구현해보기"
description: "결제 완료 이벤트가 DB 커밋에서 Kafka, Consumer, Retry, DLT까지 가는 흐름을 직접 구현하고, 각 단계가 막아주는 실패를 정리합니다."
date: 2026-12-06
tags: ["학습", "Kafka", "Outbox", "Spring Boot"]
draft: false
---

> 개인 학습 프로젝트(study-project)에서 직접 구현하며 정리한 내용입니다.

## 왜 공부했나

결제가 DB에 커밋된 뒤 Kafka 발행이 실패하면 어떻게 될까요? 결제는 이미 COMPLETE인데 메시지가 사라지면, 이 이벤트를 받아 문서를 만들어야 하는 Consumer는 그 사실을 영원히 알 수 없습니다. DB 트랜잭션과 Kafka 발행은 서로 다른 시스템이라 하나의 트랜잭션으로 묶을 수 없다는 점이 출발점이었습니다.

그래서 결제 완료 이벤트 하나가 `DB 트랜잭션 → Outbox → Kafka → Consumer → (실패 시) Retry → DLT`로 이어지는 흐름을 직접 만들고, 각 단계가 어떤 실패를 막아주는지 눈으로 확인해 보기로 했습니다.

## 핵심 개념

**Outbox.** Kafka에 보낼 이벤트를 결제와 같은 DB, 같은 트랜잭션에 먼저 저장합니다. 결제 저장이 성공하면 Outbox 행도 반드시 함께 커밋되고, 실패하면 둘 다 롤백됩니다. 실제 Kafka 발행은 트랜잭션이 끝난 뒤 별도로 처리합니다. Kafka가 잠깐 죽어 있어도 이벤트는 DB에 PENDING으로 남아 있습니다.

**Retry와 DLT.** Consumer가 메시지를 처리하다 계속 실패한다고 가정해 보겠습니다. 재시도만 하고 끝내면 오프셋이 넘어가지 않아 뒤에 있는 정상 메시지까지 모두 막힙니다(head-of-line blocking). 그렇다고 그냥 버리면 실패한 이벤트가 조용히 유실됩니다. DLT(Dead Letter Topic)는 정해진 횟수만큼 재시도해도 실패한 메시지만 별도 토픽으로 옮겨서, 원본 토픽은 계속 흘러가게 하고 실패한 메시지는 나중에 확인할 수 있게 보관합니다.

**멱등성.** Kafka는 기본적으로 최소 한 번 전달(at-least-once)이라 같은 메시지가 중복 전달될 수 있습니다. 그래서 Consumer는 같은 이벤트를 두 번 받아도 결과가 같아야 합니다.

## 직접 구현한 방식

전체 흐름은 다음과 같습니다.

```
POST /api/payments/{id}/complete
  → Payment(COMPLETE) + OutboxEvent(PENDING)  ← 같은 트랜잭션
  ↓ OutboxPublisher (@Scheduled, 1초 간격, 최대 50건씩)
  → Kafka "payment-completed" 발행 → OutboxEvent(PUBLISHED)
  ↓
DocumentConsumer
  → 성공: 문서 생성 (멱등)
  → 실패: 1초 간격으로 2번 더 재시도 (최초 포함 총 3회)
  ↓ 모두 실패
"payment-completed.DLT" 로 재발행
  ↓
DocumentDltConsumer → 로그 + 최근 DLT 이벤트 기록
```

구현하면서 기억에 남은 부분은 다음과 같습니다.

- **Outbox 저장.** `PaymentService.complete()` 안에서 결제 상태를 바꾸고 같은 트랜잭션으로 Outbox 이벤트를 기록합니다. 이 메서드가 끝난 시점에는 아직 Kafka에 발행되지 않은 상태입니다.
- **발행 실패 처리.** `OutboxPublisher`는 발행이 실패하면 상태를 PENDING으로 그대로 둡니다. 다음 스케줄에서 다시 시도하므로 이벤트가 유실되지 않습니다.
- **멱등성.** `DocumentService.createIfAbsent()`는 저장 전에 `existsByPaymentId`로 먼저 확인하고, `documents.payment_id` UNIQUE 제약으로 한 번 더 막습니다.
- **DLT 토픽 이름.** `DeadLetterPublishingRecoverer`의 기본 목적지 규칙은 `{원본 토픽}-dlt`입니다. 제가 원한 이름은 `payment-completed.DLT`여서 목적지를 직접 지정했습니다. 이 불일치를 모르면 DLT Consumer가 아무것도 받지 못해서 한참 헤맬 수 있는 부분입니다.
- **실패 재현.** Retry와 DLT를 직접 보려면 실패를 재현할 방법이 필요합니다. 결제에 강제 실패 플래그를 켜두면 `complete()` 시 이벤트의 `forceFailure`에 그대로 담겨 Kafka로 전달되고, Consumer는 이 값만 보고 예외를 던집니다. 그래서 Consumer가 결제 DB를 다시 조회할 필요가 없습니다.

정상 흐름과 "강제 실패 → Retry → DLT 도달" 흐름을 임베디드 Kafka 브로커로 확인하는 통합 테스트(`PaymentKafkaFlowTest`)도 작성했습니다.

## 놓쳤던 부분 / 한계

학습용으로 단순하게 만든 만큼, 코드를 다시 읽어 보니 비어 있는 부분이 분명합니다.

- **중복 발행 가능성.** Kafka 발행은 성공했는데 Outbox 상태를 PUBLISHED로 저장하는 데 실패하면, 다음 스케줄에서 같은 이벤트가 다시 발행됩니다. Outbox는 "유실을 막는" 대신 "중복을 허용"하는 방식이라, Consumer 쪽 멱등성이 선택이 아니라 필수라는 걸 확인했습니다.
- **다중 인스턴스.** 폴링 방식이라 `OutboxPublisher`가 여러 인스턴스로 떠 있으면 같은 PENDING 행을 동시에 가져갈 수 있습니다. 락이나 `SKIP LOCKED` 같은 장치는 구현하지 않았습니다.
- **DLT 이후 처리.** DLT Consumer는 로그를 남기고 메모리에 최근 이벤트를 기록하는 것까지만 합니다. 재시작하면 기록이 사라지고, 알림이나 재처리 경로는 없습니다. DLT는 "쌓아두는 곳"이 아니라 "누군가 보고 처리해야 하는 곳"인데 그 부분이 비어 있습니다.
- **발행 지연.** 1초 간격 폴링이라 이벤트가 커밋된 뒤 발행되기까지 최대 그 정도의 간격이 생깁니다.

## 다음에 해볼 것

- DLT 메시지를 확인하고 원본 토픽으로 재처리하는 경로 추가
- 여러 인스턴스에서 같은 Outbox 행이 중복 발행되지 않도록 하는 방법 적용
- 폴링 대신 CDC(변경 데이터 캡처) 방식으로 발행하는 구조 조사
