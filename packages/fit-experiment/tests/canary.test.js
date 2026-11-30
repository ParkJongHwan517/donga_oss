import { DEFAULT_STAGES, runCanary } from "../src/index.js";

describe("runCanary", () => {
  test("기본 단계는 1 → 10 → 50 → 100%", () => {
    expect(DEFAULT_STAGES).toEqual([1, 10, 50, 100]);
  });

  test("모든 단계가 건강하면 100%까지 승격", () => {
    const seen = [];
    const result = runCanary({
      maxErrorRate: 0.02,
      check: (rollout) => {
        seen.push(rollout);
        return { requests: 1000, errors: 5 };
      },
    });
    expect(seen).toEqual([1, 10, 50, 100]);
    expect(result).toMatchObject({ status: "completed", finalRollout: 100, failedAt: null });
    expect(result.log.every((s) => s.decision === "promote")).toBe(true);
  });

  test("오류율이 기준을 넘는 단계에서 즉시 0%로 롤백하고 다음 단계는 실행하지 않는다", () => {
    const seen = [];
    const result = runCanary({
      maxErrorRate: 0.02,
      check: (rollout) => {
        seen.push(rollout);
        return { requests: 1000, errors: rollout >= 10 ? 80 : 3 };
      },
    });
    expect(seen).toEqual([1, 10]);
    expect(result).toMatchObject({ status: "rolled_back", finalRollout: 0, failedAt: 10 });
    expect(result.log[1].reason).toContain("오류율 8.00%");
  });

  test("헬스체크 실패도 롤백", () => {
    const result = runCanary({ maxErrorRate: 0.5, check: () => ({ requests: 10, errors: 0, healthy: false }) });
    expect(result.failedAt).toBe(1);
    expect(result.log[0].reason).toBe("헬스체크 실패");
  });

  test("요청 수가 부족하면 판단할 수 없으므로 롤백", () => {
    const result = runCanary({ maxErrorRate: 0.5, minRequests: 100, check: () => ({ requests: 5, errors: 0 }) });
    expect(result.status).toBe("rolled_back");
    expect(result.log[0].reason).toContain("요청 수 부족");
  });

  test("요청이 0이면 오류율 0으로 본다", () => {
    const result = runCanary({ stages: [100], maxErrorRate: 0, check: () => ({ requests: 0, errors: 0 }) });
    expect(result.log[0].errorRate).toBe(0);
    expect(result.status).toBe("completed");
  });

  test("잘못된 입력은 오류", () => {
    expect(() => runCanary({ maxErrorRate: 0.1 })).toThrow(TypeError);
    expect(() => runCanary({ maxErrorRate: 2, check: () => ({}) })).toThrow(RangeError);
  });
});
