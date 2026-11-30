/**
 * Canary 점진 배포와 헬스체크 기반 자동 롤백.
 *
 * 단계마다 rollout 비율을 올리고 헬스체크를 실행한다.
 * 헬스체크가 실패하거나 오류율이 기준을 넘으면 즉시 rollout을 0%로 되돌린다.
 */

export const DEFAULT_STAGES = Object.freeze([1, 10, 50, 100]);

/**
 * @param {{
 *   stages?: number[],
 *   maxErrorRate: number,          // 허용 오류율 (예: 0.02 = 2%)
 *   minRequests?: number,          // 판단에 필요한 최소 요청 수
 *   check: (rollout: number) => { requests: number, errors: number, healthy?: boolean, note?: string },
 * }} options
 * @returns {{ status: "completed" | "rolled_back", finalRollout: number, failedAt: number | null, log: object[] }}
 */
export function runCanary({ stages = DEFAULT_STAGES, maxErrorRate, minRequests = 0, check }) {
  if (typeof check !== "function") {
    throw new TypeError("check 함수가 필요합니다");
  }
  if (!(maxErrorRate >= 0 && maxErrorRate <= 1)) {
    throw new RangeError(`maxErrorRate는 0~1 사이여야 합니다: ${maxErrorRate}`);
  }

  const log = [];
  for (const rollout of stages) {
    const { requests, errors, healthy = true, note = "" } = check(rollout);
    const errorRate = requests > 0 ? errors / requests : 0;

    let reason = "";
    if (!healthy) {
      reason = "헬스체크 실패";
    } else if (requests < minRequests) {
      reason = `요청 수 부족 (${requests} < ${minRequests})`;
    } else if (errorRate > maxErrorRate) {
      reason = `오류율 ${(errorRate * 100).toFixed(2)}% > 기준 ${(maxErrorRate * 100).toFixed(2)}%`;
    }

    const decision = reason ? "rollback" : "promote";
    log.push({ rollout, requests, errors, errorRate, healthy, decision, reason, note });
    if (decision === "rollback") {
      return { status: "rolled_back", finalRollout: 0, failedAt: rollout, log };
    }
  }
  return { status: "completed", finalRollout: stages.at(-1), failedAt: null, log };
}
