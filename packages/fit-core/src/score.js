/**
 * 비교 결과를 0~100점 핏 점수로 바꾼다.
 */
import { clamp } from "./validate.js";

export const MAX_SCORE = 100;
/** 평균 차이 1cm마다 깎이는 점수 */
export const POINTS_PER_CM = 10;

/**
 * @param {Record<string, { diffCm: number }>} comparison compareGarments의 결과
 * @returns {number | null} 0~100 정수. 비교 항목이 없으면 null
 */
export function fitScore(comparison) {
  const diffs = Object.values(comparison).map((item) => Math.abs(item.diffCm));
  if (diffs.length === 0) {
    return null;
  }
  const meanDiff = diffs.reduce((sum, d) => sum + d, 0) / diffs.length;
  return Math.round(clamp(MAX_SCORE - meanDiff * POINTS_PER_CM, 0, MAX_SCORE));
}
