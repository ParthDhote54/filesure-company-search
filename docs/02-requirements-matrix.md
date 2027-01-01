# FileSure Phase 0 | Requirements and verification

Source key. **A** is the FileSure Careers *The project* tab, including its rubric. **F** is the *Send your work* tab. Both were read in the candidate portal. **D** is the attached `companies(1).csv`. **J** is product or engineering judgement. Priorities are for the assignment. Acceptance examples and numerical targets are proposed checks for future verification.

| ID | Requirement | Source and classification | Priority | Business reason | Observable acceptance | Verification | Failure mode |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FS-01 | Search current names | A, explicit | Must | Find a company from its registered wording | Exact **Chandika Textiles Private Limited** finds all three exact-current rows and keeps them distinct | Expected-number fixture | One duplicate-name record masks its peers |
| FS-02 | Search former names | A, explicit | Must | Find the present record from an older document | **Everline Foods Pvt Ltd** finds `U91543WB1991PTC100411`, displaying the current company name. **Kaveriya Chemicals Private Limited** can also find the row where it is the former name | Unique alias and collision fixtures | Former-name hit disappears or looks like a current-name hit |
| FS-03 | Search company numbers | A, explicit | Must | Find a specific registered record | An exact unfiltered search for `U53131KA2023PTC103014` returns its own record as the exact hit | Check each of the 600 number-to-row mappings | Another company appears as an exact identifier match |
| FS-04 | Tolerate spelling errors across search inputs | A, explicit | Must | Recover candidates from mistyped input | Agreed representative current- and former-name typos reach the expected rows. For a proposed number-typo fixture, `U53131KA2023PTC103015` has no exact row and is one character away from `U53131KA2023PTC103014`. The intended candidate is reachable and clearly marked approximate. Unrelated or malformed numbers never receive an exact label | Controlled typo fixtures and hard negatives | Excessively broad matching or silent identifier substitution |
| FS-05 | Differentiate similar results | A and D, explicit outcome | Must | Help users choose safely | The same-name Karnataka Active Falconry pair is distinguishable using visible company numbers and incorporation dates. Names remain as supplied | Review same-name and near-twin fixtures on laptop and phone | Rows look identical or collapse by name |
| FS-06 | Filter by state and status | A, explicit | Must | Narrow plausible matches to known facts | Each filter applies correctly on its own and together. **Chandika Textiles Private Limited** with West Bengal + Active has exact-current row `U64234WB1998PTC181515`. Compare the actual and expected candidate sets under each filter combination. Changing or clearing a filter recomputes results | CSV-backed intersection and clear checks | Out-of-scope rows leak in or a selected filter stays hidden |
| FS-07 | Guide recovery when nothing matches | A, explicit | Must | Prevent a dead end | A no-hit query gives a specific next step. Active filters remain visible and can be cleared without retyping. The no-result message makes it clear when filters can be adjusted | Browser checks for genuine no-hit and filtered-empty states | Users conclude a record is absent when filters hid it |
| FS-08 | Handle empty, wrong and very long input | A, explicit | Must | Keep search understandable and responsive | Blank or whitespace input shows an initial state. Unrelated input yields intelligible feedback. A long paste finishes without an error, freeze or silent reinterpretation | Browser checks with whitespace, punctuation-only text, unrelated strings and a large paste | Page shows misleading hits or stalls |
| FS-09 | Make first use clear and visually composed | A, explicit | Must | Let evaluators and customers search unaided | First-time reviewer can locate input and filters, understand result fields, and distinguish match evidence. Review typography, spacing, layout and colour on both devices | Short unaided task and visual review | Controls and key details are hard to find |
| FS-10 | Work on phones and laptops | A, explicit | Must | Make lookup practical on either device | Search, filters and all material identity fields are usable at 360 px and laptop width with no page-level horizontal scrolling | Responsive browser smoke check | Mobile layout hides or clips the company number |
| FS-11 | Support basic accessibility | J, inferred | Must | Make core controls usable across input modes | Labelled controls, visible keyboard focus, readable contrast, status communicated in text, and a meaningful result or status update reachable by screen reader | Keyboard walkthrough, contrast audit and assistive smoke check | Users cannot operate filters or perceive result changes |
| FS-12 | Keep result presentation responsive | J, inferred | Should | Preserve momentum while refining a query | Meet the proposed warm-search target below on the agreed profile. Record cold-page timing separately | Browser interaction timings over ordinary and difficult inputs | Input lags or stale results replace newer results |
| FS-13 | Preserve records and report load failure | D and J, inferred | Must | Avoid silently losing identities or reporting a false no-match | All 600 rows retain their company number and supplied display values. Missing `old_name` is harmless. Simulated data-load failure is visible as a failure state | Reconcile source and app counts and identifiers. Simulate failure in the chosen delivery path | Deduplication by name or load failure looks like missing companies |
| FS-14 | Make the search behaviour explainable and maintainable | A architecture rubric and J, inferred | Should | Support diagnosis, change and the live follow-up | Reviewer can trace one input through data, matching, filters and rendering, and rerun a targeted check | Walkthrough using a real fixture and a fresh run | Behaviour is coupled to presentation or difficult to verify |
| FS-15 | Host the working page on a free host | A and F, explicit | Must | Allow frictionless evaluation | Public live URL opens and searches from a signed-out session on mobile and desktop | Fresh signed-out smoke test | Link requires login, points to localhost or serves a broken build |
| FS-16 | Submit a public GitHub repository with all project code | A and F, explicit | Must | Make the implementation inspectable | Signed-out visitor can open the repository and inspect all code needed for the submitted version | Signed-out review and code-to-deployment spot check | Private or incomplete repository |
| FS-17 | Use AI in the workflow and supply complete, authentic conversations | A and F, explicit | Must | Provide review evidence and satisfy eligibility | Use AI during the task and preserve the originals. Every task conversation has its genuine, unedited Markdown export in `ai-chats/`. ChatGPT or Claude.ai conversations also use actual share links, one per line, up to 10 form links. Exported files show the full user messages. Editor chat history is exported into the same folder | Open each export and verify share links as a signed-out reviewer | Missing, unreadable or reconstructed chats prevent review |
| FS-18 | Provide an unscripted video walkthrough | A and F, explicit | Must | Demonstrate ownership and understanding | A publicly viewable link plays screen, face and voice. Aim for five minutes, maximum ten. In the candidate’s own words, show a customer journey, trace input to result, discuss a failure check and a decision including an approach considered, explain how AI was steered, and show a real AI mistake and how it was detected and corrected | Check access and playback signed out. Candidate verifies content and duration | Missing, inaccessible or scripted video prevents progression |
| FS-19 | Submit once through the FileSure form by the deadline | A and F, explicit | Must | Deliver an eligible submission | All four required inputs are ready, both declarations can be truthfully confirmed (own words without a script, plus screen, face, voice and signed-out link access), and one successful send is made by **Friday, 1 January 2027 at 11:59 pm IST**. Optional note is limited to 600 characters | Verify every link before sending and retain portal confirmation afterward | Incomplete, inaccessible or late submission |

## Proposed verification and success measures

Build a small CSV-backed acceptance set labelled by company number and expected match type before tuning. Cover unique and shared current names, aliases and collisions, legal suffixes, punctuation, misspellings, near-twins, filter combinations, malformed and long input. Hold back some labelled cases for a final review. Include literal hits, acceptable alternatives and explicit hard negatives. Optional conveniences are listed in the product discovery scope table.

| Measure | Why and how | Proposed gate and limitation |
| --- | --- | --- |
| Exact number accuracy and identifier safety | Test all 600 exact numbers against their source row and test malformed, missing and plausible mistyped numbers separately | 600/600 exact lookups resolve to their own record without filters. Zero false exact labels on the negative set. This establishes behaviour on the supplied dataset and selected negatives. |
| Unique exact-name and former-name retrieval | Check first relevant position for unique exact current names. Check expected company and match reason for exclusive former-name fixtures | Proposed Top-1 gate is every agreed unique exact name without a conflicting match. Exclusive alias fixtures must retrieve the expected row with former-name evidence. Use candidate coverage for ambiguous queries. Exact fixtures cannot establish typo recall. |
| Candidate coverage and typo relevance | For typo and near-twin fixtures, label every expected number. Inspect first five results and verify the full set remains discoverable. Use Recall@5 when five slots can realistically contain the expected candidates, with false-positive review for each case | Recover all expected literal-name peers, preserve both match types in collision fixtures, and put the intended row in the first five on agreed recoverable, single-intent typo cases. For larger valid sets check findability beyond five. This is a fixture-based check, with no claim of production accuracy. |
| Filter and state correctness | For a fixed query, compare the filtered company-number set with the eligible intersection of its labelled candidates and the CSV state/status values. Exercise unfiltered, each filter alone, combined filters, filtered-empty, no-match, blank and long inputs | Every tested membership and state assertion passes. Coverage is bounded by the selected inputs. |
| Search latency | Measure input or submit to rendered result, including deliberate waits. Use about 30 interactions on a documented laptop and throttled mobile profile, including broad queries, typos and filters | Proposed warm p95 ≤250 ms on laptop and ≤500 ms on the mobile profile. Measure cold load separately. Small samples and emulation give directional evidence. |
| Mobile and accessibility | Run the same search and refinement tasks with keyboard, a narrow viewport and a basic screen reader. Check focus, labels, contrast, dynamic messages and identifier visibility | Core task completes at 360 px and laptop width, with no blocking keyboard or screen reader issue in the smoke check. A conformance assessment would require wider coverage. |

Precision@K is useful only where the first-page candidate set can be labelled credibly. For this assignment, flag concrete irrelevant or misleading results in the first five. Mean reciprocal rank adds little to the unique-hit and multi-answer checks above because it stops at the first relevant result. Record timings and pass counts after implementation checks. Phase 0 measured dataset properties only.

## Phase 1 experimental evidence

These updates describe the frozen local harness and its output. The [strategy results](05-search-experiment-results.md) give the measured cases and remaining limits.

| ID | Evidence status |
| --- | --- |
| FS-01 | Offline verified. 600/600 expected exact-current record hits and evidence preserved. |
| FS-02 | Offline verified. 90/90 expected exact-former record hits and evidence preserved, including current/former collisions. |
| FS-03 | Offline verified. 600/600 exact identifier lookups returned their own record first. |
| FS-04 | Offline supported. 86/86 development and 41/41 held-back name-typo Top-5 hits, plus 24/24 one-edit number repairs with approximate reasons. Short typos and realistic query noise need wider evaluation. |
| FS-05 | Identity preservation verified offline for all 170 normalized collision groups. Browser differentiation of the Falconry pair remains to verify. |
| FS-06 | Offline verified. 366 filtered rankings preserved eligible result order. Zero ineligible rows out of 380 returned and zero eligible expected omissions out of 373. UI filter interaction remains to verify. |
| FS-07 | Offline state transitions verified for filtered-empty and unfiltered no-match cases. Recovery copy and controls remain to verify in the UI. |
| FS-08 | Offline verified. Zero state mismatches on 52 safety cases, including the overlong-paste guard. Browser responsiveness remains to verify. |
| FS-12 | Offline search p95 was 28.335 ms on the measured profile. Browser input-to-render targets still apply. |
| FS-13 | Offline loader and identity checks preserved all 600 records and reported simulated missing or malformed input as a load error. User-facing retry and failure presentation remain to verify. |
| FS-14 | The experimental harness records match reasons, ordered results, source fingerprints and repeatable checks. Two complete comparisons produced identical JSON. Production code structure remains undecided. |

## Rubric evidence

| Category | Evidence to preserve |
| --- | --- |
| AI steering (35) | Authentic chat exports showing precise requirements, decisions, corrections and checks. Use a genuine development mistake in the walkthrough. |
| System architecture (20) | Explain proportionate design choices and trace a query from input to result, including where failure is detected. This also prepares for FileSure’s 30-minute live-change round if shortlisted. |
| Functionality (20) | Report reproducible searches for misspellings, former names, exact numbers, near-twins, filter combinations and recovery states. |
| Presentation (15) | Give a concise, unscripted walkthrough of the actual product and verified behaviour. |
| Design (10) | Show a first-use path on phone and laptop, with readable typography and clear distinctions between identity fields and match evidence. |

Review exported artifacts for private application links or credentials before making the repository public. If an export includes sensitive access material, resolve that with FileSure before publishing an unedited copy. The portal allows a single submission, so verify all links before using it.

## Phase 2 · Evidence required to close each requirement

Phase 1 was approved for design. The Phase 2 replay matched all 1,633 saved hybrid outcomes. Original attachment text and local input agree on the header and 4,200 field values. These are pre-implementation checks. **All 19 items still require completion evidence** against the release or submission. Retain the original scope and priority above. Use [07](07-phase1-review-and-product-decisions.md) for policy changes, [08](08-system-architecture.md) for contracts, [09](09-product-experience.md) for interaction, [10](10-quality-and-verification-strategy.md) for test definitions and [11](11-implementation-roadmap.md) for release steps.

| ID | Automated or repeatable evidence | Human check and completion record |
| --- | --- | --- |
| FS-01 | 600/600 exact-current memberships and correct field evidence. No unique literal name loses first place to weaker evidence. | Verify all three exact Chandika rows in the rendered list. Retain parity report and capture. |
| FS-02 | 90/90 former memberships and all 29 cross-field collisions. | Capture Everline → Quillon and Kaveriya’s current and historical reasons together. |
| FS-03 | All 600 exact numbers resolve only to their own row. | Check a pasted number and the full rendered value against the CSV. |
| FS-04 | Reproduce all 86 development and 41 previously held-back name-typo top-five hits and all 24 labelled one-edit identifier cases. Zero false exact labels. Keep separate negative counts and exceptions. | Inspect approximate number warnings and former-name typos. Save diffs, including extra candidates. |
| FS-05 | Distinct IDs and accessible dates on all identity rows, no duplicate list keys. | Complete both Falconry selections from date and number clues at two widths. Record wrong choices. |
| FS-06 | 366 ordered intersections. Zero missing or ineligible IDs. Test UI change and reset. | Confirm West Bengal plus Active, then clear, with original input retained. Save browser result. |
| FS-07 | Exercise actual miss, filtered-empty, exacts hidden with weak survivors, and clear. | Read each recovery message and complete its next action. Keep screenshots. |
| FS-08 | Test blanks, punctuation, unknown names, malformed numbers, 256/257 code points and a large paste. Check last request wins. | Verify helpful feedback and immediate recovery after editing. Keep event trace. |
| FS-09 | Verify heading, input, visible labels and filters on initial load. | Record an unaided first-use task and review readability, hierarchy and spacing. |
| FS-10 | No horizontal document overflow at 320, 360 and laptop widths. Verify complete, selectable identifiers. | Capture phone touch flow and laptop view. Identify any simulated device. |
| FS-11 | Browser role, accessible name, tab path, focus restoration and live-region checks. | Log keyboard, screen reader, zoom and contrast results with browser and device. No blocking issue. |
| FS-12 | Run the cold and warm profiles in 10. Retain p95, maximum, memory and long-task evidence. | Inspect typing, filters and expanding a long list. Document misses and mitigations. |
| FS-13 | Verify the snapshot digest, seven fields per row, unique IDs and one release per build. Inject corrupt and missing assets and retry. | Record the distinct failure screen and successful recovery without stale rows. |
| FS-14 | Run pinned clean build, frozen comparison and six invariant suites. | Confirm a maintainer can trace one former-name hit and rerun a failing example from the README. |
| FS-15 | Verify built project subpath, all asset responses and deployed revision. | Open the public page signed out on phone and laptop. Record successful searches and reload. |
| FS-16 | Compare release commit and repository. Inspect tracked files and scan history for sensitive values. | Review public source, setup instructions and authentic exports signed out. Record commit. |
| FS-17 | Inventory all chats and reconcile exported Markdown files to originals. Validate link count and format. | Check full user messages, tools and genuine share links where required. Document safe public access. Resolve exposed-access risk before publication. |
| FS-18 | Record runtime and check public link availability. | Candidate checks own unscripted account against all video topics, screen, face, voice and independent playback. |
| FS-19 | Preflight four inputs, conversation link format, optional note length and IST deadline. | Candidate verifies both declarations. Retain private confirmation of a single authorized successful send. |

The B-0003 and C-0052 deltas in 10 apply to the planned implementation only. Keep reporting the original Falconry rank-band miss and the misleading spelling-retry control alongside any improvements. No requirement closes on the strength of a design document alone.

## Phase 3 · Local implementation status, 30 December 2026

These findings cover the local build. A local pass leaves release, user and independent parity checks open where specified. [Reproduction commands, measured timings and captures](../README.md) accompany the code. The [Phase 4 acceptance gates](10-quality-and-verification-strategy.md) and all original labels remain in force.

| ID | Current status | Evidence and next check |
| --- | --- | --- |
| FS-01 | Locally verified | 600 current-name memberships and all three exact Chandika identities. Confirm against the eventual release. |
| FS-02 | Locally verified | All 90 former-name memberships, the Everline journey and the Kaveriya collision. Both reasons survive on one row for Ind. |
| FS-03 | Locally verified | 600/600 exact numbers return their own identity alone. Browser test distinguishes a real exact lookup from a suggested correction. |
| FS-04 | Partially verified | Top-five targets on 86/86 development and 41/41 previously held-back full-name typos. All 24 tested number repairs stayed tentative. Shortened typo retry, ambiguous intent and fresh labels remain open. |
| FS-05 | Partially verified | The same-state Active Falconry twins show both numbers and full dates on desktop and phone layouts. Observe independent selections before claiming people can distinguish them reliably. |
| FS-06 | Locally verified | 366 filtered subsequences preserved. West Bengal plus Active narrowed Chandika to its expected ID. Clearing preserved the query. |
| FS-07 | Locally verified | No-match, filtered-empty, hidden exacts with weaker survivors and one-step recovery passed in Chromium. |
| FS-08 | Locally verified | Blank, malformed, punctuation, Unicode limits, 100,000 characters, multiline paste, rapid edits and recovery passed. |
| FS-09 | Partially verified | All three example actions, tips and first-use layout inspected. Unaided first-use observation is pending. |
| FS-10 | Partially verified | No page overflow or clipped identity fields in Chromium checks at 320, 360, 390, 414, 768, 1024 and 1366 CSS px. Physical phone and second engine pending. |
| FS-11 | Partially verified | Tab sequence, keyboard filter selection, help dismissal and focus restoration passed. Screen reader, contrast and zoom review remain. |
| FS-12 | Preliminary only | 30 synthetic interactions per viewport. Unthrottled two-frame p95 of 35.0 ms at 1366 px and 46.7 ms at 360 px. Constrained device, repeated cold loads and memory checks remain. |
| FS-13 | Locally verified | 600 distinct numbers and 4,200 field values matched. Tests rejected missing or altered data and preserved current input through retry. The original transport bytes remain unverified. |
| FS-14 | Partially verified | Repeatable build, 15 search tests, 3 build tests, 14 browser tests and 8 historical tests passed. Full Python versus JavaScript comparisons and remaining invariant checks await Phase 4. |
| FS-15 | Pending authorization | Local project subpath verified. No public deployment. |
| FS-16 | Pending authorization | Local source and portable archive prepared. Public repository and signed-out review outstanding. |
| FS-17 | Pending privacy review | No chat export published. Resolve the private-link concern in R-09 before any sharing. |
| FS-18 | Pending candidate recording | Unscripted recording and playback checks remain. |
| FS-19 | Pending candidate action | No submission made. Verify every required input before any one-time send. |

This stage implements both predeclared policy changes. The 24 Gir records and 65 Healthcare records pass independent checks. The frozen C-0052 expectation still asks for refinement, so the historical disagreement remains visible. All 1,633 results were compared under reversal within JavaScript. That observation does not establish cross-runtime parity.

## Phase 4 · Local evidence, 30 December 2026

This table updates the Phase 3 status. [Evidence and counterexamples](12-phase4-verification.md) · [Executable gate results](../evidence/phase4-evaluation.json)

| Requirements | Current evidence | Open check |
| --- | --- | --- |
| FS-01, FS-02, FS-03 | All 600 current and 90 former memberships, 600 exact numbers. All 170 normalized collision groups retained. | Check recognition of legacy and current labels with a second reader. |
| FS-04 | 127/127 full-name top-five recoveries. All 27 nonexact number labels checked in Chromium. Confirmed shortened retries solved 6/9 evaluation targets. | Three misses and the Floods counterexample remain. Test whether people reject wrong offers. |
| FS-05, FS-06 | Nine-way ambiguity preserved. Both Karnataka peers remain visible. No incorrect inclusions in 380 or missed targets in 373. | Measure wrong-entity choices and comparison effort. |
| FS-07, FS-08 | Original input, Undo, filter changes, restart, no-hit guidance and a 100,000-character paste tested. Malformed invisible marks cannot produce exact numbers in the tested inputs. | Check real document pastes and recovery wording. |
| FS-09 to FS-12 | Partial. Chromium keyboard, touch emulation and layout checks down to 320 px passed. Timings meet local targets. | Unaided first use, contrast, screen reader, additional engine, actual phone and constrained profile. |
| FS-13, FS-14 | 4,200 values, load failures, repeatable build, full parity contract and 8,367 invariant checks verified locally. | Original transport bytes are unavailable. Recheck the eventual release candidate. |
| FS-15 to FS-19 | Unchanged and outside this phase. | Hosting, repository publication, privacy review, authentic exports, candidate video and submission remain pending. |

## Phase 5 · 30 December 2026

[Audit](13-product-experience-audit.md) · [Tests, screenshots and manual checks](14-phase5-verification.md). Earlier entries remain historical.

| ID | Local evidence | Residual work |
| --- | --- | --- |
| FS-01 | 600 current memberships and all 481 distinct exact-name tasks | Check first-use interpretation |
| FS-02 | 90 aliases and exact former/current collisions, task 02 | Review recognition with an old document |
| FS-03 | 600 exact numbers, tasks 01 and 11 | Verify intent when a valid wrong number is pasted |
| FS-04 | Partial recovery. 127/127 full-name top five, 6/9 shortened. Two risky drops suppressed | Three frozen misses, two additional lost retries and possible unintended offers |
| FS-05 | Shared-name peers retained. All 215 disclosures exercised. Tasks 04–06 and 12 | Observe actual choices without hints |
| FS-06 | 366 subsequence checks, tasks 06–07 | Confirm native pickers on a phone |
| FS-07 | Filter explanation, rejection, retry and Undo, tasks 07–09 | Observe comprehension |
| FS-08 | Long, mixed, malformed, invisible and rapid input, reset cycles | Real clipboard formats |
| FS-09 | Heuristic review and before/after captures | Unaided first use pending |
| FS-10 | 320–1440 CSS px and 200% tab zoom | Physical keyboard overlay, phone browsers |
| FS-11 | Partial. Nine axe scans, keyboard and tree review, contrast samples | Real speech, incomplete colour checks and manual keyboard pass |
| FS-12 | Local laptop and constrained interaction targets met | Investigate long tasks on hardware |
| FS-13 | All 4,200 fields retained, corruption, download failure and retry covered | Original transport bytes remain unavailable |
| FS-14 | Independent replay, policy comparison, focused UI checks and reproducible commands | Live explanation by candidate |
| FS-15 | Deferred | Public hosting |
| FS-16 | Deferred | Public repository |
| FS-17 | Deferred | Review privacy and authentic conversation exports |
| FS-18 | Deferred | Candidate's unscripted walkthrough |
| FS-19 | Deferred | Confirm eligibility and submit once only if authorised |

## Phase 6 · Original portal review on 30 December 2026

Re-read both candidate tabs. The first ten requirements reflect product and design criteria. FS-11 through FS-14 are supporting engineering controls. Publication and delivery remain separate from local correctness.

| FS | Implementation and customer outcome | Evidence | Status and residual limitation |
| --- | --- | --- | --- |
| 01 | Name entries and byName return the current record | 600 memberships and Zephyrus tests | Local pass. Ambiguous fragments can tie |
| 02 | prepareNames retains each alias alongside its current name | 90 memberships and two Lotusfield former peers | Local pass. One historical field per row |
| 03 | byNumber checks the full key before suggesting | 600 numbers plus digit swap | Local pass. A valid wrong number can still mislead |
| 04 | Bounded edits, swap tolerance and explicit spelling retry | 127/127 full-name targets, 6/9 shorter tasks and new alias typo | Partial coverage. No arbitrary multi-error recovery |
| 05 | companyRow shows full number, state, status and date | 481 exact-name disclosures checked, including 215 with extras | Local pass. Confirm independent selection |
| 06 | eligible intersects filters after ordering | Combined, conflict and rapid cases | Local pass. Phone picker pending |
| 07 | renderEmpty distinguishes zero hits from hidden hits | Filter recovery, retry and unrelated query | Local pass. Guidance comprehension pending |
| 08 | Initial examples, invalid routing and MAX_QUERY | Empty, invisible and 100,000-character paste | Local pass. Huge pastes still cost layout time |
| 09 | Labelled controls, focused page and readable result hierarchy | Before/after evidence and sampled contrast | Unaided use pending |
| 10 | Responsive CSS, touch submission, reflow | 103 layout checks and two engines | Physical device pending |
| 11 | Native controls, labelled status and keyboard focus | Nine scans, 16 sampled exceptions and keyboard paths | Speech and forced colours pending |
| 12 | Frame scheduling and 20-row batches | Laptop and 4× slowdown targets met | First broad render can stall |
| 13 | Strict build and integrity-checked fetch | Field equality, corruption and retry | Local pass for the supplied snapshot |
| 14 | Domain, controller and view separate | [Release audit](15-release-audit.md) and rerunnable tests | Candidate live change still untested |
| 15 | Free-host package ready | Root, project path and refresh | Public signed-out check pending |
| 16 | Source included in candidate | Clean build and reviewed file list | Public GitHub push pending |
| 17 | Authentic AI use required | Portal requires exports and accessible links | Missing. Review private material without rewriting history |
| 18 | Candidate video with screen, face and voice | Portal requires own words, no script, maximum ten minutes | Missing. Signed-out playback pending |
| 19 | One submission, four link types and two declarations | Portal inspected read-only | Unsent. Deadline 1 January 2027, 11:59 pm IST |

The final five remain submission requirements. No public or participant checks are inferred from local tests.
