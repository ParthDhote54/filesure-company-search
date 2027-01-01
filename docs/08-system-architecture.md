# FileSure · Phase 2 | System architecture

**Select a static, single-page company finder.** Build a validated JSON asset from the supplied CSV. Use native JavaScript modules with JSDoc types, semantic HTML, CSS and a small in-memory state object. Search the public, fixed dataset inside the browser. The build and test tools run only during development and release. This document defines the design for Phase 3 review.

## Why this design

| Option | Identity, relevance and user experience | Delivery, operations and future change |
| --- | --- | --- |
| **Static browser scan with validated JSON** | Explicit evidence and stable sorting. Local refinement avoids round trips. Native controls fit the single form and result list. | One public artifact, zero browser packages, simple failure recovery. The entire dataset reaches the device. Browser speed and Python parity are implementation gates. |
| Static app parsing raw CSV or using a general search library | Smaller raw source but requires CSV parsing on each visit. A library could simplify fuzzy retrieval yet still needs number safety, field provenance, deterministic bands and filters. | Adds runtime error paths and version risk. A prebuilt inverted index or worker adds coordination and memory. Reconsider with measured slow scans, larger data or richer linguistic needs. |
| Server API with a client and shared Python matcher | Reuses tested Python and could enforce data access and freshness. Adds network latency and query handling. The same accessibility and evidence requirements apply. | More deployment and availability dependencies. Reconsider for restricted or frequently changing data, multi-user access control or a corpus too large for client transfer. |

A UI framework would help with multiple complex, shared views. Here the page has one input, two selects, a results region and local disclosure. A small controller and pure functions give a shorter debugging path. The cost is explicit rendering and focus management, covered by browser tests. Keep browser code independent of the test runner.

## Build and request flow

```mermaid
flowchart TD
  C["Supplied CSV"] --> V["Validate schema, fields and manifest"]
  V -->|failure| X["Stop build and identify row"]
  V -->|pass| B["Assemble versioned static assets"]
  B --> H["GitHub Pages project site"]
  H --> L["Load and validate complete dataset"]
  L -->|failure| E["Retry or reload"]
  E --> L
  L -->|ready| I["Number map and name entries"]
  Q["Query and filters in memory"] --> S["Classify and match both name fields or number"]
  I --> S
  S --> O["Aggregate by number and order all candidates"]
  O --> F["Intersect filters and compute counts"]
  F --> R["Render evidence groups or recovery state"]
  R -->|refine| Q
```

| Proposed location | Owns | Boundary |
| --- | --- | --- |
| `experiments/input/companies.csv` and `tools/build.py` | Single source snapshot, independent validation and deterministic packaging with Python standard library | Emit only allowlisted site files into a clean `dist/`. Keep experimental rankings and fixtures out of the release. |
| `web/index.html` and `web/styles.css` | Search form, live region, initial shell, loading fallback and responsive result layout | Native labels, buttons and selects. Use relative URLs for project subpaths. |
| `web/data.js` | Decode and validate JSON, create a number map and prepared name entries once | Expose a complete read-only snapshot or a typed load failure. Avoid partially initialized search. |
| `web/search.js` | Pure preparation helpers, classification, evidence collection, deterministic ranking and eligibility | One exported search operation. Keep normalization and distance helpers testable. Keep policy constants in one named block. |
| `web/main.js` and `web/view.js` | Controller owns query, filters, load revision, disclosure and visible limit. View renders text, accessible state and actions | Read values from the controller. Keep matching and ordering out of DOM code. |
| `tests/` | Node built-in test runner, independent CSV/JSON checks, comparator and thin browser scenarios | Reuse v1 as fixed input. Pin Playwright as the sole direct browser-test dependency in a lockfile. |

Use the installed Node 24.13.0 and Python 3.14.2 as the initial reproducibility baseline. Pin the tested versions in the future build configuration. Use standard ES modules and a native DOM. Python converts data at build time. A browser receives HTML, CSS, JS and one same-origin JSON asset. Use a release-specific asset directory derived from the build inputs, relative imports and a dataset URL relative to the entry module. A stable page path requires no router. Check the built site under a non-root path.

## Data provenance and failure policy

The Phase 2 source check compared the original attachment’s complete text to the local parsed header and all 600 rows in source order. **All 4,200 fields matched.** The source text contained seven comma-separated columns and no quoted fields. The comparison verifies values exposed by the attachment reader. Source bytes, including their original transport encoding and line endings, remain unverified.

For this release, verify the [v1 manifest](../experiments/fixtures/manifest-v1.json) snapshot digest, then compare the seven raw string fields for each unique number independently after conversion. The record fingerprint is SHA-256 over compact UTF-8 JSON of an array containing the header followed by raw string rows sorted by ASCII company number, without a trailing newline. The expected value is `e61adeb5f7425d1526cde423611292fe25695992d6b63d5754caea5d917337fb`. Treat a new corpus as a reviewed version with a fresh manifest, regression fixtures and explicit alias or status changes.

| Condition | Decision and recovery |
| --- | --- |
| Malformed quoting, unexpected header or row width, decode failure, blank mandatory value, duplicate or malformed ID, missing row, digest mismatch | Fail the release. Use strict UTF-8 and a real CSV reader. Report row and field locally. Preserve the last known good release. A byte-only difference requires a field comparison and reviewed rebaseline. |
| Bad calendar date, negative or non-integer capital, unrecognized state or status | Block this fixed-snapshot release and review the schema or input. Treat the observed number format and category sets as versioned dataset constraints. |
| Repeated names, shared current/former text, absent former name | Valid. Preserve the distinct IDs and original strings. A blank former field means history unavailable. Skip that field in search. |
| Punctuation, parentheses or case variants | Keep the originals. Normalize only lookup representations. Warn on unusual whitespace in name fields, preserve it and check the manifest. Reject whitespace in identifiers and invalid categorical values. |
| Failed fetch, malformed or inconsistent asset, missing entry script | Render load failure separately from query outcomes. Keep the shell usable with a reload link. For data retry, invalidate the previous request, repeat validation and reapply the latest controls only after success. |

## Contracts

Representative shapes use typed notation for clarity. Browser modules consume plain records.

```text
Company = { company_number: string, name: string, old_name: string,
            state: string, incorporated: YYYY-MM-DD, status: string,
            paid_up_capital_inr: decimalDigitString }
PreparedName = { number, field: current | former, original, literal, normalized, tokens }
Request = { raw: string, filters: { state: string | null, status: string | null } }
Evidence = { field: number | current | former, mode, original, distance: integer }
Hit = { number, evidence: ordered Evidence[] }
Outcome = { state, hits: ordered Hit[], unfilteredCount,
            exactTotal, exactEligible, correction: string | null }
Load = loading | ready(snapshot) | failed(reason)
```

The 21-character number follows `^[A-Z][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6} in this snapshot. Keep the ten supplied states as original strings. Status is Active, Amalgamated, Strike Off or Under Liquidation. Generate options from the validated data in ascending text order. Apply equality on the original categorical values. Guard against unknown keys or unsupported values in tests and reset invalid controls visibly on a snapshot change. Keep dates calendar-only and display an unambiguous month name. Preserve capital as decimal digits for lossless comparison and omit it from the initial result. Treat `old_name` as a single optional value, never as a delimited history. Use one prepared entry per populated field, including identical names. The company map joins hits back to display records. Use stable field order and integer evidence ranks. The distance is an internal edit count, or the number of surplus distinct tokens for a token match. Use zero for literal and prefix evidence. Count exact IDs with literal equality in any matched field once. Normalized equality remains a variant. An unset filter is omitted in the v1 adapter. Validate selected categories against the snapshot.

`Outcome.state` is one of `initial`, `invalid`, `too_long`, `refine`, `refine_identifier`, `invalid_identifier`, `ambiguous_identifier`, `no_match`, `filtered_empty` or `results`. Empty states carry no hits. For ambiguous identifiers retain the unfiltered possibility count. For filtered-empty retain pre-filter counts. A load error lives outside this union and invalidates any prior result.

## Ordered search contract

1. Reject a raw input over 256 Unicode code points before normalization. Trim, collapse whitespace and fold ASCII case. Distinguish blank, punctuation-only and number-like inputs. Route a leading ASCII letter followed by at least three digits, or an ASCII alphanumeric string of at least eight characters containing five consecutive digits, to identifier lookup. This also catches missing initial characters. For an input containing separators that would otherwise fit either rule, request correction using `invalid_identifier`. Never strip punctuation into an exact identifier.
2. **Numbers.** An exact full ID returns that row alone. Short fragments under 12 characters prompt for more. For 12–20 characters check literal prefix candidates over the full corpus first. If that fails, consider one insertion, deletion, substitution or adjacent swap only at lengths 20–22. One neighbour is a suggestion. Multiple prefix or edit candidates request more detail. Filters never manufacture uniqueness. A valid but unintended ID still resolves to its own row.
3. **Names.** Use the folded text for literal evidence and a second representation with non-letter and non-number runs treated as spaces, parenthetical words retained and final `Ltd` and `Pvt Limited` expanded. Keep legal suffixes. Gate very short and generic inputs as specified in [07](07-phase1-review-and-product-decisions.md). For a word set contained in `private, pvt, limited, ltd, india` return `refine`. Suppress a three- or four-character legal suffix fragment if no name begins with it. Use `no_match` with a longer-fragment hint for an unmatched interior fragment. Keep a single full industry word searchable. Compare each field independently. Require every distinct query word in one field for token evidence.
4. **Priorities.** In order, use literal exact, normalized equality, literal prefix, literal substring, normalized prefix, normalized substring, all tokens, then approximate name. The short-word rule restricts eligible names before assigning these bands. Only when there is no lexical candidate anywhere, compare whole normalized names using bounded optimal string alignment distance with adjacent transpositions. Allow one edit at 7–17 code points, two from 18. Skip impossible length differences. A filter that removes every match cannot trigger a second fuzzy search.
5. **Identity and ordering.** Record the strongest reason per matched field and retain both name fields when applicable. Sort reasons by band, distance, then current before former. Sort companies by the best reason and ascending ASCII company number. Original CSV order and display locale cannot break ties.
6. **Filters and response.** Compute unfiltered totals and exact counts first. Select the ordered subsequence satisfying both chosen dimensions. Return all eligible rows, unfiltered and eligible exact counts, and the applicable state. Slice only for display. A failed two-word search can offer the explicitly confirmed spelling retry in [09](09-product-experience.md), leaving the initial result set empty.

## Operational limits

Use one view model per page, no remote lookup, persistent query state, telemetry or request parameters. Disable form navigation and avoid URL, history and logging of search text. Treat data and input as text nodes, with no HTML interpolation. Place no credentials or private portal links in code, release artifacts, logs or documentation. A public static dataset is appropriate for this fictional assignment only. The host can observe normal asset requests. Investigate faults with synthetic fixture IDs and load-error categories. See [10](10-quality-and-verification-strategy.md) for browser, privacy and parity checks.
