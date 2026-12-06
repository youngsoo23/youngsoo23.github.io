---
title: "CompletableFuture 병렬 처리와 스레드 풀: supplyAsync 함정, commonPool, 가상 스레드"
description: "Thread.sleep으로 느린 외부 호출을 흉내 내 순차, 병렬, 가상 스레드의 실행 스레드와 소요 시간을 비교하며 헷갈렸던 부분을 정리합니다."
date: 2026-12-06
tags: ["학습", "Java", "Concurrency", "Spring Boot"]
draft: false
---

> 개인 학습 프로젝트(study-project)에서 직접 구현하며 정리한 내용입니다. `@Async`와 `CompletableFuture`의 조합, 예외, 타임아웃은 [2편](/posts/java-async-spring-async-composition/)에서 이어집니다.

## 왜 공부했나

느린 외부 호출이 여러 개 있을 때 어떻게 동시에 처리하는지 익히고 싶었습니다. 개념만 읽으면 `supplyAsync`와 가상 스레드가 전부 "비동기로 실행한다"로 뭉뚱그려져서, 실제로 어느 스레드에서 얼마나 걸리는지 눈으로 확인할 수 있는 예제를 만들었습니다.

- DB 대신 `Thread.sleep`으로 느린 외부 호출을 흉내 냈습니다. JPA의 `EntityManager`와 트랜잭션은 스레드에 묶여(ThreadLocal) 있어서, 비동기 자체를 익히는 단계에서는 repository를 끌어들이지 않는 편이 안전하다고 판단했습니다.
- 모든 응답에 **어느 스레드에서 실행됐는지(`threadName`)** 와 **총 소요 시간(`totalElapsedMs`)** 을 담아서, 순차 실행과 비교하면 차이가 바로 보이게 했습니다.

## 직접 구현한 방식

| 주제 | 구현 | 확인하려던 것 |
|---|---|---|
| 순차 (기준) | 요청 스레드에서 하나씩 실행 | 총 시간 ≈ 작업 시간의 합 |
| 병렬 | `supplyAsync` + `allOf` | 총 시간 ≈ 가장 느린 작업 하나 |
| 가상 스레드 | `Executors.newVirtualThreadPerTaskExecutor()` | 풀 크기 제한 없이 동시에 대기하는지 |

병렬 실행용 스레드 풀은 `ThreadPoolTaskExecutor`로 직접 만들었습니다(core 4, max 8, queue 100, 스레드 이름 접두사 `example-async-`).

## 헷갈렸던 부분

### `supplyAsync`는 호출하는 순간 시작된다

병렬 실행을 만들 때 가장 쉽게 하는 실수입니다.

```java
// 병렬: 전부 띄운 뒤에 기다린다
List<CompletableFuture<TaskResult>> futures = ...map(i -> CompletableFuture.supplyAsync(...)).toList();
futures.stream().map(CompletableFuture::join).toList();

// 순차: 하나 띄우고 바로 기다리므로 결국 직렬 실행
...map(i -> CompletableFuture.supplyAsync(...).join()).toList();
```

두 코드는 거의 같아 보이지만, 아래는 하나를 띄우자마자 `join()`으로 기다리기 때문에 결과적으로 순차 실행이 됩니다. 먼저 리스트로 모아서 모두 띄운 뒤 기다려야 합니다.

또 `allOf`는 `CompletableFuture<Void>`라서 결과값을 주지 않습니다. 완료 대기용으로만 쓰고, 값은 각 future에서 꺼내야 합니다.

### executor를 넘기지 않으면 `ForkJoinPool.commonPool()`

`supplyAsync`에 executor를 지정하지 않으면 commonPool을 씁니다. 이 풀은 `CPU 코어 수 - 1` 크기라서 blocking I/O 작업을 올리면 애플리케이션 전체가 함께 느려질 수 있습니다. 그래서 예제는 전용 풀(`exampleTaskExecutor`)을 만들어 넘겼습니다.

### 가상 스레드는 풀 크기에 막히지 않는다

작업마다 가상 스레드를 하나씩 만들기 때문에 풀 크기에 막히지 않고, blocking 대기가 많은 작업에 잘 맞습니다. 다만 CPU를 계속 쓰는 작업에는 이점이 없다고 알고 있습니다.

작업 하나가 실패하는 경우도 신경 썼습니다. 그냥 `join()`하면 `CompletionException`이 던져져서 다른 작업의 결과까지 통째로 버려집니다. 그래서 작업마다 `exceptionally`로 감싸 실패도 결과의 하나(`"실패: ..."`)로 남기게 했습니다.

### `InterruptedException`을 삼키지 않기

`Thread.sleep`을 감싼 곳에서 `catch`에 아무것도 하지 않으면 상위 코드가 중단 요청을 알 수 없습니다. `Thread.currentThread().interrupt()`로 상태를 복구하도록 했습니다.

## 놓쳤던 부분 / 한계

- **풀 크기에 대한 오해.** 처음 정리한 문서에는 "풀 크기(max 8)를 넘기면 뒤쪽 작업이 큐에서 대기한다"고 적어뒀습니다. 그런데 코드를 다시 보니 설정은 core 4, max 8, queue 100입니다. `ThreadPoolExecutor`는 큐가 가득 찬 뒤에야 core를 넘겨 스레드를 늘리기 때문에, queue가 100이면 작업 20개 정도는 큐에 다 들어가서 실제 동시 실행 수는 max인 8이 아니라 core인 4에 가까울 가능성이 큽니다. 문서의 설명이 부정확했던 셈이고, 직접 측정해서 확인하지는 못했습니다.
- **I/O를 흉내 낸 예제.** `Thread.sleep`으로 만든 가짜 지연이라, 실제 네트워크 호출에서의 동작과 성능은 확인하지 못했습니다.
- **가상 스레드와 CPU 작업.** "CPU 집약 작업에는 이점이 없다"는 건 개념으로만 정리했고, 직접 비교해 보지는 않았습니다.
- **트랜잭션.** 비동기 작업은 호출한 스레드의 트랜잭션을 물려받지 않습니다. DB를 쓰는 작업을 비동기로 옮기는 경우는 의도적으로 다루지 않았습니다.

## 다음에 해볼 것

- 풀 크기(core, max, queue) 설정을 바꿔가며 동시 실행 수가 어떻게 달라지는지 측정하기
- `Thread.sleep`을 실제 HTTP 호출로 바꿔서 비교하기
- 가상 스레드와 CPU 집약 작업을 직접 비교하기
