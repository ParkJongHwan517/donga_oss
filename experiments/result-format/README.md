# A/B 실험: result_format (결과 표시 형식)

RFC #22에서 논의한 "핏 비교 결과를 수치로 보여줄까, 문장으로 보여줄까"를 A/B 테스트로 검증한다.

## 가설
> 비교 결과를 **문장 먼저**(B) 보여주면, **수치 먼저**(A) 보여줄 때보다 더 많은 사용자가 결과를 이해하고 상품 페이지로 넘어간다.

## 설계
| 항목 | 내용 |
|---|---|
| 실험 ID | `result_format` (Feature Flag `ab_result_format`로 켜고 끔) |
| A (대조군) | 수치 먼저: `허벅지 +1.5cm (조금 큼)` |
| B (실험군) | 문장 먼저: `허벅지 조금 큼 (+1.5cm)` |
| 할당 | `hash(실험ID:사용자ID) % 100`으로 50:50. 같은 사용자는 항상 같은 variant |
| 핵심 지표 | **이해율** = "이해했다" 응답 / 이해 질문 응답 |
| 보조 지표 | **상품 클릭률(CTR)** = 상품 보러가기 클릭 / 노출 |
| 기간 | 2026-11-30 ~ 2026-12-13 (과제 기한 때문에 14일) |
| 사용자 | 가상 페르소나 10명 (`personas.json`) |

## 사용자와 데이터
- **사용자**: LLM으로 생성한 가상 페르소나 10명. 1번은 1주차 페르소나(한치수)를 그대로 썼다.
- **데이터**: `A/B experiment (daily)` 워크플로우가 매일 23:30(KST)에 그날의 행동을 시뮬레이션해 `experiment-data` 브랜치에 기록한다.
  - `result-format/events/YYYY-MM-DD.jsonl`, `result-format/report.md`
- 같은 날짜로 다시 돌리면 같은 결과가 나온다(날짜와 페르소나로 시드를 만든 난수).

## 행동 모델 (가정)
시뮬레이션 결과는 아래 가정에서 나온다. **실제 사용자 데이터가 아니므로, 결과는 "이 가정이 맞다면"이라는 조건 아래에서만 의미가 있다.**

| 행동 | 확률 |
|---|---|
| 하루 사용 횟수 | `visitsPerDay`의 정수부 + 소수부 확률로 1회 추가 |
| 결과 이해 (A) | `0.45 + 0.5 × numeracy` |
| 결과 이해 (B) | `0.45 + 0.5 × (1 − 0.5 × numeracy)` |
| 상품 클릭 | `purchaseIntent × (이해했으면 0.7, 아니면 0.25)` |

`numeracy`(숫자 친숙도)와 `purchaseIntent`(구매 의향)는 `personas.json`의 페르소나별 값이다.

## 실행
```bash
node experiments/result-format/simulate.mjs --date 2026-12-01 --out <이벤트 폴더>
node experiments/result-format/report.mjs --events <이벤트 폴더> --out report.md
```
