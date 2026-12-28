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
function close(force=false){if(busy&&!force){toast(t('İşlem devam ediyor.','Operation in progress.'));return}generation++;busy=false;const old=d;d=null;body=null;account='';if(old){if(old.open)old.close();old.remove()}}
function setBody(...nodes){if(body){body.replaceChildren(...nodes);body.scrollTop=0}}
function start(kind='new',seed={}){
 if(busy)return;view='active';if(!allowed()||window.BKFeatureCenter?.available('mail',true)===false)return;close(true);account=uid();const el=E('dialog',undefined,'bk-ops-dialog bk-rfq-dialog');el.id='bkFreightDialog';const h=E('header',undefined,'bk-feedback-head');const labels=E('div');labels.append(E('h2',t('Navlun fiyat talebi','Freight request')),E('small',t('Talep oluştur · Yanıtı işle · Karşılaştır','Request · Import reply · Compare')));h.append(labels,B('×',()=>close()));h.lastChild.setAttribute('aria-label',t('Kapat','Close'));body=E('div',undefined,'bk-feedback-body');el.append(h,body);d=el;document.body.append(el);el.addEventListener('cancel',e=>{e.preventDefault();close()});el.addEventListener('close',()=>{if(d===el)close(true)});el.showModal();if(kind==='history')void history();else compose(seed)
}
function bar(title,actions=[]){const a=E('div',undefined,'bk-feedback-bar');a.append(E('h3',title),...actions);return a}
function greetingName(value){
 const raw=s(value).replace(/[\r\n\t]+/g,' ').replace(/\s+/g,' ').replace(/[, ]+$/,'').slice(0,120);
 return raw.split(' ').map(w=>{
  if(w.toLocaleUpperCase('tr-TR')==='HANIM'||w.toLocaleUpperCase('tr-TR')==='HANİM')return 'Hanım';
  if(w.toLocaleUpperCase('tr-TR')==='BEY')return 'Bey';
  if(w!==w.toLocaleUpperCase('tr-TR')||!/[A-ZÇĞİÖŞÜ]/u.test(w))return w;
  const locale=/[ÇĞİÖŞÜ]/u.test(w)?'tr-TR':'en-US';
  return w.charAt(0).toLocaleUpperCase(locale)+w.slice(1).toLocaleLowerCase(locale);
 }).join(' ');
}
function recipientGreeting(person,lang){
 const name=greetingName(person);
 if(!name)return lang==='en'?'Hello,':'Merhaba,';
 if(lang==='en'){const enName=name.replace(/\s+(?:Bey|Hanım)$/iu,'');return 'Dear '+(enName||name)+',';}
 return name+' merhaba,';
}
function personalizedBody(body,person,lang){
 const value=String(body??'');const m=value.match(/^(Merhaba,|Hello,)(?=\r?\n|$)/i);
 return m?recipientGreeting(person,lang)+value.slice(m[0].length):value;
}
function emailParts(v){
 const en=v.lang==='en',route=v.origin+' – '+v.port,shipment=v.count+' × '+v.equipment;
 const subject=(en?'Freight request':'Navlun fiyat talebi')+' | '+route+' | '+shipment;
 const lines=[recipientGreeting(v.person,v.lang),en?'Could you please share your best freight rate for the shipment below?':'Aşağıdaki sevkiyat için güncel navlun teklifinizi paylaşabilir misiniz?',(en?'Loading location: ':'Yükleme yeri: ')+v.origin,(en?'Destination port: ':'Varış limanı: ')+v.port+' · '+v.country,shipment];
 if(v.cargo)lines.push((en?'Cargo: ':'Yük: ')+v.cargo);
 if(v.weight)lines.push((en?'Total net weight: ':'Toplam net ağırlık: ')+v.weight);
 if(v.loading)lines.push((en?'Target loading: ':'Planlanan yükleme: ')+v.loading);
 if(v.reference)lines.push((en?'Reference: ':'Referans: ')+v.reference);
 if(v.notes)lines.push(v.notes);
 return {subject,body:[lines.slice(0,2).join('\n\n'),lines.slice(2).join('\n'),en?'Please include the shipping line, transit time, destination free time, ETD/ETA, cut-off, validity and included/excluded charges.':'Hat, transit süre, varış free time, ETD/ETA, cut-off, geçerlilik ve dahil/hariç masrafları da rica ederiz.'].join('\n\n')};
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
  const payload={...shared,company,recipient:email,person:s(c.person),body:personalizedBody(shared.body,c.person,shared.lang),batchId,batchSize:recipients.length};
  return {id:newId(),payload};
 });
}
function sameBatchRows(found,expected){
 if(!Array.isArray(found)||found.length!==expected.length)return false;
 return expected.every(x=>found.some(y=>y.id===x.id&&y.payload?.batchId===x.payload.batchId&&y.payload?.recipient===x.payload.recipient&&y.payload?.subject===x.payload.subject&&y.payload?.body===x.payload.body&&y.payload?.signatureMode===x.payload.signatureMode));
}
function batchFilter(batchId){return requestPath+'?'+encodeURIComponent('payload->>batchId')+'=eq.'+encodeURIComponent(batchId)+'&select=*&order=created_at.asc,id.asc&limit='+MAX_BATCH}
function requestStatus(r,linked){return linked?t('Teklif kaydedildi','Quote saved'):r.status==='sent'?t('Gönderildi (kullanıcı beyanı)','Sent (user confirmed)'):r.status==='cancelled'?t('İptal','Cancelled'):t('Taslak hazır','Draft ready')}
function recipientGroups(contacts){
 const m=new Map();
 for(const c of contacts){const k=key(c.company);if(!m.has(k))m.set(k,{key:k,company:c.company,addresses:[]});const g=m.get(k);if(!g.addresses.some(a=>a.email.toLowerCase()===c.email.toLowerCase()))g.addresses.push(c)}
 return [...m.values()];
}
function deliveryTools(read,selected,draft,token,primary,recipientDraft=null){
 const area=E('div',undefined,'bk-delivery'),line=note(''),tools=E('div',undefined,'bk-ops-buttons'),links=E('div',undefined,'bk-ops-buttons');
 const me=s(session?.user?.email);
 let ready=null;
 line.setAttribute('role','status');
 function show(value){line.textContent=value;line.scrollIntoView({block:'nearest'})}
 function makeUrl(to,v,opts){
  const base='mailto:'+encodeURIComponent(to).replace(/%40/g,'@')+'?subject='+encodeURIComponent(v.subject.replace(/[\r\n]+/g,' '))+'&body='+encodeURIComponent(v.body.replace(/\r?\n/g,'\r\n'));
  return window.BKOutlook.draftUrl(base,opts)
 }
 function validDraft(){
  const v=draft();
  if(!v)return null;
  if(!s(v.subject)||!s(v.body)){show(t('Konu ve metni doldurun.','Enter a subject and message.'));return null}
  return v
 }
 function openMail(to,v,opts){
  const resolved=recipientDraft?recipientDraft(to,v):v;
  const url=makeUrl(to,resolved,opts);
  if(!url){show(t('Taslak uzun. Metni kopyalayın.','Long draft. Copy the text.'));return}
  show(t('Gönderimi posta uygulamasında tamamlayın.','Finish sending in your mail app.'));
  location.href=url;
 }
 const app=B(t('Posta uygulamasında aç','Open mail app'),()=>{
  if(!alive(token)||busy)return;
  const list=selected(),v=validDraft();if(!v)return;
  if(!list.length){show(t('Önce firma seçin.','Select a company.'));return}
  const opts=read(list);if(!opts)return;
  if(list.length===1){openMail(list[0],v,opts);return}
  links.replaceChildren();
  show(t('Her firma için ayrı taslak açın.','Open one draft per company.'));
  for(const to of list)links.append(B(to,()=>{
   if(!alive(token)||busy)return;
   const current=selected();if(!current.includes(to))return;
   const latest=validDraft(),copy=read(current);if(latest&&copy)openMail(to,latest,copy)
  }))
 });
 const self=B(t('Kendime gönder','Send to myself'),async()=>{
  if(!alive(token)||busy||!me)return;
  const v=validDraft();if(!v)return;
  if(ready===false){openMail(me,v,{});return}
  busy=true;self.disabled=true;show(t('Kopya hazırlanıyor…','Preparing copy…'));
  try{
   await window.BKOutlook.send(me,v.subject,v.body,false,v.signatureMode);
   if(alive(token))show(t('Kopya yalnızca kendi adresiniz için kabul edildi. ','Copy accepted only for ')+me)
  }catch(e){
   if(alive(token)){show(s(e.message));if(e.definite!==false)self.disabled=false}
  }finally{if(alive(token))busy=false}
 });
 const copy=B(t('Metni kopyala','Copy text'),async()=>{
  if(!alive(token)||busy)return;
  const v=validDraft();if(!v)return;
  try{await navigator.clipboard.writeText(v.subject+'\n\n'+v.body);show(t('Konu ve metin kopyalandı.','Subject and message copied.'))}
  catch{const box=ta(v.subject+'\n\n'+v.body,6);box.readOnly=true;links.replaceChildren(box);box.select()}
 });
 tools.append(app);if(me)tools.append(self);tools.append(copy);
 area.append(tools,links,line,note(t('Görsel imza yalnızca panelden gönderimde eklenir. Outlook veya posta uygulamasında kendi imzanızı ve gönderen hesabınızı kontrol edin.','The image signature is added only when sending from the panel. Check your sender account and native signature in Outlook or your mail app.')),note(t('Kendime gönder yalnızca kendi adresinize gider. Firma, CC ve BCC alıcılarına iletilmez.','A self copy excludes companies, CC and BCC.')));
 const check=async()=>{
  if(!window.BKOutlook?.ensureReady)return;
  try{ready=await window.BKOutlook.ensureReady()}catch(err){
   if(!alive(token)||busy||!area.isConnected)return;
   ready=false;line.textContent=s(err.message)+' '+t('Posta uygulamasında devam edebilirsiniz.','Continue in your mail app.');
  }
  if(!alive(token)||busy||!area.isConnected||ready!==false)return;
  if(!line.textContent)line.textContent=t('Panel gönderimi hazır değil. Posta uygulamasında devam edin.','Panel sending unavailable. Continue in your mail app.');
  const connection=window.BKOutlook.status();
  if(connection.checked&&!connection.configured){
   const setup=E('a',t('Posta ayarlarını aç','Open mail settings'),'btn');
   setup.href='https://supabase.com/dashboard/project/spiqmkezfromczckzgjj/functions/secrets';setup.target='_blank';setup.rel='noopener noreferrer';
   tools.append(setup)
  }
  app.classList.add('bk-rfq-send');self.textContent=t('Kendime taslak aç','Draft to myself');
  if(primary)primary.hidden=true;
  const retry=B(t('Bağlantıyı yenile','Refresh connection'),async()=>{
   if(!alive(token)||busy)return;retry.disabled=true;
   try{if(await window.BKOutlook.ensureReady()&&alive(token)){ready=true;retry.remove();app.classList.remove('bk-rfq-send');self.textContent=t('Kendime gönder','Send to myself');if(primary)primary.hidden=false;show(t('Panel gönderimi hazır.','Panel sending ready.'))}}
   catch(e){if(alive(token))show(s(e.message))}finally{retry.disabled=false}
  });tools.append(retry)
 };
 queueMicrotask(check);
 return area
}
function paintSignaturePreview(preview,token,signatureRequest=null){
 const section=E('section',undefined,'bk-rfq-signature'),title=E('h4',t('Gönderen imzası','Sender signature')),msg=note(t('İmza kontrol ediliyor…','Checking signature…'));section.append(title,msg);preview.append(section);
 if(!window.BKOutlook?.signaturePreview){msg.textContent=t('İmza önizleme yok.','Signature preview is unavailable.');return}
 (signatureRequest||window.BKOutlook.signaturePreview()).then(sig=>{if(!alive(token)||!section.isConnected)return;if(!sig){msg.textContent=t('Bu gönderen için görsel imza tanımlı değil.','No image signature is configured for this sender.');return}if(!Array.isArray(sig.lines)||!sig.lines.every(x=>typeof x==='string')||typeof sig.logoBase64!=='string'||!/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(sig.logoBase64))throw Error('Invalid signature');
 if(typeof sig.fragmentHtml==='string'&&sig.fragmentHtml.length<=10000&&(sig.fragmentHtml.match(/cid:birsen-idris-logo/g)||[]).length===1){
  const wrap=E('div');wrap.style.cssText='max-width:100%;overflow-x:auto;background:#fff;color:#263746;padding:0;';
  const frame=E('iframe');frame.title=t('Gönderen imzası','Sender signature');frame.setAttribute('sandbox','');frame.referrerPolicy='no-referrer';frame.tabIndex=-1;frame.inert=true;frame.style.cssText='display:block;width:814px;min-width:814px;height:365px;border:0;pointer-events:none';
  const signatureBody=sig.fragmentHtml.replace('cid:birsen-idris-logo','data:image/jpeg;base64,'+sig.logoBase64);
  frame.srcdoc='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><style>body{margin:12px;background:#fff;color:#263746}</style>'+signatureBody;
  wrap.append(frame);msg.replaceWith(wrap);return;
 }
 const wrap=E('div');wrap.style.cssText='display:flex;flex-wrap:wrap;align-items:stretch;gap:18px;max-width:815px;background:#fff;color:#132a45;padding:12px';const img=E('img');img.src='data:image/jpeg;base64,'+sig.logoBase64;img.alt='Birsen Kimya';img.width=342;img.height=302;img.style.cssText='width:342px;max-width:100%;height:auto;object-fit:contain';const info=E('div');info.style.cssText='border-left:2px solid #1b4c79;padding-left:18px;line-height:1.4;min-width:0;overflow-wrap:anywhere';for(const [i,x] of sig.lines.entries()){const row=E(i===1?'strong':'div',x);if(i===0)row.style.fontStyle='italic';info.append(row)}wrap.append(img,info);msg.replaceWith(wrap);
 }).catch(()=>{if(alive(token)&&section.isConnected)msg.textContent=t('İmza önizlemesi alınamadı. Göndermeden önce kontrol edin.','Signature preview is unavailable. Check before sending.')});
}
function compose(seed={}){
 if(!alive()||busy)return;view='active';const token=++generation;const batchId=crypto.randomUUID(),ports=list('ports').filter(x=>s(x.country)&&s(x.port)),countries=distinct(ports.map(x=>x.country));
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
 const origin=sel([blank(),...originValues.map(x=>[x,portDisplay(x)])],s(seed.origin)||'Ankara');
 const country=sel([blank(),...countries.map(x=>[x,countryDisplay(x)])],initialCountry);
 const port=sel([blank()],'');
 function portsForCountry(want=''){const pp=distinct(ports.filter(x=>key(x.country)===key(country.value)).map(x=>x.port));fill(port,[blank(),...pp.map(x=>[x,portDisplay(x)])],pp.find(x=>key(x)===key(want))||want)}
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
 function update(force=false){displaySelection();if(edited&&!force){changed=true;info.textContent=t('Seçimler değişti. Düzenlediğiniz metni korudum. Gerekirse yeniden oluşturun.','Selections changed. Your edits are preserved; regenerate if needed.');return}const v=emailParts(values());subject.value=v.subject;message.value=v.body;edited=false;changed=false;info.textContent=chosen.size?chosen.size+' '+t('firma seçildi. Panelden gönderin veya posta uygulamasında açın.','companies selected. Send creates one email per company.'):t('Forwarder seçin; taslak otomatik hazırlanır.','Select forwarders; draft is generated automatically.')}
 function applyOrder(){const r=saved.find(x=>x.id===order.value);if(!r)return;const x=r.record,route=ports.find(p=>key(p.country)===key(x.country)&&key(p.port)===key(x.port));if(route){country.value=countries.find(c=>key(c)===key(route.country))||route.country;portsForCountry(route.port)}if(originValues.includes(x.loadingPort))origin.value=x.loadingPort;const eq=s(x.containerType);if(equip.includes(eq))equipment.value=eq;if(countOptions.some(([v])=>v===String(x.containerCount)))count.value=String(x.containerCount);reference.value=r.ref;loading.value=/^\d{4}-\d{2}-\d{2}$/.test(x.loading||'')?x.loading:'';if(r.id.startsWith('d:')){try{const c=window.BK.calcDoc(x);if(c?.rows?.length&&c.rows.every(y=>Number.isFinite(y.qty)&&y.qty>0))weight.value=String(c.net)+' kg'}catch{}}update()}
 const actions=E('div',undefined,'bk-ops-buttons bk-mail-actions');
 const send=sendButton(t('Panelden gönder','Send from panel'),()=>submit(true));
 const save=B(t('Taslak olarak kaydet','Save draft'),()=>submit(false));
 const copies=E('div'),readCopies=window.BKOutlook?bekirCcOption(copies):null;
 const delivery=deliveryTools(readCopies,()=>[...chosen.values()].map(x=>x.email),()=>{
  if(!origin.value||!country.value||!port.value){info.textContent=t('Yükleme yeri, ülke ve limanı seçin.','Choose a loading location, country and port.');(!origin.value?origin:!country.value?country:port).focus();return null}
  if(changed){info.textContent=t('Seçimler değişti. Önce taslağı yeniden oluşturun.','Selections changed. Regenerate the draft first.');info.scrollIntoView({block:'center'});return null}
  return {subject:subject.value,body:message.value,signatureMode:'rfq',lang:lang.value}
 },token,send,(to,v)=>{const c=[...chosen.values()].find(x=>x.email===to);return c?{...v,body:personalizedBody(v.body,c.person,v.lang)}:v});
 const recipients=note('');recipients.classList.add('bk-recipient-summary');
 info.setAttribute('role','status');
 function displaySelection(){
  send.textContent=chosen.size>1?t(chosen.size+' firmaya ayrı gönder','Send separately to '+chosen.size+' companies'):t('Panelden gönder','Send from panel');
  recipients.replaceChildren(...[...chosen.values()].map(c=>E('div',c.email+' · '+recipientGreeting(c.person,lang.value))));
  send.disabled=!chosen.size||!readCopies;
 }
 async function submit(now){
  if(!alive(token)||busy||now&&pending)return;
  const opts=readCopies?.([...chosen.values()].map(x=>x.email));
  if(!opts)return;
  if(now&&chosen.size>30){info.textContent=t('Tek seferde en fazla 30 e-posta gönderilebilir. Seçimi azaltın veya taslak kaydedin.','Send up to 30 emails at once. Reduce selection or save drafts.');return}
  if(!pending){
   const v=values(),route=ports.find(x=>key(x.country)===key(v.country)&&key(x.port)===key(v.port));
   if(!chosen.size||!v.origin||!route||!v.equipment||!Number.isInteger(v.count)||v.count<1||v.count>999||!s(subject.value)||!s(message.value)){info.textContent=t('En az bir forwarder ve sevkiyat bilgilerini seçin.','Select at least one forwarder and shipment details.');return}
   if(changed){info.textContent=t('Seçimler değişti. Önce taslağı yeniden oluşturun.','Selections changed. Regenerate the draft first.');return}
   try{pending=makeBatchRows({...v,country:route.country,port:route.port,subject:s(subject.value),body:s(message.value),signatureMode:'rfq'},[...chosen.values()],batchId,()=>crypto.randomUUID())}catch(err){info.textContent=s(err.message);return}
   if(now){
    busy=true;
    try{if(!await window.BKOutlook.ensureReady())throw Error(t('Posta uygulamasında devam edin.','Continue in your mail app.'))}
    catch(err){pending=null;if(alive(token)){info.textContent=s(err.message);info.scrollIntoView({block:'center'})}return}
    finally{if(alive(token))busy=false}
    if(!alive(token))return
   }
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
   if(now){
    let count=0,reason='';
    try{
     for(const row of pending){
      if(!alive(token))return;
      send.textContent=t('Gönderiliyor… ','Sending… ')+(count+1)+' / '+pending.length;
      info.textContent=row.payload.company+' · '+row.payload.recipient;
      await window.BKOutlook.sendRequest(row.id,row.payload,opts);
      count++;
     }
    }catch(err){reason=s(err.message)}
    if(!alive(token))return;
    busy=false;
    const report=E('section',undefined,'bk-feedback-detail bk-mail-report');
    report.setAttribute('role','status');
    report.append(E('h3',count+' / '+pending.length+' '+t('ileti posta sunucusunca kabul edildi','messages accepted by the mail server')));
    if(reason) report.append(note(pending[count].payload.company+' · '+reason),note(t('Kayıtlar korundu. Yeniden göndermeden önce talep durumlarını kontrol edin.','Requests saved. Review their status before sending again.')));
    else report.append(note(t('Talepler kaydedildi. Teslimat ayrıca doğrulanmalıdır.','Requests saved. Delivery is not confirmed.')));
    if(reason&&count<pending.length&&pending.length===1){
     report.append(note(t('Ayrıntılarda alıcılarınızı kontrol edip posta uygulamasında devam edebilirsiniz.','Review recipients in the details before continuing in your mail app.')))
    }
    report.append(B(t('Talepleri aç','Open requests'),()=>pending.length===1?detail(pending[0].id,opts):batchView(batchId,opts),true),B(t('Yeni talep','New request'),()=>compose()));
    setBody(report);return
   }
   busy=false;if(pending.length===1)await detail(pending[0].id,opts);else await batchView(batchId,opts);
  }catch(err){if(alive(token)){info.textContent=t('Kayıt teyit edilemedi. Aynı talepleri tekrar deneyin; yeni talep açmadan önce geçmişi kontrol edin. ','Save not verified. Retry the same requests; check history before starting new ones. ')+s(err.message).slice(0,140);save.textContent=t('Taslağı kaydetmeyi tekrar dene','Retry saving drafts')}}
  finally{if(alive(token)){busy=false;save.disabled=false}}
 }
 const extra=E('details',undefined,'bk-feedback-detail');extra.append(E('summary',t('Ek bilgiler ve siparişten doldur','Optional details / use saved order')),field(t('Kayıtlı sipariş','Saved order'),order));const eg=E('div',undefined,'bk-feedback-grid');eg.append(field(t('Yük / ürün','Cargo'),cargo),field(t('Toplam net miktar','Total net weight'),weight),field(t('Yükleme tarihi','Loading date'),loading),field(t('Referans','Reference'),reference));extra.append(eg,field(t('Ek açıklama','Notes'),notes));
 grid.append(field(t('Yükleme yeri','Loading location'),origin),field(t('Ülke','Country'),country),field(t('Varış limanı','Destination port'),port),field(t('Konteyner tipi','Equipment'),equipment),field(t('Adet','Count'),count),field(t('Dil','Language'),lang));
 preview.append(E('h3',t('Hazır e-posta','Ready email')),field(t('Konu','Subject'),subject),field(t('Metin','Message'),message),note(t('Standart Merhaba / Hello satırı her alıcının rehberdeki ismine göre kişiselleştirilir. Özel yazdığınız bir hitap aynen korunur.','The standard Hello / Merhaba opening is personalized using each recipient’s directory name. A custom greeting is preserved.')),B(t('Taslağı yeniden oluştur','Regenerate draft'),()=>update(true)),info);paintSignaturePreview(preview,token);
 actions.append(send,save);
 setBody(bar(t('Hızlı fiyat iste','Quick rate request'),[B(t('Talepler','Requests'),()=>{if(!busy)void history()}),B(t('Diğer e-postalar','Other emails'),()=>{if(busy)return;close();window.BKOperations.open('mail',{kind:'product'})})]),contact,grid,extra,preview,copies,recipients,actions,delivery);
 country.addEventListener('change',()=>{portsForCountry();update()});order.addEventListener('change',applyOrder);for(const x of [origin,port,equipment,count,lang,cargo,weight,loading,reference,notes]){x.addEventListener('input',()=>update());x.addEventListener('change',()=>update())}for(const x of [subject,message])x.addEventListener('input',()=>{edited=true});paintRecipients();update()
}
let view='active';
function rowFilter(){
 return view==='trash'?'payload->>bkTrashedAt=not.is.null':"payload->>bkTrashedAt=is.null&status="+(view==='cancelled'?'eq.cancelled':'neq.cancelled');
}
async function history(next='active',offset=0){
 if(!alive()||busy)return;
 view=next;
 const token=++generation,head=bar(t('Fiyat talepleri','Freight requests'),[B(t('Yeni Fiyat Talebi','New freight request'),()=>compose(),true),B(t('Gelen Teklifler','Incoming quotations'),()=>void incoming())]);
 for(const [key,label] of [['active',t('Aktif','Active')],['cancelled',t('İptal edilenler','Cancelled')],['trash',t('Çöp kutusu','Trash')]]){
  const tab=B(label,()=>history(key),view===key);
  tab.setAttribute('aria-pressed',String(view===key));head.append(tab);
 }
 setBody(head,note(t('Yükleniyor…','Loading…')));
 try{
  const rows=await api(requestPath+'?'+rowFilter()+'&select=*&order=created_at.desc,id.desc&limit=201&offset='+offset);
  if(!alive(token))return;
  const cards=E('div',undefined,'bk-rfq-history-list'),seen=new Set();const labels=E('div',undefined,'bk-rfq-history-head');for(const label of [t('Forwarder / talep','Forwarder / request'),t('Rota / ekipman','Route / equipment'),t('Durum','Status'),t('Tarih','Date'),t('İşlem','Action')])labels.append(E('span',label));if(rows.length)cards.append(labels);
  if(!rows.length)cards.append(note(t('Bu listede talep yok.','No requests here.')));
  for(const r of rows.slice(0,200)){
   const v=r.payload,group=batchKey(v.batchId),batch=group&&Number(v.batchSize)>1&&view==='active';
   if(batch&&seen.has(group))continue;
   if(batch)seen.add(group);
   const card=E('div',undefined,'bk-rfq-history-row'),b=B(batch?portDisplay(v.port)+' · '+t('Toplu talep','Batch request'):v.company+' · '+portDisplay(v.port),()=>batch?batchView(group):detail(r.id));b.className='bk-rfq-history-open';const route=E('div',undefined,'bk-rfq-history-route');route.append(E('span',portDisplay(v.origin)+' → '+portDisplay(v.port)),E('small',v.count+' × '+v.equipment));const status=E('span',batch?t('Toplu talep','Batch request'):requestStatus(r,list('quotes').some(q=>q.id===r.id)),'bk-rfq-history-status'),created=E('time',new Date(r.created_at).toLocaleString('tr-TR'),'bk-rfq-history-time'),actions=E('div',undefined,'bk-rfq-history-actions');card.append(b,route,status,created,actions);if(!batch)lifecycle(actions,r,token);cards.append(card);
  }
  if(offset)cards.append(B(t('Önceki','Previous'),()=>history(view,offset-200)));
  if(rows.length>200)cards.append(B(t('Sonraki','Next'),()=>history(view,offset+200)));
  setBody(head,cards)
 }catch(e){if(alive(token))setBody(head,note(t('Talepler yüklenemedi.','Could not load requests.')),B(t('Tekrar dene','Retry'),()=>history(next,offset)))}
}

/* Incoming-mail entry: manual review only until a read-only mailbox connection is implemented. */
function completeInboundRequest(r){
 const p=r?.payload;return !!(batchKey(r?.id)&&p&&r.status==='sent'&&!p.bkTrashedAt&&!p.bkGraphSendAttempt&&s(p.company)&&validEmail(s(p.recipient))&&s(p.origin)&&s(p.country)&&s(p.port)&&s(p.equipment)&&Number.isSafeInteger(Number(p.count))&&Number(p.count)>0);
}
function inboundRows(requests,quotes){
 const quoteMap=new Map((Array.isArray(quotes)?quotes:[]).filter(x=>batchKey(x?.record_id)).map(x=>[x.record_id,x.payload]));
 return (Array.isArray(requests)?requests:[]).filter(r=>batchKey(r?.id)&&r.status==='sent'&&r.payload&&!r.payload.bkTrashedAt&&!r.payload.bkGraphSendAttempt).map(r=>{
  const q=quoteMap.get(r.id),p=r.payload;
  if(!completeInboundRequest(r))return {r,kind:'review'};
  if(!quoteMap.has(r.id))return {r,kind:'waiting'};
  const same=q&&q.id===r.id&&q.requestId===r.id&&s(q.company)===s(p.company)&&s(q.origin)===s(p.origin)&&s(q.country)===s(p.country)&&s(q.port)===s(p.port)&&s(q.size)===s(p.equipment)&&Number(q.containerCount)===Number(p.count);
  return same?{r,q,kind:'saved'}:{r,kind:'review'};
 });
}
function draftTemplate(r){
 if(!completeInboundRequest(r))return null;
 const p=r.payload,en=p.lang==='en',route=portDisplay(p.origin)+' → '+portDisplay(p.port)+' · '+countryDisplay(p.country),shipment=Number(p.count)+' × '+p.equipment;
 const lines=[recipientGreeting(p.person,p.lang),en?'Could you please review your freight quotation for this shipment and share your best updated offer?':'Bu sevkiyat için navlun teklifinizi yeniden değerlendirip güncel en uygun teklifinizi paylaşabilir misiniz?',route,shipment];
 if(p.loading)lines.push((en?'Target loading: ':'Planlanan yükleme: ')+s(p.loading));
 if(p.reference)lines.push((en?'Reference: ':'Referans: ')+s(p.reference));
 lines.push(en?'Please confirm the same shipment scope, total USD price, included/excluded charges and quotation validity. Thank you.':'Aynı sevkiyat kapsamını, toplam USD fiyatını, dahil/hariç masrafları ve teklif geçerliliğini teyit etmenizi rica ederiz. Teşekkür ederiz.');
 return {recipient:s(p.recipient),subject:(en?'Freight quotation follow-up':'Navlun teklifiniz hakkında')+' | '+portDisplay(p.origin)+' – '+portDisplay(p.port),body:[lines.slice(0,2).join('\n\n'),lines.slice(2,-1).join('\n'),lines.at(-1)].join('\n\n')};
}
function draftSignature(sig){
 if(!sig||!Array.isArray(sig.lines)||!sig.lines.length||sig.lines.length>30||!sig.lines.every(x=>typeof x==='string'&&x.length<=500&&!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(x))||!sig.lines.some(x=>s(x)))return null;
 if(typeof sig.logoBase64!=='string'||sig.logoBase64.length>3000000||!/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(sig.logoBase64))return null;
 return {lines:sig.lines.slice(),logoBase64:sig.logoBase64};
}
function originalSenderMatches(r){
 const original=s(r?.payload?.bkGraphSender).toLowerCase(),current=s(session?.user?.email).toLowerCase();
 return validEmail(current)&&(!original||original===current);
}

function inboxConnectionCard(token){
 const card=E('section',undefined,'bk-feedback-detail'),state=E('strong',t('Posta bağlantısı henüz doğrulanmadı · Otomatik izleme kapalı','Inbox connection not verified · Automatic monitoring off')),message=note(t('Listede yalnızca panelde kayıtlı talepler var; gelen kutusundan ileti okunmaz. Yanıt metnini mevcut kontrol formuna yapıştırabilirsiniz.','Only saved panel requests are listed; inbox messages are not read. Paste a reply into the existing review form.'));
 message.setAttribute('role','status');
 card.append(state,message);
 const chosen='idris.danismaz@birsenkimya.com',owner=uid(),accountEmail=s(session?.user?.email).toLowerCase();
 if(accountEmail!==chosen){card.append(note(t('Bu hesap için gelen kutusu tanımlı değil.','No incoming mailbox is configured for this account.')));return card}
 card.append(note(t('Test seçili posta kutusuna güvenli bağlantı ve gelen kutusunu salt okunur açmayı denetler. Hiçbir e-posta içeriği okunmaz, mesaj durumları değişmez.','The test checks secure access to the selected mailbox and read-only selection of the inbox. No message content is read and no message flags are changed.')));
 const same=()=>alive(token)&&uid()===owner&&s(session?.user?.email).toLowerCase()===chosen;
 const errors={
  UNAUTHORIZED:t('Panel oturumunuzu yenileyin.','Refresh your panel session.'),
  FORBIDDEN:t('Seçili posta kutusu için yetkiniz doğrulanmadı.','Permission for the selected mailbox was not verified.'),
  AUTH_UNAVAILABLE:t('Panel yetkisi şu anda kontrol edilemedi.','Panel authorization could not be checked.'),
  NOT_CONFIGURED:t('Posta bağlantısı için kayıtlı güvenli bilgi bulunamadı.','The secure mail credential is not configured.'),
  IMAP_TLS:t('Posta sunucusuna güvenli IMAP bağlantısı kurulamadı.','Could not establish a secure IMAP connection to the mail server.'),
  IMAP_TIMEOUT:t('Posta sunucusu zamanında yanıt vermedi.','The mail server did not respond in time.'),
  IMAP_AUTH:t('Posta sunucusu gelen kutusu kimlik doğrulamasını kabul etmedi. IMAP erişimini posta sağlayıcınızla teyit edin.','The mail server did not accept inbox authentication. Confirm IMAP access with your mail provider.'),
  IMAP_AUTH_METHOD:t('Posta sunucusunun IMAP kimlik doğrulama yöntemi desteklenmiyor.','The mail server IMAP authentication method is not supported.'),
  IMAP_READ_ONLY:t('Gelen kutusunun salt okunur açıldığı doğrulanmadı.','The inbox could not be verified as read-only.'),
  IMAP_GREETING:t('Posta sunucusundan geçerli bir IMAP karşılama yanıtı alınamadı.','A valid IMAP greeting was not received from the mail server.'),
  IMAP_PROTOCOL:t('Posta sunucusu IMAP protokol testi tamamlanmadı.','The mail server IMAP protocol test did not complete.'),
  IMAP_CONNECTION:t('Posta sunucusu bağlantısı test sırasında kesildi.','The mail-server connection was interrupted during testing.'),
  RATE_LIMIT:t('Yeniden test etmeden önce bir dakika bekleyin.','Wait one minute between tests.'),
  BUSY:t('Başka bir bağlantı testi devam ediyor.','Another connection test is in progress.')
 };
 const button=B(t('Bağlantıyı test et','Test connection'),async()=>{
  if(!same()||button.disabled)return;
  button.disabled=true;button.setAttribute('aria-busy','true');state.textContent=t('Posta bağlantısı test ediliyor… · Otomatik izleme kapalı','Testing inbox connection… · Automatic monitoring off');
  message.textContent=t('Salt okunur bağlantı kontrol ediliyor; ileti içeriği okunmuyor.','Checking read-only access; no message content is read.');
  try{
   let jwt;try{jwt=await refreshSession()}catch{throw Error('UNAUTHORIZED')}
   if(!same())return;
   const response=await fetch(API_URL+'/functions/v1/freight-inbox-status',{method:'POST',headers:{apikey:API_KEY,Authorization:'Bearer '+jwt,'Content-Type':'application/json'},body:JSON.stringify({action:'test'}),cache:'no-store',signal:AbortSignal.timeout(45000)});
   const v=await response.json().catch(()=>null);if(!same())return;
   if(!response.ok||!v?.ok)throw Error(typeof v?.code==='string'&&Object.prototype.hasOwnProperty.call(errors,v.code)?v.code:response.status===401?'UNAUTHORIZED':response.status===403?'FORBIDDEN':'UNAVAILABLE');
   if(s(v.email).toLowerCase()!==chosen||v.authenticated!==true||v.readOnly!==true||v.messageAccess!==false||v.automaticMonitoring!==false)throw Error('UNAVAILABLE');
   state.textContent=t('Bağlantı testi başarılı · Salt okunur erişim','Connection test successful · Read-only access');
   message.textContent=t('Posta hesabının salt okunur bağlantısı doğrulandı. Hiçbir ileti okunmadı; otomatik izleme hâlâ kapalı.','Read-only mailbox access verified. No messages were read; automatic monitoring remains off.');
  }catch(e){if(same()){
   state.textContent=t('Posta bağlantısı doğrulanmadı · Otomatik izleme kapalı','Inbox connection not verified · Automatic monitoring off');
   const code=s(e?.message);message.textContent=Object.prototype.hasOwnProperty.call(errors,code)?errors[code]:t('Bağlantı testi hizmeti yanıt vermedi veya sonuç doğrulanamadı.','The connection test service was unavailable or its result could not be verified.');
  }}finally{if(same()){button.disabled=false;button.removeAttribute('aria-busy')}}
 },true);card.append(button);return card;
}

async function incoming(offset=0){
 if(!alive()||busy)return;
 view='active';const token=++generation,head=bar(t('Gelen Teklifler','Incoming quotations'),[B(t('Fiyat talepleri','Freight requests'),()=>void history('active')),B(t('Yenile','Refresh'),()=>void incoming(offset))]);
 const connection=inboxConnectionCard(token);
 setBody(head,connection,note(t('Talepler yükleniyor…','Loading requests…')));
 try{
  const rows=await api(requestPath+'?payload->>bkTrashedAt=is.null&status=eq.sent&select=*&order=created_at.desc,id.desc&limit=101&offset='+Math.max(0,offset));
  if(!alive(token))return;if(!Array.isArray(rows))throw Error('Invalid requests');
  const pageRows=rows.slice(0,100),ids=pageRows.filter(r=>completeInboundRequest(r)).map(r=>r.id);
  const quotes=ids.length?await api('panel_records?kind=eq.quotes&record_id=in.('+ids.join(',')+')&select=record_id,payload'):[];
  if(!alive(token))return;if(!Array.isArray(quotes))throw Error('Invalid quotations');
  const cards=E('div',undefined,'bk-rfq-history-list'),labels=E('div',undefined,'bk-rfq-history-head');
  for(const name of [t('Forwarder / talep','Forwarder / request'),t('Rota / ekipman','Route / equipment'),t('Durum','Status'),t('Tarih','Date'),t('İşlem','Action')])labels.append(E('span',name));
  const items=inboundRows(pageRows,quotes);if(items.length)cards.append(labels);
  else cards.append(note(t('Bu sayfada işlenebilir gönderilmiş talep yok.','No eligible sent requests on this page.')));
  for(const {r,q,kind} of items){
   const p=r.payload,card=E('div',undefined,'bk-rfq-history-row'),title=B(s(p.company)||t('Talep','Request'),()=>{if(alive(token)&&!busy)void detail(r.id)});
   title.className='bk-rfq-history-open';
   const route=E('div',undefined,'bk-rfq-history-route');route.append(E('span',portDisplay(p.origin)+' → '+portDisplay(p.port)),E('small',s(p.count)+' × '+s(p.equipment)));
   const status=E('span',kind==='saved'?t('Teklif kaydedildi','Quote saved'):kind==='waiting'?t('Yanıt bekleniyor · elle girilebilir','Awaiting reply · manual entry'):t('Talep / bağlantı teyidi gerekli','Request / link needs review'),'bk-rfq-history-status');
   const created=E('time',r.created_at?new Date(r.created_at).toLocaleDateString('tr-TR'):'—','bk-rfq-history-time'),actions=E('div',undefined,'bk-rfq-history-actions');
   if(kind==='waiting')actions.append(B(t('Gelen teklifi işle','Import reply'),()=>{if(alive(token)&&!busy)reply(r,true,offset)},true));
   if(kind==='saved'&&originalSenderMatches(r))actions.append(B(t('Pazarlık taslağı','Negotiation draft'),()=>{if(alive(token)&&!busy)negotiationDraft(r,q,offset)}));
   if(kind==='saved'&&!originalSenderMatches(r))actions.append(note(t('Gönderen hesabı farklı; taslak için kendi talebinizi seçin.','Sender account differs; choose your own request for a draft.')));
   if(kind==='review')actions.append(B(t('Ayrıntıları kontrol et','Review details'),()=>{if(alive(token)&&!busy)void detail(r.id)}));
   card.append(title,route,status,created,actions);cards.append(card);
  }
  if(offset>0)cards.append(B(t('Önceki','Previous'),()=>void incoming(Math.max(0,offset-100))));
  if(rows.length>100)cards.append(B(t('Sonraki','Next'),()=>void incoming(offset+100)));
  setBody(head,connection,cards);
 }catch(e){if(alive(token))setBody(head,connection,note(t('Talepler yüklenemedi.','Could not load requests.')),B(t('Tekrar dene','Retry'),()=>void incoming(offset)))}
}
function negotiationDraft(r,q,offset=0){
 if(!alive()||busy||!originalSenderMatches(r))return;
 if(inboundRows([r],[{record_id:r.id,payload:q}])[0]?.kind!=='saved')return;
 const draft=draftTemplate(r);if(!draft)return;
 const token=++generation,who=s(session?.user?.email).toLowerCase(),head=bar(t('Pazarlık taslağı','Negotiation draft'),[B(t('Gelen Teklifler','Incoming quotations'),()=>void incoming(offset))]),section=E('section',undefined,'bk-feedback-detail'),subject=inp(draft.subject),message=ta(draft.body,8),from=Object.assign(inp(who),{readOnly:true}),to=Object.assign(inp(draft.recipient),{readOnly:true}),signed=ta('',10),info=note(t('Gönderen imzası kontrol ediliyor…','Checking sender signature…'));
 signed.readOnly=true;signed.placeholder=t('Doğrulanan imza burada metne eklenir.','The verified signature is added to the text here.');
 const copy=B(t('İmzalı e-posta metnini kopyala','Copy signed email body'),async()=>{
  if(!sameAccount()||!sig||!copyReady())return;
  const text=signed.value;
  try{if(typeof ClipboardItem==='function'&&navigator.clipboard?.write){
   const container=E('div'),bodyText=E('div',s(message.value));bodyText.style.whiteSpace='pre-wrap';container.append(bodyText,E('br'));
   const signature=E('div');signature.style.cssText='display:flex;gap:14px;align-items:start';const logo=E('img');logo.src='data:image/jpeg;base64,'+sig.logoBase64;logo.alt='Birsen Kimya';logo.width=220;signature.append(logo);const lines=E('div');for(const line of sig.lines)lines.append(E('div',line));signature.append(lines);container.append(signature);
   await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([text],{type:'text/plain'}),'text/html':new Blob([container.outerHTML],{type:'text/html'})})]);
  }else if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else throw Error('Clipboard unavailable');
  if(sameAccount())info.textContent=t('İmzalı metin kopyalandı. E-posta gönderilmedi.','Signed body copied. No email sent.');
  }catch{if(sameAccount()){signed.focus();signed.select();info.textContent=t('İmzalı metin seçildi; elle kopyalayabilirsiniz.','Signed body selected; copy it manually.')}}
 },true);copy.disabled=true;
 let sig=null;const sameAccount=()=>alive(token)&&s(session?.user?.email).toLowerCase()===who;
 function copyReady(){return !!(sig&&s(subject.value)&&subject.value.length<=250&&!/[\r\n]/.test(subject.value)&&s(message.value)&&message.value.length<=25000&&signed.value)}
 function update(){if(!sameAccount())return;signed.value=sig?s(message.value)+'\n\n'+sig.lines.join('\n'):'';copy.disabled=!copyReady()}
 subject.maxLength=250;message.maxLength=25000;subject.addEventListener('input',update);message.addEventListener('input',update);
 section.append(note(t('Bu, kayıtlı talebin alıcısına yeni ve gönderilmemiş bir taslaktır. Rakip firma veya fiyat bilgisi paylaşılmaz. E-posta sisteminize kendiniz yapıştırıp onaylayabilirsiniz.','This is a new, unsent draft for the saved request recipient. No competitor identity or price is shared. Paste it into your mail app and review it yourself.')),field(t('Gönderen hesabı','Sender account'),from),field(t('Alıcı','Recipient'),to),field(t('Konu','Subject'),subject),field(t('Taslak metni','Draft body'),message),field(t('İmzalı metin önizlemesi','Signed text preview'),signed),copy,info);
 setBody(head,section);
 if(!window.BKOutlook?.signaturePreview){info.textContent=t('İmza kaynağı kullanılamıyor; imzalı kopya kapalı.','Signature source unavailable; signed copy disabled.');return}
 const signatureRequest=window.BKOutlook.signaturePreview();
 paintSignaturePreview(section,token,signatureRequest);
 signatureRequest.then(data=>{
  if(!sameAccount())return;sig=draftSignature(data);update();
  info.textContent=sig?t('Mevcut gönderen hesabının imzası eklendi. İmzalı kopya hazır; gönderim yapılmadı.','Current sender signature added. Signed copy ready; nothing sent.'):t('Bu gönderen için doğrulanmış imza bulunamadı; imzalı kopya kapalı.','No verified signature for this sender; signed copy disabled.');
 }).catch(()=>{if(sameAccount())info.textContent=t('İmza alınamadı; yeniden deneyin. Gönderim yapılmadı.','Could not retrieve signature. Retry; nothing sent.')});
}

function lifecycle(container,r,token){
 if(memberRole!=='admin'||!batchKey(r.id)||!r.updated_at)return;
 const deleted=!!r.payload.bkTrashedAt,notice=note(''),actions=E('div',undefined,'bk-ops-buttons');
 notice.setAttribute('role','status');
 async function change(action){
  if(!alive(token)||busy||memberRole!=='admin')return;
  const restore=action==='restore',purge=action==='purge';
  if(!restore&&r.payload.bkGraphSendAttempt&&Date.now()-Date.parse(r.updated_at)<180000){notice.textContent=t('Gönderim sürebilir. Üç dakika sonra yenileyin.','A send may be running. Refresh after three minutes.');return}
  const title=restore?t('Geri yükle','Restore'):purge?t('Kalıcı sil','Delete permanently'):t('Çöp kutusuna taşı','Move to trash');
  const message=[r.payload.company,r.payload.port,r.payload.recipient].join(' · ')+'\n'+
   (restore?t('Talep önceki durumuna döner.','Restore previous status.'):t('Bağlı navlun teklifi korunur. Gönderilmiş e-posta geri alınmaz.','Linked quotes are kept. Sent mail will not be recalled.'))+
   (purge?t(' Bu işlem geri alınamaz.',' This cannot be undone.'):'');
  if(!await panelConfirm(message,{title,accept:title,danger:!restore})||!alive(token)||busy||memberRole!=='admin')return;
  busy=true;notice.textContent=t('İşleniyor…','Working…');
  try{
   const payload={...r.payload};
   if(restore)delete payload.bkTrashedAt;else payload.bkTrashedAt=new Date().toISOString();
   const path=requestPath+'?id=eq.'+r.id+'&updated_at=eq.'+encodeURIComponent(r.updated_at)+'&select=id';
   const out=await api(path,{method:purge?'DELETE':'PATCH',headers:{Prefer:'return=representation'},...(purge?{}:{body:{payload}})});
   if(out?.[0]?.id!==r.id)throw Error(t('Talep değişti veya yetkiniz yok. Listeyi yenileyin.','Request changed or permission denied. Refresh the list.'));
   if(!alive(token))return;
   busy=false;toast(restore?t('Geri yüklendi.','Restored.'):purge?t('Kalıcı olarak silindi.','Permanently deleted.'):t('Çöp kutusuna taşındı.','Moved to trash.'));
   void history(view);
  }catch(e){if(alive(token))notice.textContent=s(e.message)}finally{if(alive(token))busy=false}
 }
 if(deleted){actions.append(B(t('Geri yükle','Restore'),()=>change('restore')),B(t('Kalıcı sil','Delete permanently'),()=>change('purge')));}
 else actions.append(B(t('Sil','Delete'),()=>change('trash')));
 container.append(actions,notice)
}
async function clearAttempt(id,token,msg,refresh){
 if(!alive(token)||busy)return;
 busy=true;
 try{const cleared=await window.BKOutlook.clearRequestAttempt(id);if(alive(token)&&cleared){busy=false;refresh()}}
 catch(e){if(alive(token)){msg.textContent=s(e.message);toast(s(e.message))}}
 finally{if(alive(token))busy=false}
}
function sendButton(text,action){
 const button=B(text,async()=>{
  if(button.disabled||busy)return;
  button.disabled=true;button.setAttribute('aria-busy','true');
  try{await action()}finally{if(button.isConnected){button.disabled=false;button.removeAttribute('aria-busy')}}
 },true);
 button.classList.add('bk-rfq-send');
 return button;
}

function showSentCc(container,payload){
 if(payload.bkSmtpBccCount)container.append(note('BCC · '+payload.bkSmtpBccCount));const saved=payload.bkSmtpCc;
 if(!saved)return;
 const addresses=Array.isArray(saved)?saved:[saved];
 container.append(note('CC: '+(addresses.join(', ')||t('Kimse eklenmedi','None'))));
}
function bekirCcOption(container,batch=false){
 const read=window.BKOutlook.copyOptions(container,batch);
 const own=s(session?.user?.email).toLowerCase();
 if(allowed()&&own==='idris.danismaz@birsenkimya.com'){
  read.fill({addresses:[],bcc:[own]});
  container.append(note(t('Kendi adresiniz varsayılan gizli kopya olarak eklenir; isterseniz kaldırabilirsiniz.','Your own address is the default blind copy; you may remove it.')));
 }
 return read
}
async function batchView(id,opts=null){
 if(!alive()||busy||!batchKey(id))return;view='active';const token=++generation;
 const head=bar(t('Toplu fiyat talebi','Batch freight request'),[B(t('Talepler','Requests'),()=>void history()),B(t('Yenile','Refresh'),()=>void batchView(id))]);setBody(head,note(t('Yükleniyor…','Loading…')));
 try{
  const rows=await api(batchFilter(id)+'&'+rowFilter());if(!alive(token))return;
  if(!rows?.length){setBody(head,note(t('Toplu talep bulunamadı.','Batch request not found.')));return}
  const ids=rows.map(r=>r.id).filter(batchKey);
  const quotes=ids.length?await api('panel_records?kind=eq.quotes&record_id=in.('+ids.join(',')+')&select=record_id,payload'):[];
  if(!alive(token))return;const qMap=new Map((quotes||[]).map(q=>[q.record_id,q.payload])),v=rows[0].payload,waiting=rows.filter(r=>!qMap.has(r.id)&&r.status==='prepared').length,sent=rows.filter(r=>!qMap.has(r.id)&&r.status==='sent').length,done=rows.filter(r=>qMap.has(r.id)).length;
  const overview=E('section',undefined,'bk-feedback-detail');overview.append(E('h3',portDisplay(v.origin)+' → '+portDisplay(v.port)+' · '+v.count+' × '+v.equipment),note(rows.length+' '+t('firma','companies')+' · '+waiting+' '+t('taslak','drafts')+' · '+sent+' '+t('cevap bekliyor','awaiting reply')+' · '+done+' '+t('teklif','quotes')));
  const cc=window.BKOutlook&&rows.some(r=>r.status==='prepared'&&!qMap.has(r.id)&&!window.BKOutlook.attemptInfo(r))?bekirCcOption(overview,true):null;
  if(opts&&cc)cc.fill(opts);

  const cards=E('div',undefined,'bk-feedback-list'),msg=note('');
  for(const r of [...rows].sort((a,b)=>a.payload.company.localeCompare(b.payload.company,'tr'))){
   const p=r.payload,q=qMap.get(r.id),card=E('section',undefined,'bk-feedback-detail bk-rfq-batch-card'),title=B(p.company,()=>void detail(r.id));title.className='bk-record-content-click';
   card.append(title,note(p.recipient),E('strong',requestStatus(r,!!q),'bk-rfq-state'));
   showSentCc(card,p);lifecycle(card,r,token);
   if(q)card.append(note(money(Number(q.price))+' USD · '+t('tabloya aktarıldı','saved to table')));
   const actions=E('div',undefined,'bk-ops-buttons');
   if(!q&&r.status==='prepared'&&window.BKOutlook){const attempt=window.BKOutlook.attemptInfo(r);if(attempt){actions.append(note(t('Gönderim teyidi gerekli; Posta sunucusu kayıtlarını kontrol edin; emin olmadan yeniden göndermeyin.','Send verification required; check mail-server logs; do not resend without verification.')),B(t('Gönderim işaretini kaldır','Clear send marker'),()=>clearAttempt(r.id,token,msg,()=>batchView(id))))}else actions.append(sendButton(t('Panelden gönder','Send from panel'),async()=>{if(!alive(token)||busy)return;const options=cc?.(rows.map(x=>x.payload.recipient));if(!options)return;busy=true;try{await window.BKOutlook.sendRequest(r.id,p,options);if(alive(token)){busy=false;toast(t('SMTP sunucusu gönderimi kabul etti.','SMTP server accepted the send.'));void batchView(id)}}catch(e){if(alive(token)){msg.textContent=s(e.message);msg.setAttribute('role','alert');msg.scrollIntoView({block:'nearest'});busy=false;if(e.definite===false)void batchView(id,options)}}finally{if(alive(token))busy=false}},true))}
   if(!q&&r.status==='prepared'){
    const url=outlookUrl(p),web=E('a',t('Outlook’ta hazırla','Compose in Outlook'),'btn');web.href=url;web.target='_blank';web.rel='noopener noreferrer';
    window.BKOutlook?.bindDraft(web,cc,rows.map(x=>x.payload.recipient));const other=window.BKOutlook.alternatives();actions.append(other.parentNode);if(!window.BKOutlook?.attemptInfo(r)){if(url.length<=7000)other.append(web);else other.append(B(t('E-posta ayrıntıları','Email details'),()=>void detail(r.id)))}
    other.append(B(t('Gönderildi','Mark sent'),async()=>{
     if(!alive(token)||busy||!confirm(p.company+' · '+t('E-postayı gerçekten gönderdiniz mi?','Did you actually send the email?')))return;
     busy=true;try{const out=await api(requestPath+'?id=eq.'+r.id+'&status=eq.prepared&updated_at=eq.'+encodeURIComponent(r.updated_at)+'&select=id',{method:'PATCH',headers:{Prefer:'return=representation'},body:{status:'sent'}});if(!out?.length)throw Error(t('Durum değişti. Yenileyin.','Status changed. Refresh.'));if(alive(token)){busy=false;void batchView(id)}}catch(e){if(alive(token))msg.textContent=s(e.message)}finally{if(alive(token))busy=false}
    }));
   }
   if(!q&&r.status!=='cancelled'&&!window.BKOutlook?.attemptInfo(r))actions.append(B(t('Gelen teklifi işle','Import reply'),()=>{if(!busy)reply(r)}));
   if(actions.childElementCount)card.append(actions);cards.append(card);
  }
  const prepared=rows.filter(r=>r.status==='prepared'&&!qMap.has(r.id)&&!window.BKOutlook?.attemptInfo(r));if(prepared.length>1&&window.BKOutlook){cards.classList.add('bk-batch-individual');overview.append(note(prepared.map(r=>r.payload.recipient).join(' · ')),sendButton(t(prepared.length+' firmaya ayrı gönder','Send '+prepared.length+' prepared requests'),async()=>{if(!alive(token)||busy)return;if(prepared.length>30){toast(t('Tek seferde en fazla 30 ileti gönderilebilir.','Send at most 30 messages at a time.'));return}try{if(!await window.BKOutlook.ensureReady()){msg.textContent=t('Önce Ayarlar → E-posta bağlantısı üzerinden SMTP ayarını tamamlayın.','Complete SMTP setup in Settings → Email connection.');return}}catch(e){msg.textContent=e.message;return}if(!alive(token)||busy)return;const ccOptions=cc?.(rows.map(x=>x.payload.recipient));if(!ccOptions)return;if(!alive(token)||busy)return;busy=true;let sent=0;try{for(const r of prepared){if(!alive(token))break;await window.BKOutlook.sendRequest(r.id,r.payload,ccOptions);sent++}if(alive(token))toast(sent+'/'+prepared.length+' '+t('gönderim SMTP sunucusu tarafından kabul edildi.','sends accepted by the SMTP server.'))}catch(e){if(alive(token))toast(sent+'/'+prepared.length+' · '+s(e.message))}finally{if(alive(token)){busy=false;void batchView(id)}}},true));}
  if(cc&&prepared.length&&prepared.every(r=>r.payload.subject===prepared[0].payload.subject&&r.payload.body===prepared[0].payload.body&&r.payload.signatureMode===prepared[0].payload.signatureMode))overview.append(deliveryTools(cc,()=>prepared.map(x=>x.payload.recipient),()=>prepared[0].payload,token,overview.querySelector('.bk-rfq-send')));
  setBody(head,overview,cards,msg);
 }catch(e){if(alive(token))setBody(head,note(t('Toplu talep yüklenemedi.','Could not load batch.')),B(t('Tekrar dene','Retry'),()=>void batchView(id)))}
}
async function detail(id,opts=null){
 if(!alive()||busy)return;const token=++generation;const head=bar(t('Talep ayrıntısı','Request details'),[B(t('Talepler','Requests'),()=>void history(view))]);setBody(head,note(t('Yükleniyor…','Loading…')));
 try{const [rows,quotes]=await Promise.all([api(requestPath+'?id=eq.'+encodeURIComponent(id)+'&select=*'),api('panel_records?kind=eq.quotes&record_id=eq.'+encodeURIComponent(id)+'&select=record_id,payload')]);if(!alive(token))return;const r=rows?.[0];if(!r){setBody(head,note(t('Talep bulunamadı.','Request not found.')));return}
 const v=r.payload,existing=quotes?.[0]?.payload,box=E('section',undefined,'bk-feedback-detail'),actions=E('div',undefined,'bk-ops-buttons'),msg=note('');
 if(view==='active'&&batchKey(v.batchId)&&Number(v.batchSize)>1)head.append(B(t('Toplu talebe dön','Back to batch'),()=>void batchView(v.batchId)));
 box.append(E('h3',v.company+' · '+portDisplay(v.port)),note(portDisplay(v.origin)+' → '+portDisplay(v.port)+' · '+v.count+' × '+v.equipment+' · '+v.recipient),note(existing?t('Teklif kaydedildi','Quote saved'):r.status==='sent'?t('Gönderildi olarak işaretlendi','Marked sent'):r.status==='cancelled'?t('İptal edildi','Cancelled'):t('Taslak hazır · gönderim teyidi yok','Draft ready · not confirmed sent')));
 const text=ta(v.body,9);text.readOnly=true;box.append(field(t('Konu','Subject'),Object.assign(inp(v.subject),{readOnly:true})),field(t('E-posta','Email'),text));
 const web=E('a',t('Outlook Web’de hazır e-posta','Compose in Outlook Web'),'btn primary');const url=outlookUrl(v);web.href=url;web.target='_blank';web.rel='noopener noreferrer';
 const local=E('a',t('Posta uygulamasında aç','Open mail app'),'btn');local.href=window.BKOperations.mailto(v.recipient,v.subject,v.body);
 const copy=B(t('E-postayı kopyala','Copy email'),async()=>{try{await navigator.clipboard.writeText('To: '+v.recipient+'\nSubject: '+v.subject+'\n\n'+v.body);msg.textContent=t('Kopyalandı.','Copied.')}catch{text.focus();text.select();msg.textContent=t('Metni elle kopyalayın.','Copy the selected text.')}});
 showSentCc(box,v);
 lifecycle(box,r,token);
 if(v.bkTrashedAt){setBody(bar(t('Çöp kutusu','Trash'),[B(t('Geri','Back'),()=>history('trash'))]),box);return}
 const cc=!existing&&r.status==='prepared'&&window.BKOutlook&&!window.BKOutlook.attemptInfo(r)?bekirCcOption(actions):null;
 if(opts&&cc)cc.fill(opts);
 if(!existing&&r.status==='prepared'&&window.BKOutlook){if(window.BKOutlook.attemptInfo(r)){actions.append(note(t('Önceki gönderim teyit bekliyor. Gönderilen Öğeler’i kontrol edin.','Previous send needs verification. Check Sent Items.')),B(t('Gönderim işaretini kaldır','Clear send marker'),()=>clearAttempt(id,token,msg,()=>detail(id))))}else actions.append(sendButton(t('Panelden gönder','Send from panel'),async()=>{if(!alive(token)||busy)return;const options=cc?.(v.recipient);if(!options)return;busy=true;try{await window.BKOutlook.sendRequest(id,v,options);if(alive(token)){busy=false;toast(t('SMTP sunucusu gönderimi kabul etti.','SMTP server accepted the send.'));void detail(id)}}catch(e){if(alive(token)){msg.textContent=s(e.message);msg.setAttribute('role','alert');msg.scrollIntoView({block:'nearest'});if(e.definite===false){actions.querySelector('.bk-rfq-send')?.remove();actions.querySelector('.bk-delivery')?.remove();other.parentNode.remove()}busy=false}}finally{if(alive(token))busy=false}},true))}
 if(cc)actions.append(deliveryTools(cc,()=>[v.recipient],()=>v,token,actions.querySelector('.bk-rfq-send')));
 window.BKOutlook?.bindDraft(web,cc,v.recipient);window.BKOutlook?.bindDraft(local,cc,v.recipient);
 const other=window.BKOutlook.alternatives();
 if(r.status!=='cancelled'&&!window.BKOutlook?.attemptInfo(r)){web.classList.remove('primary');if(url.length<=7000)other.append(web);if(!cc){if(local.href.length<=7000)other.append(local);other.append(copy)}}
 async function mark(status){if(!alive(token)||busy||!confirm(status==='sent'?t('E-postayı gerçekten gönderdiniz mi?','Did you actually send the email?'):t('Talebi iptal etmek istiyor musunuz?','Cancel this request?')))return;busy=true;try{const out=await api(requestPath+'?id=eq.'+id+'&status=eq.'+r.status+'&updated_at=eq.'+encodeURIComponent(r.updated_at)+'&select=*',{method:'PATCH',headers:{Prefer:'return=representation'},body:{status}});if(!out?.length)throw Error('Durum değişti; tekrar açın.');if(alive(token)){busy=false;if(status==='cancelled')void history();else void detail(id)}}catch(e){if(alive(token))msg.textContent=s(e.message)}finally{if(alive(token))busy=false}}
 if(!existing&&r.status!=='cancelled'){if(r.status==='prepared')other.append(B(t('Gönderildi olarak işaretle','Mark as sent'),()=>void mark('sent')));if(!window.BKOutlook?.attemptInfo(r))actions.append(B(t('Gelen teklifi işle','Import received quotation'),()=>reply(r),r.status==='sent'),B(t('Talebi iptal et','Cancel request'),()=>void mark('cancelled')))}
 if(existing)actions.append(B(t('Navlun tablosundaki teklif','Quotation in table'),()=>{if(!alive(token))return;close();window.BKEnhance?.goRecord('quotes',existing.id)},true));
 if(other.childElementCount)actions.append(other.parentNode);
 setBody(head,box,actions,msg);
 }catch(e){if(alive(token))setBody(head,note(t('Talep yüklenemedi.','Could not load request.')),B(t('Tekrar dene','Retry'),()=>void detail(id)))}
}
function parseReply(text,p={}){
 const result={},warnings=[],blockers=[],lines=s(text).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const tr=(a,b)=>t(a,b), add=(arr,msg)=>{if(!arr.includes(msg))arr.push(msg)};
 if(s(text).length>30000)return {values:result,warnings,blockers:[tr('Metin çok uzun. Yalnız ilgili teklif satırlarını yapıştırın.','Text is too long. Paste only the relevant quote lines.')]};
 const take=(field,re,format=x=>x)=>{const values=lines.map(l=>l.match(re)?.[1]?.trim()).filter(Boolean).map(format),unique=[...new Set(values)];if(unique.length===1)result[field]=unique[0];else if(unique.length>1)add(warnings,field+' · '+tr('birden fazla değer','multiple values'))};
 take('line',/^(?:hat|shipping line|carrier|line)\s*[:=–-]\s*(.+)$/i);
 take('tt',/^(?:tt|transit time|transit süre(?:si)?)\s*[:=–-]\s*(.+)$/i);
 take('ft',/^(?:ft|free time|serbest süre)\s*[:=–-]\s*(.+)$/i);
 const ftLines=lines.map(l=>norm(l).match(/^(?:free\s*time|ft|serbest sure)\s*:?\s*(\d{1,3})\s*(?:gun|days?)?$|^(\d{1,3})\s*(?:gun|days?)\s+(?:free\s*time|ft|serbest sure)$/)).filter(Boolean).map(m=>Number(m[1]||m[2])).filter(n=>n>0);
 const ftSet=[...new Set(ftLines)];if(ftSet.length===1&&!result.ft)result.ft=String(ftSet[0])+' '+tr('gün','days');else if(ftSet.length>1){delete result.ft;add(warnings,'FT · '+tr('birden fazla değer','multiple values'))}
 take('cutoff',/^(?:cut[ -]?off)\s*[:=–-]\s*(\d{4}-\d{2}-\d{2})$/i);
 take('freeUntil',/^(?:rds|ardiyesiz tarih|free until)\s*[:=–-]\s*(\d{4}-\d{2}-\d{2})$/i);
 take('validUntil',/^(?:valid until|geçerlilik|validity)\s*[:=–-]\s*(\d{4}-\d{2}-\d{2})$/i);
 const equipmentTokens=l=>[...norm(l).matchAll(/\b(20|40|45)\s*(?:['’′"]\s*)?(?:[- ]\s*)?(dc|dv|gp|hc|hq|rf|reefer)\b/g)].map(m=>m[1]+' '+({dv:'DC',gp:'DC',hq:'HC',reefer:'RF'}[m[2]]||m[2].toUpperCase()));
 const expected=equipmentTokens(p.equipment||'')[0], observed=[...new Set(lines.flatMap(equipmentTokens))];
 if(expected&&observed.some(x=>x!==expected))add(blockers,tr('Ekipman uyuşmuyor: talep ','Equipment mismatch: request ')+expected+' · '+tr('metin ','reply ')+observed.join(', ')+'. '+tr('Bu teklifi doğru talepte işleyin.','Import this quote in the matching request.'));
 const checkRoute=(label,re,expected)=>{if(!s(expected))return;const values=lines.map(l=>l.match(re)?.[1]?.trim()).filter(Boolean);if(values.some(v=>key(v)!==key(expected)))add(blockers,label+': '+s(expected)+' ≠ '+[...new Set(values)].join(', '))};
 checkRoute(tr('Varış limanı uyuşmuyor','Destination port mismatch'),/^(?:pod|port of discharge|destination port|varış limanı|tahliye limanı)\s*[:=–-]\s*(.+)$/i,p.port);
 checkRoute(tr('Varış ülkesi uyuşmuyor','Destination country mismatch'),/^(?:destination country|varış ülkesi)\s*[:=–-]\s*(.+)$/i,p.country);
 checkRoute(tr('Yükleme adresi uyuşmuyor','Pickup location mismatch'),/^(?:pickup(?: location)?|pick-up(?: location)?|alım yeri|yükleme adresi)\s*[:=–-]\s*(.+)$/i,p.origin);
 const explicitRoute=lines.map(l=>l.match(/^(?:route|güzergâh|güzergah)\s*[:=–-]\s*(.+?)\s*(?:→|->)\s*(.+)$/i)).filter(Boolean);
 if(explicitRoute.some(m=>(s(p.origin)&&key(m[1])!==key(p.origin))||(s(p.port)&&key(m[2])!==key(p.port))))add(blockers,tr('Güzergâh uyuşmuyor: ','Route mismatch: ')+s(p.origin)+' → '+s(p.port));
 const countTokens=lines.flatMap(l=>[...norm(l).matchAll(/\b(\d{1,3})\s*[x×]\s*(?:20|40|45)\s*(?:['’′"]\s*)?(?:dc|dv|gp|hc|hq|rf|reefer)\b/g)].map(m=>Number(m[1])));
 if(p.count&&countTokens.some(n=>n!==Number(p.count)))add(blockers,tr('Konteyner adedi uyuşmuyor: talep ','Container count mismatch: request ')+p.count+' · '+[...new Set(countTokens)].join(', '));
 const priceLine=/^(?:(?:navlun|freight(?: rate)?|fiyat|price|rate|total|toplam)\s*[:=–-]\s*)?(?:USD\s*\d|US\$\s*\d|\d[\d., ]*\s*(?:USD\b|US\$))/i;
 const candidates=lines.filter(l=>priceLine.test(l));
 if(lines.some(l=>/^(?:(?:navlun|freight(?: rate)?|fiyat|price|rate|total|toplam)\s*[:=–-]\s*)?(?:EUR\s*\d|GBP\s*\d|TRY\s*\d|\d[\d., ]*\s*(?:EUR\b|GBP\b|TRY\b|TL\b|€|£))/i.test(l)))add(blockers,tr('USD dışında fiyat bulundu. USD teklifini ayrıca doğrulayın.','Non-USD price found. Verify a separate USD quote.'));
 if(candidates.length===1){
  const l=candidates[0],matches=[...l.matchAll(/(?:\bUSD\s*|US\$\s*)(\d[\d., ]*)|(\d[\d., ]*)\s*(?:USD\b|US\$)/gi)];
  const raw=matches.length===1?s(matches[0][1]||matches[0][2]):'';
  if(/^\d+(?:[.,]\d{1,2})?$/.test(raw)){const n=Number(raw.replace(',','.'));if(Number.isFinite(n)&&n>0)result.price=String(n)}else add(warnings,tr('Fiyat yazımı belirsiz; elle kontrol edin.','Ambiguous price format; check manually.'));
  const unit=/\b(?:per container|per cntr|per ctr|konteyner basina|birim)\b|\/\s*(?:container|cntr|ctr|(?:20|40|45)\s*(?:['’′"]\s*)?(?:hc|hq|dc|dv|gp|rf|reefer)\b)/i.test(norm(l));
  const total=/\b(?:total|toplam|all containers)\b/i.test(l);
  if(unit!==total)result.basis=unit?'unit':'total';
  else add(warnings,tr('Fiyat kapsamı belirsiz; konteyner başına veya toplam seçin.','Price basis unclear; select per container or total.'));
 }else if(candidates.length>1)add(warnings,tr('Birden fazla fiyat satırı var; fiyatı elle seçin.','Multiple price lines; choose manually.'));
 const chargeLines=lines.filter(l=>/^(?:door\s*[- ]?(?:to|-)\s*[- ]?port|port\s*[- ]?(?:to|-)\s*[- ]?port|all[\s-]*in|vgm\b|masraflar\b|charges\b|included\b|dahil\b|excluded\b|haric\b)/i.test(norm(l)));
 if(chargeLines.length)result.notes=chargeLines.join('\n').slice(0,2000);
 return {values:result,warnings,blockers}
}
function quotePayload(r,v){
 const p=r.payload,amount=Number(v.price),count=Number(p.count);
 if(!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(count)||count<1||!['unit','total'].includes(v.basis))throw Error('USD fiyat ve fiyat kapsamı gerekli.');
 const total=Math.round((v.basis==='unit'?amount*count:amount)*100)/100;
 if(!Number.isFinite(total)||total<=0)throw Error('Toplam tutar geçersiz.');
 return {id:r.id,requestId:r.id,company:p.company,country:p.country,port:p.port,origin:p.origin,size:p.equipment,containerCount:count,line:s(v.line),price:total,currency:'USD',priceBasis:'total',quotedPrice:amount,quotedBasis:v.basis,tt:s(v.tt),ft:s(v.ft),cutoff:v.cutoff||'',freeUntil:v.freeUntil||'',date:v.date,validUntil:v.validUntil||'',chargeNotes:s(v.notes)}
}
function reply(r,fromIncoming=false,incomingOffset=0){
 if(!alive()||busy||fromIncoming&&!completeInboundRequest(r))return;const token=++generation,p=r.payload,raw=ta('',6),price=inp('','number'),basis=sel([blank(),['unit',t('Konteyner başına USD','USD per container')],['total',t('Tüm sevkiyat toplamı USD','Total shipment USD')]],''),line=inp(),tt=inp(),ft=inp(),cutoff=inp('','date'),freeUntil=inp('','date'),date=inp(localDate(),'date'),validUntil=inp('','date'),notes=ta('',2),info=note('');
 raw.placeholder=t('Forwarder cevabını buraya yapıştırın. Örn. Navlun: 2400 USD / container\nHat: MSC\nTT: 35 gün\nFT: 14 gün','Paste the reply here. E.g. Freight: 2400 USD / container\nLine: MSC\nTT: 35 days\nFT: 14 days');price.min='0.01';price.step='0.01';notes.maxLength=2000;
 const checks=E('input');checks.type='checkbox';checks.checked=false;
 const total=note('');
 const controls={price,basis,line,tt,ft,cutoff,freeUntil,validUntil,notes};
 const sourceCheck=()=>parseReply(raw.value,p);
 const clearExtracted=()=>{for(const x of Object.values(controls))x.value='';checks.checked=false;};
 const read=()=>({price:price.value,basis:basis.value,line:line.value,tt:tt.value,ft:ft.value,cutoff:cutoff.value,freeUntil:freeUntil.value,date:date.value,validUntil:validUntil.value,notes:notes.value});
 function updateTotal(){checks.checked=false;const blocked=sourceCheck().blockers;if(blocked.length){total.textContent=blocked.join(' · ');return}try{const q=quotePayload(r,read());total.textContent=t('Tabloya yazılacak toplam: ','Total saved in table: ')+money(q.price)+' USD · '+p.count+' × '+p.equipment}catch{total.textContent=t('Fiyatı ve kapsamını seçin.','Enter price and its basis.')}}
 const extract=B(t('Cevaptan alanları doldur','Extract fields from reply'),()=>{const parsed=sourceCheck();clearExtracted();for(const [k,v] of Object.entries(parsed.values))if(controls[k])controls[k].value=v;info.textContent=(Object.keys(parsed.values).length?t('Bulunan alanları doğrulayın. ','Verify extracted fields. '):t('Kesin alan bulunamadı; ilgili değerleri elle girin. ','No definite fields found; enter values manually. '))+[...parsed.blockers,...parsed.warnings].join(' · ');updateTotal()});
 const grid=E('div',undefined,'bk-feedback-grid');for(const [label,x] of [[t('USD fiyat','USD price'),price],[t('Fiyat kapsamı','Price basis'),basis],[t('Hat','Shipping line'),line],['TT',tt],['FT',ft],['Cut-off',cutoff],['RDS / Ardiyesiz',freeUntil],[t('Teklif tarihi','Quote date'),date],[t('Geçerlilik tarihi','Valid until'),validUntil]]){grid.append(field(label,x));x.addEventListener('input',updateTotal);x.addEventListener('change',updateTotal)}
 notes.addEventListener('input',()=>{checks.checked=false});raw.addEventListener('input',()=>{clearExtracted();info.textContent=t('Metin değişti; önce alanlar temizlendi. Yeni metinden alanları doldurun veya elle girin.','Source changed; fields have been cleared. Extract or enter the new fields manually.');updateTotal()});
 const save=B(t('Onayla ve navlun tablosuna kaydet','Confirm and save to freight table'),async()=>{
  if(!alive(token)||busy||saveBusy||!checks.checked){info.textContent=t('Önce fiyat, kapsam ve diğer alanları kontrol edip onaylayın.','Review and confirm all fields first.');return}
  const mismatch=sourceCheck().blockers;if(mismatch.length){checks.checked=false;info.textContent=mismatch.join(' · ');return}
  let q;try{q=quotePayload(r,read());if(!/^\d{4}-\d{2}-\d{2}$/.test(q.date))throw Error('Teklif tarihi gerekli.');window.BK.normalizeRecord('quotes',q,new FormData())}catch(e){info.textContent=s(e.message);return}
  busy=true;saveBusy=true;save.disabled=true;
  try{const old=await api('panel_records?kind=eq.quotes&record_id=eq.'+r.id+'&select=record_id');if(!alive(token))return;if(old?.length)throw Error(t('Bu talep zaten tabloya aktarılmış. Teklifi mevcut kayıttan düzenleyin.','A quotation already exists for this request. Edit the existing record.'));
   await saveRecord('quotes',q,true);if(!alive(token))return;toast(t('Teklif navlun tablosuna kaydedildi.','Quotation saved to the freight table.'));busy=false;saveBusy=false;if(fromIncoming)await incoming(incomingOffset);else await detail(r.id);if(page==='quotes'&&!drawer){selectedPort=q.port;filters={};render()}
  }catch(e){if(alive(token))info.textContent=t('Kayıt tamamlanamadı: ','Could not save: ')+s(e.message).slice(0,200)}finally{saveBusy=false;if(alive(token)){busy=false;save.disabled=false}}
 },true);
 setBody(bar(t('Gelen navlun teklifini işle','Import reply'),[B(t('Geri','Back'),()=>{if(!busy){if(fromIncoming)void incoming(incomingOffset);else void detail(r.id)}})]),note(p.company+' · '+p.origin+' → '+p.port+' · '+p.count+' × '+p.equipment),field(t('Gelen e-posta metni (isteğe bağlı)','Received email text (optional)'),raw),extract,grid,field(t('Masraflar / geçerlilik notu','Charges / validity notes'),notes),total,field(t('USD fiyatını, fiyat kapsamını ve alanları teyit ettim.','I verified the USD price, basis and fields.'),checks),info,save,note(t('Belirgin teklif alanları alınır; uyuşmayan ekipman veya güzergâh kayıt işlemini engeller. Ham e-posta kaydedilmez. Bir talebe bir teklif aktarılır; alternatif teklifler normal Yeni teklif ile eklenebilir.','Recognizable quote fields are extracted; mismatched equipment or route blocks saving. Raw email is not stored. One quotation per request; add alternatives via New quotation.')));updateTotal()
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-rfq-open]');if(!b)return;e.preventDefault();e.stopPropagation();start(b.dataset.rfqOpen==='history'?'history':'new')},true);
window.BKFreight={open:start,close:()=>close(true),emailParts,parseReply,quotePayload,outlookUrl,makeBatchRows,sameBatchRows,recipientGroups};
})();
