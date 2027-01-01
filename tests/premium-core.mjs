// Offline core timing only. Never launches a browser or makes network requests.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

const roots = { baseline: process.env.FILESURE_BENCHMARK_BASELINE || 'test-results/premium-before', candidate: 'dist' };
const fixtures = readFileSync('experiments/fixtures/queries-v1.jsonl','utf8').trim().split('\n').map(JSON.parse);
const variants = [
  {raw:'U53131KA2023PTC103014'}, {raw:'Everline Foods Pvt Ltd'},
  {raw:'Everlne Foods Pvt Ltd'}, {raw:'Healthcare'},
  {raw:'Falconry Healthcare India Private Limited'}, {raw:'Everlne Foods'},
  {raw:'Everline Floods'}, {raw:'x'.repeat(257)}, {raw:''},
  {raw:'Falconry Healthcare India Private Limited', filters:{state:'Karnataka',status:'Active'}},
  {raw:'Healthcare', filters:{state:'Delhi'}}, {raw:'Healthcare',filters:{status:'Active'}},
  {raw:'Falconry Healthcare India Private Limited',filters:{state:'Kerala'}},
];
const q = (values, p) => +values[Math.min(values.length-1, Math.ceil(values.length*p)-1)].toFixed(4);
const stats = values => { values.sort((a,b)=>a-b); return {n:values.length,p50_ms:q(values,.5),p95_ms:q(values,.95),p99_ms:q(values,.99),max_ms:q(values,1)}; };
const reports = {};
let expected;
for (const [name,root] of Object.entries(roots)) {
  const bundle = readdirSync(root).find(n=>n.startsWith('assets-'));
  const dir = `${root}/${bundle}`;
  const {search} = await import(pathToFileURL(resolve(dir,'search.js')));
  const {prepareSnapshot} = await import(pathToFileURL(resolve(dir,'data.js')));
  const bytes = readFileSync(`${dir}/companies.json`,'utf8');
  const initial = [];
  let db;
  for (let i=0;i<25;i++) { const t=performance.now(); db=prepareSnapshot(JSON.parse(bytes)); initial.push(performance.now()-t); }
  const outcomes = fixtures.map(c=>search(db,{raw:c.query,filters:c.filters||{}}));
  if (!expected) expected=outcomes; else assert.deepEqual(outcomes,expected);
  for (let i=0;i<100;i++) search(db,variants[i%variants.length]);
  global.gc?.();
  const heapBefore=process.memoryUsage().heapUsed;
  const plain=[], filtered=[], stressStart=performance.now();
  for(let i=0;i<1300;i++) {
    const request=variants[i%variants.length];
    const t=performance.now();
    search(db,request);
    (request.filters ? filtered : plain).push(performance.now()-t);
  }
  const elapsed=performance.now()-stressStart;
  global.gc?.();
  reports[name]={bundle, init_parse_and_index:stats(initial), searches:stats(plain), filtered:stats(filtered),
    stress:{iterations:1300,elapsed_ms:+elapsed.toFixed(2),heap_before_bytes:heapBefore,
      heap_after_bytes:process.memoryUsage().heapUsed,post_gc:typeof global.gc==='function'},
    frozen_outcomes:outcomes.length};
}
const result={environment:{node:process.version,platform:process.platform,arch:process.arch},
  methodology:'25 parse + index preparations, 100 warmups, 1300 alternating representative searches per build; wall-clock core time only; no DOM/render/network; one process, GC outside timed loop. Sequential run, not a controlled hardware benchmark.',
  budgets:{core_search_p95_ms:50,filter_p95_ms:50,index_p95_ms:100},
  parity:true,reports, browser_metrics:'Not measured by this core-only script; see separate browser verification.'};
result.budgets_pass={search:reports.candidate.searches.p95_ms<=50,filter:reports.candidate.filtered.p95_ms<=50,index:reports.candidate.init_parse_and_index.p95_ms<=100};
writeFileSync(process.env.FILESURE_BENCHMARK_OUT || 'reports/premium/core-performance.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
assert.ok(Object.values(result.budgets_pass).every(Boolean));
