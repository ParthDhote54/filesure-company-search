import random
import unittest
from dataclasses import replace
from pathlib import Path
from tempfile import TemporaryDirectory

from corpus import CORPUS, load, number_distance_one
from evaluate import independent_name_distance, independent_number_edit
from fixtures import build, read_frozen
from search import C, D, Engine, edit_distance, normalize, rank_key


class ExperimentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.records = load()
        cls.engine = Engine(cls.records, D)

    def test_frozen_fixtures_reproduce_before_any_search(self):
        actual, manifest = read_frozen(self.records)
        self.assertEqual(build(self.records), actual)
        self.assertEqual(600, sum(f["category"] == "exact_number" for f in actual))
        self.assertEqual([], manifest["target_company_ids_across_relevance_splits"])
        self.assertGreaterEqual(manifest["counts"]["B/held_back"], 30)
        self.assertEqual(61117, CORPUS.stat().st_size)

    def test_bounded_edit_distance_matches_full_matrix(self):
        rng = random.Random(41)
        for _ in range(250):
            a = "".join(rng.choices("abcd", k=rng.randint(1, 10)))
            b = "".join(rng.choices("abcd", k=rng.randint(1, 10)))
            exact = independent_name_distance(a, b)
            for cutoff in (1, 2):
                with self.subTest(a=a, b=b, cutoff=cutoff):
                    self.assertEqual(min(exact, cutoff + 1), edit_distance(a, b, cutoff))
        self.assertEqual(1, edit_distance("chemicals", "chemcials", 1))

    def test_number_edit_accepts_supported_one_edit_types(self):
        original = "U53131KA2023PTC103014"
        probes = ("U53131KA2023PTC103015", "U53131AK2023PTC103014", "U53131KA2023PTC10301",
                  "U531319KA2023PTC103014", original, "U53131KA2023PTC103099")
        for n, expected in zip(probes, (True, True, True, True, False, False)):
            self.assertEqual(expected, number_distance_one(n, original))
            self.assertEqual(expected, independent_number_edit(n, original))

    def test_number_has_distinct_exact_prefix_and_approximate_evidence(self):
        expected = "U53131KA2023PTC103014"
        for query, mode in ((expected, "exact_number"), (expected[:14], "number_prefix"),
                            (expected[:-1] + "5", "approximate_number")):
            with self.subTest(query=query):
                hits = self.engine.search(query).hits
                self.assertEqual([expected], [hit.number for hit in hits])
                self.assertEqual(mode, hits[0].evidence[0].mode)
        strict = Engine(self.records, replace(D, identifier="strict"))
        self.assertEqual((), strict.search(expected[:-1] + "5").hits)

    def test_normalized_name_does_not_hide_literal_exact_people(self):
        self.assertEqual("girnar infra india limited", normalize("Girnar Infra (India) Ltd.", D))
        query = "Kaveriya Chemicals Private Limited"
        result = self.engine.search(query)
        exact = {(hit.number, ev.field) for hit in result.hits for ev in hit.evidence if ev.mode == "exact"}
        self.assertEqual(4, len(exact))
        self.assertIn(("U58638TG1987PTC139867", "former"), exact)
        self.assertEqual(3, sum(field == "current" for _, field in exact))

    def test_exact_evidence_beats_genuine_approximate_competitors(self):
        cases = (
            ("Aarohan Infra India Private Limited", "U81513WB1996PTC161102"),
            ("Everline Textiles India Private Limited", "U60933GJ1991PTC175213"),
            ("Indrayani Packaging (India) Private Limited", "U80723TN2002PTC165623"),
        )
        raw_fuzzy = Engine(self.records, C)
        for query, approximate_id in cases:
            with self.subTest(query=query):
                hits = raw_fuzzy.search(query).hits
                candidate = next(h for h in hits if h.number == approximate_id)
                exact = hits[0]
                self.assertEqual("exact", exact.evidence[0].mode)
                self.assertEqual("approximate_name", candidate.evidence[0].mode)
                self.assertLess(hits.index(exact), hits.index(candidate))
                self.assertLess(rank_key(exact.evidence[0], D), rank_key(candidate.evidence[0], D))
                self.assertEqual(exact.number, self.engine.search(query).hits[0].number)

    def test_filter_and_empty_states_remain_distinct(self):
        for query, filters, state in (("", {}, "initial"), ("!? ", {}, "invalid"),
                                      ("f", {}, "refine"), ("x" * 260, {}, "too_long"),
                                      ("U53131KA2023PTC103014", {"state": "Delhi"}, "filtered_empty"),
                                      ("Zamora Quantum Fisheries Limited", {}, "no_match")):
            self.assertEqual(state, self.engine.search(query, filters).state)

    def test_bad_dataset_is_a_load_error(self):
        with TemporaryDirectory() as tmp:
            CSV = Path(tmp) / "bad.csv"
            CSV.write_text("company_number,name\nabc,missing columns\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "CSV header"):
                load(CSV)
            with self.assertRaises(FileNotFoundError):
                load(CSV.with_name("missing.csv"))
