import { loadSnapshot } from "./data.js";
import { search } from "./search.js";
import { renderResults } from "./view.js";

const get = id => document.getElementById(id);
const query = get("query");
const state = get("state");
const status = get("status");
const results = get("results");
let snapshot = null;
let frame = 0;
let composing = false;
let originalQuery = null;

let dismissed = false;
let announcement;

function announce(text, typing = false) {
  clearTimeout(announcement);
  const message = [text, state.value, status.value].filter(Boolean).join(" · ");
  const publish = () => { get("announce").textContent = message; };
  if (typing) announcement = setTimeout(publish, 300);
  else publish();
}

function clearFilters() {
  state.value = "";
  status.value = "";
  update();
  query.focus();
}

function switchSpelling(value) {
  originalQuery = originalQuery === null ? query.value : null;
  query.value = value;
  update();
  results.focus({ preventScroll: true });
  results.querySelector("h2").scrollIntoView({ block: "nearest" });
}

function dismissSpelling() {
  dismissed = true;
  update();
  query.focus();
}

function update(typing = false) {
  cancelAnimationFrame(frame);
  get("clear-query").hidden = !query.value;
  if (!snapshot || composing) return;
  const filters = { state: state.value, status: status.value };
  const active = [state.value, status.value].filter(Boolean);
  get("filter-values").textContent = active.join(" · ");
  get("filters").hidden = !active.length;
  const result = search(snapshot, { raw: query.value, filters });
  get("examples").hidden = result.state !== "initial";
  announce(renderResults(results, result, snapshot.companies, clearFilters, announce,
    { originalQuery, switchSpelling, dismissed, dismissSpelling, raw: query.value }), typing);
}

function invalidate() {
  clearTimeout(announcement);
  dismissed = false;
  originalQuery = null;
  results.hidden = true;
  get("announce").textContent = "";
}

function schedule() {
  invalidate();
  cancelAnimationFrame(frame);
  if (!composing) frame = requestAnimationFrame(() => update(true));
}

query.addEventListener("compositionstart", () => {
  composing = true;
  invalidate();
  cancelAnimationFrame(frame);
});
query.addEventListener("compositionend", () => {
  composing = false;
  schedule();
});
query.addEventListener("input", schedule);
query.addEventListener("paste", event => {
  // Single-line inputs otherwise concatenate words split across document lines.
  const text = event.clipboardData?.getData("text/plain");
  if (text && /[\r\n]/.test(text)) {
    event.preventDefault();
    query.setRangeText(text.replace(/\r\n?|\n/g, " "), query.selectionStart, query.selectionEnd, "end");
    schedule();
  }
});
function submitLookup(touch = matchMedia("(pointer: coarse)").matches) {
  update();
  // On touch screens an explicit submission should leave room for the results.
  if (!results.hidden && touch) {
    results.focus({ preventScroll: true });
    results.querySelector("h2").scrollIntoView({ block: "nearest" });
  } else if (results.hidden && snapshot) {
    query.focus();
  }
}

get("lookup").addEventListener("submit", event => {
  event.preventDefault();
  if (!composing) submitLookup();
});
for (const select of [state, status]) select.addEventListener("change", () => update());
get("reset").addEventListener("click", clearFilters);
get("clear-query").addEventListener("click", () => {
  invalidate();
  query.value = "";
  update();
  query.focus();
});
for (const example of document.querySelectorAll(".example")) {
  example.addEventListener("click", event => {
    invalidate();
    query.value = example.querySelector(".example-value").textContent;
    const touch = event.pointerType === "touch" || matchMedia("(pointer: coarse)").matches;
    if (!touch) query.focus();
    submitLookup(touch);
  });
}
get("tips").disabled = false;
get("tips").addEventListener("click", () => get("guide").showModal());
get("close-guide").addEventListener("click", () => get("guide").close());

function options(select, values) {
  const previous = select.value;
  select.replaceChildren(select.options[0], ...values.map(value => new Option(value, value)));
  select.value = values.includes(previous) ? previous : "";
}

async function initialize(retry = false) {
  if (!get("loading").hidden) return;
  get("boot").hidden = true;
  get("failure").hidden = true;
  get("loading").hidden = false;
  results.hidden = true;
  get("examples").hidden = true;
  query.disabled = false;
  announce("Loading company data.");
  try {
    snapshot = await loadSnapshot(document.querySelector('meta[name="data-integrity"]').content);
    options(state, snapshot.states);
    options(status, snapshot.statuses);
    get("sample-text").textContent = `Sample data · ${snapshot.companies.size} companies`;
    for (const control of [state, status, get("submit")]) control.disabled = false;
    update();
    if (retry) query.focus();
  } catch {
    snapshot = null;
    for (const control of [state, status, get("submit")]) control.disabled = true;
    results.hidden = true;
    get("examples").hidden = true;
    get("failure").hidden = false;
    get("announce").textContent = "";
    if (retry) get("retry").focus();
  } finally {
    get("loading").hidden = true;
  }
}

get("retry").addEventListener("click", () => initialize(true));
initialize();
