'use strict';
// Synthetic, read-only fixture tests. No authentication or network.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=fs.readFileSync('order-grid.js','utf8'),css=fs.readFileSync('order-grid.css','utf8'),html=fs.readFileSync('index.html','utf8'),workspace=fs.readFileSync('workspace.js','utf8'),reports=fs.readFileSync('reports.js','utf8');
const cut=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b));
const core=cut(' const validKey=',' const owner=')+cut(' function clearLayout(',' function close(')+cut(' function contextHeader(',' content.addEventListener');
function style(){return {values:{},getPropertyValue(k){return this.values[k]?.[0]||''},getPropertyPriority(k){return this.values[k]?.[1]||''},setProperty(k,v,p){this.values[k]=[v,p]},removeProperty(k){delete this.values[k]}}}
function node(tag=''){return{tag,dataset:{},style:style(),children:[],append(x){this.children.push(x)}}}
function fixture(key,spec){
 const keys=spec.split(','),n=keys.length;
 const row=(header=false)=>({cells:Array.from({length:n},(_,i)=>({dataset:{},textContent:'value-'+i,colSpan:1,rowSpan:1,querySelector:()=>null,getBoundingClientRect:()=>({width:140+i}),matches:q=>header&&q==='th',classList:{contains:()=>false},cellIndex:i}))});
 const header=row(true),data=row(),emptyCell={dataset:{},classList:{contains:k=>k==='empty'},colSpan:n},empty={cells:[emptyCell]};let cols=null;
 const t=node('table');Object.assign(t,{dataset:{bkGridKey:key,bkGridColumns:spec},tHead:{rows:[header]},tBodies:[{rows:[data,empty]}],rows:[header,data,empty],querySelector:q=>q.includes(':not')?null:cols,insertBefore:x=>{cols=x;cols.remove=()=>{cols=null}},contains:()=>true});
 for(const r of t.rows)for(const c of r.cells){c.parentElement=r;c.closest=()=>t}
 const desc=ctx.test.describe(t);assert.ok(desc);const g={...desc,t,original:Object.fromEntries(['width','min-width','table-layout'].map(k=>[k,['','']]))};ctx.mounted.set(t,g);return{g,t,header,data,emptyCell,cols:()=>cols};
}
const ctx={mq:{matches:false},preferences:g=>g.p,make:node,mounted:new Map(),Math,Number,Array,Set,Object};vm.createContext(ctx);vm.runInContext(core+'\nthis.test={normal,clampWidth,describe,prefKey,apply,clearLayout,captureWidths,contextHeader};',ctx);
const {normal,clampWidth,describe,prefKey,apply,contextHeader}=ctx.test,normalize=x=>JSON.parse(JSON.stringify(x));
const order=fixture('orders','!company,!country,line,price,loading,eta,docs,!status');
const f=order.g.fields;
assert.deepEqual(normalize(normal({width:{company:999,eta:40,line:'900'},hidden:['company','line','status'],density:'relaxed'},f)),{width:{company:700,eta:72},hidden:['line'],density:'relaxed'});
assert.equal(clampWidth(920),700);assert.equal(prefKey('alice','orders'),'bk-order-grid-v1:alice');assert.notEqual(prefKey('alice','orders'),prefKey('bob','orders'));assert.notEqual(prefKey('alice','crm-customers'),prefKey('alice','products-all'));
const quote=fixture('freight-quotes','!forwarder,container,count,line,!price,tt,ft,cutoff,free-until,date');
const crm=fixture('crm-customers','!company,country,contact,!status,followup,!actions');
const doc=fixture('documents-history','!reference,country,date,weight,sale,!status,!actions');
const catalog=fixture('products-all','!product,category,hs-pack,countries,bag,label,!settings');
const sales=fixture('sales-orders','!order,date,!company,country,weight,amount,!status');
for(const x of [order,quote,crm,doc,catalog,sales]){
 const {g,t,header,data,emptyCell,cols}=x,optional=g.fields.find(f=>!f.required),required=g.fields.find(f=>f.required);
 const before=data.cells[optional.index].textContent;
 g.p=normal({width:{[required.id]:230},hidden:[optional.id,required.id],density:'compact'},g.fields);apply(g);
 assert.equal(header.cells[optional.index].dataset.bkGridHidden,'true');assert.equal(data.cells[required.index].dataset.bkGridHidden,'false');assert.equal(cols().children[required.index].style.width,'230px');assert.equal(emptyCell.colSpan,g.fields.length-1);assert.equal(t.dataset.bkGridDensity,'compact');
 assert.equal(data.cells[optional.index].textContent,before);
 ctx.mq.matches=true;apply(g);assert.equal(cols(),null);assert.equal(emptyCell.colSpan,g.fields.length);assert.equal(data.cells[optional.index].dataset.bkGridHidden,undefined);ctx.mq.matches=false;
 g.p=normal(null,g.fields);apply(g);assert.equal(t.dataset.bkGridDensity,'normal');assert.equal(t.style.getPropertyValue('width'),'');
 const plain={closest:q=>q.includes('thead')?data.cells[1]:null};assert.equal(contextHeader(plain,null).th,header.cells[1]);
 const interactive={closest:q=>q.includes('thead')?data.cells[1]:{}};assert.equal(contextHeader(interactive,null),null);assert.equal(contextHeader(plain,{isCollapsed:false,anchorNode:{}}),null);
 const merged=data.cells[1];merged.colSpan=2;assert.equal(describe(t),null);merged.colSpan=1;
}
const withoutOptional=fixture('crm-customers','!company,country,contact,!status,!actions');
const prefs=normal({width:{followup:180},hidden:['followup']},withoutOptional.g.fields);assert.equal(prefs.width.followup,180);assert.equal(normal(prefs,crm.g.fields).hidden[0],'followup');
assert.equal(describe({...order.t,dataset:{bkGridKey:'orders',bkGridColumns:'!company,company'}}),null);
assert.match(html,/order-grid\.js\?v=5/);assert.match(html,/order-grid\.css\?v=5/);assert.match(css,/font-size:16px!important/);assert.doesNotMatch(html,/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:[,"]|$)/);
assert.match(css,/\.bk-grid-resizer::after\{[^}]*width:1px;height:12px/);assert.match(css,/\.bk-grid-resizer\{[^}]*width:14px;cursor:col-resize;touch-action:none/);
for(const key of ['orders','freight-quotes','forwarder-contacts','label-stock','audit'])assert.ok(html.includes("gridTable('"+key+"'"),key);
for(const key of ['crm-followups','crm-opportunities','crm-activities','crm-summary','documents-trash','product-history','crm-source-archive','crm-detail-orders','crm-detail-logistics','crm-detail-offers','crm-detail-activities','crm-detail-opportunities','archive-products','archive-commercial-items','archive-formula-costs'])assert.match(workspace,new RegExp("grid(?:Table|Card)\\('"+key+"'"));
assert.ok(workspace.includes("gridCard('crm-'+crmTab"));assert.ok(workspace.includes("gridCard('documents-'+docHistoryTab"));assert.ok(workspace.includes("gridTable(catalogCountry?'products-country':'products-all'"));assert.ok(reports.includes('data-bk-grid-key="sales-orders"'));for(const key of ['tonnage','products','lines','product-totals','missing-loaded','missing-groups','missing-fields','missing-other','missing-boundary','missing-info'])assert.ok(reports.includes("'sales-"+key+"'"),key);assert.ok(html.includes("table(['Program','Kullanıcı adı / E-posta','Şifre']"));
assert.doesNotMatch(workspace,/grid(?:Table|Card)\('.*(?:health|editor|warranty)/);assert.match(js,/h\.setAttribute\('role','separator'\)/);assert.match(js,/\['ArrowLeft','ArrowRight'\]/);
console.log('PASS: multi-table opt-in, schema validation, independent preferences and legacy orders key, required columns, empty rows, direct context menu exclusions, mobile restore, reset and 1px divider');
