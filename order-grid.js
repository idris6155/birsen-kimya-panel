/* Opt-in spreadsheet controls. Explicit Enter saves validated fields through revision-checked record workflow. */
(() => {
 'use strict';
 const tr=(a,b)=>typeof panelTr==='function'?panelTr(a,b):a;
 const selector='table[data-bk-grid-key][data-bk-grid-columns]';
 const validKey=k=>typeof k==='string'&&/^[a-z0-9-]{1,60}$/.test(k);
 const clampWidth=value=>Math.min(700,Math.max(72,Math.round(Number(value)||0)));
 const columnWidth=(id,value)=>id==='row-number'?Math.min(180,Math.max(38,Math.round(Number(value)||0))):clampWidth(value);
 const ordersDefaults=[240,185,130,125,120,120,110,145];
 const writeRole=()=>!!owner()&&['admin','editor'].includes(memberRole);
 const editKinds={'orders':'orders','freight-quotes':'quotes','forwarder-contacts':'contacts','label-stock':'labels','crm-customers':'customers','crm-prospects':'customers','crm-opportunities':'opportunities','crm-activities':'crm_activities','crm-detail-activities':'crm_activities','crm-detail-opportunities':'opportunities','products-all':'products'};
 const actionGrids=new Set(['forwarder-contacts','crm-customers','crm-prospects','crm-opportunities','crm-followups','products-all','products-country']);
 const actionCodes=new Set(['new-doc-customer','new-activity','new-opportunity','new-doc-opportunity','crm-edit','crm-edit-record','catalog-country']);
 function knownButton(b){return b.matches('button')&&(actionCodes.has(b.dataset.bk)||b.hasAttribute('data-bk-record-edit')||b.hasAttribute('data-bk-record-delete')||b.hasAttribute('data-bk-mail-recipient'))}
 function actionColumn(t,fields,key){if(!actionGrids.has(key))return;const f=fields.find(x=>['actions','settings'].includes(x.id));if(!f)return;const rows=Array.from(t.tBodies).flatMap(b=>Array.from(b.rows)).filter(r=>!emptyRow(r,fields.length));if(!rows.length)return;for(const r of rows){const c=r.cells[f.index],bs=Array.from(c.querySelectorAll('button'));if(c.querySelector('a,input,select,textarea,[role="button"],[role="link"]')||!bs.every(knownButton))return;if(String(c.textContent).replace(/\s+/g,'')!==bs.map(b=>String(b.textContent).replace(/\s+/g,'')).join(''))return;}f.contextOnly=true;}

 function describe(t){
  const key=t.dataset.bkGridKey,keys=(t.dataset.bkGridColumns||'').split(','),heads=t.tHead?.rows;
  if(!validKey(key)||heads?.length!==1||heads[0].cells.length!==keys.length||keys.length<2||t.tFoot||t.querySelector('colgroup:not([data-bk-grid-cols])'))return null;
  const fields=keys.map((raw,i)=>({id:raw.replace(/^!/,''),required:raw.startsWith('!'),index:i,label:heads[0].cells[i].textContent.trim(),fallback:raw.replace(/^!/,'')==='row-number'?42:key==='orders'?ordersDefaults[i]:145}));
  if(fields.some(f=>!validKey(f.id))||new Set(fields.map(f=>f.id)).size!==fields.length||!fields.some(f=>f.required)||Array.from(heads[0].cells).some(c=>c.colSpan!==1||c.rowSpan!==1))return null;
  if(Array.from(t.tBodies).some(body=>Array.from(body.rows).some(row=>!emptyRow(row,fields.length)&& (row.cells.length!==fields.length||Array.from(row.cells).some(c=>c.colSpan!==1||c.rowSpan!==1||c.matches('th'))))))return null;
  actionColumn(t,fields,key);return {key,fields};
 }
 function emptyRow(row,n){return row.cells.length===1&&row.cells[0].colSpan>=1&&(row.cells[0].classList.contains('empty')||row.cells[0].colSpan===n||row.cells[0].dataset.bkGridEmpty==='true')}
 function normal(raw,fields){
  const width={},hidden=[],order=[],known=new Map(fields.map(f=>[f.id,f])),required=new Set(fields.filter(f=>f.required).map(f=>f.id));
  for(const [id,v] of Object.entries(raw?.width||{}))if(known.has(id)&&!known.get(id).contextOnly&&Number.isFinite(v)&&v>0&&(id!=='row-number'||Array.isArray(raw?.order)))width[id]=columnWidth(id,v);
  for(const id of Array.isArray(raw?.hidden)?raw.hidden:[])if(typeof id==='string'&&known.has(id)&&!known.get(id).contextOnly&&!required.has(id)&&!hidden.includes(id))hidden.push(id);
  for(const id of Array.isArray(raw?.order)?raw.order:[])if(known.has(id)&&id!=='row-number'&&!known.get(id).contextOnly&&!order.includes(id))order.push(id);
  return {width,hidden,order,density:raw?.density==='compact'?'compact':raw?.density==='relaxed'?'relaxed':'normal'};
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
 const mounted=new Map();let menu=null,opener=null,menuGrid=null,scheduled=false,press=null,suppressClickUntil=0;
 function clearLayout(g){const {t,fields}=g;for(const k of ['width','min-width','table-layout']){const [v,p]=g.original[k];if(v)t.style.setProperty(k,v,p);else t.style.removeProperty(k)}
  delete t.dataset.bkGridDensity;delete t.dataset.bkGridCustom;t.querySelector('colgroup[data-bk-grid-cols]')?.remove();
  for(const row of t.rows)for(const cell of row.cells){delete cell.dataset.bkGridHidden;if(cell.dataset.bkGridEmpty==='true'){cell.colSpan=fields.filter(f=>!f.contextOnly).length;delete cell.dataset.bkGridEmpty}}
 }
 function captureWidths(g,p){const {t,fields}=g;if(!fields.some(f=>p.width[f.id]||p.hidden.includes(f.id)))for(const f of fields){const w=t.tHead.rows[0].cells[f.index].getBoundingClientRect().width;if(w>0)p.width[f.id]=columnWidth(f.id,w)}}
 function syncHandles(g){for(const c of g.t.tHead.rows[0].cells){const h=c.querySelector('.bk-grid-resizer');if(h){h.setAttribute('aria-valuenow',columnWidth(g.fields[c.cellIndex]?.id,c.getBoundingClientRect().width));h.setAttribute('aria-label',(c.textContent.trim()||tr('İşlem','Action'))+' '+tr('sütun genişliği','column width'))}}}

 const canColumnOrder=g=>dragKeys.has(g.key);
 function columnSequence(g,p){
  const base=g.baseFields||g.fields,regular=base.filter(f=>!f.contextOnly&&f.id!=='row-number'),map=new Map(regular.map(f=>[f.id,f])),selected=[];
  if(canColumnOrder(g))for(const id of p.order||[])if(map.has(id)&&!selected.includes(map.get(id)))selected.push(map.get(id));
  return [...base.filter(f=>f.id==='row-number'),...selected,...regular.filter(f=>!selected.includes(f)),...base.filter(f=>f.contextOnly)]
 }
 function applyColumnOrder(g,p){
  const seq=columnSequence(g,p);if(seq.length!==g.fields.length||seq.every((f,i)=>f===g.fields[i]))return;
  const indices=new Map(g.fields.map(f=>[f.id,f.index]));
  for(const row of g.t.rows){if(row.cells.length!==seq.length||emptyRow(row,seq.length))continue;const cells=Array.from(row.cells);for(const f of seq)row.append(cells[indices.get(f.id)]);
   if(row.parentElement?.tagName==='TBODY'){const first=row.cells[0],drag=row.querySelector('.bk-grid-drag-handle'),touch=row.querySelector('.bk-grid-touch-action');if(drag)first.prepend(drag);if(touch)first.append(touch)}
  }
  g.fields=seq;seq.forEach((f,i)=>{f.index=i});g.t.querySelector('colgroup[data-bk-grid-cols]')?.remove();renumber(g)
 }
 function moveDisplayColumn(g,source,dest,after=false){
  if(!canColumnOrder(g)||mq.matches||!owner()||edit||saveBusy||!source||!dest||source===dest||source.contextOnly||dest.contextOnly||source.id==='row-number'||dest.id==='row-number')return false;
  const p=preferences(g),ids=g.fields.filter(f=>!f.contextOnly&&f.id!=='row-number').map(f=>f.id).filter(id=>id!==source.id),i=ids.indexOf(dest.id);if(i<0)return false;
  rememberView(g);clearRange();rangeAnchor=null;ids.splice(i+(after?1:0),0,source.id);p.order=ids;save(g,p);toast(tr('Sütun sırası bu tarayıcıda kişisel görünümünüze kaydedildi.','Column order saved to your personal view on this browser.'));return true
 }
 let columnDrag=null;
 function clearColumnDrag(){if(!columnDrag)return;for(const th of columnDrag.g.t.tHead.rows[0].cells){delete th.dataset.bkColumnDrop;delete th.dataset.bkColumnDragging}columnDrag=null}
 function installColumnDrag(g,f,th){
  if(!canColumnOrder(g)||f.contextOnly||f.id==='row-number')return;
  const handle=make('button','bk-grid-column-handle');handle.type='button';handle.draggable=true;handle.setAttribute('aria-label',f.label+' · '+tr('Sütunu taşı. Sol veya sağ ok.','Move column. Left or Right arrow.'));handle.title=tr('Sürükle veya ←/→ ile sütunu taşı','Drag or ←/→ to move column');th.prepend(handle);
  handle.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
  handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();const fields=g.fields.filter(x=>!x.contextOnly&&x.id!=='row-number'&&g.t.tHead.rows[0].cells[x.index].dataset.bkGridHidden!=='true'),i=fields.indexOf(f),right=e.key==='ArrowRight',dest=fields[i+(right?1:-1)];if(dest&&moveDisplayColumn(g,f,dest,right))handle.focus({preventScroll:true})});
  handle.addEventListener('dragstart',e=>{clearColumnDrag();if(mq.matches||edit||saveBusy||!owner()){e.preventDefault();return}columnDrag={g,f,uid:owner()};th.dataset.bkColumnDragging='true';if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','birsen-view-column')}});
  handle.addEventListener('dragend',clearColumnDrag);
  th.addEventListener('dragover',e=>{if(!columnDrag||columnDrag.g!==g||columnDrag.f===f||columnDrag.uid!==owner())return;e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';for(const h of g.t.tHead.rows[0].cells)delete h.dataset.bkColumnDrop;const b=th.getBoundingClientRect();th.dataset.bkColumnDrop=e.clientX>b.left+b.width/2?'after':'before'});
  th.addEventListener('drop',e=>{if(!columnDrag||columnDrag.g!==g||columnDrag.uid!==owner())return;e.preventDefault();e.stopPropagation();const src=columnDrag.f,after=th.dataset.bkColumnDrop==='after';clearColumnDrag();moveDisplayColumn(g,src,f,after)})
 }
 function placeRowHandles(g,p){const first=g.fields.find(f=>!f.contextOnly&&(f.required||!(p.hidden||[]).includes(f.id)));if(!first)return;for(const row of rowsOf(g)){const c=row.cells[first.index],drag=row.querySelector('.bk-grid-drag-handle'),touch=row.querySelector('.bk-grid-touch-action');if(drag&&drag.parentElement!==c)c.prepend(drag);if(touch&&touch.parentElement!==c)c.append(touch)}}
 function apply(g){
  const {t}=g;if(mq.matches){applyColumnOrder(g,{order:[]});placeRowHandles(g,{hidden:[]});clearLayout(g);return}
  const p=preferences(g);applyColumnOrder(g,p);placeRowHandles(g,p);const fields=g.fields,custom=fields.some(f=>!f.contextOnly&&(p.width[f.id]||p.hidden.includes(f.id))),hidden=f=>f.contextOnly||(!f.required&&p.hidden.includes(f.id));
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

 let gridSearch=null;
 function searchCells(g,query){
  const q=String(query||'').trim().toLocaleLowerCase(locale());if(!q)return [];
  return visibleCells(g).filter(cell=>usefulField(g.fields[cell.cellIndex])&&cellText(cell).toLocaleLowerCase(locale()).includes(q))
 }
 function clearSearchHits(g){for(const row of rowsOf(g))for(const c of row.cells){delete c.dataset.bkGridSearchHit;delete c.dataset.bkGridSearchCurrent}}
 function closeGridSearch(restore=true){if(!gridSearch)return;const x=gridSearch;gridSearch=null;clearSearchHits(x.g);x.bar.remove();if(restore&&x.anchor?.isConnected)x.anchor.focus({preventScroll:true})}
 function paintGridSearch(x,direction=0){
  if(gridSearch!==x||!x.g.t.isConnected)return;const previous=x.current;clearSearchHits(x.g);const hits=searchCells(x.g,x.input.value);for(const c of hits)c.dataset.bkGridSearchHit='true';let i=hits.indexOf(previous);
  if(!hits.length){x.current=null;x.label.textContent=tr('0 eşleşme','0 matches');return}
  if(i<0)i=direction<0?hits.length-1:0;else if(direction)i=(i+direction+hits.length)%hits.length;
  x.current=hits[i];x.current.dataset.bkGridSearchCurrent='true';x.label.textContent=(i+1)+' / '+hits.length;try{x.current.scrollIntoView({block:'nearest',inline:'nearest'})}catch{}
 }
 function openGridSearch(g,anchor){
  if(!g?.t.isConnected||drawer||edit||saveBusy||document.querySelector('dialog[open]'))return false;
  if(gridSearch?.g===g){gridSearch.input.focus();gridSearch.input.select();return true}
  closeGridSearch(false);const bar=make('div','bk-grid-local-search'),input=make('input');input.type='search';input.placeholder=tr('Bu tabloda ara…','Find in this table…');input.setAttribute('aria-label',input.placeholder);const label=make('span','',tr('0 eşleşme','0 matches'));label.setAttribute('role','status');const x={g,bar,input,label,anchor,current:null};gridSearch=x;
  const bprev=button('↑',()=>paintGridSearch(x,-1)),bnext=button('↓',()=>paintGridSearch(x,1)),bclose=button('×',()=>closeGridSearch());bprev.setAttribute('aria-label',tr('Önceki eşleşme','Previous match'));bnext.setAttribute('aria-label',tr('Sonraki eşleşme','Next match'));bclose.setAttribute('aria-label',tr('Aramayı kapat','Close find'));
  bar.append(input,label,bprev,bnext,bclose);const frame=g.t.parentElement;frame.parentElement.insertBefore(bar,frame);input.addEventListener('input',()=>{x.current=null;paintGridSearch(x)});input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();paintGridSearch(x,e.shiftKey?-1:1)}if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeGridSearch()}});input.focus();return true
 }
 document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='f'||drawer||edit||saveBusy)return;
  if(gridSearch&&gridSearch.bar.contains(e.target)){e.preventDefault();gridSearch.input.focus();gridSearch.input.select();return}
  if(e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  const table=e.target.closest?.(selector),candidates=[...mounted.values()].filter(g=>g.t.isConnected&&content.contains(g.t)),g=mounted.get(table)||(candidates.length===1&&(content.contains(e.target)||e.target===document.body)?candidates[0]:null);
  if(g&&openGridSearch(g,e.target)){e.preventDefault();e.stopPropagation()}
 });
 function close(restore=true){if(!menu)return;menu.remove();menu=null;menuGrid=null;if(restore&&opener?.isConnected)opener.focus();opener=null}
 const cleanText=x=>String(x??'').replace(/\s+/g,' ').trim();
 const rowsOf=g=>Array.from(g.t.tBodies).flatMap(b=>Array.from(b.rows)).filter(r=>!emptyRow(r,g.fields.length));
 const cellText=c=>cleanText(c?.innerText??c?.textContent);
 const usefulField=f=>f&&!f.contextOnly&&!['row-number','actions','detail','settings','source','review','next'].includes(f.id);
 // Explicit field semantics; compound multi-currency columns cannot be compared safely.
 function sortMode(f,g){
  if(!usefulField(f)||['totals','amounts','approved-price'].includes(f.id))return null;
  const id=f.id||'',key=g?.key||'';
  if(/^(date|dates|loading|eta|etd|cutoff|free-until|valid-until|followup|last-order|order-date)$/.test(id))return 'date';
  if(key==='sales-product-totals'&&id==='product'||/^(price|amount|sale|sales|cost|source-cost|source-selling|extras|discounts|line-total|order-total|difference)$/.test(id))return 'money';
  if(/^(count|orders|weight|quantity|sales-quantity|tonnage|known-tonnes|completed|active|share|accounting|laboratory|total|reserved|available|minimum|pending|packages|documents|bags|tt|ft|priced|known)$/.test(id))return 'number';
  return 'text';
 }
 const canSort=(f,g)=>!!sortMode(f,g);
 const locale=()=>window.BKI18n?.locale?.()||'tr-TR';
 const collator=()=>new Intl.Collator(locale(),{numeric:true,sensitivity:'base'});
 function primaryText(cell){
  if(!cell)return '';
  const bold=cell.querySelectorAll?.('b,strong')||[];
  if(bold.length===1)return cellText(bold[0]);
  if(bold.length>1)return '';
  const direct=Array.from(cell.childNodes||[]).filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ');
  return cleanText(direct)||cellText(cell);
 }
 function dateValue(value){
  const t=cleanText(value);
  const a=t.match(/(?:^|[^\d])(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?(?!\d)/);
  const b=t.match(/(?:^|[^\d])(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?(?!\d)/);
  if(!a&&!b)return null;
  const m=a&&(!b||a.index<=b.index)?a:b,y=Number(m===a?m[1]:m[3]),mo=Number(m[2]),d=Number(m===a?m[3]:m[1]),h=Number(m[4]||0),mi=Number(m[5]||0),sec=Number(m[6]||0);
  if(y<1900||y>9999||mo<1||mo>12||d<1||d>31||h>23||mi>59||sec>59)return null;
  const stamp=Date.UTC(y,mo-1,d,h,mi,sec),v=new Date(stamp);
  return v.getUTCFullYear()===y&&v.getUTCMonth()===mo-1&&v.getUTCDate()===d?stamp:null;
 }
 function localNumber(value,loc=locale()){
  const raw=cleanText(value).replace(/−/g,'-');
  const parts=new Intl.NumberFormat(loc).formatToParts(1234567.89),decimal=parts.find(p=>p.type==='decimal')?.value||'.',group=parts.find(p=>p.type==='group')?.value||',';
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),dec=esc(decimal),sep=esc(group==='\u00a0'||group==='\u202f'?' ':group);
  if(!new RegExp('^[+-]?(?:\\d+|\\d{1,3}(?:'+sep+'\\d{3})+)(?:'+dec+'\\d+)?$').test(raw))return null;
  const normalized=raw.split(group==='\u00a0'||group==='\u202f'?' ':group).join('').replace(decimal,'.'),n=Number(normalized);
  return Number.isFinite(n)?n:null;
 }
 const currencyCode=s=>({ '$':'USD','€':'EUR','₺':'TRY','£':'GBP'})[s]||(/^[A-Z]{3}$/.test(s||'')?s:'');
 function quantityValue(text,loc=locale()){
  // Read one displayed value, never concatenate the digits of multiple amounts.
  const raw=cleanText(text).replace(/−/g,'-');
  const m=raw.match(/^(?:(USD|EUR|GBP|TRY|TL|[\$€₺£])\s*)?([+-]?[\d.,\s]+?)\s*(USD|EUR|GBP|TRY|TL|[A-Z]{3}|[\$€₺£]|kg|ton|MT|%|gün|days?|adet|pcs?)?$/);
  if(!m)return null;
  const n=localNumber(m[2],loc);if(n===null)return null;
  const unit=m[1]||m[3]||'',currency=unit==='TL'?'TRY':currencyCode(unit);
  return {n,currency,unit:currency?'':unit.toLocaleLowerCase('tr')};
 }
 function sortValue(g,f,row,mode){
  const cell=row.cells[f.index],text=cellText(cell);
  if(mode==='date')return dateValue(text);
  if(mode==='text')return text&&text!=='—'&&text!=='-'?text:null;
  let primary=primaryText(cell);
  // Pending/received is a documented pair: use the first, shown pending count.
  if(f.id==='pending')primary=primary.split('/')[0].trim();
  const q=quantityValue(primary);if(!q)return null;
  const sibling=id=>{const other=g.fields.find(k=>k.id===id);return other?cellText(row.cells[other.index]):''};
  if(mode==='money'){
   let currency=q.currency||currencyCode(sibling('currency'));
   if(!currency&&['orders','freight-quotes'].includes(g.key)&&f.id==='price')currency='USD';
   // Raw prices can represent different quote bases. Group rather than compare unlike bases.
   if(g.key==='freight-quotes'&&f.id==='price'){const record=liveRecord('quotes',row.dataset?.id),group=record&&quoteGroup(record);return group&&q.n>0?{group,n:q.n}:null}
   return {group:currency||'~',n:q.n};
  }
  const unit=q.unit||(['quantity','sales-quantity'].includes(f.id)?sibling('unit'):'');
  return {group:unit,n:q.n};
 }
 function sortCaption(f,g,dir){
  const mode=sortMode(f,g);
  if(mode==='date')return dir===1?tr(f.id==='dates'?'İlk tarih: eskiden yeniye':'Eskiden yeniye','Oldest first'):tr(f.id==='dates'?'İlk tarih: yeniden eskiye':'Yeniden eskiye','Newest first');
  if(mode==='money'){const quote=g?.key==='freight-quotes'&&f.id==='price';return dir===1?tr(quote?'Teklif türüne göre: düşükten yükseğe':'Para birimine göre: düşükten yükseğe','Group by currency / quote basis: low to high'):tr(quote?'Teklif türüne göre: yüksekten düşüğe':'Para birimine göre: yüksekten düşüğe','Group by currency / quote basis: high to low')}
  if(mode==='number'){if(f.id==='pending')return dir===1?tr('Bekleyen: küçükten büyüğe','Pending: low to high'):tr('Bekleyen: büyükten küçüğe','Pending: high to low');return dir===1?tr('Küçükten büyüğe','Low to high'):tr('Büyükten küçüğe','High to low')}
  return dir===1?tr('A–Z sırala','Sort A–Z'):tr('Z–A sırala','Sort Z–A');
 }
 function syncSortIndicators(g){
  if(!g.t.tHead)return;
  for(const f of g.fields){
   const th=g.t.tHead.rows[0].cells[f.index];
   if(!th?.dataset?.bkGridSortable)continue;
   const active=g.sort?.id===f.id,dir=active?g.sort.dir:0;
   th.setAttribute('aria-sort',active?(dir===1?'ascending':'descending'):'none');
   th.dataset.bkGridSortDirection=dir===1?'asc':dir===-1?'desc':'none';
   th.title=sortCaption(f,g,dir===1?-1:1);
   th.setAttribute('aria-label',f.label+' · '+th.title);
  }
 }
 function renumber(g){const f=g.fields.find(x=>x.id==='row-number');if(!f)return;let i=0;for(const r of rowsOf(g))if(!r.hidden&&r.dataset.bkGridFiltered!=='true'){const n=r.cells[f.index]?.querySelector('[data-bk-row-number]');if(n)n.textContent=String(++i)}}
 function clearTableFilter(g){for(const r of rowsOf(g))delete r.dataset.bkGridFiltered;g.quickFilter=null;g.filterNotice?.remove();g.filterNotice=null;renumber(g)}
 function filterTable(g,f,value){
  clearTableFilter(g);g.quickFilter={id:f.id,value};
  const rows=rowsOf(g);let shown=0;for(const r of rows){const yes=cellText(r.cells[f.index])===value;r.dataset.bkGridFiltered=yes?'false':'true';if(yes)shown++}renumber(g);
  const notice=make('div','bk-grid-filter-notice');notice.setAttribute('role','status');notice.append(make('span','',tr('Yalnız tablo görünümü: ','Table view only: ')+shown+'/'+rows.length+' · '+f.label+' = '+value+' · '+tr('Rapor ve toplamlar değişmez.','Reports and totals unchanged.')),button(tr('Filtreyi kaldır','Clear filter'),()=>clearTableFilter(g)));g.t.parentElement.insertBefore(notice,g.t);g.filterNotice=notice;
 }
 function resetSort(g){
  if(!g.sorted)return;
  for(const [body,rows] of g.originalRows)for(const r of rows)if(r.parentElement===body)body.append(r);
  g.sorted=false;g.sort=null;syncSortIndicators(g);renumber(g);
 }
 function sortTable(g,f,dir){
  const mode=sortMode(f,g);if(!mode)return;
  rememberView(g);clearRange();rangeAnchor=null;const compare=collator();manualIndicator(g,false);g.sorted=true;g.sort={id:f.id,dir};
  for(const body of g.t.tBodies){
   const rows=Array.from(body.rows),visible=r=>!r.hidden&&r.dataset?.bkGridFiltered!=='true'&&!emptyRow(r,g.fields.length);
   const originals=g.originalRows.find(([b])=>b===body)?.[1]||rows,order=new Map(originals.map((r,i)=>[r,i]));
   const sortable=rows.filter(visible).map((r,i)=>({r,i,v:sortValue(g,f,r,mode)}));
   sortable.sort((a,b)=>{
    if(a.v===null||b.v===null){if(a.v!==b.v)return a.v===null?1:-1}
    else{
     let diff=0;
     if(mode==='number'||mode==='money'){const ag=a.v.group.startsWith('~'),bg=b.v.group.startsWith('~');diff=(ag!==bg?(ag?1:-1):compare.compare(a.v.group,b.v.group))||dir*(a.v.n-b.v.n)}
     else diff=dir*(mode==='date'?a.v-b.v:compare.compare(a.v,b.v));
     if(diff)return diff;
    }
    return (order.get(a.r)??a.i)-(order.get(b.r)??b.i);
   });
   let i=0;for(const r of rows)body.append(visible(r)?sortable[i++].r:r);
  }
  syncSortIndicators(g);renumber(g);
 }
 function headerSort(g,f,e,th){
  if(!canSort(f,g)||!owner()||!g.t.isConnected)return;
  if(e.type==='keydown'&&(e.target!==th||!['Enter',' '].includes(e.key)))return;
  if(e.target.closest?.('a,button,input,select,textarea,.bk-grid-resizer,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="link"]'))return;
  if(e.type==='click'&&e.button!==undefined&&e.button!==0)return;
  if(e.type==='click'&&window.getSelection?.()&&!window.getSelection().isCollapsed)return;
  e.preventDefault();e.stopPropagation();
  sortTable(g,f,g.sort?.id===f.id&&g.sort.dir===1?-1:1);
 }
 async function copyCell(value){try{await navigator.clipboard.writeText(value);toast(tr('Hücre kopyalandı.','Cell copied.'))}catch{toast(tr('Panoya erişilemedi. Metni seçip kopyalayın.','Clipboard unavailable. Select the text to copy it.'))}}
 function liveRecord(type,id){try{return id&&Array.isArray(state[type])?state[type].find(o=>o.id===id&&!o.deletedAt&&!o.documentDeletedAt&&!o.__example):null}catch{return null}}

 const fieldRules={
 'freight-quotes':{line:['line','text'],price:['price','price'],tt:['tt','text'],ft:['ft','text'],cutoff:['cutoff','date'],'free-until':['freeUntil','date'],date:['date','date'],'valid-until':['validUntil','date']},
 orders:{line:['line','text'],loading:['loading','date']},
 'forwarder-contacts':{contact:['name','text']},'label-stock':{accounting:['accounting','stockPair'],laboratory:['laboratory','stockPair']},
 'crm-customers':{followup:['nextContact','date']},'crm-prospects':{followup:['nextContact','date']},
 'crm-activities':{subject:['subject','required'],note:['notes','note'],followup:['nextContact','date']},
 'crm-detail-activities':{subject:['subject','required'],note:['notes','note']},
 'crm-opportunities':{followup:['nextContact','date']},'crm-detail-opportunities':{followup:['nextContact','date']}
 };
 let edit=null,cellClipboard=null;
 const rowKind=(g,r)=>editKinds[g.key]===r?.dataset.row?editKinds[g.key]:null;
 const linkedQuote=r=>(state.orders||[]).some(o=>!o.deletedAt&&!o.documentDeletedAt&&o.quoteId===r.id);
 function orderLocked(r){return !!(r?.booking||r?.sourceDocumentId||r?.documentId||window.BK?.linkedOrderDocument?.(r)||['Yükleniyor','Yükleme yapıldı'].includes(r?.loadingStatus)||r?.etd&&r.etd<=localDate())}
 function eligible(g,row){
  const k=rowKind(g,row),r=k&&liveRecord(k,row.dataset.id);if(!k||!r||!writeRole()||r.archivedAt||window.BK?.crmRecordEnabled?.(k)===false)return null;
  if(k==='orders'&&orderLocked(r)||k==='quotes'&&linkedQuote(r))return null;
  if(revisionMap.get(rk(k,r.id))==null)return null;return {k,r};
 }
 function inlineRule(g,row,f){
  const ctx=eligible(g,row),rule=fieldRules[g.key]?.[f?.id];if(!ctx||!rule)return null;
  const [key,type]=rule;
  if(type==='stockPair'){const pack=Number(ctx.r.pack),keys=key==='accounting'?['lowerFull','lowerOpen']:['upperFull','upperOpen'];if(!Number.isSafeInteger(pack)||pack<1)return null;if(keys.some(k=>ctx.r[k]!=null&&!['string','number'].includes(typeof ctx.r[k])))return null;return {...ctx,key,type,keys,pack}}
  if(ctx.k==='orders'&&(ctx.r.quoteId||key==='loading'&&ctx.r.loadingStatus&&!['Planlandı','Belirtilmedi'].includes(ctx.r.loadingStatus)))return null;
  if(type==='price'&&(ctx.r.priceBasis!=='total'||ctx.r.currency!=='USD'))return null;
  const value=ctx.r[key];if(value!=null&&!['string','number'].includes(typeof value))return null;
  return {...ctx,key,type};
 }
 function validateInline(rule,value,record){
  const v=String(value??'').trim();
  if(rule.type==='date'){
   if(v&&(!/^\d{4}-\d{2}-\d{2}$/.test(v)||dateValue(v)===null))throw Error(tr('Geçerli tarih girin.','Enter a valid date.'));
   if(rule.k==='quotes'){const from=rule.key==='date'?v:record.date,to=rule.key==='validUntil'?v:record.validUntil;if(from&&to&&from>to)throw Error(tr('Geçerlilik, teklif tarihinden önce olamaz.','Validity cannot precede the quotation date.'))}return v;
  }
  if(rule.type==='price'){const n=Number(v);if(!v||!Number.isFinite(n)||n<=0||n>Number.MAX_SAFE_INTEGER)throw Error(tr('Pozitif toplam USD tutarı girin.','Enter a positive total USD amount.'));return n}
  if(rule.type==='required'&&!v)throw Error(tr('Bu alan zorunludur.','This field is required.'));
  if(v.length>(rule.type==='note'?4000:240))throw Error(tr('Değer çok uzun.','Value is too long.'));return v;
 }
 function finishEdit(restore=true){const x=edit;if(!x)return;edit=null;if(x.cell.isConnected){delete x.cell.dataset.bkInlineEdit;if(restore)x.cell.replaceChildren(...x.nodes);}}
 function clipboardFor(rule){return !!rule&&rule.type!=='stockPair'&&cellClipboard?.owner===owner()&&cellClipboard.role===memberRole&&cellClipboard.kind===rule.k&&cellClipboard.key===rule.key}
 function copyRaw(g,row,f,cut=false){
  const rule=inlineRule(g,row,f);if(!rule||rule.type==='stockPair')return false;
  const value=String(rule.r[rule.key]??'');if(cut&&(['required','price'].includes(rule.type)||!value))return false;
  rangeClipboard=null;cellClipboard={owner:owner(),role:memberRole,kind:rule.k,key:rule.key,value};
  if(cut){if(!startInline(g,row.cells[f.index],f,''))return false;void copyCell(value);toast(tr('Kesme taslağı açıldı. Enter ile boşalt, Esc ile vazgeç. Başka kayda atomik taşıma yapılmaz.','Cut draft: Enter clears, Esc cancels. No atomic cross-record move.'))}
  else void copyCell(value);return true;
 }
 function pasteRaw(g,row,f){const rule=inlineRule(g,row,f);if(!clipboardFor(rule))return false;try{validateInline(rule,cellClipboard.value,rule.r)}catch(e){toast(e.message);return false}return startInline(g,row.cells[f.index],f,cellClipboard.value)}
 function startInline(g,cell,f,initial){
  const row=cell?.closest('tbody tr'),rule=inlineRule(g,row,f);
  if(!rule||!cell.isConnected||saveBusy||drawer||document.querySelector('dialog[open]'))return false;
  if(rule.type==='stockPair')return startStockPair(g,cell,f,rule);
  if(edit){if(edit.busy)return false;finishEdit()}
  const input=make(rule.type==='note'?'textarea':'input','bk-grid-inline-input');
  if(input.tagName==='INPUT')input.type=rule.type==='date'?'date':rule.type==='price'?'number':'text';
  if(rule.type==='price'){input.min='0.01';input.step='any'}
  input.maxLength=rule.type==='note'?4000:240;input.value=initial===undefined?String(rule.r[rule.key]??''):String(initial);
  input.setAttribute('aria-label',f.label+' · '+tr('Enter kaydet, Esc iptal','Enter save, Esc cancel'));input.title=tr('Enter: kaydet · Esc: vazgeç','Enter: save · Esc: cancel');
  const x={g,cell,row,f,rule,input,nodes:[...cell.childNodes],uid:owner(),role:memberRole,rev:revisionMap.get(rk(rule.k,rule.r.id)),raw:rule.r[rule.key],busy:false};edit=x;cell.dataset.bkInlineEdit='true';cell.replaceChildren(input);
  async function commit(){
   if(edit!==x||x.busy)return;
   try{const now=inlineRule(g,row,f);if(!now||x.uid!==owner()||x.role!==memberRole||saveBusy||drawer||revisionMap.get(rk(rule.k,rule.r.id))!==x.rev||now.r[rule.key]!==x.raw)throw Error(tr('Kayıt değişti. Yenileyip tekrar düzenleyin.','Record changed. Refresh and edit again.'));
    const value=validateInline(now,input.value,now.r);if(String(value)===String(x.raw??'')){finishEdit();cell.focus();return}
    const payload={...now.r,[rule.key]:value};
    x.busy=true;saveBusy=true;input.disabled=true;const saved=await saveRecord(rule.k,payload,false,x.rev);rememberRecordUndo(x,saved,{[rule.key]:value});
    if(edit===x){finishEdit(false);if(owner()===x.uid){render();toast(tr('Hücre kaydedildi.','Cell saved.'))}}
   }catch(e){if(edit===x&&x.uid===owner()){input.disabled=false;input.focus();toast(String(e.message||e));}}
   finally{if(x.busy){x.busy=false;saveBusy=false}}
  }
  input.addEventListener('keydown',e=>{if(e.key==='Tab'&&!x.busy){finishEdit();if(focusStep(g,cell,e.shiftKey?-1:1)){e.preventDefault();e.stopImmediatePropagation()}else cell.focus();toast(tr('Enter kullanılmadı; değişiklik uygulanmadı.','Enter was not pressed; edit cancelled.'));return}if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!x.busy){finishEdit();cell.focus()}}else if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();e.stopImmediatePropagation();void commit()}});
  input.addEventListener('blur',()=>{if(edit===x&&!x.busy){finishEdit();toast(tr('Enter kullanılmadı; değişiklik uygulanmadı.','Enter was not pressed; edit cancelled.'))}});
  input.addEventListener('click',e=>e.stopPropagation());input.focus({preventScroll:true});if(input.tagName==='TEXTAREA'||input.type==='text')input.select?.();return true;
 }

 // Stock totals are derived: edit the two actual source counts, never infer package/open split.
 function validateStockPair(rule,values){
  if(!rule||rule.type!=='stockPair'||!Number.isSafeInteger(rule.pack)||rule.pack<1||values.length!==2)throw Error(tr('Paket içi adedi doğrulayın.','Verify labels per full package.'));
  const nums=values.map(raw=>{const s=String(raw??'').trim(),n=Number(s);if(!/^\d+$/.test(s)||!Number.isSafeInteger(n)||n<0)throw Error(tr('Tam paket ve açık adet için iki negatif olmayan tam sayı girin.','Enter two non-negative whole numbers for full packages and loose units.'));return n});
  if(!Number.isSafeInteger(nums[0]*rule.pack+nums[1]))throw Error(tr('Stok adedi çok büyük.','Stock count is too large.'));
  return {[rule.keys[0]]:nums[0],[rule.keys[1]]:nums[1]}
 }
 function startStockPair(g,cell,f,rule){
  if(edit){if(edit.busy)return false;finishEdit()}
  const row=cell.closest('tbody tr'),wrap=make('div','bk-grid-stock-pair'),fields=[],names=[tr('Tam paket','Full packages'),tr('Açık adet','Loose labels')];
  for(let i=0;i<2;i++){const label=make('label'),span=make('span','',names[i]),input=make('input','bk-grid-inline-input');input.type='number';input.min='0';input.step='1';input.inputMode='numeric';input.value=String(rule.r[rule.keys[i]]??'');input.setAttribute('aria-label',f.label+' · '+names[i]);label.append(span,input);wrap.append(label);fields.push(input)}
  const note=make('small','',tr('Paket: ','Pack: ')+rule.pack+' · '+tr('Enter kaydet, Esc iptal','Enter save, Esc cancel'));wrap.append(note);
  const x={g,cell,row,f,rule,nodes:[...cell.childNodes],uid:owner(),role:memberRole,rev:revisionMap.get(rk(rule.k,rule.r.id)),raw:rule.keys.map(k=>rule.r[k]),busy:false};edit=x;cell.dataset.bkInlineEdit='true';cell.replaceChildren(wrap);
  async function commit(){
   if(edit!==x||x.busy)return;
   try{const now=inlineRule(g,row,f);if(!now||now.type!=='stockPair'||x.uid!==owner()||x.role!==memberRole||saveBusy||drawer||revisionMap.get(rk(rule.k,rule.r.id))!==x.rev||now.pack!==rule.pack||now.keys.some((k,i)=>now.r[k]!==x.raw[i]))throw Error(tr('Kayıt değişti. Yenileyip tekrar düzenleyin.','Record changed. Refresh and edit again.'));
    const patch=validateStockPair(now,fields.map(i=>i.value));if(now.keys.every(k=>String(patch[k])===String(now.r[k]??''))){finishEdit();cell.focus();return}
    x.busy=true;saveBusy=true;fields.forEach(i=>i.disabled=true);const saved=await saveRecord(rule.k,{...now.r,...patch},false,x.rev);rememberRecordUndo(x,saved,patch);
    if(edit===x){finishEdit(false);if(owner()===x.uid){render();toast(tr('Stok sayımı kaydedildi. Toplam ve kullanılabilir stok yeniden hesaplandı.','Stock count saved; totals and available stock recalculated.'))}}
   }catch(e){if(edit===x&&x.uid===owner()){fields.forEach(i=>i.disabled=false);fields[0].focus();toast(String(e.message||e))}}
   finally{if(x.busy){x.busy=false;saveBusy=false}}
  }
  wrap.addEventListener('keydown',e=>{if(e.key==='Tab'&&!x.busy&&((e.shiftKey&&e.target===fields[0])||(!e.shiftKey&&e.target===fields[1]))){finishEdit();if(focusStep(g,cell,e.shiftKey?-1:1)){e.preventDefault();e.stopImmediatePropagation()}else cell.focus();toast(tr('Enter kullanılmadı; sayım değişmedi.','Enter was not pressed; stock count unchanged.'));return}if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!x.busy){finishEdit();cell.focus()}}else if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();void commit()}});
  wrap.addEventListener('focusout',e=>{if(edit===x&&!x.busy&&!wrap.contains(e.relatedTarget)){finishEdit();toast(tr('Enter kullanılmadı; sayım değişmedi.','Enter was not pressed; stock count unchanged.'))}});
  wrap.addEventListener('click',e=>e.stopPropagation());fields[0].focus({preventScroll:true});return true
 }
 function openEditRecord(g,row){const x=eligible(g,row);if(!x||drawer||saveBusy)return;openDrawer(x.k,x.r)}
 function newKind(g){const k=editKinds[g.key];return k&&writeRole()&&window.BK?.crmRecordEnabled?.(k)!==false?k:null}
 function openNewRecord(g,row){const k=newKind(g);if(!k||drawer||saveBusy)return;const source=row&&rowKind(g,row)===k?liveRecord(k,row.dataset.id):null,values=k==='quotes'&&source?{country:source.country,port:source.port}:k==='customers'?{status:'Yeni aday'}:k==='opportunities'?{customerId:source?.customerId||'',stage:'Yeni aday',currency:'USD'}:k==='crm_activities'?{customerId:source?.customerId||'',date:localDate(),channel:'E-posta'}:k==='products'?{currency:'USD',pack:25}:{};
  if(Object.keys(values).length&&window.BK?.openSeeded)window.BK.openSeeded(k,values);else openDrawer(k);
  toast(tr('Yeni kayıt taslağı. Kaydetmeden kayıt eklenmez.','New record draft; nothing is saved until Save.'));}
 function duplicateRecord(g,row){const x=eligible(g,row);if(!x||!['orders','quotes'].includes(x.k)||drawer||saveBusy||typeof window.BKWorkbench?.cloneRecord!=='function')return;openDrawer(x.k,x.r);if(drawer?.type===x.k&&drawer.id===x.r.id)window.BKWorkbench.cloneRecord()}
 function deleteRecord(g,row){const x=eligible(g,row);if(!x||memberRole!=='admin'||drawer||saveBusy)return;void window.BKRecordControls?.remove(x.k,x.r.id,revisionMap.get(rk(x.k,x.r.id)))}
 function hiddenCommands(g,row){const f=g.fields.find(x=>x.contextOnly);return f&&row?Array.from(row.cells[f.index].querySelectorAll('button')).filter(knownButton):[]}
 function buttonName(b){return cleanText(b.textContent)||b.getAttribute('title')||b.getAttribute('aria-label')||tr('İşlemi aç','Open action')}
 let rangeSelection=null,rangeAnchor=null,rangeClipboard=null,bulkOpen=null;
 const rangeFields=(g,row)=>g.fields.filter(f=>usefulField(f)&&row.cells[f.index]?.dataset.bkGridHidden!=='true');
 const rangeRows=g=>rowsOf(g).filter(r=>!r.hidden&&r.dataset.bkGridFiltered!=='true');
 function clearRange(){if(rangeSelection)for(const row of rowsOf(rangeSelection.g))for(const c of row.cells)delete c.dataset.bkGridRange;rangeSelection=null}
 function setRange(g,a,b,whole=false){
  if(!owner()||!g.t.isConnected||!a||!b||!g.t.contains(a)||!g.t.contains(b))return false;
  const rows=rangeRows(g),ar=rows.indexOf(a.closest('tbody tr')),br=rows.indexOf(b.closest('tbody tr'));if(ar<0||br<0)return false;
  const fields=rangeFields(g,rows[ar]),af=whole?0:fields.findIndex(f=>f.index===a.cellIndex),bf=whole?fields.length-1:fields.findIndex(f=>f.index===b.cellIndex);
  if(af<0||bf<0||!fields.length)return false;
  const rr=rows.slice(Math.min(ar,br),Math.max(ar,br)+1),ff=fields.slice(Math.min(af,bf),Math.max(af,bf)+1);
  if(rr.length*ff.length>500||rr.length>50){toast(tr('En fazla 50 satır ve 500 hücre seçin.','Select up to 50 rows and 500 cells.'));return false}
  clearRange();rangeSelection={g,rows:rr,fields:ff,uid:owner(),role:memberRole};rangeAnchor={g,cell:a};
  for(const r of rr)for(const f of ff)r.cells[f.index].dataset.bkGridRange='true';return true
 }
 const tsvCell=v=>{const x=String(v??'');return /[\t\n\r"]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x};
 async function copyRange(g){
  const x=rangeSelection;if(!x||x.g!==g||x.uid!==owner()||x.role!==memberRole)return false;
  const matrix=x.rows.map(r=>x.fields.map(f=>{const rule=inlineRule(g,r,f);return rule&&rule.type!=='stockPair'?{id:f.id,kind:rule.k,key:rule.key,type:rule.type,value:rule.r[rule.key]??'',editable:true}:{id:f.id,value:primaryText(r.cells[f.index]),editable:false}}));
  const tsv=matrix.map(row=>row.map(c=>tsvCell(c.value)).join('\t')).join('\n');
  rangeClipboard={uid:owner(),role:memberRole,grid:g.key,matrix,tsv};cellClipboard=null;
  try{await navigator.clipboard.writeText(tsv);toast(tr('Seçim kopyalandı.','Selection copied.'))}catch{toast(tr('Seçim panel panosuna kopyalandı; sistem panosu kapalı.','Selection copied internally; system clipboard unavailable.'))}
  return true;
 }
 function planBulk(g,cell,clip){
  if(!clip||clip.uid!==owner()||clip.role!==memberRole||clip.grid!==g.key||!writeRole()||!Array.isArray(clip.matrix)||!clip.matrix.length)throw Error(tr('Aynı tablodan düzenlenebilir seçim kopyalayın.','Copy an editable selection from the same table.'));
  const rows=rangeRows(g),start=rows.indexOf(cell.closest('tbody tr'));if(start<0)throw Error(tr('Geçerli hedef hücre seçin.','Choose a valid target cell.'));
  const fs=rangeFields(g,rows[start]),col=fs.findIndex(f=>f.index===cell.cellIndex),width=clip.matrix[0].length;if(col<0||!width||start+clip.matrix.length>rows.length||col+width>fs.length)throw Error(tr('Seçim hedef tabloya sığmıyor.','Selection does not fit the target table.'));
  const plans=[],skipped={count:0};for(let i=0;i<clip.matrix.length;i++){
   const r=rows[start+i],items=clip.matrix[i];if(items.length!==width)throw Error('Invalid selection');
   let entry=null;for(let j=0;j<width;j++){const from=items[j],f=fs[col+j];if(from.id!==f.id)throw Error(tr('Sütunlar eşleşmiyor; aynı alanlardan başlayın.','Columns do not match; start at the same fields.'));if(!from.editable){skipped.count++;continue}
    const rule=inlineRule(g,r,f);if(!rule||rule.type==='stockPair'||rule.k!==from.kind||rule.key!==from.key||rule.type!==from.type)throw Error(tr('Hedef satırdaki alan düzenlenemez: ','Target field cannot be edited: ')+f.label);
    const rev=revisionMap.get(rk(rule.k,rule.r.id));if(!entry)entry={grid:g.key,uid:owner(),role:memberRole,kind:rule.k,id:rule.r.id,rev,items:[],row:r};if(entry.id!==rule.r.id||entry.kind!==rule.k||entry.rev!==rev)throw Error('Record mismatch');
    entry.items.push({field:f.id,key:rule.key,type:rule.type,label:f.label,before:rule.r[rule.key],raw:from.value})
   }if(!entry)continue;const checked=validateBulkEntry(g,entry);if(!checked)throw Error(tr('Hedef kayıt veya değer doğrulanamadı.','Target record or value could not be validated.'));
   entry.items=entry.items.filter(x=>!Object.is(checked.patch[x.key],x.before)).map(x=>({...x,after:checked.patch[x.key]}));if(entry.items.length)plans.push(entry)
  }
  if(!plans.length)throw Error(tr('Yapıştırılacak farklı ve düzenlenebilir değer yok.','No different editable values to paste.'));
  return {plans,skipped:skipped.count};
 }
 function validateBulkEntry(g,entry){
  if(!g.t.isConnected||entry.uid!==owner()||entry.role!==memberRole||entry.grid!==g.key||revisionMap.get(rk(entry.kind,entry.id))!==entry.rev)return null;
  const row=rowsOf(g).find(r=>r.dataset.row===entry.kind&&r.dataset.id===entry.id),rules=[];let record=null;const preliminary={};
  if(!row)return null;
  for(const item of entry.items){const f=g.fields.find(y=>y.id===item.field),rule=f&&inlineRule(g,row,f);if(!rule||rule.k!==entry.kind||rule.r.id!==entry.id||rule.type==='stockPair'||rule.key!==item.key||rule.type!==item.type||!Object.is(rule.r[item.key],item.before))return null;record=rule.r;rules.push([item,rule]);preliminary[item.key]=rule.type==='date'?String(item.raw??'').trim():item.raw}
  try{const prospective={...record,...preliminary},patch={};for(const [item,rule] of rules){patch[item.key]=validateInline(rule,item.raw,prospective);if(Object.prototype.hasOwnProperty.call(item,'after')&&!Object.is(item.after,patch[item.key]))return null}return {record,patch,rules}}catch{return null}
 }
 function showBulkPreview(g,plan){
  if(bulkOpen||drawer||edit||saveBusy||document.querySelector('dialog[open]'))return false;
  const d=make('dialog','bk-grid-bulk-preview'),head=make('h3','',tr('Çoklu yapıştırma önizleme','Multi-cell paste preview')),note=make('p','',tr('Her satır ayrı onayla kaydedilir. Tüm satırlar tek işlem değildir; kapatırsanız bekleyenler değişmez.','Each row is saved only when confirmed. This is not an atomic multi-row operation; closing leaves pending rows unchanged.')),status=make('p','',tr('Atlanan salt okunur hücreler: ','Read-only cells skipped: ')+plan.skipped);status.setAttribute('role','status');const list=make('div','bk-grid-bulk-list'),closeBtn=button(tr('Kapat','Close'),()=>{if(!saveBusy)d.close()});let done=0;
  d.append(head,note,status,list,closeBtn);bulkOpen=d;const rowLabel=e=>{const r=e.row,n=g.fields.find(f=>f.id==='row-number'),labels=rangeFields(g,r).slice(0,2).map(f=>primaryText(r.cells[f.index])).filter(Boolean);return (n?'#'+primaryText(r.cells[n.index])+' · ':'')+labels.join(' · ')+' · '+e.items.length+' '+tr('alan','fields')};
  for(const entry of plan.plans){const box=make('section','bk-grid-bulk-row'),title=make('strong','',rowLabel(entry));box.append(title);for(const item of entry.items){const line=make('div','bk-grid-bulk-diff');line.append(make('span','',item.label),make('s','',String(item.before??'—')),make('span','',String(item.after??'—')));box.append(line)}
   const b=button(tr('Bu satırı kaydet','Save this row'),async()=>{
    if(saveBusy||bulkOpen!==d||entry.saved)return;const current=validateBulkEntry(g,entry);if(!current){b.disabled=true;status.textContent=tr('Kayıt değişti veya yetki yok; bu satır kaydedilmedi.','Record changed or access denied; this row was not saved.');return}
    saveBusy=true;b.disabled=true;closeBtn.disabled=true;
    try{const saved=await saveRecord(entry.kind,{...current.record,...current.patch},false,entry.rev);entry.saved=true;done++;b.textContent=tr('Kaydedildi','Saved');rememberBulkUndo(g,entry,saved,current.patch);status.textContent=done+' / '+plan.plans.length+' · '+tr('Satır kaydedildi','Rows saved')}
    catch(e){b.disabled=false;status.textContent=String(e.message||e)}
    finally{saveBusy=false;closeBtn.disabled=false}
   });box.append(b);list.append(box)}
  d.addEventListener('cancel',e=>{if(saveBusy)e.preventDefault()});d.addEventListener('close',()=>{bulkOpen=null;d.remove();if(done&&owner()===plan.plans[0].uid)render()});document.body.append(d);d.showModal();return true;
 }
 async function pasteRange(g,cell,explicit=false){
  const clip=rangeClipboard;if(!clip||clip.uid!==owner()||clip.role!==memberRole)return false;
  if(!explicit){try{if(await navigator.clipboard.readText()!==clip.tsv){toast(tr('Sistem panosu değişmiş; panel seçimini tekrar kopyalayın.','Clipboard changed; copy the panel selection again.'));return false}}catch{toast(tr('Pano izni yok; sağ tık Çoklu yapıştır seçeneğini kullanın.','Clipboard permission unavailable; use Multi-cell paste from the context menu.'));return false}}
  try{return showBulkPreview(g,planBulk(g,cell,clip))}catch(e){toast(String(e.message||e));return false}
 }
 function parseExcelTSV(raw){
  const value=String(raw??'');if(!value||value.length>100000)throw Error(tr('Excel seçimi boş veya çok büyük.','Excel selection is empty or too large.'));
  const rows=[];let row=[],field='',quoted=false,closed=false,atStart=true;
  const cell=()=>{row.push(field);field='';atStart=true;closed=false},line=()=>{cell();rows.push(row);row=[]};
  for(let i=0;i<value.length;i++){const c=value[i];if(quoted){if(c==='"'){if(value[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
   if(c==='\t'){cell();continue}if(c==='\r'||c==='\n'){if(c==='\r'&&value[i+1]==='\n')i++;line();continue}
   if(closed)throw Error(tr('Excel metninde geçersiz tırnak.','Invalid quotation in Excel text.'));
   if(c==='"'&&atStart){quoted=true;atStart=false;continue}field+=c;atStart=false
  }
  if(quoted)throw Error(tr('Excel metninde kapanmamış tırnak.','Unclosed quotation in Excel text.'));
  if(row.length||field!==''||!atStart||!rows.length)line();
  const n=rows[0].length;if(!n||rows.length>50||rows.length*n>500||rows.some(r=>r.length!==n))throw Error(tr('Dikdörtgen Excel aralığı seçin (en fazla 50 satır, 500 hücre).','Select a rectangular Excel range (up to 50 rows, 500 cells).'));return rows
 }
 function normalizeExcelCell(rule,value){
  let text=String(value??'').trim();
  if(rule.type==='date'&&/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(text)){if(dateValue(text)===null)throw Error(tr('Geçersiz Excel tarihi.','Invalid Excel date.'));const [d,m,y]=text.split('.');return y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0')}
  if(rule.type==='price'){
   if(/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(text))return text.replace(/\./g,'').replace(',','.');
   if(/^\d+,\d{1,2}$/.test(text))return text.replace(',','.');
   if(/^\d+[.,]\d{3}$/.test(text))throw Error(tr('Belirsiz fiyat biçimi. Excel’de binlik ayracını kaldırın; örnek 2150 veya 2150,50.','Ambiguous price format. Remove thousands separators; e.g. 2150 or 2150.50.'));
  }
  return value;
 }
 function externalExcelPlan(g,raw){
  const x=rangeSelection;if(!x||x.g!==g||x.uid!==owner()||x.role!==memberRole||!writeRole())throw Error(tr('Excel ile aynı boyutta hedef hücre aralığı seçin.','Select a target cell range of exactly the same size as Excel.'));
  const matrix=parseExcelTSV(raw),rr=rangeRows(g),start=rr.indexOf(x.rows[0]),ff=rangeFields(g,x.rows[0]),col=ff.indexOf(x.fields[0]);
  if(start<0||col<0||matrix.length!==x.rows.length||matrix[0].length!==x.fields.length||x.rows.some((r,i)=>rr[start+i]!==r)||x.fields.some((f,i)=>ff[col+i]!==f))throw Error(tr('Excel ile hedef aralık aynı satır ve sütun sayısında olmalı. Yeniden seçin.','Excel and target range must have exactly the same number of rows and columns. Select again.'));
  const cells=matrix.map((r,i)=>r.map((value,j)=>{const f=x.fields[j],rule=inlineRule(g,x.rows[i],f);if(!rule||rule.type==='stockPair')throw Error(tr('Salt okunur veya birleşik stok alanına Excel yapıştırılamaz: ','Cannot paste Excel into a read-only or compound stock field: ')+f.label);
   if(/^\s*=/.test(value))throw Error(tr('Formül yerine Excel’de değerleri kopyalayın.','Copy values instead of formulas from Excel.'));
   return {id:f.id,kind:rule.k,key:rule.key,type:rule.type,value:normalizeExcelCell(rule,value),editable:true}
  }));
  return planBulk(g,x.rows[0].cells[x.fields[0].index],{uid:owner(),role:memberRole,grid:g.key,matrix:cells})
 }
 function showExcelPaste(g){
  if(!rangeSelection||rangeSelection.g!==g||bulkOpen||drawer||edit||saveBusy||document.querySelector('dialog[open]'))return false;
  const d=make('dialog','bk-grid-bulk-preview'),title=make('h3','',tr('Excel’den yapıştır','Paste from Excel')),note=make('p','',tr('Seçili hedef: ','Selected target: ')+rangeSelection.rows.length+' × '+rangeSelection.fields.length+' · '+rangeSelection.fields.map(f=>f.label).join(' / ')),input=make('textarea','bk-grid-excel-input'),error=make('p','');input.placeholder=tr('Excel hücrelerini buraya yapıştırın…','Paste Excel cells here…');input.setAttribute('aria-label',input.placeholder);input.maxLength=100000;error.setAttribute('role','status');
  const next=button(tr('Önizle','Preview'),()=>{try{const plan=externalExcelPlan(g,input.value);d.close();showBulkPreview(g,plan)}catch(e){error.textContent=String(e.message||e)}});
  d.append(title,note,input,error,next,button(tr('Vazgeç','Cancel'),()=>d.close()));d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();input.focus();return true;
 }
 document.addEventListener('paste',e=>{
  if(drawer||edit||saveBusy||bulkOpen||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  const hit=contextHeader(e.target,null);if(!hit||hit.cell.tagName!=='TD'||rangeSelection?.g!==hit.g)return;
  const raw=e.clipboardData?.getData('text/plain');if(typeof raw!=='string'||!raw)return;e.preventDefault();e.stopImmediatePropagation();
  const x=rangeSelection,clip=rangeClipboard,start=x.rows[0].cells[x.fields[0].index];
  if(clip&&clip.uid===owner()&&clip.role===memberRole&&clip.grid===hit.g.key&&raw===clip.tsv){try{if(clip.matrix.length!==x.rows.length||clip.matrix[0].length!==x.fields.length)throw Error(tr('Kopyalanan ve seçili hedef aralık boyutları farklı.','Copied and selected target ranges differ in size.'));showBulkPreview(hit.g,planBulk(hit.g,start,clip))}catch(error){toast(String(error.message||error))}return}
  try{showBulkPreview(hit.g,externalExcelPlan(hit.g,raw))}catch(error){toast(String(error.message||error))}
 },true);
 function focusCell(g,cell){for(const r of rowsOf(g))for(const c of r.cells)if(c.dataset.bkGridCell==='true')c.tabIndex=-1;cell.tabIndex=0;cell.focus({preventScroll:true})}
 function visibleCells(g){return rowsOf(g).filter(r=>!r.hidden&&r.dataset.bkGridFiltered!=='true').flatMap(r=>g.fields.filter(f=>!f.contextOnly&&r.cells[f.index].dataset.bkGridHidden!=='true').map(f=>r.cells[f.index]))}
 function focusStep(g,cell,dir){const list=visibleCells(g),i=list.indexOf(cell),next=i>=0?list[i+dir]:null;if(!next)return false;focusCell(g,next);return true}
 function rowContext(g,row){
  if(!row||!owner())return {};
  const kind=row.dataset.row,id=row.dataset.id,record=liveRecord(kind,id);
  let customerId=kind==='customers'?record?.id:['opportunities','crm_activities'].includes(kind)?record?.customerId:row.dataset.bkReportCustomerId||row.querySelector('[data-bk="crm-detail"]')?.dataset.bkid;
  let open=null;
  if(record&&(['admin','editor'].includes(memberRole)||!['customers','opportunities','crm_activities','products'].includes(kind))&&['customers','opportunities','crm_activities','products','orders','quotes','contacts','labels'].includes(kind)&&row.matches('tr[data-row][data-id]'))open=()=>{if(liveRecord(kind,id)&&row.isConnected)row.click()};
  else{const target=row.querySelector('button[data-bk="crm-detail"],button[data-bk="doc-open"],button[data-bk="doc-open-source-history"],button[data-action="audit-detail"]');if(target)open=()=>{if(target.isConnected&&!target.disabled)target.click()}}
  const orderDetails=record&&kind==='orders'&&g.key==='orders'&&['admin','editor'].includes(memberRole)&&typeof window.BK?.openOrderHistory==='function'?()=>{if(liveRecord(kind,id)&&row.isConnected&&['admin','editor'].includes(memberRole))void window.BK.openOrderHistory(id)}:null;
  const customer=liveRecord('customers',customerId);
  if(customer&&(g.key.startsWith('crm-')||g.key.startsWith('sales-'))&&window.BKReports?.allowed('crm'))return {open,report:{kind:'crm',context:{kind:'customer',customerId:customer.id},label:tr('Bu müşterinin satış raporu','Sales report for this customer')}};
  if(record&&kind==='orders'&&g.key==='orders'&&window.BKReports?.allowed('orders'))return {open,orderDetails,report:{kind:'orders',context:{kind:'record',recordId:record.id},label:tr('Bu lojistik kaydının raporu','Report for this logistics record')}};
  if(record?.country&&kind==='quotes'&&g.key==='freight-quotes'&&window.BKReports?.allowed('quotes'))return {open,report:{kind:'quotes',context:{kind:'country',country:record.country},label:tr('Bu ülkenin navlun raporu','Freight report for this country')}};
  return {open,orderDetails};
 }
 function reportForPage(){const page=content.dataset.currentPage,k=page==='quotes'&&content.querySelector('table[data-bk-grid-key="forwarder-contacts"]')?'contacts':page;return window.BKReports?.allowed(k)?k:null}

 function show(g,target,index=-1,point=null,cell=null){
  if(!g.t.isConnected||!owner())return;close(false);opener=target;menuGrid=g;const openingOwner=owner(),roleAtOpen=memberRole;
  const valid=()=>owner()===openingOwner&&roleAtOpen===memberRole&&g.t.isConnected;
  const run=fn=>()=>{if(!valid()){close(false);return}suppressClickUntil=0;close();fn()};
  const box=make('div','bk-order-grid-menu bk-grid-compact');box.setAttribute('role','dialog');box.setAttribute('aria-label',tr('Tablo işlemleri','Table actions'));box.tabIndex=-1;
  const f=g.fields[index],row=cell?.closest('tbody tr'),ctx=rowContext(g,row),value=row&&usefulField(f)?(f.id==='price'?primaryText(cell):cellText(cell)):'';
  const group=()=>{const section=make('div','bk-grid-command-group');box.append(section);return section};
  const command=(parent,label,fn,title='')=>{const b=button(label,run(fn));b.classList.add('bk-grid-command');if(title)b.title=title;parent.append(b);return b};
  const oper=cell&&eligible(g,row),rule=cell&&inlineRule(g,row,f),proxies=hiddenCommands(g,row),pageReport=reportForPage();
  const primary=group();
  if(row&&rangeSelection?.g===g&&rangeSelection.rows.includes(row)&&rangeSelection.fields.includes(f))command(primary,tr('Seçimi kopyala','Copy selection'),()=>void copyRange(g));
  if(row&&rangeSelection?.g===g&&rangeSelection.rows.includes(row)&&rangeSelection.fields.includes(f)&&writeRole())command(primary,tr('Excel’den yapıştır','Paste from Excel'),()=>showExcelPaste(g));
  if(row&&usefulField(f)&&rangeClipboard?.uid===owner()&&rangeClipboard?.role===memberRole&&rangeClipboard?.grid===g.key&&writeRole())command(primary,tr('Çoklu yapıştır','Multi-cell paste'),()=>void pasteRange(g,cell,true));
  if(oper){
   command(primary,tr('Düzenle','Edit'),()=>{if(rule)startInline(g,cell,f);else openEditRecord(g,row)});
   if(rule&&rule.type!=='stockPair'){if(!['required','price'].includes(rule.type)&&String(rule.r[rule.key]??''))command(primary,tr('Kes','Cut'),()=>copyRaw(g,row,f,true),tr('Enter ile onayla','Confirm with Enter'));command(primary,tr('Kopyala','Copy'),()=>copyRaw(g,row,f));if(clipboardFor(rule))command(primary,tr('Yapıştır','Paste'),()=>pasteRaw(g,row,f),tr('Enter ile onayla','Confirm with Enter'))}
  }
  if(value&&(!rule||rule.type==='stockPair'))command(primary,tr('Kopyala','Copy'),()=>{rangeClipboard=null;cellClipboard=null;void copyCell(value)});
  const record=group();if(newKind(g))command(record,tr('Satır ekle','Add row'),()=>openNewRecord(g,row));
  if(oper&&['orders','quotes'].includes(oper.k)&&window.BKWorkbench?.cloneRecord)command(record,tr('Yeni taslak olarak çoğalt','Duplicate as new draft'),()=>duplicateRecord(g,row));
  if(oper?.k==='quotes'&&window.BKFlow?.show)command(record,tr('Teklifi lojistiğe aktar','Transfer to logistics'),()=>{if(eligible(g,row))window.BKFlow.show('freight',{id:oper.r.id})});
  if(ctx.orderDetails)command(record,tr('Sipariş Bilgileri','Order details'),ctx.orderDetails);
  // CRM and product detail pages differ from the editable drawer; retain their distinct opening action.
  if(ctx.open&&(!oper||['customers','products'].includes(oper.k)))command(record,tr('Kayıt ayrıntıları','Record details'),ctx.open);
  for(const b of proxies){if(oper&&(b.hasAttribute('data-bk-record-edit')||b.hasAttribute('data-bk-record-delete')))continue;if(!b.disabled)command(record,buttonName(b),()=>{if(b.isConnected&&!b.disabled)b.click()})}
  if(pageReport)command(record,tr('Bölüm raporu / kapsam seç','Section report / select scope'),()=>window.BKReports.open(pageReport));
  else if(ctx.report)command(record,ctx.report.label,()=>window.BKReports.open(ctx.report.kind,ctx.report.context));
  if(oper&&memberRole==='admin'&&window.BKRecordControls?.remove)command(record,tr('Satırı sil','Delete row'),()=>deleteRecord(g,row));
  const view=group();
  if(canSort(f,g)){
   let skipFocus=false;const showSort=(focusFirst=false)=>{sub.hidden=false;toggle.setAttribute('aria-expanded','true');position();if(focusFirst)sub.querySelector('button')?.focus()},hideSort=()=>{sub.hidden=true;toggle.setAttribute('aria-expanded','false');position()};
   const toggle=button(tr('Sırala','Sort')+'  ›',()=>{if(mq.matches&&!sub.hidden)hideSort();else showSort(true)});
   toggle.classList.add('bk-grid-command','bk-grid-sort-toggle');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','bkGridSortSub');
   const sub=make('div','bk-grid-sort-sub');sub.id='bkGridSortSub';sub.hidden=true;command(sub,sortCaption(f,g,1),()=>sortTable(g,f,1));command(sub,sortCaption(f,g,-1),()=>sortTable(g,f,-1));view.append(toggle,sub);
   toggle.addEventListener('pointerenter',e=>{if(!mq.matches&&e.pointerType!=='touch')showSort()});toggle.addEventListener('focus',()=>{if(!mq.matches&&!skipFocus)showSort()});
   toggle.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();showSort(true)}});sub.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();hideSort();skipFocus=true;toggle.focus();skipFocus=false}});
  }
  if(!mq.matches&&f&&!f.contextOnly&&f.id!=='row-number'&&!f.required)command(view,tr('Sütunu gizle','Hide column'),()=>{rememberView(g);clearRange();rangeAnchor=null;const q=preferences(g);captureWidths(g,q);q.hidden.push(f.id);save(g,q)});
  command(view,tr('Varsayılana dön','Reset to default'),()=>{rememberView(g);clearRange();rangeAnchor=null;clearTableFilter(g);resetSort(g);clearManualOrder(g);save(g,normal(null,g.fields));if(g.key==='freight-quotes'&&page==='quotes'&&['alpha','price','date'].includes(filters.sort)){delete filters.sort;const select=content.querySelector('[data-filter="sort"]');if(select)select.value='price';paintPanelFilter()}});
  for(const section of [primary,record,view])if(!section.children.length)section.remove();
  document.body.append(box);menu=box;const r=target.getBoundingClientRect(),x=point?.x??r.left,y=point?.y??r.bottom;function position(){box.style.left=Math.max(8,Math.min(x,innerWidth-box.offsetWidth-8))+'px';box.style.top=Math.max(8,Math.min(y,innerHeight-box.offsetHeight-8))+'px'}position();
  box.addEventListener('click',()=>{if(box.isConnected)position()});
  box.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown'].includes(e.key))return;const items=Array.from(box.querySelectorAll('button')).filter(b=>!b.disabled&&!b.closest('[hidden]')),idx=items.indexOf(document.activeElement);if(items.length){e.preventDefault();items[(idx+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus()}});
  (box.querySelector('.bk-grid-command')||box).focus();
 }

 // Manual order is a local, in-memory display preference keyed by the visible record set.
 // It never writes record order, dates, IDs, server data or reports.
 const manualOrders=new Map();let rowDrag=null;
 const manualKey=uid=>uid?'bk-grid-manual-order-v1:'+uid:null;
 function loadManualOrders(uid){manualOrders.clear();try{const key=manualKey(uid),raw=key&&JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(raw))return;for(const [k,v] of raw.slice(-20)){if(typeof k!=='string'||k.length>100000||!v||typeof v.grid!=='string'||!dragKeys.has(v.grid)||!Array.isArray(v.tokens)||v.tokens.length>500||v.tokens.length<2||v.tokens.some(t=>typeof t!=='string'||t.length>400)||new Set(v.tokens).size!==v.tokens.length)continue;if(k!==JSON.stringify([v.grid,...v.tokens.slice().sort()]))continue;manualOrders.set(k,{grid:v.grid,tokens:v.tokens.slice()})}}catch{}}
 function persistManualOrders(){try{const key=manualKey(owner());if(key)localStorage.setItem(key,JSON.stringify([...manualOrders].slice(-20)))}catch{}}
 const dragKeys=new Set([...Object.keys(editKinds),'products-country','crm-followups']);
 const rowToken=r=>r?.dataset.row&&r.dataset.id?JSON.stringify([r.dataset.row,r.dataset.id]):'';
 function visibleRows(g,b){return Array.from(b.rows).filter(r=>!r.hidden&&r.dataset.bkGridFiltered!=='true'&&!emptyRow(r,g.fields.length))}
 function orderingScope(g,b){
  const rows=visibleRows(g,b),tokens=rows.map(rowToken);
  if(!owner()||!dragKeys.has(g.key)||rows.length>500||rows.length<2||tokens.some(x=>!x)||new Set(tokens).size!==tokens.length)return null;
  return {key:JSON.stringify([g.key,...tokens.slice().sort()]),rows,tokens};
 }
 function rememberManual(g,b){
  const x=orderingScope(g,b);if(!x)return;
  manualOrders.delete(x.key);manualOrders.set(x.key,{grid:g.key,tokens:x.tokens});
  if(manualOrders.size>20)manualOrders.delete(manualOrders.keys().next().value);persistManualOrders();
 }
 function explicitSort(g){return g.sorted||g.key==='freight-quotes'&&page==='quotes'&&['price','date'].includes(filters.sort)}
 function manualIndicator(g,active){let cap=g.t.querySelector('caption[data-bk-grid-manual-caption]');if(!active){cap?.remove();return}if(!cap&&!g.t.caption){cap=make('caption','bk-grid-manual-caption',tr('Özel sıra · yalnız bu görünüm','Manual order · this view only'));cap.dataset.bkGridManualCaption='true';g.t.insertBefore(cap,g.t.firstChild)}}
 function applyManualOrder(g){
  if(explicitSort(g))return;let applied=false;
  for(const b of g.t.tBodies){const x=orderingScope(g,b),entry=x&&manualOrders.get(x.key);if(!entry)continue;applied=true;
   const map=new Map(x.rows.map(r=>[rowToken(r),r])),ordered=entry.tokens.map(id=>map.get(id));if(ordered.some(r=>!r)||ordered.length!==x.rows.length||ordered.every((r,i)=>r===x.rows[i]))continue;
   const set=new Set(x.rows);let i=0;for(const r of Array.from(b.rows))b.append(set.has(r)?ordered[i++]:r);
  }manualIndicator(g,applied);renumber(g)
 }
 function clearManualOrder(g){
  for(const [k,v] of manualOrders)if(v.grid===g.key)manualOrders.delete(k);persistManualOrders();
  for(const [b,rows] of g.originalRows)for(const r of rows)if(r.parentElement===b)b.append(r);
  g.sorted=false;g.sort=null;manualIndicator(g,false);syncSortIndicators(g);renumber(g)
 }
 function moveDisplayRow(g,source,dest,after=false){
  if(!owner()||!g.t.isConnected||explicitSort(g)||saveBusy||edit||drawer||!source||!dest||source===dest||source.parentElement!==dest.parentElement)return false;
  const b=source.parentElement,x=orderingScope(g,b);if(!x||!x.rows.includes(source)||!x.rows.includes(dest))return false;
  if(after?dest.nextElementSibling===source:source.nextElementSibling===dest)return false;
  rememberView(g);clearRange();rangeAnchor=null;b.insertBefore(source,after?dest.nextElementSibling:dest);rememberManual(g,b);manualIndicator(g,true);renumber(g);toast(tr('Satırın yeri yalnız bu tablo görünümünde değişti. Veritabanı değişmedi.','Row moved in this view only. Database unchanged.'));return true;
 }
 const viewUndo=new Map(),recordUndo=new Map();let restoringView=false,undoSerial=0;
 function snapshotView(g){
  return {uid:owner(),table:g.t,pref:JSON.parse(JSON.stringify(preferences(g))),sort:g.sort?{...g.sort}:null,quick:g.quickFilter?{...g.quickFilter}:null,scope:Array.from(g.t.tBodies,b=>orderingScope(g,b)?.key||null),manual:[...manualOrders].filter(([,v])=>v.grid===g.key).map(([k,v])=>[k,{grid:v.grid,tokens:[...v.tokens]}]),quote:g.key==='freight-quotes'&&page==='quotes'?filters.sort??null:null};
 }
 function rememberView(g,snapshot=null){if(restoringView||!owner())return;const item=snapshot||snapshotView(g);if(item.uid!==owner())return;const list=viewUndo.get(g.key)||[];item.seq=++undoSerial;list.push(item);while(list.length>20)list.shift();viewUndo.set(g.key,list)}
 function undoView(g){
  const list=viewUndo.get(g.key),x=list?.[list.length-1];if(!x||x.uid!==owner()||edit||saveBusy||drawer)return false;
  list.pop();clearRange();rangeAnchor=null;restoringView=true;
  try{
   save(g,x.pref);
   for(const [key,v] of manualOrders)if(v.grid===g.key)manualOrders.delete(key);
   for(const [key,v] of x.manual)manualOrders.set(key,v);
   persistManualOrders();
   const current=Array.from(g.t.tBodies,b=>orderingScope(g,b)?.key||null),same=x.table===g.t||x.scope.length>0&&x.scope.every(Boolean)&&JSON.stringify(x.scope)===JSON.stringify(current);
   if(g.key==='freight-quotes'&&page==='quotes'&&x.quote!==(filters.sort??null)){
    if(x.quote===null)delete filters.sort;else filters.sort=x.quote;const select=content.querySelector('[data-filter="sort"]');if(select)select.value=x.quote||'price';paintPanelFilter();
   }else if(same){clearTableFilter(g);if(x.quick){const f=g.fields.find(y=>y.id===x.quick.id);if(f)filterTable(g,f,x.quick.value)}resetSort(g);for(const [b,rows] of g.originalRows)for(const r of rows)if(r.parentElement===b)b.append(r);manualIndicator(g,false);const f=x.sort&&g.fields.find(y=>y.id===x.sort.id);if(f)sortTable(g,f,x.sort.dir);else applyManualOrder(g)}
   toast(tr('Görünüm değişikliği geri alındı. Veritabanı değişmedi.','View change undone. Database unchanged.'));return true;
  }finally{restoringView=false}
 }
 function rememberRecordUndo(x,saved,patch,prior=null){
  if(owner()!==x.uid||memberRole!==x.role||saved?.kind!==x.rule.k||saved?.record_id!==x.rule.r.id||saved.revision==null||saved.revision===x.rev)return;
  const actual=liveRecord(x.rule.k,x.rule.r.id);if(!actual||revisionMap.get(rk(x.rule.k,x.rule.r.id))!==saved.revision||Object.keys(patch).some(k=>!Object.is(actual[k],patch[k])))return;
  const before=prior||(x.rule.type==='stockPair'?Object.fromEntries(x.rule.keys.map((k,i)=>[k,x.raw[i]])):{[x.rule.key]:x.raw});
  const entry={uid:x.uid,role:x.role,grid:x.g.key,id:x.rule.r.id,kind:x.rule.k,rev:saved.revision,field:x.f.id,before,after:{...patch},pack:x.rule.pack,seq:++undoSerial};recordUndo.set(x.g.key,entry);
 }
 function rememberBulkUndo(g,entry,saved,patch){
  if(owner()!==entry.uid||memberRole!==entry.role||saved?.kind!==entry.kind||saved?.record_id!==entry.id||saved.revision==null||saved.revision===entry.rev)return;
  const actual=liveRecord(entry.kind,entry.id);if(!actual||revisionMap.get(rk(entry.kind,entry.id))!==saved.revision||Object.keys(patch).some(k=>!Object.is(actual[k],patch[k])))return;
  const items=entry.items.map(i=>({field:i.field,key:i.key,type:i.type,label:i.label,before:patch[i.key],raw:i.before,after:i.before}));
  recordUndo.set(g.key,{uid:entry.uid,role:entry.role,grid:g.key,id:entry.id,kind:entry.kind,rev:saved.revision,bulk:true,items,seq:++undoSerial});
 }
 function checkUndoRecord(g,entry){
  if(!g.t.isConnected||!entry||entry.uid!==owner()||entry.role!==memberRole||!writeRole()||g.key!==entry.grid||revisionMap.get(rk(entry.kind,entry.id))!==entry.rev)return null;
  if(entry.bulk){const checked=validateBulkEntry(g,entry);return checked?{rule:{r:checked.record},patch:checked.patch,f:{label:entry.items.map(i=>i.label).join(', ')}}:null}
  const row=rowsOf(g).find(r=>r.dataset.row===entry.kind&&r.dataset.id===entry.id),f=g.fields.find(y=>y.id===entry.field),rule=row&&f&&inlineRule(g,row,f);
  if(!rule||rule.k!==entry.kind||rule.r.id!==entry.id||Object.keys(entry.after).some(k=>!Object.is(rule.r[k],entry.after[k])))return null;
  try{
   const patch=rule.type==='stockPair'?validateStockPair(rule,rule.keys.map(k=>entry.before[k])):{[rule.key]:validateInline(rule,entry.before[rule.key],rule.r)};
   if(rule.type==='stockPair'&&rule.pack!==entry.pack)return null;
   if(Object.keys(patch).length!==Object.keys(entry.before).length||Object.keys(patch).some(k=>!Object.is(patch[k],entry.before[k])))return null;
   return {rule,patch,f};
  }catch{return null}
 }
 async function undoSaved(g,entry){
  if(edit||saveBusy||drawer||document.querySelector('dialog[open]'))return false;
  let checked=checkUndoRecord(g,entry);
  if(!checked){toast(tr('Geri alınamadı: kayıt, sürüm, yetki veya eski değer değişmiş.','Cannot undo: record, revision, access, or prior value has changed.'));return false}
  const label=checked.f.label,yes=await panelConfirm((entry.bulk?tr('Son kaydedilen satır yapıştırmasını geri almak istiyor musunuz? Diğer satırlar değişmez.','Undo the last saved row paste? Other rows will remain unchanged.'):tr('Son kaydedilen hücre değişikliğini geri almak istiyor musunuz?','Undo the last saved cell change?'))+'\n'+label,{title:tr('Hücreyi geri al','Undo cell'),accept:tr('Geri al','Undo')});
  if(!yes)return false;
  if(recordUndo.get(g.key)!==entry||edit||saveBusy||drawer||!(checked=checkUndoRecord(g,entry))){toast(tr('Kayıt değişti; geri alma iptal edildi.','Record changed; undo cancelled.'));return false}
  saveBusy=true;try{await saveRecord(entry.kind,{...checked.rule.r,...checked.patch},false,entry.rev);if(owner()===entry.uid){recordUndo.delete(g.key);render();toast(tr('Son hücre kaydı geri alındı.','Last cell save undone.'))}return true}
  catch(e){toast(String(e.message||e));return false}finally{saveBusy=false}
 }
 document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.key.toLowerCase()!=='z'||drawer||edit||saveBusy||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  const table=e.target.closest?.(selector),candidates=[...mounted.values()].filter(g=>g.t.isConnected&&content.contains(g.t)),g=mounted.get(table)||(candidates.length===1&&(content.contains(e.target)||e.target===document.body)?candidates[0]:null);
  if(!g)return;const saved=recordUndo.get(g.key),view=viewUndo.get(g.key)?.at(-1);if(saved&&(!view||saved.seq>view.seq)){e.preventDefault();e.stopPropagation();void undoSaved(g,saved);return}if(undoView(g)){e.preventDefault();e.stopPropagation()}
 });
 function clearRowDrag(){
  if(!rowDrag)return;for(const r of rowsOf(rowDrag.g)){delete r.dataset.bkRowDrop;delete r.dataset.bkRowDragging}rowDrag=null;
 }
 function installDrag(g,row){
  if(!dragKeys.has(g.key)||!rowToken(row))return;
  const handle=make('button','bk-grid-drag-handle');handle.type='button';handle.draggable=true;
  handle.setAttribute('aria-label',tr('Satırı görünümde taşı. Yukarı veya aşağı ok tuşu.','Move row in view. Up or Down arrow.'));
  handle.title=tr('Sürükle veya ↑/↓ ile görünüm sırasını değiştir','Drag or ↑/↓ to change view order');
  handle.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
  handle.addEventListener('keydown',e=>{
   if(!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();
   if(explicitSort(g)){toast(tr('Önce etkin fiyat/tarih veya sütun sıralamasını kaldırın.','Clear the active price/date or column sort before moving rows.'));return}
   const rows=visibleRows(g,row.parentElement),i=rows.indexOf(row),down=e.key==='ArrowDown',dest=rows[i+(down?1:-1)];if(dest&&moveDisplayRow(g,row,dest,down))handle.focus({preventScroll:true})
  });
  handle.addEventListener('dragstart',e=>{
   clearRowDrag();if(mq.matches||explicitSort(g)||saveBusy||edit||drawer||!orderingScope(g,row.parentElement)){e.preventDefault();if(explicitSort(g))toast(tr('Önce etkin fiyat/tarih veya sütun sıralamasını kaldırın.','Clear the active price/date or column sort before moving rows.'));return}
   rowDrag={g,row,uid:owner()};row.dataset.bkRowDragging='true';if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','birsen-view-row')}
  });
  handle.addEventListener('dragend',clearRowDrag);
  row.addEventListener('dragover',e=>{
   if(!rowDrag||rowDrag.g!==g||rowDrag.uid!==owner()||rowDrag.row===row||row.parentElement!==rowDrag.row.parentElement)return;
   e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';for(const r of rowsOf(g))delete r.dataset.bkRowDrop;
   const box=row.getBoundingClientRect();row.dataset.bkRowDrop=e.clientY>box.top+box.height/2?'after':'before';
  });
  row.addEventListener('drop',e=>{
   if(!rowDrag||rowDrag.g!==g||rowDrag.uid!==owner())return;e.preventDefault();e.stopPropagation();const after=row.dataset.bkRowDrop==='after',source=rowDrag.row;clearRowDrag();moveDisplayRow(g,source,row,after)
  });
  row.cells[0].prepend(handle);
 }
 function mountGrid(t){
  const desc=describe(t);if(!desc)return null;
  const g={...desc,t,baseFields:[...desc.fields],quickFilter:null,filterNotice:null,sorted:false,sort:null,originalRows:Array.from(t.tBodies,b=>[b,Array.from(b.rows)]),original:Object.fromEntries(['width','min-width','table-layout'].map(k=>[k,[t.style.getPropertyValue(k),t.style.getPropertyPriority(k)]]))};mounted.set(t,g);t.dataset.bkGridActive='true';if(t.parentElement?.classList.contains('tablewrap'))t.parentElement.dataset.bkGridScroll='true';
  if(g.key==='orders'){
   const toolbar=t.closest('.card')?.querySelector('.toolbar');
   if(toolbar&&!toolbar.querySelector('.bk-order-grid-trigger')){const b=button(tr('Tablo görünümü','Table view'),()=>{const live=[...mounted.values()].find(x=>x.key==='orders'&&x.t.isConnected);if(live)show(live,b)});b.classList.add('bk-order-grid-trigger');b.setAttribute('aria-haspopup','dialog');toolbar.append(b)}
  }
  for(const f of g.fields){const th=t.tHead.rows[0].cells[f.index],h=make('span','bk-grid-resizer');if(f.contextOnly){th.dataset.bkGridContextOnly='true';for(const row of rowsOf(g))row.cells[f.index].dataset.bkGridContextOnly='true';continue}if(f.id==='row-number')th.dataset.bkGridRowNumber='true';if(!th.hasAttribute('tabindex'))th.tabIndex=0;
   if(canSort(f,g)&&!th.querySelector('a,button,input,select,textarea,[role="button"],[role="link"]')){
    th.dataset.bkGridSortable='true';const mark=make('span','bk-grid-sort-mark');mark.setAttribute('aria-hidden','true');th.append(mark);
    th.addEventListener('click',e=>headerSort(g,f,e,th));th.addEventListener('keydown',e=>headerSort(g,f,e,th));
   }
   h.tabIndex=0;h.setAttribute('role','separator');h.setAttribute('aria-orientation','vertical');h.setAttribute('aria-valuemin',f.id==='row-number'?'38':'72');h.setAttribute('aria-valuemax',f.id==='row-number'?'180':'700');h.title=tr('Sütun genişliği: sürükle veya ok tuşları','Column width: drag or use arrow keys');th.append(h);installColumnDrag(g,f,th);
   h.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
   h.addEventListener('keydown',e=>{if(mq.matches||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();e.stopPropagation();rememberView(g);const p=preferences(g),w=th.getBoundingClientRect().width;captureWidths(g,p);p.width[f.id]=columnWidth(f.id,w+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?20:5));save(g,p)});
   h.addEventListener('pointerdown',e=>{if(mq.matches||e.button!==0)return;e.preventDefault();e.stopPropagation();const start=e.clientX,w=th.getBoundingClientRect().width,p=preferences(g),dragOwner=owner(),before=snapshotView(g);captureWidths(g,p);h.setPointerCapture(e.pointerId);h.dataset.dragging='true';
    const move=ev=>{if(owner()!==dragOwner)return;p.width[f.id]=columnWidth(f.id,w+ev.clientX-start);memory.set(g.key,normal(p,g.fields));apply(g)};const end=()=>{delete h.dataset.dragging;h.removeEventListener('pointermove',move);h.removeEventListener('pointerup',end);h.removeEventListener('pointercancel',end);if(owner()===dragOwner){if(Math.abs((p.width[f.id]||w)-w)>=1)rememberView(g,before);save(g,p)}};h.addEventListener('pointermove',move);h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end)
   });
  }
  syncSortIndicators(g);
  for(const row of rowsOf(g)){
   for(const f of g.fields){if(f.contextOnly)continue;const c=row.cells[f.index];c.dataset.bkGridCell='true';c.tabIndex=-1;if(inlineRule(g,row,f))c.dataset.bkInlineEligible='true';if(f.id==='row-number')c.dataset.bkGridRowNumber='true';}
   if(!row.title)row.title=tr('Sağ tık veya Shift+F10: satır işlemleri','Right-click or Shift+F10: row actions');
   const cell=row.cells[0],b=make('button','bk-grid-touch-action');b.type='button';b.setAttribute('aria-label',tr('Satır işlemleri','Row actions'));b.setAttribute('aria-haspopup','dialog');
   b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();suppressClickUntil=0;const liveCell=b.closest('td');show(g,b,liveCell.cellIndex,null,liveCell)});cell.append(b);installDrag(g,row)
  }
  applyManualOrder(g);renumber(g);return g;
 }
 function mount(){
  scheduled=false;if(rangeSelection&&!rangeSelection.g.t.isConnected)clearRange();if(rangeAnchor&&!rangeAnchor.g.t.isConnected)rangeAnchor=null;if(gridSearch&&!gridSearch.g.t.isConnected)closeGridSearch(false);if(edit&&!edit.cell.isConnected)finishEdit(false);if(owner()!==currentOwner){closeGridSearch(false);finishEdit();cellClipboard=null;clearRowDrag();clearColumnDrag();loadManualOrders(owner());viewUndo.clear();recordUndo.clear();clearRange();rangeAnchor=null;rangeClipboard=null;if(bulkOpen?.open)bulkOpen.close();close(false);for(const g of mounted.values()){if(g.quickFilter)clearTableFilter(g);resetSort(g)}memory.clear();currentOwner=owner()}for(const [t,g] of mounted)if(!t.isConnected||!content.contains(t)){g.filterNotice?.remove();mounted.delete(t);if(menuGrid===g)close(false)}
  for(const t of content.querySelectorAll(selector)){const g=mounted.get(t)||mountGrid(t);if(g)apply(g)}
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(mount)}}
 function contextHeader(target,selection){
  const cell=target.closest?.('thead th,tbody td')||target.closest?.('tr[data-row][tabindex]')?.cells?.[0],t=cell?.closest('table'),g=mounted.get(t);
  if(!cell||!g||cell.parentElement.cells.length!==g.fields.length||target.closest('a,button,input,select,textarea,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="link"]'))return null;
  if(selection&&!selection.isCollapsed&&selection.anchorNode&&t.contains(selection.anchorNode))return null;
  const th=t.tHead.rows[0].cells[cell.cellIndex];return th?{g,th,cell}:null;
 }
 function salesButtonContext(target){
  const b=target.closest?.('#bkCrmSalesReport button[data-bk-sales-company-orders],#bkCrmSalesReport button[data-bk-sales-company],#bkCrmSalesReport button[data-bk-sales-country]');
  if(!b||!owner()||!window.BKReports?.allowed('crm'))return null;
  const key=b.dataset.bkSalesCompanyOrders||b.dataset.bkSalesCompany||'',id=key.startsWith('id:')?key.slice(3):'';
  const customer=liveRecord('customers',id);
  if(customer)return {b,context:{kind:'customer',customerId:customer.id},label:tr('Bu müşterinin satış raporu','Sales report for this customer')};
  if(b.dataset.bkSalesCountry)return {b,context:{kind:'country',country:b.dataset.bkSalesCountry},label:tr('Bu ülkenin satış raporu','Sales report for this country')};
  return null;
 }
 function showSalesButton(hit,point=null){
  close(false);const {b,context,label}=hit,uid=owner();opener=b;
  const box=make('div','bk-order-grid-menu');box.setAttribute('role','dialog');box.setAttribute('aria-label',tr('Satış raporu işlemleri','Sales report actions'));box.tabIndex=-1;
  box.classList.add('bk-grid-compact');
  const run=fn=>()=>{if(uid!==owner()||!b.isConnected){close(false);return}suppressClickUntil=0;close();fn()};const group=make('div','bk-grid-command-group');
  for(const [title,fn] of [[label,()=>window.BKReports.open('crm',context)],[tr('Satış ayrıntılarını aç','Open sales details'),()=>b.click()]]){const item=button(title,run(fn));item.classList.add('bk-grid-command');group.append(item)}
  box.append(group);document.body.append(box);menu=box;
  const rect=b.getBoundingClientRect(),x=point?.x??rect.left,y=point?.y??rect.bottom;box.style.left=Math.max(8,Math.min(x,innerWidth-box.offsetWidth-8))+'px';box.style.top=Math.max(8,Math.min(y,innerHeight-box.offsetHeight-8))+'px';
  box.querySelector('.bk-grid-command').focus();
 }
 content.addEventListener('click',e=>{
  if(Date.now()<suppressClickUntil||e.button!==0||edit?.busy||e.target.closest('a,button,input,select,textarea,[contenteditable],.bk-grid-resizer'))return;
  const hit=contextHeader(e.target,e.shiftKey?null:window.getSelection());if(!hit||hit.cell.tagName!=='TD')return;const row=hit.cell.closest('tbody tr'),f=hit.g.fields[hit.th.cellIndex];
  if((e.shiftKey||f?.id==='row-number')&&owner()){e.preventDefault();e.stopImmediatePropagation();if(edit&&!edit.busy)finishEdit();const anchor=e.shiftKey&&rangeAnchor?.g===hit.g?rangeAnchor.cell:hit.cell;if(setRange(hit.g,anchor,hit.cell,f?.id==='row-number'))focusCell(hit.g,hit.cell);return}
  clearRange();rangeAnchor={g:hit.g,cell:hit.cell};
  if(inlineRule(hit.g,row,f)){e.preventDefault();e.stopImmediatePropagation();focusCell(hit.g,hit.cell);startInline(hit.g,hit.cell,f)}
 },true);
 content.addEventListener('keydown',e=>{
  if(e.target.tagName!=='TD'||e.target.dataset.bkGridCell!=='true'||edit?.busy)return;
  const hit=contextHeader(e.target,null);if(!hit)return;const g=hit.g,cell=hit.cell,row=cell.closest('tbody tr'),f=g.fields[hit.th.cellIndex];
  if(e.key==='Escape'&&rangeSelection?.g===g){clearRange();rangeAnchor=null;e.preventDefault();e.stopImmediatePropagation();return}
  if(e.shiftKey&&e.key===' '){if(setRange(g,cell,cell,true)){e.preventDefault();e.stopImmediatePropagation()}return}
  if(e.key==='Tab'){clearRange();rangeAnchor=null;if(focusStep(g,cell,e.shiftKey?-1:1)){e.preventDefault();e.stopImmediatePropagation()}return}
  if(e.key==='F2'||e.key==='Enter'){if(inlineRule(g,row,f)){clearRange();rangeAnchor={g,cell};e.preventDefault();e.stopImmediatePropagation();startInline(g,cell,f)}return}
  if(e.ctrlKey||e.metaKey){const k=e.key.toLowerCase();if(k==='c'&&rangeSelection?.g===g){e.preventDefault();void copyRange(g);return}if(k==='v'&&rangeSelection?.g===g)return;if(k==='v'&&rangeClipboard?.grid===g.key){e.preventDefault();void pasteRange(g,cell);return}if(k==='x'&&rangeSelection?.g===g){e.preventDefault();toast(tr('Çoklu kesme yapılmaz; seçimi kopyalayın.','Multi-cell cut is not available; copy the selection.'));return}if(k==='c'&&!inlineRule(g,row,f)&&usefulField(f)){e.preventDefault();rangeClipboard=null;cellClipboard=null;void copyCell(primaryText(cell));return}if(k==='c'&&inlineRule(g,row,f)){e.preventDefault();const rule=inlineRule(g,row,f);if(rule.type==='stockPair'){rangeClipboard=null;cellClipboard=null;void copyCell(primaryText(cell))}else copyRaw(g,row,f)}if(k==='x'&&inlineRule(g,row,f)?.type!=='stockPair'&&inlineRule(g,row,f)){e.preventDefault();copyRaw(g,row,f,true)}if(k==='v'&&clipboardFor(inlineRule(g,row,f))){e.preventDefault();pasteRaw(g,row,f)}return}
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
  const list=rowsOf(g).filter(r=>!r.hidden&&r.dataset.bkGridFiltered!=='true'),fields=g.fields.filter(x=>!x.contextOnly&&row.cells[x.index].dataset.bkGridHidden!=='true');let i=list.indexOf(row),j=fields.findIndex(x=>x===f);
  if(e.key==='ArrowUp')i--;if(e.key==='ArrowDown')i++;if(e.key==='ArrowLeft')j--;if(e.key==='ArrowRight')j++;if(list[i]&&fields[j]){e.preventDefault();e.stopImmediatePropagation();const next=list[i].cells[fields[j].index];if(e.shiftKey){const a=rangeAnchor?.g===g?rangeAnchor.cell:cell;setRange(g,a,next)}else{clearRange();rangeAnchor={g,cell:next}}focusCell(g,next)}
 },true);
 content.addEventListener('contextmenu',e=>{const sales=salesButtonContext(e.target);if(sales){e.preventDefault();showSalesButton(sales,{x:e.clientX,y:e.clientY});return}const hit=contextHeader(e.target,window.getSelection());if(hit){if(!owner())return;e.preventDefault();show(hit.g,hit.th,hit.th.cellIndex,{x:e.clientX,y:e.clientY},hit.cell)}});
 function cancelPress(){if(press){clearTimeout(press.timer);press=null}}
 content.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!e.isPrimary||!owner())return;const hit=contextHeader(e.target,window.getSelection());if(!hit)return;cancelPress();const x=e.clientX,y=e.clientY;press={id:e.pointerId,x,y,timer:setTimeout(()=>{press=null;if(!hit.g.t.isConnected||!window.getSelection()?.isCollapsed)return;suppressClickUntil=Date.now()+800;show(hit.g,hit.th,hit.th.cellIndex,{x,y},hit.cell)},550)}},{passive:true});
 content.addEventListener('pointermove',e=>{if(press&&e.pointerId===press.id&&(Math.abs(e.clientX-press.x)>10||Math.abs(e.clientY-press.y)>10))cancelPress()},{passive:true});
 for(const name of ['pointerup','pointercancel','pointerleave'])content.addEventListener(name,cancelPress,{passive:true});
 content.addEventListener('click',e=>{if(Date.now()<suppressClickUntil){suppressClickUntil=0;e.preventDefault();e.stopImmediatePropagation()}},true);document.addEventListener('scroll',cancelPress,true);
 document.addEventListener('keydown',e=>{if(menu&&e.key==='Escape'){e.preventDefault();close();return}if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){const sales=salesButtonContext(e.target);if(sales){e.preventDefault();showSalesButton(sales);return}const hit=contextHeader(e.target,null);if(hit){e.preventDefault();show(hit.g,e.target.matches?.('tr[data-row][tabindex]')||e.target.tagName==='TD'?e.target:hit.th,hit.th.cellIndex,null,hit.cell)}}});
 document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!opener?.contains(e.target))close(false)});
 window.BKOrderGrid={hasEdit:()=>!!edit};
 mq.addEventListener('change',()=>{close(false);schedule()});new MutationObserver(schedule).observe(content,{subtree:true,childList:true});schedule();
})();
