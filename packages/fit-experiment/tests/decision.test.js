import { DECISION_RULES, decide } from "../src/index.js";

const v = (exposures, understandRate, ctr) => ({ exposures, understandRate, ctr });

describe("decide", () => {
  test("기록 일수가 부족하면 보류", () => {
    expect(decide({ A: v(50, 0.6, 0.3), B: v(50, 0.9, 0.4) }, 5)).toMatchObject({
      decision: "pending",
      reason: "데이터 수집 중 (5/10일)",
    });
  });

  test("노출 수가 부족하면 보류", () => {
    expect(decide({ A: v(5, 0.6, 0.3), B: v(50, 0.9, 0.4) }, 14).decision).toBe("pending");
    expect(decide({ A: v(50, 0.6, 0.3) }, 14).decision).toBe("pending");
  });

  test("B의 이해율이 10%p 이상 높고 CTR이 크게 낮지 않으면 B 채택", () => {
    expect(decide({ A: v(50, 0.65, 0.4), B: v(60, 0.9, 0.38) }, 14)).toMatchObject({
      decision: "persevere",
      choice: "B",
    });
  });

  test("B가 이해율은 높아도 CTR이 5%p 이상 낮으면 채택하지 않는다", () => {
    expect(decide({ A: v(50, 0.65, 0.5), B: v(60, 0.9, 0.3) }, 14)).toMatchObject({
      decision: "persevere",
      choice: "A",
    });
  });

  test("A의 이해율이 10%p 이상 높으면 A 유지", () => {
    expect(decide({ A: v(50, 0.9, 0.4), B: v(60, 0.7, 0.4) }, 14).reason).toContain("A의 이해율");
  });

  test("차이가 작으면 기존 형식 유지", () => {
    expect(decide({ A: v(50, 0.8, 0.4), B: v(60, 0.85, 0.4) }, 14).reason).toContain("기준(10%p) 미만");
  });

  test("두 형식 모두 이해율이 낮으면 Pivot", () => {
    expect(decide({ A: v(50, 0.4, 0.4), B: v(60, 0.5, 0.4) }, 14)).toMatchObject({ decision: "pivot" });
  });

  test("두 형식 모두 CTR이 낮으면 Pivot", () => {
    expect(decide({ A: v(50, 0.8, 0.1), B: v(60, 0.9, 0.15) }, 14).reason).toContain("클릭률");
  });

  test("기준을 바꿔 넣을 수 있다", () => {
    expect(DECISION_RULES.minDays).toBe(10);
    expect(decide({ A: v(50, 0.6, 0.3), B: v(50, 0.9, 0.4) }, 5, { minDays: 3 }).decision).toBe("persevere");
  });
});
