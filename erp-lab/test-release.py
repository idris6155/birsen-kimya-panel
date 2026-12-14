import os,json,shutil,io
from pathlib import Path
from playwright.sync_api import sync_playwright
import zxingcpp
from PIL import Image
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1420,'height':915},device_scale_factor=1)
 p.set_default_timeout(2500);errors=[]
 p.on('pageerror',lambda e:(print(e),errors.append(str(e))))
 def respond(d):
  if d.type=='prompt': d.accept('800' if 'enerji' in d.message else d.default_value)
  else:d.accept()
 p.on('dialog',respond)
 data=json.loads(Path('erp-demo-v02.json').read_text())
 p.set_content(data['html'])
 ev=p.evaluate
 def click(k):
  p.locator('[data-act="'+k+'"]').first.click()
 def go(k):p.locator('nav [data-page="'+k+'"]').click()
 def fill(k,v):p.fill('#'+k,str(v))
 go('pilot');click('start11');go('capacity');click('addSlot');click('addSlot')
 assert ev('db.ops.calendar.length')==1
 p.screenshot(path='capacity.png')
 go('production');click('startJob');click('produce')
 print(ev('db.jobs[0].status'),p.locator('#toast').inner_text())
 assert ev('db.jobs[0].cost===24000 && db.lots.at(-1).status==="Karantina"')
 go('sales');click('ship');assert ev("db.sales[0].status==='Açık'")
 go('labdesk');lot=ev('db.lots.at(-1).id')
 p.select_option('#labLot11',lot);click('chooseLab')
 fill('sampleRef','Q-01');click('sampleAdd')
 fill('releaseNote','test');click('release11');assert ev("db.lots.at(-1).status==='Karantina'")
 for v in [120,95]:
  fill('labValue',v);fill('labMethod','Demo');click('measure11')
  fill('releaseNote','checked');click('release11')
  if v==120:assert ev("db.lots.at(-1).status==='Karantina'")
 assert ev("db.lots.at(-1).status==='Serbest'"),p.locator('#toast').inner_text()
 with p.expect_download() as f:click('cert11')
 assert '95' in f.value.path().read_text()
 p.screenshot(path='lab.png')
 go('scanner');fill('scan11',lot.upper());p.press('#scan11','Enter')
 img=Image.open(io.BytesIO(p.locator('#content svg').first.screenshot()))
 result=zxingcpp.read_barcode(img)
 assert result and result.text==lot.upper(),result
 print('Code 39 OK')
 p.select_option('#target11','MAMUL-01');fill('bin11','A1');click('split11')
 go('actuals')
 for i,n in enumerate([400,300,100,24]):fill('costPart'+str(i),n)
 click('allocate11')
 go('sales');click('ship');click('saleInvoice');go('finance');click('settle')
 go('actuals');p.screenshot(path='cost.png')
 assert ev('db.payments[0].amount===35000&&db.ops.rates.length===1&&validBackup(db)')
 go('pilot');p.wait_for_timeout(150);print(p.locator('#content h3').first.inner_text())
 assert '10 / 10' in p.locator('#content h3').first.inner_text(),p.locator('#content').inner_text()
 p.locator('#toast').wait_for(state='hidden', timeout=5500);p.screenshot(path='pilot.png',full_page=True)
 go('scanner');fill('scan11','LOT-DEMO-01');click('scanLot');fill('bin11','B1');fill('kg11',100);click('split11')
 assert ev("db.lots.at(-1).originalLot==='LOT-DEMO-01'&&db.lots[0].qty===700&&traceFamily('LOT-DEMO-01').includes(db.lots.at(-1).id)")
 saved=ev('JSON.stringify(db)')
 go('setup11')
 with p.expect_download() as f:click('templateOut')
 t=f.value.path().read_text()
 assert 'Birsen' not in t and 'FG01' not in t and 'seller' not in t
 p.set_input_files('#tplFile',{'name':'a.json','mimeType':'application/json','buffer':t.encode()})
 fill('firm11','New');fill('owner11','Ops');fill('source11','Demo');click('create11')
 assert ev("db.setup.name==='New'&&db.lots.length===0&&db.centers.length===1&&!db.ops?.certs?.length&&validBackup(db)")
 go('settings');p.set_input_files('#restore',{'name':'backup.json','mimeType':'application/json','buffer':saved.encode()})
 p.locator('#toast',has_text='Yedek geri yüklendi').wait_for()
 go('pilot');assert '10 / 10' in p.locator('#content h3').first.inner_text()
 assert not errors
 print('workflow OK')
