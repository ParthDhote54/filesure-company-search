# FileSure Phase 1 | Search evaluation plan

## Benchmark

The corpus is the 600-record FileSure attachment. Every query searches all 600 records. Fixture labels use direct CSV equality, label membership and independent, written intentions. The generator imports no candidate retrieval or ranking code. Company numbers are the identity keys.

| Suite | Coverage | Role |
| --- | --- | --- |
| A | All 600 numbers, all exact current and former names, repeated names, current/former collisions, state-only and status-only filters, and combinations for ambiguous name groups | Exhaustive offline correctness. Name fixtures can carry several coverage tags. |
| B | Authored partial, prefix, omitted or reordered word, abbreviation, punctuation and case variants, plus seeded single and multiple name edits including former names | Development and held-back relevance. Six exact and safety invariants are assessed separately. |
| C | Empty, broad, malformed, long and unrelated inputs, filtered-empty cases, number edits and prefixes, and a valid number for the wrong intended twin | Safety and input behaviour. Match explanations are machine-checked. |

Fixtures specify expected and acceptable company numbers, field provenance, ranking bands when justified, filters, exclusions and why the label was chosen. Multiple strong matches are expected together. Short or generic queries in C require refinement when their terms fail to identify a usable candidate set. For a valid pasted number, the visible exact input determines the expected company. The fixture records any contradictory latent intent explicitly.

## Integrity and acceptance

The v1 generator freezes the JSONL, corpus hash, seed **61729**, family groups and targets in `experiments/fixtures/manifest-v1.json`. It assigns roughly one third of selected relevance families to held-back evaluation. Authored and generated variants of a named family use the same split where practical. The manifest checks duplicate query leakage and records any target company shared across splits. Held-back outcomes are opened after the development configuration and code hashes are frozen. Family separation reduces memorization but the corpus and fixture author are shared.

| Gate | Proposed threshold or rule |
| --- | --- |
| Exact correctness | 600/600 exact numbers at rank 1. Every eligible literal current and former name appears with its correct field evidence. |
| Identity, filtering and explanation | Zero merged or duplicate identities, filter errors on the tested cases, unsupported exact explanations or approximate identifiers described as exact. All six approved invariants pass. |
| Typo recovery | At least 80% name-typo Hit Rate@5 and 90% recovery for plausible one-edit number fixtures. |
| Ambiguity and negatives | At least 80% complete eligible candidate coverage on labelled ambiguous relevance queries. At most 10% of zero-expected safety cases return candidates. |

Among the four candidate name strategies, prefer those that meet the development typo and ambiguity gates. Within that set, prioritize complete expected-set coverage, then fewer absent expected IDs, and use the simpler strategy for a tie. If none meets the gates, record the shortfall and compare the same coverage measures. The combined identifier policy is a hypothesis to be checked against strict, partial and approximate policies. Ablations test whether extra components should stay or be deferred. Changes after held-back evaluation require a new version and an independently labelled test set.

## Measurement

- Hit Rate@1/3/5 scores any expected candidate. Recall@1/3/5 reports mean per-query fraction retrieved. A query can have more than five valid answers, so judge ambiguous cases by full candidate coverage as well. Precision@K treats labelled alternatives as relevant and uses returned slots on positive fixtures. These labels are deliberately narrow and can understate user-perceived relevance. MRR applies to single-intent positive queries.
- Business failure counts use missing expected IDs, expected IDs retrieved outside the ranking band, labelled ambiguity and preserved peers, invalid match reasons per audited reason, ineligible inclusions plus eligible exclusions, and unsupported certainty per identifier suggestion. A single case can contribute to several counts. Coverage on a constructed suite does not estimate population incidence.
- Search timings use the same fixed mix of query types per strategy, warm-up calls, a monotonic high-resolution clock and separate load and preparation timings. Measure warm engine execution and report memory as an approximate deep Python object size. Browser rendering, real user latency and accessibility are future verification.
