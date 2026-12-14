'use strict';
// Release smoke checks use only synthetic records. No login, network, company data, or live writes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8'),html=read('index.html'),ws=read('workspace.js'),dash=read('dashboard.js'),help=read('help.js'),wb=read('panel-workbench.js');
const scripts=[...new Set([...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0]))];
for(const path of scripts){assert.match(path,/^[a-z0-9-]+\.js$/);new vm.Script(read(path),{filename:path})}
let inline=0;for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim()){new vm.Script(m[1],{filename:'index-inline-'+(++inline)})}
function routeCheck(src,pattern,handlerPattern,extra=[]){
 const names=new Set([...src.matchAll(pattern),...extra].map(m=>m[1])),handlers=new Set([...src.matchAll(handlerPattern)].map(m=>m[1]));
 for(const name of names)assert(handlers.has(name),'Missing button route: '+name);
 return names.size;
}
const workspaceActions=routeCheck(ws,/\baction\('([a-z][a-z0-9-]*)'/g,/case\s*'([a-z][a-z0-9-]*)':/g);
const coreActions=routeCheck(html,/\bbtn\('([a-z][a-z0-9-]*)'/g,/case\s*'([a-z][a-z0-9-]*)':/g,[...html.matchAll(/data-action="([a-z][a-z0-9-]*)"/g)]);
const dashActions=routeCheck(dash,/\baction\('([a-z][a-z0-9-]*)'/g,/(?:case\s*|[=]{2,3}\s*)['"]([a-z][a-z0-9-]*)['"]/g,[...dash.matchAll(/data-dash="([a-z][a-z0-9-]*)"/g)]);
const gStart=help.indexOf('const root='),gEnd=help.indexOf('const sharedFields=',gStart);assert(gStart>=0&&gEnd>gStart);
const guides=vm.runInNewContext(help.slice(gStart,gEnd)+'\n({pageGuides,docGuides,drawerGuides})');
let guideCount=0,stepCount=0;
for(const group of Object.values(guides))for(const guide of Object.values(group)){guideCount++;assert(guide.title&&guide.intro&&guide.steps.length);for(const step of guide.steps){stepCount++;assert(step.title&&step.body)}}
assert(guides.pageGuides.productDetail.steps.length>=5);
assert(guides.pageGuides.orders.steps.some(s=>s.body.includes('Geri getir')));
assert(guides.pageGuides.documents.steps.some(s=>s.body.includes('otomatik')));
assert(ws.includes("action('doc-example',tr('Geçmiş örnek (test)'"));
assert(ws.includes("if(docDraft.__example){toast('Örnek sipariş lojistiğe aktarılmaz.')"));
const harness="const state={dashboard_tasks:[{id:'qa-open',title:'QA loading check',due:'2026-12-14',done:false},{id:'qa-done',title:'QA completed',due:'2026-12-14',done:true}],orders:[{id:'qa-order',company:'QA company',no:'001',loading:'2026-12-14'}],documents:[],labels:[],customers:[],opportunities:[],recentChanges:[]};const memberRole='admin',session={user:{id:'qa',email:'qa@example.invalid'}},page='home',localStorage={getItem:()=>null},window={},document={addEventListener:()=>{}},panelTr=(a,b)=>a,localDate=()=> '2026-12-14',dateFmt=x=>x,esc=x=>String(x).replaceAll('<','&lt;').replaceAll('>','&gt;');";
const dashboardHtml=(source)=>vm.runInNewContext(harness+'\n'+source+'\nwindow.BKDashboard.html()',{}, {timeout:5000});
const open=dashboardHtml(dash),done=dashboardHtml(dash.replace("taskMode='open', taskScope","taskMode='done', taskScope"));
assert(open.includes('bk-dash-calendar-event')&&open.includes('QA loading check')&&open.includes('QA company'));
assert(!open.includes('data-dash="calendar-detail"'));
assert(done.includes('class="bk-dash-tick"')&&done.includes('aria-checked="true"'));
const bStart=wb.indexOf('const validDriveId='),bEnd=wb.indexOf('\nfunction closeWorkbenches',bStart);assert(bStart>=0&&bEnd>bStart);
const b=vm.runInNewContext('const tr=(a,b)=>a;'+wb.slice(bStart,bEnd)+'\n({driveIdFromUrl,sourceTemplate})');
assert.equal(b.driveIdFromUrl('https://docs.google.com/document/d/qa_file_12345/edit'),'qa_file_12345');
for(const u of ['https://drive.google.com.evil.example/file/d/qa_file_12345/view','javascript:alert(1)','https://drive.google.com/drive/folders/qa_file_12345','http://drive.google.com/file/d/qa_file_12345/view'])assert.throws(()=>b.driveIdFromUrl(u));
const draft=b.sourceTemplate({batch:'OLD',document_date:'2026-01-01',parameters:[{parameter:'QA',specification:'5',result:'4.9'}]});
assert.equal(draft.batch,'');assert.equal(draft.document_date,'');assert.equal(draft.parameters[0].result,'');assert.equal(draft.parameters[0].specification,'5');
console.log('PASS: '+scripts.length+' external + '+inline+' inline scripts; '+(workspaceActions+coreActions+dashActions)+' literal action routes; '+guideCount+' guides / '+stepCount+' steps; dashboard and COA archive safety');
