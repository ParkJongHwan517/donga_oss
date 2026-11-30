import { compareGarments, fitScore } from "../src/index.js";

describe("fitScore", () => {
  test("모든 항목이 같으면 100점", () => {
    const comparison = compareGarments({ 허리: 38, 총장: 105 }, { 허리: 38, 총장: 105 });
    expect(fitScore(comparison)).toBe(100);
  });

  test("평균 차이 1cm마다 10점씩 깎인다", () => {
    // 차이 0.5, -4, 1.5 → 평균 2cm → 80점
    const comparison = compareGarments(
      { 허리: 38, 총장: 105, 허벅지: 30 },
      { 허리: 38.5, 총장: 101, 허벅지: 31.5 },
    );
    expect(fitScore(comparison)).toBe(80);
  });

  test("정수로 반올림한다", () => {
    expect(fitScore({ 허리: { diffCm: 0.25, summary: "거의 비슷함" } })).toBe(98);
  });

  test("0점 아래로 내려가지 않는다", () => {
    expect(fitScore({ 총장: { diffCm: -25, summary: "많이 작음" } })).toBe(0);
  });

  test("비교 항목이 없으면 null", () => {
    expect(fitScore({})).toBeNull();
  });
});
