"""Produce verified premium candidate ZIP and separate private handover bundles."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import json
root=Path(__file__).resolve().parents[1]
out=root/"reports/premium"
audit=json.loads((out/"static-audit.json").read_text(encoding="utf-8"))
def digest(b):return sha256(b).hexdigest()
def read(name):
    p=root/name
    assert p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(root)
    return p.read_bytes()
def package(name,members):
    dest=root/name
    with ZipFile(dest,"w",compression=ZIP_DEFLATED,compresslevel=9) as z:
        for n,b in sorted(members.items()):
            assert not n.startswith("/") and "\\" not in n and ".." not in n.split("/")
            i=ZipInfo(n,(2026,12,31,0,0,0));i.compress_type=ZIP_DEFLATED;i.external_attr=0o100644<<16
            z.writestr(i,b,compresslevel=9)
    with ZipFile(dest) as z:
        assert z.testzip() is None and len(z.namelist())==len(members)
        assert all(z.read(n)==members[n] for n in z.namelist())
    return {"name":name,"bytes":dest.stat().st_size,"entries":len(members),"sha256":digest(dest.read_bytes()),"members":{n:digest(b) for n,b in sorted(members.items())}}
static={n:read("dist/"+n) for n in audit["all_asset_hashes"]}
assert {n:digest(b) for n,b in static.items()}==audit["all_asset_hashes"]
assert {p.relative_to(root/"dist").as_posix() for p in (root/"dist").rglob("*") if p.is_file()}==set(static)
with ZipFile(root/"FileSure_Final_Project.zip") as z:
    names={n for n in z.namelist() if not n.startswith("dist/") and not n.endswith("/") and n not in {"web/inter-latin.woff2","web/inter-license.txt"}}
names |= {"docs/19-premium-redesign.md","tests/premium-fonts.mjs","tests/premium-font-raster.py","tests/premium-visual.mjs","tests/premium-core.mjs","tools/premium-audit.py","tools/local-browser-only.cjs","tools/package-premium.py","FileSure_Final_Static.zip"}
names |= {"web/"+Path(n).name for n in static if n.endswith((".woff2","license.txt"))}
reports={p.relative_to(root).as_posix() for p in out.rglob("*") if p.is_file() and p.name!="package-manifest.json"}
project={n:read(n) for n in names|reports}
project.update({"dist/"+n:b for n,b in static.items()})
evidence={n:read(n) for n in reports|{"docs/19-premium-redesign.md"}}
r={"candidate":audit["candidate_asset"],"status":"LOCAL - FINAL BROWSER RELEASE GATE BLOCKED; not deployed","static":package("FileSure_Premium_Static.zip",static),"private_project":package("FileSure_Premium_Project.zip",project),"private_evidence":package("FileSure_Premium_Evidence.zip",evidence)}
(out/"package-manifest.json").write_text(json.dumps(r,indent=2)+"\n",encoding="utf8")
print(json.dumps({k:{f:v[f] for f in ("name","bytes","entries","sha256")} for k,v in r.items() if isinstance(v,dict)},indent=2))
