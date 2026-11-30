import { normalizeMeasurement } from "../src/index.js";

describe("normalizeMeasurement", () => {
  test("cm 둘레 값은 그대로", () => {
    expect(normalizeMeasurement(76)).toBe(76);
  });

  test("단면 값은 둘레로 바꾸기 위해 2배", () => {
    expect(normalizeMeasurement(38, { flat: true })).toBe(76);
  });

  test("inch는 cm로 바꾼다", () => {
    expect(normalizeMeasurement(30, { unit: "inch" })).toBe(76.2);
  });

  test("inch 단면도 cm 둘레로", () => {
    expect(normalizeMeasurement(15, { unit: "inch", flat: true })).toBe(76.2);
  });

  test("소수 첫째 자리로 반올림", () => {
    expect(normalizeMeasurement(12.345)).toBe(12.3);
  });

  test("지원하지 않는 단위는 오류", () => {
    expect(() => normalizeMeasurement(10, { unit: "mm" })).toThrow("단위");
  });

  test("숫자가 아니면 TypeError", () => {
    expect(() => normalizeMeasurement("abc")).toThrow(TypeError);
  });
});
