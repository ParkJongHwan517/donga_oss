/**
 * 실험 이벤트 추적.
 * 이벤트를 어디에 저장할지는 sink 함수로 주입한다(브라우저 localStorage, 파일, 서버 등).
 */

export const EVENTS = Object.freeze({
  EXPOSURE: "experiment_exposure",
  COMPARE: "compare_submitted",
  UNDERSTOOD: "result_understood",
  SHOP_CLICK: "shop_click",
});

const KNOWN_EVENTS = new Set(Object.values(EVENTS));

/**
 * @param {{
 *   sink: (event: object) => void,
 *   userId: string,
 *   experimentId: string,
 *   variant: string,
 *   now?: () => string,
 * }} options
 */
export function createTracker({ sink, userId, experimentId, variant, now }) {
  if (typeof sink !== "function") {
    throw new TypeError("sink 함수가 필요합니다");
  }
  const clock = now ?? (() => new Date().toISOString());

  return {
    /**
     * @param {string} name EVENTS 중 하나
     * @param {Record<string, unknown>} [props]
     */
    track(name, props = {}) {
      if (!KNOWN_EVENTS.has(name)) {
        throw new Error(`알 수 없는 이벤트: ${name}`);
      }
      const event = { name, userId, experimentId, variant, at: clock(), props };
      sink(event);
      return event;
    },
  };
}
