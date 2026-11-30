/**
 * 비교 결과를 0~100점 핏 점수로 바꾼다.
 */
export function fitScore(comparison) {
  const items = Object.values(comparison);
  if (items.length === 0) {
    return null;
  }
  let total = 0;
  for (const item of items) {
    total += Math.abs(item.diffCm);
  }
  const score = 100 - (total / items.length) * 10;
  return Math.round(Math.min(100, Math.max(0, score)));
}
