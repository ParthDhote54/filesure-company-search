// A and D were recorded before editing the product. Recompute both narrower policies,
 // then compare C against the actual current engine for every row.
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {search} from "../web/search.js";
import {prepareSnapshot} from "../web/data.js";
const read = path => JSON.parse(readFileSync(path));
const rows = read("dist/" + readdirSync("dist").find(n=>n.startsWith("assets-")) + "/companies.json");
const db = prepareSnapshot(rows);
const {development, evaluation} = read("verification/supplement-v1.json");
const {challenge, known} = read("verification/challenge-v1.json");
const baseline = read("evidence/phase5/spelling.json");
const results = {};
for (const [set, cases] of Object.entries({development,evaluation,known,challenge})) {
  const details = cases.map(({query,filters,target},index) => {
    const saved = baseline[set].details[index];
    assert.equal(saved.query,query);
    assert.equal(saved.target,target);
    assert.deepEqual(saved.filters,filters);
    const correction = saved.policies.A;
    const raw = query.toLowerCase().trim().split(/\s+/).join(" ");
    const shorter = correction && correction.length < raw.length;
    const repeated = shorter && [...raw].some((c,i) =>
      c === raw[i+1] && raw.slice(0,i)+raw.slice(i+1) === correction.toLowerCase());
    const policies = {A:correction,B:shorter ? null : correction,C:shorter && !repeated ? null : correction,D:correction};
    assert.deepEqual(policies,saved.policies);
    assert.equal(search(db,{raw:query,filters}).correction,policies.C,query);
    return {query,filters,target,policies};
  });
  const summary = {};
  for (const policy of ["A","B","C","D"]) {
    const offered = details.filter(c=>c.policies[policy]);
    summary[policy] = {positive:cases.filter(c=>c.target).length,
      recovered:offered.filter(c=>c.target === c.policies[policy]).length,
      unintendedOffers:offered.filter(c=>c.target !== c.policies[policy]).length};
  }
  results[set] = {summary,details};
}
assert.deepEqual(JSON.parse(JSON.stringify(results)), baseline);
for (const [set, result] of Object.entries(results)) console.log(set, result.summary);
