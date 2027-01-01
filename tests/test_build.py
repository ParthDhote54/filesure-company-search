import csv
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from tools import build


class SnapshotTest(unittest.TestCase):
    def test_release_equals_original_fields(self):
        with build.SOURCE.open(encoding="utf-8", newline="") as source:
            records = list(csv.DictReader(source))
        published = json.loads(next(build.DIST.glob("assets-*/companies.json")).read_bytes())
        self.assertEqual(len(records), 600)
        self.assertEqual(len({r["company_number"] for r in published}), 600)
        self.assertEqual(sum(bool(r["old_name"]) for r in published), 90)
        self.assertEqual(sorted(records, key=lambda r: r["company_number"]), published)
        self.assertEqual(len({r["name"] for r in published}), 424)

    def test_invalid_source_never_loses_a_row_silently(self):
        original = build.SOURCE.read_bytes()
        rows = list(csv.reader(StringIO(original.decode())))
        for field, value, message in [
            (0, rows[2][0], "duplicate"), (0, "Bad", "company number"),
            (1, " ", "company name"), (2, " ", "company name"),
            (1, "New Name", "Record values"), (3, "N/A", "state"),
            (4, "2025-02-29", "date"), (5, "Unknown", "status"),
            (6, "-1", "capital"), (6, "1.2", "capital")
        ]:
            with self.subTest(field=field, value=value):
                altered = rows[1].copy()
                altered[field] = value
                out = StringIO()
                csv.writer(out).writerows([rows[0], altered, *rows[2:]])
                with self.assertRaisesRegex(ValueError, message):
                    build.validated_rows(out.getvalue().encode())
        for payload in (b"\xff", original[4:], original.splitlines(keepends=True)[0],
                        original + b'"broken', original + b"extra,column\n"):
            with self.subTest(prefix=payload[:8]), self.assertRaises((ValueError, csv.Error)):
                build.validated_rows(payload)

    def test_two_clean_builds_and_an_in_place_rebuild_are_identical(self):
        def fingerprints(root):
            return {p.relative_to(root): sha256(p.read_bytes()).hexdigest()
                    for p in root.rglob("*") if p.is_file()}

        with TemporaryDirectory() as tmp:
            output = Path(tmp) / "site"
            build.build(output)
            self.assertEqual(fingerprints(output), fingerprints(build.DIST))
            build.build(output)
            self.assertEqual(fingerprints(output), fingerprints(build.DIST))
            unexpected = output / "notes.txt"
            unexpected.write_bytes(b"Keep me")
            with self.assertRaisesRegex(ValueError, "Unexpected file"):
                build.build(output)
            self.assertTrue(unexpected.exists())
