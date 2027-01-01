# FileSure Phase 0 | Decisions and risks

All recommendations below are preliminary engineering judgement. **A** refers to the FileSure project brief and **F** to its submission form, both checked in the candidate portal. **D** is the attached CSV. See the [product discovery](01-product-discovery.md) for record examples and the [requirements matrix](02-requirements-matrix.md) for the success checks.

## Product decisions for review

| ID | Decision and options | Preliminary recommendation and user trade-off | Evidence needed |
| --- | --- | --- | --- |
| DEC-01 | Exact match precedence. Promote exact evidence, prioritize all current names, or interleave current and former evidence | Treat an exact number as the strongest lookup. Show exact current and exact former hits ahead of weaker name suggestions and label the match field. A current-first tie-break is a candidate when intent is unknown. Preserve competing former-name hits when the string is also a current name. | D has 29 exact current/former collisions. Check **Kaveriya Chemicals Private Limited** with current-name and legacy-document intents and filters. Confirm both paths are discoverable. |
| DEC-02 | Abbreviations, punctuation and legal suffixes. Literal-only, limited tolerance, or broad rewriting | Evaluate modest normalization of punctuation, whitespace and familiar legal abbreviations for recall. Preserve the supplied display name and prefer literal evidence when meaningful. Broad suffix removal can make distinct legal names look equivalent. | Compare **Pvt Ltd** with **Private Limited** in alias tests, parentheses in **Girnar Infra (India) Limited**, and the **Manthan Logistics** suffix variants. |
| DEC-03 | Partial and short names. Allow broad matching from the first character, require more context, or use guided literal matches | Support meaningful fragments if the quality holds. For very short input, consider exact or literal suggestions and prompt for more characters when ambiguous. Explore whether a suffix-only query should request a distinctive word. | Check broad fragments such as **Chandika Textiles**, short initials and suffix-only input. Inspect candidate counts and believable false positives before setting rules. |
| DEC-04 | Mistyped or incomplete numbers. Strict exact lookup, visibly labelled nearby candidates, or silent substitution | Prefer exact lookup when available. Otherwise evaluate narrowly scoped, explicitly approximate suggestions for plausible mistypes, and provide a refinement prompt for short or unresolvable fragments. This balances A’s error-tolerance requirement with the risk of selecting the wrong legal record. | Label one-edit, transposed, incomplete and unrelated identifiers. Include a mistype that becomes another valid identifier if the data supports a fixture. Such a string can correctly match its record even when it differs from the user’s intended number. Keep the number and identifying details visible for comparison with the source document. |
| DEC-05 | Filters. Strict intersection, automatic widening, or parallel suggestions outside filters | Apply both selected filters visibly and offer clear/reset when they eliminate candidates. Consider explaining which filters removed matches when underlying matches can be detected simply. Automatic widening can make the controls appear unreliable. | Cross-check CSV membership and try a known hit excluded by state, status and both. Confirm users can recover without re-entering the query. |
| DEC-06 | Initial and invalid input. Guided empty state, default list, or filter-only browsing | Start with a short search hint and a clear empty state. Evaluate filter-only browsing against a concrete journey before adding it. For malformed or very long input, keep the page stable and explain a useful next action. | Run a first-use check and compare empty, punctuation-only, pasted long text and zero hits. Decide maximum accepted input after checking real examples. |
| DEC-07 | Ambiguous presentation. Pick a winner automatically, show a flat list, or distinguish candidates with their evidence | Keep one result per company number. Show current name, number, state, status and incorporation date. Label the matching former name or approximate number where relevant. Use a textual cue when multiple plausible rows remain. Consider paid-up capital only where it aids comparison. | Test the same-name, same-state, same-status Falconry pair on mobile. Check whether a reviewer can identify the specified number unaided. |

## Assumptions and approval items

| Assumption or question | Status and investigation |
| --- | --- |
| Current or former name uniquely identifies an entity | Rejected by D. Keep distinct company numbers and match provenance. |
| State and status always disambiguate same-name rows | Rejected by the Falconry pair in D. Include number and incorporation date in the proposed result content. |
| `company_number` is a stable key for the project dataset | Supported within D by 600 unique values. Official identifier coverage beyond the sample is unresolved and unnecessary for the take-home. |
| Empty `old_name` proves there was no rename | Unverified. Treat it as missing supplied history. The dataset does not establish if the field is comprehensive or includes multiple historical names elsewhere. |
| Capital, dates, status and state are current registry facts | Unsupported. A describes fictional companies. Field labels guide presentation and filter semantics for this sample. |
| Search needs an LLM, API or dedicated index | No established requirement. Evaluate the smallest design that meets the quality and latency checks after approving Phase 0. |
| Every approximate query has one intended answer | Rejected where name collisions or partial recall allow several candidates. Use labelled expected sets. |

## Risk register

| ID | Failure scenario and consequence | Severity | Proposed mitigation | Verification |
| --- | --- | --- | --- | --- |
| R-01 | Wrong company looks like a confident match, leading to a wrong record in diligence or client work | High | Show match reason and identity fields. Avoid certainty language for approximate results. | FS-03, FS-04 and FS-05 with near-twins and negative identifiers |
| R-02 | A relevant legal name or alias is missed, driving manual lookup or an incomplete review | High | Test current and former forms, representative typos and variant names against labelled expected IDs. | FS-01, FS-02 and FS-04 |
| R-03 | A name collision or deduplication hides rows, or an old name is mistaken for a current one | High | Preserve key identity and distinguish current and former evidence. | FS-02, FS-05 and FS-13 with duplicate names and cross-field collisions |
| R-04 | Loose tolerance returns irrelevant rows or incorrect identifier suggestions, slowing comparison | High | Treat number-like input as its own product case and validate tolerances with hard negatives. | FS-03 and FS-04 with plausible mistypes, unrelated inputs and first-five review |
| R-05 | Active filters hide a match and the user believes it is absent | Medium | Show active filters, enforce their intersection and offer clear recovery. | FS-06 and FS-07 |
| R-06 | Long input, slow queries or failed data load makes search unusable or misstates availability | Medium | Exercise input bounds, latency and data failure states. | FS-08, FS-12 and FS-13 |
| R-07 | Mobile or keyboard users cannot see identity fields or operate filters | Medium | Verify narrow layout, text readability, focus and result feedback. | FS-09, FS-10 and FS-11 |
| R-08 | Unnecessary architecture consumes the budget and leaves core behaviour unverified | Medium | Time-box decisions, keep the first build proportional, and reserve time for real checks. | FS-14 and the scope review against the three-hour plan |
| R-09 | Incomplete or inaccessible artifacts, scripted video or a premature one-shot send prevents review | High | Preserve genuine exports from the start and check the four components signed out before submitting. | FS-15 through FS-19 and F |

## Phase 1 investigation after approval

After Phase 0 approval, profile name variants, exact and normalized collisions, suffix and punctuation cases, and plausible near-number confusions. Build separate development and held-back query sets with expected company numbers, match reasons and explicitly ambiguous cases. Use them to decide how to handle current-versus-former ties, short and partial queries, identifier suggestions and scope. Assess candidate approaches for relevance and latency before choosing ranking rules or technologies.

### Phase 0 approval and Phase 1 review criteria

Phase 0 scope is approved. The 308 records with shared current names make company disambiguation a core requirement. Use the Phase 1 relevance evidence to inform technology selection.

| ID | Ranking invariant | Proposed verification |
| --- | --- | --- |
| INV-01 | Fuzzy matching preserves exact-match quality | Compare the same exact-number, exact-current and exact-former fixtures with fuzzy matching disabled and enabled. Confirm exact hits remain retrievable, retain their evidence, and stay in their expected ranks or rank bands. |
| INV-02 | CSV order has no effect on deterministic results | Reorder rows using reversed order and seeded permutations. Compare the ordered company numbers and match evidence for queries including tied and ambiguous cases. |
| INV-03 | Filters preserve the relative order of eligible results | For the same query and matching options, compare filtered results with the eligible subsequence of the complete unfiltered ranking. Check both filters alone and together, including a filtered-empty case. Document and justify any exception. |
| INV-04 | Normalization preserves distinct company identities | Use same-name records and punctuation or suffix variants as fixtures. Check the expected set of company numbers before and after normalization. |
| INV-05 | A company matching multiple fields appears once with relevant evidence | Use a query whose matches overlap on one company number, plus a cross-company current/former-name collision. Check one result per company number and verify the evidence for each matched field. |
| INV-06 | Weaker approximate hits cannot displace exact hits without explicit justification | Use a fixture where an approximate hit could compete with an exact hit. Check the rank relationship and record the query, evidence and rationale for any proposed exception. |

### Business failure measures

| Failure category | What to count or review |
| --- | --- |
| Retrieval failure | Expected company numbers missing from the complete result set. Report missed IDs over labelled expected IDs. |
| Ranking failure | Retrieved expected companies below the agreed rank or rank band. Measure on fixtures with a labelled order or acceptable set. |
| Identity ambiguity | Queries with several plausible companies. Record how often the ambiguity occurs and whether all expected identities remain distinguishable. |
| Misleading match explanation | Results whose displayed reason is unsupported by the CSV and query. Report defects over audited results, including former-name and multi-field hits. |
| Filter correctness failure | Ineligible results included, or eligible expected results excluded. Compare with the labelled intersection and report both error counts. |
| Overconfident identifier suggestion | Approximate number suggestions presented as exact or certain. Count over audited identifier suggestions and inspect malformed and no-hit cases. |

Track applicable categories per case and report denominators. Treat genuine ambiguity as an observed property. It becomes a product failure when the result presentation hides or misrepresents it.

Use the simplest eligible approach as the comparison baseline. Require a measured relevance, correctness or latency benefit before adding an algorithm, dependency, abstraction or infrastructure component. Freeze evaluation labels before comparing strategies, keep held-back cases separate from tuning, and report counterexamples, disagreements and unresolved failures. Offline experiments support a decision on this dataset. Production readiness requires evidence from the implemented experience.

## Phase 1 decision review

The Phase 0 decisions above are preserved. The [experiment results](05-search-experiment-results.md) and [proposed behaviour](06-search-behaviour-specification.md) support the following recommendations for review.

| ID | Recommendation and evidence | Alternative considered and trade-off | Remaining uncertainty and verification |
| --- | --- | --- | --- |
| DEC-01 | Keep literal exact current and former evidence ahead of approximate names. Prefer current for equal evidence and use company number as the final tie-break. Exact and ordering invariants passed. | Former-first did not improve development coverage. Both placements preserve the former-name hit, while ambiguous legacy intent can make placement matter. | Offline rank order verified on the fixtures. Verify evidence recognition on the Kaveriya current/former collision in the interface. |
| DEC-02 | Keep punctuation and suffix-scoped abbreviation tolerance while preserving legal suffixes. Suffix stripping added 115 collision pairs and reduced complete development coverage to 91/96. | Reject deletion of parenthetical terms and broad suffix stripping. They can obscure geography or legal type. | Normalization and distinct identity checks passed offline. Confirm reviewer interpretation of original punctuation and suffixes. |
| DEC-03 | Use all-token matches for meaningful partial and reordered names, guidance for short or generic inputs, and bounded whole-name fuzzy fallback. Removing tokens reduced multi-answer coverage from 10/10 to 7/10. | Unguided two-character queries returned up to 98 in the sampled cases. Unrestricted three-character `Gir` matching produced 72 candidates for 24 labelled prefix hits. Frequency relaxation added rank-band violations. | Keep three-character prefix-only behaviour and the fuzzy lower bound open for wider authored checks. The held-back suite was predominantly synthetic. |
| DEC-04 | Use exact lookup, conservative labelled partial results, then unique labelled one-edit suggestions. Combined policy recovered 24/24 repairs and 3/3 partial intents with 0/27 incorrect suggestions. | Strict lookup missed all 24 repairs. A partial-only policy also missed repairs. Valid-but-unintended numbers still resolve to the supplied number. | Candidate modes verified offline. The 12-character minimum is provisional. Visually verify uncertainty and support comparison with original identity attributes. |
| DEC-05 | Apply both filters after ordering. All 366 filter-invariant checks passed. | Automatic widening would add results outside the declared filters. Clear/reset preserves the intended scope. | Offline intersection verified. Test empty recovery and filter controls in the browser. |
| DEC-06 | Start query-led, guide broad or invalid input, distinguish filtered-empty and missing data, and bound very long pastes. All 52 safety states agreed with labels. | Blank-query filter-only browsing returned 62 Karnataka records. Defer it until a concrete browse journey justifies the option. | Offline states and loader failures checked. Browser and accessible messaging remain to verify. |
| DEC-07 | Return one company-number row with all relevant searchable field evidence. Preserve visible current name, number, state, status and incorporation date in the design. | Choosing an automatic winner loses distinct same-name companies. Name-based deduplication loses identity. | Zero identity loss or duplicate logical results in the offline checks. Verify phone-size comparison with the Falconry pair and former-name labelling. |

R-01 through R-04 have offline evidence for candidate integrity, with visible interpretation still open. R-05 and R-06 have offline state and timing evidence. R-07 remains a browser task. The local scan and zero external dependencies reduce R-08 at this corpus size. R-09 remains a submission review item.

## Phase 2 · Decisions for implementation review

Phase 1 approval authorized design. These choices supersede the provisional behaviour where stated. The [supplementary measurements](07-phase1-review-and-product-decisions.md) and [verification gates](10-quality-and-verification-strategy.md) record evidence and tests. Earlier entries describe the decisions at the time they were made.

| ID | Decision, evidence and rejected option | Cost, verification and reopening condition |
| --- | --- | --- |
| DEC-01 | Keep ordered evidence bands including exact former names ahead of weak current hits. Separate the weaker group when literal hits exist. On 215/481 exact queries a flat list would mix in extras. | Disclosure may reduce discovery. Verify Kaveriya’s 4 + 2 grouping. Reopen if people miss the alternatives or exact peers. |
| DEC-02 | Preserve identity, legal suffixes and parenthetical words. Expand only terminal abbreviations. Suffix stripping added 115 colliding pairs. | Some variants remain misses. Test originals and normalized collisions. Extend only for repeated, independently assessed variants. |
| DEC-03 | Use name starts then word starts for three or four letters. Interior matches at five. Suppress legal fragments and guide bare India. Search all industries consistently. `Gir` goes from 72 to a target of 24. Always using word starts would also enlarge `Ind` to 231. | Short interior fragments like `Nar` lose discovery. Verify both declared deltas and counterexamples. Revisit with observed reformulations. |
| DEC-04 | Keep partial numbers from 12, one-edit suggestions at 20–22 after literal lookup, and global ambiguity checks. Six would expose 129 unique prefixes with a one-substitution neighbour. | Twelve still has a dangerous pair. Test both and synthetic ties. Raise the minimum or withhold suggestions if the corpus or wrong-selection evidence changes. |
| DEC-05 | Intersect filters after ranking, before display limits. Keep the query and expose hidden exact counts. Widening would break user scope. All 366 original order checks passed. | Some searches end empty. Verify Delhi and Gujarat recovery and reopen if reset remains unclear. |
| DEC-06 | Query-led start with bounded input and explicit recovery. A confirmed spelling retry can recover abbreviated typos. Avoid automatic substitution after the false Goods → Foods suggestion. | Extra interaction and false proposals. Verify miss, undo and rejection. Remove the retry if confusion outweighs recovered tasks. |
| DEC-07 | Keep one result per company number with all supporting fields, dates and full numbers. Name grouping would obscure 308 rows sharing current names. No inferred industry preference. | More content on phones. Verify same-state twins, both fields and visible former names. Consider comparison tools if errors persist. |

### Architecture records

| ID and problem | Evidence, constraints and decision | Alternatives and trade-off | Verification and reconsideration |
| --- | --- | --- | --- |
| ADR-01 · Runtime and data access | 600 fictional rows fit a small static asset. Run native JavaScript on the device. Queries stay local. | A Python API reuses the experiment but adds a service, network and failure path. The browser downloads every row and requires parity checks. | Measure cold transfer, low-power interaction and query egress. Reconsider a server for private data, rapid updates or exceeded budgets. |
| ADR-02 · Data integrity | Build from one versioned CSV using standard Python. Verify all seven raw fields against a stable manifest and emit versioned JSON. | Runtime CSV parsing moves malformed-row handling to users. Hand-maintained JSON risks drift. Build conversion adds a step. Original transport bytes remain unverified. | Check field equality, wrong schemas and stale releases. Review a new snapshot before changing the digest or category lists. |
| ADR-03 · Matcher | Keep D’s token, suffix-expansion and bounded fallback rules. Scan prepared names and use a number map. Development ambiguous coverage was 10/10 versus C’s 6/10. | C performed better on single-result precision. A library or index still needs explicit provenance and stable ordering. D adds noise and porting effort. | Recheck the full diff, six invariants, new tasks and timings. Replace only on demonstrated improvement with identity safety intact. |
| ADR-04 · Presentation | Single form, native controls, semantic list, small local controller and 20-row increments. Nine Falconry candidates fit together. | A framework or virtual list adds packages and focus complexity. Imperative rendering needs deliberate focus and stale-event handling. | Review keyboard, screen reader, larger lists and rapid refinement. Reconsider when measured DOM cost or additional views justify it. |
| ADR-05 · Quality | Reuse frozen fixtures and Python checks. Use Node’s runner and a locked development-only Playwright dependency for browser integration. | Snapshots alone cannot establish correct identity. Manual-only regression is costly over 1,633 cases. Browser binaries and two runtimes add setup work. | Run clean install, deterministic builds, independent expected-set checks and a human task review. Reduce overlap once the port stabilizes, retaining the frozen baseline. |
| ADR-06 · Release | Free public access and a public repository fit GitHub Pages. Publish only a tested static artifact after privacy review. | Avoid a second hosting account and a live backend. Pages requires subpath-safe assets and depends on host availability. | Check signed-out access and rollback. Switch to a verified free static host if Pages is unavailable by the release checkpoint. |

### Phase 2 risk update

| Risk | Exposure and mitigation | Closure evidence or escalation |
| --- | --- | --- |
| R-01 to R-05 | High impact from plausible wrong selections, suppressed aliases and hidden exacts. Retain the near-prefix pair, correction false positive and Falconry disagreement as acceptance cases. | Readable reasons, correct eligibility and independent task observations. Leave residual ambiguity visible. |
| R-06 and R-07 | Browser timing, touch and assistive use are still unknown. Measure the first working slice on a constrained device. | Keep traces and accessibility findings. Fix stale results or clipped identifiers before release. |
| R-08 | A custom port and browser setup could exceed the assignment effort. | Ship the vertical slice first. Cut optional conveniences and the extra spelling retry before sacrificing safety or testing. |
| R-09 | **High, open before publication.** Earlier conversation output may expose a private application link. An authentic export could repeat it. | Inspect complete files, share previews and history privately. If exposed, hold sharing, arrange access invalidation and obtain a safe method acceptable to FileSure. No fabricated or edited substitute. |
| R-10 · Cross-runtime drift | High. JavaScript character handling, sorting and edit boundaries can change results. | Block unexplained differences against v1, including reason order. Record changes case by case. |
| R-11 · Source or release drift | High. Original bytes are unavailable and mixed cached releases could serve stale data. | Require the field fingerprint and a versioned, validated asset. Fail visibly, retry, and revert to a verified release on persistent failures. |
| R-12 · Misleading success metrics | Medium. Held-back cases are now known. A winning rank can hide uncertainty or noise. | Preserve raw scores and known misses. Seek fresh labelled tasks and count wrong identifications before inferring user impact. |

## Phase 4 · 30 December 2026

| Decision | Production rule and evidence | Residual risk |
| --- | --- | --- |
| DEC-03, DEC-06 | On a global miss only, offer a fresh search for one unambiguous two-word spelling. Require one intact word in the same name field, at least four letters in the damaged word, one insertion, deletion or adjacent swap and an eligible supporting record. Exclude legal terms, India and nonalphabetic input. Resolve phrase conflicts before filtering. The user must accept. Keep the original for Undo until an edit or restart. | All seven development recoveries survived excluding substitutions. That avoided Goods and Folds, but missed two substitutions in the separate evaluation. Floods can still be changed to Foods if accepted. Never infer a legal identity from this suggestion. |
| DEC-02, DEC-04 | Collapse Unicode White_Space only. An invisible U+FEFF at an identifier edge previously yielded an exact hit through JavaScript trim. Preserve it for malformed-input routing. Regression tests now cover the engine and Chromium. | External document encodings and non-ASCII case folding remain outside full equivalence. |
| DEC-01, DEC-05, DEC-07 | Retain the ordered evidence bands, disclosure of weaker matches, explicit filters and number tie-break. The Falconry omission supplies no industry evidence. Karnataka narrows nine records to two. | One target still ranks seventh. Check comparison behaviour before changing precedence. |

R-10 is closed for the v1 cases on this build. R-12 remains open. The [Phase 4 review](12-phase4-verification.md) distinguishes approved changes, additional probes, failed examples and pending human checks. R-09 remains a publication blocker.

## Phase 5 · 30 December 2026

| Decision | Evidence and rationale | Revisit when |
| --- | --- | --- |
| DEC-03 / DEC-06 · restrict spelling removals | Only remove a repeated character after testing global ambiguity. Zero unwanted challenge offers vs three, with 3/6 vs 5/6 recoveries. Preserves 6/9 on the original evaluation. Always show retained input, rejection and Undo. | Independently labelled searches quantify the cost of missed recovery and wrong acceptance. |
| DEC-01 / DEC-05 / DEC-07 · preserve order and expose uncertainty | All 338 extra candidates remain available. Label visible batches and hidden groups. Keep a full number, date and known alias on each relevant row. Eight pairs share name, state and status. No capital column or implied credit judgement. | People still confuse peers using the original document. |
| Announcements and control styling | A 300 ms pause collapses 15 writes to one in the measured burst. Explicit actions stay immediate. Native controls, stronger boundaries and visible focus remain. | Speech or phone testing uncovers delayed or duplicate feedback. |
| Tooling and costs | Development-only axe-core supplements keyboard, tree and geometry inspection. Retain local scan and 20-row batches. No runtime dependencies. | Repeated performance failures on target devices justify profiling or smaller batches. |

R-12 remains open for unaided use, assistive technology and phones. R-09 remains open for publication privacy. See [audit](13-product-experience-audit.md) and [verification](14-phase5-verification.md).

## Phase 6 · 30 December 2026

| Decision | Why | Revisit when |
| --- | --- | --- |
| Retain the Phase 5 production bytes | No blocking defect in the independent primary-set checks. Exact-first ranking and the conservative spelling trade-off remain traceable. | A real task shows a wrong selection, missed required match or unusable control. |
| Measure layout before optimising | Broad rows cost more than the search scan in the recorded trace. Aggregate latency passed. A worker would leave layout on the main thread. | Profile a repeatable stall on a physical device before varying the batch or render policy. |
| Separate deployment and source packages | A prebuilt site can be reviewed without uploading tests or chat history. Prefer Cloudflare Pages Direct Upload for the one-off demo. Keep the optional GitHub workflow inactive. | After approval, verify the public URL and repository separately. |
| Keep historical material behind a short reviewer guide | Provenance matters for reproducibility and the live change interview. | Review the genuine exports for privacy and readability before public access. |

See [release audit](15-release-audit.md) for limitations and [manual worksheet](16-manual-validation.md) for the unresolved checks. R-09 and R-12 remain open.
