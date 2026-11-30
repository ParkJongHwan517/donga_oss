// Canary 롤아웃 시나리오 검증
// 사용: node experiments/canary/run-canary.mjs --scenario healthy|faulty [--out result.json] [--no-http]
//
// 단계(1→10→50→100%)마다
//  1) 실제 헬스체크: 배포된 사이트의 flags.json을 HTTP로 받아 200 응답과 JSON 형식을 확인
//  2) 오류율 측정: 가상 사용자 2,000명 중 이 단계에서 플래그가 켜지는 사용자(해시 버킷)를 구하고,
//     시나리오에 따른 요청 오류를 시드 난수로 만들어 오류율을 계산
// 오류율이 기준을 넘거나 헬스체크가 실패하면 즉시 rollout 0%로 롤백한다.
import { readFile, writeFile } from "node:fs/promises";
import { createRandom, fnv1a32, isEnabled, runCanary } from "../../packages/fit-experiment/src/index.js";

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

// 시나리오별 오류 확률 (가정). baseline은 기능과 무관하게 생기는 오류.
const SCENARIOS = {
  healthy: { baseline: 0.004, feature: 0.003, label: "정상: 새 기능의 오류가 거의 없음" },
  faulty: { baseline: 0.004, feature: 0.18, label: "장애: 새 기능을 받은 사용자의 18%에서 오류" },
};
const USERS = 2000;
const REQUESTS_PER_USER = 3;

const scenarioName = arg("scenario", "healthy");
const scenario = SCENARIOS[scenarioName];
if (!scenario) {
  console.error(`알 수 없는 시나리오: ${scenarioName} (healthy | faulty)`);
  process.exit(1);
}

const config = JSON.parse(await readFile(new URL("../../web/flags.json", import.meta.url), "utf8"));
const canary = config.canary;
const useHttp = !process.argv.includes("--no-http");

async function httpHealth() {
  if (!useHttp) return { healthy: true, note: "HTTP 헬스체크 생략" };
  const started = Date.now();
  try {
    const response = await fetch(canary.healthUrl, { cache: "no-store" });
    await response.json();
    const ms = Date.now() - started;
    return { healthy: response.ok, note: `HTTP ${response.status}, ${ms}ms` };
  } catch (error) {
    return { healthy: false, note: `HTTP 실패: ${error.message}` };
  }
}

// runCanary의 check는 동기 함수이므로, 단계별 HTTP 헬스체크를 먼저 수행해 둔다.
const health = {};
for (const rollout of canary.stages) {
  health[rollout] = await httpHealth();
}

const result = runCanary({
  stages: canary.stages,
  maxErrorRate: canary.maxErrorRate,
  minRequests: canary.minRequests,
  check: (rollout) => {
    const staged = {
      ...config,
      flags: { ...config.flags, [canary.flag]: { ...config.flags[canary.flag], rollout, targetUsers: [] } },
    };
    const random = createRandom(fnv1a32(`${scenarioName}:${rollout}`));
    let requests = 0;
    let errors = 0;
    let exposed = 0;
    for (let i = 0; i < USERS; i += 1) {
      const on = isEnabled(canary.flag, staged, `canary-user-${i}`);
      if (on) exposed += 1;
      for (let r = 0; r < REQUESTS_PER_USER; r += 1) {
        requests += 1;
        const p = scenario.baseline + (on ? scenario.feature : 0);
        if (random() < p) errors += 1;
      }
    }
    return { requests, errors, ...health[rollout], note: `${health[rollout].note}, 노출 사용자 ${exposed}/${USERS}` };
  },
});

const lines = [
  `## Canary 롤아웃: \`${canary.flag}\` (${scenarioName})`,
  "",
  `- 시나리오: ${scenario.label}`,
  `- 기준: 오류율 ${(canary.maxErrorRate * 100).toFixed(1)}% 이하, 단계별 최소 요청 ${canary.minRequests}건, 헬스체크 ${canary.healthUrl}`,
  "",
  "| 단계 | 요청 | 오류 | 오류율 | 헬스체크 | 결정 | 사유 |",
  "|---|---|---|---|---|---|---|",
  ...result.log.map(
    (s) =>
      `| ${s.rollout}% | ${s.requests} | ${s.errors} | ${(s.errorRate * 100).toFixed(2)}% | ${s.healthy ? "OK" : "FAIL"} (${s.note}) | ${s.decision === "promote" ? "승격" : "**롤백**"} | ${s.reason || "-"} |`,
  ),
  "",
  result.status === "completed"
    ? `**결과: 100%까지 배포 완료** (최종 rollout ${result.finalRollout}%)`
    : `**결과: ${result.failedAt}% 단계에서 자동 롤백** (rollout ${result.finalRollout}%로 되돌림)`,
  "",
];
const markdown = lines.join("\n");
console.log(markdown);

const out = arg("out");
if (out) {
  await writeFile(out, JSON.stringify({ scenario: scenarioName, flag: canary.flag, ...result, markdown }, null, 2));
}
