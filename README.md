# FileSure Company Search

A lightweight company research interface for the supplied fictional Indian company registry. A name alone is not reliable evidence of legal identity: **308 of 600 records** share their current name with at least one other record. FileSure makes competing identities, former names and match evidence visible instead of guessing which record a user meant.

**Public demo:** [filesure-company-search.pages.dev](https://filesure-company-search.pages.dev/). The last recorded public check on 31 December 2026 returned HTTP 200 and verified the Phase 6 release ([evidence](reports/final/rollback-live.json)). The latest local results redesign is newer and has not been deployed. The 1 January 2027 publication preflight could not resolve the live hostname, so that check was not independently refreshed.

## What it does

- Search by current or former registered name, full company number, meaningful fragments, and bounded spelling variants.
- Show exact evidence before related matches; keep separate entities and all relevant match fields. Compare duplicate and ambiguous identities using the complete identifier, state, status and incorporation date.
- Filter by state and status, preserve eligible ranking, page through broad results, and offer explicit spelling correction with undo. Include empty, invalid, filtered-empty and data-load error states.
- Render single results, comparison groups and compact tables responsively, with keyboard navigation, announcements and bundled, licensed Plus Jakarta Sans and IBM Plex Mono.

Try `Falconry Healthcare India Private Limited` to compare same-name entities, `Lotusfield Healthcare Pvt Ltd` to discover two former-name matches, or `U53131KA2023PTC103014` for exact identifier lookup.

## Architecture and search decisions

For a fixed 600-record sample, a local deterministic index and static site avoid the operational cost, network latency and availability dependencies of a search API, server database or model inference. Python validates and builds the source into a fingerprinted production bundle; the browser uses vanilla JavaScript and CSS, without runtime dependencies.

| Component | Responsibility |
| --- | --- |
| [Dataset and build](experiments/input/companies.csv), [builder](tools/build.py) | Validate the 600-row, seven-field snapshot and emit the immutable release payload. |
| [Data loader](web/data.js), [search engine](web/search.js) | Index company numbers and current/former names; retrieve, rank and explain results. |
| [Controller](web/main.js), [renderer](web/view.js) | Manage search, filters, correction/undo, pagination, focus and adaptive result views. |
| [Experiments](experiments/README.md), [verification](verification/), [tests](tests/) | Frozen labels, alternative ranking strategies, independent cross-implementation checks and browser regressions. |

The engine prioritizes literal matches, then controlled normalization, prefix, fragment and word evidence. Normalization retains legal suffixes and parenthetical words, respects boundaries and expands familiar legal abbreviations; it never merges distinct company numbers. Bounded name-typo recovery occurs after a global lexical miss. Exact company numbers are handled independently; prefixes and eligible near-number results are clearly distinguished from exact identity. A correction is only applied after acceptance. State/status filtering is an intersection over the ranked candidates, not a ranking boost.

The development experiment compared literal, controlled token, additive edit-distance and hybrid fallback approaches. The hybrid preserved exact evidence, recovered ambiguous intended sets more reliably than additive fuzzy matching on the measured development cases, and avoided unnecessary fuzzy expansion where lexical evidence existed. See [experiment results](docs/05-search-experiment-results.md), [decisions](docs/03-decision-register.md) and [architecture](docs/08-system-architecture.md).

## Run locally

Requirements: Python 3.12+ available as `python`, and Node.js 22+ with npm. No credentials, external service or runtime packages are needed. For reproducible setup:

```sh
npm start
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). `npm start` invokes the production build and serves only `dist/`. The development HTTP server does not reproduce Cloudflare-specific headers or custom 404 routing.

Alternatively, run `python -B tools/build.py` followed by `python -B -m http.server 4173 --bind 127.0.0.1 --directory dist`.

## Reproduce verification

Run from the project root. The first four commands need only Python and Node; browser tests use pinned dev dependencies and locally installed browsers.

```sh
npm test
python -B -m unittest discover -s experiments -p "test_*.py" -q
python -B verification/verify.py
node verification/compare.mjs
npm ci
npx playwright install chromium webkit
npm run test:browser
npm run test:experience
npm run test:results-ui -- --candidate-only
npm run test:performance
node tests/release.mjs
```

`npm run test:results-ui -- --candidate-only` verifies the actual current build and UI against its engine. Run the independent frozen verifier as well; the candidate-only test does not establish historical parity. For the full before/after test, supply the previous validated build under `test-results/results-redesign-before/` (or set `FILESURE_RESULTS_UI_BASELINE`) and omit `--candidate-only`. Historical capture directories and ZIPs are not needed for clean-clone candidate verification. New tests write their evidence under ignored `test-results/`. The release suite records browser launch failures separately; inspect its report, including any optional Firefox check.

## Evaluation and verified outcomes

The frozen dataset snapshot has 600 records, 4,200 fields, 600 unique company numbers and 90 former names. Its 61,117 UTF-8 bytes and 601 lines match the supplied attachment metadata. On 1 January 2027 both original downloaded CSV copies were verified byte-for-byte against the committed-source candidate, with matching SHA-256 `fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09`. See [snapshot provenance](experiments/README.md) and [frozen evaluation plan](docs/04-search-evaluation-plan.md).

| Evidence | Result |
| --- | --- |
| Initial offline hybrid selection (development only) | 96/96 full expected-set recovery; 86/86 typo Top-5 hits. |
| Initial held-back relevance split (41 cases, eight family groups) | 41/41 Top-1 and Top-5 hits; 41/46 labelled precision slots. Synthetic variants, not human traffic. |
| Independent current release replay | 1,633 cases: 1,631 identical to the original Python outcomes, two documented intentional differences, zero unexplained; all eight gates passed. |
| Current exact company-number retrieval | 600/600; no exact identifier failures. |
| Separate shortened-spelling evaluation (26 tasks) | 6/9 recovery tasks solved, 5/5 direct tasks correct, zero unsafe offers; three positive misses remain. |
| Final results redesign (31 December local checks) | 65 candidate views, 22 axe scans, zero unexpected browser errors; 80 release cases across Chromium and WebKit. All 1,633 outcomes matched the previous typography candidate. |

The [results UI report](reports/results-redesign/FileSure_Results_UI_Verification.md) includes actual screenshots, density measurements, data hashes and latency checks. [Release and rollback](docs/18-final-release.md), [historical release checks](evidence/phase6/release-results.json) and [frozen replay](evidence/phase5/replay.json) distinguish earlier versions from the current candidate. The initial held-back split was frozen before comparison, but is derived from the given sample; it is not independent real-world or organizer-confirmed testing. Additional post-selection phrases are recorded separately and unscored.

## Limitations

This is a fictional, fixed corpus, not live regulatory data or a company verification service. Valid-looking numbers can identify the wrong intended entity; approximate results require documentary confirmation. Broad queries can surface unlabelled plausible matches or place an intended record lower. The timings are local, not production SLAs. Automated accessibility checks are not full certification. Firefox encountered a local launch failure; physical-device, speech and independent participant testing remain unverified. The current local redesign is not the last confirmed deployed version.

## AI collaboration and submission

AI-assisted development and evaluation were used. Engineering decisions and validation are documented in `docs/`, reproducible fixtures and experiment results in `experiments/`, and browser/verification evidence in `evidence/` and `reports/`. No claim of independent human authorship or independent participant validation is made.

FileSure requires genuine, complete, unedited Markdown exports of the actual AI conversations, plus the corresponding accessible share links. The original [FileSure project build-up conversation](ai-chats/FileSure_Project_BuildUp_AI_Conversation.md) is present locally (153,340 bytes, SHA-256 `d37fca9a88483be168333af8a0b116bec86d77dc7850fb81471d461d1437c351`), identical to the exported Downloads file. Its original [company CSV attachment](ai-chats/attachments/companies%20%281%29.csv) is also preserved. Other original prompt documents are referenced by filename; their saved-file records were located, but a network failure prevented retrieving the original bytes. No replacement or reconstruction was made. Review those files when available, confirm all assignment conversations are included, and provide the actual share links separately. The evaluator also requires the public demo, public repository and the candidate's own video.
