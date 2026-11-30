/**
 * 쇼핑몰마다 다른 측정 기준(단면/둘레, inch/cm)을 cm 둘레 기준으로 통일한다.
 */
export function normalizeMeasurement(value, { unit = "cm", flat = false } = {}) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`실측값은 숫자여야 합니다: ${value}`);
  }
  let cm;
  if (unit === "cm") {
    cm = value;
  } else if (unit === "inch") {
    cm = value * 2.54;
  } else {
    throw new Error(`지원하지 않는 단위입니다: ${unit}`);
  }
  if (flat) {
    cm = cm * 2;
  }
  return Math.round(cm * 10) / 10;
}
