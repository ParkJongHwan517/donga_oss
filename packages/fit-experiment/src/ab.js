/**
 * A/B 테스트 variant 할당.
 * 실험 ID와 사용자 ID의 해시로 정하므로, 같은 사용자는 언제 접속해도 같은 variant를 받는다.
 */
import { bucketOf } from "./hash.js";

/**
 * @param {{ id: string, variants: string[], weights?: number[] }} experiment
 * @param {string} userId
 * @returns {string} 할당된 variant
 */
export function assignVariant(experiment, userId) {
  const { id, variants } = experiment;
  if (!Array.isArray(variants) || variants.length === 0) {
    throw new Error(`실험 ${id}에 variant가 없습니다`);
  }
  const weights = experiment.weights ?? variants.map(() => 100 / variants.length);
  const total = weights.reduce((sum, w) => sum + w, 0);
  const point = (bucketOf(`${id}:${userId}`) / 100) * total;

  let cumulative = 0;
  for (let i = 0; i < variants.length; i += 1) {
    cumulative += weights[i];
    if (point < cumulative) {
      return variants[i];
    }
  }
  return variants[variants.length - 1];
}
