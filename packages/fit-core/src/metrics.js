/**
 * 실측 비교 지표.
 */

/**
 * 두 측정값 묶음의 공통 항목에 대해 절대 차이의 평균을 구한다.
 * @param {Record<string, number>} reference
 * @param {Record<string, number>} measurements
 * @returns {{ mean: number, count: number, maxAbs: number } | null} 공통 항목이 없으면 null
 */
export function meanAbsDiff(reference, measurements) {
  let total = 0;
  let count = 0;
  let maxAbs = 0;
  for (const name of Object.keys(reference)) {
    if (!(name in measurements)) {
      continue;
    }
    const abs = Math.abs(measurements[name] - reference[name]);
    total += abs;
    maxAbs = Math.max(maxAbs, abs);
    count += 1;
  }
  return count === 0 ? null : { mean: total / count, count, maxAbs };
}

/**
 * 기준 옷과 평균 차이가 가장 작은 사이즈를 고른다. 차이가 같으면 먼저 나온 사이즈.
 * @param {Record<string, number>} reference
 * @param {Array<{ label: string, measurements: Record<string, number> }>} sizes
 * @param {(diff: { mean: number, count: number, maxAbs: number }) => boolean} [accept]
 *   후보로 인정할 조건 (기본: 공통 항목이 있으면 모두 인정)
 * @returns {{ label: string, mean: number } | null}
 */
export function bestSize(reference, sizes, accept = () => true) {
  let best = null;
  for (const size of sizes) {
    const diff = meanAbsDiff(reference, size.measurements);
    if (diff && accept(diff) && (best === null || diff.mean < best.mean)) {
      best = { label: size.label, mean: diff.mean };
    }
  }
  return best;
}
