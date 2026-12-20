---
title: "Global MVP — Stripe·해외 보험사 API 연동, 2개월 내 런칭"
summary: "Stripe 결제와 Starr 보험사 API를 연동한 해외 신규 플랫폼을 MSA 대신 MVP로 빠르게 검증했습니다."
company: "오픈플랜주식회사"
period: "2025.05 – 2025.09"
tags: ["Java 21", "Spring Boot 3.3.x", "JPA", "RestClient", "Redis", "Docker", "Stripe API", "Starr API", "MySQL"]
featured: true
type: "flagship"
order: 2
name: "Global MVP"
icon: "world"
card:
  problem: "해외 시장 반응을 빠르게 검증해야 했고, 중복 결제와 데이터 불일치를 막아야 했습니다."
  action: "MSA 대신 MVP 구조를 택해 데이터 모델과 API 서버를 구축하고, idempotency key·Webhook 검증을 설계했습니다."
  result: "약 2개월 내 런칭하고, Slack 장애 알림 체계를 마련했습니다."
# 대표 성과 지표 1개. 두 값이 TODO이거나 비어 있으면 화면에 표시되지 않습니다.
metric:
  value: "TODO" # 크게 강조할 숫자
  label: "TODO" # 숫자에 대한 설명
---

## 배경

Stripe 결제와 Starr 보험사 API 연동을 중심으로 한 신규 해외(싱가포르) 여행자보험 플랫폼이었습니다.

## 문제

MSA 구조로 설계하는 방안도 검토했지만, 해외 시장 반응을 빠르게 검증해야 하는 상황이었습니다.

## 담당 범위

데이터 모델 설계와 Spring Boot 기반 API 서버 구축을 담당했습니다.

## 구조

<p class="gm-hint">← 좌우로 스크롤해서 전체 구조를 볼 수 있습니다 →</p>
<div class="gm-diagram" style="overflow-x:auto" tabindex="0" role="region" aria-label="Global MVP 구조도 (가로 스크롤)">
<svg class="gm-svg" viewBox="0 0 760 480" role="img" aria-label="Global MVP 구조도. 프론트엔드가 단일 Spring Boot API 서버에 결제를 요청하고 상태 확인 API를 폴링합니다. API 서버는 idempotency key로 Stripe PaymentIntent를 생성하고, Stripe Webhook만 결제 상태를 갱신합니다. 또한 Starr API로 견적, 심사, 증권 발급을 처리하고, Redis에 Cache-Aside로 국가·상품 조회를 캐싱하며, MySQL과 데이터를 주고받고, 장애는 Slack Webhook으로 알립니다. 관리자 백오피스에서 국가를 추가·수정하면 캐시를 무효화하고 다시 적재합니다.">
<style>
.gm-svg{display:block;width:100%;min-width:680px;height:auto;font-family:var(--body)}
.gm-box{fill:var(--bg);stroke:var(--ink);stroke-width:2}
.gm-shadow{fill:var(--ink)}
.gm-ext{fill:var(--bg);stroke:var(--ink);stroke-width:2;stroke-dasharray:6 4}
.gm-api{fill:var(--bg);stroke:var(--ink);stroke-width:2}
.gm-line{stroke:var(--ink);stroke-width:2;fill:none}
.gm-hook{stroke:var(--accent);stroke-width:2.5;fill:none}
.gm-t{fill:var(--ink);font-size:15px;font-weight:700;text-anchor:middle}
.gm-s{fill:var(--ink-soft);font-size:12px;text-anchor:middle}
.gm-sa{fill:var(--ink-soft);font-size:13.5px;text-anchor:middle}
.gm-n{fill:var(--ink);font-size:14px;text-anchor:middle;font-weight:600}
.gm-l{fill:var(--ink-soft);font-size:11.5px}
.gm-la{fill:var(--accent);font-size:11.5px;font-weight:700}
.gm-arrow{fill:var(--ink)}
.gm-arrow-a{fill:var(--accent)}
.gm-hint{display:none;margin:0 0 .5rem;font-size:.8rem;color:var(--ink-soft)}
.gm-diagram:focus-visible{outline:3px solid var(--accent);outline-offset:-3px}
@media (max-width:725px){.gm-hint{display:block}}
@property --gm-fade{syntax:'<length>';initial-value:36px;inherits:false}
@keyframes gm-fade{0%,96%{--gm-fade:36px}100%{--gm-fade:0px}}
@media (max-width:725px){@supports (animation-timeline:scroll(self inline)){
.gm-diagram{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - var(--gm-fade)),transparent);mask-image:linear-gradient(to right,#000 calc(100% - var(--gm-fade)),transparent);animation:gm-fade linear both;animation-timeline:scroll(self inline)}
}}
</style>
<defs>
<marker id="gm-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path class="gm-arrow" d="M0 0L10 5L0 10z"/></marker>
<marker id="gm-ah-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path class="gm-arrow-a" d="M0 0L10 5L0 10z"/></marker>
</defs>
<rect class="gm-shadow" x="294" y="24" width="180" height="440"/><rect class="gm-api" x="290" y="20" width="180" height="440"/>
<text class="gm-t" x="380" y="60">API 서버</text><text class="gm-sa" x="380" y="82">Spring Boot</text><text class="gm-sa" x="380" y="100">단일 MVP 구조 (MSA 아님)</text>
<text class="gm-n" x="380" y="218">결제 상태는</text><text class="gm-n" x="380" y="236">Webhook만 갱신하고</text><text class="gm-n" x="380" y="254">프론트는 조회만 합니다</text>
<rect class="gm-shadow" x="24" y="94" width="150" height="56"/><rect class="gm-box" x="20" y="90" width="150" height="56"/><text class="gm-t" x="95" y="115">프론트엔드</text><text class="gm-s" x="95" y="133">사용자</text>
<rect class="gm-shadow" x="24" y="304" width="150" height="56"/><rect class="gm-box" x="20" y="300" width="150" height="56"/><text class="gm-t" x="95" y="325">관리자 백오피스</text><text class="gm-s" x="95" y="343">국가 추가·수정</text>
<rect class="gm-ext" x="590" y="30" width="150" height="80"/><text class="gm-t" x="665" y="67">Stripe</text><text class="gm-s" x="665" y="85">외부 결제</text>
<rect class="gm-ext" x="590" y="140" width="150" height="56"/><text class="gm-t" x="665" y="165">Starr API</text><text class="gm-s" x="665" y="183">해외 보험사</text>
<rect class="gm-shadow" x="594" y="234" width="150" height="56"/><rect class="gm-box" x="590" y="230" width="150" height="56"/><text class="gm-t" x="665" y="255">Redis</text><text class="gm-s" x="665" y="273">캐시</text>
<rect class="gm-shadow" x="594" y="314" width="150" height="56"/><rect class="gm-box" x="590" y="310" width="150" height="56"/><text class="gm-t" x="665" y="335">MySQL</text><text class="gm-s" x="665" y="353">DB</text>
<rect class="gm-ext" x="590" y="390" width="150" height="56"/><text class="gm-t" x="665" y="415">Slack</text><text class="gm-s" x="665" y="433">운영팀 알림</text>
<path class="gm-line" d="M170 118H288" marker-end="url(#gm-ah)"/>
<text class="gm-l" x="230" y="94" text-anchor="middle">결제 요청 ·</text><text class="gm-l" x="230" y="106" text-anchor="middle">상태 확인 폴링</text>
<path class="gm-line" d="M170 328H288" marker-end="url(#gm-ah)"/>
<text class="gm-l" x="230" y="304" text-anchor="middle">국가 추가·수정</text><text class="gm-l" x="230" y="316" text-anchor="middle">→ 캐시 무효화</text>
<path class="gm-line" d="M472 52H588" marker-end="url(#gm-ah)"/>
<text class="gm-l" x="530" y="22" text-anchor="middle">결제 요청</text><text class="gm-l" x="530" y="35" text-anchor="middle">(idempotency key)</text>
<path class="gm-hook" d="M588 96H472" marker-end="url(#gm-ah-a)"/>
<text class="gm-la" x="530" y="72" text-anchor="middle">Webhook</text><text class="gm-la" x="530" y="84" text-anchor="middle">결제 상태 갱신</text>
<path class="gm-line" d="M472 176H588" marker-end="url(#gm-ah)"/>
<text class="gm-l" x="530" y="152" text-anchor="middle">견적 → 심사</text><text class="gm-l" x="530" y="164" text-anchor="middle">→ 증권 발급</text>
<path class="gm-line" d="M472 268H588" marker-start="url(#gm-ah)" marker-end="url(#gm-ah)"/>
<text class="gm-l" x="530" y="236" text-anchor="middle">Cache-Aside</text><text class="gm-l" x="530" y="249" text-anchor="middle">국가·상품 조회</text>
<path class="gm-line" d="M472 338H588" marker-start="url(#gm-ah)" marker-end="url(#gm-ah)"/>
<path class="gm-line" d="M472 418H588" marker-end="url(#gm-ah)"/>
<text class="gm-l" x="530" y="388" text-anchor="middle">장애 알림</text><text class="gm-l" x="530" y="401" text-anchor="middle">(Slack Webhook)</text>
<text class="gm-l" x="20" y="452">점선 박스 = 외부 시스템</text>
</svg>
</div>

MSA 대신 단일 Spring Boot API 서버로 구성했습니다. 결제 상태는 Stripe Webhook만 갱신하고, 프론트는 결제 후 몇 초 뒤 상태 확인 API를 조회합니다. 국가·상품 조회는 Redis Cache-Aside로 처리하며, 관리자가 백오피스에서 국가를 추가·수정하면 캐시를 지우고 다시 적재합니다. 설계 과정은 하단의 관련 글에 정리했습니다.

## 기술적 판단과 해결 방법

- **MVP 우선.** MSA 대신 MVP 구조를 선택해 약 2개월 내 개발·런칭을 완료했습니다.
- **Idempotency key 기반 요청 제어.** Stripe PaymentIntent와 Starr API(견적 → 심사 → 증권 발급) 통합 과정에서 idempotency key와 Webhook 비동기 검증 로직을 직접 설계해 중복 결제와 데이터 불일치를 방지했습니다.
- **Redis Cache-Aside.** 국가·상품 조회 API의 DB 반복 호출을 캐싱으로 없앴습니다.

## 결과와 배운 점

동일 조건 기준 응답 지연을 약 30% 개선했고, Slack Webhook 기반 장애 알림 체계로 운영팀이 문제 발생 직후 대응할 수 있게 되었습니다. 빠른 검증이 필요한 상황에서는 이상적인 아키텍처보다 실용적인 선택이 더 중요하다는 걸 경험했습니다.
