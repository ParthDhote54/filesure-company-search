import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { prepareSnapshot } from "../web/data.js";
import { search, compareHits, distance } from "../web/search.js";

const bundle = readdirSync("dist").find(name => name.startsWith("assets-"));
const rows = JSON.parse(readFileSync(`dist/${bundle}/companies.json`));
const corpus = prepareSnapshot(rows);
const rawFixtures = readFileSync("experiments/fixtures/queries-v1.jsonl");
const manifest = JSON.parse(readFileSync("experiments/fixtures/manifest-v1.json"));
const cases = rawFixtures.toString("utf8").trim().split("\n").map(line => JSON.parse(line));
const ids = hits => hits.map(h => h.number);
const run = (raw, filters = {}) => search(corpus, { raw, filters });
const byId = new Map(rows.map(row => [row.company_number, row]));

test("a shortened miss offers text only, and a fresh request recovers the former name", () => {
  const raw = "  EVERLNE   foods ";
  const miss = run(raw);
  assert.deepEqual(miss, { state: "no_match", hits: [], unfilteredCount: 0,
    exactEligible: 0, exactTotal: 0, correction: "Everline Foods" });
  assert.equal(search(corpus, { raw }, { fuzzy: false }).correction, null);
  assert.equal(run(raw, { state: "Delhi" }).correction, null);
  const filters = { state: "West Bengal", status: "Active" };
  assert.equal(run(raw, filters).correction, miss.correction);
  const hit = run(miss.correction, filters).hits[0];
  assert.equal(hit.number, "U91543WB1991PTC100411");
  assert.equal(hit.evidence[0].original, "Everline Foods Pvt Ltd");
  assert.equal(hit.evidence[0].field, "former");
});

test("tentative spelling respects direct results, ambiguity and unsafe contexts", () => {
  for (const raw of ["Everline Goods", "Everline Folds", "India Softwre", "Private Tradng",
    "U53131KA2023PTC103015", "Everlne Foods Pvt Ltd", "Everline Foods", "Everlne",
    "Everlne Fods", "Fods 1234", "Everlne Foods Foods", "Everlne/Foods"]) {
    assert.equal(run(raw).correction, null, raw);
  }
  assert.equal(run("Falcorny Healthcare").correction, "Falconry Healthcare");
  assert.equal(run("Falconry Healthcare").hits.length, 2);
  const ambiguous = prepareSnapshot([
    { ...rows[0], name: "Aldren Foods Limited", state: "Delhi", old_name: "" },
    { ...rows[1], name: "Aldeen Foods Limited", state: "Gujarat", old_name: "" },
    ...rows.slice(2)
  ]);
  for (const filters of [{}, { state: "Delhi" }]) {
    assert.equal(search(ambiguous, { raw: "Alden Foods", filters }).correction, null);
  }
});

test("a retry cannot combine different fields or override filtered-empty", () => {
  const split = prepareSnapshot([
    { ...rows[0], name: "Halcyon Agro Limited", old_name: "Other Foods Limited" },
    ...rows.slice(1)
  ]);
  assert.equal(search(split, { raw: "Halcon Foods" }).correction, null);
  assert.equal(search(split, { raw: "Halcon Agro" }).correction, "Halcyon Agro");
  assert.equal(run("Everline Foods", { state: "Delhi" }).state, "filtered_empty");
  assert.equal(run("Everline Foods", { state: "Delhi" }).correction, null);
});

test("the independent labels are intact, and source and published modules agree byte for byte", () => {
  assert.equal(createHash("sha256").update(rawFixtures).digest("hex"), manifest.fixture_sha256);
  assert.equal(cases.length, 1633);
  for (const name of ["data.js", "search.js", "view.js", "main.js"]) {
    assert.deepEqual(readFileSync(`dist/${bundle}/${name}`), readFileSync(`web/${name}`));
  }
});

test("incomplete and invalid snapshots cannot initialize", () => {
  assert.throws(() => prepareSnapshot(rows.slice(1)));
  for (const change of [{ name: "" }, { company_number: rows[1].company_number },
    { old_name: null }, { incorporated: "2023-02-30" }, { paid_up_capital_inr: -1 }]) {
    assert.throws(() => prepareSnapshot([{ ...rows[0], ...change }, ...rows.slice(1)]));
  }
  assert.equal(corpus.names.length, 690);
});

test("all 600 exact numbers, 600 current names and 90 aliases preserve original evidence", () => {
  for (const row of rows) {
    const number = row.company_number;
    const result = run("  " + number.toLowerCase() + "\t");
    assert.deepEqual(ids(result.hits), [number]);
    assert.equal(result.hits[0].evidence[0].mode, "exact_number");
    for (const [field, original] of [["current", row.name], ["former", row.old_name]]) {
      if (!original) continue;
      const hit = run(original).hits.find(h => h.number === number);
      assert.ok(hit?.evidence.some(e => e.field === field && e.mode === "exact" && e.original === original));
    }
  }
});

test("1,444 source-labelled exact cases preserve peers and order with fuzzy recovery enabled", () => {
  const exhaustive = cases.filter(c => c.suite === "A");
  assert.equal(exhaustive.length, 1444);
  for (const c of exhaustive) {
    const request = { raw: c.query, filters: c.filters };
    const out = search(corpus, request);
    assert.deepEqual(out, search(corpus, request, { fuzzy: false }), c.id);
    const exact = out.hits.slice(0, out.exactEligible);
    assert.deepEqual(ids(exact).sort(), c.expected.slice().sort(), c.id);
    for (const h of exact) {
      const reasons = h.evidence.filter(e => ["exact", "exact_number"].includes(e.mode));
      assert.deepEqual(reasons.map(e => e.field).sort(), c.expected_fields[h.number].slice().sort(), c.id);
    }
    assert.equal(new Set(ids(out.hits)).size, out.hits.length, c.id);
    assert.ok(c.exclude.every(n => !ids(out.hits).includes(n)), c.id);
  }
});

test("366 state and status intersections preserve the eligible subsequence and never add hits", () => {
  const filtered = cases.filter(c => Object.keys(c.filters).length);
  assert.equal(filtered.length, 366);
  for (const c of filtered) {
    const original = run(c.query);
    const expected = original.hits.filter(hit =>
      Object.entries(c.filters).every(([key, value]) => byId.get(hit.number)[key] === value));
    const actual = run(c.query, c.filters);
    assert.deepEqual(actual.hits, expected, c.id);
    assert.equal(actual.unfilteredCount, original.hits.length);
    if (original.hits.length && !expected.length) assert.equal(actual.state, "filtered_empty");
  }
  assert.throws(() => run("Gir", { industry: "Other" }), RangeError);
  assert.throws(() => run("Gir", { status: "Missing" }), RangeError);
});

test("Kaveriya preserves former-name collisions and reports hidden exact hits", () => {
  const term = "Kaveriya Chemicals Private Limited";
  const out = run(term);
  assert.equal(out.exactEligible, 4);
  assert.equal(out.hits.length, 6);
  assert.equal(out.hits[3].number, "U58638TG1987PTC139867");
  assert.equal(out.hits[3].evidence[0].field, "former");
  assert.ok(out.hits.slice(4).every(h => h.evidence[0].mode === "tokens"));
  const gujarat = run(term, { state: "Gujarat" });
  assert.deepEqual([gujarat.exactTotal, gujarat.exactEligible], [4, 0]);
  assert.deepEqual(ids(gujarat.hits), ["U10886GJ2013PTC147128"]);
});

test("an ambiguous industry omission stays ambiguous, even though healthcare ranks fifth and seventh", () => {
  const broad = "Falconry India Private Limited";
  const all = run(broad);
  assert.equal(all.hits.length, 9);
  const pair = ["U53131KA2023PTC103014", "U86183KA1989PTC120002"];
  assert.deepEqual(pair.map(n => ids(all.hits).indexOf(n) + 1), [5, 7]);
  assert.deepEqual(ids(run(broad, { state: "Karnataka", status: "Active" }).hits), pair);
  assert.deepEqual(ids(run("Falconry Healthcare India Private Limited").hits), pair);
});

test("both supporting fields on one row, no duplicate company or merged normalized identities", () => {
  const matches = run("Foods").hits.filter(h => h.number === "U77207UP1990PTC163842");
  assert.equal(matches.length, 1);
  assert.deepEqual(matches[0].evidence.map(e => e.field), ["current", "former"]);
  const variants = run("Aarohan Infra India Private Limited");
  assert.equal(variants.hits[0].evidence[0].mode, "exact");
  assert.equal(variants.hits.find(h => h.number === "U81513WB1996PTC161102").evidence[0].mode, "normalized_exact");
  assert.equal(run("girnar  infra India LTD.").hits[0].number, "U75355DL2019PLC103562");
  assert.equal(run("Manthan Logistics Private Limited").exactTotal, 5);
});

test("shortest useful queries choose name starts before word starts and protect industry recall", () => {
  const gir = cases.find(c => c.id === "B-0003");
  assert.deepEqual(ids(run(gir.query).hits).sort(), gir.expected);
  const ind = run("Ind");
  assert.equal(ind.hits.length, 33);
  const both = ind.hits.find(hit => byId.get(hit.number).old_name === "Indrayani Foods Private Limited"
    && byId.get(hit.number).name === "Udayan Textiles India Private Limited");
  assert.deepEqual(both.evidence.map(e => [e.field, e.mode]), [["former", "prefix"], ["current", "partial"]]);
  assert.equal(run("agr").hits.length, 59);
  assert.equal(run("Nar").state, "no_match");
  assert.equal(run("Priv").state, "refine");
  for (const raw of ["Healthcare", "Foods", "Textiles"]) {
    const expected = rows.filter(r => [r.name, r.old_name].some(n => n.split(" ").includes(raw)));
    assert.deepEqual(ids(run(raw).hits).sort(), expected.map(r => r.company_number).sort());
  }
});

test("all 127 labelled full-name typo cases retain a top-five target, including aliases", () => {
  const types = ["deletion", "insertion", "transposition", "substitution", "multi_typo", "former_typo"];
  const typos = cases.filter(c => types.includes(c.category));
  assert.equal(typos.length, 127);
  for (const c of typos) {
    const out = run(c.query);
    assert.ok(c.expected.some(n => ids(out.hits.slice(0, 5)).includes(n)), c.id);
  }
  assert.equal(run("Everlne Foods Pvt Ltd").hits[0].evidence[0].field, "former");
});

test("number repairs stay tentative and invalid inputs cannot become exact", () => {
  const safety = cases.filter(c => c.suite === "C");
  let repairs = 0;
  for (const c of safety) {
    const out = run(c.query, c.filters);
    if (c.category === "other_field_overlap") {
      assert.equal(c.expected_state, "refine");
      assert.equal(out.hits.length, 65); // approved change from v1, also independently checked above
      continue;
    }
    assert.equal(out.state, c.expected_state, c.id);
    assert.deepEqual(ids(out.hits), c.expected, c.id);
    if (c.category.startsWith("id_")) {
      const prefix = c.category === "id_partial";
      assert.equal(out.hits[0].evidence[0].mode, prefix ? "number_prefix" : "approximate_number");
      if (!prefix) repairs++;
    }
  }
  assert.equal(repairs, 24);
  assert.equal(run("U-53131KA2023PTC103014").state, "invalid_identifier");
  assert.equal(run("U49858GJ198").state, "refine_identifier");
  assert.equal(run("U49858GJ1988").hits[0].evidence[0].mode, "number_prefix");
  assert.equal(run("U49853GJ1988").hits[0].number, "U49853GJ1988PTC142196");
});

test("filters cannot manufacture uniqueness for hypothetical prefix or typo collisions", () => {
  const number = "U53131KA2023PTC103014";
  const fake = { ...rows.find(r => r.company_number === number), state: "Delhi",
    company_number: "U53131KA2023PTC103016" };
  const modified = prepareSnapshot([fake, ...rows.slice(1)]);
  for (const raw of [number.slice(0, 12), "U53131KA2023PTC103015"]) {
    const result = search(modified, { raw, filters: { state: "Delhi" } });
    assert.equal(result.state, "ambiguous_identifier");
    assert.equal(result.hits.length, 0);
    assert.equal(result.unfilteredCount, 2);
  }
});

test("literal evidence outranks approximate evidence in either comparator direction", () => {
  const exact = { number: "Z", evidence: [{ field: "former", mode: "exact", distance: 0 }] };
  const approximate = { number: "A", evidence: [{ field: "current", mode: "approximate_name", distance: 1 }] };
  assert.ok(compareHits(exact, approximate) < 0);
  assert.ok(compareHits(approximate, exact) > 0);
});

test("an invisible format mark must never turn a pasted identifier into an exact hit", () => {
  const id = "U53131KA2023PTC103014";
  for (const raw of [id + "\ufeff", "\ufeff" + id, id + "\u200b"]) {
    assert.equal(run(raw).state, "invalid_identifier");
    assert.deepEqual(run(raw).hits, []);
  }
  assert.equal(run("Everline Foods Pvt Ltd\ufeff").hits[0].evidence[0].mode, "normalized_exact");
  assert.equal(run("Everline Foodſ Pvt Ltd").hits[0].evidence[0].mode, "approximate_name");
  assert.equal(run("\u00a0" + id + "\u0085").hits[0].evidence[0].mode, "exact_number");
});

test("word boundaries, unicode length, empty input and adjacent swaps", () => {
  assert.equal(distance("ABCD", "ACBD", 1), 1);
  assert.equal(distance("😀A", "A😀", 1), 1);
  assert.equal(distance("ABCD", "XYZT", 1), 2);
  assert.equal(run("😀".repeat(256)).state, "invalid");
  assert.equal(run("😀".repeat(257)).state, "too_long");
  assert.equal(run(" ".repeat(100000)).state, "too_long");
  assert.equal(run("\t\u00a0 ", { status: "Active" }).state, "initial");
  assert.equal(run(" Everline\tFoods Pvt. Ltd. ").hits[0].evidence[0].mode, "normalized_exact");
});

test("reversing source order keeps all 1,633 complete outcomes identical", () => {
  const reversed = prepareSnapshot(rows.slice().reverse());
  for (const c of cases) {
    const request = { raw: c.query, filters: c.filters };
    assert.deepEqual(search(reversed, request), search(corpus, request), c.id);
  }
});
