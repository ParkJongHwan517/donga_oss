// 누적 이벤트로 A/B 실험 리포트(마크다운)를 만든다.
// 사용: node experiments/result-format/report.mjs --events <이벤트 폴더> --out <리포트 파일>
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  DECISION_RULES,
  decide,
  percent,
  summarizeByDate,
  summarizeByVariant,
} from "../../packages/fit-experiment/src/index.js";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

const eventsDir = arg("events", "experiment-data/events");
const outFile = arg("out");
const START = "2026-11-30";
const END = "2026-12-13";

const files = (await readdir(eventsDir)).filter((f) => f.endsWith(".jsonl")).sort();
const events = [];
for (const f of files) {
  const text = await readFile(join(eventsDir, f), "utf8");
  for (const line of text.split("\n")) {
    if (line.trim()) events.push(JSON.parse(line));
  }
}

const total = summarizeByVariant(events);
const daily = summarizeByDate(events);
const variants = ["A", "B"];
const verdict = decide(total, files.length);
const row = (label, s) =>
  s
    ? `| ${label} | ${s.users} | ${s.exposures} | ${percent(s.understandRate)} (${s.understoodYes}/${s.understoodTotal}) | ${percent(s.ctr)} (${s.clicks}/${s.exposures}) |`
    : `| ${label} | 0 | 0 | - | - |`;

const lines = [
  "# A/B 실험 리포트: result_format",
  "",
  `- 실험 기간: ${START} ~ ${END} (기록된 날짜: ${files.length}일, ${files[0]?.replace(".jsonl", "") ?? "-"} ~ ${files.at(-1)?.replace(".jsonl", "") ?? "-"})`,
  "- A: 수치 먼저 `허벅지 +1.5cm (조금 큼)` / B: 문장 먼저 `허벅지 조금 큼 (+1.5cm)`",
  "- 사용자: LLM으로 생성한 가상 페르소나 10명의 행동 시뮬레이션 (실제 사용자 데이터 아님)",
  "",
  "## 누적 지표",
  "",
  "| Variant | 사용자 | 노출 | 이해율 | 상품 클릭률(CTR) |",
  "|---|---|---|---|---|",
  ...variants.map((v) => row(v, total[v])),
  "",
  "## 일별 추이",
  "",
  "| 날짜 | A 이해율 | B 이해율 | A CTR | B CTR | A 노출 | B 노출 |",
  "|---|---|---|---|---|---|---|",
  ...daily.map(({ date, byVariant: d }) =>
    `| ${date} | ${percent(d.A?.understandRate ?? null)} | ${percent(d.B?.understandRate ?? null)} | ${percent(d.A?.ctr ?? null)} | ${percent(d.B?.ctr ?? null)} | ${d.A?.exposures ?? 0} | ${d.B?.exposures ?? 0} |`,
  ),
  "",
  "## Pivot / Persevere 판정",
  "",
  `- 판정: **${verdict.decision}**${verdict.choice ? ` (${verdict.choice} 형식)` : ""}`,
  `- 근거: ${verdict.reason}`,
  `- 사전에 정한 기준: 최소 ${DECISION_RULES.minDays}일, variant별 노출 ${DECISION_RULES.minExposuresPerVariant}회 이상. 이해율 ${DECISION_RULES.understandLiftPp}%p 이상 차이를 의미 있는 차이로 보고, 두 형식 모두 이해율 ${DECISION_RULES.pivotUnderstand * 100}% 미만 또는 클릭률 ${DECISION_RULES.pivotCtr * 100}% 미만이면 Pivot`,
  "",
];

const markdown = lines.join("\n");
if (outFile) {
  await writeFile(outFile, markdown);
}
console.log(markdown);
