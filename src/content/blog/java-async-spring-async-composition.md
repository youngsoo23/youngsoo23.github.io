---
title: "@Async 프록시 함정과 CompletableFuture 조합·예외·타임아웃 정리"
description: "@Async가 같은 클래스 안에서는 동작하지 않는 이유와, thenCompose, 예외 처리, 타임아웃에서 헷갈렸던 부분을 직접 만든 예제로 정리합니다."
date: 2026-12-06
tags: ["학습", "Java", "Concurrency", "Spring Boot"]
draft: false
---

> 개인 학습 프로젝트(study-project)에서 직접 구현하며 정리한 내용입니다. 병렬 실행과 스레드 풀, 가상 스레드는 [1편](/posts/java-async-parallel-virtual-thread/)에서 다뤘습니다.

## 왜 공부했나

1편에서 `CompletableFuture`로 병렬 실행을 만들었지만, 실제로 쓰려면 결과를 이어붙이고, 실패를 처리하고, 오래 걸리면 포기하는 부분이 필요합니다. 여기에 Spring에서는 `@Async`라는 또 다른 방법이 있습니다. 둘이 같은 말처럼 쓰이지만 동작 방식이 달라서, 응답에 실행 스레드 이름(`threadName`)을 담아 차이를 직접 확인할 수 있는 예제를 만들었습니다.

## 직접 구현한 방식

| 주제 | 구현 | 확인하려던 것 |
|---|---|---|
| `@Async` | 다른 빈이 호출 vs 같은 클래스 내부 호출 | 실행 스레드의 차이 |
| 조합 | `thenApply` / `thenCompose` / `thenCombine` | 세 메서드의 차이 |
| 예외 처리 | `exceptionally` / `handle` / `join` | 예외가 어디로 가는지 |
| 타임아웃 | `orTimeout` / `completeOnTimeout` | 실패와 대체값의 차이 |

느린 외부 호출은 1편과 같이 `Thread.sleep`으로 흉내 냈고, 스레드 풀도 같은 `ThreadPoolTaskExecutor`(core 4, max 8, queue 100)를 썼습니다.

## 헷갈렸던 부분

### `@Async`는 AOP 프록시로 동작한다

- **다른 빈**이 호출해야 프록시를 거쳐 별도 스레드에서 실행됩니다.
- 같은 클래스 안에서 `this`로 호출하면(self-invocation) 프록시를 거치지 않아 그냥 동기 메서드가 됩니다.
- `@EnableAsync`가 없으면 `@Async`는 에러 없이 조용히 무시됩니다.
- 반환 타입이 `void`면 결과도 예외도 호출자가 알 수 없습니다.
- executor 이름을 지정하지 않으면 Spring Boot 기본 executor(`applicationTaskExecutor`)가 쓰입니다.

두 호출의 `threadName`을 응답에 같이 담으니 차이가 한눈에 보였습니다. 프록시 호출은 `example-async-N`, self-invocation은 요청 스레드로 나옵니다. 에러도 없이 그냥 동기로 도는 점이 가장 위험하다고 느꼈습니다.

### `thenApply`와 `thenCompose`

`thenApply`는 결과를 값으로 변환하는 `map`, `thenCompose`는 future를 이어붙여 평탄화하는 `flatMap`에 해당합니다.

`thenApply`에 future를 반환하는 함수를 넣으면 `CompletableFuture<CompletableFuture<String>>`가 되어 `join()`을 두 번 해야 합니다. 이 경우에 `thenCompose`를 씁니다.

`thenCombine`은 독립적인 두 작업을 먼저 각각 띄워두면 병렬로 진행되고, 둘 다 끝나면 결과를 합칩니다. 두 작업을 띄우는 순서가 중요해서, 하나가 끝난 뒤에 다음을 띄우면 병렬이 되지 않습니다.

### 예외는 future 안에 담긴다

비동기 작업 안에서 던진 예외는 호출한 스레드의 try-catch로 잡히지 않습니다.

- `exceptionally`: 실패했을 때만 호출되어 대체값을 만듭니다.
- `handle`: 성공과 실패 모두 호출되어 `(결과, 예외)`를 함께 받습니다.
- `join`: 원래 예외를 `CompletionException`으로 감싸 던지고, 원인은 `getCause()`로 꺼냅니다.

### 타임아웃은 작업을 취소하지 않는다

`orTimeout`은 제한 시간을 넘기면 `TimeoutException`으로 실패하고, `completeOnTimeout`은 지정한 기본값으로 성공합니다. 둘 다 결과를 더 기다리지 않을 뿐이고, 원래 작업 스레드는 계속 돌아갑니다.

## 놓쳤던 부분 / 한계

- **I/O를 흉내 낸 예제.** `Thread.sleep`으로 만든 가짜 지연이라, 실제 외부 호출의 실패와 지연 패턴은 다루지 못했습니다.
- **트랜잭션.** 비동기 작업은 호출한 스레드의 트랜잭션을 물려받지 않습니다. DB를 쓰는 작업을 `@Async`로 옮기는 경우는 의도적으로 다루지 않았습니다.
- **실전 요구사항.** 재시도, 취소, 백프레셔 같은 부분은 빠져 있습니다. 실패 처리도 예제 수준이고, 타임아웃이 지난 작업을 실제로 멈추는 방법은 다루지 않았습니다.

## 다음에 해볼 것

- 비동기 작업 안에서 트랜잭션이 필요한 경우 다루기
- 타임아웃 이후 남은 작업을 취소하거나 정리하는 방법 알아보기
- `@Async`의 `void` 반환에서 발생한 예외를 처리하는 방법 알아보기
