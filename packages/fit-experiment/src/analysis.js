/**
 * 실험 이벤트 집계.
 */
import { EVENTS } from "./events.js";

const rate = (numerator, denominator) => (denominator === 0 ? null : numerator / denominator);

/**
 * variant별 핵심 지표를 계산한다.
 * - 이해율 = "이해했다" 응답 / 이해 질문 응답
 * - 클릭률(CTR) = 상품 보러가기 클릭 / 노출
 * @param {object[]} events
 * @returns {Record<string, {users: number, exposures: number, understoodYes: number, understoodTotal: number, clicks: number, understandRate: number|null, ctr: number|null}>}
 */
export function summarizeByVariant(events) {
  const result = {};
  const usersByVariant = {};

  for (const event of events) {
    const v = event.variant;
    result[v] ??= { users: 0, exposures: 0, understoodYes: 0, understoodTotal: 0, clicks: 0 };
    usersByVariant[v] ??= new Set();
    usersByVariant[v].add(event.userId);

    if (event.name === EVENTS.EXPOSURE) {
      result[v].exposures += 1;
    } else if (event.name === EVENTS.UNDERSTOOD) {
      result[v].understoodTotal += 1;
      if (event.props?.answer === true) {
        result[v].understoodYes += 1;
      }
    } else if (event.name === EVENTS.SHOP_CLICK) {
      result[v].clicks += 1;
    }
  }

  for (const [v, stats] of Object.entries(result)) {
    stats.users = usersByVariant[v].size;
    stats.understandRate = rate(stats.understoodYes, stats.understoodTotal);
    stats.ctr = rate(stats.clicks, stats.exposures);
  }
  return result;
}

/**
 * 날짜(YYYY-MM-DD)별로 나눠서 집계한다.
 * @param {object[]} events
 * @returns {Array<{ date: string, byVariant: ReturnType<typeof summarizeByVariant> }>}
 */
export function summarizeByDate(events) {
  const groups = new Map();
  for (const event of events) {
    const date = event.at.slice(0, 10);
    if (!groups.has(date)) {
      groups.set(date, []);
    }
    groups.get(date).push(event);
  }
  return [...groups.keys()].sort().map((date) => ({ date, byVariant: summarizeByVariant(groups.get(date)) }));
}

/**
 * 비율을 퍼센트 문자열로
 * @param {number|null} value
 */
export function percent(value) {
  return value === null ? "-" : `${(value * 100).toFixed(1)}%`;
}
