# FileSure | Product experience audit

30 December 2026 · Phase 5 · Fictional sample only

**The main risk is choosing a plausible but different company.** A correct result set alone cannot prevent that error. Keep the number and date visible beside each name, separate exact results from related names, and make a spelling change a deliberate, reversible action.

## What was inspected before editing

The approval record, product discovery, FS-01 through FS-19, decisions, Phase 4 evidence and screenshots were reviewed against the restored build. The running application was inspected in Chromium from a blank page, then with number, former name, shared name, broad, zero-result, filter, error, keyboard and spelling flows. This is an AI-assisted heuristic review of rendered screens and accessibility trees with instrumented interactions. No participant was observed.

The first screen has one clear task, a labelled search input, two native selectors, a Search button and three working examples. The placeholder omits former names but the persistent label and example cover them. The public [FileSure search page](https://www.filesure.in/search) provides a reference for combining name and identifier lookup. The local design retains its restrained blue palette. The illustration and interface remain local. No public service or registry is queried. See [desktop before](../evidence/phase5/before-desktop.png), [after](../evidence/phase5/desktop.png), [mobile before](../evidence/phase5/before-mobile.png) and [after](../evidence/phase5/mobile.png).

## Findings in priority order

P0 means a wrong identity, blocked core path or materially misleading behaviour. P1 indicates significant friction or a trust issue. P2 covers useful refinement. P3 is optional. No automatic identity substitution or inaccessible core path was demonstrated. The explicit action and existing caution reduced the misleading offer to P1. Treat a demonstrated wrong selection as a release blocker.

| Priority and user | Observation and evidence | Consequence | Change and verification |
| --- | --- | --- | --- |
| P1 · lawyer | [Floods](../evidence/phase5/before-uncertain.png) offered Foods as the sole prominent next action. | A different word can lead to an unrelated company through its former name. | Restrict deletions, show original text and a caution, add **Keep my search**. Verify [suppression](../evidence/phase5/uncertain.png), [another offer](../evidence/phase5/reject-offer.png), tasks 08–09 and the challenge below. |
| P1 · CA | [Same name, state and status](../evidence/phase5/before-twins-mobile.png) required scrolling to the second number at 360 × 800. | The first Active company can look sufficient. | Reduce header and row gaps, explicitly identify shared facts, emphasise full numbers and place the dates directly below them on mobile. [After](../evidence/phase5/twins-mobile.png), second number bottom 792 vs 916 CSS px. Check tasks 05 and 12. |
| P1 · keyboard and assistive technology user | Typing Everline Floods with 50 ms gaps produced 15 nonempty status writes. [Before trace](../evidence/phase5/before.json). | Intermediate counts may interrupt typing or obscure the final outcome. | Wait 300 ms after typing stops. Explicit actions publish immediately. [After trace](../evidence/phase5/after.json) shows one final write. Check speech separately. |
| P1 · business owner | Healthcare reported 65 matches with 20 visible. [Kaveriya](../evidence/phase5/before-collision.png) counted two other matches without saying they were hidden. | Users may stop early or mistake a related company for an exact match. | Show batch progress, explicit hidden/expanded counts and Show/Hide controls. Verify 20/40/60/65, all 481 names and [filtered warning](../evidence/phase5/filtered.png). |
| P1 · document reviewer | A number search for U91543WB1991PTC100411 omitted the old name unless the query matched it. Mixed exact groups lacked a group-level former-name cue. | A valid older contract may look unrelated to the current company. | [Number lookup](../evidence/phase5/number.png) shows history separately from the match reason. [Collision](../evidence/phase5/collision.png) flags a former-name match. Verify tasks 01–02. |
| P2 · low-vision user | Default field edges on white measured 1.50 to 1. | Users may miss a filter boundary. | Darker field border 3.76 to 1, stronger focus outline. Inspect [keyboard](../evidence/phase5/keyboard.png) and the contrast values in the results file. |
| P3 · analyst | Paid-up capital varies between the Falconry peers, but all eight same-name/state/status pairs already have distinct dates and numbers. | Another figure increases scanning effort and invites unsupported financial inferences. | Retain capital in the validated dataset. Defer displaying it unless document-based observation demonstrates an identification need. |

## Entity identification and relevance

Out of 600 rows, 132 shared-name groups cover 308 records. Adding state leaves 28 groups covering 57. Adding status leaves eight pairs. Adding the incorporation date leaves zero identical tuples here. Dates corroborate a document. The complete company number remains the lookup key. Status is a text value and does not establish creditworthiness.

| Example from the CSV | What the reviewer should check |
| --- | --- |
| Falconry Healthcare India Private Limited, both Active in Karnataka | U53131KA2023PTC103014 was incorporated 20 Feb 2023. U86183KA1989PTC120002 was incorporated 20 Dec 1989. A document without a distinguishing fact supports both. |
| Falconry India Private Limited | Nine matches share the words. The two Healthcare rows rank fifth and seventh. Karnataka leaves both. A rank tie-break by number gives stable ordering but conveys no preference. |
| Manthan Logistics Limited vs Manthan Logistics Private Limited | U10105KL2018PLC137675 has the shorter suffix. U41667KA1994PTC104110 is one of five Private Limited companies. Preserve full legal wording on each row. |
| Kaveriya Chemicals Private Limited | Three current names plus a former name of Sahyadriya Foods Private Limited are exact. Two related names are initially closed. Gujarat hides all four exact rows and leaves U10886GJ2013PTC147128 with an explicit warning. |
| U49853GJ1988PTC142196 vs U49858GJ1988PTC107672 | Bluepeak Packaging and Rangoliya Trading share state and year. Six positions differ. A fragment or typo is marked partial or possible. A valid but unintended full number can still find the wrong business for that person. |

Keep name, number, state, status, date, known former name and reasons immediately available. Only secondary matches and batches beyond 20 need disclosure. The single row for a dual-field match keeps both reasons. Exact name, exact former name, starts with, contains, contains your words, similar spelling and possible number each describe the supporting evidence. Wording for reordered words does not imply exact order. Number suggestions never populate the search box. Retain the v1 tie-break and global-before-filter policy. No scores, combined identity, verification badge, financial interpretation or new navigation.

## Choosing the spelling rule

[Separate challenge](../verification/challenge-v1.json) was authored before comparing policies. It contains six intended corrections and six literal absent searches, including the same string with two different intended meanings. Two previously observed counterexamples are separate. The example mix deliberately stresses extra letters and cannot estimate traffic performance. The prior development set includes a seventh, filtered repeat. The nine evaluation positives have already been seen. No frozen labels changed.

| Policy | Development recovered / 7 | Evaluation recovered / 9 | Challenge recovered / 6 | Unwanted challenge offers / 6 | Known unwanted / 2 |
| --- | ---: | ---: | ---: | ---: | ---: |
| A · Existing eligibility with clearer copy | 7 | 6 | 5 | 3 | 2 |
| B · Suppress every shortening | 6 | 5 | 2 | 0 | 0 |
| **C · Allow shortening only for a repeated letter** | **7** | **6** | **3** | **0** | **0** |
| D · Existing implementation | 7 | 6 | 5 | 3 | 2 |

A and D share offer counts. No human effect of copy was measured. C retains doubled-key corrections such as Girnar Infrra and removes observed changes from Floods to Foods, Tradings to Trading and Treading to Trading. It sacrifices legitimate Girnar Floods and Quillon Traiding retries. Jaldhara Fodds also fails under A. Indrayani Foos can still offer Foods even if Foos was intentional. Task 08 uses this alternate literal intent separately from the positive challenge label. [Per-case results](../evidence/phase5/spelling.json) retain both losses and disagreements.

The global unique-phrase check still runs first. A removal cannot manufacture uniqueness. Bluepeok Trading and Rangoliya Tradung require a substitution, which could also turn Goods into Foods. DevgrI Softwre lacks an intact anchor. Leave all three unresolved. The guidance offers a former name, fuller wording or a number. No exception list, dictionary, search infrastructure or additional runtime dependency was introduced.

## State and ownership review

| Action | Effect |
| --- | --- |
| Edit, paste, compose | Invalidate stale results, retry and Undo. Coalesce rendering to a frame. Cancel stale announcements. Do not search mid-composition. |
| Filter or clear filters | Re-evaluate the same text against eligible rows. Rebuild batches and disclosures. Preserve original spelling for Undo. Reset returns focus to input. |
| Accept or Undo | Only the button changes spelling. Focus the results region and expose the heading. Undo restores spacing and case with current filters. |
| Keep my search | Dismiss the prompt for the unchanged text. Return focus to the field. Enter cannot accept it. Editing starts fresh. |
| Clear input, reload or failure | Clear input retains filters. Reload starts fresh. Failure offers Retry while preserving the current request and avoids a false empty state. |
| Expand | Native details retain the summary. Show more appends in order and focuses the first new row. A new request discards those limits. |

The engine owns evidence and ordering. The controller owns query, filter, correction and announcement state. The view uses text nodes, native controls and disposable result groups. The frozen source, build checks, URL-free local search and dataset integrity boundary are unchanged. Maintain a single scan at 600 rows. The development-only accessibility scanner addresses an inspection gap without adding shipped code. Remaining work is observation with people and physical devices, detailed in the [verification report](14-phase5-verification.md).
