'use strict';
// Exercise production academy code with a minimal synthetic DOM. No login, network or company data.
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('staff-training.js','utf8');
const harness=String.raw`
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.textContent='';this.attributes={};this.style={};this.dataset={};this.disabled=false;this.checked=false;this.scrollTop=0;this.className='';this.isConnected=true;this.classList={add:(...c)=>{this.className+=' '+c.join(' ')}};this.events={}}
 append(...nodes){this.children.push(...nodes)}
 prepend(...nodes){this.children.unshift(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this.attributes[k]=String(v)}
 addEventListener(k,fn){this.events[k]=fn}
 click(){if(!this.disabled)this.events.click?.()}
 focus(){}
 querySelectorAll(q){return descendants(this).slice(1).filter(x=>q.startsWith('.')?x.className.split(' ').includes(q.slice(1)):x.tagName===q)}
 querySelector(q){return this.querySelectorAll(q)[0]||null}
}
const data=new Map(),localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},session={user:{id:'synthetic-test-user',email:'test@example.invalid'}};
let memberRole='admin',page='home',downloads=0;
const panelPageAllowed=p=>memberRole!=='viewer'||!['crm','products','documents','audit'].includes(p);
const panelTr=(a,b)=>a,localDate=()=> '2026-12-13',toast=()=>{},download=()=>{downloads++},navigate=p=>{page=p};
const window={BKFeatureCenter:{enabled:()=>true},matchMedia:()=>({matches:true})},document={createElement:t=>new Node(t),querySelector:()=>null,querySelectorAll:()=>[]};
const host=new Node('main');
const descendants=n=>[n,...n.children.flatMap(x=>typeof x==='object'?descendants(x):[])];
const getButton=t=>descendants(host).find(x=>x.tagName==='button'&&x.textContent===t);
const getInput=t=>descendants(host).find(x=>x.tagName==='input'&&x.type===t);
let open=true;const ctx={valid:()=>open,close:()=>{open=false}};
const assert=(v,msg)=>{if(!v)throw Error(msg)};
const saved=()=>JSON.parse(localStorage.getItem('bk-training-v2:'+session.user.id)||'{}');
`;
const checks=String.raw`
const training=window.BKTraining;training.render(host,ctx);
assert(training.stats().total===68,'68 lessons missing');
assert(getButton('Dersi tamamla ve ilerle').disabled,'advance initially unlocked');
const wrong=descendants(host).find(x=>x.tagName==='input'&&x.type==='radio'&&x.value!=='0');
wrong.onchange();getButton('Cevabı kontrol et').click();assert(getButton('Dersi tamamla ve ilerle').disabled,'wrong answer accepted');
const correct=descendants(host).find(x=>x.tagName==='input'&&x.type==='radio'&&x.value==='0');
correct.onchange();getButton('Cevabı kontrol et').click();assert(getButton('Dersi tamamla ve ilerle').disabled,'practice skipped');
const cb=getInput('checkbox');cb.checked=true;cb.onchange();getButton('İlgili ekranı incele').click();assert(!open&&saved().practice,'practice state not persisted');
open=true;training.render(host,ctx);assert(getInput('checkbox').checked,'lost practice checkbox');assert(!getButton('Dersi tamamla ve ilerle').disabled,'lost verified answer');
getButton('Dersi tamamla ve ilerle').click();assert(training.stats().done===1,'lesson completion not persisted');
for(let i=1;i<68;i++){const check=getInput('checkbox');check.checked=true;check.onchange();let accepted=false;for(const radio of descendants(host).filter(x=>x.tagName==='input'&&x.type==='radio')){if(radio.disabled)continue;radio.onchange();getButton('Cevabı kontrol et').click();if(!getButton('Dersi tamamla ve ilerle').disabled){accepted=true;break}}assert(accepted,'No valid answer for lesson '+(i+1));getButton('Dersi tamamla ve ilerle').click();assert(training.stats().done===i+1,'Incorrect progress at '+(i+1));if(i%10===0)training.render(host,ctx)}
assert(training.stats().done===68,'course incomplete');getButton('Eğitim özetini indir').click();assert(downloads===1,'final report not generated');
training.render(host,ctx);assert(training.stats().done===68,'completed course lost on reopen');
session.user={id:'another-test-user',email:'another@example.invalid'};training.render(host,ctx);assert(training.stats().done===0,'progress leaked across users');
memberRole='viewer';assert(training.stats().total<68,'role-based filtering failed');
console.log('PASS: 68 lessons, incorrect answer, application requirement, resume after navigation, user separation, restricted role and final report');
`;
vm.runInNewContext(harness+'\n'+source+'\n'+checks,{console},{timeout:15000});
