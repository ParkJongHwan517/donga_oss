/**
 * 쇼핑몰마다 다른 측정 기준(단면/둘레, inch/cm)을 cm 둘레 기준으로 통일한다.
 */
import { assertFiniteNumber, round1 } from "./validate.js";

/** 단위별 cm 환산 비율 */
export const UNIT_TO_CM = Object.freeze({ cm: 1, inch: 2.54 });

/**
 * @param {number} value 실측값
 * @param {{ unit?: "cm" | "inch", flat?: boolean }} [options]
 *   unit: 입력 단위, flat: 단면 측정값이면 true (둘레 = 단면 × 2)
 * @returns {number} cm 기준 값 (소수 첫째 자리)
 */
export function normalizeMeasurement(value, { unit = "cm", flat = false } = {}) {
  assertFiniteNumber(value, "실측값");
  const ratio = UNIT_TO_CM[unit];
  if (ratio === undefined) {
    throw new Error(`지원하지 않는 단위입니다: ${unit}`);
  }
  return round1(value * ratio * (flat ? 2 : 1));
}
