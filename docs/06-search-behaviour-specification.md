# FileSure Phase 1 | Proposed search behaviour

This specification describes the candidate behaviour selected from offline experiments. The [evaluation plan](04-search-evaluation-plan.md) and [measured results](05-search-experiment-results.md) define its evidence and limits. DEC IDs refer to the [decision register](03-decision-register.md).

| Decision | Proposed rule | Why and remaining question |
| --- | --- | --- |
| DEC-01 Match precedence | Use ordered evidence bands. An exact number is an identifier lookup. For names, prioritize literal exact, normalized exact, literal prefix, literal substring, normalized prefix, normalized substring, all-token match and then approximate name. Within a band and distance, prefer current to former evidence and use company number as the final tie-break. | Exact current and former hits remain discoverable. Both current-first and former-first preserved development candidate coverage. Current-first is the visible default pending a legacy-document usability check. |
| DEC-02 Normalization | Preserve original fields and company numbers. Trim and collapse whitespace, fold case, turn punctuation into spaces for expanded lookup and retain parenthetical words. Expand a terminal `Pvt` before `Limited` and a terminal `Ltd`. Keep legal suffixes in the search representation. | Punctuation and abbreviation rules recover common variants. Stripping suffixes conflates names that describe different companies and regressed development coverage. |
| DEC-03 Partial and short names | Allow meaningful prefixes, substrings and complete word-set matches. Guide one- and two-character inputs and tested suffix-only or generic inputs. Enable whole-name edits only with a meaningful query of at least seven normalized characters and no lexical candidates. Allow one edit, or two at 18 characters and above. | The development fixture set supported token matches and two-edit recovery. `Gir` returned 72 candidates for 24 labelled prefix hits. Compare prefix-only handling for three-character inputs and gather realistic short-typo examples before locking the bounds. |
| DEC-04 Company numbers | Compare an entered identifier with the original number, case-insensitively. Return an exact hit with its original number. Consider a unique literal prefix from 12 through 20 characters, visibly identified as incomplete. Otherwise a unique stored number one substitution, insertion, deletion or adjacent transposition from a plausible 20–22 character input can be a labelled suggestion. Give refinement guidance on several possible numbers. | The supplied corpus makes one-edit suggestions unusually unambiguous. A valid pasted number may still belong to the wrong intended entity. Keep the original number, legal name and identifying fields visible so users can cross-check. |
| DEC-05 State and status | Apply active filters as an intersection after complete candidate ordering, before any presentation limit. Clearing a filter preserves the user’s query. | Ranks remain stable and selected filters stay meaningful. If unfiltered candidates exist and none survive, say that the filters excluded matches and offer a clear action. |
| DEC-06 Entry and recovery | Blank or whitespace input shows search guidance, including when filters are selected. Guide refinement for broad queries or short numbers, explain malformed identifiers, distinguish an unfiltered no-match from filtered-empty, and show a load error if the dataset is unavailable. Stop a paste over 256 characters with a request for a shorter query. | The preferred first-use path is query-led. Filter-only browsing exposed a large set in the test and remains optional pending a user journey that needs it. The input cap is an experimental guard. User-facing copy and browser timings remain to verify. |
| DEC-07 Evidence and identity | Return one result per company number. Include current name, number, state, status and incorporation date in the proposed result design. Carry forward original former names and other supporting match fields. Label incomplete numbers and approximate numbers in text. For a genuine ambiguity, keep competing rows visible and let the user compare them. | The same-name Karnataka Falconry pair requires the number or incorporation date to distinguish its records. The UI still needs verification that users notice and interpret the evidence. |

## Result and recovery semantics

| Situation | Expected presentation |
| --- | --- |
| Exact company number | Show the exact input match and the original identity attributes. |
| Former name | Show the current legal name with the original former name as match evidence. |
| Incomplete number | Show the original number and indicate that it matches a prefix. |
| Approximate number | Show the original suggested number as a possible match. Ask the user to compare the original number and identifying attributes. |
| No match | Suggest checking the entered number, trying a former name, or using a distinctive part of the name. |
| Filtered out | Explain active filters and offer to adjust or clear them. |
| Insufficient or malformed input | Request a distinctive term or more identifier characters. For an invalid paste, invite the user to enter the full identifier without unrelated characters. |
| Data unavailable | Show that search could not load and provide a retry path. |

Similarity is internal ranking evidence. A visual, mobile and accessibility review must confirm that badges, ordering and state announcements communicate the same meaning as the result contract.
