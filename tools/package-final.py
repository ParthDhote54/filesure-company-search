"""Make separate deterministic, verified release and PRIVATE handover archives."""
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / 'reports/final'


def sha(b):
    return sha256(b).hexdigest()


def read_inside(name):
    p = ROOT / name
    assert p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(ROOT)
    return p.read_bytes()


def archive(filename, members):
    p = ROOT / filename
    with ZipFile(p, 'w', compression=ZIP_DEFLATED, compresslevel=9) as z:
        for name,body in sorted(members.items()):
            assert '\\' not in name and not name.startswith('/') and '..' not in name.split('/')
            info = ZipInfo(name,(2026,12,31,0,0,0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            z.writestr(info,body,compresslevel=9)
    with ZipFile(p) as z:
        assert z.testzip() is None and len(z.namelist()) == len(members)
        assert all(z.read(n) == members[n] for n in z.namelist())
    return {'filename':filename,'files':len(members),'archive_bytes':p.stat().st_size,
            'sha256':sha(p.read_bytes()), 'members':{n:sha(b) for n,b in sorted(members.items())}}


def main():
    static = json.loads((REPORT/'static-audit.json').read_text(encoding='utf-8'))
    data = {n:read_inside('dist/'+n) for n in static['candidate']}
    assert {p.relative_to(ROOT/'dist').as_posix() for p in (ROOT/'dist').rglob('*') if p.is_file()} == set(data)
    assert all(sha(b)==static['candidate'][n]['sha256'] for n,b in data.items())
    base = json.loads((REPORT/'baseline-integrity.json').read_text(encoding='utf-8'))
    extra = {'docs/17-final-engineering-audit.md','docs/18-final-release.md','docs/FileSure-Facilitator.md',
             'docs/FileSure-Participant.md','docs/FileSure-Phone.md','tools/final-audit.py',
             'tools/package-final.py','tests/final-performance.mjs','web/404.html','web/_headers',
             'web/inter-latin.woff2','web/inter-license.txt','FileSure_Phase6_Static.zip',
             'evidence/phase7a/hosted-assets.json','evidence/phase7a/live-verification.json',
             'evidence/phase7a/path-probes.json','evidence/phase7a/predeployment.json'}
    evidence = {p.relative_to(ROOT).as_posix() for p in REPORT.rglob('*') if p.is_file() and p.name!='package-manifest.json'}
    project_names = set(base['source_hashes']) | extra | evidence
    source = {n:read_inside(n) for n in project_names}
    source.update({'dist/'+n:b for n,b in data.items()})
    report_names = evidence | {n for n in project_names if n.startswith('evidence/phase7a/') or n.startswith('docs/17-') or n.startswith('docs/18-') or n.startswith('docs/FileSure-')}
    reports = {n:read_inside(n) for n in report_names}
    # Never publish the project or evidence archive as a website.
    result={'candidate':static['asset'],'website':archive('FileSure_Final_Static.zip',data),
            'private_project':archive('FileSure_Final_Project.zip',source),
            'private_evidence':archive('FileSure_Final_Evidence.zip',reports),
            'deployment_status':'BLOCKED: candidate not deployed; verified Phase 6 remains public'}
    (REPORT/'package-manifest.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({k:{f:v[f] for f in ('filename','files','archive_bytes','sha256')} for k,v in result.items() if isinstance(v,dict)},indent=2))


if __name__ == '__main__':
    main()
