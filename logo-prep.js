/* Birsen Kimya Logo ERP offline preparation v1 */
(function logoPrepInit(){
 'use strict';
 const ID='logo-integration-prep-v1', tr=(a,b)=>panelTr(a,b), txt=v=>String(v??'').trim(), norm=v=>txt(v).normalize('NFKC').toUpperCase(), clone=v=>JSON.parse(JSON.stringify(v)), list=v=>Array.isArray(v)?v:[], admin=()=>!!session&&memberRole==='admin', limit=(v,n=120)=>txt(v).slice(0,n);
 const numeric=v=>txt(v)!==''&&Number.isFinite(Number(v))?Number(v):null;
 const dateOK=v=>/^\d{4}-\d{2}-\d{2}$/.test(txt(v))&&Number.isFinite(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
 const round=(v,n=2)=>Math.round((v+Number.EPSILON)*10**n)/10**n;
 const fields=[
 ['product','Logo ürünü','Logo product',120],['version','Sürüm','Version',60],['method','Desteklenen bağlantı yöntemi','Supported integration method',120],['deployment','Kurulum türü / ortam','Deployment / environment',120],['companyCode','Logo firma kodu','Logo company code',40],['periodCode','Logo dönem kodu','Logo period code',40],['periodYear','Dönem yılı','Period year',4],['warehouseCode','Ambar kodu','Warehouse code',40]
 ];
 const checks=[
 ['license','Entegrasyon lisansı ve izinleri doğrulandı','Integration license and permissions confirmed'],
 ['docs','Teknik dokümantasyon alındı','Technical documentation received'],
 ['test','Ayrı test ortamı sağlandı','Separate test environment available'],
 ['network','Güvenli sunucu bağlantısı belirlendi','Secure server connectivity agreed'],
 ['ownership','Veri sahipliği ve işlem kuralları onaylandı','Data ownership and transaction rules agreed'],
 ['units','Birim, döviz, vergi ve yuvarlama kuralları doğrulandı','Unit, currency, tax and rounding rules verified'],
 ['support','Bakım, hata takibi ve sorumlular belirlendi','Maintenance, error handling and owners agreed']
 ];
 const profileList=()=>list(state.doc_settings.find(x=>x.id==='seller-profiles-v35')?.profiles).filter(x=>txt(x.key)&&txt(x.name)).map(x=>({key:txt(x.key),name:txt(x.name)}));
 const saved=()=>state.doc_settings.find(x=>x.id===ID);
 const empty=()=>({id:ID,schemaVersion:1,scopes:[]});
 const companyName=c=>txt(c?.company||c?.name);
 const newScope=k=>({sellerKey:k,technical:{},checklist:{},customers:[],products:[]});
 const findScope=(cfg,k)=>list(cfg?.scopes).find(x=>x.sellerKey===k);
 function validConfig(cfg){
  if(!cfg||cfg.id!==ID||cfg.schemaVersion!==1||!Array.isArray(cfg.scopes)||cfg.scopes.length>50)throw Error(tr('Entegrasyon hazırlık kaydının sürümü desteklenmiyor.','Unsupported integration preparation record.'));
  const seen=new Set();
  for(const s of cfg.scopes){
   if(!txt(s.sellerKey)||seen.has(s.sellerKey)||!Array.isArray(s.customers)||!Array.isArray(s.products)||!s.technical||!s.checklist)throw Error(tr('Eşleştirme yapısı geçersiz.','Invalid mapping structure.'));
   seen.add(s.sellerKey);
   for(const k of ['customers','products']){
    const ids=new Set(), codes=new Map();
    for(const m of s[k]){
     if(!txt(m.localId)||ids.has(m.localId))throw Error(tr('Tekrarlanan panel kaydı.','Duplicate panel record.'));
     ids.add(m.localId);
     if(txt(m.code)){const key=norm(m.code);if(codes.has(key))throw Error(tr('Aynı Logo kodu birden fazla kayda atanmış: ','Logo code assigned more than once: ')+m.code);codes.set(key,m.localId);}
     if(m.verified===true&&(!txt(m.code)||(k==='products'&&(!txt(m.unitCode)||!(numeric(m.kgPerUnit)>0)||!Number.isInteger(numeric(m.quantityDecimals))||numeric(m.quantityDecimals)<0||numeric(m.quantityDecimals)>6))))throw Error(tr('Onaylanan eşleştirmede kod veya birim bilgisi eksik.','Verified mapping lacks a code or unit definition.'));
    }
   }
   if(txt(s.technical.periodYear)&&!/^\d{4}$/.test(txt(s.technical.periodYear)))throw Error(tr('Dönem yılı dört haneli olmalıdır.','Period year must have four digits.'));
  }
  return cfg;
 }
 function mapping(scope,kind,id){return list(scope?.[kind]).find(x=>x.localId===id);}
 function previewOrder(d,cfg,localState=state){
  const errors=[],error=(a,b)=>errors.push(tr(a,b)), require=(condition,a,b)=>{if(!condition)error(a,b)};
  try{validConfig(cfg)}catch(e){return{errors:[e.message],payload:null}}
  if(!d||d.purpose!=='order'||d.deletedAt||d.archivedAt||d.__example){error('Yalnızca aktif, kaydedilmiş kesin siparişler kontrol edilebilir.','Only active saved confirmed orders can be checked.');return{errors,payload:null}}
  const profiles=list(localState.doc_settings.find(x=>x.id==='seller-profiles-v35')?.profiles);
  const seller=profiles.find(p=>p.key===d.sellerKey);
  require(!!seller&&!!txt(d.sellerName)&&norm(seller.name)===norm(d.sellerName),'Satıcı şirketi doğrulayın.','Verify the seller company.');
  const scope=findScope(cfg,d.sellerKey),t=scope?.technical||{};
  require(!!scope,'Satıcı şirket için eşleştirme oluşturun.','Create mappings for the seller.');
  require(!!txt(d.id)&&!!txt(d.reference),'Sipariş kimliği ve referansı eksik.','Order ID or reference missing.');
  require(dateOK(d.orderDate),'Sipariş tarihi geçersiz.','Invalid order date.');
  require(['USD','EUR','GBP','TRY'].includes(txt(d.currency)),'Sipariş para birimini kontrol edin.','Check order currency.');
  require(!!txt(d.country),'Ülke eksik.','Country missing.');
  require(!!txt(d.incoterm)&&!!txt(d.payment),'Teslim ve ödeme şartları eksik.','Delivery and payment terms missing.');
  for(const [k,a,b] of fields)require(!!txt(t[k]),a+': eksik.',b+': missing.');
  if(dateOK(d.orderDate)&&txt(t.periodYear))require(d.orderDate.slice(0,4)===txt(t.periodYear),'Sipariş yılı ile Logo dönemi yılı uyuşmuyor.','Order year and Logo period year differ.');
  for(const [k,a,b] of checks)require(scope?.checklist?.[k]===true,a+' — kontrol bekliyor.',b+' — pending review.');
  const cust=list(localState.customers).find(x=>x.id===d.customerId),cm=mapping(scope,'customers',d.customerId);
  require(!!cust&&!!txt(d.customerId)&&!!txt(cm?.code)&&cm?.verified===true,'Müşterinin doğrulanmış cari kodu yok.','Customer lacks a verified account code.');
  const duplicate=list(localState.documents).some(x=>x.id!==d.id&&!x.deletedAt&&x.purpose==='order'&&x.sellerKey===d.sellerKey&&x.customerId===d.customerId&&norm(x.reference)===norm(d.reference));
  require(!duplicate,'Aynı müşteri ve referansla başka sipariş var.','Another order has the same customer and reference.');
  let calc;try{calc=window.BK.calcDoc(d)}catch{error('Sipariş hesaplanamadı.','Could not calculate order.');return{errors,payload:null}}
  const lines=[],seen=new Set();
  for(const [i,r] of list(calc.rows).entries()){
   const name=txt(r.name)||('#'+(i+1)),p=list(localState.products).find(x=>x.id===r.productId),m=mapping(scope,'products',r.productId);
   const kg=numeric(r.qty),price=numeric(r.price),factor=numeric(m?.kgPerUnit),dec=numeric(m?.quantityDecimals);
   if(!p||!m?.verified||!txt(m.code)||!txt(m.unitCode)||!(factor>0)||!Number.isInteger(dec)||dec<0||dec>6){errors.push(name+': '+tr('Doğrulanmış malzeme kodu / birim yok.','No verified item code / unit.'));continue}
   if(!txt(r.id)||seen.has(r.id)||!(kg>0)||price===null||price<0){errors.push(name+': '+tr('Satır kimliği, miktar veya fiyat geçersiz.','Invalid line ID, quantity or price.'));continue}
   seen.add(r.id);
   const qty=round(kg/factor,dec),unitPrice=round(price*factor,6),amount=round(kg*price);
   if(!Number.isFinite(qty)||!Number.isFinite(unitPrice)||Math.abs(qty*factor-kg)>0.000001||Math.abs(round(qty*unitPrice)-amount)>0.009){errors.push(name+': '+tr('Birim dönüşümü miktar veya tutarı değiştiriyor.','Unit conversion changes quantity or amount.'));continue}
   lines.push({lineId:r.id,localProductId:p.id,logoItemCode:m.code,logoUnitCode:m.unitCode,kgPerUnit:factor,quantityKg:kg,unitPricePerKg:price,targetQuantity:qty,targetUnitPrice:unitPrice,netAmount:amount});
  }
  require(list(calc.rows).length>0,'Sipariş satırı bulunamadı.','No order lines.');
  require(lines.length===list(calc.rows).length,'Tüm ürün satırları doğrulanmalı.','All order lines must be verified.');
  const sum=round(lines.reduce((s,x)=>s+x.netAmount,0));
  require(Number.isFinite(calc.itemTotal)&&Math.abs(sum-calc.itemTotal)<0.01,'Ürün satır toplamları uyuşmuyor.','Item totals do not reconcile.');
  // An ERP-specific adapter must explicitly model freight, allowances and manual overrides.
  const freight=numeric(d.freightRevenue)??0,manual=numeric(d.manualTotal),fob=numeric(d.fobOverride);
  require(['freightRevenue','manualTotal','fobOverride'].every(k=>!txt(d[k])||numeric(d[k])!==null),'Geçersiz manuel tutar.','Invalid manual amount.');
  require(freight===0&&manual===null&&fob===null,'Navlun gelirini veya manuel toplamı içeren sipariş için Logo tutar kuralları henüz tanımlı değil.','Logo amount rules for freight revenue or manual overrides are not defined.');
  require(Number.isFinite(calc.total)&&Math.abs(sum-calc.total)<0.01,'Sipariş genel toplamı satırlarla uyuşmuyor.','Order total does not reconcile with lines.');
  if(errors.length)return{errors,payload:null};
  return{errors,payload:{schema:'birsen.logo.preflight.v1',purpose:'OFFLINE_REVIEW_ONLY',transmissionEnabled:false,idempotencyCandidate:`${d.sellerKey}:${d.id}`,orderId:d.id,orderReference:d.reference,orderDate:d.orderDate,sellerKey:d.sellerKey,logoCompanyCode:t.companyCode,logoPeriodCode:t.periodCode,logoWarehouseCode:t.warehouseCode,localCustomerId:cust.id,logoCustomerCode:cm.code,country:d.country,currency:d.currency,incoterm:d.incoterm,paymentTerms:d.payment,lines,netTotal:sum}};
 }
 let dialog=null,draft=null,rev=null,owner=null,scopeKey='',tab='technical',orderId='',dirty=false,busy=false,search='';
 const active=()=>admin()&&session.user?.id===owner&&dialog?.open;
 const field=(k,a,b,n,v)=>`<label class="bk-logo-field"><span>${esc(tr(a,b))}</span><input type="text" maxlength="${n}" data-tech="${k}" value="${esc(v??'')}" autocomplete="off"></label>`;
 function button(action,label,cls='btn',extra=''){return `<button type="button" class="${cls}" data-logo-action="${action}" ${extra}>${esc(label)}</button>`}
 function current(){return findScope(draft,scopeKey)}
 function setDirty(){dirty=true;if(dialog){const e=dialog.querySelector('[data-logo-dirty]');if(e)e.textContent=tr('Kaydedilmedi','Unsaved')}}
 function renderTechnical(){
  const s=current(),t=s.technical;
  return `<div class="bk-logo-fields">${fields.map(([k,a,b,n])=>field(k,a,b,n,t[k])).join('')}</div><h3>${esc(tr('Logo danışmanı ile doğrulanacaklar','Confirm with Logo consultant'))}</h3><div class="bk-logo-checklist">${checks.map(([k,a,b])=>`<label><input type="checkbox" data-check="${k}" ${s.checklist[k]===true?'checked':''}>${esc(tr(a,b))}</label>`).join('')}</div><p class="bk-logo-note">${esc(tr('Yalnızca teknik bilgiler girin. API anahtarı, parola, token veya bağlantı şifresi bu ekranda tutulmaz.','Enter non-secret technical information only. Do not store API keys, passwords or tokens here.'))}</p>`;
 }
 function renderMappings(kind){
  const s=current(),rows=list(state[kind]).filter(o=>!o.deletedAt&&txt(o.id)).map(o=>({o,m:mapping(s,kind,o.id)||{}}));
  const q=norm(search),filtered=rows.filter(({o,m})=>!q||norm([kind==='customers'?companyName(o):o.name,o.country,o.code,m.code].join(' ')).includes(q));
  const verified=rows.filter(({m})=>m.verified===true).length;
  const input=(key,m,o,placeholder,extra='')=>`<input type="text" maxlength="${key==='code'||key==='unitCode'?100:24}" data-map="${key}" data-kind="${kind}" data-local="${esc(o.id)}" value="${esc(m[key]??'')}" placeholder="${esc(placeholder)}" ${extra}>`;
  const body=filtered.map(({o,m})=>`<tr><td><b>${esc(kind==='customers'?companyName(o):o.name)}</b><small>${esc(kind==='customers'?txt(o.country):txt(o.code))}</small></td><td>${input('code',m,o,tr('Logo kodu','Logo code'))}</td>${kind==='products'?`<td>${input('unitCode',m,o,tr('Birim','Unit'))}</td><td>${input('kgPerUnit',m,o,'kg','inputmode="decimal"')}</td><td>${input('quantityDecimals',m,o,'0–6','inputmode="numeric"')}</td>`:''}<td><label class="bk-logo-verify"><input type="checkbox" data-map="verified" data-kind="${kind}" data-local="${esc(o.id)}" ${m.verified?'checked':''}>${esc(tr('Onaylı','Verified'))}</label></td></tr>`).join('');
  return `<div class="bk-logo-listbar"><input data-logo-search type="search" maxlength="120" placeholder="${esc(tr('Kayıt veya kod ara…','Search record or code…'))}" value="${esc(search)}"><small>${verified} / ${rows.length} ${esc(tr('onaylı','verified'))}</small>${button('template',tr('Liste indir','Export list'),'btn tiny')}</div><div class="bk-logo-table"><table><thead><tr><th>${esc(kind==='customers'?tr('Müşteri','Customer'):tr('Ürün','Product'))}</th><th>${esc(tr('Logo kodu','Logo code'))}</th>${kind==='products'?`<th>${esc(tr('Logo birimi','Logo unit'))}</th><th>${esc(tr('1 birim = kg','1 unit = kg'))}</th><th>${esc(tr('Miktar ondalığı','Qty decimals'))}</th>`:''}<th>${esc(tr('Doğrulama','Verification'))}</th></tr></thead><tbody>${body||`<tr><td colspan="${kind==='products'?6:3}">${esc(tr('Kayıt yok.','No records.'))}</td></tr>`}</tbody></table></div><p class="bk-logo-note">${esc(kind==='products'?tr('Örnek dönüşüm: Logo birimi KG ise 1, MT ise 1000; çuval için doğrulanmış kg değeri. Birim ve ondalık bilgilerini Logo danışmanı teyit etmeli.','Example: KG = 1, MT = 1000; for bags use verified kg per bag. Confirm unit and decimal precision with the Logo consultant.'):tr('Kodu Logo cari kartından doğrulayın. Firma adına göre otomatik eşleştirme yapılmaz.','Verify the code from the Logo account card. Names are not matched automatically.'))}</p>`;
 }
 function renderOrders(){
  const rows=list(state.documents).filter(d=>d.purpose==='order'&&!d.deletedAt&&!d.archivedAt&&!d.__example&&d.sellerKey===scopeKey);
  if(!rows.some(d=>d.id===orderId))orderId=rows[0]?.id||'';
  const d=rows.find(x=>x.id===orderId),p=d&&!dirty?previewOrder(d,draft):null;
  return `<div class="bk-logo-listbar"><label class="bk-logo-field"><span>${esc(tr('Kesin sipariş','Confirmed order'))}</span><select data-logo-order><option value="">${esc(tr('Seçiniz','Select'))}</option>${rows.map(d=>`<option value="${esc(d.id)}"${d.id===orderId?' selected':''}>${esc([d.reference,d.company].filter(Boolean).join(' · '))}</option>`).join('')}</select></label></div>${dirty?`<p class="bk-logo-note">${esc(tr('Ön kontrol için önce eşleştirmeleri kaydedin.','Save mappings before the preflight check.'))}</p>`:!d?`<p class="bk-logo-note">${esc(tr('Bu şirket için aktif kesin sipariş yok.','No active confirmed order for this company.'))}</p>`:p.errors.length?`<div class="bk-logo-result"><h3>${esc(tr('Kontrol bekleyen maddeler','Pending checks'))} (${p.errors.length})</h3><ul>${p.errors.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:`<div class="bk-logo-result"><h3>${esc(tr('Yerel ön kontrol başarılı','Local preflight passed'))}</h3><p>${esc(tr('Bu dosya Logo API formatı değildir; hiçbir kayıt gönderilmez.','This is not a Logo API format; nothing is transmitted.'))}</p>${button('export-order',tr('Ön kontrol JSON indir','Download review JSON'),'btn primary')}<pre>${esc(JSON.stringify(p.payload,null,2))}</pre></div>`}`;
 }
 function draw(){
  if(!dialog)return;const profiles=profileList();if(!profiles.some(p=>p.key===scopeKey))scopeKey=profiles[0]?.key||'';
  if(scopeKey&&!current())draft.scopes.push(newScope(scopeKey));
  const tabs=[['technical','Teknik bilgiler','Technical details'],['customers','Cari kodları','Accounts'],['products','Malzeme kodları','Items'],['orders','Sipariş ön kontrolü','Order preflight']];
  dialog.querySelector('.bk-logo-body').innerHTML=profiles.length?`<div class="bk-logo-company"><label>${esc(tr('Satıcı şirket','Seller company'))}<select data-logo-company>${profiles.map(p=>`<option value="${esc(p.key)}"${scopeKey===p.key?' selected':''}>${esc(p.name)}</option>`).join('')}</select></label><span class="bk-logo-disabled">${esc(tr('Bağlantı kapalı • hazırlık modu','Disconnected • preparation mode'))}</span></div><div class="bk-logo-tabs">${tabs.map(([k,a,b])=>button('tab',tr(a,b),'btn tiny'+(tab===k?' primary':''),`data-tab="${k}" aria-pressed="${tab===k}"`)).join('')}</div><div class="bk-logo-pane">${tab==='technical'?renderTechnical():tab==='orders'?renderOrders():renderMappings(tab)}</div>`:`<p class="bk-logo-note">${esc(tr('Önce şirket profillerini tanımlayın.','Create seller profiles first.'))}</p>`;
  dialog.querySelector('[data-logo-dirty]').textContent=dirty?tr('Kaydedilmedi','Unsaved'):tr('Hazırlık modu','Preparation mode');
  dialog.querySelector('[data-logo-action="save"]').disabled=!profiles.length||busy;
 }
 function close(force=false){
  if(!dialog)return;if(busy&&!force)return;
  const d=dialog;dialog=null;draft=null;owner=null;dirty=false;busy=false;search='';orderId='';
  if(d.open)d.close();d.remove();
 }
 function requestClose(){if(busy)return;if(!dirty||window.confirm(tr('Kaydedilmemiş entegrasyon hazırlıkları kapatılsın mı?','Discard unsaved integration preparation changes?')))close();}
 function open(){
  if(!admin()||page!=='settings'||dialog||saveBusy||loadingTask||document.querySelector('dialog[open]'))return;
  try{
   draft=clone(saved()||empty());validConfig(draft);rev=revisionMap.get(rk('doc_settings',ID))??null;owner=session.user.id;dirty=false;busy=false;tab='technical';scopeKey=profileList()[0]?.key||'';search='';
   dialog=document.createElement('dialog');dialog.id='bkLogoPrepDialog';dialog.className='bk-confirm-dialog bk-logo-dialog';dialog.setAttribute('aria-labelledby','bkLogoPrepTitle');
   dialog.innerHTML=`<div class="bk-confirm-head"><h2 id="bkLogoPrepTitle">${esc(tr('Logo ERP hazırlığı','Logo ERP preparation'))}</h2>${button('close','×','btn tiny','aria-label="Close / Kapat"')}</div><div class="bk-logo-body"></div><div class="bk-logo-footer"><span data-logo-dirty></span>${button('save',tr('Hazırlıkları kaydet','Save preparation'),'btn primary')}</div>`;
   dialog.addEventListener('cancel',e=>{e.preventDefault();requestClose()});dialog.addEventListener('click',onClick);dialog.addEventListener('input',onInput);dialog.addEventListener('change',onChange);
   document.body.appendChild(dialog);dialog.showModal();draw();
  }catch(e){close(true);toast(e.message)}
 }
 function getMap(el){
  const k=el.dataset.kind,id=el.dataset.local,s=current();if(!['customers','products'].includes(k)||!list(state[k]).some(o=>o.id===id)||!s)return null;
  let m=mapping(s,k,id);if(!m){m={localId:id,code:'',verified:false,...(k==='products'?{unitCode:'',kgPerUnit:'',quantityDecimals:''}:{})};s[k].push(m)}return m;
 }
 function onInput(e){
  if(!active()||busy)return;const el=e.target,s=current();if(!s)return;
  if(el.dataset.tech){const f=fields.find(x=>x[0]===el.dataset.tech);if(f){const value=limit(el.value,f[3]);if(value===s.technical[f[0]])return;s.technical[f[0]]=value;for(const [k] of checks)s.checklist[k]=false;for(const box of dialog.querySelectorAll('[data-check]'))box.checked=false;if(['product','companyCode','deployment'].includes(f[0]))for(const kind of ['customers','products'])for(const m of s[kind])m.verified=false;setDirty()}return}
  if(el.dataset.map&&el.dataset.map!=='verified'){
   const k=el.dataset.map;if(!['code','unitCode','kgPerUnit','quantityDecimals'].includes(k))return;
   const m=getMap(el);if(!m)return;m[k]=limit(el.value,100);m.verified=false;const row=el.closest('tr');if(row)row.querySelector('[data-map="verified"]').checked=false;setDirty()
  }
 }
 function onChange(e){
  if(!active()||busy)return;const el=e.target,s=current();if(!s)return;
  if(el.hasAttribute('data-logo-company')){scopeKey=el.value;orderId='';search='';draw()}
  else if(el.hasAttribute('data-logo-order')){orderId=el.value;draw()}
  else if(el.hasAttribute('data-logo-search')){search=el.value;draw()}
  else if(el.dataset.check&&checks.some(x=>x[0]===el.dataset.check)){s.checklist[el.dataset.check]=el.checked;setDirty()}
  else if(el.dataset.map==='verified'){const m=getMap(el);if(!m)return;m.verified=el.checked;setDirty()}
 }
 async function persist(){
  if(!active()||busy||saveBusy||loadingTask)return;
  try{
   const cfg=clone(draft);validConfig(cfg);
   if((revisionMap.get(rk('doc_settings',ID))??null)!==rev)throw Error(tr('Kayıt değişmiş. Kapatıp yeniden açın.','Record changed. Close and reopen.'));
   busy=true;saveBusy=true;dialog.querySelector('[data-logo-action="save"]').disabled=true;
   await saveRecord('doc_settings',cfg,rev===null,rev);
   if(!active())return;rev=revisionMap.get(rk('doc_settings',ID))??null;draft=clone(saved()||cfg);dirty=false;toast(tr('Logo hazırlıkları kaydedildi.','Logo preparation saved.'));
  }catch(e){toast(e.message)}finally{busy=false;saveBusy=false;if(active())draw()}
 }
 function csvValue(v){let s=String(v??'');if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
 function exportTemplate(){
  const k=tab;if(!['customers','products'].includes(k))return;
  const s=current(),header=k==='customers'?['Panel ID','Firma','Ülke','Logo cari kodu','Onaylı']:['Panel ID','Ürün','Panel kodu','Logo malzeme kodu','Logo birimi','kg / birim','Miktar ondalığı','Onaylı'];
  const rows=list(state[k]).filter(o=>!o.deletedAt).map(o=>{const m=mapping(s,k,o.id)||{};return k==='customers'?[o.id,companyName(o),o.country,m.code,m.verified?'Evet':'Hayır']:[o.id,o.name,o.code,m.code,m.unitCode,m.kgPerUnit,m.quantityDecimals,m.verified?'Evet':'Hayır']});
  download('\ufeff'+[header,...rows].map(r=>r.map(csvValue).join(';')).join('\r\n'),`Logo_${k}_${scopeKey}_eslestirme.csv`,'text/csv;charset=utf-8');
 }
 function onClick(e){
  const b=e.target.closest('[data-logo-action]');if(!b||!active())return;const a=b.dataset.logoAction;
  if(a==='close'){requestClose();return}if(busy)return;
  if(a==='tab'&&['technical','customers','products','orders'].includes(b.dataset.tab)){tab=b.dataset.tab;search='';draw()}
  else if(a==='save')void persist();
  else if(a==='template')exportTemplate();
  else if(a==='export-order'&&!dirty){const p=previewOrder(state.documents.find(d=>d.id===orderId),draft);if(p.payload)download(JSON.stringify(p.payload,null,2),`Logo_On_Kontrol_${txt(p.payload.orderId).replace(/[^a-z0-9-]/gi,'').slice(0,60)}.json`,'application/json');else draw()}
 }
 document.addEventListener('click',e=>{if(e.target.closest?.('[data-logo-prep="open"]'))open()});
 const entry=()=>admin()?`<div class="card setting bk-logo-entry"><h2>${esc(tr('Logo ERP hazırlığı','Logo ERP preparation'))}</h2><p>${esc(tr('Teknik bilgiler, cari ve malzeme kodları, sipariş ön kontrolü.','Technical information, account and item mappings, order preflight.'))}</p><button type="button" class="btn primary" data-logo-prep="open">${esc(tr('Hazırlıkları aç','Open preparation'))}</button></div>`:'';
 window.BKLogoPrep={entry,close:()=>close(true),previewOrder,validConfig};
})();
