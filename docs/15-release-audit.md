# FileSure | Independent release audit

30 December 2026 · **Conditionally approved for review, pending manual validation.** No production behaviour changed. No public deployment, repository creation, chat reconstruction, video or submission.

## Source and decision

I re-read the candidate portal’s project and submission tabs. It asks for one search page over 600 fictional companies. Name, former name and number must tolerate mistakes. Similar entities must remain distinguishable. State/status filters, actionable misses, clear first use and phone/laptop layout matter. The [matrix](02-requirements-matrix.md) maps every requirement. Automated checks, performance budgets and extra challenge sets are engineering choices.

The portal assigns 35 points to AI steering, 20 each to architecture and functionality, 15 to presentation and 10 to design. It requires a signed-out page, public GitHub repository, readable unedited chat exports in `ai-chats/` plus actual share links, and a personal unscripted video. The portal showed all four outstanding. It permits one submission and at most ten chat links. Both declarations must be true. Deadline Friday 1 January 2027 at 11:59 pm IST. Never include private candidate links in release materials. Resolve sensitive content with the organiser before publishing an unedited export.

## Findings and disposition

| Classification | Reproduce and evidence | Consequence, correction and verification |
| --- | --- | --- |
| Release blocker for submission | Visit Send your work signed in. All four items were still needed. | Local ZIPs cannot satisfy these fields. After authorisation, verify all four types signed out, including every export, before the one permitted submission. |
| Important pre-submission improvement | Type Zephyrus on the constrained profile. A traced frame included 355 ms of layout. | A user can pause on a broad match. Check on hardware with the [worksheet](16-manual-validation.md). Test smaller batches only if reproduced. |
| Important pre-submission improvement | Start Firefox without a URL. Playwright Firefox revision 1543 logged InstallerPrefs.sys.mjs line 133, nsIWindowsRegKey.create 0x80004005, then exit 3221225477 with a fresh profile. | No page executed. The registry error precedes the exit but causality is undetermined. Repeat the manual Firefox tasks on a normal installation. Never count a skipped launch as a pass. |
| Important pre-submission improvement | Compare the two Falconry Healthcare companies and test with actual speech and a phone. No participant, speech or device session was observed. | A correct row can still be misread. Require independent identification and recovery. Stop for wrong selections or inaccessible controls. |
| Accepted limitation | Search Falconry India Private Limited, then select Karnataka. The healthcare rows appear fifth and seventh, then both remain. Indrayani Foos can also offer Foods. | Preserve uncertainty. No evidence supports selecting one twin or guessing spelling intent. Confirm against the full number. Recheck the rank band and rejection path. |
| Accepted limitation | The original browser timing script labels all five new contexts cold and measures dispatched events, not typed-key latency. | Its targets cannot validate physical performance. A separate paced trace and same-context return visit are now recorded. |
| Optional future enhancement | Read `tests/experience.mjs`. Its variable `ff` runs WebKit and its JSON report explicitly names WebKit. | Follow the engine name, not the variable. Rename on the next test maintenance pass. No effect on product results. |

Resolved review gaps include the previously inconclusive contrast values, an evaluator guide that mixed several historical checkpoints and the lack of an explicit root/subpath refresh comparison. Follow the [README](../README.md) and the three release test commands to reproduce those checks. No code defect justifying a feature, ranking or production refactor was established.

## Independently reproduced evidence

All 107 original files matched Phase 5 ZIP SHA-256 `bbbe99259c60c5bfa4e43682109a15794dd8d4e36c19b8a91142440ddeec44f8`. Of those, 53 are evidence, 16 experiments and 14 documentation. Keep the seven web sources and Python builder at the front of the review. Only the CSV and integrity manifest from experiments feed the build. Tests, verification adapters and earlier reports remain separate. The generated site is disposable.

- Rebuilt `assets-0387b24272e0fc72`. Sorted CSV rows equalled all generated objects, including 510 blank aliases, 600 identifiers and 4,200 fields. Three build, eight historical, 19 search and 20 Chromium tests passed. The new replay matched [the earlier result](../evidence/phase5/replay.json) byte for byte. No label edits.
- All 1,633 historical items retained 1,631 identical outcomes and the two approved Gir and Healthcare differences. All 8,367 invariant checks and 11,409 identifier checks passed. No missing memberships. One ranking miss remains. Full-name typo top five 127/127, shortened recovery 6/9. The existing browser suite repeated 12 functional tasks, 103 layout checks including 200% zoom and all 481 exact-name queries. Every one of the 338 secondary candidates was accessible across 215 disclosures.
- [Independent cases](../tests/release.mjs) use hand-selected CSV memberships and visible explanations. The test calls no engine function to produce labels. Compare unordered primary sets, retained text and filters. The 20 cases include duplicate former names, a three-way old-name typo with a current-name peer, exact and partial numbers, a digit swap, suffix differences, token order, spelling, conflict, extreme paste and rapid edits. Some literal rows inevitably overlap exhaustive history. These are supplementary scenarios, not unseen production traffic.
- [Browser evidence](../evidence/phase6/browser.json) records 20/20 on each path in Chromium 153.0.8010.12 and WebKit 26.6. Both fresh loads and refreshes worked, with no observed off-path requests or page errors. Four repetitions per intent give 80 executions. No unexpected primary set or explanation, no Firefox outcome. This does not test human comprehension.

## Accessibility

The eight incomplete scans represent **16 node observations**. Axe-core 4.14.1 could not resolve a background image. Both elements are transparent over the banner gradient and, on desktop, an adjacent skyline. In a disposable browser the test recorded computed foreground, temporarily hid glyph fill, sampled rendered background pixels under the text rectangles and restored the fill. Ratios below use the lowest sampled relative luminance contrast for each element. [Raw results](../evidence/phase6/contrast.json) include all reasons, fonts, colours and ranges.

| Scan | H1, #102748, minimum 3 | Query label, #3b5576, minimum 4.5 |
| --- | --- | --- |
| Start | #ecf4ff · 13.48 | #eaf3ff · 6.83 |
| Floods literal miss | #ecf4ff · 13.48 | #eaf3ff · 6.83 |
| Collision | #ecf4ff · 13.48 | #eaf3ff · 6.83 |
| Gujarat filtered | #ecf4ff · 13.48 | #eaf3ff · 6.83 |
| Twins at 360 px | #e9f3ff · 13.32 | #e5f1ff · 6.68 |
| Filtered empty | #ecf4ff · 13.48 | #eaf3ff · 6.83 |
| Retry offered | #ecf4ff · 13.48 | #eaf3ff · 6.83 |
| Expanded | #ecf4ff · 13.48 | #eaf3ff · 6.83 |

The ninth scan, tips, returned no incomplete checks. No sampled text colour requires remediation under [WCAG 2.2, 1.4.3](https://www.w3.org/TR/WCAG22/#contrast-minimum). Zero reported violations. This resolves the specific samples only. Keyboard and accessibility-tree checks cover named controls, visible focus, Escape and restoration, summary toggling, append focus, rejection, acceptance and Undo. One status write followed the measured burst. Touch and zoom geometry passed. No active speech session was available. Verify assistive output, physical keyboards, forced colours and phone controls separately.

## Performance investigation

Windows, Ryzen 5 6600H, Node 24.13.0. The [matched rerun](../evidence/phase6/release-results.json) repeats five new contexts and 130 two-frame interactions per profile, after two warm-up rounds. At 1366 px the Phase 5 p95 of 34.7 ms repeated at 34.8 ms. At 360 px, 4× CPU slowdown, 150 ms latency and 200,000 B/s down, 111.5 ms repeated at 139.7 ms. Both met 250/500 ms targets. The same build varied by 28.2 ms on the constrained profile. The repeat had 32 warm long tasks up to 201 ms, compared with 30 earlier. No laptop warm long tasks. These figures describe synthetic dispatch through a rendering opportunity.

[Separate diagnostic](../evidence/phase6/trace.json) pairs a paced automated workflow with a 25-action burst, first without and then with Chromium timeline collection. A PerformanceObserver ran in both. The local diagnostic server permits ordinary browser reuse for five minutes, unlike the original no-store harness. The application still requests dataset revalidation. Each profile has one cold and one warm sample. No production cache was added.

| Constrained probe | Without tracing | With tracing |
| --- | ---: | ---: |
| Cold ready / same-context return, ms | 2,104 / 1,027 | 2,034 / 988 |
| Cold dataset start / transfer / remaining work, ms | 1,207 / 791 / 106 | 1,124 / 794 / 115 |
| Cold long tasks / warm navigation long tasks | 3 / 1 | 3 / 1 |
| Paced long tasks, count and min / median / max ms | 10 · 79 / 147.5 / 345 | 11 · 63 / 140 / 486 |
| Burst long tasks, count and min / median / max ms | 15 · 55 / 103 / 119 | 15 · 56 / 109 / 137 |

Most cold time elapses before or during data transfer. With tracing, typing at 160 ms intervals produced seven long tasks. The 486 ms outlier included 355 ms of Layout and 44 ms in an animation-frame callback. Broad results took 186 ms including 115 ms layout. Append took 137 ms including 72 ms layout. Filter selection had no observed long task, reset had 130 ms and the offer transition had 72 ms. Acceptance, Undo and exact lookup had none in those windows. Repetition amplifies total work, but paced typing reproduces stalls without tracing. Instrumentation and run variation can affect maxima. Trace slices can nest and must not be summed. Attribution uses the latest action mark at task start. Rapid actions can share one task. The trace contains summaries only.

The dominant observed cost on broad updates is layout. A worker would not remove that work. Keep 20-row batches, no virtualisation or new dependencies. No optimisation was applied, so these are repeated baseline measurements.

## Architecture and change isolation

The most involved functions are `byName` (short queries, evidence aggregation and fallback), `suggestPhrase` (global uniqueness before filter eligibility), `distance` (bounded adjacent swaps) and `renderResults` (exact/related visibility, Undo and focus). Their branching protects tested behaviours. Name identity never depends on normalised text. Search has no DOM dependency. The controller owns pending frames and original text, while each list owns its batch. User values are rendered as text. Load failures avoid showing a false miss. The build's strict status list, row count and digests deliberately bind this sample. The browser repeats validation at a different trust boundary. No live query exceptions or material dead path were identified. Repeating old checkpoint prose on the README was unnecessary, so historical details now live behind links.

| Hypothetical change, not implemented | Smallest affected surface and check |
| --- | --- |
| Incorporation year | Add a native selector, pass its value through controller, filter allow-list and `allowed`. Test ordered intersections. |
| Searchable field | Extend ingestion/schema and name entries, define evidence priority and label, test duplicate aggregation. Wider change if the CSV gains a column. |
| New rank rule | Edit bands or comparator, review ties, rerun parity and invariants before accepting changes. |
| Spelling rule | Adjust `suggestPhrase`. Replay challenge, collision, acceptance and Undo tests. |
| New status | Review builder allow-list and approved data. Options already derive from the snapshot. Check label wrapping and filters. |
| New dataset | Validate independently, version manifests and field digests, revisit both 600-row checks, examples, tests and collision rates. Preserve old labels and run a new evaluation. |

## Hosting

**Preferred for this review** · [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) accepts the separate static ZIP by dashboard drag-and-drop. No framework, build hook, environment variable or secret is needed. After authorisation use the folder containing index.html at the top level. The dashboard accepts ZIP input, while Wrangler expects the folder. An existing Direct Upload project cannot simply be switched to Git integration.

**Alternative** · [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) on a public repository supports a reproducible build. After approval copy [the inactive template](../deployment/pages.yml) into `.github/workflows/pages.yml`, select GitHub Actions as the Pages source and dispatch manually. The build uploads only dist. The deploy job needs the Pages environment, Pages write and ID-token write permissions. No workflow has run remotely.

Both local paths resolve relative modules, CSS and module-relative JSON without local file URLs. The generated site is eight files, 177,994 bytes before compression. Integrity and failed download checks exercise Retry. After eventual publication, repeat the signed-out load and refresh, verify asset responses and lookup from both device classes, and confirm missing or damaged data cannot masquerade as an empty company list. Never publish the source ZIP as the website. No remote-host or real-user claim follows from local checks.
