import { recommendSize } from "../src/index.js";

const sizes = [
  { label: "S", measurements: { 허리: 36, 총장: 100 } },
  { label: "M", measurements: { 허리: 38, 총장: 104 } },
  { label: "L", measurements: { 허리: 40, 총장: 106 } },
];

describe("recommendSize", () => {
  test("기준 옷과 평균 차이가 가장 작은 사이즈를 추천한다", () => {
    expect(recommendSize({ 허리: 38.5, 총장: 104 }, sizes)).toEqual({ label: "M", meanDiffCm: 0.3 });
  });

  test("공통 측정 항목만 비교한다", () => {
    expect(recommendSize({ 허리: 40, 허벅지: 30 }, sizes)).toEqual({ label: "L", meanDiffCm: 0 });
  });

  test("차이가 같으면 먼저 나온 사이즈", () => {
    const tie = [
      { label: "A", measurements: { 허리: 37 } },
      { label: "B", measurements: { 허리: 39 } },
    ];
    expect(recommendSize({ 허리: 38 }, tie).label).toBe("A");
  });

  test("공통 항목이 하나도 없으면 null", () => {
    expect(recommendSize({ 밑단: 22 }, sizes)).toBeNull();
  });

  test("사이즈 목록이 비어 있으면 오류", () => {
    expect(() => recommendSize({ 허리: 38 }, [])).toThrow("사이즈");
  });
});
