# 12주차 Shift-Left 테스트 자동화

## 1. 한 일

- Jest 커버리지 기준을 80%로 걸고 CI에서 자동으로 돌게 했다. fit-core는 100%, fit-experiment는 99.4%다. (PR #54)
- TDD로 핵심 기능 5개를 만들었다. 기능마다 Red, Green, Refactor 커밋을 나눠서 15개 커밋이 남아 있다. (PR #55)
- 선택 과제로 Playwright E2E를 붙이고, 실패하면 스크린샷이 아티팩트로 저장되는 것까지 확인했다. (PR #56, 실행 46420186149)
- 선택 과제로 테스트가 없던 CI 집계 스크립트에 특성 테스트를 붙인 뒤 리팩토링했다. (PR #57)

## 2. 단위 테스트와 커버리지

| 패키지 | 테스트 | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|
| fit-core | 46개 | 100% | 100% | 100% | 100% |
| fit-experiment | 54개 | 99.45% | 100% | 100% | 99.42% |

`package.json`의 `jest.coverageThreshold`에 네 항목 모두 80%를 넣었다. 기준보다 낮으면 Jest가 실패하고 CI도 실패한다. 기준을 일부러 100%로 올려서 돌려 보니 `coverage threshold for lines (100%) not met: 99.25%`로 실패하는 것을 확인했다.

CI(`ci.yml`)는 두 패키지를 Node 20, 22에서 `npm run test:coverage`로 돌리고, 실행 요약에 커버리지 표를 남기고, 리포트를 `coverage-<패키지>` 아티팩트로 올린다. Python 쪽은 원래대로 pytest가 OS 3개 × Python 4개 조합에서 돈다.

## 3. TDD로 만든 기능 5개

FIT 로드맵에서 다음에 필요한 기능을 골랐다.

1. `normalizeMeasurement`: 단면/둘레, inch/cm를 cm 둘레로 통일한다. 2주차 스키마 설계 때 적어 둔 "쇼핑몰마다 측정 기준이 다르다"는 문제다.
2. `recommendSize`: 기준 옷과 평균 차이가 가장 작은 사이즈를 고른다. (6주차 FIT 엔진)
3. `fitScore`: 비교 결과를 0~100점으로 바꾼다. (7주차)
4. `parseSizeTable`: 사이즈표 텍스트를 사이즈별 실측으로 바꾼다. 1주차에 상세 이미지에서 사이즈표를 찾았던 것과 이어진다.
5. `filterByFit`: 모든 항목이 허용 범위 안인 상품만 평균 차이 순으로 남긴다. (8주차 Fit 기반 검색)

커밋마다 테스트가 어떻게 됐는지는 TDD history 워크플로우가 PR의 커밋을 하나씩 체크아웃해서 돌려 본다. 실행 46418986332의 결과다.

| # | 커밋 | 결과 |
|---|---|---|
| 1 | normalizeMeasurement 테스트 추가 (Red) | FAIL |
| 2 | normalizeMeasurement 구현 (Green) | PASS |
| 3 | 숫자 검증과 반올림을 공통 함수로 분리 (Refactor) | PASS |
| 4 | recommendSize 테스트 추가 (Red) | FAIL |
| 5 | recommendSize 구현 (Green) | PASS |
| 6 | 평균 차이 계산을 meanAbsDiff로 분리 (Refactor) | PASS |
| 7 | fitScore 테스트 추가 (Red) | FAIL |
| 8 | fitScore 구현 (Green) | PASS |
| 9 | 핏 점수 상수와 clamp 분리 (Refactor) | PASS |
| 10 | parseSizeTable 테스트 추가 (Red) | FAIL |
| 11 | parseSizeTable 구현 (Green) | PASS |
| 12 | 사이즈표 파싱을 tokenize, parseRow로 분리 (Refactor) | PASS |
| 13 | filterByFit 테스트 추가 (Red) | FAIL |
| 14 | filterByFit 구현 (Green) | PASS |
| 15 | 최적 사이즈 선택을 bestSize로 통합 (Refactor) | PASS |

Red에서 새 테스트가 실패하고 Green에서 통과하고, Refactor 뒤에도 계속 통과한다. 커밋 기록을 남기려고 이 PR만 squash가 아니라 rebase로 병합했다. 그래서 main 이력에서 15개 커밋을 그대로 볼 수 있다. 기능 5개가 들어간 fit-core 1.1.0은 GitHub Packages에 자동으로 배포됐다.

Refactor 단계에서는 숫자 검증, 반올림, 범위 제한을 `validate.js`로 모으면서 기존 `describeDiff`의 중복 검사도 없앴다. `recommendSize`와 `filterByFit`에 각각 있던 "가장 잘 맞는 사이즈 고르기"는 `bestSize` 하나로 합쳤고, 사이즈표 파싱은 `tokenize`와 `parseRow`로 나눴다.

## 4. Playwright E2E (선택)

`e2e/tests/compare.spec.js`에 시나리오 4개를 만들었다. 비교하면 실험 그룹 형식으로 결과와 요약이 보이는지, 대상 사용자에게만 베타 비교표가 보이는지, 이해 응답과 상품 클릭이 이벤트로 남는지, 핏 점수가 표시되는지를 본다.

설정은 `screenshot: "only-on-failure"`, `trace: "retain-on-failure"`로 했다. `e2e.yml`은 실패하면 `e2e-failure-screenshots`를, 항상 `e2e-report`를 아티팩트로 올린다.

실패 스크린샷이 실제로 남는지 보려고, 핏 점수 시나리오를 기능보다 먼저 넣어서 CI에서 실패시켰다. 실행 46420186149에 스크린샷과 트레이스가 든 `e2e-failure-screenshots`가 저장됐다. 그다음에 화면에 핏 점수를 붙여서 통과시켰다.

## 5. 레거시 코드 테스트 보강과 리팩토링 (선택)

대상은 이전 과제에서 만든 `scripts/cache_benchmark_report.py`와 `scripts/ci_run_compare.py`다. 테스트가 하나도 없었고, gh 호출과 개선률 계산 코드가 두 파일에 똑같이 들어 있었다.

먼저 `tests/test_ci_scripts.py`에 특성 테스트 6개를 만들었다. `subprocess.run`을 가짜로 바꿔 gh를 실제로 부르지 않게 하고, 지금 코드가 내는 출력을 그대로 기대값으로 고정했다. 그다음에 중복된 gh 호출, 시간 계산, 개선률 계산을 `scripts/ci_common.py`로 옮겼다(27줄 삭제, 8줄 추가).

리팩토링 뒤에도 같은 특성 테스트 6개가 고치지 않고 그대로 통과했다. 테스트가 내부 구조가 아니라 "gh 응답이 이렇게 오면 이렇게 출력한다"만 확인하기 때문이다. 실제 GitHub 실행 기록으로 두 스크립트를 리팩토링 전후에 돌려서 `diff`로 비교해 봤는데 출력이 완전히 같았다.
