import { compareGarments, fitScore, summarizeFit } from "./lib/fit-core/index.js";
import {
  EVENTS,
  assignVariant,
  createTracker,
  evaluateFlags,
  formatItem,
  signedCm,
} from "./lib/fit-experiment/index.js";

const MEASUREMENTS = [
  { key: "허리", reference: 38, product: 38.5 },
  { key: "총장", reference: 105, product: 101 },
  { key: "허벅지", reference: 30, product: 31.5 },
  { key: "밑위", reference: 30, product: 30.5 },
  { key: "밑단", reference: 22, product: 23 },
];
const USER_KEY = "fit-user-id";
const EVENTS_KEY = "fit-events";
const MAX_EVENTS = 200;
const SAMPLE_PRODUCT_URL = "https://github.com/ParkJongHwan517/donga_oss";

const $ = (selector) => document.querySelector(selector);

async function loadJson(path, fallback) {
  try {
    const response = await fetch(path, { cache: "no-store" });
    return response.ok ? await response.json() : fallback;
  } catch {
    return fallback;
  }
}

function resolveUserId() {
  const fromUrl = new URLSearchParams(location.search).get("user");
  if (fromUrl) {
    localStorage.setItem(USER_KEY, fromUrl);
    return fromUrl;
  }
  const saved = localStorage.getItem(USER_KEY);
  if (saved) {
    return saved;
  }
  const created = `user-${Math.random().toString(36).slice(2, 8)}`;
  localStorage.setItem(USER_KEY, created);
  return created;
}

function readEvents() {
  try {
    return JSON.parse(localStorage.getItem(EVENTS_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function storeEvent(event) {
  const events = [...readEvents(), event].slice(-MAX_EVENTS);
  localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
  renderEvents();
}

function renderEvents() {
  const list = $("#debug-events");
  list.replaceChildren(
    ...readEvents()
      .slice()
      .reverse()
      .map((e) => {
        const li = document.createElement("li");
        li.textContent = `${e.at} ${e.name} [${e.variant}] ${JSON.stringify(e.props)}`;
        return li;
      }),
  );
}

function renderInputs() {
  $("#input-rows").replaceChildren(
    ...MEASUREMENTS.map(({ key, reference, product }) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${key}</td>
        <td><input type="number" step="0.1" name="ref-${key}" value="${reference}" /></td>
        <td><input type="number" step="0.1" name="prod-${key}" value="${product}" /></td>`;
      return tr;
    }),
  );
}

function readForm(form) {
  const data = new FormData(form);
  const reference = {};
  const product = {};
  for (const { key } of MEASUREMENTS) {
    const r = data.get(`ref-${key}`);
    const p = data.get(`prod-${key}`);
    if (r !== "" && p !== "") {
      reference[key] = Number(r);
      product[key] = Number(p);
    }
  }
  return { reference, product };
}

async function main() {
  const config = await loadJson("./flags.json", { flags: {}, experiments: {} });
  const overrides = await loadJson("./flags.override.json", {});
  const build = await loadJson("./build-info.json", { commit: "local" });
  const experiment = config.experiments.result_format;

  const userId = resolveUserId();
  $("#user-id").value = userId;

  const flags = evaluateFlags(config, userId, overrides);
  const inExperiment = flags[experiment.flag];
  // 실험에서 빠진 사용자는 기본 형식(A)을 본다.
  const variant = inExperiment ? assignVariant(experiment, userId) : "A";

  const tracker = createTracker({
    sink: storeEvent,
    userId,
    experimentId: experiment.id,
    variant,
  });

  $("#debug-variant").textContent = inExperiment
    ? `${experiment.id}: ${variant} (${variant === "A" ? "수치 먼저" : "문장 먼저"})`
    : "실험 제외 (기본 형식 A)";
  $("#debug-flags").replaceChildren(
    ...Object.entries(flags).map(([name, on]) => {
      const li = document.createElement("li");
      const source = Object.hasOwn(overrides, name) ? " (환경 변수 override)" : "";
      li.textContent = `${name}: ${on ? "ON" : "OFF"}${source}`;
      return li;
    }),
  );
  $("#debug-build").textContent = `${build.commit}`.slice(0, 12);
  renderInputs();
  renderEvents();

  let exposed = false;

  $("#compare-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const { reference, product } = readForm(event.currentTarget);
    const items = compareGarments(reference, product);
    tracker.track(EVENTS.COMPARE, { itemCount: Object.keys(items).length });
    if (inExperiment && !exposed) {
      tracker.track(EVENTS.EXPOSURE);
      exposed = true;
    }

    $("#result-items").replaceChildren(
      ...Object.entries(items).map(([name, item]) => {
        const li = document.createElement("li");
        li.textContent = formatItem(name, item, variant);
        return li;
      }),
    );

    const score = fitScore(items);
    const scoreText = $("#fit-score");
    scoreText.hidden = !flags.fit_score || score === null;
    scoreText.textContent = score === null ? "" : `핏 점수 ${score}점`;

    const summary = $("#result-summary");
    summary.hidden = !flags.fit_summary;
    summary.textContent = summarizeFit(items);

    const table = $("#size-table");
    table.hidden = !flags.size_table_beta;
    table.tBodies[0].replaceChildren(
      ...Object.entries(items).map(([name, item]) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${name}</td><td>${reference[name]}</td><td>${product[name]}</td><td>${signedCm(item.diffCm)}</td>`;
        return tr;
      }),
    );

    $("#shop-button").hidden = !flags.shop_button;
    $("#feedback").textContent = "";
    $("#result").hidden = false;
  });

  document.querySelectorAll("[data-understood]").forEach((button) => {
    button.addEventListener("click", () => {
      const answer = button.dataset.understood === "true";
      tracker.track(EVENTS.UNDERSTOOD, { answer });
      $("#feedback").textContent = "응답해 주셔서 감사합니다.";
    });
  });

  $("#shop-button").addEventListener("click", (event) => {
    event.preventDefault();
    tracker.track(EVENTS.SHOP_CLICK, { url: SAMPLE_PRODUCT_URL });
    $("#feedback").textContent = "상품 페이지로 이동합니다(데모에서는 이벤트만 기록).";
  });

  $("#user-apply").addEventListener("click", () => {
    const next = $("#user-id").value.trim();
    if (next) {
      localStorage.setItem(USER_KEY, next);
      location.search = `?user=${encodeURIComponent(next)}`;
    }
  });

  $("#clear-events").addEventListener("click", () => {
    localStorage.removeItem(EVENTS_KEY);
    renderEvents();
  });
}

main();
