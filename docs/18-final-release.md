# Final candidate release and rollback

**Candidate:** `assets-3801b69eaa1ee695`, generated from the current `web/` and the unchanged approved original CSV. **Release status:** locally built; approval to promote withheld because final-candidate browser verification and terminal upload authorization are blocked. Live project `filesure-company-search` remains on the verified Phase 6 release. No paid service or duplicate project is required.

## Local inspection and build

From the project root in PowerShell with Python 3.12+ and Node 22+:

```powershell
python -B tools/build.py
python -B -m unittest discover -s tests
node --test tests/search.test.js
python -B -m unittest discover -s experiments -p 'test_*.py' -q
python -B verification/verify.py
node verification/compare.mjs
python -B tools/final-audit.py
python -B -m http.server 4173 --bind 127.0.0.1 --directory dist
```

The server binds only loopback and serves no project sources. The application needs no install, backend, environment variables or API keys. Use the existing `npm ci` and `npx playwright install chromium webkit firefox` only in an environment explicitly able to run the test browsers and make required downloads. Tests use disposable automation browsers; never use a personal profile or force system changes. Run `npm run test:browser`, `npm run test:experience`, `npm run test:performance`, `node tests/release.mjs`, `node tests/release.mjs contrast`, `node tests/release.mjs trace` in that authorized environment. Inspect the actual JSON, not merely an exit notification; preserve both prior and new evidence. To rerun offline core metrics, extract the untouched `FileSure_Phase6_Static.zip` into a fresh `test-results/final-baseline`, then `node --expose-gc tests/final-performance.mjs`.

For browser performance use matched clean context runs on baseline and candidate (`FILESURE_DIST` and `FILESURE_OUT`), five cold loads per profile and 130 representative dispatch-to-frame interactions. Record FCP/LCP/CLS, diagnostic blocking from FCP to ready, resource bytes and observed event timing, not field INP. Use 2.5s FCP/LCP lab targets as a working budget, CLS <=0.1, under 250ms desktop/500ms constrained synthetic frame p95, and 100KiB compressed initial payload. Final lab budgets are not yet verified for this candidate. Any missed budget requires measured diagnosis, not speculative architecture. For multiple simultaneous 600-record sessions, independent client-side CPU/memory rather than backend query load dominates; still verify concurrent contexts and refresh on the final authorized platform.

## Exact deployment boundary

`FileSure_Final_Static.zip` is the only candidate upload artifact; 11 paths at the ZIP root (three root files and eight fingerprinted assets). `index.html`, `404.html` and `_headers` at root. The data file, JavaScript modules, stylesheet, Inter WOFF2 and OFL notice inside `assets-3801b69eaa1ee695/`. No README, original CSV, source code outside generated modules, test suite, private labels, participant answers, report or AI chats. `FileSure_Final_Project.zip` and `FileSure_Final_Evidence.zip` are PRIVATE handover archives, never upload them as the public website. Review the package manifest and all hashes.

When browser gates pass and an authorized Cloudflare Pages Direct Upload route is available, select existing `filesure-company-search`, environment Production, upload only the static ZIP (dashboard) or built `dist/` (authorized Wrangler/official supported terminal route). Never create another project, change billing or publish the repository. Automatic approval denied the earlier Wrangler operation; do not circumvent it or extract browser/session tokens. No authenticated terminal alternative was available during this phase. The user expressly forbids browser-profile interaction, so stop the deployment operation, not local engineering. Do not use the old site as proof of new publication.

After a deployment, record success state, ID and pinned deployment URL. From an unauthenticated network context use `curl.exe --ssl-revoke-best-effort` (never disable TLS verification) to get root, every static asset and direct `/index.html`. Compare decoded response SHA-256 values with the exact candidate manifest; check correct content types, no authentication, dataset 600/4,200 fields and the actual CSP, HSTS, cache, referrer, frame and permissions headers. Probe missing routes `/nonexistent`, `/README.md`, `/reports/final/static-audit.json`, `/.env`, `/ai-chats/` and `/_headers`: no private content, missing paths should return real 404 and the custom safe recovery page. `/index.html` should redirect to root as Pages does. Do not claim applied `_headers` from static syntax inspection. Check warm-cache asset reuse and use isolated deployed smoke suites for name/alias/number/typo/twins/filters/no-result/long input/retry/Undo/refresh and mobile widths, console and network. Confirm browser errors are absent, run cross-engine tests, and preserve results. A SHA mismatch, missing asset, regression, misconfigured CSP/404, privacy leak or failing deployment means stop and roll back.

## Verified rollback

Production URL: `https://filesure-company-search.pages.dev/`

Prior deployment ID: `f04c2927-c8c3-4a51-92ba-84bc21bead1c`. Pinned URL: `https://f04c2927.filesure-company-search.pages.dev/`. Both returned 200, TLS verification code 0 and SHA-256 `ae6e2bc3370d7d3af33c7dc020b6f1bf767d3b5a6390a996d35afca9a22a83fa` for the prior root HTML on 31 Dec 2026. See `reports/final/rollback-live.json` and earlier eight-asset checks in `evidence/phase7a/`. This is rollback availability, not an executed rollback.

Phase 6 static ZIP SHA-256: `7296fa365ed58ef5621e195b7cb33af69ceedbc11c8b5537405029cb9c5f75e6`. Preserve it and the approved source archive. If a future release fails, restore the previous successful Production deployment through Cloudflare's supported rollback operation, or re-upload only the original Phase 6 static ZIP to the same project if supported. Reverify signed-out HTTP 200, exact old asset hashes, 600 records and functional smoke tests. No rollback was necessary here because no replacement was deployed.

## External validation and submission boundary

The prior participant, facilitator, phone and manual-validation documents are preserved privately. Do not expose expected answers to a test participant. Observations remain empty until genuine human/physical feedback exists. The organizer's required public source repository, unedited AI chat exports and candidate's own unscripted video are distinct submission tasks. Nothing was published to GitHub, no conversation was reconstructed, and no assignment was submitted. The user must authorize any subsequent public repository/communication explicitly; no submission-readiness claim follows from offline testing alone.
