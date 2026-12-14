from playwright.sync_api import sync_playwright
from pathlib import Path
import os,shutil
import json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1350,'height':815})
 p.set_default_timeout(2000)
 errors=[]
 p.on('pageerror',lambda e:(print(e),errors.append(str(e))))
 p.on('dialog',lambda d:d.accept())
 data=json.loads(Path('erp-demo-v02.json').read_text())
 assert data['version']=='0.2' and len(data['html'])<300000
 p.set_content(data['html'])
 p.screenshot(path='home.png')
 ev=p.evaluate
 go=lambda k:ev('go("'+k+'")')
 def check():
  keys=ev('navGroups.flatMap(x=>x[1].map(t=>t[0]))')
  for width in [1350,390]:
   p.set_viewport_size({'width':width,'height':815})
   for k in keys:
    go(k)
    if ev('document.documentElement.scrollWidth>innerWidth+2'):print('OVERFLOW',width,k)
  print('pages',len(keys))
  p.set_viewport_size({'width':1350,'height':815})
 check()
 go('export')
 def fill(k,v):p.fill('#'+k,v)
 def click(k):p.locator('[data-act="'+k+'"]').first.click()
 for name in ['PI01','PI02','PI02']:
  fill('xref',name);fill('xland','Test');fill('xterm','CIF Test');fill('xtare','0.1');click('addDemand')
 assert ev('db.lots[0].qty')==1500
 assert ev('db.setup.orders.length')==2
 assert '16.700' in p.inner_text('#content') and '26.104' in p.inner_text('#content')
 go('assistant');fill('question','stok açığı');click('ask');assert 'PI02' in p.inner_text('#answers')
 go('discovery');p.select_option('#mode','1');fill('mnote','Süreç');p.select_option('#test','1');click('stepSave');assert not ev("db.setup.rows[0].mode");fill('proof','TEST01');click('stepSave');assert ev("db.setup.rows[0].test")==1
 go('migration');click('previewRows');click('loadRows');click('previewRows');assert not p.locator('[data-act=loadRows]').count()
 go('accept')
 for key in ['questions','dossier','backup']:
  with p.expect_download() as info:click(key)
  info.value.save_as(key+'.data')
 assert ev('validBackup(db)')
 go('profile');fill('newCo','Yeni');p.select_option('#newType','2');click('newCompany')
 assert ev('db.items.length+db.setup.orders.length+db.journal.length')==0
 check()
 go('settings');p.set_input_files('#restore',{'name':'test.json','mimeType':'application/json','buffer':Path('backup.data').read_bytes()});p.wait_for_function('db.setup.orders.length===2')
 assert not errors
 p.set_content('<iframe width="1200" height="750" sandbox="allow-scripts allow-modals allow-downloads"></iframe>')
 p.evaluate("s=>document.querySelector('iframe').srcdoc=s",data['html'])
 p.frame_locator('iframe').locator('button[data-page=discovery]').first.wait_for()
 assert not errors
 print('OK')
