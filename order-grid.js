/* Opt-in record-list display and contextual shortcuts. Never writes records or server state. */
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
 const mounted=new Map();let menu=null,opener=null,menuGrid=null,scheduled=false,press=null,suppressClickUntil=0;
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
 const cleanText=x=>String(x??'').replace(/\s+/g,' ').trim();
 const rowsOf=g=>Array.from(g.t.tBodies).flatMap(b=>Array.from(b.rows)).filter(r=>!emptyRow(r,g.fields.length));
 const cellText=c=>cleanText(c?.innerText??c?.textContent);
 const usefulField=f=>f&&!['actions','detail','settings','source','review','next'].includes(f.id);
 // Explicit field semantics; compound multi-currency columns cannot be compared safely.
 function sortMode(f,g){
  if(!usefulField(f)||['totals','amounts','approved-price'].includes(f.id))return null;
  const id=f.id||'',key=g?.key||'';
  if(/^(date|dates|loading|eta|etd|cutoff|free-until|followup|last-order|order-date)$/.test(id))return 'date';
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
   const basis=g.key==='freight-quotes'&&f.id==='price'?String(liveRecord('quotes',row.dataset?.id)?.priceBasis||'unknown'):'';
   return {group:(currency||'~')+(basis?'|'+basis:''),n:q.n};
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
 function clearTableFilter(g){for(const r of rowsOf(g))delete r.dataset.bkGridFiltered;g.quickFilter=null;g.filterNotice?.remove();g.filterNotice=null}
 function filterTable(g,f,value){
  clearTableFilter(g);g.quickFilter={id:f.id,value};
  const rows=rowsOf(g);let shown=0;for(const r of rows){const yes=cellText(r.cells[f.index])===value;r.dataset.bkGridFiltered=yes?'false':'true';if(yes)shown++}
  const notice=make('div','bk-grid-filter-notice');notice.setAttribute('role','status');notice.append(make('span','',tr('Yalnız tablo görünümü: ','Table view only: ')+shown+'/'+rows.length+' · '+f.label+' = '+value+' · '+tr('Rapor ve toplamlar değişmez.','Reports and totals unchanged.')),button(tr('Filtreyi kaldır','Clear filter'),()=>clearTableFilter(g)));g.t.parentElement.insertBefore(notice,g.t);g.filterNotice=notice;
 }
 function resetSort(g){
  if(!g.sorted)return;
  for(const [body,rows] of g.originalRows)for(const r of rows)if(r.parentElement===body)body.append(r);
  g.sorted=false;g.sort=null;syncSortIndicators(g);
 }
 function sortTable(g,f,dir){
  const mode=sortMode(f,g);if(!mode)return;
  const compare=collator();g.sorted=true;g.sort={id:f.id,dir};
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
  syncSortIndicators(g);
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
 function liveRecord(type,id){try{return id&&Array.isArray(state[type])?state[type].find(o=>o.id===id&&!o.deletedAt&&!o.__example):null}catch{return null}}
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
  if(!g.t.isConnected||!owner())return;close(false);opener=target;menuGrid=g;const openingOwner=owner();
  const valid=()=>owner()===openingOwner&&g.t.isConnected;const run=fn=>()=>{if(!valid()){close(false);return}suppressClickUntil=0;close();fn()};
  const p=preferences(g),box=make('div','bk-order-grid-menu');box.setAttribute('role','dialog');box.setAttribute('aria-label',tr('Tablo görünümü','Table view'));box.tabIndex=-1;
  const f=g.fields[index],row=cell?.closest('tbody tr'),ctx=rowContext(g,row),value=row&&usefulField(f)?cellText(cell):'',heading=f?cleanText(f.label)||tr('İşlem','Action'):tr('Tablo görünümü','Table view');
  box.setAttribute('aria-label',tr('Tablo işlemleri','Table actions'));box.append(make('strong','bk-order-grid-title',heading));
  const group=(title)=>{const section=make('div','bk-grid-command-group');section.append(make('small','bk-grid-command-label',title));box.append(section);return section};
  const command=(parent,label,fn)=>{const b=button(label,run(fn));b.classList.add('bk-grid-command');parent.append(b);return b};
  if(ctx.open||ctx.orderDetails||ctx.report){const section=group(tr('Kayıt işlemleri','Record actions'));if(ctx.orderDetails)command(section,tr('Sipariş Bilgileri','Order details'),ctx.orderDetails);if(ctx.open)command(section,tr('Kaydı aç / ayrıntılar','Open record / details'),ctx.open);if(ctx.report)command(section,ctx.report.label,()=>window.BKReports.open(ctx.report.kind,ctx.report.context))}
  const pageReport=reportForPage();
  if(pageReport){const section=group(tr('Rapor','Report'));command(section,tr('Bölüm raporu / kapsam seç','Section report / select scope'),()=>window.BKReports.open(pageReport))}
  if(value||canSort(f,g)||g.quickFilter||g.sorted){const section=group(tr('Hücre ve tablo','Cell and table'));if(value){command(section,tr('Hücreyi kopyala','Copy cell'),()=>void copyCell(value));command(section,tr('Bu değeri göster (yalnız tablo)','Show this value (table only)'),()=>filterTable(g,f,value))}if(canSort(f,g)){command(section,sortCaption(f,g,1),()=>sortTable(g,f,1));command(section,sortCaption(f,g,-1),()=>sortTable(g,f,-1))}if(g.quickFilter)command(section,tr('Tablo filtresini kaldır','Clear table filter'),()=>clearTableFilter(g));if(g.sorted)command(section,tr('İlk sıralamaya dön','Restore original sort'),()=>resetSort(g))}
  if(!mq.matches&&f){const section=group(tr('Sütun görünümü','Column view'));if(!f.required)command(section,tr('Bu sütunu gizle','Hide this column'),()=>{const q=preferences(g);captureWidths(g,q);q.hidden.push(f.id);save(g,q)});
   const widthLabel=make('label','bk-grid-width-quick',tr('Bu sütunun genişliği (px)','This column width (px)')),w=make('input');w.type='number';w.min='72';w.max='700';w.value=p.width[f.id]||clampWidth(g.t.tHead.rows[0].cells[f.index].getBoundingClientRect().width);w.addEventListener('change',()=>{if(!valid()){close(false);return}const q=preferences(g);captureWidths(g,q);q.width[f.id]=clampWidth(w.value);w.value=q.width[f.id];save(g,q)});widthLabel.append(w);section.append(widthLabel);
   command(section,tr('Bu sütunun genişliğini sıfırla','Reset this column width'),()=>{const q=preferences(g);delete q.width[f.id];save(g,q)})}
  const settings=make('details','bk-grid-settings');settings.open=index<0;settings.append(make('summary','',tr('Tüm görünüm ayarları','All view settings')));if(!mq.matches)box.append(settings);
  const all=make('div','bk-grid-options');settings.append(all);
  for(const f of g.fields){
   const {id,index,required}=f,labelText=g.t.tHead.rows[0].cells[index].textContent.trim()||tr('İşlem','Action');
   const row=make('div','bk-grid-option'),label=make('label','bk-grid-check'),c=make('input');c.type='checkbox';c.checked=!p.hidden.includes(id);c.disabled=required;
   c.addEventListener('change',()=>{if(!valid()){close(false);return}const q=preferences(g);captureWidths(g,q);q.hidden=q.hidden.filter(x=>x!==id);if(!c.checked&&!required)q.hidden.push(id);save(g,q)});
   label.append(c,document.createTextNode(labelText));row.append(label);
   const w=make('input');w.type='number';w.min='72';w.max='700';w.value=p.width[id]||clampWidth(g.t.tHead.rows[0].cells[index].getBoundingClientRect().width)||f.fallback;w.setAttribute('aria-label',labelText+' '+tr('genişliği','width'));w.addEventListener('change',()=>{if(!valid()){close(false);return}const q=preferences(g);captureWidths(g,q);q.width[id]=clampWidth(w.value);w.value=q.width[id];save(g,q)});row.append(w);all.append(row);
  }
  const d=make('label','bk-grid-density',tr('Satır aralığı','Row spacing')),sel=make('select');for(const [v,a,b] of [['normal','Normal','Normal'],['compact','Sık','Compact'],['relaxed','Geniş','Relaxed']]){const o=make('option','',tr(a,b));o.value=v;sel.append(o)}sel.value=p.density;sel.addEventListener('change',()=>{if(!valid()){close(false);return}const q=preferences(g);q.density=sel.value;save(g,q)});d.append(sel);settings.append(d);
  const actions=make('div','bk-grid-actions');if(!mq.matches)actions.append(button(tr('Varsayılana dön','Reset'),run(()=>{clearTableFilter(g);resetSort(g);save(g,normal(null,g.fields))})));actions.append(button(tr('Kapat','Close'),()=>close()));box.append(actions);
  document.body.append(box);menu=box;const r=target.getBoundingClientRect(),x=point?.x??r.left,y=point?.y??r.bottom;box.style.left=Math.max(8,Math.min(x,innerWidth-box.offsetWidth-8))+'px';box.style.top=Math.max(8,Math.min(y,innerHeight-box.offsetHeight-8))+'px';
  (box.querySelector('.bk-grid-command')||box).focus();
 }
 function mountGrid(t){
  const desc=describe(t);if(!desc)return null;
  const g={...desc,t,quickFilter:null,filterNotice:null,sorted:false,sort:null,originalRows:Array.from(t.tBodies,b=>[b,Array.from(b.rows)]),original:Object.fromEntries(['width','min-width','table-layout'].map(k=>[k,[t.style.getPropertyValue(k),t.style.getPropertyPriority(k)]]))};mounted.set(t,g);t.dataset.bkGridActive='true';
  if(g.key==='orders'){
   const toolbar=t.closest('.card')?.querySelector('.toolbar');
   if(toolbar&&!toolbar.querySelector('.bk-order-grid-trigger')){const b=button(tr('Tablo görünümü','Table view'),()=>{const live=[...mounted.values()].find(x=>x.key==='orders'&&x.t.isConnected);if(live)show(live,b)});b.classList.add('bk-order-grid-trigger');b.setAttribute('aria-haspopup','dialog');toolbar.append(b)}
  }
  for(const f of g.fields){const th=t.tHead.rows[0].cells[f.index],h=make('span','bk-grid-resizer');if(!th.hasAttribute('tabindex'))th.tabIndex=0;
   if(canSort(f,g)&&!th.querySelector('a,button,input,select,textarea,[role="button"],[role="link"]')){
    th.dataset.bkGridSortable='true';const mark=make('span','bk-grid-sort-mark');mark.setAttribute('aria-hidden','true');th.append(mark);
    th.addEventListener('click',e=>headerSort(g,f,e,th));th.addEventListener('keydown',e=>headerSort(g,f,e,th));
   }
   h.tabIndex=0;h.setAttribute('role','separator');h.setAttribute('aria-orientation','vertical');h.setAttribute('aria-valuemin','72');h.setAttribute('aria-valuemax','700');h.title=tr('Sütun genişliği: sürükle veya ok tuşları','Column width: drag or use arrow keys');th.append(h);
   h.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
   h.addEventListener('keydown',e=>{if(mq.matches||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();e.stopPropagation();const p=preferences(g),w=th.getBoundingClientRect().width;captureWidths(g,p);p.width[f.id]=clampWidth(w+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?20:5));save(g,p)});
   h.addEventListener('pointerdown',e=>{if(mq.matches||e.button!==0)return;e.preventDefault();e.stopPropagation();const start=e.clientX,w=th.getBoundingClientRect().width,p=preferences(g),dragOwner=owner();captureWidths(g,p);h.setPointerCapture(e.pointerId);h.dataset.dragging='true';
    const move=ev=>{if(owner()!==dragOwner)return;p.width[f.id]=clampWidth(w+ev.clientX-start);memory.set(g.key,normal(p,g.fields));apply(g)};const end=()=>{delete h.dataset.dragging;h.removeEventListener('pointermove',move);h.removeEventListener('pointerup',end);h.removeEventListener('pointercancel',end);if(owner()===dragOwner)save(g,p)};h.addEventListener('pointermove',move);h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end)
   });
  }
  syncSortIndicators(g);
  for(const row of rowsOf(g)){
   const cell=row.cells[0],b=make('button','bk-grid-touch-action');b.type='button';b.setAttribute('aria-label',tr('Satır işlemleri','Row actions'));b.setAttribute('aria-haspopup','dialog');
   b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();suppressClickUntil=0;show(g,b,0,null,cell)});cell.append(b)
  }
  return g;
 }
 function mount(){
  scheduled=false;if(owner()!==currentOwner){close(false);for(const g of mounted.values()){if(g.quickFilter)clearTableFilter(g);resetSort(g)}memory.clear();currentOwner=owner()}for(const [t,g] of mounted)if(!t.isConnected||!content.contains(t)){g.filterNotice?.remove();mounted.delete(t);if(menuGrid===g)close(false)}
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
  box.append(make('strong','bk-order-grid-title',tr('Satış işlemleri','Sales actions')));
  const run=fn=>()=>{if(uid!==owner()||!b.isConnected){close(false);return}suppressClickUntil=0;close();fn()};const group=make('div','bk-grid-command-group');
  for(const [title,fn] of [[label,()=>window.BKReports.open('crm',context)],[tr('Satış ayrıntılarını aç','Open sales details'),()=>b.click()]]){const item=button(title,run(fn));item.classList.add('bk-grid-command');group.append(item)}
  const foot=make('div','bk-grid-actions');foot.append(button(tr('Kapat','Close'),()=>close()));box.append(group,foot);document.body.append(box);menu=box;
  const rect=b.getBoundingClientRect(),x=point?.x??rect.left,y=point?.y??rect.bottom;box.style.left=Math.max(8,Math.min(x,innerWidth-box.offsetWidth-8))+'px';box.style.top=Math.max(8,Math.min(y,innerHeight-box.offsetHeight-8))+'px';
  box.querySelector('.bk-grid-command').focus();
 }
 content.addEventListener('contextmenu',e=>{const sales=salesButtonContext(e.target);if(sales){e.preventDefault();showSalesButton(sales,{x:e.clientX,y:e.clientY});return}const hit=contextHeader(e.target,window.getSelection());if(hit){if(!owner())return;e.preventDefault();show(hit.g,hit.th,hit.th.cellIndex,{x:e.clientX,y:e.clientY},hit.cell)}});
 function cancelPress(){if(press){clearTimeout(press.timer);press=null}}
 content.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!e.isPrimary||!owner())return;const hit=contextHeader(e.target,window.getSelection());if(!hit)return;cancelPress();const x=e.clientX,y=e.clientY;press={id:e.pointerId,x,y,timer:setTimeout(()=>{press=null;if(!hit.g.t.isConnected||!window.getSelection()?.isCollapsed)return;suppressClickUntil=Date.now()+800;show(hit.g,hit.th,hit.th.cellIndex,{x,y},hit.cell)},550)}},{passive:true});
 content.addEventListener('pointermove',e=>{if(press&&e.pointerId===press.id&&(Math.abs(e.clientX-press.x)>10||Math.abs(e.clientY-press.y)>10))cancelPress()},{passive:true});
 for(const name of ['pointerup','pointercancel','pointerleave'])content.addEventListener(name,cancelPress,{passive:true});
 content.addEventListener('click',e=>{if(Date.now()<suppressClickUntil){suppressClickUntil=0;e.preventDefault();e.stopImmediatePropagation()}},true);document.addEventListener('scroll',cancelPress,true);
 document.addEventListener('keydown',e=>{if(menu&&e.key==='Escape'){e.preventDefault();close();return}if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){const sales=salesButtonContext(e.target);if(sales){e.preventDefault();showSalesButton(sales);return}const hit=contextHeader(e.target,null);if(hit){e.preventDefault();show(hit.g,e.target.matches?.('tr[data-row][tabindex]')?e.target:hit.th,hit.th.cellIndex,null,hit.cell)}}});
 document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!opener?.contains(e.target))close(false)});
 mq.addEventListener('change',()=>{close(false);schedule()});new MutationObserver(schedule).observe(content,{subtree:true,childList:true});schedule();
})();
