# FileSure Phase 0 | Product discovery

## Problem and objectives

**Assignment evidence.** FileSure asks for a search page over 600 fictional Indian companies. CAs, lawyers and business owners should be able to find relevant rows by current name, former name or company number with typo tolerance, and distinguish similar results on a phone or laptop. The desired behaviour for partial input remains a product decision.

**Product judgement.** Frame this as finding and distinguishing a legal entity within the supplied dataset. A search can retrieve plausible candidates. The user confirms the intended row against the company number or independent information they already have. Live registry verification and proof of ownership, identity or current legal status sit outside the supplied data. A faster search saves lookup time when it also makes the match evidence easy to inspect. Search succeeds when a user can find all plausible records and confirm the intended company without mistaking a search suggestion for proof of identity.

| User and intent | Journey and decision | Business consequence |
| --- | --- | --- |
| CA locating a client company | Look up a number copied from client records or search the formal name. Compare company number, state and incorporation date before using that record. | A wrong row links work to the wrong company. A missed row adds manual lookup. |
| Lawyer checking a counterparty or legacy document | Search the recorded name, including a former name. Compare candidates and confirm the number in the source document. | A misleading historical match can carry the wrong entity into diligence or a draft. A missed alias can hide a relevant candidate. |
| Business owner recalling an informal name | Enter a distinctive fragment or an abbreviation, refine by state or status, and compare the formal names and dates. | Weak name tolerance creates rework. Excessive tolerance makes the search feel arbitrary. |
| Any user with a damaged identifier or a near-twin | Inspect explicitly labelled suggestions or refine the query using known details. Compare two records with the same display name before deciding. | A suggestion presented as an exact identifier match encourages the user to select the wrong company. |

## Preliminary dataset evidence

Inspected all **600 data records** in the attached `companies(1).csv` read-only. The seven fields below are observations of the sample. Their real-world provenance and completeness are outside this task.

| Column | Apparent meaning and finding |
| --- | --- |
| `company_number` | Company identifier text. All 600 are populated, unique and uppercase with 21 characters. Candidate row identity for this file. |
| `name` | Current company name. All rows populated. 424 distinct exact strings. 132 names recur across 308 rows. |
| `old_name` | One supplied former-name value where available. 90 populated and 510 blank. 86 distinct populated values. A blank only means no value is supplied. |
| `state` | State or territory as listed. All populated, 10 values. Uttar Pradesh, Delhi, Gujarat, Rajasthan, Karnataka, Maharashtra, West Bengal, Tamil Nadu, Kerala and Telangana. Explicit filter. |
| `incorporated` | Apparent incorporation date. All populated, valid ISO dates spanning 1985-01-05 to 2024-12-17. Useful for disambiguation. |
| `status` | Dataset status. All populated. Active 339, Amalgamated 91, Strike Off 85, Under Liquidation 85. Explicit filter. |
| `paid_up_capital_inr` | Apparent paid-up capital in rupees. All populated as integers. Possible secondary detail. |

- **Identical names and context.** `U53131KA2023PTC103014` and `U86183KA1989PTC120002` are both **Falconry Healthcare India Private Limited**, Karnataka, Active. The dates are 2023-02-20 and 1989-12-20. Both records must remain distinguishable.
- **Former-name collisions.** Across 29 exact strings, one row’s former name is another row’s current name. **Kaveriya Chemicals Private Limited** is the current name of three rows and the former name of **Sahyadriya Foods Private Limited** (`U58638TG1987PTC139867`). Four former-name strings also repeat across rows. **Everline Foods Pvt Ltd** uniquely leads to **Quillon Agro India Private Limited** (`U91543WB1991PTC100411`) as a former-name match.
- **Meaningful surface differences.** **Manthan Logistics Limited** and **Manthan Logistics Private Limited** coexist. **Girnar Infra (India) Limited** contains punctuation. Preserve literal display values and record identity when assessing tolerance.

An earlier prototype is reported in the project history. The local workspace had no prototype to inspect, so its search and interface choices supplied no requirements or verification results for this review.

## Scope and three-hour budget

| Priority | Work | Business value and engineering cost |
| --- | --- | --- |
| P0 | Search current and former names and numbers with safe typo handling. Show distinct candidates and match evidence. Support state and status, basic filter recovery, clear input and no-result states, phone and laptop use, basic keyboard access, and all submission items. | Directly affects retrieval, trust and review eligibility. Reserve most build time for these flows. |
| P1 | Improve abbreviation and partial-name behaviour using evidence, show a match count if it aids scanning, and explain when clearing a filter would reveal matches. | High value for imperfect recall. Low to moderate cost if attached to the existing search flow. |
| P2 | Add one small convenience such as copying a number or optional capital detail, if core checks pass. | Modest time savings. Adds interaction or display complexity. |
| Out of scope | Live registry lookup, accounts, saved searches, record editing, analytics infrastructure and a dedicated search service by default. | Weak return for this fixed dataset and budget. Revisit only if evidence changes the task. |

A proposed build-and-submission allocation, including discovery, is **20 minutes** for requirements and test cases, **65** for ingestion/search/filtering, **35** for responsive result and state design, **25** for verification, and **35** for hosting and submission preparation. Protect the last block because all four submission components are required. See the [requirements matrix](02-requirements-matrix.md) and [decision register](03-decision-register.md).
