// Test-only bridge. Import the actual release, without changing the production code.
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { isDeepStrictEqual as same } from "node:util";

const input = JSON.parse(readFileSync(0, "utf8"));
const assets = readdirSync("dist").filter(p => p.startsWith("assets-"));
assert.equal(assets.length, 1);
const { prepareSnapshot } = await import(`../dist/${assets[0]}/data.js`);
const { search, distance, compareHits } = await import(`../dist/${assets[0]}/search.js`);
const rows = JSON.parse(readFileSync(`dist/${assets[0]}/companies.json`));
const db = prepareSnapshot(rows);
const request = ({query: raw, filters}) => ({raw, filters});
const outcomes = {}, withoutFuzzy = {}, unfiltered = {};
for (const c of input.cases) {
  outcomes[c.id] = search(db, request(c));
  if (c.suite === "A") withoutFuzzy[c.id] = search(db, request(c), { fuzzy: false });
  if (Object.keys(c.filters).length) unfiltered[c.id] = search(db, {raw:c.query});
}

function supplement(c, snapshot) {
  if (c.names) {
    const altered = rows.slice();
    c.names.forEach((name, i) => {
      altered[i] = { ...rows[i], name, old_name: "", state: ["Delhi", "Gujarat"][i] };
    });
    snapshot = prepareSnapshot(altered);
  }
  const before = search(snapshot, request(c));
  const after = before.correction ? search(snapshot, {raw: before.correction, filters: c.filters}) : null;
  return {before, after};
}
const extra = input.tasks.map(c => supplement(c, db));
const permutations = {};
for (const [name, order] of Object.entries(input.permutations)) {
  assert.equal(new Set(order).size, 600);
  const shuffled = prepareSnapshot(order.map(n => db.companies.get(n)));
  const failures = input.cases.filter(c => !same(search(shuffled, request(c)), outcomes[c.id])).map(c => c.id);
  const spellingFailures = input.tasks.flatMap((c, i) =>
    c.names || same(supplement(c, shuffled), extra[i]) ? [] : [i]);
  permutations[name] = { checks: input.cases.length, failures, spellingFailures };
}

function compete({query, exact, weaker}) {
  return search(db, {raw: query}).hits[0]?.number === exact.number &&
    compareHits(exact, weaker) < 0 && compareHits(weaker, exact) > 0 &&
    [[exact, weaker], [weaker, exact]].every(pair => pair.sort(compareHits)[0] === exact);
}

// Modify the year/type boundary to avoid accidentally generating a valid prefix.
// A real 20-character prefix is tested separately and has priority over edits.
function identifiers() {
  const groups = {};
  function check(group, raw, number, mode, state = "results", filters = {}, data = db) {
    const stat = groups[group] ??= {checks: 0, failures: 0, examples: []};
    stat.checks++;
    const r = search(data, {raw, filters});
    const expected = mode ? [{number, evidence: [{field: "number", mode, original: number,
      distance: Number(mode === "approximate_number")}]}] : [];
    const total = state === "ambiguous_identifier" ? 2 : state === "filtered_empty" ? 1 : expected.length;
    if (r.state !== state || r.correction !== null || !same(r.hits, expected) ||
        r.unfilteredCount !== total || r.exactEligible !== Number(mode === "exact_number") ||
        r.exactTotal !== Number(mode === "exact_number" || group === "filtered_exact")) {
      stat.failures++;
      if (stat.examples.length < 3) stat.examples.push({raw, state, expected, actual: r});
    }
  }
  for (const {company_number:n, state, status} of rows) {
    check("exact", n, n, "exact_number");
    check("lowercase", n.toLowerCase(), n, "exact_number");
    check("whitespace", " \n" + n + "\u00a0", n, "exact_number");
    check("below_11", n.slice(0, 11), n, null, "refine_identifier");
    for (const length of [12, 14, 20]) check("prefix_" + length, n.slice(0, length), n, "number_prefix");
    const changed = n.slice(0, 12) + "Z" + n.slice(13);
    assert.notEqual(changed, n);
    check("substitution", changed, n, "approximate_number");
    check("insertion", n.slice(0, 12) + "Z" + n.slice(12), n, "approximate_number");
    check("deletion", n.slice(0, 12) + n.slice(13), n, "approximate_number");
    check("transposition", n.slice(0, 11) + n[12] + n[11] + n.slice(13), n, "approximate_number");
    check("two_errors", n.slice(0, 12) + "ZZ" + n.slice(14), n, null, "no_match");
    check("short_damaged_19", n.slice(0, 12) + n.slice(14), n, null, "no_match");
    check("long_23", n + "ZZ", n, null, "no_match");
    check("malformed", n.slice(0, 12) + "@" + n.slice(13), n, null, "invalid_identifier");
    const other = {state: db.states.find(s => s !== state), status};
    check("filtered_exact", n, n, null, "filtered_empty", other);
    check("filtered_prefix", n.slice(0, 12), n, null, "filtered_empty", other);
    check("filtered_approx", changed, n, null, "filtered_empty", other);
    check("eligible_approx", changed, n, "approximate_number", "results", {state, status});
  }
  const id = "U53131KA2023PTC103014";
  const fake = {...db.companies.get(id), company_number: id.slice(0,-1) + "6", state:"Delhi"};
  const artificial = prepareSnapshot(rows.with(rows.findIndex(r => r.company_number !== id), fake));
  for (const filters of [{}, {state:"Delhi"}, {state:"Karnataka"}]) {
    for (const raw of [id.slice(0,12), id.slice(0,-1) + "5"]) {
      check("synthetic_collision", raw, id, null, "ambiguous_identifier", filters, artificial);
    }
  }
  for (const raw of ["U99999ZZ9999ZZZ999999", "L00000ZZ0000AAA000000"]) {
    check("unrelated", raw, null, null, "no_match");
  }
  check("other_valid", "U86183KA1989PTC120002", "U86183KA1989PTC120002", "exact_number");
  return groups;
}

for (const raw of [undefined, null, 12]) assert.throws(() => search(db, {raw}), TypeError);
assert.throws(() => search(db, {raw:"Gir", filters:{state:"Unknown"}}), RangeError);
const output = { asset: assets[0], outcomes, withoutFuzzy, unfiltered, extra, permutations,
  competition: input.competition.map(compete), identifiers: identifiers(),
  probes: input.probes.map(c => search(db, request(c))),
  distances: input.distances.map(args => distance(...args)) };
process.stdout.write(JSON.stringify(output));
