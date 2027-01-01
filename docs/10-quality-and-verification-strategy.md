# FileSure · Phase 2 | Verification plan

Only the experiments and data checks have run. The browser, build, deployment and submission checks below are proposed acceptance gates. The [original matrix](02-requirements-matrix.md) defines scope. Keep the [v1 labels](../experiments/fixtures/queries-v1.jsonl), corpus, source and saved results read-only.

## Two independent checks on the future matcher

1. **Business correctness.** Derive identity sets, original field values and filter membership directly from the CSV. Use the frozen expected IDs, acceptable alternatives, exclusions, rank bands and states unchanged. Report exact, development, previously held-back and safety slices separately. The previously held-back queries are now regression cases. Have a second reader label fresh professional examples before seeing rankings if one is available. Record disagreements and keep unresolved intent visible.
2. **Runtime parity.** Verify the manifest, selection and source fingerprints. Use a test-only Python adapter to replay D and emit one sorted-by-case-ID JSON line per query to a temporary directory. Compare the [reference digest](../experiments/results/comparison.json) using the original serialization before translating fields. The Phase 2 replay reproduced all 1,633 outcomes with SHA-256 `c54f198cbcfff27107c2a4f03f20438b7476966e21757a46f006c312b86f3485`. Reject baseline drift.
3. **Compare the same inputs.** Run the actual release module under Node. Compare state, unfiltered count, full ordered number list and ordered evidence tuples per number including field, mode, original value and integer distance. Map Python `value` to `original`. Test new exact counts independently against raw fields. Check the DOM separately for group visibility, text and every displayed identity. Keep the full diff by case and first differing rank with the build revision. No automatic rebaselining.

### Predeclared differences

| Case | Change and independent acceptance |
| --- | --- |
| B-0003 · Gir | Reduce 72 to precisely the 24 labelled prefix IDs. Keep the same order and evidence as the corresponding v1 subsequence. Confirm that all 24 can be displayed. |
| C-0052 · Healthcare | Change `refine` to `results`. Verify the 65 unique current/former word matches using the CSV and the ordering contract. Guide refinement. If this is the only safety change, the **predicted** raw v1 state agreement is 51/52 and negative queries returning results rise from 0/24 to 1/24. Retain both old scores and new policy checks. |
| New response fields | A spelling retry may offer text only after a genuine miss. It cannot change the original state, hits or order. Confirm acceptance reruns the new phrase as a fresh request. |

Require **1,631/1,631** remaining comparisons identical, both specified changes correct and zero unexplained differences. An unexpected delta stops promotion. Reproduce it from source data and decide whether the matcher or expectation is wrong before proposing any new exception. A Python bug must never override independent identity or safety evidence.

### Cross-runtime edge cases

Use raw Unicode code points for the 256 limit and edit distance, including astral characters. Stop counting at 257. Use Unicode White_Space for collapsing runs, including tabs and non-breaking spaces. Treat a pasted newline as a space before a single-line control can concatenate the surrounding words. Literal matching folds ASCII letters, preserving other letters. For expanded names, keep Unicode letters and numbers, separate punctuation and underscores, then expand terminal abbreviations. Check accents, combining marks, emoji, dotted abbreviations, parentheses, pasted line breaks and mixed case. Python case folding can differ beyond ASCII. Record these as additional edge probes. Do not claim transliteration support. Use ASCII ordinal ID comparisons and integer priorities. Never use a locale collation or convert numbers to numeric keys.

Compare bounded optimal string alignment to an independent full-matrix implementation on small generated edit pairs including adjacent swaps, repeated letters and boundaries 6/7 and 17/18. Check number edits at lengths 19 through 23 and prefix cutoffs at 11/12 and 20/21. Cover a real valid-but-unintended number and synthetic collisions with two one-edit candidates or a shared 12-character prefix. An active filter cannot convert ambiguity into a unique suggestion.

## Six invariant gates

| Gate | Required test in the release engine |
| --- | --- |
| INV-01 | Replay all 1,444 correctness cases with fuzzy on and off. Exact IDs, positions and literal reasons must agree. |
| INV-02 | Reverse input and use both fixed v1 shuffles. Compare 4,899 complete outcomes including evidence and counts. |
| INV-03 | On all 366 filter cases compare with the ordered eligible subsequence computed from the raw source. Include independent state, status and both together. |
| INV-04 | Verify 600 unique identities and all 170 normalized collision groups. Every expected ID survives with original values. |
| INV-05 | For 29 cross-field collisions and 12 same-record dual hits verify one row per number and all relevant fields. Run duplicate checks on every result. |
| INV-06 | Check 1,444 exact cases plus three competing comparator fixtures. Inject exact-versus-approximate conflicts in both input orders. D’s fallback generated no natural direct competition on the exact suite. Test the comparator independently. |

Require zero violations. Keep failures by type. Count missing eligible expected IDs, recovered IDs outside the preferred rank band, ambiguous sets and wrong selections, incorrect field or reason text, leaked or missing eligible IDs, and falsely exact or overconfident number suggestions. Give each its own denominator. A query can fail more than one test. Separately report unlabelled extras, top-five precision and coverage, rejected spelling suggestions and unresolved intent. Actual confusion and wrong selections need a task observation.

## Cases that must survive the port

| Search or transition | Specific expected observation |
| --- | --- |
| Falconry Healthcare India Private Limited | Exact pair `U53131KA2023PTC103014` and `U86183KA1989PTC120002`. Both Karnataka and Active. Full dates and numbers distinguish them. |
| Falconry India Private Limited | Nine token results. Preserve positions five and seven and the known rank-band miss. Karnataka leaves both healthcare IDs. A different industry stays discoverable. |
| Kaveriya Chemicals Private Limited | Three current and one former literal hit, including `U58638TG1987PTC139867`, then two weaker rows. Gujarat leaves `U10886GJ2013PTC147128` with a hidden-exact warning. |
| Manthan Logistics Private Limited | Five exact and one weaker India variant. Broader `Manthan Logistics` keeps the distinct Limited identities. |
| Gir, Ind, Agr, Nar, Priv | Respectively 24, 33, 59, no interior-only hits, and guidance. Test upper/lower case and filtered variants. |
| Girnar Infra (India) Limited | `U75355DL2019PLC103562` is literal. Without parentheses use variant evidence and preserve displayed punctuation. |
| Everline Foods Pvt Ltd and Foods | First finds Quillon Agro India Private Limited by former name. Second includes `U77207UP1990PTC163842` once with Indrayani Foods and Quillon Foods evidence. |
| `U53131KA2023PTC103015`, `U111` and `U49858GJ1988` | One visibly tentative correction ending in 103014, guidance for the shared four-character prefix, then a partial result. Check the near neighbour `U49853GJ1988` separately. |
| Chandika Textiles Private Limited | West Bengal plus Active gives `U64234WB1998PTC181515`. Delhi gives filtered-empty. Clear returns all three exact rows and both weaker rows without retyping. |
| Shortened typos and absent names | Run the [12 probes](../experiments/phase2/probes.py). Test accepting and undoing Everlne Foods, ignoring the false Goods suggestion, multiple possible corrections and suppression after filter exclusion. |

## Performance budgets for implementation

**Measured offline.** D on Python took 2.181 / 28.335 / 35.205 ms at p50 / p95 / worst across 530 warm calls. Estimated engine size was 718,719 bytes. Compact all-string JSON in sorted number order measured 124,043 bytes and 16,199 bytes with local gzip level 9. Actual hosting compression, DOM cost and mobile timings are unknown.

| Proposed budget | How to measure and respond |
| --- | --- |
| ≤150 KiB raw data and ≤250 KiB uncompressed total site assets for first use | Count built bytes and inspect the cold network transfer. Check no remote fonts, CDNs or repeated dataset loads. |
| Cold query-ready ≤2 s laptop and ≤4 s constrained mobile, median of five cold loads each | Record navigation to validated search readiness. Report maximum, transfer, parse and preparation separately. Target parse plus preparation ≤100 ms on mobile. |
| Warm input to visible outcome p95 ≤250 ms laptop and ≤500 ms mobile | Use at least 30 settled actions per profile across IDs, broad names, typo misses, clear and filter. Include any delay and rendering. Trace input to the next paint containing the right result. Record median, nearest-rank p95 and maximum. |
| Aim for laptop p95 ≤50 ms matching and ≤50 ms first rendering. Investigate main-thread tasks over 50 ms | Mark search, filtering and DOM phases. Trace fast typing and composition separately. Require zero obsolete results and working keyboard input. Measure on a laptop and at 360 CSS px with 4× CPU slowdown, 1.6 Mbps and 150 ms RTT. Log hardware, versions and real-phone checks separately. |
| Bounded memory | Compare retained heap and detached nodes after warm-up and two equal 100-query cycles with collection. Investigate sustained growth or more than 5 MiB additional retained memory on cycle two. Verify old lists and snapshots are released. |

Start with prepared strings, direct scans, frame coalescing and 20-row increments. Profile a breach first. Optimize the measured stage, for example avoiding repeated normalization or reducing DOM work. Test a short debounce or worker only for repeated input stalls. Consider an index when scans dominate. Consider an API when freshness, confidentiality or transfer limits change. Repeat parity and responsiveness checks after any change.

## Evidence to retain

Use the built site under a project subpath for browser checks. Test Chromium and a second engine, keyboard and a screen reader, narrow and laptop layouts, zoom and actual touch where available. Exercise cold and warm caches, failed and delayed JSON, invalid schema, blocked script, retry races and an offline reload. No failed load may show a genuine miss. Check test strings with markup in both inputs and sample fields render as text. Verify requests, URL, browser storage, page history and logs contain no search text. Confirm dependency lock integrity and allowlisted release contents.

Keep the revision, environment, fixture hashes, raw failures and timing samples, representative phone/laptop captures, keyboard and assistive-technology observations and signed-out access results. The [matrix](02-requirements-matrix.md) assigns evidence per requirement. State which checks were skipped. Browser automation cannot by itself establish that a professional selected the right company or understood a warning.
