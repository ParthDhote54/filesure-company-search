# Private final evidence index

Candidate `assets-3801b69eaa1ee695`, 31 December 2026 IST. Do not upload this folder to Pages.

| File | What was actually verified |
|---|---|
| `build-tests.log` | 3 Python build tests passed |
| `search-tests.log` | 19 JavaScript tests passed, including frozen reorder |
| `experiments-tests.log` | 8 Python experiment tests passed |
| `frozen-verification.json`, `frozen-verification.log` | 1,633 frozen cases, eight gates passed, 8,367 invariant executions |
| `comparison.log` | 4 spelling policy comparisons across development, evaluation, known and challenge cases |
| `core-performance.json` | Matched baseline/candidate core timings and exact frozen-outcome parity; not browser vitals |
| `static-audit.json` | 4,200 field values, 600 unique companies, SRI, hash/allowlist, unchanged engine, size and palette checks |
| `browser-partial.json`, `browser-partial.log` | Actual partial isolated browser evidence, nine axe scans and 12 task checkpoints; suite interrupted |
| `experience/` | 24 actual candidate screenshots; not proof of every layout or browser check |
| `advisories-*.json` | Successful public GitHub Advisory REST responses for pinned dev-only versions (empty arrays) |
| `baseline-integrity.json` | Original release and original source SHA-256 records prior to changes |
| `rollback-live.json` | Current production and pinned previous release index HTTPS 200 and exact prior bytes |

## Release gates

| Gate | Status |
|---|---|
| Authoritative source, frozen labels, ranking integrity | PASS |
| Core and experiment tests; independently replayed business categories/invariants | PASS |
| Strict eleven-path release package and deterministic build | PASS (see manifest) |
| Runtime dependency review, local CSP/config and credential-pattern audit | PASS (static scope only) |
| Core search/filter and raw/compressed payload budgets | PASS (offline scope only) |
| Candidate typography and visual inspection | PARTIAL; desktop initial and mobile twins inspected, actual font-load check still queued |
| Candidate axe checks | PASS for all nine observed states, no automated conformance certification |
| Candidate full browser, errors/network, geometry, cross-engine and XSS suite | BLOCKED; partial browser run preserved; no bypass |
| Candidate FCP/LCP/CLS, sampled interaction latency, real cache and browser memory/concurrent contexts | BLOCKED / NOT MEASURED |
| Final public production URL, actual host header/404 behavior and signed-out final browser smoke | NOT DEPLOYED; blocked by remaining test gates and terminal authorization |
| Known live Phase 6 availability and rollback bytes | PASS |
| External physical device / independent human / assistive speech | PENDING (no fabricated observations) |
| Public repository / AI conversation exports / video / submission | NOT AUTHORIZED for publication; not performed |

## Reproducibility commands executed (sanitized)

- `python -B tools/build.py`; `python -B -m unittest discover -s tests`; `node --test tests/search.test.js`; `python -B -m unittest discover -s experiments -p 'test_*.py' -q`.
- `node verification/compare.mjs`; `python -B verification/verify.py --output reports/final/frozen-verification.json`.
- `python -B tools/final-audit.py`; `node --expose-gc tests/final-performance.mjs`; `node --check` on revised test scripts.
- `node tests/experience.mjs` via isolated local-only guarded browser execution; output interrupted after recorded scans and screenshots. An earlier baseline browser performance run was also stopped; no complete comparable paint/input report was generated. No retry to bypass review.
- `curl.exe --ssl-revoke-best-effort --suppress-connect-headers --max-time 20 -sS -D - -o <local-file> -w 'HTTP_FINAL=%{http_code} TLS=%{ssl_verify_result}' <known-public-url>` for current and pinned prior release; SHA-256 of each compared to approved HTML. Only selected non-sensitive headers retained.
- `curl.exe --ssl-revoke-best-effort --max-time 15 -sS -H 'Accept: application/vnd.github+json' -H 'X-GitHub-Api-Version: 2022-11-28' https://api.github.com/advisories?ecosystem=npm&affects=<encoded-package@version>`; 200 with zero entries for axe-core 4.14.1 / playwright 1.63.0 / playwright-core 1.63.0. No auth or private payload.
- `Get-ChildItem Env: | Where-Object Name -Match '^CLOUDFLARE_|^CF_' | Select-Object -ExpandProperty Name` returned no names. No secret values, no credential extraction or public write attempted in this final phase.
- `python -B tools/package-final.py` generates three separate verified private handover files, one of which is the deployment-only static ZIP.

Earlier `evidence/phase6` and `evidence/phase7a` apply only to Phase 6. Release readiness cannot be inferred from these reports alone. See `docs/17-final-engineering-audit.md` and `docs/18-final-release.md` for decisions, limitations and rollback.
