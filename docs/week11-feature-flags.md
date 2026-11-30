# 11주차: Feature Flags 및 점진적 배포

| 과제 항목 | 결과 | 근거 |
|---|---|---|
| Feature Flag 3개 이상 | 5개 (`ab_result_format`, `fit_summary`, `fit_score`, `shop_button`, `size_table_beta`) | `web/flags.json`, PR #51, #58 |
| 환경 변수/대상 사용자 기준 토글 | `FIT_FLAG_<이름>=on/off` 환경 변수, `targetUsers`, `rollout` 비율 | `packages/fit-experiment/src/flags.js` |
| A/B 2 variant, 할당 일관성 | `result_format` 실험 A/B, 사용자 ID 해시로 고정 배정 | `packages/fit-experiment/src/ab.js` |
| 이벤트 추적 | 노출, 비교, 이해 응답, 상품 클릭 | `packages/fit-experiment/src/events.js` |
| (선택) Canary 1→10→50→100% + 자동 롤백 | 정상 시나리오는 100%까지, 장애 시나리오는 10%에서 자동 롤백과 알림 이슈 | 실행 `46426960475`, `46426981335`, 이슈 #59 |

- 플래그 코드: `packages/fit-experiment/src/` (flags, ab, events, canary)
- 실험 로그: `experiment-data` 브랜치의 `result-format/events/*.jsonl` (13주차 문서 참고), 웹 화면의 "실험 정보" 영역
- 롤아웃 설정: `web/flags.json`의 `flags`(rollout, targetUsers)와 `canary`
- 라이브 화면: https://parkjonghwan517.github.io/donga_oss/

---

## 1. Feature Flag

### 1.1 플래그 목록 (`web/flags.json`)
| 플래그 | 기능 | 설정 |
|---|---|---|
| `ab_result_format` | A/B 실험(결과 표시 형식) 참여. 끄면 모두 기본 형식(A) | rollout 100% |
| `fit_summary` | 결과 한 줄 요약 | rollout 100% |
| `fit_score` | 0~100점 핏 점수 (Canary로 배포) | rollout 100% |
| `shop_button` | "상품 보러가기" 버튼 | rollout 100% |
| `size_table_beta` | 실측 비교표(베타) | rollout 20%, 대상 사용자 `persona-02`, `tester` |

### 1.2 평가 순서 (`isEnabled`)
1. **환경 변수 override**: `FIT_FLAG_SHOP_BUTTON=off`처럼 지정하면 가장 우선
2. `enabled: false`면 전체 끔 (kill switch)
3. `targetUsers`에 있는 사용자는 켬
4. `rollout` 비율만큼 `hash(플래그이름:사용자ID) % 100 < rollout`인 사용자에게 켬

같은 사용자는 항상 같은 버킷이라 새로고침해도 결과가 바뀌지 않습니다.

### 1.3 환경 변수로 켜고 끄기
- 로컬: `FIT_FLAG_SHOP_BUTTON=off node web/build.mjs`
- 배포: 저장소 **Settings → Variables**에 `FIT_FLAG_<이름>` = `on`/`off`를 넣으면 GitHub Pages 배포(`pages.yml`)가 빌드할 때 `flags.override.json`으로 반영합니다.

### 1.4 검증
- 단위 테스트: override 우선, kill switch, 대상 사용자, rollout 50%가 약 절반, 같은 사용자 일관성 (`tests/experiment.test.js`)
- E2E: 대상 사용자 `tester`에게만 베타 비교표가 보이는지 실제 브라우저로 확인 (`e2e/tests/compare.spec.js`)

---

## 2. A/B 테스트

| 항목 | 내용 |
|---|---|
| 실험 | `result_format` |
| A | 수치 먼저: `허벅지 +1.5cm (조금 큼)` |
| B | 문장 먼저: `허벅지 조금 큼 (+1.5cm)` |
| 할당 | `hash(result_format:사용자ID) % 100`으로 50:50 |
| 일관성 | 같은 사용자 ID는 언제나 같은 variant (테스트: 200명 × 5회 반복 동일, 2,000명 분포 약 50:50) |
| 실험 제외 | `ab_result_format` 플래그가 꺼진 사용자는 기본 형식 A, 노출 이벤트 없음 |

### 이벤트
| 이벤트 | 시점 | 속성 |
|---|---|---|
| `experiment_exposure` | 실험 그룹 사용자가 처음 결과를 볼 때 | 사용자, 실험, variant, 시각 |
| `compare_submitted` | 비교하기 | 항목 수 |
| `result_understood` | "이해되셨나요?" 응답 | `answer: true/false` |
| `shop_click` | 상품 보러가기 | URL |

웹에서는 브라우저 저장소에 기록되고 "실험 정보"에서 확인할 수 있습니다. 실험 운영 데이터는 같은 모듈로 시뮬레이션해 `experiment-data` 브랜치에 쌓습니다(13주차).

---

## 3. Canary 롤아웃과 자동 롤백 (선택)

### 3.1 롤아웃 설정 (`web/flags.json`의 `canary`)
| 항목 | 값 |
|---|---|
| 대상 플래그 | `fit_score` |
| 단계 | 1% → 10% → 50% → 100% |
| 허용 오류율 | 2% |
| 단계별 최소 요청 | 200건 |
| 헬스체크 | 배포된 사이트의 `flags.json`을 HTTP로 받아 200 응답과 JSON 형식 확인 |

### 3.2 동작 (`runCanary`, `experiments/canary/run-canary.mjs`)
단계마다 (1) 실제 HTTP 헬스체크, (2) 가상 사용자 2,000명 중 그 단계에서 플래그가 켜지는 사용자를 해시 버킷으로 구하고 요청 오류율을 측정합니다. 헬스체크 실패, 요청 수 부족, 오류율 초과 중 하나라도 해당하면 **즉시 rollout 0%로 롤백**하고 다음 단계는 실행하지 않습니다. `Canary rollout` 워크플로우는 롤백되면 알림 이슈를 만듭니다.

### 3.3 시나리오 검증 결과
**정상 (실행 `46426960475`)**: 새 기능의 오류가 거의 없음

| 단계 | 노출 사용자 | 오류율 | 헬스체크 | 결정 |
|---|---|---|---|---|
| 1% | 21/2000 | 0.35% | OK | 승격 |
| 10% | 209/2000 | 0.47% | OK | 승격 |
| 50% | 1030/2000 | 0.50% | OK | 승격 |
| 100% | 2000/2000 | 0.77% | OK | 승격 → **배포 완료** |

**장애 (실행 `46426981335`)**: 새 기능을 받은 사용자의 18%에서 오류

| 단계 | 노출 사용자 | 오류율 | 헬스체크 | 결정 |
|---|---|---|---|---|
| 1% | 21/2000 | 0.58% | OK | 승격 |
| 10% | 209/2000 | 2.38% | OK | **롤백** (2.38% > 2%) → rollout 0%, 이슈 #59 생성 |

### 3.4 해석과 한계
- 장애가 있는 기능이 **1% 단계에서는 잡히지 않았습니다.** 노출 사용자가 21명뿐이라 전체 오류율에 거의 영향을 주지 않기 때문입니다. 10%로 넓히자 기준을 넘어 롤백됐습니다. 초기 단계에서 더 빨리 잡으려면 "플래그가 켜진 사용자만의 오류율"을 따로 보거나 단계별 체류 시간을 늘려야 합니다.
- 오류율은 시나리오별 가정으로 만든 값이고, 헬스체크만 실제 HTTP 호출입니다. 실제 서비스에서는 API 서버의 오류 지표로 바꿔야 합니다.
- 실제 `flags.json`은 자동으로 바꾸지 않고, 롤백 결정과 알림 이슈까지를 자동화했습니다.
