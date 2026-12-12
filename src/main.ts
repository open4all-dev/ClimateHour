import "./style.css";
import type { Country, DotsData, Indicators, Manifest, SourceInfo } from "./types";
import { LAYERS, WARMING_LEVELS, layerById, formatValue, globalHeatShare, type LayerId, type WarmingLevel } from "./layers";
import { DotMap } from "./map";
import { drawKeeling, drawStripes } from "./charts";
import { remainingGt, tonnesPerSecond, yearsLeft, formatGt } from "./budget";
import { cssGradient } from "./colors";
import { DICTS, type Lang } from "./i18n";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface State {
  layer: LayerId;
  level: WarmingLevel;
  likelihood: "50" | "67" | "83";
  budgetSource: string;
  night: boolean;
  compare: boolean;
  compareIdx: number;
  selected: number; // country idx
  lang: Lang;
  ambient: boolean;
}

const state: State = {
  layer: "cri",
  level: 2.7,
  likelihood: "50",
  budgetSource: "IGCC",
  night: false,
  compare: false,
  compareIdx: -1,
  selected: -1,
  lang: "en",
  ambient: false,
};

let indicators: Indicators;
let countries: Country[] = [];
let dots: DotsData;
let manifest: Manifest | null = null;
let dotMap: DotMap | null = null;
let ambientMap: DotMap | null = null;
let hoverDot = -1;
let ambientTimer: number | undefined;
let ambientRaf = 0;

const t = () => DICTS[state.lang];

function applyI18n() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n as keyof typeof DICTS.en;
    if (DICTS[state.lang][key]) el.textContent = DICTS[state.lang][key];
  });
  document.querySelectorAll<HTMLInputElement>("[data-i18n-ph]").forEach((el) => {
    const key = el.dataset.i18nPh as keyof typeof DICTS.en;
    if (DICTS[state.lang][key]) el.placeholder = DICTS[state.lang][key];
  });
}

function sourceChip(sourceKey: string, label?: string): string {
  const s: SourceInfo | undefined = indicators.sources[sourceKey];
  if (!s) return "";
  const title = `${s.dataset} — ${s.version ?? ""} · Licence: ${s.licence} · Accessed ${s.dateAccessed}${s.doi ? ` · DOI ${s.doi}` : ""}`;
  return `<a class="source-chip" href="${s.url}" target="_blank" rel="noopener" title="${title.replace(/"/g, "&quot;")}">ⓘ ${label ?? s.dataset}</a>`;
}

function sourceChipEl(sourceKey: string, label?: string): HTMLElement {
  const wrap = document.createElement("div");
  wrap.innerHTML = sourceChip(sourceKey, label);
  return wrap.firstElementChild as HTMLElement;
}

// --------------------------------------------------------------- clock
function tickClock() {
  const src = indicators.carbonBudgets[state.budgetSource];
  if (!src) return;
  const budget = src.byLikelihoodGt[state.likelihood];
  const rate = indicators.emissionsGtCo2PerYear.total;
  const rem = remainingGt(budget, src.asOf, rate);
  const yrs = yearsLeft(rem, rate);
  const e = $("budgetGt");
  e.textContent = formatGt(Math.max(0, rem));
  $("budgetTonnes").textContent = formatGt(Math.max(0, rem));
  $("yearsLeft").textContent = yrs >= 0 ? yrs.toFixed(1) : "0.0";
  $("tickRate").textContent = Math.round(tonnesPerSecond(rate)).toLocaleString("en-GB");
  $("budgetAsOf").textContent = src.asOf;
  $("budgetNote").textContent = src.note;
  const pct = Math.max(0, Math.min(100, (rem / budget) * 100));
  ($("budgetBarFill") as HTMLElement).style.width = pct.toFixed(1) + "%";
  const ag = document.getElementById("ambientGt");
  if (ag) ag.textContent = formatGt(Math.max(0, rem));
  const ay = document.getElementById("ambientYears");
  if (ay) ay.textContent = yrs >= 0 ? yrs.toFixed(1) : "0.0";
}

function renderBudgetControls() {
  const seg = $("budgetSourceSeg");
  seg.innerHTML = "";
  for (const key of Object.keys(indicators.carbonBudgets)) {
    const b = indicators.carbonBudgets[key]!;
    const btn = document.createElement("button");
    btn.className = "seg" + (key === state.budgetSource ? " active" : "");
    btn.textContent = b.label.split(" (")[0]!;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(key === state.budgetSource));
    btn.addEventListener("click", () => {
      state.budgetSource = key;
      renderBudgetControls();
      tickClock();
    });
    seg.appendChild(btn);
  }
  const chipWrap = $("budgetSourceChip");
  chipWrap.innerHTML = "";
  chipWrap.appendChild(sourceChipEl(state.budgetSource === "GCB" ? "carbonBudgetGCB" : "carbonBudgetIGCC", "Source"));
}

// --------------------------------------------------------------- meter
function needle(label: string, value: number, baseline: string, ghost = false): string {
  const pct = Math.min(100, Math.max(0, (value / 2.5) * 100));
  return `<div class="needle-row">
    <div class="needle-head"><span>${label}</span><span class="mono">${value.toFixed(2)} °C</span></div>
    <div class="needle-track"><div class="needle-marker${ghost ? " ghost" : ""}" style="left:calc(${pct}% - 1px)"></div></div>
    <div class="needle-base">vs ${baseline}</div>
  </div>`;
}

function renderMeter() {
  const tp = indicators.temperatures;
  const dict = t();
  $("meterNeedles").innerHTML =
    needle(`${dict.monthly} — ${tp.monthly.label}`, tp.monthly.vs1850_1900, tp.monthly.baseline) +
    (tp.monthly.vs1991_2020 != null
      ? `<div class="needle-base" style="margin:-0.35rem 0 0.3rem">Same month vs 1991–2020: +${tp.monthly.vs1991_2020.toFixed(2)} °C (two baselines, printed — rule 1)</div>`
      : "") +
    needle(`${dict.last12} — long-term`, tp.last12Months.vs1850_1900, tp.last12Months.baseline) +
    needle(dict.humanInduced, tp.humanInduced.value, tp.humanInduced.baseline) +
    needle(`${dict.dailyGhost} — ${tp.dailyPreliminary.label}`, tp.dailyPreliminary.value, tp.dailyPreliminary.baseline, true);
  const chipWrap = $("meterSourceChip");
  chipWrap.innerHTML = "";
  chipWrap.appendChild(sourceChipEl("temperatureMonthly", "Copernicus monthly"));
  chipWrap.appendChild(document.createTextNode(" "));
  chipWrap.appendChild(sourceChipEl("temperatureDaily", "Daily: preliminary, dotted"));
}

function renderGauges() {
  const sl = indicators.seaLevel;
  const mm = sl.mmAbove1993;
  ($("seaFill") as HTMLElement).style.height = Math.min(100, (mm / 160) * 100) + "%";
  $("seaMm").textContent = `${Math.round(mm)} mm`;
  $("seaNote").textContent = `${sl.label} · ${sl.rateMmPerYear} mm/yr long-term. 2025: +${sl.rise2025Mm} mm (La Niña).`;
  $("co2Ppm").textContent = indicators.co2LatestPpm.value.toFixed(1);
  $("co2Note").textContent =
    `${indicators.co2LatestPpm.label}${indicators.co2Forecast2026Ppm ? ` · 2026 forecast ${indicators.co2Forecast2026Ppm.value} ppm (${indicators.co2Forecast2026Ppm.status})` : ""}`;
  const em = indicators.emissionsGtCo2PerYear;
  $("rateBreakdown").textContent = `(${em.fossilAndCement} fossil+cement ${em.status} + ${em.landUse} land use)`;
  $("stripesNote").textContent = `Baseline: ${indicators.warmingStripes.baseline} · status: ${indicators.warmingStripes.status}`;
}

// --------------------------------------------------------------- map layers & slider
function renderLayerTabs() {
  const wrap = $("layerTabs");
  wrap.innerHTML = "";
  for (const l of LAYERS) {
    const b = document.createElement("button");
    b.className = "layer-tab";
    b.textContent = l.name;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(l.id === state.layer));
    b.addEventListener("click", () => setLayer(l.id));
    wrap.appendChild(b);
  }
  const def = layerById(state.layer);
  $("layerMeasures").textContent = def.measures;
  $("legendMin").textContent = def.legendMin;
  $("legendMax").textContent = def.legendMax;
  ($("legendMid") as HTMLElement).textContent = def.legendMid ?? "";
  ($("legendBar") as HTMLElement).style.background = cssGradient(def.ramp);
  const al = document.getElementById("ambientLayer");
  if (al) al.textContent = def.name;
}

function renderLevelControls() {
  const wrap = $("levelSeg");
  wrap.innerHTML = "";
  for (const lv of WARMING_LEVELS) {
    const b = document.createElement("button");
    b.className = "seg" + (lv === state.level ? " active" : "");
    b.textContent = lv === 1.2 ? "1.2 today" : lv === 2.7 ? "2.7 °C ★" : `${lv} °C`;
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(lv === state.level));
    b.addEventListener("click", () => setLevel(lv));
    wrap.appendChild(b);
  }
  ($("levelRange") as HTMLInputElement).value = String(WARMING_LEVELS.indexOf(state.level));
  $("levelLabel").textContent = `${state.level} °C`;
  const cat = indicators.warmingOutlook2100;
  $("levelNote").textContent =
    state.level === 2.7
      ? `${t().currentPolicies} — CAT Nov 2026: ${cat.currentPoliciesC} °C by 2100 (was ${cat.previousC} °C). ${cat.label}`
      : state.level === 1.2
        ? "Today’s human-induced warming ≈1.5 °C trajectory point; map shows present-day pattern baseline."
        : `${state.level} °C warming level (IPCC-style, not a year)`;
  const g = globalHeatShare(countries, state.level);
  $("heatGlobal").textContent =
    state.layer === "heat" || true
      ? `Dangerous heat at ${state.level} °C: ≈${g.pct.toFixed(0)}% of people (~${g.peopleBn.toFixed(1)} bn)`
      : "";
}

function canvasSize(canvas: HTMLCanvasElement) {
  const r = canvas.parentElement!.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  return { w: Math.max(320, r.width), h: Math.max(340, r.height || canvas.clientHeight || 460), dpr };
}

function drawMap() {
  if (!dotMap) return;
  const { w, h, dpr } = canvasSize($("dotCanvas") as HTMLCanvasElement);
  dotMap.resizeAndDraw(
    { layer: state.layer, level: state.level, night: state.night, selected: state.selected, hoverDot, breathe: 0 },
    w, h, dpr
  );
}

function setLayer(id: LayerId) {
  state.layer = id;
  renderLayerTabs();
  drawMap();
  if (state.ambient) drawAmbientMap(0);
}

function setLevel(lv: WarmingLevel) {
  state.level = lv;
  renderLevelControls();
  drawMap();
  if (state.ambient) drawAmbientMap(0);
  if (state.selected >= 0) renderCard();
}

// --------------------------------------------------------------- country card / compare
function barRow(label: string, valueText: string, frac: number | null, colour: string): string {
  if (frac == null) return `<div class="bar-row"><div class="bar-head"><span>${label}</span><span class="dim">No data</span></div></div>`;
  return `<div class="bar-row"><div class="bar-head"><span>${label}</span><span class="mono">${valueText}</span></div>
    <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.max(0, frac * 100)).toFixed(1)}%;background:${colour}"></div></div></div>`;
}

function countryCardHTML(c: Country, idx: number): string {
  const world = indicators.worldEmissionsPerCapita;
  const hazard = c.informHazardExposure ?? (c.ndgainExposure != null ? c.ndgainExposure * 10 : null);
  const hazardLabel = c.informHazardExposure != null ? "Hazard & exposure (INFORM 0–10)" : "Exposure (ND-GAIN, rescaled 0–10)";
  const emisFrac = c.emissionsPerCapita != null && world ? Math.min(1, c.emissionsPerCapita / (world * 4)) : null;
  const emisText =
    c.emissionsPerCapita != null
      ? `${c.emissionsPerCapita.toFixed(1)} t/person (${c.emissionsYear ?? ""})${world ? ` vs world ≈${world.toFixed(1)}` : ""}`
      : "No data";
  const facts: string[] = [];
  if (c.criRank1996_2025 != null)
    facts.push(`<li><strong>Past losses (looking back):</strong> CRI 2027 rank ${c.criRank1996_2025} of ~174 (1996–2025)${c.criRank2025 != null ? ` · rank ${c.criRank2025} in 2025 alone` : ""}. <span class="dim">${c.criEdition ?? ""}</span></li>`);
  if (c.ndgainScore != null)
    facts.push(`<li><strong>ND-GAIN readiness/vulnerability:</strong> score ${c.ndgainScore.toFixed(1)} (rank ${c.ndgainRank} of ~185, ${c.ndgainYear ?? ""}) — higher score = better adapted.</li>`);
  if (c.informHazardExposure != null)
    facts.push(`<li><strong>INFORM:</strong> hazard &amp; exposure ${c.informHazardExposure.toFixed(1)} / 10${c.note ? ` <span class="dim">(${c.note})</span>` : ""}</li>`);
  facts.push(`<li><strong>At ${state.level} °C (pattern model):</strong> dangerous heat ≈${c.heatShareByLevel[String(state.level)]}% of people · rainfall ${c.rainChangeByLevel[String(state.level)]}% · sea-level rise ≈${c.seaLevelCmByLevel[String(state.level)]} cm by 2100.</li>`);
  if (c.population) facts.push(`<li><strong>Population:</strong> ${(c.population / 1e6).toFixed(1)} million.</li>`);
  const chips = [sourceChipEl("cri", "CRI 2027"), sourceChipEl("ndgain", "ND-GAIN"), sourceChipEl("emissionsPerCapita", "Emissions/person"), sourceChipEl("dangerousHeat", "Dangerous heat (pattern)"), sourceChipEl("inform", "INFORM")]
    .map((n) => n.outerHTML)
    .join(" ");
  return `<h3 style="margin-top:0.2rem">${c.name} <span class="dim">(${c.iso3})</span></h3>
    ${barRow(hazardLabel, hazard != null ? hazard.toFixed(1) : "No data", hazard != null ? hazard / 10 : null, "#dd513a")}
    ${barRow("Vulnerability (ND-GAIN)", c.ndgainVulnerability != null ? c.ndgainVulnerability.toFixed(2) : "No data", c.ndgainVulnerability ?? null, "#932667")}
    ${barRow("Sensitivity (ND-GAIN)", c.ndgainSensitivity != null ? c.ndgainSensitivity.toFixed(2) : "No data", c.ndgainSensitivity ?? null, "#bb3754")}
    ${barRow("Readiness (ND-GAIN)", c.ndgainReadiness != null ? c.ndgainReadiness.toFixed(2) : "No data", c.ndgainReadiness ?? null, "#43a2ca")}
    ${barRow("Emissions per person (justice check)", emisText, emisFrac, "#0868ac")}
    <ul class="card-facts">${facts.join("")}</ul>
    <div class="chip-list">${chips}</div>
    <p class="dim small">Same scales on both sides in compare mode — always. Harm hue ≠ emissions hue, by design.</p>`;
}

function renderCard() {
  const card = $("countryCard");
  if (state.selected < 0) {
    card.hidden = true;
    $("layout").classList.remove("with-card");
    return;
  }
  const c = countries[state.selected]!;
  card.hidden = false;
  $("layout").classList.add("with-card");
  $("cardTitle").textContent = t().card;
  $("cardBody").innerHTML = countryCardHTML(c, state.selected);
  $("compareBlock").hidden = !state.compare;
  if (state.compare && state.compareIdx >= 0) {
    $("compareBody").innerHTML = countryCardHTML(countries[state.compareIdx]!, state.compareIdx);
  }
  requestAnimationFrame(drawMap);
}

function selectCountry(idx: number, announce = true) {
  state.selected = idx;
  renderCard();
  drawMap();
  if (announce && idx >= 0) {
    const c = countries[idx]!;
    ($("srLive") as HTMLElement).textContent = `${c.name}: ${formatValue(state.layer, c, state.level)}`;
  }
}

// --------------------------------------------------------------- drawers
function closeDrawers() {
  for (const id of ["tableDrawer", "teachDrawer", "methodsDrawer"]) $(id).hidden = true;
}

function openDrawer(id: string) {
  closeDrawers();
  $(id).hidden = false;
  $(id).classList.toggle("wide", id === "tableDrawer");
  const btn = $(id).querySelector<HTMLElement>("[data-close]");
  btn?.focus();
}

type SortKey = "name" | "value" | "cri" | "ndgain" | "emis" | "heat";
let tableSort: { key: SortKey; dir: 1 | -1 } = { key: "value", dir: -1 };

function layerValueForTable(c: Country): number | null {
  switch (state.layer) {
    case "cri": return c.criRank1996_2025 ?? null;
    case "vulnerability": return c.ndgainVulnerability ?? null;
    case "heat": return c.heatShareByLevel[String(state.level)] ?? null;
    case "rain": return c.rainChangeByLevel[String(state.level)] ?? null;
    case "sea": return c.seaLevelCmByLevel[String(state.level)] ?? null;
    case "emissions": return c.emissionsPerCapita ?? null;
  }
}

function renderTable() {
  const filter = (($("tableFilter") as HTMLInputElement).value || "").toLowerCase();
  const rows = countries
    .map((c, i) => ({ c, i, v: layerValueForTable(c) }))
    .filter(({ c }) => !filter || c.name.toLowerCase().includes(filter) || c.iso3.toLowerCase().includes(filter));
  const keyVal = (r: (typeof rows)[number]): number | string => {
    switch (tableSort.key) {
      case "name": return r.c.name;
      case "value": return r.v ?? -Infinity;
      case "cri": return r.c.criRank1996_2025 ?? Infinity;
      case "ndgain": return r.c.ndgainScore ?? -Infinity;
      case "emis": return r.c.emissionsPerCapita ?? -Infinity;
      case "heat": return r.c.heatShareByLevel[String(state.level)] ?? -Infinity;
    }
  };
  rows.sort((a, b) => {
    const ka = keyVal(a), kb = keyVal(b);
    const cmp = typeof ka === "string" ? ka.localeCompare(String(kb)) : (ka as number) - (kb as number);
    return cmp * tableSort.dir;
  });
  const def = layerById(state.layer);
  const th = (label: string, key: SortKey) =>
    `<th data-sort="${key}" tabindex="0" aria-sort="${tableSort.key === key ? (tableSort.dir === 1 ? "ascending" : "descending") : "none"}">${label}${tableSort.key === key ? (tableSort.dir === 1 ? " ▲" : " ▼") : ""}</th>`;
  $("dataTable").innerHTML =
    `<thead><tr>${th("Country", "name")}${th(`${def.name} (${state.level} °C where relevant)`, "value")}${th("CRI rank 96–25", "cri")}${th("ND-GAIN score", "ndgain")}${th("CO₂/person", "emis")}${th(`Dangerous heat ${state.level}°C %`, "heat")}<th></th></tr></thead>` +
    `<tbody>${rows.map(({ c, i, v }) => `<tr>
      <td>${c.name} <span class="dim">${c.iso3}</span></td>
      <td class="mono">${v == null ? "No data" : state.layer === "cri" ? `rank ${v}` : state.layer === "emissions" ? v.toFixed(1) : state.layer === "vulnerability" ? v.toFixed(2) : v}</td>
      <td class="mono">${c.criRank1996_2025 ?? "No data"}</td>
      <td class="mono">${c.ndgainScore?.toFixed(1) ?? "No data"}</td>
      <td class="mono">${c.emissionsPerCapita?.toFixed(1) ?? "No data"}</td>
      <td class="mono">${c.heatShareByLevel[String(state.level)] ?? "No data"}</td>
      <td><button class="chip-btn" data-view="${i}">Card</button></td></tr>`).join("")}</tbody>`;
  $("dataTable").querySelectorAll<HTMLElement>("[data-sort]").forEach((el) => {
    const k = el.dataset.sort as SortKey;
    const act = () => {
      if (tableSort.key === k) tableSort.dir = tableSort.dir === 1 ? -1 : 1;
      else { tableSort.key = k; tableSort.dir = k === "name" ? 1 : -1; }
      renderTable();
    };
    el.addEventListener("click", act);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
  });
  $("dataTable").querySelectorAll<HTMLButtonElement>("[data-view]").forEach((b) =>
    b.addEventListener("click", () => { selectCountry(Number(b.dataset.view)); closeDrawers(); })
  );
}

function renderTeach() {
  const def = layerById(state.layer);
  $("teachLayerName").textContent = def.name;
  $("teachBody").innerHTML = `<div class="teach-block">
    <h3>What it is</h3><p>${def.teach.what}</p>
    <h3>Why it matters</h3><p>${def.teach.why}</p>
    <h3>Classroom question</h3><p>${def.teach.question}</p>
    <h3>Caveat — read this one out loud</h3><p>${def.teach.caveat}</p>
    <div class="chip-list">${sourceChip(def.sourceKey)}</div></div>`;
}

function renderMethods() {
  const rows = (manifest?.datasets ?? []).map((d) =>
    `<tr><td>${d.dataset}</td><td class="${d.status === "live" ? "status-live" : "status-snapshot"}">${d.status}</td><td>${d.accessedAt}</td><td>${d.url ? `<a href="${d.url}" target="_blank" rel="noopener">source</a>` : "—"}${d.note ? `<br><span class="dim">${d.note}</span>` : ""}</td></tr>`
  ).join("");
  const checks = (manifest?.validation.retractionChecks ?? [])
    .map((r) => `<li>${r.source}: DOI <code>${r.doi}</code> — ${r.checked ? "Crossref checked, not retracted" : "denylist-checked (Crossref unreachable at build)"}</li>`)
    .join("");
  $("methodsBody").innerHTML = `
    <p>Every number on screen carries a tappable source chip (dataset · version · date accessed · licence).
   Headline values are pulled at build time by <code>pipeline/build_data.py</code> into versioned JSON with checksums — the app never hard-codes them.
    Live feeds: NOAA Keeling, ND-GAIN, Germanwatch CRI 2027 annex, World Bank WDI, Natural Earth polygons.
    Bullentin-style sources without stable machine feeds (Copernicus, IGCC/GCB, CAT) enter as a dated snapshot with provenance.</p>
    <h3>Datasets in the current build (${manifest?.generatedAt ?? "—"})</h3>
    <div class="table-scroll"><table class="methods-table"><thead><tr><th>Dataset</th><th>Status</th><th>Accessed</th><th>Link / note</th></tr></thead><tbody>${rows}</tbody></table></div>
    <h3>Correctness rules enforced by the pipeline (build fails → last good data kept)</h3>
    <ol>
      <li>Baseline printed on every temperature (both 1850–1900 and 1991–2020 where published).</li>
      <li>Monthly, 12-month and human-induced warming are three distinct needles; daily values are preliminary ghosts.</li>
      <li>Carbon budget is a range: likelihood 50/67/83% × source IGCC/GCB, CO₂ only.</li>
      <li>Countdown recalculated from budget as-of date + current rate; stamped on screen.</li>
      <li>Retraction check on every cited DOI (Crossref + denylist). <strong>Kotz et al. (Nature 2024, “19% income loss”) was retracted Dec 2025 and is never cited.</strong></li>
      <li>Projections labelled ensemble-median style pattern model v1 until the CCKP CMIP6 grid join (roadmap step 4).</li>
      <li>Preliminary/projected values marked dotted or “projected”.</li>
      <li>Index edition stored with every value (CRI 2027 ≠ CRI 2026).</li>
      <li>Missing countries render hollow “No data”, never zero.</li>
      <li>Source chip on every headline number.</li>
    </ol>
    <h3>Retraction checks this build</h3><ul>${checks || "<li>No DOI-bearing sources.</li>"}</ul>
    <h3>Pattern-model honesty</h3>
    <p>Dangerous-heat, rainfall and sea-level layers are pattern model v1, calibrated to published anchors
    (Lenton et al. 2023 global shares; IPCC AR6 assessed patterns). At build they reproduce ≈${globalHeatShare(countries, 2.7).pct.toFixed(0)}% of people
    in dangerous heat at 2.7 °C (≈${globalHeatShare(countries, 2.7).peopleBn.toFixed(1)} bn; published ≈22% / 2 bn).
    Country values are indicative until the gridded CCKP/figshare join lands. INFORM’s live file is bot-walled at build time, so only its published snapshot (Philippines hazard 8.3) is shown, flagged as such.</p>
    <h3>Unmatched countries (logged, not dropped)</h3>
    <p>${manifest?.unmatchedCountries.length ? manifest.unmatchedCountries.join("; ") : "None in this build."}</p>
    <p class="dim small">Checksums: ${Object.entries(manifest?.files ?? {}).map(([k, v]) => `${k} ${v.sha256.slice(0, 12)}…`).join(" · ")}</p>`;
}

// --------------------------------------------------------------- ambient
function drawAmbientMap(phase: number) {
  const canvas = $("ambientCanvas") as HTMLCanvasElement;
  if (canvas.hidden || !ambientMap) return;
  const { w, h, dpr } = canvasSize(canvas);
  ambientMap.resizeAndDraw(
    { layer: state.layer, level: state.level, night: false, selected: -1, hoverDot: -1, breathe: reducedMotion ? 0 : phase },
    w, h, dpr
  );
}

function setAmbient(on: boolean) {
  state.ambient = on;
  $("ambient").hidden = !on;
  document.body.style.overflow = on ? "hidden" : "";
  window.clearInterval(ambientTimer);
  cancelAnimationFrame(ambientRaf);
  if (on) {
    const start = performance.now();
    const loop = (now: number) => {
      drawAmbientMap(((now - start) / 9000) % 1);
      if (state.ambient) ambientRaf = requestAnimationFrame(loop);
    };
    ambientRaf = requestAnimationFrame(loop);
    ambientTimer = window.setInterval(() => {
      const idx = LAYERS.findIndex((l) => l.id === state.layer);
      setLayer(LAYERS[(idx + 1) % LAYERS.length]!.id);
    }, 30000);
    tickClock();
  } else {
    drawMap();
  }
}

// --------------------------------------------------------------- init
async function loadJSON<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " " + r.status);
  return r.json() as Promise<T>;
}

async function init() {
  await Promise.all([
    loadJSON<Indicators>("data/indicators.json").then((d) => (indicators = d)),
    loadJSON<{ countries: Country[] }>("data/countries.json").then((d) => (countries = d.countries)),
    loadJSON<DotsData>("data/dots.json").then((d) => (dots = d)),
    loadJSON<Manifest>("data/manifest.json").then((d) => (manifest = d)).catch(() => (manifest = null)),
  ]);
  $("mapLoading").hidden = true;

  dotMap = new DotMap($("dotCanvas") as HTMLCanvasElement, dots, countries);
  ambientMap = new DotMap($("ambientCanvas") as HTMLCanvasElement, dots, countries);

  // datalists
  const list = $("countryList") as HTMLDataListElement;
  list.innerHTML = countries.map((c) => `<option value="${c.name.replace(/"/g, "&quot;")}" label="${c.iso3}">`).join("");
  const cmpSel = $("compareSelect") as HTMLSelectElement;
  cmpSel.innerHTML = countries.map((c, i) => `<option value="${i}">${c.name} (${c.iso3})</option>`).join("");

  // segmented controls
  $("likelihoodSeg").querySelectorAll<HTMLButtonElement>(".seg").forEach((b) =>
    b.addEventListener("click", () => {
      state.likelihood = b.dataset.like as State["likelihood"];
      $("likelihoodSeg").querySelectorAll(".seg").forEach((x) => {
        x.classList.toggle("active", x === b);
        x.setAttribute("aria-checked", String(x === b));
      });
      tickClock();
    })
  );
  ($("levelRange") as HTMLInputElement).addEventListener("input", (e) => {
    const idx = Number((e.target as HTMLInputElement).value);
    setLevel(WARMING_LEVELS[idx]!);
  });

  // header buttons
  $("nightToggle").addEventListener("click", (e) => {
    state.night = !state.night;
    (e.currentTarget as HTMLElement).setAttribute("aria-pressed", String(state.night));
    drawMap();
  });
  $("compareToggle").addEventListener("click", (e) => {
    state.compare = !state.compare;
    (e.currentTarget as HTMLElement).setAttribute("aria-pressed", String(state.compare));
    if (state.compare && state.compareIdx < 0 && state.selected >= 0) {
      state.compareIdx = countries.findIndex((c) => c.iso3 === "NGA");
    }
    if (state.compare) renderCard();
    else $("compareBody").innerHTML = "";
  });
  cmpSel.addEventListener("change", () => {
    state.compareIdx = Number(cmpSel.value);
    renderCard();
  });
  $("tableBtn").addEventListener("click", () => { renderTable(); openDrawer("tableDrawer"); });
  const teach = () => { renderTeach(); openDrawer("teachDrawer"); };
  $("teachBtn").addEventListener("click", teach);
  $("teachBtn2").addEventListener("click", teach);
  $("methodsBtn").addEventListener("click", () => { renderMethods(); openDrawer("methodsDrawer"); });
  $("ambientBtn").addEventListener("click", () => setAmbient(true));
  $("ambientExit").addEventListener("click", () => setAmbient(false));
  document.querySelectorAll<HTMLElement>("[data-close]").forEach((b) => b.addEventListener("click", closeDrawers));
  $("tableFilter").addEventListener("input", renderTable);
  $("cardClose").addEventListener("click", () => selectCountry(-1));
  ($("langSelect") as HTMLSelectElement).addEventListener("change", (e) => {
    state.lang = (e.target as HTMLSelectElement).value as Lang;
    applyI18n();
    renderMeter();
    renderLevelControls();
    renderCard();
    if (!$("tableDrawer").hidden) renderTable();
    drawMap();
  });

  // search
  const search = $("countrySearch") as HTMLInputElement;
  search.addEventListener("change", () => {
    const q = search.value.trim().toLowerCase();
    const idx = countries.findIndex((c) => c.name.toLowerCase() === q || c.iso3.toLowerCase() === q);
    if (idx >= 0) selectCountry(idx);
  });

  // keyboard: Escape closes drawers/ambient
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (state.ambient) setAmbient(false);
      else closeDrawers();
    }
  });

  // map pointer
  const canvas = $("dotCanvas") as HTMLCanvasElement;
  const tip = $("tip") as HTMLElement;
  const posOf = (e: PointerEvent | MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, cx: e.clientX, cy: e.clientY, rect: r };
  };
  canvas.addEventListener("pointermove", (e) => {
    if (!dotMap) return;
    const p = posOf(e);
    const hit = dotMap.hitTest(p.x, p.y);
    if (hit !== hoverDot) {
      hoverDot = hit;
      drawMap();
    }
    if (hit >= 0) {
      const c = dotMap.countryAt(hit);
      const iso = dots.iso[hit];
      const name = c?.name ?? iso ?? "Unknown";
      tip.hidden = false;
      tip.innerHTML = c
        ? `<strong>${name} (${c.iso3})</strong>${formatValue(state.layer, c, state.level)}`
        : `<strong>${name}</strong>No country data for this cell.`;
      const wrap = $("mapWrap").getBoundingClientRect();
      tip.style.left = Math.min(wrap.width - 285, Math.max(6, p.x + 14)) + "px";
      tip.style.top = Math.max(6, p.y - 10) + "px";
    } else {
      tip.hidden = true;
    }
  });
  canvas.addEventListener("pointerleave", () => {
    tip.hidden = true;
    if (hoverDot !== -1) { hoverDot = -1; drawMap(); }
  });
  canvas.addEventListener("click", (e) => {
    if (!dotMap) return;
    const p = posOf(e as PointerEvent);
    const hit = dotMap.hitTest(p.x, p.y);
    if (hit >= 0) {
      const ci = dots.c[hit]!;
      if (ci >= 0) {
        if (state.compare && state.selected >= 0 && ci !== state.selected) {
          state.compareIdx = ci;
          cmpSel.value = String(ci);
        }
        selectCountry(ci);
      }
    }
  });

  window.addEventListener("resize", () => { drawMap(); if (state.ambient) drawAmbientMap(0); });

  // render everything
  applyI18n();
  renderBudgetControls();
  renderMeter();
  renderGauges();
  renderLayerTabs();
  renderLevelControls();
  drawKeeling($("keelingCanvas") as HTMLCanvasElement, indicators);
  drawStripes($("stripesCanvas") as HTMLCanvasElement, indicators);
  tickClock();
  setInterval(tickClock, 1000);
  drawMap();
  $("footerData").textContent =
    `Data build ${indicators.pipelineAccessedAt} · indicators as of ${indicators.asOf} · ${countries.length} countries · ${dots.count.toLocaleString("en-GB")} land dots`;
}

init().catch((err) => {
  console.error(err);
  $("mapLoading").textContent = "Could not load data files (data/*.json). Run the pipeline: python3 pipeline/build_data.py";
});
