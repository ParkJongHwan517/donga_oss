# 12주차: Shift-Left 테스트 자동화

| 과제 항목 | 결과 | 근거 |
|---|---|---|
| Jest 커버리지 80% 이상 + CI 자동 실행 | fit-core 100%, fit-experiment 99.4%. 80% 미만이면 CI 실패 | PR #54, `ci.yml`의 JS test |
| TDD(Red-Green-Refactor)로 핵심 기능 5개 이상 | 5개 × 3단계 = 커밋 15개, 커밋별 테스트 결과 자동 기록 | PR #55, TDD history 실행 `46418986332` |
| (선택) Playwright E2E 1개 이상 + 실패 시 스크린샷 아티팩트 | 시나리오 4개, 실패 실행에서 스크린샷 아티팩트 저장 확인 | PR #56, 실행 `46420186149` |
| (선택) 레거시 코드 테스트 보강 후 리팩토링 안정성 검증 | 특성 테스트 6개 → 리팩토링 → 같은 테스트와 실제 출력 비교로 검증 | PR #57 |

---

## 1. 단위 테스트와 커버리지 (Jest)

| 패키지 | 테스트 | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|
| `fit-core` | 46개 | 100% | 100% | 100% | 100% |
| `fit-experiment` | 54개 | 99.45% | 100% | 100% | 99.42% |

- `package.json`의 `jest.coverageThreshold`에 네 항목 모두 **80%** 를 걸었습니다. 기준 미달이면 Jest가 실패하고, 그러면 CI가 실패합니다. 실제로 기준을 100%로 올려 돌렸을 때 `coverage threshold for lines (100%) not met: 99.25%`로 실패하는 것을 확인했습니다.
- CI(`ci.yml`)는 두 패키지 × Node 20/22로 `npm run test:coverage`를 실행하고, 실행 요약에 커버리지 표를 남기며, 리포트를 `coverage-<패키지>` 아티팩트로 올립니다.
- Python 쪽은 pytest로 12개 OS·버전 조합에서 실행됩니다(9주차 이전부터).

## 2. TDD로 구현한 핵심 기능 5개

| # | 기능 | 설명 | 로드맵 연결 |
|---|---|---|---|
| 1 | `normalizeMeasurement` | 단면/둘레, inch/cm를 cm 둘레 기준으로 통일 | 2주차 "측정 기준 차이" |
| 2 | `recommendSize` | 기준 옷과 평균 차이가 가장 작은 사이즈 추천 | 6주차 FIT 엔진 |
| 3 | `fitScore` | 0~100점 핏 점수 | 7주차 개인화 결과 |
| 4 | `parseSizeTable` | 사이즈표 텍스트 파싱 | 1주차 "상세 이미지 사이즈표 추출" |
| 5 | `filterByFit` | 허용 범위 안의 상품만 평균 차이 순으로 | 8주차 Fit 기반 검색 |

### 2.1 커밋별 테스트 결과 (TDD history 워크플로우, 실행 `46418986332`)
PR의 커밋을 하나씩 체크아웃해 테스트를 돌린 결과입니다. Red에서는 새 테스트가 실패하고, Green에서 통과하며, Refactor 후에도 통과를 유지합니다.

| # | 커밋 | fit-core |
|---|---|---|
| 1 | `test: normalizeMeasurement 테스트 추가 (Red)` | **FAIL** |
| 2 | `feat: normalizeMeasurement 구현 (Green)` | PASS |
| 3 | `refactor: 숫자 검증과 반올림을 공통 함수로 분리 (Refactor)` | PASS |
| 4 | `test: recommendSize 테스트 추가 (Red)` | **FAIL** |
| 5 | `feat: recommendSize 구현 (Green)` | PASS |
| 6 | `refactor: 평균 차이 계산을 meanAbsDiff로 분리 (Refactor)` | PASS |
| 7 | `test: fitScore 테스트 추가 (Red)` | **FAIL** |
| 8 | `feat: fitScore 구현 (Green)` | PASS |
| 9 | `refactor: 핏 점수 상수와 clamp 분리 (Refactor)` | PASS |
| 10 | `test: parseSizeTable 테스트 추가 (Red)` | **FAIL** |
| 11 | `feat: parseSizeTable 구현 (Green)` | PASS |
| 12 | `refactor: 사이즈표 파싱을 tokenize, parseRow로 분리 (Refactor)` | PASS |
| 13 | `test: filterByFit 테스트 추가 (Red)` | **FAIL** |
| 14 | `feat: filterByFit 구현 (Green)` | PASS |
| 15 | `refactor: 최적 사이즈 선택을 bestSize로 통합 (Refactor)` | PASS |

커밋 이력을 남기기 위해 이 PR은 squash 대신 rebase merge로 병합했습니다. `main`의 이력에서 커밋 15개를 그대로 볼 수 있습니다. 기능 5개를 포함한 `fit-core` 1.1.0은 GitHub Packages에 자동 배포됐습니다.

### 2.2 Refactor 단계에서 한 일
- 숫자 검증, 반올림, 범위 제한을 `validate.js`로 모아 기존 `describeDiff`의 중복 검사도 제거
- `recommendSize`와 `filterByFit`이 각자 하던 "가장 잘 맞는 사이즈 고르기"를 `bestSize`로 통합
- 사이즈표 파싱을 `tokenize` / `parseRow`로 나눠 읽기 쉽게 정리

## 3. Playwright E2E (선택)

`e2e/tests/compare.spec.js`의 시나리오 4개:
1. 비교하면 실험 그룹 형식으로 결과와 요약이 보인다
2. 대상 사용자에게만 베타 비교표가 보인다
3. 이해 응답과 상품 클릭이 이벤트로 기록된다
4. 핏 점수가 결과에 표시된다

- 설정: `screenshot: "only-on-failure"`, `trace: "retain-on-failure"`. 워크플로우(`e2e.yml`)는 실패하면 `e2e-failure-screenshots`, 항상 `e2e-report`를 아티팩트로 저장합니다.
- **실패 스크린샷 확인**: 핏 점수 시나리오를 기능보다 먼저 추가해 CI에서 실패시켰고, 실행 `46420186149`에 `e2e-failure-screenshots`(스크린샷, 트레이스 포함)가 저장됐습니다. 그다음 기능을 구현해 통과시켰습니다(PR #56).

## 4. 레거시 코드 테스트 보강과 리팩토링 (선택)

대상: 테스트가 없던 CI 집계 스크립트 `scripts/cache_benchmark_report.py`, `scripts/ci_run_compare.py`

1. **특성 테스트 추가** (`tests/test_ci_scripts.py`): `subprocess.run`을 가짜로 바꿔 gh CLI 호출을 막고, 지금 코드의 출력을 기대값으로 그대로 고정 (6개)
2. **리팩토링**: 두 파일에 중복된 gh 호출, 시간 계산, 개선률 계산을 `scripts/ci_common.py`로 통합 (27줄 삭제, 8줄 추가)
3. **안정성 검증**
   - 같은 특성 테스트 6개가 리팩토링 후에도 그대로 통과
   - 실제 GitHub 실행 기록으로 두 스크립트를 리팩토링 전후에 실행해 출력이 **완전히 동일**함을 `diff`로 확인

테스트는 내부 구조가 아니라 외부 동작(gh 호출 → 출력)만 고정했기 때문에, 리팩토링으로 함수 위치가 바뀌어도 수정 없이 통과했습니다.
