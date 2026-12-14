import os,shutil
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1250,'height':900}); errors=[]
 p.on('pageerror',lambda e:(print(e),errors.append(str(e))))
 p.on('dialog',lambda d:d.accept());p.set_default_timeout(4500)
 mock="""<!doctype html><html><meta charset="utf-8"><body><div class="shell"></div><button id="bkErpLabOpen">Open</button>
 <script>
 let session={user:{id:'tester'}},memberRole='admin',erpGrant='tester',state={documents:[{id:'a',reference:'PI-Demo',sellerKey:'S1',country:'TR',incoterm:'FOB',purpose:'order'},{purpose:'order',id:'b',sellerKey:'S2',reference:'skip',archivedAt:'2025'}]},saved=[];
 function hasErpAccess(){return memberRole==='admin'&&erpGrant===session.user.id}
 window.BK={calcDoc:d=>({rows:[{productId:'p',name:'Example',qty:1000,gross:1004,bags:40}]})};
 async function api(route,opts){
 if(opts){let o=opts.body;if(saved.some(x=>x.workspace_id===o.workspace_id&&x.revision===o.revision))throw Error('conflict');saved.push({...o,created_at:new Date().toISOString()});return [o]}
 return route.includes('offset=0')?saved:route.includes('offset=')?[]:saved.filter(x=>route.includes('revision=eq.'+x.revision))
 }
 </script>"""
 src=Path('index.html').read_text()
 html=mock+src[src.index('<script src="panel-erp.js'):]
 def respond(r):
  url=r.request.url.split('?')[0]
  if url.endswith('.js'):r.fulfill(path='panel-erp.js',content_type='application/javascript')
  elif url.endswith('.json'):r.fulfill(path='erp-demo-v02.json',content_type='application/json')
  else:r.fulfill(body=html,content_type='text/html')
 p.route('**/*',respond);p.goto('https://pilot.test/')
 p.click('#bkErpLabOpen')
 fr=p.frame_locator('iframe')
 fr.locator('.hero').wait_for()
 def click(k):p.click('[data-x='+k+']')
 def wait(t):p.locator('output',has_text=t).wait_for()
 click('source');assert p.locator('#sources option').count()==2
 p.select_option('#sources','a');click('transfer')
 fr.locator('#map0').select_option('FG01');fr.locator('#shipDay').fill('2035-03-04');fr.locator('[data-act=approveQueue]').click()
 fr.locator('[data-act=removeDemand]').wait_for()
 click("source");p.select_option("#sources","a");click('transfer');fr.locator('#map0').select_option('FG01');fr.locator('#shipDay').fill('2035-03-04');fr.locator('[data-act=approveQueue]').click()
 assert fr.locator('[data-act=removeDemand]').count()==1
 fr.locator('[data-act=cancelQueue]').click()
 p.evaluate("window.BK.calcDoc=()=>({rows:[{productId:'p',name:'Example',qty:1500,gross:1506,bags:60}]})")
 click("source");p.select_option("#sources","a");click('transfer')
 fr.get_by_text("Önceki planla karşılaştırma").wait_for()
 fr.locator('#map0').select_option('FG01');fr.locator('#shipDay').fill('2035-03-04');fr.locator('[data-act=approveQueue]').click()
 assert fr.locator('[data-act=removeDemand]').count()==1
 assert '1.500 kg net' in fr.locator('#content').inner_text()
 click('cloud')
 password='local-test-only-123'
 p.fill('#pass',password);p.fill('#again',password);click('save');wait('v1 kaydedildi')
 assert 'PI-Demo' not in p.evaluate('JSON.stringify(saved)')
 fr.locator('[data-act=removeDemand]').click()
 click('cloud');p.fill('#pass',password);click('save');wait('v2 kaydedildi')
 click('cloud');click('list');wait('2 sürüm');p.select_option('#history','0')
 p.fill('#pass','wrong-password');click('load');wait('yanlış')
 p.fill('#pass',password);click('load');wait('v1 açıldı')
 fr.locator('nav [data-page=export]').click();fr.locator('[data-act=removeDemand]').wait_for()
 click('cloud');p.fill('#pass',password);click('save');wait('doğrulanamadı')
 assert p.evaluate('saved.length')==2
 p.set_viewport_size({'width':390,'height':800});p.screenshot(path='mobile.png')
 assert not errors
 print('bridge OK')


