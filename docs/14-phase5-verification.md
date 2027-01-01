# FileSure | Phase 5 verification

30 December 2026 · **Conditionally verified. Manual checks pending.**

Build `assets-0387b24272e0fc72`. Local validation of a fictional 600-company sample. No public release or submission. See the [product audit](13-product-experience-audit.md), [machine summary](../evidence/phase5/phase5-results.json), [commands](../README.md) and [coverage matrix](02-requirements-matrix.md).

## Provenance and regression evidence

Three desktop files lagged the final Phase 4 handoff. Reconciled the verification script and report with the saved revisions and regenerated the sorted JSON, checking equal parsed content before replacement. Repacking the 61 paths with the original compression and ZIP metadata reproduced SHA-256 `5a6034c852c9384c9749287032e6c55a56ba14f624eddcb34af0af1dde73edce`. Before any product edits, the rebuilt asset was `assets-9e5efc215db133b6` and the independent replay reproduced `393555315ac9b0a11a444e3a28753974f09f690accdc5d5e3fc3a0ae37235a32`. This grounds the baseline in the approved archive, including historical screenshots and labels.

| Gate | Phase 4, newly repeated | Phase 5 | Assessment |
| --- | ---: | ---: | --- |
| Historical experiments / build tests / JS search tests / existing Chromium tests | 8 / 3 / 19 / 20 | 8 / 3 / 19 / 20 | All passed |
| Historical parity against frozen reference | 1,631 identical + 2 approved | Same | Gir and Healthcare remain approved. Zero unexplained |
| Six ranking invariants / identifier checks | 8,367 / 11,409 | Same | Zero violations or failures |
| Source fields / exact numbers / current / former memberships | 4,200 / 600 / 600 / 90 | Same | All preserved |
| Full-name typo top five / shortened evaluation | 127/127 and 6/9 | Same | Regression evidence only |
| Missing memberships / outside expected rank | 0/1,883 and 1/1,845 | Same | Falconry target remains seventh |
| Ambiguous cases / complete coverage | 170/1,633 and 170/170 | Same | Coverage does not prove user choice |
| Misleading explanation flags / overconfident numbers | 0/2,298 and 0/27 | Same | Rule checks only |
| Wrong filter inclusions / exclusions | 0/380 and 0/373 | Same | Eligible order intact |
| Exact names with related rows | 215/481, 338 rows | Same | Browser also verified all 481 |
| Unscored offers for Floods and Tradings | 2 | 0 | Intended safety improvement |
| Build bytes | 175,158 | 177,994 | +2,836 (+1.62%) for UI, styling and spelling logic |

The [new replay](../evidence/phase5/replay.json) differs from the [prior replay](../evidence/phase4-evaluation.json) only in asset name, byte count and those two unscored corrections. On the new challenge, legitimate recoveries fell from five to three of six, an intentional safety cost requiring review. No benchmark or historical denominator changed. [Policy table and misses](13-product-experience-audit.md).

## Functional task review

Each task starts with an empty unfiltered request unless specified. The browser script replaces previous text directly between independent cases. Where a row says “both”, it means U53131KA2023PTC103014 (2023) and U86183KA1989PTC120002 (1989). The [browser record](../evidence/phase5/after.json) stores query, ordered numbers, filters and visible text. **12/12 scripted paths passed.** No human completion rates, time estimates or satisfaction scores were collected.

| Task and persona | Start and required action | Observable success and observed result | Failure to watch |
| --- | --- | --- | --- |
| 01 · CA | Enter U91543WB1991PTC100411 | [Only Quillon Agro India Private Limited, exact number and history](../evidence/phase5/number.png) | An old name mistaken for another result |
| 02 · lawyer | Enter Everline Foods Pvt Ltd | [Same number, exact former label and present name](../evidence/phase5/former.png) | Historical party shown as current |
| 03 · owner | Enter Everlne Foods Pvt Ltd | [Same number, similar spelling marked tentative](../evidence/phase5/typo.png) | Treating typo as exact |
| 04 · CA | Search Chandika Textiles Private Limited, compare states | [Three exact rows, Karnataka, Uttar Pradesh and West Bengal](../evidence/phase5/same-name.png). West Bengal is U64234WB1998PTC181515 | Choosing by shared words alone |
| 05 · lawyer | Enter full Falconry Healthcare India Private Limited, seek 1989 | [Both shown. 20 Dec 1989 belongs to the second number](../evidence/phase5/twins.png) | Assuming Active identifies one |
| 06 · owner | Start with [Falconry India Private Limited](../evidence/phase5/ambiguous.png). Select Karnataka and Active | [Nine narrow to both in original order](../evidence/phase5/short-filtered.png) | Losing the seventh-ranked row |
| 07 · CA | Start with Kerala and Active plus the full twin name. Use Show all matches | [Filtered empty](../evidence/phase5/empty.png) explains two hidden rows. [Both restored with text intact](../evidence/phase5/restored.png) | Concluding the company is absent |
| 08 · lawyer | Confirm no retry for Floods. Treat Indrayani Foos literally, press Enter then Keep my search | [Offer](../evidence/phase5/reject-offer.png) warns of another company. [Rejected](../evidence/phase5/rejected.png) retains Foos and zero rows even after Enter | Misreading Foods as an established alias |
| 09 · CA | West Bengal and Active. Retry spaced Everlne Foods, Tab and Enter on Undo | [Accepted](../evidence/phase5/accepted.png) finds the Quillon number. [Undo](../evidence/phase5/undo.png) restores raw spaces, filters and zero rows | Irreversible text change |
| 10 · lawyer | Paste U53131KA2023PTC103015 | [Only possible 2023 number ending 014, input still ends 015](../evidence/phase5/tentative.png) | Trusting a one-digit difference |
| 11 · keyboard user | New page. Tab to tips, Enter, Escape, Tab, type 1989 number, Enter | [Focus restored and only 1989 row shown](../evidence/phase5/keyboard.png) | Focus trap or unexplained jump |
| 12 · mobile owner | New 360 px touch context. Tap first example, select Karnataka and Active | [Both retained with identifying details](../evidence/phase5/mobile-comparison.png) | Truncation or premature selection |

Additional checks include whitespace, single and two letters, 100,000 pasted characters, case and spacing, punctuation, Unicode, invisible formatting, partial and malformed numbers, unrelated text, repeated reset, rapid deletion, stale offer prevention, composition, inert markup, interrupted loading, corrupted data, Retry and switching identifiers. One test initially counted layout boxes retained under a closed disclosure. The check now uses computed visibility after a frame and still requires exactly the frozen peers. No expected set changed.

## Accessibility and responsive behaviour

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) informed keyboard, focus, labels, structure, live messages, targets, contrast and reflow review. Browser-driven keystrokes and visual inspection of focus screenshots and accessibility trees are separate from physical keyboard and screen-reader use.

- Nine Chromium axe-core 4.14.1 scans covering initial, literal miss, exact collision, filtered, twins, filtered empty, offer, tips and expanded states returned zero violations. Eight marked some contrast checks incomplete. Sampled ratios on known flat colours include control edge 3.76, focus blue 6.99, placeholder 5.62, warning 6.75 and Active 6.65 to 1. Gradients, forced colours, OS controls and all interaction combinations still need visual review.
- Tree inspection confirmed a labelled search landmark, searchbox, State and Status comboboxes, level 1 page heading, level 2 result heading, level 3 names, labelled fields, visible status words, disclosure and named modal with close button. Tab, Enter, Escape, Space, append focus, dismissal focus and Undo work in the tested paths. Empty guidance uses the status region. Load failure shows an alert and Retry. Speech and interruption behaviour remain unverified. Fifteen nonempty live-region writes became one on the measured 50 ms typing burst. Slow typing may still generate intermediate announcements.
- 103 geometry checks across 11 Chromium viewport configurations, two WebKit layouts and two actual Chromium tab zoom cases. Widths × heights in CSS pixels were 320×640, 360×800, 390×844, 430×932, 768×1024, 1024×768, 1280×800, 1440×900, 844×390, 640×320 and 360×420. Touch and reduced motion were emulated. No page overflow, clipped checked fields or wrapped numbers were detected. Sampled controls measured at least 44 × 44 CSS px. Long selections are repeated below filters. The single-line search scrolls while editing and may abbreviate an unfocused value.
- [200% Chromium tab zoom](../evidence/phase5/zoom.png) produced a 640×400 CSS viewport and [narrow zoom](../evidence/phase5/zoom-narrow.png) 320×450, both with pixel ratio 2. [Narrow alias](../evidence/phase5/narrow.png) and [landscape](../evidence/phase5/landscape.png) show wrapping and reflow. Explicit touch submission shifts focus to results. The reduced-height check cannot establish actual keyboard dismissal.
- WebKit 26.6 passed twin lookup, spelling acceptance and reversal at 1366 and 360. Firefox failed to start in this Windows environment before navigation. No claim of Firefox, Safari device, physical phone, screen-reader or full AA conformance.

## Responsiveness

Windows 10.0.26300, Ryzen 5 6600H, Node 24.13.0, Python 3.14.2, Playwright 1.63.0, Chromium 153.0.8010.12 headless on loopback. Times in ms. [Original](../evidence/phase4-timing.json), [fresh baseline](../evidence/phase5/before-timing.json) and [new comparable run](../evidence/phase5/comparable.json) used one fresh navigation and the same ten actions repeated three times, unthrottled, no discarded interaction warm-up.

| Width | Published Phase 4 DOM / two-frame p95 | Fresh Phase 4 | Phase 5 | Phase 5 two-frame median / max |
| --- | ---: | ---: | ---: | ---: |
| 1366 | 23.3 / 34.0 | 22.3 / 40.0 | 21.8 / 34.2 | 33.4 / 34.6 |
| 360 | 23.6 / 34.2 | 23.6 / 34.4 | 22.7 / 33.9 | 33.3 / 39.8 |

The 0.2 ms desktop increase vs the publication is smaller than observed repeat variation. No consistent material regression. The separate nine-workload isolation test discarded three warm-ups and took 30 samples per width. Peak search p95 was 2.4 ms on typos and first-batch render including layout peaked at 7.3 ms. The near-zero long rejection measures engine work only.

[Expanded measurement](../evidence/phase5/performance.json) uses fresh contexts, no-store, five navigations and two warm-up rounds followed by ten rounds of 13 actions. Laptop 1366×840 is unthrottled. 360×800 uses touch, 4× CPU slowdown, 150 ms latency, 200,000 B/s down and 93,750 B/s up. These profiles and workloads are not interchangeable with the old 30-action run. Nearest-rank p95 equals the maximum for five or ten observations.

| Median / p95, ms | Laptop | Constrained |
| --- | ---: | ---: |
| Navigation load event | 110.1 / 141.0 | 1,144.9 / 1,217.6 |
| Data request | 2.4 / 2.7 | 796.0 / 798.4 |
| Data response end to examples ready | 71.7 / 75.9 | 110.3 / 123.5 |
| Navigation to ready | 129.2 / 162.0 | 2,041 / 2,107.7 |
| Dispatch to result mutation, 130 | 16.4 / 18.8 | 21.7 / 64.6 |
| Dispatch through two frames, 130 | 33.2 / 34.7 | 38.8 / 111.5 |
| Maximum two-frame / target p95 | 45.8 / 250 | 124.4 / 500 |

| Action | Rows | Laptop median / p95 | Constrained median / p95 |
| --- | ---: | ---: | ---: |
| Number | 1 | 32.7 / 34.6 | 31.7 / 32.7 |
| Exact name | 2 | 33.5 / 34.6 | 35.8 / 37.1 |
| Broad | 20 | 33.5 / 37.7 | 103.4 / 111.5 |
| Append | 40 | 33.2 / 45.8 | 112.0 / 124.4 |
| Former | 1 | 33.3 / 34.7 | 40.3 / 64.1 |
| Typo | 1 | 32.9 / 33.6 | 37.0 / 45.2 |
| Filter / clear filters | 0 / 1 | 33.3 / 34.6 and 33.6 / 34.9 | 38.6 / 40.4 and 50.2 / 51.2 |
| Offer / accept / Undo | 0 / 1 / 0 | 32.8 / 34.6, 33.2 / 34.1, 33.9 / 36.0 | 32.9 / 34.7, 33.1 / 34.3, 33.4 / 34.3 |
| Four replacements | 3 | 33.0 / 34.6 | 42.1 / 51.5 |
| 100,000 characters | 0 | 33.1 / 35.4 | 76.4 / 82.0 |

The two-frame proxy includes a rendering opportunity. It cannot measure actual paint, hardware input or field INP. Cold load is outside interaction targets. Initial bodies were 177,994 and 172,771 bytes respectively, including 124,043 bytes of data. The narrow design omits the skyline. Observed startup long tasks peaked at 78 and 238 ms. Warm runs recorded zero and 30 long tasks respectively, up to 106 ms. Broad rendering, expansion and huge paste warrant physical profiling. No causal attribution from timing alone. Keep the small static design for now.

## Manual release checklist

No people participated. Use a fresh session without coaching for each person. Record the chosen number or explicit uncertainty, evidence used, any help and recovery, with consent and no real customer data.

1. Give a CA the 1989 Falconry date without a number. Ask them to locate the entity, then remove the date and see whether they keep both options open.
2. Ask a lawyer to reconcile Everline Foods Pvt Ltd with Quillon, then find the literal Floods and Foos names. Check for false confirmation and loss of original text.
3. Ask an owner to recover from wrong filters, distinguish a suggested number and reverse a spelling change. Observe first-use discovery before offering help.
4. Repeat with keyboard only, NVDA or VoiceOver, a physical phone and its software keyboard. Listen for the final count, load error and Retry, dialog exit, expanded state, filter reset and Undo. Inspect high contrast and zoom.
5. Investigate any wrong identity, blocked path, silent change or hidden focus before release. Verify Firefox separately. Keep publication, authentic history review, video and submission outside this phase.
