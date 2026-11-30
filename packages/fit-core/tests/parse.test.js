import { parseSizeTable } from "../src/index.js";

describe("parseSizeTable", () => {
  test("첫 줄은 항목 이름, 다음 줄부터 사이즈별 실측", () => {
    const text = ["사이즈 허리 총장 허벅지", "M 38 105 30", "L 40 106 31.5"].join("\n");

    expect(parseSizeTable(text)).toEqual([
      { label: "M", measurements: { 허리: 38, 총장: 105, 허벅지: 30 } },
      { label: "L", measurements: { 허리: 40, 총장: 106, 허벅지: 31.5 } },
    ]);
  });

  test("탭, 여러 칸 공백, 쉼표로 구분해도 된다", () => {
    const text = "사이즈\t허리,  총장\nS\t36,  100";
    expect(parseSizeTable(text)).toEqual([{ label: "S", measurements: { 허리: 36, 총장: 100 } }]);
  });

  test("빈 줄과 앞뒤 공백은 무시한다", () => {
    const text = "\n  사이즈 허리  \n\n  M 38 \n";
    expect(parseSizeTable(text)).toEqual([{ label: "M", measurements: { 허리: 38 } }]);
  });

  test("머리글만 있으면 빈 목록", () => {
    expect(parseSizeTable("사이즈 허리 총장")).toEqual([]);
  });

  test("내용이 없으면 오류", () => {
    expect(() => parseSizeTable("   ")).toThrow("사이즈표");
  });

  test("열 개수가 맞지 않으면 줄 번호와 함께 오류", () => {
    const text = "사이즈 허리 총장\nM 38 105\nL 40";
    expect(() => parseSizeTable(text)).toThrow("3번째 줄");
  });

  test("숫자가 아닌 값은 줄 번호와 함께 오류", () => {
    const text = "사이즈 허리\nM 삼십팔";
    expect(() => parseSizeTable(text)).toThrow("2번째 줄");
  });
});
