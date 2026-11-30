/**
 * FIT core: 기준 옷(Reference outFit)과 상품의 실측 차이를 계산하고 문장으로 바꾼다.
 *
 * 판정 기준은 RFC #22의 결론을 따른다.
 * - 차이 1cm 이하: 거의 비슷함
 * - 1cm 초과 3cm 이하: 조금
 * - 3cm 초과: 많이
 */

import { assertFiniteNumber, round1 } from "./validate.js";

export const NEAR_CM = 1;
export const FAR_CM = 3;

/**
 * 실측 차이(cm)를 사용자가 이해하기 쉬운 문장으로 바꾼다.
 * 양수는 상품이 기준 옷보다 크다는 뜻이다.
 * @param {number} diffCm
 * @returns {string}
 * @throws {TypeError} diffCm이 유한한 숫자가 아닐 때
 */
export function describeDiff(diffCm) {
  assertFiniteNumber(diffCm, "실측 차이");
  const magnitude = Math.abs(diffCm);
  if (magnitude <= NEAR_CM) {
    return "거의 비슷함";
  }
  const degree = magnitude <= FAR_CM ? "조금" : "많이";
  const direction = diffCm > 0 ? "큼" : "작음";
  return `${degree} ${direction}`;
}

/**
 * 두 옷의 공통 측정 항목마다 차이(cm)와 설명을 돌려준다.
 * 한쪽에만 있는 항목은 비교할 수 없으므로 무시한다.
 * @param {Record<string, number>} reference
 * @param {Record<string, number>} product
 * @returns {Record<string, {diffCm: number, summary: string}>}
 */
export function compareGarments(reference, product) {
  const result = {};
  for (const name of Object.keys(reference)) {
    if (!(name in product)) {
      continue;
    }
    const diffCm = round1(product[name] - reference[name]);
    result[name] = { diffCm, summary: describeDiff(diffCm) };
  }
  return result;
}

/**
 * compareGarments의 결과를 한 줄 요약으로 바꾼다.
 * 모든 항목이 비슷하면 같은 핏이라고 알려주고, 아니면 차이 나는 항목만 이름순으로 나열한다.
 * @param {Record<string, {diffCm: number, summary: string}>} comparison
 * @returns {string}
 */
export function summarizeFit(comparison) {
  const names = Object.keys(comparison);
  if (names.length === 0) {
    return "비교할 항목이 없습니다";
  }
  const different = names
    .sort()
    .filter((name) => comparison[name].summary !== "거의 비슷함")
    .map((name) => `${name} ${comparison[name].summary}`);
  if (different.length === 0) {
    return "기준 옷과 거의 같은 핏입니다";
  }
  return different.join(", ");
}

export { normalizeMeasurement } from "./normalize.js";
export { recommendSize } from "./recommend.js";
export { meanAbsDiff, bestSize } from "./metrics.js";
export { fitScore } from "./score.js";
export { parseSizeTable } from "./parse.js";
export { filterByFit } from "./filter.js";
