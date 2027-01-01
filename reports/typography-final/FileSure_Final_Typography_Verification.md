# FileSure — Final typography verification

**Verdict:** Local candidate passes the checked typography, functional, data-integrity, accessibility and core latency gates. Awaiting user visual approval; **not deployed**. 31 December 2026 (IST).

**Production build:** `dist/`, `assets-6ed43a597fa92981`. Comparison baseline: preserved prior Manrope candidate, `test-results/typography-final-before`, `assets-fd5a3f80863b4bf4`. All testing was performed on localhost from Windows PowerShell using independent Playwright-managed Chromium 153.0.8010.12 and WebKit 26.6; no interaction with the user's Chrome or live hosting.

## Font implementation and verification

- Primary: official Plus Jakarta Sans static WOFF2, five individually registered faces: Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800. Actual OpenType `OS/2.usWeightClass` verified for every file, and each byte stream matches its official source Git blob. Source: https://github.com/tokotype/PlusJakartaSans/tree/master/fonts/webfonts . SIL Open Font License 1.1 included, with the IBM Plex Mono license preserved.
- Secondary: genuine existing IBM Plex Mono SemiBold 600 for registration identifiers and identifier examples. Font resources are same-origin and `font-synthesis: none` is inherited. The actual rendered PostScript faces were verified via Chromium CDP, rather than interpreting the computed family alone. The shipped 400 face is available but most visible prose uses 500 or higher. IBM Plex 500 remains registered from the original bundle but identifier text uses 600.
- An initial variable-font attempt was rejected: Windows WebKit returned changing computed weights and character advances but near-identical rendered ink density. Static WOFF2 corrected this mismatch. This is why targets of 650 and 750 were promoted to real 700 and 800 faces respectively rather than simulated intermediate weights.
- Chromium and WebKit rendered ink density is strictly increasing across all five faces. Chromium canvas ink-alpha sums in order: 1,343,373; 1,583,735; 1,873,078; 2,091,244; 2,328,729. WebKit: 915,686; 1,097,976; 1,282,962; 1,437,666; 1,588,585. Independent Pillow raster and OpenType metadata checks passed. Failed font requests and unintended platform fallback: none in checked states.
- Manrope removed from the working source and final build. Its historical baseline remains untouched. Centralized type tokens in `web/styles.css` cover brand, display, section, controls, labels, body, values, company and identifier roles. Local preloads and fingerprinted asset allowlist updated.

## Actual computed styles (desktop, 1440 px viewport)

These are measured by the browser from the built application, not just declared CSS values. PJS = Plus Jakarta Sans; IBM = IBM Plex Mono. Contrast is text vs its measured background. For the empty input the pseudo-element is checked independently; the input's computed weight is 600, while the rendered placeholder face is Medium 500.

| Element | Actual font / face | Computed weight | Computed size | Contrast |
| --- | --- | ---: | ---: | ---: |
| FileSure brand | PJS ExtraBold | 800 | 27.52px | 16.34:1 |
| Sample data indicator | PJS SemiBold | 600 | 14.4px | 10.94:1 |
| Search tips | PJS Bold | 700 | 14.4px | 16.34:1 |
| Find a company | PJS ExtraBold | 800 | 52px | 14.49:1 |
| Search description | PJS Medium | 500 | 16.64px | 12.99:1 |
| Search placeholder | PJS Medium | 500 | 18px | 7.07:1 |
| Search input (typed) | PJS SemiBold | 600 | 18px | 16.34:1 |
| State / Status labels | PJS Bold | 700 | 14.56px | 16.34:1 |
| Dropdown values | PJS SemiBold | 600 | 15.36px | 16.34:1 |
| Search button | PJS Bold | 700 | 16px | 6.68:1 |
| Try an example | PJS ExtraBold | 800 | 26.4px | 15.07:1 |
| All three example labels | PJS Bold | 700 | 16px | 16.34:1 |
| Two example names | PJS SemiBold | 600 | 16.56px | 10.94:1 |
| Example company number | IBM SemiBold | 600 | 15.36px | 16.34:1 |
| Results count | PJS ExtraBold | 800 | 26.4px | 15.07:1 |
| Table headings | PJS Bold | 700 | 14.56px | 9.54:1 |
| Company result name | PJS ExtraBold | 800 | 18.4px | 16.34:1 |
| Company result number | IBM SemiBold | 600 | 14.4px | 12.15:1 |
| State / incorporation date | PJS SemiBold | 600 | 15.36px | 10.94:1 |
| Status badge (Active) | PJS Bold | 700 | 13.76px | 7.00:1 |
| Match type | PJS Bold | 700 | 13.76px | 9.11:1 |
| Comparison explanation | PJS SemiBold | 600 | 15.04px | 9.65:1 |
| Footer | PJS Medium | 500 | 13.76px | 6.54:1 |

Across 1,020 sampled rendered role instances in 30 final Chromium views at seven widths, the minimum text contrast was 6.00:1, excluding the placeholder's separately verified 7.07:1. WCAG AA minimum for ordinary text is 4.5:1. Control boundary and focus contrast audited at 3.63:1 and 5.19:1. Eleven final WebKit axe scans reported zero violations. Automated checks cover the tested views; they do not certify all WCAG 2.2 AA criteria or every hardware/browser combination.

## Visual review and iteration

- At original 1440×900 desktop resolution, the prior thin sample indicator and example labels have been replaced with distinct medium/semibold/bold faces. Brand and heading have greater typographic definition without enlarging the page heading. The card descriptions are deliberately not as bold as their labels. The longer Falconry example wraps naturally to a second line, with no clipping or awkward alignment.
- Comparison table has distinct bold column headers, ExtraBold names, explicit monospaced identifiers, semibold metadata, and visible row separators. Retained search controls and existing enterprise layout rather than changing information architecture.
- At 390px mobile, examples and comparison cards retain the hierarchy; long names wrap. During iteration a 360px selection label was clipped; changed the narrow filter grid ratio and padding and stacked filters below 357px. Existing all-option regression and 320–1280px checks passed. The long selected search text may ellipsize in the mobile input when unfocused, while the full value remains editable. The legacy experience check had a false-positive wrapped-identifier assertion because it compared a padded badge box to unpadded line height. Changed that assertion to measure actual Range text lines and the content-box height, retaining overflow and no-wrap gates. All 130 layout checks passed the corrected measurement.
- 36 Chromium views total (6 baseline, 30 final); 13 network sessions. 25 WebKit screenshots, 65 layout checks, 24 interaction tasks. Actual-size final desktop and mobile home and comparison captures, and WebKit desktop home, visually inspected. Additional captured states include broad results, former-name lookup, suggestion, undo, empty, error, tips, 404 and selected long status.
- Original screenshots are in `screenshots/` (Chromium) and `webkit-static/screenshots/`. Compare `before-1440-home.png` with `after-1440-home.png` and `before-390-home-full.png` with `after-390-home-full.png`. `after-1440-comparison.png` and `after-390-comparison-full.png` show identical-name company disambiguation.

## Regression, integrity and performance

| Gate | Result |
| --- | --- |
| Production build | PASS; deterministic, two rebuilds byte-identical |
| Python build/data integrity | 3/3 |
| JavaScript search regression | 19/19 |
| Chromium existing browser regression | 20/20 |
| Experiment tests | 8/8 |
| Independent verifier | 8/8 gates |
| Frozen all-outcome parity vs previous candidate | 1,633/1,633 identical |
| Original source records | 600/600 |
| Original fields | 4,200/4,200 |
| Former names | 90/90 |
| Dedicated typography verification (Chromium) | 36 views including baseline; zero assertion failures |
| WebKit responsive/interaction/axe suite | 65 layout checks, 24 tasks, 11 axe scans; zero application errors |
| Legacy release (two hosting paths, two working engines) | 80/80 browser search cases; zero unexpected errors |
| Legacy experience (Chromium) | 12 tasks, 130 layout checks, 9 axe scans, 481 exact-name groups (215 disclosures, 338 extra records); zero errors |

Data bundle SHA-256, unchanged from Manrope baseline: `ddb92b91163a574e0d32e8e5002a00c66bd91a78a0d2dce3e56e0f009935edc8`. Search engine, controller, loader and view JS hashes match byte-for-byte. Filters, suggestions, undo, pagination, identity comparisons and recovery preserve existing behavior. No rewritten search logic.

| Core metric (p95) | Prior Manrope | New Plus Jakarta Sans | Budget |
| --- | ---: | ---: | ---: |
| Search (900 trials) | 3.2980 ms | 3.5935 ms | 50 ms |
| Filtered (400 trials) | 0.3364 ms | 0.3553 ms | 50 ms |
| Parse + index (25 trials) | 15.1617 ms | 11.7574 ms | 100 ms |

Core timings are unthrottled sequential runs on the same local machine; differences are not evidence of a speedup or regression beyond normal measurement variation. Separate existing Chromium regression sampled 30 interactions per viewport: p95 end-to-end dispatch-to-frame 35.3 ms desktop (1366px) and 39.4 ms mobile (360px). All core budgets passed. Font payload tradeoff: official static fonts total 241,352 bytes (all seven); homepage visible faces approx. 184,872 bytes, before transport/cache. Compared with the original Inter baseline this is a larger payload; chosen for correct cross-engine rendering. No live CDN latency claim.

Intentional data-fetch failure cases produce expected 503 and integrity console errors, not font failures. WebKit screenshot instrumentation produced 25 known CSP warnings, separately tracked; no product CSP compromise and no unexpected application errors. Firefox failed before navigation due to a Windows registry-access/launch error; no Firefox pass is claimed. Physical-device testing is not claimed.

## Reproduction and evidence

From workspace root in PowerShell, with Playwright browser dependencies already installed:

```powershell
npm test
node tests/premium-fonts.mjs
python -B tests/premium-font-raster.py
python -B tools/premium-audit.py
npm run test:browser
npm run test:experience
node tests/release.mjs
node tests/typography-final.mjs
python -B -m unittest discover -s experiments -p 'test_*.py' -q
python -B verification/verify.py
$env:FILESURE_BENCHMARK_BASELINE='test-results/typography-final-before'
$env:FILESURE_BENCHMARK_OUT='reports/typography-final/core-performance.json'
node --expose-gc tests/premium-core.mjs
```

Raw evidence in this directory: `computed-styles.json`, `font-metadata.json`, `font-raster.json`, `static-audit.json`, `core-performance.json`, `browser-regression.log`, `final-test.log`, `final-experiments.log`, `final-verification.log`, `webkit-static/visual-results.json`, `release/browser.json`, `experience/after.json`. Historical variable-font experiment images and logs are diagnostic evidence, not the candidate. Final candidate only is in `dist/`; existing live Cloudflare deployment was not modified.
