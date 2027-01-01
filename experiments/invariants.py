"""Programmatic checks derived from the approved decision register."""

import random
from dataclasses import replace

from corpus import name_groups
from evaluate import brief
from search import Engine, GUIDANCE_TERMS, normalize


def exact_evidence(outcome):
    return {hit.number: (rank, tuple(ev for ev in hit.evidence
                                     if ev.mode in ("exact_number", "exact")))
            for rank, hit in enumerate(outcome.hits, 1)
            if any(ev.mode in ("exact_number", "exact") for ev in hit.evidence)}


def invariant_checks(records, config, rows, outcomes):
    stats = {f"INV-{i:02d}": {"executed": 0, "violations": 0, "counterexamples": []}
             for i in range(1, 7)}

    def check(key, ok, details):
        stat = stats[key]
        stat["executed"] += 1
        if not ok:
            stat["violations"] += 1
            if len(stat["counterexamples"]) < 3:
                stat["counterexamples"].append(details)

    engine = Engine(records, config)
    no_fuzzy = Engine(records, replace(config, fuzzy=False))
    additive = Engine(records, replace(config, fuzzy=True, fuzzy_fallback=False))
    competitors = 0
    for f in rows:
        got = outcomes[f["id"]]
        if f["suite"] == "A":
            base = no_fuzzy.search(f["query"], f["filters"])
            before, after = exact_evidence(base), exact_evidence(got)
            check("INV-01", set(after) >= set(before) and all(after[n] == item for n, item in before.items()),
                  {"id": f["id"], "expected": f["expected"], "before": before, "after": after})
            with_weaker = additive.search(f["query"], f["filters"])
            exact = exact_evidence(with_weaker)
            approximate_ranks = [i for i, hit in enumerate(with_weaker.hits, 1)
                                 if hit.number not in exact and any(ev.mode.startswith("approximate")
                                                                    for ev in hit.evidence)]
            if exact and approximate_ranks:
                competitors += 1
            check("INV-06", set(exact) >= set(before)
                  and (not approximate_ranks or max((r for r, _ in exact.values()), default=0)
                       < min(approximate_ranks)),
                  {"id": f["id"], "exact": exact, "approximate_ranks": approximate_ranks})
        if f["filters"]:
            unfiltered = engine.search(f["query"])
            expected = tuple(hit for hit in unfiltered.hits
                             if all(getattr(engine.records[hit.number], k) == v for k, v in f["filters"].items()))
            check("INV-03", got.hits == expected, {"fixture": brief(f, got),
                  "expected_order": [h.number for h in expected]})
        if "current_former_collision" in f["tags"] and f["category"] == "exact_name":
            exact = exact_evidence(got)
            check("INV-05", all(set(fields) <= {ev.field for ev in exact[n][1]}
                                for n, fields in f["expected_fields"].items() if n in exact)
                  and all(n in exact for n in f["expected"])
                  and len({h.number for h in got.hits}) == len(got.hits), brief(f, got))
    stats["INV-06"]["exact_with_approximate_competitor"] = competitors

    permutations = [list(reversed(records)), list(records), list(records)]
    for seed, reordered in zip((741, 1907), permutations[1:]):
        random.Random(seed).shuffle(reordered)
    for i, reordered in enumerate(permutations):
        engine_in_new_order = Engine(reordered, config)
        for f in rows:
            check("INV-02", outcomes[f["id"]] == engine_in_new_order.search(f["query"], f["filters"]),
                  {"id": f["id"], "permutation": ("reverse", "seed 741", "seed 1907")[i]})

    normalized_groups = name_groups(records, lambda text: normalize(text, config))
    for name, members in sorted(normalized_groups.items()):
        expected_ids = {n for n, _, _ in members}
        if len(expected_ids) < 2:
            continue
        got = engine.search(name)
        numbers = [h.number for h in got.hits]
        check("INV-04", expected_ids <= set(numbers) and len(numbers) == len(set(numbers)),
              {"query": name, "expected": sorted(expected_ids), "actual": numbers})

    # Real rows sharing a distinctive word exercise same-record evidence aggregation.
    same_record_checks = 0
    for company in records:
        current = set(company.current.casefold().split())
        former = set(company.former.casefold().split())
        words = sorted(word for word in (current & former) - GUIDANCE_TERMS
                       if word.isalpha() and len(word) >= 4)
        if words:
            got = engine.search(words[0])
            own = [hit for hit in got.hits if hit.number == company.number]
            check("INV-05", len(own) == 1 and {ev.field for ev in own[0].evidence} >= {"current", "former"},
                  {"query": words[0], "company_number": company.number,
                   "actual": [hit._asdict() for hit in own]})
            same_record_checks += 1
    stats["INV-05"]["same_record_multi_field_checks"] = same_record_checks
    return stats
