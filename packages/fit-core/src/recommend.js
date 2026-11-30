/**
 * 기준 옷과 가장 가까운 상품 사이즈를 추천한다.
 */
export function recommendSize(reference, sizes) {
  if (!Array.isArray(sizes) || sizes.length === 0) {
    throw new Error("비교할 사이즈가 없습니다");
  }
  let best = null;
  for (const size of sizes) {
    let total = 0;
    let count = 0;
    for (const name of Object.keys(reference)) {
      if (name in size.measurements) {
        total += Math.abs(size.measurements[name] - reference[name]);
        count += 1;
      }
    }
    if (count === 0) {
      continue;
    }
    const mean = total / count;
    if (best === null || mean < best.mean) {
      best = { label: size.label, mean };
    }
  }
  if (best === null) {
    return null;
  }
  return { label: best.label, meanDiffCm: Math.round(best.mean * 10) / 10 };
}
