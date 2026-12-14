/* Workflow tools: reviewed freight handoff, order tasks, sale-price history and revisions. */
(function(){'use strict';
const tr=(a,b)=>panelTr(a,b),s=v=>String(v??'').trim(),n=v=>s(v)&&Number.isFinite(Number(v))?Number(v):null,norm=v=>s(v).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/\s+/g,' '),key=v=>norm(v).replace(/[^a-z0-9]/g,''),country=v=>({nigeria:'nijerya',ghana:'gana',guinea:'gine',iraq:'irak',egypt:'misir',turkey:'turkiye',bangladesh:'banglades',india:'hindistan',indonesia:'endonezya',tanzania:'tanzanya',ethiopia:'etiyopya',lebanon:'lubnan',netherlands:'hollanda',zambia:'zambiya',zimbabwe:'zimbabve'})[key(v)]||key(v);
const allowed=()=>!!session?.user?.id&&['admin','editor'].includes(memberRole)&&page!=='vault'&&drawer?.type!=='vault',uid=()=>session?.user?.id||'',arr=k=>Array.isArray(state[k])?state[k]:[];
const E=(tag,txt,cls)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el},B=(txt,fn,primary=false)=>{const b=E('button',txt,'btn'+(primary?' primary':''));b.type='button';b.addEventListener('click',fn);return b},note=txt=>E('p',txt,'bk-ops-note'),field=(txt,x)=>{const e=E('label',undefined,'bk-feedback-field');e.append(E('span',txt),x);return e},input=(v='',type='text')=>{const x=E('input');x.type=type;x.value=v;return x},select=(items,value='')=>{const x=E('select');for(const [v,t] of items){const o=E('option',t);o.value=v;x.append(o)}if(items.some(([v])=>String(v)===String(value)))x.value=value;return x},num=v=>v==null?'—':new Intl.NumberFormat('tr-TR',{maximumFractionDigits:6}).format(v),date=v=>/^\d{4}-\d{2}-\d{2}$/.test(s(v))?s(v):'',empty=()=>['',tr('Seçiniz','Select')];
let dialog=null,body=null,owner='',seq=0,busy=false;
function alive(q=seq){return !!dialog?.open&&q===seq&&owner===uid()&&allowed()}
function close(force=false){if(busy&&!force)return;seq++;busy=false;const d=dialog;dialog=null;body=null;owner='';if(d){if(d.open)d.close();d.remove()}}
function show(kind,seed={}){
 if(!allowed()||window.BKFeatureCenter?.available(kind,true)===false)return;close(true);owner=uid();const d=E('dialog',undefined,'bk-ops-dialog bk-flow-dialog'),head=E('header',undefined,'bk-feedback-head'),titles={freight:'Navlun → Booking → Lojistik',booking:tr('Booking talebi','Booking request'),tasks:tr('Sipariş zaman çizelgesi ve görevler','Order timeline and tasks'),prices:tr('Ürün fiyat geçmişi','Product price history'),revision:tr('Evrak revizyon karşılaştırması','Document revision comparison'),performance:tr('Forwarder performansı','Forwarder performance')};
 if(document.querySelector('dialog[open]'))return;
 d.id='bkWorkflowDialog';head.append(E('h2',titles[kind]||'BİRBot'),B('×',()=>close()));body=E('div',undefined,'bk-feedback-body');d.append(head,body);dialog=d;document.body.append(d);d.addEventListener('cancel',e=>{e.preventDefault();close()});d.addEventListener('close',()=>{if(dialog===d)close(true)});d.showModal();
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
 function updateLink(){link.href=recipient.value?'https://outlook.office.com/mail/deeplink/compose?to='+encodeURIComponent(recipient.value)+'&subject='+encodeURIComponent(subject.value)+'&body='+encodeURIComponent(message.value):'#';link.setAttribute('aria-disabled',String(!recipient.value))}
 link.addEventListener('click',e=>{updateLink();if(!alive()||!recipient.value||link.href.length>7000){e.preventDefault();status.textContent=tr('Alıcı seçin veya metni kopyalayın.','Choose a recipient or copy the text.')}});for(const x of [recipient,lang,subject,message])x.addEventListener('change',updateLink);updateLink();
 body.append(note([o.company,o.no,o.forwarder].filter(Boolean).join(' · ')),field(tr('Alıcı','Recipient'),recipient),field(tr('Dil','Language'),lang),field(tr('Konu','Subject'),subject),field(tr('Metin','Message'),message),link,status,note(tr('Booking numarası ve gerçek tarihleri gelen teyitten sonra lojistik kaydına girin.','Enter the booking number and dates in the logistics record after receiving confirmation.')))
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
  const source=d.commercialPriceSource?.type==='Proforma Invoice 100%'?d.commercialPriceSource:null;
  if(!source&&(/^(denem|test|example)/i.test(s(d.reference))||key(d.company)==='bsfnutritionslimited'&&country(d.country)==='nijerya'))continue;
  const base=source||d,dt=date(base.date)||date(base.invoiceDate)||date(base.orderDate);if(!dt)continue;
  for(const x of Array.isArray(base.items)?base.items:[]){const price=n(x.price),qty=n(x.qty);if(price===null||price<0||qty===null||qty<=0||!s(x.name))continue;const candidates=aliases.get(key(x.name)),pid=s(x.productId)||(candidates?.size===1?[...candidates][0]:'');const pkey=pid?'id:'+pid:productKey(x),company=s(base.company||d.company),land=s(base.country||d.country),currency=s(base.currency||d.currency).toUpperCase(),incoterm=s(base.incoterm||d.incoterm).toUpperCase(),priceBasis=n(base.freightRevenue)>0?'separate-freight':'line-price';
   out.push({docId:d.id,ref:s(base.reference||d.reference),orderNo:s(base.orderNo||d.archiveOrderNo),date:dt,name:s(x.name),catalogName:s(catalog.get(pid)?.name||x.name),product:pkey,company,country:land,currency,incoterm,price,qty,priceBasis,cost:n(x.cost),costDate:s(x.costDate),costType:s(x.costType),costSource:s(x.costSource),sourceType:s(source?.type)||tr('Kesin sipariş','Confirmed order'),driveId:s(source?.driveId),sourceNote:s(source?.note),scope:[pkey,country(land),key(company),currency,incoterm,priceBasis].join('|')})
  }
 }return out.sort((a,b)=>a.date.localeCompare(b.date)||a.ref.localeCompare(b.ref,'tr'))
}
function priceChanges(rows){
 const groups=new Map();for(const r of rows){if(!groups.has(r.scope))groups.set(r.scope,[]);groups.get(r.scope).push(r)}
 return rows.map(r=>{const all=groups.get(r.scope),complete=!!r.company&&!!r.country&&!!r.currency&&!!r.incoterm;const older=complete?all.filter(x=>x.date<r.date):[],prevDate=older.at(-1)?.date||'',prevRows=older.filter(x=>x.date===prevDate),values=[...new Set(prevRows.map(x=>x.price))],sameDay=[...new Set(all.filter(x=>x.date===r.date).map(x=>x.price))],prev=values.length===1&&sameDay.length===1?values[0]:null;return {...r,previous:prev,previousDate:prevDate,previousRef:prev!==null?prevRows.map(x=>x.ref).filter(Boolean).join(', '):'',delta:prev!==null?r.price-prev:null,pct:prev!==null&&prev>0?(r.price-prev)/prev*100:null,ambiguous:values.length>1||sameDay.length>1}})
}
function priceHistoryChart(data){
 const wrap=E('div',undefined,'card');wrap.append(E('h3',tr('Satış ve maliyet grafiği','Sales and cost history')));
 const groups=new Map();for(const r of data){if(!groups.has(r.scope))groups.set(r.scope,[]);groups.get(r.scope).push(r)}
 for(const rows of groups.values()){
  const ordered=[...rows].sort((a,b)=>a.date.localeCompare(b.date)||a.ref.localeCompare(b.ref));const first=ordered[0],points=ordered.filter(r=>!r.ambiguous);
  wrap.append(E('h4',[first.company,first.country,first.currency,first.incoterm,first.priceBasis==='separate-freight'?tr('Navlun ayrı','Separate freight'):''].filter(Boolean).join(' · ')));
  if(!points.length){wrap.append(note(tr('Karşılaştırılabilir fiyat yok.','No comparable prices.')));continue}
  const values=points.flatMap(r=>[r.price,...(r.cost!==null&&r.cost>=0?[r.cost]:[])]),lo=Math.min(...values),hi=Math.max(...values),pad=Math.max((hi-lo)*.15,hi*.04,.01),min=Math.max(0,lo-pad),max=hi+pad;
  const W=680,H=230,L=62,R=20,T=18,Bot=42,x=i=>L+(W-L-R)*(points.length===1?.5:i/(points.length-1)),y=v=>H-Bot-(H-T-Bot)*(v-min)/(max-min||1);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('role','img');svg.setAttribute('aria-label',tr('Birim satış ve maliyet grafiği','Unit sale and cost chart'));svg.style.width='100%';svg.style.maxHeight='280px';
  const el=(tag,attrs,txt)=>{const a=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,String(v));if(txt!==undefined)a.textContent=txt;svg.append(a);return a};
  for(let j=0;j<=4;j++){const v=min+(max-min)*j/4,yy=y(v);el('line',{x1:L,y1:yy,x2:W-R,y2:yy,stroke:'currentColor','stroke-opacity':.15});el('text',{x:L-7,y:yy+4,fill:'currentColor','font-size':10,'text-anchor':'end'},num(v))}
  const drawSeries=(field,color)=>{let prev=null;points.forEach((r,i)=>{const v=r[field];if(v===null||!Number.isFinite(v)||v<0){prev=null;return}const xx=x(i),yy=y(v);if(prev)el('line',{x1:prev[0],y1:prev[1],x2:xx,y2:yy,stroke:color,'stroke-width':2.5});const dot=el('circle',{cx:xx,cy:yy,r:4,fill:color});const title=document.createElementNS('http://www.w3.org/2000/svg','title');title.textContent=[r.orderNo?'#'+r.orderNo:r.ref,r.date,num(v)+' '+r.currency+'/kg'].join(' · ');dot.append(title);prev=[xx,yy]})};
  drawSeries('price','#ea580c');drawSeries('cost','#0d9488');
  points.forEach((r,i)=>{const stride=Math.max(1,Math.ceil(points.length/8));if(i%stride===0||i===points.length-1)el('text',{x:x(i),y:H-22,fill:'currentColor','font-size':10,'text-anchor':'middle'},r.orderNo?'#'+r.orderNo:r.date.slice(0,7))});
  wrap.append(svg,note(tr('Turuncu: satış / kg · Yeşil: belgelenmiş formül / ürün maliyeti / kg. Maliyet eksikse çizgi kesilir.','Orange: selling / kg · Green: documented cost / kg. Missing cost leaves a gap.')));
 }return wrap
}
function pricesView(seed){
 const rows=historyRows(arr('documents'),arr('products')),products=new Map();for(const r of rows)products.set(r.product,r.catalogName||r.name);
 const prod=select([empty(),...[...products].sort((a,b)=>a[1].localeCompare(b[1],'tr'))],seed.id?'id:'+seed.id:''),scope=select([empty()]),results=E('div',undefined,'bk-flow-results'),exportBtn=B(tr('Excel indir','Download Excel'),()=>{const data=current();if(!data.length)return;const header=['Sipariş no','Tarih','Referans','Ürün','Müşteri','Ülke','Para birimi','Incoterm','Miktar kg','Satış / kg','Maliyet / kg','Önceki fiyat / kg','Önceki tarih','Fark','Değişim %','Kaynak','Kaynak belge','Not'];download(makeXlsx({'Fiyat geçmişi':[header,...data.map(r=>[r.orderNo,r.date,r.ref,r.name,r.company,r.country,r.currency,r.incoterm,r.qty,r.price,r.cost??'',r.previous??'',r.previousDate,r.delta??'',r.pct??'',r.sourceType,r.driveId?'https://drive.google.com/file/d/'+r.driveId+'/view':'',r.sourceNote])]}),'URUN FIYAT GECMISI - '+localDate()+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')});
 function current(){return priceChanges(rows.filter(r=>r.product===prod.value&&(!scope.value||r.scope===scope.value))).reverse()}
 function draw(){results.replaceChildren();const data=current();exportBtn.disabled=!data.length;if(!data.length){results.append(note(tr('Kayıtlı ürün fiyatı seçin.','Select a recorded product price.')));return}results.append(priceHistoryChart(data));for(const r of data){const card=E('div',undefined,'bk-ops-result'),b=B([r.orderNo?tr('Sipariş','Order')+' #'+r.orderNo:'',r.date,r.ref].filter(Boolean).join(' · '),()=>go(()=>{const d=arr('documents').find(x=>x.id===r.docId);if(d)window.BK.openDoc(d)}));b.className='bk-record-content-click';card.append(b,E('strong',num(r.price)+' '+(r.currency||'—')+'/kg'),note([r.name,r.company,r.country,r.incoterm,r.priceBasis==='separate-freight'?tr('Navlun ayrı','Separate freight'):'',num(r.qty)+' kg',r.sourceType].filter(Boolean).join(' · ')),note(tr('Formül / ürün maliyeti / kg: ','Formula / product cost / kg: ')+(r.cost===null?tr('Belge yok','Not documented'):num(r.cost)+' '+r.currency+(r.costDate?' · '+r.costDate:''))),note(r.previous!==null?tr('Önceki: ','Previous: ')+num(r.previous)+' '+r.currency+'/kg · '+r.previousDate+' · '+(r.delta>0?'+':'')+num(r.delta)+' · '+(r.pct===null?'—':(r.pct>0?'+':'')+num(r.pct)+'%'):r.ambiguous?tr('Aynı tarihte farklı fiyatlar; değişim hesaplanmadı.','Different prices on same date; change not calculated.'):tr('Karşılaştırılabilir önceki fiyat yok.','No comparable previous price.')));if(/^[A-Za-z0-9_-]{10,200}$/.test(r.driveId)){const a=E('a',r.sourceType);a.href='https://drive.google.com/file/d/'+encodeURIComponent(r.driveId)+'/view';a.target='_blank';a.rel='noopener noreferrer';card.append(a)}if(/^[A-Za-z0-9_-]{10,200}$/.test(r.costSource)){const a=E('a',tr('Maliyet belgesi','Cost source'));a.href='https://drive.google.com/file/d/'+encodeURIComponent(r.costSource)+'/view';a.target='_blank';a.rel='noopener noreferrer';card.append(a)}if(r.sourceNote)card.append(note(r.sourceNote));results.append(card)}}
 function scopes(){const m=new Map();for(const r of rows.filter(r=>r.product===prod.value))m.set(r.scope,[r.company,r.country,r.currency,r.incoterm||tr('Teslim koşulu eksik','Missing Incoterm'),r.priceBasis==='separate-freight'?tr('Navlun ayrı','Separate freight'):''].filter(Boolean).join(' · '));scope.replaceChildren();for(const [v,label] of [['',tr('Tüm fiyat grupları','All price groups')],...m]){const o=E('option',label);o.value=v;scope.append(o)}draw()}
 body.append(field(tr('Ürün','Product'),prod),field(tr('Müşteri / ülke / para birimi / teslim koşulu','Customer / country / currency / terms'),scope),exportBtn,results,note(tr('BSF Nijerya için yalnızca doğrulanmış %100 proforma fiyatları; diğer müşteriler için kayıtlı kesin sipariş fiyatları. Form M ve ticari fatura alternatif fiyatları BSF grafiğine dahil edilmez. Fiyat değişimi aynı müşteri, ülke, para birimi, teslim koşulu ve navlun fiyat yapısında hesaplanır.','BSF Nigeria uses verified 100% proforma prices only; other customers use recorded confirmed orders. Form M and commercial-invoice alternative prices are excluded from BSF charts. Changes compare the same customer, country, currency, delivery terms and freight pricing basis.')));prod.onchange=scopes;scope.onchange=draw;scopes()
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
 try{const rows=await api('panel_freight_requests?select=id,status,payload,created_at&order=created_at.desc&limit=500');if(!alive(token))return;body.replaceChildren();const groups=new Map(),quotes=arr('quotes'),orders=arr('orders');for(const r of rows||[]){const company=s(r.payload?.company);if(!company)continue;const k=key(company),g=groups.get(k)||{company,prepared:0,sent:0,received:0,cancelled:0};if(quotes.some(q=>q.id===r.id))g.received++;else if(r.status==='sent')g.sent++;else if(r.status==='cancelled')g.cancelled++;else g.prepared++;groups.set(k,g)}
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
window.BKFlow={show,close:()=>close(true),quoteSeed,taskSeed,planDates,historyRows,priceChanges,compareDocs,transferDoc};
})();