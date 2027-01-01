# FileSure · Phase 2 | Search decisions

**Decision for implementation review.** Retain the hybrid’s ordered match evidence and local scan. Give an exact name its own result group, tighten three- and four-character matching, and offer a spelling correction for some failed two-word searches. Keep every original company number distinct.

The brief requires typo-tolerant current name, former name and number lookup, differentiation, state/status filtering and useful recovery. The operating rules below are engineering decisions. They extend the [Phase 1 recommendation](06-search-behaviour-specification.md). The original labels, results and targets remain the comparison baseline.

## Independent review

**The strongest case for a simpler design** is strategy C. It found all 41 held-back targets at rank 1, filled 41/41 returned top-five slots with labelled IDs against D’s 41/46 and had a lower measured Python p95. It also beat D on development Hit@1, 92/96 versus 90/96. A literal-only scan preserved all exact rows and is the cheapest option for exact lookups.

**Why retain D.** C recovered the complete expected set on 6/10 ambiguous development queries. D recovered 10/10 and handled reordered terms and missing words. Removing tokens lost 14 labelled IDs, removing abbreviation expansion lost five, and removing fuzzy fallback reduced development typo hits from 86/86 to 1/86. Keep those three mechanisms. Drop frequency relaxation, blanket suffix removal, additive fuzzy scoring and alternative strategies from the shipped code. Frequency relaxation raised late expected IDs from one to four. Suffix removal added 115 identity pairs and lost five complete cases. The two-edit allowance helped the constructed long-name typos, so retain the tested bound as a policy parameter.

**What remains uncertain.** Forty of 41 held-back queries were synthetic and all were single-answer. The ten ambiguous development queries offer limited evidence of professional intent. Python timings support feasibility. A Python server would simplify code reuse, but would add operational work and send a professional’s queries off the device. A browser implementation incurs a cross-runtime verification cost. For maintenance, keep one production matcher, a pinned read-only experimental comparator and a versioned corpus check. New evidence should come from independently labelled unfamiliar cases and observed task completion.

## Supplementary evidence

Run `python -B experiments/phase2/probes.py` from the project root against v1. The probes count distinct company numbers across both name fields. They were authored after the original comparison and are diagnostic. No tuning or re-scoring of the held-back set was performed.

| Input | Start of name | Start of any word | Substring | Interpretation |
| --- | ---: | ---: | ---: | --- |
| Gir | 24 | 24 | 72 | Interior fragments added 48 candidates to the prefix intent. |
| Ind | 33 | 231 | 231 | Geography can swamp an initial brand fragment. |
| Agr / Sof | 0 / 0 | 59 / 45 | 59 / 45 | A strict name-start rule would lose industry discovery. |
| Nar | 0 | 0 | 24 | Deliberate cost of requiring more context for an interior fragment. |
| Priv | 0 | 506 | 506 | A suffix fragment gives little identity evidence. |

Across the 25 observed leading three-character strings, summed company memberships were 689 at the beginning, 887 at word starts and 983 anywhere. At four characters they were 689, 689 and 714. At five all three gave 689. These are query–company memberships, with a company potentially appearing for different queries.

**DEC-03 · Short input.** Ask for more at one or two characters. For a single three- or four-character word, prefer the start of current or former names. If that set is empty, allow word starts, excluding bare corporate suffix fragments. A miss prompts for a longer fragment. From five characters, allow interior matches. Choose the fallback before filters. Keep other matching evidence on a retained row. Guide suffix-only and geography-only searches. Handle a standalone industry consistently, including `Healthcare`. It may produce many matches, so expose the count and a refinement hint. The old special case suppressed 65 Healthcare records but allowed 64 Textiles records. This changes one safety-state expectation, explicitly tracked in the [parity plan](10-quality-and-verification-strategy.md).

**DEC-01, DEC-05 and DEC-07 · Broad names.** The Falconry omission case has two preferred healthcare rows plus seven acceptable alternatives. All nine are Active and match the same four input words. The healthcare rows were fifth and seventh, with equal token evidence across all nine. The recorded rank-band miss is real. Its label relies on an industry absent from the query. Treat it as an intent and presentation problem. Show all nine in the first batch and prompt for an industry or state. Karnataka alone reduced the nine to the two healthcare records, which differ by number and date. Keep the existing order and measure whether a reviewer can find either row. A healthcare promotion would harm other valid intents.

**Exact names and weaker alternatives.** Across 481 literal name queries, 215 brought back 338 additional company memberships. A mixed list makes those identities easy to confuse. Discarding them loses near-name discovery. Show all literal hits in one primary group, including former names. Put weaker rows in a counted, expandable group. For Kaveriya Chemicals, that means three current and one former name upfront, then two weaker names containing India. Under Gujarat, only a weaker result survives. Say that filters hid the four exact hits, offer to clear filters and label the surviving candidate separately. An empty eligible set uses the filtered-empty state.

| Identifier length | Shared prefixes | Pairs differing in one position | Unique keys with such a neighbour |
| ---: | ---: | ---: | ---: |
| 4 | 128 | 2,741 | 312 |
| 5 | 13 | 673 | 522 |
| 6 | 0 | 71 | 129 |
| 8 | 0 | 7 | 14 |
| 12 | 0 | 1 | 2 |
| 20 | 0 | 0 | 0 |

**DEC-04 · Numbers.** Retain the provisional 12-character prefix minimum and always label an incomplete match. Two valid examples beginning `U10324` and `U70324` represent different companies. Even at 12, `U49858GJ1988` and `U49853GJ1988` are one substitution apart. Waiting until 20 would discard the three tested 14-character lookups. Twelve is a conservative trade-off, with limited evidence about partial-number demand. Compute uniqueness over the full loaded dataset every time. Multiple candidates require more input. No similarity percentage can establish which legal entity the user intended.

**DEC-02 and DEC-06 · Shortened misspellings.** Full-name edit distance missed six two-word intents including `Falcorny Healthcare`, `Everlne Foods` and `Textiles Chandka`. In a separate probe, one exact anchor plus a one-edit correction of the other word recovered all 24 intended query–company memberships. One of six absent-name controls, `Everline Goods`, also suggested a plausible spelling. That is an observed false suggestion. Keep company results empty until the user explicitly accepts a unique corrected phrase. Preserve the original query for undo. Use this only after an unfiltered miss and verify its value with fresh examples.

## What changes the recommendation

Measure wrong-company choices, first-attempt success, reformulations and time to compare two known rows on identical tasks. Include reviewers searching for the former name and for a different Falconry industry. Favour fewer wrong choices over faster selections. Additional matching rules need a reproducible gain on previously unseen tasks and a review of added misleading matches. Browser speed, user confidence and production quality still need direct evidence.
