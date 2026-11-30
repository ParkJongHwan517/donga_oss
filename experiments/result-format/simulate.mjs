// 하루치 A/B 실험 이벤트를 시뮬레이션해 JSONL 파일로 저장한다.
// 사용: node experiments/result-format/simulate.mjs --date 2026-12-01 --out <이벤트 폴더>
// 같은 날짜 파일이 이미 있으면 덮어쓰지 않는다(하루 한 번만 기록).
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { simulateDay } from "../../packages/fit-experiment/src/index.js";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

const here = new URL("./", import.meta.url);
const root = new URL("../../", import.meta.url);
const date = arg("date");
const outDir = arg("out", "experiment-data/events");

if (!date) {
  console.error("--date YYYY-MM-DD가 필요합니다");
  process.exit(1);
}

const file = join(outDir, `${date}.jsonl`);
if (existsSync(file)) {
  console.log(`${file}이 이미 있어 건너뜁니다.`);
  process.exit(0);
}

const { personas } = JSON.parse(await readFile(new URL("personas.json", here), "utf8"));
const config = JSON.parse(await readFile(new URL("web/flags.json", root), "utf8"));
const events = simulateDay({ date, personas, config });

await mkdir(outDir, { recursive: true });
await writeFile(file, events.map((e) => JSON.stringify(e)).join("\n") + (events.length ? "\n" : ""));
console.log(`${date}: 이벤트 ${events.length}건을 ${file}에 기록했습니다.`);
