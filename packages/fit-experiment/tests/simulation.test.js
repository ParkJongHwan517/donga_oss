import {
  EVENTS,
  clickProbability,
  createRandom,
  percent,
  simulateDay,
  summarizeByDate,
  summarizeByVariant,
  understandProbability,
} from "../src/index.js";

const config = {
  flags: {
    ab_result_format: { enabled: true, rollout: 100 },
    shop_button: { enabled: true, rollout: 100 },
  },
  experiments: {
    result_format: { id: "result_format", flag: "ab_result_format", variants: ["A", "B"], weights: [50, 50] },
  },
};

const personas = [
  { id: "p1", traits: { numeracy: 0.9, purchaseIntent: 0.8, visitsPerDay: 3 } },
  { id: "p2", traits: { numeracy: 0.1, purchaseIntent: 0.5, visitsPerDay: 2 } },
  { id: "p3", traits: { numeracy: 0.5, purchaseIntent: 0.2, visitsPerDay: 0.5 } },
];

describe("createRandom", () => {
  test("같은 시드는 같은 수열", () => {
    const a = createRandom(42);
    const b = createRandom(42);
    for (let i = 0; i < 10; i += 1) expect(a()).toBe(b());
  });

  test("0 이상 1 미만", () => {
    const r = createRandom(7);
    for (let i = 0; i < 1000; i += 1) {
      const x = r();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe("행동 확률 (가정)", () => {
  test("숫자에 익숙하면 A가, 익숙하지 않으면 B가 이해하기 쉽다", () => {
    const numbersFan = { numeracy: 0.95 };
    const wordsFan = { numeracy: 0.1 };
    expect(understandProbability("A", numbersFan)).toBeGreaterThan(understandProbability("A", wordsFan));
    expect(understandProbability("B", wordsFan)).toBeGreaterThan(understandProbability("A", wordsFan));
  });

  test("확률은 0.98을 넘지 않는다", () => {
    expect(understandProbability("A", { numeracy: 2 })).toBe(0.98);
  });

  test("이해했을 때 클릭 확률이 더 높다", () => {
    const t = { purchaseIntent: 0.6 };
    expect(clickProbability(t, true)).toBeGreaterThan(clickProbability(t, false));
    expect(clickProbability({ purchaseIntent: 5 }, true)).toBe(0.95);
  });
});

describe("simulateDay", () => {
  test("같은 날짜는 같은 결과 (재현 가능)", () => {
    const a = simulateDay({ date: "2026-12-01", personas, config });
    const b = simulateDay({ date: "2026-12-01", personas, config });
    expect(a).toEqual(b);
  });

  test("날짜가 다르면 결과가 달라질 수 있다", () => {
    const a = simulateDay({ date: "2026-12-01", personas, config });
    const b = simulateDay({ date: "2026-12-02", personas, config });
    expect(a).not.toEqual(b);
  });

  test("세션마다 비교, 노출, 이해 응답 이벤트가 생기고 사용자는 항상 같은 variant", () => {
    const events = simulateDay({ date: "2026-12-03", personas, config });
    const p1 = events.filter((e) => e.userId === "p1");
    const sessions = new Set(p1.map((e) => e.session));
    expect(sessions.size).toBe(3);
    expect(p1.filter((e) => e.name === EVENTS.EXPOSURE)).toHaveLength(3);
    expect(p1.filter((e) => e.name === EVENTS.UNDERSTOOD)).toHaveLength(3);
    expect(new Set(p1.map((e) => e.variant)).size).toBe(1);
    expect(events.every((e) => e.at.startsWith("2026-12-03T"))).toBe(true);
  });

  test("실험 플래그가 꺼지면 노출 이벤트가 없고 모두 A", () => {
    const off = { ...config, flags: { ...config.flags, ab_result_format: { enabled: false } } };
    const events = simulateDay({ date: "2026-12-03", personas, config: off });
    expect(events.some((e) => e.name === EVENTS.EXPOSURE)).toBe(false);
    expect(events.every((e) => e.variant === "A")).toBe(true);
  });

  test("상품 버튼 플래그가 꺼지면 클릭 이벤트가 없다", () => {
    const noShop = { ...config, flags: { ...config.flags, shop_button: { enabled: false } } };
    for (const date of ["2026-12-01", "2026-12-02", "2026-12-03"]) {
      const events = simulateDay({ date, personas, config: noShop });
      expect(events.some((e) => e.name === EVENTS.SHOP_CLICK)).toBe(false);
    }
  });

  test("잘못된 날짜 형식은 오류", () => {
    expect(() => simulateDay({ date: "12/01", personas, config })).toThrow("날짜 형식");
  });
});

describe("analysis", () => {
  const events = [
    { name: EVENTS.EXPOSURE, userId: "u1", variant: "A", at: "2026-12-01T10:00:00+09:00" },
    { name: EVENTS.UNDERSTOOD, userId: "u1", variant: "A", at: "2026-12-01T10:00:01+09:00", props: { answer: true } },
    { name: EVENTS.SHOP_CLICK, userId: "u1", variant: "A", at: "2026-12-01T10:00:02+09:00" },
    { name: EVENTS.EXPOSURE, userId: "u2", variant: "B", at: "2026-12-02T10:00:00+09:00" },
    { name: EVENTS.UNDERSTOOD, userId: "u2", variant: "B", at: "2026-12-02T10:00:01+09:00", props: { answer: false } },
    { name: EVENTS.COMPARE, userId: "u3", variant: "B", at: "2026-12-02T11:00:00+09:00" },
  ];

  test("variant별 이해율과 클릭률", () => {
    const s = summarizeByVariant(events);
    expect(s.A).toMatchObject({ users: 1, exposures: 1, understoodYes: 1, understoodTotal: 1, clicks: 1 });
    expect(s.A.understandRate).toBe(1);
    expect(s.A.ctr).toBe(1);
    expect(s.B).toMatchObject({ users: 2, exposures: 1, understoodYes: 0, understoodTotal: 1, clicks: 0 });
    expect(s.B.ctr).toBe(0);
  });

  test("분모가 0이면 null", () => {
    const s = summarizeByVariant([{ name: EVENTS.COMPARE, userId: "u", variant: "A", at: "2026-12-01T00:00:00" }]);
    expect(s.A.understandRate).toBeNull();
    expect(s.A.ctr).toBeNull();
  });

  test("날짜별 집계는 날짜순", () => {
    const daily = summarizeByDate(events);
    expect(daily.map((d) => d.date)).toEqual(["2026-12-01", "2026-12-02"]);
    expect(daily[1].byVariant.B.exposures).toBe(1);
  });

  test("percent", () => {
    expect(percent(0.5)).toBe("50.0%");
    expect(percent(null)).toBe("-");
  });
});
