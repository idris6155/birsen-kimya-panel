/* Opt-in record-list visual preferences only. Never writes records or server state. */
(() => {
 'use strict';
 const tr=(a,b)=>typeof panelTr==='function'?panelTr(a,b):a;
 const selector='table[data-bk-grid-key][data-bk-grid-columns]';
 const validKey=k=>typeof k==='string'&&/^[a-z0-9-]{1,60}$/.test(k);
 const clampWidth=value=>Math.min(700,Math.max(72,Math.round(Number(value)||0)));
 const ordersDefaults=[240,185,130,125,120,120,110,145];
 function describe(t){
  const key=t.dataset.bkGridKey,keys=(t.dataset.bkGridColumns||'').split(','),heads=t.tHead?.rows;
  if(!validKey(key)||heads?.length!==1||heads[0].cells.length!==keys.length||keys.length<2||t.tFoot||t.querySelector('colgroup:not([data-bk-grid-cols])'))return null;
  const fields=keys.map((raw,i)=>({id:raw.replace(/^!/,''),required:raw.startsWith('!'),index:i,label:heads[0].cells[i].textContent.trim(),fallback:key==='orders'?ordersDefaults[i]:145}));
  if(fields.some(f=>!validKey(f.id))||new Set(fields.map(f=>f.id)).size!==fields.length||!fields.some(f=>f.required)||Array.from(heads[0].cells).some(c=>c.colSpan!==1||c.rowSpan!==1))return null;
  if(Array.from(t.tBodies).some(body=>Array.from(body.rows).some(row=>!emptyRow(row,fields.length)&& (row.cells.length!==fields.length||Array.from(row.cells).some(c=>c.colSpan!==1||c.rowSpan!==1||c.matches('th'))))))return null;
  return {key,fields};
 }
 function emptyRow(row,n){return row.cells.length===1&&row.cells[0].colSpan>=1&&(row.cells[0].classList.contains('empty')||row.cells[0].colSpan===n||row.cells[0].dataset.bkGridEmpty==='true')}
 function normal(raw,fields){
  const width={},hidden=[],required=new Set(fields.filter(f=>f.required).map(f=>f.id));
  for(const [id,v] of Object.entries(raw?.width||{}))if(validKey(id)&&Number.isFinite(v)&&v>0)width[id]=clampWidth(v);
  for(const id of Array.isArray(raw?.hidden)?raw.hidden:[])if(typeof id==='string'&&validKey(id)&&!required.has(id)&&!hidden.includes(id))hidden.push(id);
  return {width,hidden,density:raw?.density==='compact'?'compact':raw?.density==='relaxed'?'relaxed':'normal'};
 }
 function prefKey(owner,key){return owner?(key==='orders'?'bk-order-grid-v1:'+owner:'bk-record-grid-v1:'+owner+':'+key):null}
 const owner=()=>{try{return session?.user?.id||null}catch{return null}};
 let currentOwner=null;const memory=new Map();
 function preferences(g){
  const id=owner();if(id!==currentOwner){memory.clear();currentOwner=id}
  if(!memory.has(g.key)){let raw=null;try{const k=prefKey(id,g.key);if(k)raw=JSON.parse(localStorage.getItem(k)||'null')}catch{}memory.set(g.key,normal(raw,g.fields))}
  const p=normal(memory.get(g.key),g.fields);memory.set(g.key,p);return p;
 }
 function save(g,p){const id=owner();if(id!==currentOwner){memory.clear();currentOwner=id;return}p=normal(p,g.fields);memory.set(g.key,p);try{const k=prefKey(id,g.key);if(k)localStorage.setItem(k,JSON.stringify(p))}catch{};for(const other of mounted.values())if(other.t.isConnected&&other.key===g.key)apply(other)}
 const mq=matchMedia('(max-width:780px)'),content=document.getElementById('content');if(!content)return;
 const make=(tag,cls,label)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(label!==undefined)x.textContent=label;return x};
 const button=(label,handler)=>{const b=make('button','btn',label);b.type='button';b.addEventListener('click',handler);return b};
 const mounted=new Map();let menu=null,opener=null,menuGrid=null,scheduled=false;
 function clearLayout(g){const {t,fields}=g;for(const k of ['width','min-width','table-layout']){const [v,p]=g.original[k];if(v)t.style.setProperty(k,v,p);else t.style.removeProperty(k)}
  delete t.dataset.bkGridDensity;delete t.dataset.bkGridCustom;t.querySelector('colgroup[data-bk-grid-cols]')?.remove();
  for(const row of t.rows)for(const cell of row.cells){delete cell.dataset.bkGridHidden;if(cell.dataset.bkGridEmpty==='true'){cell.colSpan=fields.length;delete cell.dataset.bkGridEmpty}}
 }
 function captureWidths(g,p){const {t,fields}=g;if(!fields.some(f=>p.width[f.id]||p.hidden.includes(f.id)))for(const f of fields){const w=t.tHead.rows[0].cells[f.index].getBoundingClientRect().width;if(w>0)p.width[f.id]=clampWidth(w)}}
 function syncHandles(g){for(const c of g.t.tHead.rows[0].cells){const h=c.querySelector('.bk-grid-resizer');if(h){h.setAttribute('aria-valuenow',clampWidth(c.getBoundingClientRect().width));h.setAttribute('aria-label',(c.textContent.trim()||tr('İşlem','Action'))+' '+tr('sütun genişliği','column width'))}}}
 function apply(g){
  const {t,fields}=g;if(mq.matches){clearLayout(g);return}
  const p=preferences(g),custom=fields.some(f=>p.width[f.id]||p.hidden.includes(f.id)),hidden=f=>!f.required&&p.hidden.includes(f.id);
  t.dataset.bkGridDensity=p.density;
  if(!custom){clearLayout(g);t.dataset.bkGridDensity=p.density;syncHandles(g);return}
  let cols=t.querySelector('colgroup[data-bk-grid-cols]');if(!cols){cols=make('colgroup');cols.dataset.bkGridCols='true';for(const f of fields)cols.append(make('col'));t.insertBefore(cols,t.tHead)}
  let total=0,visible=0;
  for(const f of fields){const hide=hidden(f),width=p.width[f.id]||f.fallback,col=cols.children[f.index];col.style.width=width+'px';col.style.display=hide?'none':'';if(!hide){total+=width;visible++}
   for(const row of t.rows)if(row.cells.length===fields.length)row.cells[f.index].dataset.bkGridHidden=hide?'true':'false'
  }
  for(const row of t.rows)if(emptyRow(row,fields.length)){row.cells[0].dataset.bkGridEmpty='true';row.cells[0].colSpan=visible}
  t.dataset.bkGridCustom='true';t.style.setProperty('width',total+'px','important');t.style.setProperty('min-width',total+'px','important');t.style.setProperty('table-layout','fixed','important');syncHandles(g)
 }
 function close(restore=true){if(!menu)return;menu.remove();menu=null;menuGrid=null;if(restore&&opener?.isConnected)opener.focus();opener=null}
 function show(g,target,index=-1,point=null){
  if(mq.matches||!g.t.isConnected)return;close(false);opener=target;menuGrid=g;
  const p=preferences(g),box=make('div','bk-order-grid-menu');box.setAttribute('role','dialog');box.setAttribute('aria-label',tr('Tablo görünümü','Table view'));box.tabIndex=-1;
  box.append(make('strong','bk-order-grid-title',tr('Tablo görünümü','Table view')));const all=make('div','bk-grid-options');box.append(all);
  for(const f of g.fields){
   const {id,index,required}=f,labelText=g.t.tHead.rows[0].cells[index].textContent.trim()||tr('İşlem','Action');
   const row=make('div','bk-grid-option'),label=make('label','bk-grid-check'),c=make('input');c.type='checkbox';c.checked=!p.hidden.includes(id);c.disabled=required;
   c.addEventListener('change',()=>{const q=preferences(g);captureWidths(g,q);q.hidden=q.hidden.filter(x=>x!==id);if(!c.checked&&!required)q.hidden.push(id);save(g,q)});
   label.append(c,document.createTextNode(labelText));row.append(label);
   const w=make('input');w.type='number';w.min='72';w.max='700';w.value=p.width[id]||clampWidth(g.t.tHead.rows[0].cells[index].getBoundingClientRect().width)||f.fallback;w.setAttribute('aria-label',labelText+' '+tr('genişliği','width'));w.addEventListener('change',()=>{const q=preferences(g);captureWidths(g,q);q.width[id]=clampWidth(w.value);w.value=q.width[id];save(g,q)});row.append(w);all.append(row);
  }
  const d=make('label','bk-grid-density',tr('Satır aralığı','Row spacing')),sel=make('select');for(const [v,a,b] of [['normal','Normal','Normal'],['compact','Sık','Compact'],['relaxed','Geniş','Relaxed']]){const o=make('option','',tr(a,b));o.value=v;sel.append(o)}sel.value=p.density;sel.addEventListener('change',()=>{const q=preferences(g);q.density=sel.value;save(g,q)});d.append(sel);box.append(d);
  const actions=make('div','bk-grid-actions');actions.append(button(tr('Varsayılana dön','Reset'),()=>{save(g,normal(null,g.fields));close()}),button(tr('Kapat','Close'),()=>close()));box.append(actions);
  document.body.append(box);menu=box;const r=target.getBoundingClientRect(),x=point?.x??r.left,y=point?.y??r.bottom;box.style.left=Math.max(8,Math.min(x,innerWidth-box.offsetWidth-8))+'px';box.style.top=Math.max(8,Math.min(y,innerHeight-box.offsetHeight-8))+'px';
  (all.children[index]?.querySelector('input[type=number]')||box).focus();
 }
 function mountGrid(t){
  const desc=describe(t);if(!desc)return null;
  const g={...desc,t,original:Object.fromEntries(['width','min-width','table-layout'].map(k=>[k,[t.style.getPropertyValue(k),t.style.getPropertyPriority(k)]]))};mounted.set(t,g);t.dataset.bkGridActive='true';
  if(g.key==='orders'){
   const toolbar=t.closest('.card')?.querySelector('.toolbar');
   if(toolbar&&!toolbar.querySelector('.bk-order-grid-trigger')){const b=button(tr('Tablo görünümü','Table view'),()=>{const live=[...mounted.values()].find(x=>x.key==='orders'&&x.t.isConnected);if(live)show(live,b)});b.classList.add('bk-order-grid-trigger');b.setAttribute('aria-haspopup','dialog');toolbar.append(b)}
  }
  for(const f of g.fields){const th=t.tHead.rows[0].cells[f.index],h=make('span','bk-grid-resizer');if(!th.hasAttribute('tabindex'))th.tabIndex=0;h.tabIndex=0;h.setAttribute('role','separator');h.setAttribute('aria-orientation','vertical');h.setAttribute('aria-valuemin','72');h.setAttribute('aria-valuemax','700');h.title=tr('Sütun genişliği: sürükle veya ok tuşları','Column width: drag or use arrow keys');th.append(h);
   h.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
   h.addEventListener('keydown',e=>{if(mq.matches||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();e.stopPropagation();const p=preferences(g),w=th.getBoundingClientRect().width;captureWidths(g,p);p.width[f.id]=clampWidth(w+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?20:5));save(g,p)});
   h.addEventListener('pointerdown',e=>{if(mq.matches||e.button!==0)return;e.preventDefault();e.stopPropagation();const start=e.clientX,w=th.getBoundingClientRect().width,p=preferences(g),dragOwner=owner();captureWidths(g,p);h.setPointerCapture(e.pointerId);h.dataset.dragging='true';
    const move=ev=>{if(owner()!==dragOwner)return;p.width[f.id]=clampWidth(w+ev.clientX-start);memory.set(g.key,normal(p,g.fields));apply(g)};const end=()=>{delete h.dataset.dragging;h.removeEventListener('pointermove',move);h.removeEventListener('pointerup',end);h.removeEventListener('pointercancel',end);if(owner()===dragOwner)save(g,p)};h.addEventListener('pointermove',move);h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end)
   });
  }
  return g;
 }
 function mount(){
  scheduled=false;for(const [t,g] of mounted)if(!t.isConnected||!content.contains(t)){mounted.delete(t);if(menuGrid===g)close(false)}
  if(mq.matches){for(const g of mounted.values())apply(g);return}
  for(const t of content.querySelectorAll(selector)){const g=mounted.get(t)||mountGrid(t);if(g)apply(g)}
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(mount)}}
 function contextHeader(target,selection){
  const cell=target.closest?.('thead th,tbody td'),t=cell?.closest('table'),g=mounted.get(t);
  if(!cell||!g||cell.parentElement.cells.length!==g.fields.length||target.closest('a,button,input,select,textarea,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="link"]'))return null;
  if(selection&&!selection.isCollapsed&&selection.anchorNode&&t.contains(selection.anchorNode))return null;
  const th=t.tHead.rows[0].cells[cell.cellIndex];return th?{g,th}:null;
 }
 content.addEventListener('contextmenu',e=>{if(mq.matches)return;const hit=contextHeader(e.target,window.getSelection());if(hit){e.preventDefault();show(hit.g,hit.th,hit.th.cellIndex,{x:e.clientX,y:e.clientY})}});
 document.addEventListener('keydown',e=>{if(menu&&e.key==='Escape'){e.preventDefault();close();return}if(!mq.matches&&(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))){const hit=contextHeader(e.target,null);if(hit){e.preventDefault();show(hit.g,hit.th,hit.th.cellIndex)}}});
 document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!opener?.contains(e.target))close(false)});
 mq.addEventListener('change',()=>{close(false);schedule()});new MutationObserver(schedule).observe(content,{subtree:true,childList:true});schedule();
})();
