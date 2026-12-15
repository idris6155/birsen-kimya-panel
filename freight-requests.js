/* Quick freight RFQ and reviewed reply import. No autonomous email send. */
(function(){'use strict';
const t=(a,b)=>panelTr(a,b),s=v=>String(v??'').trim(),norm=v=>s(v).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/\s+/g,' '),key=v=>norm(v).replace(/[^a-z0-9]/g,'');
const allowed=()=>!!session?.user?.id&&['admin','editor'].includes(memberRole)&&page!=='vault'&&drawer?.type!=='vault',uid=()=>session?.user?.id||'';
const list=k=>Array.isArray(state[k])?state[k]:[];
const E=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x};
const B=(text,fn,primary=false)=>{const b=E('button',text,'btn'+(primary?' primary':''));b.type='button';b.addEventListener('click',fn);return b};
const note=(text)=>E('p',text,'bk-ops-note'),field=(label,x)=>{const l=E('label',undefined,'bk-feedback-field');l.append(E('span',label),x);return l};
const inp=(value='',type='text')=>{const x=E('input');x.type=type;x.value=value;return x};
const ta=(value='',rows=4)=>{const x=E('textarea');x.value=value;x.rows=rows;return x};
function fill(x,items,v=''){x.replaceChildren();for(const [value,label] of items){const o=E('option',label);o.value=value;x.append(o)}if(items.some(([k])=>String(k)===String(v)))x.value=String(v)}
function sel(items,v=''){const x=E('select');fill(x,items,v);return x}
const blank=()=>['',t('Seçiniz','Select')],money=v=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}).format(v);
const distinct=a=>[...new Map(a.map(s).filter(Boolean).map(x=>[key(x),x])).values()].sort((a,b)=>a.localeCompare(b,'tr'));
const requestPath='panel_freight_requests';
let d=null,body=null,account='',generation=0,busy=false;
function alive(n=generation){return !!d?.open&&n===generation&&account===uid()&&allowed()}
function close(force=false){if(busy&&!force)return;generation++;busy=false;const old=d;d=null;body=null;account='';if(old){if(old.open)old.close();old.remove()}}
function setBody(...nodes){if(body){body.replaceChildren(...nodes);body.scrollTop=0}}
function start(kind='new',seed={}){
 if(!allowed()||window.BKFeatureCenter?.available('mail',true)===false)return;close(true);account=uid();const el=E('dialog',undefined,'bk-ops-dialog bk-rfq-dialog');el.id='bkFreightDialog';const h=E('header',undefined,'bk-feedback-head');const labels=E('div');labels.append(E('h2',t('Navlun fiyat talebi','Freight request')),E('small',t('Talep oluştur · Yanıtı işle · Karşılaştır','Request · Import reply · Compare')));h.append(labels,B('×',()=>close()));h.lastChild.setAttribute('aria-label',t('Kapat','Close'));body=E('div',undefined,'bk-feedback-body');el.append(h,body);d=el;document.body.append(el);el.addEventListener('cancel',e=>{e.preventDefault();close()});el.addEventListener('close',()=>{if(d===el)close(true)});el.showModal();if(kind==='history')void history();else compose(seed)
}
function bar(title,actions=[]){const a=E('div',undefined,'bk-feedback-bar');a.append(E('h3',title),...actions);return a}
function emailParts(v){
 const en=v.lang==='en',route=v.origin+' – '+v.port,shipment=v.count+' × '+v.equipment;
 const subject=(en?'Freight request':'Navlun fiyat talebi')+' | '+route+' | '+shipment;
 const lines=[v.person?(en?'Dear '+v.person+',':v.person.replace(/[, ]+$/,'')+' merhaba,'):(en?'Hello,':'Merhaba,'),en?'Could you please share your best freight rate for the shipment below?':'Aşağıdaki sevkiyat için güncel navlun teklifinizi paylaşabilir misiniz?',(en?'Loading location: ':'Yükleme yeri: ')+v.origin,(en?'Destination port: ':'Varış limanı: ')+v.port+' · '+v.country,shipment];
 if(v.cargo)lines.push((en?'Cargo: ':'Yük: ')+v.cargo);
 if(v.weight)lines.push((en?'Total net weight: ':'Toplam net ağırlık: ')+v.weight);
 if(v.loading)lines.push((en?'Target loading: ':'Planlanan yükleme: ')+v.loading);
 if(v.reference)lines.push((en?'Reference: ':'Referans: ')+v.reference);
 if(v.notes)lines.push(v.notes);
 return {subject,body:[lines.slice(0,2).join('\n\n'),lines.slice(2).join('\n'),en?'Please include the shipping line, USD rate per container or total (specify basis), transit time, destination free time, ETD/ETA, cut-off, validity and included/excluded charges.':'Hat, USD navlun (konteyner başına veya toplam olduğunu belirtiniz), transit süre, varış free time, ETD/ETA, cut-off, geçerlilik ve dahil/hariç masrafları da rica ederiz.',en?'Best regards,\nBirsen Kimya Foreign Trade Department':'İyi çalışmalar,\nBirsen Kimya Dış Ticaret Departmanı'].join('\n\n')};
}
function outlookUrl(v){return 'https://outlook.office.com/mail/deeplink/compose?to='+encodeURIComponent(v.recipient)+'&subject='+encodeURIComponent(v.subject)+'&body='+encodeURIComponent(v.body)}
function validEmail(v){return v.length<=254&&!/[\r\n\s,;]/.test(v)&&contactEmails(v).length===1&&contactEmails(v)[0]===v}
const MAX_BATCH=40;
const batchKey=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s(v))?s(v):'';
function makeBatchRows(shared,recipients,batchId,newId){
 if(!batchKey(batchId)||!recipients.length||recipients.length>MAX_BATCH)throw Error(t('1–40 forwarder seçin.','Select 1–40 forwarders.'));
 const emails=new Set(),companies=new Set();
 return recipients.map(c=>{
  const email=s(c.email),company=s(c.company),k=key(company);
  if(!company||company.length>250||!validEmail(email)||emails.has(email.toLowerCase())||companies.has(k))throw Error(t('Her forwarder için farklı, geçerli bir e-posta adresi seçin.','Choose one distinct valid address per forwarder.'));
  emails.add(email.toLowerCase());companies.add(k);
  // Only this recipient's identity enters their request and Outlook compose URL.
  const payload={...shared,company,recipient:email,person:s(c.person),batchId,batchSize:recipients.length};
  return {id:newId(),payload};
 });
}
function sameBatchRows(found,expected){
 if(!Array.isArray(found)||found.length!==expected.length)return false;
 return expected.every(x=>found.some(y=>y.id===x.id&&y.payload?.batchId===x.payload.batchId&&y.payload?.recipient===x.payload.recipient&&y.payload?.subject===x.payload.subject&&y.payload?.body===x.payload.body));
}
function batchFilter(batchId){return requestPath+'?'+encodeURIComponent('payload->>batchId')+'=eq.'+encodeURIComponent(batchId)+'&select=*&order=created_at.asc,id.asc&limit='+MAX_BATCH}
function requestStatus(r,linked){return linked?t('Teklif kaydedildi','Quote saved'):r.status==='sent'?t('Gönderildi (kullanıcı beyanı)','Sent (user confirmed)'):r.status==='cancelled'?t('İptal','Cancelled'):t('Taslak hazır','Draft ready')}
function recipientGroups(contacts){
 const m=new Map();
 for(const c of contacts){const k=key(c.company);if(!m.has(k))m.set(k,{key:k,company:c.company,addresses:[]});const g=m.get(k);if(!g.addresses.some(a=>a.email.toLowerCase()===c.email.toLowerCase()))g.addresses.push(c)}
 return [...m.values()];
}
function compose(seed={}){
 if(!alive())return;const token=++generation;const batchId=crypto.randomUUID(),ports=list('ports').filter(x=>s(x.country)&&s(x.port)),countries=distinct(ports.map(x=>x.country));
 if(!ports.length){setBody(note(t('Önce Navlun Teklifleri bölümünde ülke ve limanı tanımlayın.','Add a country and port under Freight Quotations first.')));return}
 const current=ports.find(x=>x.port===seed.port&&(!seed.country||key(x.country)===key(seed.country)))||(page==='quotes'?ports.find(x=>x.port===selectedPort):null);
 const requestedCountry=current?.country||seed.country||'',initialCountry=countries.find(x=>key(x)===key(requestedCountry))||requestedCountry,initialPort=current?.port||seed.port||'';
 const contactRows=list('contacts').flatMap(c=>contactEmails(c.email).map(email=>({company:s(c.company),person:s(c.name),email}))).filter(c=>c.company&&validEmail(c.email)).sort((a,b)=>a.company.localeCompare(b.company,'tr')||a.email.localeCompare(b.email));
 const contacts=[...new Map(contactRows.map(c=>[key(c.company)+'|'+c.email.toLowerCase(),c])).values()];
 const groups=recipientGroups(contacts),chosen=new Map(),addressIndex=new Map();
 const seeded=groups.find(g=>seed.forwarder&&g.key===key(seed.forwarder));if(seeded)chosen.set(seeded.key,seeded.addresses[0]);
 const contact=E('section',undefined,'bk-rfq-recipients'),search=inp('','search'),recipientList=E('div',undefined,'bk-rfq-recipient-list'),summary=note(''),contactTools=E('div',undefined,'bk-ops-buttons');
 search.placeholder=t('Firma, kişi veya e-posta ara…','Search company, person or email…');search.setAttribute('aria-label',search.placeholder);
 function visibleGroups(){const tokens=norm(search.value).split(' ').filter(Boolean);return groups.filter(g=>tokens.every(q=>norm([g.company,...g.addresses.flatMap(c=>[c.person,c.email])].join(' ')).includes(q)))}
 function choiceChanged(){paintRecipients();update()}
 function paintRecipients(){
  const visible=visibleGroups();recipientList.replaceChildren();summary.textContent=chosen.size+' / '+groups.length+' '+t('forwarder seçili · En fazla 40','forwarders selected · Maximum 40');
  if(!visible.length)recipientList.append(note(t('E-posta adresi bulunan eşleşen firma yok.','No matching company with email.')));
  for(const g of visible){
   const row=E('div',undefined,'bk-rfq-recipient'),label=E('label',undefined,'bk-rfq-recipient-label'),check=E('input');check.type='checkbox';check.checked=chosen.has(g.key);check.disabled=!check.checked&&chosen.size>=MAX_BATCH;
   const info=E('span',undefined,'bk-rfq-recipient-text');info.append(E('strong',g.company));label.append(check,info);
   const idx=addressIndex.get(g.key)||0,current=chosen.get(g.key)||g.addresses[idx]||g.addresses[0];
   if(g.addresses.length>1){const selectAddress=sel(g.addresses.map((c,i)=>[String(i),[c.person,c.email].filter(Boolean).join(' · ')]),String(g.addresses.indexOf(current)));selectAddress.setAttribute('aria-label',g.company+' '+t('alıcı adresi','recipient address'));
    selectAddress.addEventListener('change',()=>{const n=Number(selectAddress.value);addressIndex.set(g.key,n);if(chosen.has(g.key)){chosen.set(g.key,g.addresses[n]);update()}});row.append(label,selectAddress);
   }else{info.append(E('small',[current.person,current.email].filter(Boolean).join(' · ')));row.append(label)}
   check.addEventListener('change',()=>{if(check.checked&&chosen.size<MAX_BATCH)chosen.set(g.key,g.addresses[addressIndex.get(g.key)||0]);else chosen.delete(g.key);choiceChanged()});recipientList.append(row);
  }
 }
 contactTools.append(B(t('Görünenleri seç','Select visible'),()=>{for(const g of visibleGroups()){if(chosen.size>=MAX_BATCH)break;if(!chosen.has(g.key))chosen.set(g.key,g.addresses[addressIndex.get(g.key)||0])}choiceChanged()}),B(t('Seçimi temizle','Clear selection'),()=>{chosen.clear();choiceChanged()}));
 search.addEventListener('input',paintRecipients);contact.append(E('h3',t('Forwarder firmaları','Forwarders')),search,contactTools,summary,recipientList,note(t('Her firmaya ayrı e-posta hazırlanır. Bir firmadan yalnızca bir adres seçilir.','A separate email is prepared for each company. Choose one address per company.')));
 const originValues=distinct(['Ankara','Mersin','Ambarlı','Yarımca','Derince','Gemlik','İzmir','Aliağa','İskenderun',...list('documents').map(x=>x.loadingPort),...list('orders').map(x=>x.loadingPort),seed.origin]);
 const origin=sel([blank(),...originValues.map(x=>[x,x])],s(seed.origin)||'Ankara');
 const country=sel([blank(),...countries.map(x=>[x,countryDisplay(x)])],initialCountry);
 const port=sel([blank()],'');
 function portsForCountry(want=''){const pp=distinct(ports.filter(x=>key(x.country)===key(country.value)).map(x=>x.port));fill(port,[blank(),...pp.map(x=>[x,x])],pp.find(x=>key(x)===key(want))||want)}
 portsForCountry(initialPort);
 const equip=distinct(['20 DC','40 DC','40 HC','20 RF','40 RF','45 HC',...list('quotes').map(x=>quoteParts(x).type),seed.equipment]);
 const equipment=sel(equip.map(x=>[x,x]),seed.equipment||'40 HC');
 const countOptions=[...new Set([...Array.from({length:40},(_,i)=>i+1),Number(seed.count)].filter(x=>Number.isInteger(x)&&x>0&&x<=999))].sort((a,b)=>a-b).map(x=>[String(x),String(x)]);
 const count=sel(countOptions,String(seed.count||1)),lang=sel([['tr','Türkçe'],['en','English']],seed.lang||'tr');
 function optionalSelect(values,current=''){
 const wrap=E('div',undefined,'bk-mail-choice'),custom='__other__',x=sel([['',t('İsteğe bağlı','Optional')],...distinct(values).map(v=>[v,v]),[custom,t('Diğer / elle gir','Other / manual')]],''),other=inp('');other.hidden=true;other.disabled=true;wrap.append(x,other);
 x.addEventListener('change',()=>{other.hidden=x.value!==custom;other.disabled=other.hidden;if(other.hidden)other.value=''});
 Object.defineProperty(wrap,'value',{get:()=>x.value===custom?other.value:x.value,set:v=>{v=s(v);if([...x.options].some(o=>o.value===v)){x.value=v;other.value='';other.hidden=true;other.disabled=true}else{x.value=custom;other.value=v;other.hidden=false;other.disabled=false}}});wrap.value=current;return wrap
 }
 const cargo=optionalSelect(['Yem katkı maddeleri','Premix','Hayvan yemi','Hammadde',...list('products').map(x=>x.name)],seed.cargo||''),weight=optionalSelect([1,5,10,15,20,24,25,26,27,28,30,40,48,50,52,54,56,60,72,75,78,100,104,108,130,156].map(x=>String(x*1000)+' kg'),seed.weight||''),loading=inp(seed.date||'','date'),reference=inp(seed.reference||''),notes=ta('',2);
 const savedOrders=list('orders').filter(x=>!x.deletedAt&&x.no),docs=list('documents').filter(x=>!x.deletedAt&&!x.__example&&x.reference);
 const saved=[...savedOrders.map(x=>({id:'o:'+x.id,record:x,ref:x.no})),...docs.map(x=>({id:'d:'+x.id,record:x,ref:x.reference}))];
 const order=sel([['',t('İsteğe bağlı: mevcut sipariş seç','Optional: choose saved order')],...saved.map(x=>[x.id,[x.ref,x.record.company,x.record.country].filter(Boolean).join(' · ')])],'');
 const info=note(''),subject=inp(''),message=ta('',10),grid=E('div',undefined,'bk-feedback-grid'),preview=E('section',undefined,'bk-feedback-detail');
 subject.maxLength=250;message.maxLength=8000;cargo.maxLength=300;notes.maxLength=2000;
 let edited=false,changed=false,pending=null;
 function values(){return {origin:origin.value,country:country.value,port:port.value,equipment:equipment.value,count:Number(count.value),lang:lang.value,cargo:s(cargo.value),weight:s(weight.value),loading:loading.value,reference:s(reference.value),notes:s(notes.value)}}
 function update(force=false){if(edited&&!force){changed=true;info.textContent=t('Seçimler değişti. Düzenlediğiniz metni korudum. Gerekirse yeniden oluşturun.','Selections changed. Your edits are preserved; regenerate if needed.');return}const v=emailParts(values());subject.value=v.subject;message.value=v.body;edited=false;changed=false;info.textContent=chosen.size?chosen.size+' '+t('firmaya aynı metinle ayrı taslak hazırlanacak.','companies will receive separate drafts with the same text.'):t('Forwarder seçin; taslak otomatik hazırlanır.','Select forwarders; draft is generated automatically.')}
 function applyOrder(){const r=saved.find(x=>x.id===order.value);if(!r)return;const x=r.record,route=ports.find(p=>key(p.country)===key(x.country)&&key(p.port)===key(x.port));if(route){country.value=countries.find(c=>key(c)===key(route.country))||route.country;portsForCountry(route.port)}if(originValues.includes(x.loadingPort))origin.value=x.loadingPort;const eq=s(x.containerType);if(equip.includes(eq))equipment.value=eq;if(countOptions.some(([v])=>v===String(x.containerCount)))count.value=String(x.containerCount);reference.value=r.ref;loading.value=/^\d{4}-\d{2}-\d{2}$/.test(x.loading||'')?x.loading:'';if(r.id.startsWith('d:')){try{const c=window.BK.calcDoc(x);if(c?.rows?.length&&c.rows.every(y=>Number.isFinite(y.qty)&&y.qty>0))weight.value=String(c.net)+' kg'}catch{}}update()}
 const actions=E('div',undefined,'bk-ops-buttons'),save=B(t('Talepleri hazırla ve kaydet','Prepare and save requests'),async()=>{
  if(!alive(token)||busy)return;
  if(!pending){
   const v=values(),route=ports.find(x=>key(x.country)===key(v.country)&&key(x.port)===key(v.port));
   if(!chosen.size||!v.origin||!route||!v.equipment||!Number.isInteger(v.count)||v.count<1||v.count>999||!s(subject.value)||!s(message.value)){info.textContent=t('En az bir forwarder ve sevkiyat bilgilerini seçin.','Select at least one forwarder and shipment details.');return}
   if(changed){info.textContent=t('Seçimler değişti. Önce taslağı yeniden oluşturun.','Selections changed. Regenerate the draft first.');return}
   try{pending=makeBatchRows({...v,country:route.country,port:route.port,subject:s(subject.value),body:s(message.value)},[...chosen.values()],batchId,()=>crypto.randomUUID())}catch(err){info.textContent=s(err.message);return}
   // Keep the original request IDs and payload unchanged if the connection fails.
   for(const control of body.querySelectorAll('input,textarea,select,button'))control.disabled=true;
  }
  busy=true;save.disabled=true;info.textContent=pending.length+' '+t('talep kaydediliyor…','requests saving…');
  try{
   let rows;
   try{rows=await api(requestPath+'?select=*',{method:'POST',headers:{Prefer:'return=representation'},body:pending})}catch(err){
    if(!alive(token))return;
    rows=await api(batchFilter(batchId));if(!sameBatchRows(rows,pending))throw err
   }
   if(!alive(token))return;if(!sameBatchRows(rows,pending))throw Error(t('Tüm kayıtlar teyit edilemedi.','Not all records were verified.'));
   busy=false;if(pending.length===1)await detail(pending[0].id);else await batchView(batchId);
  }catch(err){if(alive(token)){info.textContent=t('Kayıt teyit edilemedi. Aynı talepleri tekrar deneyin; yeni talep açmadan önce geçmişi kontrol edin. ','Save not verified. Retry the same requests; check history before starting new ones. ')+s(err.message).slice(0,140);save.textContent=t('Aynı kayıtları tekrar dene','Retry the same records')}}
  finally{if(alive(token)){busy=false;save.disabled=false}}
 },true);
 const extra=E('details',undefined,'bk-feedback-detail');extra.append(E('summary',t('Ek bilgiler ve siparişten doldur','Optional details / use saved order')),field(t('Kayıtlı sipariş','Saved order'),order));const eg=E('div',undefined,'bk-feedback-grid');eg.append(field(t('Yük / ürün','Cargo'),cargo),field(t('Toplam net miktar','Total net weight'),weight),field(t('Yükleme tarihi','Loading date'),loading),field(t('Referans','Reference'),reference));extra.append(eg,field(t('Ek açıklama','Notes'),notes));
 grid.append(field(t('Yükleme yeri','Loading location'),origin),field(t('Ülke','Country'),country),field(t('Varış limanı','Destination port'),port),field(t('Konteyner tipi','Equipment'),equipment),field(t('Adet','Count'),count),field(t('Dil','Language'),lang));
 preview.append(E('h3',t('Hazır e-posta','Ready email')),field(t('Konu','Subject'),subject),field(t('Metin','Message'),message),B(t('Taslağı yeniden oluştur','Regenerate draft'),()=>update(true)),info);
 actions.append(save);
 setBody(bar(t('Hızlı fiyat iste','Quick rate request'),[B(t('Talepler','Requests'),()=>{if(!busy)void history()}),B(t('Diğer e-postalar','Other emails'),()=>{if(busy)return;close();window.BKOperations.open('mail',{kind:'product'})})]),contact,grid,extra,preview,actions,note(t('40 HC ve 1 konteyner başlangıç seçimidir; gerçek sevkiyata göre kontrol edin. Gönderim Outlook’ta sizin onayınızla yapılır.','40 HC and 1 container are initial selections; check the actual shipment. Send in Outlook after review.')));
 country.addEventListener('change',()=>{portsForCountry();update()});order.addEventListener('change',applyOrder);for(const x of [origin,port,equipment,count,lang,cargo,weight,loading,reference,notes]){x.addEventListener('input',()=>update());x.addEventListener('change',()=>update())}for(const x of [subject,message])x.addEventListener('input',()=>{edited=true});paintRecipients();update()
}
async function history(){
 if(!alive()||busy)return;const token=++generation;const head=bar(t('Fiyat talepleri','Freight requests'),[B(t('Yeni talep','New request'),()=>compose(),true)]);setBody(head,note(t('Yükleniyor…','Loading…')));
 try{
  const rows=await api(requestPath+'?select=*&order=created_at.desc,id.desc&limit=200');if(!alive(token))return;const cards=E('div',undefined,'bk-feedback-list'),seen=new Set();
  if(!rows?.length)cards.append(note(t('Henüz talep yok.','No requests yet.')));
  for(const r of rows||[]){
   const v=r.payload,group=batchKey(v.batchId),isBatch=group&&Number(v.batchSize)>1;
   if(isBatch){if(seen.has(group))continue;seen.add(group);const b=B('',()=>void batchView(group));b.className='bk-feedback-item';b.append(E('strong',v.port+' · '+v.batchSize+' '+t('forwarder · toplu talep','forwarders · batch request')),E('small',v.origin+' → '+v.port+' · '+v.count+' × '+v.equipment),E('small',new Date(r.created_at).toLocaleString('tr-TR')));cards.append(b)}
   else{const linked=list('quotes').some(q=>q.id===r.id),b=B('',()=>void detail(r.id));b.className='bk-feedback-item';b.append(E('strong',v.company+' · '+v.port),E('small',v.origin+' → '+v.port+' · '+v.count+' × '+v.equipment),E('small',requestStatus(r,linked)+' · '+new Date(r.created_at).toLocaleString('tr-TR')));cards.append(b)}
  }
  setBody(head,cards,note(t('Son 200 talep gösterilir. Toplu talepleri seçerek tüm firmaları takip edebilirsiniz.','Latest 200 requests. Select a batch to view all its companies.')))
 }catch(e){if(alive(token))setBody(head,note(t('Talepler yüklenemedi.','Could not load requests.')),B(t('Tekrar dene','Retry'),()=>void history()))}
}
function sendButton(text,action){
 const button=B(text,action,true);
 button.classList.add('bk-rfq-send');
 return button;
}

function showSentCc(container,payload){
 const saved=payload.bkSmtpCc;
 if(!saved)return;
 const addresses=Array.isArray(saved)?saved:[saved];
 container.append(note('CC: '+(addresses.join(', ')||t('Kimse eklenmedi','None'))));
}
function bekirCcOption(container, batch=false){
 const section=E('fieldset',undefined,'bk-rfq-cc');
 const checkbox=document.createElement('input');
 checkbox.type='checkbox';
 const bekir='bekir.ogul@birsenkimya.com';
 const label=E('label',undefined,'bk-rfq-cc-person');
 const person=E('span');
 person.append(E('strong','Bekir Öğül'),E('small',bekir));
 label.append(checkbox,person);
 const extra=document.createElement('input');
 extra.type='text';
 extra.inputMode='email';
 extra.className='field-control';
 extra.placeholder='ornek@firma.com, diger@firma.com';
 extra.maxLength=5120;
 const extraLabel=E('label',undefined,'bk-rfq-cc-extra');
 extraLabel.append(E('span',t('Diğer CC adresleri (isteğe bağlı)','Other CC addresses (optional)')),extra);
 const preview=E('output',undefined,'bk-rfq-cc-preview');
 preview.setAttribute('aria-live','polite');
 function selection(){
  const addresses=[...new Set(extra.value.toLowerCase().split(/[;,\s]+/).filter(Boolean))];
  return {copyBekir:checkbox.checked,addresses:addresses.filter(address=>!checkbox.checked||address!==bekir)};
 }
 function updatePreview(){
  const {copyBekir,addresses}=selection();
  const selected=[...new Set([...(copyBekir?[bekir]:[]),...addresses].map(address=>address.toLowerCase()))];
  const invalid=addresses.find(address=>!validEmail(address)||address.includes('..'));
  const error=invalid?t('Geçersiz CC adresi: ','Invalid CC address: ')+invalid:
   addresses.length>20?t('En fazla 20 ek adres girin.','Enter up to 20 additional addresses.'):'';
  extra.setCustomValidity(error);
  preview.replaceChildren(E('strong',t('CC alıcıları','CC recipients')));
  if(!selected.length)preview.append(E('span',t('Kimse eklenmedi','No one added')));
  for(const address of selected){
   const chip=E('span',address,'bk-rfq-cc-chip');
   if(!validEmail(address)||address.includes('..')){
    chip.classList.add('is-invalid');
    chip.append(' · '+t('Geçersiz adres','Invalid address'));
   }
   preview.append(chip);
  }
 }
 checkbox.addEventListener('change',updatePreview);
 extra.addEventListener('input',updatePreview);
 section.append(E('legend',t('CC seçenekleri','CC options')),label,extraLabel,preview);
 if(batch)section.append(E('small',t('Bu seçim toplu gönderimdeki tüm e-postalara uygulanır.','This selection applies to all emails in the batch.')));
 container.append(section);
 updatePreview();
 return ()=>{
  updatePreview();
  if(!extra.reportValidity()){
   extra.focus();
   return null;
  }
  return selection();
 };
}
async function batchView(id){
 if(!alive()||busy||!batchKey(id))return;const token=++generation;
 const head=bar(t('Toplu fiyat talebi','Batch freight request'),[B(t('Talepler','Requests'),()=>void history()),B(t('Yenile','Refresh'),()=>void batchView(id))]);setBody(head,note(t('Yükleniyor…','Loading…')));
 try{
  const rows=await api(batchFilter(id));if(!alive(token))return;
  if(!rows?.length){setBody(head,note(t('Toplu talep bulunamadı.','Batch request not found.')));return}
  const ids=rows.map(r=>r.id).filter(batchKey);
  const quotes=ids.length?await api('panel_records?kind=eq.quotes&record_id=in.('+ids.join(',')+')&select=record_id,payload'):[];
  if(!alive(token))return;const qMap=new Map((quotes||[]).map(q=>[q.record_id,q.payload])),v=rows[0].payload,waiting=rows.filter(r=>!qMap.has(r.id)&&r.status==='prepared').length,sent=rows.filter(r=>!qMap.has(r.id)&&r.status==='sent').length,done=rows.filter(r=>qMap.has(r.id)).length;
  const overview=E('section',undefined,'bk-feedback-detail');overview.append(E('h3',v.origin+' → '+v.port+' · '+v.count+' × '+v.equipment),note(rows.length+' '+t('firma','companies')+' · '+waiting+' '+t('taslak','drafts')+' · '+sent+' '+t('cevap bekliyor','awaiting reply')+' · '+done+' '+t('teklif','quotes')));
  const cc=window.BKOutlook&&rows.some(r=>r.status==='prepared'&&!qMap.has(r.id)&&!window.BKOutlook.attemptInfo(r))?bekirCcOption(overview,true):null;
  if(rows.length!==Number(v.batchSize))overview.append(note(t('Grup kayıt sayısı beklenen sayıdan farklı; geçmişi kontrol edin.','Batch record count differs from the expected count; check history.')));
  const cards=E('div',undefined,'bk-feedback-list'),msg=note('');
  for(const r of [...rows].sort((a,b)=>a.payload.company.localeCompare(b.payload.company,'tr'))){
   const p=r.payload,q=qMap.get(r.id),card=E('section',undefined,'bk-feedback-detail bk-rfq-batch-card'),title=B(p.company,()=>void detail(r.id));title.className='bk-record-content-click';
   card.append(title,note(p.recipient),E('strong',requestStatus(r,!!q),'bk-rfq-state'));
   showSentCc(card,p);
   if(q)card.append(note(money(Number(q.price))+' USD · '+t('tabloya aktarıldı','saved to table')));
   const actions=E('div',undefined,'bk-ops-buttons');
   if(!q&&r.status==='prepared'&&window.BKOutlook){const attempt=window.BKOutlook.attemptInfo(r);if(attempt){actions.append(note(t('Gönderim teyidi gerekli; Posta sunucusu kayıtlarını kontrol edin; emin olmadan yeniden göndermeyin.','Send verification required; check mail-server logs; do not resend without verification.')),B(t('Gönderim işaretini kaldır','Clear send marker'),async()=>{if(alive(token)&&!busy&&await window.BKOutlook.clearRequestAttempt(r.id))void batchView(id)}))}else actions.append(sendButton(t('Panelden gönder','Send from panel'),async()=>{if(!alive(token)||busy)return;const options=cc?.();if(!options)return;busy=true;try{await window.BKOutlook.sendRequest(r.id,p,options);if(alive(token)){busy=false;toast(t('SMTP sunucusu gönderimi kabul etti.','SMTP server accepted the send.'));void batchView(id)}}catch(e){if(alive(token)){msg.textContent=s(e.message);toast(s(e.message));busy=false;void batchView(id)}}finally{if(alive(token))busy=false}},true))}
   if(!q&&r.status==='prepared'){
    const url=outlookUrl(p),web=E('a',t('Outlook’ta hazırla','Compose in Outlook'),'btn primary');web.href=url;web.target='_blank';web.rel='noopener noreferrer';
    if(!window.BKOutlook?.attemptInfo(r)){if(url.length<=7000)actions.append(web);else actions.append(B(t('E-posta ayrıntıları','Email details'),()=>void detail(r.id)))}
    actions.append(B(t('Gönderildi','Mark sent'),async()=>{
     if(!alive(token)||busy||!confirm(p.company+' · '+t('E-postayı gerçekten gönderdiniz mi?','Did you actually send the email?')))return;
     busy=true;try{const out=await api(requestPath+'?id=eq.'+r.id+'&status=eq.prepared&select=id',{method:'PATCH',headers:{Prefer:'return=representation'},body:{status:'sent'}});if(!out?.length)throw Error(t('Durum değişti. Yenileyin.','Status changed. Refresh.'));if(alive(token)){busy=false;void batchView(id)}}catch(e){if(alive(token))msg.textContent=s(e.message)}finally{if(alive(token))busy=false}
    }));
   }
   if(!q&&r.status!=='cancelled')actions.append(B(t('Gelen teklifi işle','Import reply'),()=>{if(!busy)reply(r)}));
   if(actions.childElementCount)card.append(actions);cards.append(card);
  }
  const prepared=rows.filter(r=>r.status==='prepared'&&!qMap.has(r.id)&&!window.BKOutlook?.attemptInfo(r));if(prepared.length>1&&window.BKOutlook)overview.append(sendButton(t('Hazır '+prepared.length+' talebi gönder','Send '+prepared.length+' prepared requests'),async()=>{if(!alive(token)||busy)return;try{if(!await window.BKOutlook.ensureReady()){msg.textContent=t('Önce Ayarlar → E-posta bağlantısı üzerinden SMTP ayarını tamamlayın.','Complete SMTP setup in Settings → Email connection.');return}}catch(e){msg.textContent=e.message;return}if(!alive(token)||busy)return;const ccOptions=cc?.();if(!ccOptions)return;const ccPreview=[...(ccOptions?.copyBekir?['bekir.ogul@birsenkimya.com']:[]),...(ccOptions?.addresses||[])];if(!await panelConfirm(prepared.map(r=>r.payload.company+' · '+r.payload.recipient).join('\n')+'\n\n'+t('Her firmaya ayrı e-posta gönderilecek.','Each company will receive a separate email.')+(ccPreview.length?'\nCC: '+ccPreview.join(', '):''),{title:t('Toplu gönderim','Batch send'),accept:t(prepared.length+' e-posta gönder','Send '+prepared.length+' emails'),cancel:t('Vazgeç','Cancel')}))return;if(!alive(token)||busy)return;busy=true;let sent=0;try{for(const r of prepared){if(!alive(token))break;await window.BKOutlook.sendRequest(r.id,r.payload,ccOptions);sent++}if(alive(token))toast(sent+'/'+prepared.length+' '+t('gönderim SMTP sunucusu tarafından kabul edildi.','sends accepted by the SMTP server.'))}catch(e){if(alive(token))toast(sent+'/'+prepared.length+' · '+s(e.message))}finally{if(alive(token)){busy=false;void batchView(id)}}},true));
  setBody(head,overview,note(t('Panelden gönderim için SMTP ayarını tamamlayın. Her firma ayrı alıcıdır. SMTP sunucusunun kabul yanıtı teslim teyidi değildir; mevcut Outlook taslakları yedek yöntemdir.','Complete SMTP setup for direct sends. Each company is a separate recipient. SMTP acceptance does not confirm delivery; existing compose links remain a fallback.')),cards,msg);
 }catch(e){if(alive(token))setBody(head,note(t('Toplu talep yüklenemedi.','Could not load batch.')),B(t('Tekrar dene','Retry'),()=>void batchView(id)))}
}
async function detail(id){
 if(!alive()||busy)return;const token=++generation;const head=bar(t('Talep ayrıntısı','Request details'),[B(t('Talepler','Requests'),()=>void history())]);setBody(head,note(t('Yükleniyor…','Loading…')));
 try{const [rows,quotes]=await Promise.all([api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&select=*'),api('panel_records?kind=eq.quotes&record_id=eq.'+encodeURIComponent(id)+'&select=record_id,payload')]);if(!alive(token))return;const r=rows?.[0];if(!r){setBody(head,note(t('Talep bulunamadı.','Request not found.')));return}
 const v=r.payload,existing=quotes?.[0]?.payload,box=E('section',undefined,'bk-feedback-detail'),actions=E('div',undefined,'bk-ops-buttons'),msg=note('');
 if(batchKey(v.batchId)&&Number(v.batchSize)>1)head.append(B(t('Toplu talebe dön','Back to batch'),()=>void batchView(v.batchId)));
 box.append(E('h3',v.company+' · '+v.port),note(v.origin+' → '+v.port+' · '+v.count+' × '+v.equipment+' · '+v.recipient),note(existing?t('Teklif kaydedildi','Quote saved'):r.status==='sent'?t('Gönderildi olarak işaretlendi','Marked sent'):r.status==='cancelled'?t('İptal edildi','Cancelled'):t('Taslak hazır · gönderim teyidi yok','Draft ready · not confirmed sent')));
 const text=ta(v.body,9);text.readOnly=true;box.append(field(t('Konu','Subject'),Object.assign(inp(v.subject),{readOnly:true})),field(t('E-posta','Email'),text));
 const web=E('a',t('Outlook Web’de hazır e-posta','Compose in Outlook Web'),'btn primary');const url=outlookUrl(v);web.href=url;web.target='_blank';web.rel='noopener noreferrer';
 const local=E('a',t('Posta uygulamasında aç','Open mail app'),'btn');local.href=window.BKOperations.mailto(v.recipient,v.subject,v.body);
 const copy=B(t('E-postayı kopyala','Copy email'),async()=>{try{await navigator.clipboard.writeText('To: '+v.recipient+'\nSubject: '+v.subject+'\n\n'+v.body);msg.textContent=t('Kopyalandı.','Copied.')}catch{text.focus();text.select();msg.textContent=t('Metni elle kopyalayın.','Copy the selected text.')}});
 showSentCc(box,v);
 const cc=!existing&&r.status==='prepared'&&window.BKOutlook&&!window.BKOutlook.attemptInfo(r)?bekirCcOption(actions):null;
 if(!existing&&r.status==='prepared'&&window.BKOutlook){if(window.BKOutlook.attemptInfo(r)){actions.append(note(t('Önceki gönderim teyit bekliyor. Gönderilen Öğeler’i kontrol edin.','Previous send needs verification. Check Sent Items.')),B(t('Gönderim işaretini kaldır','Clear send marker'),async()=>{if(alive(token)&&!busy&&await window.BKOutlook.clearRequestAttempt(id))void detail(id)}))}else actions.append(sendButton(t('Panelden gönder','Send from panel'),async()=>{if(!alive(token)||busy)return;const options=cc?.();if(!options)return;busy=true;try{await window.BKOutlook.sendRequest(id,v,options);if(alive(token)){busy=false;toast(t('SMTP sunucusu gönderimi kabul etti.','SMTP server accepted the send.'));void detail(id)}}catch(e){if(alive(token)){msg.textContent=s(e.message);toast(s(e.message));busy=false;void detail(id)}}finally{if(alive(token))busy=false}},true))}
 if(r.status!=='cancelled'&&!window.BKOutlook?.attemptInfo(r)){if(url.length<=7000)actions.append(web);if(local.href.length<=7000)actions.append(local);actions.append(copy)}
 async function mark(status){if(!alive(token)||busy||!confirm(status==='sent'?t('E-postayı gerçekten gönderdiniz mi?','Did you actually send the email?'):t('Talebi iptal etmek istiyor musunuz?','Cancel this request?')))return;busy=true;try{const out=await api(requestPath+'?id=eq.'+id+'&status=eq.'+r.status+'&select=*',{method:'PATCH',headers:{Prefer:'return=representation'},body:{status}});if(!out?.length)throw Error('Durum değişti; tekrar açın.');if(alive(token)){busy=false;void detail(id)}}catch(e){if(alive(token))msg.textContent=s(e.message)}finally{if(alive(token))busy=false}}
 if(!existing&&r.status!=='cancelled'){if(r.status==='prepared')actions.append(B(t('Gönderildi olarak işaretle','Mark as sent'),()=>void mark('sent')));actions.append(B(t('Gelen teklifi işle','Import received quotation'),()=>reply(r),true),B(t('Talebi iptal et','Cancel request'),()=>void mark('cancelled')))}
 if(existing)actions.append(B(t('Navlun tablosundaki teklif','Quotation in table'),()=>{if(!alive(token))return;close();window.BKEnhance?.goRecord('quotes',existing.id)},true));
 setBody(head,box,actions,msg,note(t('Panelden gönder düğmesi yapılandırılmış SMTP hesabıyla doğrudan gönderir. Outlook taslak bağlantıları alternatif yöntemdir. SMTP sunucusunun kabulü teslim garantisi değildir.','Send from panel uses the configured SMTP account. Outlook compose links are a fallback. SMTP acceptance is not a delivery guarantee.')));
 }catch(e){if(alive(token))setBody(head,note(t('Talep yüklenemedi.','Could not load request.')),B(t('Tekrar dene','Retry'),()=>void detail(id)))}
}
function parseReply(text){
 const result={},warn=[],lines=s(text).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const take=(field,re)=>{const v=lines.map(l=>l.match(re)?.[1]?.trim()).filter(Boolean);const unique=[...new Set(v)];if(unique.length===1)result[field]=unique[0];else if(unique.length>1)warn.push(field+' · birden fazla değer')};
 take('line',/^(?:hat|shipping line|carrier|line)\s*[:=–-]\s*(.+)$/i);
 take('tt',/^(?:tt|transit time|transit süre(?:si)?)\s*[:=–-]\s*(.+)$/i);
 take('ft',/^(?:ft|free time|serbest süre)\s*[:=–-]\s*(.+)$/i);
 take('cutoff',/^(?:cut[ -]?off)\s*[:=–-]\s*(\d{4}-\d{2}-\d{2})$/i);
 take('freeUntil',/^(?:rds|ardiyesiz tarih|free until)\s*[:=–-]\s*(\d{4}-\d{2}-\d{2})$/i);
 take('validUntil',/^(?:valid until|geçerlilik|validity)\s*[:=–-]\s*(\d{4}-\d{2}-\d{2})$/i);
 const candidates=lines.filter(l=>/^(?:navlun|freight(?: rate)?|fiyat|price|rate|total|toplam)\s*[:=–-]/i.test(l)&&/\bUSD\b|US\$/i.test(l));
 if(candidates.length===1){const l=candidates[0];const m=l.match(/(?:\bUSD\s*|US\$\s*)(\d[\d., ]*)|(\d[\d., ]*)\s*(?:USD\b|US\$)/i);const raw=s(m?.[1]||m?.[2]);if(/^\d+(?:[.,]\d{1,2})?$/.test(raw)){const n=Number(raw.replace(',','.'));if(Number.isFinite(n)&&n>0)result.price=String(n)}else if(raw)warn.push('Fiyat yazımı belirsiz: '+raw);
 if(/\b(?:per container|per cntr|per ctr|konteyner başına|birim)\b|\/\s*(?:container|cntr|ctr|40\s*(?:hc|hq|dc)|20\s*dc)/i.test(l))result.basis='unit';
 else if(/\b(?:total|toplam|all containers)\b/i.test(l))result.basis='total';
 }else if(candidates.length>1)warn.push('Birden fazla fiyat satırı var; fiyatı elle seçin.');
 return {values:result,warnings:warn}
}
function quotePayload(r,v){
 const p=r.payload,amount=Number(v.price),count=Number(p.count);
 if(!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(count)||count<1||!['unit','total'].includes(v.basis))throw Error('USD fiyat ve fiyat kapsamı gerekli.');
 const total=Math.round((v.basis==='unit'?amount*count:amount)*100)/100;
 if(!Number.isFinite(total)||total<=0)throw Error('Toplam tutar geçersiz.');
 return {id:r.id,requestId:r.id,company:p.company,country:p.country,port:p.port,origin:p.origin,size:p.equipment,containerCount:count,line:s(v.line),price:total,currency:'USD',priceBasis:'total',quotedPrice:amount,quotedBasis:v.basis,tt:s(v.tt),ft:s(v.ft),cutoff:v.cutoff||'',freeUntil:v.freeUntil||'',date:v.date,validUntil:v.validUntil||'',chargeNotes:s(v.notes)}
}
function reply(r){
 if(!alive())return;const token=++generation,p=r.payload,raw=ta('',6),price=inp('','number'),basis=sel([blank(),['unit',t('Konteyner başına USD','USD per container')],['total',t('Tüm sevkiyat toplamı USD','Total shipment USD')]],''),line=inp(),tt=inp(),ft=inp(),cutoff=inp('','date'),freeUntil=inp('','date'),date=inp(localDate(),'date'),validUntil=inp('','date'),notes=ta('',2),info=note('');
 raw.placeholder=t('Forwarder cevabını buraya yapıştırın. Örn. Navlun: 2400 USD / container\nHat: MSC\nTT: 35 gün\nFT: 14 gün','Paste the reply here. E.g. Freight: 2400 USD / container\nLine: MSC\nTT: 35 days\nFT: 14 days');price.min='0.01';price.step='0.01';notes.maxLength=2000;
 const checks=E('input');checks.type='checkbox';checks.checked=false;
 const total=note('');
 const read=()=>({price:price.value,basis:basis.value,line:line.value,tt:tt.value,ft:ft.value,cutoff:cutoff.value,freeUntil:freeUntil.value,date:date.value,validUntil:validUntil.value,notes:notes.value});
 function updateTotal(){checks.checked=false;try{const q=quotePayload(r,read());total.textContent=t('Tabloya yazılacak toplam: ','Total saved in table: ')+money(q.price)+' USD · '+p.count+' × '+p.equipment}catch{total.textContent=t('Fiyatı ve kapsamını seçin.','Enter price and its basis.')}}
 const extract=B(t('Cevaptan alanları doldur','Extract fields from reply'),()=>{const parsed=parseReply(raw.value);const controls={price,basis,line,tt,ft,cutoff,freeUntil,validUntil};for(const [k,v] of Object.entries(parsed.values))if(controls[k])controls[k].value=v;info.textContent=Object.keys(parsed.values).length?t('Bulunan alanlar dolduruldu; tüm değerleri doğrulayın. ','Extracted fields; verify all values. ')+parsed.warnings.join(' · '):t('Kesin alan bulunamadı; ilgili değerleri elle girin. ','No definite fields found; enter values manually. ')+parsed.warnings.join(' · ');updateTotal()});
 const grid=E('div',undefined,'bk-feedback-grid');for(const [label,x] of [[t('USD fiyat','USD price'),price],[t('Fiyat kapsamı','Price basis'),basis],[t('Hat','Shipping line'),line],['TT',tt],['FT',ft],['Cut-off',cutoff],['RDS / Ardiyesiz',freeUntil],[t('Teklif tarihi','Quote date'),date],[t('Geçerlilik tarihi','Valid until'),validUntil]]){grid.append(field(label,x));x.addEventListener('input',updateTotal);x.addEventListener('change',updateTotal)}
 notes.addEventListener('input',()=>{checks.checked=false});raw.addEventListener('input',()=>{checks.checked=false});
 const save=B(t('Onayla ve navlun tablosuna kaydet','Confirm and save to freight table'),async()=>{
  if(!alive(token)||busy||saveBusy||!checks.checked){info.textContent=t('Önce fiyat, kapsam ve diğer alanları kontrol edip onaylayın.','Review and confirm all fields first.');return}
  let q;try{q=quotePayload(r,read());if(!/^\d{4}-\d{2}-\d{2}$/.test(q.date))throw Error('Teklif tarihi gerekli.');window.BK.normalizeRecord('quotes',q,new FormData())}catch(e){info.textContent=s(e.message);return}
  busy=true;saveBusy=true;save.disabled=true;
  try{const old=await api('panel_records?kind=eq.quotes&record_id=eq.'+r.id+'&select=record_id');if(!alive(token))return;if(old?.length)throw Error(t('Bu talep zaten tabloya aktarılmış. Teklifi mevcut kayıttan düzenleyin.','A quotation already exists for this request. Edit the existing record.'));
   await saveRecord('quotes',q,true);if(!alive(token))return;toast(t('Teklif navlun tablosuna kaydedildi.','Quotation saved to the freight table.'));busy=false;saveBusy=false;await detail(r.id);if(page==='quotes'&&!drawer){selectedPort=q.port;filters={};render()}
  }catch(e){if(alive(token))info.textContent=t('Kayıt tamamlanamadı: ','Could not save: ')+s(e.message).slice(0,200)}finally{saveBusy=false;if(alive(token)){busy=false;save.disabled=false}}
 },true);
 setBody(bar(t('Gelen navlun teklifini işle','Import reply'),[B(t('Geri','Back'),()=>{if(!busy)void detail(r.id)})]),note(p.company+' · '+p.origin+' → '+p.port+' · '+p.count+' × '+p.equipment),field(t('Gelen e-posta metni (isteğe bağlı)','Received email text (optional)'),raw),extract,grid,field(t('Masraflar / geçerlilik notu','Charges / validity notes'),notes),total,field(t('USD fiyatını, fiyat kapsamını ve alanları teyit ettim.','I verified the USD price, basis and fields.'),checks),info,save,note(t('Metinden yalnızca açıkça etiketlenmiş alanlar alınır. Ham e-posta kaydedilmez. Bir talebe bir teklif aktarılır; alternatif teklifler normal Yeni teklif ile eklenebilir.','Only explicit labelled fields are extracted. Raw email is not stored. One quotation per request; add alternatives via New quotation.')));updateTotal()
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-rfq-open]');if(!b)return;e.preventDefault();e.stopPropagation();start(b.dataset.rfqOpen==='history'?'history':'new')},true);
window.BKFreight={open:start,close:()=>close(true),emailParts,parseReply,quotePayload,outlookUrl,makeBatchRows,sameBatchRows,recipientGroups};
})();