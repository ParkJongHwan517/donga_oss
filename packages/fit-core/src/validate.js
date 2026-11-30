/**
 * 입력 검증 공통 함수.
 */

/**
 * 유한한 숫자가 아니면 TypeError를 던진다.
 * @param {unknown} value
 * @param {string} label 오류 메시지에 쓸 값 이름
 * @returns {number}
 */
export function assertFiniteNumber(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${label}은 숫자여야 합니다: ${value}`);
  }
  return value;
}

/**
 * 값을 min~max 범위로 제한한다.
 * @param {number} value
 * @param {number} min
 * @param {number} max
 */
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * 소수 첫째 자리로 반올림한다.
 * @param {number} value
 */
export function round1(value) {
  return Math.round(value * 10) / 10;
}
