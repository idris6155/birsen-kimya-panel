"""Run from the repo root on the ERP branch against a freshly fetched base."""
import subprocess, sys, json

def git(*args):
    return subprocess.check_output(['git', *args]).decode()

base = sys.argv[1] if len(sys.argv)>1 else 'origin/main'
fork = git('merge-base', base, 'HEAD').strip()
def changed(ref):
    return set(git('diff','--no-renames','--name-only','-z',fork,ref).split('\0'))-{''}

ours, theirs = changed('HEAD'), changed(base)
allowed={'erp-demo-v02.json','erp-lab/test-internal.py','erp-lab/check-scope.py','erp-lab/test-analytics14.cjs'}
allowed.update({'erp-server/stock.py','erp-server/backup.py','erp-server/test_stock.py'})
if ours - allowed or ours & theirs:
    sys.exit('Review required: '+str(sorted((ours-allowed)|(ours&theirs))))
module=json.loads(git('show','HEAD:erp-demo-v02.json'))
html=module['html']
if module['version']!='0.2' or not html.startswith('<!doctype html>') or len(html.encode('utf-16-le'))//2>300000:
    sys.exit('ERP loader contract failed')
print('ERP-only changes. No shared paths at',git('rev-parse',base).strip())

