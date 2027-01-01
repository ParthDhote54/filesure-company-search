# FileSure typography correction round 2

Local build: `assets-fd5a3f80863b4bf4`. Not deployed. Previous candidate preserved at `test-results/typography-round2-before`.

## Visual verification

Fresh terminal-launched headless Chromium 153.0.8010.12 and WebKit 26.6; isolated browser contexts and loopback-only application server. No user Chrome profile or production website was controlled. Desktop 1440×900 and mobile 390×844 screenshots are under `screenshots/`; full-page results captures and additional home, broad-query and former-name screenshots are provided. Visually inspected final desktop and mobile captures, including WebKit 320px and filtered desktop. Narrow-screen regression initially detected clipped `Under Liquidation`; adjusted the relative filter column widths and re-ran the suite successfully.

## Typography

Actual WOFF2 OS/2 weight metadata verified (400/500/600/700/800 Manrope, 500/600 IBM Plex Mono). All static files are declared at their exact weights; synthesis is disabled. Browser `document.fonts`, computed styles and Chromium DevTools platform fonts verify the actual custom faces. No 750 static face exists, so real 800 is used for section/result headings and company names rather than a CSS request for a nonexistent intermediate face. Body text remains 500, controls and important metadata 600, labels/status/match types 700. Largest visual changes: hero 50.4→55.2px, results 22.72→26.88px and 700→800, name 16.64→18.56px and 700→800, table headers 12.32→14.4px. Minimum contrast among text roles sampled in the 8 final Chromium views: 6.54:1.

## Results

- Build and data integrity: 3/3 Python tests; 19/19 Node search tests; 8/8 experimental tests; independent verification all eight checks passed.
- Chromium browser regression 20/20 passed, including all option labels readable across 320–1366px; 8 final typography views passed.
- WebKit: 65 layout checks, 24 interaction tasks, 11 axe scans, 0 violations and 0 application errors. The WebKit screenshot tool itself attempts injecting an inline stylesheet, which the unchanged CSP blocks. This was reproduced in a minimal no-axe session specifically during screenshots. The QA harness records the exact instrumentation warnings separately rather than suppressing app errors or weakening CSP.
- 600 records; full JSON SHA-256 unchanged (`ddb92b91163a574e0d32e8e5002a00c66bd91a78a0d2dce3e56e0f009935edc8`). Data, search, controller, view and font files byte-identical. All 1,633 frozen outcomes equal to baseline. Core benchmarks met existing thresholds; final measurements are in `core-performance.json` (local unthrottled timings, not production latency guarantees).

Production changes limited to `web/styles.css` and `web/index.html` (font preload priority). QA additions/updates: `tests/typography-round2.mjs`, `tests/premium-visual.mjs`, `tests/premium-core.mjs`. Existing historical reports preserved; build `dist/` regenerated. Runtime functionality was not changed. The local directory is not a Git repository, so no commit was made.
