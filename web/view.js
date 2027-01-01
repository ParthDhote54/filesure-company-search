import { MAX_QUERY } from "./search.js";

const BATCH = 20;
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", day: "numeric", month: "short", year: "numeric"
});
const reasons = {
  exact_number: "Exact number", number_prefix: "Partial number", approximate_number: "Possible number match",
  exact: "Exact name", normalized_exact: "Name variant", prefix: "Starts with your text",
  normalized_prefix: "Starts with your text", partial: "Contains your text",
  normalized_partial: "Contains your text", tokens: "Contains your words", approximate_name: "Similar spelling"
};
const instructions = {
  refine: ["Add a little more detail", "Enter at least three letters of a distinctive name or add another word."],
  too_long: ["Search is too long", `Use up to ${MAX_QUERY} characters. Try just the company name or number.`],
  invalid: ["Enter a name or company number", "Include letters or numbers in your search."],
  refine_identifier: ["Enter more of the number", "Use at least the first 12 characters, or all 21 for an exact match."],
  invalid_identifier: ["Check the company number", "Use the letters and digits from your document without spaces or punctuation."],
  ambiguous_identifier: ["Several numbers are possible", "Check the full number against your original document."],
  no_match: ["No match in this sample", "Check the spelling or number, try a former name or enter a longer part of the name."]
};

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

function messageIcon() {
  const frame = node("div", "message-icon");
  frame.setAttribute("aria-hidden", "true");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "icon");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#search-icon");
  svg.append(use);
  frame.append(svg);
  return frame;
}

function count(n, label = "match") {
  return `${n} ${label}${n === 1 ? "" : "es"}`;
}

function reason({ field, mode }) {
  if (field !== "former") return reasons[mode];
  if (mode === "exact") return "Exact former name";
  return `Former name · ${reasons[mode]}`;
}

const comparisonFields = [
  ["name", "Registered name"], ["company_number", "Company number"], ["state", "State"],
  ["status", "Status"], ["incorporated", "Incorporation date"]
];

// Presentation only: never reorder, merge, omit or rescore hits.
// Small groups of exact/variant/possible identities or a shared registered name
// benefit from side-by-side comparison. Broad and secondary lists stay tabular.
function presentation(hits, companies, secondary) {
  if (secondary) return "table";
  if (hits.length === 1) return "single";
  if (hits.length > 6) return "table";
  const first = companies.get(hits[0].number).name;
  const sameName = hits.every(hit => companies.get(hit.number).name === first);
  const identityModes = new Set(["exact", "normalized_exact", "approximate_name"]);
  return sameName || hits.every(hit => identityModes.has(hit.evidence[0].mode)) ? "comparison" : "table";
}

function detail(label, value, className, field, differences) {
  const item = node("div", "detail");
  item.dataset.field = field;
  if (differences.has(field)) item.classList.add("different");
  item.append(node("span", "key", label), node("span", className || "value", value));
  return item;
}

function companyRow(company, evidence, differences = new Set()) {
  const li = node("li", "company grid");
  const name = node("div", "identity");
  name.append(node("h3", "", company.name));
  const former = evidence.find(e => e.field === "former");
  if (company.old_name) name.append(node("p", former ? "former" : "history", `Formerly ${company.old_name}`));
  const match = node("div", "match-evidence");
  match.append(node("span", "match-label", "Match type"));
  for (const e of evidence) {
    const tag = node("span", "reason", reason(e));
    if (e.mode.startsWith("approximate") || e.mode === "number_prefix") tag.classList.add("tentative");
    match.append(tag);
  }
  name.append(match);
  const stateClass = ({ Active: " active", "Under Liquidation": " liquidation", "Strike Off": " strike-off" })[company.status] || "";
  li.append(name, detail("Company number", company.company_number, "number", "company_number", differences),
    detail("State", company.state, "", "state", differences),
    detail("Status", company.status, "badge" + stateClass, "status", differences),
    detail("Incorporated", dateFormat.format(new Date(company.incorporated)), "", "incorporated", differences));
  return li;
}

// Each list owns its visible limit. Replacing a query discards the entire list.
function companyList(hits, companies, announce, secondary = false) {
  const layout = presentation(hits, companies, secondary);
  const panel = node("div", "panel result-" + layout);
  panel.dataset.presentation = layout;
  const differences = new Set();
  if (layout === "comparison") {
    const entities = hits.map(hit => companies.get(hit.number));
    for (const [field] of comparisonFields) {
      if (new Set(entities.map(entity => entity[field])).size > 1) differences.add(field);
    }
    const comparison = node("div", "comparison-intro");
    comparison.append(node("h3", "", "Compare legal entities"));
    const labels = comparisonFields.filter(([field]) => differences.has(field)).map(([,label]) => label);
    comparison.append(node("p", "comparison-differences", "Different: " + labels.join(" · ")));
    panel.append(comparison);
  }
  const header = node("div", "columns grid");
  header.setAttribute("aria-hidden", "true");
  for (const label of ["Company / match", "Company number", "State", "Status", "Incorporated"]) {
    header.append(node("span", "", label));
  }
  const rows = node("ul", "companies");
  rows.setAttribute("role", "list");
  rows.setAttribute("aria-label", layout === "comparison" ? "Legal entities to compare" : secondary ? "Related companies" : "Company results");
  const more = node("button", "more");
  more.type = "button";
  const progress = node("p", "progress");
  if (hits.length > BATCH) panel.append(progress);
  panel.append(header, rows, more);

  function appendBatch() {
    const start = rows.childElementCount;
    for (const hit of hits.slice(start, start + BATCH)) {
      rows.append(companyRow(companies.get(hit.number), hit.evidence, differences));
    }
    const remaining = hits.length - rows.childElementCount;
    progress.textContent = `Showing ${rows.childElementCount} of ${hits.length}`;
    more.hidden = !remaining;
    more.textContent = `Show ${Math.min(remaining, BATCH)} more`;
    if (start) {
      const firstNew = rows.children[start];
      firstNew.tabIndex = -1;
      firstNew.focus({ preventScroll: true });
      firstNew.scrollIntoView({ block: "nearest" });
      announce(`Showing ${rows.childElementCount} of ${hits.length}${remaining ? "" : " companies"}.`);
    }
  }
  more.addEventListener("click", appendBatch);
  appendBatch();
  return panel;
}

function guidance(hits, companies) {
  const mode = hits[0].evidence[0].mode;
  if (mode === "approximate_number") return "The number you entered differs from this one. Check the full number against your document.";
  if (mode === "number_prefix") return "This company number starts with your fragment. Check all 21 characters.";
  if (mode === "approximate_name") return "Similar spelling only. Confirm the company number before using this result.";
  if (hits.length > 1 && hits.every(hit => companies.get(hit.number).name === companies.get(hits[0].number).name)) {
    const first = companies.get(hits[0].number);
    const same = hits.every(hit => {
      const row = companies.get(hit.number);
      return row.state === first.state && row.status === first.status;
    });
    return (same ? "Same name, state and status." : "Same registered name.") +
      " Compare company numbers and incorporation dates.";
  }
  if (hits.length > 1 && hits.some(hit => hit.evidence[0].field === "former" && hit.evidence[0].mode === "exact")) {
    return "Includes a former name. Check the current name and company number.";
  }
  if (hits.length > 5) return "Narrow the results with an industry word, state or status.";
  return null;
}

function spellingButton(region, label, value, action) {
  const button = node("button", "spelling", label);
  button.type = "button";
  button.addEventListener("click", () => {
    if (!region.hidden && region.contains(button)) action(value);
  });
  return button;
}

function renderEmpty(region, result, clearFilters, {switchSpelling, dismissed, dismissSpelling, raw}) {
  const { state, unfilteredCount, correction } = result;
  const filtered = state === "filtered_empty";
  const [title, message] = filtered
    ? ["No matches with these filters", `Your filters hide ${count(unfilteredCount)}. Clear them to see the full list.`]
    : instructions[state];
  const panel = node("div", "message");
  panel.append(messageIcon(), node("h2", "", title), node("p", "", message));
  if (correction && !dismissed) {
    const prompt = "This spelling could lead to a different company. Check the number on your document.";
    const button = spellingButton(region, "Try " + correction, correction, switchSpelling);
    panel.lastChild.textContent = `You searched for “${raw}”`;
    const keep = node("button", "keep", "Keep my search");
    keep.type = "button";
    keep.addEventListener("click", () => {
      if (!region.hidden && region.contains(keep)) dismissSpelling();
    });
    panel.append(node("p", "warning", prompt), button, keep);
    region.append(panel);
    return `${title}. ${prompt} ${button.textContent} or keep my search.`;
  }
  if (filtered) {
    const button = node("button", "primary", "Show all matches");
    button.type = "button";
    button.addEventListener("click", clearFilters);
    panel.append(button);
  }
  region.append(panel);
  return `${title}. ${message}`;
}

function matchLabel({ exactEligible, exactTotal, hits }) {
  if (exactEligible) return "exact match";
  if (exactTotal) return "related match";
  const mode = hits[0].evidence[0].mode;
  if (mode.startsWith("approximate")) return "possible match";
  if (mode === "number_prefix") return "partial match";
  return "match";
}

/** Only a button activation may change the spelling. */
export function renderResults(region, result, companies, clearFilters, announce, options = {}) {
  const { originalQuery = null, switchSpelling } = options;
  const { state, hits, exactTotal, exactEligible, unfilteredCount } = result;
  region.replaceChildren();
  region.hidden = state === "initial";
  if (region.hidden) return "Enter a name or company number.";
  let context = "";
  if (originalQuery !== null) {
    const undo = node("p", "undo");
    context = `Original search “${originalQuery}”. Check the company number.`;
    undo.append(node("span", "", context), spellingButton(region, "Undo", originalQuery, switchSpelling));
    region.append(undo);
    context += ". Undo available. ";
  }
  if (!hits.length) return context + renderEmpty(region, result, clearFilters, options);

  const heading = count(exactEligible || hits.length, matchLabel(result));
  const hidden = exactTotal - exactEligible;
  const primary = exactEligible ? hits.slice(0, exactEligible) : hits;
  const other = exactEligible ? hits.slice(exactEligible) : [];
  const title = node("h2", "", heading);
  const extra = other.length ? count(other.length, "other match") : "";
  const secondary = node("span", "extra", ` · ${extra} hidden`);
  if (extra) title.append(secondary);
  region.append(title);
  const notice = hidden ? `Filters hide ${count(hidden, "exact match")}. Clear filters to compare them.` : "";
  const hint = guidance(primary, companies);
  if (notice) region.append(node("p", "warning", notice));
  if (hint) region.append(node("p", "hint", hint));
  region.append(companyList(primary, companies, announce));
  if (other.length) {
    const disclosure = node("details", "other");
    const summary = node("summary", "", `Show ${extra} with related names`);
    disclosure.append(summary);
    disclosure.addEventListener("toggle", () => {
      if (!disclosure.isConnected) return;
      if (disclosure.open && disclosure.childElementCount === 1) {
        disclosure.append(companyList(other, companies, announce, true));
      }
      summary.textContent = `${disclosure.open ? "Hide" : "Show"} ${extra} with related names`;
      const message = `${extra} ${disclosure.open ? "expanded" : "hidden"}`;
      secondary.textContent = " · " + message;
      announce(message);
    });
    region.append(disclosure);
  }
  const shown = primary.length > BATCH ? `Showing ${BATCH} of ${primary.length}` : "";
  return context + [title.textContent, shown, notice, hint].filter(Boolean).join(". ");
}
