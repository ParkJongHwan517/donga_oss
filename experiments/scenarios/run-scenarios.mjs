// 페르소나별 사용자 시나리오를 실제 FIT 코드로 실행하고, 각 페르소나가 보게 되는 화면 결과를 만든다.
// 사용: node experiments/scenarios/run-scenarios.mjs [--out results.md] [--json results.json]
import { readFile, writeFile } from "node:fs/promises";
import {
  compareGarments,
  filterByFit,
  fitScore,
  normalizeMeasurement,
  parseSizeTable,
  recommendSize,
  summarizeFit,
} from "../../packages/fit-core/src/index.js";
import { assignVariant, formatItem } from "../../packages/fit-experiment/src/index.js";

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const { scenarios } = await read("./scenarios.json");
const { personas } = await read("../result-format/personas.json");
const config = await read("../../web/flags.json");
const experiment = config.experiments.result_format;

/** 사이즈표를 파싱하고 cm로 통일한다. */
function loadSizes(sizeTable) {
  return parseSizeTable(sizeTable.text).map((size) => ({
    label: size.label,
    measurements: Object.fromEntries(
      Object.entries(size.measurements).map(([name, value]) => [
        name,
        normalizeMeasurement(value, { unit: sizeTable.unit }),
      ]),
    ),
  }));
}

const catalog = scenarios.map((s) => ({ id: s.product.id, name: s.product.name, sizes: loadSizes(s.product.sizeTable) }));

const results = scenarios.map((scenario) => {
  const persona = personas.find((p) => p.id === scenario.persona);
  const sizes = loadSizes(scenario.product.sizeTable);
  const reference = scenario.reference.measurements;
  const recommended = recommendSize(reference, sizes);
  const chosen = sizes.find((s) => s.label === recommended.label);
  const comparison = compareGarments(reference, chosen.measurements);
  const variant = assignVariant(experiment, persona.id);
  return {
    persona: persona.id,
    name: persona.name,
    goal: scenario.goal,
    variant,
    product: scenario.product.name,
    unit: scenario.product.sizeTable.unit,
    recommended,
    score: fitScore(comparison),
    lines: Object.entries(comparison).map(([item, value]) => formatItem(item, value, variant)),
    summary: summarizeFit(comparison),
    alternatives: filterByFit(catalog, reference, { maxDiffCm: 2 }).slice(0, 3),
  };
});

const md = [
  "# 페르소나 시나리오 실행 결과",
  "",
  "각 페르소나의 기준 바지와 관심 상품 사이즈표를 실제 FIT 코드(fit-core 1.1.0, fit-experiment)로 실행한 결과다.",
  "",
  ...results.flatMap((r) => [
    `## ${r.persona} ${r.name} (variant ${r.variant})`,
    "",
    `- 목표: ${r.goal}`,
    `- 상품: ${r.product}${r.unit === "inch" ? " (inch 사이즈표를 cm로 변환)" : ""}`,
    `- 추천 사이즈: **${r.recommended.label}** (평균 차이 ${r.recommended.meanDiffCm}cm), 핏 점수 **${r.score}점**`,
    "- 화면에 보이는 결과:",
    ...r.lines.map((line) => `  - ${line}`),
    `- 요약: ${r.summary}`,
    `- 핏이 비슷한 다른 상품(2cm 이내): ${r.alternatives.length ? r.alternatives.map((a) => `${a.name} ${a.size}(${a.meanDiffCm}cm)`).join(", ") : "없음"}`,
    "",
  ]),
].join("\n");

console.log(md);
if (arg("out")) await writeFile(arg("out"), md);
if (arg("json")) await writeFile(arg("json"), JSON.stringify(results, null, 2));
