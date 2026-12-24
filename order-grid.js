/* Orders display controls only. Preferences never modify order records or server state. */
(() => {
 'use strict';
 const fields=[
  ['company','Firma / Sipariş','Company / Order',240,true],['country','Ülke / Liman','Country / Port',185,true],
  ['line','Hat','Line',130,false],['price','Navlun (USD)','Freight (USD)',125,false],
  ['loading','Yükleme','Loading',120,false],['eta','ETA','ETA',120,false],['docs','Evrak','Documents',110,false],['status','Durum','Status',145,true]
 ];
 const tr=(a,b)=>typeof panelTr==='function'?panelTr(a,b):a;
 const clampWidth=value=>Math.min(700,Math.max(72,Math.round(Number(value)||0)));
 function normal(raw) {
  const width={}, hidden=[];
  for(const [id,,,fallback,required] of fields){
   if(Number.isFinite(raw?.width?.[id])&&raw.width[id]>0)width[id]=clampWidth(raw.width[id]);
   if(!required&&Array.isArray(raw?.hidden)&&raw.hidden.includes(id))hidden.push(id);
  }
  return {width,hidden,density:raw?.density==='compact'?'compact':raw?.density==='relaxed'?'relaxed':'normal'};
 }
 const prefKey=()=>{try{return session?.user?.id?'bk-order-grid-v1:'+session.user.id:null}catch{return null}};
 let memory=normal(null),memoryKey=null;
 function preferences(){
  const k=prefKey();if(k===memoryKey)return memory;memoryKey=k;
  try{memory=normal(k?JSON.parse(localStorage.getItem(k)||'null'):null)}catch{memory=normal(null)}
  return memory;
 }
 function save(p){memory=normal(p);const k=prefKey();memoryKey=k;try{if(k)localStorage.setItem(k,JSON.stringify(memory))}catch{};apply();}
 const mq=matchMedia('(max-width:780px)'), content=document.getElementById('content');
 if(!content)return;
 const make=(tag,cls,label)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(label!==undefined)x.textContent=label;return x};
 const button=(label,handler)=>{const b=make('button','btn',label);b.type='button';b.addEventListener('click',handler);return b};
 let activeTable=null,menu=null,opener=null,scheduled=false;
 function table(){const t=content.querySelector('#orderTable table');return t&&t.tHead?.rows[0]?.cells.length===fields.length?t:null}
 function clearLayout(t){t.style.removeProperty('width');t.style.removeProperty('min-width');t.style.removeProperty('table-layout');delete t.dataset.bkGridDensity;t.querySelector('colgroup[data-bk-grid-cols]')?.remove();for(const row of t.rows){for(const cell of row.cells)delete cell.dataset.bkGridHidden;if(row.cells.length===1&&row.cells[0].classList.contains('empty'))row.cells[0].colSpan=fields.length}}
 function captureWidths(t,p){if(!Object.keys(p.width).length&&!p.hidden.length){fields.forEach(([id],i)=>{const width=t.tHead.rows[0].cells[i].getBoundingClientRect().width;if(width>0)p.width[id]=clampWidth(width)})}}
 function syncHandles(t){for(const cell of t.tHead.rows[0].cells){const h=cell.querySelector?.('.bk-grid-resizer');if(h)h.setAttribute('aria-valuenow',clampWidth(cell.getBoundingClientRect().width))}}
 function apply(){
  const t=table();if(!t)return;
  if(mq.matches){clearLayout(t);return}
  const p=preferences(),custom=Object.keys(p.width).length>0||p.hidden.length>0;
  t.dataset.bkGridDensity=p.density;
  if(!custom){clearLayout(t);t.dataset.bkGridDensity=p.density;syncHandles(t);return}
  let cols=t.querySelector('colgroup[data-bk-grid-cols]');
  if(!cols){cols=make('colgroup');cols.dataset.bkGridCols='true';for(const ignored of fields)cols.append(make('col'));t.insertBefore(cols,t.tHead)}
  let total=0,visible=0;
  fields.forEach(([id,,,fallback],i)=>{const hide=p.hidden.includes(id),col=cols.children[i];col.style.width=(p.width[id]||fallback)+'px';col.style.display=hide?'none':'';if(!hide){total+=p.width[id]||fallback;visible++}
   for(const row of t.rows){if(row.cells.length!==fields.length)continue;row.cells[i].dataset.bkGridHidden=hide?'true':'false'}
  });
  for(const row of t.rows)if(row.cells.length===1&&row.cells[0].classList.contains('empty'))row.cells[0].colSpan=visible;
  t.style.width=total+'px';t.style.minWidth=total+'px';t.style.tableLayout='fixed';syncHandles(t);
 }
 function close(restore=true){if(!menu)return;menu.remove();menu=null;if(restore&&opener?.isConnected)opener.focus();opener=null}
 function show(target,index=-1,point=null){
  const t=table();if(!t||mq.matches)return;close(false);opener=target;
  const p=preferences(),box=make('div','bk-order-grid-menu');box.setAttribute('role','dialog');box.setAttribute('aria-label',tr('Tablo görünümü','Table view'));box.tabIndex=-1;
  const title=make('strong','bk-order-grid-title',tr('Tablo görünümü','Table view'));box.append(title);
  const all=make('div','bk-grid-options');box.append(all);
  for(const [id,tl,el,def,required] of fields){
   const row=make('div','bk-grid-option'), label=make('label','bk-grid-check'),c=make('input');c.type='checkbox';c.checked=!p.hidden.includes(id);c.disabled=required;
   c.addEventListener('change',()=>{const q=preferences();captureWidths(t,q);q.hidden=q.hidden.filter(x=>x!==id);if(!c.checked)q.hidden.push(id);save(q)});
   label.append(c,document.createTextNode(tr(tl,el)));row.append(label);
   const w=make('input');w.type='number';w.min='72';w.max='700';w.value=p.width[id]||clampWidth(t.tHead.rows[0].cells[fields.findIndex(f=>f[0]===id)].getBoundingClientRect().width)||def;w.setAttribute('aria-label',tr(tl+' genişliği',el+' width'));w.addEventListener('change',()=>{const q=preferences();captureWidths(t,q);q.width[id]=clampWidth(w.value);w.value=q.width[id];save(q)});row.append(w);all.append(row);
  }
  const d=make('label','bk-grid-density',tr('Satır aralığı','Row spacing')),sel=make('select');for(const [v,a,b] of [['normal','Normal','Normal'],['compact','Sık','Compact'],['relaxed','Geniş','Relaxed']]){const o=make('option','',tr(a,b));o.value=v;sel.append(o)}sel.value=p.density;sel.addEventListener('change',()=>{const q=preferences();q.density=sel.value;save(q)});d.append(sel);box.append(d);
  const actions=make('div','bk-grid-actions');actions.append(button(tr('Varsayılana dön','Reset'),()=>{save(normal(null));close();}),button(tr('Kapat','Close'),()=>close()));box.append(actions);
  document.body.append(box);menu=box;const r=target.getBoundingClientRect(),x=point?.x??r.left,y=point?.y??r.bottom;box.style.left=Math.max(8,Math.min(x,innerWidth-box.offsetWidth-8))+'px';box.style.top=Math.max(8,Math.min(y,innerHeight-box.offsetHeight-8))+'px';
  const row=all.children[index];(row?.querySelector('input[type=number]')||box).focus();
 }
 function mount(){
  scheduled=false;const t=table();if(!t){close(false);activeTable=null;return}
  if(activeTable!==t){close(false);activeTable=t;
   const toolbar=t.closest('.card')?.querySelector('.toolbar');
   if(toolbar&&!toolbar.querySelector('.bk-order-grid-trigger')){const b=button(tr('Tablo görünümü','Table view'),()=>show(b));b.classList.add('bk-order-grid-trigger');b.setAttribute('aria-haspopup','dialog');toolbar.append(b)}
   for(let i=0;i<fields.length;i++){const th=t.tHead.rows[0].cells[i],id=fields[i][0],h=make('span','bk-grid-resizer');th.tabIndex=0;h.tabIndex=0;h.setAttribute('role','separator');h.setAttribute('aria-orientation','vertical');h.setAttribute('aria-valuemin','72');h.setAttribute('aria-valuemax','700');h.setAttribute('aria-label',tr(fields[i][1]+' sütun genişliği',fields[i][2]+' column width'));h.title=tr('Sütun genişliği: sürükle veya ok tuşları','Column width: drag or use arrow keys');th.append(h);
    h.addEventListener('keydown',e=>{if(mq.matches||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();e.stopPropagation();const p=preferences(),w=th.getBoundingClientRect().width;captureWidths(t,p);p.width[id]=clampWidth(w+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?20:5));save(p)});
    h.addEventListener('pointerdown',e=>{if(mq.matches||e.button!==0)return;e.preventDefault();e.stopPropagation();const start=e.clientX,w=th.getBoundingClientRect().width,p=preferences();captureWidths(t,p);h.setPointerCapture(e.pointerId);h.dataset.dragging='true';
     const move=ev=>{p.width[id]=clampWidth(w+ev.clientX-start);apply()};const end=()=>{delete h.dataset.dragging;h.removeEventListener('pointermove',move);h.removeEventListener('pointerup',end);h.removeEventListener('pointercancel',end);save(p)};h.addEventListener('pointermove',move);h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end)
    })
   }
  }
  apply()
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(mount)}}
 function contextHeader(target,selection){
  const cell=target.closest?.('#orderTable :is(thead th,tbody td)'),t=table();
  if(!cell||!t||cell.closest('table')!==t||cell.parentElement.cells.length!==fields.length||target.closest('a,button,input,select,textarea,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="link"]'))return null;
  if(selection&&!selection.isCollapsed&&selection.anchorNode&&t.contains(selection.anchorNode))return null;
  return t.tHead.rows[0].cells[cell.cellIndex]||null;
 }
 content.addEventListener('contextmenu',e=>{if(mq.matches)return;const th=contextHeader(e.target,window.getSelection());if(th){e.preventDefault();show(th,th.cellIndex,{x:e.clientX,y:e.clientY})}});
 document.addEventListener('keydown',e=>{if(menu&&e.key==='Escape'){e.preventDefault();close();return}const th=e.target.closest?.('#orderTable thead th');if(th&&!mq.matches&&(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))){e.preventDefault();show(th,th.cellIndex)}});
 document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!opener?.contains(e.target))close(false)});
 mq.addEventListener('change',()=>{close(false);schedule()});
 new MutationObserver(schedule).observe(content,{subtree:true,childList:true});schedule();
})();
