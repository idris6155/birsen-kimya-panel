'use strict';
// Synthetic fixtures: no real records, no browser, network or data changes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=fs.readFileSync('order-grid.js','utf8'),css=fs.readFileSync('order-grid.css','utf8'),html=fs.readFileSync('index.html','utf8');
const cut=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b));const src=cut(' const fields=',' const prefKey=')+cut(' function table(){',' function close(')+cut(' function contextHeader(',' content.addEventListener');
function el(tag=''){return{tag,dataset:{},style:{removeProperty(k){delete this[k];if(k==='table-layout')delete this.tableLayout;if(k==='min-width')delete this.minWidth}},children:[],append(x){this.children.push(x)}}}
const cells=()=>Array.from({length:8},(_,i)=>({dataset:{},textContent:'value-'+i}));
const header={cells:cells()},data={cells:cells()},emptyCell={dataset:{},classList:{contains:k=>k==='empty'},colSpan:8},empty={cells:[emptyCell]};let cols=null;
const t=el('table');Object.assign(t,{tHead:{rows:[header]},rows:[header,data,empty],querySelector:()=>cols,insertBefore:el=>{cols=el;cols.remove=()=>{cols=null}}});
const ctx={content:{querySelector:()=>t},mq:{matches:false},preferences:()=>ctx.p,make:el,Math,Number,Array};vm.createContext(ctx);vm.runInContext(src+'\nthis.test={normal,clampWidth,apply,clearLayout,contextHeader};',ctx);
const {normal,clampWidth,apply}=ctx.test;const normalize=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(normalize(normal({width:{company:999,eta:40,line:'900'},hidden:['company','line','status','missing'],density:'relaxed'})),{width:{company:700,eta:72},hidden:['line'],density:'relaxed'});
assert.equal(clampWidth(920),700);
ctx.p=normal({width:{eta:230},hidden:['line'],density:'compact'});apply();
assert.equal(header.cells[2].dataset.bkGridHidden,'true');assert.equal(data.cells[2].dataset.bkGridHidden,'true');assert.equal(cols.children[5].style.width,'230px');assert.equal(emptyCell.colSpan,7);assert.equal(t.dataset.bkGridDensity,'compact');
assert.equal(data.cells[2].textContent,'value-2');
ctx.mq.matches=true;apply();assert.equal(cols,null);assert.equal(emptyCell.colSpan,8);assert.equal(data.cells[2].dataset.bkGridHidden,undefined);assert.equal(data.cells[2].textContent,'value-2');
ctx.mq.matches=false;ctx.p=normal(null);apply();assert.equal(t.dataset.bkGridDensity,'normal');assert.equal(t.style.width,undefined);
assert.match(html,/order-grid\.js\?v=2/);assert.match(html,/order-grid\.css\?v=2/);assert.match(css,/font-size:16px!important/);assert.doesNotMatch(html,/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:[,"]|$)/);
const makeTarget=(cell,interactive=false)=>({closest:q=>q.startsWith('#orderTable')?cell:interactive?{}:null});
const contextCell={closest:()=>t,parentElement:{cells:data.cells},cellIndex:3};
assert.equal(ctx.test.contextHeader(makeTarget(contextCell),null),header.cells[3]);
assert.equal(ctx.test.contextHeader(makeTarget(contextCell,true),null),null);
t.contains=()=>true;assert.equal(ctx.test.contextHeader(makeTarget(contextCell),{isCollapsed:false,anchorNode:{}}),null);
assert.equal(ctx.test.contextHeader(makeTarget({...contextCell,parentElement:{cells:[emptyCell]}}),null),null);
assert.match(css,/\.bk-grid-resizer::after\{[^}]*width:1px;height:12px/);assert.match(css,/\.bk-grid-resizer\{[^}]*width:14px;cursor:col-resize;touch-action:none/);assert.match(js,/h\.tabIndex=0/);assert.match(js,/h\.setAttribute\('role','separator'\)/);assert.match(js,/\['ArrowLeft','ArrowRight'\]/);assert.match(js,/h\.setPointerCapture/);
console.log('PASS: display-only preference validation, width clamp, hidden columns, empty rows, mobile restoration, reset, source wiring, accessibility zoom');
