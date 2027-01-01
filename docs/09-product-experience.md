# FileSure · Phase 2 | Product experience

**Primary task.** Find a plausible company and inspect enough original information to confirm the intended entity. The page ends at comparison. It offers no filing, company verification or automatic selection.

## The page

Use a quiet white surface, dark ink headings, a restrained blue action colour and thin dividers. Use the system sans-serif stack for text and a selectable monospace company number. Put a small “Sample data · 600 companies” note beside the title to prevent the fictional records being mistaken for registry facts. Keep controls and results aligned to one reading column.

1. **Find a company** heads a search landmark. A persistent label says “Company name, former name or company number”. Keep the text editable through refinement. Show one example from the sample only in the initial state.
2. Put state and status selects beside the search control on wide screens and under it on phones. Offer “All states” and “All statuses”. Show “Clear filters” only while a filter is active. A separate clear-search action removes the query and leaves the chosen filters visible.
3. The results heading reports eligible companies and any active filters. When there are exact and weaker matches use counts such as “4 exact matches · 2 other matches”. Keep former-name matches in their true evidence group. Counts always refer to distinct numbers.
4. Use a semantic list with the same reading order on every screen. On desktop, use aligned columns inside each item. On mobile, stack the same fields. Show current name first, original company number second, then state, status and incorporation date. Keep full dates visible even when two names share state and status. Skip capital on the first view.
5. Show all eligible exact hits first. When there are also weaker hits, put them in a native disclosure labelled with their count. When only weaker results remain, show them directly under the correct heading. For long lists, render 20 at a time with “Show 20 more” or the actual remainder, retain previous rows and announce “Showing 40 of 65”. There is no forced best pick.

## Match evidence and interaction

| Evidence | What the user sees |
| --- | --- |
| Exact number | “Exact number” with the original number and full legal identity. |
| Exact current name | An “Exact name matches” heading suffices. Give ties equal visual weight. |
| Former name | Keep the current name as the heading and show “Formerly” with the actual matched name. If both fields match, keep a single row with both reasons available. |
| Normalized wording or partial name | Use “Name variant” for abbreviations or punctuation, “Starts with” for a prefix and “Contains this text” for substrings and “Contains your words” for token matches. Use a group heading where all rows share a reason. |
| Approximate name | “Similar spelling” with the relevant current or former text. |
| Incomplete number | “Starts with your number fragment” above the complete stored number. Encourage comparison with the full source. |
| Approximate number | “Possible number match. Check the full number.” Keep the entered text visible. Never replace it on the user’s behalf. |

For weaker alternatives, paginate within that disclosure. Show how many are visible and keep the exact rows in place. When there are more than 20 exact hits, finish the exact list before rendering weaker matches. Never promote the first number in a tie to a selection.

On input, wait for IME composition to finish, coalesce changes into the next render frame, and run the current request. Enter flushes the pending search without navigating. A filter change recomputes the latest query immediately. Cancel any scheduled obsolete work. Reset disclosure and paging for a new request. Keep focus on the initiating control and announce the settled count once. A form change during loading is retained locally.

| Journey or state | Expected behaviour and recovery |
| --- | --- |
| CA pastes an exact number | Return the original row with name, date and status. If a filter hides it, keep the query and offer one-step filter clearing. |
| Lawyer searches `Everline Foods Pvt Ltd` | Show Quillon Agro India Private Limited and the original former name together. Verify the number against the old document. |
| Owner enters `Gir` or a longer fragment | Show 24 distinct prefix hits for `Gir`, with all 24 accessible. Prompt for another word or state if the list is broad. |
| Nine Falconry candidates | All fit in the first batch. Suggest adding the industry or choosing a state. Karnataka leaves two Active healthcare rows dated 20 Feb 2023 and 20 Dec 1989. Compare both numbers. |
| Misspelling after omitting the suffix | On an unfiltered zero-hit search only, offer a unique corrected phrase as a button. Example — “Try Everline Foods”. Keep the original input until activation. Accepting runs a new search with existing filters and a one-step undo. |
| Filters hide all exact matches | If weaker matches survive, explain “Filters hide 4 exact matches” and expose the weaker group separately. If nothing survives, explain that filters excluded the matches. Clear filters restores the full ranking. |
| Empty or too short | Give entry guidance for blank input, even with filters. Suggest one more character, a distinctive word, or a longer number for insufficient input. No automatic browse list. |
| Invalid or genuine miss | Explain the 256-character limit or malformed number. For a valid miss, suggest checking spelling, the former name or the original number. Say “No match in this sample”. |
| Data loading or failed | Indicate progress. If loading fails, replace any stale results with “Company data couldn’t load” and Retry. A failed script leaves an HTML reload path. |

**Spelling retry rule.** Consider exactly two distinct normalized words. Exclude legal terms and `India` from both the input pair and proposed replacements. Require one original word as an anchor and at least four characters in the other. A replacement must be one edit away and both words must occur in the same current or former field. Deduplicate corrected phrases, retain word order and offer only a single unambiguous correction. Do not propose a company for the unknown spelling. This addition is subordinate to the exact lookup, recovery and accessibility gates.

## Accessibility and comparison checks

- Use a real form, associated visible labels, native controls, semantic headings and a list. Tab through query, filters and actions. Enter and Space operate eligible controls. Keep visible focus after Retry, clearing and loading more. If an action disappears, restore focus to the query or updated heading as appropriate.
- Announce count, filter scope and expansion in one polite status region. Announce load failures separately. Keep the full result list outside the live region. Text conveys match type and status without colour. Avoid decorative motion and respect reduced motion.
- Test 320 and 360 CSS px, laptop width, 200% text zoom and 400% desktop zoom. Allow full names and numbers to wrap without clipping or inserting characters. Aim for 44 CSS px touch controls, 4.5:1 normal text contrast and 3:1 for large text and focus boundaries. Check visible focus in high contrast mode. These are design targets. [W3C reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) · [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)

## Priority and expected value

| Priority and problem | Intervention and intended benefit | Cost and risk | Verification |
| --- | --- | --- | --- |
| Assignment-critical · ambiguous identity | Visible number, date and former name support a deliberate choice. | Small. Added content needs a narrow-screen check. | Ask for each Falconry twin and the legacy Quillon row by document evidence. Record wrong choices. |
| Assignment-critical · hidden match | Keep filters visible and offer clear without retyping. | Small. A blanket no-match would mislead. | Recover the excluded Chandika result with the query intact. |
| High value · extra candidates | Separate weaker results and show their count to reduce comparison effort. | Small. Disclosure could hide a useful alternative. | Locate both a former name and a weaker India variant, including with Gujarat selected. |
| High value · failed fragment | Confirm the suggested phrase to reduce repeated typing. | Moderate. A plausible incorrect correction can mislead. | Test all 12 fragment probes and undo, including rejecting the Goods → Foods change. |
| Optional · number transcription | Copy the entire original number on demand if time remains. | Small. Clipboard permission or focus failure. | Compare copied text to source, preserve ordinary text selection as fallback. |
| Deferred · side-by-side comparison and history | A single list already exposes key differences. | Larger mobile layout, state and privacy costs. | Reconsider if task observation shows repeated comparison errors. |

For an honest usability check, give two or three people matched tasks with known target IDs and a task where “cannot decide” is reasonable. Record task completion, wrong choices, reformulations and elapsed time per task using the sample. Report observations and sample size. A small trial cannot establish adoption or commercial impact.
