from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit
import os,shutil,time
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'),args=['--no-sandbox'])
 role,grant='admin',True
 p=b.new_page(viewport={'width':1440,'height':900})
 p.set_default_timeout(4500);errors=[];writes=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:160]))
 def route(r):
  u=urlsplit(r.request.url);path=u.path
  if u.hostname=='pilot.test':
   file=Path(path.lstrip('/') or 'index.html')
   if file.is_file() and file.suffix in ['.js','.html','.json','.css']:return r.fulfill(path=file)
   return r.fulfill(status=204)
  headers={'Access-Control-Allow-Origin':'https://pilot.test','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}
  data=[]
  if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=headers)
  if path.startswith('/auth/v1/token'):data={'user':{'id':'demo','email':'pilot@example.test'},'access_token':'test-only','refresh_token':'test-only','expires_at':int(time.time())+3600,'expires_in':3600}
  elif path.endswith('/auth/v1/user'):data={'id':'demo','email':'pilot@example.test'}
  elif path.endswith('/panel_members'):data=[{'active':True,'role':role,'user_id':'demo'}]
  elif path.endswith('/panel_erp_access') and grant:data=[{'user_id':'demo'}]
  elif path.endswith('/panel_records') and r.request.method!='GET':writes.append(path)
  return r.fulfill(json=data,headers=headers)
 p.route('**/*',route);p.goto('https://pilot.test/')
 p.fill('#authEmail','pilot@example.test');p.fill('#authPassword','dummy-test');p.click('#authSubmit')
 p.locator('.shell:not(.hidden)').wait_for()
 p.locator('#nav [data-page="orders"]').wait_for()
 if p.locator("#bkGuide").count():p.keyboard.press("Escape")
 p.wait_for_timeout(300)
 def run(p):
  p.evaluate("""()=>{const btn=document.querySelector('.play12 button:last-child');btn.click();
   const ui=document.querySelector('[data-tutor]').firstChild.shadowRoot;
   const count=ui.querySelectorAll('.steps button').length;if(count<2)throw Error('steps');
   for(let i=0;i<count;i++){
    if(!ui.querySelector('.focus.on'))throw Error('spot');
    ui.querySelector('[data-t=next]').click()
   }
   if(!ui.querySelector('.status').textContent.includes('TAMAMLANDI'))throw Error('last');
   ui.querySelector('[data-t=close]').click()
  }""")
 for width in [1440,390]:
  p.set_viewport_size({'width':width,'height':840})
  for page in p.evaluate("Array.from(document.querySelectorAll('#nav [data-page]'),x=>x.dataset.page)"):
   p.evaluate('x=>navigate(x)',page)
   p.wait_for_timeout(80)
   print(page,width,p.evaluate("const t=document.querySelector('.play12 button:last-child'),r=t.getBoundingClientRect(); [r.x,r.y,document.elementFromPoint(r.x+22,r.y+10)===t]"))
   run(p)
 # Test the individual lesson definitions with mock contexts, no customer data.
 p.evaluate("window.realContext=BK.helpContext")
 for k in ['main','items','shipping','profit','output','health','proforma']:
  p.evaluate("k=>{BK.helpContext=()=>({page:'documents',hasDraft:true,purpose:k==='proforma'?k:'order',docTab:k})}",k)
  run(p)
 for k in p.evaluate('Object.keys(BKHelp.drawerGuides)'):
  p.evaluate("k=>{BK.helpContext=()=>({page:'orders',drawerType:k})}",k)
  run(p)
 p.evaluate('BK.helpContext=window.realContext')
 p.set_viewport_size({'width':1340,'height':810})
 p.evaluate("navigate('orders')")
 p.wait_for_timeout(250)
 p.evaluate("openDrawer('orders')")
 p.wait_for_timeout(150)
 p.screenshot(path='drawer12.png')
 p.locator('#drawerRoot .play12 button:last-child').click()
 p.keyboard.press('Escape')
 assert p.locator('#drawerRoot .play12').count()
 assert not errors and not writes,(errors,writes)
 p=b.new_page(viewport={'width':1320,'height':800})
 p.on('pageerror',lambda e:errors.append(str(e)))
 import json
 p.set_content(json.load(open('erp-demo-v02.json'))['html'])
 for key in p.evaluate('navGroups.flatMap(x=>x[1].map(t=>t[0]))'):
  p.evaluate('x=>go(x)',key)
  before=p.evaluate('JSON.stringify(db)')
  run(p)
  assert before==p.evaluate('JSON.stringify(db)')
 p.evaluate('go("production")')
 p.locator('#content .fields .tip12').first.click()
 assert p.locator('[data-t=play]').is_visible()
 p.keyboard.press('Escape')
 p.fill('#pqty','1234')
 p.locator('.play12 button:last-child').click()
 p.locator('[data-t=next]').click()
 p.wait_for_timeout(1430)
 assert p.locator('#pqty').input_value()=='1234'
 assert p.locator('.marks .ink').last.inner_text()=='26000'
 p.screenshot(path='mrp12.png')
 p.keyboard.press("Escape")
 assert p.locator('#pqty').input_value()=='1234'
 assert not errors and not writes,(errors,writes)
 print('Tours OK')
