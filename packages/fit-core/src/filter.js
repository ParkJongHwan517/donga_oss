/**
 * 기준 옷과 핏이 비슷한 상품만 고른다 (8주차 Fit 기반 검색).
 */
import { bestSize } from "./metrics.js";
import { round1 } from "./validate.js";

/**
 * 모든 공통 항목의 차이가 maxDiffCm 이내인 사이즈가 있는 상품만 남기고,
 * 그 사이즈의 평균 차이가 작은 순으로 정렬한다.
 * @param {Array<{ id: string, name: string, sizes: Array<{ label: string, measurements: Record<string, number> }> }>} products
 * @param {Record<string, number>} reference 기준 옷 실측
 * @param {{ maxDiffCm?: number }} [options] 항목별 허용 차이 (기본 2cm)
 * @returns {Array<{ id: string, name: string, size: string, meanDiffCm: number }>}
 */
export function filterByFit(products, reference, { maxDiffCm = 2 } = {}) {
  return products
    .map((product) => ({
      product,
      best: bestSize(reference, product.sizes, (diff) => diff.maxAbs <= maxDiffCm),
    }))
    .filter(({ best }) => best !== null)
    .sort((a, b) => a.best.mean - b.best.mean)
    .map(({ product, best }) => ({
      id: product.id,
      name: product.name,
      size: best.label,
      meanDiffCm: round1(best.mean),
    }));
}
