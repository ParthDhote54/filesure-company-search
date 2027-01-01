"""Fixture evaluation and evidence audit, independent of candidate retrieval."""

import re
from collections import Counter, defaultdict

TYPO = {"substitution", "insertion", "deletion", "transposition", "multi_typo", "former_typo"}
KS = (1, 3, 5)


def independent_number_edit(query, candidate):
    if query == candidate:
        return False
    if len(query) == len(candidate):
        if sum(a != b for a, b in zip(query, candidate)) == 1:
            return True
        return any(query[:i] + query[i + 1] + query[i] + query[i + 2:] == candidate
                   for i in range(len(query) - 1))
    if abs(len(query) - len(candidate)) == 1:
        long, short = sorted((query, candidate), key=len, reverse=True)
        return any(long[:i] + long[i + 1:] == short for i in range(len(long)))
    return False


def independently_normalized(value, config):
    words = re.findall(r"[^\W_]+", value.casefold())
    if config.abbreviations and words:
        if words[-1] == "ltd":
            words[-1] = "limited"
        if words[-2:] == ["pvt", "limited"]:
            words[-2] = "private"
    if config.strip_suffix and words[-1:] == ["limited"]:
        if words[-2:] == ["private", "limited"]:
            return " ".join(words[:-2])
        return " ".join(words[:-1])
    return " ".join(words)


def independent_name_distance(a, b):
    """Full-matrix oracle, used only in the audit of approximate evidence."""
    rows = [list(range(len(b) + 1))]
    for i, c in enumerate(a, 1):
        row = [i]
        for j, d in enumerate(b, 1):
            cost = min(rows[-1][j] + 1, row[j - 1] + 1, rows[-1][j - 1] + (c != d))
            if i > 1 and j > 1 and c == b[j - 2] and a[i - 2] == d:
                cost = min(cost, rows[-2][j - 2] + 1)
            row.append(cost)
        rows.append(row)
    return rows[-1][-1]


def evidence_supported(record, evidence, query, config, counts):
    raw = " ".join(query.casefold().split())
    mode = evidence.mode
    if evidence.field == "number":
        if evidence.value != record.number:
            return False
        if mode == "exact_number":
            return raw.upper() == record.number
        if mode == "number_prefix":
            return raw.upper() != record.number and record.number.startswith(raw.upper())
        return (mode == "approximate_number" and evidence.distance == 1
                and independent_number_edit(raw.upper(), record.number))
    if evidence.field not in ("current", "former") or getattr(record, evidence.field) != evidence.value:
        return False
    name = " ".join(evidence.value.casefold().split())
    if mode == "exact":
        return raw == name
    if mode == "prefix":
        return name.startswith(raw) and raw != name
    if mode == "partial":
        return raw in name and not name.startswith(raw)
    clean = independently_normalized(query, config)
    normalized = independently_normalized(evidence.value, config)
    if mode == "normalized_exact":
        return clean == normalized and config.normalize
    if mode == "normalized_prefix":
        return normalized.startswith(clean) and clean != normalized and config.normalize
    if mode == "normalized_partial":
        return clean in normalized and not normalized.startswith(clean) and config.normalize
    expected, actual = set(clean.split()), set(normalized.split())
    if mode == "tokens":
        return expected <= actual and config.tokens
    if mode == "frequency_tokens":
        generic = {"private", "pvt", "limited", "ltd", "india", "healthcare"}
        return (config.frequency_tokens and len(expected) >= 3 and len(expected - actual) == 1
                and bool({word for word in (expected & actual) - generic if counts[word] <= 18}))
    if mode == "approximate_name":
        if not config.normalize:
            clean, normalized = raw, name
        return independent_name_distance(clean, normalized) == evidence.distance
    return False


def evidence_type(evidence):
    if evidence.mode == "approximate_number":
        return "number_suggestion"
    if evidence.mode == "number_prefix":
        return "number_prefix"
    return evidence.field


def fraction(numerator, denominator):
    return {"numerator": numerator, "denominator": denominator,
            "rate": round(numerator / denominator, 6) if denominator else None}


def brief(fixture, outcome, count=5):
    return {
        "id": fixture["id"], "query": fixture["query"][:260], "intent": fixture["intent"],
        "category": fixture["category"], "expected": fixture["expected"],
        "acceptable": fixture["acceptable"], "filters": fixture["filters"],
        "state": outcome.state, "expected_state": fixture["expected_state"],
        "eligible_candidates": len(outcome.hits), "unfiltered_candidates": outcome.unfiltered_count,
        "returned": [{"number": hit.number, "evidence": [ev._asdict() for ev in hit.evidence]}
                     for hit in outcome.hits[:count]],
    }


def evaluate(engine, rows, *, audit=True):
    m = Counter()
    totals = Counter()
    categories = defaultdict(Counter)
    outcomes = {}
    examples = defaultdict(list)
    for f in rows:
        actual = engine.search(f["query"], f["filters"])
        outcomes[f["id"]] = actual
        ordered = [hit.number for hit in actual.hits]
        returned = set(ordered)
        expected = set(f["expected"])
        acceptable = set(f["acceptable"])
        ranks = {number: index for index, number in enumerate(ordered, 1)}
        missing = expected - returned
        band = f["rank_band"]
        late = [n for n in expected & returned if band is not None and ranks[n] > band]
        category = categories[f["category"]]
        category["cases"] += 1
        category["candidate_total"] += len(ordered)
        category["expected_ids"] += len(expected)
        category["retrieved_ids"] += len(expected & returned)
        category["cases_with_expected"] += bool(expected)
        category["complete"] += bool(expected) and not missing
        category["hit_at_5"] += bool(expected.intersection(ordered[:5]))
        category["no_expected_cases"] += not expected
        category["unexpected_results"] += not expected and bool(ordered)
        category["state_mismatches"] += f["expected_state"] is not None and actual.state != f["expected_state"]

        totals["queries"] += 1
        totals["expected_ids"] += len(expected)
        totals["ambiguous_queries"] += f["ambiguity"] == "multiple_supported"
        totals["positive_queries"] += bool(expected)
        totals["negative_queries"] += not expected
        totals["ranked_retrieved_ids"] += len(expected & returned) if band is not None else 0
        totals["filtered_expected_ids"] += len(expected) if f["filters"] else 0
        totals["filtered_returned_ids"] += len(ordered) if f["filters"] else 0
        totals["state_cases"] += f["expected_state"] is not None
        m["candidate_count"] += len(ordered)
        m["retrieval_missing"] += len(missing)
        m["ranking_late"] += len(late)
        m["ambiguous_complete"] += (f["ambiguity"] == "multiple_supported" and not missing)
        m["negative_positive"] += not expected and bool(ordered)
        m["duplicate_results"] += len(ordered) - len(returned)
        m["filtered_missing"] += len(missing) if f["filters"] else 0
        m["state_mismatch"] += f["expected_state"] is not None and actual.state != f["expected_state"]
        if f["category"] == "exact_number":
            totals["exact_number"] += 1
            m["number_top1"] += ordered[:1] == f["expected"]
        if f["category"] in TYPO:
            totals["name_typo"] += 1
            m["name_typo_top5"] += bool(expected.intersection(ordered[:5]))
        if f["suite"] == "A" and f["category"].startswith("exact_"):
            for field in ("current", "former"):
                ids = {n for n, fields in f["expected_fields"].items() if field in fields}
                totals[f"exact_{field}_ids"] += len(ids)
                m[f"exact_{field}_received"] += sum(
                    hit.number in ids and any(ev.field == field and ev.mode == "exact" for ev in hit.evidence)
                    for hit in actual.hits)
        if expected:
            for k in KS:
                top = set(ordered[:k])
                m[f"hit_at_{k}"] += bool(expected & top)
                m[f"recall_sum_at_{k}"] += len(expected & top) / len(expected)
                m[f"precision_matches_at_{k}"] += len((expected | acceptable) & top)
                totals[f"precision_slots_at_{k}"] += len(top)
            if len(expected) == 1:
                totals["single_intent_cases"] += 1
                m["reciprocal_rank_sum"] += 1 / ranks[next(iter(expected))] if not missing else 0
        record_examples = []
        if missing:
            record_examples.append("retrieval_missing")
        if late:
            record_examples.append("ranking_late")
        if not expected and ordered:
            record_examples.append("unexpected_result")
        if f["ambiguity"] == "multiple_supported" and missing:
            record_examples.append("ambiguous_incomplete")
        if f["filters"] and missing:
            record_examples.append("filtered_missing")
        if f["expected_state"] is not None and f["expected_state"] != actual.state:
            record_examples.append("state_mismatch")
        for hit in actual.hits:
            record = engine.records[hit.number]
            ineligible = any(getattr(record, key) != value for key, value in f["filters"].items())
            m["filter_inclusion"] += ineligible
            if ineligible:
                record_examples.append("filter_inclusion")
            expected_fields = set(f["expected_fields"].get(hit.number, ()))
            returned_fields = {evidence_type(evidence) for evidence in hit.evidence}
            totals["returned_expected_reason_opportunities"] += len(expected_fields)
            m["returned_expected_reason_hits"] += len(expected_fields & returned_fields)
            for evidence in hit.evidence:
                if audit:
                    totals["audited_evidence"] += 1
                    if not evidence_supported(record, evidence, f["query"], engine.config, engine.token_counts):
                        m["unsupported_evidence"] += 1
                        m["unsupported_exact"] += evidence.mode in ("exact", "exact_number")
                        record_examples.append("unsupported_evidence")
                if evidence.field == "number" and evidence.mode != "exact_number":
                    totals["number_nonexact_evidence"] += 1
                    m["incorrect_number_suggestions"] += hit.number not in expected | acceptable
                    m["overconfident_number_suggestions"] += evidence.mode not in ("number_prefix", "approximate_number")
                if evidence.mode == "exact_number" and f["query"].strip().upper() != hit.number:
                    totals["number_nonexact_evidence"] += 1
                    m["overconfident_number_suggestions"] += 1
                    record_examples.append("overconfident_number_suggestion")
        for kind in set(record_examples):
            if len(examples[kind]) < 5:
                examples[kind].append(brief(f, actual))
    summary = {
        "queries": totals["queries"],
        "exact_number_top1": fraction(m["number_top1"], totals["exact_number"]),
        "exact_current_coverage": fraction(m["exact_current_received"], totals["exact_current_ids"]),
        "exact_former_coverage": fraction(m["exact_former_received"], totals["exact_former_ids"]),
        "name_typo_hit_at_5": fraction(m["name_typo_top5"], totals["name_typo"]),
        "retrieval_failure": fraction(m["retrieval_missing"], totals["expected_ids"]),
        "ranking_failure": fraction(m["ranking_late"], totals["ranked_retrieved_ids"]),
        "complete_positive_queries": fraction(sum(c["complete"] for c in categories.values()),
                                               totals["positive_queries"]),
        "identity_ambiguity": fraction(totals["ambiguous_queries"], totals["queries"]),
        "ambiguous_complete_coverage": fraction(m["ambiguous_complete"], totals["ambiguous_queries"]),
        "negative_false_positives": fraction(m["negative_positive"], totals["negative_queries"]),
        "filter_inclusions": fraction(m["filter_inclusion"], totals["filtered_returned_ids"]),
        "filter_exclusions": fraction(m["filtered_missing"], totals["filtered_expected_ids"]),
        "misleading_explanations": fraction(m["unsupported_evidence"], totals["audited_evidence"]),
        "overconfident_identifier_suggestions": fraction(m["overconfident_number_suggestions"],
                                                          totals["number_nonexact_evidence"]),
        "incorrect_identifier_suggestions": fraction(m["incorrect_number_suggestions"],
                                                      totals["number_nonexact_evidence"]),
        "unsupported_exact_explanations": m["unsupported_exact"],
        "duplicate_results": m["duplicate_results"],
        "state_mismatch": fraction(m["state_mismatch"], totals["state_cases"]),
        "mean_candidates": round(m["candidate_count"] / totals["queries"], 4) if totals["queries"] else None,
        "mrr_single_intent": fraction(m["reciprocal_rank_sum"], totals["single_intent_cases"]),
        "expected_field_evidence": fraction(m["returned_expected_reason_hits"],
                                              totals["returned_expected_reason_opportunities"]),
        "categories": {key: dict(value) for key, value in sorted(categories.items())},
        "examples": dict(examples),
    }
    for k in KS:
        summary[f"hit_at_{k}"] = fraction(m[f"hit_at_{k}"], totals["positive_queries"])
        summary[f"recall_at_{k}"] = fraction(m[f"recall_sum_at_{k}"], totals["positive_queries"])
        summary[f"precision_at_{k}"] = fraction(m[f"precision_matches_at_{k}"], totals[f"precision_slots_at_{k}"])
    return summary, outcomes


def identifier_summary(rows, outcomes):
    exact = [f for f in rows if f["category"] == "exact_number"]
    repairs = [f for f in rows if f["category"].startswith("id_") and f["category"] != "id_partial"]
    partial = [f for f in rows if f["category"] == "id_partial"]
    malformed = [f for f in rows if f["category"] in {"malformed_number", "incorrect_number",
                                                      "ambiguous_number_prefix", "short_number"}]
    negative = malformed + [f for f in rows if f["category"] in {"unrelated_company", "nonsense"}]
    num_only = lambda f: tuple(hit for hit in outcomes[f["id"]].hits
                                if any(ev.field == "number" for ev in hit.evidence))
    suggestions = [(f, hit) for f in rows for hit in num_only(f)
                   if any(ev.mode in ("number_prefix", "approximate_number") for ev in hit.evidence)]
    return {
        "exact_top1": fraction(sum([h.number for h in num_only(f)[:1]] == f["expected"] for f in exact),
                               len(exact)),
        "repair_recovery": fraction(sum(bool(set(f["expected"]) & {h.number for h in num_only(f)})
                                        for f in repairs), len(repairs)),
        "partial_recovery": fraction(sum(bool(set(f["expected"]) & {h.number for h in num_only(f)})
                                          for f in partial), len(partial)),
        "incorrect_suggestions": fraction(sum(h.number not in f["expected"] for f, h in suggestions),
                                           len(suggestions)),
        "ambiguous_suggestion_states": fraction(sum(outcomes[f["id"]].state == "ambiguous_identifier"
                                                    for f in rows if f in repairs or f in partial or f in malformed),
                                                len(repairs) + len(partial) + len(malformed)),
        "negative_number_false_positives": fraction(sum(bool(num_only(f)) for f in negative), len(negative)),
        "malformed_candidates": {f["query"]: len(num_only(f)) for f in malformed},
        "unsupported_exact": sum(ev.mode == "exact_number" and f["query"].strip().upper() != h.number
                                 for f in rows for h in num_only(f) for ev in h.evidence),
    }
