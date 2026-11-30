/**
 * A/B 실험의 두 가지 결과 표시 형식 (RFC #22).
 * - A: 수치 먼저  → "허벅지 +1.5cm (조금 큼)"
 * - B: 문장 먼저  → "허벅지 조금 큼 (+1.5cm)"
 */

/**
 * @param {number} diffCm
 * @returns {string} 부호가 붙은 cm 표기
 */
export function signedCm(diffCm) {
  const rounded = Math.round(diffCm * 10) / 10;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded}cm`;
}

/**
 * @param {string} name 측정 항목 이름
 * @param {{ diffCm: number, summary: string }} item
 * @param {"A" | "B"} variant
 * @returns {string}
 */
export function formatItem(name, item, variant) {
  const cm = signedCm(item.diffCm);
  if (variant === "A") {
    return `${name} ${cm} (${item.summary})`;
  }
  if (variant === "B") {
    return `${name} ${item.summary} (${cm})`;
  }
  throw new Error(`알 수 없는 variant: ${variant}`);
}
