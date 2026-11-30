import { filterByFit } from "../src/index.js";

const reference = { 허리: 38, 총장: 105 };

const products = [
  {
    id: "p1",
    name: "와이드 데님",
    sizes: [
      { label: "M", measurements: { 허리: 39, 총장: 106 } },
      { label: "L", measurements: { 허리: 41, 총장: 108 } },
    ],
  },
  {
    id: "p2",
    name: "슬림 슬랙스",
    sizes: [{ label: "M", measurements: { 허리: 38, 총장: 105.5 } }],
  },
  {
    id: "p3",
    name: "크롭 팬츠",
    sizes: [{ label: "M", measurements: { 허리: 38, 총장: 95 } }],
  },
  {
    id: "p4",
    name: "실측 없는 상품",
    sizes: [{ label: "FREE", measurements: { 밑단: 22 } }],
  },
];

describe("filterByFit", () => {
  test("허용 범위 안의 사이즈가 있는 상품만, 평균 차이가 작은 순으로", () => {
    expect(filterByFit(products, reference)).toEqual([
      { id: "p2", name: "슬림 슬랙스", size: "M", meanDiffCm: 0.3 },
      { id: "p1", name: "와이드 데님", size: "M", meanDiffCm: 1 },
    ]);
  });

  test("한 항목이라도 허용 범위를 넘으면 그 사이즈는 제외", () => {
    const ids = filterByFit(products, reference).map((p) => p.id);
    expect(ids).not.toContain("p3"); // 총장이 10cm 짧음
  });

  test("허용 범위를 넓히면 포함된다", () => {
    const ids = filterByFit(products, reference, { maxDiffCm: 10 }).map((p) => p.id);
    expect(ids).toEqual(["p2", "p1", "p3"]);
  });

  test("공통 측정 항목이 없는 상품은 제외", () => {
    const ids = filterByFit(products, reference, { maxDiffCm: 100 }).map((p) => p.id);
    expect(ids).not.toContain("p4");
  });

  test("상품이 없으면 빈 목록", () => {
    expect(filterByFit([], reference)).toEqual([]);
  });
});
