from playwright.sync_api import sync_playwright
from pathlib import Path
import os,shutil,json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME') or shutil.which('chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1320,'height':820})
 p.on('dialog',lambda d:d.accept())
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 s=json.loads(Path('erp-demo-v02.json').read_text())['html']
 assert s.count('function schedule()')==1
 p.set_content(s.replace('function schedule(){','window.probe=()=>schedule(); function schedule(){'))
 ev=p.evaluate
 ev("""()=>{db.setup.orders=[{ref:'PI1',qty:26000,code:'FG01',date:addDays(25),id:'a',bag:25,tare:0,land:'TR',term:'CIF',ok:[false,false,false,false]}];go('materialPlan')}""")
 assert ev("probe().buy[0].ask")==17200
 ev("""db.purchases.push({id:'PO',code:'RM01',due:addDays(18),qty:3200,received:1200,status:'Kısmi teslim'});render()""")
 assert ev("probe().buy[0].ask")==15200
 p.screenshot(path='plan.png')
 p.locator('[data-act=requestPlan]').first.click()
 assert ev("db.requests[0].qty===15200&&probe().buy[0].ask===0&&probe().buy[0].net===15200")
 ev("db.requests=[];db.purchases[0].due=addDays(24)")
 assert ev("probe().buy[0].ask===17200&&probe().buy[0].review")
 ev("db.purchases=[];db.lots[0].status='Karantina'")
 assert ev("probe().buy[0].ask")==18700
 ev("db.lots[0].status='Serbest';db.lots[0].expiry=addDays(20)")
 assert ev("probe().buy[0].ask")==18700
 ev("db.setup.planning.multiples=[{code:'RM01',kg:25}];db.setup.planning.buffer=false;db.setup.orders[0].qty=1001;db.setup.orders.push({...db.setup.orders[0],ref:'PI2',id:'b'})")
 assert ev("probe().buy.filter(x=>x.code==='RM01').map(x=>x.ask)")==[725,700]
 ev("""db.items.push({...db.items[0],type:'Yarı mamul',code:'YM'});db.recipes[0].components[0].code='YM';db.recipes.push({product:'YM',id:'YM1',active:true,components:[{code:'RM01',qty:1000}]})""")
 assert ev("probe().make.length===4&&probe().buy.find(x=>x.code==='RM01').date===addDays(21)")
 ev("db.recipes[1].components[0].code='FG01'")
 assert ev('probe().faults.length')>0
 assert not errors,errors
 print('MRP OK')
 src=Path('index.html').read_text()
 start=src.index('let erpGrant=')
 access=src[start:src.index('async function loadAll()',start)]
 nav=src[src.index('function drawNav()'):src.index("$('#crumb').textContent=",src.index('function drawNav()'))]+'}'
 t=b.new_page()
 t.set_content("""<div class=shell><nav id=nav></nav></div><script>let memberRole='admin',session={user:{id:'trial'}},pages=[['orders','a','Lojistik']],page='orders',esc=x=>x,panelTr=x=>x,ico=x=>x,$=s=>document.querySelector(s),api=async()=>[{user_id:'trial'}];"""+access+nav+"</script>")
 t.evaluate("checkErpAccess('trial')")
 assert t.locator('#bkErpLabOpen').count()==1
 t.evaluate("api=async()=>[];checkErpAccess('trial')")
 assert t.locator('#bkErpLabOpen').count()==0 and t.locator('[data-page=orders]').count()==1
 t.evaluate("memberRole='editor';erpGrant='trial';drawNav()")
 assert t.locator('#bkErpLabOpen').count()==0 and t.locator('[data-page=orders]').count()==1
 print('Navigation OK')
