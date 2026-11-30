/**
 * 사이즈표 텍스트를 사이즈별 실측 목록으로 바꾼다.
 *
 * 형식 (구분자: 공백, 탭, 쉼표)
 *   사이즈 허리 총장 허벅지
 *   M      38   105  30
 *   L      40   106  31.5
 */

const SEPARATOR = /[\s,]+/;

/**
 * 비어 있지 않은 줄을 원래 줄 번호와 함께 칸으로 나눈다.
 * @param {string} text
 * @returns {Array<{ number: number, cells: string[] }>}
 */
function tokenize(text) {
  return String(text)
    .split("\n")
    .map((line, i) => ({ number: i + 1, cells: line.trim().split(SEPARATOR).filter(Boolean) }))
    .filter((line) => line.cells.length > 0);
}

/**
 * 데이터 한 줄을 { label, measurements }로 바꾼다.
 * @param {{ number: number, cells: string[] }} line
 * @param {string[]} names 측정 항목 이름
 */
function parseRow(line, names) {
  const [label, ...values] = line.cells;
  if (values.length !== names.length) {
    throw new Error(`${line.number}번째 줄의 열 개수가 머리글과 다릅니다`);
  }
  const measurements = {};
  names.forEach((name, i) => {
    const value = Number(values[i]);
    if (!Number.isFinite(value)) {
      throw new Error(`${line.number}번째 줄에 숫자가 아닌 값이 있습니다: ${values[i]}`);
    }
    measurements[name] = value;
  });
  return { label, measurements };
}

/**
 * @param {string} text 사이즈표 텍스트
 * @returns {Array<{ label: string, measurements: Record<string, number> }>}
 */
export function parseSizeTable(text) {
  const [header, ...rows] = tokenize(text);
  if (!header) {
    throw new Error("사이즈표 내용이 없습니다");
  }
  const names = header.cells.slice(1);
  return rows.map((row) => parseRow(row, names));
}
