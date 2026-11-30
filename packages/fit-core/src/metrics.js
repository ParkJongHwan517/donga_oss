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
