# Premium FileSure visual redesign — engineering and release evidence

Release candidate: assets-de2d67e4981724bc. Previous local Inter candidate: assets-3801b69eaa1ee695. The existing public Phase 6 deployment is untouched. This is a separate, locally built candidate, not a deployed or fully browser-certified release.

## Design system

The old light, one-line search utility is replaced by a compact dark navy search masthead, a dedicated two-tier white search workspace, individually actionable example cards, a less dense data table on wide screens, and identity-first cards at tablet and phone widths. The palette is navy, blue, white and restrained semantic status colors. The result header, evidence and duplicate-company advisory are prioritized. Full company numbers sit in restrained technical fields; names, dates, former names and precise evidence remain visible. Empty, correction and loading/failure states use the same panel, icon and interaction system. Keyboard focus, native filtering, search tips, pagination, correction acceptance/rejection, Undo and reduced-motion/forced-colors support are retained. The 320px layout now stacks filters so long selected values are not unnecessarily clipped.

The first isolated WebKit actual screenshot pass exposed two important defects. A variable Manrope WOFF2 showed all declared FontFace weights as loaded and computed headings as 800/700, yet the visible outlines remained extremely thin. The browser's canvas glyph coverage barely changed across weights even though measured advances differed. Also, the browser displayed a native search clear indicator next to our own clear button. Both issues were material visual defects. The final build replaces the variable face with **five genuinely static, distinct, Latin WOFF2 files**. It replaces native search-field type with text plus searchbox role, search input mode and search enter hint, preserving the custom clear button and controller. The solid navy masthead also replaces a gradient that caused axe color-contrast incomplete classifications. These final adjustments were not followed by a complete browser pass because the execution environment blocked the isolated browser process after unsolicited external telemetry; see limitations below.

## Typography

| Purpose | Face | Weight |
|---|---|---:|
| Main heading / brand | Manrope | 800 |
| Section headings / company name | Manrope | 700 |
| Search input / ordinary UI / secondary text | Manrope | 500 |
| Filter headings, buttons, key evidence | Manrope | 700 |
| Selected filter value / former-name emphasis | Manrope | 600 |
| Dialog and recovery body | Manrope | 400 |
| Identifiers in example cards | IBM Plex Mono | 500 |
| Company numbers in results | IBM Plex Mono | 600 |

All seven WOFF2 files are locally bundled and licensed. Each Manrope file has an independently verified static OS/2 weight class (400, 500, 600, 700, 800) and no variable axis. IBM Plex Mono Medium and SemiBold similarly verify 500 and 600. The CSS exposes the exact static weight for each face, uses font-display: swap and font-synthesis: none, preloads the 500 and 800 critical Manrope faces, and uses Segoe UI/Arial and Consolas fallback stacks. The fourth/fifth faces are not preloaded merely for consistency; the homepage only needs Manrope 500/700/800 and IBM Plex Mono 500. 400/600 and IBM Plex Mono 600 load when needed. Original fonts obtained from Google Fonts Latin static distributions (v23 Manrope and Plex Mono), SIL OFL licenses included in the public package. No runtime font provider interaction.

Actual native FreeType rasterization of these exact shipped WOFF2 files succeeded. At 32px Manrope ink coverage for the same phrase is 356,998, 421,347, 483,357, 525,942 and 594,399; Plex Mono 500/600 gives 846,664 and 928,939 for the same identifier. Different masks were hashed; the specimen was visually inspected and weights are conspicuously different. This is actual file-level raster verification, not simulated bold or a CSS declaration assumption. Actual browser loading of final static faces must still be checked in an authorized browser environment. The intermediate browser computed styles and network/FontFace behavior cannot establish that the corrected final build loaded them.

## Actual visual evidence

- reports/premium/screenshots/: 25 actual before/intermediate WebKit screenshots, including home, duplicate comparison, filters, former names, suggestion/acceptance, no match, long input, landscape and deliberate dataset-load failure.
- reports/premium/before-after-intermediate.png: labeled contact sheet of actual prior and intermediate screenshots, not a mock-up of the final typography.
- reports/premium/static-font-specimen.png: actual final static-font render.
- reports/premium/visual-intermediate.json: interrupted browser record; candidate in this report is assets-2f6443ed5724dc66, not the final asset. visual-results.json is its original raw evidence.
- reports/premium/font-metadata.json and font-raster.json: final font audit, font sizes and raster evidence. font-metadata-variable-intermediate.json records the original variable-font attempt.

The browser run reached 65 layout geometry assertions across 320, 360, 375, 390, 414, 768, 1024, 1280, 1440 and 844x390 landscape. All recorded observations passed the checks for viewport overflow, clipped identities, wrapped company identifiers and minimum controls. It recorded 24 functional checkpoints including duplicate, former, correction acceptance/Undo, rejection, combined filters, reset and pagination. Eleven axe scans recorded zero violations; ten had incomplete contrast checks of the hero text over the gradient. Contrast over a solid navy hero is now independently calculated in static-audit.json. There were 23 inline-style CSP console warnings in the intermediate run, consistent with diagnostic axe stylesheet injection; the run had not isolated these from normal app activity and therefore is not a clean console pass. The future test harness records scan-only instrumentation warnings separately without weakening application CSP. No final browser screenshot or final computed-style observation is invented.

The terminal process was rejected by automatic execution review because it attempted an external Visual Studio telemetry connection with an unknown payload even though the browser was an isolated WebKit context with local-network proxy restriction and telemetry opt-outs. The user authorized testing, not this external data transfer. No existing personal browser was used and no rejected action was retried. The completed local screenshots and observations are preserved. The final matrix/visual/font/network/axe and browser paint/CLS/interaction checks remain blocked in this environment. Run tests/premium-visual.mjs only when a truly authorized isolated WebKit execution environment is available, using tools/local-browser-only.cjs for loopback guard and an extracted test-results/premium-before. Do not override execution controls, browser profile restrictions, or CSP.

## Search and build assurance

All 600 company identities, 4,200 data fields, all 90 former names and original CSV hash verified. Built dataset, data loader, search algorithm and controller are byte-identical to the preceding verified local candidate. Full outcome comparison on 1,633 frozen requests is identical. Final 19/19 Node search tests, 3/3 Python build tests, 8/8 experiment tests; all previous independent search labels unchanged. Two new builds were byte-identical. CSP and hosting security headers preserved. No backend, extra runtime packages or search behavior changes. The prior full independent eight-gate verification continues to describe the identical ranking code and dataset; the final direct parity replay is a new observation, not a new run of every independent gate.

## Performance

| Metric | Prior local Inter | Premium static candidate |
|---|---:|---:|
| Raw initial homepage payload | 223,689 B | 234,082 B estimated |
| Offline gzip initial payload | 81,038 B | 91,048 B estimated |
| Raw stylesheet | 15,299 B | 15,879 B |
| Gzip stylesheet | 4,143 B | 4,678 B |
| Initial font payload | 48,368 B | 57,608 B estimated |
| All bundled fonts | 48,368 B | 101,952 B |
| Core search p95 | 2.4101 ms | 2.5774 ms |
| Filter p95 | 0.2639 ms | 0.3242 ms |
| Parse / index p95 | 12.5322 ms | 12.3307 ms |

The estimated homepage remains below the previous 100 KiB gzip budget. The increase is an explicit tradeoff for genuine static rendering, including the fact that not all seven fonts are needed initially. These bytes are calculated from the generated package, not an observed transfer. Core comparisons are measured with 25 parse/index and 1,300 mixed operations per build in Node on Windows, not browser frame time or field INP. Small variation does not demonstrate a real algorithm slowdown. The interrupted visual run had not reached final browser paint, font readiness timing, CLS or frame measurements. No invented browser metric.

The final static audit independently confirms 14 solid-color palette pairs meet the relevant 4.5:1 text and 3:1 control contrast budgets. It is not a conformance or final browser audit.

## Modified project files

Production: web/index.html (preloads, search semantics and failure icon); web/styles.css (complete design system); web/view.js (decorative aria-hidden safe empty-state icon only); web/404.html (new theme preload); web/manrope-{400,500,600,700,800}.woff2; web/ibm-plex-mono-{500,600}.woff2; web/manrope-license.txt; web/ibm-plex-mono-license.txt. Old Inter fonts and license removed from the current source and remain in the preserved earlier archive. The unsuccessful variable Manrope file was retired too. tools/build.py extends strict allowlist and migration handling.

Verification/documentation: tests/browser.test.js, tests/release.mjs (font/asset expectation updates), tests/premium-fonts.mjs, tests/premium-font-raster.py, tests/premium-visual.mjs, tests/premium-core.mjs, tools/premium-audit.py, tools/local-browser-only.cjs, tools/package-premium.py, README.md, docs/19-premium-redesign.md, reports/premium/. The existing ranking fixtures and prior release evidence are unchanged. Generated dist/ is a new versioned bundle. The old static archive is retained.

## Handover and decision

FileSure_Premium_Static.zip: only the exact candidate static files, including HTML, restrictive header config, validated data, script/style modules, seven fonts and two licenses. FileSure_Premium_Project.zip: private complete project plus evidence. FileSure_Premium_Evidence.zip: private reports and captures, not a deployment artifact. Verify package-manifest.json before any later upload. Run locally via python -B tools/build.py and python -B -m http.server 4173 --bind 127.0.0.1 --directory dist (loopback only).

No production deployment, repository publication, chat publication or external submission performed. The locally implemented design and font-raster fixes are complete. The final static-font rendering has not yet been observed in a browser; a full release gate cannot honestly be marked passed. Physical phone/human observations are also not claimed. Keep the currently working public version unchanged until final browser verification and deployment authorization exist.
