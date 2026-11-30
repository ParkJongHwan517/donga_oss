import { compareGarments, describeDiff, summarizeFit } from "../src/index.js";

describe("describeDiff", () => {
  test.each([
    [0, "거의 비슷함"],
    [1, "거의 비슷함"],
    [-1, "거의 비슷함"],
    [1.5, "조금 큼"],
    [-3, "조금 작음"],
    [3.1, "많이 큼"],
    [-5, "많이 작음"],
  ])("차이 %p cm는 '%s'", (diff, expected) => {
    expect(describeDiff(diff)).toBe(expected);
  });

  test.each([["abc"], [undefined], [NaN], [Infinity]])(
    "숫자가 아닌 값 %p는 TypeError를 던진다",
    (value) => {
      expect(() => describeDiff(value)).toThrow(TypeError);
    },
  );
});

describe("compareGarments 입력 검증", () => {
  test("실측값이 숫자가 아니면 TypeError를 던진다", () => {
    expect(() => compareGarments({ 허리: 38 }, { 허리: undefined })).toThrow(TypeError);
  });
});

describe("compareGarments", () => {
  test("공통 항목마다 차이와 설명을 돌려준다", () => {
    const result = compareGarments(
      { 허리: 38, 총장: 105, 허벅지: 30 },
      { 허리: 38.5, 총장: 106, 허벅지: 31.5 },
    );

    expect(result).toEqual({
      허리: { diffCm: 0.5, summary: "거의 비슷함" },
      총장: { diffCm: 1, summary: "거의 비슷함" },
      허벅지: { diffCm: 1.5, summary: "조금 큼" },
    });
  });

  test("한쪽에만 있는 항목은 무시한다", () => {
    const result = compareGarments({ 허리: 38, 밑위: 30 }, { 허리: 38, 밑단: 22 });

    expect(Object.keys(result)).toEqual(["허리"]);
  });
});

describe("summarizeFit", () => {
  test("모든 항목이 비슷하면 같은 핏이라고 알려준다", () => {
    const comparison = compareGarments({ 허리: 38, 총장: 105 }, { 허리: 38.4, 총장: 105.8 });

    expect(summarizeFit(comparison)).toBe("기준 옷과 거의 같은 핏입니다");
  });

  test("차이 나는 항목만 이름순으로 나열한다", () => {
    const comparison = compareGarments(
      { 허리: 38, 총장: 105, 허벅지: 30 },
      { 허리: 38.5, 총장: 101, 허벅지: 31.5 },
    );

    expect(summarizeFit(comparison)).toBe("총장 많이 작음, 허벅지 조금 큼");
  });

  test("비교할 항목이 없으면 안내한다", () => {
    expect(summarizeFit({})).toBe("비교할 항목이 없습니다");
  });
});
