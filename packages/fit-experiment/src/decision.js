/**
 * A/B 실험 결과로 Pivot / Persevere를 판정한다.
 * 기준은 실험 시작 전에 정해 두고(사전 등록), 결과를 본 뒤 바꾸지 않는다.
 */

export const DECISION_RULES = Object.freeze({
  minDays: 10, // 판정에 필요한 최소 기록 일수
  minExposuresPerVariant: 20, // variant별 최소 노출 수
  understandLiftPp: 10, // 이해율이 이만큼(퍼센트포인트) 높아야 "더 낫다"고 본다
  ctrToleratePp: 5, // 이긴 쪽의 CTR이 이만큼 이상 낮으면 채택하지 않는다
  pivotUnderstand: 0.6, // 두 variant 모두 이해율이 이보다 낮으면 Pivot
  pivotCtr: 0.2, // 두 variant 모두 CTR이 이보다 낮으면 Pivot
});

const pp = (a, b) => (a - b) * 100;

/**
 * @param {Record<string, { exposures: number, understandRate: number|null, ctr: number|null }>} byVariant
 * @param {number} days 기록된 일수
 * @param {Partial<typeof DECISION_RULES>} [rules]
 * @returns {{ decision: "pending" | "pivot" | "persevere", choice: "A" | "B" | null, reason: string }}
 */
export function decide(byVariant, days, rules = {}) {
  const r = { ...DECISION_RULES, ...rules };
  const a = byVariant.A;
  const b = byVariant.B;

  if (days < r.minDays) {
    return { decision: "pending", choice: null, reason: `데이터 수집 중 (${days}/${r.minDays}일)` };
  }
  if (!a || !b || a.exposures < r.minExposuresPerVariant || b.exposures < r.minExposuresPerVariant) {
    return { decision: "pending", choice: null, reason: "variant별 노출 수가 부족함" };
  }

  if (a.understandRate < r.pivotUnderstand && b.understandRate < r.pivotUnderstand) {
    return {
      decision: "pivot",
      choice: null,
      reason: "두 형식 모두 이해율이 기준보다 낮음. 표시 형식이 아니라 비교 방식 자체를 다시 검토",
    };
  }
  if (a.ctr < r.pivotCtr && b.ctr < r.pivotCtr) {
    return {
      decision: "pivot",
      choice: null,
      reason: "두 형식 모두 상품 클릭률이 기준보다 낮음. 구매 판단으로 이어지지 않으므로 가치 제안을 다시 검토",
    };
  }

  const lift = pp(b.understandRate, a.understandRate);
  if (lift >= r.understandLiftPp && pp(a.ctr, b.ctr) < r.ctrToleratePp) {
    return { decision: "persevere", choice: "B", reason: `B의 이해율이 ${lift.toFixed(1)}%p 높음. 문장 먼저 형식을 기본값으로 채택` };
  }
  if (-lift >= r.understandLiftPp && pp(b.ctr, a.ctr) < r.ctrToleratePp) {
    return { decision: "persevere", choice: "A", reason: `A의 이해율이 ${(-lift).toFixed(1)}%p 높음. 수치 먼저 형식을 유지` };
  }
  return {
    decision: "persevere",
    choice: "A",
    reason: `이해율 차이 ${lift.toFixed(1)}%p로 기준(${r.understandLiftPp}%p) 미만. 기존 형식(A)을 유지하고 다음 가설로 이동`,
  };
}
