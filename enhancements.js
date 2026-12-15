/* v3.11.0: user display preferences, live alerts, safe cross-module search. */
(() => {
 'use strict';
 const tr=(a,b)=>panelTr(a,b), str=v=>String(v??'').trim(), canSales=()=>['admin','editor'].includes(memberRole), arr=k=>Array.isArray(state[k])?state[k]:[];
 const normalize=v=>str(v).toLocaleLowerCase('tr-TR').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
 const find=(k,id)=>arr(k).find(x=>String(x.id)===String(id));
 const uid=()=>session?.user?.id||null;
 const key=()=>uid()?'bk-view-v1:'+uid():null;
 const defaults=['transit','arriving','stock','loading','papers','documents','followups'];
 const retiredWidgets=new Set(['customers','products','quotes','orders']);
 const notificationTypes=['stock','loading','eta','papers','follow'];
 const notificationDefaults=()=>({types:[...notificationTypes],loading:3,eta:7});
 const validDays=(v,fallback)=>Number.isInteger(v)&&v>=1&&v<=30?v:fallback;
 function normalizeNotifications(p){return {types:Array.isArray(p?.types)?notificationTypes.filter(x=>p.types.includes(x)):[...notificationTypes],loading:validDays(p?.loading,3),eta:validDays(p?.eta,7)}}
 function read(){
  try{const p=JSON.parse(localStorage.getItem(key())||'{}');return {density:p.density==='compact'?'compact':'normal',widgets:Array.isArray(p.widgets)?p.widgets.filter(x=>typeof x==='string'&&!retiredWidgets.has(x)).slice(0,20):defaults,read:Array.isArray(p.read)?p.read.filter(x=>typeof x==='string').slice(-500):[],notifications:normalizeNotifications(p.notifications)}}catch{return {density:'normal',widgets:[...defaults],read:[],notifications:notificationDefaults()}}
 }
 function write(p){if(!key())return false;try{localStorage.setItem(key(),JSON.stringify(p));return true}catch{return false}}
 function allowed(kind){return window.BK?.crmRecordEnabled(kind)!==false&&!!uid()&&!!memberRole&&(['orders','quotes','contacts','labels'].includes(kind)||(canSales()&&['documents','customers','products','opportunities','crm_activities'].includes(kind)))}
 function alerts(today=localDate(),horizons={loading:3,eta:7}){
  if(!uid())return [];
  const out=[], add=(type,kind,record,title,detail,signature,level='info')=>{if(allowed(kind))out.push({type,kind,id:String(record.id),title,detail,level,key:[type,kind,record.id,signature].join(':')})};
  const ref=o=>[o.company,o.no?'#'+o.no:''].filter(Boolean).join(' ');
  for(const o of arr('labels')){
   const s=stock(o);if(s.status==='YETERLİ')continue;
   add('stock','labels',o,tr('Etiket stok kontrolü','Label stock check')+' · '+str(o.color),tr('Durum: ','Status: ')+ (window.BKI18n?.t(s.status)||s.status)+(s.free!==null?' · '+fmt(s.free)+' '+tr('kullanılabilir','available'):''),s.status+'|'+s.free+'|'+s.target,s.free!==null&&s.free<=0?'danger':'warning');
  }
  for(const o of arr('orders')){
   const loading=diff(o.loading,today),eta=diff(o.eta,today);
   const isLoaded=o.loadingStatus==='Yükleme yapıldı';
   if(!isLoaded&&loading!==null&&loading>=0&&loading<=horizons.loading)add('loading','orders',o,tr('Yaklaşan yükleme','Upcoming loading')+' · '+ref(o),dateFmt(o.loading)+' · '+loading+' '+tr('gün','days'),o.loading,'info');
   if(eta!==null&&eta>=0&&eta<=horizons.eta)add('eta','orders',o,tr('Tahmini varış','Estimated arrival')+' · '+ref(o),dateFmt(o.eta)+' · '+eta+' '+tr('gün; teslim teyidi değil','days; not confirmed delivery'),o.eta,'info');
   if(isLoaded&&docs(o)!=='Hazır')add('papers','orders',o,tr('Evrak kontrolü','Document review')+' · '+ref(o),tr('Yüklemesi teyitli; SS, BL veya menşe bilgilerini kontrol edin.','Load confirmed; review SS, BL or origin documents.'),[o.ss,o.bl,o.origin].join('|'),'warning');
  }
  if(canSales()&&window.BK?.crmFeatureEnabled('followups')!==false){
   for(const c of arr('customers'))if(c.nextContact&&c.nextContact<=today&&c.status!=='Pasif')add('follow','customers',c,tr('Müşteri takibi','Customer follow-up')+' · '+str(c.company),dateFmt(c.nextContact)+' · '+tr('Takip tarihi geldi.','Follow-up due.'),c.nextContact,'warning');
   for(const o of arr('opportunities'))if(o.nextContact&&o.nextContact<=today&&!['Kazanıldı','Kaybedildi'].includes(o.stage))add('follow','opportunities',o,tr('Satış fırsatı takibi','Opportunity follow-up')+' · '+str(o.title||o.reference),dateFmt(o.nextContact),o.nextContact,'warning');
  }
  const weight={danger:0,warning:1,info:2};return out.sort((a,b)=>weight[a.level]-weight[b.level]||a.title.localeCompare(b.title,'tr'));
 }
 function notificationAlerts(){const p=read().notifications;return alerts(localDate(),p).filter(x=>p.types.includes(x.type))}
 function widgets(){
  const s=homeSummary(arr('orders'),arr('labels')),as=alerts(),ds=canSales()?arr('documents').filter(d=>!d.__example):[];
  return [
   ['transit',tr('Yoldaki siparişler','Orders in transit'),s.transit,tr('Tarihe göre tahmini','Estimated from dates'),'truck','orders',false],
   ['arriving',tr('Yaklaşan varışlar','Upcoming arrivals'),s.arriving,tr('Bugün ve sonraki 7 gün','Today and next 7 days'),'ship','orders',false],
   ['stock',tr('Stok uyarıları','Stock alerts'),s.alerts,tr('Etiket stok kontrolü','Label inventory check'),'alert','labels',s.alerts>0],
   ['loading',tr('Yaklaşan yüklemeler','Upcoming loads'),as.filter(x=>x.type==='loading').length,tr('Sonraki 3 gün','Next 3 days'),'truck','orders',false],
   ['papers',tr('Evrak kontrolü','Document review'),as.filter(x=>x.type==='papers').length,tr('Yüklemesi teyitli kayıtlar','Load-confirmed records'),'file','orders',as.some(x=>x.type==='papers')],
   ...(canSales()?[
    ['documents',tr('Kesin siparişler','Confirmed orders'),ds.filter(d=>d.purpose==='order'&&!d.archivedAt).length,tr('Aktif kesin siparişler','Active confirmed orders'),'file','documents',false],
    ['proforma',tr('Proforma / taslak','Quotations / drafts'),ds.filter(d=>d.purpose==='proforma'&&!d.archivedAt).length,tr('Kaydedilmiş teklifler','Saved quotations'),'file','documents',false],
    ['followups',tr('Takip bekleyenler','Follow-ups due'),as.filter(x=>x.type==='follow').length,tr('Müşteri ve fırsatlar','Customers and opportunities'),'alert','crm',as.some(x=>x.type==='follow')],
   ]:[])
  ];
 }
 function homeMetrics(metric){const selected=new Set(read().widgets),list=widgets().filter(w=>selected.has(w[0])&&w[5]!=='orders');return list.length?list.map(([,label,v,foot,icon,target,warn])=>metric(label,v,foot,icon,target,warn)).join(''):'<div class="bk-widget-empty">'+esc(tr('Göstergeler gizli. Görünümü düzenle ile seçebilirsiniz.','Widgets hidden. Choose them in Customize view.'))+'</div>'}
 function indexRecords(){
  if(!uid())return [];
  const rows=[],add=(kind,x,title,detail,fields)=>{if(allowed(kind)&&x.id)rows.push({kind,id:String(x.id),title:str(title)||'—',detail:str(detail),hay:normalize([title,detail,...fields].join(' '))})};
  for(const o of arr('orders'))add('orders',o,[o.company,o.no?'#'+o.no:''].join(' '),[o.country,o.port,o.booking].filter(Boolean).join(' · '),[o.forwarder,o.line,o.containerType,o.trackingLabel]);
  for(const q of arr('quotes'))add('quotes',q,[q.company,q.port].filter(Boolean).join(' · '),[q.country,q.size,q.date].filter(Boolean).join(' · '),[q.line,q.price]);
  for(const c of arr('contacts'))add('contacts',c,[c.company,c.name].filter(Boolean).join(' · '),contactEmails(c.email).join(' · '),[]);
  for(const l of arr('labels'))add('labels',l,l.color,tr('Etiket stok kaydı','Label inventory record'),[]);
  if(canSales()){
   for(const c of arr('customers'))add('customers',c,c.company||c.name,[c.country,c.person].filter(Boolean).join(' · '),[c.shortName,c.email,c.city]);
   for(const p of arr('products'))add('products',p,p.name||p.code,[p.code,p.hs,p.category].filter(Boolean).join(' · '),[...(Array.isArray(p.aliases)?p.aliases:[]),p.bag,p.labelColor]);
   for(const d of arr('documents'))if(!d.__example)add('documents',d,[d.reference,d.company].filter(Boolean).join(' · '),[d.country,d.archivedAt?tr('Arşiv','Archive'):d.purpose==='proforma'?'Proforma':tr('Kesin sipariş','Confirmed order')].filter(Boolean).join(' · '),(d.items||[]).flatMap(x=>[x.name,x.hs,x.batch]));
  }
  return rows;
 }
 const labels=()=>({orders:tr('Lojistik','Logistics'),quotes:tr('Navlun','Freight'),contacts:tr('Forwarder','Forwarder'),labels:tr('Etiket','Labels'),customers:tr('Müşteri','Customer'),products:tr('Ürün','Product'),documents:tr('Evrak / Sipariş','Document / Order'),opportunities:tr('Fırsat','Opportunity')});
 function search(q,kind='all'){
  const terms=normalize(q).split(/\s+/).filter(Boolean);
  if(terms.join('').length<2)return [];
  return indexRecords().filter(x=>(kind==='all'||x.kind===kind)&&terms.every(v=>x.hay.includes(v))).sort((a,b)=>Number(normalize(b.title).startsWith(terms[0]))-Number(normalize(a.title).startsWith(terms[0]))||a.title.localeCompare(b.title,'tr'));
 }
 function close(){const el=document.getElementById('bkEnhancementDialog');if(el?.open)el.close();el?.remove()}
 function modal(title,body,foot=''){
  if(!uid()||document.querySelector('dialog[open]'))return null;
  const el=document.createElement('dialog');el.id='bkEnhancementDialog';el.className='bk-confirm-dialog bk-enhancement-dialog';el.setAttribute('aria-labelledby','bkEnhanceTitle');
  el.innerHTML='<div class="bk-confirm-head"><h2 id="bkEnhanceTitle">'+esc(title)+'</h2><button class="btn" type="button" data-close aria-label="'+esc(tr('Kapat','Close'))+'">×</button></div><div class="bk-confirm-body">'+body+'</div><div class="bk-confirm-foot">'+foot+'<button type="button" class="btn" data-close>'+esc(tr('Kapat','Close'))+'</button></div>';
  el.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);el.addEventListener('cancel',e=>{e.preventDefault();close()});el.addEventListener('close',()=>el.remove(),{once:true});
  document.body.appendChild(el);el.showModal();return el;
 }
 function goRecord(kind,id){
  if(!allowed(kind))return;const owner=uid();close();
  const go=()=>{if(owner!==uid()||!allowed(kind)||saveBusy)return;const record=find(kind,id);if(!record){toast(tr('Kayıt artık bulunamıyor.','Record no longer available.'));return}
   if(kind==='documents'){window.BK.openDoc(record);return}
   const target=({customers:'crm',opportunities:'crm',crm_activities:'crm',contacts:'quotes'})[kind]||kind;
   if(kind==='quotes'){selectedPort=record.port;quotesTab='quotes'}if(kind==='contacts')quotesTab='contacts';
   navigate(target);if(page===target)openDrawer(kind,record);
  };
  const afterDrawer=()=>{if(window.BK.helpContext().hasDraft)window.BK.requestDocExit(go);else go()};
  if($('#drawerRoot .drawer-overlay'))void requestDrawerClose().then(ok=>{if(ok)afterDrawer()});else afterDrawer();
 }
 function resultRows(list){
  return list.map(x=>'<button type="button" class="bk-result-row" data-result-kind="'+esc(x.kind)+'" data-result-id="'+esc(x.id)+'"><span class="bk-result-type">'+esc(labels()[x.kind]||x.kind)+'</span><span class="bk-result-content"><b>'+esc(x.title)+'</b><small>'+esc(x.detail)+'</small></span><span aria-hidden="true">›</span></button>').join('');
 }
 function bindResults(el){el.addEventListener('click',e=>{const b=e.target.closest('[data-result-kind]');if(b)goRecord(b.dataset.resultKind,b.dataset.resultId)})}
 function openSearch(initialQuery=''){
  if(window.BKFeatureCenter?.available('search',true)===false)return;
  const cats=['all','orders','quotes','contacts','labels',...(canSales()?['customers','products','documents']:[])],el=modal(tr('Genel arama','Global search'),'<input id="bkGlobalSearchInput" type="search" autocomplete="off" placeholder="'+esc(tr('Müşteri, ürün, sipariş no, HS kodu…','Customer, product, order no, HS code…'))+'" aria-label="'+esc(tr('Genel arama','Global search'))+'"><div class="bk-search-categories">'+cats.map(k=>'<button class="btn'+(k==='all'?' primary':'')+'" type="button" data-search-category="'+k+'">'+esc(k==='all'?tr('Tümü','All'):labels()[k])+'</button>').join('')+'</div><div id="bkSearchResults" class="bk-results" aria-live="polite"></div>');
  if(!el)return;const input=el.querySelector('input'),holder=el.querySelector('#bkSearchResults');let category='all';
  const draw=()=>{const query=input.value,results=search(query,category);holder.innerHTML='<p class="bk-results-count">'+esc(normalize(query).length<2?tr('En az iki karakter girin.','Enter at least two characters.'):results.length+' '+tr('sonuç','results')+(results.length>50?' · '+tr('İlk 50 gösteriliyor','Showing first 50'):''))+'</p>'+resultRows(results.slice(0,50))};
  input.value=typeof initialQuery==='string'?initialQuery.slice(0,300):'';input.addEventListener('input',draw);el.querySelectorAll('[data-search-category]').forEach(b=>b.onclick=()=>{category=b.dataset.searchCategory;el.querySelectorAll('[data-search-category]').forEach(x=>x.classList.toggle('primary',x===b));draw()});bindResults(el);draw();input.focus();return true;
 }
 function updateBell(){
  const el=document.getElementById('bkAlertCount');if(!el)return;const readSet=new Set(read().read),count=notificationAlerts().filter(x=>!readSet.has(x.key)).length;el.hidden=!count;el.textContent=count>99?'99+':String(count);
 }
 function openAlerts(){
  if(window.BKFeatureCenter?.available('notifications',true)===false)return;
  const list=notificationAlerts(),seen=new Set(read().read),el=modal(tr('Bildirim merkezi','Notification centre'),'<p class="bk-results-count">'+esc(tr('Kayıtlı tarihler ve stok verilerinden hesaplanan panel içi uyarılar.','In-panel alerts calculated from saved dates and stock records.'))+'</p><div class="bk-results">'+(list.length?list.map(x=>'<button type="button" class="bk-result-row bk-alert-row '+esc(x.level)+'" data-result-kind="'+esc(x.kind)+'" data-result-id="'+esc(x.id)+'"><span class="bk-alert-dot'+(seen.has(x.key)?' seen':'')+'"></span><span class="bk-result-content"><b>'+esc(x.title)+'</b><small>'+esc(x.detail)+'</small></span><span>›</span></button>').join(''):'<p class="bk-results-count">'+esc(tr('Aktif uyarı yok.','No active alerts.'))+'</p>')+'</div>','<button class="btn" type="button" data-read>'+esc(tr('Tümünü okundu işaretle','Mark all as read'))+'</button>');
  if(!el)return;bindResults(el);el.querySelector('[data-read]').onclick=()=>{const p=read();p.read=list.map(x=>x.key).slice(-500);write(p);updateBell();el.querySelectorAll('.bk-alert-dot').forEach(x=>x.classList.add('seen'));toast(tr('Uyarılar okundu olarak işaretlendi.','Alerts marked as read.'))};
 }
 function apply(){if(!uid())return;document.documentElement.dataset.density=read().density;updateBell()}
 function openPreferences(){
  const p=read(),list=widgets(),chosen=new Set(p.widgets),el=modal(tr('Görünümü düzenle','Customize view'),'<div class="bk-preference-head"><h3>'+esc(tr('Kayıt görünümü','Record density'))+'</h3><div class="bk-density-options"><label><input type="radio" name="density" value="normal" '+(p.density==='normal'?'checked':'')+'> '+esc(tr('Normal','Normal'))+'</label><label><input type="radio" name="density" value="compact" '+(p.density==='compact'?'checked':'')+'> '+esc(tr('Kompakt','Compact'))+'</label></div><small>'+esc(tr('Kompakt görünüm tablo satırlarının boşluğunu azaltır; veriler değişmez.','Compact reduces table row spacing; data is unchanged.'))+'</small></div><h3>'+esc(tr('Genel bakış göstergeleri','Overview widgets'))+'</h3><div class="bk-widget-options">'+list.map(w=>'<label><input type="checkbox" value="'+esc(w[0])+'" data-widget '+(chosen.has(w[0])?'checked':'')+'><span><b>'+esc(w[1])+'</b><small>'+esc(w[3])+'</small></span></label>').join('')+'</div><p class="bk-results-count">'+esc(tr('Tercihler bu cihazda yalnızca mevcut hesabınız için saklanır.','Preferences are stored on this device for your account only.'))+'</p>','<button type="button" class="btn" data-reset>'+esc(tr('Varsayılana dön','Reset defaults'))+'</button><button type="button" class="btn primary" data-apply>'+esc(tr('Uygula','Apply'))+'</button>');
  if(!el)return;el.querySelector('[data-reset]').onclick=()=>{el.querySelector('[value="normal"]').checked=true;el.querySelectorAll('[data-widget]').forEach(x=>x.checked=defaults.includes(x.value))};el.querySelector('[data-apply]').onclick=()=>{const next=read();next.density=el.querySelector('[name="density"]:checked')?.value==='compact'?'compact':'normal';next.widgets=[...el.querySelectorAll('[data-widget]:checked')].map(x=>x.value);write(next);close();apply();if(page==='home')render();toast(tr('Görünüm kaydedildi.','View saved.'))};
 }
 function notificationSettings(){
  if(!uid())return;const p=read().notifications,owner=uid();
  const labels=[['stock',tr('Etiket stok uyarıları','Label stock alerts'),tr('Minimum stok ve kullanılabilir miktar','Minimum stock and available quantity')],['loading',tr('Yaklaşan yüklemeler','Upcoming loads'),tr('Yükleme tarihi yaklaşınca','When loading is approaching')],['eta',tr('Yaklaşan varışlar','Upcoming arrivals'),tr('Tahmini varış tarihi yaklaşınca','When ETA is approaching')],['papers',tr('Eksik evraklar','Missing documents'),tr('Yükleme sonrası evrak kontrolü','Document checks after loading')],...(canSales()?[['follow',tr('CRM müşteri ve fırsat takibi','CRM customer and opportunity follow-up'),tr('Takip tarihi geldiğinde','When follow-up is due')]]:[])];
  const opt=(value)=>Array.from({length:30},(_,i)=>i+1).map(n=>'<option value="'+n+'"'+(n===value?' selected':'')+'>'+n+' '+esc(tr('gün','days'))+'</option>').join('');
  const el=modal(tr('Bildirim ayarları','Notification settings'),'<p>'+esc(tr('Panel içinde görmek istediğiniz uyarıları seçin. Bu tercihler bu cihazda hesabınıza özeldir; e-posta veya telefon bildirimi gönderilmez.','Choose in-panel alerts. Preferences are account-specific on this device; no email or push notifications are sent.'))+'</p><div class="bk-widget-options bk-notification-options">'+labels.map(([k,a,b])=>'<label><input type="checkbox" data-notif-type="'+k+'" '+(p.types.includes(k)?'checked':'')+'><span><b>'+esc(a)+'</b><small>'+esc(b)+'</small></span></label>').join('')+'</div><div class="bk-settings-notification-days"><label>'+esc(tr('Yükleme uyarısı kaç gün önce?','Loading alert lead time'))+'<select data-notif-days="loading">'+opt(p.loading)+'</select></label><label>'+esc(tr('ETA uyarısı kaç gün önce?','ETA alert lead time'))+'<select data-notif-days="eta">'+opt(p.eta)+'</select></label></div>','<button class="btn" type="button" data-notif-reset>'+esc(tr('Varsayılana dön','Reset defaults'))+'</button><button class="btn primary" type="button" data-notif-save>'+esc(tr('Kaydet','Save'))+'</button>');
  if(!el)return;
  el.querySelector('[data-notif-reset]').onclick=()=>{el.querySelectorAll('[data-notif-type]').forEach(x=>x.checked=true);el.querySelector('[data-notif-days="loading"]').value='3';el.querySelector('[data-notif-days="eta"]').value='7'};
  el.querySelector('[data-notif-save]').onclick=()=>{if(owner!==uid())return;const next=read(),visible=new Set(labels.map(x=>x[0])),types=[...next.notifications.types.filter(x=>!visible.has(x)),...Array.from(el.querySelectorAll('[data-notif-type]:checked'),x=>x.dataset.notifType)];next.notifications=normalizeNotifications({types,loading:Number(el.querySelector('[data-notif-days="loading"]').value),eta:Number(el.querySelector('[data-notif-days="eta"]').value)});if(!write(next)){toast(tr('Tercihler kaydedilemedi.','Could not save preferences.'));return}close();apply();toast(tr('Bildirim tercihleri kaydedildi.','Notification preferences saved.'))};
 }
 function onClick(e){const b=e.target.closest('[data-enhancement]');if(!b)return;const x=b.dataset.enhancement;if(x==='search'){const field=b.closest('.bk-toolbar-search')?.querySelector('input');if(openSearch(field?.value||'')&&field)field.value=''}if(x==='alerts')openAlerts();if(x==='preferences')openPreferences();if(x==='notification-settings')notificationSettings()}
 document.addEventListener('click',onClick);
 document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&uid()&&!document.querySelector('dialog[open]')){e.preventDefault();openSearch()}});
 window.BKEnhance={apply,close,homeMetrics,widgets,alerts,search,goRecord,openSearch,openAlerts,openPreferences,notificationSettings};
})();
