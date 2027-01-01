"""Independent development comparison and locked supplementary intent labels."""
import hashlib
import json
from pathlib import Path
from collections import Counter
import re

from evaluate import independent_name_distance

LABELS = Path(__file__).with_name("supplement-v1.json")
LOCK = "b1b1aa58bac148871dbf030a83e1c93d57fea561fb9077ca2a8a320529b25649"
IGNORE = {"pvt", "ltd", "private", "limited", "india"}


def labels():
    if hashlib.sha256(LABELS.read_bytes()).hexdigest() != LOCK:
        raise ValueError("Supplement changed. Retain v1 labels and version any revisions.")
    return json.loads(LABELS.read_bytes())


def words(text):
    return re.findall("[a-z]+", text.lower())


def eligible(row, case):
    return all(getattr(row, key) == value for key, value in case.get("filters", {}).items())


def membership(rows, case, phrase):
    required = set(words(phrase))
    return sorted(row.number for row in rows if eligible(row, case)
                  and any(required <= set(words(name)) for name in (row.current, row.former)))


def development(rows):
    """Only the known development misses enter policy selection. No JS imports."""
    cases = labels()["development"]
    phrases = [(row, set(words(name)) - IGNORE) for row in rows
               for name in (row.current, row.former) if name]
    report = {}
    for policy in labels()["policies"]:
        result = {"solved": [], "unsafe": [], "offers": {}}
        for i, case in enumerate(cases, 1):
            pair = words(case["query"])
            options = set()
            if policy == "no retry":
                continue
            for row, terms in phrases:
                for pos in (0, 1):
                    damaged = pair[pos]
                    if len(damaged) < 4 or pair[1 - pos] not in terms:
                        continue
                    for word in terms - {pair[1 - pos]}:
                        substitution = len(damaged) == len(word) and sorted(damaged) != sorted(word)
                        if substitution and policy.endswith("without substitutions"):
                            continue
                        if independent_name_distance(damaged, word) == 1:
                            fixed = pair.copy()
                            fixed[pos] = word
                            options.add(" ".join(fixed))
            if len(options) == 1:
                phrase = options.pop()
                if membership(rows, case, phrase):
                    result["offers"][str(i)] = phrase
                    key = "solved" if phrase == case.get("target", "").lower() else "unsafe"
                    result[key].append(i)
        result["six_original_recoveries"] = sum(i <= 6 for i in result["solved"])
        result["qualified"] = not result["unsafe"] and result["six_original_recoveries"] >= 4
        report[policy] = result
    return report


def measure(rows, tasks, responses):
    """Initial safety is separate from a fresh search for an accepted offer."""
    counts = Counter()
    details = []
    for case, response in zip(tasks, responses, strict=True):
        before, after = response["before"], response["after"]
        offer = before["correction"]
        target = case.get("target")
        kind = case.get("kind", "positive" if target else "collision")
        expected = membership(rows, case, target) if target else []
        actual = sorted(h["number"] for h in after["hits"]) if after else []
        if target and not expected:
            raise ValueError(f"Unsubstantiated target {case}")
        if kind == "none" and membership(rows, case, case["query"]):
            raise ValueError(f"Invalid negative {case}")
        counts[kind] += 1
        counts["tasks"] += 1
        counts["offers"] += bool(offer)
        counts["initial_hits"] += bool(before["hits"])
        counts["abstentions"] += not offer
        counts["expected_memberships"] += len(expected)
        counts["negative_offers"] += kind == "none" and bool(offer)
        counts["guard_offers"] += kind == "guard" and bool(offer)
        counts["collision_offers"] += kind == "collision" and bool(offer)
        counts["ambiguous_targets"] += len(expected) > 1
        counts["unexpected_initial"] += (kind == "direct") != bool(before["hits"])
        counts["unsafe"] += bool(offer) and (offer != target or before["state"] != "no_match"
                                             or bool(before["unfilteredCount"]) or bool(before["hits"]))
        if offer and offer == target:
            counts["correct"] += 1
            counts["expected_when_accepted"] += len(expected)
            counts["recovered"] += len(set(expected) & set(actual))
            counts["missing_after_accept"] += len(set(expected) - set(actual))
            counts["unexpected_after_accept"] += len(set(actual) - set(expected))
            counts["repeated_ids"] += len(actual) - len(set(actual))
            counts["complete_recovery"] += actual == expected
            verdict = "recovered" if actual == expected else "membership_difference"
        elif offer:
            counts["incorrect"] += 1
            verdict = "incorrect"
        elif target:
            counts["missed"] += 1
            verdict = "missed"
        else:
            verdict = "direct" if kind == "direct" else "safe_abstention"
            counts[verdict + "_ok"] += int((kind == "direct") == bool(before["hits"]))
        details.append({"query": case["query"], "filters": case.get("filters", {}), "kind": kind,
                        "target": target, "state": before["state"], "initial_count": len(before["hits"]),
                        "offer": offer, "expected_ids": expected, "accepted_ids": actual, "verdict": verdict})
    for k in ("correct", "incorrect", "missed", "complete_recovery", "safe_abstention_ok", "direct_ok"):
        counts.setdefault(k, 0)
    return {"counts": dict(counts), "cases": details}
