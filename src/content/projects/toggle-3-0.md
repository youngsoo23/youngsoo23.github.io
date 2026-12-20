---
title: "Toggle 3.0 — 레거시 PHP를 Spring Boot로 전면 리빌드"
summary: "외주 PHP 기반 레거시 보험 플랫폼을 Spring Boot로 전면 재구축하고, 결제·인증·알림을 공통 인프라로 분리해 운영을 시스템화했습니다."
company: "오픈플랜주식회사"
period: "2022.11 – 2025.06"
tags: ["Java", "Spring Boot 3.3.x", "JPA", "QueryDSL", "Liquibase", "Redis", "Docker", "Jenkins", "MySQL", "Thymeleaf"]
featured: true
type: "flagship"
order: 1
name: "Toggle 3.0"
icon: "refresh"
card:
  problem: "레거시 PHP로 신규 기능 개발이 어려웠고, 운영 작업을 하루 10~20건씩 개발자가 수작업으로 처리했습니다."
  action: "Spring Boot로 전면 재구축하며 운영 백오피스를 단독 설계하고, 결제·인증·알림을 별도 서비스로 분리했습니다."
  result: "운영 수작업을 없애고, 외부 연동의 장애·비용 리스크를 격리했습니다."
# 대표 성과 지표 1개. 두 값이 TODO이거나 비어 있으면 화면에 표시되지 않습니다.
metric:
  value: "TODO" # 크게 강조할 숫자
  label: "TODO" # 숫자에 대한 설명
---

## 배경

외주 PHP 기반으로 만들어진 레거시 보험 플랫폼(토글 1.0)은 신규 기능 개발조차 어려운 상태였고, 운영도 개발자 의존적이었습니다.

## 문제

상품·계약·고객 정보를 바꾸는 단순 운영 작업까지 하루 평균 **10~20건**씩 개발자가 수작업으로 처리하고 있었습니다.

## 담당 범위

사용자 서비스·운영 백오피스·파트너 백오피스를 포함한 플랫폼 전반의 구조 설계와 개발을 담당했고, 그중 운영 백오피스는 단독으로 설계·구현했습니다.

## 구조

<p class="tg-hint">← 좌우로 스크롤해서 전체 구조를 볼 수 있습니다 →</p>
<div class="tg-diagram" style="overflow-x:auto" tabindex="0" role="region" aria-label="Toggle 3.0 구조도 (가로 스크롤)">
<svg class="tg-svg" viewBox="0 0 760 464" role="img" aria-label="Toggle 3.0 구조도. 사용자 서비스, 운영 백오피스, 파트너 백오피스 세 앱이 공통 인프라 영역(Payment, Internal, Notification 서비스)을 함께 사용하며, 서비스 간 호출은 모두 동기 REST입니다. 세 앱 모두 결제·실명인증·알림을 공통으로 필요로 했습니다. 세 서비스는 각각 독립 배포되고 DB 스키마가 분리되어 있습니다. PortOne Webhook만 Payment의 결제 상태를 변경하고, Internal은 실명인증 기관을 호출합니다.">
<style>
.tg-svg{display:block;width:100%;min-width:680px;height:auto;font-family:var(--body)}
.tg-box{fill:var(--bg);stroke:var(--ink);stroke-width:2}
.tg-shadow{fill:var(--ink)}
.tg-ext{fill:var(--bg);stroke:var(--ink);stroke-width:2;stroke-dasharray:6 4}
.tg-line{stroke:var(--ink);stroke-width:2;fill:none}
.tg-hook{stroke:var(--accent);stroke-width:2.5;fill:none}
.tg-group{fill:none;stroke:var(--muted);stroke-width:1.5;stroke-dasharray:6 4}
.tg-bar{fill:var(--bg);stroke:var(--ink);stroke-width:2}
.tg-t{fill:var(--ink);font-size:15px;font-weight:700;text-anchor:middle}
.tg-s{fill:var(--ink-soft);font-size:12px;text-anchor:middle}
.tg-n{fill:var(--ink);font-size:12.5px;text-anchor:middle;font-weight:600}
.tg-l{fill:var(--ink-soft);font-size:12px}
.tg-la{fill:var(--accent);font-size:12px;font-weight:700}
.tg-arrow{fill:var(--ink)}
.tg-arrow-a{fill:var(--accent)}
.tg-hint{display:none;margin:0 0 .5rem;font-size:.8rem;color:var(--ink-soft)}
.tg-diagram:focus-visible{outline:3px solid var(--accent);outline-offset:-3px}
@media (max-width:725px){.tg-hint{display:block}}
@property --tg-fade{syntax:'<length>';initial-value:36px;inherits:false}
@keyframes tg-fade{0%,96%{--tg-fade:36px}100%{--tg-fade:0px}}
@media (max-width:725px){@supports (animation-timeline:scroll(self inline)){
.tg-diagram{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - var(--tg-fade)),transparent);mask-image:linear-gradient(to right,#000 calc(100% - var(--tg-fade)),transparent);animation:tg-fade linear both;animation-timeline:scroll(self inline)}
}}
</style>
<defs>
<marker id="tg-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path class="tg-arrow" d="M0 0L10 5L0 10z"/></marker>
<marker id="tg-ah-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path class="tg-arrow-a" d="M0 0L10 5L0 10z"/></marker>
</defs>
<rect class="tg-shadow" x="24" y="24" width="200" height="56"/><rect class="tg-box" x="20" y="20" width="200" height="56"/>
<text class="tg-t" x="120" y="44">사용자 서비스</text><text class="tg-s" x="120" y="63">B2C</text>
<rect class="tg-shadow" x="284" y="24" width="200" height="56"/><rect class="tg-box" x="280" y="20" width="200" height="56"/>
<text class="tg-t" x="380" y="44">운영 백오피스</text><text class="tg-s" x="380" y="63">단독 설계·구현</text>
<rect class="tg-shadow" x="544" y="24" width="200" height="56"/><rect class="tg-box" x="540" y="20" width="200" height="56"/>
<text class="tg-t" x="640" y="44">파트너 백오피스</text>
<path class="tg-line" d="M120 76V116M380 76V116M640 76V116"/>
<rect class="tg-bar" x="20" y="116" width="720" height="34"/>
<text class="tg-n" x="380" y="138">동기 REST 호출 · 서비스 디스커버리 없음 · Circuit Breaker 없음</text>
<path class="tg-line" d="M380 150V178" marker-end="url(#tg-ah)"/>
<g transform="translate(0 14)">
<rect class="tg-group" x="6" y="166" width="748" height="160"/>
<rect class="tg-shadow" x="24" y="198" width="200" height="76"/><rect class="tg-box" x="20" y="194" width="200" height="76"/>
<text class="tg-t" x="120" y="224">Payment</text><text class="tg-s" x="120" y="246">결제·취소</text>
<rect class="tg-shadow" x="284" y="198" width="200" height="76"/><rect class="tg-box" x="280" y="194" width="200" height="76"/>
<text class="tg-t" x="380" y="224">Internal</text><text class="tg-s" x="380" y="246">실명인증·청구</text>
<rect class="tg-shadow" x="544" y="198" width="200" height="76"/><rect class="tg-box" x="540" y="194" width="200" height="76"/>
<text class="tg-t" x="640" y="224">Notification</text><text class="tg-s" x="640" y="246">알림</text>
<text class="tg-l" x="744" y="314" text-anchor="end">공통 인프라 · 서비스별 독립 배포 · DB 스키마 분리</text>
<rect class="tg-ext" x="20" y="374" width="200" height="52"/>
<text class="tg-t" x="120" y="398">PortOne</text><text class="tg-s" x="120" y="416">외부 결제 대행</text>
<rect class="tg-ext" x="280" y="374" width="200" height="52"/>
<text class="tg-t" x="380" y="398">실명인증 기관</text><text class="tg-s" x="380" y="416">외부 기관</text>
<path class="tg-hook" d="M120 374V272" marker-end="url(#tg-ah-a)"/>
<text class="tg-la" x="132" y="350">Webhook만 결제 상태를 변경</text>
<path class="tg-line" d="M380 272V372" marker-end="url(#tg-ah)"/>
<text class="tg-l" x="392" y="350">실명인증 호출</text>
</g>
</svg>
</div>

사용자 서비스와 두 백오피스는 결제·실명인증·알림을 공통으로 필요로 했고, 이를 세 서비스로 분리해 독립 배포했습니다. 서비스 간 호출은 동기 REST만 사용해서 Payment에 장애가 나면 가입 처리도 영향을 받는 구조였고, 이 한계를 알고 선택했습니다. 선택 과정은 하단의 관련 글에 정리했습니다.

## 기술적 판단과 해결 방법

- **공통 인프라 분리.** 결제(Payment)·인증(Internal)·알림(Notification) 기능을 별도 서비스로 분리해, 외부 기관 연동의 장애·비용 리스크가 전체로 번지지 않도록 격리했습니다.
- **결제 상태 비동기 동기화.** PortOne Webhook 수신 시점에 결제 상태를 반영해, 사용자 서비스와 백오피스 양쪽에서 결제 도메인을 일관되게 유지했습니다.
- **ORM 일관화.** JPA + QueryDSL로 쿼리 구조를 통일하고, Liquibase로 스키마 변경 이력을 관리해 유지보수 비용을 낮췄습니다.

## 결과와 배운 점

백오피스 구축으로 하루 10~20건의 운영 수작업이 사라졌고, 실명인증 호출 비용은 약 40%, 반복 CS 인입은 약 50% 감소했습니다. 외부 연동을 별도 서비스로 분리해 장애·비용 리스크가 전체로 번지지 않도록 설계했고, 서비스 간 호출이 동기 REST라 완전한 장애 격리는 하지 못한다는 한계를 알고 선택한 프로젝트였습니다.
