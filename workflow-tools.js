/* Workflow tools: reviewed freight handoff, order tasks, sale-price history and revisions. */
(function(){'use strict';
const tr=(a,b)=>panelTr(a,b),s=v=>String(v??'').trim(),n=v=>s(v)&&Number.isFinite(Number(v))?Number(v):null,norm=v=>s(v).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/\s+/g,' '),key=v=>norm(v).replace(/[^a-z0-9]/g,''),country=v=>({nigeria:'nijerya',poland:'polonya',ghana:'gana',guinea:'gine',iraq:'irak',egypt:'misir',turkey:'turkiye',bangladesh:'banglades',india:'hindistan',indonesia:'endonezya',tanzania:'tanzanya',ethiopia:'etiyopya',lebanon:'lubnan',netherlands:'hollanda',zambia:'zambiya',zimbabwe:'zimbabve'})[key(v)]||key(v);
const allowed=()=>!!session?.user?.id&&['admin','editor'].includes(memberRole)&&page!=='vault'&&drawer?.type!=='vault',uid=()=>session?.user?.id||'',arr=k=>Array.isArray(state[k])?state[k]:[];
const E=(tag,txt,cls)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el},B=(txt,fn,primary=false)=>{const b=E('button',txt,'btn'+(primary?' primary':''));b.type='button';b.addEventListener('click',fn);return b},note=txt=>E('p',txt,'bk-ops-note'),field=(txt,x)=>{const e=E('label',undefined,'bk-feedback-field');e.append(E('span',txt),x);return e},input=(v='',type='text')=>{const x=E('input');x.type=type;x.value=v;return x},select=(items,value='')=>{const x=E('select');for(const [v,t] of items){const o=E('option',t);o.value=v;x.append(o)}if(items.some(([v])=>String(v)===String(value)))x.value=value;return x},num=v=>v==null?'—':new Intl.NumberFormat('tr-TR',{maximumFractionDigits:6}).format(v),date=v=>/^\d{4}-\d{2}-\d{2}$/.test(s(v))?s(v):'',empty=()=>['',tr('Seçiniz','Select')];
let dialog=null,body=null,owner='',seq=0,busy=false;
function alive(q=seq){return !!dialog?.open&&q===seq&&owner===uid()&&allowed()}
function close(force=false){if(busy&&!force)return;seq++;busy=false;const d=dialog;dialog=null;body=null;owner='';if(d){if(d.open)d.close();d.remove()}}
function show(kind,seed={}){
 if(!allowed()||window.BKFeatureCenter?.available(kind,true)===false)return;close(true);owner=uid();const d=E('dialog',undefined,'bk-ops-dialog bk-flow-dialog'),head=E('header',undefined,'bk-feedback-head'),titles={freight:'Navlun → Booking → Lojistik',booking:tr('Booking talebi','Booking request'),tasks:tr('Sipariş zaman çizelgesi ve görevler','Order timeline and tasks'),prices:tr('Ürün fiyat grafikleri','Product price charts'),revision:tr('Evrak revizyon karşılaştırması','Document revision comparison'),performance:tr('Forwarder performansı','Forwarder performance')};
 if(document.querySelector('dialog[open]'))return;
 d.id='bkWorkflowDialog';if(kind==='prices')d.classList.add('bk-price-dialog');const closeButton=B('×',()=>close());closeButton.setAttribute('aria-label',tr('Kapat','Close'));head.append(E('h2',titles[kind]||'BİRBot'),closeButton);body=E('div',undefined,'bk-feedback-body');d.append(head,body);dialog=d;document.body.append(d);d.addEventListener('cancel',e=>{e.preventDefault();close()});d.addEventListener('close',()=>{if(dialog===d)close(true)});d.showModal();
 try{({freight:freightView,booking:bookingView,tasks:tasksView,prices:pricesView,revision:revisionView,performance:performanceView}[kind]||tasksView)(seed)}catch(e){body.replaceChildren(note(tr('İşlem açılamadı: ','Could not open: ')+s(e.message)))}
}
function go(fn){if(!alive())return;const user=uid();close();const run=()=>{if(allowed()&&uid()===user)fn()};if(drawer)void requestDrawerClose().then(ok=>{if(ok)run()});else run()}
const confirmed=d=>!d.__example&&!d.deletedAt&&(d.purpose==='order'||d.archivedAt&&d.purpose!=='proforma');
const sameRoute=(a,b)=>!!country(a.country)&&country(a.country)===country(b.country)&&!!key(a.port)&&key(a.port)===key(b.port);
const orderRef=o=>s(o.no||o.reference);
const bookingLocked=o=>!!s(o.booking)||['Yükleniyor','Yükleme yapıldı'].includes(o.loadingStatus)||!!s(o.etd)&&s(o.etd)<=localDate();
function quoteSeed(q,o={},source=null){
 const a=quoteParts(q),price=n(q.price);
 if(!s(q.company)||!s(q.country)||!s(q.port)||!a.type||!Number.isSafeInteger(a.count)||a.count<1||price===null||price<=0)throw Error('Teklifte rota, firma, fiyat, konteyner ve adet eksiksiz olmalıdır.');
 if(o.id&&!sameRoute(q,o))throw Error('Sipariş ve teklif rotası uyuşmuyor.');
 if(source&&!sameRoute(q,source))throw Error('Evrak ve teklif rotası uyuşmuyor.');
 if(o.id&&bookingLocked(o))throw Error('Booking/yükleme bulunan siparişin navlunu otomatik değiştirilemez.');
 const tt=s(q.tt).match(/^(\d+)\s*(?:gün|days?)?$/i),data={...o,quoteId:q.id,country:o.country||source?.country||q.country,port:o.port||source?.port||q.port,forwarder:q.company,line:q.line||'',price,currency:'USD',containerType:a.type,containerCount:a.count,loadingPort:q.origin||o.loadingPort||source?.loadingPort||'',cutoff:date(q.cutoff),transitDays:tt?Number(tt[1]):'',freightBasis:q.priceBasis||'legacy',sourceDocumentId:source?.id||o.sourceDocumentId||''};
 if(source){data.company=o.company||source.company;data.no=o.no||source.reference}
 return data;
}
function freightView(seed){
 const q=arr('quotes').find(q=>q.id===seed.id)||null,info=note('');if(!q){body.append(note(tr('Önce navlun tablosundan bir teklif seçin.','Choose a quotation first.')),B(tr('Navlun teklifleri','Freight quotations'),()=>go(()=>navigate('quotes'))));return}
 const a=quoteParts(q);body.append(E('h3',q.company+' · '+q.port),note([q.origin,q.country,q.port,a.count+' × '+a.type,num(n(q.price))+' USD',q.priceBasis==='total'?tr('toplam','total'):tr('eski fiyat / kapsam teyidi','legacy basis / verify')].filter(Boolean).join(' · ')));
 if(q.validUntil&&q.validUntil<localDate())body.append(note(tr('Teklifin geçerlilik tarihi geçmiş; güncel fiyatı teyit edin.','Quotation validity has expired; confirm current price.')));
 const docs=arr('documents').filter(d=>confirmed(d)&&!d.archivedAt&&sameRoute(d,q)&&s(d.reference)&&s(d.company)),orders=arr('orders').filter(o=>sameRoute(o,q));
 const options=[empty(),...orders.map(o=>['o:'+o.id,[o.company,o.no,tr('Lojistik','Logistics')].filter(Boolean).join(' · ')]),...docs.filter(d=>!d.sourceOrderId&&!orders.some(o=>o.sourceDocumentId===d.id||key(o.company)===key(d.company)&&key(o.no)===key(d.reference))).map(d=>['d:'+d.id,[d.company,d.reference,tr('Yeni lojistik kaydı','New logistics record')].join(' · ')]),['new',tr('Yeni bağımsız lojistik kaydı','New standalone logistics record')]];
 const choice=select(options,''),company=input(''),ref=input(''),extra=E('div',undefined,'bk-feedback-grid'),check=input('','checkbox');extra.append(field(tr('Firma','Company'),company),field(tr('Sipariş referansı','Order reference'),ref));extra.hidden=true;
 choice.addEventListener('change',()=>{extra.hidden=choice.value!=='new';check.checked=false});
 body.append(field(tr('İlgili sipariş','Related order'),choice),extra,field(tr('Navlun kapsamını, fiyatı ve teklif geçerliliğini kontrol ettim.','I verified freight scope, price and validity.'),check),info,B(tr('Lojistik kaydına aktar','Transfer to logistics'),()=>{
  if(!alive()||!check.checked||!choice.value){info.textContent=tr('Sipariş seçin ve teklif koşullarını onaylayın.','Select an order and confirm the terms.');return}
  try{
   const o=orders.find(x=>'o:'+x.id===choice.value),d=docs.find(x=>'d:'+x.id===choice.value),values=quoteSeed(q,o||{},d||null);
   if(choice.value==='new'){values.company=s(company.value);values.no=s(ref.value);if(!values.company||!values.no)throw Error('Firma ve referans gerekli.');if(arr('orders').some(x=>key(x.company)===key(values.company)&&key(x.no)===key(values.no)&&country(x.country)===country(values.country)))throw Error('Aynı firma ve referans için kayıt var. Mevcut siparişi seçin.')}
   if(!o&&!d&&choice.value!=='new')throw Error('Sipariş bulunamadı.');
   go(()=>{navigate('orders');if(page==='orders')window.BK.openSeeded('orders',values,o||null)})
  }catch(e){info.textContent=s(e.message)}
 },true),note(tr('Bilgiler lojistik formuna aktarılır. Kaydetmeden kayıt değişmez; rezervasyon ve yükleme otomatik onaylanmaz.','Details fill the logistics form. Nothing changes until Save; booking/loading are not automatically confirmed.')))
}
function bookingView(seed){
 const o=arr('orders').find(x=>x.id===seed.id);if(!o){body.append(note(tr('Kayıtlı lojistik siparişi seçin.','Select a saved logistics order.')));return}
 const q=arr('quotes').find(x=>x.id===o.quoteId),contacts=arr('contacts').filter(c=>key(c.company)===key(o.forwarder)).flatMap(c=>contactEmails(c.email).map(email=>({email,name:c.name})));
 const recipient=select([empty(),...contacts.map(c=>[c.email,[c.name,c.email].filter(Boolean).join(' · ')])],contacts.length===1?contacts[0].email:''),lang=select([['tr','Türkçe'],['en','English']],'tr'),subject=input(),message=E('textarea'),status=note('');message.rows=10;
 function draft(){const en=lang.value==='en';subject.value=(en?'Booking request':'Booking talebi')+' | '+[o.no,o.loadingPort&&o.port?o.loadingPort+' – '+o.port:o.port].filter(Boolean).join(' | ');message.value=[en?'Hello,':'Merhaba,',en?'Please confirm booking availability for the shipment below.':'Aşağıdaki sevkiyat için rezervasyon uygunluğunu teyit etmenizi rica ederiz.',[o.company,o.no].filter(Boolean).join(' · '),[o.loadingPort||q?.origin,o.port,o.country].filter(Boolean).join(' → '),[o.containerCount,o.containerType].filter(Boolean).join(' × '),o.line?(en?'Shipping line: ':'Hat: ')+o.line:'',o.loading?(en?'Planned loading: ':'Planlanan yükleme: ')+o.loading:'',n(o.price)!==null?(en?'Agreed freight to verify: ':'Teyit edilecek navlun: ')+num(n(o.price))+' USD'+(o.freightBasis==='total'?' (total)':''):'',en?'Please confirm booking number, equipment availability, ETD, ETA and cut-off.':'Booking numarası, ekipman uygunluğu, ETD, ETA ve cut-off bilgilerini paylaşabilir misiniz?',en?'Best regards,\nBirsen Kimya Foreign Trade Department':'İyi çalışmalar,\nBirsen Kimya Dış Ticaret Departmanı'].filter(Boolean).join('\n\n')}
 lang.onchange=draft;draft();
 const link=E('a',tr('Outlook’ta booking taslağı','Booking draft in Outlook'),'btn primary');link.target='_blank';link.rel='noopener noreferrer';
 const copyBox=E('div'),readCopies=window.BKOutlook?.copyOptions(copyBox);
 function updateLink(){link.href=recipient.value?'https://outlook.office.com/mail/deeplink/compose?to='+encodeURIComponent(recipient.value)+'&subject='+encodeURIComponent(subject.value)+'&body='+encodeURIComponent(message.value):'#';link.setAttribute('aria-disabled',String(!recipient.value))}
 link.addEventListener('click',e=>{updateLink();if(readCopies){const href=window.BKOutlook.draftUrl(link.href,readCopies(recipient.value));if(!href){e.preventDefault();return}link.href=href;setTimeout(updateLink,0)}if(!alive()||!recipient.value||link.href.length>7000){e.preventDefault();status.textContent=tr('Alıcı seçin veya metni kopyalayın.','Choose a recipient or copy the text.')}});for(const x of [recipient,lang,subject,message])x.addEventListener('change',updateLink);updateLink();
 const direct=B(tr('Panelden booking gönder','Send booking from panel'),async()=>{if(!alive()||!recipient.value)return;const opts=readCopies?.(recipient.value);if(!opts)return;direct.disabled=true;try{if(!window.BKOutlook)throw Error(tr('E-posta bağlantısı hazır değil.','Email integration is not ready.'));await window.BKOutlook.send(recipient.value,subject.value,message.value,opts);status.textContent=tr('SMTP sunucusu gönderimi kabul etti.','SMTP server accepted the send.');toast(status.textContent)}catch(e){status.textContent=e.message;if(e.definite!==false)direct.disabled=false}});
 direct.classList.add('bk-rfq-send');
 body.append(note([o.company,o.no,o.forwarder].filter(Boolean).join(' · ')),field(tr('Alıcı','Recipient'),recipient),copyBox,field(tr('Dil','Language'),lang),field(tr('Konu','Subject'),subject),field(tr('Metin','Message'),message),direct,window.BKOutlook.alternatives(link).parentNode,status,note(tr('Booking numarası ve gerçek tarihleri gelen teyitten sonra lojistik kaydına girin.','Enter the booking number and dates in the logistics record after receiving confirmation.')))
}
const stages=[
 ['quote','Teklif / proforma onayı','Quotation / proforma approval','order',0],
 ['accept','Müşteri kabulü ve ödeme koşullarını teyit et','Confirm customer acceptance and payment','loading',-10],
 ['rate','Navlun teklifini teyit et','Confirm freight quote','loading',-9],
 ['booking','Booking teyidini al','Obtain booking confirmation','loading',-7],
 ['production','Üretim ve parti bilgilerini kontrol et','Check production and batch','loading',-5],
 ['labels','Etiket ve ambalajı kontrol et','Check labels and packaging','loading',-3],
 ['quality','Reçete, analiz ve SKT teyidi','Verify formulation, analysis and expiry','loading',-2],
 ['docs','Evrak setini hazırla / kontrol et','Prepare and check documents','loading',-2],
 ['instructions','Yükleme talimatını hazırla','Prepare loading instruction','loading',-1],
 ['loading','Yükleme talimatını ve planı teyit et','Confirm loading instructions','loading',0],
 ['customs','Beyanname ve gümrük çıkışını takip et','Follow declaration and customs clearance','cutoff',-1],
 ['cutoff','Cut-off / taşıyıcı evrak teslimi teyidi','Confirm cut-off / carrier document submission','cutoff',0],
 ['bl','BL / menşe / CoA kontrolü','Review BL / origin / CoA','etd',0],
 ['departure','Fiili çıkış teyidi ve müşteri bilgilendirmesi','Confirm departure and inform customer','etd',0],
 ['dispatch','Vesaik gönderimini takip et','Follow document dispatch','etd',2],
 ['payment','Tahsilat ve bakiye teyidi','Confirm payment and outstanding balance','payment',0],
 ['arrival','Varış ve teslim takibi','Track arrival and delivery','eta',0],
 ['finish','Sipariş kapanışı ve arşiv kontrolü','Order closure and archive review','eta',3]
];
function plusDay(v,offset){if(!date(v)||!Number.isInteger(offset)||Math.abs(offset)>3650)return '';const x=new Date(v+'T12:00:00Z');if(Number.isNaN(x.valueOf())||x.toISOString().slice(0,10)!==v)return '';x.setUTCDate(x.getUTCDate()+offset);return x.toISOString().slice(0,10)}
function planDates(record,logistics={},doc={},options={}){
 const cutoff=date(options.cutoff)||date(logistics.cutoff)||date(record.cutoff),etd=date(logistics.etd)||date(record.etd),eta=date(logistics.eta)||date(record.eta),order=date(doc.orderDate)||date(record.orderDate)||date(record.date);
 const offset=Math.min(30,Math.max(0,Number.isInteger(Number(options.loadingLead))&&options.loadingLead!==''?Number(options.loadingLead):2));
 const loading=date(options.loading)||date(logistics.loading)||date(record.loading)||plusDay(cutoff,-offset);
 const payment=date(doc.paymentDue)||date(doc.dueDate)||'';
 const anchors={order,loading,cutoff,etd,eta,payment};
 const shifts=options.shifts||{};
 return {anchors,rows:stages.map(([key,tl,en,anchor,days])=>({key,title:tr(tl,en),anchor,offset:Number.isInteger(shifts[key])?Math.max(-90,Math.min(90,shifts[key])):days,due:plusDay(anchors[anchor],Number.isInteger(shifts[key])?Math.max(-90,Math.min(90,shifts[key])):days)})),warning:loading&&cutoff&&loading>cutoff?'Yükleme tarihi cut-off sonrasında. Planı yeniden kontrol edin.':loading&&etd&&loading>etd?'Yükleme tarihi ETD sonrasında. Planı yeniden kontrol edin.':''};
}
function taskRelation(kind,record,data=null){
 const docs=data?.documents||[],orders=data?.orders||[],linked=kind==='orders'?docs.find(d=>d.id===record.sourceDocumentId||d.sourceOrderId===record.id):record,logistics=kind==='documents'?(orders.find(o=>o.id===record.sourceOrderId||o.sourceDocumentId===record.id)):record;
 if(linked?.id&&kind==='orders')return {kind:'documents',id:linked.id,alternate:logistics?.id};
 if(kind==='documents')return {kind:'documents',id:record.id,alternate:logistics?.id||record.sourceOrderId};
 return {kind:'orders',id:record.id,alternate:record.sourceDocumentId||''};
}
function relatedTask(task,rel){return task.relatedKind===rel.kind&&task.relatedId===rel.id||!!rel.alternate&&task.relatedKind!==rel.kind&&task.relatedId===rel.alternate}
function taskSeed(kind,record,existing=[],assignee='',now=new Date().toISOString(),data=null,options={}){
 const label=[record.company,orderRef(record)].filter(Boolean).join(' · '),rel=taskRelation(kind,record,data),linked=rel.kind,rid=rel.id;
 const docs=data?.documents||[],orders=data?.orders||[],logistics=kind==='orders'?record:orders.find(o=>o.id===record.sourceOrderId||o.sourceDocumentId===record.id)||{},doc=kind==='documents'?record:docs.find(d=>d.id===record.sourceDocumentId||d.sourceOrderId===record.id)||{},plan=planDates(record,logistics,doc,options);
 return plan.rows.filter(x=>!existing.some(t=>relatedTask(t,rel)&&t.checklistKey===x.key)).map(x=>({id:'check-'+rid+'-'+x.key,title:(label+' · '+x.title).slice(0,180),assignee,due:x.due,priority:'normal',notes:'Planlanan tarih; ilgili taraflardan teyit alın.',done:false,createdAt:now,relatedKind:linked,relatedId:rid,checklistKey:x.key}));
}
function tasksView(seed){
 const choices=[...arr('orders').map(o=>['orders:'+o.id,[o.no,o.company,tr('Lojistik','Logistics')].filter(Boolean).join(' · ')]),...arr('documents').filter(d=>!d.deletedAt&&!d.__example&&!d.archivedAt&&!arr('orders').some(o=>o.id===d.sourceOrderId||o.sourceDocumentId===d.id)).map(o=>['documents:'+o.id,[o.reference,o.company,o.purpose==='proforma'?'Proforma':'Evrak'].filter(Boolean).join(' · ')])];
 const linkedDoc=seed.kind==='documents'?arr('documents').find(x=>x.id===seed.id):null,linkedOrder=linkedDoc?arr('orders').find(x=>x.id===linkedDoc.sourceOrderId||x.sourceDocumentId===linkedDoc.id):null,chosen=linkedOrder?'orders:'+linkedOrder.id:seed.id?seed.kind+':'+seed.id:'',sel=select([empty(),...choices],chosen),list=E('div',undefined,'bk-flow-results'),msg=note('');
 const dateControls=E('div',undefined,'bk-timeline-controls'),cutoff=input('','date'),loading=input('','date'),lead=input('2','number'),who=input(session.user.email||'');lead.min='0';lead.max='30';lead.step='1';who.maxLength=200;const shiftOverrides={};let lastId='',previewPlan=null,plannedTasks=[],scope=null;
 dateControls.append(field('Cut-off (plan)',cutoff),field('Yükleme tarihi (isteğe bağlı)',loading),field('Cut-off öncesi yükleme (gün)',lead),field('Görev sorumlusu (e-posta)',who));
 body.append(note('Siparişten teslimata kadar görevler. Varsayılan yükleme: cut-off tarihinden 2 takvim günü önce. Üretim, etiket, kalite ve evrak süreleri öneridir; tatil ve iş günü hesaplaması yapılmaz. Kayıtlı görevlerin tarihleri otomatik değiştirilmez.'),field(tr('Sipariş / teklif','Order / quotation'),sel),dateControls,list,msg);
 function picked(){const [kind,id]=sel.value.split(':');return {kind,record:arr(kind).find(x=>x.id===id)}}
 function draw(){list.replaceChildren();const {kind,record}=picked();scope=null;plannedTasks=[];if(!record){list.append(note(tr('Sipariş seçin.','Choose an order.')));return}
  const all=arr('dashboard_tasks'),data={documents:arr('documents'),orders:arr('orders')},rel=taskRelation(kind,record,data),old=all.filter(t=>!t.archivedAt&&relatedTask(t,rel)),logistics=kind==='orders'?record:data.orders.find(o=>o.id===record.sourceOrderId||o.sourceDocumentId===record.id)||{},doc=kind==='documents'?record:data.documents.find(d=>d.id===record.sourceDocumentId||d.sourceOrderId===record.id)||{};
  if(lastId!==record.id){lastId=record.id;cutoff.value=date(logistics.cutoff)||date(record.cutoff);loading.value=date(logistics.loading)||date(record.loading);lead.value='2';for(const k of Object.keys(shiftOverrides))delete shiftOverrides[k]}
  const opts={cutoff:cutoff.value,loading:loading.value,loadingLead:lead.value,shifts:shiftOverrides};previewPlan=planDates(record,logistics,doc,opts);
  if(previewPlan.warning)list.append(E('p',previewPlan.warning,'bk-timeline-warning'));else if(!previewPlan.anchors.loading)list.append(note('Cut-off veya yükleme tarihi girilene kadar ilgili görevler tarihsiz kalır.'));
  const milestones=E('div',undefined,'bk-timeline-milestones');for(const [k,t] of [['order','Teklif / sipariş'],['loading','Yükleme'],['cutoff','Cut-off'],['etd','ETD'],['eta','ETA']]){const b=E('div');b.append(E('small',t),E('b',previewPlan.anchors[k]||'Teyit bekliyor'));milestones.append(b)}list.append(milestones,E('h3',old.filter(x=>x.done).length+'/'+old.length+' kayıtlı görev tamamlandı'));
  const upcoming=previewPlan.rows.map((x,i)=>({...x,index:i,existing:old.find(t=>t.checklistKey===x.key)})).sort((a,b)=>(a.existing?.due||a.due||'9999').localeCompare(b.existing?.due||b.due||'9999')||a.index-b.index);
  for(const x of upcoming){const t=x.existing,row=E('div',undefined,'bk-timeline-row'),textBox=E('div'),title=E('b',x.title),dateLabel=t?.due||x.due||'Tarih bekleniyor';textBox.append(title,E('small',dateLabel+(t?' · '+(t.assignee||'Atanmamış'):' · Önerilen tarih')));row.append(textBox);
    if(t){const cb=input('','checkbox');cb.checked=!!t.done;cb.setAttribute('aria-label',x.title+' tamamlandı');cb.onchange=async()=>{if(!alive()||busy||saveBusy){cb.checked=!cb.checked;return}busy=true;saveBusy=true;try{await saveRecord('dashboard_tasks',{...t,done:cb.checked,completedAt:cb.checked?new Date().toISOString():''},false,revisionMap.get(rk('dashboard_tasks',t.id)));if(alive())draw()}catch(e){cb.checked=!cb.checked;msg.textContent=s(e.message)}finally{busy=false;saveBusy=false}};row.append(E('span',t.done?'Tamamlandı':t.due&&t.due<localDate()?'Gecikti':'Açık','bk-ops-note'),cb)}
    else{const offset=input(String(x.offset),'number');offset.min='-90';offset.max='90';offset.step='1';offset.setAttribute('aria-label',x.title+' gün farkı');offset.title='Bağlı tarihe göre gün farkı';offset.onchange=()=>{const n=Number(offset.value);if(Number.isInteger(n)&&n>=-90&&n<=90)shiftOverrides[x.key]=n;draw()};row.append(field('Gün farkı · '+({loading:'Yükleme',cutoff:'Cut-off',etd:'ETD',eta:'ETA',order:'Sipariş',payment:'Ödeme'})[x.anchor],offset))}
    list.append(row);
  }
  // Preserve older/custom checklist tasks, including completed historical entries.
  for(const t of old.filter(t=>!stages.some(x=>x[0]===t.checklistKey))){const row=E('div',undefined,'bk-timeline-row');row.append(E('span',t.title),E('span',(t.due||'Tarih yok')+' · '+(t.done?'Tamamlandı':'Açık')));list.append(row)}
  plannedTasks=taskSeed(kind,record,all,who.value.trim(),new Date().toISOString(),data,opts);scope={kind,record,old,plan:previewPlan};
  if(plannedTasks.length)list.append(B(plannedTasks.length+' planlanan görevi oluştur',savePlan,true));
  const blanks=old.filter(t=>!t.done&&!t.due&&previewPlan.rows.some(x=>x.key===t.checklistKey&&x.due));
  if(blanks.length)list.append(B('Mevcut tarihsiz görevlere önerilen tarihleri ekle ('+blanks.length+')',async()=>{if(!alive()||busy||saveBusy||previewPlan.warning)return;if(!confirm('Sadece açık ve tarihi boş olan '+blanks.length+' görev güncellensin mi?'))return;busy=true;saveBusy=true;let done=0;try{for(const t of blanks){const x=previewPlan.rows.find(x=>x.key===t.checklistKey);await saveRecord('dashboard_tasks',{...t,due:x.due},false,revisionMap.get(rk('dashboard_tasks',t.id)));done++}}catch(e){msg.textContent=s(e.message)}finally{busy=false;saveBusy=false;if(alive()){draw();msg.textContent=done+'/'+blanks.length+' görev güncellendi.'}}}));
  list.append(note('Oluşturulan görevler Genel Bakış → Görevler ve takvimde görünür. Teyit edilmemiş tarihler görev önerisidir; lojistik tarihleri kendiliğinden değişmez.'));
 }
 async function savePlan(){if(!alive()||busy||saveBusy||!scope||previewPlan.warning)return;if(!plannedTasks.length)return;if(!confirm(plannedTasks.length+' görev, gösterilen tarihler ve sorumlu ile oluşturulsun mu?'))return;const jobs=plannedTasks.map(x=>({...x,assignee:who.value.trim()})),token=seq;busy=true;saveBusy=true;try{const rows=await api('panel_records?select=kind,record_id,payload,revision',{method:'POST',headers:{Prefer:'return=representation'},body:jobs.map(x=>({kind:'dashboard_tasks',record_id:x.id,payload:x}))});if(!alive(token))return;if(rows?.length!==jobs.length)throw Error('Görevler teyit edilemedi.');for(const r of rows){revisionMap.set(rk('dashboard_tasks',r.record_id),r.revision);state.dashboard_tasks=state.dashboard_tasks.filter(t=>t.id!==r.record_id).concat(r.payload)}draw();if(page==='home'&&!drawer)render();msg.textContent='Görevler ve tarihleri kaydedildi.'}catch(e){if(alive(token))msg.textContent=s(e.message)+' · Gerekirse paneli yenileyin.'}finally{busy=false;saveBusy=false}}
 sel.onchange=draw;for(const el of [cutoff,loading,lead,who])el.onchange=draw;draw();
}
function productKey(x){return s(x.productId)?'id:'+s(x.productId):'name:'+key(x.name)}
function historyRows(docs,products=[]){
 const aliases=new Map(),catalog=new Map(products.map(p=>[s(p.id),p]));
 for(const p of products){for(const name of [p.name,p.code,...(Array.isArray(p.aliases)?p.aliases:[])]){const k=key(name);if(!k)continue;if(!aliases.has(k))aliases.set(k,new Set());aliases.get(k).add(s(p.id))}}
 const out=[];for(const d of docs.filter(confirmed)){
  const source=d.commercialPriceSource?.type==='Proforma Invoice 100%'&&Array.isArray(d.commercialPriceSource.items)?d.commercialPriceSource:null;
  if(/^(denem|test|example|demo)(?:[-\s_]|$)/i.test(s(d.reference))||!source&&(!!d.commercialPriceReview||key(d.company)==='bsfnutritionslimited'&&country(d.country)==='nijerya'))continue;
  const base=source||d,dt=date(base.date)||date(base.invoiceDate)||date(base.orderDate)||date(d.orderDate);if(!dt)continue;
  for(const x of Array.isArray(base.items)?base.items:[]){const price=n(x.price),qty=n(x.qty);if(price===null||price<0||qty===null||qty<=0||!s(x.name))continue;const candidates=aliases.get(key(x.name)),pid=s(x.productId)||(candidates?.size===1?[...candidates][0]:'');const pkey=pid?'id:'+pid:productKey(x),company=s(base.company||d.company),land=s(base.country||d.country),currency=s(base.currency||d.currency).toUpperCase(),incoterm=s(base.incoterm||d.incoterm).toUpperCase(),priceBasis=n(base.freightRevenue)>0?'separate-freight':'line-price';
   out.push({docId:d.id,ref:s(base.reference||d.reference),orderNo:s(base.orderNo||d.archiveOrderNo),date:dt,priceDate:dt,orderDate:date(d.orderDate),name:s(x.name),catalogName:s(catalog.get(pid)?.name||x.name),product:pkey,company,country:land,currency,incoterm,price,qty,priceBasis,cost:n(x.cost),costDate:s(x.costDate),costType:s(x.costType),costSource:s(x.costSource),sourceType:s(source?.type)||tr('Kesin sipariş','Confirmed order'),driveId:s(source?.driveId),sourceNote:s(source?.note),scope:[pkey,country(land),key(company),currency,incoterm,priceBasis].join('|')})
  }
 }return out.sort((a,b)=>a.date.localeCompare(b.date)||a.ref.localeCompare(b.ref,'tr'))
}
function datedPriceRows(rows,basis='price'){return rows.filter(r=>basis!=='order'||r.orderDate).map(r=>({...r,date:basis==='order'?r.orderDate:r.priceDate||r.date})).sort((a,b)=>a.date.localeCompare(b.date)||a.ref.localeCompare(b.ref,'tr',{numeric:true}))}
function priceChanges(rows){
 const groups=new Map();for(const r of rows){let g=groups.get(r.scope);if(!g){g=new Map();groups.set(r.scope,g)}const day=g.get(r.date)||{values:new Set(),refs:new Set()};day.values.add(r.price);if(r.ref)day.refs.add(r.ref);g.set(r.date,day)}
 const comparison=new Map();for(const [scope,days] of groups){let prev=null;for(const [date,day] of [...days].sort((a,b)=>a[0].localeCompare(b[0]))){comparison.set(JSON.stringify([scope,date]),{day,prev});prev={...day,date}}}
 return rows.map(r=>{const {day,prev}=comparison.get(JSON.stringify([r.scope,r.date])),complete=!!r.company&&!!r.country&&!!r.currency&&!!r.incoterm,ambiguous=day.values.size!==1||!!prev&&prev.values.size!==1,previous=complete&&!ambiguous&&prev?[...prev.values][0]:null;return {...r,previous,previousDate:previous!==null?prev.date:'',previousRef:previous!==null?[...prev.refs].join(', '):'',delta:previous!==null?r.price-previous:null,pct:previous!==null&&previous>0?(r.price-previous)/previous*100:null,ambiguous}})
}

const priceFmt=v=>v==null||!Number.isFinite(v)?'—':new Intl.NumberFormat(window.BKI18n?.locale?.()||'tr-TR',{minimumFractionDigits:2,maximumFractionDigits:6}).format(v);
const signed=(v,suffix='')=>v==null||!Number.isFinite(v)?'—':(v>0?'+':'')+priceFmt(v)+suffix;
function elapsed(a,b){if(!a||!b)return null;const x=Date.parse(a+'T00:00:00Z'),y=Date.parse(b+'T00:00:00Z');return Number.isFinite(x)&&Number.isFinite(y)&&y>=x?Math.round((y-x)/86400000):null}
function elapsedText(a,b){const d=elapsed(a,b);if(d===null)return '—';if(d<30)return d+' '+tr('gün','days');return priceFmt(Math.round(d/30.4375*10)/10)+' '+tr('ay (yaklaşık)','months (approx.)')+' · '+d+' '+tr('gün','days')}
function periodPoints(rows,mode){
 const sorted=[...rows].sort((a,b)=>a.date.localeCompare(b.date)||a.ref.localeCompare(b.ref,'tr',{numeric:true}));
 if(mode==='order')return sorted.map(r=>({...r,label:r.orderNo?'#'+r.orderNo:r.ref||r.date,detail:r.date,count:1}));
 const map=new Map();for(const r of sorted){const k=mode==='year'?r.date.slice(0,4):mode==='month'?r.date.slice(0,7):r.date;const list=map.get(k)||[];list.push(r);map.set(k,list)}
 let prev=null;return [...map].map(([k,list])=>{
  const qty=list.reduce((a,r)=>a+r.qty,0),price=list.reduce((a,r)=>a+r.price*r.qty,0)/qty,known=list.every(r=>r.cost!==null&&Number.isFinite(r.cost)&&r.cost>=0),cost=known?list.reduce((a,r)=>a+r.cost*r.qty,0)/qty:null;
  const first=list[0],last=list.at(-1),label=mode==='month'?new Intl.DateTimeFormat(window.BKI18n?.locale?.()||'tr-TR',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(k+'-01T00:00:00Z')):k;
  const row={...first,price,cost,qty,date:last.date,periodStart:first.date,periodEnd:last.date,label,detail:mode==='date'?k:first.date+' – '+last.date,ref:list.map(r=>r.ref).filter(Boolean).join(', '),count:new Set(list.map(r=>r.docId)).size,previous:prev&&first.company&&first.country&&first.currency&&first.incoterm?prev.price:null,previousDate:prev&&first.company&&first.country&&first.currency&&first.incoterm?prev.date:'',previousRef:prev&&first.company&&first.country&&first.currency&&first.incoterm?prev.label:'',delta:prev&&first.company&&first.country&&first.currency&&first.incoterm?price-prev.price:null,pct:prev&&prev.price>0&&first.company&&first.country&&first.currency&&first.incoterm?(price-prev.price)/prev.price*100:null,ambiguous:false};prev=row;return row;
 })
}
let priceVisualSeq=0;
function priceHistoryChart(data,mode,year,unit='kg',basis='price',zoom='fit',height=280){
 const factor=unit==='ton'?1000:1,shown=v=>priceFmt(v===null?null:v*factor),diffShown=v=>signed(v===null?null:v*factor);
 const wrap=E('section',undefined,'bk-price-charts');
 const groups=new Map();for(const r of data){if(!groups.has(r.scope))groups.set(r.scope,[]);groups.get(r.scope).push(r)}
 for(const rows of groups.values()){
  const all=periodPoints(rows,mode),points=all.filter(r=>!year||r.date.startsWith(year+'-')),first=points[0],last=points.at(-1);if(!first)continue;
  const card=E('section',undefined,'card bk-price-chart-card'),head=E('div',undefined,'bk-price-chart-title');
  const name=E('div');name.append(E('h3',first.catalogName||first.name),E('p',[first.country,first.company,first.currency+'/'+unit,first.incoterm,first.priceBasis==='separate-freight'?tr('Navlun ayrı','Separate freight'):''].filter(Boolean).join(' · '),'bk-price-muted'));head.append(name);card.append(head);
  const summary=E('div',undefined,'bk-price-summary');
  const metric=(label,value,detail,cls='')=>{const box=E('div',undefined,'bk-price-metric '+cls);box.append(E('small',label),E('strong',value),E('span',detail,'bk-price-muted'));summary.append(box)};
  const canCompare=points.length>1&&!first.ambiguous&&!last.ambiguous&&first.company&&first.country&&first.currency&&first.incoterm&&first.date<last.date;
  metric(tr('İlk fiyat','First price'),shown(first.price),first.date);
  metric(tr('Son fiyat','Latest price'),shown(last.price),last.date);
  metric(tr('Dönem değişimi','Period change'),canCompare&&first.price>0?signed((last.price-first.price)/first.price*100,'%'):'—',canCompare?diffShown(last.price-first.price)+' '+first.currency+'/'+unit:tr('Karşılaştırma için yeterli veri yok','Insufficient comparable data'),canCompare?(last.price>=first.price?'up':'down'):'');
  metric(tr('Geçen süre','Elapsed time'),elapsedText(first.periodStart||first.date,last.date),new Set(rows.filter(r=>!year||r.date.startsWith(year+'-')).map(r=>r.docId)).size+' '+tr('sipariş','orders'));card.append(summary);
  const pane=E('div',undefined,'bk-price-scroll'),stage=E('div',undefined,'bk-price-stage'),tip=E('div',undefined,'bk-price-tooltip');tip.hidden=true;tip.setAttribute('role','status');
  const available=Math.max(420,(dialog?.clientWidth||900)-72),W=Math.max(available,zoom==='fit'?0:points.length*(zoom==='wide'?112:76)+110),H=Number(height)||280,L=78,R=30,T=25,Bot=54;
  const vals=points.flatMap(r=>[r.price,...(r.cost!==null&&Number.isFinite(r.cost)&&r.cost>=0?[r.cost]:[])]),lo=Math.min(...vals),hi=Math.max(...vals),pad=Math.max((hi-lo)*.16,hi*.05,.001),min=mode==='date'?Math.max(0,lo-pad):0,max=hi+pad;
  const firstTime=Date.parse(first.date),lastTime=Date.parse(last.date),plotW=W-L-R-30,slot=plotW/Math.max(points.length-1,1);
  const x=i=>L+15+(points.length===1?plotW/2:mode==='date'&&lastTime>firstTime?plotW*(Date.parse(points[i].date)-firstTime)/(lastTime-firstTime):slot*i),y=v=>H-Bot-(H-T-Bot)*(v-min)/(max-min||1);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('aria-label',tr('Etkileşimli fiyat grafiği, '+first.catalogName,'Interactive price chart, '+first.catalogName));svg.setAttribute('role','group');svg.style.minWidth=W+'px';svg.style.width=W+'px';svg.style.height=H+'px';stage.style.width=W+'px';
  const el=(tag,attrs,txt)=>{const a=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,String(v));if(txt!==undefined)a.textContent=txt;svg.append(a);return a};
  const color='#5470c6',costColor='#16a085',axis=H-Bot;
  const gid='bkPriceGradient'+(++priceVisualSeq),defs=el('defs',{}),gradient=document.createElementNS('http://www.w3.org/2000/svg','linearGradient');gradient.setAttribute('id',gid);gradient.setAttribute('x1','0');gradient.setAttribute('y1','0');gradient.setAttribute('x2','0');gradient.setAttribute('y2','1');for(const [offset,opacity] of [['0%','.25'],['100%','.025']]){const stop=document.createElementNS('http://www.w3.org/2000/svg','stop');stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);stop.setAttribute('stop-opacity',opacity);gradient.append(stop)}defs.append(gradient);
  for(let j=0;j<=4;j++){const v=min+(max-min)*j/4,yy=y(v);el('line',{x1:L,y1:yy,x2:W-R,y2:yy,stroke:'#dce5ed','stroke-dasharray':j===0?'0':'3 4'});el('text',{x:L-8,y:yy+4,fill:'#64758a','font-size':11,'text-anchor':'end'},shown(v))}
  el('text',{x:L,y:13,fill:'#64758a','font-size':10},first.currency+'/'+unit);
  const spacing=mode==='date'?Math.min(40,Math.max(6,slot*.42)):Math.min(48,Math.max(9,slot*.48)),bars=mode==='order'||mode==='month'||mode==='year';
  if(bars)points.forEach((r,i)=>{el('rect',{x:x(i)-spacing/2,y:y(r.price),width:spacing,height:Math.max(1,axis-y(r.price)),rx:5,fill:r.ambiguous?'#9ca3af':'#a8b9eb','fill-opacity':.58})});
  const series=(field,stroke)=>{let seg=[];const flush=()=>{if(!seg.length)return;const d=window.BKCharts?.path(seg,false)||seg.map((p,i)=>(i?'L ':'M ')+p[0]+' '+p[1]).join(' ');if(seg.length>1){if(field==='price'&&!bars)el('path',{d:d+' L '+seg.at(-1)[0]+' '+axis+' L '+seg[0][0]+' '+axis+' Z',fill:'url(#'+gid+')',stroke:'none'});el('path',{d,stroke,fill:'none','stroke-width':2.8,'stroke-linejoin':'round','stroke-linecap':'round'})}for(const [xx,yy] of seg)el('circle',{cx:xx,cy:yy,r:4.3,fill:stroke,stroke:'var(--paper,#fff)','stroke-width':1.5});seg=[]};for(const [i,r] of points.entries()){const v=r[field];if(v===null||!Number.isFinite(v)||v<0||r.ambiguous){flush();continue}seg.push([x(i),y(v)])}flush()};
  series('price',color);series('cost',costColor);
  const marker=el('line',{x1:0,y1:T,x2:0,y2:axis,stroke:'#26384d','stroke-opacity':.45,'stroke-dasharray':'4 4',visibility:'hidden'});let pinned=-1;
  function show(i){const r=points[i];tip.replaceChildren();tip.append(E('strong',r.label),E('small',r.detail||r.date));const line=(k,v,cls='')=>{const a=E('div',undefined,'bk-price-tip-row');a.append(E('span',k),E('b',v,cls));tip.append(a)};
   line(tr('Satış fiyatı','Selling price'),shown(r.price)+' '+r.currency+'/'+unit);if(r.cost!==null)line(tr('Ürün maliyeti','Product cost'),shown(r.cost)+' '+r.currency+'/'+unit);line(tr('Miktar','Quantity'),num(r.qty)+' kg');
   line(tr('Önceki fiyat','Previous price'),r.previous===null?'—':shown(r.previous)+' '+r.currency+'/'+unit);
   line(tr('Fiyat farkı','Price change'),r.delta===null?'—':diffShown(r.delta)+' '+r.currency+'/'+unit,r.delta>0?'up':r.delta<0?'down':'');line(tr('Değişim','Change'),signed(r.pct,'%'),r.pct>0?'up':r.pct<0?'down':'');
   line(tr('Önceki fiyat tarihi','Previous price date'),r.previousDate||'—');line(tr('Aradaki süre','Elapsed since previous'),r.previous!==null?elapsedText(r.previousDate,r.periodEnd||r.date):'—');
   if(mode!=='order')line(tr('Sipariş sayısı','Orders'),String(r.count));
   if(r.ambiguous)tip.append(E('small',tr('Aynı tarihte farklı fiyat var; fark hesaplanmadı.','Different prices on the same date; no change calculated.')));
   if(mode==='order'){line(tr('Fiyat tarihi','Price date'),r.priceDate||r.date);line(tr('Sipariş tarihi','Order date'),r.orderDate||'—');if(r.previousRef)line(tr('Önceki belge','Previous document'),r.previousRef)}
   marker.setAttribute('x1',x(i));marker.setAttribute('x2',x(i));marker.setAttribute('visibility','visible');tip.hidden=false;const sx=svg.clientWidth/W||1;tip.style.left=Math.max(pane.scrollLeft+8,Math.min(pane.scrollLeft+pane.clientWidth-tip.offsetWidth-8,stage.clientWidth-tip.offsetWidth-8,x(i)*sx-tip.offsetWidth/2))+'px';tip.style.top='12px';
  }
  function hide(){tip.hidden=true;marker.setAttribute('visibility','hidden')}
  points.forEach((r,i)=>{const stride=Math.max(1,Math.ceil(85/Math.max(1,slot)),mode==='date'?Math.ceil(points.length/Math.max(4,Math.floor(plotW/120))):1);let label=r.label||r.date;if(label.length>18)label=label.slice(0,15)+'…';if(i%stride===0||i===points.length-1){
    el('text',{x:x(i),y:axis+17,fill:'#607187','font-size':10.5,'text-anchor':'middle'},label);
    if(mode==='order')el('text',{x:x(i),y:axis+32,fill:'#8794a3','font-size':9.5,'text-anchor':'middle'},r.date.slice(0,10));
    el('text',{x:x(i),y:Math.max(17,y(r.price)-9),fill:color,'font-weight':700,'font-size':11,'text-anchor':'middle'},shown(r.price));
   }
   const hit=el('rect',{x:mode==='date'?x(i)-Math.min(12,slot/2):x(i)-Math.min(slot/2,56),y:T,width:mode==='date'?Math.min(24,slot):Math.min(slot,112),height:H-T,fill:'transparent',tabindex:0,role:'button','aria-label':[r.label,r.date,shown(r.price)+' '+r.currency+'/'+unit,signed(r.pct,'%')].join(' · ')});hit.style.cursor='pointer';
   hit.addEventListener('pointerenter',()=>show(i));hit.addEventListener('pointerleave',()=>pinned<0?hide():show(pinned));hit.addEventListener('focus',()=>show(i));hit.addEventListener('blur',()=>pinned<0?hide():show(pinned));const toggle=()=>{if(pinned===i){pinned=-1;hide()}else{pinned=i;show(i)}};hit.addEventListener('click',toggle);hit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}else if(e.key==='Escape'){pinned=-1;hide()}})
  });
  stage.append(svg,tip);pane.append(stage);card.append(pane);
  const legend=E('div',undefined,'bk-price-legend bk-price-legend-refreshed');legend.append(E('span','● '+tr('Satış fiyatı','Selling price'),'sale'),E('span','● '+tr('Belgelenmiş ürün maliyeti','Documented product cost'),'cost'),E('small',tr('Noktanın üzerine gelin veya dokunun.','Hover or tap a point.')));card.append(legend);
  if(mode!=='order')card.append(note(tr('Dönem fiyatı = toplam ürün bedeli / toplam kg. Maliyet, tüm satırlarda mevcutsa gösterilir. Boş dönemler sıfır sayılmaz.','Period price = total line sales / total kg. Cost shown only when all lines have cost. Missing periods are not zero.')));
  if(points.some(r=>r.ambiguous))card.append(note(tr('Aynı tarihli farklı fiyatlar ayrı gösterilir; yanıltıcı değişim hesaplanmaz.','Different same-day prices remain separate; ambiguous changes are not calculated.')));
  wrap.append(card)
 }return wrap
}
function pricesView(seed){
 const rows=historyRows(arr('documents'),arr('products')),products=new Map(arr('products').filter(p=>s(p.id)&&s(p.name||p.code)).map(p=>['id:'+s(p.id),s(p.name||p.code)]));for(const r of rows)products.set(r.product,r.catalogName||r.name);
 const doc=seed.kind==='orders'||!seed.kind&&arr('orders').some(o=>o.id===seed.id)?arr('documents').find(d=>d.sourceOrderId===seed.id||d.id===arr('orders').find(o=>o.id===seed.id)?.sourceDocumentId):seed.kind==='documents'||!seed.kind&&arr('documents').some(d=>d.id===seed.id)?arr('documents').find(d=>d.id===seed.id):null;
 const preferred=s(seed.product)||(seed.kind==='products'?'id:'+seed.id:rows.find(r=>r.docId===doc?.id)?.product||'id:'+seed.id);
 const productList=[...products].sort((a,b)=>a[1].localeCompare(b[1],'tr'));
 const prod=select([empty(),...productList],products.has(preferred)?preferred:seed.product||seed.kind==='products'&&seed.id?'':productList[0]?.[0]||'');
 const countries=new Map();for(const r of rows)if(country(r.country))countries.set(country(r.country),r.country);
 const land=select([['',tr('Tüm ülkeler','All countries')],...[...countries].sort((a,b)=>a[1].localeCompare(b[1],'tr'))],country(doc?.country)||country(seed.country)),scope=select([empty()]),yr=select([['',tr('Tüm yıllar','All years')],...[...new Set(rows.map(r=>r.date.slice(0,4)))].sort().reverse().map(v=>[v,v])],seed.year||''),mode=select([['order',tr('Sipariş sırası','Order sequence')],['date',tr('Tarih (zaman ölçeği)','Date (time scale)')],['month',tr('Aylık ortalama','Monthly average')],['year',tr('Yıllık ortalama','Annual average')]],'order'),results=E('div',undefined,'bk-flow-results bk-price-results');
 const basis=select([['price',tr('Fiyat tarihi','Price date')],['order',tr('Sipariş tarihi','Order date')]],seed.basis||'price'),unit=select([['kg',tr('Kilogram','Kilogram')],['ton',tr('Ton','Tonne')]],'kg'),zoom=select([['fit',tr('Ekrana sığdır','Fit to screen')],['normal',tr('Normal','Normal')],['wide',tr('Geniş / ayrıntılı','Wide / detailed')]],'fit'),height=select([['230',tr('Kompakt','Compact')],['280',tr('Normal','Normal')],['380',tr('Büyük','Large')]],'280');
 const syncYears=()=>{const prev=yr.value;yr.replaceChildren();for(const v of ['',...new Set(datedPriceRows(rows,basis.value).map(r=>r.date.slice(0,4)).sort().reverse())]){const o=E('option',v||tr('Tüm yıllar','All years'));o.value=v;yr.append(o)}if([...yr.options].some(o=>o.value===prev))yr.value=prev};
 let cachedBasis='',cachedChanges=[];const current=()=>{if(cachedBasis!==basis.value){cachedBasis=basis.value;cachedChanges=priceChanges(datedPriceRows(rows,basis.value))}return cachedChanges.filter(r=>r.product===prod.value&&(!land.value||country(r.country)===land.value)&&(!scope.value||r.scope===scope.value))};
 const visible=()=>current().filter(r=>!yr.value||r.date.startsWith(yr.value+'-'));
 const exportBtn=B(tr('Excel indir','Download Excel'),()=>{const data=visible();if(!data.length)return;const header=['Sipariş no','Fiyat tarihi','Sipariş tarihi','Analiz tarihi','Referans','Ürün','Müşteri','Ülke','Para birimi','Incoterm','Miktar kg','Satış / kg','Maliyet / kg','Önceki fiyat / kg','Önceki tarih','Fark','Değişim %','Geçen gün','Kaynak','Kaynak belge','Not'];download(makeXlsx({'Sipariş fiyatları':[header,...data.map(r=>[r.orderNo,r.priceDate||r.date,r.orderDate||'',r.date,r.ref,r.name,r.company,r.country,r.currency,r.incoterm,r.qty,r.price,r.cost??'',r.previous??'',r.previousDate,r.delta??'',r.pct??'',r.previous!==null?elapsed(r.previousDate,r.date)??'':'',r.sourceType,r.driveId?'Kaynak belge arşivde mevcut':'',r.sourceNote])],'Filtreler':[['Ürün','Ülke','Yıl','Tarih esası','Görünüm','Ekran birimi'],[products.get(prod.value)||'',land.selectedOptions[0]?.textContent||'',yr.value||'Tümü',basis.value==='order'?'Sipariş tarihi':'Fiyat tarihi',mode.selectedOptions[0]?.textContent||'',unit.value]],'Dönem özeti':[['Müşteri','Ülke','Para birimi','Incoterm','Dönem','Kg','Fiyat/kg','Maliyet/kg','Fark','Değişim %','Sipariş sayısı'],...Array.from(new Set(current().map(r=>r.scope))).flatMap(k=>periodPoints(current().filter(r=>r.scope===k),mode.value).filter(r=>!yr.value||r.date.startsWith(yr.value+'-')).map(r=>[r.company,r.country,r.currency,r.incoterm,r.label,r.qty,r.price,r.cost??'',r.delta??'',r.pct??'',r.count]))]}),'URUN FIYAT GECMISI - '+localDate()+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')});
 function draw(){
  results.replaceChildren();const data=visible();exportBtn.disabled=!data.length;
  if(!data.length){results.append(note(tr('Bu ürün ve filtre için doğrulanmış fiyat kaydı yok.','No verified prices for this product and filter.')));return}
  results.append(priceHistoryChart(current(),mode.value,yr.value,unit.value,basis.value,zoom.value,height.value));
  const list=E('section',undefined,'card bk-price-chart-card'),title=E('div',undefined,'bk-price-list-title');title.append(E('h3',tr('Siparişler','Orders')),E('small',data.length+' '+tr('fiyat satırı','price lines'),'bk-price-muted'));list.append(title);
  const container=E('div',undefined,'bk-price-scroll'),table=E('table',undefined,'bk-price-table'),thead=E('thead'),h=E('tr');for(const k of [tr('Sipariş / tarih','Order / date'),tr('Müşteri / ülke','Customer / country'),tr('Fiyat / ','Price / ')+unit.value,tr('Fark','Change'),tr('Değişim','Change %'),tr('Süre','Elapsed')])h.append(E('th',k));thead.append(h);const tbody=E('tbody');
  for(const r of data.slice().reverse()){const row=E('tr'),ref=E('td'),button=B(r.orderNo?'#'+r.orderNo:r.ref||r.date,()=>go(()=>{const d=arr('documents').find(x=>x.id===r.docId);if(d)window.BK.openDoc(d)}));button.className='bk-price-order-link';ref.append(button,E('small',r.date,'bk-price-muted'));const firm=E('td');firm.append(E('div',r.company),E('small',r.country+' · '+r.incoterm,'bk-price-muted'));const detail=E('details');detail.className='bk-price-row-detail';detail.append(E('summary',tr('Kaynak','Source')),E('small',[r.sourceType,r.sourceNote,r.cost!==null?tr('Ürün maliyeti: ','Product cost: ')+priceFmt(r.cost)+' '+r.currency+'/kg':''].filter(Boolean).join(' · ')));for(const [id,label] of [[r.driveId,r.sourceType],[r.costSource,tr('Maliyet belgesi','Cost source')]])if(/^[A-Za-z0-9_-]{10,200}$/.test(id)){const isCost=id===r.costSource;const a=B(label+' · '+tr('Önizle','Preview'),()=>window.BKSourcePreview?.open(id,label,[ [tr('Sipariş','Order'),r.orderNo||r.ref],[tr('Ürün','Product'),r.catalogName||r.name],[tr('Tarih','Date'),isCost?r.costDate:r.priceDate||r.date],[tr('Miktar','Quantity'),num(r.qty)+' kg'],[isCost?tr('Birim maliyet','Unit cost'):tr('Birim fiyat','Unit price'),priceFmt(isCost?r.cost:r.price)+' '+r.currency+'/kg'] ]));a.className='bk-price-order-link';detail.append(a)}ref.append(detail);row.append(ref,firm,E('td',priceFmt(r.price*(unit.value==='ton'?1000:1))+' '+r.currency),E('td',signed(r.delta===null?null:r.delta*(unit.value==='ton'?1000:1)),r.delta>0?'up':r.delta<0?'down':''),E('td',signed(r.pct,'%'),r.pct>0?'up':r.pct<0?'down':''),E('td',r.previous!==null?elapsedText(r.previousDate,r.date):'—'));tbody.append(row)}table.append(thead,tbody);container.append(table);list.append(container);results.append(list)
 }
 function scopes(){const prev=scope.value,m=new Map();for(const r of rows.filter(r=>r.product===prod.value&&(!land.value||country(r.country)===land.value)))m.set(r.scope,[r.company,r.country,r.currency,r.incoterm||tr('Teslim koşulu eksik','Missing Incoterm'),r.priceBasis==='separate-freight'?tr('Navlun ayrı','Separate freight'):''].filter(Boolean).join(' · '));scope.replaceChildren();for(const [v,label] of [['',tr('Tüm fiyat grupları','All price groups')],...m]){const o=E('option',label);o.value=v;scope.append(o)}if(m.has(prev))scope.value=prev;draw()}
 const filters=E('div',undefined,'bk-price-filters');filters.append(field(tr('Ürün','Product'),prod),field(tr('Ülke','Country'),land),field(tr('Fiyat grubu','Price group'),scope),field(tr('Yıl','Year'),yr),field(tr('Grafik görünümü','Chart view'),mode),field(tr('Tarih esası','Date basis'),basis),field(tr('Birim','Unit'),unit),exportBtn);const chartControls=E('div',undefined,'bk-price-size-controls');chartControls.append(field(tr('Grafik genişliği','Chart width'),zoom),field(tr('Grafik yüksekliği','Chart height'),height),B(tr('Sıfırla','Reset'),()=>{zoom.value='fit';height.value='280';draw()}));body.append(filters,chartControls,results,note(tr('BSF Nijerya için yalnızca doğrulanmış %100 proforma fiyatları kullanılır. Diğer müşterilerde kesin sipariş fiyatları kullanılır. Para birimi, müşteri, ülke, teslim koşulu ve navlun yapısı farklı fiyat grupları birbirine karıştırılmaz.','BSF Nigeria uses verified 100% proforma prices only. Other customers use confirmed order prices. Currency, customer, country, terms and freight basis remain separate.')));prod.onchange=scopes;land.onchange=scopes;scope.onchange=draw;yr.onchange=draw;mode.onchange=draw;unit.onchange=draw;zoom.onchange=draw;height.onchange=draw;basis.onchange=()=>{syncYears();draw()};syncYears();if(seed.year&&[...yr.options].some(o=>o.value===seed.year))yr.value=seed.year;scopes()
}
const comparableFields=['company','country','reference','currency','incoterm','payment','port','loadingPort','containerType','containerCount','booking','productionDate','expiryDate','batch','packageKg','freightRevenue','manualTotal'];
function compareDocs(a,b){
 const changes=[];for(const k of comparableFields)if(s(a[k])!==s(b[k]))changes.push({name:k,before:s(a[k])||'—',after:s(b[k])||'—'});
 const group=d=>{const m=new Map();for(const x of Array.isArray(d.items)?d.items:[]){if(!s(x.name)&&!s(x.qty)&&!s(x.price))continue;const k=productKey(x),v=m.get(k)||{name:s(x.name)||k,lines:[]};v.lines.push([s(x.qty),s(x.price),s(x.hs),s(x.bag),s(x.labelColor),s(x.batch)]);m.set(k,v)}return m};
 const x=group(a),y=group(b),rows=[];for(const k of new Set([...x.keys(),...y.keys()])){const l=x.get(k),r=y.get(k),before=l?.lines||[],after=r?.lines||[];if(JSON.stringify(before)!==JSON.stringify(after))rows.push({name:r?.name||l?.name,before,after,status:!l?'added':!r?'removed':'changed'})}
 return {changes,rows}
}
function revisionView(seed){
 const docs=arr('documents').filter(d=>!d.__example&&!d.deletedAt&&d.reference),items=[empty(),...docs.map(d=>[d.id,[d.reference,d.company,d.invoiceDate||d.orderDate].filter(Boolean).join(' · ')])],first=select(items,seed.id||''),second=select(items,''),results=E('div',undefined,'bk-flow-results'),audit=E('div',undefined,'bk-flow-results'),names={company:'Firma',country:'Ülke',reference:'Referans',currency:'Para birimi',incoterm:'Teslim koşulu',payment:'Ödeme koşulu',port:'Varış limanı',loadingPort:'Yükleme limanı',containerType:'Konteyner tipi',containerCount:'Adet',booking:'Booking',productionDate:'Üretim tarihi',expiryDate:'SKT',batch:'Parti',packageKg:'Paket kg',freightRevenue:'Ek navlun',manualTotal:'Manuel toplam'};
 function renderDiff(a,b,host){host.replaceChildren();if(!a||!b){host.append(note(tr('İki kayıt veya iki revizyon seçin.','Select two records or revisions.')));return}const c=compareDocs(a,b);host.append(E('h3',c.changes.length+' '+tr('alan · ','fields · ')+c.rows.length+' '+tr('ürün farkı','product differences')));
  for(const r of c.changes){const el=E('div',undefined,'bk-ops-result');el.append(E('b',names[r.name]||r.name),note(tr('Önce: ','Before: ')+r.before),note(tr('Sonra: ','After: ')+r.after));host.append(el)}
  const lines=rows=>rows.length?rows.map(x=>x.map(v=>v||'—').join(' | ')).join('\n'):'—';
  for(const r of c.rows){const el=E('div',undefined,'bk-ops-result');el.append(E('b',r.name+' · '+({added:'Eklendi',removed:'Çıkarıldı',changed:'Değişti'})[r.status]),E('small','kg | fiyat/kg | HS | çuval | etiket | parti'),E('div',tr('Önce: ','Before: ')+lines(r.before),'bk-flow-pre'),E('div',tr('Sonra: ','After: ')+lines(r.after),'bk-flow-pre'));host.append(el)}
  if(!c.changes.length&&!c.rows.length)host.append(note(tr('Denetlenen alanlarda fark yok.','No differences in checked fields.')))
 }
 function draw(){renderDiff(docs.find(x=>x.id===first.value),docs.find(x=>x.id===second.value),results);audit.replaceChildren()}
 first.onchange=second.onchange=draw;
 body.append(field(tr('Önceki evrak','Previous document'),first),field(tr('Yeni evrak','New document'),second),results);
 if(memberRole==='admin')body.append(B(tr('Seçili evrakın kayıtlı revizyonlarını getir','Load saved revisions for selected document'),async()=>{if(!alive()||!first.value)return;const token=seq,id=first.value;audit.replaceChildren(note(tr('Yükleniyor…','Loading…')));try{const rows=await api('panel_audit?kind=eq.documents&record_id=eq.'+encodeURIComponent(id)+'&action=eq.UPDATE&select=occurred_at,previous_data,current_data&order=occurred_at.desc&limit=50');if(!alive(token)||first.value!==id||memberRole!=='admin')return;audit.replaceChildren();if(!rows?.length){audit.append(note(tr('Kayıtlı güncelleme yok.','No saved updates.')));return}const choice=select(rows.map((r,i)=>[String(i),new Date(r.occurred_at).toLocaleString('tr-TR')])),diff=E('div',undefined,'bk-flow-results');function change(){const r=rows[Number(choice.value)];renderDiff(r?.previous_data,r?.current_data,diff)}audit.append(field(tr('Revizyon tarihi','Revision date'),choice),diff);choice.onchange=change;change()}catch(e){if(alive(token))audit.replaceChildren(note(s(e.message)))}}),audit);
 body.append(note(tr('Karşılaştırma sipariş ve ürün alanlarını kapsar; banka/şifre bilgileri gösterilmez. Geçmiş revizyonlar yalnızca yöneticiye ve son 50 kayıtlı güncellemeye açıktır.','Compares order and product fields; excludes bank and password information. Saved revision history is admin-only, latest 50 updates.')));draw()
}
async function performanceView(){
 const token=seq;body.append(note(tr('Talep ve teklif kayıtları yükleniyor…','Loading requests and quotes…')));
 try{const rows=await api('panel_freight_requests?payload->>bkTrashedAt=is.null&select=id,status,payload,created_at&order=created_at.desc&limit=500');if(!alive(token))return;body.replaceChildren();const groups=new Map(),quotes=arr('quotes'),orders=arr('orders');for(const r of rows||[]){const company=s(r.payload?.company);if(!company)continue;const k=key(company),g=groups.get(k)||{company,prepared:0,sent:0,received:0,cancelled:0};if(quotes.some(q=>q.id===r.id))g.received++;else if(r.status==='sent')g.sent++;else if(r.status==='cancelled')g.cancelled++;else g.prepared++;groups.set(k,g)}
 for(const g of [...groups.values()].sort((a,b)=>b.received-a.received||a.company.localeCompare(b.company,'tr'))){const el=E('div',undefined,'bk-ops-result');el.append(E('b',g.company),note(tr('Taslak: ','Draft: ')+g.prepared+' · '+tr('Cevap bekleyen: ','Awaiting: ')+g.sent+' · '+tr('Teklif: ','Quotes: ')+g.received+' · '+tr('İptal: ','Cancelled: ')+g.cancelled),note(tr('Kayıtlı lojistik siparişi: ','Recorded logistics orders: ')+orders.filter(o=>key(o.forwarder)===key(g.company)).length));body.append(el)}
 if(!groups.size)body.append(note(tr('Henüz kayıtlı fiyat talebi yok.','No saved requests yet.')));body.append(note(tr('Son 500 talep. Gönderim kullanıcı teyidine, cevap ise kaydedilmiş teklife dayanır. Yanıt süresi ve teslimat puanı hesaplanmaz.','Latest 500 requests. Sending is user-confirmed; replies are saved quotations. No response time or delivery rating is inferred.')))
 }catch(e){if(alive(token))body.replaceChildren(note(s(e.message)))}
}
function transferDoc(orderId){
 const o=arr('orders').find(x=>x.id===orderId);if(!o||!allowed())return;
 const matches=arr('documents').filter(d=>confirmed(d)&&!d.archivedAt&&(d.id===o.sourceDocumentId||d.sourceOrderId===o.id));
 if(matches.length!==1){toast(tr('Bağlı tek bir aktif evrak bulunamadı. Evrak Hazırlama bölümünden lojistik kaydını seçin.','No single linked active document. Select the logistics record in Documents.'));return}
 const d=matches[0];if(!sameRoute(o,d)||key(o.company)!==key(d.company)||key(o.no)!==key(d.reference)){toast(tr('Firma, referans veya rota uyuşmuyor. Evrakı elle kontrol edin.','Company, reference or route differs. Review the document manually.'));return}
 const user=uid();const action=()=>{if(allowed()&&uid()===user)window.BK.openShipmentDocument(d,o)};if(drawer)void requestDrawerClose().then(ok=>{if(ok)action()});else action()
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-flow]');if(!b)return;e.preventDefault();e.stopPropagation();if(!allowed())return;const action=b.dataset.flow,kind=b.dataset.kind||'',id=b.dataset.id||'';if(action==='document'){transferDoc(id);return}show(action,{kind,id})},true);
window.BKFlow={show,close:()=>close(true),quoteSeed,taskSeed,planDates,historyRows,datedPriceRows,priceChanges,periodPoints,elapsed,compareDocs,transferDoc};
})();