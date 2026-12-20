---
title: "Qbile Backoffice — 권한 기반 기기 관리 시스템 구축"
summary: "차세대 기기 관리 Backoffice에서 권한별 접근 제어와 예외 처리 체계를 설계해 운영 안정성과 감사 효율을 높였습니다."
company: "주식회사 아치서울"
period: "2026.02 – 2026.05"
tags: ["Java 21", "Spring Boot 4.x", "JPA", "QueryDSL", "PostgreSQL", "Spring Security"]
featured: true
type: "flagship"
order: 3
name: "Qbile Backoffice"
icon: "shield-lock"
card:
  problem: "체계 없는 운영은 장애 원인 파악을 어렵게 하고, 검증 실패 기기가 서비스 중단을 부를 위험이 있었습니다."
  action: "권한별 접근 제어, Whitelist 예외 처리, 접근 이력 추적을 구현했습니다."
  result: "QR 운영 이력으로 장애 원인을 좁힐 수 있게 하고, Whitelist 예외 처리로 검증 실패 기기가 서비스 전체 중단으로 번지지 않게 했으며, 권한별 접근 제어를 적용했습니다."
# 대표 성과 지표 1개. 두 값이 TODO이거나 비어 있으면 화면에 표시되지 않습니다.
metric:
  value: "TODO" # 크게 강조할 숫자
  label: "TODO" # 숫자에 대한 설명
---

## 배경

Qbile 차세대 기기 관리를 위한 Backoffice를 새로 구축하는 프로젝트에 백엔드 파트장으로 참여했습니다.

## 문제

권한 관리와 QR 기기 운영이 체계 없이 이뤄지면 장애 원인 파악이 어렵고, 검증에 실패한 기기가 있으면 서비스 전체가 중단될 위험이 있었습니다.

## 담당 범위

관리자 인증/인가 시스템, QR Device·접근 이력 관리, Whitelist, QR Text 관리, 관리자·외부 사용자 계정 관리, 운영 이력·감사(Audit) 기능을 담당했습니다.

## 기술적 판단과 해결 방법

- **역할 기반 접근 제어.** Spring Security와 JWT로 관리자 인증/인가 시스템을 구축하고, ADMIN/CS/EXTERNAL 권한별로 접근 가능한 기능을 분리했습니다.
- **예외 처리로 서비스 연속성 확보.** 검증에 실패한 기기를 Whitelist로 예외 처리해, 개별 기기 문제가 서비스 전체 중단으로 번지지 않도록 했습니다.
- **운영 이력 추적.** QR 접근 로그를 기반으로 기기 상태와 QR 변경 이력을 추적하는 기능을 만들어 장애 발생 시 원인을 빠르게 좁힐 수 있게 했습니다.

## 결과와 배운 점

QR 운영 이력·감사 기능으로 장애 원인 분석 효율이 개선됐고, Whitelist로 검증 실패 상황에서도 서비스 연속성을 확보했습니다. 권한 기반 관리자 시스템 구축으로 운영 보안과 관리 체계도 함께 강화됐습니다.
