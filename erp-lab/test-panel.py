from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit
import os,shutil,time
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'),args=['--no-sandbox'])
 for role,grant in [('admin',True),('admin',False),('editor',False),('viewer',False)]:
  p=b.new_page(viewport={'width':1440,'height':900})
  p.set_default_timeout(4500);errors=[];writes=[]
  p.on('pageerror',lambda e:errors.append(str(e)[:160]))
  def route(r):
   u=urlsplit(r.request.url);path=u.path
   if u.hostname=='pilot.test':
    file=Path(path.lstrip('/') or 'index.html')
    if file.is_file() and file.suffix in ['.js','.html','.json']:return r.fulfill(path=file)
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
  try:
   p.locator('.shell:not(.hidden)').wait_for()
   p.locator('#nav [data-page="orders"]').wait_for()
   if p.locator("#bkGuide").count():p.keyboard.press("Escape")
   if grant:
    p.locator('#bkErpLabOpen').wait_for()
    p.locator('#bkErpLabOpen').click()
    p.frame_locator('#bkErpLabFrame').locator('.work5').wait_for()
    p.locator('.bk-erp-head button').click()
    assert not p.locator('#bkErpLabDialog').is_visible()
   else:
    assert not p.locator('#bkErpLabOpen').count()
    p.evaluate('window.BKERPLab.open()')
    assert not p.locator('#bkErpLabDialog').count()
   p.locator('#nav [data-page=orders]').click()
   assert p.locator('#nav [data-page="orders"].active').count()==1
   print(role,grant,'OK',errors[:2],writes)
   assert not writes and not errors
  except:
   print(role,grant,errors[:3],p.locator('body').inner_text()[:520])
   raise
  p.close()
