# FIT

> **Shop by your fit.**
> 내가 가장 잘 맞는 옷을 기준으로 새로운 옷을 비교해주는 개인 맞춤형 패션 서비스

---

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**바로가기**: [Wiki](https://github.com/ParkJongHwan517/donga_oss/wiki) · [Discussions](https://github.com/ParkJongHwan517/donga_oss/discussions) · [Issues](https://github.com/ParkJongHwan517/donga_oss/issues) · [기여 가이드](CONTRIBUTING.md) · [행동강령](CODE_OF_CONDUCT.md) · [라이선스](LICENSE) · [CI 최적화 리포트](docs/ci-optimization-report.md)

**과제 결과 문서**: [CI 최적화 리포트](docs/ci-optimization-report.md) · [9주차 Packages·의존성 보안](docs/week9-packages-security.md) · [10주차 멀티 플랫폼 배포](docs/week10-deploy.md) · [11주차 Feature Flag·Canary](docs/week11-feature-flags.md) · [12주차 테스트 자동화](docs/week12-shift-left-testing.md) · [13주차 Lean 실험](docs/week13-lean-experiment.md) · [라이브 화면 (GitHub Pages)](https://parkjonghwan517.github.io/donga_oss/) · [라이브 화면과 API (Vercel)](https://donga-oss.vercel.app) · [API 헬스체크](https://donga-oss.vercel.app/api/health)

> 개발 중인 프로젝트입니다. 12주 마일스톤은 아래에서 확인하세요.

---

## 프로젝트명

**FIT**

사용자가 이미 가지고 있는 잘맞는 옷인 **Reference outFit**을 기준으로 새로운 상품의 정보를 비교하여, 해당 상품이 자신에게 맞는 FIT일지 판단할 수 있도록 도와주는 서비스입니다.

단순히 "M 사이즈를 추천합니다."라고 알려주는 것이 아니라,

> 이 상품 M은 내가 좋아하는 바지보다 허리는 1CM크고, 기장은 4CM짧습니다."

처럼 사용자가 이미 알고 있는 자신의 옷을 기준으로 새로운 상품의 핏을 이해할 수 있도록 하는 것이 핵심입니다.

---

## 문제 정의

온라인에서 옷을 구매할 때 소비자는 **상품의 사이즈 정보는 확인할 수 있지만, 해당 사이즈가 자신에게 어떻게 맞을지는 쉽게 판단하기 어렵습니다.**

현재 온라인 쇼핑몰에서 제공하는 정보는 다음과 같습니다.

- S/M/L 등의 사이즈
- 상품별 실측 정보
- 모델의 키 / 몸무게 / 착용 사이즈
- 리뷰어의 키 / 몸무게
- '작아요 / 잘 맞아요 / 커요' 등의 리뷰

하지만 다음과 같은 문제가 있습니다.

### 1. 같은 사이즈라도 상품마다 실제 크기가 다름

같은 브랜드의 M사이즈라도 상품마다 허리, 총장, 허벅지, 어깨 등의 실측이 다릅니다.

따라서 평소 M사이즈를 입는다는 정보만으로 새로운 상품의 M사이즈가 자신에게 잘 맞을지 판단이 어렵습니다.

### 2. 키와 몸무게만으로 원하는 핏을 판단하기 어려움

같은 키와 몸무게를 가진 사람이라도 신체 비율, 원하는 핏이 다릅니다.

예를 들어, 한 사용자는 와이드 핏을 선호하지만, 다른 사용자는 스트레이트핏을 선호할 수 있습니다.
또한, 키 / 몸무게 같은 사람의 리뷰만 보고 옷을 샀는데 신체 비율이 달라 총장이 짧을 수 있습니다.

### 3. 내가 좋아하는 옷 핏이랑 같은지 판단하기 어려움

대부분의 사람은 자신의 정확한 신체 치수를 모르더라도

> 이 옷은 나한테 정말 잘 맞는다.

라는 사실을 알고 있습니다.

FIT은 이러한 옷을 **Reference outFit**으로 활용하여 새로운 상품과 직접 비교합니다.

## 핵심 문제

> **온라인 패션 쇼핑에서는 상품의 사이즈/리뷰와 사용자가 실제로 원하는 착용감 사이에 정보의 공백이 존재합니다.**

FIT은 사용자가 이미 가지고 있는 잘 맞는 옷을 기준으로 이 공백을 줄이는 것을 목표로 합니다.

## 핵심 기능

### 1. Reference outFit 등록

사용자가 현재 가지고 있는 옷 중 가장 잘 맞거나 좋아하는 옷을 **기준 옷(Reference outFit)** 으로 등록합니다.

###### 바지의 경우

| 측정 항목 | 실측  |
| --------- | ----- |
| 허리      | 38cm  |
| 총장      | 105cm |
| 허벅지    | 30cm  |
| 밑위      | 30cm  |
| 밑단      | 22cm  |

사용자는 해당 옷의 핏에 대한 선호도도 함께 기록할 수 있습니다.

---

### 2. 개인 맞춤 상품 탐색 및 비교

상품을 선택하면 자신의 **Reference Outfit**과 얼마나 다른지도 함께 제공합니다.

#### 검색조건 예시

> "내 최애 슬랙스와 비슷하게 맞는데 조금 더 와이드하고, 기장은 조금 더 길면서 검정색이고 7만 원 이하인 바지"

#### 상품 선택 시 예시

- 허리: +0.5cm -> 거의 비슷함
- 허벅지: +1.5cm -> 조금 더 여유로움
- 총장: +1cm -> 조금 더 김
- 색상: 블랙
- 가격: 49,000원

> **FIT**은 사용자가 이해하기 쉬운 결과로 변환합니다.

###### 초기에는 _**상품보러가기**_ 를 통해 외부 판매처의 실제 상품페이지로 넘어갈 수 있습니다.

### 3. 구매한 상품에 대한 Fit review

상품 구매 후에는 실제 착용 결과를 기록할 수 있습니다.

#### Fit review 예시

- 허리: 좋음
- 허벅지: 좋음
- 기장: 짧음
- 전체 만족도: 보통
- 구매결과: 반품

이러한 **Fit review**는 향후 사용자의 **Fit profile**과 Fit Engine을 개선하는 데이터로 활용됩니다.

## 기술스택

### back-end

- Python
- FastAPI

### Frontend

- HTML
- CSS
- JavaScript

### Database

- Supabase

### Development

- Visual Studio Code
- git / github

## 12주 마일스톤

**개발 기간: 2026년 9월 말 ~ 2026년 12월 20일**

###### 각 주에 관한 파일은 docs폴더안에 week1.md 이런식으로 올라갈 예정

### Week 1 - 프로젝트 기획 및 실현 가능성 검증

- 타깃 사용자 및 페르소나 정의
- 상품 데이터 확보 가능성 검증
- > 공식적으로 사용 가능한 상품 API를 이용하여 데이터의 확보 가능성을 검증

**목표:** 프로젝트 기획 및 실현 가능성을 모든 방면( 합법 )으로 검증한다

---

### Week 2 - Supabase 연동 및 사용자 기능 구현

- FastAPI와 Supabase 연동
- 회원가입
- 로그인 / 로그아웃
- 사용자 profile 구현

**목표:** 연동 및 기본 시스템 구현

### Week 3 - 기본 페이지 구현

- 기본 페이지 구성
- 틀 잡기

**목표:** 기본 페이지 구현 및 어디에 넣을지 틀 잡기

---

### Week 4 - Reference outFit 구현 및 Fit profile 구현

- Reference outFit 등록
- Refernece outFit 수정 / 삭제
- 옷 실제 측정 정보 입력
- 사용자가 선택한 옷을 Reference outFit 등록
- Fit profile 구성

**목표:** 사용자가 자신의 최애 바지를 FIT의 기준 옷으로 등록할 수 있도록 구현

---

### Week 5 - 상품 데이터 및 상품 탐색 기본 기능 구현

- product 데이터 구조 구현
- productSize 데이터 구조 구현
- 테스트용 상품 데이터 등록
- 상품 목록 페이지
- 상품 상세 페이지
- 상품 검색 기본 기능
- 상품 이미지 / 어필리에이트 연결

**목표:** 상품 데이터 구축

---

### Week 6 - FIT 엔진 1차 구현

- Python을 이용하여 Reference outFit와 상품의 사이즈별 실제 측정 정보를 비교하는 엔진을 구현

비교 대상:

#### 바지

> 총장 / 허리 / 허벅지 / 밑위 / 밑단

#### 티셔츠 (현재 MVP에는 안들어감, 나중에)

> 어깨너비 / 가슴단면 / 소매길이 / 총장

각 상품의 S / M / L 등 사이즈 별로 Reference outFit과 비교합니다.

**목표:** 사용자의 기준 옷과 상품 사이즈 별 실제 측정 차이를 계산

---

### Week 7 - 개인화 Fit 결과 및 결과 비교 엔진 구현

- 계산된 실제 측정 차이를 사용자가 이해하기 쉬운 결과로 반환

예시:

- 허리 -> 기준 바지와 거의 비슷함
- 허벅지 -> 기준 바지보다 조금 여유로움
- 기장 -> 기준 바지보다 약 4cm 짧음

**목표:** 단순한 실제 측정 값을 사용자가 구매 판단에 사용할 수 있는 정보로 변환

---

### Week 8 - 개인 FIT 기반 상품 검색 기능 구현

- 사용자가 원하는 조건과 Fit profile을 기반으로 상품을 탐색할 수 있는 기능 구현

예시:

- 내 최애 바지와 비슷한데 와이드 핏에다가, 검정색이며 7만원 이하인 바지

**목표:** 단순 상품 검색이 아니라 Fit profile을 반영한 개인 맞춤형 상품 탐색 구현

---

### Week 9 - 검색 결과 개선 및 외부 상품 연결

- 개인 맞춤 상품 결과 목록 구현
- 상품별 Reference outFit과의 비교 결과 표시
- 검색 / 필터 기능 개선
- 상품 결과 정렬
- **_상품보러가기_** 구현
- 외부 판매 페이지 연결(어필리에이트)

순서: 사용자 조건 -> 상품 탐색 -> 개인 Fit과 비교 -> 상품 선택 -> 외부 판매 페이지 이동

**목표:** FIT에서 상품을 발견하고 실 구매 페이지까지 이동 로직 구현

---

### Week 10 - Fit Review 및 전체 서비스 통합

- 실제 착용 결과 입력
- Fit Review 저장
- Fit profile과 Fit Review 연결
- 전체 기능 통합
- 모바일 화면 대응
- 예외 처리

**목표:** FIT의 전체 데이터 통합과 MVP 기능 완성

---

### Week 11 - 사용자 테스트 및 개선

- 실제 사용자를 대상으로 MVP를 테스트

확인항목

> Reference outFit등록을 위한 실제 측정 과정이 어려운가?
> 비교 결과를 쉽게 이해할 수 있는가?
> 기존 사이즈표보다 구매 판단에 도움이 되는가?
> 다시 FIT을 사용할 의향이 있는가?

**목표:** 실제 사용자의 피드백 검증

---

### Week 12 - 최종 개선 및 배포

- 사용자 테스트 결과 반영
- 최종 버그 수정
- UI/UX 개선

**목표:** 최종 개선으로 배포가능 수준 끌어올림

---

## DORA Metrics

GitHub Actions를 이용하여 DORA 지표를 수집하였다.

- Lead Time: 520 seconds
- Deployment Frequency: 1
- MTTR: N/A
- Change Failure Rate: 0%

### Dashboard

Chart.js를 이용하여 배포 결과를 시각화하였다.

![DORA Metrics](docs/images/subject.png)

## 시작하기

개발 환경 준비는 [Wiki의 Getting Started](https://github.com/ParkJongHwan517/donga_oss/wiki/Getting-Started)를, 자주 겪는 문제는 [Troubleshooting](https://github.com/ParkJongHwan517/donga_oss/wiki/Troubleshooting)을 참고하세요.

## 기여하기

기여를 환영합니다. 버그 제보, 기능 제안, 문서 개선, PR 모두 가능합니다.

1. 이슈나 [Discussions](https://github.com/ParkJongHwan517/donga_oss/discussions)에서 먼저 이야기를 나눕니다.
2. `main`에서 feature 브랜치를 만들어 작업합니다.
3. Conventional Commits 형식으로 커밋하고 PR을 올립니다.
4. 리뷰는 `[MUST]` / `[SHOULD]` 태그로 진행합니다.

자세한 규칙은 [CONTRIBUTING.md](CONTRIBUTING.md)와 [REVIEW_GUIDE.md](REVIEW_GUIDE.md)에 있습니다.

## 행동강령

이 프로젝트는 [행동강령](CODE_OF_CONDUCT.md)을 따릅니다. 참여하는 모든 사람은 이를 지켜야 합니다.

## 라이선스

[MIT License](LICENSE)로 배포합니다. 라이선스를 고른 이유는 [라이선스 비교](docs/license-comparison.md)에 정리했습니다.

<!-- test -->
