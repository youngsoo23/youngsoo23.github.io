---
title: "Spring @Transactional 정리: Proxy, self-invocation, 전파(REQUIRED/REQUIRES_NEW), 롤백 규칙"
description: "@Transactional이 Proxy로 동작하는 방식과 self-invocation, REQUIRED와 REQUIRES_NEW, rollback-only, 기본 롤백 규칙을 학습 노트를 바탕으로 정리합니다."
date: 2026-12-06
tags: ["학습", "Spring", "Transaction"]
draft: false
---

> 개인 학습 노트(study-project)를 바탕으로 정리한 내용입니다. 이 글의 동작은 노트와 예시 코드를 기준으로 정리한 것이고, 직접 재현해 확인하지는 못했습니다.

## 왜 공부했나

트랜잭션을 직접 다루면 같은 코드가 계속 반복됩니다.

```java
Connection conn = dataSource.getConnection();

try {
    conn.setAutoCommit(false);
    // 비즈니스 로직
    conn.commit();
} catch (Exception e) {
    conn.rollback();
    throw e;
} finally {
    conn.close();
}
```

Spring에서는 `@Transactional` 한 줄로 이 공통 기능(시작, 커밋, 롤백, 종료)을 대신합니다. 편한 만큼 "어떻게 동작하는지"를 모르면 의도와 다르게 동작할 때 원인을 찾기 어려워서, 동작 원리부터 전파와 롤백 규칙까지 순서대로 정리했습니다.

## Proxy 기반으로 동작한다

`@Transactional`이 붙은 메서드를 호출하면 Proxy가 비즈니스 로직 앞뒤에서 트랜잭션을 처리합니다.

```text
Controller → OrderService Proxy → 트랜잭션 시작
          → 실제 OrderService.pay()
          → 성공 commit / 실패 rollback
```

Controller가 주입받은 `OrderService`는 원본 객체가 아니라 런타임에 만들어진 Proxy일 수 있습니다. 중요한 건 Proxy가 호출 시점에 만들어지는 게 아니라, 애플리케이션이 시작될 때 AOP 대상 Bean에 대해 미리 준비된다는 점입니다.

### self-invocation은 양방향으로 본다

같은 클래스 안에서 메서드를 호출하면 Proxy를 거치지 않습니다. 이 사실이 두 방향으로 다르게 나타납니다.

```java
// 1) 내부 호출된 메서드의 @Transactional은 적용되지 않을 수 있다
public void order() { pay(); }

@Transactional
public void pay() { }
```

```java
// 2) 바깥 메서드에 트랜잭션이 있으면, 안쪽 호출도 같은 트랜잭션 안에서 실행된다
@Transactional
public void order() { pay(); }

public void pay() { }
```

1번은 `pay()` 호출이 Proxy를 다시 통과하지 않아서 생기는 문제이고, 2번은 `order()`가 외부에서 Proxy를 통해 호출되어 이미 트랜잭션이 열려 있기 때문에 `pay()`의 DB 작업도 같은 트랜잭션에 들어갑니다. 비동기 글에서 정리한 `@Async`의 self-invocation 함정과 같은 원리입니다.

## 전파: REQUIRED

기본 전파 옵션은 `Propagation.REQUIRED`입니다. 기존 트랜잭션이 있으면 **참여**하고, 없으면 새로 만듭니다.

```text
order() ───────┐
               ├── Transaction A
pay() ─────────┘
```

그래서 `pay()`에서 실패하면 같은 트랜잭션 전체가 롤백될 수 있습니다.

study-project의 Kafka Outbox 예제가 이 구조입니다. 결제를 완료로 바꾸는 `PaymentService.complete()`가 열어 둔 트랜잭션 안에서 Outbox 이벤트를 저장하기 때문에, 둘은 함께 커밋되거나 함께 롤백됩니다. 이벤트를 저장하는 `OutboxEventRecorderImpl`에는 `@Transactional`을 따로 달지 않았고 호출한 쪽의 트랜잭션 안에서 실행됩니다. 자세한 흐름은 [Kafka Outbox 글](/posts/kafka-outbox-retry-dlt/)에 정리했습니다.

## rollback-only와 UnexpectedRollbackException

REQUIRED에서 가장 헷갈렸던 부분입니다.

```java
@Transactional
public void order() {
    try {
        paymentService.pay();       // 내부에서 RuntimeException
    } catch (RuntimeException e) {
        // 예외를 잡음
    }
}
```

```text
Transaction A
→ pay() 실패 → rollback-only = true
→ order()가 정상 종료하며 commit 시도
→ rollback-only 확인 → rollback
→ UnexpectedRollbackException 발생 가능
```

예외를 바깥에서 `catch`했으니 정상 흐름이라고 생각하기 쉽지만, **예외를 catch했다고 이미 설정된 rollback-only가 사라지지 않습니다.** 같은 트랜잭션에 참여한 안쪽 메서드가 실패한 순간 트랜잭션 전체가 롤백 대상으로 표시되기 때문입니다.

## REQUIRES_NEW

```java
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void pay() { }
```

기존 트랜잭션을 **잠시 중단**하고 새 트랜잭션을 만듭니다.

```text
A 실행 → A 중단 → B 새로 생성 → B 종료 → A 재개
```

두 트랜잭션은 서로 독립입니다. 안쪽(B)이 롤백돼도 바깥(A)은 계속 진행해서 커밋할 수 있습니다. 반대로 B가 먼저 커밋된 뒤 A가 롤백되더라도 이미 커밋된 B는 남을 수 있습니다.

그래서 실패 이력, 감사 로그, 재처리 기록처럼 **메인 작업과 커밋/롤백 운명을 분리**해야 할 때 씁니다. 다만 비용이 있습니다. A와 B는 서로 다른 DB Connection을 쓰기 때문에 추가 커넥션이 필요하고, 남발하면 커넥션 풀에 부담이 갑니다.

| 구분 | REQUIRED | REQUIRES_NEW |
|---|---|---|
| 기존 트랜잭션 있음 | 참여 | 중단 후 새로 생성 |
| 롤백 영향 | 함께 롤백 | 서로 독립 |
| 커넥션 | 1개 | 추가 필요 |

## 트랜잭션과 예외: 롤백 규칙

Spring의 기본 롤백 규칙은 예외의 종류에 따라 갈립니다.

```text
RuntimeException  → rollback
Error             → rollback
Checked Exception → 기본 rollback 대상 아님
```

```java
@Transactional
public void pay() throws IOException {
    paymentRepository.save(...);
    throw new IOException();   // 기본 설정에서는 롤백되지 않을 수 있음
}
```

Checked Exception을 던져도 기본 설정에서는 롤백되지 않을 수 있다는 점이 특히 놓치기 쉬웠습니다. 규칙은 옵션으로 바꿀 수 있습니다.

```java
// Checked도 롤백
@Transactional(rollbackFor = IOException.class)
public void pay() throws IOException { ... }

// RuntimeException이지만 롤백에서 제외
@Transactional(noRollbackFor = IllegalArgumentException.class)
public void pay() { ... }
```

## 놓쳤던 부분 / 한계

- **직접 재현하지 못했습니다.** 이 글은 학습 노트를 정리한 것이고, 프로젝트에는 `REQUIRES_NEW`, rollback-only, `rollbackFor`를 재현하는 코드나 테스트가 없습니다. 동작은 노트의 설명을 기준으로 적었고 직접 확인하지는 못했습니다.
- **커넥션 부담은 개념으로만.** `REQUIRES_NEW`가 커넥션을 추가로 쓴다는 점은 정리만 했고, 실제로 풀에 얼마나 부담이 되는지는 측정하지 않았습니다.
- **`readOnly`는 다루지 못했습니다.** study-project의 서비스 대부분은 클래스에 `@Transactional(readOnly = true)`를 두고 쓰기 메서드에만 `@Transactional`을 다는 구조인데, `readOnly`가 어떤 의미인지는 노트에 정리해 두지 않아 이 글에서도 다루지 않았습니다.
- **비동기와 트랜잭션.** 비동기 작업은 호출한 스레드의 트랜잭션을 물려받지 않는다는 점은 [비동기 글](/posts/java-async-spring-async-composition/)의 한계로만 적었고, 여기서 깊이 다루지는 않았습니다.

## 다음에 해볼 것

- `UnexpectedRollbackException`과 `REQUIRES_NEW`의 독립 커밋을 재현하는 테스트 작성하기
- `readOnly = true`의 의미와 효과 정리하기
- 비동기 작업 안에서 트랜잭션이 필요한 경우 다루기
