# FileSure — Final results UI verification

**Status:** Local production candidate passes all completed visual, functional, integrity, and core latency gates; awaiting visual approval. Not deployed.  
**Date:** 31 December 2026 (IST).  
**Candidate:** dist/assets-586a54d6f2d50b31. Prior candidate preserved under test-results/results-redesign-before (assets-6ed43a597fa92981).

## Design decisions

The results renderer now selects the presentation from the existing ordered search hits and evidence. There is no search-engine, controller, or dataset change.

- **Single entity:** dedicated compact profile. The name and match evidence sit beside a structured identifier and metadata block at desktop widths. The full company number has an accessible IBM Plex Mono 600 face, and state, status, incorporation date and previous name (if present) remain available.
- **Identity comparison:** comparison for small groups of 2–6 primary results sharing a registered name, or consisting of exact, normalized-name variant, or similar-spelling identity evidence. The largest exact-name group in this dataset is five, so all observed exact-name groups with multiple candidates are covered. No identity is marked verified merely by having a matching name. Two cards align their metadata rows on desktop; at widths of 900px and below candidates stack in original rank order. Metadata uses three columns on wide comparison cards and wider landscape handsets to reduce height.
- **General results:** dense multi-column table for broad and secondary (related-name) result sets, with restrained alternate row backgrounds, concise match evidence, vertically aligned identifier and status/date values, and 20-at-a-time pagination. Narrow screens use one compact list with labelled metadata rather than a stack of oversized independent cards.
- **Differences:** compare actual field values across all visible primary candidates. The summary explicitly lists registered name, company number, state, status and incorporation date only when they differ. Differing metadata fields receive a subtle outline and blue accent; the company number is visually emphasized. Status badges retain semantic colors and textual labels. Name formatting, former names and match explanations are preserved. The original exact-versus-related disclosure remains separate.
- **Workspace density:** the home page is unchanged, while populated results use a smaller search workspace and an inline desktop search/filter form to give data more vertical room. The input, filters, search and clear controls remain usable.

No records are grouped into one entity, removed, reordered, or given a new confidence score. Company capital and other stored source fields are unchanged; no unrelated new data fields are added to the result layout.

## Real visual evidence

All captures came from the actual production build served on a loopback-only PowerShell/Node server in isolated Playwright Chromium 153.0.8010.12 and WebKit 26.6. No control of the user's Chrome browser. Each inspected result's visible identifiers, names, state, status, date, and evidence count were checked against the unchanged prior engine and dataset in original order.

| 1440×900 Healthcare query (65 matches) | Prior UI | Final UI |
| --- | ---: | ---: |
| First result row begins (viewport y) | 671.80 px | 461.45 px |
| Median visible batch row height | 96.80 px | 72.33 px |
| Complete company rows visible without scrolling | 2 | 6 |

That is a 24.47px (25.3%) reduction in median row height and 210.35px more top-of-page space for records. The table remains readable rather than expanding rows into cards.

- 70 rendered view checks: 5 previous candidate captures, 46 final Chromium views, 19 final WebKit views.
- 62 screenshots including desktop, 390px portrait, 320px narrow portrait, 844×390 landscape and result-positioned landscape screenshots. Final tested dimensions: 320×640, 390×844, 768×1024, 844×390, 1024×768, 1280×800, 1440×900.
- Explicit cases include one exact company number, multiple current-name identities, former-name collision with exact-name matches, five-entity comparison, approximate-name candidates, normalized-name variant, general 65-match results, longest source company name, full 21-character identifiers, filtered results, long status values, filtered empty and no-match states. Related-name expansion and broad pagination were exercised.
- Visually inspected actual desktop table, desktop duplicate comparison, single profile, former-name collision and five-name comparison, mobile broad and comparison views, 320px collision, 844px landscape results, and WebKit desktop comparison.
- Iteration corrected 360px filter clipping, tightened desktop card metadata to three columns, stacked comparison cards at landscape/mobile widths, changed wider handset table metadata to three labelled columns, and corrected an Amalgamated badge at 320px. The final geometry checks include the badge itself, evidence, former names, identifiers, and all values. No unexpected horizontal overflow, clipping, wrapped identifiers or browser errors in checked states.
- Some long names/state labels naturally wrap on narrow screens; the search input may ellipsize a long value when unfocused, and full text is still editable. The design deliberately keeps full data and distinct legal entities visible.

Minimum measured text contrast across sampled result roles: 6.12:1. All sampled primary and secondary text exceeds the WCAG AA regular-text threshold. The final dedicated suite ran 22 axe scans without violations, and the separate legacy experience suite ran nine more without violations; automated scans do not constitute complete accessibility certification. All licensed primary font and IBM Plex Mono 600 asset bytes match the previous approved typography candidate.

## Regression and data preservation

| Gate | Result |
| --- | --- |
| Deterministic production build and Python dataset tests | 3/3 |
| JavaScript search tests | 19/19 |
| Existing isolated Chromium browser regression | 20/20 |
| Experiment tests | 8/8 |
| Independent verifier | 8/8 gates |
| Final dedicated results UI verification | 65 final views, 22 axe scans, zero errors |
| Legacy experience | 12 tasks, 130 layouts, 9 axe scans, 481 exact-name groups / 215 disclosures / 338 additional records; zero errors |
| Release browser suite | 80/80 cases (Chromium and WebKit; root and subpath), no unexpected errors |
| Frozen outcomes | 1,633/1,633 identical |
| Original records | 600/600 |
| Original fields | 4,200/4,200 |
| Former names | 90/90 |

Original data SHA-256: ddb92b91163a574e0d32e8e5002a00c66bd91a78a0d2dce3e56e0f009935edc8 (identical before and after). Data loader, main controller, search engine and all checked font files match the previous candidate byte-for-byte. The view renderer was deliberately modified to implement adaptive presentation. No source or frozen evaluation fixture changes.

Firefox was attempted in the legacy release suite but failed before navigation from the existing Windows launch/registry issue; no Firefox result is claimed. Neither an external production deployment nor physical-device validation was performed.

## Core benchmark

Measured offline sequentially on the same Windows machine (not a controlled hardware benchmark), 900 searches, 400 filtered trials, 25 index preparations per candidate.

| Core P95 | Previous typography-only build | Final results build | Budget |
| --- | ---: | ---: | ---: |
| Search | 3.30 ms | 2.46 ms | 50 ms |
| Filter | 0.32 ms | 0.34 ms | 50 ms |
| Parse and index | 12.96 ms | 10.98 ms | 100 ms |

All core gates passed and all 1,633 frozen outcomes agree exactly with the previous candidate. Since search.js/data.js are identical, timing differences should not be interpreted as an engine algorithm improvement. Separate local browser samples of 30 interactions each measured dispatch-to-frame P95 of 37.8ms desktop (1366px) and 38.3ms mobile (360px). No live hosted or network latency claim.

## Evidence and reproduction

Run from FileSure workspace with the existing Playwright browsers installed. Use only local Playwright, not the user's browser.

    npm test
    npm run test:browser
    npm run test:results-ui
    npm run test:experience
    node tests/release.mjs
    python -B -m unittest discover -s experiments -p 'test_*.py' -q
    python -B verification/verify.py
    $env:FILESURE_BENCHMARK_BASELINE='test-results/results-redesign-before'
    $env:FILESURE_BENCHMARK_OUT='reports/results-redesign/core-performance.json'
    node --expose-gc tests/premium-core.mjs

Machine-readable evidence in reports/results-redesign/: results-ui-verification.json, core-performance.json, visual.log, browser.log, test.log, experiments.log, independent.log, experience/after.json, release/browser.json. Original screenshots and selected user-facing copies are in the same directory. The prior typography report and baseline were preserved for direct comparison.

**Deployment:** Current live site unchanged. No deployment commands were run.
