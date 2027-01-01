# FileSure Phase 1 | Search experiment results

**Review verdict.** The frozen hybrid is the leading offline candidate for the 600-row corpus. It meets the exact-match, typo-recovery and safety gates. Broad-query ranking and result presentation require further verification. The [evaluation plan](04-search-evaluation-plan.md) defines the prior targets and [search specification](06-search-behaviour-specification.md) records the resulting recommendations.

## Corpus and benchmark

| Suite | Cases | Composition |
| --- | ---: | --- |
| A correctness | 1,444 | 600 identifiers, 481 exact name strings and 363 filter intersections. Covers all 424 current names, all 90 former-name records, 29 current/former collisions and 132 repeated current-name groups. A name case may cover several conditions. |
| B development | 96 | 86 name-typo cases and 10 other relevance cases covering prefix, partial and omitted words, reordered words, abbreviations, case and punctuation. Ten queries have multiple expected candidates. |
| B held back | 41 | 40 seeded variants across five character-edit types and one authored former-name deletion. Eight of 25 family groups were held back. No labelled candidate ID appears across the two relevance splits. |
| C safety | 52 | 24 zero-expected cases, 24 one-edit identifier repairs, three identifier prefixes and one valid number pasted for the wrong intended entity. |

The fixture compiler uses CSV relationships and authored intent, seed **61729**, and a frozen v1 manifest. The two relevance splits were scored separately. The chosen config and code hashes were recorded after development scoring and before held-back results. The attachment was read as complete Library CSV text after the signed byte transfer failed. Its local UTF-8 snapshot matches 601 lines and 61,117 bytes. Snapshot SHA-256 `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09` was unchanged across runs. Direct comparison against downloaded source bytes was unavailable.

### Search-specific findings

| Transformation | Measured effect on cross-company name evidence | Recommendation |
| --- | --- | --- |
| Case fold, trim and collapse whitespace | Zero additional collision pairs per step on original values. Controlled case and whitespace variants each recovered all five exact Kaveriya Trading peers. | Support predictable literal comparison. |
| Punctuation and parentheses | Turning punctuation into spaces added eight pairs. It recovered the Girnar bracketless query and all five hyphen-variant Kaveriya peers. Deleting parenthetical words added 19 pairs over punctuation handling, and can lose geographic evidence. | Preserve words inside parentheses and rank original literal evidence ahead of normalized evidence. |
| Expand legal abbreviations | 32 additional pairs over punctuation handling. Controlled `Pvt` and `Ltd` probes each recovered all five Kaveriya Trading peers. | Use suffix-scoped expansion and preserve every original identity. |
| Reordered tokens | Sorting name tokens added zero collision pairs over canonical names in this CSV. `Textiles Chandika` recovered five intended rows with all-token matching. | Use token matching for retrieval. Preserve word order in display and prefer literal evidence. |
| Strip legal suffix | 115 new pairs over canonical names. `Manthan Logistics` recovered five Private Limited rows and also the separate Manthan Logistics Limited company. | Keep suffixes in the matching representation. |

Counts use distinct company-number pairs sharing a transformed value. Each normalization probe has its own intent and reports new expected and other IDs in `profile.json`. There was no canonical exact current/former overlap within a record. Twelve real same-record word-overlap cases still exercised both match fields. The two Falconry Healthcare India rows share name, state and status and have distinct 1989 and 2023 incorporation dates. Three current Kaveriya Chemicals rows and one former-name Sahyadriya Foods row share the same search text. The five exact Kaveriya Trading results are distinct from the India variant. The `Chandika Textiles` fragment finds five plausible rows across multiple names.

Token occurrences across 690 current/former values include `limited` 690, `private` 583, `india` 211, `chemicals` 72 and `textiles` 66. There were 583 Private Limited and 107 Limited suffixes after expansion. No token appeared three times or fewer. Short prefixes such as `vas` and `yas` start 31 and 30 current names. Distinctiveness weighting had no measured recovery benefit on development cases.

All numbers use the observed 21-character pattern in this file. Across **179,700** pairs the minimum positional distance is six, with no pair one substitution or adjacent swap apart and no common 20-character deletion key. Hence a one-edit input could not be a neighbour of two dataset IDs under the tested edit operations. This is a property of the sample. A syntactically valid number entered by mistake can still identify the wrong intended company. Prefix `U111` has four candidates. Six-character prefixes are already unique here, so the proposed 12-character threshold is a conservative trial supported by only three 14-character product fixtures.

## Strategy comparison

The four name strategies shared number and filter policies, isolating differences in name retrieval.

| Strategy | Exact IDs | A complete cases | B dev complete | B held-back Top-5 | C false positives | Warm p50 / p95 / worst |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A literal | 600/600 | 1,444/1,444 | 6/96 | 0/41 | 0/24 | 0.427 / 1.957 / 4.193 ms |
| B controlled normalization and tokens | 600/600 | 1,444/1,444 | 11/96 | 0/41 | 0/24 | 0.733 / 2.020 / 3.678 ms |
| C literal and additive edit distance | 600/600 | 1,444/1,444 | 92/96 | 41/41 | 0/24 | 11.217 / 25.176 / 29.163 ms |
| D hybrid with edit-distance fallback | 600/600 | 1,444/1,444 | 96/96 | 41/41 | 0/24 | 2.181 / 28.335 / 35.205 ms |

C and D both had 86/86 development typo Top-5 hits. C preserved all expected candidates on **6/10** ambiguous development queries, compared with D's **10/10**. C had better ranking on some single-intent cases and 41/41 held-back precision slots. D's held-back precision was **41/46**. It recovered every intended held-back record at rank 1 with five additional, unlabelled candidates. The test does not establish whether real users would value those extras.

| D positive relevance | Hit@1 / @3 / @5 | Mean Recall@1 / @3 / @5 | Precision@5 | Single-intent MRR |
| --- | --- | --- | --- | ---: |
| Development, 96 cases | 90/96 · 95/96 · 96/96 | 86.38% · 95.09% · 98.06% | 131/137 | 0.971 |
| Held back, 41 cases | 41/41 · 41/41 · 41/41 | 100% · 100% · 100% | 41/46 | 1.000 |

For D, 17/17 intended records were recovered in each of five controlled development edit categories. The authored development former-name transposition recovered all four candidates, including the former-name row. Partial, prefix and reordered queries recovered 5/5, 33/33 and 12/12 labelled IDs respectively. The omitted-word query recovered 2/2 expected IDs across its full list. Each of the four held-back single-edit categories and the multi-edit category recovered 8/8 intended rows. The sole held-back former-name case also passed. Full coverage and ranking are reported separately for queries with more than five candidates.

### Identifier policy comparison

| Policy | Exact Top-1 | One-edit recovery | Prefix recovery | Incorrect suggestions | Negative inputs with candidates |
| --- | ---: | ---: | ---: | ---: | ---: |
| Strict | 600/600 | 0/24 | 0/3 | No suggestions | 0/10 |
| Exact plus prefix | 600/600 | 0/24 | 3/3 | 0/3 | 0/10 |
| Exact plus one-edit suggestions | 600/600 | 24/24 | 0/3 | 0/24 | 0/10 |
| Combined | 600/600 | 24/24 | 3/3 | 0/27 | 0/10 |

All four operation types passed 6/6 under the combined policy. There were 0/32 ambiguous suggestion states and zero candidates on each of the five malformed, unrelated-number or short-number cases used for the identifier candidate-count report. The shorter ambiguous prefix was routed to guidance. No unsupported exact identifier reason was emitted. An exact valid twin number demonstrates the limits of guessing intent.

## Invariants and business failures for D

| Invariant | Executed | Violations | Evidence |
| --- | ---: | ---: | --- |
| INV-01 | 1,444 | 0 | Compared exact positions and literal evidence with fuzzy enabled and disabled. |
| INV-02 | 4,899 | 0 | All 1,633 outcomes compared under reverse order and two seeded permutations. |
| INV-03 | 366 | 0 | Full filtered rankings equal the eligible unfiltered subsequence. |
| INV-04 | 170 | 0 | Each normalized collision group preserved all distinct company numbers. |
| INV-05 | 41 | 0 | 29 cross-field collision cases and 12 same-record two-field matches. |
| INV-06 | 1,444 + 3 supplemental | 0 | The hybrid additive control yielded no direct approximate competitor for an exact fixture. Three supplementary raw-fuzzy queries produced real competing records and exercised the shared rank comparator. |

| Business category | Count | Consequence and mitigation |
| --- | ---: | --- |
| Retrieval failure | 0/1,883 expected IDs | Exact and plausible candidates were discoverable on this benchmark. Extend authored variants to check where lexical fallback can mask an intended typo. |
| Ranking failure | 1/1,845 retrieved IDs with a specified band | One Falconry Healthcare twin was seventh when the industry was missing. Retain both and surface ways to refine the shortlist. |
| Identity ambiguity | 170/1,633 labelled queries, 0/170 incomplete | Many valid candidates are inherent to a name-only query. Verify that the UI exposes company number, dates and both match reasons. |
| Misleading explanation | 0/2,298 audited reasons | Each machine-readable reason matched its original field and the query operation. Wording and visual emphasis need interface verification. |
| Filter correctness failure | 0/380 ineligible inclusions, 0/373 eligible exclusions | Existing matches can be removed by a filter. Distinguish filtered-empty from a genuine no-match. |
| Overconfident identifier suggestion | 0/27 non-exact suggestions | Preserve an explicit prefix or approximate mode. Verify the future result text with users. |

All four strategies preserved 600/600 eligible exact current-name records and 90/90 exact former-name records on the unfiltered exact-name suite. D had zero duplicate logical results and 0/52 safety state mismatches. A and C had fewer extra results on exhaustive exact-name searches. The tests establish preservation and ordering, while precision illustrates the cost of expanding candidate sets.

## Ablations and open failures

| D variation | Development result | Engineering decision |
| --- | --- | --- |
| No fuzzy fallback | Complete 11/96 and typo Top-5 1/86. Observed p95 2.13 ms. | Keep fuzzy recovery for the assignment. |
| No tokens | Complete 93/96 and ambiguity coverage 7/10. | Keep all-token matching for reordered and incomplete phrases. |
| No abbreviation expansion | Complete 95/96 and ambiguity coverage 9/10. | Keep the small suffix-local transformation. |
| Remove legal suffixes | Complete 91/96 and typo Top-5 81/86. | Reject wider suffix stripping. |
| Former-first or additive fuzzy | Both completed 96/96. Additive matching raised median time from 2.18 to 10.71 ms in this run. | Keep exact field priority explicit and apply fuzzy matching as a fallback. Compare both display orders with users. |
| Limit to one edit | Complete 79/96 and typo Top-5 69/86. Observed p95 9.75 ms. | Keep two edits for longer names as a bounded trial. |
| Relax match by token frequency | Complete 96/96, four rank-band violations versus one, and mean candidates rose from 2.23 to 2.96. | Reject additional frequency logic for this scope. |

| Query or case | Observed outcome | Decision or remaining risk |
| --- | --- | --- |
| `Falconry India Private Limited` | Expected healthcare IDs `U53131KA2023PTC103014` and `U86183KA1989PTC120002` landed at 5 and 7 among nine matching candidates. | With the industry omitted, several businesses have equally strong token evidence. Surface filter/refinement controls and avoid implying that the number-based tie-break knows the user's intent. |
| `kAVERIYA CHEMICALS Private Limited` | A returned the four exact IDs only. D added two weaker token matches, starting with `U10886GJ2013PTC147128` at rank 5. The exact former-name Sahyadriya row is rank 4. | Keep former-name provenance prominent. Evaluate a clearer separation of weaker suggestions during UI verification. |
| `Aarohan Infra India Private Limited` | C returned original literal evidence first and a distinct parenthesized name `U81513WB1996PTC161102` as approximate at rank 2. D recognised the punctuation variant and kept the literal result first. | Exact lookup can surface a different legal identity as a plausible extra. No false positives were observed on the 24 negative safety cases. |
| `Everlne Foods Pvt Ltd` | The literal baseline missed the only expected ID, `U91543WB1991PTC100411`. C and D recovered it with former-name evidence. | Preserve the old name explicitly. No exact-former displacement by weaker approximate evidence was observed. |
| `Gir` | All 24 labelled prefix candidates appeared, but 72 total records matched when interior substrings and tokens were allowed. Unguided `F` had 182, `Ka` 98 and `Private Limited` 506 candidates. Short fuzzy added no candidates in the diagnostic. | Retain guidance for short and generic inputs. Evaluate prefix-only behaviour at three characters and expose recovery rather than treating the candidate list as confirmation. |
| `Chandika Textiles Private Limited`, Delhi | Three unfiltered exact-current results, zero eligible, with a filtered-empty state. A filter-only Karnataka browse returned 62 records. | Offer filter clear or refine. Keep query-led initial behaviour. |
| `U86183KA1989PTC120002` pasted for the 2023 Falconry twin | Tells the truth about the pasted 1989 number while the user intent remains unknown. `U53131KA2023PTC103015` recovered the 2023 number with explicitly approximate evidence. | Preserve visible number and incorporation date before the user selects an entity. |

## Performance and scope

The timing run used Python 3.14.2 on Windows 11, AMD64, with 12 logical CPUs. Seven CSV parses had median **10.749 ms**. D's three construction samples had median **7.403 ms** for normalization and **0.340 ms** for its maps and records. Its estimated Python object footprint was **718,719 bytes** (about 702 KiB), with zero third-party dependencies. Each primary strategy received 24 warm-up calls and five repetitions over 106 cases, with 32 exhaustive, 32 development, 20 held-back and 22 safety queries. Ablations used two repetitions. The long paste guard peaked at 0.011 ms and the selected nonsense samples at 1.483 ms. Samples share one machine and process environment. Small timing differences and different repetition counts limit ablation comparisons.

For `N` records, `U` distinct name values and `H` matches, the lexical path scans `U` values, assembles evidence over the name fields and sorts `H` hits in `O(H log H)`. Name length and token checks contribute to scan cost. The bounded edit loop evaluates a narrow band, with full rolling-row allocation giving worst-case `O(mn)` time and `O(n)` working space per remaining comparison of lengths `m` and `n`. Exact identifier lookup uses a map. Prefix and one-edit identifier checks scan `N` short strings. The representation grows with stored names and tokens. A larger corpus could justify candidate indexing after measuring latency and recall. For 600 records, the measured costs support a local scan without an external search service.

The held-back set is small, dominated by generated one- and two-edit queries, and contains no multi-answer cases. All latency values are warm engine measurements. Browser interaction, accessibility, mobile comparison, final architecture and deployment requirements remain outside the verified offline results. The experiment executed twice with identical comparison JSON hashes, and all eight unit tests passed. See `experiments/README.md` for commands and `experiments/results/` for machine-readable results.
