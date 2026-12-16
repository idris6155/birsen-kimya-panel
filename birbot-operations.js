/* BIRBot operations — read-only queries and user-controlled email drafts. */
(function(){'use strict';
const tr=(a,b)=>panelTr(a,b), str=v=>String(v??'').trim(), norm=v=>str(v).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/\s+/g,' ');
const arr=k=>Array.isArray(state[k])?state[k]:[], owner=()=>session?.user?.id||'', sales=()=>['admin','editor'].includes(memberRole), permitted=()=>!!owner()&&['admin','editor','viewer'].includes(memberRole)&&page!=='vault'&&drawer?.type!=='vault';
const E=(tag,cls='',txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const B=(txt,fn,primary=false)=>{const b=E('button','btn'+(primary?' primary':''),txt);b.type='button';b.addEventListener('click',fn);return b};
const p=(s)=>E('p','bk-ops-note',s),money=v=>v===null||v===undefined||!Number.isFinite(v)?'—':new Intl.NumberFormat('tr-TR',{maximumFractionDigits:3}).format(v);
const field=(label,e)=>{const l=E('label','bk-feedback-field');l.append(E('span','',label),e);return l};
function input(v='',placeholder='',type='text'){const x=E('input');x.type=type;x.value=v;x.placeholder=placeholder;x.autocomplete='off';return x}
function select(items,value){const x=E('select');for(const [v,l] of items){const o=E('option','',l);o.value=v;x.append(o)}if(items.some(y=>y[0]===value))x.value=value;return x}
function area(v='',rows=5){const x=E('textarea');x.rows=rows;x.value=v;return x}
let dialog=null,body=null,user='',mode='';
function close(){if(dialog){const d=dialog;dialog=null;body=null;if(d.open)d.close();d.remove()}user='';mode=''}
function valid(){return !!dialog?.open&&permitted()&&owner()===user}
function open(kind,seed={}){
 if(!permitted()||window.BKFeatureCenter?.available(kind,true)===false)return;if(kind==='mail'&&!sales())return;if(kind==='sales'&&!sales())return;
 if(kind==='mail'&&(!seed.kind||seed.kind==='freight')&&window.BKFreight){close();window.BKFreight.open('new',seed);return}
 close();mode=kind;user=owner();const d=E('dialog','bk-ops-dialog'+(kind==='training'?' bk-academy-dialog':''));d.id='bkOpsDialog';const head=E('header','bk-feedback-head');const titles={mail:tr('E-posta hazırlama','Email composer'),daily:tr('Günlük çalışma özeti','Daily work summary'),compare:tr('Navlun karşılaştırması','Freight comparison'),sales:tr('Satış analizi','Sales analysis'),training:tr('Personel eğitim merkezi','Staff training')};head.append(E('h2','',titles[kind]||'BİRBot'),B('×',close));head.lastChild.setAttribute('aria-label',tr('Kapat','Close'));body=E('div','bk-feedback-body');d.append(head,body);dialog=d;document.body.append(d);d.addEventListener('cancel',e=>{e.preventDefault();close()});d.addEventListener('close',()=>{if(dialog===d)close()});d.showModal();({mail:mailView,daily:dailyView,compare:compareView,sales:salesView,training:trainingView}[kind]||dailyView)(seed)
}
function recordCard(kind,id){const b=E('button','bk-ops-result bk-record-click');b.type='button';b.addEventListener('click',()=>{if(!valid())return;close();window.BKEnhance?.goRecord(kind,id)});return b}
function dailyView(){
 const alerts=window.BKEnhance?.alerts()||[];body.append(p(tr('Bugün: ','Today: ')+localDate()+' · '+tr('Yükleme 3 gün, ETA 7 gün, stok ve müşteri takibi.','Loading 3 days, ETA 7 days, stock and follow-ups.')));
 if(sales()){
  const email=str(session?.user?.email).toLowerCase(),today=localDate(),tasks=arr('dashboard_tasks').filter(t=>!t.archivedAt&&!t.done),mine=tasks.filter(t=>str(t.assignee).toLowerCase()===email&&email),unassigned=tasks.filter(t=>!str(t.assignee));
  const sort=(a,b)=>Number(!!b.due&&b.due<=today)-Number(!!a.due&&a.due<=today)||String(a.due||'9999').localeCompare(String(b.due||'9999'))||Number(b.priority==='high')-Number(a.priority==='high');
  const section=E('section','bk-feedback-detail');section.append(E('h3','','Kişisel çalışma planı'));
  for(const [label,list] of [['Geciken görevler',mine.filter(t=>t.due&&t.due<today)],['Bugünkü görevler',mine.filter(t=>t.due===today)],['Yaklaşan / tarihsiz görevler',mine.filter(t=>!t.due||t.due>today)],['Atanmamış görevler',unassigned.filter(t=>!t.due||t.due<=today)]]){
    section.append(E('h4','',label+' · '+list.length));if(!list.length)section.append(p('Bekleyen görev yok.'));
    for(const t of list.sort(sort).slice(0,15)){const row=E('div','bk-ops-result');row.append(E('b','',t.title),E('span','bk-ops-note',(t.due||'Tarih bekleniyor')+' · '+(t.priority==='high'?'Yüksek öncelik':'Normal')));if(t.relatedKind&&t.relatedId)row.append(B('Siparişi aç',()=>{if(!valid())return;close();window.BKEnhance?.goRecord(t.relatedKind,t.relatedId)}));section.append(row)}
  }
  section.append(B('Görevler ve takvim',()=>{if(!valid())return;close();navigate('home')}));body.append(section);
 }
 const cats=[['loading','Yaklaşan yüklemeler','Upcoming loadings'],['eta','Yaklaşan varışlar','Upcoming arrivals'],['papers','Evrak kontrolü','Document review'],['stock','Etiket stok uyarıları','Label stock alerts'],['follow','Müşteri takipleri','Customer follow-ups']];
 for(const [key,tl,en] of cats){if(key==='follow'&&!sales())continue;const rows=alerts.filter(x=>x.type===key),box=E('section','bk-feedback-detail');box.append(E('h3','',tr(tl,en)+' · '+rows.length));if(!rows.length)box.append(p(tr('Bekleyen uyarı yok.','No pending alert.')));for(const r of rows){const card=recordCard(r.kind,r.id);card.append(E('b','',r.title),E('span','bk-ops-note',r.detail));box.append(card)}body.append(box)}
 body.append(p(tr('Özet panel kayıtlarına dayanır; ETA ve üretim bilgileri gerçek teslim veya onay yerine geçmez.','Based on panel records; ETA and production are not delivery or approval confirmation.')))
}
function groupsFor(quotes,country,port){return quotes.filter(q=>norm(q.country)===norm(country)&&norm(q.port)===norm(port)).reduce((m,q)=>{const a=quoteParts(q);if(!a.type||!a.count)return m;const k=quoteGroup(q);if(!m.has(k))m.set(k,{key:k,type:a.type,count:a.count,origin:q.origin||'',basis:q.priceBasis||'',rows:[]});m.get(k).rows.push(q);return m},new Map())}
function compareRows(qs){return [...qs].sort((a,b)=>(num(a.price)>0?num(a.price):Infinity)-(num(b.price)>0?num(b.price):Infinity)||str(b.date).localeCompare(str(a.date)))}
function compareView(){
 const ports=arr('ports').map(x=>({country:str(x.country),port:str(x.port)})).filter(x=>x.country&&x.port);if(!ports.length){body.append(p(tr('Önce bir liman ekleyin.','Add a port first.')));return}
 const initial=ports.find(x=>x.port===selectedPort)||ports[0],country=select([...new Set(ports.map(x=>x.country))].sort().map(x=>[x,countryDisplay(x)]),initial.country),port=select([],''),group=select([],''),results=E('div','bk-ops-results'),g=E('div','bk-feedback-grid');g.append(field(tr('Ülke','Country'),country),field(tr('Liman','Port'),port),field(tr('Konteyner tipi ve adet','Container type and count'),group));body.append(g,p(tr('Yalnızca aynı liman, konteyner tipi ve adedindeki kayıtlar karşılaştırılır. Yeni toplam teklifler yükleme limanına göre ayrı gruplandırılır. Teklif geçerliliği ve masraf kapsamını forwarder ile teyit edin.','Compare only the same port, equipment and count. Imported totals are grouped separately by origin. Confirm validity and charges with the forwarder.')),results);
 function fill(s,items,want){s.replaceChildren(...items.map(([v,l])=>{const o=E('option','',l);o.value=v;return o}));if(items.some(x=>x[0]===want))s.value=want}
 function renderRows(){results.replaceChildren();const item=groupsFor(arr('quotes'),country.value,port.value).get(group.value);if(!item){results.append(p(tr('Karşılaştırılabilir teklif bulunamadı. Konteyner tipi/adedi eksik olanlar hariç tutulur.','No comparable quotes. Missing equipment/count records are excluded.')));return}
  const rows=compareRows(item.rows),best=rows.find(x=>num(x.price)>0);if(best)results.append(E('h3','',tr('En düşük kayıtlı fiyat: ','Lowest recorded price: ')+money(num(best.price))+' USD · '+best.company));
  for(const q of rows){const box=recordCard('quotes',q.id);box.append(E('b','',[q.company,q.line].filter(Boolean).join(' · ')),E('strong','',num(q.price)>0?money(num(q.price))+' USD'+(q.priceBasis==='total'?' · '+tr('toplam','total'):''):'—'),E('span','bk-ops-note',['TT '+(q.tt||'—'),'FT '+(q.ft||'—'),'Cut-off '+(q.cutoff||'—'),tr('Teklif tarihi ','Quote date ')+(q.date||'—')].join(' · ')));results.append(box)}
  if(sales())results.append(B(tr('Bu rota için fiyat iste','Request rates for this route'),()=>open('mail',{country:country.value,port:port.value,origin:item.origin,equipment:item.type,count:item.count}),true))
 }
 function setGroups(){const items=[...groupsFor(arr('quotes'),country.value,port.value).values()].map(x=>[x.key,x.type+' × '+x.count+(x.basis==='total'?' · '+(x.origin||'—')+' · '+tr('toplam','total'): ' · '+tr('eski kayıt / kapsam teyidi','legacy / verify basis'))]);fill(group,items,group.value);renderRows()}
 function setPorts(want){fill(port,ports.filter(x=>norm(x.country)===norm(country.value)).map(x=>[x.port,x.port]),want);setGroups()}
 country.onchange=()=>setPorts('');port.onchange=setGroups;group.onchange=renderRows;setPorts(initial.port)
}
function mailText(v){
 const en=v.lang==='en',rfq=v.kind==='freight',product=v.kind==='product',reminder=v.kind==='payment',loading=v.kind==='loading',title=rfq?(en?'Freight rate request':'Navlun fiyat talebi'):product?(en?'Request for quotation':'Ürün fiyat talebi'):reminder?(en?'Payment follow-up':'Ödeme hatırlatması'):loading?(en?'Loading coordination':'Yükleme koordinasyonu'):(en?'Follow-up on quotation':'Teklif takibi');
 const ref=[v.origin&&v.port?v.origin+' – '+v.port:v.port||v.country,v.equipment&&v.count?v.count+' × '+v.equipment:'',v.reference].filter(Boolean).join(' | ');
 const subject=title+(ref?' | '+ref:product&&v.cargo?' | '+v.cargo:'');
 const rows=[],add=(k,x)=>{if(str(x))rows.push(k+': '+str(x))};
 if(rfq||loading){add(en?'Port of loading':'Yükleme limanı',v.origin);add(en?'Destination':'Varış', [v.port,v.country].filter(Boolean).join(', '));add(en?'Equipment':'Konteyner', [v.count,v.equipment].filter(Boolean).join(' × '));add(en?'Cargo':'Yük',v.cargo);add(en?'Net weight (total)':'Net ağırlık (toplam)',v.weight);add(en?'Target loading date':'Planlanan yükleme',v.date)}
 else{add(en?'Product / subject':'Ürün / konu',v.cargo);add(en?'Quantity / details':'Miktar / detay',v.weight);add(en?'Reference':'Referans',v.reference)}
 if(rfq||loading)add(en?'Reference':'Referans',v.reference);add(en?'Additional details':'Ek bilgiler',v.notes);
 const intro=rfq?(en?'Could you please provide your best freight quotation for the shipment below?':'Aşağıdaki sevkiyat için güncel navlun teklifinizi paylaşabilir misiniz?'):product?(en?'Could you please share your quotation for the product and quantity below?':'Aşağıdaki ürün ve miktar için fiyat teklifinizi paylaşabilir misiniz?'):reminder?(en?'Could you please confirm the payment status for the reference below?':'Aşağıdaki referans için ödeme durumunu teyit edebilir misiniz?'):loading?(en?'Please confirm the planned loading details below.':'Aşağıdaki yükleme planını teyit edebilir misiniz?'):(en?'Could you please share an update regarding the quotation below?':'Aşağıdaki teklif hakkında güncel durum bilgisini paylaşabilir misiniz?');
 const ask=rfq?(en?'Please specify the shipping line, total freight and charge basis, included/excluded local charges, transit time, destination free time, ETD, ETA, cut-off and validity.':'Hat, toplam navlun ve fiyat kapsamı, dahil/hariç yerel masraflar, transit süre, varış free time, ETD, ETA, cut-off ve teklif geçerliliğini belirtmenizi rica ederiz.'):product?(en?'Please include unit price, currency, MOQ, lead time, delivery terms and quotation validity.':'Birim fiyat, para birimi, minimum sipariş, termin, teslim koşulu ve teklif geçerliliğini belirtmenizi rica ederiz.'):loading?(en?'Please confirm availability and any required instructions.':'Araç/konteyner uygunluğu ve gerekli talimatları teyit edin.'):'';
 return {subject:subject.replace(/[\r\n]+/g,' '),body:[en?'Dear '+(v.person||'Team')+',':(v.person?v.person+' Merhaba,':'Merhaba,'),intro,rows.join('\n'),ask,en?'Best regards,\nBirsen Kimya Foreign Trade Department':'İyi çalışmalar,\nBirsen Kimya Dış Ticaret Departmanı'].filter(Boolean).join('\n\n')}
}
function mailto(to,subject,body){return 'mailto:'+encodeURIComponent(to).replace(/%40/g,'@')+'?subject='+encodeURIComponent(subject.replace(/[\r\n]+/g,' '))+'&body='+encodeURIComponent(body.replace(/\r?\n/g,'\r\n'))}
// Shipment choices come from current authorized records. A port is linked to a destination country, not inferred from its geographic location.
const routeKey=v=>norm(v).replace(/[^a-z0-9]+/g,'');
const countryAliases={nigeria:'nijerya',ghana:'gana',guinea:'gine',iraq:'irak',egypt:'misir',turkey:'turkiye',bangladesh:'banglades',india:'hindistan',indonesia:'endonezya',malaysia:'malezya',thailand:'tayland',philippines:'filipinler',tanzania:'tanzanya',ethiopia:'etiyopya',zambia:'zambiya',zimbabwe:'zimbabve',lebanon:'lubnan',syria:'suriye',jordan:'urdun',netherlands:'hollanda',bulgaria:'bulgaristan',unitedarabemirates:'bae',uae:'bae',saudiarabia:'suudiarabistan'};
const routeCountry=v=>countryAliases[routeKey(v)]||routeKey(v);
const sortedUnique=(values,key=routeKey)=>{const m=new Map();for(const x of values.map(str).filter(Boolean)){const k=key(x);if(k&&!m.has(k))m.set(k,x)}return [...m.values()].sort((a,b)=>a.localeCompare(b,'tr'))};
const validCount=v=>Number.isSafeInteger(Number(v))&&Number(v)>0&&Number(v)<=999?Number(v):null;
const equipmentName=v=>str(v).replace(/(\d+)\s*['’′]\s*/g,'$1 ').replace(/\s+/g,' ').toUpperCase();
function shipmentOptions(data){
 const get=k=>Array.isArray(data[k])?data[k]:[];
 const documents=get('documents').filter(d=>!d.deletedAt&&!d.__example),orders=get('orders').filter(o=>!o.deletedAt),quotes=get('quotes'),customers=get('customers'),ports=get('ports');
 const routes=[...ports,...orders,...quotes,...documents,...customers];
 const countries=sortedUnique(routes.map(x=>x.country),routeCountry);
 const destinations=country=>routeCountry(country)?sortedUnique(routes.filter(x=>routeCountry(x.country)===routeCountry(country)).map(x=>x.port)):[];
 const origins=sortedUnique(['Mersin','Ambarlı','Yarımca','Derince','Gemlik','İzmir','Aliağa','İskenderun',...documents.map(d=>d.loadingPort),...orders.map(o=>o.loadingPort)]);
 const equipment=sortedUnique(['20 DC','40 DC','40 HC','20 RF','40 RF','45 HC',...orders.map(o=>o.containerType),...documents.map(d=>d.containerType),...quotes.map(q=>quoteParts(q).type)].map(equipmentName));
 const counts=[...new Set([...Array.from({length:40},(_,i)=>i+1),...orders.map(o=>o.containerCount),...documents.map(d=>d.containerCount),...quotes.map(q=>quoteParts(q).count)].map(validCount).filter(Boolean))].sort((a,b)=>a-b).map(String);
 const products=sortedUnique([...get('products').map(p=>p.name),...documents.flatMap(d=>(Array.isArray(d.items)?d.items:[]).map(i=>i.name))]);
 const references=[...orders.filter(o=>str(o.no)).map(o=>({key:'order:'+o.id,ref:str(o.no),company:str(o.company),country:str(o.country),port:str(o.port),origin:str(o.loadingPort),equipment:equipmentName(o.containerType),count:validCount(o.containerCount),date:str(o.loading),cargo:'',weight:null,kind:'order'})),...documents.filter(d=>str(d.reference)).map(d=>{
  const linked=orders.find(o=>o.id===d.sourceOrderId),items=Array.isArray(d.items)?d.items.filter(i=>str(i.name)||str(i.qty)||str(i.price)):[],names=sortedUnique(items.map(i=>i.name));
  const total=items.length&&items.every(i=>str(i.qty)&&Number.isFinite(Number(i.qty))&&Number(i.qty)>0)?items.reduce((a,i)=>a+Number(i.qty),0):null;
  return {key:'document:'+d.id,ref:str(d.reference),company:str(d.company),country:str(d.country),port:str(d.port),origin:str(d.loadingPort),equipment:equipmentName(d.containerType),count:validCount(d.containerCount),date:str(linked?.loading),cargo:names.join(', '),weight:total,kind:d.purpose==='proforma'?'proforma':'document'}
 })].filter(r=>r.key&&!r.key.endsWith(':undefined'));
 const weights=[...new Set([1,5,10,15,20,22,23,24,25,26,27,28,30,40,48,50,52,54,56,60,72,75,78,80,100,104,108,120,130,156].map(x=>x*1000).concat(references.map(x=>x.weight).filter(x=>Number.isFinite(x)&&x>0)))].sort((a,b)=>a-b);
 return {countries,destinations,origins,equipment,counts,products,references,weights};
}
function selectable(items,value,placeholder,{custom=true,customPlaceholder='',match=routeKey}={}){
 const wrap=E('div','bk-mail-choice'),pick=E('select'),other=input('',customPlaceholder);other.setAttribute('aria-label',customPlaceholder||tr('Özel değer','Custom value'));const CUSTOM='__bk_custom_value__';other.hidden=true;other.disabled=true;wrap.append(pick,other);
 let opts=[];
 function sync(){other.hidden=pick.value!==CUSTOM;other.disabled=other.hidden;if(other.hidden)other.value=''}
 function set(v){v=str(v);const hit=opts.find(([x])=>x===v)||opts.find(([x])=>match(x)===match(v)&&v);if(hit){pick.value=hit[0];sync()}else if(v&&custom){pick.value=CUSTOM;sync();other.value=v}else{pick.value='';sync()}}
 function fill(items,want=''){opts=items.map(x=>Array.isArray(x)?[str(x[0]),str(x[1])]:[str(x),str(x)]).filter(([v])=>v&&v!==CUSTOM);pick.replaceChildren();const blank=E('option','',placeholder);blank.value='';pick.append(blank);for(const [v,label] of opts){const x=E('option','',label);x.value=v;pick.append(x)}if(custom){const x=E('option','',tr('Diğer / elle gir','Other / manual'));x.value=CUSTOM;pick.append(x)}set(want)}
 pick.addEventListener('change',sync);
 Object.defineProperty(wrap,'value',{get:()=>pick.value===CUSTOM?other.value:pick.value,set});
 wrap.fill=fill;wrap.select=pick;fill(items,value);return wrap;
}
function mailView(seed){
 if(!sales())return;
 const ctx=window.BK?.helpContext?.()||{},form=$('#editForm'),f=k=>str(form?.querySelector('[name="'+k+'"]')?.value),combo=k=>{const value=f(k);return value==='__custom__'?f(k+'_custom'):value};
 const from=arr('ports').find(x=>x.port===selectedPort),q=drawer?.type==='quotes'?drawer.original||{}:{};
 const destination=seed.port||combo('port')||(ctx.page==='quotes'&&ctx.quotesTab==='quotes'?from?.port:'')||'',countryName=seed.country||combo('country')||(ctx.page==='quotes'&&ctx.quotesTab==='quotes'?from?.country:'')||'';
 const type=select([['freight',tr('Navlun fiyat talebi','Freight request')],['product',tr('Ürün fiyat talebi','Product RFQ')],['followup',tr('Teklif takibi','Quotation follow-up')],['payment',tr('Ödeme hatırlatması','Payment reminder')],['loading',tr('Yükleme koordinasyonu','Loading coordination')]],seed.kind||'freight'),lang=select([['tr','Türkçe'],['en','English']],seed.lang||'tr');
 const data=shipmentOptions({ports:arr('ports'),orders:arr('orders'),quotes:arr('quotes'),documents:arr('documents'),customers:arr('customers'),products:arr('products')});
 const choose=tr('Seçiniz','Select'),other=tr('Yeni değer girin','Enter a new value'),weightValue=x=>String(x)+' kg',weightChoices=data.weights.map(x=>[weightValue(x),money(x/1000)+' '+tr('ton','MT')+' · '+money(x)+' kg']);
 const initialCountry=data.countries.find(x=>routeCountry(x)===routeCountry(countryName))||countryName;
 const contact=select([['',tr('Alıcıyı seçin veya elle girin','Select or enter recipient')]],''),recipient=input('', 'name@company.com','email'),person=input(''),
 origin=selectable(data.origins,seed.origin||f('loadingPort')||'',choose,{customPlaceholder:other}),
 country=selectable(data.countries.map(x=>[x,countryDisplay(x)]),initialCountry,choose,{customPlaceholder:other,match:routeCountry}),
 port=selectable(data.destinations(initialCountry),destination,choose,{customPlaceholder:other}),
 equipment=selectable(data.equipment,equipmentName(seed.equipment||combo('containerType')||quoteParts(q).type||''),choose,{customPlaceholder:other}),
 count=selectable(data.counts,seed.count||f('containerCount')||quoteParts(q).count||'',choose,{customPlaceholder:tr('Konteyner adedi','Container count')}),
 cargo=selectable([['Yem katkı maddeleri','Yem katkı maddeleri / Feed additives'],['Premix','Premix'],['Hayvan yemi','Hayvan yemi / Animal feed'],['Hammadde','Hammadde / Raw materials'],...sortedUnique([...data.products,...data.references.map(r=>r.cargo)]).filter(x=>!['yemkatkimaddeleri','premix','hayvanyemi','hammadde'].includes(routeKey(x))).map(x=>[x,x])],'',choose,{customPlaceholder:tr('Yük tanımı','Cargo description')}),
 weight=selectable(weightChoices,'',choose,{customPlaceholder:tr('Örn. 26500 kg toplam','E.g. 26500 kg total')}),
 date=input(seed.date||f('loading')||'','','date'),notes=area('',3),subject=input(''),message=area('',12);
 const reference=selectable(data.references.map(r=>[r.key,[r.ref,r.company,r.country,r.kind==='proforma'?tr('Proforma','Quotation'):r.kind==='order'?tr('Lojistik','Logistics'):tr('Evrak','Documents')].filter(Boolean).join(' · ')]),'',tr('Sipariş seç veya boş bırak','Select an order or leave blank'),{custom:false,match:x=>String(x)});
 const referenceLabel=field(tr('Kayıtlı sipariş / evrak (isteğe bağlı)','Saved order / document (optional)'),reference);reference.select.setAttribute('aria-label',tr('Kayıtlı sipariş / evrak','Saved order / document'));
 const manualRef=selectable(sortedUnique(data.references.map(r=>r.ref)),seed.reference||f('no')||'',tr('Referans seçiniz','Select reference'),{customPlaceholder:tr('Yeni referans','New reference')});
 const cargoEnglish={'Yem katkı maddeleri':'Feed additives','Hayvan yemi':'Animal feed','Hammadde':'Raw materials'};
 function fillDestination(want=''){port.fill(data.destinations(country.value),want)}
 function applyReference(){const row=data.references.find(x=>x.key===reference.value);if(!row)return;country.value=row.country;fillDestination(row.port);origin.value=row.origin;equipment.value=row.equipment;count.value=row.count||'';cargo.value=row.cargo;weight.value=row.weight?weightValue(row.weight):'';date.value=/^\d{4}-\d{2}-\d{2}$/.test(row.date)?row.date:'';manualRef.value=row.ref;refreshDraft()}
recipient.maxLength=254;person.maxLength=100;subject.maxLength=250;message.maxLength=5000;const info=E('p','bk-ops-note',''),grid=E('div','bk-feedback-grid');
 const contacts=arr('contacts').flatMap(c=>contactEmails(c.email).map(email=>({label:[c.company,c.name,email].filter(Boolean).join(' · '),email,person:c.name||'',company:c.company||'',kind:'freight'})));
 const customers=arr('customers').flatMap(c=>contactEmails(c.email).map(email=>({label:[c.company,c.person,email].filter(Boolean).join(' · '),email,person:c.person||'',company:c.company||'',kind:'customer'})));
 let choices=[];function fillContacts(){const list=['freight','loading'].includes(type.value)?contacts:customers;choices=list;contact.replaceChildren(E('option','','— '+tr('Kayıtlı alıcı seç','Choose saved recipient')+' —'));contact.firstChild.value='';for(const [i,c] of list.entries()){const opt=E('option','',c.label);opt.value=String(i);contact.append(opt)}const forwarder=seed.forwarder||f('forwarder')||q.company||'';if(forwarder&&['freight','loading'].includes(type.value)){const found=list.map((c,i)=>[c,i]).filter(([c])=>norm(c.company)===norm(forwarder));if(found.length===1){contact.value=String(found[0][1]);recipient.value=found[0][0].email;person.value=found[0][0].person}}}
 let edited=false,stale=false;function refreshDraft(){if(!edited){regenerate();return}stale=true;info.textContent=tr('Bilgiler değişti. Düzenlediğiniz metin korunuyor; gerekirse taslağı yeniden oluşturun.','Details changed. Your edits are preserved; regenerate if needed.')}
 function regenerate(){edited=false;stale=false;const draft=mailText({kind:type.value,lang:lang.value,person:person.value,origin:origin.value,country:country.value,port:port.value,equipment:equipment.value,count:count.value,cargo:lang.value==='en'?(cargoEnglish[cargo.value]||cargo.value):cargo.value,weight:weight.value,date:date.value,reference:manualRef.value,notes:notes.value});subject.value=draft.subject;message.value=draft.body;info.textContent=tr('Taslak oluşturuldu. Konu ve metni düzenleyebilirsiniz.','Draft generated. You can edit subject and message.')}
 type.onchange=()=>{recipient.value='';person.value='';fillContacts();refreshDraft()};lang.onchange=refreshDraft;contact.onchange=()=>{const c=contact.value===''?null:choices[Number(contact.value)];if(c){recipient.value=c.email;person.value=c.person;refreshDraft()}};
 grid.append(field(tr('E-posta türü','Email type'),type),field(tr('Dil','Language'),lang));body.append(grid,field(tr('Kayıtlı forwarder / müşteri','Saved forwarder / customer'),contact),field(tr('Alıcı e-posta (tek adres)','Recipient email (one address)'),recipient),field(tr('İlgili kişi','Contact person'),person));const details=E('details','bk-feedback-detail');details.open=true;details.append(E('summary','',tr('Talep / sevkiyat bilgileri','Request / shipment details')),referenceLabel,p(tr('Bir sipariş seçerseniz kayıtlı bilgiler aktarılır. Yeni talepte alanları listeden seçin.','Choose a saved order to fill its details, or select fields for a new request.')));const inputs=E('div','bk-feedback-grid');for(const [l,x] of [[tr('Yükleme limanı','Origin port'),origin],[tr('Ülke','Country'),country],[tr('Varış limanı','Destination port'),port],[tr('Konteyner tipi','Equipment'),equipment],[tr('Adet','Count'),count],[tr('Ürün / yük','Cargo'),cargo],[tr('Miktar','Quantity'),weight],[tr('Yükleme tarihi','Loading date'),date],[tr('Referans','Reference'),manualRef ]]){if(x.select instanceof HTMLSelectElement)x.select.setAttribute('aria-label',l);inputs.append(field(l,x))}details.append(inputs,field(tr('Ek açıklama','Additional details'),notes),B(tr('Bilgilerden taslak oluştur','Generate draft'),regenerate));body.append(details,field(tr('Konu','Subject'),subject),field(tr('E-posta metni','Email body'),message),info);
 reference.addEventListener('change',applyReference);
 country.addEventListener('input',()=>{fillDestination('');refreshDraft()});country.addEventListener('change',()=>{if(!data.destinations(country.value).some(v=>routeKey(v)===routeKey(port.value)))fillDestination('');refreshDraft()});
 for(const x of [person,origin,port,equipment,count,cargo,weight,date,manualRef,notes]){x.addEventListener('input',refreshDraft);x.addEventListener('change',refreshDraft)}
 for(const x of [subject,message])x.addEventListener('input',()=>{edited=true});

 const tools=E('div','bk-ops-buttons');
 function verify(){if(!valid()||!sales())return false;if(count.value&&!validCount(count.value)){info.textContent=tr('Konteyner adedi pozitif bir tam sayı olmalıdır.','Container count must be a positive whole number.');return false}if(stale&&!confirm(tr('Talep bilgileri değişti. Düzenlediğiniz mevcut e-posta metniyle devam edilsin mi?','Details changed. Continue with your edited email text?')))return false;const addr=recipient.value.trim();if(contactEmails(addr).length!==1||contactEmails(addr)[0]!==addr||!recipient.checkValidity()||!str(subject.value)||!str(message.value)){info.textContent=tr('Geçerli tek alıcı, konu ve mesaj girin.','Enter one valid recipient, subject and message.');return false}return true}
 const options=document.createElement('div'),read=window.BKOutlook?.copyOptions(options);
 const direct=B(tr('Panelden gönder','Send from panel'),async()=>{if(!verify())return;if(!window.BKOutlook){info.textContent=tr('E-posta bağlantısı hazır değil.','Email integration is not ready.');return}const opts=read?.(recipient.value);if(!opts)return;direct.disabled=true;try{await window.BKOutlook.send(recipient.value.trim(),subject.value,message.value,opts);info.textContent=tr('SMTP sunucusu gönderimi kabul etti. Teslimat ayrıca teyit edilmelidir.','SMTP server accepted the send. Delivery must be verified separately.');toast(info.textContent)}catch(e){info.textContent=e.message;if(e.definite!==false)direct.disabled=false}},true);direct.classList.add('bk-rfq-send');tools.append(direct);
 tools.append(B(tr('Outlook / e-postada aç','Open in Outlook / mail'),()=>{if(!verify())return;const baseUrl=mailto(recipient.value.trim(),subject.value,message.value);const uri=read?window.BKOutlook.draftUrl(baseUrl,read(recipient.value)):baseUrl;if(!uri)return;if(uri.length>7000){info.textContent=tr('Taslak bağlantı için çok uzun. Metni kopyalayıp Outlook Web’de yapıştırın.','Draft too long. Copy and paste into Outlook Web.');return}location.href=uri;info.textContent=tr('E-posta uygulamasının açılması istendi. Taslağı kontrol edip Outlook’ta gönderin.','Requested opening of your email app. Review the draft and send in Outlook.')},true),B(tr('Taslağı kopyala','Copy draft'),async()=>{if(!valid())return;try{await navigator.clipboard.writeText('To: '+recipient.value+'\nSubject: '+subject.value+'\n\n'+message.value);info.textContent=tr('Taslak kopyalandı.','Draft copied.')}catch{message.focus();message.select();info.textContent=tr('Metni elle kopyalayın.','Copy the selected text manually.')}}));
 const web=E('a','btn',tr('Outlook Web aç','Open Outlook Web'));web.href='https://outlook.office.com/mail/';web.target='_blank';web.rel='noopener noreferrer';tools.append(web);
 const mailAlternatives=window.BKOutlook.alternatives(...Array.from(tools.children).filter(x=>x!==direct));
 body.append(options,tools,mailAlternatives.parentNode);
 fillContacts();regenerate()
}
function salesSummary(docs,calc,dimension){
 const grouped=new Map(),get=k=>{if(!grouped.has(k))grouped.set(k,{key:k,kg:0,known:0,missing:0,currencies:new Map(),orders:0});return grouped.get(k)};
 for(const d of docs){let c;try{c=calc(d)}catch{c=null}const rows=c?.rows||[];const currency=str(d.currency)||'Belirtilmemiş';
  if(dimension==='product'){const seen=new Set();for(const x of rows){const g=get(str(x.name)||'İsimsiz ürün');if(!seen.has(g.key)){g.orders++;seen.add(g.key)}if(Number.isFinite(x.qty)&&x.qty>0){g.kg+=x.qty;g.known++}else g.missing++;if(Number.isFinite(x.amount)&&x.qty>0&&Number.isFinite(x.price)&&x.price>=0)g.currencies.set(currency,(g.currencies.get(currency)||0)+x.amount)}}
  else{const g=get(str(d[dimension])||'Belirtilmemiş');g.orders++;if(rows.length&&rows.every(x=>Number.isFinite(x.qty)&&x.qty>0)){g.kg+=rows.reduce((s,x)=>s+x.qty,0);g.known++}else g.missing++;if(rows.length&&rows.every(x=>Number.isFinite(x.qty)&&x.qty>0&&Number.isFinite(x.price)&&x.price>=0)&&Number.isFinite(c.total))g.currencies.set(currency,(g.currencies.get(currency)||0)+c.total)}
 }
 return [...grouped.values()].sort((a,b)=>b.kg-a.kg||a.key.localeCompare(b.key,'tr'))
}
function salesView(){
 if(!sales())return;const records=arr('documents').filter(d=>!d.__example&&!d.deletedAt&&(d.purpose==='order'||d.archivedAt&&d.purpose!=='proforma')),dateOf=d=>str(d.invoiceDate||d.orderDate),years=[...new Set(records.map(d=>dateOf(d).slice(0,4)).filter(x=>/^20\d\d$/.test(x)))].sort().reverse();
 const year=select([['all',tr('Tüm kayıtlı dönem','All recorded periods')],...years.map(y=>[y,y])],'all'),dim=select([['country',tr('Ülke','Country')],['company',tr('Müşteri','Customer')],['product',tr('Ürün','Product')]],'country'),grid=E('div','bk-feedback-grid'),results=E('div','bk-ops-results');grid.append(field(tr('Yıl','Year'),year),field(tr('Gruplama','Group by'),dim));body.append(grid,results,p(tr('Kesin siparişler ve arşiv kayıtları; proformalar hariç. Satış tutarları para birimlerine göre ayrı gösterilir. Ürün bazında tutar ürün satırıdır; navlun ve manuel toplam dahil değildir. Ödeme/teslim teyidi değildir.','Confirmed orders and archive; excludes proformas. Currencies separate. Product amounts exclude freight and manual totals. Not payment/delivery confirmation.')));
 function draw(){results.replaceChildren();const ds=records.filter(d=>year.value==='all'||dateOf(d).startsWith(year.value));const groups=salesSummary(ds,d=>window.BK.calcDoc(d),dim.value);results.append(E('h3','',ds.length+' '+tr('kesin sipariş','confirmed orders')));if(!groups.length)results.append(p(tr('Kayıt bulunamadı.','No records found.')));for(const g of groups){const card=E('div','bk-ops-result');card.append(E('b','',dim.value==='country'?countryDisplay(g.key):g.key),E('strong','',g.known?money(g.kg/1000)+' ton':'—'),p(g.orders+' '+tr('sipariş','orders')+' · '+tr('Eksik miktar kaydı: ','Missing quantity: ')+g.missing));for(const [cur,amount] of g.currencies)card.append(p(tr('Hesaplanabilen bedel: ','Known amount: ')+money(amount)+' '+cur));results.append(card)}
 const finances=window.BKReports?.financialRows(ds)||[];if(finances.length){const box=E('section','bk-feedback-detail');box.append(E('h3','',tr('Para birimi bazında kâr','Profit by currency')));for(const f of finances)box.append(p(f.currency+': '+money(f.profit)+' · '+f.profitKnown+'/'+f.orders+' '+tr('hesaplanabilir sipariş','calculable orders')));results.append(box)}}
 year.onchange=dim.onchange=draw;draw()
}
function trainingView(){
 if(window.BKTraining){window.BKTraining.render(body,{valid,close});return}
 body.append(p(tr('Eğitim merkezi yüklenemedi. Sayfayı yenileyin.','Training center could not load. Refresh the page.')));
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ops-open]');if(!b)return;e.preventDefault();e.stopPropagation();open(b.dataset.opsOpen)},true);
window.BKOperations={open,close,mailText,mailto,groupsFor,compareRows,salesSummary};
})();