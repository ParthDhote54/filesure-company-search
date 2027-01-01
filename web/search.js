/**
 * @typedef {{field:"current"|"former"|"number", mode:string, original:string, distance:number}} Evidence
 * @typedef {{number:string, evidence:Evidence[]}} Hit
 * @typedef {{raw:string, filters?:{state?:string|null,status?:string|null}}} Request
 * @typedef {{state:string,hits:Hit[],unfilteredCount:number,exactTotal:number,exactEligible:number,correction:string|null}} Outcome
 */

export const MAX_QUERY = 256;
const MIN_PREFIX = 12;
const ID_LENGTH = 21;
const GENERIC = ["private", "pvt", "limited", "ltd", "india"];
const BANDS = ["exact", "normalized_exact", "prefix", "partial", "normalized_prefix",
  "normalized_partial", "tokens", "approximate_name"];

function literal(text) {
  // String.trim() also removes U+FEFF, which must not turn a malformed ID into an exact hit.
  return text.replace(/\p{White_Space}+/gu, " ").replace(/^ | $/g, "")
    .replace(/[A-Z]/g, c => c.toLowerCase());
}

function normalize(text) {
  return text.replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    .replace(/(^| )ltd$/, "$1limited")
    .replace(/(^| )pvt limited$/, "$1private limited");
}

/** Each populated source field stays attached to its own legal identity. */
export function prepareNames(companies) {
  const names = [];
  for (const { company_number: number, name, old_name } of companies) {
    for (const [field, original] of [["current", name], ["former", old_name]]) {
      if (!original) continue;
      const raw = literal(original);
      const clean = normalize(raw);
      names.push({ number, field, original, raw, clean, words: new Set(clean.split(" ")) });
    }
  }
  return names;
}

// Bounded optimal string alignment. Keep two previous rows for adjacent swaps.
export function distance(left, right, limit) {
  const a = Array.from(left);
  const b = Array.from(right);
  const over = limit + 1;
  if (Math.abs(a.length - b.length) > limit) return over;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  let older;
  for (let i = 1; i <= a.length; i++) {
    const row = Array(b.length + 1).fill(over);
    row[0] = i;
    for (let j = Math.max(1, i - limit); j <= Math.min(b.length, i + limit); j++) {
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1,
        previous[j - 1] + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], older[j - 2] + 1);
      }
    }
    older = previous;
    previous = row;
  }
  return Math.min(previous[b.length], over);
}

function empty(state, unfilteredCount = 0) {
  return { state, hits: [], unfilteredCount, exactTotal: 0, exactEligible: 0, correction: null };
}

function matchesExactly(hit) {
  return ["exact", "exact_number"].includes(hit.evidence[0].mode);
}

function allowed(row, filters) {
  return (!filters.state || filters.state === row.state) &&
    (!filters.status || filters.status === row.status);
}

// Filter an already ranked collection. Excluding all hits must never trigger a new search.
function eligible(companies, ranked, filters) {
  const hits = ranked.filter(({ number }) => allowed(companies.get(number), filters));
  return {
    state: hits.length ? "results" : ranked.length ? "filtered_empty" : "no_match",
    hits, unfilteredCount: ranked.length,
    exactTotal: ranked.filter(matchesExactly).length, exactEligible: hits.filter(matchesExactly).length,
    correction: null
  };
}

function byNumber(companies, input, filters, fuzzy) {
  const raw = input.toUpperCase();
  if (raw.length < MIN_PREFIX) return empty("refine_identifier");
  let mode = "exact_number";
  let candidates = companies.has(raw) ? [raw] : [];
  if (!candidates.length && raw.length < ID_LENGTH) {
    mode = "number_prefix";
    candidates = [...companies.keys()].filter(n => n.startsWith(raw));
  }
  if (fuzzy && !candidates.length && Math.abs(raw.length - ID_LENGTH) <= 1) {
    mode = "approximate_number";
    candidates = [...companies.keys()].filter(n => distance(n, raw, 1) === 1);
  }
  if (candidates.length > 1) return empty("ambiguous_identifier", candidates.length);
  return eligible(companies, candidates.map(number => ({
    number,
    evidence: [{ field: "number", mode, original: number, distance: Number(mode === "approximate_number") }]
  })), filters);
}

function lexical(entry, raw, clean, words) {
  if (entry.raw === raw) return "exact";
  if (entry.clean === clean) return "normalized_exact";
  if (entry.raw.startsWith(raw)) return "prefix";
  if (entry.raw.includes(raw)) return "partial";
  if (entry.clean.startsWith(clean)) return "normalized_prefix";
  if (entry.clean.includes(clean)) return "normalized_partial";
  if (words.every(word => entry.words.has(word))) return "tokens";
  return null;
}

function compareEvidence(a, b) {
  return BANDS.indexOf(a.mode) - BANDS.indexOf(b.mode) || a.distance - b.distance ||
    Number(a.field === "former") - Number(b.field === "former");
}

export function compareHits(a, b) {
  return compareEvidence(a.evidence[0], b.evidence[0]) ||
    (a.number < b.number ? -1 : a.number > b.number ? 1 : 0);
}

/**
 * Propose text for a separate, user-initiated search. Never choose an ID.
 * Require a complete companion word in the same field. Test uniqueness
 * before filters so a location cannot resolve a spelling conflict.
 * @returns {string|null}
 */
function suggestPhrase(snapshot, raw, filters) {
  if (!/^[a-z]+ [a-z]+$/.test(raw)) return null;
  const pair = raw.split(" ");
  if (pair[0] === pair[1] || pair.some(word => GENERIC.includes(word))) return null;
  let phrase = null;
  let visible = false;
  for (const entry of snapshot.names) {
    for (const i of [0, 1]) {
      const typed = pair[i];
      const anchor = pair[1 - i];
      if (typed.length < 4 || !entry.words.has(anchor)) continue;
      for (const word of entry.words) {
        if (word === anchor || GENERIC.includes(word) || distance(typed, word, 1) !== 1) continue;
        // Swaps preserve all letters. Substitution can change Goods into Foods.
        if (typed.length === word.length && [...typed].sort().join("") !== [...word].sort().join("")) continue;
        const candidate = i === 0 ? word + " " + anchor : anchor + " " + word;
        if (phrase && candidate !== phrase) return null;
        phrase = candidate;
        visible ||= allowed(snapshot.companies.get(entry.number), filters);
      }
    }
  }
  // Dropping a single letter can change a real word. Check global ambiguity
  // first so suppression cannot manufacture a unique candidate.
  if (!visible) return null;
  if (phrase.length < raw.length && ![...raw].some((c, i) =>
    c === raw[i + 1] && raw.slice(0, i) + raw.slice(i + 1) === phrase)) return null;
  return phrase.replace(/\b[a-z]/g, letter => letter.toUpperCase());
}

function byName(snapshot, raw, filters, fuzzy) {
  const clean = normalize(raw);
  if (!clean) return empty("invalid");
  const length = Array.from(clean).length;
  const words = [...new Set(clean.split(" "))];
  if (length < 3 || words.every(word => GENERIC.includes(word))) return empty("refine");

  let entries = snapshot.names;
  if (length <= 4 && words.length === 1) {
    const starts = entries.filter(entry => entry.clean.startsWith(clean));
    if (!starts.length && GENERIC.some(term => term !== "india" && term.startsWith(clean))) {
      return empty("refine");
    }
    const candidates = starts.length ? starts : entries.filter(entry =>
      entry.clean.split(" ").some(word => word.startsWith(clean)));
    // Narrow by identity, then check both of its fields for supporting evidence.
    const retained = new Set(candidates.map(entry => entry.number));
    entries = entries.filter(entry => retained.has(entry.number));
  }

  const matches = new Map();
  function record(entry, mode, edits) {
    const { number, field, original } = entry;
    if (!matches.has(number)) matches.set(number, { number, evidence: [] });
    matches.get(number).evidence.push({ field, mode, original, distance: edits });
  }

  for (const entry of entries) {
    const mode = lexical(entry, raw, clean, words);
    if (mode) record(entry, mode, mode === "tokens" ? entry.words.size - words.length : 0);
  }
  // Only the absence of lexical evidence across the entire corpus permits fuzzy fallback.
  if (!matches.size && fuzzy && length >= 7) {
    const limit = length >= 18 ? 2 : 1;
    for (const entry of entries) {
      const edits = distance(clean, entry.clean, limit);
      if (edits <= limit) record(entry, "approximate_name", edits);
    }
  }
  if (!matches.size && fuzzy) {
    return { ...empty("no_match"), correction: suggestPhrase(snapshot, raw, filters) };
  }
  const hits = [...matches.values()];
  for (const hit of hits) hit.evidence.sort(compareEvidence);
  return eligible(snapshot.companies, hits.sort(compareHits), filters);
}

/**
 * @param {ReturnType<typeof import("./data.js").prepareSnapshot>} snapshot
 * @param {Request} request
 * @returns {Outcome}
 */
export function search(snapshot, { raw, filters = {} }, { fuzzy = true } = {}) {
  if (typeof raw !== "string") throw new TypeError("Expected search text");
  if (Object.keys(filters).some(key => !["state", "status"].includes(key)) ||
      (filters.state && !snapshot.states.includes(filters.state)) ||
      (filters.status && !snapshot.statuses.includes(filters.status))) {
    throw new RangeError("Unknown filter");
  }
  if (raw.length > MAX_QUERY && (raw.length > 2 * MAX_QUERY || Array.from(raw).length > MAX_QUERY)) {
    return empty("too_long");
  }
  const query = literal(raw);
  if (!query) return empty("initial");
  const compact = query.replace(/[^a-z0-9]/g, "");
  if (/^[a-z]\d{3}/.test(compact) || (compact.length >= 8 && /\d{5}/.test(compact))) {
    if (query !== compact) return empty("invalid_identifier");
    return byNumber(snapshot.companies, query, filters, fuzzy);
  }
  return byName(snapshot, query, filters, fuzzy);
}
