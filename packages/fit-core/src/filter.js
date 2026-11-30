/**
 * 기준 옷과 핏이 비슷한 상품만 고른다.
 */
import { meanAbsDiff } from "./metrics.js";

export function filterByFit(products, reference, { maxDiffCm = 2 } = {}) {
  const matches = [];
  for (const product of products) {
    let best = null;
    for (const size of product.sizes) {
      const diff = meanAbsDiff(reference, size.measurements);
      if (diff && diff.maxAbs <= maxDiffCm && (best === null || diff.mean < best.mean)) {
        best = { size: size.label, mean: diff.mean };
      }
    }
    if (best) {
      matches.push({
        id: product.id,
        name: product.name,
        size: best.size,
        meanDiffCm: Math.round(best.mean * 10) / 10,
        mean: best.mean,
      });
    }
  }
  matches.sort((a, b) => a.mean - b.mean);
  return matches.map(({ mean, ...rest }) => rest);
}
