/**
 * 사이즈표 텍스트를 사이즈별 실측 목록으로 바꾼다.
 */
export function parseSizeTable(text) {
  const lines = String(text)
    .split("\n")
    .map((line, i) => ({ number: i + 1, cells: line.trim().split(/[\s,]+/).filter(Boolean) }))
    .filter((line) => line.cells.length > 0);
  if (lines.length === 0) {
    throw new Error("사이즈표 내용이 없습니다");
  }
  const names = lines[0].cells.slice(1);
  const result = [];
  for (const line of lines.slice(1)) {
    if (line.cells.length !== names.length + 1) {
      throw new Error(`${line.number}번째 줄의 열 개수가 머리글과 다릅니다`);
    }
    const measurements = {};
    for (let i = 0; i < names.length; i += 1) {
      const value = Number(line.cells[i + 1]);
      if (!Number.isFinite(value)) {
        throw new Error(`${line.number}번째 줄에 숫자가 아닌 값이 있습니다: ${line.cells[i + 1]}`);
      }
      measurements[names[i]] = value;
    }
    result.push({ label: line.cells[0], measurements });
  }
  return result;
}
