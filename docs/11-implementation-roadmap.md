# FileSure · Phase 2 | Implementation and release plan

**Review boundary.** The design is ready for Phase 3 review. Implementation, public release and submission remain separate future actions. The deadline is **Friday, 1 January 2027 at 11:59 pm IST**. At 10:53 pm IST on 29 December, 73 hours and 6 minutes of calendar time remained. Aim to have working public links by 31 December and reserve 1 January for access checks and corrections.

The brief estimates roughly three hours for the project. Past effort was not tracked. A focused remaining pass is estimated at **175–270 minutes** including handoff and candidate work. This estimate excludes waiting for access, support, uploads or independent reviewers. The full effort could exceed the brief. Start the private chat inventory early. Time-box enhancements and preserve release checks.

## Critical path

The implementation path is a validated slice → search and recovery → verified release artifact → signed-out live review → candidate walkthrough and final audit. The parallel prerequisite for publication is a complete, safe, authentic conversation record. An exposed private link or unavailable export can block submission even when search works.

### Phase 3 · First useful lookup, 35–50 minutes, 30 December morning

**Objective.** A professional can search by number or literal current/former name and distinguish the Karnataka twins end to end. Requires design approval, the frozen CSV and local runtimes.

- Establish a private working history. Record versions and reproduction commands in `README.md`. Build `tools/build.py`, `web/index.html`, `styles.css`, `data.js`, `search.js`, `main.js` and `view.js` as defined in [08](08-system-architecture.md). Keep the first pass narrow.
- Validate the original schema and field digest. Load the versioned JSON through the built page, handle failure and retry, display search reasons and implement native state/status filters.
- Test all number mappings, representative duplicate and former names, filtered-empty recovery and a failed load. Manually inspect the 360 px and laptop views. Check early focus and responsiveness before polishing.
- **Exit** when the built project subpath loads 600 distinct rows, one former-name journey and both same-name targets can be verified, and an invalid asset fails visibly. If setup takes too long, defer optional features. Keep the end-to-end path intact.

### Phase 4 · Complete search and recovery, 55–85 minutes, 30 December afternoon

**Objective.** Recover imperfect queries while keeping legal identity and active filters clear. Requires the working slice.

- Complete the pure matcher and comparator, conservative number routing, short-query rules, visible explanations, exact/other grouping and incremental list. Add the confirmed spelling retry only after the core gates pass.
- Add the test-only replay adapter and `tests/` fixtures for boundaries, failure states, filter combinations and the six invariants. Reuse original labels and the independent source checks. Decide on implementation-level optimizations only if profiling shows a breach.
- **Exit** with the [parity report](10-quality-and-verification-strategy.md), both expected changes verified, zero unexplained differences, zero invariant violations and clear warnings on ambiguous IDs. Show the known Falconry miss and misleading correction. A failure pauses promotion. Fix the code or explicitly review the new evidence.

### Phase 5 · Experience and release candidate, 40–65 minutes, 30–31 December

**Objective.** A first-time user can complete the core tasks unaided on both screen sizes. Requires Phase 4 outputs and a reproducible build.

- Refine typography, dates, wrapping, focus and announcements in the view and styles. Add the browser tests, development lockfile and proposed `.github/workflows/pages.yml`. Check the workflow without publishing. Run the build twice into empty targets and compare relative paths and file hashes.
- Run the [interaction checks](09-product-experience.md) and [quality plan](10-quality-and-verification-strategy.md). Include a second engine, phone, keyboard, screen reader, failure injection, timing and cold-cache checks. Classify emulation separately. Record gaps and risks if devices or people are unavailable.
- **Exit** with a recorded revision, verified artifact, test evidence, readable README and no blocking identity, usability, privacy or data issue. Use a clean local subpath smoke test before public release. A missing external check stays open in the matrix.

### Phase 6 · Authorized release and submission audit, 45–70 minutes, 31 December to 1 January

**Objective.** A signed-out reviewer can inspect the same working version, all required evidence and a genuine walkthrough. Requires a verified candidate, authorization for public actions and a cleared privacy review.

- **Early parallel check.** Inventory every task thread, including experiments and any editor, prototype or Codex sessions. Preserve genuine unedited histories. For ChatGPT or Claude.ai, use the required browser-extension Markdown exports and actual share URLs. Include editor history exports in `ai-chats/`. Compare complete user messages with the originals. Confirm export support for each surface. Never reconstruct a missing conversation.
- Check all intended public files, prior commits, logs, links, chat previews and video frames for private access material. **R-09 is open.** Earlier tool output may include a private portal link. If present, withhold public sharing and arrange invalidation and an acceptable sharing method with FileSure. If authentic export is unavailable or required links exceed ten, resolve the constraint with FileSure before sending. Do not edit, fabricate or silently omit required history.
- Publish the reviewed public GitHub repository with all project code and reproduction instructions only when authorized. Deploy the tested revision. A signed-out reviewer should be able to load, search, filter, retry, reload, open the source and read the required conversations. Check every URL from a fresh session.
- The candidate records their **own unscripted** walkthrough. Aim for five minutes, maximum ten, with screen, face and voice. Cover a real journey, trace input through a result, show a failure check, explain a trade-off and alternative, and demonstrate actual AI steering plus a genuine mistake, detection and correction. Verify playback, audio and duration signed out. This is a topic checklist.
- **Exit** only after reviewing all four inputs — live page, public repository, genuine conversation links one per line up to ten, and video. Verify both declarations truthfully and keep any optional note within 600 characters. Target the final check by 6 pm IST on 1 January. The candidate controls the single authorized send. Retain the confirmation privately. If the response is uncertain, check portal status before any further action.

## Deployment and rollback

Use a public GitHub Pages project site on GitHub Free. A build job with read-only source access runs the pinned clean install, tests and build. Upload only the allowlisted `dist/` as a Pages artifact. Pin actions to reviewed revisions. The deployment job depends on successful build and tests, uses the protected `github-pages` environment, and limits write permissions to Pages and OIDC token issuance. Keep credentials, exports and experimental reports out of the site artifact. Hosting still involves ordinary request logs.

Check relative paths, asset versions and error handling under the repository prefix. Keep the previous known-good commit. On a broken release, redeploy that tested revision and repeat the signed-out smoke check. On an initial failure, hold the link until repaired. If Pages remains unavailable by midday 31 December, verify an alternative free static host against the same artifact, cost and anonymous access requirements. Update and retest the actual form link. No dependency on a paid service is justified.

[GitHub Pages availability and site paths](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [GitHub Pages workflow and permissions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

**Cut order.** Omit copy-to-clipboard first, then remove the additional spelling retry and its undo together if the port or UI needs more time. Preserve built-in typo tolerance, exact/other separation, visible identity, filter recovery, accessibility checks, public access verification and genuine evidence. Avoid user history, dashboards, a comparison workspace or a search service.

## Independent design review

| Perspective | Challenge and resulting action |
| --- | --- |
| Professional | State and status can match both rows. Keep the full number and date visible together, even on a phone. |
| Product owner | A high retrieval score can mask an unusable shortlist. Test actual selections, broad queries, undo and rejected suggestions. |
| Senior engineer | A custom distance implementation and second runtime add risk. Preserve one production matcher, a frozen comparator and independent fixtures. |
| Deployment engineer | Private history or a stale asset can compromise release. Audit before publishing, validate the version and rehearse rollback. |
| Assignment reviewer | AI steering carries 35 points, architecture and functionality 20 each, presentation 15 and design 10. Keep authentic work evidence, visible behaviour and candidate ownership inspectable. |
| Six-month maintainer | A future corpus may violate prefix uniqueness and introduce new fields. Keep policy constants centralized. Require a new data version, collision review and regression run for any snapshot change. |

## Phase 3 readiness

- [x] Scope, source field comparison, data contract, boundaries and failure model reviewed.
- [x] Ranking order, identity policy, exact grouping and intentional v1 differences declared.
- [x] Regression cases, performance targets, release gates and delivery risks assigned.
- [ ] Receive implementation approval. Begin with the private working slice.
- [ ] Resolve genuine export and public-access safety before sharing. This does not block private implementation.

**Verdict — READY WITH DOCUMENTED LIMITATIONS**
