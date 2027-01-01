"""Offline release inspection; no browsers, credentials, or external requests."""
import base64
import csv
import gzip
import hashlib
import json
import re
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'reports/final'
DIST = ROOT / 'dist'


def digest(b):
    return hashlib.sha256(b).hexdigest()


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.meta = [], {}

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ('link', 'script'):
            v = a.get('href', a.get('src'))
            if v and not v.startswith('data:'):
                self.links.append(v)
        if tag == 'meta' and 'name' in a:
            self.meta[a['name']] = a.get('content')
        assert not any(k.startswith('on') for k in a), 'Inline handler'


def analyze(files):
    return {n: {'bytes': len(b), 'gzip_bytes': len(gzip.compress(b, mtime=0)),
                'sha256': digest(b)} for n, b in sorted(files.items())}


def luminance(h):
    channels = [int(h[i:i+2], 16)/255 for i in (0,2,4)]
    linear = [c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in channels]
    return sum(x*y for x,y in zip(linear,(.2126,.7152,.0722)))


def main():
    source = ROOT / 'experiments/input/companies.csv'
    baseline = json.loads((OUT / 'baseline-integrity.json').read_text(encoding='utf-8'))
    with ZipFile(ROOT / 'FileSure_Phase6_Static.zip') as z:
        old = {n: z.read(n) for n in z.namelist() if not n.endswith('/')}
    files = {p.relative_to(DIST).as_posix(): p.read_bytes() for p in DIST.rglob('*') if p.is_file()}
    asset = next(n.split('/')[0] for n in files if n.endswith('/companies.json'))
    get = lambda n: files[f'{asset}/{n}']
    allowed = {'index.html', '404.html', '_headers'} | {
        f'{asset}/{n}' for n in ('companies.json','data.js','search.js','main.js','view.js',
                                 'styles.css','inter-latin.woff2','inter-license.txt')}
    assert set(files) == allowed, 'Unexpected deployment path'
    assert re.fullmatch(r'assets-[0-9a-f]{16}', asset)
    rows = json.loads(get('companies.json'))
    with source.open(encoding='utf-8', newline='') as f:
        original = list(csv.DictReader(f))
    assert sorted(original, key=lambda r:r['company_number']) == rows
    assert len(rows) == len({r['company_number'] for r in rows}) == 600
    assert digest(source.read_bytes()) == 'fad7d590ec092e0fd3c67a2cd499b39f7e7a84906cfc5357fde6277b1a572e09'
    for name in ('index.html','404.html'):
        page = References()
        page.feed(files[name].decode('utf-8'))
        for url in page.links:
            assert url.lstrip('./') in files, (name,url)
        if name == 'index.html':
            assert page.meta['data-integrity'] == 'sha256-' + base64.b64encode(hashlib.sha256(get('companies.json')).digest()).decode()
    old_asset = next(n.split('/')[0] for n in old if n.endswith('/companies.json'))
    assert old[f'{old_asset}/companies.json'] == get('companies.json')
    assert old[f'{old_asset}/search.js'] == get('search.js')
    assert old[f'{old_asset}/main.js'] == get('main.js')
    assert get('inter-latin.woff2')[:4] == b'wOF2'
    assert b'SIL OPEN FONT LICENSE' in get('inter-license.txt')
    assert b'font-display: swap' in get('styles.css')
    for js in ('data.js','search.js','main.js','view.js'):
        text = get(js).decode('utf-8')
        assert not re.search(r'\b(?:innerHTML|outerHTML|insertAdjacentHTML|eval|document\.write)\b', text), js
        assert not re.search(r'https?://(?!www\.w3\.org/)', text), js
    headers = files['_headers'].decode()
    for val in ["default-src 'none'", "frame-ancestors 'none'", "object-src 'none'",
                'nosniff', 'no-referrer', 'max-age=31536000', 'immutable', 'no-store', 'DENY', 'Permissions-Policy']:
        assert val in headers, val
    assert "unsafe-inline" not in headers and 'unsafe-eval' not in headers
    secrets = re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[a-zA-Z0-9]{30,}|AKIA[A-Z0-9]{16}|sk-[a-zA-Z0-9]{30,}')
    for n,b in files.items():
        if not n.endswith('.woff2'):
            assert not secrets.search(b), n
    pkg = json.loads((ROOT / 'package.json').read_text())
    lock = json.loads((ROOT / 'package-lock.json').read_text())
    assert not pkg.get('dependencies')
    assert all(p.get('dev') for n,p in lock['packages'].items() if n)
    changed, unchanged = [], []
    for n,h in baseline['source_hashes'].items():
        p = ROOT / n
        (unchanged if p.is_file() and digest(p.read_bytes()) == h else changed).append(n)
    assert not any(n.startswith(('experiments/input/', 'experiments/fixtures/', 'evidence/', 'verification/')) for n in changed)
    assert digest((ROOT / 'FileSure_Phase6_Static.zip').read_bytes()) == baseline['static_sha256']
    names = Counter(r['name'] for r in rows)
    def totals(manifest, names):
        return {key: sum(manifest[n][key] for n in names) for key in ('bytes','gzip_bytes')}
    old_m, new_m = analyze(old), analyze(files)
    # Static palette spot checks, separate from browser-composited axe results.
    pairs = [('ink/canvas','17243a','f5f7fa',4.5), ('muted/canvas','556378','f5f7fa',4.5),
             ('muted/white','556378','ffffff',4.5), ('button','ffffff','2154bd',4.5),
             ('placeholder','536987','ffffff',4.5), ('active','165e40','e4f4eb',4.5),
             ('liquidation','834600','fff2df',4.5), ('strike off','943636','fce8e8',4.5),
             ('focus/white','1b58de','ffffff',3), ('control border','8492a5','ffffff',3),
             ('tentative/white','8c5000','ffffff',4.5), ('reason/white','2959ac','ffffff',4.5)]
    palette = []
    for name,fg,bg,minimum in pairs:
        lo,hi = sorted((luminance(fg),luminance(bg)))
        ratio = (hi+.05)/(lo+.05)
        assert ratio>=minimum, (name,ratio)
        palette.append({'pair':name,'foreground':'#'+fg,'background':'#'+bg,'minimum':minimum,'ratio':round(ratio,3)})
    def initial(m):
        return [n for n in m if n == 'index.html' or n.endswith(('.json','.css','.js','.svg','.woff2'))]
    report = {'checks': {'data_exact': True, 'frozen_labels_and_evidence_unchanged': True,
        'ranking_and_controller_byte_identical': True, 'initial_resource_references_valid': True,
        'sri_valid': True, 'font_local_and_licensed': True, 'no_runtime_dependencies': True,
        'no_banned_dom_sinks_or_secret_patterns': True, 'headers_config_static_review': True,
        'rollback_zip_unchanged': True, 'strict_deployment_whitelist': True},
        'dataset': {'records': len(rows), 'fields': sum(len(r) for r in rows), 'former_names': sum(bool(r['old_name']) for r in rows),
                    'same_name_records': sum(n for n in names.values() if n > 1), 'source_sha256': digest(source.read_bytes())},
        'asset': asset, 'phase6': old_m, 'candidate': new_m,
        'initial_payload_phase6': totals(old_m, initial(old_m)), 'initial_payload_candidate': totals(new_m, initial(new_m)),
        'total_phase6': totals(old_m, old_m), 'total_candidate': totals(new_m,new_m),
        'source_changed': changed, 'source_unchanged': len(unchanged), 'palette_spot_checks':palette,
        'note': 'Gzip is an offline estimate; cache headers, compression and real 404 delivery must be checked on Pages. Secret scan is heuristic.'}
    (OUT / 'static-audit.json').write_text(json.dumps(report, indent=2)+'\n', encoding='utf-8')
    print(json.dumps({k:report[k] for k in ('checks','dataset','initial_payload_phase6','initial_payload_candidate','source_changed')}, indent=2))


if __name__ == '__main__':
    main()
