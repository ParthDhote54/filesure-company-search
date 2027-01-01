"""Validate the approved snapshot and package a self-contained static site."""
import base64
import csv
from datetime import date
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "experiments/input/companies.csv"
MANIFEST = ROOT / "experiments/fixtures/manifest-v1.json"
WEB = ROOT / "web"
DIST = ROOT / "dist"
FIELDS = ["company_number", "name", "old_name", "state", "incorporated", "status", "paid_up_capital_inr"]
STATES = {"Delhi", "Gujarat", "Karnataka", "Kerala", "Maharashtra", "Rajasthan",
          "Tamil Nadu", "Telangana", "Uttar Pradesh", "West Bengal"}
STATUSES = {"Active", "Amalgamated", "Strike Off", "Under Liquidation"}
FIELD_DIGEST = "e61adeb5f7425d1526cde423611292fe25695992d6b63d5754caea5d917337fb"
ASSETS = ("main.js", "data.js", "search.js", "view.js", "styles.css", "plus-jakarta-sans-400.woff2", "plus-jakarta-sans-500.woff2", "plus-jakarta-sans-600.woff2", "plus-jakarta-sans-700.woff2", "plus-jakarta-sans-800.woff2", "plus-jakarta-sans-license.txt", "ibm-plex-mono-500.woff2", "ibm-plex-mono-600.woff2", "ibm-plex-mono-license.txt")
ROOT_FILES = ("index.html", "404.html", "_headers")
LEGACY_ASSETS = {"plus-jakarta-sans-variable.ttf", "skyline.svg", "inter-latin.woff2", "inter-license.txt", "manrope-latin.woff2", "manrope-400.woff2", "manrope-500.woff2", "manrope-600.woff2", "manrope-700.woff2", "manrope-800.woff2", "manrope-license.txt"}


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def validated_rows(source):
    reader = csv.reader(StringIO(source.decode("utf-8"), newline=""), strict=True)
    if next(reader, None) != FIELDS:
        raise ValueError("Unexpected CSV header")
    rows, numbers = [], set()
    for row in reader:
        line = reader.line_num
        if len(row) != len(FIELDS):
            raise ValueError(f"Row {line}: expected seven columns")
        number, name, former, state, incorporated, status, capital = row
        if not re.fullmatch(r"[A-Z][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}", number):
            raise ValueError(f"Row {line}: invalid company number")
        if number in numbers:
            raise ValueError(f"Row {line}: duplicate company number")
        numbers.add(number)
        if not name.strip() or (former and not former.strip()):
            raise ValueError(f"Row {line}: invalid company name")
        if state not in STATES or status not in STATUSES:
            raise ValueError(f"Row {line}: unknown state or status")
        try:
            if date.fromisoformat(incorporated).isoformat() != incorporated:
                raise ValueError
        except ValueError as exc:
            raise ValueError(f"Row {line}: invalid incorporation date") from exc
        if not re.fullmatch(r"[0-9]+", capital):
            raise ValueError(f"Row {line}: invalid paid-up capital")
        rows.append(row)
    if len(rows) != 600:
        raise ValueError(f"Expected 600 records, found {len(rows)}")
    rows.sort(key=lambda row: row[0])
    if sha256(compact([FIELDS, *rows])).hexdigest() != FIELD_DIGEST:
        raise ValueError("Record values differ from the approved source")
    return [dict(zip(FIELDS, row, strict=True)) for row in rows]


def dataset():
    source = SOURCE.read_bytes()
    rows = validated_rows(source)
    manifest = json.loads(MANIFEST.read_bytes())
    if sha256(source).hexdigest() != manifest["corpus_snapshot_sha256"]:
        raise ValueError("Source bytes changed. Review the snapshot before building.")
    return compact(rows)


def build(output=DIST):
    data = dataset()
    assets = {name: (WEB / name).read_bytes() for name in ASSETS}
    assets["companies.json"] = data
    templates = {name: (WEB / name).read_bytes() for name in ROOT_FILES}
    template = templates["index.html"]
    hashes = {name: sha256(body).hexdigest() for name, body in assets.items()}
    version = sha256(template + compact(hashes) + compact({n: sha256(b).hexdigest() for n,b in templates.items()})).hexdigest()[:16]
    directory = f"assets-{version}"
    integrity = b"sha256-" + base64.b64encode(sha256(data).digest())
    pages = {name: body.replace(b"./assets/", f"./{directory}/".encode()).replace(b"/assets/", f"/{directory}/".encode()).replace(b"__DATA_SRI__", integrity) for name,body in templates.items()}

    # Refuse foreign output. Only retire known files from prior generated versions.
    if output.is_symlink() or output.is_junction():
        raise ValueError("Output must be a regular directory")
    output.mkdir(exist_ok=True)
    old = []
    for path in output.iterdir():
        if path.is_symlink() or path.is_junction():
            raise ValueError("Unexpected link in output")
        if path.name in ROOT_FILES and path.is_file():
            continue
        if not re.fullmatch(r"assets-[0-9a-f]{16}", path.name) or not path.is_dir():
            raise ValueError(f"Unexpected file in output: {path.name}")
        if any(p.name not in (assets.keys() | LEGACY_ASSETS) or not p.is_file() or p.is_symlink() or p.is_junction() for p in path.iterdir()):
            raise ValueError("Unexpected asset in output")
        if path.name != directory:
            old.append(path)

    # Stage all files first. A failed validation never replaces the last working page.
    with TemporaryDirectory(dir=output.parent, prefix=".build-") as tmp:
        staging = Path(tmp)
        for name, body in assets.items():
            (staging / name).write_bytes(body)
        for name, body in pages.items():
            (staging / name).write_bytes(body)
        (output / directory).mkdir(exist_ok=True)
        for name in assets:
            (staging / name).replace(output / directory / name)
        for name in ROOT_FILES[1:]:
            (staging / name).replace(output / name)
        (staging / "index.html").replace(output / "index.html")
    for folder in old:
        for entry in folder.iterdir():
            entry.unlink()
        folder.rmdir()
    print(f"{directory} | 600 verified companies | {len(data):,} JSON bytes")


if __name__ == "__main__":
    build()
