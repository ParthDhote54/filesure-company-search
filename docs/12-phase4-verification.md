# FileSure · Phase 4 verification

30 December 2026 · Local build `assets-9e5efc215db133b6` · 175,158 bytes including 124,043 bytes of company data

**Ready for Phase 5 review.** The build satisfies the offline gates. Choosing the right legal entity remains a human task. No public release, conversation sharing or submission occurred.

[Run the checks](../README.md) · [Machine results](../evidence/phase4-evaluation.json) · [Locked task labels](../verification/supplement-v1.json) · [Requirements](02-requirements-matrix.md) · [Decisions](03-decision-register.md)

## What changed

A shortened miss can offer a new spelling. The input stays intact until the user chooses **Try**, and **Undo** restores it without dropping filters. A manual edit invalidates old results immediately, even before the next frame. A global match prevents a retry even when filters hide it.

The engine uses the existing term sets and bounded adjacent-swap distance. Two distinct ASCII words must include a complete anchor in the same source field. No legal suffix or India qualifies. The damaged word needs four letters and one insertion, deletion or adjacent swap. Only one corrected phrase may exist across the corpus. An eligible row must support it. No new runtime dependency, data service, worker, weight or name-specific rule was added. Snapshot validation and build code already reject unexpected data and publish hashed assets.

## Frozen comparison

The [runner](../verification/verify.py) validates source, labels and selection, then reproduces Python D's original outcome hash `c54f198cbcfff27107c2a4f03f20438b7476966e21757a46f006c312b86f3485`. A temporary reference JSONL file round-trips all cases. [Node](../verification/replay.mjs) imports the built modules. Comparison preserves state, unfiltered count, every ordered number and every ordered field, mode, original string and integer distance. Only representation changes, including Python `value` to JS `original`, are mapped. Exact totals and eligibility are checked directly against raw fields on all 1,633 requests. No new phrase appeared on these requests.

**1,631 identical, two approved changes, zero unexplained.** Phase 3 reversal established order stability alone. Full differences including first differing rank are saved in the machine results.

| Case | Reference | Release | Independent check |
| --- | --- | --- | --- |
| B-0003 Gir | 72 candidates, 74 reasons | 24 candidates, 24 reasons | Precisely the labelled CSV prefixes. Same 24 ordered hits and reasons, first difference at rank 25. |
| C-0052 Healthcare | Refine, no hits | 65 records, 66 reasons | Complete word in a source field. 53 current-led and 12 former-led. Guidance and incremental access checked in Chromium. |

The historical negative metric worsens from **0/24 to 1/24** and state agreement drops from **52/52 to 51/52**. Only Healthcare changed that safety slice. Its use as an industry search was approved. No label was rewritten.

| Invariant | Checks | Violations | Evidence |
| --- | ---: | ---: | --- |
| INV-01 | 1,444 | 0 | Exact IDs, positions, bands and literal reasons with fuzzy enabled and disabled |
| INV-02 | 4,899 | 0 | Full outcomes on reversed CSV order and seeds 741 and 1907. All 41 real-data supplementary tasks also stable across these orders. |
| INV-03 | 366 | 0 | Complete unfiltered sequence restricted by CSV eligibility before any display cap |
| INV-04 | 170 | 0 | Every normalized collision group retains its numbers and original field values |
| INV-05 | 41 | 0 | 29 cross-company field collisions plus 12 same-record overlaps. Duplicate check across all results. |
| INV-06 | 1,447 | 0 | 1,444 exact requests plus three real raw-fuzzy conflicts passed to the production comparator in both orders. Normal fallback prevents natural competition. |

No invariant required a ranking exception or fix. On 27 additional runtime probes, JavaScript keeps long ſ distinct in `Everline Foodſ Pvt Ltd` while Python treats it as exact. A hyphen after U in a number yields explicit invalid-number guidance in JS and a generic miss in Python. Both are limitations of the reference outside v1. Production follows ASCII literal folding and conservative number routing. No transliteration is assumed. JavaScript trim also silently removed U+FEFF. A failing regression demonstrated a false exact number. Using Unicode White_Space only fixed it. All 262 bounded distance comparisons with the full matrix agreed, including repeated letters, astral characters and length boundaries.

## Business outcomes

| Failure or observation | Python v1 | Built JS |
| --- | ---: | ---: |
| Missing expected memberships | 0/1,883 | 0/1,883 |
| Retrieved beyond rank band | 1/1,845 | 1/1,845 |
| Ambiguous tasks, incomplete sets | 170/1,633, 0/170 | 170/1,633, 0/170 |
| Unsupported reasons | 0/2,298 | 0/2,314 |
| Ineligible inclusions, eligible omissions | 0/380, 0/373 | 0/380, 0/373 |
| Overconfident nonexact numbers | 0/27 | 0/27 |

The reason count changes by −50 for Gir and +66 for Healthcare. All 1,883 expected fields survived. No duplicate number or merged identity was observed. All 4,200 source values agree, including blanks. Exact coverage is 600/600 numbers, 600/600 current memberships and 90/90 former memberships. All 127 full-name typos have a top-five target, including 86 development and 41 previously held-back cases. Both are now regression evidence.

### Candidate burden

The same 1,863 of 2,208 occupied top-five slots across positive queries are labelled expected or acceptable in both versions (84.38%). Unlabelled results are not proof of irrelevance. Across 481 exact-name queries, 215 have 338 weaker results behind the existing disclosure. Preserve discoverability without asking users to scan them first.

| Input | Observed comparison |
| --- | --- |
| Falconry India Private Limited | Nine equal token matches. The intended healthcare pair ranks 5 and 7, leaving one outside the band in B-0005. Karnataka narrows to both. No evidence supports guessing the industry. |
| Falconry Healthcare India Private Limited | Two exact current names, both Active in Karnataka. Compare the 1989 and 2023 incorporation dates and full numbers. |
| Kaveriya Chemicals Private Limited | Three exact current and one exact former, two related rows. Gujarat hides all four exact matches and shows a warning. |
| Manthan Logistics Private Limited | Five exact and one related. |
| Gir, Ind | 24 and 33 prefixes. Ind retains current evidence alongside a former prefix for the same ID. |
| Healthcare, Textiles | 65 and 64 candidates. Broad terms still require refinement. |
| Everlne Foods, Everline Goods | Both begin empty. Only the first offers Everline Foods. Acceptance reveals Quillon Agro India Private Limited through its former name. |

### Spelling recovery

Before comparison, lock at least 4/6 original development recoveries, at least half of fresh positive tasks, no unsafe offers, and no lost memberships for an accepted correct phrase. These are authored intent labels with CSV-derived memberships, without an independent human rater.

| Slice | Composition | Outcome |
| --- | --- | --- |
| Development, 15 | 7 positive including a filter repeat, 7 absent, 1 filter guard | No retry solved 0/7. Any one edit solved 7/7 but misdirected Goods and Folds. Excluding substitutions solved 7/7 with 0/8 unsafe offers. All 25 expected memberships recovered. |
| Separate evaluation, 26 | 9 positive, 6 absent, 6 guards, 5 direct | 6/9 solved. 6/6 offers correct, 0/6 incorrect. 6/26 offered, 20/26 without offers including 12 safe abstentions, 5 direct hits and 3 misses. No negative suggestions. |
| Artificial conflicts, 2 | Two plausible spellings, with and without location | 0/2 offered. A state cannot create certainty. |

All 18/18 memberships for accepted evaluation phrases returned without extras. Including withheld tasks this is **18/26**. Eight of nine intended phrases cover multiple IDs. Bluepeok Trading and Rangoliya Tradung need substitutions. DevgrI Softwre lacks an intact anchor. The browser exercised all 13 offered retries and Undo across the two real-data slices.

**Counterexample found after selection.** Everline Floods offers Everline Foods and Bluepeak Tradings offers Bluepeak Trading. Either could be a different business. The nine exploratory probes are retained separately in `post_selection_unscored`. They expose why a unique phrase and even a correct spelling do not establish user intent. Do not extrapolate the observed precision to traffic.

### Identifier safety

11,409 checks, zero failures. Across all 600 numbers, test literal, lowercase, outer whitespace, 11/12/14/20 cutoffs, four representative single edits, damaged 19/23 lengths, two errors, malformed input, eligible and excluded filters. Add six synthetic collision checks, two unrelated values and one valid wrong-intent lookup. The browser confirms original input and tentative wording on 24 edits and three prefixes. A valid pasted 1989 Falconry number must retrieve the 1989 row even when the person intended 2023.

The 179,700 pairs have minimum Hamming distance six. All 600 prefixes at length 12 are unique and no shared single-deletion strings exist. These observations do not validate identifiers beyond this snapshot, nor exhaust every edit position. A 20-character valid prefix takes precedence over diagnosing a missing final character.

## Browser and performance

[Spelling offer](../evidence/phase4/08-spelling.png) · [Former-name recovery](../evidence/phase4/09-former-recovery.png) · [Touch comparison](../evidence/phase4/10-touch-retry.png) · [Phase 3 repeat](../evidence/phase3-repeat.json) · [Phase 4 measurements](../evidence/phase4-timing.json)

Windows 10.0.26300, Ryzen 5 6600H, Chromium 153.0.8010.12, Playwright 1.63.0. Thirty settled interactions per width on loopback, no throttling. Nearest-rank p95 in milliseconds, DOM mutation / two animation frames. Frames approximate visual completion. Each sample includes repeated searches and filters. No physical device or network simulation.

| Width | Historical Phase 3 | Phase 3 same-session repeat | Phase 4 | Phase 4 ready, one load |
| --- | ---: | ---: | ---: | ---: |
| 1366 | 23.5 / 35.0 | 23.4 / 34.4 | 23.3 / 34.0 | 135.6 |
| 360 | 25.6 / 46.7 | 21.5 / 34.1 | 23.6 / 34.2 | 138.3 |

Isolation used three warm-ups and 30 samples per task and width. Matching p95 peaked at 2.6 ms on full-name edits. Shortened lookup rose from 0.8 to 0.9 ms at desktop width. The largest first-batch rendering p95 including forced layout rose from 6.7 to 8.2 ms across widths. The 360 px DOM increase against the repeat was 2.1 ms, while two-frame p95 changed by 0.1 ms. No consistent interaction slowdown requiring an index or worker was demonstrated. Tests cover bounded 256-character misses and 100,000-character rejection. A reported zero is timer resolution.

## Review boundary

Local suite includes 3 build, 19 search, 8 historical and 20 browser tests. The replay is a separate executable gate. Browser checks include keyboard and touch, comparisons, no-result recovery, race conditions, filters, malformed input and injected failures. Unexpected console errors and failed requests fail the suite.

The Windows browser run used the locked local installation. Eighteen tests ran together and two further tests covered every offered retry and all 27 tentative identifiers. All passed. The clean Linux extraction ran the build, search, historical tests and replay. An HTTP 403 on the Playwright package prevented a second Chromium run there. The first cross-platform JSON comparison exposed nondeterministic ordering of two example categories from the Python evaluator. The final adapter sorts JSON object keys only, leaving all arrays, values and frozen sources intact.

Phase 5 should test unaided identification and whether users reject the Floods correction, inspect keyboard and assistive output, compare another browser and a physical phone, then measure constrained warm p95 against 500 ms and laptop p95 against 250 ms. Require no wrong identity, stale action or clipped identifier on the reviewed tasks, report participant counts, preserve all search gates and review privacy before any publication. No release authorization is implied.
