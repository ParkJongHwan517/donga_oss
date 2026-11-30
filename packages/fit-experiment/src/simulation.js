/**
 * 페르소나 행동 시뮬레이션.
 *
 * 같은 날짜와 페르소나로 돌리면 언제나 같은 결과가 나오도록 시드 기반 난수를 쓴다.
 * 행동 확률은 페르소나의 성향 값(traits)에서 계산하며, 그 계산식은 실험의 "가정"이다.
 */
import { assignVariant } from "./ab.js";
import { EVENTS, createTracker } from "./events.js";
import { isEnabled } from "./flags.js";
import { fnv1a32 } from "./hash.js";

/**
 * 시드 기반 난수 생성기 (mulberry32)
 * @param {number} seed
 * @returns {() => number} 0 이상 1 미만
 */
export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * 결과를 이해할 확률 (가정)
 * - A(수치 먼저): 숫자에 익숙할수록 이해하기 쉽다.
 * - B(문장 먼저): 숫자에 익숙하지 않은 사람에게 특히 쉽고, 숫자에 익숙한 사람에게도 크게 불리하지 않다.
 * @param {"A" | "B"} variant
 * @param {{ numeracy: number }} traits
 */
export function understandProbability(variant, traits) {
  const fit = variant === "A" ? traits.numeracy : 1 - 0.5 * traits.numeracy;
  return clamp(0.45 + 0.5 * fit, 0, 0.98);
}

/**
 * 상품 보러가기를 누를 확률 (가정): 구매 의향이 높고, 결과를 이해했을수록 높다.
 * @param {{ purchaseIntent: number }} traits
 * @param {boolean} understood
 */
export function clickProbability(traits, understood) {
  return clamp(traits.purchaseIntent * (understood ? 0.7 : 0.25), 0, 0.95);
}

/**
 * 하루치 이벤트를 만든다.
 * @param {{
 *   date: string,                       // YYYY-MM-DD (KST 기준 날짜)
 *   personas: Array<{ id: string, traits: { numeracy: number, purchaseIntent: number, visitsPerDay: number } }>,
 *   config: { flags: object, experiments: object },
 *   experimentId?: string,
 * }} options
 * @returns {object[]} 이벤트 목록 (시간순)
 */
export function simulateDay({ date, personas, config, experimentId = "result_format" }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`날짜 형식이 올바르지 않습니다: ${date}`);
  }
  const experiment = config.experiments[experimentId];
  const events = [];

  for (const persona of personas) {
    const random = createRandom(fnv1a32(`${date}:${persona.id}`));
    const inExperiment = isEnabled(experiment.flag, config, persona.id);
    const variant = inExperiment ? assignVariant(experiment, persona.id) : "A";

    const visits = persona.traits.visitsPerDay;
    const sessions = Math.floor(visits) + (random() < visits - Math.floor(visits) ? 1 : 0);

    for (let s = 0; s < sessions; s += 1) {
      const hour = 9 + Math.floor(random() * 15); // 09~23시
      const minute = Math.floor(random() * 60);
      let second = 0;
      const now = () => {
        const hh = String(hour).padStart(2, "0");
        const mm = String(minute).padStart(2, "0");
        const ss = String(second++).padStart(2, "0");
        return `${date}T${hh}:${mm}:${ss}+09:00`;
      };
      const tracker = createTracker({
        sink: (event) => events.push({ ...event, session: `${date}-${persona.id}-${s + 1}` }),
        userId: persona.id,
        experimentId: experiment.id,
        variant,
        now,
      });

      tracker.track(EVENTS.COMPARE, { itemCount: 5 });
      if (inExperiment) {
        tracker.track(EVENTS.EXPOSURE);
      }
      const understood = random() < understandProbability(variant, persona.traits);
      tracker.track(EVENTS.UNDERSTOOD, { answer: understood });
      if (isEnabled("shop_button", config, persona.id)) {
        if (random() < clickProbability(persona.traits, understood)) {
          tracker.track(EVENTS.SHOP_CLICK);
        }
      }
    }
  }

  return events.sort((a, b) => a.at.localeCompare(b.at));
}
