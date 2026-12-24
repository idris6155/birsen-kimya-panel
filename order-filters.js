/* Logistics filter visibility only: do not change filter values or order records. */
(() => {
 'use strict';
 const fields=[['search','Arama','Search'],['country','Ülke','Country'],['port','Liman','Port'],['stage','Durum','Status']];
 const ids=fields.map(x=>x[0]),clean=raw=>Array.isArray(raw)?ids.filter(id=>raw.includes(id)):[];
 const prefKey=()=>{try{return session?.user?.id?'bk-order-filter-visibility-v1:'+session.user.id:null}catch{return null}};
 const tr=(a,b)=>typeof panelTr==='function'?panelTr(a,b):a;
 const content=document.getElementById('content');if(!content)return;
 let memory=[],memoryKey=null,toolbar=null,details=null,checks=new Map(),scheduled=false;
 function preferences(){const k=prefKey();if(k!==memoryKey){memoryKey=k;try{memory=clean(k?JSON.parse(localStorage.getItem(k)||'[]'):[])}catch{memory=[]}}return memory}
 function save(value){memory=clean(value);memoryKey=prefKey();try{if(memoryKey)localStorage.setItem(memoryKey,JSON.stringify(memory))}catch{}apply()}
 function getToolbar(){return content.querySelector('#orderTable')?.closest('.card')?.querySelector(':scope > .toolbar')||null}
 function getControl(id){return toolbar?.querySelector('[data-filter="'+id+'"]')||null}
 function active(control){return !!control&&String(control.value??'')!==''}
 function make(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
 function apply(){
  if(!toolbar||!details)return;
  const pref=preferences();
  for(const [id,a,b] of fields){const control=getControl(id),c=checks.get(id);if(!control||!c)continue;const used=active(control),visible=used||!pref.includes(id);
   control.classList.toggle('bk-order-filter-hidden',!visible);c.checked=visible;c.disabled=used;
   c.title=used?tr('Etkin filtreyi gizlemek için önce değerini temizleyin.','Clear this active filter before hiding it.'):'';
  }
 }
 function mount(){
  scheduled=false;const next=getToolbar();
  if(next!==toolbar||!details?.isConnected){
   details?.remove();toolbar=next;details=null;checks=new Map();if(!toolbar)return;
   details=make('details','bk-order-filter-picker');const summary=make('summary','btn',tr('Filtreler','Filters'));details.append(summary);
   const box=make('div','bk-order-filter-options');const heading=make('strong','',tr('Görünecek filtreler','Visible filters'));box.append(heading);
   for(const [id,a,b] of fields){const label=make('label','bk-order-filter-choice'),c=make('input');c.type='checkbox';c.addEventListener('change',()=>{const hidden=preferences().filter(x=>x!==id);if(!c.checked&&!active(getControl(id)))hidden.push(id);save(hidden)});label.append(c,document.createTextNode(tr(a,b)));box.append(label);checks.set(id,c)}
   box.append(make('small','bk-order-filter-note',tr('Etkin filtreler temizlenene kadar görünür kalır.','Active filters stay visible until cleared.')));
   const reset=make('button','btn',tr('Tümünü göster','Show all'));reset.type='button';reset.addEventListener('click',()=>save([]));box.append(reset);details.append(box);
   toolbar.insertBefore(details,toolbar.firstChild);
  }
  apply();
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(mount)}}
 function changed(e){if(toolbar?.contains(e.target)&&ids.includes(e.target.dataset?.filter))apply()}
 content.addEventListener('input',changed);content.addEventListener('change',changed);
 document.addEventListener('pointerdown',e=>{if(details?.open&&!details.contains(e.target))details.open=false});
 document.addEventListener('keydown',e=>{if(details?.open&&e.key==='Escape'&&details.contains(document.activeElement)){e.preventDefault();details.open=false;details.querySelector('summary')?.focus()}});
 new MutationObserver(schedule).observe(content,{subtree:true,childList:true});schedule();
})();
