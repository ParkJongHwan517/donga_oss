import {
  EVENTS,
  assignVariant,
  bucketOf,
  createTracker,
  evaluateFlags,
  fnv1a32,
  formatItem,
  isEnabled,
  parseEnvOverrides,
  signedCm,
} from "../src/index.js";

const config = {
  flags: {
    ab_result_format: { enabled: true, rollout: 100 },
    shop_button: { enabled: true, rollout: 0, targetUsers: ["vip"] },
    killed: { enabled: false, rollout: 100, targetUsers: ["vip"] },
    half: { enabled: true, rollout: 50 },
  },
};

describe("hash", () => {
  test("같은 입력은 같은 해시", () => {
    expect(fnv1a32("user-1")).toBe(fnv1a32("user-1"));
    expect(fnv1a32("user-1")).not.toBe(fnv1a32("user-2"));
  });

  test("버킷은 0~99", () => {
    for (let i = 0; i < 500; i += 1) {
      const b = bucketOf(`u${i}`);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThan(100);
    }
  });
});

describe("parseEnvOverrides", () => {
  test("FIT_FLAG_ 접두사의 on/off 값만 읽는다", () => {
    expect(
      parseEnvOverrides({
        FIT_FLAG_SHOP_BUTTON: "off",
        FIT_FLAG_HALF: "ON",
        FIT_FLAG_WEIRD: "maybe",
        OTHER: "on",
      }),
    ).toEqual({ shop_button: false, half: true });
  });

  test("값이 없으면 빈 객체", () => {
    expect(parseEnvOverrides()).toEqual({});
    expect(parseEnvOverrides({ FIT_FLAG_X: undefined })).toEqual({});
  });
});

describe("isEnabled", () => {
  test("환경 변수 override가 가장 우선한다", () => {
    expect(isEnabled("killed", config, "vip", { killed: true })).toBe(true);
    expect(isEnabled("ab_result_format", config, "u", { ab_result_format: false })).toBe(false);
  });

  test("enabled=false면 대상 사용자도 꺼진다", () => {
    expect(isEnabled("killed", config, "vip")).toBe(false);
  });

  test("대상 사용자는 rollout이 0%여도 켜진다", () => {
    expect(isEnabled("shop_button", config, "vip")).toBe(true);
    expect(isEnabled("shop_button", config, "someone")).toBe(false);
  });

  test("없는 플래그는 꺼짐", () => {
    expect(isEnabled("nope", config, "u")).toBe(false);
  });

  test("rollout 50%는 대략 절반에게 켜지고, 같은 사용자는 항상 같은 결과", () => {
    let on = 0;
    for (let i = 0; i < 1000; i += 1) {
      const id = `user-${i}`;
      const first = isEnabled("half", config, id);
      expect(isEnabled("half", config, id)).toBe(first);
      if (first) on += 1;
    }
    expect(on).toBeGreaterThan(400);
    expect(on).toBeLessThan(600);
  });

  test("rollout이 없으면 100%로 본다", () => {
    expect(isEnabled("f", { flags: { f: { enabled: true } } }, "u")).toBe(true);
  });
});

describe("evaluateFlags", () => {
  test("모든 플래그를 평가한다", () => {
    const flags = evaluateFlags(config, "vip", { half: false });
    expect(flags).toEqual({ ab_result_format: true, shop_button: true, killed: false, half: false });
  });

  test("플래그가 없는 설정", () => {
    expect(evaluateFlags({}, "u")).toEqual({});
  });
});

describe("assignVariant", () => {
  const experiment = { id: "result_format", variants: ["A", "B"], weights: [50, 50] };

  test("같은 사용자는 언제나 같은 variant (할당 일관성)", () => {
    for (let i = 0; i < 200; i += 1) {
      const id = `user-${i}`;
      const v = assignVariant(experiment, id);
      for (let k = 0; k < 5; k += 1) {
        expect(assignVariant(experiment, id)).toBe(v);
      }
    }
  });

  test("50:50 가중치면 대략 반반으로 나뉜다", () => {
    const counts = { A: 0, B: 0 };
    for (let i = 0; i < 2000; i += 1) {
      counts[assignVariant(experiment, `user-${i}`)] += 1;
    }
    expect(counts.A).toBeGreaterThan(850);
    expect(counts.B).toBeGreaterThan(850);
  });

  test("가중치 100:0이면 모두 A", () => {
    const allA = { id: "x", variants: ["A", "B"], weights: [100, 0] };
    for (let i = 0; i < 100; i += 1) {
      expect(assignVariant(allA, `u${i}`)).toBe("A");
    }
  });

  test("가중치가 없으면 균등 분배", () => {
    const even = { id: "y", variants: ["A", "B", "C"] };
    const seen = new Set();
    for (let i = 0; i < 300; i += 1) seen.add(assignVariant(even, `u${i}`));
    expect([...seen].sort()).toEqual(["A", "B", "C"]);
  });

  test("variant가 없으면 오류", () => {
    expect(() => assignVariant({ id: "z", variants: [] }, "u")).toThrow("variant가 없습니다");
  });
});

describe("createTracker", () => {
  test("이벤트에 사용자, 실험, variant, 시각을 담아 sink로 보낸다", () => {
    const sink = [];
    const tracker = createTracker({
      sink: (e) => sink.push(e),
      userId: "u1",
      experimentId: "result_format",
      variant: "B",
      now: () => "2026-12-01T00:00:00.000Z",
    });

    tracker.track(EVENTS.EXPOSURE);
    tracker.track(EVENTS.SHOP_CLICK, { productId: "p1" });

    expect(sink).toEqual([
      {
        name: "experiment_exposure",
        userId: "u1",
        experimentId: "result_format",
        variant: "B",
        at: "2026-12-01T00:00:00.000Z",
        props: {},
      },
      {
        name: "shop_click",
        userId: "u1",
        experimentId: "result_format",
        variant: "B",
        at: "2026-12-01T00:00:00.000Z",
        props: { productId: "p1" },
      },
    ]);
  });

  test("now를 주지 않으면 현재 시각을 ISO 문자열로 기록", () => {
    const tracker = createTracker({ sink: () => {}, userId: "u", experimentId: "e", variant: "A" });
    expect(tracker.track(EVENTS.COMPARE).at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  test("알 수 없는 이벤트와 sink 누락은 오류", () => {
    const tracker = createTracker({ sink: () => {}, userId: "u", experimentId: "e", variant: "A" });
    expect(() => tracker.track("click_anything")).toThrow("알 수 없는 이벤트");
    expect(() => createTracker({ userId: "u" })).toThrow(TypeError);
  });
});

describe("format", () => {
  test("signedCm은 부호와 소수 한 자리", () => {
    expect(signedCm(1.5)).toBe("+1.5cm");
    expect(signedCm(-4)).toBe("-4cm");
    expect(signedCm(0)).toBe("0cm");
    expect(signedCm(0.04)).toBe("0cm");
  });

  test("A는 수치 먼저, B는 문장 먼저", () => {
    const item = { diffCm: 1.5, summary: "조금 큼" };
    expect(formatItem("허벅지", item, "A")).toBe("허벅지 +1.5cm (조금 큼)");
    expect(formatItem("허벅지", item, "B")).toBe("허벅지 조금 큼 (+1.5cm)");
  });

  test("알 수 없는 variant는 오류", () => {
    expect(() => formatItem("허리", { diffCm: 0, summary: "거의 비슷함" }, "C")).toThrow();
  });
});
