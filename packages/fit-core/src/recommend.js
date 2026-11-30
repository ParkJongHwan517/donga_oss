/**
 * 기준 옷과 가장 가까운 상품 사이즈를 추천한다.
 */
import { meanAbsDiff } from "./metrics.js";
import { round1 } from "./validate.js";

/**
 * @param {Record<string, number>} reference 기준 옷 실측
 * @param {Array<{ label: string, measurements: Record<string, number> }>} sizes 상품 사이즈별 실측
 * @returns {{ label: string, meanDiffCm: number } | null} 공통 항목이 있는 사이즈가 없으면 null
 */
export function recommendSize(reference, sizes) {
  if (!Array.isArray(sizes) || sizes.length === 0) {
    throw new Error("비교할 사이즈가 없습니다");
  }
  let best = null;
  for (const size of sizes) {
    const diff = meanAbsDiff(reference, size.measurements);
    if (diff && (best === null || diff.mean < best.mean)) {
      best = { label: size.label, mean: diff.mean };
    }
  }
  return best && { label: best.label, meanDiffCm: round1(best.mean) };
}
