"""Check the premium release without launching any browser or making any network requests."""
from pathlib import Path
from hashlib import sha256
from collections import Counter
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from html.parser import HTMLParser
import base64, csv, gzip, json, re
from build import build

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"reports/typography-final"
DIST=ROOT/"dist"
def sha(b):return sha256(b).hexdigest()
def collect(root):return {p.relative_to(root).as_posix():p.read_bytes() for p in root.rglob("*") if p.is_file()}
def summary(files,names):return {"raw_bytes":sum(len(files[n]) for n in names),"gzip_bytes":sum(len(gzip.compress(files[n],mtime=0)) for n in names)}
class Parse(HTMLParser):
    def __init__(self):super().__init__();self.refs=[];self.integrity=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ("link","script"):
            ref=a.get("href",a.get("src",""))
            if ref and not ref.startswith("data:"):self.refs.append(ref)
        if tag=="meta" and a.get("name")=="data-integrity":self.integrity=a["content"]
        assert not any(k.startswith("on") for k in a)
def luminance(h):
    c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    c=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
    return sum(x*y for x,y in zip(c,(.2126,.7152,.0722)))

with ZipFile(ROOT/"FileSure_Final_Static.zip") as z:
    before={n:z.read(n) for n in z.namelist() if not n.endswith("/")}
after=collect(DIST)
old_asset=next(n.split("/")[0] for n in before if n.endswith("/companies.json"))
asset=next(n.split("/")[0] for n in after if n.endswith("/companies.json"))
fonts=[*[f"plus-jakarta-sans-{w}.woff2" for w in (400,500,600,700,800)],"ibm-plex-mono-500.woff2","ibm-plex-mono-600.woff2"]
allowed={"index.html","404.html","_headers"}|{asset+"/"+n for n in ["main.js","data.js","search.js","view.js","styles.css","companies.json",*fonts,"plus-jakarta-sans-license.txt","ibm-plex-mono-license.txt"]}
assert set(after)==allowed
for n in ("companies.json","data.js","search.js","main.js"):assert before[old_asset+"/"+n]==after[asset+"/"+n],n
rows=json.loads(after[asset+"/companies.json"])
with (ROOT/"experiments/input/companies.csv").open(encoding="utf8",newline="") as f:original=list(csv.DictReader(f))
assert sorted(original,key=lambda r:r["company_number"])==rows and len(rows)==600
assert len({r["company_number"] for r in rows})==600
assert sum(bool(r["old_name"]) for r in rows)==90
assert sha((ROOT/"experiments/input/companies.csv").read_bytes())=="fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09"
for n in ("index.html","404.html"):
    page=Parse();page.feed(after[n].decode("utf8"))
    for ref in page.refs:assert ref.lstrip("./") in after,ref
    if n=="index.html":assert page.integrity=="sha256-"+base64.b64encode(bytes.fromhex(sha(after[asset+"/companies.json"]))).decode()
css=after[asset+"/styles.css"].decode("utf8")
assert "font-synthesis:none" in css and "Inter" not in css
for w in (400,500,600,700,800):assert re.search(r'@font-face\{font-family:"Plus Jakarta Sans";src:url\("\./plus-jakarta-sans-'+str(w)+r'\.woff2"\).*?font-weight:'+str(w)+r';font-style:normal;font-display:swap',css)
for n in fonts:assert after[asset+"/"+n][:4]==b"wOF2"
for n in ("plus-jakarta-sans-license.txt","ibm-plex-mono-license.txt"):assert b"SIL OPEN FONT LICENSE" in after[asset+"/"+n]
assert "unsafe-inline" not in after["_headers"].decode() and "unsafe-eval" not in after["_headers"].decode()
assert before["_headers"]==after["_headers"]
assert not re.search(r"\b(innerHTML|outerHTML|insertAdjacentHTML|eval|document\.write)\b", after[asset+"/view.js"].decode())
pairs=[("hero headline","ffffff","102a49",4.5),("hero subtitle","edf3fc","102a49",4.5),("ink/canvas","0c203b","f3f6fa",4.5),("muted/canvas","455a73","f3f6fa",4.5),("muted/white","455a73","ffffff",4.5),("placeholder","465a73","ffffff",4.5),("button","ffffff","2254c5",4.5),("reason","17439a","ffffff",4.5),("identifier","102b4e","e7eef6",4.5),("active","125b41","e1f3e9",4.5),("liquidation","854500","fff0d9",4.5),("strike off","913234","fbe6e7",4.5),("control","7588a0","ffffff",3),("focus","2364e7","ffffff",3)]
contrasts=[]
for name,fg,bg,minimum in pairs:
    lo,hi=sorted((luminance(fg),luminance(bg)))
    ratio=(hi+.05)/(lo+.05)
    assert ratio>=minimum,(name,ratio,minimum)
    contrasts.append(dict(pair=name,foreground=fg,background=bg,ratio=round(ratio,2),minimum=minimum))
old_initial=[n for n in before if n=="index.html" or n.endswith((".js",".css",".json",".woff2"))]
current_initial=[n for n in after if n=="index.html" or n.endswith((".js",".css",".json")) or n.rsplit("/",1)[-1] in {"plus-jakarta-sans-500.woff2","plus-jakarta-sans-700.woff2","plus-jakarta-sans-800.woff2","ibm-plex-mono-600.woff2","plus-jakarta-sans-600.woff2"}]
with TemporaryDirectory(dir=ROOT/"test-results") as temp:
    target=Path(temp)/"site";build(target);assert collect(target)==after
    build(target);assert collect(target)==after
r={"before_asset":old_asset,"candidate_asset":asset,"checks":{"exact_source_values":True,"same_search_controller_loader_dataset":True,"font_faces_and_swap":True,"strict_allowlist":True,"csp_and_safe_dom":True,"two_rebuilds_byte_identical":True},
   "rows":len(rows),"fields":sum(len(r) for r in rows),"former_names":90,"source_sha256":sha((ROOT/"experiments/input/companies.csv").read_bytes()),
   "initial_payload_before":summary(before,old_initial),"initial_payload_candidate_estimate":summary(after,current_initial),
   "all_seven_fonts":summary(after,[asset+"/"+n for n in fonts]),"initial_fonts_estimate":summary(after,[n for n in current_initial if n.endswith(".woff2")]),
   "css_before":summary(before,[old_asset+"/styles.css"]),"css_candidate":summary(after,[asset+"/styles.css"]),
   "full_package":summary(after,after),"all_asset_hashes":{n:sha(b) for n,b in sorted(after.items())},"contrast":contrasts,
   "note":"Initial estimate counts visible homepage weights, not measured browser transfer; true loading and vitals require final browser verification. Gzip offline only."}
(OUT/"static-audit.json").write_text(json.dumps(r,indent=2)+"\n",encoding="utf8")
print(json.dumps({k:v for k,v in r.items() if k!="all_asset_hashes" and k!="contrast"},indent=2))
