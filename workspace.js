(function workspaceExtension(){
'use strict';
const carrierChoices=['MSC','MAERSK','CMA CGM','HAPAG-LLOYD','COSCO','OOCL','EVERGREEN','ONE','HMM','YANG MING','PIL','ZIM','ARKAS','TURKON','AKKON','SEALEAD','MILAHA','EMIRATES SHIPPING LINE','RCL','WAN HAI','SITC','GEZAIRI','UNIGLOBAL','ARH LINE','MLH','MHL LOGISTIC'];
const countryChoices=['Nijerya','Yemen','Irak','Gana','Kenya','Uganda','Tanzanya','Senegal','Gambiya','Sierra Leone','Gine','Sudan','Mısır','Ürdün','Pakistan','Bangladeş','Nepal','Sri Lanka','Hindistan','Etiyopya','Zambiya','Zimbabve','Madagaskar','Endonezya','Malezya','Vietnam','Filipinler','Tayland','Kamboçya','Lübnan','Suriye','Türkiye'];
const bagChoices=['Birsen Enzim','Birsen Kırmızı Tavuk','Birsen Mavi','Birsen Mavi Balık','Birsen Sarı Tavuk','Birsen Turuncu','Birsen Yeşil Tavuk','Birtox','Bregan Dalgalı','Bregan Kareli','Bregan Sarı','Bregan Siyah','Bregan Tüylü','Marshal Tox','Salcatch'];
const stages=['Yeni aday','İletişim kuruldu','Numune / teknik görüşme','Teklif hazırlanıyor','Teklif gönderildi','Pazarlık','Kazanıldı','Kaybedildi','Beklemede'];
const currencies=['USD','EUR','GBP','TRY'];
const terms=['EXW','FCA','FOB','CFR','CIF','CPT','CIP','DAP','DPU','DDP','FAS'];
const units=['20 DC','40 DC','20 FT','40 FT','40 HC','45 HC','TIR','LCL','AIR'];
const isSales=()=>['admin','editor'].includes(memberRole);
const canWrite=isSales;
const clean=v=>String(v??'').trim();
const distinct=a=>[...new Map(a.map(clean).filter(Boolean).map(x=>[x.toLocaleUpperCase('tr'),x])).values()].sort((a,b)=>a.localeCompare(b,'tr'));
const numeric=v=>clean(v)===''?null:(Number.isFinite(Number(v))?Number(v):null);
const n0=v=>numeric(v)??0;
const round=(n,d=2)=>Math.round((n+Number.EPSILON)*10**d)/10**d;
const fnum=v=>v===null||v===undefined?'—':new Intl.NumberFormat(window.BKI18n?.locale?.()||'tr-TR',{maximumFractionDigits:3}).format(v);
const amt=(v,c='USD')=>v===null||v===undefined?'—':new Intl.NumberFormat(window.BKI18n?.locale?.()||'tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(v)+' '+c;
const oldFormField=formField;
let docDraft=null,docDirty=false,docRev=null,docTab='main',crmTab='customers',crmQuery='',docQuery='',productQuery='',salesCurrency='USD',catalogCountry='';
const customerName=c=>clean(c?.company||c?.name);
const customerById=x=>state.customers.find(c=>c.id===x);
const products=()=>state.products||[];
const salesKinds=['documents','doc_settings','customers','opportunities','products','crm_activities'];
const countryAlias={nigeria:'nijerya',egypt:'mısır',turkey:'türkiye',turkiye:'türkiye',jordan:'ürdün',iraq:'ırak',ghana:'gana',senegal:'senegal',gambia:'gambiya',thegambia:'gambiya',tanzania:'tanzanya',ethiopia:'etiyopya',guinea:'gine',zambia:'zambiya',zimbabwe:'zimbabve',madagascar:'madagaskar',bangladesh:'bangladeş',india:'hindistan',indonesia:'endonezya',malaysia:'malezya',thailand:'tayland',philippines:'filipinler',cambodia:'kamboçya',lebanon:'lübnan',syria:'suriye'};const countryKey=v=>{const s=String(v??'').trim().toLocaleLowerCase('en-US').replace(/\s+/g,'');return countryAlias[s]||s};

// CRM geography is derived from the country; old manual region values are not used for filtering.
const crmRegionCodes=[
 ['Afrika','Africa','DZ AO BJ BW BF BI CM CV CF TD KM CG CD DJ EG GQ ER SZ ET GA GM GH GN GW CI KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW EH RE YT SH'],
 ['Asya','Asia','AF AM AZ BH BD BT BN KH CN CY GE HK IN ID IR IQ IL JP JO KZ KW KG LA LB MO MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM AE UZ VN YE'],
 ['Avrupa','Europe','AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GI GR GG HU IS IE IM IT JE XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA AX FO SJ'],
 ['Kuzey Amerika','North America','AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US AI AW BM BQ VG KY CW GL GP MQ MS PR BL MF SX PM TC VI'],
 ['Güney Amerika','South America','AR BO BR CL CO EC GY PY PE SR UY VE FK GF GS'],
 ['Okyanusya','Oceania','AU NZ FJ KI MH FM NR PW PG WS SB TO TV VU AS CK GU NC NU NF MP PN PF TK WF']
];
const crmGeoKey=v=>String(v??'').normalize('NFD').toLocaleLowerCase('en-US').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
const crmRegionMap=new Map();
for(const [region,,codes] of crmRegionCodes){
 for(const code of codes.split(' ')){
  crmRegionMap.set(crmGeoKey(code),region);
  for(const lang of ['tr','en'])try{const name=new Intl.DisplayNames([lang],{type:'region'}).of(code);if(name)crmRegionMap.set(crmGeoKey(name),region)}catch{}
 }
}
for(const [region,names] of [
 ['Afrika','Nijerya|Nigeria|Gana|Ghana|Kenya|Uganda|Tanzanya|Tanzania|Senegal|Gambiya|Gambia|Sierra Leone|Gine|Guinea|Sudan|Mısır|Egypt|Etiyopya|Ethiopia|Zambiya|Zambia|Zimbabve|Zimbabwe|Madagaskar|Madagascar|Mali|Fildişi Sahili|Ivory Coast|Güney Afrika|South Africa|Demokratik Kongo Cumhuriyeti|Kongo|Cezayir|Fas|Tunus|Libya'],
 ['Asya','Yemen|Irak|Iraq|Erbil|Ürdün|Jordan|Pakistan|Bangladeş|Bangladesh|Nepal|Sri Lanka|Hindistan|India|Endonezya|Indonesia|Malezya|Malaysia|Vietnam|Viet Nam|Filipinler|Philippines|Tayland|Thailand|Kamboçya|Cambodia|Lübnan|Lebanon|Suriye|Syria|Türkiye|Turkey|Afganistan|Afghanistan|Laos|Myanmar|Çin|China|Japonya|Japan|BAE|UAE|Suudi Arabistan|Saudi Arabia'],
 ['Avrupa','Hollanda|Netherlands|Bulgaristan|Bulgaria|Almanya|Germany|İngiltere|England|United Kingdom|UK|Rusya|Russia|Fransa|France|İtalya|Italy|Yunanistan|Greece'],
 ['Kuzey Amerika','ABD|USA|United States|Amerika Birleşik Devletleri|Kanada|Canada|Meksika|Mexico'],
 ['Güney Amerika','Brezilya|Brazil|Arjantin|Argentina|Kolombiya|Colombia|Şili|Chile'],
 ['Okyanusya','Avustralya|Australia|Yeni Zelanda|New Zealand']
])for(const name of names.split('|'))crmRegionMap.set(crmGeoKey(name),region);
const crmRegionFor=country=>crmRegionMap.get(crmGeoKey(country))||'Belirtilmedi';
const crmRegionLabel=region=>{const row=crmRegionCodes.find(x=>x[0]===region);return row?ui(row[0],row[1]):ui('Belirtilmedi','Unspecified')};

const countryList=()=>distinct([...countryChoices,...state.ports.map(x=>x.country),...state.orders.map(x=>x.country),...(state.customers||[]).map(x=>x.country)].filter(x=>clean(x).length>=2));
const portsFor=(country,current='',onlyMaster=false)=>distinct([...state.ports.filter(x=>countryKey(x.country)===countryKey(country)).map(x=>x.port),...(!onlyMaster?state.orders.filter(x=>countryKey(x.country)===countryKey(country)).map(x=>x.port):[]),current]);
const carriers=()=>distinct([...carrierChoices,...state.orders.map(x=>x.line),...state.quotes.map(x=>x.line)]);
const forwarders=()=>distinct([...state.contacts.map(x=>x.company),...state.orders.map(x=>x.forwarder),...state.quotes.map(x=>x.company)]);
const routeOptionLabel=(name,value)=>name==='country'?countryDisplay(value):name==='port'?portDisplay(value):value;
const combo=(name,values,value,placeholder='Seçiniz',custom=true,required=false)=>{const list=distinct([...values,value]);return `<select name="${esc(name)}" data-combo="${esc(name)}"${required?' required':''}><option value="">${esc(placeholder)}</option>${list.map(x=>`<option value="${esc(x)}"${x===clean(value)?' selected':''}>${esc(routeOptionLabel(name,x))}</option>`).join('')}${custom?'<option value="__custom__">+ Diğer / yeni değer</option>':''}</select>${custom?`<input class="combo-custom" name="${esc(name)}_custom" placeholder="Yeni değer yazın" hidden disabled>`:''}`};
const customSelect=(name,pairs,value,placeholder='Seçiniz',attr='')=>`<select name="${esc(name)}" ${attr}><option value="">${esc(placeholder)}</option>${pairs.map(([v,l])=>`<option value="${esc(v)}"${String(value??'')===String(v)?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
const fieldWrap=(label,html)=>`<div class="field"><label>${esc(label)}</label>${html}</div>`;
const fieldInput=(key,label,type='text',value='',attr='')=>fieldWrap(label,`<input data-df="${esc(key)}" type="${type}" value="${esc(value)}" ${attr}>`);
const fieldSelect=(key,label,vals,value='',empty='Seçiniz')=>fieldWrap(label,`<select data-df="${esc(key)}"><option value="">${esc(empty)}</option>${distinct([...vals,value]).map(x=>`<option value="${esc(x)}"${x===clean(value)?' selected':''}>${esc(x)}</option>`).join('')}</select>`);
const fieldText=(key,label,value='')=>fieldWrap(label,`<textarea data-df="${esc(key)}" rows="2">${esc(value)}</textarea>`);
const action=(name,label,cls='',idVal='',extra='')=>`<button class="btn ${esc(cls)}" type="button" data-bk="${esc(name)}"${idVal?` data-bkid="${esc(idVal)}"`:''} ${extra}>${esc(label)}</button>`;
const tableCard=(headers,rows,empty='Kayıt bulunamadı.')=>`<div class="card">${table(headers,rows,empty)}</div>`;
const gridCard=(key,columns,headers,rows,empty)=>`<div class="card">${gridTable(key,columns,headers,rows,empty)}</div>`;
const selectedQuotes=(c,p)=>state.quotes.filter(q=>countryKey(q.country)===countryKey(c)&&low(q.port)===low(p)&&numeric(q.price)!==null);
// Logistics company picker: use only records already available to the current account.
const companyNorm=v=>clean(v).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();
const companyCountry=v=>companyNorm(countryKey(v));
function orderCompanyChoices(data,allowSales){
 const rows=[],crm=[],map=new Map();
 const add=(name,country,port,source,when='',full='',aliases=[])=>{
  name=clean(name);country=clean(country);port=clean(port);if(!name)return null;
  const k=companyNorm(name)+'|'+companyCountry(country);
  let x=map.get(k);
  if(!x){x={name,country,port:'',portDate:'',portSource:'',full:clean(full)||name,aliases:[],sources:[],recent:'',preferred:false};map.set(k,x);rows.push(x)}
  x.sources=[...new Set([...x.sources,source])];
  x.aliases=[...new Set([...x.aliases,...aliases,name,full].map(clean).filter(Boolean))];
  if(when>x.recent)x.recent=when;
  if(port&&(source==='crm'||!x.preferred&&(!x.port||when>x.portDate))){x.port=port;x.portDate=when;x.portSource=source;x.preferred=source==='crm'}
  return x;
 };
 const array=v=>Array.isArray(v)?v:[];
 if(allowSales)for(const c of array(data.customers)){
  const full=customerName(c),short=clean(c.shortName);if(!full)continue;
  const ambiguous=short&&array(data.customers).some(other=>other!==c&&companyNorm(other.shortName||customerName(other))===companyNorm(short)&&companyCountry(other.country)===companyCountry(c.country)&&companyNorm(customerName(other))!==companyNorm(full));
  const name=ambiguous?full:(short||full);
  const x=add(name,c.country,c.port,'crm','',full,[full,short]);
  if(x)crm.push(x);
 }
 const matchCRM=(name,country)=>{
  if(!clean(country))return null;
  const found=[...new Set(crm.filter(c=>companyCountry(c.country)===companyCountry(country)&&c.aliases.some(n=>companyNorm(n)===companyNorm(name))))];
  return found.length===1?found[0]:null;
 };
 const historical=(r,source,when)=>{
  const hit=matchCRM(r.company,r.country);
  add(hit?.name||r.company,hit?.country||r.country,r.port,source,when,hit?.full||r.company,[r.company]);
 };
 for(const o of array(data.orders))if(!o.deletedAt)historical(o,'orders',clean(o.loading||o.etd||o.orderDate||o.eta));
 if(allowSales)for(const d of array(data.documents))if(!d.deletedAt&&!d.__example)historical(d,'documents',clean(d.invoiceDate||d.orderDate));
 return rows.sort((a,b)=>b.recent.localeCompare(a.recent)||a.full.localeCompare(b.full,'tr')||a.country.localeCompare(b.country,'tr'));
}
function orderCompanyField(label,o,req){
 const name=clean(o.company);
 if(memberRole==='viewer')return oldFormField(['company',label,'text',req],o);
 return '<div class="field wide bk-order-company"><label for="bkOrderCompany">'+esc(ui('Firma / müşteri','Company / customer'))+'</label><div class="bk-company-input-row"><input id="bkOrderCompany" name="company" type="text" value="'+esc(name)+'" placeholder="'+esc(ui('Firma adı yazın veya seçin','Enter or select a company'))+'" autocomplete="off" '+(req?'required':'')+'><button class="btn" type="button" data-company-picker-toggle aria-expanded="false" aria-controls="bkCompanyPicker">'+esc(ui('Firma seç','Select company'))+'</button></div><div id="bkCompanyPicker" class="bk-company-picker" hidden><label for="bkCompanySearch">'+esc(ui('Kayıtlı firmalarda ara','Search saved companies'))+'</label><input id="bkCompanySearch" type="search" autocomplete="off" placeholder="'+esc(ui('Firma, kısa kod, ülke veya liman','Company, short code, country or port'))+'"><div data-company-results class="bk-company-results"></div><small data-company-summary aria-live="polite"></small></div><small class="bk-company-hint">'+esc(ui('Kayıtlı firmayı seçin veya yeni firma adını doğrudan yazın.','Select a saved company or enter a new company name directly.'))+'</small></div>';
}
function companyPickerRender(){
 const box=$('#bkCompanyPicker'),list=box?.querySelector('[data-company-results]'),search=$('#bkCompanySearch');if(!box||!list||!search||drawer?.type!=='orders'||memberRole==='viewer')return;
 const q=companyNorm(search.value),tokens=q.split(' ').filter(Boolean),all=orderCompanyChoices(state,isSales()),hits=all.filter(c=>tokens.every(t=>companyNorm([c.name,c.full,c.country,c.port,...c.aliases].join(' ')).includes(t)));
 // Use buttons and textContent, never inject company data as markup.
 list.replaceChildren();const shown=hits.slice(0,30);
 for(const c of shown){
  const b=document.createElement('button');b.type='button';b.className='bk-company-choice';
  const top=document.createElement('strong');top.textContent=c.full===c.name?c.name:c.name+' · '+c.full;
  const meta=document.createElement('small');meta.textContent=[c.country,c.port?((c.preferred?ui('Tercih edilen liman','Preferred port'):ui('Kayıtlı liman','Saved port'))+': '+c.port):'',c.sources.includes('crm')?'CRM':c.sources.includes('orders')?ui('Lojistik','Logistics'):ui('Evrak','Documents')].filter(Boolean).join(' · ');
  b.append(top,meta);b.addEventListener('click',()=>applyOrderCompany(c));list.append(b);
 }
 const note=box.querySelector('[data-company-summary]');if(note)note.textContent=hits.length?(hits.length>30?ui('İlk 30 firma gösteriliyor. Aramayı daraltın.','Showing first 30 companies. Narrow your search.'):hits.length+' '+ui('firma bulundu.','companies found.')):ui('Kayıtlı firma bulunamadı. Firma adını elle yazabilirsiniz.','No saved company found. You can enter the company name manually.');
}
function companyPickerOpen(open,query='',focus=false){
 const box=$('#bkCompanyPicker'),toggle=$('[data-company-picker-toggle]'),search=$('#bkCompanySearch');if(!box||!toggle||!search)return;
 box.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
 if(open){search.value=query;companyPickerRender();if(focus)search.focus()}
}
function applyOrderCompany(c){
 if(!session||drawer?.type!=='orders'||memberRole==='viewer')return;
 const input=$('#bkOrderCompany');if(!input||!clean(c.name))return;
 const priorCountry=getCombo('country'),priorPort=getCombo('port'),oldQuote=$('#editForm [data-order-quote]')?.value||'';
 input.value=c.name;
 if(c.country){
  setOrderCompanyCombo('country',c.country);
  const port=c.port||(companyCountry(priorCountry)===companyCountry(c.country)?priorPort:'');
  updateComboList('port',portsFor(c.country,port),port,true);
  setOrderCompanyCombo('port',port);
 }else if(c.port&&priorCountry){updateComboList('port',portsFor(priorCountry,c.port),c.port,true);setOrderCompanyCombo('port',c.port)}
 updateQuoteChoice();companyPickerOpen(false);
 const quoteChanged=oldQuote&&!$('#editForm [data-order-quote]')?.value;
 if(quoteChanged)toast(ui('Firma ve varış bilgileri aktarıldı. Önceki navlun teklifini yeniden kontrol edin.','Company and destination filled. Recheck the previous freight quote.'));
 $('[data-company-picker-toggle]')?.focus({preventScroll:true});
}
function setOrderCompanyCombo(name,value){
 setDrawerValue(name,value);
 const custom=$('#editForm [name="'+name+'_custom"]');if(custom){custom.hidden=true;custom.disabled=true;custom.required=false;custom.value=''}
}
document.addEventListener('click',e=>{
 if(drawer?.type!=='orders'||memberRole==='viewer')return;
 const toggle=e.target.closest?.('[data-company-picker-toggle]');
 if(toggle){e.preventDefault();const box=$('#bkCompanyPicker');companyPickerOpen(!!box?.hidden,'',true);return}
 if(!e.target.closest?.('.bk-order-company'))companyPickerOpen(false);
});
document.addEventListener('input',e=>{
 if(drawer?.type!=='orders'||memberRole==='viewer')return;
 if(e.target.id==='bkOrderCompany')companyPickerOpen(true,e.target.value,false);
 else if(e.target.id==='bkCompanySearch')companyPickerRender();
});
document.addEventListener('keydown',e=>{
 if(drawer?.type!=='orders'||!e.target.closest?.('.bk-order-company'))return;
 const box=$('#bkCompanyPicker');
 if(e.key==='Escape'&&!box?.hidden){e.preventDefault();e.stopImmediatePropagation();companyPickerOpen(false);$('#bkOrderCompany')?.focus()}
 else if(e.key==='Enter'&&e.target.matches('#bkCompanySearch,#bkOrderCompany')&&!box?.hidden){e.preventDefault();e.stopPropagation();const choices=box.querySelectorAll('.bk-company-choice');if(choices.length===1)choices[0].click();else if(e.target.id==='bkOrderCompany')companyPickerOpen(false)}
},true);
function linkedOrderDocument(o){
 if(!o?.id)return null;
 const docs=(state.documents||[]).filter(d=>d.purpose==='order'&&!d.deletedAt&&(d.sourceOrderId===o.id||d.id===o.sourceDocumentId||d.id===o.documentId));
 return docs.length===1?docs[0]:null;
}
const linkedSharedFieldMap={company:'company',no:'reference',country:'country',port:'port',loadingPort:'loadingPort',containerType:'containerType',containerCount:'containerCount',orderDate:'orderDate',shippingMethod:'shippingMethod',booking:'booking',vessel:'vessel'};
function linkedOrderSharedFields(o){
 const d=linkedOrderDocument(o);if(!d||d.archivedAt||d.logisticsLinkIssue)return {};
 return Object.fromEntries(Object.entries(linkedSharedFieldMap).filter(([,k])=>d[k]!==undefined&&d[k]!==null).map(([k,v])=>[k,d[v]]));
}
function logisticsFormField(f,o){
 const [k,label,type,req]=f,kind=drawer?.type;

 if(kind==='orders'||kind==='quotes'||kind==='ports'){
   if(k==='company'&&kind==='orders')return orderCompanyField(label,o,req);
   if(k==='country')return fieldWrap(label,combo(k,kind==='quotes'?state.ports.map(p=>p.country):countryList(),o[k],'Ülke seçiniz',kind!=='quotes',!!req));
   if(k==='port'&&kind!=='ports')return fieldWrap(label,combo(k,portsFor(o.country,o.port,kind==='quotes'),o[k],'Önce ülke / liman seçiniz',kind==='orders',kind==='quotes'));
   if(k==='line')return fieldWrap('Denizyolu hattı / taşıyıcı',combo(k,carriers(),o[k],'Hat seçiniz',true));
   if(k==='forwarder'||k==='company'&&kind==='quotes')return fieldWrap('Forwarder',combo(k,forwarders(),o[k],'Forwarder seçiniz',true,!!req));
   if(k==='size'&&kind==='quotes')return fieldWrap('Konteyner tipi',combo(k,distinct([...units,...state.quotes.map(q=>quoteParts(q).type)]),o[k],'Tip seçiniz',true));
   if(k==='price'&&kind!=='ports')return fieldWrap(kind==='quotes'?(o.priceBasis==='total'?ui('Teklif fiyatı (toplam USD)','Quotation price (total USD)'):ui('Teklif fiyatı (USD) · kapsam teyidi','Quotation price (USD) · verify basis')):'Navlun fiyatı (USD)',`<div class="bk-suffix"><input name="price" inputmode="decimal" value="${esc(o.price??'')}" placeholder="3500"><span>USD</span></div>`);
   if(k==='quoteId'&&kind==='orders')return fieldWrap('Mevcut navlun teklifinden doldur',customSelect(k,selectedQuotes(o.country,o.port).map(q=>[q.id,`${q.company||''} · ${q.line||''} · ${amt(numeric(q.price))}`]),o.quoteId,'Manuel giriş / teklif seç','data-order-quote'));
 }
 if(kind==='customers'||kind==='opportunities'||kind==='crm_activities'){
   if(k==='customerId')return fieldWrap(label,customSelect(k,state.customers.map(c=>[c.id,`${customerName(c)} · ${c.country||''}`]),o[k],'Müşteri seçiniz',req?'required':''));
   if(k==='country')return fieldWrap(label,combo(k,countryList(),o[k],'Ülke seçiniz',true,!!req));
   if(k==='port')return fieldWrap(label,combo(k,portsFor(o.country,o.port),o[k],'Liman seçiniz',true));
 }
 if(kind==='products'){
   const pack=packagingFor(o,'');
   if(k==='bag')return fieldWrap(ui('Çuval','Bag'),`<select name="bag">${bagOptions(o.bag||pack.bag)}</select><div id="bkGeneralBagPreview" class="bk-general-bag-preview">${bagPreview(o.bag||pack.bag)}</div>`);
   if(k==='code')return oldFormField(f,{...o,code:o.code||o.name||''});
   if(k==='hs')return oldFormField(f,{...o,hs:o.hs||''});
   if(k==='currency')return oldFormField(f,{...o,currency:o.currency||'USD'});
   if(k==='label')return oldFormField(f,{...o,label:o.label||o.name||''});
   if(k==='labelColor')return oldFormField(f,{...o,labelColor:o.labelColor||pack.labelColor||''});
 }
 if(k==='notes'||k==='address'||k==='description'||k==='payment')return fieldWrap(label,`<textarea name="${esc(k)}" rows="3"${req?' required':''}>${esc(o[k])}</textarea>`);
 return oldFormField(f,o);
}
formField=logisticsFormField;
schemas.orders[0][1].splice(4,0,['quoteId','Navlun teklifi','text']);
schemas.orders[1][1].splice(3,0,['transitDays','Transit süre (gün)','integer']);
schemas.orders[1][1].push(['containerType','Konteyner tipi',units],['containerCount','Konteyner sayısı','integer']);
schemas.customers=[
 ['Firma bilgileri',[['company','Firma adı','text',1],['shortName','Kısa firma adı / lojistik kodu','text'],['country','Ülke','text',1],['city','Şehir','text'],['port','Tercih edilen liman','text'],['address','Adres','text'],['taxId','Vergi / NTN no','text'],['status','Müşteri durumu',['Yeni aday','Aktif müşteri','Takipte','Pasif']]]],
 ['İletişim',[['person','Yetkili kişi','text'],['email','E-posta','email'],['phone','Telefon','text'],['mobile','WhatsApp / mobil','text'],['website','Web sitesi','text']]],
 ['Takip',[['lastContact','Son görüşme','date'],['nextContact','Sonraki takip','date'],['owner','Sorumlu kişi','text'],['payment','Ödeme koşulu','text'],['incoterm','Teslim şekli',terms],['notes','Notlar','text']]]
];
const crmBaseCustomerSchema=schemas.customers;
schemas.opportunities=[
 ['Satış fırsatı',[['customerId','Müşteri','text',1],['title','Teklif / fırsat adı','text',1],['reference','Referans no','text'],['stage','Aşama',stages,1],['currency','Para birimi',currencies,1],['amount','Tahmini teklif tutarı','number'],['probability','Kazanma olasılığı (%)','integer'],['expectedDate','Tahmini kapanış','date'],['nextContact','Sonraki takip','date'],['owner','Sorumlu','text'],['notes','Notlar','text']]]
];
schemas.crm_activities=[
 ['Görüşme / faaliyet',[['customerId','Müşteri','text',1],['date','Görüşme tarihi','date',1],['channel','Kanal',['E-posta','Telefon','WhatsApp','Toplantı','Fuar','Numune','Diğer'],1],['subject','Konu','text',1],['nextContact','Sonraki takip','date'],['notes','Görüşme notu','text']]]
];
schemas.products=[
 ['Ürün bilgileri',[['code','Ürün kodu','text'],['name','Ürün adı','text',1],['hs','HS Code','text'],['category','Kategori',['Premix','Enzim','Toksin bağlayıcı','Probiyotik','Mineral','Vitamin','Yem katkısı','Diğer']],['description','Açıklama','text'],['pack','Ambalaj kg','positive'],['bag','Çuval adı',bagChoices],['label','Etiket adı','text'],['labelColor','Genel etiket rengi',['Beyaz','Sarı','Turuncu','Kırmızı','Yeşil','Mor','Pembe','Mavi']]]],
 ['Fiyatlandırma',[['currency','Para birimi',currencies,1],['cost','Birim maliyet / kg','number'],['price','Birim satış / kg','number']]]
];
schemas.shortcuts=[['Kısayol',[['name','Kısayol adı','text',1],['url','HTTPS bağlantısı','url',1],['category','Kategori',['Kargo / tracking','Forwarder','Gümrük','Banka','Müşteri','Şirket','Diğer']],['notes','Açıklama','text']]]];
Object.assign(titles,{customers:'Müşteri',opportunities:'Satış fırsatı',crm_activities:'Görüşme',products:'Ürün',shortcuts:'Kısayol'});
function normalizeRecord(kind,o,form){
 if(!o)return o;
 for(const key of ['country','port','line','company','forwarder','size','bag']){
  if(o[key]==='__custom__'){o[key]=clean(form.get(key+'_custom'));if(!o[key])throw Error('Yeni '+key+' değerini girin.')}
 }
 if(kind==='orders'){o.company=clean(o.company);if(!o.company)throw Error(ui('Firma adı girin veya kayıtlı bir firma seçin.','Enter a company name or select a saved company.'));const q=state.quotes.find(x=>x.id===o.quoteId);if(q){const a=quoteParts(q);if(countryKey(q.country)===countryKey(o.country)&&low(q.port)===low(o.port)&&low(q.company)===low(o.forwarder)&&numeric(q.price)===numeric(o.price)&&a.type===clean(o.containerType).toUpperCase()&&a.count===numeric(o.containerCount)){o.freightBasis=q.priceBasis||'legacy';if(q.origin&&!o.loadingPort)o.loadingPort=q.origin}else{o.freightBasis='legacy';o.quoteId=''}}else if(drawer?.original?.price!==o.price)o.freightBasis='legacy';}
 if(kind==='products'){o.code=clean(o.code)||clean(o.name);o.hs=clean(o.hs);o.label=clean(o.label)||clean(o.name);o.currency=o.currency||'USD'}
 if(kind==='quotes'){if(clean(o.containerCount)!==''&&(!Number.isSafeInteger(Number(o.containerCount))||Number(o.containerCount)<1))throw Error(ui('Konteyner adedi pozitif tam sayı olmalı.','Container quantity must be a positive integer.'));const q=quoteParts(o);o.size=q.type;o.containerCount=q.count??''}
 if(kind==='orders'||kind==='quotes'){
  if(clean(o.price)!==''&&numeric(o.price)===null){
    const legacy=drawer?.original?.price;
    if(String(legacy??'')!==String(o.price))throw Error('Navlun tutarını sayısal USD olarak girin. Örnek: 3500');
  } else if(numeric(o.price)!==null){
    if(numeric(o.price)<0)throw Error('Navlun fiyatı negatif olamaz.');
    o.price=numeric(o.price);o.currency='USD';
  }
  if(kind==='quotes'&&!state.ports.some(p=>countryKey(p.country)===countryKey(o.country)&&low(p.port)===low(o.port)))throw Error('Önce ülke ve limanı Navlun Teklifleri bölümünden tanımlayın.');
  if(kind==='orders'&&o.transitDays!==''&&numeric(o.transitDays)!==null&&numeric(o.transitDays)<0)throw Error('Transit süre negatif olamaz.');
 }
 if(kind==='opportunities'&&numeric(o.probability)!==null&&(numeric(o.probability)<0||numeric(o.probability)>100))throw Error('Kazanma olasılığı 0–100 arasında olmalı.');
 if(kind==='shortcuts'&&(!safeLink(o.url)||!clean(o.url).startsWith('https://')))throw Error('Geçerli bir HTTPS adresi girin.');
 if(kind==='orders'&&linkedOrderDocument(o)&&clean(o.containerCount)!==''&&(!Number.isSafeInteger(Number(o.containerCount))||Number(o.containerCount)<0||Number(o.containerCount)>40))throw Error(ui('Konteyner adedi 0–40 arasında tam sayı olmalı.','Container count must be a whole number between 0 and 40.'));
 return o;
}
function updateComboList(name,values,current,allowCustom){
 const el=$(`#editForm [name="${name}"]`);if(!el||el.tagName!=='SELECT')return;
 const list=distinct([...values,current]);el.innerHTML='<option value="">Seçiniz</option>'+list.map(x=>`<option value="${esc(x)}"${x===clean(current)?' selected':''}>${esc(routeOptionLabel(name,x))}</option>`).join('')+(allowCustom?'<option value="__custom__">+ Diğer / yeni değer</option>':'');
}
function getCombo(name){const el=$(`#editForm [name="${name}"]`);return el?.value==='__custom__'?clean($(`#editForm [name="${name}_custom"]`)?.value):clean(el?.value)}
function updateQuoteChoice(){
 const el=$('#editForm [data-order-quote]');if(!el)return;
 const value=el.value;const qs=selectedQuotes(getCombo('country'),getCombo('port'));el.innerHTML='<option value="">Manuel giriş / teklif seç</option>'+qs.map(q=>`<option value="${esc(q.id)}"${q.id===value?' selected':''}>${esc(`${q.company||''} · ${q.line||''} · ${amt(numeric(q.price))}`)}</option>`).join('');
}
function changeCombo(el){
 const name=el.dataset.combo;const custom=$(`#editForm [name="${name}_custom"]`);
 if(custom){custom.hidden=el.value!=='__custom__';custom.disabled=custom.hidden;custom.required=!custom.hidden;if(!custom.hidden)custom.focus();}
 if(name==='country'){
  const portCustom=$('#editForm [name="port_custom"]');if(portCustom){portCustom.hidden=true;portCustom.disabled=true;portCustom.required=false}
  updateComboList('port',portsFor(getCombo('country'),'',drawer?.type==='quotes'),'',drawer?.type!=='quotes');updateQuoteChoice();
 }else if(name==='port')updateQuoteChoice();
}
function setDrawerValue(name,v){
 const el=$(`#editForm [name="${name}"]`);if(!el)return;
 if(el.tagName==='SELECT'&&![...el.options].some(x=>x.value===String(v??''))){const opt=document.createElement('option');opt.value=String(v??'');opt.textContent=String(routeOptionLabel(name,v??''));el.appendChild(opt)}
 el.value=v??'';
}
function isoPlus(date,days){if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!Number.isFinite(days))return '';const d=new Date(date+'T00:00:00Z');if(!Number.isFinite(+d))return '';d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
function updateTransit(changed){
 if(drawer?.type!=='orders')return;
 const etd=$('#editForm [name="etd"]'),eta=$('#editForm [name="eta"]'),tt=$('#editForm [name="transitDays"]');if(!etd||!eta||!tt)return;
 const days=numeric(tt.value);
 if((changed==='etd'||changed==='transitDays')&&etd.value&&days!==null&&Number.isInteger(days)&&days>=0)eta.value=isoPlus(etd.value,days);
 else if(etd.value&&eta.value){const d=diff(eta.value,etd.value);if(d!==null&&d>=0)tt.value=d}
}
function selectQuote(el){
 const q=state.quotes.find(x=>x.id===el.value);if(!q)return;
 setDrawerValue('forwarder',q.company);setDrawerValue('line',q.line);setDrawerValue('price',q.price);
 if(q.size&&!linkedOrderDocument(drawer?.original))setDrawerValue('containerType',quoteParts(q).type);
 if(/^\s*\d+\s*(gün|day|days)?\s*$/i.test(String(q.tt??''))){setDrawerValue('transitDays',parseInt(q.tt,10));updateTransit('transitDays')}
 toast(quoteParts(q).count?ui('Navlun teklifi '+quoteParts(q).count+' konteyner için alınmış. Sipariş adedi ve fiyatı kontrol edin.','This quote covers '+quoteParts(q).count+' containers. Verify order quantity and price.'):ui('Navlun teklifindeki bilgiler dolduruldu. Tarihleri ve fiyatı kontrol edin.','Freight quote filled in. Verify dates and price.'));
}
const newCustomer=()=>({id:id(),status:'Yeni aday',lastContact:'',nextContact:''});
function openSeeded(kind,values,existing=null){
 if(!canWrite()||!crmRecordEnabled(kind))return;openDrawer(kind,existing);if(!drawer||drawer.type!==kind)return;
 const owned=kind==='orders'?linkedOrderDocument(drawer.original):null;
 const shared=kind==='orders'?linkedOrderSharedFields(drawer.original):{};
 if(owned){const {id:ignoredId,sourceDocumentId:ignoredSource,documentId:ignoredDoc,...safeValues}=values;Object.assign(drawer.original,safeValues,shared)}else Object.assign(drawer.original,values);
 const form=$('#editForm');for(let [k,v] of Object.entries(values)){if(k==='id'||Object.prototype.hasOwnProperty.call(shared,k))continue;setDrawerValue(k,v)}
 if(values.country){const country=owned?drawer.original.country:values.country,port=owned?drawer.original.port:values.port;updateComboList('port',portsFor(country,port),port,true)}
 if(kind==='orders'&&values.quoteId){updateQuoteChoice();setDrawerValue('quoteId',values.quoteId)}
 window.BKOffline?.schedule();
}
const crmFeatureDefs=[["opportunities",false,"Satış fırsatları","Sales opportunities","Henüz kesinleşmemiş satış görüşmeleri.","Potential deals not yet confirmed."],["activities",false,"Görüşme geçmişi","Activity history","Telefon, WhatsApp, e-posta ve toplantı kayıtları.","Phone, WhatsApp, email and meeting records."],["history",true,"Sipariş geçmişi","Order history","Kesin siparişler ve lojistik kayıtları.","Confirmed orders and logistics records."],["offers",true,"Teklif geçmişi","Quotation history","Kayıtlı proformalar ve taslaklar.","Saved quotations and drafts."],["prospects",true,"Potansiyel müşteriler","Prospective customers","Yeni aday ve henüz sipariş kaydı bulunmayan takipteki firmalar.","New leads and follow-up companies without linked orders."],["interests",true,"Ürün ilgi alanları","Product interests","Müşterinin ilgilendiği ürünler ve kategoriler.","Customer product and category interests."],["research",true,"Müşteri araştırmaları","Customer research","Firma ve pazar araştırma notları, kaynak bağlantısı.","Company and market research notes and source link."],["followups",true,"Takip hatırlatmaları","Follow-up reminders","Gecikmiş, bugün ve ileri tarihli takipler.","Overdue, current and future follow-ups."],["countryFilter",true,"Ülke ve bölge filtreleri","Country and region filters","Müşteri listesini ülke, bölge ve duruma göre süzün.","Filter customers by country, region and status."],["analytics",false,"Satış istatistikleri","Sales statistics","Kesin siparişlerden para birimi bazında satış tutarı ve tonaj.","Confirmed order totals by currency and tonnage."]];
const crmMemoryPrefs=new Map();
let crmCustomerId='',crmCountry='',crmRegion='',crmStatus='';
function normalizeCrmFeatures(value){
 return Object.fromEntries(crmFeatureDefs.map(([key,def])=>[key,typeof value?.[key]==='boolean'?value[key]:def]));
}
function crmFeaturePrefs(){
 const uid=session?.user?.id;if(!uid)return normalizeCrmFeatures(null);
 const key='bk-crm-features-v1:'+uid;
 if(crmMemoryPrefs.has(key))return crmMemoryPrefs.get(key);
 try{return normalizeCrmFeatures(JSON.parse(localStorage.getItem(key)||'null'))}catch{return normalizeCrmFeatures(null)}
}
function crmFeatureEnabled(key){return crmFeaturePrefs()[key]===true}
function crmRecordEnabled(kind){
 return kind==='opportunities'?crmFeatureEnabled('opportunities'):kind==='crm_activities'?crmFeatureEnabled('activities'):true;
}
function crmFeatureSettingsHTML(){
 if(!isSales())return '';
 const pref=crmFeaturePrefs(),tr=ui;
 return '<div class="bk-crm-feature-list">'+crmFeatureDefs.map(([key,def,tl,el,td,ed])=>'<label class="bk-crm-feature"><span><strong>'+esc(tr(tl,el))+'</strong><small>'+esc(tr(td,ed))+'</small></span><input type="checkbox" role="switch" data-crm-feature="'+key+'" '+(pref[key]?'checked':'')+' aria-label="'+esc(tr(tl,el))+'"><span class="bk-crm-switch" aria-hidden="true"></span></label>').join('')+'</div><p class="bk-set-note">'+esc(tr('Kapalı özelliklerin kayıtları silinmez. Bu tercihler bu tarayıcıda hesabınıza özel saklanır; diğer kullanıcıların yetkileri değişmez.','Disabled features retain their records. These preferences are account-specific in this browser; other users’ access is unchanged.'))+'</p>';
}
function setCrmFeature(key,on){
 if(!isSales()||!session?.user?.id||drawer||!crmFeatureDefs.some(d=>d[0]===key))return false;
 const storageKey='bk-crm-features-v1:'+session.user.id,p={...crmFeaturePrefs(),[key]:!!on};
 try{localStorage.setItem(storageKey,JSON.stringify(p));crmMemoryPrefs.delete(storageKey)}catch{crmMemoryPrefs.set(storageKey,p);toast(ui('Tarayıcı tercihleri kaydedemedi; değişiklik bu oturumda geçerli.','Browser storage is unavailable; the change applies to this session.'))}
 if(!crmTabs().some(([k])=>k===crmTab))crmTab='customers';
 render();return true
}
function syncCrmCustomerSchema(){
 const pref=crmFeaturePrefs();
 schemas.customers=crmBaseCustomerSchema.map(([label,fields])=>[label,fields.filter(([key])=>key!=='nextContact'||pref.followups).map(f=>[...f])]);
 // Region is automatically calculated from country and shown in CRM details and filters.
 if(pref.interests)schemas.customers.push(['Ürün ilgi alanları',[['productInterests','İlgilenilen ürünler / kategoriler','textarea']]]);
 if(pref.research)schemas.customers.push(['Müşteri araştırması',[['researchNotes','Firma / pazar araştırma notları','textarea'],['researchSource','Araştırma kaynağı / bağlantı','text']]]);
}
function crmTabs(){
 const p=crmFeaturePrefs(),t=ui;
 return [['customers',t('Müşteriler','Customers')],['sales-report',t('Satış Raporları','Sales Reports')],...(p.prospects?[['prospects',t('Potansiyel müşteriler','Prospects')]]:[]),...(p.followups?[['followups',t('Takip listesi','Follow-ups')]]:[]),...(p.opportunities?[['opportunities',t('Satış fırsatları','Opportunities')]]:[]),...(p.activities?[['activities',t('Görüşme geçmişi','Activities')]]:[]),...(p.analytics?[['analytics',t('Satış istatistikleri','Sales statistics')]]:[])];
}
function crmMatchCustomer(record,customers){
 if(!record||record.deletedAt||record.__example)return null;
 if(clean(record.customerId))return customers.find(c=>c.id===record.customerId)||null;
 const name=companyNorm(record.company),country=companyCountry(record.country);
 if(!name||!country)return null;
 const hits=customers.filter(c=>companyCountry(c.country)===country&&[customerName(c),c.shortName,...(Array.isArray(c.sourceAliases)?c.sourceAliases:[])].some(v=>companyNorm(v)===name));
 return hits.length===1?hits[0]:null
}
function crmCustomerIndex(data){
 const customers=data.customers||[],map=new Map(customers.map(c=>[c.id,{documents:[],logistics:[],opportunities:[],activities:[]}]));
 const linked=new Map();
 for(const d of data.documents||[]){
  if(d.deletedAt||d.__example)continue;
  const c=crmMatchCustomer(d,customers);if(!c)continue;
  map.get(c.id).documents.push(d);
  if(d.sourceOrderId){if(!linked.has(d.sourceOrderId))linked.set(d.sourceOrderId,new Set());linked.get(d.sourceOrderId).add(c.id)}
 }
 for(const o of data.orders||[]){
  if(o.deletedAt||o.__example)continue;
  let c=crmMatchCustomer(o,customers);
  const link=linked.get(o.id);
  if(!c&&!clean(o.customerId)&&link?.size===1)c=customers.find(x=>x.id===[...link][0]);
  if(c&&map.has(c.id)&&(!link||link.size===1&&link.has(c.id)))map.get(c.id).logistics.push(o)
 }
 for(const [kind,key] of [['opportunities','opportunities'],['crm_activities','activities']])for(const o of data[kind]||[])if(map.has(o.customerId)&&!o.deletedAt)map.get(o.customerId)[key].push(o);
 return map
}
function crmConfirmed(d){return !!d&&!d.deletedAt&&!d.__example&&d.purpose!=='proforma'&&(d.purpose==='order'||!!d.archivedAt)}
function crmIsProspect(c,records){
 return c.status!=='Pasif'&&c.status!=='Aktif müşteri'&&!records.documents.some(crmConfirmed)&&!records.logistics.length;
}
function crmCustomerStats(documents,calculate){
 const seen=new Set(),currencies=new Map();let count=0,tonnage=0,missingAmount=0,missingWeight=0,latest='';
 for(const d of documents){
  if(!crmConfirmed(d)||!d.id||seen.has(d.id)||/^(denem|test|example)/i.test(clean(d.reference)))continue;
  seen.add(d.id);count++;
  const date=clean(d.orderDate||d.invoiceDate);if(/^\d{4}-\d{2}-\d{2}$/.test(date)&&date>latest)latest=date;
  let c;try{c=calculate(d)}catch{c=null}
  if(c?.rows?.length&&c.rows.every(x=>Number.isFinite(x.qty)&&x.qty>0)&&Number.isFinite(c.net))tonnage+=c.net/1000;else missingWeight++;
  const src=commercialSource(d),cur=clean(src?.currency||d.currency).toUpperCase(),total=d.commercialPriceReview?null:src?numeric(src.total):c?.total;
  if(!cur||!Number.isFinite(total)||total<0){missingAmount++;continue}
  currencies.set(cur,(currencies.get(cur)||0)+total)
 }
 return {count,tonnage,missingAmount,missingWeight,latest,totals:[...currencies].sort((a,b)=>a[0].localeCompare(b[0]))}
}
function crmOptionList(id,label,options,value,display=v=>v){
 return '<label class="bk-crm-filter"><span>'+esc(label)+'</span><select id="'+id+'"><option value="">'+esc(ui('Tümü','All'))+'</option>'+options.map(v=>'<option value="'+esc(v)+'"'+(v===value?' selected':'')+'>'+esc(display(v))+'</option>').join('')+'</select></label>'
}
function crmRowEdit(kind,o,caption){
 return '<tr data-row="'+kind+'" data-id="'+esc(o.id)+'"><td class="cell-title">'+text(caption)+'</td>';
}
function commercialSource(d){const x=d?.commercialPriceSource;return x?.type==='Proforma Invoice 100%'&&Array.isArray(x.items)?x:null}
function commercialSummaryCell(d,c){
 const a=commercialSource(d),review=d.commercialPriceReview;
 if(a)return '<b>'+amt(numeric(a.total),a.currency||d.currency)+'</b><small>'+esc(ui('%100 proforma','100% proforma'))+' · '+dateFmt(a.date)+'</small>'+(c?.total!=null&&Math.abs(c.total-a.total)>.005?'<small>'+esc(ui('Kayıtlı evrak','Saved document'))+': '+amt(c.total,d.currency)+'</small>':'');
 if(review)return '<small>'+esc(ui('Fiyat teyidi gerekli','Price review required'))+'</small>';
 return amt(c?.total??null,d.currency||'')
}
function commercialArchiveDetail(d){
 const a=commercialSource(d),review=d.commercialPriceReview,observations=Array.isArray(d.formulaCostObservations)?d.formulaCostObservations:[];
 if(!a&&!review&&!observations.length)return '';
 const t=ui,link=(id,label)=>/^[A-Za-z0-9_-]{10,200}$/.test(String(id||''))?'<button type="button" class="btn tiny" data-bk-source-preview="'+esc(id)+'">'+esc(label)+'</button>':'—';
 const price=(v,c)=>amt(numeric(v),c||'USD'),unit=(v,c)=>numeric(v)===null?'—':new Intl.NumberFormat(window.BKI18n?.locale?.()||'tr-TR',{minimumFractionDigits:3,maximumFractionDigits:6}).format(numeric(v))+' '+(c||'USD'),cur=a?.currency||d.currency||'USD';
 let body='';
 if(a){
 body+='<p><b>'+esc(t('Sipariş','Order'))+' #'+esc(a.orderNo)+' · '+esc(a.reference)+'</b> · '+dateFmt(a.date)+' · '+esc(a.incoterm)+' · '+link(a.driveId,t('%100 proforma kaynak belgesi','100% proforma source'))+'</p><p><b>'+price(a.total,cur)+'</b> · '+fnum(numeric(a.netKg))+' kg'+(numeric(a.freightRevenue)>0?' · '+esc(t('Ayrı navlun','Separate freight'))+': '+price(a.freightRevenue,cur):'')+'</p>';
 body+=gridTable('archive-commercial-items',['!product','quantity','sale','cost','amount','hs'],[t('Kaynak ürün adı','Source product name'),t('Miktar kg','Quantity kg'),t('Satış / kg','Sale / kg'),t('Formül maliyeti / kg','Formula cost / kg'),t('Tutar','Amount'),'HS Code'],a.items.map(x=>'<tr><td data-no-i18n>'+text(x.name)+'</td><td>'+fnum(numeric(x.qty))+'</td><td>'+unit(x.price,cur)+'</td><td>'+unit(x.cost,cur)+(x.costDate?'<small>'+dateFmt(x.costDate)+'</small>':'')+(x.costSource?'<small>'+link(x.costSource,t('Maliyet belgesi','Cost source'))+'</small>':'')+'</td><td>'+price(numeric(x.qty)!==null&&numeric(x.price)!==null?numeric(x.qty)*numeric(x.price):null,cur)+'</td><td>'+text(x.hs)+'</td></tr>'));
 body+='<div class="bk-order-total-footer"><div><small>'+esc(t('Net miktar','Net quantity'))+'</small><b>'+fnum(numeric(a.netKg))+' kg</b></div><div class="bk-order-grand"><small>'+esc(t('Satış toplamı','Sales total'))+'</small><b>'+price(a.total,cur)+'</b></div></div>';
 if(a.note)body+='<p class="table-note">'+esc(a.note)+'</p>';
 body+='<p class="table-note">'+esc(t('Fiyat geçmişi için kaynak alınan proforma; mevcut ticari evrak veya sonraki sipariş revizyonu değiştirilmez. Formül maliyetleri navlun ve diğer masraflar dahil nihai maliyet değildir.','Price-history source only; saved commercial documents and later revisions remain unchanged. Formula costs exclude freight and other expenses.'))+'</p>';
 }
 if(review){body+='<p class="bk-feed-warning">'+esc(review.note||t('Fiyat teyidi gerekli','Price review required'))+'</p>';for(const v of review.candidates||[]){body+='<p>'+link(v.driveId,v.type||t('Kaynak belge','Source document'))+' · '+price(v.total,d.currency)+'</p>'+table([t('Ürün','Product'),t('Kg','Kg'),t('Kaynak fiyat / kg','Source price / kg')],(v.items||[]).map(x=>'<tr><td>'+text(x.name)+'</td><td>'+fnum(numeric(x.qty))+'</td><td>'+unit(x.price,d.currency)+'</td></tr>'))}}
 if(observations.length)body+='<h4>'+esc(t('Bağımsız formül maliyetleri','Separate formula costs'))+'</h4>'+gridTable('archive-formula-costs',['!formula','date','cost','!review'],[t('Formül','Formula'),t('Tarih','Date'),t('Maliyet / kg','Cost / kg'),t('Kontrol','Review')],observations.map(x=>'<tr><td>'+link(x.driveId,x.name)+'</td><td>'+dateFmt(x.costDate)+'</td><td>'+unit(x.cost,'USD')+'</td><td>'+text(x.status)+'<small>'+text(x.note)+'</small></td></tr>'));
 return '<section class="card bk-crm-detail-section"><h3>'+esc(t('%100 proforma · fiyat ve maliyet kaynağı','100% proforma · sales and cost source'))+'</h3>'+body+'</section>'
}
function crmDocRows(list){
 return [...list].sort((a,b)=>numeric(a.archiveOrderNo)!==null&&numeric(b.archiveOrderNo)!==null?numeric(b.archiveOrderNo)-numeric(a.archiveOrderNo):clean(b.orderDate||b.invoiceDate).localeCompare(clean(a.orderDate||a.invoiceDate))).map(d=>{
  let c;try{c=calcDoc(d)}catch{c=null}
  return '<tr class="bk-record-click" tabindex="0" data-bk="doc-open" data-bkid="'+esc(d.id)+'"><td class="cell-title">'+text(d.reference)+(d.archiveOrderNo?'<small>'+esc(ui('Sipariş','Order'))+' #'+esc(d.archiveOrderNo)+'</small>':'')+'</td><td>'+dateFmt(d.orderDate||d.invoiceDate)+'</td><td>'+text(d.archivedAt?ui('Tamamlandı','Completed'):d.status||ui('Taslak','Draft'))+'</td><td>'+commercialSummaryCell(d,c)+'</td></tr>';
 })
}
function crmSection(title,body,note=''){
 return '<section class="card bk-crm-detail-section"><h3>'+esc(title)+'</h3>'+(note?'<p>'+esc(note)+'</p>':'')+body+'</section>'
}

function crmSourceArchive(c){
 const t=ui,valid=x=>/^[A-Za-z0-9_-]{10,200}$/.test(String(x||'')),docs=Array.isArray(c.sourceDocuments)?c.sourceDocuments.filter(x=>valid(x.driveId)):[],folder=valid(c.sourceFolder)&&!docs.length?'<p class="table-note">'+esc(t('Kaynak klasör kayıtlı. Panel önizlemesi için belgelerin ayrı ayrı arşivlenmesi gerekir.','Source folder is recorded. Individual files must be archived for panel previews.'))+'</p>':'';
 if(!docs.length&&!folder)return '';
 const rows=[...docs].sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(d=>'<tr class="bk-record-click" tabindex="0" data-bk="crm-source" data-bkid="'+esc(d.driveId)+'"><td>'+text(d.type)+'</td><td>'+text(d.reference)+'</td><td>'+dateFmt(d.date)+'</td><td>'+text(d.amount!=null?amt(numeric(d.amount),d.currency||'USD'):'—')+'</td><td>'+text(d.netKg!=null?fnum(numeric(d.netKg))+' kg':'—')+'</td><td>'+esc(d.verified?t('İçerik okundu','Content read'):t('Kaynak bağlantısı','Source link'))+(d.note?'<small class="bk-feed-warning">'+esc(d.note)+'</small>':'')+'</td></tr>');
 return crmSection(t('Kaynak evrak arşivi','Source document archive'),folder+(rows.length?gridTable('crm-source-archive',['!document','!reference','date','amount','quantity','!review'],[t('Belge','Document'),t('Referans','Reference'),t('Tarih','Date'),t('Kaynak tutarı','Source amount'),t('Net miktar','Net quantity'),t('Kontrol','Review')],rows):''),t('Kaynak evraklar satış toplamına veya aktif siparişe otomatik eklenmez. Farklı fiyat varyantları ayrı kaynaklar olarak korunur.','Source files do not automatically count as active orders or sales. Different price variants remain separate sources.'))
}
function crmDetail(c,records,pref){
 const t=ui,field=(label,value)=>'<div><dt>'+esc(label)+'</dt><dd data-no-i18n>'+text(value)+'</dd></div>';
 const orderDocs=records.documents.filter(crmConfirmed),offerDocs=records.documents.filter(d=>d.purpose==='proforma'&&!d.archivedAt);
 const actions=action('crm-edit',t('Düzenle','Edit'),'primary',c.id)+(contactEmails(c.email).length?'<button type="button" class="btn" data-bk-mail-recipient="'+esc(contactEmails(c.email)[0])+'">'+esc(t('E-posta yaz','Write email'))+'</button>':'')+action('new-doc-customer',t('Proforma hazırla','Create proforma'),'',c.id)+(pref.activities?action('new-activity',t('Görüşme ekle','Add activity'),'',c.id):'')+(pref.opportunities?action('new-opportunity',t('Yeni fırsat','New opportunity'),'',c.id):'')+(memberRole==='admin'?'<button type="button" class="btn tiny bk-quiet-delete" data-bk-record-delete data-bk-record-kind="customers" data-bk-record-id="'+esc(c.id)+'">'+esc(t('Kaydı sil','Delete record'))+'</button>':'');
 const cards=[
 crmSection(t('Firma ve iletişim','Company and contact'),'<dl class="bk-crm-detail-fields">'+field(t('Firma adı','Company name'),customerName(c))+field(t('Ülke / şehir','Country / city'),[c.country,c.city].filter(Boolean).join(' / '))+field(t('Durum','Status'),c.status)+(pref.countryFilter?field(t('Bölge','Region'),crmRegionLabel(crmRegionFor(c.country))):'')+field(t('Yetkili','Contact'),c.person)+field(t('E-posta','Email'),c.email)+field(t('Telefon','Phone'),c.phone)+field(t('WhatsApp / mobil','WhatsApp / mobile'),c.mobile)+field(t('Web sitesi','Website'),c.website)+field(t('Adres','Address'),c.address)+field(t('Vergi / NTN no','Tax / NTN no'),c.taxId)+field(t('Liman','Port'),c.port)+field(t('Ödeme koşulu','Payment terms'),c.payment)+field(t('Teslim şekli','Incoterms'),c.incoterm)+field(t('Sorumlu','Owner'),c.owner)+field(t('Son iletişim','Last contact'),c.lastContact)+(pref.followups?field(t('Takip tarihi','Follow-up date'),c.nextContact):'')+field(t('Genel notlar','General notes'),c.notes)+'</dl>'),
 ...(pref.interests?[crmSection(t('Ürün ilgi alanları','Product interests'),'<p class="bk-crm-notes">'+text(c.productInterests)+'</p>'+action('crm-edit',t('Düzenle','Edit'),'tiny',c.id))]:[]),
 ...(pref.research?[crmSection(t('Müşteri araştırmaları','Customer research'),'<p class="bk-crm-notes">'+text(c.researchNotes)+'</p><dl class="bk-crm-detail-fields">'+field(t('Kaynak / bağlantı','Source / link'),c.researchSource)+'</dl>'+action('crm-edit',t('Düzenle','Edit'),'tiny',c.id))]:[]),
 ...(pref.history?[crmSection(t('Sipariş geçmişi','Order history'),gridTable('crm-detail-orders',['!reference','date','!status','amount'],[t('Referans','Reference'),t('Tarih','Date'),t('Durum','Status'),t('Sipariş tutarı','Order total')],[...crmDocRows(orderDocs),...historicalSourceOrders().filter(r=>r.customerId===c.id).sort((a,b)=>b.date.localeCompare(a.date)).map(r=>historySourceRow(r,true))])),crmSection(t('Lojistik geçmişi','Logistics history'),gridTable('crm-detail-logistics',['!order','port','etd','eta'],[t('Sipariş no','Order no'),t('Liman','Port'),'ETD','ETA'],records.logistics.map(o=>'<tr class="bk-record-click" tabindex="0" data-bk="crm-logistics" data-bkid="'+esc(o.id)+'"><td>'+text(o.no)+'</td><td>'+text(o.port)+'</td><td>'+dateFmt(o.etd)+'</td><td>'+dateFmt(o.eta)+'</td></tr>')),t('Lojistik kayıtları satış tutarına ikinci kez eklenmez.','Logistics records are not added to sales totals a second time.'))]:[]),
 ...(pref.offers?[crmSection(t('Teklif geçmişi','Quotation history'),gridTable('crm-detail-offers',['!reference','date','!status','amount'],[t('Referans','Reference'),t('Tarih','Date'),t('Durum','Status'),t('Teklif tutarı','Quotation total')],crmDocRows(offerDocs)),t('Mevcut proformalar / taslaklar. Siparişe dönüşenler sipariş geçmişinde görünür.','Saved proformas and drafts. Converted records appear under order history.'))]:[]),
 ...(pref.activities?[crmSection(t('İletişim geçmişi','Activity history'),gridTable('crm-detail-activities',['!date','channel','subject','note'],[t('Tarih','Date'),t('Kanal','Channel'),t('Konu','Subject'),t('Not','Note')],[...records.activities].sort((a,b)=>clean(b.date).localeCompare(clean(a.date))).map(a=>crmRowEdit('crm_activities',a,a.date)+'<td>'+text(a.channel)+'</td><td>'+text(a.subject)+'</td><td>'+text(a.notes)+'</td></tr>')))]:[]),
 ...(pref.opportunities?[crmSection(t('Satış fırsatları','Sales opportunities'),gridTable('crm-detail-opportunities',['!opportunity','!stage','amount','followup'],[t('Fırsat','Opportunity'),t('Aşama','Stage'),t('Tutar','Amount'),t('Takip','Follow-up')],records.opportunities.map(o=>crmRowEdit('opportunities',o,o.title)+'<td>'+text(o.stage)+'</td><td>'+amt(numeric(o.amount),o.currency||'USD')+'</td><td>'+dateFmt(o.nextContact)+'</td></tr>')))]:[]),
 ...(pref.analytics?[crmSection(t('Satış istatistikleri','Sales statistics'),crmStatsHTML(crmCustomerStats(orderDocs,calcDoc)))]:[])
 ];
 return heading(t('Müşteri bilgileri','Customer information'),customerName(c),'')+'<div class="bk-crm-profile"><div class="card bk-crm-profile-head"><div><small>'+esc(t('Müşteri bilgileri','Customer information'))+'</small><h2 data-no-i18n>'+esc(customerName(c))+'</h2><p>'+esc([c.country,c.city,c.status].filter(Boolean).join(' · '))+'</p></div><div class="bk-inline">'+actions+'</div></div>'+cards.join('')+crmSourceArchive(c)+(memberRole==='admin'?'<div class="bk-record-lifecycle"><small>'+esc(t('Bağlı siparişler korunur; silinemeyen müşteri pasife alınabilir.','Linked orders are protected; a customer can be deactivated instead.'))+'</small></div>':'')+'</div>'
}
function crmStatsHTML(s){
 const t=ui,metrics=[[t('Kesin sipariş','Confirmed orders'),fnum(s.count)],[t('Bilinen tonaj (MT)','Known tonnage (MT)'),fnum(s.tonnage)],...s.totals.map(([cur,total])=>[t('Sipariş tutarı','Order total')+' · '+cur,amt(total,cur)])];
 return '<div class="bk-crm-metrics">'+metrics.map(([label,value])=>'<div><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></div>').join('')+'</div><p class="bk-crm-stats-note">'+esc(t('BSF için %100 proforma tutarları esas alınır; teyit bekleyen fiyatlar toplama girmez. Sipariş değerleri tahsilat veya muhasebe cirosu değildir. Para birimleri ayrı hesaplanır.','For BSF, 100% proforma totals are used and unverified prices are excluded. Order values are not collections or accounting revenue. Currencies are calculated separately.')+(s.missingAmount||s.missingWeight?' '+t('Tutarı eksik sipariş: ','Orders without amount: ')+s.missingAmount+' · '+t('Miktarı eksik: ','Without quantity: ')+s.missingWeight:''))+'</p>'
}
function crmPage(){
 const t=ui;if(!isSales())return heading('CRM',t('Bu alan yönetici ve editörlere açıktır.','For administrators and editors.'));
 const pref=crmFeaturePrefs(),tabs=crmTabs(),all=(state.customers||[]).filter(c=>!c.deletedAt),today=localDate();
 if(!tabs.some(([k])=>k===crmTab))crmTab='customers';if(crmRegion&&!all.some(c=>crmRegionFor(c.country)===crmRegion))crmRegion='';
 if(crmCustomerId){const c=all.find(x=>x.id===crmCustomerId);if(c)return crmDetail(c,crmCustomerIndex(state).get(c.id),pref);crmCustomerId=''}
 if(crmTab==='sales-report')return heading('CRM & '+t('Satış','Sales'),t('Satış raporları ve sipariş analizi','Sales reports and order analysis'),'')+'<div class="bk-crm-header"><div class="bk-crm-navrow"><div class="tabs">'+tabs.map(([k,label])=>action('crm-tab',label,crmTab===k?'primary':'',k)).join('')+'</div></div></div>'+(window.BKReports?.salesPageHTML?.()||'<p>'+esc(t('Satış raporu yüklenemedi. Sayfayı yenileyin.','Sales report could not load. Refresh the page.'))+'</p>');
 const index=crmCustomerIndex(state),archiveCounts=new Map();for(const x of historicalSourceOrders())archiveCounts.set(x.customerId,(archiveCounts.get(x.customerId)||0)+1);
 const match=(...args)=>!crmQuery||companyNorm(args.join(' ')).includes(companyNorm(crmQuery));
 const scoped=all.filter(c=>!pref.countryFilter||(!crmCountry||countryKey(c.country)===countryKey(crmCountry))&&(!crmRegion||crmRegionFor(c.country)===crmRegion)&&(!crmStatus||clean(c.status)===crmStatus));
 const customerMatch=c=>match(customerName(c),c.shortName,c.country,crmRegionFor(c.country),c.city,c.person,c.email,c.phone,c.mobile,c.notes,pref.interests?c.productInterests:'',pref.research?c.researchNotes:'');
 const filtered=scoped.filter(customerMatch),ids=new Set(scoped.map(c=>c.id)),visibleIds=new Set(filtered.map(c=>c.id));
 const op=pref.opportunities?(state.opportunities||[]).filter(o=>ids.has(o.customerId)&&(visibleIds.has(o.customerId)||crmTab==='opportunities'&&match(o.title,o.reference,o.stage,o.notes))):[];
 const acts=pref.activities?(state.crm_activities||[]).filter(o=>ids.has(o.customerId)&&(visibleIds.has(o.customerId)||crmTab==='activities'&&match(o.subject,o.notes,o.channel))):[];
 const due=filtered.filter(c=>c.nextContact&&c.nextContact<=today&&c.status!=='Pasif').length;
 const filterHTML=pref.countryFilter?crmOptionList('crmCountry',t('Ülke','Country'),distinct(all.map(c=>c.country)),crmCountry)+crmOptionList('crmRegion',t('Bölge','Region'),distinct(all.map(c=>crmRegionFor(c.country))),crmRegion,crmRegionLabel)+crmOptionList('crmStatus',t('Durum','Status'),distinct(all.map(c=>c.status)),crmStatus):'';
 const controls='<div class="bk-crm-navrow"><div class="tabs">'+tabs.map(([k,label])=>action('crm-tab',label,crmTab===k?'primary':'',k)).join('')+'</div><div class="bk-crm-summary"><span>'+esc(t('Müşteri','Customers'))+' <b>'+all.length+'</b></span>'+(pref.followups?'<span>'+esc(t('Takibi gelen','Due'))+' <b>'+due+'</b></span>':'')+'</div><div class="bk-crm-actions" aria-label="'+esc(t('CRM işlemleri','CRM actions'))+'"></div></div><div class="toolbar bk-crm-toolbar bk-crm-filters"><label class="bk-crm-filter bk-crm-search"><span>'+esc(t('Müşteri ara','Search customer'))+'</span><input class="field-control search" id="crmSearch" placeholder="'+esc(t('Firma, ülke, kişi veya ürün','Company, country, contact or product'))+'" value="'+esc(crmQuery)+'"></label>'+filterHTML+action('crm-search',t('Ara','Search'))+action('crm-reset',t('Temizle','Clear'))+'</div>';
 const customerRows=(crmTab==='prospects'?filtered.filter(c=>crmIsProspect(c,index.get(c.id))):filtered).sort((a,b)=>customerName(a).localeCompare(customerName(b),'tr')).map(c=>{
  const r=index.get(c.id),follow=c.nextContact&&c.nextContact<=today?badge(dateFmt(c.nextContact),'orange'):dateFmt(c.nextContact);
  return '<tr data-row="customers" data-id="'+esc(c.id)+'"><td class="cell-title">'+esc(customerName(c))+'<small>'+esc(c.city||'')+'</small></td><td>'+text(c.country)+(pref.countryFilter?'<small>'+esc(crmRegionLabel(crmRegionFor(c.country)))+'</small>':'')+'</td><td>'+text(c.person)+(clean(c.email)?'<small>'+esc(c.email)+'</small>':'')+(clean(c.mobile||c.phone)?'<small>'+esc(c.mobile||c.phone)+'</small>':'')+'</td><td>'+badge(c.status||'Yeni aday',c.status==='Aktif müşteri'?'green':'blue')+'</td>'+(pref.followups?'<td>'+follow+'</td>':'')+(pref.history?'<td>'+(r.documents.filter(crmConfirmed).length+(archiveCounts.get(c.id)||0))+'</td>':'')+'<td><div class="bk-inline">'+action('new-doc-customer',t('Proforma','Proforma'),'tiny',c.id)+(pref.activities?action('new-activity',t('Görüşme','Activity'),'tiny',c.id):'')+(pref.opportunities?action('new-opportunity',t('Fırsat','Opportunity'),'tiny',c.id):'')+'</div></td></tr>'
 });
 let body;
 if(['customers','prospects'].includes(crmTab)){
  body=gridCard('crm-'+crmTab,['!company','country','contact','!status',...(pref.followups?['followup']:[]),...(pref.history?['orders']:[]),'!actions'],[t('Firma','Company'),t('Ülke','Country'),t('İletişim','Contact'),t('Durum','Status'),...(pref.followups?[t('Takip tarihi','Follow-up')]:[]),...(pref.history?[t('Sipariş','Orders')]:[]),t('İşlemler','Actions')],customerRows,t('Müşteri bulunamadı.','No customers found.'));
  if(crmTab==='prospects')body='<p class="bk-crm-stats-note">'+esc(t('Aktif veya pasif olarak işaretlenmemiş, eşleşen kesin sipariş ve lojistik kaydı bulunmayan firmalar.','Companies not marked active or inactive, without matched confirmed orders or logistics records.'))+'</p>'+body;
 }else if(crmTab==='followups'){
  const upcoming=[];
  for(const c of filtered)if(c.nextContact&&c.status!=='Pasif')upcoming.push({date:c.nextContact,type:t('Müşteri','Customer'),title:customerName(c),kind:'customers',id:c.id});
  for(const o of op)if(o.nextContact&&!['Kazanıldı','Kaybedildi'].includes(o.stage))upcoming.push({date:o.nextContact,type:t('Fırsat','Opportunity'),title:o.title,kind:'opportunities',id:o.id});
  const latest=new Map();for(const a of [...acts].sort((a,b)=>clean(b.date).localeCompare(clean(a.date))))if(!latest.has(a.customerId))latest.set(a.customerId,a);
  for(const a of latest.values())if(a.nextContact)upcoming.push({date:a.nextContact,type:t('Görüşme','Activity'),title:a.subject,kind:'crm_activities',id:a.id});
  body=gridCard('crm-followups',['!followup','!status','type','!subject','!actions'],[t('Takip tarihi','Follow-up date'),t('Durum','Status'),t('Tür','Type'),t('Müşteri / konu','Customer / subject'),t('İşlem','Action')],upcoming.sort((a,b)=>a.date.localeCompare(b.date)).map(x=>'<tr data-row="'+x.kind+'" data-id="'+esc(x.id)+'"><td>'+dateFmt(x.date)+'</td><td>'+badge(x.date<today?t('Gecikti','Overdue'):x.date===today?t('Bugün','Today'):t('Planlandı','Planned'),x.date<=today?'orange':'blue')+'</td><td>'+esc(x.type)+'</td><td>'+text(x.title)+'</td><td>'+action(x.kind==='customers'?'crm-edit':'crm-edit-record',t('Takibi düzenle','Edit follow-up'),'tiny',x.id,'data-crm-kind="'+x.kind+'"')+'</td></tr>'),t('Planlanmış takip bulunmuyor.','No planned follow-ups.'));
 }else if(crmTab==='opportunities'){
  body=gridCard('crm-opportunities',['!opportunity','customer','!stage','amount','followup','!actions'],[t('Fırsat','Opportunity'),t('Müşteri','Customer'),t('Aşama','Stage'),t('Tutar','Amount'),t('Takip','Follow-up'),t('İşlem','Action')],op.map(o=>crmRowEdit('opportunities',o,o.title)+'<td>'+text(customerName(customerById(o.customerId)))+'</td><td>'+text(o.stage)+'</td><td>'+amt(numeric(o.amount),o.currency||'USD')+'</td><td>'+dateFmt(o.nextContact)+'</td><td>'+action('new-doc-opportunity',t('Evrak hazırla','Create document'),'tiny',o.id)+'</td></tr>'));
 }else if(crmTab==='activities'){
  body=gridCard('crm-activities',['!date','!customer','channel','subject','note','followup'],[t('Tarih','Date'),t('Müşteri','Customer'),t('Kanal','Channel'),t('Konu','Subject'),t('Not','Note'),t('Takip','Follow-up')],[...acts].sort((a,b)=>clean(b.date).localeCompare(clean(a.date))).map(o=>crmRowEdit('crm_activities',o,o.date)+'<td>'+text(customerName(customerById(o.customerId)))+'</td><td>'+text(o.channel)+'</td><td>'+text(o.subject)+'</td><td class="bk-wrap">'+text(o.notes)+'</td><td>'+dateFmt(o.nextContact)+'</td></tr>'));
 }else{
  const docs=filtered.flatMap(c=>index.get(c.id).documents);
  const summaries=filtered.map(c=>({c,s:crmCustomerStats(index.get(c.id).documents,calcDoc)})).filter(x=>x.s.count>0).sort((a,b)=>b.s.count-a.s.count);
  body=crmSection(t('Seçilen müşteri grubu','Selected customer group'),crmStatsHTML(crmCustomerStats(docs,calcDoc)))+gridCard('crm-summary',['!customer','orders','tonnage','totals','last-order'],[t('Müşteri','Customer'),t('Kesin sipariş','Orders'),t('Tonaj (MT)','Tonnage (MT)'),t('Sipariş tutarları','Order totals'),t('Son sipariş','Last order')],summaries.map(({c,s})=>'<tr><td>'+action('crm-detail',customerName(c),'link',c.id)+'</td><td>'+s.count+'</td><td>'+fnum(s.tonnage)+'</td><td>'+s.totals.map(([cur,n])=>esc(amt(n,cur))).join('<br>')+'</td><td>'+dateFmt(s.latest)+'</td></tr>'));
 }
 return heading('CRM & '+t('Satış','Sales'),t('Müşteri ve satış takip merkezi','Customer and sales tracking'),action('crm-export',t('Excel indir','Download Excel'))+action('new-customer',t('Yeni müşteri','New customer'),'primary')+(pref.opportunities?action('new-opportunity',t('Yeni fırsat','New opportunity')):'')+(pref.activities?action('new-activity',t('Görüşme ekle','Add activity')):''))+ '<div class="bk-crm-header">'+controls+'</div><div class="bk-crm-results">'+body+'</div>'
}
let productDetailId='',docReturnView=null,archiveSelection=null,repeatPending=false;
function focusRecordRow(kind,key){
 requestAnimationFrame(()=>{const row=[...document.querySelectorAll('#content tr[data-row]')].find(r=>r.dataset.row===kind&&r.dataset.id===key);if(row){row.focus({preventScroll:true});row.scrollIntoView({block:'nearest',inline:'nearest'})}})
}
function reportContext(){
 if(page!=='crm'||!isSales())return null;
 if(crmCustomerId){const c=customerById(crmCustomerId);if(c&&!c.deletedAt&&!c.__example)return {kind:'customer',customerId:c.id,country:c.country||''}}
 if(crmTab==='sales-report')return {kind:'sales'};
 return crmCountry?{kind:'country',country:crmCountry}:null;
}
function openCustomerDetails(id){
 if(page!=='crm'||!isSales()||!customerById(id)||drawer)return false;
 crmCustomerId=id;render();window.scrollTo(0,0);return true
}
function returnToCustomers(){
 const key=crmCustomerId;crmCustomerId='';render();focusRecordRow('customers',key);return true
}
function openProductDetails(id){
 if(page!=='products'||!isSales()||!products().some(p=>p.id===id)||drawer)return false;
 productDetailId=id;render();window.scrollTo(0,0);return true
}
function returnToProducts(){
 const key=productDetailId;productDetailId='';render();focusRecordRow('products',key);return true
}
function rememberDocumentOrigin(){if(page!=='documents')docReturnView=capturePanelLocation()}
function backFromDocument(){
 archiveSelection=null;
 requestDocExit(()=>{const origin=docReturnView;docReturnView=null;if(origin&&origin.page!=='documents'&&panelPageAllowed(origin.page)){navigate(origin.page,origin)}else{render();window.scrollTo(0,0)}});
 return true
}
function backWithinPage(){
 if(page==='crm'&&crmCustomerId)return returnToCustomers();
 if(page==='products'&&productDetailId)return returnToProducts();
 if(page==='documents'&&(docDraft||archiveSelection))return backFromDocument();
 return false
}
function productDetail(p){
 const t=ui,field=(label,value)=>'<div><dt>'+esc(label)+'</dt><dd data-no-i18n>'+text(value)+'</dd></div>';
 const pk=packagingFor(p,catalogCountry||''),cur=p.currency||'';
 const info=field(t('Ürün adı','Product name'),p.name)+field(t('Ürün kodu','Product code'),p.code)+field(t('Kategori','Category'),p.category)+field('HS Code',historicalHsInfo(p,catalogCountry||'').hs||'—')+field(t('Ambalaj (kg)','Package (kg)'),historicalPack(p,catalogCountry||'')??'—')+field(t('Çuval','Bag'),pk?.bag||p.bag)+field(t('Etiket','Label'),p.label)+field(t('Etiket rengi','Label color'),pk?.labelColor||p.labelColor)+field(t('Açıklama','Description'),p.description);
 const pricing=field(t('Birim maliyet / kg','Unit cost / kg'),numeric(p.cost)===null?'—':amt(numeric(p.cost),cur))+field(t('Birim satış / kg','Unit selling price / kg'),numeric(p.price)===null?'—':amt(numeric(p.price),cur))+field(t('Para birimi','Currency'),cur);
 const archiveSection=(category,title,desc)=>'<section class="card bk-crm-detail-section bk-product-placeholder" data-product-archive="'+category+'"><div class="bk-product-section-title"><h3>'+esc(title)+'</h3></div><p class="bk-product-archive-note">'+esc(desc)+'</p><div class="bk-product-archive-list" aria-live="polite">'+esc(t('Belge arşivi yükleniyor…','Loading document archive…'))+'</div></section>';
 const feedTools='<section class="card bk-crm-detail-section bk-feed-compact-entry"><h3>'+esc(t('Formül Analizi ve Rasyon','Formulation and Rations'))+'</h3><p>'+esc(t('Hesaplanan besin değerlerinden COA taslağı veya müşteri rasyon belgesi oluştur.','Create a draft COA or customer ration from calculated nutrient values.'))+'</p><div class="bk-inline"><button type="button" class="btn primary" data-feed-open="coa" data-feed-product="'+esc(p.id)+'">'+esc(t('Formülden COA oluştur','COA from formulation'))+'</button><button type="button" class="btn" data-feed-open="ration" data-feed-product="'+esc(p.id)+'">'+esc(t('Rasyon hazırla','Create ration'))+'</button></div></section>';const sections=window.BKFeatureCenter?.enabled('productTechnical')!==false?
 (memberRole==='admin'?archiveSection('recipe',t('Ürün reçeteleri','Product formulations'),t('Siparişe bağlı orijinal reçeteler ve revizyon geçmişi. Yalnızca yöneticiler erişebilir.','Original formulations and revision history. Admin access only.')):'')+
 archiveSection('coa',t('Analiz sertifikaları (COA)','Certificates of analysis (COA)'),t('Orijinal sertifikalar, parti bilgileri ve kaynak analiz tabloları. Arşiv belgesi yeni parti onayı değildir.','Original certificates, batches and source analysis tables. An archived certificate is not approval for a new batch.'))+
 archiveSection('technical',t('Etiketler ve teknik belgeler','Labels and technical documents'),t('Siparişlere ait etiket görselleri ve diğer teknik dosyalar.','Order-specific label artwork and other technical files.')):'';
 return heading(t('Ürün bilgileri','Product information'),p.name,'')+'<div class="bk-product-profile bk-crm-profile"><div class="card bk-crm-profile-head"><div><small>'+esc(t('Ürün bilgileri','Product information'))+'</small><h2 data-no-i18n>'+esc(p.name||'—')+'</h2><p>'+esc([p.code,p.category,catalogCountry].filter(Boolean).join(' · '))+'</p></div><div class="bk-inline">'+action('product-edit',t('Düzenle','Edit'),'primary',p.id)+action('catalog-country',t('Ülke ayarı','Country settings'),'',p.id)+(window.BKFeatureCenter?.enabled('prices')!==false?flowBtn('prices',t('Fiyat grafikleri','Price charts'),'products',p.id):'')+(memberRole==='admin'?'<button type="button" class="btn tiny bk-quiet-delete" data-bk-record-delete data-bk-record-kind="products" data-bk-record-id="'+esc(p.id)+'">'+esc(t('Kaydı sil','Delete record'))+'</button>':'')+'</div></div>'+crmSection(t('Genel bilgiler','General information'),'<dl class="bk-crm-detail-fields">'+info+'</dl>')+crmSection(t('Fiyat bilgileri','Price information'),'<dl class="bk-crm-detail-fields">'+pricing+'</dl>')+productOrderArchive(p)+feedTools+sections+(memberRole==='admin'?'<div class="bk-record-lifecycle"><small>'+esc(t('Bağlı evrak ve teknik belge arşivi silinmez.','Linked documents and technical archives are protected.'))+'</small></div>':'')+'</div>'
}
function productsPage(){
 if(!isSales())return heading('Ürün Listesi',ui('Yetkili kullanıcılar.','Authorized users only.'));
 if(productDetailId){const p=products().find(x=>x.id===productDetailId);if(p)return productDetail(p);productDetailId=''}
 return catalogPageV33()
}

function shortcutsPage(){
 const all=state.shortcuts||[];
 return heading('Kısayollar','Sık kullanılan şirket bağlantılarını ve çalışma alanlarını tek noktadan açın.',canWrite()?action('new-shortcut','Yeni kısayol','primary'):'')+`<div class="module-grid">${[['orders','Lojistik Kontrol','truck'],['quotes','Navlun Teklifleri','ship'],['labels','Etiket Stok','tag'],...(isSales()?[['crm','CRM & Satış','home'],['documents','Evrak Hazırlama','file'],['products','Ürün Listesi','file']]:[])].map(([p,t,i])=>`<button class="card module" data-page="${p}"><div class="modicon">${ico(i)}</div><div><h3>${esc(t)}</h3><p>Çalışma alanını aç</p></div></button>`).join('')}</div><div class="section"><h2>Kaydedilen bağlantılar</h2></div><div class="module-grid">${all.map(o=>`<div class="card setting"><h2>${esc(o.name)}</h2><p>${esc(o.category||'')} · ${esc(o.notes||'')}</p><div class="bk-inline">${safeLink(o.url)&&clean(o.url).startsWith('https://')?`<a class="btn primary" href="${esc(safeLink(o.url))}" target="_blank" rel="noopener noreferrer">Aç</a>`:''}${canWrite()?action('edit-shortcut','Düzenle','tiny',o.id):''}${memberRole==='admin'?'<button type="button" class="btn tiny bk-quiet-delete" data-bk-record-delete data-bk-record-kind="shortcuts" data-bk-record-id="'+esc(o.id)+'">'+esc(ui('Kaydı sil','Delete record'))+'</button>':''}</div></div>`).join('')||'<div class="card empty">Henüz dış bağlantı eklenmemiş.</div>'}</div>`;
}
function csvLikeExport(kind,headers,rows,name){download(makeXlsx({[kind]:[headers,...rows]}),name+' - '+localDate()+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');toast('Excel çıktısı oluşturuldu.')}
function exportCRM(){
 if(!isSales())return;
 const p=crmFeaturePrefs(),fields=[['Firma','company'],['Ülke','country'],['Şehir','city'],['Adres','address'],['Vergi No','taxId'],['Yetkili','person'],['E-posta','email'],['Telefon','phone'],['Mobil','mobile'],['Web','website'],['Liman','port'],['Durum','status'],['Son iletişim','lastContact'],...(p.followups?[['Sonraki takip','nextContact']]:[]),['Sorumlu','owner'],['Not','notes'],...(p.countryFilter?[['Bölge','crmRegion']]:[]),...(p.interests?[['Ürün ilgileri','productInterests']]:[]),...(p.research?[['Araştırma','researchNotes'],['Kaynak','researchSource']]:[])];
 const sheets={'Müşteriler':[fields.map(x=>x[0]),...state.customers.map(c=>fields.map(x=>x[1]==='crmRegion'?crmRegionFor(c.country):c[x[1]]??''))]},index=crmCustomerIndex(state);
 if(p.opportunities)sheets['Fırsatlar']=[['Müşteri','Konu','Referans','Aşama','Para birimi','Tutar','Olasılık %','Beklenen tarih','Takip','Sorumlu','Not'],...state.opportunities.map(o=>[customerName(customerById(o.customerId)),o.title,o.reference,o.stage,o.currency,numeric(o.amount),numeric(o.probability),o.expectedDate,o.nextContact,o.owner,o.notes])];
 if(p.activities)sheets['Görüşmeler']=[['Müşteri','Tarih','Kanal','Konu','Takip','Not'],...state.crm_activities.map(o=>[customerName(customerById(o.customerId)),o.date,o.channel,o.subject,o.nextContact,o.notes])];
 const docRows=type=>[["Müşteri","Referans","Tarih","Durum","Para birimi","Tutar"],...state.customers.flatMap(c=>index.get(c.id).documents.filter(type).map(d=>{let total=null;try{total=calcDoc(d).total}catch{}return [customerName(c),d.reference,d.orderDate||d.invoiceDate,d.status,d.currency,total]}))];
 if(p.history)sheets['Siparişler']=docRows(crmConfirmed);
 if(p.offers)sheets['Teklifler']=docRows(d=>d.purpose==='proforma'&&!d.archivedAt);
 if(p.prospects)sheets['Potansiyel müşteriler']=[fields.map(x=>x[0]),...state.customers.filter(c=>crmIsProspect(c,index.get(c.id))).map(c=>fields.map(x=>x[1]==='crmRegion'?crmRegionFor(c.country):c[x[1]]??''))];
 if(p.analytics)sheets['Satış istatistikleri']=[['Müşteri','Sipariş sayısı','Bilinen tonaj (MT)','Para birimi','Sipariş toplamı','Eksik tutar sayısı','Eksik miktar sayısı'],...state.customers.flatMap(c=>{const s=crmCustomerStats(index.get(c.id).documents,calcDoc);return (s.totals.length?s.totals:[['',null]]).map(([cur,n])=>[customerName(c),s.count,s.tonnage,cur,n,s.missingAmount,s.missingWeight])})];
 download(makeXlsx(sheets),'CRM - '+localDate()+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');toast(ui('CRM Excel çıktısı oluşturuldu.','CRM Excel created.'));
}
const DEFAULT_HS_CODE='230990969013';
const blankItem=()=>({id:id(),productId:'',name:'',hs:DEFAULT_HS_CODE,qty:'',price:'',cost:'',bag:'',label:'',labelColor:'',batch:''});
const itemHasData=x=>!!(clean(x.name)||clean(x.productId)||clean(x.qty)||clean(x.price)||clean(x.cost)||(clean(x.hs)&&clean(x.hs)!==DEFAULT_HS_CODE));
function fillDefaultHS(d){if(d.archivedAt)return;for(const x of d.items||[]){if(!clean(x.hs))x.hs=lineDefaultHS(d,x)}}
const defaultDoc=()=>({id:id(),purpose:'order',documentLanguage:'en',invoiceUnit:'KG',sellerKey:'',signatureApproved:false,includeStandardDocs:'Hayır',commercialNote:'',bankBranch:'',status:'Taslak',customerId:'',sourceOrderId:'',opportunityId:'',company:'',country:'',city:'',address:'',taxId:'',person:'',email:'',website:'',phone:'',mobile:'',reference:'',orderDate:localDate(),invoiceDate:localDate(),currency:'USD',payment:'',incoterm:'',validity:'',shipmentTime:'',origin:'TURKEY',supplyCountry:'',loadingPort:'',port:'',vessel:'',booking:'',sellerName:'BIRSEN KIMYA SAN. A.S.',sellerAddress:'',sellerPhone:'',sellerEmail:'',sellerFax:'',sellerCity:'',sellerPostal:'',sellerCountry:'TÜRKİYE',sellerTax:'',bankName:'',swift:'',iban:'',bankCurrency:'USD',bankReviewed:'Kontrol edilmedi',batch:'',productionDate:'',expiryDate:'',packageKg:25,packageType:'BAGS',pallet:'',unitCount:'',grossFactor:1.05,freightRevenue:'',fobOverride:'',manualTotal:'',containerCount:0,allocationMode:'manual',formM:'',baNumber:'',packingPort:'',containerType:'40 HC',netLimitMt:26,shippingMethod:'DENİZ YOLU',shippingIncoterm:'',blType:'',freightTerm:'',notifyCompany:'',notifyAddress:'',notifyPhone:'',secondNotifyCompany:'',secondNotifyAddress:'',secondNotifyPhone:'',placeReceipt:'',placeDelivery:'',loadingNote:'',loadingContact:'',customsBroker:'',blDraftEmails:'',freightCost:'',insuranceCost:0,otherCost:0,paid:0,paymentDue:'',notes:'',targetMargin:'',items:[blankItem()],containers:[],...getDefaults()});
function getDefaults(){const s=state.doc_settings.find(x=>x.id==='company-defaults');if(!s)return {};const allowed=['sellerName','sellerAddress','sellerPhone','sellerEmail','sellerFax','sellerCity','sellerPostal','sellerCountry','sellerTax','bankName','swift','iban','bankCurrency','origin','packageKg','packageType','grossFactor','loadingPort','shippingMethod','netLimitMt'];return {...Object.fromEntries(allowed.filter(k=>s[k]!==undefined).map(k=>[k,s[k]])),bankReviewed:s.reviewRequired===false?'Onaylandı':'Kontrol edilmedi'}}
const deep=o=>JSON.parse(JSON.stringify(o));
function chooseCustomer(d,c){if(!c)return;if(countryKey(c.country)==='nijerya'&&/bsf/i.test(customerName(c))){if(!d.blType)d.blType='ORIGINAL';if(!d.freightTerm)d.freightTerm='PREPAID'}const changed=d.customerId!==c.id;if(changed){d.formM='';d.baNumber='';d.signatureApproved=false;if(!(state.documents||[]).some(x=>x.id===d.id&&x.sourceOrderId===d.sourceOrderId))d.sourceOrderId='';d.port='';d.packingPort=''}if(changed&&d.health){d.health={...d.health,country:upperCountry(c.country),reviewed:false,checklist:{},warranties:{}}}Object.assign(d,{sourceDocumentProfiles:deep(c.sourceDocumentProfiles||{}),customerId:c.id,company:customerName(c),country:c.country||'',city:c.city||'',address:c.address||'',taxId:c.taxId||'',person:c.person||'',email:c.email||'',phone:c.phone||'',mobile:c.mobile||'',website:c.website||'',port:c.port||d.port||'',payment:c.payment||(changed?'':d.payment)||'',incoterm:c.incoterm||(changed?'':d.incoterm)||''})}
function chooseOrder(d,o){if(!o)return;const c=state.customers.find(x=>(low(customerName(x))===low(o.company)||low(x.shortName)===low(o.company))&&countryKey(x.country)===countryKey(o.country));if(c)chooseCustomer(d,c);d.sourceOrderId=o.id;Object.assign(d,{company:c?customerName(c):(o.company||d.company),country:o.country||d.country,reference:o.no||d.reference,port:o.port||d.port,loadingPort:o.loadingPort||d.loadingPort,booking:o.booking||d.booking,containerType:o.containerType||d.containerType,containerCount:numeric(o.containerCount)??d.containerCount});if(numeric(o.price)!==null&&(!o.currency||o.currency===d.currency))d.freightCost=o.price;fitContainers(d);}
function ensureManualContainers(d){
 if(d.allocationMode==='manual')return;
 // Preserve previously computed loads in legacy saved records, not newly created ones.
 if(d.allocationMode==='auto'){
  const c=calcDoc(d);d.containers=c.containers.map((o,i)=>({...d.containers[i],...(isBulk(d)?{bulkAllocationsKg:Object.fromEntries(o.details.map(x=>[x.itemId,x.qty]))}:{allocations:Object.fromEntries(o.details.map(x=>[x.itemId,x.bags]))})}));
 }
 d.allocationMode='manual';
}
function fitContainers(d){const count=Math.min(40,Math.max(0,Math.trunc(n0(d.containerCount))));const old=d.containers||[];d.containers=Array.from({length:count},(_,i)=>({number:old[i]?.number||'',seal:old[i]?.seal||'',limit:old[i]?.limit??'',allocations:{},...old[i]}))}
function openDoc(record=null,seed={}){
 if(!isSales())return;
 if(docDirty){requestDocExit(()=>openDoc(record,seed));return;}
 outputArtChoices.clear();outputArtOrder=null;validationOrder=null;validationMode=null;archiveEditMode=false;
 if(record?.deletedAt)return;
 archiveSelection=null;
 rememberDocumentOrigin();
 if(record?.archivedAt){archiveEditMode=!!seed.editArchive&&mayTrashDocs();docDraft={...deep(record),signatureApproved:false};restoreSavedBank(docDraft);docRev=revisionMap.get(rk('documents',record.id));docDirty=false;docHistoryTab='history';page='documents';render();window.scrollTo(0,0);return}
 docHistoryTab=(record?.purpose==='order'||seed.order)?'active':'quotes';
 docDraft=record?{...defaultDoc(),...deep(record)}:defaultDoc();docRev=record?revisionMap.get(rk('documents',record.id)):null;
 if(seed.customer)chooseCustomer(docDraft,seed.customer);if(seed.order)chooseOrder(docDraft,seed.order);
 if(seed.opportunity){const o=seed.opportunity;chooseCustomer(docDraft,customerById(o.customerId));docDraft.opportunityId=o.id;docDraft.reference=o.reference||'';docDraft.currency=o.currency||'USD';docDraft.notes=o.notes||''}
 initSeller(docDraft,!record);if(!record)docDraft.purpose=seed.order?'order':'proforma';if(!docDraft.archivedAt){const c=state.customers.find(x=>x.id===docDraft.customerId)||state.customers.find(x=>countryKey(x.country)===countryKey(docDraft.country)&&[customerName(x),x.shortName].some(n=>clean(n)&&low(n)===low(docDraft.company)));if(c){for(const k of ['address','city','phone','mobile','email','person','taxId','website','port'])if(!clean(docDraft[k])&&clean(c[k]))docDraft[k]=c[k];if(!docDraft.customerId)docDraft.customerId=c.id}}fillDefaultHS(docDraft);matchPackaging(docDraft,false);
 fitContainers(docDraft);ensureManualContainers(docDraft);docDraft.health=healthData(docDraft);docDirty=!record&&!!(seed.customer||seed.order||seed.opportunity);docTab='main';containerOpen=new Set([0]);docOpenSections=new Set(['main','items']);page='documents';render();window.scrollTo(0,0);
}
function packingModeOf(d){if(['loose','pallet','bulk'].includes(d.packingMode))return d.packingMode;const p=clean(d.pallet).toLowerCase();return p&&!/no|yok|paletsiz|without|dökme|loose/.test(p)&&(/palet|pallet/.test(p)||numeric(d.unitCount)>0)?'pallet':/^bulk$/i.test(clean(d.packageType))?'bulk':'loose'}
const isBulk=d=>packingModeOf(d)==='bulk';
function packageDescription(d){if(isBulk(d))return 'BULK';return [d.packageKg?d.packageKg+' KG':'',d.packageType,packingModeOf(d)==='pallet'?'PALLETIZED':''].filter(Boolean).join(' ')}
function packageModeFields(d){
 const mode=packingModeOf(d),bulk=mode==='bulk';
 return fieldWrap(ui('Yükleme şekli','Loading / packaging mode'),`<select data-df="packingMode"><option value="loose"${mode==='loose'?' selected':''}>${esc(ui('Paletsiz (çuvallı)','Loose bags / packages'))}</option><option value="pallet"${mode==='pallet'?' selected':''}>${esc(ui('Paletli','Palletized'))}</option><option value="bulk"${bulk?' selected':''}>${esc(ui('Ambalajsız dökme','Unpackaged bulk'))}</option></select>`)+(bulk?'':fieldInput('packageKg',ui('Paket kg','Package kg'),'number',d.packageKg,'min="0.001" step="any"')+fieldSuggest('packageType',ui('Paket türü','Package type'),d.packageType,['BAGS','KRAFT BAGS','PP BAGS','SACKS','CARTONS','DRUMS','BIG BAGS','BOTTLES']))+(mode==='pallet'?fieldInput('unitCount',ui('Palet sayısı','Pallet count'),'number',d.unitCount,'min="1" step="1"')+fieldInput('pallet',ui('Palet türü / açıklama','Pallet type / note'),'text',d.pallet):'');
}
async function changePackingMode(value){
 const d=docDraft;if(!d||!['loose','pallet','bulk'].includes(value)||packingModeOf(d)===value)return;
 const old=packingModeOf(d),cross=(old==='bulk')!==(value==='bulk');
 if(cross&&d.containers.some(c=>Object.keys(c.allocations||{}).length||Object.keys(c.bulkAllocationsKg||{}).length)&&!await panelConfirm(ui('Ambalajlı ve ambalajsız dökme arasında geçiş yaparken manuel konteyner dağılımı yeniden hesaplanacak. Devam edilsin mi?','Changing between packaged and bulk cargo recalculates the manual container plan. Continue?'))){render();return}
 d.packingMode=value;if(cross){d.allocationMode='manual';for(const c of d.containers){c.allocations={};c.bulkAllocationsKg={}}}
 if(value==='pallet'){if(!clean(d.pallet)||/no|yok|paletsiz|without|dökme|loose/i.test(d.pallet))d.pallet='PALLETIZED'}else{d.pallet='';d.unitCount=''}
 d.signatureApproved=false;if(d.health)d.health.reviewed=false;docDirty=!d.__example;render()
}
function calcDoc(d){
 const bulk=isBulk(d),pack=bulk?1:numeric(d.packageKg),grossFactor=numeric(d.grossFactor),rows=(Array.isArray(d.items)?d.items:[]).filter(itemHasData).map((x,i)=>{
  const qty=numeric(x.qty),price=numeric(x.price),cost=numeric(x.cost),bags=!bulk&&qty!==null&&pack!==null&&pack>0?qty/pack:null;
  return {...x,hs:clean(x.hs)||(!d.archivedAt?lineDefaultHS(d,x):''),batch:batchFor(d,x,i),qty,price,cost,bags,amount:qty!==null&&price!==null?round(qty*price):null,gross:qty!==null&&grossFactor!==null?round(qty*grossFactor,3):null,costAmount:qty!==null&&cost!==null?round(qty*cost):null}
 });
 const sum=(a,k)=>round(a.reduce((s,x)=>s+(x[k]??0),0),3);
 const net=sum(rows,'qty'),gross=rows.every(x=>x.gross!==null)?sum(rows,'gross'):null,bags=rows.every(x=>x.bags!==null)?sum(rows,'bags'):null;
 const salesComplete=rows.length>0&&rows.every(x=>x.qty!==null&&x.qty>0&&x.price!==null&&x.price>=0);
 const itemTotal=salesComplete?round(sum(rows,'amount')):null;
 const fob=numeric(d.fobOverride)??itemTotal,freightRevenue=n0(d.freightRevenue),total=numeric(d.manualTotal)??(fob!==null?round(fob+freightRevenue):null);
 const costComplete=rows.length>0&&rows.every(x=>x.costAmount!==null&&x.cost>=0&&x.qty>0)&&numeric(d.freightCost)!==null&&numeric(d.insuranceCost)!==null&&numeric(d.otherCost)!==null;
 const productCost=costComplete?round(sum(rows,'costAmount')):null,totalCost=costComplete?round(productCost+n0(d.freightCost)+n0(d.insuranceCost)+n0(d.otherCost)):null;
 const profit=total!==null&&totalCost!==null?round(total-totalCost):null,margin=profit!==null&&total>0?round(profit/total*100):null;
 const paid=numeric(d.paid)??0,outstanding=total===null?null:round(total-paid);
 const fractional=!bulk&&rows.some(x=>x.bags===null||x.bags<0||Math.abs(x.bags-Math.round(x.bags))>1e-8);
 const ccount=Math.min(40,Math.max(0,Math.trunc(n0(d.containerCount))));
 const step=bulk?0.001:pack;
 let left=rows.map(x=>({row:x,units:bulk?round((x.qty??0)*1000,0):x.bags===null?0:Math.floor(x.bags+1e-8)}));const containers=[];
 for(let i=0;i<ccount;i++){
  const c=d.containers?.[i]||{},limit=numeric(c.limit)??numeric(d.netLimitMt);
  let free=limit!==null&&limit>0&&step!==null&&step>0?Math.floor(limit*1000/step+1e-8):0,capacity=free;
  const details=[];for(const item of left){const manual=d.allocationMode==='manual';if(!manual&&free<=0)break;
   const raw=manual?numeric(bulk?c.bulkAllocationsKg?.[item.row.id]:c.allocations?.[item.row.id]):null;
   const qtyUnits=bulk&&raw!==null?Math.round(raw*1000):raw;
   const use=manual?(qtyUnits!==null&&Number.isInteger(qtyUnits)&&qtyUnits>0?qtyUnits:0):Math.max(0,Math.min(free,item.units));
   if(!use)continue;item.units-=use;free-=use;
   const qty=round(use*step,3);details.push({itemId:item.row.id,name:item.row.name,hs:item.row.hs,qty,bags:bulk?null:use,gross:grossFactor!==null?round(qty*grossFactor,3):null,batch:item.row.batch||d.batch,bag:item.row.bag,label:item.row.label})
  }
  const loaded=capacity-free,netKg=step!==null?round(loaded*step,3):0;containers.push({...c,index:i+1,limit,capacity:bulk?null:capacity,bags:bulk?null:loaded,net:netKg,gross:grossFactor!==null?round(netKg*grossFactor,3):null,freeNet:limit!==null?round(limit*1000-netKg,3):null,details})
 }
 const unallocated=ccount>0?round(net-containers.reduce((s,c)=>s+c.net,0),3):null;
 const warnings=[];
 if(!clean(d.company))warnings.push(ui('Firma adı eksik.','Company name missing.'));
 if(!clean(d.country))warnings.push(ui('Ülke eksik.','Country missing.'));
 if(!clean(baseRef(d.reference)))warnings.push(referenceExportWarning(d));
 if(!d.orderDate||!d.invoiceDate)warnings.push('Belge tarihleri tamamlanmalı.');
 if(!rows.length||rows.some(x=>!clean(x.name)||x.qty===null||x.qty<=0))warnings.push('Ürün adı ve pozitif miktar girilmeli.');
 if(!salesComplete)warnings.push('Tüm ürünler için geçerli satış fiyatı girilmeli.');
 if(rows.some(x=>!clean(x.hs)))warnings.push('HS kodu eksik olan ürünler var.');
 if((!bulk&&(pack===null||pack<=0))||grossFactor===null||grossFactor<1)warnings.push('Ambalaj ağırlığı veya brüt faktör geçersiz.');
 if(fractional&&rows.length)warnings.push('Miktar, paket ağırlığına tam bölünmüyor; çuval adedini kontrol edin.');
 if(ccount>0&&unallocated>0.0001)warnings.push(`${fnum(unallocated)} kg konteynerlere dağıtılamadı.`);if(ccount>0&&unallocated<-.0001)warnings.push('Konteynerlere sipariş miktarından fazla ürün dağıtılmış.');if(d.allocationMode==='manual'&&ccount>0&&left.some(x=>x.units!==0))warnings.push('Ürün bazında konteyner dağıtımı siparişle eşleşmiyor.');if(containers.some(x=>x.freeNet!==null&&x.freeNet<0))warnings.push('Konteyner net taşıma limiti aşıldı.');if(!bulk&&d.allocationMode==='manual'&&d.containers?.some(x=>Object.values(x.allocations||{}).some(v=>numeric(v)!==null&&(!Number.isInteger(numeric(v))||numeric(v)<0))))warnings.push('Konteyner çuval adetleri pozitif tam sayı olmalı.');if(bulk&&d.allocationMode==='manual'&&d.containers?.some(x=>Object.values(x.bulkAllocationsKg||{}).some(v=>numeric(v)!==null&&numeric(v)<0)))warnings.push('Dökme yük miktarı negatif olamaz.');if(packingModeOf(d)==='pallet'&&!(Number.isInteger(numeric(d.unitCount))&&numeric(d.unitCount)>0))warnings.push('Palet sayısını kontrol edin.');
 if(ccount>0&&containers.some(c=>!c.limit||c.limit<=0))warnings.push('Konteyner net taşıma limitini kontrol edin.');
 // Booking stage: container and seal identifiers may be entered later; they are optional for draft/export.
 if(numeric(d.fobOverride)!==null&&itemTotal!==null&&Math.abs(n0(d.fobOverride)-itemTotal)>.005)warnings.push('Manuel FOB toplamı ürün tutarlarından farklı.');
 if(numeric(d.manualTotal)!==null&&fob!==null&&Math.abs(n0(d.manualTotal)-(fob+freightRevenue))>.005)warnings.push('Manuel nihai toplam hesaplanan toplamdan farklı.');
 if((clean(d.bankName)||clean(d.iban)||clean(d.swift))&&d.bankReviewed!=='Onaylandı')warnings.push('Banka bilgileri doğrulanmadı; müşteri evrakından önce teyit edin.');
 if([d.freightRevenue,d.fobOverride,d.manualTotal,d.paid].some(x=>numeric(x)!==null&&numeric(x)<0))warnings.push('Negatif tutar girilmiş.');
 return {rows,net,gross,bags,itemTotal,fob,freightRevenue,total,productCost,totalCost,profit,margin,paid,outstanding,containers,unallocated,warnings,costComplete,pack,grossFactor};
}
function baseRef(v){return clean(clean(v).replace(/-(?:C|P)$/i,''))}
function docNo(d,k){const b=baseRef(d.reference);return b?b+(k==='ci'?'-C':k==='pl'?'-P':''):''}
const docTypes=[['pi','PROFORMA INVOICE'],['ci','COMMERCIAL INVOICE'],['pl','PACKING LIST'],['order','SİPARİŞ FORMU'],['delivery','İRSALİYE FATURA'],['instruction','YÜKLEME TALİMATI'],['container','CONTAINER LOADING']];
const dateOf=(d,k)=>k==='pi'?d.orderDate:d.invoiceDate;
const docTitle=k=>docTypes.find(x=>x[0]===k)?.[1]||k;
let docHistoryTab='quotes',docHistoryCountry='';

let archiveEditMode=false;
const mayTrashDocs=()=>!!session&&memberRole==='admin';
const trashCount=()=> (state.deletedDocuments||[]).length+state.orders.filter(o=>o.documentHistoryHiddenAt).length;
const documentTypeName=d=>d.archivedAt?ui('Geçmiş sipariş','Archived order'):d.purpose==='proforma'?ui('Proforma / taslak','Quotation / draft'):ui('Kesin sipariş','Confirmed order');
function documentLifecycle(d){
 if(!mayTrashDocs()||d.__example)return '';
 const saved=state.documents.some(x=>x.id===d.id);
 return '<div class="bk-doc-lifecycle"><small>'+esc(saved?ui('Silinen evraklar çöp kutusundan geri getirilebilir.','Deleted documents can be restored from the recycle bin.'):ui('Bu taslak henüz kaydedilmemiş olabilir.','This draft may not have been saved yet.'))+'</small><div class="bk-inline">'+(d.archivedAt&&!archiveEditMode?action('archive-edit',ui('Arşiv kaydını düzenle','Edit archive record'),'tiny',d.id):'')+action('doc-trash',ui('Kaydı sil','Delete record'),'tiny bk-quiet-delete',d.id)+'</div></div>';
}
function docTrashLink(){return mayTrashDocs()?'<div class="bk-doc-trash-link">'+action('doc-trash-page',ui('Silinen kayıtlar','Deleted records')+' ('+trashCount()+')','tiny')+'</div>':''}
function deletedDocumentsPage(){
 if(!mayTrashDocs()){docHistoryTab='quotes';return docListPage()}
 const tr=ui,deleted=[...(state.deletedDocuments||[])].sort((a,b)=>String(b.deletedAt).localeCompare(String(a.deletedAt))),hidden=state.orders.filter(o=>o.documentHistoryHiddenAt).sort((a,b)=>String(b.documentHistoryHiddenAt).localeCompare(String(a.documentHistoryHiddenAt)));
 const rows=[...deleted.map(d=>'<tr><td class="cell-title"><b data-no-i18n>'+esc(d.reference||'—')+'</b><small data-no-i18n>'+esc(d.company||'—')+'</small></td><td>'+esc(documentTypeName(d))+'</td><td>'+text(d.country)+'</td><td>'+dateFmt(String(d.deletedAt).slice(0,10))+'</td><td>'+action('doc-restore',tr('Geri getir','Restore'),'tiny',d.id)+'</td></tr>'),...hidden.map(o=>'<tr><td class="cell-title"><b data-no-i18n>'+esc(o.no||'—')+'</b><small data-no-i18n>'+esc(o.company||'—')+'</small></td><td>'+esc(tr('Gizlenen lojistik geçmişi','Hidden logistics history'))+'</td><td>'+text(o.country)+'</td><td>'+dateFmt(String(o.documentHistoryHiddenAt).slice(0,10))+'</td><td>'+action('history-restore',tr('Geri getir','Restore'),'tiny',o.id)+'</td></tr>')];
 return heading(tr('Silinen kayıtlar','Deleted records'),'',action('doc-history-tab',tr('Listeye dön','Back to list'),'','quotes'))+'<div class="card bk-doc-trash-info">'+esc(tr('Silinen evraklar ve bağlı lojistik kayıtları aktif sipariş, arama ve raporlarda görünmez. Geri getirildiğinde eski aşamasına döner. Fiziksel stok sayımı değişmez. Lojistik geçmişinden kaldırılan kayıtlar lojistik kontrol bölümünde kalır.','Deleted documents and linked logistics are excluded from active orders, search and reports. Restore returns both to their previous stage. Physical stock stays unchanged. Hidden logistics-history records remain in Logistics.'))+'</div><div class="bk-doc-trash-table">'+gridCard('documents-trash',['!reference','type','country','date','!actions'],[tr('Referans / Müşteri','Reference / Customer'),tr('Kayıt türü','Record type'),tr('Ülke','Country'),tr('Silinme tarihi','Deleted date'),''],rows,tr('Silinen kayıt yok.','No deleted records.'))+'</div>';
}
async function trashDocument(k){
 if(autoDraftTask)await autoDraftTask;
 if(!mayTrashDocs())return;if(saveBusy){toast(ui('Diğer kayıt işlemi tamamlanıyor.','Another record operation is finishing.'));return}invalidatePanelRead();
 const owner=session.user?.id,opened=docDraft?.id===k?docDraft:null,d=state.documents.find(x=>x.id===k);
 if(!d&&!opened||opened?.__example)return;
 if(!d&&opened&&docRev!==null){toast(ui('Kaydı yenileyin.','Refresh the record.'));return}
 const rev=d?(opened?docRev:revisionMap.get(rk('documents',k))):null;
 if(d&&rev==null){toast(ui('Kayıt sürümü bulunamadı. Yenileyin.','Record revision unavailable. Refresh first.'));return}
 saveBusy=true;
 try{
  const label=(d||opened).reference||ui('Referansı olmayan taslak','Draft without reference'),isOrder=d?.purpose!=='proforma'&&!!d&&!d.archivedAt;
  const msg=label+' · '+((d||opened).company||'')+'\n\n'+(d?ui('Bu evrak silinen kayıtlara taşınacak; arama ve satış raporlarından çıkarılacak. Geri getirebilirsiniz.','This document will move to the recycle bin and be excluded from search and sales reports. You can restore it.'):ui('Kaydedilmemiş taslak kapatılacak.','The unsaved draft will be discarded.'))+(isOrder?'\n'+ui('Varsa otomatik etiket rezervasyonu kapanır. Bağlı lojistik kaydı da aktif listelerden kaldırılır. Fiziksel sayım değişmez; kullanılan etiketler stoğa eklenmez.','Any automatic label reservation is released. Linked logistics is also removed from active lists. Physical counts stay unchanged; used labels are not added back.'):d?'\n'+ui('Varsa bağlı lojistik kaydı aktif listelerden kaldırılır; fiziksel stok değişmez.','Any linked logistics is removed from active lists; physical stock stays unchanged.'):'')+(opened&&docDirty?'\n'+ui('Son kayıttan sonraki değişiklikler kaybolacak; yalnızca kaydedilmiş bilgiler geri getirilebilir.','Unsaved changes will be discarded; only saved data can be restored.'):'');
  if(!await panelConfirm(msg,{title:ui('Kaydı sil','Delete record'),accept:ui('Sil','Delete'),danger:true}))return;
  if(!mayTrashDocs()||session.user?.id!==owner||(opened&&docDraft!==opened))return;
  if(d){toast(ui('Kayıt siliniyor…','Deleting record…'));const next={...deep(d),deletedAt:new Date().toISOString(),deletedBy:owner,deletedLabelState:{had:Object.prototype.hasOwnProperty.call(d,'labelsReleased'),value:d.labelsReleased??null},labelsReleased:true};await saveRecord('documents',next,false,rev)}
  if(session?.user?.id!==owner)return;
  if(opened){docDraft=null;docDirty=false;docRev=null;archiveEditMode=false;validationOrder=null;validationMode=null;outputArtChoices.clear();outputArtOrder=null}
  docHistoryTab=(d||opened).archivedAt?'history':(d||opened).purpose==='proforma'?'quotes':'active';render();window.scrollTo(0,0);toast(d?ui('Kayıt silinen kayıtlara taşındı.','Record moved to recycle bin.'):ui('Taslak kapatıldı.','Draft discarded.'));
 }catch(err){toast(err.message)}finally{saveBusy=false}
}
async function restoreDocument(k){
 if(!mayTrashDocs()||saveBusy||docDraft)return;invalidatePanelRead();const owner=session.user?.id,d=(state.deletedDocuments||[]).find(x=>x.id===k),rev=revisionMap.get(rk('documents',k));if(!d||rev==null)return;
 const conflict=clean(d.reference)&&clean(d.company)&&state.documents.find(o=>o.id!==d.id&&low(baseRef(o.reference))===low(baseRef(d.reference))&&low(o.company)===low(d.company));
 if(conflict){toast(ui('Aynı müşteri ve referansla aktif kayıt var. Geri getirmeden önce bu çakışmayı çözün.','An active record has the same customer and reference. Resolve the conflict before restoring.'));return}
 const next=deep(d),prior=next.deletedLabelState;delete next.deletedAt;delete next.deletedBy;delete next.deletedLabelState;if(d.archivedAt)next.labelsReleased=true;else if(prior?.had)next.labelsReleased=prior.value;else delete next.labelsReleased;
 const reserve=next.purpose==='order'&&!next.archivedAt&&next.labelsReleased!==true&&!isBulk(next);
 saveBusy=true;
 try{
  if(!await panelConfirm((d.reference||'—')+' · '+(d.company||'')+'\n\n'+ui('Kayıt ve varsa bağlı lojistik bilgileri önceki aşamasına geri getirilecek.','This record and any linked logistics return to their previous stage.')+(reserve?'\n'+ui('Etiket rezervasyonu yeniden hesaplanır; fiziksel stok değişmez. Yeterli stok yoksa stok uyarısı oluşabilir.','Label reservation is recalculated; physical stock stays unchanged. Insufficient stock may generate a stock alert.') : ''),{title:ui('Kaydı geri getir','Restore record'),accept:ui('Geri getir','Restore')}))return;
  if(!mayTrashDocs()||session.user?.id!==owner)return;await saveRecord('documents',next,false,rev);if(session?.user?.id!==owner)return;render();toast(ui('Kayıt geri getirildi.','Record restored.'));
 }catch(err){toast(err.message)}finally{saveBusy=false}
}
async function setLegacyHistoryHidden(k,hide){
 if(!mayTrashDocs()||saveBusy||docDraft)return;invalidatePanelRead();const owner=session.user?.id,o=state.orders.find(x=>x.id===k),rev=revisionMap.get(rk('orders',k));if(!o||rev==null||!!o.documentHistoryHiddenAt===hide)return;
 if(hide&&(!o.eta||diff(localDate(),o.eta)<0||[...state.documents,...(state.deletedDocuments||[])].some(d=>d.sourceOrderId===o.id)))return;
 saveBusy=true;
 try{
  if(!await panelConfirm((o.company||'')+' · '+(o.no||'')+'\n\n'+(hide?ui('Bu satır yalnızca evrak hazırlama sipariş geçmişinden kaldırılacak. Lojistik Kontrol kaydı ve stoklar korunacak. Silinen kayıtlar bölümünden geri getirebilirsiniz.','This row is removed only from document order history. The Logistics record and stock remain unchanged. Restore it from deleted records.'):ui('Bu lojistik kaydı sipariş geçmişinde tekrar gösterilebilecek.','This logistics record can appear in order history again.')),{title:hide?ui('Geçmiş satırını kaldır','Remove history row'):ui('Geçmiş satırını geri getir','Restore history row'),accept:hide?ui('Kaldır','Remove'):ui('Geri getir','Restore'),danger:hide}))return;
  if(!mayTrashDocs()||session.user?.id!==owner)return;const next={...o};if(hide){next.documentHistoryHiddenAt=new Date().toISOString();next.documentHistoryHiddenBy=owner}else{delete next.documentHistoryHiddenAt;delete next.documentHistoryHiddenBy}await saveRecord('orders',next,false,rev);if(session?.user?.id!==owner)return;render();toast(hide?ui('Geçmiş satırı kaldırıldı.','History row removed.'):ui('Geçmiş satırı geri getirildi.','History row restored.'));
 }catch(err){toast(err.message)}finally{saveBusy=false}
}
async function beginArchiveCorrection(k){
 if(!mayTrashDocs()||saveBusy)return;const d=state.documents.find(x=>x.id===k);if(!d?.archivedAt)return;
 if(!await panelConfirm(ui('Geçmiş siparişin kayıtlı bilgilerini düzeltebilirsiniz. Sipariş geçmişte kalır, etiket rezervasyonu açılmaz. Daha önce gönderilmiş veya imzalanmış gerçek belgeler değişmez.','You can correct saved historical order data. The order stays archived and label reservations remain closed. Previously sent or signed originals are unchanged.'),{title:ui('Arşiv kaydını düzenle','Edit archive record'),accept:ui('Düzenle','Edit')}))return;
 if(mayTrashDocs())openDoc(d,{editArchive:true});
}
async function saveArchiveCorrection(){
 const d=docDraft;if(!archiveEditMode||!mayTrashDocs()||!d?.archivedAt||saveBusy)return;
 const owner=session.user?.id,original=state.documents.find(x=>x.id===d.id),rev=docRev;if(!original?.archivedAt||rev==null){toast(ui('Kaydı yenileyin.','Refresh the record.'));return}
 const next={...deep(d),purpose:original.purpose||'order',status:'Tamamlandı',archivedAt:original.archivedAt,archiveOrderNo:original.archiveOrderNo,sourceOrderId:original.sourceOrderId,labelsReleased:true,signatureApproved:false};
 // Do not refill historical packaging/price data using current master records.
 try{validateSave(next)}catch(err){toast(err.message);return}
 saveBusy=true;
 try{
  if(!await panelConfirm(ui('Arşivdeki kayıtlı veriler güncellenecek ve işlem geçmişine yazılacak. Sipariş geçmişte ve rezervasyonu kapalı kalacak.','Saved archive data will be updated and audited. The order remains archived and its reservation stays closed.'),{title:ui('Arşiv düzeltmesini kaydet','Save archive correction'),accept:ui('Kaydet','Save')}))return;
  if(!mayTrashDocs()||session.user?.id!==owner||docDraft!==d)return;
  await saveRecord('documents',next,false,rev);if(session?.user?.id!==owner||docDraft!==d)return;
  docDraft={...deep(state.documents.find(x=>x.id===d.id)||next),signatureApproved:false};docRev=revisionMap.get(rk('documents',d.id));docDirty=false;archiveEditMode=false;docHistoryTab='history';render();toast(ui('Arşiv kaydı güncellendi.','Archive record updated.'));
 }catch(err){toast(err.message)}finally{saveBusy=false}
}


/* Unified document history reads the same reconciled archive model as CRM sales.
   It does not materialize editable documents or reserve inventory. */
let sourceHistoryMemo=null;
function historicalSourceOrders(){
 if(!isSales()||!window.BKReports?.salesModel)return [];
 if(sourceHistoryMemo?.state===state&&sourceHistoryMemo.cycle===panelRenderCycle&&sourceHistoryMemo.epoch===panelDataEpoch)return sourceHistoryMemo.rows;
 const rows=window.BKReports.salesModel(state,calcDoc,crmMatchCustomer).rows.filter(x=>x.archiveOnly&&x.archived&&!x.duplicate&&!x.reportExcluded);
 sourceHistoryMemo={state,cycle:panelRenderCycle,epoch:panelDataEpoch,rows};return rows;
}
function historySourceMatch(r){
 return matchesHistory({company:r.customer,country:r.country,reference:r.ref,archiveOrderNo:r.orderNo,status:r.status});
}
function historySourceRow(r,crm=false){
 const t=ui,ref=esc(r.ref||r.orderNo),title=[r.ref,r.customer].filter(Boolean).join(' · ');
 const ident='<td class="cell-title"><b data-no-i18n>'+ref+'</b>'+(crm?'':'<small data-no-i18n>'+esc(r.customer)+'</small>')+(r.orderNo?'<small>'+esc(t('Sipariş','Order'))+' #'+esc(r.orderNo)+'</small>':'')+'</td>';
 const attr=' class="bk-record-click bk-source-history-row" tabindex="0" data-bk="doc-open-source-history" data-bkid="'+esc(r.sourceId)+'" aria-label="'+esc(title)+'"';
 if(crm)return '<tr'+attr+'>'+ident+'<td>'+dateFmt(r.date)+'</td><td>'+esc(t('Tamamlandı','Completed'))+'</td><td><b>'+amt(r.sale,r.currency)+'</b></td></tr>';
 return '<tr'+attr+'>'+ident+'<td>'+text(r.country)+'</td><td>'+dateFmt(r.date)+'</td><td>'+fnum(r.qty)+'</td><td><b>'+amt(r.sale,r.currency)+'</b></td><td>'+badge(t('Tamamlandı','Completed'),'green')+'</td><td class="bk-history-chevron" aria-hidden="true">›</td></tr>';
}

function archiveEvidenceDocuments(r){
 const c=customerById(r.customerId);if(!c)return [];
 const ids=new Set([r.sourceId,...(r.evidence||[]).map(x=>x.id)]);
 return (c.sourceDocuments||[]).filter(d=>ids.has(d.driveId)||(d.relatedSaleReference===r.ref&&d.salesReview?.logisticsId===r.logisticsId)).sort((a,b)=>Number(b.driveId===r.sourceId)-Number(a.driveId===r.sourceId)||String(a.type).localeCompare(String(b.type)));
}
function archiveFieldGrid(fields,showMissing=false){
 return '<div class="bk-history-ident bk-evidence-field-grid">'+fields.filter(x=>x&&(showMissing||String(x[1]??'').trim())).map(([k,v])=>'<div><small>'+esc(k)+'</small><b data-no-i18n>'+esc(String(v??'').trim()?v:'—')+'</b></div>').join('')+'</div>'
}
function archiveLogisticsHTML(o,d={}){
 const t=ui,field=(key,alternate=key)=>o?.[key]??d[alternate],freight=numeric(o?.price);
 const fields=[[t('Yükleme tarihi','Loading date'),field('loading')],[t('Yükleme limanı','Loading port'),field('loadingPort')],[t('Varış limanı','Discharge port'),field('port')],[t('Forwarder','Forwarder'),field('forwarder')],['ETD',field('etd')],['ETA',field('eta')],[t('Booking no','Booking no'),field('booking')],[t('Gemi','Vessel'),field('vessel')],[t('Konteyner tipi','Container type'),field('containerType')],[t('Konteyner adedi','Container count'),field('containerCount')],[t('Konşimento durumu','B/L status'),field('bl')],[t('Kayıtlı navlun','Recorded freight'),freight===null?'':amt(freight,o.currency||'')],[t('Teslim şekli','Delivery terms'),d.incoterm],[t('Ödeme koşulu','Payment terms'),d.payment]];
 return '<section class="card bk-source-history-products"><h3>'+esc(t('Lojistik bilgileri','Logistics information'))+'</h3>'+archiveFieldGrid(fields,true)+(o?action('history-logistics',t('Lojistik kaydını aç','Open logistics record'),'tiny',o.id):'')+'</section>'
}
function archiveDetailCore({company,country,ref,orderNo,date,status,metrics,rows,footer,controls,note}){
 const t=ui,price=x=>numeric(x.price)===null?'—':new Intl.NumberFormat(window.BKI18n?.locale?.()||'tr-TR',{maximumFractionDigits:6}).format(Number(x.price))+' '+(x.currency||'')+' / '+(x.unit||'KG');
 return heading(t('Geçmiş sipariş','Archived order'),[ref,company].filter(Boolean).join(' · '),controls)
 +'<div class="card bk-history-explainer"><b>'+esc(status)+'</b><p>'+esc(note)+'</p></div>'
 +'<div class="card bk-archive-summary">'+archiveFieldGrid([[t('Müşteri','Customer'),company],[t('Ülke','Country'),country],[t('Sipariş','Order'),orderNo||ref],[t('Referans','Reference'),ref],[t('Belge tarihi','Document date'),date?dateFmt(date):'']],true)+'<div class="bk-history-metrics">'+metrics.map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('')+'</div></div>'
 +'<div class="section"><h2>'+esc(t('Ürünler','Products'))+'</h2></div>'
 +gridCard('archive-products',['!product','hs','weight','sales-quantity','bags','price','amount','label'],[t('Ürün / kalem','Product / item'),'HS Code',t('Net kg','Net kg'),t('Satış miktarı','Sales quantity'),t('Çuval','Bags'),t('Birim fiyat','Unit price'),t('Tutar','Amount'),t('Etiket','Label')],rows.map(x=>'<tr><td class="cell-title" data-no-i18n>'+esc(x.name||'—')+'</td><td>'+esc(x.hs||'—')+'</td><td>'+fnum(numeric(x.qty))+'</td><td>'+esc(numeric(x.qty)===null?'—':fnum(numeric(x.unitQty??x.qty))+' '+(x.unit||'KG'))+'</td><td>'+fnum(numeric(x.bags))+'</td><td>'+esc(price(x))+'</td><td>'+amt(numeric(x.amount),x.currency||'')+'</td><td>'+colorChip(x.labelColor)+'</td></tr>'),t('Doğrulanmış ürün satırı bulunamadı.','No verified product lines found.'))+(footer||'')
}
function archiveSourceMetadata(r){
 const source=(customerById(r.customerId)?.sourceDocuments||[]).find(d=>d.driveId===r.sourceId);
 const raw=Array.isArray(source?.archiveSale?.items)?source.archiveSale.items:[];
 return r.lines.map((line,i)=>{
  const x=raw[i],same=x&&numeric(x.qty)===numeric(line.qty);
  return {...line,productId:line.product?.startsWith('id:')?line.product.slice(3):'',hs:same?clean(x.hs||x.hsCode):'',bag:same?clean(x.bag):'',label:same?clean(x.label):'',labelColor:same?clean(x.labelColor):'',currency:r.currency}
 })
}
function sourceArchiveRepeatSeed(r){
 const c=customerById(r.customerId),o=state.orders.find(x=>x.id===r.logisticsId),d=defaultDoc();
 if(c)chooseCustomer(d,c);
 Object.assign(d,{customerId:r.customerId||d.customerId,company:r.customer||d.company,country:r.country||d.country,reference:r.ref||r.orderNo,orderDate:r.date,invoiceDate:r.date,currency:r.currency,port:o?.port||d.port,loadingPort:o?.loadingPort||d.loadingPort,containerType:o?.containerType||d.containerType,shippingMethod:o?.shippingMethod||d.shippingMethod});
 let converted=false;
 d.items=archiveSourceMetadata(r).filter(x=>numeric(x.qty)>0&&clean(x.name)).map(x=>{
  const perKg=x.unit&&x.unit!=='KG';if(perKg)converted=true;
  const price=perKg?(numeric(x.amount)===null?'':Number((Number(x.amount)/Number(x.qty)).toFixed(8))):(numeric(x.price)??'');
  return {...x,price};
 });
 d.repeatReviewNote=converted?ui('Litre/adet fiyatları doğrulanmış satır tutarı ve net kg üzerinden kg fiyatına çevrildi. Yeni fiyatları ve satış birimini kontrol edin.','Litre/piece prices were converted to per-kg prices using verified line amounts and net weight. Review prices and sales units.'):'';
 return d;
}
function logisticsRepeatSeed(o){
 const d=defaultDoc(),c=crmMatchCustomer(o,state.customers);
 if(c)chooseCustomer(d,c);
 Object.assign(d,{company:c?customerName(c):o.company||'',country:o.country||d.country,reference:o.no||o.id,orderDate:o.orderDate||o.loading||'',invoiceDate:o.orderDate||o.loading||'',port:o.port||d.port,loadingPort:o.loadingPort||d.loadingPort,containerType:o.containerType||d.containerType,shippingMethod:o.shippingMethod||d.shippingMethod,items:[],repeatReviewNote:ui('Bu lojistik kaydı için doğrulanmış ticari ürün ve fiyat satırları bulunamadı. Ürünleri, miktarları, satış para birimini ve fiyatları elle tamamlayın.','No verified commercial product and price lines were found for this logistics record. Complete products, quantities, sales currency and prices manually.')});
 return d;
}
function archiveEvidenceHTML(r,original){
 const t=ui,docs=archiveEvidenceDocuments(r),o=state.orders.find(o=>o.id===r.logisticsId);
 const labels={'Consignee':t('Alıcı','Consignee'),'Seller':t('Satıcı','Seller'),'Delivery terms':t('Teslim şekli','Delivery terms'),'Net Weight':t('Net ağırlık','Net weight'),'Gross Weight':t('Brüt ağırlık','Gross weight'),'Production Date':t('Üretim tarihi','Production date'),'Expiry Date':t('Son kullanma tarihi','Expiry date'),'Batch No':t('Parti no','Batch no'),'Country of Origin':t('Menşe','Origin'),'Port of Loading':t('Yükleme limanı','Loading port'),'Port of Discharge':t('Varış limanı','Discharge port')};
 const sourceBlock=d=>{
  const f=d.documentFields,head='<div class="bk-evidence-doc-head"><span><b>'+esc(d.type||'—')+'</b><small data-no-i18n>'+esc([f?.reference||d.reference,dateFmt(f?.date||d.date)].filter(Boolean).join(' · '))+'</small></span>'+original(d.driveId,t('Orijinal belge','Original document'))+'</div>';
  if(!f)return '<details class="bk-evidence-doc"><summary>'+esc(d.type||'—')+' · '+esc(d.reference||'')+'</summary>'+head+'</details>';
  const fields=archiveFieldGrid((f.fields||[]).map(x=>[labels[x.label]||x.label,x.value]));
  const lines=Array.isArray(f.headers)&&f.headers.length&&Array.isArray(f.items)&&f.items.length?table(f.headers,f.items.map(row=>'<tr>'+row.map(x=>'<td data-no-i18n>'+esc(x||'—')+'</td>').join('')+'</tr>')):'';
  const totals=Array.isArray(f.totals)&&f.totals.length?'<div class="bk-evidence-totals">'+f.totals.map(row=>'<div data-no-i18n>'+row.filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>').join('')+'</div>':'';
  return '<details class="bk-evidence-doc"'+(/packing list/i.test(d.type)?' open':'')+'><summary>'+esc(d.type||f.title||'—')+' · '+esc(f.reference||d.reference||'')+'</summary>'+head+fields+lines+totals+'</details>';
 };
 return '<section class="card bk-source-history-products"><h3>'+esc(t('Evrak ayrıntıları','Document details'))+'</h3>'+docs.map(sourceBlock).join('')+'</section>'
}

function sourceHistoryDialog(id){
 if(!isSales()||!session)return;
 const r=historicalSourceOrders().find(x=>x.sourceId===id);
 if(!r){toast(ui('Sipariş arşivi bulunamadı.','Order archive not found.'));return}
 if(docDirty){requestDocExit(()=>sourceHistoryDialog(id));return}
 rememberDocumentOrigin();docDraft=null;docDirty=false;docRev=null;archiveEditMode=false;archiveSelection={kind:'source',id};docHistoryTab='history';page='documents';render();window.scrollTo(0,0);
}
function sourceArchiveView(){
 const t=ui,r=historicalSourceOrders().find(x=>x.sourceId===archiveSelection.id);
 if(!r)return heading(t('Geçmiş sipariş','Archived order'),'')+'<div class="callout bk-warn">'+esc(t('Kaynak sipariş artık bulunamadı. Arşive geri dönün.','Source order is no longer available. Return to the archive.'))+'</div>';
 const cur=r.currency,tot=window.BKReports.salesLineTotals([r])[0],o=state.orders.find(x=>x.id===r.logisticsId);
 const original=(key,label)=>/^[A-Za-z0-9_-]{10,200}$/.test(String(key||''))?'<button type="button" class="btn" data-bk-source-preview="'+esc(key)+'">'+esc(label)+'</button>':'';
 const controls=original(r.sourceId,t('Esas alınan evrak','Primary document'))+(r.evidence||[]).filter(x=>x.id!==r.sourceId).map(x=>original(x.id,x.type+(x.amount==null?'':' · '+amt(x.amount,x.currency||cur)))).join('');
 const totals=[[t('Ürün toplamı','Product subtotal'),tot.product],[t('İlave bedeller','Additional charges'),tot.extra],[t('İndirim ve mahsuplar','Discounts and deductions'),tot.adjustment],[t('Diğer fark / navlun','Other difference / freight'),tot.difference]].filter(([,v])=>v!==null&&v!==0);
 const footer='<div class="bk-order-total-footer">'+totals.map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+amt(v,cur)+'</b></div>').join('')+'<div class="bk-order-grand"><small>'+esc(t('Genel toplam','Grand total'))+'</small><b>'+amt(r.sale,cur)+'</b></div></div>';
 return archiveDetailCore({company:r.customer,country:r.country,ref:r.ref,orderNo:r.orderNo,date:r.date,status:t('Tamamlandı · Salt okunur','Completed · Read only'),metrics:[[t('Net miktar','Net quantity'),fnum(r.qty)+' kg'],[t('Çuval adedi','Bag count'),'—'],[t('Ürün toplamı','Product total'),amt(tot.product,cur)],[t('Navlun','Freight'),numeric(o?.price)===null?'—':amt(numeric(o.price),o.currency||'')],[t('Satış toplamı','Total sales'),amt(r.sale,cur)]],rows:archiveSourceMetadata(r),footer,controls:canWrite()?action('source-history-copy',t('Siparişi Tekrarla','Repeat Order'),'primary',r.sourceId):'',note:t('Bu sipariş doğrulanmış kaynak evraklardan alınmıştır. Eski belgeler ve stok değişmez; mevcut olmayan alanlar boş gösterilir.','This order comes from verified source documents. Originals and stock remain unchanged; unavailable fields are left blank.')})
 +archiveLogisticsHTML(o)+ '<section class="card bk-source-history-products"><h3>'+esc(t('Orijinal evraklar','Original documents'))+'</h3><div class="bk-inline bk-source-history-links">'+controls+'</div>'+(r.sourceNote?'<p class="bk-source-history-note">'+esc(r.sourceNote)+'</p>':'')+'</section>'+archiveEvidenceHTML(r,original);
}
function logisticsArchiveView(){
 const t=ui,o=state.orders.find(x=>x.id===archiveSelection.id);
 if(!o)return heading(t('Geçmiş sipariş','Archived order'),'');
 return archiveDetailCore({company:o.company,country:o.country,ref:o.no,orderNo:o.no,date:o.orderDate||o.loading,status:o.loadingStatus||t('Lojistik kaydı','Logistics record'),metrics:[[t('Net miktar','Net quantity'),'—'],[t('Çuval adedi','Bag count'),'—'],[t('Ürün toplamı','Product total'),'—'],[t('Navlun','Freight'),numeric(o.price)===null?'—':amt(numeric(o.price),o.currency||'')],[t('Satış toplamı','Total sales'),'—']],rows:[],controls:canWrite()?action('logistics-repeat',t('Siparişi Tekrarla','Repeat Order'),'primary',o.id):'',note:t('Bu lojistik kaydına bağlı doğrulanmış ticari sipariş yok. Eksik ürün ve satış alanları boş bırakılmıştır.','No verified commercial order is linked to this logistics record. Missing product and sales fields are left blank.')})+archiveLogisticsHTML(o);
}
function repeatSourceForLogistics(o){
 const d=linkedOrderDocument(o);
 if(d)return {kind:'document',record:d};
 const matches=(state.documents||[]).filter(d=>d.purpose==='order'&&!d.deletedAt&&(d.sourceOrderId===o.id||d.id===o.sourceDocumentId||d.id===o.documentId));
 if(matches.length>1)return {kind:'ambiguous'};
 const rows=historicalSourceOrders().filter(r=>r.logisticsId===o.id);
 if(rows.length===1)return {kind:'source',record:rows[0]};
 if(rows.length>1)return {kind:'ambiguous'};
 return {kind:'logistics',record:o};
}
async function openLogisticsHistory(key,repeat=false){
 if(!session||!isSales())return;
 const owner=session.user?.id;
 if(drawer&&!await requestDrawerClose())return;
 if(!session||session.user?.id!==owner||!isSales())return;
 const o=state.orders.find(x=>x.id===key);if(!o)return;
 const chosen=repeatSourceForLogistics(o);
 if(chosen.kind==='ambiguous'){toast(ui('Birden fazla bağlı sipariş var. Doğru siparişi arşivden seçin.','Multiple linked orders found. Select the correct order from history.'));return}
 if(repeat){
  if(chosen.kind==='document')return copyArchiveDraft(chosen.record);
  if(chosen.kind==='source')return copyArchiveDraft(sourceArchiveRepeatSeed(chosen.record));
  return copyArchiveDraft(logisticsRepeatSeed(o),true);
 }
 if(chosen.kind==='document')return openDoc(chosen.record);
 if(chosen.kind==='source')return sourceHistoryDialog(chosen.record.sourceId);
 if(docDirty){requestDocExit(()=>openLogisticsHistory(key,false));return}
 rememberDocumentOrigin();docDraft=null;docDirty=false;docRev=null;archiveEditMode=false;archiveSelection={kind:'logistics',id:key};docHistoryTab='history';page='documents';render();window.scrollTo(0,0);
}
function documentProductFooter(d,c,editable=false){
 const t=ui,src=commercialSource(d),cell=(label,value,id='',grand=false)=>'<div'+(grand?' class="bk-order-grand"':'')+'><small>'+esc(label)+'</small><b'+(id?' id="'+id+'"':'')+'>'+esc(value)+'</b></div>';
 const sourceTotal=numeric(src?.total),sourceCur=src?.currency||d.currency;
 return '<div class="bk-order-total-footer">'+cell(t('Net miktar','Net quantity'),fnum(c.net)+' kg',editable?'bkItemsNet':'')+cell(t('Ürün toplamı','Product subtotal'),amt(c.itemTotal,d.currency),editable?'bkItemsSubtotal':'')+cell(t('Ek navlun','Additional freight'),amt(c.freightRevenue,d.currency),editable?'bkItemsFreight':'')+cell(t('Evrak genel toplamı','Document total'),amt(c.total,d.currency),editable?'bkItemsGrandTotal':'',!src||sourceTotal===null)+(src&&sourceTotal!==null?cell(t('%100 proforma · satış toplamı','100% proforma · sales total'),amt(sourceTotal,sourceCur),'',true):'')+'</div>';
}

function historyTabs(){const tabs=[['quotes',ui('Proforma / Taslaklar','Quotations / Drafts'),state.documents.filter(d=>!d.archivedAt&&d.purpose==='proforma').length],['active',ui('Kesin siparişler','Confirmed orders'),state.documents.filter(d=>!d.archivedAt&&d.purpose!=='proforma').length],['history',ui('Sipariş geçmişi','Order history'),state.documents.filter(d=>d.archivedAt).length+historicalSourceOrders().length]];return `<div class="tabs bk-doc-history-tabs">${tabs.map(([k,t,n])=>`<button class="tab ${docHistoryTab===k?'active':''}" type="button" data-bk="doc-history-tab" data-bkid="${k}">${esc(t)} <span class="bk-history-count">${n}</span></button>`).join('')}</div>`}
function matchesHistory(x){return (!docQuery||low([x.company,x.reference,x.no,x.country,x.archiveOrderNo,x.status].join(' ')).includes(low(docQuery)))&&(!docHistoryCountry||countryKey(x.country)===countryKey(docHistoryCountry))}
function docListPage(){
 if(docHistoryTab==='trash')return deletedDocumentsPage();
 const history=docHistoryTab==='history',tr=ui;
 const active=state.documents.filter(d=>!d.archivedAt&&(docHistoryTab==='quotes'?d.purpose==='proforma':d.purpose!=='proforma')&&matchesHistory(d)).sort((a,b)=>String(b.invoiceDate||b.orderDate).localeCompare(String(a.invoiceDate||a.orderDate)));
 const archived=state.documents.filter(d=>d.archivedAt&&matchesHistory(d)).sort((a,b)=>String(b.invoiceDate||b.orderDate).localeCompare(String(a.invoiceDate||a.orderDate)));
 const sourceHistory=history?historicalSourceOrders().filter(historySourceMatch):[];
 const countries=distinct([...state.documents.map(d=>d.country),...historicalSourceOrders().map(d=>d.country)]).sort((a,b)=>a.localeCompare(b,'tr'));
 const toolbar=`<div class="toolbar bk-history-toolbar"><input id="docSearch" class="field-control search" placeholder="${esc(tr('Müşteri, referans veya ülke…','Customer, reference or country…'))}" value="${esc(docQuery)}">${action('doc-search',tr('Ara','Search'))}<select id="docHistoryCountry" class="field-control" aria-label="${esc(tr('Ülke','Country'))}"><option value="">${esc(tr('Tüm ülkeler','All countries'))}</option>${countries.map(c=>`<option value="${esc(c)}"${docHistoryCountry===c?' selected':''}>${esc(c)}</option>`).join('')}</select><select id="salesCurrency" class="field-control" aria-label="${esc(tr('Satış Excel para birimi','Sales Excel currency'))}">${currencies.map(c=>`<option ${c===salesCurrency?'selected':''}>${c}</option>`).join('')}</select>${action('sales-export',tr('Satış Excel','Sales Excel'))}</div>`;
 const savedRows=(history?archived:active).map(d=>{const c=calcDoc(d),ord=d.archiveOrderNo||state.orders.find(o=>o.id===d.sourceOrderId)?.no;return `<tr data-bk="doc-open" data-bkid="${esc(d.id)}" class="bk-record-click" tabindex="0" aria-label="${esc([d.reference,d.company].filter(Boolean).join(' · '))}"><td class="cell-title"><b data-no-i18n>${esc(d.reference||tr('Referans bekleniyor','Reference pending'))}</b><small data-no-i18n>${esc(d.company||tr('Müşteri bekleniyor','Customer pending'))}</small>${ord?`<small>${esc(tr('Sipariş','Order'))} #${esc(ord)}</small>`:''}</td><td>${text(d.country)}</td><td>${dateFmt(d.invoiceDate||d.orderDate)}</td><td>${fnum(numeric(commercialSource(d)?.netKg)??c.net)}</td><td>${commercialSummaryCell(d,c)}</td><td>${history?badge(tr('Tamamlandı','Completed'),'green'):badge(d.purpose==='proforma'?tr('Proforma / taslak','Quotation / draft'):d.status||'Taslak',d.status==='Hazır'?'green':'orange')}</td>${history?'<td class="bk-history-chevron" aria-hidden="true">›</td>':`<td><div class="bk-inline">${d.purpose==='order'&&canWrite()?action('doc-archive',tr('Tamamla / arşivle','Complete / archive'),'tiny',d.id):''}${mayTrashDocs()?action('doc-trash',tr('Sil','Delete'),'tiny bk-quiet-delete',d.id):''}</div></td>`}</tr>`});

 const rows=history?[...archived.map((d,i)=>({date:String(d.orderDate||d.invoiceDate||''),html:savedRows[i]})),...sourceHistory.map(r=>({date:r.date,html:historySourceRow(r)}))].sort((a,b)=>b.date.localeCompare(a.date)).map(x=>x.html):savedRows;
 const hist='';

 return heading(tr('Sipariş & Evrak Hazırlama','Orders & Documents'),'',(state.doc_settings.some(x=>x.id==='example-bsf-26'&&x.doc)?action('doc-example',tr('Geçmiş örnek (test)','Historical example (test)')):'')+action('doc-import',tr('Excel içe aktar','Import Excel'))+action('doc-new',tr('Yeni sipariş / evrak','New order / documents'),'primary'))+historyTabs()+toolbar+hist+'<div class="bk-doc-history-table">'+gridCard('documents-'+docHistoryTab,['!reference','country','date','weight','sale','!status','!actions'],[tr('Referans / Müşteri','Reference / Customer'),tr('Ülke','Country'),tr('Belge tarihi','Document date'),tr('Net kg','Net kg'),tr('Satış','Sales'),tr('Durum','Status'),''],rows,history?tr('Henüz tamamlanmış sipariş yok.','No completed orders yet.'):docHistoryTab==='quotes'?tr('Henüz proforma kaydı yok.','No quotation drafts yet.'):tr('Henüz kesin sipariş yok.','No confirmed orders yet.'))+'</div>'+docTrashLink();
}

function archiveDocView(){
 const d=docDraft,c=calcDoc(d),tr=ui,linked=state.orders.find(o=>o.id===d.sourceOrderId);
 const source=commercialSource(d),cur=source?.currency||d.currency;
 const metrics=[[tr('Net miktar','Net quantity'),fnum(numeric(source?.netKg)??c.net)+' kg'],[tr('Çuval adedi','Bag count'),fnum(c.bags)],[tr('Ürün toplamı','Product total'),amt(c.fob,d.currency)],[tr('Navlun','Freight'),amt(c.freightRevenue,d.currency)],[tr('Satış toplamı','Total sales'),amt(numeric(source?.total)??c.total,cur)]];
 const controls=flowBtn('revision',tr('Revizyon','Revision'),'documents',d.id)+(canWrite()?action('archive-copy',tr('Siparişi Tekrarla','Repeat Order'),'primary',d.id):'')+(mayTrashDocs()?action('doc-trash',tr('Sil','Delete'),'tiny bk-quiet-delete',d.id):'');
 return archiveDetailCore({company:d.company,country:d.country,ref:d.reference,orderNo:d.archiveOrderNo||linked?.no,date:d.invoiceDate||d.orderDate,status:tr('Tamamlandı · Salt okunur','Completed · Read only'),metrics,rows:c.rows.map(x=>({...x,currency:d.currency,unit:'KG',unitQty:x.qty})),footer:documentProductFooter(d,c),controls,note:tr('Bu kayıt mevcut etiket stoğundan düşülmez. Yeni Excel/PDF çıktıları arşiv kopyasıdır; orijinal imzalı belge değildir.','This record does not deduct current label stock. New Excel/PDF exports are archive copies, not signed originals.')})+archiveLogisticsHTML(linked,d)+`<details class="card bk-archive-detail"><summary>${esc(tr('Kayıtlı sevkiyat ve konteyner dağıtımı','Saved shipment and container allocation'))}</summary><div class="bk-history-ident">${[[tr('Yükleme limanı','Port of loading'),d.loadingPort],[tr('Varış limanı','Port of discharge'),d.port],[tr('Teslim şekli','Delivery terms'),d.incoterm],[tr('Ödeme koşulu','Payment terms'),d.payment],[tr('Konteyner tipi','Container type'),d.containerType]].map(([k,v])=>`<div><small>${esc(k)}</small><b data-no-i18n>${esc(v||'—')}</b></div>`).join('')}</div>${c.containers.map(o=>`<details class="bk-allocation-card"><summary>${esc(tr('Konteyner','Container'))} ${o.index} · ${esc(o.number||'—')} · ${fnum(o.net/1000)} MT</summary>${table([tr('Ürün','Product'),'MT',tr('Çuval','Bags')],o.details.map(x=>`<tr><td data-no-i18n>${esc(x.name)}</td><td>${fnum(x.qty/1000)}</td><td>${fnum(x.bags)}</td></tr>`))}</details>`).join('')}</details><div class="section"><h2>${esc(tr('Evrak çıktıları','Document exports'))}</h2></div><div class="bk-inline">${action('doc-all-zip',tr('Evrak seti · ZIP (Excel)','Document set · ZIP (Excel)'),'primary')}</div><div class="bk-archive-exports">${availableTypes(d).map(([k,t])=>`<div class="card bk-archive-export"><b>${esc(labelDoc(t,documentLanguageFor(d,k)))}</b>${exportControls(d,k)}</div>`).join('')}</div>`+commercialArchiveDetail(d)+documentLifecycle(d);
}
async function archiveSavedDocument(k){
 if(!isSales()||!canWrite()||saveBusy)return;
 const d=state.documents.find(x=>x.id===k);if(!d||d.archivedAt||d.purpose==='proforma')return;
 if(!await panelConfirm(ui('Sipariş geçmişe taşınacak ve düzenlemeye kapatılacak. Etiket rezervasyonu sona erer; fiziksel stok sayımı değişmez. Kullanılan etiketlerin fiziksel sayımdan düşüldüğünü ve siparişin tamamlandığını doğrulayın.','The order will move to history and become read-only. Its label reservation ends; physical counts stay unchanged. Confirm completion and that used labels have been deducted.'),{title:ui('Siparişi tamamla ve arşivle','Complete and archive order'),accept:ui('Tamamla ve arşivle','Complete and archive')}))return;
 const rev=revisionMap.get(rk('documents',d.id));if(rev==null){toast(ui('Kaydı yenileyin.','Refresh the record.'));return}
 try{saveBusy=true;const next={...d,status:'Tamamlandı',archivedAt:new Date().toISOString(),labelsReleased:true,archiveOrderNo:state.orders.find(o=>o.id===d.sourceOrderId)?.no||d.archiveOrderNo||''};await saveRecord('documents',next,false,rev);docHistoryTab='history';render();toast(ui('Sipariş geçmişe taşındı.','Order moved to history.'))}catch(e){toast(e.message)}finally{saveBusy=false}
}
function buildRepeatDraft(d,allowEmpty=false){
 const n=defaultDoc(),source=commercialSource(d);
 for(const k of ['customerId','company','country','city','address','taxId','person','email','website','phone','mobile','port','packingPort','currency','payment','incoterm','validity','shipmentTime','packageKg','packageType','packingMode','pallet','grossFactor','origin','supplyCountry','loadingPort','shippingMethod','shippingIncoterm','containerType','netLimitMt','blType','freightTerm','notifyCompany','notifyAddress','notifyPhone','secondNotifyCompany','secondNotifyAddress','secondNotifyPhone','placeReceipt','placeDelivery','invoiceUnit','documentLanguage','docLanguages','sellerKey','sellerName','includeStandardDocs'])if(d[k]!==undefined)n[k]=deep(d[k]);
 if(source?.currency)n.currency=source.currency;
 initSeller(n,true);n.purpose='proforma';n.reference='';n.sourceOrderId='';n.opportunityId='';n.copiedFromRef=d.reference||d.archiveOrderNo||'';n.copiedFromDate=d.invoiceDate||d.orderDate||'';
 let missing=false;
 const sourceItems=source?.items||[];
 n.items=(d.items||[]).filter(itemHasData).map(x=>{
  let price=numeric(x.price)??'';
  if(source){
   const matches=sourceItems.filter(a=>((a.productId&&x.productId&&a.productId===x.productId)||(clean(a.name)&&canonicalProduct(a.name)===canonicalProduct(x.name)))&&numeric(a.qty)!==null&&numeric(x.qty)!==null&&Math.abs(Number(a.qty)-Number(x.qty))<0.001);
   price=matches.length===1?(numeric(matches[0].price)??''):'';
  }else if(d.commercialPriceReview)price='';
  if(price==='')missing=true;
  return {...blankItem(),productId:x.productId||'',name:x.name||'',hs:clean(x.hs)||lineDefaultHS(d,x),bag:x.bag||'',labelColor:x.labelColor||'',label:x.label||'',qty:x.qty??'',price,priceScope:price!==''&&clean(d.country)?{country:d.country,currency:n.currency,customer:d.company}:null,cost:'',batch:''};
 });
 if(!n.items.length&&allowEmpty)n.items=[blankItem()];
 n.repeatReviewNote=[d.repeatReviewNote,missing?ui('Teyit edilemeyen satış fiyatları boş bırakıldı.','Unverified selling prices were left blank.'):''].filter(Boolean).join(' ');
 matchPackaging(n,false);n.containers=[];n.containerCount=0;n.labelsReleased=false;n.signatureApproved=false;
 return n;
}
async function copyArchiveDraft(source=null,allowEmpty=false){
 const d=source||docDraft;
 if(d&&!d.__example&&!d.deletedAt&&d.purpose==='order'&&(!Array.isArray(d.items)||!d.items.some(itemHasData))){allowEmpty=true;source={...d,items:[],repeatReviewNote:ui('Kaynak siparişte ürün satırları eksik. Ürünleri, miktarları ve fiyatları tamamlayın.','Source order has missing product lines. Complete products, quantities and prices.')};}
 const repeatRecord=source||d;
 if(!d||d.__example||d.deletedAt||!canWrite()||!session||saveBusy||repeatPending||(!allowEmpty&&(!Array.isArray(d.items)||!d.items.some(itemHasData)))){if(d&&canWrite())toast(ui('Tekrarlanabilir ürün bilgisi bulunamadı veya başka bir işlem sürüyor.','No repeatable products found, or another operation is in progress.'));return}
 if(docDirty){requestDocExit(()=>copyArchiveDraft(repeatRecord,allowEmpty));return}
 const owner=session.user?.id;
 repeatPending=true;
 try{
  const note=allowEmpty?ui('Doğrulanmış ürün ve fiyatlar yok. Müşteri ve rota bilgileriyle boş bir proforma oluşturulsun mu?','No verified products or prices. Create an empty quotation with customer and route details?'):ui('Önceki siparişin müşterisi, ürünleri, miktarları, doğrulanmış satış fiyatları, HS kodları ve ambalaj bilgileri yeni proformaya aktarılacak. Eski referans, üretim/parti tarihleri, konteyner ve booking numaraları, navlun, maliyet ve tahsilatlar temizlenecek. Yeni fiyatları kontrol edin. Devam edilsin mi?','Copy the previous customer, products, quantities, verified selling prices, HS codes and packaging into a new quotation. Old references, production/batch dates, container and booking numbers, freight, costs and payments will be cleared. Review new prices. Continue?');
  if(!await panelConfirm(note,{title:ui('Siparişi Tekrarla','Repeat Order'),accept:ui('Yeni proforma oluştur','Create new quotation')}))return;
  if(!session||session.user?.id!==owner||!canWrite()||saveBusy)return;
  const n=buildRepeatDraft(repeatRecord,allowEmpty);
  rememberDocumentOrigin();archiveSelection=null;archiveEditMode=false;outputArtChoices.clear();outputArtOrder=null;validationOrder=null;validationMode=null;
  docDraft=n;docRev=null;docDirty=true;docHistoryTab='quotes';docOpenSections=new Set(['main','items']);containerOpen=new Set([0]);docTab='main';page='documents';render();window.scrollTo(0,0);
 }finally{repeatPending=false}
}
function copiedOrderNotice(d){
 return (d.copiedFromRef||d.repeatReviewNote)?`<div class="callout bk-warn"><b>${esc(ui('Önceki siparişten aktarıldı','Copied from previous order'))}: </b><span data-no-i18n>${esc(d.copiedFromRef)}</span>${d.copiedFromDate?' · '+esc(dateFmt(d.copiedFromDate)):''} · ${esc(ui('Miktar ve satış fiyatları önceki siparişten geldi; yeni fiyatları, navlunu ve güncel bilgileri doğrulayın.','Quantities and selling prices are from the previous order; confirm new prices, freight and current details.'))}${d.repeatReviewNote?' · '+esc(d.repeatReviewNote):''}</div>`:'';
}
let docOpenSections=new Set(['main','items']);
function docModeControl(d){
 return `<div class="bk-doc-mode"><b>${esc(ui('İşlem aşaması','Workflow stage'))}</b><span class="badge ${d.purpose==='proforma'?'orange':'green'}">${esc(d.purpose==='proforma'?ui('Teklif / Proforma','Quotation / Proforma'):ui('Kesin sipariş','Confirmed order'))}</span>${d.purpose==='proforma'&&!d.__example?action('proforma-convert',ui('Kesin siparişe dönüştür','Convert to confirmed order'),'primary'):''}<small>${esc(d.purpose==='proforma'?ui('Teklif taslağı otomatik kaydedilir. Etiket stoğu ayrılmaz. Müşteri kabul edince aynı kaydı kesin siparişe dönüştürün.','Quotation drafts save automatically. No labels are reserved. Convert this same record when the customer accepts.'):d.logisticsLinkIssue?ui('Lojistik bağlantısı kontrol edilmeli.','Logistics link requires review.'):d.sourceOrderId?ui('Lojistik kaydı bağlı. Navlun ve yükleme planını Lojistik Kontrol bölümünden tamamlayın.','Logistics is linked. Complete freight and loading planning in Logistics Control.'):ui('Kaydettiğinizde lojistik kaydı otomatik oluşturulur.','Logistics is created automatically on save.'))}</small>${d.purpose==='order'&&!d.__example&&docRev!==null?action('doc-to-logistics',ui('Lojistik kaydını aç','Open logistics record'),'tiny'):''}</div>`;
}
function requestDocExit(next){
 if(autoDraftTask){autoDraftTask.then(()=>requestDocExit(next));return}
 if(docDraft)docHistoryTab=docDraft.archivedAt?'history':docDraft.purpose==='proforma'?'quotes':'active';
 if(!docDraft||!docDirty||docDraft.__example){docDraft=null;docDirty=false;docRev=null;next();return}
 if(document.getElementById('bkExitDialog'))return;
 const el=document.createElement('dialog');el.id='bkExitDialog';el.className='bk-exit-dialog';el.setAttribute('aria-labelledby','bkExitTitle');
 el.innerHTML=`<h2 id="bkExitTitle">${esc(ui('Değişiklikleri kaydetmek ister misiniz?','Save your changes?'))}</h2><p>${esc(ui('Bu evrakta son kayıttan sonra yapılan değişiklikler henüz sunucuya kaydedilmedi. Kaydedip çıkarsanız güncel bilgiler korunur. Kaydetmeden çıkarsanız yalnızca son kayıttan sonraki değişiklikler kaybolur. Proforma olarak kaydetmek etiket stoğunu etkilemez.','Changes since the last save have not reached the server. Save and leave to keep current information, or discard only changes since the last save. Saving a quotation does not reserve labels.'))}</p><div class="actions"><button class="btn" type="button" data-exit="cancel" autofocus>${esc(ui('Düzenlemeye dön','Keep editing'))}</button><button class="btn" type="button" data-exit="discard">${esc(ui('Son kayıttan sonraki değişiklikleri at','Discard changes since last save'))}</button><button class="btn primary" type="button" data-exit="save">${esc(ui('Kaydet ve çık','Save and leave'))}</button></div>`;
 document.body.append(el);const close=()=>{el.close();el.remove()};el.addEventListener('cancel',e=>{e.preventDefault();close()});
 el.addEventListener('click',async e=>{const a=e.target.closest('[data-exit]')?.dataset.exit;if(!a)return;if(a==='cancel'){close();return}if(a==='save'){close();await saveDoc();if(docDirty)return;}else{close();if(docDraft){if(offlineRestoreBlockedId===docDraft.id)offlineRestoreBlockedId='';window.BKOffline?.drop('documents',docDraft.id)}}docDraft=null;docDirty=false;docRev=null;next();});
 el.showModal();
}
function salesPanel(d,c){
 return `<div class="card bk-form"><h2>${esc(ui('Satış ve ödeme','Sales and payment'))}</h2><div class="bk-v37-sales-grid"><div><small>${esc(ui('Ürün / FOB toplamı (otomatik)','Product / FOB total (automatic)'))}</small><b id="bkFobValue">${amt(c.fob,d.currency)}</b></div><div>${fieldInput('freightRevenue',ui('Müşteriye eklenen navlun','Freight charged to customer'),'number',d.freightRevenue,'min="0" step="any"')}</div><div><small>${esc(ui('Genel satış toplamı','Total sales'))}</small><b id="bkSalesValue">${amt(c.total,d.currency)}</b></div></div>${numeric(d.fobOverride)!==null||numeric(d.manualTotal)!==null?`<p class="table-note">${esc(ui('Eski kayıtta manuel toplam bulunuyor.','This legacy record contains a manual total.'))} ${action('reset-sales-overrides',ui('Otomatik toplama dön','Use calculated totals'),'tiny')}</p>`:''}<div class="bk-form-grid">${fieldInput('paid',ui('Tahsil edilen toplam','Total received'),'number',d.paid,'min="0" step="any"')}${fieldInput('paymentDue',ui('Ödeme vadesi','Payment due date'),'date',d.paymentDue)}${fieldWrap(ui('Kalan alacak','Outstanding balance'),`<div class="bk-v35-readonly" id="bkOutstanding">${amt(c.outstanding,d.currency)}</div>`)}</div><p class="table-note">${esc(ui('Ticari faturada ürün toplamı ve ek navlun ayrı gösterilir. Proformada toplam satış tutarına göre birim fiyatlar oluşturulur.','Commercial invoice shows product total and additional freight separately. Proforma unit prices are calculated from the total selling amount.'))}</p></div>`;
}
function docSectionV36(d,c,docTab,customerOptions,orderOptions){
let content='';
 if(docTab==='main')content=mainEditorV35(d,customerOptions,orderOptions);
 if(docTab==='items')content=itemsEditorV33(d,c);
 if(docTab==='shipping')content=`<div class="card bk-form"><h2>Sevkiyat ve paketleme</h2><div class="bk-form-grid">${fieldInput('origin','Menşe ülke','text',d.origin)}${fieldInput('supplyCountry','Tedarik ülkesi','text',d.supplyCountry||'')}${fieldSuggest('loadingPort','Yükleme limanı',d.loadingPort,['Mersin','Yarımca','Derince','Ambarlı','Gemlik','İzmir','İskenderun','Tekirdağ',...state.orders.map(o=>o.loadingPort)])}${fieldWrap('Varış limanı',`<input data-df="port" list="docPorts" value="${esc(d.port)}"><datalist id="docPorts">${portsFor(d.country,d.port).map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`)}${fieldSuggest('packingPort','Packing list varış limanı (farklıysa)',d.packingPort,portsFor(d.country,d.port))}${fieldInput('vessel','Vessel & voyage','text',d.vessel)}${fieldInput('booking','Booking ref','text',d.booking)}${fieldSelect('shippingMethod','Nakliye türü',['DENİZ YOLU','KARA YOLU','HAVA YOLU','DEMİR YOLU','MULTIMODAL'],d.shippingMethod)}${fieldInput('batch','Genel parti no','text',d.batch)}${fieldInput('productionDate','Üretim tarihi','date',d.productionDate)}${fieldInput('expiryDate','SKT','date',d.expiryDate)}${packageModeFields(d)}${fieldInput('grossFactor','Brüt faktör','number',d.grossFactor,'min="1" step="0.001"')}${fieldInput('containerCount','Konteyner sayısı','number',d.containerCount,'min="0" max="40" step="1"')}${fieldSelect('containerType','Konteyner tipi',units,d.containerType)}${fieldInput('netLimitMt','Net limit / konteyner (ton)','number',d.netLimitMt,'min="0" step="0.1"')}${fieldSelect('shippingIncoterm','Ek navlun teslim şekli',terms,d.shippingIncoterm)}</div><h2>Konşimento ve yükleme talimatı</h2><div class="bk-form-grid">${fieldSelect('blType','Konşimento türü',['ORIGINAL','EXPRESS RELEASE','EXPRESS','TELEX RELEASE','SEA WAYBILL','SWB','SURRENDERED'],d.blType)}${fieldSelect('freightTerm','Navlun ödeme türü',['PREPAID','COLLECT','AS ARRANGED'],d.freightTerm)}${fieldSuggest('placeReceipt','Ön taşıma / place of receipt',d.placeReceipt,['Kahramankazan, Ankara','Ankara','Mersin','İzmit',...state.ports.map(p=>p.port)])}${fieldSuggest('placeDelivery','Son taşıma / place of delivery',d.placeDelivery,[d.port,d.city,...portsFor(d.country,d.port)])}${fieldInput('notifyCompany','Notify party (boşsa consignee)','text',d.notifyCompany)}${fieldText('notifyAddress','Notify adresi',d.notifyAddress)}${fieldInput('notifyPhone','Notify telefon','text',d.notifyPhone)}${fieldInput('secondNotifyCompany','Second notify','text',d.secondNotifyCompany)}${fieldText('secondNotifyAddress','Second notify adresi',d.secondNotifyAddress)}${fieldInput('secondNotifyPhone','Second notify telefon','text',d.secondNotifyPhone)}${fieldText('loadingNote','Özel yükleme notu',d.loadingNote)}${fieldInput('loadingContact','Talimat - Beyanname - İlgili kişi - Telefon','text',d.loadingContact||'')}${fieldText('customsBroker','Gümrükçü detayı + telefonu',d.customsBroker||'')}${fieldText('blDraftEmails','Konşimento draftı gönderilecek e-mail',d.blDraftEmails||'')}</div>${action('auto-container-count','Gerekli konteyner sayısını hesapla')}${action('fit-containers','Konteyner satırlarını güncelle')}<p class="table-note">25/26 ton net ürün limitidir; brüt taşıma limiti, dara ve VGM ayrıca taşıyıcıyla teyit edilmelidir.</p></div><div class="card bk-form"><h2>Konteyner dağıtımı</h2><div id="containerEditor">${allocationEditor(d,c)}</div><div id="containerSummary">${allocationSummary(c,d)}</div></div>`;
 if(docTab==='profit')content=salesPanel(d,c);
 if(docTab==='health')content=!isBirsenSeller(d)?`<div class="callout bk-warn">${esc(ui('Bu sağlık şablonları Birsen Kimya içindir. Bregan için güncel işletme bilgileri ve uygun sağlık şablonu doğrulanmalıdır.','These health templates belong to Birsen Kimya. Verified Bregan establishment details and suitable templates are required.'))}</div>`:healthPage(d,c);
 if(docTab==='output')content=`<div class="card bk-form"><h2>Evrak seti</h2><p class="sub">Excel ve PDF şirketin örnek evraklarındaki alan sırası ve sayfa düzenini kullanır. Excel doğrudan indirilir. PDF dikey A4 yazdırma ekranını açar. Sağdaki işareti kaldırarak antetli kâğıt için görselsiz çıktı alabilirsiniz. ZIP ayrı Excel dosyalarını tek pakette indirir. Ayrı sekmeler seçeneği tek Excel dosyası oluşturur.</p><div id="docOutputChecks">${warningHtml({...c,warnings:distinct([...c.warnings,...warningsForDoc(d,'ci')])})}</div>${signatureControl(d)}<div class="bk-doc-output">${availableTypes(d).map(([k,t])=>`<div class="card setting"><h2>${esc(labelDoc(t,documentLanguageFor(d,k)))}</h2><p>${esc(docNo(d,k))} · ${dateFmt(dateOf(d,k))}</p>${exportControls(d,k)}</div>`).join('')}</div><div class="bk-inline" style="margin-top:12px">${action('doc-all-zip','Tüm evraklar · ZIP (Excel)','primary')}${action('doc-all-xlsx','Tüm evraklar · ayrı sekmeler')}${action('doc-all-pdf','Tüm evraklar · PDF')}${(!d.__example&&!d.archivedAt&&docRev!==null?action('doc-to-logistics',ui('Lojistik kaydını aç','Open logistics record')):'')}</div>${window.BKFeatureCenter?.enabled('containerPL')===true&&c.containers.length?`<h2>Konteyner bazlı packing list</h2><p class="table-note">Her konteyner için ayrı çeki listesi gerektiğinde kullanılır. Genel Packing List yerine zorunlu değildir.</p><div class="bk-doc-output">${c.containers.map(o=>`<div class="card setting"><h2>Konteyner ${o.index}</h2><p>${fnum(o.net)} kg · ${esc(o.number||'Numara bekleniyor')}</p>${exportControls(d,'pl','pl:'+String(o.index-1),true)}</div>`).join('')}</div>`:''}</div>`;
 
return content;
}
function reservationPreview(d){
 if(d.archivedAt)return {rows:[],missing:0,ready:state.labelReservationsReady,released:true};if(d.purpose!=='order'||isBulk(d))return {rows:[],missing:0,ready:state.labelReservationsReady,released:false};
 const counts={},pack=numeric(d.packageKg);let missing=0;
 for(const x of d.items||[]){const qty=numeric(x.qty);if(!(qty>0))continue;const color=labelColorKey(x.labelColor);if(!color||!(pack>0)||!Number.isInteger(Math.round(qty/pack*1e8)/1e8)){missing++;if(!color||!(pack>0))continue}counts[color]=(counts[color]||0)+Math.ceil(qty/pack-1e-10)}
 const rows=Object.entries(counts).map(([color,need])=>{const l=state.labels.find(o=>labelColorKey(o.color)===color),physical=l?stock(l).total:null,others=autoLabelReserved(color,d.id),manual=l?(num(l.reserved)??0):0;const available=physical===null||others===null?null:physical-manual-others;return{color,need,available,shortage:available===null?null:Math.max(0,need-Math.max(0,available))}});
 return{rows,missing,ready:state.labelReservationsReady,released:d.labelsReleased===true};
}
function reservationPanel(d){
 if(d.purpose!=='order'||isBulk(d))return '';
 const p=reservationPreview(d),bad=!p.ready||p.missing||p.rows.some(x=>x.available===null||x.shortage>0),tr=(a,b)=>ui(a,b);
 return `<div class="card bk-label-reservation"><div class="bk-reserve-heading"><h2>${esc(tr('Etiket ihtiyacı ve rezervasyon','Label requirements and reservations'))}</h2><span class="badge ${p.released?'green':bad?'orange':'green'}">${esc(p.released?tr('Rezervasyon kapalı','Reservation closed'):bad?tr('Kontrol gerekli','Review required'):tr('Stok kontrolü tamam','Stock check complete'))}</span></div><div id="bkLabelReservationBody">${reservationContent(d,p)}</div>${!d.__example?`<label class="bk-confirm"><input type="checkbox" id="bkLabelsReleased"${p.released?' checked':''}>${esc(tr('Etiketler kullanıldı ve fiziksel sayımdan düşüldü; rezervasyonu kapat.','Labels have been used and deducted from the physical count; close this reservation.'))}</label>`:''}</div>`;
}
function reservationContent(d,p=reservationPreview(d)){
 const tr=(a,b)=>ui(a,b);
 return `<p class="table-note">${esc(d.__example?tr('Örnek sipariş stok ayırmaz.','Sample orders do not reserve stock.'):p.released?tr('Bu sipariş artık stok ayırmaz. Fiziksel sayımı ayrıca güncel tutun.','This order no longer reserves stock. Keep the physical count up to date.'):tr('Kesin sipariş kaydedildiğinde her çuval için bir etiket kullanılabilir stoktan otomatik düşülür. Sipariş düzenlenirse aynı siparişin rezervasyonu güncellenir; iki kez düşülmez.','Saving a confirmed order automatically deducts one label per bag from available stock. Editing that order updates the same reservation without deducting twice.'))}</p>${!p.ready?`<p class="bk-shortage">${esc(tr('Rezervasyon verisi yüklenemedi. Stok doğrulanamadı.','Reservation data unavailable. Stock cannot be verified.'))}</p>`:''}${p.missing?`<p class="bk-shortage">${esc(tr('Etiket rengi veya tam paket miktarı kontrol edilmeli.','Check label colour and whole-package quantities.'))} (${p.missing})</p>`:''}${p.rows.length?`<div class="bk-reserve-grid">${p.rows.map(r=>`<div class="bk-reserve-row"><span>${swatch(r.color)} <b>${esc(window.BKI18n?.t(r.color)||r.color)}</b></span><span>${esc(tr('İhtiyaç','Required'))}: <b>${fnum(r.need)}</b></span><span>${esc(tr('Kullanılabilir stok','Available stock'))}: <b>${fnum(r.available)}</b></span><span class="${!p.released&&r.shortage>0?'bk-shortage':''}">${p.released?'—':r.available===null?esc(tr('Sayım gerekli','Count required')):r.shortage>0?esc(tr('Eksik','Shortage'))+': '+fnum(r.shortage):esc(tr('Yeterli','Sufficient'))}</span></div>`).join('')}</div>`:`<p>${esc(tr('Etiket rengi ve miktarı girildiğinde ihtiyaç burada görünür.','Requirements appear when label colours and quantities are entered.'))}</p>`}`;
}
function docEditor(){
 const d=docDraft,c=calcDoc(d),customerOptions=state.customers.map(x=>[x.id,`${customerName(x)} · ${x.country||''}`]),orderOptions=state.orders.map(x=>[x.id,`${x.no||'—'} · ${x.company||''} · ${x.country||''}`]);
 if(d.purpose==='proforma'&&!d.archivedAt)return quickProformaEditor(d,c,customerOptions,orderOptions);
 const tabs=[['main',ui('1 · Müşteri & belge','1 · Customer & document')],['items',ui('2 · Ürünler & fiyat','2 · Products & prices')],['shipping',ui('3 · Nakliye & paket','3 · Shipping & packaging')],['profit',ui('4 · Satış & ödeme','4 · Sales & payment')],['output',ui('5 · Evrak çıktıları','5 · Exports')],['health',ui('6 · Sağlık sertifikası','6 · Health certificate')]];
 return heading(d.archivedAt?ui('Arşiv kaydı düzeltme','Archive record correction'):'Evrak dosyası',`${d.reference||'Yeni taslak'} · ${d.company||'Müşteri seçilmedi'}`,(d.__example?'':action('doc-save','Kaydet','primary'))+(!d.__example&&!d.archivedAt&&d.purpose==='order'&&docRev!==null&&canWrite()?action('archive-copy',ui('Siparişi Tekrarla','Repeat Order'),'primary',d.id):'')+(d.__example?'':flowBtn('revision',ui('Revizyon','Revision'),'documents',d.id)+(d.purpose==='order'&&docRev!==null?flowBtn('tasks',ui('Görevler','Tasks'),'documents',d.id):''))+action('doc-audit',ui('Evrak kontrolü','Check documents'))+action('sales-calculator',ui('Satış fiyatı hesapla','Calculate selling price'))+action('doc-tab','Excel / PDF','','output'))+(d.archivedAt?`<div class="bk-archive-correction">${esc(ui('Arşiv düzeltme modu: sipariş geçmişte kalır; etiket rezervasyonu açılmaz.','Archive correction mode: the order stays archived; reservations remain closed.'))}</div>`:docModeControl(d))+copiedOrderNotice(d)+`<div id="bkLabelReservation">${d.archivedAt?'':reservationPanel(d)}</div>${d.__example?`<div class="callout bk-warn"><b>TARİHSEL ÖRNEK / TEST</b> · Gerçek sipariş olarak kaydedilmez.</div>`:''}<div class="bk-doc-status"><span id="docDirtyState">${d.__example?'Örnek test · kaydedilmez':docDirty?'Kaydedilmemiş değişiklikler':docRev===null?'Yeni taslak':'Veri tabanında kayıtlı'}</span><span id="docQuickTotals">${quickTotals(c,d)}</span></div><div id="bkDocSteps">${stepProgress(d,c)}</div>${tabs.map(([k,t])=>`<details class="bk-doc-block" data-doc-section="${k}"${docOpenSections.has(k)?' open':''}><summary>${esc(t)}</summary>${docSectionV36(d,c,k,customerOptions,orderOptions)}</details>`).join('')}`+commercialArchiveDetail(d)+documentLifecycle(d);
}
function documentsPage(){return !isSales()?heading('Evrak Hazırlama','Bu alan yönetici ve editörlere açıktır.'):archiveSelection?(archiveSelection.kind==='source'?sourceArchiveView():logisticsArchiveView()):docDraft?(docDraft.archivedAt&&(!archiveEditMode||!mayTrashDocs())?archiveDocView():docEditor()):docListPage()}
const warningHtml=c=>c.warnings.length?`<div class="callout bk-warn"><b>Kontrol gereken bilgiler</b><ul>${c.warnings.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:`<div class="callout bk-ready">Hesap ve zorunlu alan kontrolleri tamam. Belgeyi göndermeden önce ticari bilgileri doğrulayın.</div>`;
const quickTotals=(c,d)=>`Net ${fnum(c.net)} kg · ${fnum(c.bags)} paket · Satış ${amt(c.total,d.currency)}`;
const profitSummary=(c,d)=>`<div class="stats">${stat('Satış toplamı',amt(c.total,d.currency),'FOB + ek navlun / manuel toplam','file')}${stat('Toplam maliyet',amt(c.totalCost,d.currency),c.costComplete?'Ürün + fiili masraflar':'Maliyet girişi eksik','file')}${stat('Tahmini kâr',amt(c.profit,d.currency),c.margin===null?'Marj hesaplanamadı':`%${fnum(c.margin)} satış marjı`,'check')}${stat('Kalan alacak',amt(c.outstanding,d.currency),'Satış − tahsil edilen','alert')}</div>`;
function containerEditor(d,c){return allocationEditor(d,c)}
function updateDocCalc(){
 if(!docDraft)return;docDirty=!docDraft.__example;const d=docDraft,c=calcDoc(d);
 const vals={docDirtyState:d.__example?'Örnek test · kaydedilmez':'Kaydedilmemiş değişiklikler',docQuickTotals:quickTotals(c,d),autoCINo:docNo(d,'ci'),autoPLNo:docNo(d,'pl'),bkFobValue:amt(c.fob,d.currency),bkSalesValue:amt(c.total,d.currency),bkOutstanding:amt(c.outstanding,d.currency),bkItemsNet:fnum(c.net)+' kg',bkItemsSubtotal:amt(c.itemTotal,d.currency),bkItemsFreight:amt(c.freightRevenue,d.currency),bkItemsGrandTotal:amt(c.total,d.currency)};
 for(const [k,v] of Object.entries(vals)){const el=$('#'+k);if(el)el.textContent=v}const rr=$('#bkLabelReservation');if(rr)rr.innerHTML=reservationPanel(d);
 if($('#bkDocSteps'))$('#bkDocSteps').innerHTML=stepProgress(d,c);if($('#profitSummary'))$('#profitSummary').innerHTML=profitSummary(c,d);
 if($('#docOutputChecks'))$('#docOutputChecks').innerHTML=d.purpose==='proforma'?warningHtml({...c,warnings:warningsForDoc(d,'pi')}):warningHtml({...c,warnings:distinct([...c.warnings,...warningsForDoc(d,'ci')])});if($('#bkQuickTotal'))$('#bkQuickTotal').textContent=amt(c.total,d.currency);
 if($('#containerSummary'))$('#containerSummary').innerHTML=allocationSummary(c,d);
 d.items.forEach((x,i)=>{const e=$('#itemAmount'+i);if(e)e.textContent=amt(numeric(x.qty)!==null&&numeric(x.price)!==null?round(n0(x.qty)*n0(x.price)):null,d.currency)});
 c.containers.forEach((x,i)=>{const head=$('#bkAllocHead'+i);if(head)head.textContent=`${ui('Konteyner','Container')} ${i+1} · ${x.number||ui('Numara bekleniyor','Number pending')} · ${fnum(x.net/1000)} MT${isBulk(d)?'':` / ${fnum(x.bags)} ${ui('çuval','bags')}`}`;for(let [k,v] of Object.entries({cb:x.bags,cn:x.net,cg:x.gross,cf:x.freeNet})){let e=$('#'+k+i);if(e)e.textContent=fnum(v)}});
}
let autoDraftTask=null,lastDraftActivity=Date.now(),lastDraftAttempt=0;
function draftHasContent(d){return !!(clean(d.company)||clean(d.reference)||d.items?.some(itemHasData))}
function draftStatus(message){const el=$('#docDirtyState');if(el)el.textContent=message}
function canAutoDraft(d){return !!(session&&isSales()&&d&&d.id!==offlineRestoreBlockedId&&page==='documents'&&d.purpose==='proforma'&&!d.__example&&!d.archivedAt&&docDirty&&draftHasContent(d)&&!state.documents.some(x=>x.id===d.id&&x.purpose==='order'))}
async function autoSaveProforma(force=false){
 if(autoDraftTask)return autoDraftTask;
 const d=docDraft;if(navigator.onLine===false||!canAutoDraft(d)||saveBusy||(!force&&document.querySelector('dialog[open]'))||!force&&(Date.now()-lastDraftActivity<2200||Date.now()-lastDraftAttempt<5000))return false;
 const revision=docRev;lastDraftAttempt=Date.now();saveBusy=true;
 autoDraftTask=(async()=>{await Promise.resolve();try{
  const before=JSON.stringify(d),snapshot=deep(d);snapshot.status='Taslak';snapshot.signatureApproved=false;fillDefaultHS(snapshot);matchPackaging(snapshot,false);snapshot.health=healthData(snapshot);validateSave(snapshot);
  draftStatus(ui('Taslak kaydediliyor…','Saving draft…'));await saveRecord('documents',snapshot,revision===null,revision);
  if(docDraft===d){docRev=revisionMap.get(rk('documents',d.id));if(JSON.stringify(d)===before){Object.assign(d,snapshot);docDirty=false;window.BKOffline?.drop('documents',d.id);draftStatus(ui('Taslak otomatik kaydedildi','Draft autosaved')+' · '+new Date().toLocaleTimeString(window.BKI18n?.locale?.()||'tr-TR'))}else draftStatus(ui('Yeni değişiklikler kaydedilecek','New changes pending'))}
  return true;
 }catch(e){if(docDraft===d)draftStatus(ui('Taslak kaydedilemedi: ','Draft not saved: ')+e.message);return false}finally{saveBusy=false;autoDraftTask=null}})();
 return autoDraftTask;
}
async function confirmProforma(){
 if(autoDraftTask)await autoDraftTask;const d=docDraft;if(!d||d.__example||d.purpose!=='proforma'||saveBusy)return;
 if(!checkDocumentFields(d,'confirm'))return;
 if(!await panelConfirm(ui('Müşteri siparişi onayladıysa aynı proforma kaydı kesin siparişe dönüştürülür. Müşteri, ürünler, miktarlar ve fiyatlar korunur. Kaydetme başarılı olursa etiketler kullanılabilir stoktan ayrılır; fiziksel sayım değişmez.','If the customer accepted, this quotation becomes a confirmed order. Customer, products, quantities and prices are retained. After a successful save, labels are reserved from available stock; physical count is unchanged.'),{title:ui('Kesin sipariş onayı','Confirm order'),accept:ui('Kesin siparişe dönüştür','Convert to confirmed order')}))return;
 const priorStage={purpose:d.purpose,status:d.status,signatureApproved:d.signatureApproved,labelsReleased:d.labelsReleased,invoiceDate:d.invoiceDate,confirmedAt:d.confirmedAt};
 d.purpose='order';d.status='Taslak';d.signatureApproved=false;d.labelsReleased=false;d.invoiceDate=localDate();d.confirmedAt=new Date().toISOString();docDirty=true;docTab='main';
 await saveDoc();
 if(docDraft===d&&state.documents.find(x=>x.id===d.id)?.purpose!=='order'){Object.assign(d,priorStage);if(priorStage.confirmedAt===undefined)delete d.confirmedAt;docHistoryTab='quotes';docDirty=true;render();return}
 if(docDraft===d){docHistoryTab='active';render();toast(ui('Proforma aynı kayıtla kesin siparişe dönüştürüldü.','Quotation converted to a confirmed order using the same record.'))}
}
for(const ev of ['input','change','click'])document.addEventListener(ev,()=>{if(docDraft)lastDraftActivity=Date.now()},{capture:true,passive:true});
setInterval(()=>{void autoSaveProforma()},3000);


let validationOrder=null,validationMode=null;
function documentFieldIssues(d,mode='confirm'){
 const out=[],add=(ok,selector,tr,en)=>{if(!ok)out.push({selector,message:ui(tr,en)})},f=(key)=>'[data-df="'+key+'"]',i=(index,key)=>'[data-di="'+index+'"][data-ik="'+key+'"]';
 const dateOK=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
 const active=(d.items||[]).map((x,index)=>({x,index})).filter(({x})=>itemHasData(x)),full=mode==='ready',basic=mode!=='draft';
 if(basic){add(clean(d.company),f('company'),'Firma adını girin.','Enter company name.');add(clean(d.country),f('country'),'Ülkeyi seçin.','Select country.');add(clean(baseRef(d.reference)),f('reference'),'Sipariş / proforma numarasını girin.','Enter order / quotation reference.');add(dateOK(d.orderDate),f('orderDate'),'Geçerli proforma tarihi girin.','Enter a valid quotation date.');add(active.length>0,'[data-bk="doc-add-item"]','En az bir ürün ekleyin.','Add at least one product.');
 for(const {x,index} of active){add(clean(x.name),i(index,'productId'),'Ürün seçin.','Select product.');add(numeric(x.qty)>0,i(index,'qty'),'Net kg sıfırdan büyük olmalı.','Net kg must be positive.');add(numeric(x.price)!==null&&numeric(x.price)>=0,i(index,'price'),'Geçerli satış fiyatı girin.','Enter a valid selling price.');add(/^(?:\d{6}|\d{8}|\d{10}|\d{12})$/.test((clean(x.hs)||lineDefaultHS(d,x)).replace(/[.\s]/g,'')),i(index,'hs'),'HS kodunu kontrol edin.','Check HS code.');
 if(full&&d.purpose==='order'){if(!isBulk(d)){add(clean(x.bag),i(index,'bag'),'Çuval seçin.','Select bag.');add(labelColorKey(x.labelColor),i(index,'labelColor'),'Etiket rengini seçin.','Select label colour.')}add(clean(x.batch)||clean(d.batch),i(index,'batch'),'Parti numarasını girin.','Enter batch number.')}
 if(full&&!isBulk(d)&&numeric(d.packageKg)>0&&numeric(x.qty)>0)add(Math.abs(numeric(x.qty)/numeric(d.packageKg)-Math.round(numeric(x.qty)/numeric(d.packageKg)))<1e-8,i(index,'qty'),'Miktar ambalaj ağırlığına tam bölünmeli.','Quantity must divide evenly by package weight.');
 }}
 add(numeric(d.containerCount)!==null&&Number.isInteger(numeric(d.containerCount))&&numeric(d.containerCount)>=0&&numeric(d.containerCount)<=40,f('containerCount'),'Konteyner adedi 0–40 arası tam sayı olmalı.','Container count must be an integer from 0 to 40.');
 if(full){add(currencies.includes(d.currency),f('currency'),'Para birimini kontrol edin.','Check currency.');add(isBulk(d)||numeric(d.packageKg)>0,f('packageKg'),'Ambalaj kg girin.','Enter package weight.');add(numeric(d.grossFactor)>=1,f('grossFactor'),'Brüt faktör en az 1 olmalı.','Gross factor must be at least 1.');add(clean(d.incoterm),f('incoterm'),'Teslim şeklini seçin.','Select delivery terms.');add(clean(d.payment),f('payment'),'Ödeme koşullarını girin.','Enter payment terms.');for(const k of ['bankName','iban','swift'])add(clean(d[k]),f(k),'Banka bilgilerini tamamlayın.','Complete bank details.');if(bankComplete(d)){add(d.bankCurrency===d.currency,f('bankCurrency'),'Banka para birimi eşleşmeli.','Bank currency must match.');if(d.bankCurrency===d.currency)add(d.bankReviewed==='Onaylandı',f('bankReviewed'),'Banka bilgilerini doğrulayın.','Verify bank details.');}
 if(d.purpose==='order'){add(dateOK(d.invoiceDate),f('invoiceDate'),'Fatura tarihini girin.','Enter invoice date.');add(dateOK(d.productionDate),f('productionDate'),'Üretim tarihini girin.','Enter production date.');add(dateOK(d.expiryDate)&&d.expiryDate>d.productionDate&&d.expiryDate>=d.invoiceDate,f('expiryDate'),'Geçerli SKT girin.','Enter valid expiry date.');}
 }
 return out;
}
function paintDocumentIssues(move=false){
 document.querySelectorAll('.bk-field-error').forEach(el=>{el.classList.remove('bk-field-error');el.removeAttribute('aria-invalid');el.removeAttribute('title')});
 document.querySelectorAll('.bk-field-error-note,.bk-validation-summary').forEach(el=>el.remove());
 if(!docDraft||validationOrder!==docDraft.id||!validationMode||page!=='documents')return [];
 const issues=documentFieldIssues(docDraft,validationMode),targets=[];
 for(const issue of issues){const el=document.querySelector(issue.selector);if(!el)continue;el.classList.add('bk-field-error');el.setAttribute('aria-invalid','true');el.title=issue.message;const note=document.createElement('small');note.className='bk-field-error-note';note.textContent=issue.message;el.after(note);targets.push(el)}
 if(issues.length){const status=document.getElementById('docDirtyState')?.parentElement;if(status){const box=document.createElement('div');box.className='bk-validation-summary';box.setAttribute('role','alert');const label=document.createElement('b');label.textContent=ui('Düzeltilmesi gereken alanlar: ','Fields to correct: ')+issues.length;box.append(label);const list=document.createElement('div');for(const issue of issues){const button=document.createElement('button');button.type='button';button.className='btn';button.textContent=issue.message;button.onclick=()=>focusDocumentField(document.querySelector(issue.selector));list.append(button)}box.append(list);status.after(box)}}
 if(move&&targets.length)focusDocumentField(targets[0]);return issues;
}
function focusDocumentField(el){if(!el)return;let p=el.parentElement;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}el.scrollIntoView({block:'center',inline:'nearest',behavior:'smooth'});try{el.focus({preventScroll:true})}catch{el.focus()}}
function assistantIssues(){
 if(page!=='documents'||!isSales()||!docDraft||drawer||docDraft.archivedAt&&!archiveEditMode)return {issues:[],review:false};
 const review=docDraft.purpose==='proforma'&&docDraft.status!=='Hazır',mode=docDraft.status==='Hazır'?'ready':'confirm';
 return {issues:documentFieldIssues(docDraft,mode),review};
}
function checkDocumentFields(d,mode){
 validationOrder=d.id;validationMode=mode;const issues=paintDocumentIssues(true);
 if(issues.length)try{window.BKBirBot?.validation(issues)}catch{}
 return issues.length===0;
}
document.addEventListener('input',e=>{if(e.target.matches?.('[data-df],[data-di],[data-ci],[data-v37-alloc]')&&validationOrder===docDraft?.id)queueMicrotask(()=>paintDocumentIssues())});
document.addEventListener('change',e=>{if(e.target.matches?.('[data-df],[data-di],[data-ci],[data-v37-alloc]')&&validationOrder===docDraft?.id)queueMicrotask(()=>paintDocumentIssues())});

function validateSave(d){
 const draft=d.purpose==='proforma'&&d.status!=='Hazır';
 if(!draft&&(!clean(d.company)||!clean(baseRef(d.reference))))throw Error(ui('Kaydetmek için firma ve referans numarası gerekli.','A company and reference are required.'));
 if(draft&&!draftHasContent(d))throw Error(ui('Taslak için müşteri, referans veya ürün bilgisi girin.','Enter a customer, reference or product to save a draft.'));
 if(!Array.isArray(d.items)||d.items.length>150)throw Error('En fazla 150 ürün satırı ekleyebilirsiniz.');
 if(numeric(d.containerCount)===null||n0(d.containerCount)<0||n0(d.containerCount)>40||!Number.isInteger(n0(d.containerCount)))throw Error('Konteyner sayısı 0–40 arasında tam sayı olmalı.');
 const existing=clean(d.reference)&&clean(d.company)&&state.documents.find(o=>o.id!==d.id&&low(baseRef(o.reference))===low(baseRef(d.reference))&&low(o.company)===low(d.company));
 if(existing)throw Error('Bu müşteri ve referans numarasıyla kayıt zaten var. Mevcut kaydı açın.');
 if(d.status==='Hazır'&&(d.purpose==='proforma'?warningsForDoc(d,'pi'):distinct([...calcDoc(d).warnings,...integrityIssues(d,'all')])).length)throw Error('Hazır durumuna almak için çıktı kontrollerini tamamlayın. Taslak olarak kaydedebilirsiniz.');
}
async function saveDoc(){
 if(autoDraftTask)await autoDraftTask;
 if(docDraft?.archivedAt)return saveArchiveCorrection();
 if(!isSales()||!docDraft||saveBusy)return;const d=docDraft;if(d.__example){toast('Bu geçmiş sipariş yalnızca test içindir; kaydedilmez.');return;}fillDefaultHS(d);matchPackaging(d,false);d.health=healthData(d);
 try{if(!checkDocumentFields(d,d.status==='Hazır'?'ready':d.purpose==='order'?'confirm':'draft'))return;const invalid=[...document.querySelectorAll('[data-v37-alloc]')].find(x=>!x.validity.valid);if(invalid){invalid.classList.add('bk-field-error');focusDocumentField(invalid);throw Error('Konteyner miktarını kontrol edin.')}validateSave(d);saveBusy=true;fitContainers(d);const isNew=docRev===null;const rp=reservationPreview(d);if(d.purpose==='order'&&!rp.released&&(rp.missing||!rp.ready||rp.rows.some(x=>x.available===null||x.shortage>0))&&!await panelConfirm(ui('Etiket stoğunda eksik veya doğrulanmamış bilgiler bulunuyor. Siparişi kaydederseniz mevcut etiket ihtiyacı ayrılır; eksik renk veya miktarları daha sonra düzeltmeniz gerekir. Fiziksel stok değişmez.','Label stock is insufficient or unverified. Saving reserves the known requirement; missing colours or quantities must be corrected later. Physical stock does not change.'),{title:ui('Etiket stoğu uyarısı','Label inventory warning'),accept:ui('Siparişi kaydet','Save order')})){saveBusy=false;return}const snapshot=deep(d);const saved=await saveRecord('documents',snapshot,isNew,docRev);if(saved?.payload&&d.purpose==='order'){for(const k of ['sourceOrderId','logisticsLinkIssue']){if(Object.hasOwn(saved.payload,k)){snapshot[k]=saved.payload[k];d[k]=saved.payload[k]}else{delete snapshot[k];delete d[k]}}}docRev=revisionMap.get(rk('documents',d.id));docHistoryTab=d.purpose==='order'?'active':'quotes';docDirty=JSON.stringify(d)!==JSON.stringify(snapshot);if(!docDirty){if(offlineRestoreBlockedId===d.id)offlineRestoreBlockedId='';window.BKOffline?.drop('documents',d.id);render()}toast(d.purpose==='order'&&d.logisticsLinkIssue?ui('Sipariş kaydedildi. Lojistik bağlantısı için çakışan kayıtları kontrol edin.','Order saved. Check conflicting logistics records.'):d.purpose==='order'&&!state.labelReservationsReady?ui('Sipariş kaydedildi; etiket rezervasyonlarını görmek için Güncelle düğmesine basın.','Order saved; refresh to view label reservations.'):d.purpose==='order'&&!rp.released&&rp.rows.some(x=>x.shortage>0)?ui('Sipariş kaydedildi. Etiket stoğunda eksik var.','Order saved. Label stock shortage detected.'):'Evrak dosyası ortak veri tabanına kaydedildi.')}catch(err){toast(err.message)}finally{saveBusy=false}
}
async function saveDefaults(){
 if(memberRole!=='admin'||!docDraft||saveBusy||docDraft.__example)return;if(!await panelConfirm('Satıcı, banka, ambalaj ve nakliye varsayılanları tüm yeni evraklara uygulanacak. Bilgileri doğruladınız mı?'))return;
 const fields=['sellerName','sellerAddress','sellerPhone','sellerEmail','sellerFax','sellerCity','sellerPostal','sellerCountry','sellerTax','bankName','swift','iban','bankCurrency','origin','packageKg','packageType','grossFactor','loadingPort','shippingMethod','netLimitMt'];const o={id:'company-defaults',reviewRequired:docDraft.bankReviewed!=='Onaylandı',...Object.fromEntries(fields.map(k=>[k,docDraft[k]]))};
 try{saveBusy=true;const rev=revisionMap.get(rk('doc_settings',o.id));await saveRecord('doc_settings',o,rev==null,rev);toast('Şirket varsayılanları kaydedildi.')}catch(e){toast(e.message)}finally{saveBusy=false}
}
function reviewPriceScope(d){
 let cleared=false;for(const x of d.items||[]){
  for(const k of ['price','cost']){
   const scope=x[k+'Scope']||x[k+'Reference'];if(!scope?.country)continue;
   const wrong=countryKey(scope.country)!==countryKey(d.country)||scope.currency&&scope.currency!==d.currency||scope.customer&&low(scope.customer)!==low(d.company);
   if(wrong){x[k]='';x[k+'Scope']=null;x[k+'Reference']=null;cleared=true}
  }
 }
 if(cleared){d.signatureApproved=false;docDirty=!d.__example;toast(ui('Farklı ülke veya müşteriye ait otomatik fiyatlar temizlendi. Güncel fiyatları girin.','Automatic prices from a different country or customer were cleared. Enter current prices.'))}
}
function applyProduct(i,p){
 const d=docDraft,x=d?.items[i];if(!p||!x)return;
 const pack=packagingFor(p,d.country);
 Object.assign(x,{productId:p.id,name:p.name,hs:productHsForDocument(p,d.country),bag:pack.bag,label:p.label||p.name,labelColor:pack.labelColor,batch:'',priceReference:null});
 if(numeric(p.pack)!==null&&numeric(p.pack)!==numeric(d.packageKg))toast('Ürün kartının paket ağırlığı farklı. Nakliye & paket sekmesini kontrol edin.');
 const cp=countryPrice(p,d.country,d.currency);x.price=cp?.price??'';x.cost='';x.priceReference=null;x.costReference=null;x.priceScope=cp?{country:cp.country,currency:cp.currency}:null;x.costScope=null;if(!cp)toast(ui('Bu ülke ve para birimi için onaylı fiyat tanımlı değil. Fiyatı elle girin.','No approved price for this country and currency. Enter it manually.'));
 if(!pack.bag)toast('Bu ülke için çuval kuralı tanımlanmamış. Çuval ve etiket rengini seçin.');if(!x.hs)toast(ui('Bu ürün için HS kodu eksik veya kaynaklar farklı. HS kodunu teyit edip girin.','HS code is missing or source codes differ. Verify and enter it.'));
}
async function applyMargin(){
 const m=numeric(docDraft.targetMargin);if(m===null||m<0||m>=100)throw Error('Marj 0 ile 100 arasında olmalı.');
 if(!await panelConfirm('Maliyeti girilmiş ürünlerin mevcut satış fiyatları değiştirilsin mi?'))return;docDraft.signatureApproved=false;
 docDraft.items.forEach(x=>{const c=numeric(x.cost);if(c!==null&&c>=0)x.price=round(c/(1-m/100),6)});docDirty=true;render();
}
function countContainers(){
 const c=calcDoc(docDraft),lim=numeric(docDraft.netLimitMt),pack=isBulk(docDraft)?1:numeric(docDraft.packageKg);if(!lim||lim<=0||!pack||pack<=0||!c.net)throw Error('Net miktar, paket kg ve net konteyner limiti gerekli.');
 const capacity=Math.floor(lim*1000/pack)*pack;if(!capacity)throw Error('Bir paket konteynere sığmıyor.');
 const count=Math.ceil(c.net/capacity);if(count>40)throw Error('40 konteyner sınırı aşılıyor.');
 docDraft.containerCount=count;fitContainers(docDraft);docDirty=true;render();
}
function words(n){
 const a=['ZERO','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN','ELEVEN','TWELVE','THIRTEEN','FOURTEEN','FIFTEEN','SIXTEEN','SEVENTEEN','EIGHTEEN','NINETEEN'];const t=['','','TWENTY','THIRTY','FORTY','FIFTY','SIXTY','SEVENTY','EIGHTY','NINETY'];
 if(!Number.isSafeInteger(n)||n<0)return '';if(n<20)return a[n];if(n<100)return t[Math.floor(n/10)]+(n%10?'-'+a[n%10]:'');if(n<1000)return a[Math.floor(n/100)]+' HUNDRED'+(n%100?' '+words(n%100):'');
 for(const [v,k] of [[1e12,'TRILLION'],[1e9,'BILLION'],[1e6,'MILLION'],[1e3,'THOUSAND']])if(n>=v)return words(Math.floor(n/v))+' '+k+(n%v?' '+words(n%v):'');return '';
}
function amountWords(amount,currency){
 if(amount===null||amount<0)return '';const cents=Math.round(amount*100);const whole=Math.floor(cents/100),fraction=cents%100;const [major,minor]=({USD:['US DOLLARS','CENTS'],EUR:['EUROS','CENTS'],GBP:['POUNDS STERLING','PENCE'],TRY:['TURKISH LIRAS','KURUS']}[currency]||[currency,'CENTS']);return `${words(whole)} ${major}${fraction?' AND '+words(fraction)+' '+minor:''} ONLY`;
}

function assetValid(a){return a&&['image/png','image/jpeg'].includes(a.mime)&&typeof a.data==='string'&&a.data.length>20&&a.data.length<750000&&/^[A-Za-z0-9+/]+={0,2}$/.test(a.data)}
function assetURI(a){return assetValid(a)?'data:'+a.mime+';base64,'+a.data:''}
function assetForLogo(){const a=state.doc_settings.find(x=>x.id==='document-assets')?.logo;return assetValid(a)?a:null}
function assetForBag(name){const a=state.doc_settings.find(x=>x.id==='document-assets')?.bags||{},aliases=state.doc_settings.find(x=>x.id==='bag-catalog-v33')?.aliases||{};const exact=Object.keys(a).find(k=>low(k)===low(name));const alias=Object.keys(aliases).find(k=>low(k)===low(name));const key=exact||aliases[alias];return key&&assetValid(a[key])?a[key]:null}
function assetCell(asset){return {v:'',asset:assetValid(asset)?asset:null}}
function relsPath(path){const parts=path.split('/'),f=parts.pop();return parts.join('/')+'/_rels/'+f+'.rels'}
function resolvePart(base,target){if(target.startsWith('/'))return target.slice(1);const out=base.split('/').slice(0,-1);for(const p of target.split('/')){if(p==='..')out.pop();else if(p!=='.'&&p)out.push(p)}return out.join('/')}
function relationshipMap(xmlData){if(!xmlData)return {};return Object.fromEntries([...parseXml(xmlData).getElementsByTagNameNS('*','Relationship')].map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]))}
function sheetPart(zip,name){const wb=parseXml(zip['xl/workbook.xml']);const s=[...wb.getElementsByTagNameNS('*','sheet')].find(x=>x.getAttribute('name')===name);if(!s)return '';const rid=s.getAttribute('r:id')||s.getAttributeNS(R,'id');const target=relationshipMap(zip['xl/_rels/workbook.xml.rels'])[rid];return target?resolvePart('xl/workbook.xml',target):''}
async function assetZip(buffer){
 const bytes=new Uint8Array(buffer),dv=new DataView(buffer),out={};let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(dv.getUint32(i,true)===0x06054b50){end=i;break}}
 if(end<0)throw Error('Excel ZIP arşivi okunamadı.');let ptr=dv.getUint32(end+16,true),count=dv.getUint16(end+10,true);
 for(let i=0;i<count;i++){
  if(ptr+46>bytes.length||dv.getUint32(ptr,true)!==0x02014b50)throw Error('Excel arşiv dizini geçersiz.');
  const method=dv.getUint16(ptr+10,true),size=dv.getUint32(ptr+20,true),raw=dv.getUint32(ptr+24,true),n=dv.getUint16(ptr+28,true),ex=dv.getUint16(ptr+30,true),co=dv.getUint16(ptr+32,true),off=dv.getUint32(ptr+42,true),name=dec.decode(bytes.slice(ptr+46,ptr+46+n));
  if((name.startsWith('xl/drawings/')&&(name.endsWith('.xml')||name.endsWith('.rels')))||(/^xl\/media\/[^/]+\.(png|jpe?g)$/i.test(name))){
   if(raw<600000&&off+30<bytes.length){const start=off+30+dv.getUint16(off+26,true)+dv.getUint16(off+28,true);let data=bytes.slice(start,start+size);if(method===8)data=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());else if(method!==0)throw Error('Görsel sıkıştırma türü desteklenmiyor.');if(data.length!==raw||data.length>600000)throw Error('Görsel boyutu geçersiz.');out[name]=name.startsWith('xl/media/')?data:dec.decode(data)}
  }
  ptr+=46+n+ex+co
 }
 return out
}
function toAsset(bytes,name,width,height){if(!(bytes instanceof Uint8Array)||!bytes.length)return null;const mime=/\.png$/i.test(name)?'image/png':'image/jpeg';if(mime==='image/png'&&!(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71))return null;if(mime==='image/jpeg'&&!(bytes[0]===255&&bytes[1]===216))return null;const a={mime,width,height,data:b64(bytes)};return assetValid(a)?a:null}
async function loadAssets(file){
 if(!file||memberRole!=='admin'||saveBusy)return;if(file.size>20*1024*1024)throw Error('Dosya boyutu 20 MB sınırını aşıyor.');
 let record;
 if(file.name.toLowerCase().endsWith('.json')){const x=JSON.parse(await file.text());const a=x.assets||x;if(!a||!a.bags)throw Error('Görsel kütüphanesi geçersiz.');record={id:'document-assets',logo:assetValid(a.logo)?a.logo:null,bags:Object.fromEntries(Object.entries(a.bags).filter(([k,v])=>k.length<150&&assetValid(v)).slice(0,100))}}
 else{
  const buffer=await file.arrayBuffer(),zip=await readZip(buffer),media=await assetZip(buffer),sheet=sheetPart(zip,'CUVAL_GORSELLERI');if(!sheet)throw Error('CUVAL_GORSELLERI sayfası bulunamadı.');
  const names=xlsxMap(zip,'CUVAL_GORSELLERI'),sd=parseXml(zip[sheet]),drawing=sd.getElementsByTagNameNS('*','drawing')[0],drid=drawing?.getAttribute('r:id')||drawing?.getAttributeNS(R,'id'),target=relationshipMap(zip[relsPath(sheet)])[drid],path=target?resolvePart(sheet,target):'';
  if(!path||!media[path])throw Error('Çuval çizim bağlantısı okunamadı.');const draw=parseXml(media[path]),rel=relationshipMap(media[relsPath(path)]),bags={};
  for(const anchor of [...draw.getElementsByTagNameNS('*','oneCellAnchor'),...draw.getElementsByTagNameNS('*','twoCellAnchor')]){
   const from=anchor.getElementsByTagNameNS('*','from')[0],row=Number(from?.getElementsByTagNameNS('*','row')[0]?.textContent),name=names['A'+(row+1)],blip=anchor.getElementsByTagNameNS('*','blip')[0],rid=blip?.getAttribute('r:embed')||blip?.getAttributeNS(R,'embed'),part=rel[rid]?resolvePart(path,rel[rid]):'';
   if(name&&part&&media[part]){const a=toAsset(media[part],part,46,64);if(a)bags[name]=a}
  }
  // The supplied Controller file uses image1.jpeg for the logo. No stamp/signature assets are imported.
  const logoPart='xl/media/image1.jpeg',logo=toAsset(media[logoPart],logoPart,581,227);record={id:'document-assets',logo,bags};
 }
 const count=Object.keys(record.bags).length;if(!count&&!record.logo)throw Error('Logo veya çuval görseli bulunamadı.');if(!await panelConfirm(`${count} çuval görseli ve ${record.logo?'1 logo':'logo olmadan'} kütüphaneye kaydedilsin mi? Mevcut kütüphanenin yerini alır. Kaşe ve imza eklenmez.`))return;
 try{saveBusy=true;const rev=revisionMap.get(rk('doc_settings',record.id));await saveRecord('doc_settings',record,rev==null,rev);render();toast(`${count} çuval görseli kütüphaneye kaydedildi.`)}finally{saveBusy=false}
}
function pickAssets(){if(memberRole!=='admin')return;const input=document.createElement('input');input.type='file';input.accept='.xlsm,.xlsx,.json';input.onchange=async()=>{try{await loadAssets(input.files[0])}catch(e){toast(e.message)}};input.click()}

function documentLanguageFor(d,k){
 const v=d.docLanguages?.[k];if(v==='tr'||v==='en')return v;
 if(isCommercialBrandDocument(d,k))return 'en';
 return ['order','delivery'].includes(k)?'tr':d.documentLanguage==='tr'?'tr':'en';
}
// Per-document, per-export artwork preferences. They are UI-only and reset when another order is opened.
let outputArtChoices=new Map(),outputArtOrder=null,previewStampIntent=null;
function currentArtChoices(d){if(outputArtOrder!==d?.id){outputArtChoices.clear();outputArtOrder=d?.id??null}return outputArtChoices}
function artworkEnabled(d,key){return currentArtChoices(d).get(key)!==false}
function isCommercialBrandDocument(d,k){return isBirsenSeller(d)&&['pi','ci','pl'].includes(String(k).split(':')[0])}
function legacyArtworkToggle(d,key){return `<label class="bk-export-art-toggle" title="${esc(ui('İşaretli: onaylı logo, GMP+ ve kaşe/imza. İşaretsiz: antetli kâğıt için görselsiz, aynı boşluklarla.','Checked: approved logo, GMP+ and stamp/signature. Unchecked: blank slots for letterhead.'))}"><input type="checkbox" data-export-art="${esc(key)}"${artworkEnabled(d,key)?' checked':''}><span>${esc(ui('Logo / kaşe / imza','Logo / stamp / signature'))}</span></label>`}
function artworkToggle(d,key){if(!isCommercialBrandDocument(d,key))return legacyArtworkToggle(d,key);return `<label class="bk-export-art-toggle" title="${esc(ui('Dijital antet: Birsen logosu, alt bant ve onaylı kaşe/imza birlikte gösterilir. Antetli kâğıt için kaldırın; GMP+ üstte kalır.','Digital letterhead includes the Birsen logo, footer and approved stamp/signature. Uncheck for preprinted letterhead; GMP+ remains at the top.'))}"><input type="checkbox" data-export-art="${esc(key)}"${artworkEnabled(d,key)?' checked':''}><span>${esc(ui('Birsen logosu / dijital antet / kaşe-imza','Birsen logo / digital letterhead / stamp-signature'))}</span></label>`}
function directArtwork(d,models,key){
 if(!session||!isSales()||docDraft!==d)return null;
 return models.map(m=>{const enabled=artworkEnabled(d,key==='all'?m.kind:key);return applyOutputArtwork(d,[m],{logo:enabled,gmp:enabled,stamp:(!isCommercialBrandDocument(d,m.kind)?enabled:previewStampIntent?.doc===d&&previewStampIntent?.owner===session?.user?.id&&previewStampIntent?.key===key&&previewStampIntent?.snapshot===JSON.stringify(d)&&previewStampIntent?.include===true&&enabled)})[0]});
}
// Digital commercial exports require a final, explicit signature decision. Closing cancels.
async function confirmDigitalStamp(d,models,key){
 const owner=session?.user?.id,snapshot=JSON.stringify(d),guard=()=>owner===session?.user?.id&&!!owner&&docDraft===d&&isSales()&&JSON.stringify(d)===snapshot;
 if(!guard())return null;
 const intent=previewStampIntent,fromPreview=!!intent&&intent.doc===d&&intent.owner===owner&&intent.key===key&&intent.snapshot===snapshot;
 const eligible=models.filter(m=>isCommercialBrandDocument(d,m.kind)&&artworkEnabled(d,key==='all'?m.kind:key)&&assetValid(outputArtAssets(d,m).stamp));
 if(!eligible.length||fromPreview&&!intent.include)return directArtwork(d,models,key);
 // A stale preview cannot silently acquire a fresh signature approval.
 if(intent&&!fromPreview)return null;
 if(document.querySelector('dialog[open]'))return null;
 const choice=await new Promise(resolve=>{
  const el=makeV33Dialog(ui('Dijital çıktı · kaşe ve imza','Digital export · stamp and signature'),'<form class="bk-form"><p>'+esc(ui('Onaylı şirket kaşesi ve imzası aşağıdaki uygun dijital belgelere eklenecek. İsterseniz işareti kaldırarak imzasız çıktı alın.','The approved company stamp and signature will be included in the following eligible digital documents. Uncheck to export unsigned.'))+'</p><p>'+esc(eligible.map(m=>m.title).join(' · '))+'</p><label class="bk-confirm"><input type="checkbox" name="signature" checked>'+esc(ui('Kaşe ve imzayı ekle','Include stamp and signature'))+'</label><div class="bk-confirm-foot"><button class="btn" type="button" data-stamp-cancel>'+esc(ui('Vazgeç','Cancel'))+'</button><button class="btn primary" type="submit">'+esc(ui('Çıktıyı onayla','Confirm export'))+'</button></div></form>');
  let done=false;const finish=v=>{if(done)return;done=true;resolve(v);if(el.open)el.close()};
  el.addEventListener('close',()=>finish(null),{once:true});el.querySelector('[data-stamp-cancel]').onclick=()=>finish(null);
  const form=el.querySelector('form');form.addEventListener('submit',e=>{e.preventDefault();finish(!!form.elements.signature.checked)});
 });
 if(choice===null||!guard())return null;
 const prior=previewStampIntent;const approved={doc:d,owner,key,snapshot,include:choice};previewStampIntent=approved;
 try{return directArtwork(d,models,key)}finally{if(previewStampIntent===approved)previewStampIntent=prior}
}
function exportControls(d,k,key=k,container=false){return `<div class="bk-export-controls" role="group" aria-label="${esc(ui('Evrak çıktı seçenekleri','Document export options'))}">${documentLanguageSelect(d,k)}${action(container?'doc-container-preview':'doc-preview',ui('Önizle','Preview'),'',container?key.slice(3):k)}${action(container?'doc-container-xlsx':'doc-xlsx','Excel','primary',container?key.slice(3):k)}${action(container?'doc-container-pdf':'doc-pdf','PDF','',container?key.slice(3):k)}${artworkToggle(d,key)}${piNameControl(d,k)}</div>`}
function documentLanguageSelect(d,k){const l=documentLanguageFor(d,k);return `<select class="bk-doc-lang" data-doc-language="${esc(k)}" aria-label="${esc(ui('Belge dili','Document language'))}"><option value="en"${l==='en'?' selected':''}>English</option><option value="tr"${l==='tr'?' selected':''}>Türkçe</option></select>`}
function proformaAmounts(c){
 if(c.total===null||c.total<0||!c.rows.length||c.rows.some(x=>x.qty===null||x.qty<=0||x.amount===null||x.amount<0))return c.rows.map(x=>x.amount);
 if(Math.abs(c.total-(c.itemTotal??0))<.005)return c.rows.map(x=>x.amount);
 const base=c.rows.map(x=>x.amount),sum=base.reduce((a,b)=>a+b,0),weights=sum>0?base:c.rows.map(x=>x.qty),den=weights.reduce((a,b)=>a+b,0);
 if(!den)return c.rows.map(x=>x.amount);
 const target=Math.round(c.total*100),parts=weights.map((x,i)=>{const exact=target*x/den;return {i,cents:Math.floor(exact),frac:exact-Math.floor(exact)}});
 const remaining=target-parts.reduce((s,x)=>s+x.cents,0),rank=[...parts].sort((a,b)=>b.frac-a.frac||a.i-b.i);for(let i=0;i<remaining;i++)rank[i%rank.length].cents++;
 return parts.map(x=>x.cents/100);
}
const val=x=>x&&typeof x==='object'&&'v'in x?x.v:x;
const formula=(v,f)=>({v,f});
const numericFmt=v=>typeof v==='number'?new Intl.NumberFormat('en-US',{maximumFractionDigits:6}).format(v):String(v??'');
function relevantWarnings(c,k){if(k==='all')return c.warnings;return c.warnings.filter(w=>{if(['pi','ci','delivery'].includes(k)&&(/konteyner|mühür|çuval adedi|ambalaj ağırlığı/i.test(w)))return false;if(!['pi','ci','delivery'].includes(k)&&(/satış fiyatı|FOB|nihai toplam|Negatif tutar/i.test(w)))return false;if(!['pi','ci'].includes(k)&&/Banka bilgileri/i.test(w))return false;return true})}
function batchFor(d,x,i){if(clean(x.batch))return x.batch;const parts=clean(d.batch).split('-').map(x=>x.trim()).filter(Boolean);return parts.length>1?(parts[i]||''):(parts[0]||'')}

function applyCustomerDocumentProfile(rf,d,m,c){
 const kind=m.kind;if(!['pi','ci'].includes(kind))return;
 const profile=(d.sourceDocumentProfiles||state.customers.find(x=>x.id===d.customerId)?.sourceDocumentProfiles)?.[kind];
 if(!profile||!Array.isArray(profile.footer))return;
 const t=(a,b)=>m.language==='tr'?a:b;
 const original=rf.footer,byKey=Object.fromEntries(['amount','delivery','payment','loading','discharge','origin','supply'].map((key,i)=>[key,original[i]]));
 byKey.shipment=[t('SEVKİYAT','SHIPMENT'),d.shipmentTime];
 byKey.validity=[t('FİYAT GEÇERLİLİĞİ','PRICE VALIDITY'),d.validity];
 byKey.note=[t('NOT','NOTE'),d.commercialNote];
 byKey.documents=[t('STANDART BELGELER','STANDARD DOCUMENTS'),d.includeStandardDocs==='Evet'?(m.language==='tr'?'Ticari fatura, çeki listesi, menşe belgesi, konşimento ve sağlık sertifikası':'Commercial invoice, packing list, certificate of origin, bill of lading and health certificate'):''];
 const prescribed=profile.footer.map(k=>byKey[k]).filter(Boolean);
 // Do not silently suppress an explicitly entered new transaction term.
 const important=['payment','loading','discharge','supply','shipment','validity','note','documents'].filter(k=>!profile.footer.includes(k)&&String(byKey[k]?.[1]??'').trim());
 rf.footer=[...prescribed,...important.map(k=>byKey[k])];
 if(profile.website&&d.website)rf.customer+='\nWebsite: '+d.website;
 if(profile.taxId&&d.taxId)rf.customer+='\nNTN: '+d.taxId;
 if(profile.bankAddress&&rf.bank.length&&d.sellerAddress)rf.bank.splice(1,0,d.sellerAddress);
 if(profile.netOnly)rf.packageSummary=t('Net Ağırlık','Net Weight')+' / '+numericFmt(c.net)+' KG';
}

function referenceFormModel(m,d,c,selected){
 const kind=m.kind;if(!['pi','ci','pl','order','delivery','instruction'].includes(kind))return m;
 const tr=m.language==='tr',t=(a,b)=>tr?a:b,cur=d.currency||'USD',invoice=['pi','ci'].includes(kind),sec=m.sections[0],f=(v)=>String(v??'').trim(),join=(...xs)=>xs.map(f).filter(Boolean).join(' '),date=v=>formatFileDate(v),batchRows=selected?selected.details:c.rows;
 const contact=[t('Alıcı:','Consignee:'),d.company,d.address?t('Adres: ','Address: ')+d.address:'',d.phone||d.mobile?'Tel: '+[d.phone,d.mobile].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(' / '):'',d.email?'Email: '+d.email:'',d.person?t('Yetkili: ','Authorized: ')+d.person:''].filter(Boolean).join('\n');
 const rf={kind,currency:cur,customer:contact,company:d.company||'',right:[[t('Tarih','Date'),date(m.date)]],bank:[],footer:[],artwork:{logo:true,gmp:['pi','ci','pl'].includes(kind),stamp:true},packageSummary:'',totalLabel:''};
 const rule=countryRule(d);
 if(['ci','pl'].includes(kind)){if(rule.formM)rf.right.push(['FORM M NUMBER',d.formM||'']);if(rule.baNumber)rf.right.push(['BA NUMBER',d.baNumber||'']);}
 rf.right.push([kind==='pl'?t('Çeki Listesi No','Packing List No'):'No',m.number||'']);
 m.meta=[[t('Alıcı','Consignee'),d.company||'']];m.notes=[];
 const sumCol=(v,col)=>formula(v,ctx=>`SUM(${col}${ctx.first}:${col}${ctx.last})`);
 const label=(a,b)=>t(a,b),hs=x=>[x.name,x.hs?'HS CODE: '+x.hs:''].filter(Boolean).join('\n');
 const numberList=(rows)=>[...new Set(rows.map(x=>f(x.batch)).filter(Boolean))].join('-');
 if(invoice){
  const mt=d.invoiceUnit==='MT',freight=c.freightRevenue!==0,validFob=c.itemTotal!==null&&c.fob!==null&&Math.abs(c.fob-c.itemTotal)<.005,validTotal=validFob&&c.total!==null&&Math.abs(c.total-c.fob-c.freightRevenue)<.005;
  sec.headers=[label('Sıra No','Item No'),label('Malın Tanımı','Description of Goods'),label('Miktar','Quantity'),label('Birim','Unit'),label('Birim Fiyat','Unit Price'),label('Tutar','Amount')];
  sec.rows=c.rows.map((x,i)=>[i+1,hs(x),mt&&x.qty!==null?round(x.qty/1000,6):x.qty,mt?'MT':'KG',mt&&x.price!==null?round(x.price*1000,10):x.price,formula(x.amount,ctx=>`IF(OR(C${ctx.row}="",E${ctx.row}=""),"",ROUND(C${ctx.row}*E${ctx.row},2))`)]);
  sec.totals=[];
  if(freight){sec.totals.push([label('FOB TOPLAM','FOB TOTAL'),'','','','',validFob?sumCol(c.fob,'F'):c.fob]);sec.totals.push([label('NAVLUN','SHIPPING COST')+(n0(d.containerCount)?` (${d.containerCount} × ${d.containerType||''})`:''),'','','','',c.freightRevenue]);}
  const destination=f(d.city)||f(d.port)||f(d.country);rf.totalLabel=join((f(d.shippingIncoterm)&&freight?d.shippingIncoterm:d.incoterm),destination,label('TOPLAM','TOTAL')).toUpperCase();
  sec.totals.push([rf.totalLabel,'','','','',validTotal?(freight?formula(c.total,ctx=>`SUM(F${ctx.totalStart}:F${ctx.row-1})`):sumCol(c.total,'F')):c.total]);
  rf.packageSummary=join(isBulk(d)?label('Dökme ürün','Bulk goods'):label('Tüm ürünler','All products in')+' '+packageDescription(d), '— '+label('Net Ağırlık','Net Weight')+' / '+numericFmt(c.net)+' KG');
  if(d.bankCurrency===cur)rf.bank=[d.sellerName||m.seller,d.bankName?(tr&&isCommercialBrandDocument(d,kind)?'BANKA: ':'BANK: ')+d.bankName:'',d.swift?(tr&&isCommercialBrandDocument(d,kind)?'Banka SWIFT Kodu: ':'Bank Swift Code: ')+d.swift:'',d.iban?cur+' IBAN: '+d.iban:''].filter(Boolean);
  const delivery=join(d.incoterm,d.port,(!f(d.port).toLowerCase().includes(f(d.country).toLowerCase())?d.country:''));
  rf.footer=[[label('TUTAR','AMOUNT'),c.total===null?'':amountWords35(c.total,cur,m.language)],[label('TESLİM ŞEKLİ','TERM OF DELIVERY'),delivery],[label('ÖDEME ŞARTI','PAYMENT TERM'),d.payment],[label('YÜKLEME LİMANI','PORT OF LOADING'),d.loadingPort],[label('VARIŞ LİMANI','PORT OF DISCHARGE'),d.port],[label('MENŞE ÜLKE','COUNTRY OF ORIGIN'),d.origin],[label('TEDARİK ÜLKESİ','COUNTRY OF SUPPLY'),d.supplyCountry]];
 }else if(kind==='pl'){
  sec.headers=[label('Sıra No','Item No'),label('Ürün Açıklaması','Product Description'),label('Ambalaj','Package'),label('Adet','Quantity'),label('Net Ağırlık','Net Weight'),label('Brüt Ağırlık','Gross Weight')];
  let j=0;const packRow=x=>[++j,hs(x),isBulk(d)?'BULK':numeric(d.packageKg),isBulk(d)?'':formula(x.bags,ctx=>`IF(E${ctx.row}="","",E${ctx.row}/${n0(d.packageKg)||1})`),x.qty,formula(x.gross,ctx=>`IF(E${ctx.row}="","",ROUND(E${ctx.row}*${n0(d.grossFactor)},3))`)];
  const groups=selected?[selected]:c.containers,distributed=groups.length&&(selected||Math.abs(c.unallocated??0)<.0001)&&!c.warnings.some(w=>/ürün bazında konteyner|taşıma limiti aşıldı/i.test(w));sec.rows=distributed?groups.flatMap(o=>[[`Container no: ${o.number||''}`,'','','','',''],...o.details.map(packRow)]):batchRows.map(packRow);
  const bags=selected?selected.bags:c.bags,net=selected?selected.net:c.net,gross=selected?selected.gross:c.gross;
  sec.totals=[[label('TOPLAM','TOTAL'),'','',sumCol(bags,'D'),sumCol(net,'E'),sumCol(gross,'F')]];
  rf.footer=[[label('Parti No','Batch No'),numberList(batchRows)||d.batch],[label('Üretim Tarihi','Production Date'),date(d.productionDate)],[label('Son Kullanma Tarihi','Expiry Date'),date(d.expiryDate)],[label('Menşe Ülke','Country of Origin'),d.origin],[label('Varış Limanı','Port of Discharge'),d.packingPort||d.port],[label('Yükleme Limanı','Port of Loading'),d.loadingPort]];
 }else if(kind==='order'){
  rf.right=[[label('Tarih','Date'),date(m.date)],['No',m.number||'']];rf.country=d.country||'';
  rf.company=join(d.company,d.archiveOrderNo?'- '+d.archiveOrderNo:'');
  sec.headers=[label('NO','NO'),label('ÜRÜN KODU VE ADI','PRODUCT CODE AND NAME'),label('MİKTAR','QUANTITY'),label('ÇUVAL ADI','BAG NAME'),label('ÇUVAL ADET','BAG COUNT'),label('ÇUVAL','BAG'),label('ETİKET','LABEL'),label('PARTİ NUMARASI','BATCH NO')];
  sec.rows=c.rows.map((x,i)=>[i+1,x.name,x.qty,isBulk(d)?'':x.bag,isBulk(d)?'':formula(x.bags,ctx=>`IF(C${ctx.row}="","",C${ctx.row}/${n0(d.packageKg)||1})`),assetCell(isBulk(d)?null:assetForBag(x.bag)),{...labelColorCell(x.labelColor),v:''},batchFor(d,x,i)]);
  sec.totals=[];
 }else if(kind==='delivery'){
  rf.customer=contact.replace(/^(?:Alıcı:|Consignee:)/,label('FİRMA:','COMPANY:'));rf.right=[];
  sec.headers=[label('No','No'),label('Ürün','Product'),label('Miktar','Quantity'),label('Birim','Unit'),label('Birim Fiyat','Unit Price'),label('Tutar','Amount'),label('Kap adedi','Package count'),label('Teslim şekli','Delivery terms'),label('GTIP','HS Code')];
  sec.totals=[[label('TOPLAM','TOTAL'),'',sumCol(c.net,'C'),'KG','',sumCol(c.itemTotal,'F'),sumCol(c.bags,'G'),'','']];
  rf.footer=[[label('Teslim Şekli','Delivery terms'),d.incoterm],[label('Gönderim Şekli','Shipping method'),d.shippingMethod],[label('Ödeme Şekli','Payment terms'),d.payment],[label('Teslim Yeri','Place of delivery'),d.country],[label('Nakliye tutarı','Freight cost'),numeric(d.freightCost)===null?'':numericFmt(numeric(d.freightCost))+' '+cur],[label('Toplam Net Ağırlık','Total net weight'),numericFmt(c.net)+' KG'],[label('Toplam Brüt Ağırlık','Total gross weight'),c.gross===null?'':numericFmt(c.gross)+' KG'],[label('Toplam Kap Adedi','Total package count'),c.bags===null?'':numericFmt(c.bags)+' '+(d.packageType||'')],[label('Menşe','Origin'),d.origin],[label('Banka Şubesi','Bank branch'),join(d.bankName,d.bankBranch)]];
 }else if(kind==='instruction'){
  const party=(title,p)=>({title,lines:[['Firma Adı - Ünvanı',p.name],['Detaylı Adres',p.address],['Tel',p.phone],['Fax',p.fax],['Şehir',p.city],['Zip Kod',p.postal],['Ülke',p.country],['Vat no',p.tax]]});
  const consignee={name:d.company,address:join(d.address,d.email?'Email: '+d.email:''),phone:d.phone||d.mobile,fax:d.customerFax,city:d.city,postal:d.customerPostal,country:d.country,tax:d.taxId},notify=d.notifyCompany?{name:d.notifyCompany,address:d.notifyAddress,phone:d.notifyPhone,fax:d.notifyFax,city:d.notifyCity,postal:d.notifyPostal,country:d.notifyCountry,tax:d.notifyTax}:consignee;
  rf.right=[];rf.customer='';rf.top=[['BOOKING REF NUMARASI',d.booking],['KONŞİMENTO TİPİ',d.blType],['NAVLUN (Freight)',d.freightTerm]];
  rf.parties=[party('YÜKLEYİCİ (SHIPPER)',{name:d.sellerName,address:d.sellerAddress,phone:d.sellerPhone,fax:d.sellerFax,city:d.sellerCity,postal:d.sellerPostal,country:d.sellerCountry,tax:d.sellerTax}),{title:'ÖZEL NOT ALANI',lines:[['',join(rule.formM&&d.formM?'Form M: '+d.formM:'',d.loadingNote)]]},party('GÖNDERİLEN / EMRE (CONSIGNEE)',consignee),party('İHBAR ADRESİ (NOTIFY)',notify),party('VARSA İKİNCİ İHBAR ADRESİ (SECOND NOTIFY)',{name:d.secondNotifyCompany,address:d.secondNotifyAddress,phone:d.secondNotifyPhone,fax:d.secondNotifyFax,city:d.secondNotifyCity,postal:d.secondNotifyPostal,country:d.secondNotifyCountry,tax:d.secondNotifyTax})];
  rf.route=[['GEMİ ADI (Vessel & Voyage)',d.vessel],['YÜKLEME LİMANI (Port of loading)',d.loadingPort],['ÖN TAŞIMA (Place of Receipt)',d.placeReceipt],['BOŞALTMA LİMANI (Port of Discharge)',d.port],['SON TAŞIMA (Place of Delivery)',d.placeDelivery]];
  const distributed=c.containers.length&&Math.abs(c.unallocated??0)<.0001&&!c.warnings.some(x=>/ürün bazında konteyner|taşıma limiti aşıldı/i.test(x));let n=0;
  sec.headers=['SIRA','KONTEYNER NO','HTS CODE','HACİM (M3)','MAL CİNSİ (Desc. Of Goods)','Kap Adeti','Kap Cinsi','Gross Weight'];
  const loadRow=(x,num='',volume='')=>[++n,num,x.hs,volume,x.name,x.bags,isBulk(d)?'BULK':d.packageType||'',x.gross];
  sec.rows=distributed?c.containers.flatMap(o=>o.details.map((x,j)=>loadRow(x,j===0?o.number||'':'',j===0?o.volume??'':''))):c.rows.map(x=>loadRow(x));
  rf.loadingNet=distributed?c.containers.reduce((s,o)=>s+o.net,0):c.net;
  sec.totals=[['TOPLAM','','','','',sumCol(c.bags,'F'),isBulk(d)?'BULK':d.packageType||'',sumCol(c.gross,'H')]];
  rf.footer=[['Talimat - Beyanname - İlgili Kişi - Telefon',d.loadingContact],['Gümrükçü detayı + telefonu',d.customsBroker],['Konşimento draftı gönderilecek e-mail',d.blDraftEmails]];
  rf.undertaking='Yukarıdaki talimatımıza uygun olarak tanzim edeceğiniz konşimentolarda, beyanımızın hilafına hareketimizden, acenteliğinize rücu edilecek her türlü sorumluluğu peşinen kabul ettiğimizi taahhüt ederiz. Saygılarımızla,';
 }
 applyCustomerDocumentProfile(rf,d,m,c);rf.footer=rf.footer.map(([k,v])=>[k,String(v??'')]);sec.title='';m.referenceForm=rf;
 if(!rf.artwork.logo)m.logo=null;if(!rf.artwork.gmp)m.rightLogo=null;if(!rf.artwork.stamp)m.stamp=null;
 return m;
}

function referenceWidths(m){return ({pi:[8,36,11,8,16,22],ci:[8,36,11,8,16,22],pl:[8,34,13,11,15,19],order:[7,21,12,15,12,13,10,15],delivery:[6,27,11,7,13,15,11,11,15],instruction:[6,17,13,9,26,10,11,13]})[m.kind]||[]}


const commercialPrintCSS='@media print{.bk-commercial-page{margin:0!important;break-after:page;page-break-after:always}.bk-commercial-page:last-child{break-after:auto;page-break-after:auto}}.bk-commercial-page{box-sizing:border-box;width:192mm;height:278mm;max-width:192mm;display:flex;flex-direction:column;position:relative;margin:0 auto 12mm;padding:0 3mm 0;background:white;color:#18324b;font:9pt/1.24 Arial,sans-serif;overflow:hidden;break-inside:avoid}.bk-commercial-head{flex:0 0 auto;min-height:38mm;position:relative;padding-top:17mm}.bk-commercial-head .bk-brand-lockup{position:absolute;left:0;top:2mm;width:81mm;height:16mm;object-fit:contain;object-position:left center}.bk-commercial-head .bk-brand-gmp{position:absolute;right:0;top:1mm;width:17mm;height:17mm;object-fit:contain}.bk-commercial-head h1{color:#214b73;font:700 20pt Arial;text-align:center;margin:5mm 0 2mm}.bk-commercial-ref{font-size:8pt;text-align:right;color:#4d6c80;border-bottom:1px solid #214b73;padding:1mm 0 2mm}.bk-commercial-page .bk-commercial-main{flex:1 1 0;min-height:0;overflow:hidden;display:block;padding-bottom:2px}.bk-commercial-page .rf-top{margin:2mm 0 3mm;gap:4%;grid-template-columns:minmax(0,60%) minmax(0,36%)}.bk-commercial-page .rf-consignee{border:0;padding:0;color:#18324b;min-height:0;font-size:9pt}.bk-commercial-page .rf-right-row{background:#e8f3f8;border:0;min-height:5mm;padding:1.4mm;color:#18324b}.bk-commercial-page .rf-no{margin-top:0}.bk-commercial-page .rf-table{border:0}.bk-commercial-page .rf-table th{background:#214b73;color:white;border:0;font-size:8pt;padding:1.8mm .9mm}.bk-commercial-page .rf-table td{border:0;border-bottom:1px solid #c5dce8;font-size:9pt;padding:1.4mm .9mm;line-height:1.18;color:#18324b}.bk-commercial-page .rf-money{display:flex;gap:1mm;align-items:baseline;justify-content:space-between;white-space:nowrap;line-height:1.2;font-variant-numeric:tabular-nums;overflow-wrap:normal}.bk-commercial-page .rf-currency{flex:0 0 auto;white-space:nowrap;font-size:8pt;text-align:left;overflow-wrap:normal}.bk-commercial-page .rf-amount{flex:1 0 auto;white-space:nowrap;text-align:right;overflow-wrap:normal;font-size:8.5pt}.bk-commercial-page .rf-long-amount{font-size:7pt}.bk-commercial-page .rf-grand .rf-amount{font-size:9pt;font-weight:700}.bk-commercial-page .rf-grand .rf-long-amount{font-size:7.5pt}.bk-commercial-page .rf-hs{font-size:8pt;color:#4d6c80}.bk-commercial-page .rf-total td{background:#e8f3f8;font-weight:bold;padding:2mm .9mm}.bk-commercial-page .rf-bank{border:0;border-top:1px solid #c5dce8;font:9pt/1.3 Arial;padding:2mm 0;margin:2mm 0}.bk-commercial-page .rf-footer{border-top:1px solid #c5dce8;display:flex;align-items:flex-end;font:8pt/1.35 Arial;padding-top:2mm;margin-top:2mm}.bk-commercial-page .rf-footer-lines{flex:1;min-width:0}.bk-commercial-page .rf-signature-wrap{width:52mm;flex:0 0 52mm;align-self:flex-end}.bk-commercial-page .rf-stamp{width:52mm;height:22mm;object-fit:contain}.bk-commercial-page .rf-preview-only{color:#a00}.bk-commercial-page .bk-commercial-foot{flex:0 0 27mm;min-height:27mm;max-height:27mm;margin-top:3mm;overflow:hidden;font-size:7pt;text-align:center;color:#214b73}.bk-commercial-page .bk-commercial-cert{height:13mm;display:flex;gap:1mm;justify-content:flex-end;align-items:center}.bk-commercial-page .bk-commercial-cert img{width:12mm;height:12mm;object-fit:contain}.bk-commercial-page .bk-commercial-contact{border-bottom:1px solid #214b73;line-height:1.35;padding:1mm 0}.bk-commercial-page .bk-commercial-footer-empty{visibility:hidden}.bk-commercial-page .draft{color:#a00}.bk-commercial-page .rf-pi-tail{break-inside:avoid}.bk-commercial-page .rf-pi-totals{margin-top:0!important}';
function planCommercialPages(rows,fit){
 const pages=[];let current=[],first=true;
 function push(){if(!fit(current,first,false))throw Error('Document header or row content is too long for a safe A4 page.');pages.push({rows:current,first,tail:false});current=[];first=false}
 for(const row of rows){
  if(fit([...current,row],first,false)){current.push(row);continue}
  if(current.length){push();if(!fit([row],first,false))throw Error('A product row is too long to fit safely on an A4 page.');current.push(row)}
  else if(first){push();if(!fit([row],first,false))throw Error('A product row is too long to fit safely on an A4 page.');current.push(row)}
  else throw Error('A product row is too long to fit safely on an A4 page.');
 }
 if(fit(current,first,true)){pages.push({rows:current,first,tail:true});return pages}
 if(current.length&&fit([current.at(-1)],false,true)){const end=current.pop();push();pages.push({rows:[end],first:false,tail:true});return pages}
 if(current.length||first)push();
 if(!fit([],false,true))throw Error('The totals, terms or signature block is too long for a safe A4 page. Shorten the terms before exporting.');
 pages.push({rows:[],first:false,tail:true});return pages
}
function commercialPageArticles(m,parts){
 const tr=m.language==='tr',digital=m.printBrandDigital===true,gmp=assetURI(m.rightLogo),path='assets/print-brand/';
 const logo=digital?'<img class="bk-brand-lockup" src="'+path+'birsen-lockup.png" alt="Birsen Kimya">':'';
 const gmpHeader=gmp?'<img class="bk-brand-gmp" src="'+esc(gmp)+'" alt="GMP+">':'';
 const certificates=digital?'<div class="bk-commercial-cert">'+['45001','22000','9001'].map(n=>'<img src="'+path+'iso-'+n+'.png" alt="ISO '+n+' Management System Standards">').join('')+(gmp?'<img src="'+esc(gmp)+'" alt="GMP+">':'')+'</div><div class="bk-commercial-contact">Fatih Mahallesi, Ali Kuşçu Caddesi No:4, Kahramankazan, Ankara, TURKEY<br>Tel: +90 312 284 97 92 · Fax: +90 312 284 97 93 · www.birsenkimya.com · info@birsenkimya.com</div>':'<div class="bk-commercial-footer-empty">Reserved letterhead footer</div>';
 const table=rows=>'<table class="rf-table rf-products">'+parts.columns+parts.heads+'<tbody>'+rows.join('')+'</tbody></table>';
 const final=parts.totals?'<section class="rf-pi-tail"><table class="rf-table rf-pi-totals">'+parts.columns+'<tbody>'+parts.totals+'</tbody></table>'+parts.bank+parts.undertaking+parts.footer+'</section>':'';
 const render=(rows,first,tail,index=1,count=1)=>'<article class="normal ref-form bk-commercial-page rf-'+esc(m.kind)+'"><div class="bk-commercial-head">'+logo+gmpHeader+'<h1>'+esc(m.title)+'</h1><div class="bk-commercial-ref">'+esc(m.number||'—')+' · '+esc(m.date||'')+' · '+(tr?'Sayfa ':'Page ')+index+' / '+count+(m.draft?(tr?' · TASLAK — göndermeden önce doğrulayın':' · DRAFT — verify before issuing'):'')+'</div></div><div class="bk-commercial-main">'+(first?parts.customer:'')+(rows.length?table(rows):'')+(tail?final:'')+'</div><div class="bk-commercial-foot">'+certificates+'</div></article>';
 // An isolated, real browser layout probe; dimensions and typefaces match print.
 const host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0;width:192mm;visibility:hidden;pointer-events:none;contain:layout style;z-index:-1';
 const shadow=host.attachShadow({mode:'closed'}),style=document.createElement('style'),probe=document.createElement('div');
 style.textContent='*{box-sizing:border-box}'+referenceFormCSS+commercialPrintCSS;shadow.append(style,probe);document.body.append(host);
 try{const fit=(rows,first,tail)=>{probe.innerHTML=render(rows,first,tail,1,1);const page=probe.querySelector('.bk-commercial-page'),main=probe.querySelector('.bk-commercial-main');return page.clientHeight>0&&main.clientHeight>0&&main.scrollHeight<=main.clientHeight&&(!main.lastElementChild||main.lastElementChild.getBoundingClientRect().bottom<=main.getBoundingClientRect().bottom-1)};
  const plans=planCommercialPages(parts.rows,fit);return plans.map((p,i)=>render(p.rows,p.first,p.tail,i+1,plans.length)).join('');
 }finally{host.remove()}
}

function referenceArticle(m){
 const r=m.referenceForm,k=m.kind,invoice=['pi','ci'].includes(k),tr=m.language==='tr',sec=m.sections[0],widths=referenceWidths(m),w=widths.reduce((a,b)=>a+b,0),sourceDate=r.right||[];
 const image=(a,cls,alt)=>assetURI(a)?`<img class="${cls}" src="${esc(assetURI(a))}" alt="${alt}">`:'<span></span>';
 const logos=()=>`<div class="rf-logos">${image(m.logo,'rf-logo','Company logo')}${image(m.rightLogo,'rf-gmp','GMP+')}</div>`;
 const pair=([a,b])=>`<div class="rf-pair">${a?`<b>${esc(a)}: </b>`:''}${esc(b??'')}</div>`;
 const right=()=>`<div class="rf-right">${sourceDate.map((p,i)=>`<div class="rf-right-row${i===sourceDate.length-1?' rf-no':''}">${pair(p)}</div>`).join('')}</div>`;
 const parties=()=>`<div class="rf-parties">${(r.parties||[]).map(p=>`<div class="rf-party"><b class="rf-party-title">${esc(p.title)}</b>${p.lines.map(pair).join('')}</div>`).join('')}</div>`;
 const header=k==='instruction'?`<div class="rf-instruction-top">${r.top.map(pair).join('')}</div>${parties()}<div class="rf-route">${r.route.map(pair).join('')}</div>`:k==='order'?`<div class="rf-order-head"><div>${image(m.logo,'rf-logo','Company logo')}<h1>${esc(m.title)}</h1></div>${right()}</div><div class="rf-order-company">${esc(r.company)}</div><div class="rf-order-country">${esc(r.country)}</div>`:k==='delivery'?`<div class="rf-letterhead"></div><div class="rf-consignee rf-delivery-firm">${esc(r.customer)}</div>`:`${logos()}<div class="rf-top"><div class="rf-consignee">${esc(r.customer)}</div>${right()}</div><h1>${esc(m.title)}</h1>`;
 const money=(v,isPrice=false)=>{if(v==null||v==='')return '';const amount=esc(new Intl.NumberFormat(tr?'tr-TR':'en-US',{minimumFractionDigits:2,maximumFractionDigits:isPrice?10:2}).format(Number(v)));return m.printBrandCommercial?'<span class="rf-currency">'+esc(r.currency)+'</span><span class="rf-amount'+(amount.length>12?' rf-long-amount':'')+'">'+amount+'</span>':esc(r.currency)+'<span>'+amount+'</span>'};
 const desc=x=>{const lines=String(x??'').split('\n');return lines.map((line,j)=>`<span class="${j>0&&/^HS CODE:/i.test(line)?'rf-hs':''}">${esc(line)}</span>`).join('<br>')};
 const cell=(x,j,total=false)=>{
  const v=val(x),color=outputLabelColors[x?.labelColor],img=assetURI(x?.asset),isMoney=(invoice||k==='delivery')&&(j===4||j===5)&&typeof v==='number',isDesc=(k==='instruction'?j===4:j===1);
  let inner=img?`<img class="rf-bag" src="${esc(img)}" alt="Bag">`:isMoney?`<div class="rf-money">${money(v,j===4)}</div>`:isDesc?desc(v):k==='pl'&&j===2&&typeof v==='number'?esc(v)+' KG':typeof v==='number'?esc(new Intl.NumberFormat(tr?'tr-TR':'en-US',{maximumFractionDigits:3,minimumFractionDigits:k==='pl'&&j>=4?2:0}).format(v)):esc(v??'');
  return `<td class="${isDesc?'rf-desc':''}${typeof v==='number'?' rf-number':''}"${color?` style="background:${color};print-color-adjust:exact;-webkit-print-color-adjust:exact"`:''}>${inner}</td>`;
 };
 const rowFragments=sec.rows.map(row=>typeof row[0]==='string'&&row[0].startsWith('Container no:')?`<tr class="rf-container"><td colspan="${sec.headers.length}">${esc(row[0])}</td></tr>`:`<tr>${row.map((x,j)=>cell(x,j)).join('')}</tr>`);
 const rows=rowFragments.join('');
 const totals=sec.totals.map((row,i)=>{
  if(invoice){const last=i===sec.totals.length-1;return last?`<tr class="rf-total rf-grand"><td colspan="3">${esc(r.packageSummary)}</td><td colspan="2">${esc(r.totalLabel)}</td><td><div class="rf-money">${money(val(row[5]))}</div></td></tr>`:`<tr class="rf-total"><td colspan="5">${esc(row[0])}</td><td><div class="rf-money">${money(val(row[5]))}</div></td></tr>`}
  if(k==='pl')return `<tr class="rf-total"><td colspan="3">${esc(row[0])}</td>${row.slice(3).map((x,j)=>cell(x,j+3,true)).join('')}</tr>`;
  if(k==='instruction')return `<tr class="rf-total"><td colspan="5">${esc(row[0])}</td>${row.slice(5).map((x,j)=>cell(x,j+5,true)).join('')}</tr>`;
  return `<tr class="rf-total">${row.map((x,j)=>cell(x,j,true)).join('')}</tr>`;
 }).join('');
 const columns='<colgroup>'+widths.map(v=>'<col style="width:'+((100*v/w).toFixed(4))+'%">').join('')+'</colgroup>';
 const heads='<thead><tr>'+sec.headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead>';
 const bank=r.bank.length?'<div class="rf-bank">'+r.bank.map(x=>'<div>'+esc(x)+'</div>').join('')+'</div>':'';
 const undertaking=r.undertaking?'<div class="rf-undertaking">'+esc(r.undertaking)+'</div>':'';
 const stampMarkup=r.artwork.stamp&&assetURI(m.stamp)?'<div class="rf-signature-wrap"><strong>'+esc(m.printBrandCommercial&&tr?'Kaşe ve İmza':'Stamp & Signature')+'</strong>'+(m.previewOnlyStamp?'<strong class="rf-preview-only">'+esc(tr?'SADECE ÖNİZLEME — GEÇERSİZ':'PREVIEW ONLY — NOT VALID')+'</strong>':'')+'<img class="rf-stamp" src="'+esc(assetURI(m.stamp))+'" alt="'+esc(m.printBrandCommercial&&tr?'Kaşe ve İmza':'Stamp & Signature')+'"></div>':m.printBrandCommercial&&r.artwork.stamp?'<div class="rf-signature-wrap rf-unsigned"><div style="height:22mm"></div><strong style="border-top:1px solid #214b73;padding-top:1mm">'+esc(m.printBrandCommercial&&tr?'Kaşe ve İmza':'Stamp & Signature')+'</strong></div>':'';
 const footer=r.footer.length?'<div class="rf-footer"><div class="rf-footer-lines">'+r.footer.map(pair).join('')+'</div>'+stampMarkup+'</div>':'';
 const draft=m.draft?'<div class="draft">'+(tr?'TASLAK':'DRAFT')+' — verify before issuing</div>':'';
 if(m.printBrandCommercial&&['pi','ci','pl'].includes(k)){
  let commercialColumns=columns,commercialHeads=heads,commercialRows=tr&&k==='pl'?rowFragments.map(x=>x.replace('Container no:','Konteyner no:')):rowFragments,commercialTotals=totals;
  if(invoice){
   commercialColumns='<colgroup>'+[5,28,15,14,7,15,16].map(n=>'<col style="width:'+n+'%">').join('')+'</colgroup>';
   commercialHeads='<thead><tr>'+(tr?['NO','MALIN TANIMI','GTİP','MİKTAR','BİRİM','BİRİM FİYAT ('+r.currency+')','TUTAR ('+r.currency+')']:['NO','DESCRIPTION OF GOODS','HS CODE','QUANTITY','UNIT','UNIT PRICE ('+r.currency+')','AMOUNT ('+r.currency+')']).map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead>';
   commercialRows=sec.rows.map(row=>{const lines=String(val(row[1])??'').split('\n'),hs=lines.filter(l=>/^HS CODE:/i.test(l)).map(l=>l.replace(/^HS CODE:\s*/i,'')).join(' / '),description=lines.filter(l=>!/^HS CODE:/i.test(l)).join('\n');return '<tr>'+cell(row[0],0)+cell(description,1)+'<td class="rf-number">'+esc(hs)+'</td>'+row.slice(2).map((x,j)=>cell(x,j+2)).join('')+'</tr>'});
   commercialTotals=totals.replace(/<td><div class="rf-money">/g,'<td colspan="2"><div class="rf-money">');
  }
  return commercialPageArticles(m,{columns:commercialColumns,heads:commercialHeads,rows:commercialRows,totals:commercialTotals,bank,undertaking,footer,customer:'<div class="rf-top"><div class="rf-consignee">'+esc(r.customer)+'</div>'+right()+'</div>'});
 }
 if(k==='pi')return '<article class="normal ref-form rf-pi">'+header+draft+'<table class="rf-table rf-products">'+columns+heads+'<tbody>'+rows+'</tbody></table><section class="rf-pi-tail"><table class="rf-table rf-pi-totals">'+columns+'<tbody>'+totals+'</tbody></table>'+bank+undertaking+footer+'</section></article>';
 return '<article class="normal ref-form rf-'+esc(k)+'">'+header+draft+'<table class="rf-table">'+columns+heads+'<tbody>'+rows+totals+'</tbody></table>'+bank+undertaking+footer+'</article>';
}


async function prepareCommercialXlsxModels(models){
 if(!models.some(m=>m.printBrandCommercial&&m.printBrandDigital))return models;
 const owner=session?.user?.id,doc=docDraft,snapshot=JSON.stringify(docDraft);if(!owner||!doc||!isSales())throw Error('Your export session is no longer available.');
 const files=[['logo','birsen-lockup.png',467,93],['iso45001','iso-45001.png',720,720],['iso22000','iso-22000.png',720,720],['iso9001','iso-9001.png',720,720]],assets={};
 for(const [key,name,width,height] of files){const url=new URL('assets/print-brand/'+name,location.href);if(url.origin!==location.origin)throw Error('Artwork source must be same-origin.');const response=await fetch(url.href,{credentials:'same-origin',cache:'force-cache'});if(!response.ok)throw Error('Approved digital artwork could not be loaded.');const a=new Uint8Array(await response.arrayBuffer());if(a.length<25||a.length>500000||a[0]!==137||a[1]!==80||a[2]!==78||a[3]!==71||a[4]!==13||a[5]!==10||a[6]!==26||a[7]!==10)throw Error('Approved artwork was not a valid PNG.');let binary='';for(let i=0;i<a.length;i+=8192)binary+=String.fromCharCode(...a.subarray(i,i+8192));assets[key]={mime:'image/png',data:btoa(binary),width,height};if(!assetValid(assets[key]))throw Error('Approved artwork exceeds supported limits.');}
 if(session?.user?.id!==owner||docDraft!==doc||!isSales()||JSON.stringify(docDraft)!==snapshot)throw Error('The document or session changed. Reopen the export.');
 return models.map(m=>m.printBrandCommercial&&m.printBrandDigital?{...m,commercialXlsxAssets:assets}:m);
}
function commercialExcelPlan(rowHeights,headerFirst,headerNext,tailHeight,footerHeight,pageHeight=750){
 const fit=(rs,first,tail)=>(first?headerFirst:headerNext)+rs.reduce((a,r)=>a+r.h,0)+(tail?tailHeight:0)+footerHeight<=pageHeight;
 return planCommercialPages(rowHeights.map((h,i)=>({h,i})),fit);
}
function makeCommercialDocSheet(m,pictures,printMeta){
 const rf=m.referenceForm,sec=m.sections[0],tr=m.language==='tr',invoice=['pi','ci'].includes(m.kind),widths=invoice?[5,27,15,13,7,15,16]:[6,32,14,12,16,18],width=widths.length,lastIndex=width-1,maxcol=colName(lastIndex),rows=[],merges=[],breaks=[],dataRows=[],totalsRows=[],PAGE=750,digital=m.printBrandDigital===true,assets=m.commercialXlsxAssets;
 if(digital&&(!assets||!assetValid(assets.logo)||!['iso45001','iso22000','iso9001'].every(k=>assetValid(assets[k]))))throw Error('Approved print artwork is unavailable. Retry the Excel export.');
 const S=referenceSheetStyles,base=S.base,style=name=>base+S.ids[name],currencyIndex=Math.max(0,currencies.indexOf(rf.currency)),priceStyle=base+S.ids.money+currencyIndex*3,amountStyle=priceStyle+1;
 const ST={...brandedXlsxStyles.ids,price:brandedXlsxStyles.ids['price'+currencyIndex],amount:brandedXlsxStyles.ids['amount'+currencyIndex],totalAmount:brandedXlsxStyles.ids['totalAmount'+currencyIndex]};
 const px=j=>widths.slice(0,j).reduce((n,w)=>n+Math.floor(w*7+5),0),totalPx=px(width);
 const pair=([a,b])=>(a?a+': ':'')+String(b??''),height=(v,chars,min=16)=>Math.max(min,String(val(v)??'').split('\n').reduce((n,l)=>n+Math.max(1,Math.ceil(l.length/Math.max(5,chars))),0)*11+4);
 function row(values=[],sty=ST.plain,h=16,ctx={}){if(h>409)throw Error('A spreadsheet row is too tall for Excel. Shorten the text.');const a=Array(width).fill('');values.forEach((v,j)=>{if(j<width)a[j]=v});rows.push({values:a,sty:Array.isArray(sty)?sty:Array(width).fill(sty),height:h,ctx});return rows.length}
 function merge(r,c1,c2){if(c1!==c2)merges.push(colName(c1)+r+':'+colName(c2)+r)}
 function span(v,sty=ST.plain,h=16,c1=0,c2=lastIndex){const a=[];a[c1]=v;const r=row(a,sty,h);merge(r,c1,c2);return r}
 function picture(asset,r,x,maxW,maxH){if(!assetValid(asset))return;const fit=fittedPicture(asset,maxW,maxH);let j=0,off=x;while(j<lastIndex&&off>=px(j+1)-px(j)){off-=px(j+1)-px(j);j++}pictures.push({row:r-1,col:j,colOff:off,asset,...fit})}
 const heads=invoice?(tr?['NO','MALIN TANIMI','GTİP','MİKTAR','BİRİM','BİRİM FİYAT ('+rf.currency+')','TUTAR ('+rf.currency+')']:['NO','DESCRIPTION OF GOODS','HS CODE','QUANTITY','UNIT','UNIT PRICE ('+rf.currency+')','AMOUNT ('+rf.currency+')']):sec.headers;
 const converted=sec.rows.map(v=>{if(!invoice)return v;const lines=String(val(v[1])??'').split('\n'),hs=lines.filter(x=>/^HS CODE:/i.test(x)).map(x=>x.replace(/^HS CODE:\s*/i,'')).join(' / ');return [v[0],lines.filter(x=>!/^HS CODE:/i.test(x)).join('\n'),hs,...v.slice(2)]});
 const rowHeights=converted.map(v=>Math.max(17,...v.map((x,j)=>height(x,widths[j]-2,17))));
 const customerHeight=Math.max(48,height(rf.customer,55,48),height(rf.right.map(pair).join('\n'),35,48)),headFirst=42+24+16+customerHeight+20,headNext=42+24+16+20;
 const bankHeight=rf.bank.length?16+Math.max(38,height(rf.bank.join('\n'),90)):0,undertakeHeight=rf.undertaking?height(rf.undertaking,95)+3:0,termRows=rf.footer.map(p=>height(pair(p),76,15)),termsHeight=termRows.reduce((n,h)=>n+h,0),signHeight=rf.artwork.stamp?80:0;
 const totalsHeight=sec.totals.length*23,tailHeight=totalsHeight+bankHeight+undertakeHeight+(rf.footer.length?16+Math.max(termsHeight,signHeight):0);
 const footHeight=72,plans=commercialExcelPlan(rowHeights,headFirst,headNext,tailHeight,footHeight,PAGE);
 for(let page=0;page<plans.length;page++){
  const p=plans[page],startRow=rows.length,startIndex=rows.length+1;
  let r=span('',ST.plain,42);if(digital)picture(assets.logo,r,4,245,53);if(assetValid(m.rightLogo))picture(m.rightLogo,r,totalPx-65,62,53);
  span(m.title,ST.title,24);span((m.number||'')+' · '+(m.date||'')+' · '+(tr?'Sayfa ':'Page ')+(page+1)+' / '+plans.length+(m.draft?(tr?' · TASLAK — göndermeden önce doğrulayın':' · DRAFT — verify before issuing'):''),m.draft?ST.draft:ST.plain,16);
  if(p.first){const v=[];v[0]=rf.customer;const split=invoice?4:3;v[split]=rf.right.map(pair).join('\n');r=row(v,ST.plain,customerHeight);merge(r,0,split-1);merge(r,split,lastIndex)}
  row(heads,ST.header,20);
  if(!printMeta.headerRow)printMeta.headerRow=null; // Each planned page has its own real header; do not duplicate via print titles.
  for(const pr of p.rows){const v=converted[pr.i];if(typeof v[0]==='string'&&v[0].startsWith('Container no:')){span(tr?v[0].replace('Container no:','Konteyner no:'):v[0],ST.header,pr.h);continue}
   const styles=v.map((x,j)=>invoice?(j===5?ST.price:j===6?ST.amount:j===1?ST.text:typeof val(x)==='number'?ST.number:ST.center):(j===1?ST.text:j===2&&typeof val(x)==='number'?(Number.isInteger(val(x))?ST.pack:ST.packFraction):j>=4?ST.weight:typeof val(x)==='number'?ST.number:ST.center));
   const rn=row(v,styles,pr.h,{row:rows.length+1});dataRows.push(rn);
  }
  if(p.tail){
   for(let i=0;i<sec.totals.length;i++){const v=sec.totals[i],grand=invoice&&i===sec.totals.length-1,values=Array(width).fill(''),sty=Array(width).fill(ST.total);let n=rows.length+1;
    if(invoice){values[0]=grand?rf.packageSummary:v[0];if(grand){values[3]=rf.totalLabel;merge(n,0,2);merge(n,3,4)}else merge(n,0,4);values[5]=v[5];merge(n,5,6);sty[5]=ST.totalAmount}
    else{v.forEach((x,j)=>values[j]=x);merge(n,0,2);for(let j=3;j<width;j++)sty[j]=ST.totalNum}
    totalsRows.push(row(values,sty,23,{row:n,total:true}));
   }
   if(rf.bank.length){span(tr?'BANKA BİLGİLERİ':'BANK DETAILS',ST.header,16);span(rf.bank.join('\n'),ST.plain,bankHeight-16)}
   if(rf.undertaking)span(rf.undertaking,ST.plain,undertakeHeight);
   if(rf.footer.length){span(invoice?(tr?'ŞARTLAR VE NOTLAR':'TERMS & REMARKS'):(tr?'SEVKİYAT BİLGİLERİ':'SHIPMENT DETAILS'),ST.header,16);const start=rows.length+1,split=width-2;for(let j=0;j<rf.footer.length;j++)span(pair(rf.footer[j]),ST.plain,termRows[j],0,split-1);let remaining=Math.max(0,signHeight-termsHeight);if(remaining)span('',ST.plain,remaining,0,split-1);
    // Label and drawing occupy reserved right-side cells; no official private bytes in source.
    if(rf.artwork.stamp){rows[start-1].values[split]=tr?'Kaşe ve İmza':'Stamp & Signature';merge(start,split,lastIndex);if(!m.draft&&assetValid(m.stamp))picture(m.stamp,start+1,px(split)+4,totalPx-px(split)-8,80)}
   }
  }
  const used=rows.slice(startRow).reduce((n,r)=>n+r.height,0),blank=PAGE-footHeight-used;if(blank<0)throw Error('Excel A4 page exceeds its safe body height.');for(let rest=blank;rest>0;){const h=Math.min(rest,400);span('',ST.plain,h);rest-=h}
  const fr=span('',ST.plain,42);
  if(digital){const badge=40,gap=4,imgs=[assets.iso45001,assets.iso22000,assets.iso9001,m.rightLogo],x=totalPx-(badge+gap)*imgs.length;imgs.forEach((a,i)=>{if(assetValid(a))picture(a,fr,x+i*(badge+gap),badge,badge)});
   span('Fatih Mahallesi, Ali Kuşçu Caddesi No:4, Kahramankazan, Ankara, TURKEY',ST.footer,15);span('Tel: +90 312 284 97 92 · Fax: +90 312 284 97 93 · www.birsenkimya.com · info@birsenkimya.com',ST.footer,15);
  }else span('',ST.plain,30);
  if(page<plans.length-1)breaks.push(rows.length);
 }
 const first=dataRows[0]||1,last=dataRows.at(-1)||0,totalStart=totalsRows[0]||last+1;
 for(const n of [...dataRows,...totalsRows])rows[n-1].ctx={...rows[n-1].ctx,first,last,totalStart,row:n};
 // Model formula closures use C=quantity/E=price/F=amount; the new HS column shifts the cells.
 // Total values reside in the leftmost of the two merged amount cells, F. Per-line amounts reside G.
 function adjustFormula(f,ctx){if(!invoice)return f;return f.replace(/([$]?)([C-F])([$]?)(\d+)/g,(all,a,col,b,n)=>{if(ctx.total&&col==='F'&&Number(n)>=totalStart)return a+'F'+b+n;return a+({C:'D',D:'E',E:'F',F:'G'}[col])+b+n})}
 const data=rows.map((r,i)=>'<row r="'+(i+1)+'" ht="'+r.height+'" customHeight="1">'+r.values.map((v,j)=>{const z=val(v),attr='r="'+colName(j)+(i+1)+'" s="'+(r.sty[j]??ST.plain)+'"';if(v&&typeof v==='object'&&typeof v.f==='function'&&typeof z==='number'&&Number.isFinite(z)&&r.ctx.last>=r.ctx.first)return '<c '+attr+'><f>'+xml(adjustFormula(v.f(r.ctx),r.ctx))+'</f><v>'+z+'</v></c>';if(z==null||z==='')return '<c '+attr+'/>';if(typeof z==='number'&&Number.isFinite(z))return '<c '+attr+'><v>'+z+'</v></c>';return '<c '+attr+' t="inlineStr"><is><t xml:space="preserve">'+xml(String(z))+'</t></is></c>'}).join('')+'</row>').join('');
 const col=widths.map((v,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+v+'" customWidth="1"/>').join('');
 return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="'+X+'"><sheetPr><pageSetUpPr fitToPage="0"/></sheetPr><dimension ref="A1:'+maxcol+rows.length+'"/><sheetViews><sheetView workbookViewId="0" showGridLines="0" zoomScale="100"/></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>'+col+'</cols><sheetData>'+data+'</sheetData>'+(merges.length?'<mergeCells count="'+merges.length+'">'+merges.map(v=>'<mergeCell ref="'+v+'"/>').join('')+'</mergeCells>':'')+'<printOptions horizontalCentered="1"/><pageMargins left="0.32" right="0.32" top="0.32" bottom="0.32" header="0" footer="0"/><pageSetup paperSize="9" orientation="portrait" scale="100" fitToWidth="0" fitToHeight="0"/>'+(breaks.length?'<rowBreaks count="'+breaks.length+'" manualBreakCount="'+breaks.length+'">'+breaks.map(v=>'<brk id="'+v+'" min="0" max="16383" man="1"/>').join('')+'</rowBreaks>':'')+(pictures.length?'<drawing xmlns:r="'+R+'" r:id="rId1"/>':'')+'</worksheet>';
}

function makeReferenceDocSheet(m,pictures,printMeta){
 if(m.printBrandCommercial&&['pi','ci','pl'].includes(m.kind))return makeCommercialDocSheet(m,pictures,printMeta);
 const rf=m.referenceForm,k=m.kind,invoice=['pi','ci'].includes(k),sec=m.sections[0],widths=referenceWidths(m),width=widths.length,maxcol=colName(width-1),rows=[],merges=[];
 const S=referenceSheetStyles,base=S.base,style=(name)=>base+S.ids[name],currencyIndex=Math.max(0,currencies.indexOf(rf.currency)),priceStyle=base+S.ids.money+currencyIndex*3,amountStyle=priceStyle+1,totalStyle=priceStyle+2;
 function row(vals=[],sty=style('plain'),height=18,ctx={}){const a=Array(width).fill('');vals.forEach((v,j)=>{if(j<width)a[j]=v});rows.push({values:a,sty:Array.isArray(sty)?sty:Array(width).fill(sty),height,ctx});return rows.length}
 function merge(r1,c1,r2,c2){if(r1!==r2||c1!==c2)merges.push(`${colName(c1)}${r1}:${colName(c2)}${r2}`)}
 function span(text,sty=style('plain'),height=18,c1=0,c2=width-1){let a=[];a[c1]=text;const n=row(a,sty,height);merge(n,c1,n,c2);return n}
 const pix=j=>widths.slice(0,j).reduce((v,c)=>v+Math.floor(c*7+5),0);
 function art(asset,r,c,maxW,maxH,right=false,end=width){if(!assetValid(asset))return;const fit=fittedPicture(asset,maxW,maxH),offset=right?Math.max(0,pix(end)-pix(c)-fit.displayWidth-5):4;let j=c,off=offset;while(j<end-1&&off>=pix(j+1)-pix(j)){off-=pix(j+1)-pix(j);j++}pictures.push({row:r-1,col:j,colOff:off,asset,...fit})}
 const textHeight=(s,chars,min=16)=>Math.max(min,Math.min(350,String(s??'').split('\n').reduce((a,l)=>a+Math.max(1,Math.ceil(l.length/Math.max(chars,5))),0)*12+5));
 const pair=([a,b])=>(a?a+': ':'')+String(b??'');
 if(k==='instruction'){
  for(const p of rf.top)span(pair(p),style('box'),18);
  for(let z=0;z<rf.parties.length;z+=2){const group=rf.parties.slice(z,z+2),split=4,range=group.length===1?width:split,header=[];header[0]=group[0].title;if(group[1])header[split]=group[1].title;const r=row(header,style('header'),22);merge(r,0,r,range-1);if(group[1])merge(r,split,r,width-1);
   const left=group[0].lines.map(pair).join('\n'),right=group[1]?.lines.map(pair).join('\n')||'',v=[];v[0]=left;if(group[1])v[split]=right;const h=Math.max(textHeight(left,Math.round(widths.slice(0,range).reduce((a,b)=>a+b,0)),20),textHeight(right,Math.round(widths.slice(split).reduce((a,b)=>a+b,0)),20));const rn=row(v,style('box'),h);merge(rn,0,rn,range-1);if(group[1])merge(rn,split,rn,width-1);
  }
  for(let z=0;z<rf.route.length;z+=2){const v=[];v[0]=pair(rf.route[z]);v[4]=rf.route[z+1]?pair(rf.route[z+1]):'';const n=row(v,style('box'),Math.max(textHeight(v[0],49),textHeight(v[4],49)));merge(n,0,n,3);merge(n,4,n,7)}
 }else if(k==='order'){
  const v=[];v[2]=m.title;v[6]=pair(rf.right[0]);let rn=row(v,style('header'),28);merge(rn,0,rn,1);merge(rn,2,rn,5);merge(rn,6,rn,7);art(m.logo,rn,0,Math.min(155,pix(2)-8),32);
  const v2=[];v2[0]=rf.company;v2[6]=pair(rf.right[1]);rn=row(v2,style('box'),18);merge(rn,0,rn,5);merge(rn,6,rn,7);span(rf.country,style('box'),18);
 }else if(k==='delivery'){
  span('',style('plain'),58);const rn=row([rf.customer],style('plain'),textHeight(rf.customer,58,62));merge(rn,0,rn,5);row([],style('plain'),12);
 }else{
  const logoRow=span('',style('plain'),k==='pl'?40:56);art(m.logo,logoRow,0,Math.min(pix(3)-16,245),k==='pl'?47:65);art(m.rightLogo,logoRow,width-1,85,k==='pl'?47:65,true,width);
  const right=rf.right,rightStart=4,parts=right.length+(right.length===2?2:1),totalHeight=Math.max(k==='pl'?67:84,textHeight(rf.customer,Math.floor(widths.slice(0,3).reduce((a,b)=>a+b,0)),60)),start=rows.length+1;
  const top=right.slice(0,-1),gapCount=parts-right.length;
  for(let z=0;z<parts;z++){const v=[],styles=Array(width).fill(style('plain'));for(let j=0;j<3;j++)styles[j]=style('box');if(z===0)v[0]=rf.customer;
   let p=z<top.length?top[z]:z===parts-1?right.at(-1):null;if(p){v[rightStart]=pair(p);for(let j=rightStart;j<width;j++)styles[j]=style('box')}
   const rn=row(v,styles,Math.max(16,Math.ceil(totalHeight/parts)));if(p)merge(rn,rightStart,rn,width-1)
  }merge(start,0,rows.length,2);span(m.title,style('title'),k==='pl'?22:30);row([],style('plain'),3);
 }
 if(m.draft)span('DRAFT / TASLAK — verify before issuing',style('draft'),16);
 const headerHeight=Math.max(22,...sec.headers.map((v,j)=>textHeight(v,widths[j]-1,22)));row(sec.headers,style('header'),headerHeight);printMeta.headerRow=rows.length;
 const first=rows.length+1;
 sec.rows.forEach((v,i)=>{
  const group=typeof v[0]==='string'&&v[0].startsWith('Container no:');
  if(group){span(v[0],style('header'),k==='pl'?13:16);return}
  const ss=v.map((x,j)=>{const z=val(x),color=Object.keys(outputLabelColors).indexOf(x?.labelColor);if(color>=0)return 16+color;
   if((invoice||k==='delivery')&&j===4&&typeof z==='number')return priceStyle;if((invoice||k==='delivery')&&j===5&&typeof z==='number')return amountStyle;
   if(k==='pl'&&j===2&&typeof z==='number')return style(Number.isInteger(z)?'pack':'packFraction');
   if(typeof z==='number')return k==='pl'&&j>=4?style('weight'):style('number');
   return (k==='instruction'?j===4:j===1)||k==='order'&&j===3?style('text'):style('center')});
  const min=k==='order'?48:k==='pl'?22:26;
  const hh=Math.max(min,...v.map((x,j)=>x?.asset?0:textHeight(val(x),widths[j]-2,min)));
  const rn=row(v,ss,hh,{row:rows.length+1});v.forEach((x,j)=>{if(assetValid(x?.asset))art(x.asset,rn,j,Math.max(20,pix(j+1)-pix(j)-8),Math.min(58,hh*1.25))});
 });
 const last=rows.length,totalStart=last+1;for(let n=first-1;n<last;n++)rows[n].ctx={...rows[n].ctx,first,last,totalStart,row:n+1};
 sec.totals.forEach((v,i)=>{
  const grand=invoice&&i===sec.totals.length-1,values=[...v],styles=Array(width).fill(style('total')),rn=rows.length+1;
  for(let j=0;j<v.length;j++){if(typeof val(v[j])==='number')styles[j]=invoice&&j===5?grand?totalStyle:amountStyle:k==='delivery'&&j===5?amountStyle:k==='pl'&&j>=4?style('totalWeight'):style('totalNumber')}
  if(grand){values[0]=rf.packageSummary;values[3]=rf.totalLabel;merge(rn,0,rn,2);merge(rn,3,rn,4)}
  else if(invoice){merge(rn,0,rn,4)}else if(k==='pl'){merge(rn,0,rn,2)}else if(k==='instruction'){merge(rn,0,rn,4)}else if(k==='delivery'){merge(rn,0,rn,1)}
  row(values,styles,grand?Math.max(25,textHeight(rf.packageSummary,widths.slice(0,3).reduce((a,b)=>a+b,0),25)):20,{row:rn,first,last,totalStart});
 });
 if(rf.bank.length){row([],style('plain'),8);span(rf.bank.join('\n'),style('bank'),textHeight(rf.bank.join('\n'),100,58))}
 if(rf.undertaking){row([],style('plain'),5);span(rf.undertaking,style('box'),textHeight(rf.undertaking,widths.reduce((a,b)=>a+b,0),34))}
 if(rf.footer.length){row([],style('plain'),5);const withStamp=rf.artwork.stamp&&assetValid(m.stamp),footerEnd=withStamp?width-3:width-1,start=rows.length+1;
  for(const p of rf.footer){const v=[];v[0]=pair(p);const rn=row(v,style('plain'),textHeight(v[0],Math.max(32,widths.slice(0,footerEnd+1).reduce((a,b)=>a+b,0)),14));merge(rn,0,rn,footerEnd)}
  if(withStamp)art(m.stamp,start,width-2,Math.min(190,pix(width)-pix(width-2)-5),85,true,width);
 }
 const data=rows.map((r,i)=>`<row r="${i+1}" ht="${r.height}" customHeight="1">${r.values.map((v,j)=>{const z=val(v),attr=`r="${colName(j)}${i+1}" s="${r.sty[j]??style('plain')}"`;if(v&&typeof v==='object'&&typeof v.f==='function'&&typeof z==='number'&&Number.isFinite(z)&&r.ctx.last>=r.ctx.first){return `<c ${attr}><f>${xml(v.f(r.ctx))}</f><v>${z}</v></c>`}
  if(z===null||z===undefined||z==='')return `<c ${attr}/>`;if(typeof z==='number'&&Number.isFinite(z))return `<c ${attr}><v>${z}</v></c>`;
  const txt=String(z);if((invoice||k==='pl')&&j===1&&txt.includes('\nHS CODE:')){const split=txt.indexOf('\nHS CODE:');return `<c ${attr} t="inlineStr"><is><r><rPr><sz val="10"/><rFont val="Arial"/></rPr><t xml:space="preserve">${xml(txt.slice(0,split))}</t></r><r><rPr><sz val="9"/><rFont val="Arial"/></rPr><t xml:space="preserve">${xml(txt.slice(split))}</t></r></is></c>`}
  return `<c ${attr} t="inlineStr"><is><t xml:space="preserve">${xml(txt)}</t></is></c>`}).join('')}</row>`).join('');
 const col=widths.map((v,i)=>`<col min="${i+1}" max="${i+1}" width="${v}" customWidth="1"/>`).join('');
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${X}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${maxcol}${rows.length}"/><sheetViews><sheetView workbookViewId="0" showGridLines="0" zoomScale="85"/></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>${col}</cols><sheetData>${data}</sheetData>${merges.length?`<mergeCells count="${merges.length}">${merges.map(x=>`<mergeCell ref="${x}"/>`).join('')}</mergeCells>`:''}<printOptions horizontalCentered="1"/><pageMargins left="0.23" right="0.23" top="0.27" bottom="0.28" header="0.1" footer="0.1"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/>${k==='order'?'<headerFooter><oddFooter>&amp;RSayfa No: &amp;P/&amp;N</oddFooter></headerFooter>':''}${pictures.length?`<drawing xmlns:r="${R}" r:id="rId1"/>`:''}</worksheet>`;
}
const referenceFormCSS="\n.ref-form{color:#000;font:10pt/1.25 Arial,sans-serif}.ref-form h1{font:700 15pt/1.2 Arial,sans-serif;margin:5mm 0;text-align:center;color:#000}.ref-form .rf-logos{display:flex;align-items:center;justify-content:space-between;min-height:23mm;padding:1mm 6mm 3mm;gap:8mm}.ref-form .rf-logo{width:65mm;max-height:18mm;object-fit:contain;object-position:left center}.ref-form .rf-gmp{width:24mm;height:18mm;object-fit:contain}.ref-form .rf-top{display:grid;grid-template-columns:minmax(0,54%) minmax(0,39%);justify-content:space-between;gap:7%;align-items:stretch;margin:1mm 0 2mm}.ref-form .rf-consignee{border:1.5px solid #111;white-space:pre-wrap;overflow-wrap:anywhere;padding:2.5mm 2mm;font-size:9.5pt;line-height:1.35;min-height:30mm}.ref-form .rf-right{display:flex;flex-direction:column;min-width:0;gap:0}.ref-form .rf-right-row{border:1.5px solid #111;min-height:6mm;padding:1mm 1.5mm;font-size:9pt;overflow-wrap:anywhere}.ref-form .rf-right-row+.rf-right-row:not(.rf-no){border-top:0}.ref-form .rf-no{margin-top:auto}.ref-form .rf-pair{white-space:pre-wrap;overflow-wrap:anywhere}.ref-form .rf-table{width:100%;margin:0;border-collapse:collapse;table-layout:fixed;border:1.5px solid #111}.ref-form .rf-table th,.ref-form .rf-table td{border:1px solid #222;white-space:normal;overflow-wrap:anywhere;background:#fff;color:#000;text-align:center;vertical-align:middle;padding:1.1mm 1.1mm;font-size:9.5pt;line-height:1.19}.ref-form .rf-table th{font-weight:700;padding:2.5mm 1mm;print-color-adjust:exact}.ref-form .rf-table .rf-desc{text-align:left}.ref-form .rf-table .rf-hs{font-size:9pt;line-height:1.05}.ref-form .rf-money{display:flex;justify-content:space-between;gap:1mm;font-variant-numeric:tabular-nums;align-items:center;text-align:left;white-space:normal}.ref-form .rf-money span{text-align:right;min-width:0;overflow-wrap:anywhere}.ref-form .rf-total td{font-weight:700;padding:1.5mm 1mm}.ref-form .rf-grand td:first-child{font-size:9pt}.ref-form .rf-grand td:last-child{font-size:12pt}.ref-form .rf-bank{margin:4mm 0 3mm;border:1.5px solid #111;font-size:11pt;font-weight:700;line-height:1.35;padding:2mm 2mm;white-space:pre-wrap;overflow-wrap:anywhere;break-inside:avoid}.ref-form .rf-footer{display:flex;align-items:flex-end;justify-content:space-between;gap:3mm;margin-top:3mm;break-inside:avoid;font-size:9pt;line-height:1.32}.ref-form .rf-footer-lines{min-width:0;flex:1}.ref-form .rf-stamp{width:50mm;height:22mm;object-fit:contain;object-position:right bottom;flex:0 0 50mm}.ref-form .rf-container td{font-weight:700;font-size:9pt;padding:.7mm 1mm}.rf-pl .rf-logos{min-height:17mm;padding:0 4mm 1mm}.rf-pl .rf-logo{max-height:14mm}.rf-pl .rf-gmp{height:14mm}.rf-pl .rf-consignee{min-height:24mm;font-size:9pt;padding:1mm 1.5mm}.rf-pl .rf-right-row{min-height:4.5mm;padding:.65mm 1mm}.rf-pl h1{margin:2mm 0 2.5mm}.rf-pl .rf-table th{padding:1.5mm 1mm}.rf-pl .rf-table td{padding:.65mm .85mm;font-size:9pt;line-height:1.12}.rf-pl .rf-table .rf-hs{font-size:8pt}.rf-pl .rf-container td{padding:.5mm .8mm;font-size:8.5pt}.rf-pl .rf-footer{margin-top:1.5mm;font-size:8.5pt;line-height:1.18}.ref-form .rf-order-head{display:grid;grid-template-columns:minmax(0,72%) minmax(0,28%);border:1px solid #111;gap:0}.ref-form .rf-order-head>div:first-child{display:flex;align-items:center;gap:2mm;justify-content:center;min-width:0;padding:1mm}.ref-form .rf-order-head .rf-logo{width:38mm;max-height:12mm}.ref-form .rf-order-head h1{font-size:13pt;margin:1mm 0;flex:1}.ref-form .rf-order-head .rf-right-row{border-width:0 0 1px 1px}.ref-form .rf-order-head .rf-no{border-bottom:0}.ref-form .rf-order-company,.ref-form .rf-order-country{border:1px solid #111;border-top:0;font-weight:700;padding:1.5mm}.rf-order .rf-table td{font-size:9pt;min-height:13mm;height:14.5mm;padding:1mm .8mm}.rf-order .rf-table th{font-size:8.5pt;padding:1.5mm .65mm}.rf-order .rf-bag{display:block;width:100%;height:13mm;object-fit:contain}.rf-delivery .rf-letterhead{height:23mm}.rf-delivery .rf-delivery-firm{border:0;width:65%;padding:0;margin:2mm 0 5mm;min-height:27mm}.rf-delivery .rf-table th,.rf-delivery .rf-table td{font-size:8.5pt;padding:1.5mm .9mm}.rf-delivery .rf-footer{margin-top:6mm}.rf-instruction .rf-instruction-top,.rf-instruction .rf-route{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid #111;border-left:1px solid #111;margin-bottom:2mm}.rf-instruction .rf-instruction-top>div,.rf-instruction .rf-route>div{border-right:1px solid #111;border-bottom:1px solid #111;padding:1.5mm;font-size:8.5pt}.rf-instruction .rf-parties{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.5mm;margin-bottom:2mm}.rf-instruction .rf-party{border:1px solid #111;min-width:0;font-size:8pt;line-height:1.2;padding:1mm;break-inside:avoid}.rf-instruction .rf-party-title{display:block;border-bottom:1px solid #111;padding:.75mm 0;margin-bottom:1mm}.rf-instruction .rf-table th,.rf-instruction .rf-table td{font-size:8pt;padding:1mm .7mm}.rf-instruction .rf-undertaking{border:1px solid #111;padding:2mm;margin-top:2mm;font-size:8pt;break-inside:avoid}.rf-instruction .rf-footer{font-size:8pt}.ref-form tr{break-inside:avoid}.ref-form thead{display:table-header-group}\n";
function docModel(d,k,containerIndex=null){
 const c=calcDoc(d),cur=d.currency||'USD',internal=['order','delivery','instruction','container'].includes(k),invoice=k==='pi'||k==='ci',selected=containerIndex===null?null:c.containers[containerIndex],pl=k==='pl';
 const items=selected?selected.details.map(x=>({...x,qty:x.qty,bags:x.bags,gross:x.gross})):c.rows;
 const shipMeta=[['Port of loading',d.loadingPort],['Port of discharge',pl&&d.packingPort?d.packingPort:d.port],['Country of origin',d.origin],['Vessel / voyage',d.vessel],['Booking ref',d.booking],['Shipping method',d.shippingMethod]];
 const customerMeta=[['Consignee',d.company],['Country / city',[d.country,d.city].filter(Boolean).join(' / ')],['Address',d.address],['Authorized person',d.person],['Tax ID / NTN',d.taxId],['Email / web',[d.email,d.website].filter(Boolean).join(' / ')],['Telephone / mobile',[d.phone,d.mobile].filter(Boolean).join(' / ')]];
 const m={kind:k,title:docTitle(k)+(selected?` · CONTAINER ${selected.index}`:'')+(d.__example?' — TEST / SAMPLE':''),sheet:docTitle(k).slice(0,31),number:docNo(d,k)+(selected?`-${selected.index}`:''),date:dateOf(d,k),seller:d.sellerName||'BIRSEN KIMYA SAN. A.S.',sellerDetails:[d.sellerAddress,d.sellerPhone,d.sellerEmail].filter(Boolean).join(' | '),logo:assetForLogo(),meta:customerMeta.filter(x=>clean(x[1])),sections:[],notes:[],landscape:false,draft:!!d.__example||warningsForDoc(d,k).length>0};
 if(['pi','ci','pl'].includes(k)){const rule=countryRule(d);if(rule.formM&&clean(d.formM))m.meta.push(['FORM M NUMBER',d.formM]);if(rule.baNumber&&clean(d.baNumber))m.meta.push(['BA NUMBER',d.baNumber]);}const add=(title,headers,rows,totals=[])=>m.sections.push({title,headers,rows,totals});
 const sumCol=(v,col)=>formula(v,ctx=>`SUM(${col}${ctx.first}:${col}${ctx.last})`);
 if(k==='delivery'){
 m.landscape=false;m.meta.push(...shipMeta.filter(x=>clean(x[1])),['Teslim şekli',d.incoterm],['Para birimi',cur]);
 add('', ['NO','ÜRÜNLER','MİKTAR','BİRİM',`BİRİM FİYAT (${cur})`,`TUTAR (${cur})`,'KAP ADEDİ','TESLİM ŞEKLİ','G.T.İ.P.'],c.rows.map((x,i)=>[i+1,x.name,x.qty,'KG',x.price,formula(x.amount,ctx=>`IF(OR(C${ctx.row}="",E${ctx.row}=""),"",ROUND(C${ctx.row}*E${ctx.row},2))`),x.bags,d.incoterm,x.hs]),[['TOPLAM','','','','',sumCol(c.itemTotal,'F'),sumCol(c.bags,'G'),'','']]);
 m.notes.push(['Teslim şekli',d.incoterm],['Gönderim şekli',d.shippingMethod],['Ödeme şekli',d.payment],['Teslim yeri',d.port],['Toplam net (kg)',c.net],['Toplam brüt (kg)',c.gross],['Palet / ünite',packingModeOf(d)==='pallet'?[d.pallet,d.unitCount].filter(v=>clean(v)).join(' / '):''],['Üretici',d.sellerName],['Menşe',d.origin],['Not','Dahili belge şablonu; resmî e-Fatura veya e-İrsaliye değildir.']);
 }else if(invoice){
  m.meta.push(...shipMeta.filter(x=>clean(x[1])),['Delivery terms',d.incoterm],['Currency',cur]);
  const hsText=x=>k==='delivery'?x.name:[x.name,x.hs?'HS CODE: '+x.hs:''].filter(Boolean).join('\n');
  const heads=k==='delivery'?['NO','ÜRÜN / AÇIKLAMA','MİKTAR','BİRİM','BİRİM FİYAT','TUTAR']:['Item No','Description of Goods','Quantity','Unit',`Unit Price (${cur})`,`Amount (${cur})`];
  const mt=d.invoiceUnit==='MT',piAmounts=k==='pi'?proformaAmounts(c):null;const rows=c.rows.map((x,i)=>{const qty=mt&&x.qty!==null?round(x.qty/1000,6):x.qty,amount=piAmounts?piAmounts[i]:x.amount,price=piAmounts&&qty>0&&amount!==null&&Math.abs(amount-(x.amount??0))>.005?round(amount/qty,10):mt&&x.price!==null?round(x.price*1000,10):x.price;return [i+1,hsText(x),qty,mt?'MT':'KG',price,formula(amount,ctx=>`IF(OR(C${ctx.row}="",E${ctx.row}=""),"",ROUND(C${ctx.row}*E${ctx.row},2))`)]});
  const totals=[];const hasOverride=numeric(d.fobOverride)!==null;
  const separateFreight=k==='ci'&&numeric(d.freightRevenue)!==null&&n0(d.freightRevenue)!==0;
  if(separateFreight)totals.push(['FOB TOTAL','','','','',hasOverride?c.fob:sumCol(c.fob,'F')]);
  if(separateFreight)totals.push(['SHIPPING COST'+(n0(d.containerCount)?` (${d.containerCount} × ${d.containerType||''})`:''),'','','','',c.freightRevenue]);
  const manual=numeric(d.manualTotal)!==null;
  totals.push(['TOTAL '+((clean(d.freightRevenue)?d.shippingIncoterm:'')||d.incoterm||'')+' '+cur,'','','','',k==='pi'?sumCol(c.total,'F'):manual||!separateFreight&&hasOverride?c.total:separateFreight?formula(c.total,ctx=>`SUM(F${ctx.totalStart}:F${ctx.row-1})`):sumCol(c.total,'F')]);
  add('',heads,rows,totals);
  if(c.total!==null)m.notes.push(['Amount in words',amountWords(c.total,cur)]);if(k==='pi'&&c.total!==null&&Math.abs(c.total-(c.itemTotal??0))>.005)m.notes.push(['Price basis','Unit prices include the allocated additional selling charges; total unchanged.']);
  m.notes.push(['Payment terms',d.payment],['Price validity',d.validity],['Shipment time',d.shipmentTime],['Package',`${packageDescription(d)} · Net ${numericFmt(c.net)} KG`],...(d.bankCurrency===cur?[['Bank',d.bankName],['Branch',d.bankBranch],['SWIFT',d.swift],['IBAN',d.iban],['Account currency',d.bankCurrency]]:[]));
  if(d.includeStandardDocs==='Evet')m.notes.push(['Note','If any extra documents other than standard documents are requested, the costs belong to the Consignee.'],['Standard documents','BL, Health Certificate, Commercial Invoice, Packing List, Certificate of Origin.']);if(clean(d.commercialNote))m.notes.push(['Note',d.commercialNote]);
 }else if(pl){
  m.meta.push(...shipMeta.filter(x=>clean(x[1])),['Batch no',d.batch],['Production date',d.productionDate],['Expiry date',d.expiryDate],['Package type',packageDescription(d)],['Pallet / units',packingModeOf(d)==='pallet'?[d.pallet,d.unitCount].filter(x=>clean(x)).join(' / '):'']);
  let index=0;const packRow=x=>[++index,[x.name,x.hs?'HS CODE: '+x.hs:'',x.batch?'Batch no: '+x.batch:''].filter(Boolean).join('\n'),packageDescription(d),isBulk(d)?'':formula(x.bags,ctx=>`IF(E${ctx.row}="","",E${ctx.row}/${n0(d.packageKg)||1})`),x.qty,formula(x.gross,ctx=>`IF(E${ctx.row}="","",ROUND(E${ctx.row}*${n0(d.grossFactor)},3))`)];const groups=selected?[selected]:c.containers;const distributed=groups.length&&(selected||Math.abs(c.unallocated??0)<.0001)&&!c.warnings.some(w=>/ürün bazında konteyner|taşıma limiti aşıldı/i.test(w));const rows=distributed?groups.flatMap(o=>[[`Container no: ${o.number||o.index}`,'','','','',''],...o.details.map(packRow)]):items.map(packRow);
  const bags=selected?selected.bags:c.bags,net=selected?selected.net:c.net,gross=selected?selected.gross:c.gross;
  add('', ['Item No','Description of Goods','Package','Quantity / Bags','Net Weight (kg)','Gross Weight (kg)'],rows,[['TOTAL','','',sumCol(bags,'D'),sumCol(net,'E'),sumCol(gross,'F')]]);

 }else if(k==='order'){
  m.meta.push(['Ülke',d.country],['Parti no',d.batch],['Üretim tarihi',d.productionDate],['Tüketim tarihi',d.expiryDate],['Ambalaj',packageDescription(d)]);
  add('', ['NO','ÜRÜN KODU VE ADI','MİKTAR (KG)','ÇUVAL ADET','ÇUVAL ADI','ÇUVAL GÖRSELİ','ETİKET ADI','ETİKET RENGİ','PARTİ NO'],c.rows.map((x,i)=>[i+1,x.name,x.qty,isBulk(d)?'':formula(x.bags,ctx=>`IF(C${ctx.row}="","",C${ctx.row}/${n0(d.packageKg)||1})`),isBulk(d)?'':x.bag,assetCell(isBulk(d)?null:assetForBag(x.bag)),x.label||x.name,labelColorCell(x.labelColor),batchFor(d,x,i)]),[['TOPLAM','',sumCol(c.net,'C'),sumCol(c.bags,'D'),'','','','','']]);
 }else if(k==='instruction'){
  m.meta.push(...shipMeta.filter(x=>clean(x[1])),['Teslim şekli',d.incoterm],['Parti no',d.batch],['Üretim / SKT',[d.productionDate,d.expiryDate].filter(Boolean).join(' / ')],['Konteyner',`${d.containerCount||0} × ${d.containerType||''}`],['Shipper',d.sellerName],['Shipper address',d.sellerAddress],['Shipper tel / fax',[d.sellerPhone,d.sellerFax].filter(Boolean).join(' / ')],['Shipper VAT',d.sellerTax],['BL type',d.blType],['Freight',d.freightTerm],['Notify party',d.notifyCompany||d.company],['Notify address',d.notifyAddress||d.address],['Notify tel',d.notifyPhone||d.phone],['Second notify',d.secondNotifyCompany],['Second notify address',d.secondNotifyAddress],['Second notify tel',d.secondNotifyPhone],['Place of receipt',d.placeReceipt],['Place of delivery',d.placeDelivery]);m.notes.push(['Özel yükleme notu',[countryRule(d).formM&&clean(d.formM)?'Form M: '+d.formM:'',d.loadingNote].filter(Boolean).join('\n')]);
  const distributed=c.containers.length&&Math.abs(c.unallocated??0)<.0001&&!c.warnings.some(x=>/ürün bazında konteyner|taşıma limiti aşıldı/i.test(x));
  const loadRows=distributed?c.containers.flatMap(o=>o.details.map((x,i)=>[o.number||o.index,x.hs,x.name,x.bags,packageDescription(d),x.qty,x.gross])):c.rows.map((x,i)=>['',x.hs,x.name,x.bags,packageDescription(d),x.qty,x.gross]);
  add('YÜKLENECEK ÜRÜNLER',['Konteyner no','GTİP / HS CODE','ÜRÜN ADI','PAKET ADEDİ','AMBALAJ','NET KG','BRÜT KG'],loadRows,[['TOPLAM','','',sumCol(c.bags,'D'),'',sumCol(c.net,'F'),sumCol(c.gross,'G')]]);
  if(!distributed&&c.containers.length)m.notes.push(['Not','Konteyner dağıtımı tamamlanmadı / Container allocation incomplete.']);
 }else if(k==='container'){
  m.meta.push(...shipMeta.filter(x=>clean(x[1])),['Package',packageDescription(d)],['Gross factor',d.grossFactor],['Default net limit (t)',d.netLimitMt]);
  add('CONTAINER SUMMARY',['No.','Container no.','Net limit (t)','Max bags','Loaded bags','Net kg','Gross kg','Free net kg'],c.containers.map(o=>[o.index,o.number,o.limit,o.capacity,o.bags,o.net,o.gross,o.freeNet]),[['TOTAL','','',sumCol(c.containers.every(x=>x.capacity!==null)?c.containers.reduce((s,x)=>s+n0(x.capacity),0):null,'D'),sumCol(c.containers.every(x=>x.bags!==null)?c.containers.reduce((s,x)=>s+n0(x.bags),0):null,'E'),sumCol(round(c.containers.reduce((s,x)=>s+x.net,0),3),'F'),sumCol(c.containers.every(x=>x.gross!==null)?round(c.containers.reduce((s,x)=>s+n0(x.gross),0),3):null,'G'),'']]);
  add('PRODUCT ALLOCATION',['Container','Product','HS Code','Bags','Net kg','Gross kg','Batch'],c.containers.flatMap(o=>o.details.map(x=>[o.index,x.name,x.hs,x.bags,x.qty,x.gross,x.batch])));
  m.notes.push(['Unallocated net (kg)',c.unallocated],['Control','Net loading limit only. Confirm payload, tare, gross capacity and VGM separately.']);
 }
 if(internal&&clean(d.notes))m.notes.push(['Not',d.notes]);
 m.meta=m.meta.filter(x=>clean(x[1]));m.notes=m.notes.filter(x=>clean(x[1]));
 return referenceFormModel(localizeModel(m,d),d,c,selected);
}
const outputLabelColors={Beyaz:'#ffffff',Sarı:'#f6d747',Turuncu:'#ef9341',Kırmızı:'#d94b46',Yeşil:'#44a873',Mor:'#9173b7',Pembe:'#e6a0bd',Mavi:'#6095d5'};
const labelColorCell=c=>({v:c||'',labelColor:c||''});
const referenceSheetStyles={base:16+Object.keys(outputLabelColors).length,ids:{plain:0,title:1,header:2,text:3,center:4,number:5,weight:6,total:7,totalNumber:8,totalWeight:9,box:10,bank:11,pack:12,draft:13,money:14,packFraction:14+currencies.length*3}};
function outputStyle(){
 const fonts=['<font><sz val="10"/><name val="Calibri"/></font>','<font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>','<font><b/><sz val="9"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>','<font><b/><sz val="10"/><name val="Calibri"/></font>','<font><sz val="10"/><name val="Arial"/></font>','<font><b/><sz val="10"/><name val="Arial"/></font>','<font><b/><sz val="14"/><name val="Arial"/></font>','<font><b/><sz val="12"/><name val="Arial"/></font>'];
 const xf=(num,font,fill,border,align='left')=>`<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="${align}" vertical="center" wrapText="1"/></xf>`;
 const xfs=[xf(0,0,0,0),xf(0,1,2,0,'center'),xf(0,2,2,1,'center'),xf(0,0,0,1),xf(164,0,0,1,'center'),xf(0,3,3,1,'center'),xf(166,3,3,1,'center'),xf(0,0,0,1,'center'),xf(0,0,0,1,'center'),xf(0,0,0,1,'center'),xf(166,0,0,1,'center'),xf(0,3,3,1,'left'),xf(0,3,3,1,'center'),xf(0,3,3,1,'center'),xf(0,0,3,1,'left'),xf(0,3,3,1,'center')];for(const [i,k] of Object.keys(outputLabelColors).entries())xfs.push(xf(0,3,4+i,1,'center'));
 const r=[xf(0,4,0,0),xf(0,6,0,0,'center'),xf(0,5,0,2,'center'),xf(0,4,0,2,'left'),xf(0,4,0,2,'center'),xf(0,4,0,2,'center'),xf(0,4,0,2,'center'),xf(0,5,0,2,'center'),xf(0,5,0,2,'center'),xf(0,5,0,2,'center'),xf(0,4,0,2,'left'),xf(0,5,0,2,'left'),xf(167,4,0,2,'center'),xf(0,5,0,0,'center')];const packFractionFmt=168+currencies.length*2;const moreFormats=['<numFmt numFmtId="167" formatCode="0&quot; KG&quot;"/>','<numFmt numFmtId="'+packFractionFmt+'" formatCode="0.######&quot; KG&quot;"/>'];currencies.forEach((cur,i)=>{const n=168+i*2;moreFormats.push('<numFmt numFmtId="'+n+'" formatCode="&quot;'+cur+'&quot; #,##0.00########"/>','<numFmt numFmtId="'+(n+1)+'" formatCode="&quot;'+cur+'&quot; #,##0.00"/>');r.push(xf(n,4,0,2,'right'),xf(n+1,4,0,2,'right'),xf(n+1,7,0,2,'right'))});r.push(xf(packFractionFmt,4,0,2,'center'));xfs.push(...r);
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${X}"><numFmts count="${3+moreFormats.length}"><numFmt numFmtId="164" formatCode="#,##0.00########"/><numFmt numFmtId="165" formatCode="#,##0.###"/><numFmt numFmtId="166" formatCode="#,##0.00"/>${moreFormats.join('')}</numFmts><fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${4+Object.keys(outputLabelColors).length}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173449"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEAF0F4"/><bgColor indexed="64"/></patternFill></fill>${Object.values(outputLabelColors).map(c=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${c.slice(1).toUpperCase()}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills><borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD6DEE4"/></left><right style="thin"><color rgb="FFD6DEE4"/></right><top style="thin"><color rgb="FFD6DEE4"/></top><bottom style="thin"><color rgb="FFD6DEE4"/></bottom><diagonal/></border><border><left style="thin"><color rgb="FF111111"/></left><right style="thin"><color rgb="FF111111"/></right><top style="thin"><color rgb="FF111111"/></top><bottom style="thin"><color rgb="FF111111"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}
// Additional branded Excel cell styles. Existing style IDs remain untouched.
function addCommercialXlsxStyles(source){
 const count=tag=>Number(source.match(new RegExp('<'+tag+' count="(\\d+)"'))?.[1]||0),fontBase=count('fonts'),fillBase=count('fills'),borderBase=count('borders'),base=count('cellXfs'),ids={};let xml=source;
 const append=(tag,entries)=>{const re=new RegExp('<'+tag+' count="(\\d+)">([\\s\\S]*?)</'+tag+'>');xml=xml.replace(re,(_,n,body)=>'<'+tag+' count="'+(Number(n)+entries.length)+'">'+body+entries.join('')+'</'+tag+'>')};
 const font=(size,color,bold=false)=>'<font>'+(bold?'<b/>':'')+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Arial"/></font>';
 append('fonts',[font(9,'18324B'),font(16,'214B73',true),font(8,'FFFFFF',true),font(9,'214B73',true),font(8,'214B73'),font(9,'A00000',true)]);
 append('fills',['<fill><patternFill patternType="solid"><fgColor rgb="FF214B73"/><bgColor indexed="64"/></patternFill></fill>','<fill><patternFill patternType="solid"><fgColor rgb="FFE8F3F8"/><bgColor indexed="64"/></patternFill></fill>']);
 append('borders',['<border><left/><right/><top/><bottom style="thin"><color rgb="FFC5DCE8"/></bottom><diagonal/></border>']);
 const entries=[];const xf=(key,fontId,fillId=0,borderId=0,align='left',numFmtId=0)=>{ids[key]=base+entries.length;entries.push('<xf numFmtId="'+numFmtId+'" fontId="'+fontId+'" fillId="'+fillId+'" borderId="'+borderId+'" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="'+align+'" vertical="center" wrapText="1"/></xf>')};
 xf('plain',fontBase);xf('title',fontBase+1,0,0,'center');xf('header',fontBase+2,fillBase,0,'center');
 xf('text',fontBase,0,borderBase);xf('center',fontBase,0,borderBase,'center');xf('number',fontBase,0,borderBase,'right',0);xf('weight',fontBase,0,borderBase,'right',0);xf('pack',fontBase,0,borderBase,'right',167);xf('packFraction',fontBase,0,borderBase,'right',168+currencies.length*2);
 xf('total',fontBase+3,fillBase,0,'left');xf('totalNum',fontBase+3,fillBase,0,'right',0);xf('footer',fontBase+4,0,0,'center');xf('draft',fontBase+5,0,0,'center');
 currencies.forEach((cur,i)=>{xf('price'+i,fontBase,0,borderBase,'right',168+i*2);xf('amount'+i,fontBase,0,borderBase,'right',169+i*2);xf('totalAmount'+i,fontBase+3,fillBase,0,'right',169+i*2)});
 append('cellXfs',entries);return {xml,ids};
}
const brandedXlsxStyles=addCommercialXlsxStyles(outputStyle()),styleXML=brandedXlsxStyles.xml;
// Artwork is a per-export choice. Templates keep their A4 header/footer slots even when artwork is hidden.
function outputArtAssets(d,m){
 const p=sellerProfileFor(d),b=brandSettings(),birsen=isBirsenSeller(d),verifiedBrand=birsen&&b?.sellerKey==='birsen';
 const logo=birsen?(assetForLogo()||(assetValid(p?.logo)?p.logo:null)):assetValid(p?.logo)?p.logo:null;
 const gmp=verifiedBrand&&b.gmpApproved&&assetValid(b.gmp)?b.gmp:null;
 // Never place a company signature in an official authority approval field, historical copy or unverified draft.
 const stamp=verifiedBrand&&b.stampApproved&&assetValid(b.stamp)&&!m.draft&&!d.__example&&!d.archivedAt&&!['permit','annex','internal'].includes(m.kind)?b.stamp:null;
 return {logo,gmp,stamp};
}
function applyOutputArtwork(d,models,selection){
 return models.map(m=>{const art=outputArtAssets(d,m),commercial=isCommercialBrandDocument(d,m.kind);return {...m,printBrandDigital:commercial&&!!selection.logo,printBrandCommercial:commercial,logo:selection.logo&&m.referenceForm?.artwork.logo!==false?art.logo:null,rightLogo:(commercial||selection.gmp)&&m.referenceForm?.artwork.gmp!==false?art.gmp:null,stamp:selection.stamp&&m.referenceForm?.artwork.stamp!==false?art.stamp:null,artworkSlots:true}});
}
async function chooseOutputArtwork(d,models,format){
 if(!session||!isSales()||!models.length||document.getElementById('bkExportOptionsDialog'))return null;
 const tr=ui,all=models.map(m=>outputArtAssets(d,m)),keys=['logo','gmp','stamp'],available=Object.fromEntries(keys.map(k=>[k,all.some(x=>assetValid(x[k]))])),representative=k=>all.find(x=>assetValid(x[k]))?.[k];
 const names={logo:tr('Birsen Kimya / satıcı logosu','Birsen Kimya / seller logo'),gmp:'GMP+',stamp:tr('Şirket kaşesi / imza','Company stamp / signature')};
 const notes={logo:tr('Üst sol logo alanı','Upper-left logo slot'),gmp:tr('Üst sağ sertifikasyon alanı','Upper-right certification slot'),stamp:tr('Alt sağ şirket imza alanı','Lower-right company signature slot')};
 const detail=k=>available[k]?(all.every(x=>assetValid(x[k]))?notes[k]:tr('Yalnızca uygun belgelerde gösterilir.','Shown only on eligible documents.')):k==='stamp'?tr('Taslak, arşiv kopyası, kurum onay alanı veya yetkisiz görsel nedeniyle kullanılamıyor.','Unavailable on drafts, archive copies, authority approval forms or unapproved artwork.'):tr('Bu satıcı için onaylı görsel bulunamadı.','No approved artwork for this seller.');
 const userId=session.user?.id;
 return new Promise(resolve=>{
  const el=document.createElement('dialog');el.id='bkExportOptionsDialog';el.className='bk-confirm-dialog';el.setAttribute('aria-labelledby','bkExportArtTitle');
  el.innerHTML=`<form><div class="bk-confirm-head"><span class="bk-confirm-icon">${ico('file')}</span><h2 id="bkExportArtTitle">${esc(tr('Dikey A4 çıktı ayarları','A4 portrait export options'))} · ${esc(format==='xlsx'?'Excel':'PDF')}</h2><button type="button" class="btn" data-close aria-label="${esc(tr('Kapat','Close'))}">×</button></div><div class="bk-confirm-body"><p>${esc(tr('Standart çıktıda onaylı logo, GMP+ ve şirket kaşe/imza görselleri seçilidir. Antetli kâğıt için istediğiniz görselleri kaldırın. Sayfa düzeni ve ayrılmış üst/alt boşluklar değişmez.','Approved logo, GMP+ and company stamp/signature are selected by default. Deselect artwork for preprinted letterhead. Page layout and reserved header/footer space remain unchanged.'))}</p><div class="bk-output-art-list">${keys.map(k=>`<label class="bk-output-art-option"><input type="checkbox" name="${k}" ${available[k]?'checked':'disabled'}><span class="bk-art-thumb">${representative(k)?`<img src="${esc(assetURI(representative(k)))}" alt="${esc(names[k])}">`:'—'}</span><span><b>${esc(names[k])}</b><small>${esc(detail(k))}</small></span></label>`).join('')}</div><div class="bk-output-art-tools"><button type="button" class="btn" data-normal>${esc(tr('Standart çıktı','Standard output'))}</button><button type="button" class="btn" data-letterhead>${esc(tr('Antetli kâğıt / boş alanlar','Preprinted letterhead / blank slots'))}</button></div><p class="table-note" style="padding:8px 0 0">${esc(tr('Çıktı al düğmesi, seçili şirket kaşe/imza görselinin bu belge için kullanım onayıdır. Taslaklara veya resmî kurum imza alanlarına kaşe eklenmez.','Export authorizes the selected company stamp/signature for these documents. Drafts and official authority signature fields remain unstamped.'))}</p></div><div class="bk-confirm-foot"><button type="button" class="btn" data-close autofocus>${esc(tr('Vazgeç','Cancel'))}</button><button type="submit" class="btn primary">${esc(tr('Çıktı al','Export'))}</button></div></form>`;
  let done=false;const finish=value=>{if(done)return;done=true;clearTimeout(timer);if(el.open)el.close();el.remove();resolve(session?.user?.id===userId&&isSales()?value:null)};const timer=setTimeout(()=>finish(null),180000),form=el.querySelector('form');
  el.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>finish(null));el.addEventListener('cancel',e=>{e.preventDefault();finish(null)});el.addEventListener('close',()=>finish(null),{once:true});
  const setAll=on=>keys.forEach(k=>form.elements[k].checked=!!on&&available[k]);el.querySelector('[data-normal]').onclick=()=>setAll(true);el.querySelector('[data-letterhead]').onclick=()=>setAll(false);
  form.addEventListener('submit',async e=>{e.preventDefault();const submit=form.querySelector('[type=submit]');if(submit.disabled)return;submit.disabled=true;try{
   const selection=Object.fromEntries(keys.map(k=>[k,available[k]&&form.elements[k].checked])),omitted=keys.filter(k=>available[k]&&!selection[k]);
   if(omitted.length&&!await panelConfirm(tr('Aşağıdaki görseller bu çıktıdan kaldırılacak. A4 yerleşimi ve logo/kaşe için ayrılan boşluklar korunacak. Antetli kâğıt veya elle kaşe/imza için uygun olacaktır.','The following artwork will be omitted. A4 layout and reserved slots stay the same for preprinted letterhead or manual signing.')+'\n\n'+omitted.map(k=>names[k]).join('\n'),{title:tr('Görselsiz çıktı onayı','Confirm omitted artwork'),accept:tr('Görselsiz devam et','Continue without selected artwork')}))return;
   finish(selection);
  }finally{if(el.isConnected)submit.disabled=false}});
  document.body.appendChild(el);el.showModal();
 });
}
function fittedPicture(asset,maxW,maxH){
 const w=Number(asset?.width)>0?Number(asset.width):maxW,h=Number(asset?.height)>0?Number(asset.height):maxH,scale=Math.min(maxW/w,maxH/h);
 return {displayWidth:Math.max(1,Math.round(w*scale)),displayHeight:Math.max(1,Math.round(h*scale))};
}

function portraitColumnWidths(m,width){
 const n=Math.max(1,...m.sections.map(s=>s.headers.length));
 const presets={pi:[7,35,12,7,15,16],ci:[7,35,12,7,15,16],pl:[7,32,16,11,13,13],order:[5,19,10,9,12,8,12,9,10],delivery:[5,20,10,7,11,12,8,8,13],instruction:[15,15,22,9,11,10,10],internal:[5,20,11,11,11,11,11,12],container:[7,19,15,10,10,12,12,9]};
 if(presets[m.kind])return Array.from({length:width},(_,i)=>presets[m.kind][i]||10);
 const sample=m.sections.find(s=>s.headers.length===n);
 if(n===2)return Array.from({length:width},(_,i)=>i===0?31:i===1?29:8);
 if(n===3)return Array.from({length:width},(_,i)=>[17,17,34][i]||8);
 const weights=Array.from({length:width},(_,i)=>{
  const header=String(sample?.headers?.[i]||'');
  if(i>=n)return 2;
  if(/^(?:#|NO\.?|No\.?|Adet|Qty)$/i.test(header))return 7;
  if(/e-posta|email|tracking|bağlantı|description|açıklama|notlar|notes|firma|company|müşteri|customer|ürün adı|product name/i.test(header))return 24;
  return i===0?17:14;
 });
 const sum=weights.reduce((a,b)=>a+b,0);return weights.map((v,i)=>Math.max(i<n?7:2,Math.round(v*92/sum)));
}
function makeDocSheet(m,pictures=[],printMeta={}){
 if(m.referenceForm)return makeReferenceDocSheet(m,pictures,printMeta);
 const width=Math.max(6,...m.sections.map(s=>s.headers.length)),all=[],merges=[],maxcol=colName(width-1),split=Math.ceil(width/2),splitCol=colName(split);
 const invoice=['pi','ci'].includes(m.kind);
 const colWidths=portraitColumnWidths(m,width);
 const compact=(text,chars,min=16,max=48)=>Math.max(min,Math.min(max,6+Math.ceil(Math.max(1,clean(text).length)/chars)*11+Math.max(0,String(text??'').split('\n').length-1)*10));
 function row(values,sty=0,height=18,ctx={}){all.push({values,sty,height,ctx});return all.length}
 function merged(txt,sty=0,h=18){const r=row([txt],sty,h);merges.push(`A${r}:${maxcol}${r}`);return r}
 // Fixed 54 pt header slot in both standard and letterhead variants.
 const colPixels=i=>Math.max(22,Math.floor(colWidths[i]*7+5));
 merged('',0,54);
 if(assetValid(m.logo))pictures.push({row:0,col:0,asset:m.logo,...fittedPicture(m.logo,Math.min(165,colPixels(0)+colPixels(1)-8),60)});
 if(assetValid(m.rightLogo)){const fit=fittedPicture(m.rightLogo,Math.min(70,colPixels(width-1)-8),60);pictures.push({row:0,col:width-1,colOff:Math.max(4,colPixels(width-1)-fit.displayWidth-4),asset:m.rightLogo,...fit})}
 merged(m.seller,1,22);if(m.sellerDetails)merged(m.sellerDetails,0,compact(m.sellerDetails,100,16,32));merged(m.title+(m.draft?' — DRAFT / TASLAK':''),5,22);merged(`No: ${m.number||'—'}  |  ${m.dateLabel||'Date'}: ${m.date||'—'}`,0,17);
 for(let i=0;i<m.meta.length;i+=2){const a=m.meta[i],b=m.meta[i+1]||['',''];const left=clean(a[0])+(clean(a[1])?': '+a[1]:''),right=clean(b[0])+(clean(b[1])?': '+b[1]:'');const v=Array(width).fill('');v[0]=left;v[split]=right;const h=Math.max(compact(left,Math.max(28,colWidths.slice(0,split).reduce((x,y)=>x+y,0)-3),17,60),compact(right,Math.max(25,colWidths.slice(split).reduce((x,y)=>x+y,0)-3),17,60));const r=row(v,14,h);merges.push(`A${r}:${colName(split-1)}${r}`,`${splitCol}${r}:${maxcol}${r}`)}
 for(const section of m.sections){row([],0,5);if(section.title)merged(section.title,5,18);const headerHeight=Math.max(25,...section.headers.map((v,j)=>compact(v,Math.max(5,(colWidths[j]||10)-1),25,86)));row(section.headers,2,headerHeight);if(m.sections.length===1)printMeta.headerRow=all.length;const first=all.length+1;
 section.rows.forEach((v,i)=>{const hasImage=v.some(x=>assetValid(x?.asset)),group=typeof v[0]==='string'&&v[0].startsWith('Container no:'),lines=group?1:Math.max(...v.map((x,j)=>String(val(x)??'').split('\n').reduce((n,z)=>n+Math.max(1,Math.ceil(z.length/Math.max(7,(colWidths[j]||14)-2))),0)),1);row(v,3,Math.max(hasImage?(m.kind==='order'?52:41):18,Math.min(408,8+lines*12)),{row:first+i,headers:section.headers,group});if(group)merges.push(`A${first+i}:${maxcol}${first+i}`);v.forEach((x,j)=>{if(assetValid(x?.asset)){const fit=fittedPicture(x.asset,Math.max(12,colPixels(j)-8),m.kind==='order'?62:49);pictures.push({row:first+i-1,col:j,asset:x.asset,...fit})}})});
 const last=all.length,totalStart=last+1;section.totals.forEach((v,i)=>{const rn=row(v,5,19,{row:totalStart+i,first,last,totalStart,headers:section.headers});if(v.length>=4&&typeof v[0]==='string'&&v.slice(1,-1).every(x=>x===''||x===null||x===undefined))merges.push(`A${rn}:${colName(v.length-2)}${rn}`)});for(let i=first-1;i<last;i++)all[i].ctx={...all[i].ctx,first,last,totalStart};
 }
 if(m.notes.length){row([],0,5);for(const [k,v] of m.notes){const txt=[clean(k),String(v??'')].filter(Boolean).join(': ');merged(txt,0,compact(txt,Math.max(45,colWidths.reduce((a,b)=>a+b,0)-4),16,408))}}
 row([],0,4);const sr=row(Array.from({length:width},(_,i)=>i===Math.max(0,width-2)?(m.signatureLabel||'Authorized signature / Kaşe ve imza'):''),0,compact(m.signatureLabel||'Authorized signature / Kaşe ve imza',Math.max(12,colWidths.slice(-2).reduce((a,b)=>a+b,0)-2),19,60));merges.push(`${colName(width-2)}${sr}:${maxcol}${sr}`);const st=merged('',0,56);if(assetValid(m.stamp)){const fit=fittedPicture(m.stamp,Math.min(150,colPixels(width-2)+colPixels(width-1)-8),65),off=Math.max(4,colPixels(width-2)+colPixels(width-1)-fit.displayWidth-4),last=off>=colPixels(width-2);pictures.push({row:st-1,col:last?width-1:width-2,colOff:last?off-colPixels(width-2):off,asset:m.stamp,...fit})}
 function styleFor(r,j,actual){if((r.sty!==3&&r.sty!==5)||!r.ctx.headers)return r.sty;if(r.ctx.group)return 15;const colorIndex=Object.keys(outputLabelColors).indexOf(r.values[j]?.labelColor);if(colorIndex>=0)return 16+colorIndex;const hdr=String(r.ctx.headers?.[j]||''),left=/description|ürün.*(?:adı|açıklaması)|ürünler|product(?: code and name| name|s)?$|component|bileşen/i.test(hdr);if(r.sty===5){if(typeof actual==='number')return /amount|tutar|price|fiyat/i.test(hdr)?6:Number.isInteger(actual)?12:13;return j===0||left?11:5}if(typeof actual==='number'){if(/price|fiyat/i.test(hdr))return 4;if(/amount|tutar/i.test(hdr))return 10;return Number.isInteger(actual)?8:9}return left?3:7}
 const data=all.map((r,i)=>`<row r="${i+1}" ht="${r.height}" customHeight="1">${r.values.map((v,j)=>{const address=colName(j)+(i+1),actual=val(v),style=styleFor(r,j,actual),attr=`r="${address}" s="${style}"`;if(v&&typeof v==='object'&&typeof v.f==='function'&&typeof actual==='number'&&Number.isFinite(actual)&&r.ctx.last>=r.ctx.first){const f=v.f(r.ctx);return `<c ${attr}><f>${xml(f)}</f><v>${actual}</v></c>`}if(actual===null||actual===undefined||actual==='')return `<c ${attr}/>`;if(typeof actual==='number'&&Number.isFinite(actual))return `<c ${attr}><v>${actual}</v></c>`;return `<c ${attr} t="inlineStr"><is><t xml:space="preserve">${xml(actual)}</t></is></c>`}).join('')}</row>`).join('');
 const widths=colWidths.map((v,i)=>`<col min="${i+1}" max="${i+1}" width="${v}" customWidth="1"/>`).join('');
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${X}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${maxcol}${all.length}"/><sheetViews><sheetView workbookViewId="0" showGridLines="0" zoomScale="85"/></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>${widths}</cols><sheetData>${data}</sheetData>${merges.length?`<mergeCells count="${merges.length}">${merges.map(x=>`<mergeCell ref="${x}"/>`).join('')}</mergeCells>`:''}<printOptions horizontalCentered="1"/><pageMargins left="0.35" right="0.35" top="0.35" bottom="0.35" header="0.15" footer="0.15"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/>${pictures.length?`<drawing xmlns:r="${R}" r:id="rId1"/>`:''}</worksheet>`;
}
function makeDocBook(models){
 const files={},used=new Set(),names=models.map((m,i)=>{const base=String(m.sheet||m.title||'Document').replace(/[\\/*?:\[\]]/g,' ').replace(/^'+|'+$/g,'').trim().slice(0,31)||'Document '+(i+1);let name=base,idx=2;while(used.has(name.toLowerCase())){const suffix=' '+idx++;name=base.slice(0,31-suffix.length)+suffix}used.add(name.toLowerCase());return name}),drawingOverrides=[],printInfo=[];let mediaIndex=0;
 files['_rels/.rels']=`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
 files['xl/workbook.xml']=`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${X}" xmlns:r="${R}"><bookViews><workbookView/></bookViews><sheets>${names.map((n,i)=>`<sheet name="${xml(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`;
 files['xl/_rels/workbook.xml.rels']=`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${P}">${names.map((n,i)=>`<Relationship Id="rId${i+1}" Type="${R}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${names.length+1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`;
 files['xl/styles.xml']=styleXML;
 models.forEach((m,i)=>{
  const j=i+1,pictures=[],info={};printInfo[i]=info;files[`xl/worksheets/sheet${j}.xml`]=makeDocSheet(m,pictures,info);if(!pictures.length)return;
  drawingOverrides.push(`<Override PartName="/xl/drawings/drawing${j}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
  files[`xl/worksheets/_rels/sheet${j}.xml.rels`]=`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}/drawing" Target="../drawings/drawing${j}.xml"/></Relationships>`;
  const relations=[],anchors=[];
  pictures.forEach((p,k)=>{const rid='rId'+(k+1),asset=p.asset,ext=asset.mime==='image/png'?'png':'jpeg',fn='image'+(++mediaIndex)+'.'+ext;files['xl/media/'+fn]=unb64(asset.data);relations.push(`<Relationship Id="${rid}" Type="${R}/image" Target="../media/${fn}"/>`);const cx=Math.round(p.displayWidth*9525),cy=Math.round(p.displayHeight*9525);
   anchors.push(`<xdr:oneCellAnchor><xdr:from><xdr:col>${p.col}</xdr:col><xdr:colOff>${Math.round((p.colOff??4)*9525)}</xdr:colOff><xdr:row>${p.row}</xdr:row><xdr:rowOff>19050</xdr:rowOff></xdr:from><xdr:ext cx="${cx}" cy="${cy}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${k+1}" name="Picture ${k+1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`)
  });
  files[`xl/drawings/drawing${j}.xml`]=`<?xml version="1.0" encoding="UTF-8"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${R}">${anchors.join('')}</xdr:wsDr>`;
  files[`xl/drawings/_rels/drawing${j}.xml.rels`]=`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${P}">${relations.join('')}</Relationships>`;
 });
 files['xl/workbook.xml']=files['xl/workbook.xml'].replace('</sheets>','</sheets><definedNames>'+names.map((n,i)=>{const dim=files['xl/worksheets/sheet'+(i+1)+'.xml'].match(/<dimension ref="([^"]+)"/)?.[1]||'A1';const ref=dim.replace(/([A-Z]+)(\d+)/g,(_,a,b)=>'$'+a+'$'+b);const sheet="'"+n.replace(/'/g,"''")+"'!",header=printInfo[i]?.headerRow;return '<definedName name="_xlnm.Print_Area" localSheetId="'+i+'">'+xml(sheet+ref)+'</definedName>'+(header?'<definedName name="_xlnm.Print_Titles" localSheetId="'+i+'">'+xml(sheet+'$'+header+':$'+header)+'</definedName>':'')}).join('')+'</definedNames>');
 files['[Content_Types].xml']=`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((n,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}${drawingOverrides.join('')}</Types>`;
 return zipStore(files);
}

// Naming profile verified against Nigerian order-file names. Other country profiles are unchanged.
const nigeriaFileNaming=d=>['nigeria','nijerya'].includes(clean(d.country).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i'));
const filePart=v=>clean(v).replace(/[<>:"/\\|?*\x00-\x1F]/g,'_').replace(/[. ]+$/g,'');
const nigeriaPiVariants=new WeakMap();
const formatFileDate=v=>{const m=clean(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'.'+m[2]+'.'+m[1]:clean(v)};
function nigeriaName(d,m,ext){
 const types={pi:'PROFORMA INVOICE',ci:'COMMERCIAL INVOICE',pl:'PACKING LIST - P',order:'SİPARİŞ FORMU',delivery:'İRSALİYE TR FATURA',instruction:'YÜKLEME TALİMATI',container:'CONTAINER LOADING'};
 if(!nigeriaFileNaming(d)||!types[m.kind]||d.__example)return null;
 const company=filePart(clean(d.company).toUpperCase()),ref=filePart(baseRef(d.reference).toUpperCase()),date=filePart(formatFileDate(m.date)),container=m.kind==='pl'?clean(m.title).match(/CONTAINER\s+(\d+)/i)?.[1]:null;
 const docType=types[m.kind]+(container?' - CONTAINER '+container:'');
 const tail=[ref,date,m.kind==='pi'?nigeriaPiVariants.get(d)||'':'',m.draft?'TASLAK':''].map(filePart).filter(Boolean);
 // Preserve the historical SIPARIS FORMU separator while keeping other segments consistent.
 const prefix=[company,'NIGERIA',docType].filter(Boolean).join(' - ');
 const name=prefix+(tail.length?(m.kind==='order'?'- ':' - ')+tail.join(' - '):'');
 return name.slice(0,220)+'.'+ext;
}
function piNameControl(d,k){
 if(k!=='pi'||!nigeriaFileNaming(d))return '';
 const v=nigeriaPiVariants.get(d)||'';
 return '<label class="bk-pi-name-control"><span>'+esc(ui('Dosya adı eki','Filename suffix'))+'</span><select data-bk-pi-name aria-label="'+esc(ui('Yalnızca dosya adı eki; belge içeriği değişmez','Filename suffix only; document content is unchanged'))+'">'+[['',ui('Standart','Standard')],['FORM M','FORM M'],['100%','100%']].map(([key,label])=>'<option value="'+esc(key)+'"'+(v===key?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>';
}
document.addEventListener('change',e=>{if(e.target.matches?.('[data-bk-pi-name]')&&docDraft&&isSales()){const v=e.target.value;if(['','FORM M','100%'].includes(v)){nigeriaPiVariants.set(docDraft,v);document.querySelectorAll('[data-bk-pi-name]').forEach(x=>x.value=v)}}});
const fileName=(d,m,ext)=>nigeriaName(d,m,ext)||[d.company,d.country,m.title,m.number,m.date].map(x=>clean(x).replace(/[<>:"/\\|?*\x00-\x1F]/g,'_')).filter(Boolean).join(' - ').slice(0,185)+'.'+ext;
function outputCellFmt(v,h){if(typeof v!=='number')return String(v??'');return new Intl.NumberFormat('en-US',{minimumFractionDigits:/amount|tutar|price|fiyat/i.test(h||'')?2:0,maximumFractionDigits:/amount|tutar/i.test(h||'')?2:/price|fiyat/i.test(h||'')?10:6}).format(v)}
function documentHTML(models,filename){
 const css=`@page{size:A4 portrait;margin:9mm}.doclogos{display:flex;justify-content:space-between;align-items:center;height:19mm;margin-bottom:3px;flex-shrink:0}.doclogo{width:44mm;height:16mm;object-fit:contain;object-position:left center;display:block}.rightlogo{width:19mm;height:16mm;object-fit:contain;object-position:right center}.signature-art{height:20mm;display:flex;align-items:center;justify-content:flex-end}.signature-art img{display:block;width:40mm;height:17mm;object-fit:contain;object-position:right center}.bagimage{width:32px;height:44px;object-fit:contain;display:block;margin:auto}article.order .bagimage{width:43px;height:57px}article.order td{font-size:9px;padding:2px 3px}article.order th{font-size:8px}article.order table th:nth-child(1){width:5%}article.order table th:nth-child(2){width:19%}article.order table th:nth-child(3){width:11%}article.order table th:nth-child(4){width:9%}article.order table th:nth-child(5){width:15%}article.order table th:nth-child(6){width:11%}article.order table th:nth-child(7){width:15%}article.order table th:nth-child(8){width:8%}article.order table th:nth-child(9){width:7%}.label-print{font-weight:bold;print-color-adjust:exact;-webkit-print-color-adjust:exact}*{box-sizing:border-box}body{font:10px Arial,sans-serif;color:#172b39;margin:0}article{width:100%;max-width:192mm;margin:0 auto 12mm;break-after:page}article:last-child{break-after:auto}header{border-bottom:1.5px solid #173449;padding-bottom:5px;margin-bottom:6px}h1{font-size:17px;margin:4px 0;text-align:center}h2{font-size:11px;margin:7px 0 4px;break-after:avoid}h3{margin:0;font-size:13px}.seller{font-size:10px;color:#445560;white-space:pre-wrap}.ref{font-size:10px;text-align:right;margin-top:4px;font-weight:bold}.meta{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;margin:5px 0 7px}.pair{display:grid;grid-template-columns:76px minmax(0,1fr);gap:4px;break-inside:avoid;white-space:pre-wrap;overflow-wrap:anywhere}.pair b{font-size:9px;color:#526570}.pair span{font-size:10px}table{border-collapse:collapse;width:100%;table-layout:fixed;margin-bottom:5px}th,td{border:1px solid #b9c3ca;padding:3px 4px;vertical-align:middle;text-align:center;white-space:pre-wrap;overflow-wrap:anywhere}th{background:#173449;color:white;font-size:9px;print-color-adjust:exact}td{font-size:10px}td.num{text-align:center}td.desc{text-align:left}table.invoice th:nth-child(1){width:8%}table.invoice th:nth-child(2){width:39%}table.invoice th:nth-child(3){width:14%}table.invoice th:nth-child(4){width:9%}table.invoice th:nth-child(5){width:14%}table.invoice th:nth-child(6){width:16%}thead{display:table-header-group}tr{break-inside:avoid}tr.total td{font-weight:bold;background:#eaf0f4;print-color-adjust:exact}.notes{margin:5px 0;font-size:9px;white-space:pre-wrap;overflow-wrap:anywhere}.notes div{margin:2px 0;break-inside:avoid}.signature{margin-top:4mm;text-align:right;font-size:10px;break-inside:avoid}.draft{font-weight:bold;color:#a14414;text-align:center;font-size:10px}.printbar{position:sticky;top:0;padding:9px;background:#eef2f5;margin-bottom:10px}.printbar button{padding:8px 16px;font:14px Arial}@media print{.printbar{display:none}article{margin:0}}`;
 const html=`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(filename)}</title><style>${css+referenceFormCSS+commercialPrintCSS+' .rf-signature-wrap{flex:0 0 50mm;text-align:center;break-inside:avoid}.rf-signature-wrap strong{display:block;font-size:9pt}.rf-preview-only{color:#a00}.rf-pi-tail{break-inside:avoid;page-break-inside:avoid}.rf-pi-totals{margin-top:-1px!important}.rf-pi tr{break-inside:avoid;page-break-inside:avoid}.rf-pi .rf-top{break-inside:avoid}'}</style></head><body><div class="printbar"><button onclick="window.print()">${models.every(m=>m.language==='en')?'Save as PDF / Print':'PDF olarak kaydet / Yazdır'}</button></div>${models.map(m=>m.referenceForm?referenceArticle(m):`<article class="normal ${esc(m.kind)}"><header><div class="doclogos">${assetURI(m.logo)?`<img class="doclogo" src="${esc(assetURI(m.logo))}" alt="Company logo">`:'<span></span>'}${assetURI(m.rightLogo)?`<img class="rightlogo" src="${esc(assetURI(m.rightLogo))}" alt="GMP+">`:'<span></span>'}</div><h3>${esc(m.seller)}</h3><div class="seller">${esc(m.sellerDetails)}</div><h1>${esc(m.title)}</h1>${m.draft?'<div class="draft">DRAFT / TASLAK — verify before issuing</div>':''}<div class="ref">No: ${esc(m.number||'—')} · ${esc(m.dateLabel||'Date')}: ${esc(m.date)}</div></header><div class="meta">${m.meta.map(([k,v])=>`<div class="pair"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('')}</div>${m.sections.map(s=>{const cells=(r,total=false)=>r.map((x,j)=>{const desc=/description|ürün.*(?:adı|açıklaması)|ürünler|product(?: code and name| name|s)?$|component|bileşen/i.test(s.headers[j]||'')||total&&j===0;const color=outputLabelColors[x?.labelColor];return `<td class="${desc?'desc':typeof val(x)==='number'?'num':''}${color?' label-print':''}"${color?` style="background:${color};color:#000"`:''}>${assetURI(x?.asset)?`<img class="bagimage" src="${esc(assetURI(x.asset))}" alt="Çuval">`:esc(outputCellFmt(val(x),s.headers[j]))}</td>`}).join('');return `${s.title?`<h2>${esc(s.title)}</h2>`:''}<table class="${['pi','ci'].includes(m.kind)?'invoice':''}"><thead><tr>${s.headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${s.rows.map(r=>typeof r[0]==='string'&&r[0].startsWith('Container no:')?`<tr class="total"><td colspan="${s.headers.length}">${esc(r[0])}</td></tr>`:`<tr>${cells(r)}</tr>`).join('')}${s.totals.map(r=>r.length>=4&&typeof r[0]==='string'&&r.slice(1,-1).every(x=>x===''||x===null||x===undefined)?`<tr class="total"><td class="desc" colspan="${r.length-1}">${esc(r[0])}</td><td class="num">${esc(outputCellFmt(val(r.at(-1)),s.headers.at(-1)))}</td></tr>`:`<tr class="total">${cells(r,true)}</tr>`).join('')}</tbody></table>`}).join('')}<div class="notes">${m.notes.map(([k,v])=>`<div><b>${esc(k)}:</b> ${esc(v)}</div>`).join('')}</div><div class="signature">${esc(m.signatureLabel||'Authorized signature / Kaşe ve imza')}<div class="signature-art">${assetURI(m.stamp)?`<img src="${esc(assetURI(m.stamp))}" alt="Company stamp / signature">`:''}</div></div></article>`).join('')}</body></html>`;
 return html;
}
// The application stays mounted. The native print sheet prints only an isolated copy
// of the approved document; no popup, navigation, or second authentication context.
let documentPrintState=null;
function closeDocumentPrint(){
 const s=documentPrintState;documentPrintState=null;if(!s)return;
 s.observer?.disconnect();clearTimeout(s.timer);document.documentElement.classList.remove('bk-document-print-active');
 s.host.remove();s.style.remove();if(document.title===s.filename)document.title=s.oldTitle;
 if(s.dialog.open)s.dialog.close();s.dialog.remove();
 if(s.focus?.isConnected&&session){try{s.focus.focus({preventScroll:true})}catch{}}
}
function closeFeedDocumentPrint(parent){if(documentPrintState?.parent===parent&&parent)closeDocumentPrint()}
function openDocumentPrint(html,filename,health=false,reportGuard=null,parentDialog=null){
 const report=typeof reportGuard==='function',nested=!!parentDialog,parentValid=()=>!nested||(report&&parentDialog.isConnected&&parentDialog.open&&parentDialog.classList.contains('bk-feed-dialog')),authorized=()=>!!session&&parentValid()&&(report?reportGuard():isSales()&&!!docDraft);
 if(!authorized()||[...document.querySelectorAll('dialog[open]')].some(d=>!nested||d!==parentDialog))return false;
 closeDocumentPrint();
 const owner=session.user?.id,source=docDraft,sourcePage=page,focus=document.activeElement,oldTitle=document.title;
 const parsed=new DOMParser().parseFromString(html,'text/html'),articles=[...parsed.querySelectorAll(report?'body > main':'body > article')],originalCSS=parsed.head.querySelector('style')?.textContent||'';
 if(!articles.length||!originalCSS)throw Error(ui('Belge hazırlanamadı.','Document could not be prepared.'));
 // Only the escaped, generated article markup is copied, never the old print toolbar.
 const pageRule=originalCSS.match(/@page\s*\{[^}]*\}/)?.[0]||'@page{size:A4 portrait;margin:9mm}';
 const printCSS=originalCSS.replace(/@page\s*\{[^}]*\}/g,'').replace(/\bbody\s*\{/g,':host{');
 const host=document.createElement('div');host.id='bkDocumentPrintRoot';
 const shadow=host.attachShadow({mode:'open'}),sheet=document.createElement('style');sheet.textContent=':host{display:block;background:#fff;color:#111;box-sizing:border-box;overflow:visible;max-width:none}'+printCSS;shadow.appendChild(sheet);
 for(const article of articles)shadow.appendChild(document.importNode(article,true));
 const style=document.createElement('style');style.id='bkDocumentPrintStyle';
 style.textContent='@media screen{#bkDocumentPrintRoot{display:none!important}}@media print{'+pageRule+'html.bk-document-print-active,html.bk-document-print-active body{display:block!important;height:auto!important;min-height:0!important;max-height:none!important;width:100%!important;margin:0!important;padding:0!important;overflow:visible!important;background:white!important;transform:none!important}html.bk-document-print-active body > :not(#bkDocumentPrintRoot){display:none!important}html.bk-document-print-active #bkDocumentPrintRoot{display:block!important;position:static!important;width:100%!important;max-width:none!important;height:auto!important;overflow:visible!important;margin:0!important;padding:0!important;box-shadow:none!important}html.bk-document-print-active dialog::backdrop{display:none!important}}';
 const returnText=nested?ui('Düzenlemeye dön','Return to editing'):ui('Uygulamaya dön','Return to app');
 const el=document.createElement('dialog');el.id='bkDocumentPrintDialog';el.className='bk-confirm-dialog bk-document-print-dialog';el.setAttribute('aria-labelledby','bkDocumentPrintTitle');
 el.innerHTML='<div class="bk-document-print-head"><button type="button" class="btn" data-print-close>‹ '+esc(returnText)+'</button><div class="bk-document-print-title"><b id="bkDocumentPrintTitle">'+esc(nested?ui('Belge önizleme','Document preview'):ui('PDF çıktısı','PDF output'))+'</b><small>'+esc(filename)+'</small></div><button type="button" class="btn primary" data-print-go disabled>'+esc(ui('PDF kaydet / Yazdır','Save PDF / Print'))+'</button></div><div class="bk-document-print-tools"><span role="status" data-print-status>'+esc(ui('Belge hazırlanıyor…','Preparing document…'))+'</span><button type="button" class="btn" data-print-zoom="fit">'+esc(ui('Sığdır','Fit'))+'</button><button type="button" class="btn" data-print-zoom="full">100%</button></div><div class="bk-document-print-scroll"><div class="bk-document-print-stage"><iframe title="'+esc(ui('Belge önizlemesi','Document preview'))+'" sandbox="allow-same-origin" referrerpolicy="no-referrer"></iframe></div></div><div class="bk-document-print-foot"><button type="button" class="btn" data-print-close>'+esc(returnText)+'</button></div>';
 const frame=el.querySelector('iframe'),scroller=el.querySelector('.bk-document-print-scroll'),stage=el.querySelector('.bk-document-print-stage'),go=el.querySelector('[data-print-go]'),status=el.querySelector('[data-print-status]');
 const s={dialog:el,parent:parentDialog,host,style,filename,oldTitle,focus,owner,source,observer:null,timer:null,full:false,height:1123};documentPrintState=s;
 const valid=()=>documentPrintState===s&&authorized()&&session.user?.id===owner&&page===sourcePage&&(report||docDraft===source)&&el.open;
 const layout=()=>{if(!valid())return;const scale=s.full?1:Math.min(1,Math.max(.2,(scroller.clientWidth-16)/794));frame.style.width='794px';frame.style.height=s.height+'px';frame.style.transform='scale('+scale+')';stage.style.width=Math.ceil(794*scale)+'px';stage.style.height=Math.ceil(s.height*scale)+'px'};
 const measure=()=>{if(!valid())return;try{const doc=frame.contentDocument;s.height=Math.max(1123,doc.documentElement.scrollHeight,doc.body.scrollHeight);layout()}catch{}};
 const ready=()=>{if(!valid())return;go.disabled=false;status.textContent=ui('PDF veya yazdırma seçenekleri cihazınızın ekranında açılır.','PDF and print options open in your device print sheet.')};
 frame.addEventListener('load',()=>{if(!valid())return;measure();try{for(const img of frame.contentDocument.images)if(!img.complete){img.addEventListener('load',measure,{once:true});img.addEventListener('error',measure,{once:true})}}catch{}});
 el.querySelectorAll('[data-print-close]').forEach(x=>x.onclick=closeDocumentPrint);
 el.querySelectorAll('[data-print-zoom]').forEach(x=>x.onclick=()=>{s.full=x.dataset.printZoom==='full';layout()});
 el.addEventListener('cancel',e=>{e.preventDefault();closeDocumentPrint()});
 el.addEventListener('close',()=>{if(documentPrintState===s)closeDocumentPrint()},{once:true});
 go.onclick=()=>{if(!valid()){closeDocumentPrint();return}if(go.disabled)return;try{window.print()}catch(e){status.textContent=ui('Yazdırma açılamadı. Tekrar deneyin.','Could not open the print sheet. Please retry.')}};
 try{
  document.head.appendChild(style);document.body.append(host,el);document.documentElement.classList.add('bk-document-print-active');document.title=filename;el.showModal();
  frame.srcdoc=report?html.replace('</head>','<style>@media screen{html{background:#dce4ec}body{padding:0}main{box-sizing:border-box;width:210mm;max-width:210mm;min-height:297mm;padding:10mm;background:white;margin:0 auto}.toolbar{display:none!important}}</style></head>'):previewHTML(html,health);layout();if(typeof ResizeObserver!=='undefined'){s.observer=new ResizeObserver(layout);s.observer.observe(scroller)}
  const imgs=[...shadow.querySelectorAll('img')],waiting=imgs.filter(i=>!i.complete).map(i=>new Promise(resolve=>{i.addEventListener('load',resolve,{once:true});i.addEventListener('error',resolve,{once:true})}));
  s.timer=setTimeout(ready,2500);Promise.allSettled(waiting).then(()=>{clearTimeout(s.timer);ready()});
 }catch(e){closeDocumentPrint();throw e}
 return true;
}
function printModels(models,filename){if(!session||!isSales()||!docDraft)return;openDocumentPrint(documentHTML(models,filename),filename,false)}
// Preview and printing share the exact same document markup. No external rendering service.
function previewHTML(html,health=false){
 const css=health?'body{padding:0}article{box-sizing:border-box;width:210mm;min-height:297mm;padding:12mm 13mm;background:#fff;margin:0 auto 6mm;box-shadow:0 1mm 3mm #182c3d22}':'body{padding:0}article{box-sizing:border-box;width:210mm;max-width:210mm;min-height:297mm;padding:9mm;background:#fff;margin:0 auto 6mm;box-shadow:0 1mm 3mm #182c3d22}';
 return html.replace('</head>','<style>@media screen{html{background:#dce4ec}'+css+'.bk-commercial-page{width:210mm;max-width:210mm;height:297mm;min-height:297mm;padding:9mm 12mm 10mm;margin:0 auto 6mm}.printbar,.toolbar{display:none!important}}</style></head>');
}
function closeDocPreview(){const el=document.getElementById('bkDocPreview');if(el?.open)el.close();el?.remove()}
function showDocPreview(kind,id='',containerIndex=null){
 if(!session||!isSales()||!docDraft||document.querySelector('dialog[open]'))return;
 const d=docDraft,owner=session.user?.id;let m,warnings=[],health=false,exportFn;
 if(kind==='health'){
  if(d.purpose==='proforma'||!isBirsenSeller(d))return;
  m=healthModel(d,id);warnings=healthWarn(d,id);health=true;exportFn=format=>healthExport(id,format);
 }else if(kind==='warranty'){
  if(d.purpose==='proforma'||!isBirsenSeller(d))return;
  const h=healthData(d),x=calcDoc(d).rows.find(x=>x.id===id);if(!x)return;
  const t=warrantyFor(x,h);if(!t){toast(ui('Önce garanti şablonunu seçin.','Select a warranty template first.'));return}
  m=warrantyModel(d,x,t,h);exportFn=format=>warrantyExport(id,format);
 }else{
  if(!availableTypes(d).some(([k])=>k===kind)||(d.purpose==='proforma'&&kind!=='pi'))return;
  m=docModel(d,kind,containerIndex);warnings=distinct([...warningsForDoc(d,kind),...modelIntegrity(d,m,containerIndex)]);exportFn=format=>exportDocument(kind,format,containerIndex);
 }
 if(warnings.length){m.draft=true;m.stamp=null}
 const key=kind==='health'||kind==='warranty'?kind+':'+id:containerIndex===null?kind:'pl:'+containerIndex;
 const commercial=isCommercialBrandDocument(d,m.kind);let sign=false,previewOK=false;const previewStamp=()=>{const b=brandSettings();return owner===session?.user?.id&&docDraft===d&&isSales()&&commercial&&b?.sellerKey==='birsen'&&b.stampApproved&&assetValid(b.stamp)&&!d.__example&&!d.archivedAt&&m.referenceForm?.artwork.stamp!==false?b.stamp:null};
 const canSign=()=>!!previewStamp(),canExportSign=()=>canSign()&&artworkEnabled(d,key)&&assetValid(outputArtAssets(d,m).stamp);sign=commercial&&artworkEnabled(d,key)&&canSign();
 const makeModel=()=>{const on=artworkEnabled(d,key);const model=applyOutputArtwork(d,[m],{logo:on,gmp:on,stamp:commercial?sign&&canExportSign():on})[0];if(commercial&&sign&&canSign()&&m.draft){model.stamp=previewStamp();model.previewOnlyStamp=true}return model};
 const tr=ui,el=document.createElement('dialog');el.id='bkDocPreview';el.className='bk-confirm-dialog bk-doc-preview';el.setAttribute('aria-labelledby','bkPreviewTitle');
 el.innerHTML='<div class="bk-confirm-head"><div class="bk-preview-title"><h2 id="bkPreviewTitle">'+esc(m.title)+'</h2><small>'+esc(m.number||d.reference||'')+' · A4 · '+esc(tr('Dikey','Portrait'))+'</small></div><button class="btn" type="button" data-preview-close aria-label="'+esc(tr('Kapat','Close'))+'">×</button></div><div class="bk-preview-toolbar"><label class="bk-export-art-toggle"><input type="checkbox" data-preview-art '+(artworkEnabled(d,key)?'checked':'')+'><span>'+esc(commercial?tr('Birsen logosu / dijital antet / kaşe-imza','Birsen logo / digital letterhead / stamp-signature'):tr('Logo / kaşe / imza','Logo / stamp / signature'))+'</span></label>'+'<button class="btn" type="button" data-preview-zoom="fit">'+esc(tr('Sayfaya sığdır','Fit width'))+'</button><button class="btn" type="button" data-preview-zoom="full">100%</button></div>'+(commercial?(m.draft||!canSign()?'<div class="bk-preview-warning">'+esc(m.draft?tr('TASLAK: Kaşe/imza yalnız görsel önizlemede gösterilebilir; eksikler tamamlanana kadar Excel/PDF kaşesizdir.','DRAFT: stamp/signature may be previewed visually only; Excel/PDF remains unsigned until all checks pass.'):tr('Bu belge için yetkili kaşe/imza kullanılamıyor.','Approved stamp/signature is unavailable for this document.'))+(warnings.length?' <span>'+esc(warnings.join(' · '))+'</span>':'')+'</div>':''):(m.draft?'<div class="bk-preview-warning">'+esc(tr('TASLAK: Kontrol veya onay bekleyen bilgiler var; kaşe/imza eklenmez.','DRAFT: review or approval is pending; stamp/signature is omitted.'))+'</div>':''))+'<div class="bk-preview-scroll"><div class="bk-preview-stage"><iframe title="'+esc(tr('A4 evrak önizlemesi','A4 document preview'))+'" sandbox="allow-same-origin" referrerpolicy="no-referrer"></iframe></div></div><div class="bk-confirm-foot"><span class="bk-preview-note">'+esc(tr('Belgenin güncel görünümü. Uzun belgelerin kesin sayfa sonları yazdırma ekranında belirlenir.','Current document layout. Exact page breaks for long documents are determined by the print dialog.'))+'</span><button class="btn" type="button" data-preview-close>'+esc(tr('Kapat','Close'))+'</button>'+(health&&id!=='annex'?'':'<button class="btn" type="button" data-preview-export="xlsx">Excel</button>')+'<button class="btn primary" type="button" data-preview-export="pdf">PDF</button></div>';
 const frame=el.querySelector('iframe'),stage=el.querySelector('.bk-preview-stage'),scroller=el.querySelector('.bk-preview-scroll');
 let full=false,resizeObserver=null,frameHeight=1123;
 const layout=()=>{if(!el.isConnected)return;const scale=full?1:Math.min(1,Math.max(.25,(scroller.clientWidth-22)/794));frame.style.width='794px';frame.style.height=frameHeight+'px';frame.style.transform='scale('+scale+')';stage.style.width=(794*scale)+'px';stage.style.height=(frameHeight*scale)+'px'};
 const update=()=>{previewOK=false;const buttons=[...el.querySelectorAll('[data-preview-export]')];buttons.forEach(x=>x.disabled=true);if(commercial)sign=artworkEnabled(d,key)&&canSign();try{const model=makeModel(),name=String(model.title||'Document');frameHeight=1123;frame.srcdoc=previewHTML(health?healthDocumentHTML([model],name):documentHTML([model],name),health);previewOK=true;buttons.forEach(x=>x.disabled=false)}catch(err){frameHeight=1123;frame.srcdoc='<!doctype html><html><body style="font:14px Arial;padding:32px"><h2>'+esc(tr('A4 sayfalama tamamlanamadı','A4 pagination could not be completed'))+'</h2><p>'+esc(String(err?.message||tr('Belge alanlarını kontrol edin.','Review the document fields.')).slice(0,300))+'</p><p>'+esc(tr('Belgeyi dışa aktarmadan önce düzenleyin.','Edit the document before exporting.'))+'</p></body></html>';if(commercial)sign=false}layout()};
 frame.addEventListener('load',()=>{try{const body=frame.contentDocument.body,doc=frame.contentDocument.documentElement;frameHeight=Math.max(1123,body.scrollHeight,doc.scrollHeight);layout();frame.contentDocument.querySelectorAll('img').forEach(img=>{if(!img.complete)img.addEventListener('load',()=>{frameHeight=Math.max(1123,body.scrollHeight);layout()},{once:true})})}catch{}});
 el.querySelectorAll('[data-preview-close]').forEach(x=>x.onclick=closeDocPreview);el.addEventListener('cancel',e=>{e.preventDefault();closeDocPreview()});el.addEventListener('close',()=>{resizeObserver?.disconnect();el.remove()},{once:true});
 el.querySelectorAll('[data-preview-zoom]').forEach(x=>x.onclick=()=>{full=x.dataset.previewZoom==='full';layout()});
 el.querySelector('[data-preview-art]').onchange=e=>{currentArtChoices(d).set(key,e.target.checked);if(commercial)sign=e.target.checked&&canSign();document.querySelectorAll('[data-export-art]').forEach(x=>{if(x.dataset.exportArt===key)x.checked=e.target.checked});update()};
 el.querySelectorAll('[data-preview-export]').forEach(x=>x.onclick=async()=>{if(!previewOK)return;const f=x.dataset.previewExport,approved=commercial&&sign&&canExportSign();closeDocPreview();if(owner!==session?.user?.id||docDraft!==d||!isSales())return;const intent=commercial?{doc:d,owner,key,snapshot:JSON.stringify(d),include:approved}:null;previewStampIntent=intent;try{await exportFn(f)}catch(err){toast(err.message)}finally{if(previewStampIntent===intent)previewStampIntent=null}});
 document.body.appendChild(el);el.showModal();if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(layout);resizeObserver.observe(scroller)}update();
}

function modelIntegrity(d,m,containerIndex=null){
 const c=calcDoc(d),tr=ui,issues=[],label=docTitle(m.kind),add=(ok,a,b)=>{if(!ok)issues.push(label+': '+tr(a,b))},val=x=>x&&typeof x==='object'&&'v'in x?x.v:x,n=x=>numeric(val(x)),sum=(rs,i)=>rs.reduce((a,r)=>a+(n(r[i])??0),0),eq=(a,b,t=.001)=>a!==null&&b!==null&&Math.abs(a-b)<=t,kind=m.kind,s=m.sections[0],selected=containerIndex===null?null:c.containers[containerIndex];
 if(!s)return [label+': '+tr('Belge tablosu yok.','Document table missing.')];
 add(m.number===docNo(d,kind)+(selected?'-'+selected.index:''),'Referans uyuşmuyor.','Reference mismatch.');
 add(m.date===dateOf(d,kind),'Belge tarihi uyuşmuyor.','Document date mismatch.');
 add(!d.company||m.meta.some(r=>r[1]===d.company),'Müşteri adı uyuşmuyor.','Customer mismatch.');
 for(const sec of m.sections){add(sec.rows.every(r=>r.length===sec.headers.length)&&sec.totals.every(r=>r.length===sec.headers.length),'Tablo satırı ve sütun sayısı uyuşmuyor.','Table row/column count mismatch.')}
 const rows=s.rows.filter(r=>typeof r[0]==='number'),expected=selected?selected.details:c.rows,last=s.totals?.at(-1)||[];
 const sameIdentity=(description,x)=>String(description??'').split('\n')[0]===x.name&&(!x.hs||String(description??'').includes('HS CODE: '+x.hs));
 if(kind==='pi'||kind==='ci'){
  const mt=d.invoiceUnit==='MT',f=mt?1000:1;
  add(rows.length===c.rows.length,'Ürün satırı sayısı uyuşmuyor.','Product line count mismatch.');
  for(let i=0;i<rows.length;i++){const x=c.rows[i],r=rows[i];if(!x)continue;add(sameIdentity(r[1],x)&&eq(n(r[2])*f,x.qty),'Ürün/HS/net kg satırı uyuşmuyor: '+x.name,'Product/HS/net kg mismatch: '+x.name);if(n(r[2])!==null&&n(r[4])!==null&&n(r[5])!==null)add(eq(round(n(r[2])*n(r[4])),n(r[5]),.005),'Birim fiyat × miktar, satır tutarıyla farklı: '+x.name,'Unit price × quantity differs from line amount: '+x.name);if(x.price!==null)add(eq(n(r[4]),x.price*f,.000001),'Birim fiyat siparişle farklı: '+x.name,'Unit price differs from order: '+x.name)}
  if(c.total!==null){const calculated=sum(rows,5)+c.freightRevenue;add(eq(calculated,c.total,.005)&&eq(n(last[5]),c.total,.005),'Belge genel toplamı ürün + navlun ile uyuşmuyor.','Document grand total differs from products plus freight.')}
 }else if(kind==='pl'){
  const net=selected?selected.net:c.net,bags=selected?selected.bags:c.bags,gross=selected?selected.gross:c.gross;
  add(eq(sum(rows,4),net)&&eq(n(last[4]),net),'Net kg toplamı uyuşmuyor.','Net weight total mismatch.');
  if(bags!==null)add(eq(sum(rows,3),bags)&&eq(n(last[3]),bags),'Çuval toplamı uyuşmuyor.','Bag total mismatch.');
  if(gross!==null)add(eq(sum(rows,5),gross,.02)&&eq(n(last[5]),gross,.02),'Brüt kg toplamı uyuşmuyor.','Gross weight total mismatch.');
  const groups=new Map();for(const x of expected){const key=x.name+'\n'+clean(x.hs);groups.set(key,(groups.get(key)||0)+n0(x.qty))}
  for(const [key,qty] of groups){const [name,hs]=key.split('\n');add(eq(rows.filter(r=>sameIdentity(r[1],{name,hs})).reduce((a,r)=>a+(n(r[4])??0),0),qty),'Ürün/HS/miktar uyuşmuyor: '+name,'Product/HS/quantity mismatch: '+name)}
 }else if(kind==='order'||kind==='delivery'){
  add(rows.length===c.rows.length&&eq(sum(rows,2),c.net),'Ürün adedi veya net kg uyuşmuyor.','Line count or net weight mismatch.');
  rows.forEach((r,i)=>{const x=c.rows[i];if(!x)return;add(r[1]===x.name&&eq(n(r[2]),x.qty),'Ürün/miktar uyuşmuyor: '+x.name,'Product/quantity mismatch: '+x.name);if(kind==='delivery')add(String(r[8]||'')===String(x.hs||'')&&(x.price===null||eq(n(r[4]),x.price,.000001)),'HS/fiyat uyuşmuyor: '+x.name,'HS/price mismatch: '+x.name);else if(!isBulk(d))add(eq(n(r[4]),x.bags)&&r[3]===x.bag&&String(r[6]?.labelColor||'')===String(x.labelColor||''),'Çuval/etiket uyuşmuyor: '+x.name,'Bag/label mismatch: '+x.name)});
  if(kind==='delivery'&&c.itemTotal!==null)add(eq(sum(rows,5),c.itemTotal,.005),'Satır tutarları uyuşmuyor.','Line amount total mismatch.');
 }else if(kind==='instruction'){
  add(eq(m.referenceForm?.loadingNet??sum(s.rows,5),c.net),'Yükleme net kg toplamı uyuşmuyor.','Loading net weight mismatch.');
  if(c.bags!==null)add(eq(sum(s.rows,5),c.bags),'Yükleme çuval toplamı uyuşmuyor.','Loading bag count mismatch.');
  if(c.gross!==null)add(eq(sum(s.rows,7),c.gross,.05),'Yükleme brüt kg toplamı uyuşmuyor.','Loading gross weight mismatch.');
 }else if(kind==='container'){
  add(eq(sum(s.rows,5),c.net)&&eq(n(last[5]),c.net),'Konteyner dağılımı ve toplam satırı sipariş miktarına eşit değil.','Container allocation and total row differ from order weight.');
  if(c.bags!==null)add(eq(sum(s.rows,4),c.bags)&&eq(n(last[4]),c.bags),'Konteyner çuval dağılımı veya toplamı uyuşmuyor.','Container bag allocation or total mismatch.');
  if(c.gross!==null)add(eq(sum(s.rows,6),c.gross,.05)&&eq(n(last[6]),sum(s.rows,6),.005),'Konteyner brüt ağırlık toplamı uyuşmuyor.','Container gross weight total mismatch.');
  if(c.containers.every(x=>x.capacity!==null))add(eq(n(last[3]),sum(s.rows,3)),'Konteyner kapasite toplamı uyuşmuyor.','Container capacity total mismatch.');
 }
 return distinct(issues);
}
function assistantAudit(){
 if(!isSales()||page!=='documents'||!docDraft||drawer)return null;
 const d=docDraft,c=calcDoc(d),kinds=d.purpose==='proforma'?[['pi','PROFORMA INVOICE']]:availableTypes(d);
 const results=kinds.map(([k,title])=>{let errors=warningsForDoc(d,k);try{errors=distinct([...errors,...modelIntegrity(d,docModel(d,k))])}catch(e){errors.push(ui('Belge modeli oluşturulamadı: ','Document model failed: ')+e.message)}return {title,errors}});
 if(d.purpose!=='proforma'){
  const general=distinct([...integrityIssues(d,'all',c),...c.warnings]);results.push({title:ui('Genel sipariş ve yükleme','General order and loading'),errors:general});
  const rule=countryRule(d),errors=[];if(rule.formM&&!clean(d.formM))errors.push('Form M numarasını teyit edin.');if(rule.baNumber&&!clean(d.baNumber))errors.push('BA numarasını teyit edin.');if(rule.health){for(const k of ['permit','annex'])errors.push(...healthWarn(d,k));if(!healthRecord())errors.push('Sağlık belgesi şablonu bulunamadı.')}if(rule.formM||rule.baNumber||rule.health)results.push({title:'Ülke kuralları / sağlık başvurusu',errors:distinct(errors)});
 }
 const fields=d.archivedAt&&!archiveEditMode?[]:documentFieldIssues(d,d.purpose==='proforma'?'confirm':'ready');
 return {reference:d.reference||'',company:d.company||'',purpose:d.purpose,net:c.net,gross:c.gross,bags:c.bags,total:c.total,currency:d.currency,results,fields,example:!!d.__example};
}
function runDocumentAudit(){
 const d=docDraft;if(!d)return;if(!d.archivedAt){validationOrder=d.id;validationMode='ready';paintDocumentIssues();}const kinds=d.purpose==='proforma'?[['pi','PROFORMA INVOICE']]:availableTypes(d),c=calcDoc(d);
 const results=kinds.map(([k,title])=>{let errors=warningsForDoc(d,k);try{errors=distinct([...errors,...modelIntegrity(d,docModel(d,k))])}catch(e){errors.push(ui('Belge oluşturma hatası: ','Document generation error: ')+e.message)}return {k,title,errors}});
 const general=d.purpose==='proforma'?[]:integrityIssues(d,'all',c),total=results.reduce((a,r)=>a+r.errors.length,0)+general.length;
 const dialog=makeV33Dialog(ui('Otomatik evrak kontrolü','Automatic document check'),`<div class="callout ${total?'bk-warn':'bk-ready'}"><b>${esc(total?ui('Kontrol gereken alanlar var.','Some fields require review.'):ui('Otomatik kontroller başarılı.','Automatic checks passed.'))}</b><p>${esc(ui('Kontrol, mevcut sipariş verileri ve oluşturulan belge modelleri üzerindedir; dışarıdan alınan veya imzalı evrakları doğrulamaz.','Checks cover current order data and generated document models; external or signed files are not verified.'))}</p></div><div class="bk-audit-docs">${results.map(r=>`<details ${r.errors.length?'open':''}><summary><b>${esc(r.title)}</b> · ${esc(r.errors.length?ui(r.errors.length+' kontrol',''+r.errors.length+' checks'):ui('Uygun','Passed'))}</summary>${r.errors.length?'<ul>'+r.errors.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>':''}</details>`).join('')}${general.length?'<details open><summary>'+esc(ui('Genel sipariş kontrolü','General order checks'))+'</summary><ul>'+general.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul></details>':''}</div>`);
}
function referenceExportWarning(d){return d.purpose==='proforma'?ui('Proforma numarası eksik. Numara girilene kadar yalnızca TASLAK çıktı alınabilir.','Proforma number missing. Only a DRAFT can be exported until a reference is entered.'):ui('Sipariş referans numarası eksik.','Order reference number missing.')}
function exportRequiredFields(d,models,c=calcDoc(d)){
 const issues=[],draftPI=d.purpose==='proforma'&&models.length>0&&models.every(m=>m.kind==='pi');
 if(!clean(d.company))issues.push({selector:'[data-df="company"]',message:ui('Firma adı eksik.','Company name missing.')});
 if(!c.rows.some(x=>clean(x.name)))issues.push({selector:'[data-bk="doc-add-item"]',message:ui('En az bir ürün adı gerekli.','At least one named product is required.')});
 if(!draftPI&&!clean(baseRef(d.reference)))issues.push({selector:'[data-df="reference"]',message:referenceExportWarning(d)});
 return issues;
}
async function approveExport(d,models,checks){
 if([...document.querySelectorAll('[data-v37-alloc]')].some(x=>!x.validity.valid)){toast(ui('Önce konteyner miktarındaki geçersiz girişi düzeltin.','Correct invalid container quantities first.'));return false}
 const required=exportRequiredFields(d,models);
 if(required.length){
  if(!d.archivedAt){validationOrder=d.id;validationMode='ready';paintDocumentIssues();focusDocumentField(document.querySelector(required[0].selector));}
  throw Error(required.map(x=>x.message).join(' '));
 }
 const missingRef=!clean(baseRef(d.reference)),warnings=distinct([...checks,...(missingRef?[referenceExportWarning(d)]:[])]);if(warnings.length){if(!d.archivedAt){validationOrder=d.id;validationMode='ready';paintDocumentIssues();}if(!await panelConfirm(ui('Aşağıdaki bilgiler eksik veya birbiriyle uyuşmuyor. Belge yalnızca TASLAK işaretiyle ve kaşesiz oluşturulabilir. Resmî gönderimden önce kontrolleri tamamlayın.','The following fields are missing or inconsistent. Documents can only be exported as an unstamped DRAFT. Complete the checks before official use.')+'\n\n'+warnings.join('\n'),{title:ui('Evrak kontrolü: eksik bilgiler','Document check: incomplete data'),accept:ui('Taslak çıktı al','Export draft'),...(missingRef?{cancel:ui('Referans gir','Enter reference')}: {})})){
  if(missingRef&&!d.archivedAt&&docDraft===d)focusDocumentField(document.querySelector('[data-df="reference"]'));return false;
 }for(const m of models){m.draft=true;m.stamp=null}}
 return true;
}
async function exportDocument(kind,format,containerIndex=null){
 if(!isSales()||!docDraft||(docDraft.purpose==='proforma'&&kind!=='pi')||!availableTypes(docDraft).some(([k])=>k===kind))return;
 const d=docDraft,sourceSnapshot=JSON.stringify(d);let m=docModel(d,kind,containerIndex);const warnings=[...warningsForDoc(d,kind),...modelIntegrity(d,m,containerIndex)];if(!await approveExport(d,[m],warnings)||JSON.stringify(d)!==sourceSnapshot)return;const prepared=await confirmDigitalStamp(d,[m],containerIndex===null?kind:'pl:'+String(containerIndex));if(!prepared)return;[m]=prepared;
 if(format==='xlsx'){download(makeDocBook(await prepareCommercialXlsxModels([m])),fileName(d,m,'xlsx'),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');toast(ui('Excel oluşturuldu.','Excel created.'))}else printModels([m],fileName(d,m,'pdf'));
}

// ZIP names are intentionally compact: Windows extracts archives into an
// additional folder, and Office limits the total path (not just the filename).
const zipNamePart=(v,max)=>filePart(v).slice(0,max).replace(/[\uD800-\uDBFF]$/,'').replace(/[. ]+$/g,'');
function zipEntryName(d,m){
 const types={pi:'PROFORMA',ci:'COMMERCIAL',pl:'PACKING',order:'SIPARIS',delivery:'IRSALIYE',instruction:'YUKLEME',container:'CONTAINER'};
 return [types[m.kind]||'EVRAK',zipNamePart(baseRef(d.reference),16),m.draft?'TASLAK':''].filter(Boolean).join(' - ')+'.xlsx';
}
function zipBundleName(d,models){
 return ['EVRAK',zipNamePart(d.company,12),zipNamePart(baseRef(d.reference),16),zipNamePart(formatFileDate(d.invoiceDate||d.orderDate),10),models.some(m=>m.draft)?'TASLAK':''].filter(Boolean).join(' - ')+'.zip';
}

async function exportSeparateZip(){
 if(!isSales()||!docDraft||!session||docDraft.purpose==='proforma')return;
 const d=docDraft,uid=session.user?.id,sourceSnapshot=JSON.stringify(d);
 let models=availableTypes(d).map(([k])=>docModel(d,k));
 if(!models.length)return;
 const warnings=[...integrityIssues(d,'all'),...models.flatMap(m=>[...warningsForDoc(d,m.kind),...modelIntegrity(d,m)])];
 if(!await approveExport(d,models,warnings)||JSON.stringify(d)!==sourceSnapshot)return;
 models=await confirmDigitalStamp(d,models,'all');if(!models)return;
 const files=Object.create(null);let bytes=0;
 for(const m of models){
  if(!isSales()||session?.user?.id!==uid||docDraft!==d)return;
  const name=zipEntryName(d,m),book=makeDocBook(await prepareCommercialXlsxModels([m])),data=new Uint8Array(await book.arrayBuffer());
  bytes+=data.byteLength;if(bytes>100*1024*1024)throw Error(ui('ZIP boyutu 100 MB sınırını aşıyor. Belgeleri ayrı indirin.','ZIP exceeds 100 MB. Download documents separately.'));
  if(Object.hasOwn(files,name))throw Error(ui('İki evrak aynı dosya adını aldı; ayrı indirin.','Duplicate filename. Download documents separately.'));
  files[name]=data;
 }
 if(!isSales()||session?.user?.id!==uid||docDraft!==d)return;
 const bundle=zipBundleName(d,models);
 download(zipStore(files),bundle,'application/zip');toast(ui(models.length+' ayrı Excel evrakı ZIP paketinde oluşturuldu.',models.length+' separate Excel documents prepared in ZIP.'));
}
async function exportAll(format){
 if(!isSales()||!docDraft||docDraft.purpose==='proforma')return;const d=docDraft,sourceSnapshot=JSON.stringify(d);let models=availableTypes(d).map(([k])=>docModel(d,k));const warnings=[...integrityIssues(d,'all'),...models.flatMap(m=>[...warningsForDoc(d,m.kind),...modelIntegrity(d,m)])];if(!await approveExport(d,models,warnings)||JSON.stringify(d)!==sourceSnapshot)return;models=await confirmDigitalStamp(d,models,'all');if(!models)return;
 if(format==='xlsx')download(makeDocBook(await prepareCommercialXlsxModels(models)),fileName(d,{title:'EVRAK SETİ',number:d.reference,date:d.invoiceDate},'xlsx'),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');else printModels(models,fileName(d,{title:'EVRAK SETİ',number:d.reference,date:d.invoiceDate},'pdf'));
}
function exportInternal(){if(!isSales()||!docDraft)return;const d=docDraft,c=calcDoc(d);const m={kind:'internal',title:'DAHİLİ MALİYET VE KÂR',sheet:'Maliyet ve Kâr',number:d.reference,date:d.invoiceDate,seller:d.sellerName,sellerDetails:'',logo:outputArtAssets(d,{kind:'internal',draft:true}).logo,rightLogo:outputArtAssets(d,{kind:'internal',draft:true}).gmp,signatureLabel:ui('Dahili maliyet raporu · İmzasız','Internal cost report · Unsigned'),meta:[['Müşteri',d.company],['Para birimi',d.currency],['Dahili kullanım','Müşteri ile paylaşılmamalıdır']],sections:[{title:'ÜRÜN MALİYETİ',headers:['No','Ürün','Kg','Satış / kg','Maliyet / kg','Satış','Maliyet','Brüt fark'],rows:c.rows.map((x,i)=>[i+1,x.name,x.qty,x.price,x.cost,formula(x.amount,ctx=>`ROUND(C${ctx.row}*D${ctx.row},2)`),x.costAmount===null?null:formula(x.costAmount,ctx=>`ROUND(C${ctx.row}*E${ctx.row},2)`),x.amount!==null&&x.costAmount!==null?formula(round(x.amount-x.costAmount),ctx=>`F${ctx.row}-G${ctx.row}`):null]),totals:[]}],notes:[['Satış',c.total],['Ürün maliyeti',c.productCost],['Gerçek navlun',d.freightCost],['Sigorta',d.insuranceCost],['Diğer masraflar',d.otherCost],['Toplam maliyet',c.totalCost],['Kâr',c.profit],['Marj %',c.margin],['Tahsilat',c.paid],['Kalan alacak',c.outstanding]],landscape:false,draft:!c.costComplete};download(makeDocBook([m]),fileName(d,m,'xlsx'),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
function salesExport(){if(!isSales())return;const history=docHistoryTab==='history',rows=state.documents.filter(d=>d.purpose!=='proforma'&&(commercialSource(d)?.currency||d.currency)===salesCurrency&&(history?!!d.archivedAt:!d.archivedAt)&&matchesHistory(d)).map(d=>{const c=calcDoc(d),a=commercialSource(d);return[d.reference,d.company,d.country,d.orderDate||d.invoiceDate,a?.currency||d.currency,numeric(a?.netKg)??c.net,c.itemTotal,c.freightRevenue,numeric(a?.total)??c.total,c.paid,c.outstanding,d.status]});if(history)for(const x of historicalSourceOrders().filter(x=>x.currency===salesCurrency&&historySourceMatch(x))){const z=window.BKReports.salesLineTotals([x])[0];rows.push([x.ref,x.customer,x.country,x.date,x.currency,x.qty,z.product,z.extra,x.sale,null,null,x.status])}rows.sort((a,b)=>String(b[3]).localeCompare(String(a[3])));csvLikeExport('Satış',['Referans','Firma','Ülke','Tarih','Para birimi','Net kg','Ürün toplamı','Ek bedel','Satış toplamı','Tahsilat','Alacak','Durum'],rows,'SATIŞ')}
async function docToLogistics(){
 if(!isSales()||!docDraft||docDraft.archivedAt||docDraft.purpose!=='order'||saveBusy)return;
 if(docDraft.__example){toast('Örnek sipariş lojistiğe aktarılmaz.');return}
 if(docDirty||docRev===null){toast(ui('Önce evrak dosyasını kaydedin.','Save the document first.'));return}
 const d=docDraft;
 let linked=state.orders.find(o=>o.id===d.sourceOrderId&&o.sourceDocumentId===d.id);
 if(!linked||d.logisticsLinkIssue){
  try{saveBusy=true;const saved=await saveRecord('documents',deep(d),false,docRev);docRev=revisionMap.get(rk('documents',d.id));if(saved?.payload){d.sourceOrderId=saved.payload.sourceOrderId||'';if(saved.payload.logisticsLinkIssue)d.logisticsLinkIssue=saved.payload.logisticsLinkIssue;else delete d.logisticsLinkIssue}linked=state.orders.find(o=>o.id===d.sourceOrderId&&o.sourceDocumentId===d.id);render()}
  catch(e){toast(e.message);return}finally{saveBusy=false}
 }
 if(d.logisticsLinkIssue){toast(ui('Birden fazla veya başka evraka bağlı lojistik kaydı bulundu. Mükerrer kayıt oluşturmamak için bağlantıyı kontrol edin.','Conflicting logistics records found. Resolve the link to prevent duplicates.'));return}
 if(!linked){toast(ui('Lojistik kaydı okunamadı. Güncelle düğmesine basın.','Unable to read the logistics record. Refresh the panel.'));return}
 requestDocExit(()=>{page='orders';filters={};render();openDrawer('orders',linked)});
}

function xlsxMap(zip,name){
 const wb=parseXml(zip['xl/workbook.xml']),rels=parseXml(zip['xl/_rels/workbook.xml.rels']);const targetMap=Object.fromEntries([...rels.getElementsByTagName('Relationship')].map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]));
 const s=[...wb.getElementsByTagName('sheet')].find(x=>x.getAttribute('name')===name);if(!s)return {};
 const rid=s.getAttribute('r:id')||s.getAttributeNS(R,'id'),target=targetMap[rid];if(!target)return {};
 const path=target.startsWith('/')?target.slice(1):target.startsWith('xl/')?target:'xl/'+target.replace(/^\.\//,'');const xmlData=zip[path];if(!xmlData)return {};
 const strings=zip['xl/sharedStrings.xml']?[...parseXml(zip['xl/sharedStrings.xml']).getElementsByTagName('si')].map(x=>[...x.getElementsByTagName('t')].map(v=>v.textContent).join('')):[];
 const out={};for(const cell of parseXml(xmlData).getElementsByTagName('c')){const t=cell.getAttribute('t'),v=cell.getElementsByTagName('v')[0]?.textContent??'',ref=cell.getAttribute('r');out[ref]=t==='s'?strings[Number(v)]??'':t==='inlineStr'?[...cell.getElementsByTagName('t')].map(x=>x.textContent).join(''):v}return out;
}
function dateFromExcel(v){if(!clean(v))return '';if(/^\d{4}-\d{2}-\d{2}/.test(v))return String(v).slice(0,10);const n=numeric(v);if(n!==null&&n>0&&n<100000){const date=new Date(Date.UTC(1899,11,30)+Math.floor(n)*86400000);return date.toISOString().slice(0,10)}const m=String(v).match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''}
async function importLegacy(file){
 if(!file||!isSales())return;if(file.size>20*1024*1024)throw Error('Dosya 20 MB sınırını aşıyor.');
 const zip=await readZip(await file.arrayBuffer()),p=xlsxMap(zip,'CONTROL PANEL'),pi=xlsxMap(zip,'PROFORMA INVOICE'),ci=xlsxMap(zip,'COMMERCIAL INVOICE'),of=xlsxMap(zip,'SİPARİŞ FORMU'),cl=xlsxMap(zip,'CONTAINER LOADING');
 if(!p.B3&&!p.B14)throw Error('CONTROL PANEL sayfası okunamadı. Orijinal BIRSEN KIMYA CONTROLLER XLSM dosyasını seçin.');
 const d=defaultDoc();const map={company:'B3',address:'B4',country:'B5',city:'B6',taxId:'B7',person:'B8',email:'B9',website:'B10',phone:'B11',mobile:'B12',reference:'B14',currency:'B19',payment:'B21',incoterm:'B22',validity:'B23',shipmentTime:'B24',origin:'B27',loadingPort:'E3',port:'E4',vessel:'E5',booking:'E6',bankName:'E8',swift:'E9',iban:'E10',bankCurrency:'E11',batch:'E13',pallet:'E16',freightCost:'E17',packageKg:'E18',grossFactor:'E19',unitCount:'E20',packageType:'E21',shippingMethod:'E23',fobOverride:'G16',freightRevenue:'G17',containerCount:'G18',containerType:'G19',shippingIncoterm:'G20',manualTotal:'G21',netLimitMt:'G22'};
 for(let [k,a] of Object.entries(map))if(clean(p[a])!=='')d[k]=clean(p[a]);for(const [k,a] of [['orderDate','B15'],['invoiceDate','B18'],['productionDate','E14'],['expiryDate','E15']]){const date=dateFromExcel(p[a]);if(date)d[k]=date}
 for(const k of ['packageKg','grossFactor','containerCount','unitCount','freightCost','fobOverride','freightRevenue','manualTotal','netLimitMt'])if(numeric(d[k])!==null)d[k]=numeric(d[k]);
 if(!currencies.includes(d.currency))d.currency='USD';d.bankReviewed='Kontrol edilmedi';d.items=[];
 const count=Math.min(30,Math.max(0,Math.trunc(numeric(p.B1)??30)));
 for(let i=0;i<count;i++){const r=18+i,quantity=clean(pi['C'+r]),price=clean(pi['E'+r]);let desc=clean(pi['B'+r]);let title=desc.split(/HS\s*CODE\s*:/i)[0].trim();
 if(title.length<2&&clean(ci['B'+r])){desc=clean(ci['B'+r]);title=desc.split(/HS\s*CODE\s*:/i)[0].trim()}
 if(!quantity&&!price&&title.length<2)continue;
 if(!quantity&&!price)continue;
 const hs=desc.match(/HS\s*CODE\s*:\s*([^\r\n]+)/i)?.[1]?.trim()||'';
 d.items.push({...blankItem(),name:title,hs:hs||DEFAULT_HS_CODE,qty:quantity,price,bag:of['E'+(7+i)]||'',label:of['G'+(7+i)]||title,batch:of['H'+(7+i)]||''})
 }
 if(!d.items.length)d.items=[blankItem()];fillDefaultHS(d);matchPackaging(d,false);fitContainers(d);d.containers=d.containers.map((x,i)=>({...x,number:cl['B'+(9+i)]||'',seal:cl['C'+(9+i)]||'',limit:cl['D'+(9+i)]||''}));
 if(docDirty&&!await panelConfirm('Kaydedilmemiş değişikliklerin yerine XLSM taslağı açılsın mı?'))return;
 rememberDocumentOrigin();docDraft=d;docRev=null;docDirty=true;docTab='main';page='documents';render();toast('XLSM bilgileri taslak olarak açıldı. Ürün adları, miktarlar, banka ve taşıma bilgilerini doğrulamadan kaydetmeyin.');
}
function pickWorkbook(){const input=document.createElement('input');input.type='file';input.accept='.xlsm,.xlsx';input.onchange=async()=>{try{await importLegacy(input.files[0])}catch(e){toast(e.message)}};input.click()}
function handleDocInput(el){
 if(!docDraft)return;
 if(el.dataset.df==='currency'||el.dataset.df==='packingMode'||el.dataset.df==='allocationMode')return;
 docDraft.signatureApproved=false;const sign=$('#bkSignApproved');if(sign)sign.checked=false;
 if(docDraft.health&&(el.dataset.di!==undefined||['company','country','address','reference','packageKg','packageType','grossFactor','productionDate','expiryDate','batch','origin','port','packingPort','shippingMethod'].includes(el.dataset.df))){docDraft.health.reviewed=false;if(el.dataset.di!==undefined)docDraft.health.warranties={};if(el.dataset.df==='country')docDraft.health.country=upperCountry(el.value);if(el.dataset.df==='productionDate'&&el.value)docDraft.health.productionYear=el.value.slice(0,4);}
 if(el.dataset.df!==undefined){let k=el.dataset.df;docDraft[k]=el.value;if(['bankName','iban','swift','bankCurrency','bankBranch','sellerName'].includes(k)){docDraft.bankReviewed='Kontrol edilmedi';const el=$('[data-df="bankReviewed"]');if(el)el.value='Kontrol edilmedi'}if(k==='country'&&$('#docPorts'))$('#docPorts').innerHTML=portsFor(el.value,'').map(x=>`<option value="${esc(x)}">`).join('');if(k==='containerCount')return updateDocCalc();if(k==='allocationMode'){updateDocCalc();return;}updateDocCalc()}
 else if(el.dataset.di!==undefined&&el.dataset.ik!=='productId'){let i=Number(el.dataset.di);if(docDraft.items[i]){docDraft.items[i][el.dataset.ik]=el.value;if(['price','cost'].includes(el.dataset.ik)){const k=el.dataset.ik;docDraft.items[i][k+'Scope']=null;docDraft.items[i][k+'Reference']=null;}updateDocCalc()}}
 else if(el.dataset.ci!==undefined){const i=Number(el.dataset.ci);if(docDraft.containers[i]){docDraft.containers[i][el.dataset.ck]=el.value;updateDocCalc()}}
}
function beforeNavigate(p){
 if(page==='documents'&&p!=='documents'&&archiveSelection){archiveSelection=null;docReturnView=null}
 if(page==='documents'&&p!=='documents'&&docDraft){if(docDirty){requestDocExit(()=>{docReturnView=null;navigate(p)});return false}docDraft=null;docDirty=false;docRev=null;docReturnView=null}
 if(['crm','documents','products'].includes(p)&&!isSales())return false;return true
}
function clear(){archiveSelection=null;repeatPending=false;sourceHistoryMemo=null;document.getElementById('bkSourceHistoryDialog')?.remove();productDetailId='';docReturnView=null;crmCustomerId='';crmCountry='';crmRegion='';crmStatus='';crmTab='customers';crmMemoryPrefs.clear();offlineRestoreBlockedId='';closeDocumentPrint();archiveEditMode=false;validationOrder=null;validationMode=null;closeDocPreview();closeGgbsPreview();outputArtChoices.clear();outputArtOrder=null;const outputOptions=document.getElementById('bkExportOptionsDialog');if(outputOptions?.open)outputOptions.close();outputOptions?.remove();document.getElementById('bkBagImageDialog')?.remove();window.BKHelp?.closeAll();endGuide(false);document.getElementById?.('bkV33Dialog')?.remove();document.getElementById?.('bkExitDialog')?.remove();document.getElementById?.('bkCalcDialog')?.remove();docDraft=null;docDirty=false;docRev=null;docQuery='';docHistoryTab='quotes';docHistoryCountry='';crmQuery='';productQuery='';catalogCountry=''}
function canRefresh(){return !document.getElementById('bkDocumentPrintDialog')&&!document.getElementById('bkDocPreview')&&!document.getElementById('bkExportOptionsDialog')&&!document.getElementById('bkBagImageDialog')&&!document.getElementById('bkCalcDialog')&&!document.getElementById('bkExitDialog')&&!window.BKHelp?.isOpen()&&guideStep<0&&!document.getElementById?.('bkV33Dialog')&&!(page==='documents'&&(docDraft||archiveSelection))}
document.addEventListener('input',e=>{const el=e.target;if(drawer?.type==='products'&&el.name==='name'){const code=$('#editForm [name="code"]'),label=$('#editForm [name="label"]'),old=drawer.lastAutoProductName??drawer.original.name??'';if(code&&(!code.value||code.value===old))code.value=el.value;if(label&&(!label.value||label.value===old))label.value=el.value;drawer.lastAutoProductName=el.value}if(el.matches?.('[data-df],[data-di],[data-ci]'))handleDocInput(el);if(el.dataset.v37Alloc!==undefined&&docDraft)updateAllocation(el);if(el.dataset.allocContainer!==undefined&&docDraft){const x=docDraft.containers[Number(el.dataset.allocContainer)];if(x){x.allocations=x.allocations||{};x.allocations[el.dataset.allocItem]=el.value;updateDocCalc()}}if(drawer?.type==='orders'&&el.name==='transitDays')updateTransit('transitDays');if(el.name==='country_custom'&&drawer){updateComboList('port',portsFor(getCombo('country'),''),'',drawer.type!=='quotes');updateQuoteChoice()}});
document.addEventListener('change',async e=>{
 const el=e.target;
 if(drawer?.type==='products'&&el.name==='bag'){const holder=$('#bkGeneralBagPreview');if(holder)holder.innerHTML=bagPreview(el.value)}
 if(el.id==='bkLabelsReleased'&&docDraft){if(el.checked&&!await panelConfirm(ui('Bu işlem etiket rezervasyonunu kapatır. Fiziksel stok otomatik değişmez. Yalnızca kullanılan etiketler fiziksel sayımdan düşüldüyse onaylayın.','This closes the label reservation. Physical inventory does not change automatically. Confirm only after used labels have been deducted from the physical count.'),{title:ui('Etiket rezervasyonunu kapat','Close label reservation'),accept:ui('Fiziksel sayım güncellendi','Physical count updated')})){el.checked=false;return}docDraft.labelsReleased=el.checked;docDirty=!docDraft.__example;render();return}
 if(el.id==='docHistoryCountry'){docHistoryCountry=el.value;docQuery=$('#docSearch')?.value||docQuery;render();return}
 if(el.dataset.exportArt&&docDraft){currentArtChoices(docDraft).set(el.dataset.exportArt,el.checked);document.querySelectorAll('[data-export-art]').forEach(x=>{if(x.dataset.exportArt===el.dataset.exportArt)x.checked=el.checked});return}
 if(el.dataset.docLanguage&&docDraft){docDraft.docLanguages={...(docDraft.docLanguages||{}),[el.dataset.docLanguage]:el.value};docDraft.signatureApproved=false;docDirty=!docDraft.__example&&!docDraft.archivedAt;render();return}
 if(el.dataset.df==='packingMode'&&docDraft){await changePackingMode(el.value);return}
 if(el.id==='bkDocPurpose'&&docDraft){return}
 if(el.id==='catalogCountry'){catalogCountry=el.value;productQuery=$('#productSearch')?.value||productQuery;render();return}
 if(el.id==='bkSellerProfile'&&docDraft){if(el.value)await switchSeller(el.value);return}
 if(el.dataset.df==='currency'&&docDraft){await switchCurrency(el.value);return}
 if(el.id==='bkSignApproved'&&docDraft){docDraft.signatureApproved=el.checked;docDirty=!docDraft.__example;return}
 if(el.dataset.df==='country'&&docDraft){handleDocInput(el);reviewPriceScope(docDraft);matchPackaging(docDraft,false);render();return}
 if(el.dataset.combo!==undefined)changeCombo(el);
 if(el.matches?.('[data-order-quote]'))selectQuote(el);
 if(drawer?.type==='orders'&&['etd','eta','transitDays'].includes(el.name))updateTransit(el.name);
 if(el.id==='docCustomer'&&docDraft){chooseCustomer(docDraft,customerById(el.value));reviewPriceScope(docDraft);matchPackaging(docDraft,false);if(!el.value)docDraft.customerId='';docDirty=true;render()}
 else if(el.id==='docOrder'&&docDraft){chooseOrder(docDraft,state.orders.find(x=>x.id===el.value));reviewPriceScope(docDraft);matchPackaging(docDraft,false);if(!el.value)docDraft.sourceOrderId='';docDirty=true;render()}
 else if(el.dataset.ik==='productId'&&docDraft){const i=Number(el.dataset.di);if(el.value)applyProduct(i,products().find(x=>x.id===el.value));else if(docDraft.items[i])docDraft.items[i].productId='';if(docDraft.health){docDraft.health.reviewed=false;docDraft.health.warranties={}}docDirty=!docDraft.__example;render()}
 else if(el.id==='salesCurrency'){salesCurrency=el.value;render()}else if(el.dataset.df==='allocationMode'&&docDraft){if(el.value==='manual'&&docDraft.allocationMode!=='manual'){await copyAutoAllocation()}else{docDraft.allocationMode=el.value;fitContainers(docDraft);docDirty=true;render()}}
 else if(el.matches?.('[data-df],[data-di],[data-ci]')){if(el.dataset.ik==='hs'&&!clean(el.value)&&docDraft){const x=docDraft.items[Number(el.dataset.di)];if(x)el.value=lineDefaultHS(docDraft,x)}handleDocInput(el);if(el.dataset.df==='containerCount')fitContainers(docDraft);if(el.dataset.ik==='bag'||el.dataset.ik==='labelColor'||el.dataset.df==='containerCount'||el.dataset.df==='packageKg')render()}
});
document.addEventListener('keydown',e=>{
 const row=e.target;if(!row?.matches?.('tr.bk-record-click[data-bk]'))return;
 if(e.key==='Enter'||e.key===' '){e.preventDefault();row.click()}
});
document.addEventListener('click',async e=>{
 const el=e.target.closest?.('[data-bk]');if(!el)return;e.preventDefault();e.stopPropagation();
 const a=el.dataset.bk,k=el.dataset.bkid||'';
 if(!session)return;
 try{
 switch(a){
 case 'bag-image':showBagImage(k);break;
 case 'calculator':openCalculator();break;
 case 'sales-calculator':openCalculator(true);break;
 case 'crm-tab':if(crmTabs().some(([id])=>id===k)){crmTab=k;crmCustomerId='';render()}break;
 case 'crm-detail':openCustomerDetails(k);break;
 case 'crm-back':returnToCustomers();break;
 case 'product-edit':{const p=products().find(x=>x.id===k);if(p&&isSales()&&!drawer)openDrawer('products',p);break;}
 case 'crm-edit':{const c=customerById(k);if(c&&isSales()&&!drawer)openDrawer('customers',c);break;}
 case 'crm-edit-record':{const kind=el.dataset.crmKind;if(isSales()&&crmRecordEnabled(kind)&&['opportunities','crm_activities'].includes(kind)&&!drawer){const x=state[kind].find(v=>v.id===k);if(x)openDrawer(kind,x)}break;}
 case 'crm-logistics':{const o=state.orders.find(v=>v.id===k);if(o&&isSales()&&!drawer){navigate('orders');if(page==='orders')openDrawer('orders',o)}break;}
 case 'crm-source':if(isSales()&&/^[A-Za-z0-9_-]{10,200}$/.test(k)){const d=(state.customers||[]).flatMap(c=>c.sourceDocuments||[]).find(x=>x.driveId===k);window.BKSourcePreview?.open(k,d?.type||ui('Kaynak belge','Source document'),d?[[ui('Referans','Reference'),d.reference],[ui('Tarih','Date'),d.date],[ui('Tutar','Amount'),d.amount!=null?amt(numeric(d.amount),d.currency||'USD'):'']]:[])}break;
 case 'crm-search':crmQuery=$('#crmSearch')?.value||'';render();break;
 case 'crm-reset':crmQuery='';crmCountry='';crmRegion='';crmStatus='';render();break;
 case 'new-customer':openSeeded('customers',{status:'Yeni aday'});break;
 case 'new-opportunity':if(crmFeatureEnabled('opportunities'))openSeeded('opportunities',{customerId:k,stage:'Yeni aday',currency:'USD'});break;
 case 'new-activity':if(crmFeatureEnabled('activities'))openSeeded('crm_activities',{customerId:k,date:localDate(),channel:'E-posta'});break;
 case 'crm-export':exportCRM();break;
 case 'new-product':openSeeded('products',{currency:'USD',pack:25});break;
 case 'products-search':productQuery=$('#productSearch')?.value||'';render();break;
 case 'products-export':exportCatalogV33();break;
 case 'new-shortcut':openDrawer('shortcuts');break;
 case 'edit-shortcut':openDrawer('shortcuts',state.shortcuts.find(x=>x.id===k));break;
 case 'new-doc-order':{const o=state.orders.find(x=>x.id===k);closeDrawer();openDoc(null,{order:o});break;}
 case 'new-doc-customer':openDoc(null,{customer:customerById(k)});break;
 case 'new-proforma-customer':openDoc(null,{customer:customerById(k),proforma:true});break;
 case 'new-doc-opportunity':{const o=state.opportunities.find(x=>x.id===k);if(o&&crmFeatureEnabled('opportunities'))openDoc(null,{opportunity:o});break;}
 case 'doc-new':openDoc();break;
 case 'new-proforma':openDoc(null,{proforma:true});break;
 case 'proforma-convert':await confirmProforma();break;
 case 'reset-sales-overrides':if(docDraft&&await panelConfirm(ui('Eski manuel toplamlar kaldırılıp ürün satırlarından hesaplama yapılsın mı?','Remove legacy manual totals and calculate from product lines?'))){docDraft.fobOverride='';docDraft.manualTotal='';docDraft.signatureApproved=false;docDirty=true;render()}break;
 case 'seller-profiles':profileEditor();break;
 case 'reload-bank':if(docDraft&&await panelConfirm(ui('Seçilen şirketin bu para birimindeki hesabı yeniden yüklensin mi?','Reload the selected seller account for this currency?'))){fillBank(docDraft,sellerProfileFor(docDraft));docDirty=!docDraft.__example;render()}break;
 case 'brand-settings':brandEditor();break;
 case 'country-rules':countryRuleEditor();break;
 case 'doc-example':openExample();break;
 case 'guide-start':startGuide();break;
 case 'alloc-from-auto':await copyAutoAllocation();break;
 case 'alloc-add':addAllocation(Number(k));break;
 case 'alloc-remove':{const [i,p]=k.split('|');removeAllocation(Number(i),p);break;}
 case 'health-pdf':await healthExport(k,'pdf');break;
 case 'health-docx':await healthExport(k,'docx');break;
 case 'health-xlsx':await healthExport(k,'xlsx');break;
 case 'health-all':await healthBatch();break;
 case 'ggbs-prepare':showGgbsPreview();break;
 case 'warranty-pdf':await warrantyExport(k,'pdf');break;
 case 'warranty-xlsx':await warrantyExport(k,'xlsx');break;
 case 'warranty-all':await warrantyBatch();break;
 case 'doc-open':{const d=state.documents.find(x=>x.id===k);if(d)openDoc(d);break;}
 case 'doc-open-source-history':sourceHistoryDialog(k);break;
 case 'doc-history-tab':docHistoryTab=['history','active','quotes'].includes(k)?k:'quotes';docHistoryCountry='';docQuery='';render();break;
 case 'doc-archive':await archiveSavedDocument(k);break;
 case 'doc-trash':await trashDocument(k);break;
 case 'doc-trash-page':if(mayTrashDocs()&&!docDraft){docHistoryTab='trash';render();window.scrollTo(0,0)}break;
 case 'doc-restore':await restoreDocument(k);break;
 case 'history-hide':await setLegacyHistoryHidden(k,true);break;
 case 'history-restore':await setLegacyHistoryHidden(k,false);break;
 case 'archive-edit':await beginArchiveCorrection(k);break;
 case 'archive-copy':{const d=k?state.documents.find(x=>x.id===k&&!x.deletedAt):docDraft;if(d)await copyArchiveDraft(d);break;}
 case 'source-history-copy':{const r=historicalSourceOrders().find(x=>x.sourceId===k);if(r)await copyArchiveDraft(sourceArchiveRepeatSeed(r));break;}
 case 'order-history-open':await openLogisticsHistory(k,false);break;
 case 'logistics-repeat':await openLogisticsHistory(k,true);break;
 case 'history-logistics':{const o=state.orders.find(x=>x.id===k);if(o){requestDocExit(()=>{navigate('orders');openDrawer('orders',o)});}break;}
 case 'doc-search':docQuery=$('#docSearch')?.value||'';render();break;
 case 'doc-import':pickWorkbook();break;
 case 'doc-assets':pickAssets();break;
 case 'doc-back':backFromDocument();break;
 case 'doc-tab':goDocTab(k);break;
 case 'doc-next':nextDocTab(1);break;
 case 'doc-prev':nextDocTab(-1);break;
 case 'page-help':if(window.BKHelp)window.BKHelp.openManual();else startPageGuide();break;
 case 'product-reference':break;
 case 'catalog-rule':openRuleDialog(state.products.find(p=>p.id===k));break;
 case 'catalog-country':countryProductEditor(state.products.find(p=>p.id===k),catalogCountry);break;
 case 'country-product-add':if(catalogCountry)countryProductPicker();break;
 case 'row-rule':{const x=docDraft?.items[Number(k)],p=x&&productForItem(x);if(!p)throw Error('Önce katalogdan ürün seçin.');openRuleDialog(p,docDraft.country,x.bag,x.labelColor);break;}
 case 'match-packaging':matchPackaging(docDraft,true);break;
 case 'doc-add-item':docDraft.signatureApproved=false;if(docDraft.items.length>=150)throw Error('En fazla 150 ürün satırı.');docDraft.items.push(blankItem());docDirty=true;render();break;
 case 'doc-remove-item':if(!await panelConfirm(ui('Bu ürün satırı evrak taslağından kaldırılacak. Ürün listesi değişmez; kesin sipariş kaydedildiğinde etiket ihtiyacı yeniden hesaplanır.','This product line will be removed from the document. The catalogue is unchanged; label requirements are recalculated when the confirmed order is saved.'),{title:ui('Ürün satırını kaldır','Remove product line'),accept:ui('Satırı kaldır','Remove line'),danger:true}))return;docDraft.signatureApproved=false;docDraft.items.splice(Number(k),1);if(!docDraft.items.length)docDraft.items.push(blankItem());docDirty=true;render();break;
 case 'doc-audit':runDocumentAudit();break;
 case 'doc-save':await saveDoc();break;
 case 'doc-defaults':await saveDefaults();break;
 case 'apply-margin':break;
 case 'auto-container-count':countContainers();break;
 case 'fit-containers':fitContainers(docDraft);docDirty=true;render();break;
 case 'doc-preview':showDocPreview(k);break;
 case 'doc-container-preview':if(window.BKFeatureCenter?.enabled('containerPL')===true)showDocPreview('pl','',Number(k));break;
 case 'health-preview':showDocPreview('health',k);break;
 case 'warranty-preview':showDocPreview('warranty',k);break;
 case 'doc-xlsx':await exportDocument(k,'xlsx');break;
 case 'doc-pdf':await exportDocument(k,'pdf');break;
 case 'doc-all-zip':await exportSeparateZip();break;
 case 'doc-all-xlsx':await exportAll('xlsx');break;
 case 'doc-all-pdf':await exportAll('pdf');break;
 case 'doc-container-xlsx':if(window.BKFeatureCenter?.enabled('containerPL')===true)await exportDocument('pl','xlsx',Number(k));break;
 case 'doc-container-pdf':if(window.BKFeatureCenter?.enabled('containerPL')===true)await exportDocument('pl','pdf',Number(k));break;
 case 'doc-internal-xlsx':break;
 case 'sales-export':salesExport();break;
 case 'doc-to-logistics':if(docDraft?.purpose!=='proforma')await docToLogistics();break;
 }
 }catch(err){toast(err.message||'İşlem başarısız.')}
});
window.addEventListener?.('beforeunload',e=>{if(docDirty){e.preventDefault();e.returnValue=''}});

function fieldSuggest(k,label,value,choices){
 const vals=distinct([...(choices||[]),value]);
 return fieldWrap(label,`<input data-df="${esc(k)}" list="suggest-${esc(k)}" value="${esc(value)}" placeholder="Seç veya yaz"><datalist id="suggest-${esc(k)}">${vals.map(v=>`<option value="${esc(v)}">`).join('')}</datalist>`)
}
function openExample(){
 const x=state.doc_settings.find(o=>o.id==='example-bsf-26');if(!x?.doc){toast('Örnek sipariş bulunamadı.');return}
 if(docDirty){requestDocExit(openExample);return;}
 rememberDocumentOrigin();
 containerOpen=new Set([0]);docOpenSections=new Set(['main','items']);docDraft={...defaultDoc(),...deep(x.doc),id:id(),__example:true,__sourceNotes:x.notes||'',health:deep(x.health||{})};
 docRev=null;docDirty=false;docTab='main';page='documents';fitContainers(docDraft);matchPackaging(docDraft,false);ensureManualContainers(docDraft);render();window.scrollTo(0,0);
}
let containerOpen=new Set([0]);
function allocationSummary(c,d){
 const loaded=c.containers.reduce((s,x)=>s+x.net,0),remain=round(c.net-loaded,3),invalid=c.containers.some(x=>x.freeNet!==null&&x.freeNet<0)||remain<0||c.warnings.some(x=>/fazla ürün dağıtılmış|sipariş miktarından fazla/i.test(x));
 return `<div class="bk-load-summary${invalid?' bk-shortage':''}"><span>${esc(ui('Sipariş','Order'))}: <b>${fnum(c.net/1000)} MT</b></span><span>${esc(ui('Dağıtılan','Allocated'))}: <b>${fnum(loaded/1000)} MT</b></span><span>${esc(ui('Kalan','Remaining'))}: <b>${fnum(remain/1000)} MT</b></span>${invalid?`<span>${esc(ui('Miktar / limit kontrolü gerekli','Check quantities / limits'))}</span>`:''}</div>`;
}
function allocationEditor(d,c){
 const bulk=isBulk(d),pack=numeric(d.packageKg);
 return `<div class="bk-allocation"><p class="table-note">${esc(ui('Her konteyneri ayrı açın. Ürün seçin; ton veya çuval girin, diğer miktar hesaplanır. Konteyner numarası daha sonra değiştirilebilir.','Open each container separately. Select products and enter tonnes or bags; the other quantity is calculated. Container numbers can be changed later.'))}</p>${!c.containers.length?`<p>${esc(ui('Önce konteyner sayısını girin.','Enter the container count first.'))}</p>`:''}${c.containers.map((o,i)=>{
  const map=bulk?d.containers[i]?.bulkAllocationsKg:d.containers[i]?.allocations;
  const rows=c.rows.filter(x=>Object.prototype.hasOwnProperty.call(map||{},x.id)).map(x=>({itemId:x.id,name:x.name,bags:bulk?null:numeric(map[x.id]),qty:bulk?n0(map[x.id]):round(n0(map[x.id])*(pack||0),3)}));
  return `<details data-container-panel="${i}" class="bk-allocation-card" ${containerOpen.has(i)?'open':''}><summary id="bkAllocHead${i}">${esc(ui('Konteyner','Container'))} ${i+1} · ${esc(o.number||ui('Numara bekleniyor','Number pending'))} · ${fnum(o.net/1000)} MT${bulk?'':` / ${fnum(o.bags)} ${esc(ui('çuval','bags'))}`}</summary><div class="bk-v38-container-meta"><label>${esc(ui('Konteyner no','Container no.'))}<input data-ci="${i}" data-ck="number" value="${esc(o.number)}" placeholder="${esc(ui('Daha sonra girilebilir','Can be entered later'))}"></label><label>${esc(ui('Net limit (MT)','Net limit (MT)'))}<input data-ci="${i}" data-ck="limit" type="number" step="0.001" min="0" value="${esc(d.containers[i]?.limit??'')}" placeholder="${esc(d.netLimitMt)}"></label><div><small>${esc(ui('Net kg','Net kg'))}</small><b id="cn${i}">${fnum(o.net)}</b></div><div><small>${esc(ui('Brüt kg','Gross kg'))}</small><b id="cg${i}">${fnum(o.gross)}</b></div><div><small>${esc(ui('Boş net kg','Free net kg'))}</small><b id="cf${i}">${fnum(o.freeNet)}</b></div></div><div class="bk-v37-alloc-rows">${rows.map(r=>`<div class="bk-v37-alloc-row"><b title="${esc(r.name)}" data-no-i18n>${esc(r.name)}</b><label>MT<input data-v37-alloc="${i}" data-v37-item="${esc(r.itemId)}" data-v37-unit="mt" type="number" min="0" step="any" value="${esc(r.qty==null?'':round(r.qty/1000,6))}"></label>${bulk?'':`<label>${esc(ui('Çuval','Bags'))}<input data-v37-alloc="${i}" data-v37-item="${esc(r.itemId)}" data-v37-unit="bag" type="number" min="0" step="1" value="${esc(r.bags??'')}"></label>`}${action('alloc-remove','×','tiny',String(i)+'|'+r.itemId,'title="Satırı kaldır / Remove line"')}</div>`).join('')}</div><div class="bk-inline bk-v37-add-allocation"><select id="bkAllocAdd${i}"><option value="">${esc(ui('Ürün seç','Select product'))}</option>${c.rows.filter(r=>!Object.prototype.hasOwnProperty.call(map||{},r.id)).map(r=>`<option value="${esc(r.id)}" data-no-i18n>${esc(r.name)}</option>`).join('')}</select>${action('alloc-add',ui('Ekle','Add'),'tiny',String(i))}</div></details>`;
 }).join('')}</div>`;
}
function updateAllocation(el){
 const d=docDraft,i=Number(el.dataset.v37Alloc),id=el.dataset.v37Item,c=d?.containers[i];if(!d||!c||d.allocationMode!=='manual')return;
 const bulk=isBulk(d),pack=numeric(d.packageKg),v=numeric(el.value);
 const paired=el.closest('.bk-v37-alloc-row')?.querySelector(`[data-v37-unit="${el.dataset.v37Unit==='mt'?'bag':'mt'}"]`);
 if(v===null&&el.value===''){const k=bulk?'bulkAllocationsKg':'allocations';c[k]=c[k]||{};c[k][id]=0;if(paired)paired.value='0';el.setCustomValidity('');updateDocCalc();return}if(v===null||v<0||(!bulk&&(!pack||pack<=0))){el.setCustomValidity(ui('Geçerli miktar girin.','Enter valid quantity.'));return}
 if(bulk){c.bulkAllocationsKg=c.bulkAllocationsKg||{};c.bulkAllocationsKg[id]=round(v*1000,3);el.setCustomValidity('')}
 else{
  const raw=el.dataset.v37Unit==='mt'?v*1000/pack:v,bags=Math.round(raw);
  if(Math.abs(raw-bags)>1e-7){el.setCustomValidity(ui('Miktar tam çuvala karşılık gelmeli.','Quantity must correspond to whole bags.'));if(paired)paired.value='';return}
  el.setCustomValidity('');c.allocations=c.allocations||{};c.allocations[id]=bags;if(paired)paired.value=String(el.dataset.v37Unit==='mt'?bags:round(bags*pack/1000,6));
 }
 d.signatureApproved=false;updateDocCalc();
}
function addAllocation(i){const d=docDraft,c=d?.containers[i],el=$('#bkAllocAdd'+i);if(!c||!el?.value||d.allocationMode!=='manual')return;const k=isBulk(d)?'bulkAllocationsKg':'allocations';c[k]=c[k]||{};c[k][el.value]=0;containerOpen.add(i);docDirty=!d.__example;render()}
function removeAllocation(i,id){const d=docDraft,c=d?.containers[i];if(!c||d.allocationMode!=='manual')return;delete (c[isBulk(d)?'bulkAllocationsKg':'allocations']||{})[id];containerOpen.add(i);d.signatureApproved=false;docDirty=!d.__example;render()}
async function copyAutoAllocation(){
 if(!docDraft)return;if(docDraft.allocationMode==='manual'&&!await panelConfirm('Mevcut manuel dağıtım otomatik plan ile değiştirilsin mi?'))return;
 fitContainers(docDraft);const a=calcDoc({...docDraft,allocationMode:'auto'});
 docDraft.containers=a.containers.map((c,i)=>({...docDraft.containers[i],...(isBulk(docDraft)?{bulkAllocationsKg:Object.fromEntries(c.details.map(r=>[r.itemId,r.qty]))}:{allocations:Object.fromEntries(c.details.map(r=>[r.itemId,r.bags]))})}));
 docDraft.allocationMode='manual';docDirty=!docDraft.__example;render();toast('Otomatik dağıtım manuel plana kopyalandı.');
}
function stepProgress(d,c){
 const checks=[['main','Müşteri',!!(clean(d.company)&&clean(d.reference)&&clean(d.country))],['items','Ürün & fiyat',!!(c.rows.length&&c.itemTotal!==null)],['shipping','Nakliye',!!(clean(d.port)&&clean(d.loadingPort)&&c.pack>0)],['profit','Satış',c.total!==null],['output','Çıktılar',!relevantWarnings(c,'ci').length&&!relevantWarnings(c,'pl').length],['health','Sağlık',!!(d.health?.date&&d.health?.reviewed)]];
 return `<div class="bk-progress">${checks.map(([k,t,ok],i)=>`<button type="button" data-bk="doc-tab" data-bkid="${k}" class="${k===docTab?'current':''} ${ok?'done':''}"><span class="bk-step-number">${ok?'✓':i+1}</span><span>${esc(t)}<small>${ok?'Tamam':'Kontrol et'}</small></span></button>`).join('')}</div>`;
}
const healthRecord=()=>state.doc_settings.find(x=>x.id==='health-forms-v1');
const upperCountry=x=>{let k=countryKey(x);let found=countryList().find(c=>countryKey(c)===k);return (found||x||'').toLocaleUpperCase('tr-TR')};
const trDate=v=>v&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-').reverse().join('.'):clean(v);
function healthData(d){
 const t=healthRecord();const fixed=t?.fixed||{};const h=d.health||{};
 return {date:localDate(),country:upperCountry(d.country),hs12:fixed.hs12||'',customs:fixed.customs||'',origin:fixed.origin||'',productionYear:d.productionDate?.slice(0,4)||String(new Date().getFullYear()),pack:fixed.pack||'',temperature:fixed.temperature||'',transport:fixed.transport||'',registration:fixed.registration||'',reference:'',certificate:'',warrantyDate:d.productionDate||d.invoiceDate||localDate(),warrantyNo:clean(d.reference).replace(/^[A-Z]+/i,''),reviewed:false,checklist:{},warranties:{},...h};
}
function healthInput(k,label,value,type='text',attrs=''){
 return fieldWrap(label,`<input data-health="${esc(k)}" type="${type}" value="${esc(value)}" ${attrs}>`);
}
function healthSuggest(k,label,v,vals){
 return fieldWrap(label,`<input data-health="${esc(k)}" list="hc-${esc(k)}" value="${esc(v)}"><datalist id="hc-${esc(k)}">${distinct([...vals,v]).map(v=>`<option value="${esc(v)}">`).join('')}</datalist>`);
}
const healthTitles={ek4:'Ek-4 · Etiket Taahhütnamesi',ek5:'Ek-5 · Taahhütname',permit:'İhracat Ön İzin Belgesi',annex:'Ek-2 · Ekli Liste'};
function warrantyKey(v){return clean(v).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')}
function warrantyList(){return state.doc_settings.filter(x=>x.id.startsWith('warranty-')&&Array.isArray(x.rows))}
function warrantyFor(item,h){const override=h.warranties?.[item.id]?.template;const list=warrantyList();if(override)return list.find(x=>x.id===override)||null;const key=warrantyKey(item.name);return list.find(x=>[x.product,...(x.aliases||[])].some(n=>warrantyKey(n)===key))||null}

function ggbsDraftModel(d,c,h){
 const val=x=>String(x??'').trim(), asNum=x=>x===null||x===undefined||x===''?'':String(x);
 const rawById=new Map((d.items||[]).map(x=>[x.id,x]));
 const header={notificationType:'Genel İhracat',responsible:'',responsibleAddress:'',responsibleEmail:'',note:'',buyer:val(d.company),buyerAddress:val(d.address),loadingPlace:'',loadingCity:'',customs:val(h.customs),country:val(d.country),transport:val(h.transport),transportTemp:'',storageTemp:'',goodsAddress:''};
 const officialLookups={exporterSearch:val(d.sellerName),manufacturerSearch:'',manufacturerType:'',manufacturerApprovalId:null,manufacturerApprovalDate:null,requiresPortalSelection:true};
 const products=(c.rows||[]).map(r=>({nameTR:'',brand:'',nameOther:val(r.name),origin:val(h.origin||d.origin),classHint:'',classId:null,requiresPortalClassSelection:true,batch:val(rawById.get(r.id)?.batch||r.batch),count:asNum(r.bags),packTR:val(h.pack),packOther:val(d.packageType),production:val(d.productionDate),expiry:val(d.expiryDate),unitNetKg:asNum(c.pack),netKg:asNum(r.qty)}));
 return {schema:'birsen-ggbs-draft-v1',stage:'DRAFT_ONLY',reference:val(d.reference),ready:false,header,officialLookups,products,expectedNetKg:asNum(c.net),declaredNetKg:asNum(c.net),checks:{source:false,header:false,products:false},issues:[]};
}
const ggbsHeadFields=[
 ['responsible','Ön bildirimden sorumlu kişi · adı soyadı','Yetkili kişi girilir; müşteri yetkilisinden alınmaz.'],
 ['responsibleAddress','Sorumlu kişi adresi','Yetkili kişi adresi'],
 ['responsibleEmail','Sorumlu kişi e-postası','Yetkili kişi e-posta adresi'],
 ['note','Açıklama (isteğe bağlı)','Sevkiyata özel; otomatik tahmin edilmez'],
 ['buyer','Alıcı firma adı','Kesin sipariş · müşteri'],
 ['buyerAddress','Alıcı firma adresi','Kesin sipariş · adres'],
 ['loadingPlace','Yükleneceği yer (Türkiye / Serbest Bölge)','Gerçek yükleme türünü seçin'],
 ['loadingCity','Şehir','Gerçek yükleme şehri, liman olarak varsayılmaz'],
 ['customs','Çıkış gümrüğü','Sağlık sekmesi · sevkiyata özel teyit'],
 ['country','Gideceği ülke','Kesin sipariş · ülke'],
 ['transport','Nakil aracı','Sağlık sekmesi · teyit'],
 ['transportTemp','Nakil sıcaklığı °C','Gerçek değer; geçmiş ortak sıcaklık kopyalanmaz'],
 ['storageTemp','Depolama sıcaklığı °C','Ayrı gerçek değer'],
 ['goodsAddress','Ürünlerin bulunduğu adres','Fiilî parti adresi; üretici adresi varsayılmaz']
];
const ggbsProductFields=[['nameTR','Türkçe ad'],['brand','Marka'],['nameOther','Diğer dilde ad'],['origin','Menşe'],['classHint','Sınıf arama adayı'],['batch','Parti'],['count','Ambalaj adedi'],['packTR','Ambalaj türü TR'],['packOther','Diğer dilde ambalaj'],['production','Üretim tarihi'],['expiry','Son tüketim'],['unitNetKg','Birim net kg'],['netKg','Net kg']];
function ggbsValidate(m,sourceReady){
 const e=[],blank=x=>!String(x??'').trim(),num=x=>blank(x)?NaN:Number(x);
 const date=v=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(v||'')))return false;const d=new Date(v+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===v};
 if(!sourceReady)e.push('Kaydedilmiş, güncel kesin sipariş gerekli. Paneldeki değişiklikleri önce normal şekilde kaydedin.');
 if(blank(m.reference))e.push('Sipariş referansı eksik.');
 for(const [k,n] of ggbsHeadFields)if(k!=='note'&&blank(m.header[k]))e.push(n+' eksik.');
 if(!/^\S+@\S+\.\S+$/.test(m.header.responsibleEmail||''))e.push('Sorumlu e-postası geçersiz.');
 if(!['Türkiye','Serbest Bölge'].includes(m.header.loadingPlace))e.push('Yükleme türü Türkiye veya Serbest Bölge olarak doğrulanmalı.');
 for(const k of ['transportTemp','storageTemp'])if(!Number.isFinite(num(m.header[k])))e.push((k==='transportTemp'?'Nakil':'Depolama')+' sıcaklığı gerçek değerle girilmeli.');
 for(const k of ['exporterSearch','manufacturerSearch','manufacturerType'])if(blank(m.officialLookups[k]))e.push(({exporterSearch:'İhracatçı arama adayı',manufacturerSearch:'Üretici arama adayı',manufacturerType:'Üretici yerli/yabancı türü'}[k])+' eksik.');
 if(!['Yerli Firma','Yabancı Firma'].includes(m.officialLookups.manufacturerType))e.push('Üretici türü doğrulanmalı.');
 if(!m.products.length)e.push('Ürün satırı bulunamadı.');
 let sum=0;
 for(const [i,r] of m.products.entries()){
  for(const [k,n] of ggbsProductFields)if(blank(r[k]))e.push('Ürün '+(i+1)+': '+n+' eksik.');
  const a=num(r.count),b=num(r.unitNetKg),q=num(r.netKg);
  if(!Number.isSafeInteger(a)||a<=0||!Number.isFinite(b)||b<=0||!Number.isFinite(q)||q<=0||Math.abs(a*b-q)>1e-6)e.push('Ürün '+(i+1)+': ambalaj adedi × birim net kg, net miktarla eşleşmeli.');
  if(!date(r.production)||!date(r.expiry)||r.expiry<=r.production)e.push('Ürün '+(i+1)+': üretim ve son tüketim tarihini kontrol edin.');
  sum+=Number.isFinite(q)?q:0;
 }
 if(!Number.isFinite(num(m.expectedNetKg))||m.expectedNetKg<=0||Math.abs(sum-num(m.expectedNetKg))>1e-6)e.push('Ürünlerin net toplamı, kesin sipariş net miktarıyla eşleşmiyor.');
 if(!m.checks.source)e.push('Sipariş, CI / packing list ve gerçek parti kontrolü onaylanmalı.');
 if(!m.checks.header)e.push('Başlık aday değerleri sevkiyat bilgileriyle doğrulanmalı.');
 if(!m.checks.products)e.push('Ürün adı, marka, sınıf adayı, parti, ambalaj, tarihler ve miktar doğrulanmalı.');
 return {issues:e,declaredNetKg:String(sum),ready:!e.length};
}
function closeGgbsPreview(){const el=document.getElementById('bkGgbsPreview');if(el?.open)el.close();el?.remove()}
function showGgbsPreview(){
 if(!session||!isSales()||!docDraft||docDraft.purpose!=='order'||!isBirsenSeller(docDraft)||document.querySelector('dialog[open]'))return;
 const d=docDraft,owner=session.user?.id,rev=docRev,c=calcDoc(d),m=ggbsDraftModel(d,c,d.health||{});
 const sourceReady=()=>owner===session?.user?.id&&isSales()&&docDraft===d&&!docDirty&&docRev!=null&&docRev===rev&&revisionMap.get(rk('documents',d.id))===rev&&!d.__example&&!d.deletedAt&&!d.archivedAt;
 const dialog=document.createElement('dialog');dialog.id='bkGgbsPreview';dialog.className='bk-confirm-dialog';dialog.style.cssText='width:min(1160px,96vw);max-width:96vw;max-height:90vh;overflow:auto';dialog.setAttribute('aria-labelledby','bkGgbsTitle');
 const field=(area,k,label,source,value)=>'<label style="display:block;min-width:0"><span style="display:block;font-size:12px;font-weight:650;margin:4px 0">'+esc(label)+'</span><span style="display:flex;gap:5px;align-items:start"><textarea rows="2" style="width:100%;min-width:0;resize:vertical" data-ggbs-area="'+esc(area)+'" data-ggbs-key="'+esc(k)+'" aria-label="'+esc(label)+'">'+esc(value)+'</textarea><button class="btn tiny" type="button" data-ggbs-copy aria-label="'+esc(label+' kopyala')+'">Kopyala</button></span><small class="table-note" style="display:block">'+esc(source||'Yerel taslak; kaynağı teyit edin.')+'</small></label>';
 const box=(title,body)=>'<section class="card" style="margin:10px 0;padding:14px"><h3 style="margin:0 0 8px">'+esc(title)+'</h3>'+body+'</section>',grid=x=>'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr));gap:10px">'+x+'</div>';
 const check=(k,s)=>'<label class="bk-confirm" style="display:flex;gap:8px;align-items:start;margin:12px 0"><input type="checkbox" data-ggbs-check="'+esc(k)+'"> '+esc(s)+'</label>';
 dialog.innerHTML='<div class="bk-confirm-head"><div><h2 id="bkGgbsTitle" style="margin:0">GGBS için hazırla</h2><small>'+esc(d.reference||'Referans yok')+' · '+esc(fnum(c.net))+' kg · '+esc(fnum(c.bags))+' paket</small></div><button class="btn" type="button" data-ggbs-close aria-label="Kapat">×</button></div><div style="padding:12px"><p class="table-note">Yalnız yerel, gönderilmemiş taslak. Panel verisi değişmez. GGBS Ekle, Güncelle, Sil ve Ön Bildirim Numarası Al işlemleri yapılmaz. Aşağıdakiler kaynak adaylarıdır; doğrulanmamış sağlık varsayılanları beyan olarak kullanılmaz.</p>'+
 box('1 · Sipariş doğrulaması',('<span class="table-note">'+esc(sourceReady()?'Kaydedilmiş sipariş açık. CI / PL ve gerçek lot kaynağı ayrıca kontrol edilmeli.':'Kaydedilmiş güncel kesin sipariş gerekli; mevcut değerler yalnız inceleme adayıdır.')+'</span>')+check('source','Kesin sipariş, CI / packing list ve gerçek parti kaynaklarını karşılaştırdım.'))+
 box('2 · Genel ihracat / başlık',grid(ggbsHeadFields.map(([k,n,s])=>field('header',k,n,s,m.header[k])).join(''))+'<h4>Portalın büyüteç seçimleri</h4><p class="table-note">Bu üç alan sadece resmî kayıtta arama/seçim hazırlığıdır. Üretici onay no ve tarihi portalın seçtiği kayıttan gelmelidir; burada üretilmez.</p>'+grid([['exporterSearch','İhracatçı işletme adı'],['manufacturerSearch','Üretici unvanı'],['manufacturerType','Yerli Firma / Yabancı Firma']].map(([k,n])=>field('officialLookups',k,n,'GGBS resmî liste seçimi ayrıca gerekli',m.officialLookups[k])).join(''))+check('header','Başlık, gerçek yükleme yeri, gümrük, nakil/depolama koşulları ve firma arama adaylarını doğruladım.'))+
 box('3 · Ürün bilgileri',m.products.map((r,i)=>'<details style="border-bottom:1px solid var(--line,#d9e1e8);padding:10px 0" '+(i===0?'open':'')+'><summary style="cursor:pointer;font-weight:650">'+esc((i+1)+'. '+(r.nameOther||'Ürün')+' · '+r.netKg+' kg · '+r.count+' paket')+'</summary>'+grid(ggbsProductFields.map(([k,n])=>field('product:'+i,k,n,k==='classHint'?'Resmî GGBS sınıfı büyüteçten ayrıca seçilmeli':k==='batch'?'Satır / genel parti adayı; gerçek lot teyidi gerekir':k==='production'||k==='expiry'?'Sipariş ortak tarih adayı; lota göre doğrulanmalı':'Sipariş / onaylı etiket adayı; teyit gerekli',r[k])).join(''))+'</details>').join('')+check('products','Ürün bilgilerini onaylı etiketler, lot ve belgelerle karşılaştırdım; sınıf arama adayları resmî seçimin yerine geçmez.'))+
 box('4 · Yerel taslak durumu','<p id="bkGgbsStatus" role="status"></p><ul id="bkGgbsIssues" style="max-height:180px;overflow:auto;font-size:13px;padding-left:18px"></ul><p class="table-note">GGBS formunda ihracatçı, üretici ve ürün sınıfı resmî listeden seçilir. JSON taslağı resmî yükleme biçimi değildir; henüz canlı otomatik doldurma doğrulanmamıştır.</p>')+
 '<div class="bk-confirm-foot" style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="btn" data-ggbs-close>Kapat</button><a class="btn" target="_blank" rel="noopener noreferrer" href="https://ggbs.tarim.gov.tr/cis/servlet/StartCISPage?PAGEURL=/FSIS/ggbs.giris.html&amp;POPUPTITLE=AnaMenu">GGBS’yi aç</a><button type="button" class="btn" data-ggbs-json>İnceleme JSON indir</button><button type="button" class="btn primary" data-ggbs-verified disabled>Teyitli hazırlık JSON indir</button></div></div>';
 const invalidate=k=>{if(k&&m.checks[k]){m.checks[k]=false;dialog.querySelector('[data-ggbs-check="'+k+'"]').checked=false}};
 const guard=()=>owner===session?.user?.id&&isSales()&&docDraft===d;
 const refresh=()=>{if(!guard()){closeGgbsPreview();return null}const r=ggbsValidate(m,sourceReady());Object.assign(m,r);dialog.querySelector('#bkGgbsStatus').textContent=r.ready?'Yerel ön hazırlık tamamlandı. Resmî kayıt seçimleri ve kayıt işlemi hâlâ bekliyor.':r.issues.length+' kontrol / eksik alan var. Yalnız inceleme taslağı.';dialog.querySelector('#bkGgbsIssues').innerHTML=r.issues.map(x=>'<li>'+esc(x)+'</li>').join('');dialog.querySelector('[data-ggbs-verified]').disabled=!r.ready;return r};
 dialog.querySelectorAll('[data-ggbs-area]').forEach(el=>el.addEventListener('input',()=>{const a=el.dataset.ggbsArea,k=el.dataset.ggbsKey;if(a.startsWith('product:')){m.products[Number(a.slice(8))][k]=el.value;invalidate('products')}else{m[a][k]=el.value;invalidate('header')}refresh()}));
 dialog.querySelectorAll('[data-ggbs-check]').forEach(el=>el.onchange=()=>{m.checks[el.dataset.ggbsCheck]=el.checked;refresh()});
 dialog.querySelectorAll('[data-ggbs-copy]').forEach(el=>el.onclick=async()=>{if(!guard())return;const area=el.previousElementSibling;try{await navigator.clipboard.writeText(area.value);toast('Taslak alanı kopyalandı; GGBS’ye yazılmadı.')}catch{area.focus();area.select();toast('Alan seçildi; Ctrl+C ile kopyalayın.')}});
 const exportLocal=verified=>{const r=refresh();if(!r||verified&&!r.ready)return;const obj={...m,ready:verified&&r.ready,stage:verified&&r.ready?'PREFILL_REVIEWED':'DRAFT_ONLY',officialLookups:{...m.officialLookups,manufacturerApprovalId:null,manufacturerApprovalDate:null,requiresPortalSelection:true},products:m.products.map(x=>({...x,classId:null,requiresPortalClassSelection:true})),notice:'Yerel hazırlık; resmi portal kayıt/seçim/gönderim yapılmadı.'};download(JSON.stringify(obj,null,2),'GGBS-'+String(m.reference||'taslak').replace(/[^A-Za-z0-9_-]/g,'-').slice(0,80)+'-TASLAK.json','application/json');toast('Yerel GGBS JSON hazır; hiçbir resmi işlem yapılmadı.')};
 dialog.querySelector('[data-ggbs-json]').onclick=()=>exportLocal(false);dialog.querySelector('[data-ggbs-verified]').onclick=()=>exportLocal(true);
 dialog.querySelectorAll('[data-ggbs-close]').forEach(el=>el.onclick=closeGgbsPreview);dialog.addEventListener('cancel',e=>{e.preventDefault();closeGgbsPreview()});dialog.addEventListener('close',()=>{dialog.remove()},{once:true});
 document.body.append(dialog);dialog.showModal();refresh();
}

function healthPage(d,c){
 const t=healthRecord();if(!t)return '<div class="card empty">Sağlık şablonları yüklenmemiş.</div>';
 const h=healthData(d),list=warrantyList(),rows=c.rows;
 return `<div class="card bk-form"><div class="panel-head"><h2>Sağlık sertifikası · başvuru dosyası</h2><div>${d.purpose==='order'&&!d.__example&&!d.archivedAt?action('ggbs-prepare','GGBS için hazırla','primary'):''}</div></div><p class="sub">Müşteri adı, adresi, ürünler, net miktar ve parti numaraları ana siparişten otomatik gelir. Aşağıdaki değişken alanları doğrula. Resmî kurum belgeleri ve onaylar sistem tarafından verilmez.</p><div class="bk-health-customer"><strong>${esc(d.company||'Önce müşteri seçin')}</strong><small>${esc(d.address||'Müşteri adresi eksik')} · ${esc(d.country||'Ülke eksik')}</small><span>${fnum(c.net)} kg · ${fnum(c.bags)} paket</span></div><div class="bk-form-grid">${healthInput('date','Taahhütname tarihi',h.date,'date')}${healthInput('country','Alıcı ülke (belgede)',h.country)}${healthInput('hs12','G.T.İ.P. (12 hane)',h.hs12,'text','inputmode="numeric" maxlength="12"')}${healthSuggest('customs','Çıkış gümrüğü',h.customs,['Derince Gümrük Müdürlüğü','Mersin Gümrük Müdürlüğü','Ambarlı Gümrük Müdürlüğü','İskenderun Gümrük Müdürlüğü','Habur Gümrük Müdürlüğü'])}${healthInput('origin','Menşe',h.origin)}${healthInput('productionYear','Üretim yılı',h.productionYear,'text','maxlength="4"')}${healthSuggest('pack','Ambalaj şekli',h.pack,['ÇUVAL','KOLİ','BİDON','BIG BAG','PALET'])}${healthInput('temperature','Depolama / nakil sıcaklığı (°C)',h.temperature,'number','step="any"')}${healthSuggest('transport','Nakil aracı',h.transport,['Gemi / Vessel','Kamyon / Truck','Uçak / Aircraft','Tren / Train'])}${healthInput('registration','Kayıt/onay tarih ve no',h.registration)}${healthInput('reference','Ekli liste referansı (varsa)',h.reference)}${healthInput('certificate','Verilmiş sağlık sertifika no (varsa)',h.certificate)}</div><label class="bk-confirm"><input type="checkbox" data-health-check="reviewed" ${h.reviewed?'checked':''}> GTİP, müşteri, miktar, menşe, kayıt/onay, üretim ve sevkiyat bilgilerini kontrol ettim.</label><p class="table-note">Varsayılanlar geçmiş örneklerden gelir; farklı ürün veya ülke için otomatik olarak geçerli oldukları kabul edilmez.</p></div><div class="card bk-form"><div class="panel-head"><div><h2>Hazırlanacak belgeler</h2><small>Kaynak Word belgeleri esas alındı. Word ve PDF çıktısı.</small></div>${action('health-all','Başvuru seti · PDF','primary')}</div><div class="bk-doc-output">${Object.entries(healthTitles).map(([k,l])=>`<div class="card setting"><h2>${esc(l)}</h2><p>${k==='permit'||k==='annex'?'2 nüsha · ':''}${k==='permit'?'Kurum onay alanları boş':k==='annex'?'Ürün listesi otomatik':'Antetli · imza alanı boş'}</p><div class="bk-inline">${action('health-preview',ui('Önizle','Preview'),'',k)}${action('health-docx','Word','primary',k)}${action('health-pdf','PDF','',k)}${k==='annex'?action('health-xlsx','Excel','',k):''}${artworkToggle(d,'health:'+k)}</div>${t.sources?.[k]?`<a class="bk-source" href="${esc(safeLink(t.sources[k]))}" target="_blank" rel="noopener noreferrer">Kaynak örnek</a>`:''}</div>`).join('')}</div></div><div class="card bk-form"><h2>Garanti belgeleri · ürün bazında</h2><div class="bk-form-grid">${healthInput('warrantyDate','Garanti belgesi tarihi',h.warrantyDate,'date')}${healthInput('warrantyNo','Garanti belge no',h.warrantyNo)}</div><p class="table-note">Geçmiş şablonların ürün içeriğini ve hayvansal menşe beyanını güncel reçeteyle karşılaştırmadan onaylamayın. Şablon yoksa belge oluşturulmaz.</p><div class="tablewrap"><table class="bk-warranty-table"><thead><tr><th>Ürün</th><th>Garanti şablonu</th><th>İçerik teyidi</th><th>Çıktı</th></tr></thead><tbody>${rows.map(x=>{const a=warrantyFor(x,h),selected=h.warranties?.[x.id]||{};return `<tr><td>${esc(x.name)}<small>${fnum(x.qty)} kg</small></td><td><select data-warranty-template="${esc(x.id)}"><option value="">Şablon seç</option>${list.map(y=>`<option value="${esc(y.id)}" ${a?.id===y.id?'selected':''}>${esc(y.product)}</option>`).join('')}</select>${a?`<small>${esc(a.note||'')} · ${esc(a.sourceDate)} <a href="${esc(safeLink(a.source))}" target="_blank" rel="noopener noreferrer">Orijinali aç</a></small><details class="bk-spec-detail"><summary>İçeriği incele / düzelt</summary><p class="table-note">Her satır: Bileşen | Değer. Orijinal dosyayla karşılaştırın.</p><textarea data-warranty-rows="${esc(x.id)}" rows="5">${esc((selected.rows||a.rows).map(r=>r.join(' | ')).join('\n'))}</textarea></details>`:'<small>Ürün şablonu bulunamadı.</small>'}</td><td><label class="bk-confirm"><input type="checkbox" data-warranty-review="${esc(x.id)}" ${selected.reviewed&&selected.template===a?.id?'checked':''} ${a?'':'disabled'}> Reçete ve beyan doğrulandı</label></td><td><div class="bk-inline">${action('warranty-preview',ui('Önizle','Preview'),'tiny',x.id)}${action('warranty-xlsx','Excel','tiny',x.id)}${action('warranty-pdf','PDF','tiny',x.id)}${artworkToggle(d,'warranty:'+x.id)}</div></td></tr>`}).join('')}</tbody></table></div>${action('warranty-all','Tüm garanti belgeleri · PDF')}<p class="table-note">Teyit edilmemiş şablonlar yalnızca TASLAK çıktısı verir. Gerçek onay ve imza yetkilinin sorumluluğundadır.</p></div><div class="card bk-form"><h2>Sağlık sertifikası dosya kontrol listesi</h2><p class="sub">Drive'daki iki geçmiş siparişin belge sıralamasına göre. İşaretler sipariş dosyasıyla kaydedilir.</p><div class="bk-checklist">${t.checklist.map(([name,count,auto,note],i)=>`<label><input type="checkbox" data-health-list="${i}" ${h.checklist?.[i]?'checked':''}><span><b>${esc(name)}</b><small>${esc(note||'')}</small></span><span class="bk-copy-count">${count} ${name==='Garanti belgesi'?' / ürün':'nüsha'}</span><span class="bk-status-pill">${auto?'Hazırlanabilir':'Dış kaynak'}</span></label>`).join('')}</div><p class="table-note">Beyanname ve ön bildirim formunu yetkili sistemden alın. Etiketler ve resmî sağlık sertifikası ayrıca dosyaya eklenir.</p></div>`;
}
function healthWarn(d,k){
 const h=healthData(d),c=calcDoc(d),warn=[];
 if(!clean(d.company)||!clean(d.address)||!clean(h.country)||!h.date)warn.push('Müşteri, adres, ülke ve tarih eksik.');
 if(k==='permit'&&(!/^\d{12}$/.test(clean(h.hs12))||!h.customs||!h.productionYear||!h.origin||!h.pack||!c.net))warn.push('12 haneli GTİP, gümrük, menşe, üretim yılı, ambalaj ve miktar kontrol edilmeli.');
 if(k==='annex'&&(!c.rows.length||c.rows.some(x=>!x.name||!x.batch||!x.qty||x.bags===null)||!d.expiryDate||!h.registration||!h.transport))warn.push('Ekli liste için ürün, parti, miktar, SKT, işletme kayıt ve taşıma bilgileri gerekli.');
 if(!h.reviewed)warn.push('Sağlık belgesi alanları henüz doğrulanmadı.');if(k==='annex'&&c.warnings.some(x=>/çuval adedini|ambalaj ağırlığı/i.test(x)))warn.push('Paket hesabı kontrol edilmeli.');
 return warn;
}
const blockP=(v,extra={})=>({type:'p',text:String(v??''),...extra}),blockH=v=>({type:'h',text:v}),blockTable=(headers,rows)=>({type:'table',headers,rows});
function healthModel(d,k){
 const t=healthRecord();if(!t)throw Error('Sağlık şablonu bulunamadı.');const f=t.fixed,h=healthData(d),c=calcDoc(d),address=[d.company,d.address].filter(Boolean).join(' — '),seller=f.sellerName+' / '+f.sellerAddress,blocks=[],draft=!!d.__example||healthWarn(d,k).length>0||k==='permit';
 const basic=[['Adı','EKLİ LİSTE'],['Markası','EKLİ LİSTE'],['Miktarı (Net/Brüt)','EKLİ LİSTE'],['Ambalaj Tipi (Adet / koli)','EKLİ LİSTE'],['Üretim Tarihi','EKLİ LİSTE'],['Son Tüketim Tarihi','EKLİ LİSTE'],['Parti No','EKLİ LİSTE'],['Üretici Firma Adı ve Adresi',seller],['İhracatçı Firma Adı ve Adresi',seller]];
 let title='',over='';
 if(k==='ek4'){title='ETİKET TAAHHÜTNAMESİ';over='Ek-4';blocks.push(blockP(t.ek4),blockP(trDate(h.date),{right:true}),blockP('İhracatçı Firma Temsilcisinin\nAdı, Soyadı, İmzası, Kaşe ve Tarih',{sign:true}),blockH('Ürüne ait bilgiler:'),blockTable([], [...basic,['İade Eden Firma Adı ve Adresi',address]]));}
 else if(k==='ek5'){title='ALICI ÜLKE/İHRACATÇI FİRMA TALEBİ DOĞRULTUSUNDA ÜRETİLEN ÜRÜNLERİN YURTİÇİNDE SATIŞA SUNULMAYACAĞINA DAİR TAAHHÜTNAME';over='EK-5';blocks.push(blockP(trDate(h.date),{right:true}),blockP(t.ek5.replace('{{country}}',h.country||'........................')),blockP('Üretici/İhracatçı Firma Temsilcisinin\nAdı, Soyadı, İmzası, Kaşe ve Tarih',{sign:true}),blockH('Ürüne ait bilgiler;'),blockTable([], [['Gıda Maddesinin Adı','Ekli liste'],['Ürünün Markası','Ekli liste'],['Miktarı (Brüt/Net)','Ekli liste'],['Ambalaj Tipi (Adet/Koli)','Ekli liste'],['Üretim Tarihi','Ekli liste'],['Son Tüketim Tarihi','Ekli liste'],['Parti veya seri No','Ekli liste'],...basic.slice(7),['İthalatçı Firma Adı ve Adresi',address]]));}
 else if(k==='permit'){title='İHRACAT ÖN İZİN BELGESİ';blocks.push(blockTable([], [['Referans Numarası',''],['Belge Numarası',''],['Düzenleme Tarihi',''],['Son Geçerlilik Tarihi','']]),blockH('1- İhracatçı Firma'),blockTable([],[['a) Ünvanı',f.sellerName],['b) Adresi',f.sellerAddress],['c) Vergi Dairesi ve Numarası',f.tax]]),blockH('2- İthalatçı (Alıcı) Firma'),blockTable([],[['a) Ünvanı',d.company],['b) Adresi',d.address],['c) Yemin Gönderileceği Ülke',h.country]]),blockH('3- İhraç Edilecek Yemin'),blockTable([],[['a) Adı, Tipi','EKLİ LİSTE'],['b) G.T.İ.P. (12 li bazda)',h.hs12],['c) Üretim Yılı ve Menşei',`${h.productionYear}/${h.origin}`],['ç) Ambalaj Şekli',h.pack],['d) Miktarı (kg)',fnum(c.net)+' KG'],['e) Çıkış Gümrüğü',h.customs]]),blockP(t.permitApplicant),blockP('Firma Kaşesi\nYetkilisinin Adı-Soyadı\nİmza-Tarih',{sign:true}),blockH('KURUM TARAFINDAN DOLDURULACAK / ONAY'),blockP(t.permitAuthority),blockP(t.permitAuthority2),blockP('İl/İlçe Müdürü\nAdı-Soyadı\nİmza-Mühür',{sign:true}));}
 else if(k==='annex'){title='EKLİ LİSTE / ATTACHED LIST';over='Ek-2';blocks.push(blockTable([],[['Referans Numarası / Reference Number',h.reference],['Tarih / Date',trDate(h.date)],['Sağlık Sertifika No / Health Certificate No',h.certificate]]),blockTable(['No','Ürün Adı / Name of Product','Birim Net Ağırlık (kg)','Dış Ambalaj Adedi','Net Miktar (kg)','Parti / Seri No','Son Tüketim Tarihi'],[...c.rows.map((r,i)=>[i+1,r.name,fnum(c.pack)+' kg',fnum(r.bags)+' '+h.pack,fnum(r.qty),r.batch,trDate(d.expiryDate)]),['TOPLAM','','',fnum(c.bags),fnum(c.net),'','']]),blockTable([],[['Gideceği Ülke ve Yer',h.country],['Alıcının Adı ve Adresi',address],['Çıkış Gümrüğü',h.customs],['Depolama ve Nakil Sıcaklığı (°C)',h.temperature],['Nakil Aracı',h.transport],['Kayıt/Onay Tarih ve No',h.registration]]),blockP(t.annexTR),blockP(t.annexEN),blockP('Üretici/İhracatçı Firma Temsilcisinin\nAdı, Soyadı, İmzası, Kaşe ve Tarih\n\nİl / İlçe Müdürlüğü Mührü',{sign:true}));}
 else throw Error('Bilinmeyen sağlık belgesi.');
 return {kind:k,title,over,number:d.reference,date:h.date,landscape:false,logo:assetForLogo(),draft,example:!!d.__example,blocks};
}
function healthModelToBook(m){
 const out={kind:m.kind,title:m.title,sheet:({ek4:'Ek-4',ek5:'Ek-5',permit:'Ön İzin',annex:'Ekli Liste'})[m.kind]||'Sağlık',number:m.number,date:m.date,seller:'BİRSEN KİMYA SAN. A.Ş.',sellerDetails:'',logo:m.logo,rightLogo:m.rightLogo,stamp:m.stamp,signatureLabel:'Firma kaşesi / imza (kurum onayı değildir)',meta:[],sections:[],notes:[],landscape:false,draft:m.draft};
 for(const b of m.blocks)if(b.type==='table')out.sections.push({title:'',headers:b.headers.length?b.headers:['Alan','Değer'],rows:b.rows,totals:[]});else out.notes.push([b.type==='h'?b.text:'',b.type==='h'?'':b.text]);
 return out;
}
function healthDocumentHTML(models,filename){
 const content=models.map(m=>`<article class="normal"><div class="health-logos">${assetURI(m.logo)?`<img class="health-logo" src="${esc(assetURI(m.logo))}" alt="Birsen Kimya">`:'<span></span>'}${assetURI(m.rightLogo)?`<img class="health-gmp" src="${esc(assetURI(m.rightLogo))}" alt="GMP+">`:'<span></span>'}</div><div class="over">${esc(m.over)}</div><h1>${esc(m.title)}</h1>${m.draft?`<div class="draft">${m.example?'TARİHSEL ÖRNEK / TEST':'BAŞVURU TASLAĞI · İMZA / ONAY BEKLİYOR'}</div>`:''}${m.blocks.map(b=>b.type==='table'?`<table class="${b.headers.length?'grid':'pairs'}">${b.headers.length?`<thead><tr>${b.headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead>`:''}<tbody>${b.rows.map(r=>`<tr>${r.map((x,i)=>`<td ${!b.headers.length&&i===0?'class="key"':''}>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`:b.type==='h'?`<h2>${esc(b.text)}</h2>`:`<p class="${b.sign?'sign':b.right?'right':''}">${esc(b.text)}</p>`).join('')}<div class="health-company-art">${assetURI(m.stamp)?`<img src="${esc(assetURI(m.stamp))}" alt="Firma kaşesi / imza (kurum onayı değildir)">`:''}</div></article>`).join('');
 return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(filename)}</title><style>@page{size:A4 portrait;margin:12mm 13mm}*{box-sizing:border-box}body{margin:0;font:11pt Arial,sans-serif;color:#111}article{break-after:page}article:last-child{break-after:auto}.health-logos{height:19mm;display:flex;align-items:center;justify-content:space-between;margin-bottom:3mm}.health-logo{width:44mm;height:16mm;object-fit:contain;object-position:left center}.health-gmp{width:19mm;height:16mm;object-fit:contain;object-position:right center}.health-company-art{height:20mm;display:flex;align-items:center;justify-content:flex-end;break-inside:avoid}.health-company-art img{width:40mm;height:17mm;object-fit:contain;object-position:right center}.over{text-align:right;font-weight:bold}h1{font-size:13pt;line-height:1.25;text-align:center;margin:3mm 0 5mm}h2{font-size:11pt;margin:4mm 0 2mm}p{margin:2.5mm 0;white-space:pre-wrap;line-height:1.35}p.right{text-align:right}p.sign{text-align:right;white-space:pre-wrap;padding-top:6mm;margin-bottom:4mm;font-size:10pt;break-inside:avoid}.draft{text-align:center;color:#9a441d;font-size:9pt;border:1px solid #d9b39c;padding:1.5mm;margin-bottom:3mm}table{width:100%;border-collapse:collapse;font-size:10pt;margin:2mm 0 3mm;table-layout:fixed}.grid{font-size:9pt}.grid th:first-child{width:6%}.grid th:nth-child(2){width:24%}td,th{vertical-align:top;overflow-wrap:anywhere;padding:1.3mm 2mm}tr{break-inside:avoid}.pairs .key{font-weight:bold;width:41%;border-bottom:1px solid #ddd}.pairs td{border-bottom:1px solid #ddd}.grid th,.grid td{border:1px solid #999;text-align:left}.grid th{font-size:9pt;background:#e9eef1;print-color-adjust:exact}.grid thead{display:table-header-group}.toolbar{position:sticky;top:0;padding:8px;background:#eef2f5}.toolbar button{padding:8px 18px}@media print{.toolbar{display:none}}</style></head><body><div class="toolbar"><button onclick="window.print()">PDF olarak kaydet / Yazdır</button></div>${content}</body></html>`;
}
function healthPrint(models,filename){if(!session||!isSales()||!docDraft)return;openDocumentPrint(healthDocumentHTML(models,filename),filename,true)}
function makeHealthDocx(m){
 const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',WP='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing',A='http://schemas.openxmlformats.org/drawingml/2006/main',PIC='http://schemas.openxmlformats.org/drawingml/2006/picture',files={};
 const para=(text,{bold=false,size=22,align='left',before=0,after=100}={})=>`<w:p><w:pPr><w:jc w:val="${align}"/><w:spacing w:before="${before}" w:after="${after}" w:line="260" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="${size}"/>${bold?'<w:b/>':''}</w:rPr>${String(text??'').split('\n').map((x,i)=>`${i?'<w:br/>':''}<w:t xml:space="preserve">${xml(x)}</w:t>`).join('')}</w:r></w:p>`;
 const tbl=b=>{const n=Math.max(1,...b.rows.map(r=>r.length),b.headers.length),width=9500;const widths=n===2?[Math.round(width*.38),Math.round(width*.62)]:Array.from({length:n},(_,i)=>i===1?Math.round(width*.28):Math.floor(width*.72/(n-1)));return `<w:tbl><w:tblPr><w:tblW w:w="${width}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(k=>`<w:${k} w:val="single" w:sz="4" w:color="BBBBBB"/>`).join('')}</w:tblBorders><w:tblCellMar><w:top w:w="65" w:type="dxa"/><w:left w:w="95" w:type="dxa"/><w:bottom w:w="65" w:type="dxa"/><w:right w:w="95" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(x=>`<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${[...(b.headers.length?[b.headers]:[]),...b.rows].map((r,i)=>`<w:tr><w:trPr><w:cantSplit/>${b.headers.length&&i===0?'<w:tblHeader/>':''}</w:trPr>${Array.from({length:n},(_,j)=>`<w:tc><w:tcPr><w:tcW w:w="${widths[j]}" w:type="dxa"/>${b.headers.length&&i===0?'<w:shd w:fill="E9EEF1"/>':''}</w:tcPr>${para(r[j]??'',{bold:b.headers.length&&i===0||!b.headers.length&&j===0,size:20,after:0})}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>${para('',{after:0,size:4})}`};
 let body='',relationships=[],drawingId=0;
 const image=(art,key,px,align='left')=>{
  if(!assetValid(art))return '';
  const ext=art.mime==='image/png'?'png':'jpeg',id=++drawingId,rid='rIdArt'+id,cx=px*9525,cy=Math.max(1,Math.min(px*9525,Math.round(cx*(art.height||100)/(art.width||250))));
  files['word/media/'+key+'.'+ext]=unb64(art.data);
  relationships.push('<Relationship Id="'+rid+'" Type="'+R+'/image" Target="media/'+key+'.'+ext+'"/>');
  return '<w:p><w:pPr><w:jc w:val="'+align+'"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="'+key+'"/><a:graphic><a:graphicData uri="'+PIC+'"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="'+key+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
 };
 body+=image(m.logo,'logo',160,'left')||para('',{size:18,after:240});
 if(assetValid(m.rightLogo))body+=image(m.rightLogo,'gmp',66,'right');
 if(m.over)body+=para(m.over,{bold:true,align:'right'});
 body+=para(m.title,{bold:true,align:'center',size:26,before:120,after:160});
 if(m.draft)body+=para(m.example?'TARİHSEL ÖRNEK / TEST':'BAŞVURU TASLAĞI · İMZA / ONAY BEKLİYOR',{bold:true,align:'center',size:18});
 body+=m.blocks.map(b=>b.type==='table'?tbl(b):para(b.text,{bold:b.type==='h',align:b.sign||b.right?'right':'left',before:b.sign?220:b.type==='h'?120:0,after:b.sign?160:85,size:b.sign?20:22})).join('');
 body+=image(m.stamp,'company-stamp',160,'right')||para('',{size:18,after:240});
 if(relationships.length)files['word/_rels/document.xml.rels']='<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="'+P+'">'+relationships.join('')+'</Relationships>';
 files['word/document.xml']=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="${WP}" xmlns:a="${A}" xmlns:pic="${PIC}"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838" w:orient="portrait"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 files['_rels/.rels']=`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`;
 files['[Content_Types].xml']=`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
 return zipStore(files);
}
async function healthExport(k,format){
 if(!isSales()||!docDraft||docDraft.purpose==='proforma'||!isBirsenSeller(docDraft))return;const d=docDraft,w=healthWarn(d,k);if(!clean(d.company)||!clean(d.reference))throw Error('Önce müşteri ve sipariş referansını girin.');
 if(w.length&&!await panelConfirm('Eksik veya doğrulanmamış bilgiler var. Yalnızca TASLAK olarak çıktı alınsın mı?\n'+w.join('\n')))return;
 let m=healthModel(d,k);if(w.length){m.draft=true;m.stamp=null}const name=fileName(d,m,format==='docx'?'docx':format==='xlsx'?'xlsx':'pdf');{const prepared=directArtwork(d,[m],'health:'+k);if(!prepared)return;[m]=prepared}
 if(format==='docx')download(makeHealthDocx(m),name,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');else if(format==='xlsx')download(makeDocBook([healthModelToBook(m)]),name,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');else healthPrint([m],name);
}
async function healthBatch(){
 if(!isSales()||!docDraft||docDraft.purpose==='proforma'||!isBirsenSeller(docDraft))return;const d=docDraft;if(!clean(d.company)||!clean(d.reference))throw Error('Müşteri ve sipariş referansı gerekli.');
 const list=['annex','annex','permit','permit','ek4','ek5'],warnings=distinct(list.flatMap(k=>healthWarn(d,k)));
 if(warnings.length&&!await panelConfirm('Bazı alanlar doğrulanmadı. TASLAK başvuru seti oluşturulsun mu?\n'+warnings.join('\n')))return;
 if(!session||docDraft!==d||!isSales())return;let models=list.map(k=>{const m=healthModel(d,k);if(healthWarn(d,k).length){m.draft=true;m.stamp=null}return directArtwork(d,[m],'health:'+k)[0]});healthPrint(models,fileName(d,{title:'SAĞLIK SERTİFİKASI BAŞVURU SETİ',number:d.reference,date:healthData(d).date},'pdf'));
}
function warrantyModel(d,item,template,h){
 const chosen=h.warranties?.[item.id],ok=!!((chosen?.rows||template.rows).length&&chosen?.reviewed&&chosen.template===template.id&&h.reviewed&&!d.__example);
 return {kind:'warranty',title:'WARRANTY CERTIFICATE / GARANTİ BELGESİ'+(d.__example?' — TEST':''),sheet:'Garanti Belgesi',number:h.warrantyNo||d.reference,date:h.warrantyDate,seller:d.sellerName,sellerDetails:d.sellerAddress,logo:assetForLogo(),meta:[['Product Name / Ürün Adı',item.name],['Quantity / Miktar','Ekli Liste / Added List'],['Package / Paket','Ekli Liste / Added List'],['Shipment / Yükleme','Ekli Liste / Added List'],['Buyer / Alıcı',d.company],['Address / Adres',d.address]],sections:[{title:'THE PRODUCT CONTENT FEATURES WHICH, IS WRITTEN BELOW; / ÜRÜN İÇERİĞİ ÖZELLİKLERİ AŞAĞIDA YAZILIDIR;',headers:['Bileşen / Component',template.basis||'Specification / Değer'],rows:(chosen?.rows||template.rows),totals:[]}],notes:[['Beyan',ok?template.claim:'Hayvansal menşe beyanı ve güncel reçete doğrulaması bekleniyor.'],['Note',ok?template.guarantee:'TASLAK — geçmiş ürün içeriği, yetkili doğrulaması olmadan garanti olarak kullanılamaz.']],landscape:false,draft:!ok};
}
async function warrantyExport(itemId,format){
 const d=docDraft;if(!isSales()||!d||d.purpose==='proforma'||!isBirsenSeller(d))return;const h=healthData(d),item=calcDoc(d).rows.find(x=>x.id===itemId);if(!item)return;const t=warrantyFor(item,h);if(!t)throw Error('Önce ürün için doğrulanabilir bir garanti şablonu seçin.');
 let m=warrantyModel(d,item,t,h);if(m.draft&&!await panelConfirm('Güncel ürün içeriği ve beyan teyidi tamamlanmadı. TASLAK çıktı alınsın mı?'))return;const prepared=directArtwork(d,[m],'warranty:'+itemId);if(!prepared)return;[m]=prepared;const name=fileName(d,{...m,title:'GARANTİ BELGESİ - '+item.name},format==='xlsx'?'xlsx':'pdf');
 if(format==='xlsx')download(makeDocBook([m]),name,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');else printModels([m],name);
}
async function warrantyBatch(){
 const d=docDraft;if(!isSales()||!d||d.purpose==='proforma'||!isBirsenSeller(d))return;const h=healthData(d),rows=calcDoc(d).rows,models=rows.map(x=>{const t=warrantyFor(x,h);return t?warrantyModel(d,x,t,h):null});if(models.some(x=>!x))throw Error('Her ürün için bir garanti şablonu seçin.');if(!models.length)throw Error('Ürün satırı bulunamadı.');if(models.some(x=>x.draft)&&!await panelConfirm('Bazı ürünler teyit edilmedi. TASLAK belgeler de dahil edilsin mi?'))return;
 if(!session||docDraft!==d||!isSales())return;printModels(models.map((m,i)=>directArtwork(d,[m],'warranty:'+rows[i].id)[0]),fileName(d,{title:'GARANTİ BELGELERİ',number:d.reference,date:h.warrantyDate},'pdf'));
}
function onHealth(e){
 const el=e.target;if(!docDraft||!isSales()||!(el.dataset.health!==undefined||el.dataset.healthCheck!==undefined||el.dataset.healthList!==undefined||el.dataset.warrantyTemplate!==undefined||el.dataset.warrantyReview!==undefined||el.dataset.warrantyRows!==undefined))return;
 const d=docDraft;d.health=healthData(d);const h=d.health;
 if(el.dataset.health!==undefined){h[el.dataset.health]=el.value;if(!['warrantyDate','warrantyNo'].includes(el.dataset.health)){h.reviewed=false;const cb=$('[data-health-check="reviewed"]');if(cb)cb.checked=false}}
 if(el.dataset.healthCheck!==undefined)h[el.dataset.healthCheck]=el.checked;
 if(el.dataset.healthList!==undefined)h.checklist={...h.checklist,[el.dataset.healthList]:el.checked};
 if(el.dataset.warrantyTemplate!==undefined){h.warranties={...h.warranties,[el.dataset.warrantyTemplate]:{template:el.value,reviewed:false}};docDirty=!d.__example;render();return}
 if(el.dataset.warrantyRows!==undefined){const item=calcDoc(d).rows.find(x=>x.id===el.dataset.warrantyRows),t=item?warrantyFor(item,h):null;if(t){const rows=el.value.split('\n').map(v=>v.split('|').map(x=>x.trim())).filter(v=>v.length===2&&v[0]&&v[1]);h.warranties={...h.warranties,[item.id]:{template:t.id,rows,reviewed:false}};const cb=document.querySelector(`[data-warranty-review="${CSS.escape(item.id)}"]`);if(cb)cb.checked=false;}}
 if(el.dataset.warrantyReview!==undefined){const row=calcDoc(d).rows.find(x=>x.id===el.dataset.warrantyReview),t=row?warrantyFor(row,h):null;h.warranties={...h.warranties,[el.dataset.warrantyReview]:{...h.warranties?.[el.dataset.warrantyReview],template:t?.id||'',reviewed:el.checked}}}
 updateDocCalc()
}
document.addEventListener('change',onHealth);
document.addEventListener('input',e=>{if(e.target.dataset.health!==undefined)onHealth(e)});
let guideStep=-1,guideSteps=[],guideLastFocus=null;
const makeGuideSteps=()=>[
 {p:'home',target:'#bkOperationsDashboard',title:'Dış Ticaret Paneline hoş geldiniz',body:'Bu panelde tüm işlemler ortak veri tabanında tutulur. Sol menüden çalışma alanlarına geçin.'},
 {p:'crm',target:'[data-bk="new-customer"]',title:'1. Müşteri bilgilerini kaydedin',body:'Firma, ülke, adres ve ilgili kişiyi CRM’de bir kez kaydedin. Yeni evraklarda müşteri seçildiğinde bu alanlar otomatik dolar.'},
 {p:'products',target:'[data-bk="new-product"]',title:'2. Ürünleri tanımlayın',body:'Ürün satırına tıklayın. Ülke fiyatları, ambalaj, reçete, analiz ve etiket arşivi aynı ürün kimliğine bağlıdır.'},
 {p:'documents',target:'[data-bk="doc-new"]',title:'3. Sipariş / evrak dosyasını oluşturun',body:'CRM müşterisini seçip proforma hazırlayın. Kabul sonrası kesin siparişe dönüştürün; kaydetme lojistiği otomatik bağlar.'},
 {p:'documents',target:'[data-bk="doc-example"]',title:'4. Önce geçmiş sipariş ile test edin',body:'Geçmiş örnek (test) varsa açın. Gerçek sipariş olarak kaydedilmez. Şirket verilerini yetkisiz kişilere göstermeyin.'},
 {p:'quotes',target:'.bk-geography',title:'5. Navlun teklifini seçin',body:'Ülke ve limanı seçin, hat ve forwarder tekliflerini USD bazında karşılaştırın. Lojistik kaydında teklif seçmek alanları otomatik doldurur.'},
 {p:'orders',target:'#orderTable',title:'6. Bağlı lojistik kaydını yönetin',body:'Kesin siparişe bağlı kaydı açın. Ortak bilgiler iki ekrandan güncellenir; navlun ve operasyon durumlarını lojistikte takip edin.'},
 {p:'labels',target:'.bk-label-table',title:'7. Etiket stoklarını takip edin',body:'Fiziksel sayımı girin. Kesin sipariş rezervasyonunu tekrar manuel girmeyin. Kullanılabilir adet hesaplanır.'},
 {p:'documents',target:'.bk-doc-history-tabs',title:'8. Evrakları çıkarın',body:'Sipariş dosyasındaki 1–6 adımları izleyin. Çıktılar sekmesinden ayrı Excel/PDF, sağlık sekmesinden Ek-4, Ek-5, ön izin, ekli liste ve garanti taslaklarını alın.'}
].filter(s=>(isSales()||!['crm','documents','products'].includes(s.p))&&(s.target!=='[data-bk="doc-example"]'||state.doc_settings.some(x=>x.id==='example-bsf-26'&&x.doc)));
function endGuide(mark=true){
 const root=document.getElementById?.('bkGuide');if(root)root.remove();guideStep=-1;
 if(mark&&session?.user?.id)try{localStorage.setItem('bk-guide-v32-'+session.user.id,'1')}catch{}
 if(guideLastFocus?.isConnected)guideLastFocus.focus?.();guideLastFocus=null;
}
function startGuide(){
 if(!session)return;if(docDirty&&!docDraft?.__example){toast('Tanıtımı başlatmadan önce evrakı kaydedin veya listeye dönün.');return}
 if(drawer){toast('Önce açık kayıt penceresini kapatın.');return}
 if(docDraft){docDraft=null;docDirty=false;docRev=null}
 guideLastFocus=document.activeElement;guideSteps=makeGuideSteps();guideStep=0;showGuideStep()
}
function guideTarget(s,openDetails=false){
 const candidates=Array.from(document.querySelectorAll(s.target));
 const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]');
 if(openDetails)for(const e of candidates){const d=e.closest('details.bk-doc-block');if(d&&!d.hidden)d.open=true}
 const actual=candidates.find(visible);
 if(actual)return {element:actual,hint:''};
 const mobile=matchMedia('(max-width:780px)').matches;
 if(mobile&&s.target==='#nav'&&visible($('#bkMobileNav')))return {element:$('#bkMobileNav'),hint:'Telefonda çalışma alanlarına alt menüden veya Menü düğmesinden ulaşabilirsiniz.'};
 const toggle=$('[data-mobile-actions]');
 if(mobile&&candidates.some(e=>e.closest('#bkMobileActionPanel'))&&visible(toggle))return {element:toggle,hint:'Bu işlem telefonda İşlemler menüsünün içinde. Turu bitirdikten sonra menüyü açabilirsiniz.'};
 return {element:null,hint:'Bu alan mevcut ekran düzeninde görünmüyor olabilir. İlgili sekmeyi ve erişim yetkinizi kontrol edin.'};
}
function guideGeometry(){
 if(guideStep<0)return;const root=document.getElementById('bkGuide'),s=guideSteps[guideStep];if(!root||!s)return;const target=guideTarget(s),el=target.element;
 const hole=root.querySelector('.bk-guide-hole'),box=root.querySelector('.bk-guide-card');
 const vw=window.innerWidth,vh=window.visualViewport?.height||window.innerHeight,bw=Math.max(0,Math.min(405,vw-24));
 Object.assign(box.style,{width:bw+'px',maxHeight:Math.max(90,vh-24)+'px'});const bh=box.getBoundingClientRect().height;
 const r=el?.getBoundingClientRect(),margin=5,left=r?Math.max(0,r.left-margin):0,top=r?Math.max(0,r.top-margin):0,right=r?Math.min(vw,r.right+margin):0,bottom=r?Math.min(vh,r.bottom+margin):0;
 const showHole=!!r&&right>left&&bottom>top;
 hole.style.display=showHole?'block':'none';root.style.background=showHole?'transparent':'rgba(12,24,34,.75)';
 if(showHole)Object.assign(hole.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});
 const x=Math.max(12,Math.min(vw-bw-12,showHole?left:(vw-bw)/2));
 let y=showHole?bottom+14:(vh-bh)/2;if(y+bh>vh-12)y=showHole?top-bh-14:vh-bh-12;if(y<12)y=Math.max(12,vh-bh-12);
 Object.assign(box.style,{left:x+'px',top:y+'px'});
}
function showGuideStep(){
 if(guideStep<0||guideStep>=guideSteps.length){endGuide();return}const s=guideSteps[guideStep];if(!panelPageAllowed(s.p)){endGuide(false);toast('Bu eğitim ekranına erişim yetkiniz yok.');return}if(!s.stay&&page!==s.p){navigate(s.p);if(page!==s.p){endGuide(false);toast('İlgili ekran açılamadı. Açık taslağı veya kayıt penceresini kontrol edin.');return}}else if(s.docTab&&docDraft&&docTab!==s.docTab){docTab=s.docTab;render()}else if(s.crmTab&&crmTab!==s.crmTab){crmTab=s.crmTab;render()}
 const resolved=guideTarget(s,true),target=resolved.element;target?.scrollIntoView?.({block:'center',inline:'nearest',behavior:'instant'});
 document.getElementById('bkGuide')?.remove();const root=document.createElement('div');root.id='bkGuide';root.className='bk-guide';root.innerHTML=`<div class="bk-guide-hole"></div><div class="bk-guide-card" role="dialog" aria-modal="true" aria-label="Tanıtım turu"><div class="bk-guide-top"><small>ADIM ${guideStep+1} / ${guideSteps.length}</small><button type="button" data-guide="close" aria-label="Kapat">×</button></div><h2>${esc(s.title)}</h2><p>${esc(s.body)}</p><div class="bk-guide-controls"><button class="btn" type="button" data-guide="back" ${guideStep===0?'disabled':''}>Geri</button><button class="btn primary" type="button" data-guide="next">${guideStep===guideSteps.length-1?'Bitir':'İleri'}</button></div></div>`;
 if(resolved.hint){const hint=document.createElement('p');hint.className='bk-guide-hint';hint.textContent=resolved.hint;root.querySelector('.bk-guide-controls').before(hint)}document.body.appendChild(root);guideGeometry();root.querySelector('[data-guide="next"]')?.focus({preventScroll:true});requestAnimationFrame(guideGeometry);
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-guide]');if(!b)return;e.preventDefault();e.stopPropagation();if(b.dataset.guide==='close')endGuide();else if(b.dataset.guide==='next'){guideStep++;showGuideStep()}else if(b.dataset.guide==='back'&&guideStep>0){guideStep--;showGuideStep()}});
document.addEventListener('keydown',e=>{if(guideStep>=0&&e.key==='Escape'){e.preventDefault();endGuide()}});
window.addEventListener?.('resize',guideGeometry);window.visualViewport?.addEventListener('resize',guideGeometry);
function maybeGuide(){if(!session||page!=='home'||guideStep>=0)return;let seen=false;try{seen=localStorage.getItem('bk-guide-v32-'+session.user.id)==='1'}catch{}if(!seen)startGuide()}
function helpPage(){
 return heading('Nasıl Kullanılır?','Yeni başlayanlar için adım adım dış ticaret çalışma akışı.','<button class="btn primary" type="button" data-ops-open="training">'+esc(ui('Personel Eğitim Merkezi','Staff Training Center'))+'</button>'+action('guide-start','Ekran üzerinde tanıtımı başlat'))+`<div class="bk-help-entry"><div><h2>Personel Eğitim Merkezi</h2><p>Adım adım derslere, ekran rehberlerine ve kendi eğitim ilerlemenize ulaşın.</p></div><button class="btn primary" type="button" data-ops-open="training">Eğitimi aç / devam et</button></div><div class="bk-help-grid">${makeGuideSteps().slice(1).map((x,i)=>`<div class="card bk-form"><div class="bk-help-number">${i+1}</div><h2>${esc(x.title.replace(/^\d+\.\s*/,''))}</h2><p>${esc(x.body)}</p><button class="btn" data-page="${esc(x.p)}">Bölümü aç</button></div>`).join('')}</div>`;
}


const labelColors=['Beyaz','Sarı','Turuncu','Kırmızı','Yeşil','Mor','Pembe','Mavi'];
const labelSwatches={Beyaz:'#fff',Sarı:'#f6d747',Turuncu:'#ef9341',Kırmızı:'#d94b46',Yeşil:'#44a873',Mor:'#9173b7',Pembe:'#e6a0bd',Mavi:'#6095d5'};
const canonicalProduct=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('en-US').replace(/[^a-z0-9]/g,'');
function productForItem(x){if(x.productId){const p=products().find(p=>p.id===x.productId);if(p)return p}const k=canonicalProduct(x.name);return k?products().find(p=>[p.name,...(p.aliases||[])].some(a=>canonicalProduct(a)===k)):null}
function packagingFor(p,c){
 const rules=Array.isArray(p?.packagingRules)?p.packagingRules:[],r=clean(c)?rules.find(x=>countryKey(x.country)===countryKey(c)):null;
 const unanimous=k=>{const a=distinct(rules.map(x=>x[k]));return a.length===1?a[0]:''};
 return {bag:r?.bag||p?.bag||unanimous('bag'),labelColor:r?.labelColor||p?.labelColor||unanimous('labelColor'),source:r?.source||'',country:r?.country||''};
}
function allBagNames(){const a=state.doc_settings.find(x=>x.id==='document-assets')?.bags||{},b=state.doc_settings.find(x=>x.id==='bag-catalog-v33')?.aliases||{};return distinct([...bagChoices,...Object.keys(a),...Object.keys(b),...products().flatMap(p=>[p.bag,...(p.packagingRules||[]).map(x=>x.bag)])])}
function bagOptions(value='',required=false){return `<option value=""${required?' disabled':''}${!clean(value)?' selected':''}>${esc(ui('Çuval seçiniz','Select bag'))}</option>${distinct([...allBagNames(),value]).map(v=>`<option value="${esc(v)}" data-no-i18n${v===clean(value)?' selected':''}>${esc(v)}</option>`).join('')}`}
function colorChip(c){return c?`<span class="bk-color-chip"><i style="background:${labelSwatches[c]||'#fff'}"></i>${esc(c)}</span>`:'—'}
function matchPackaging(d,interactive){
 if(!d)return;
 
 let count=0;for(const x of d.items||[]){const p=productForItem(x);if(!p)continue;const pack=packagingFor(p,d.country);x.productId=p.id;if(d.__example)x.name=p.name;if(!x.bag)x.bag=pack.bag;if(!x.labelColor)x.labelColor=pack.labelColor;if(!x.label)x.label=p.label||x.name;count++}
 if(interactive){d.signatureApproved=false;docDirty=!d.__example;render();toast(`${count} ürün listesiyle eşleştirildi.`)}
}
function itemSelect(i,key,vals,value,placeholder){
 const color=key==='labelColor'?labelSwatches[value]:null;return `<select ${color?`class="bk-label-select" style="background-color:${esc(color)};color:${['Kırmızı','Mor','Mavi'].includes(value)?'#fff':'#172b39'}"`:key==='labelColor'?'class="bk-label-select"':''} data-di="${i}" data-ik="${esc(key)}" title="${esc(placeholder)}"><option value="">${esc(placeholder)}</option>${distinct([...vals,value]).map(v=>`<option value="${esc(v)}"${v===clean(value)?' selected':''}>${esc(v)}</option>`).join('')}</select>`
}
function itemsEditorV33(d,c){
 const opts=[...products()].sort((a,b)=>String(a.name).localeCompare(String(b.name),'tr'));
 const tr=ui;
 const numInput=(i,k,v,label)=>`<input aria-label="${esc(label)}" data-di="${i}" data-ik="${k}" type="number" min="0" step="any" value="${esc(v)}" inputmode="decimal">`;
 return `<div class="card bk-form bk-item-editor"><div class="panel-head"><div><h2>${esc(tr('Ürün satırları','Products'))}</h2><small>${esc(tr('Ürünü seçin; kayıtlı çuval ve etiket bilgileri otomatik gelir.','Select the product; saved bag and label details fill in automatically.'))}</small></div><div class="bk-inline">${action('doc-add-item',tr('Ürün satırı ekle','Add product line'),'primary')}</div></div><div class="tablewrap bk-product-wrap"><table class="bk-products bk-compact-products"><colgroup>${[23,13,9,8,9,18,9,9,2].map(v=>`<col style="width:${v}%">`).join('')}</colgroup><thead><tr><th>${esc(tr('Ürün','Product'))}</th><th>HS Code</th><th>${esc(tr('Net kg','Net kg'))}</th><th>${esc(d.currency)}/kg</th><th>${esc(tr('Tutar','Amount'))}</th><th>${esc(tr('Çuval','Bag'))}</th><th>${esc(tr('Etiket','Label'))}</th><th>${esc(tr('Parti no','Batch no.'))}</th><th></th></tr></thead><tbody>${d.items.map((x,i)=>{
 const p=productForItem(x),selected=p?.id||'',src=assetURI(assetForBag(x.bag)),oldName=clean(x.name);
 const optionName=v=>v.id===selected&&oldName?oldName:v.name;
 const productSelect=`<select class="bk-product-select" aria-label="${esc(tr('Ürün','Product'))}" title="${esc(oldName)}" data-di="${i}" data-ik="productId"><option value="" disabled${!selected&&!oldName?' selected':''}>${esc(tr('Ürün seçiniz','Select product'))}</option>${!selected&&oldName?`<option value="__existing__" selected data-no-i18n>${esc(oldName)}</option>`:''}${opts.map(v=>`<option value="${esc(v.id)}" data-no-i18n${v.id===selected?' selected':''}>${esc(optionName(v))}</option>`).join('')}</select>`;
 const thumb=src?`<button class="bk-bag-thumb" type="button" data-bk="bag-image" data-bkid="${esc(x.bag)}" title="${esc(tr('Çuvalı büyüt','Enlarge bag'))}" aria-label="${esc(tr('Çuvalı büyüt','Enlarge bag'))}"><img src="${esc(src)}" alt="${esc(x.bag)}"></button>`:`<span class="bk-bag-no-image" title="${esc(tr('Görsel bulunamadı','No image available'))}">—</span>`;
 return `<tr><td>${productSelect}</td><td><input aria-label="HS Code" data-di="${i}" data-ik="hs" value="${esc(clean(x.hs)||lineDefaultHS(d,x))}"></td><td>${numInput(i,'qty',x.qty,'Net kg')}</td><td>${numInput(i,'price',x.price,d.currency+'/kg')}</td><td class="num bk-item-total" id="itemAmount${i}">${amt(numeric(x.qty)!==null&&numeric(x.price)!==null?round(n0(x.qty)*n0(x.price)):null,d.currency)}</td><td><div class="bk-compact-bag"><select aria-label="${esc(tr('Çuval','Bag'))}" title="${esc(x.bag)}" data-di="${i}" data-ik="bag">${bagOptions(x.bag)}</select>${thumb}</div></td><td>${itemSelect(i,'labelColor',labelColors,x.labelColor,tr('Renk','Colour'))}</td><td><input data-di="${i}" data-ik="batch" value="${esc(x.batch)}" title="${esc(x.batch)}" aria-label="${esc(tr('Parti no','Batch no.'))}"></td><td class="bk-remove-cell">${action('doc-remove-item','×','bk-remove',String(i),'aria-label="'+esc(tr('Ürün satırını sil','Remove product line'))+'"')}</td></tr>`;
 }).join('')}</tbody></table></div>${documentProductFooter(d,c,true)}</div>`;
}
function showBagImage(name){
 const src=assetURI(assetForBag(name));if(!src){toast(ui('Bu çuval için görsel bulunamadı.','No image found for this bag.'));return}
 document.getElementById('bkBagImageDialog')?.remove();const el=document.createElement('dialog');el.id='bkBagImageDialog';el.className='bk-v33-dialog';el.innerHTML=`<div class="bk-dialog-head"><h2 data-no-i18n>${esc(name)}</h2><button type="button" class="btn" aria-label="${esc(ui('Kapat','Close'))}">×</button></div><img class="bk-bag-large" src="${esc(src)}" alt="${esc(name)}">`;document.body.appendChild(el);el.querySelector('button').onclick=()=>el.close();el.addEventListener('close',()=>el.remove(),{once:true});el.showModal();
}
function bagPreview(name,withName=true,lazy=false){const src=assetURI(assetForBag(name));return `<div class="bk-catalog-bag">${src?`<button class="bk-bag-thumb" type="button" data-bk="bag-image" data-bkid="${esc(name)}" title="${esc(ui('Çuvalı büyüt','Enlarge bag'))}"><img ${lazy?'loading="lazy" decoding="async" ':''}src="${esc(src)}" alt="${esc(name)}"></button>`:''}${withName?`<span data-no-i18n>${esc(name||'—')}</span>`:''}${name&&!src?`<small>${esc(ui('Görsel yok','No image'))}</small>`:''}</div>`}

function productOrderSources(p,c=''){const a=Array.isArray(p?.orderSources)?p.orderSources:[];return a.filter(x=>!clean(c)||countryKey(x.country)===countryKey(c))}
function historicalHsInfo(p,c=''){
 const a=productOrderSources(p,c).filter(x=>/^(?:\d{6}|\d{8}|\d{10}|\d{12})$/.test(clean(x.hs))).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 const codes=distinct(a.map(x=>clean(x.hs))),conflict=codes.some(x=>codes.some(y=>!x.startsWith(y)&&!y.startsWith(x))),allCodes=distinct(productOrderSources(p).map(x=>clean(x.hs))),manual=!!clean(p?.hs)&&!allCodes.includes(clean(p.hs));
 const hs=manual?clean(p.hs):clean(c)&&productOrderSources(p,c).length?(a[0]?.hs||''):clean(p?.hs)||a[0]?.hs||'';
 return {hs,codes,conflict,manual,source:a[0],review:!hs||conflict||a.some(x=>/teyit|doğrulanmadı|farklıdır/i.test(x.note||''))}
}
function productHsForDocument(p,c=''){
 if(!p)return DEFAULT_HS_CODE;
 const info=historicalHsInfo(p,c);
 if(info.manual)return clean(p.hs);
 if(!productOrderSources(p).length)return clean(p.hs);
 if(clean(c)&&!productOrderSources(p,c).length)return '';
 return info.review?'':clean(info.hs)
}
function lineDefaultHS(d,x){return productHsForDocument(productForItem(x),d.country)}
function historicalPack(p,c=''){
 const values=distinct(productOrderSources(p,c).map(x=>Number.isFinite(x.pack)&&x.pack>0?String(x.pack):''));
 return values.length===1?Number(values[0]):values.length>1?null:numeric(p.pack)
}
function productOrderArchive(p){
 const rows=[...productOrderSources(p)].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))),t=ui;if(!rows.length)return '';
 const data=rows.map(r=>{const valid=/^[A-Za-z0-9_-]{10,200}$/.test(String(r.driveId||'')),url=valid?'https://drive.google.com/file/d/'+encodeURIComponent(r.driveId)+'/view':'',source=url?'<button class="btn tiny" type="button" data-bk-source-preview="'+esc(r.driveId)+'">'+esc(t('Orijinali önizle','Preview original'))+'</button>':'—';
 return '<tr><td>'+text(r.country)+'<small>'+text(r.customer)+'</small></td><td>'+text(r.type)+'<small>'+text(r.ref)+'</small></td><td>'+dateFmt(r.date)+'</td><td>'+text(r.name)+'</td><td>'+text(r.hs||'—')+'</td><td>'+text(r.qty)+' '+text(r.unit)+'</td><td>'+text(r.pack!=null?r.pack+' kg':'—')+'<small>'+text(r.bag)+'</small><small>'+text(r.label)+'</small></td><td>'+text(r.note||'')+'</td><td>'+source+'</td></tr>'});
 return crmSection(t('Geçmiş sipariş ürün kayıtları','Historical order product records'),gridTable('product-history',['!country-customer','!reference','date','product-name','hs','quantity','package-label','review','!source'],[t('Ülke / müşteri','Country / customer'),t('Belge / referans','Document / reference'),t('Tarih','Date'),t('Kaynak ürün adı','Source product name'),'HS Code',t('Miktar','Quantity'),t('Ambalaj / etiket','Package / label'),t('Kontrol notu','Review note'),t('Kaynak','Source')],data),t('Bu kayıtlar tarihî belgelerdeki değerlerdir; farklı ülke, ürün formülü veya gümrük kodları yeni evraktan önce teyit edilmelidir.','Historical source values must be verified for the new country, formulation and customs declaration.'))
}

function catalogueCountries(){
 const vals=[...products().flatMap(p=>[p.referencePrices?.country,...(p.packagingRules||[]).map(x=>x.country),...(p.countryPrices||[]).map(x=>x.country),...productOrderSources(p).map(x=>x.country)]),...countryList()];
 const map=new Map();for(const c of vals){if(clean(c)&&!map.has(countryKey(c)))map.set(countryKey(c),c)}
 return [...map.values()].sort((a,b)=>a.localeCompare(b,'tr'));
}
function countryPrice(p,c,currency){return (p.countryPrices||[]).find(x=>countryKey(x.country)===countryKey(c)&&x.currency===currency)||null}
function countryHasProduct(p,c){return !!c&&(countryKey(p.referencePrices?.country)===countryKey(c)||(p.packagingRules||[]).some(x=>countryKey(x.country)===countryKey(c))||(p.countryPrices||[]).some(x=>countryKey(x.country)===countryKey(c))||productOrderSources(p,c).length>0)}
function catalogLabelColour(value){
 const c=labelColorKey(value),names={Beyaz:['Beyaz etiket','White label'],Sarı:['Sarı etiket','Yellow label'],Turuncu:['Turuncu etiket','Orange label'],Kırmızı:['Kırmızı etiket','Red label'],Yeşil:['Yeşil etiket','Green label'],Mor:['Mor etiket','Purple label'],Pembe:['Pembe etiket','Pink label'],Mavi:['Mavi etiket','Blue label']};
 if(!c)return clean(value)?`<span class="bk-catalog-label-plain">${esc(value)}</span>`:`<span class="bk-catalog-label-plain">${esc(ui('Etiket rengi belirtilmedi','Label colour not set'))}</span>`;
 const bg=labelSwatches[c],name=ui(...names[c]);
 return `<span class="bk-catalog-label" style="--catalog-label-bg:${bg}">${esc(name)}</span>`;
}
function catalogPageV33(){
 if(!isSales())return heading('Ürün Listesi','Yetkili kullanıcılar.');
 const countries=catalogueCountries(),all=products().filter(p=>!productQuery||low([p.name,p.code,p.hs,p.category,...(p.aliases||[]),...productOrderSources(p).map(x=>x.hs)].join(' ')).includes(low(productQuery))).sort((a,b)=>String(a.name).localeCompare(String(b.name),'tr')),a=catalogCountry?all.filter(p=>countryHasProduct(p,catalogCountry)):all;
 const refFmt=v=>v===null||v===undefined?'—':fnum(v)+' USD';
 const en=window.BKI18n?.lang()==='en',tr=(a,b)=>en?b:a;
 const headers=catalogCountry?[tr('Ürün / Kod','Product / Code'),tr('Kategori','Category'),tr('HS / paket','HS / package'),tr('Onaylı fiyat / kg','Approved price / kg'),tr('Kaynak maliyet','Source cost'),tr('Kaynak satış / yeni','Source selling / new'),tr('Çuval / Etiket','Bag / Label'),tr('Ayar','Settings')]:[tr('Ürün / Kod','Product / Code'),tr('Kategori','Category'),tr('HS / paket','HS / package'),tr('Ülke kayıtları','Country records'),tr('Genel çuval','Default bag'),tr('Etiket','Label'),tr('Ayar','Settings')];
 const toolbar=`<div class="bk-catalog-toolbar"><input class="field-control search" id="productSearch" placeholder="${esc(tr('Ürün, kod veya HS ara…','Search product, code or HS…'))}" value="${esc(productQuery)}">${action('products-search',tr('Ara','Search'))}<select id="catalogCountry" class="field-control" aria-label="${esc(tr('Ülke kataloğu','Country catalogue'))}"><option value="">${esc(tr('Tüm ürünler','All products'))}</option>${countries.map(c=>`<option value="${esc(c)}"${countryKey(c)===countryKey(catalogCountry)?' selected':''}>${esc(c)}</option>`).join('')}</select>${catalogCountry?action('country-product-add',tr('Ülkeye ürün ekle','Add product to country'),'tiny'):''}<small>${a.length} ${esc(tr('ürün','products'))}</small></div>`;
 const rows=a.map(p=>{
  const r=catalogCountry&&countryKey(p.referencePrices?.country)===countryKey(catalogCountry)?p.referencePrices:null;
  const pr=(p.packagingRules||[]).filter(q=>countryKey(q.country)===countryKey(catalogCountry));
  const cp=(p.countryPrices||[]).filter(q=>countryKey(q.country)===countryKey(catalogCountry));
  const countries=distinct([p.referencePrices?.country,...(p.packagingRules||[]).map(x=>x.country),...(p.countryPrices||[]).map(x=>x.country),...productOrderSources(p).map(x=>x.country)]);const hi=historicalHsInfo(p,catalogCountry||''),packageKg=historicalPack(p,catalogCountry||'');
  const base=`<td class="cell-title">${text(p.name)}${p.code&&p.code!==p.name?`<small>${text(p.code)}</small>`:''}</td><td class="bk-category-cell"><b>${text(p.category)}</b></td><td>${text(hi.hs||'—')}${hi.review?`<small class="bk-feed-warning">${esc(tr('HS teyidi gerekli','Verify HS code'))}</small>`:''}<small>${packageKg!==null?fnum(packageKg)+' kg':tr('Paket teyidi','Verify packaging')}</small></td>`;
  if(!catalogCountry){const pk=packagingFor(p,'');return `<tr data-row="products" data-id="${esc(p.id)}">${base}<td>${countries.length?countries.map(c=>`<small>${esc(c)}</small>`).join(''):'—'}</td><td>${bagPreview(pk.bag,true,true)}</td><td>${catalogLabelColour(pk.labelColor)}</td><td>${action('catalog-country','Ülke ayarı','tiny',p.id)}</td></tr>`}
  return `<tr data-row="products" data-id="${esc(p.id)}">${base}<td>${cp.length?cp.map(x=>`<div><b>${amt(numeric(x.price),x.currency)}</b><small>${tr('Maliyet','Cost')}: ${amt(numeric(x.cost),x.currency)}</small></div>`).join(''):'—'}</td><td>${refFmt(r?.cost)}${r?.cost!=null?`<small>${esc(r.costDate||'')} · ${tr('Kaynak','Source')}</small>`:''}</td><td>${refFmt(r?.newPrice??r?.sale??r?.sept)}${r?`<small>${esc(r.customer||'')} · ${tr('Referans','Reference')}</small>`:''}</td><td>${pr.map(q=>`<div class="bk-pack-rule">${bagPreview(q.bag,true,true)}${catalogLabelColour(q.labelColor)}</div>`).join('')||'—'}</td><td>${action('catalog-country',tr('Ülke ayarı','Country settings'),'tiny',p.id)}</td></tr>`;
 });
 return heading('Ürün Listesi','','<button type="button" class="btn" data-feed-open="coa">'+esc(tr('Formül Analizi ve Rasyon','Formulation and Rations'))+'</button>'+flowBtn('prices',tr('Fiyat geçmişi','Price history'))+action('products-export','Excel indir')+action('new-product','Yeni ürün','primary'))+`<div class="card bk-catalog-table ${catalogCountry?'bk-catalog-country':'bk-catalog-general'}">${toolbar}${gridTable(catalogCountry?'products-country':'products-all',catalogCountry?['!product','category','hs-pack','approved-price','source-cost','source-selling','bag-label','!settings']:['!product','category','hs-pack','countries','bag','label','!settings'],headers,rows,tr('Bu ülke için henüz ürün tanımlanmadı. Ülkeye ürün ekle ile başlayın.','No products configured for this country. Add a product to begin.'))}<p class="bk-catalog-note">${esc(catalogCountry?tr('Kaynak fiyatlar tarihli referanstır. Onaylı kg fiyatları yalnızca bu ülke ve para birimi için geçerlidir.','Source prices are historical references. Approved kg prices apply only to this country and currency.'):tr('Tüm ürünler genel ürün kartlarıdır. Ülke seçerek ülkeye özel fiyat, maliyet ve ambalajı görün.','All products lists master product records. Select a country to view country-specific prices, costs and packaging.'))}</p></div>`;
}
function countryProductPicker(){
 const el=makeV33Dialog(ui('Ülkeye ürün ekle','Add product to country'),`<form><p>${esc(catalogCountry)}</p><div class="field"><label>${esc(ui('Ürün','Product'))}</label><select name="pid" required><option value="">${esc(ui('Seçiniz','Select'))}</option>${products().filter(p=>!countryHasProduct(p,catalogCountry)).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></div><button type="submit" class="btn primary">${esc(ui('Ülke ayarlarını aç','Open country settings'))}</button></form>`);
 el.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const p=products().find(p=>p.id===new FormData(e.target).get('pid'));el.remove();if(p)countryProductEditor(p,catalogCountry)});
}
function countryProductEditor(p,country=''){
 if(!canWrite()||!p)return;
 const el=makeV33Dialog(ui('Ülke ürün ayarları','Country product settings'),`<form><p><b>${esc(p.name)}</b></p><div class="field"><label>${esc(ui('Ülke','Country'))}</label><select name="country" required><option value="">${esc(ui('Seçiniz','Select'))}</option>${catalogueCountries().map(c=>`<option value="${esc(c)}"${countryKey(c)===countryKey(country)?' selected':''}>${esc(c)}</option>`).join('')}</select></div><div class="field"><label>${esc(ui('Para birimi','Currency'))}</label><select name="currency">${currencies.map(c=>`<option>${esc(c)}</option>`).join('')}</select></div><div class="field"><label>${esc(ui('Onaylı satış / kg','Approved selling / kg'))}</label><input name="price" type="number" min="0" step="any"></div><div class="field"><label>${esc(ui('Onaylı maliyet / kg','Approved cost / kg'))}</label><input name="cost" type="number" min="0" step="any"></div><div class="field"><label>${esc(ui('Çuval adı','Bag name'))}</label><select name="bag">${bagOptions(p.bag)}</select><div id="bkCountryBagPreview" class="bk-general-bag-preview"></div></div><div class="field"><label>${esc(ui('Etiket rengi','Label colour'))}</label><select name="labelColor"><option value="">—</option>${labelColors.map(x=>`<option>${esc(x)}</option>`).join('')}</select><div id="bkCountryColorPreview"></div></div><p class="table-note">${esc(ui('Fiyatlar kg başınadır ve yalnızca seçilen ülke/para birimine uygulanır. Boş alanlar fiyat tanımlamaz. Geçmiş kaynaklar korunur.','Prices are per kg and apply only to the selected country and currency. Blank fields do not set prices. Historical references are preserved.'))}</p><button type="submit" class="btn primary">${esc(ui('Kaydet','Save'))}</button></form>`);
 const form=el.querySelector('form'),draw=()=>{const c=form.elements.country.value,a=countryPrice(p,c,form.elements.currency.value),b=(p.packagingRules||[]).find(x=>countryKey(x.country)===countryKey(c));form.elements.price.value=a?.price??'';form.elements.cost.value=a?.cost??'';const pk=packagingFor(p,c);form.elements.bag.value=b?.bag||pk.bag||'';form.elements.labelColor.value=b?.labelColor||pk.labelColor||'';preview();};
 const preview=()=>{el.querySelector('#bkCountryBagPreview').innerHTML=bagPreview(form.elements.bag.value);el.querySelector('#bkCountryColorPreview').innerHTML=colorChip(form.elements.labelColor.value)};form.elements.bag.addEventListener('change',preview);form.elements.labelColor.addEventListener('change',preview);
 form.elements.country.addEventListener('change',draw);form.elements.currency.addEventListener('change',draw);draw();
 form.addEventListener('submit',async e=>{e.preventDefault();if(saveBusy)return;const f=new FormData(form),c=clean(f.get('country')),currency=clean(f.get('currency')),price=clean(f.get('price')),cost=clean(f.get('cost')),bag=clean(f.get('bag')),labelColor=clean(f.get('labelColor'));if(!c||!currencies.includes(currency)||[price,cost].some(x=>x!==''&&(numeric(x)===null||numeric(x)<0)))return;const rev=revisionMap.get(rk('products',p.id));if(rev==null){toast('Ürün kaydı güncel değil. Yenileyin.');return}const next={...p,countryPrices:[...(p.countryPrices||[]).filter(x=>!(countryKey(x.country)===countryKey(c)&&x.currency===currency)),{country:c,currency,price:price===''?'':numeric(price),cost:cost===''?'':numeric(cost),updatedAt:localDate()}],packagingRules:[...(p.packagingRules||[]).filter(x=>countryKey(x.country)!==countryKey(c)),{...(p.packagingRules||[]).find(x=>countryKey(x.country)===countryKey(c)),country:c,bag,labelColor,updatedAt:localDate(),source:'Panelde manuel doğrulandı'}]};try{saveBusy=true;await saveRecord('products',next,false,rev);el.close();render();toast(ui('Ülke ürün ayarları kaydedildi.','Country product settings saved.'))}catch(err){toast(err.message)}finally{saveBusy=false}});
}
function exportCatalogV33(){
 if(!isSales())return;
 const a=products(),sheets={
 'Ürünler':[['Kod','Ürün','HS','Kategori','Paket kg','Genel çuval','Etiket adı','Genel etiket rengi','Para birimi','Onaylı maliyet / kg','Onaylı satış / kg'],...a.map(p=>[p.code||p.name,p.name,p.hs||'',p.category,numeric(p.pack),p.bag,p.label,p.labelColor,p.currency,numeric(p.cost),numeric(p.price)])],
 'Tarihli fiyatlar':[['Ürün','Ülke','Müşteri','Para birimi','Birim açıklaması','Maliyet tarihi','Maliyet','Nakliye','Satış (maliyet tablosu)','Eski fiyat','Yeni fiyat','Eylül fiyatı','Eylül tarihi','Teslim şartı / kontrol','Kasım kaynak','Eylül kaynak'],...a.filter(p=>p.referencePrices).map(p=>{const r=p.referencePrices;return[p.name,r.country,r.customer,r.currency,r.unit,r.costDate,r.cost,r.freight,r.sale,r.old,r.newPrice,r.sept,r.septDate,r.terms,r.costSource,r.septSource]})],
 'Ülke fiyatları':[['Ürün','Ülke','Para birimi','Onaylı satış/kg','Onaylı maliyet/kg','Güncelleme'],...a.flatMap(p=>(p.countryPrices||[]).map(r=>[p.name,r.country,r.currency,numeric(r.price),numeric(r.cost),r.updatedAt]))],
 'Sipariş kaynakları':[['Ürün','Kaynak ürün adı','Ülke','Müşteri','Belge','Referans','Tarih','HS','Miktar','Birim','Ambalaj kg','Çuval','Etiket','Not','Drive'],...a.flatMap(p=>productOrderSources(p).map(r=>[p.name,r.name,r.country,r.customer,r.type,r.ref,r.date,r.hs,r.qty,r.unit,r.pack,r.bag,r.label,r.note,/^[A-Za-z0-9_-]{10,200}$/.test(String(r.driveId||''))?'https://drive.google.com/file/d/'+r.driveId+'/view':'']))],
 'Ülke ambalaj kuralları':[['Ürün','Ülke','Çuval','Etiket rengi','Kaynak','Not'],...a.flatMap(p=>(p.packagingRules||[]).map(r=>[p.name,r.country,r.bag,r.labelColor,r.source,r.scopeNote]))]
 };download(makeXlsx(sheets),'ÜRÜN LİSTESİ - '+localDate()+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');toast('Ürün listesi ve tarihli referanslar indirildi.')
}
function makeV33Dialog(title,body){
 document.getElementById('bkV33Dialog')?.remove();const el=document.createElement('dialog');el.id='bkV33Dialog';el.className='bk-v33-dialog';
 el.innerHTML=`<div class="bk-dialog-head"><h2>${esc(title)}</h2><button type="button" class="btn" data-dialog-close aria-label="Kapat">×</button></div>${body}`;
 document.body.appendChild(el);el.querySelector('[data-dialog-close]').onclick=()=>el.close();el.addEventListener('close',()=>el.remove(),{once:true});el.showModal();return el;
}
function openRefDialog(i){
 const d=docDraft,x=d?.items[i],p=x&&productForItem(x),r=p?.referencePrices;if(!r)throw Error('Bu ürünün kaynak fiyatı yok.');
 if(d.currency!=='USD')throw Error('Bu referans USD cinsindedir. Para birimini dönüştürmeden uygulanamaz.');
 if(countryKey(d.country)!==countryKey(r.country)||!([d.company,customerById(d.customerId)?.company].some(n=>low(n)===low(r.customer))))throw Error('Bu fiyatlar BSF / Nijerya referansıdır. Diğer müşterilere otomatik uygulanmaz.');
 const options=[['newPrice',r.newPrice,'12.11.2026 · Yeni fiyat listesi'],['sale',r.sale,'12.11.2026 · Maliyet/satış tablosu'],['sept',r.sept,'08.09.2026 · CFR APAPA'],['old',r.old,'12.11.2026 · Eski fiyat']].filter(x=>numeric(x[1])!==null);
 const el=makeV33Dialog('Tarihli fiyat referansı',`<form id="bkRefForm"><p><b>${esc(p.name)}</b> · ${esc(r.customer)} / ${esc(r.country)}</p><div class="callout bk-warn">Kaynaklarda fiyatın ağırlık birimi açıkça belirtilmemiş. USD/ton kabul edilirse kg fiyatı 1.000'e bölünür. Müşteriye yansıtılan navlun ayrıca eklenirse teslim fiyatı iki kez navlun içerebilir.</div><div class="field"><label>Satış fiyatı kaynağı</label><select name="source"><option value="">Satış fiyatını değiştirme</option>${options.map(([k,v,t])=>`<option value="${k}">${esc(t)} · ${fnum(v)} USD</option>`).join('')}</select></div>${numeric(r.cost)!==null?`<label class="bk-confirm"><input type="checkbox" name="useCost"> Kaynak ürün maliyetini al: ${fnum(r.cost)} USD</label>`:''}<label class="bk-confirm"><input type="checkbox" name="unit" required> Birimin USD/ton olduğunu doğruladım. Güncelliği ve teslim şartını kontrol ettim.</label><p class="table-note"><a href="${esc(safeLink(r.costSource))}" target="_blank" rel="noopener noreferrer">Kasım kaynağı</a> · <a href="${esc(safeLink(r.septSource))}" target="_blank" rel="noopener noreferrer">Eylül kaynağı</a></p><button class="btn primary" type="submit">Seçilen referansı uygula</button></form>`);
 el.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),src=String(f.get('source')||''),useCost=f.has('useCost');if(!src&&!useCost){toast('Fiyat veya maliyet seçin.');return}if(src&&(numeric(d.freightRevenue)||numeric(d.fobOverride)||numeric(d.manualTotal))){toast('Önce navlun / manuel toplam alanlarını kontrol edin. Referans satış fiyatı ile çift navlun oluşmamalı.');return}if(src&&(!d.incoterm||d.incoterm!=='CFR')){toast('Teslim fiyatı referansı için CFR teslim şartını doğrulayın.');return}d.signatureApproved=false;if(src){x.price=round(Number(r[src])/1000,6);x.priceReference={source:src,date:src==='sept'?r.septDate:r.costDate,unit:'USD/MT confirmed',value:r[src],country:r.country,currency:'USD',customer:r.customer};x.priceScope=null}if(useCost){x.cost=round(Number(r.cost)/1000,6);x.costReference={date:r.costDate,value:r.cost,unit:'USD/MT confirmed',country:r.country,currency:'USD',customer:r.customer};x.costScope=null}docDirty=!d.__example;el.close();render();toast('Seçili referans kg fiyatına dönüştürüldü.');});
}
function openRuleDialog(p,c='',bag='',color=''){
 if(!canWrite()||!p)return;const rules=p.packagingRules||[],country=c||rules[0]?.country||'',initial=packagingFor(p,country);
 const el=makeV33Dialog('Ülkeye özel çuval ve etiket',`<form><p><b>${esc(p.name)}</b></p><div class="field"><label>Ülke</label><input name="country" list="bkRuleCountries" value="${esc(country)}" required><datalist id="bkRuleCountries">${countryList().map(v=>`<option value="${esc(v)}">`).join('')}</datalist></div><div class="field"><label>Çuval adı</label><select name="bag" required>${bagOptions(bag||initial.bag,true)}</select><div id="bkRuleBagPreview" class="bk-general-bag-preview">${bagPreview(bag||initial.bag)}</div></div><div class="field"><label>Etiket rengi</label><select name="labelColor" required><option value="">Seçiniz</option>${labelColors.map(v=>`<option value="${v}"${v===(color||initial.labelColor)?' selected':''}>${v}</option>`).join('')}</select></div><div class="callout">Bu kural yalnızca seçtiğiniz ülke için geçerli olur. Mevcut siparişlerin kayıtlı bilgileri değiştirilmez.</div><button class="btn primary" type="submit">Ülke kuralını kaydet</button></form>`);
 const form=el.querySelector('form'),preview=()=>{el.querySelector('#bkRuleBagPreview').innerHTML=bagPreview(form.elements.bag.value)};form.elements.bag.addEventListener('change',preview);form.querySelector('[name="country"]').addEventListener('change',e=>{const r=packagingFor(p,e.target.value);form.elements.bag.value=r.bag;form.elements.labelColor.value=r.labelColor;preview()});
 form.addEventListener('submit',async e=>{e.preventDefault();if(saveBusy)return;const f=new FormData(form),country=clean(f.get('country')),bag=clean(f.get('bag')),labelColor=clean(f.get('labelColor'));if(!country||!bag||!labelColors.includes(labelColor)){toast('Ülke, çuval ve etiket rengini seçin.');return}const rev=revisionMap.get(rk('products',p.id));if(rev==null){toast('Ürün kaydı güncel değil. Yenileyin.');return}try{saveBusy=true;const next={...p,packagingRules:[...rules.filter(r=>countryKey(r.country)!==countryKey(country)),{country,bag,labelColor,source:'Panelde manuel doğrulandı',updatedAt:localDate()}]};await saveRecord('products',next,false,rev);el.close();render();toast('Ülkeye özel ambalaj kuralı kaydedildi.')}catch(err){toast(err.message)}finally{saveBusy=false}});
}
const docStepKeys=['main','items','shipping','profit','output','health'];
document.addEventListener('toggle',e=>{if(e.target.isConnected&&e.target.dataset?.containerPanel!==undefined){const i=Number(e.target.dataset.containerPanel);if(e.target.open)containerOpen.add(i);else containerOpen.delete(i);return}const k=e.target.dataset?.docSection;if(k&&docDraft&&e.target.isConnected){if(e.target.open){docOpenSections.add(k);docTab=k;if(k==='health'||k==='output'){const d=docDraft,c=calcDoc(d);const html=docSectionV36(d,c,k,[],[]);while(e.target.children.length>1)e.target.lastElementChild.remove();e.target.insertAdjacentHTML('beforeend',html);}}else docOpenSections.delete(k)}},true);
const stageInstructions={
 main:{title:'1. Müşteri ve belge bilgileri',body:'Önce CRM müşterisini seçin veya firma adını yazın. Ülke, referans, tarihler, para birimi ve teslim şeklini tamamlayın.'},
 items:{title:'2. Ürün ve fiyatlar',body:'Katalogdan ürün seçin; HS, net kg ve satış fiyatını kontrol edin. Çuval ve etiket rengini seçin. Maliyet alanı dahili kâr hesabı için isteğe bağlıdır.'},
 shipping:{title:'3. Nakliye ve paket',body:'Paket kg, taşıma türü, brüt faktör ve gerekirse limanları girin. Konteyner numarası ve mühür sonradan eklenebilir.'},
 profit:{title:'4. Maliyet ve ödeme (isteğe bağlı)',body:'Maliyet, gerçek navlun, sigorta, diğer masraflar ve tahsilatı girin. Ticari evrak için bu alanları doldurmak zorunlu değil.'},
 output:{title:'5. Evrak çıktıları',body:'Fatura, proforma, packing list ve sipariş formunu kontrol edin. Excel ayrı indirilir; PDF tarayıcı baskı önizlemesinden kaydedilir.'},
 health:{title:'6. Sağlık sertifikası dosyası',body:'Değişken bilgileri ve ürün reçetelerini doğrulayın; Ek-4, Ek-5, ön izin, ekli liste ve garanti belgelerini alın.'}
};
function requiredStage(d,k){
 if(k==='main'){for(const [key,label] of [['company','Firma'],['country','Ülke'],['reference','Referans no'],['orderDate','Proforma tarihi'],['invoiceDate','Fatura tarihi'],['currency','Para birimi'],['incoterm','Teslim şekli']])if(!clean(d[key]))return {message:label+' girilmeli.',selector:`[data-df="${key}"]`};}
 if(k==='items'){const rows=(d.items||[]).filter(x=>clean(x.name)||clean(x.qty)||clean(x.price)||clean(x.hs));if(!rows.length)return {message:'En az bir ürün satırı girin.',selector:'[data-ik="name"]'};for(const x of rows){const i=d.items.indexOf(x);for(const [key,ok,label] of [['name',!!clean(x.name),'Ürün adı'],['hs',!!clean(x.hs),'HS kodu'],['qty',numeric(x.qty)!==null&&numeric(x.qty)>0,'Net miktar'],['price',numeric(x.price)!==null&&numeric(x.price)>=0,'Satış fiyatı']])if(!ok)return {message:`${i+1}. satır: ${label} gerekli.`,selector:`[data-di="${i}"][data-ik="${key}"]`};}}
 if(k==='shipping'){for(const [key,ok,label] of [['packageKg',isBulk(d)||numeric(d.packageKg)>0,'Paket kg'],['grossFactor',numeric(d.grossFactor)>=1,'Brüt faktör'],['shippingMethod',!!clean(d.shippingMethod),'Taşıma türü']])if(!ok)return {message:label+' kontrol edilmeli.',selector:`[data-df="${key}"]`}}
 return null
}
function goDocTab(k){
 if(!docDraft||!docStepKeys.includes(k))return;
 if(docDraft.purpose==='proforma'){
  if(k==='output'){document.querySelector('.bk-v35-quick-output')?.scrollIntoView({block:'center',behavior:'smooth'});return}
  if(k==='main'||k==='items'){document.querySelector(k==='main'?'.bk-v35-company':'.bk-products')?.scrollIntoView({block:'center',behavior:'smooth'});return}
  toast(ui('Bu bölüm için işlem aşamasını Kesin sipariş olarak seçin.','Select Confirmed order to access this section.'));return;
 }
 docTab=k;docOpenSections.add(k);const el=document.querySelector(`[data-doc-section="${k}"]`);if(el){el.open=true;el.scrollIntoView({block:'start',behavior:'smooth'});}else render();
}
function nextDocTab(dir){if(docDraft?.purpose==='proforma'){if(dir>0)$('[data-bk="doc-xlsx"][data-bkid="pi"]')?.focus();return}const n=docStepKeys.indexOf(docTab)+dir;if(n>=0&&n<docStepKeys.length)goDocTab(docStepKeys[n])}
function stageFooter(d){const i=docStepKeys.indexOf(docTab);return `<div class="bk-stage-footer"><span>Adım ${i+1} / ${docStepKeys.length}</span><div class="bk-inline">${i>0?action('doc-prev','← Önceki'):''}${i<docStepKeys.length-1?action('doc-next','Sonraki adım →','primary'):''}${!d.__example?action('doc-save','Kaydet'):''}</div></div>`}
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.shiftKey||e.ctrlKey||e.altKey||page!=='documents'||!docDraft||drawer||document.getElementById('bkGuide')||document.getElementById('bkV33Dialog'))return;
 const el=e.target;if(!el.matches?.('#content input[data-df],#content input[data-di],#content input[data-ci],#content input[data-alloc-container],#content input[data-health]')||['checkbox','radio','file'].includes(el.type))return;
 e.preventDefault();if(!el.checkValidity()){el.reportValidity();return}
 const a=[...document.querySelectorAll('#content input[data-df],#content select[data-df],#content textarea[data-df],#content input[data-di],#content select[data-di],#content input[data-ci],#content input[data-alloc-container],#content input[data-health]')].filter(x=>!x.disabled&&!x.readOnly&&x.getClientRects().length&&x.type!=='checkbox'),i=a.indexOf(el);
 if(i>=0&&i<a.length-1){a[i+1].focus();if(a[i+1].tagName==='INPUT'&&['text','number','email','url'].includes(a[i+1].type))try{a[i+1].select()}catch{}}else nextDocTab(1);
});
document.addEventListener('change',e=>{if(e.target.dataset.ik==='bag'&&docDraft){const i=Number(e.target.dataset.di),x=docDraft.items[i],a=assetForBag(x?.bag),el=$('#bagPreview'+i);if(el)el.innerHTML=assetURI(a)?`<img src="${esc(assetURI(a))}" alt="${esc(x.bag)}"><small>${esc(x.bag)}</small>`:x?.bag?'<small>Görsel bulunamadı</small>':'<small>Çuval seçin</small>'}});
function pageGuideSteps(){
 const step=(target,title,body,extra={})=>({p:page,stay:true,target,title,body,...extra});
 const basic={
 home:[step('.bk-home-status','Genel durum','Yoldaki siparişler, yaklaşan varışlar ve stok uyarıları burada özetlenir.'),step('.bk-dash-calendar','Takvim','Gün seçin; görev ve sevkiyat kayıtları isimleriyle aşağıda görünür.'),step('.bk-dash-tasks','Görevler','Tik ile tamamlayın, tekrar tıklayarak açın veya Düzenle ile değiştirin.'),step('#nav','Sol menü','Tüm çalışma alanlarına sol menüden ulaşın.')],
 orders:[step('[data-action="add-order"]','Lojistik siparişi','Kesin evrak kaydedildiğinde lojistik otomatik bağlanır. Yeni sipariş yalnız bağımsız kayıt gerektiğinde kullanılır.'),step('#orderTable','Mevcut siparişi açın','Satıra tıklayın. Üretim, evrak, ETD, ETA ve diğer tarihleri düzenleyin. Bağlı evrakı açın. Ortak firma, referans, konteyner ve liman bilgileri iki taraftan kaydedilir.'),step('.toolbar','Filtreler','Ülke, liman, durum veya firma adıyla filtreleyin. ETA tarihi gerçek teslim teyidi değildir.')],
 quotes:[step('.bk-geography','Ülke ve liman','Önce ülkeyi ardından limanı seçin. Yalnızca seçilen limanın teklifleri listelenir.'),step('[data-action="add-quote"]','Yeni navlun teklifi','Forwarder, hat, konteyner tipi, USD fiyatı, TT/FT, cut-off ve teklif tarihini girin.'),step('#quoteTable','Karşılaştır ve düzenle','Satıra tıklayarak düzenleyin. Aynı konteyner tipindeki düşük fiyat vurgulanır. Teklif tarihi en sağdadır.'),step('[data-action="tab-contacts"]','Forwarder rehberi','Firma ve ilgili kişi bilgilerini ekleyin veya mevcut kayda tıklayın.')],
 labels:[step('#bkContextActions','Stok özeti','Mevcut stok iki katın toplamıdır. Kullanılabilir stoktan müşteriye ayrılan adet düşer. Bekleyen paket ve minimum stok uyarısı ayrı gösterilir.'),step('.bk-label-table','Renk bazında sayım','Renk satırına tıklayın. Muhasebe (alt kat) ve laboratuvar (üst kat) tam paket/açık adet, rezervasyon, sipariş ve beklenen teslim tarihini güncelleyin.'),step('[data-action="add-label"]','Yeni renk / sipariş','Paket başı adet ve minimum paket tanımlayın. Teslim alınan paketi gerçek stok sayımına da ekleyin; bekleyen paket alanını azaltın.')],
 crm:[step('[data-bk="new-customer"]','Müşteri bilgileri','Firma adı, ülke ve iletişim bilgilerini girin. Müşteri bilgileri ekranından sipariş, teklif ve araştırma geçmişine erişebilirsiniz.',{crmTab:'customers'}),step('.bk-crm-filters','Müşteri listesi','Firma, ülke, bölge ve durum filtrelerini kullanın. Kullanmadığınız özellikleri Ayarlar > Özellik yönetimi üzerinden kapatın.',{crmTab:'customers'}),...(crmFeatureEnabled('followups')?[step('#content .tabs','Takip listesi','Planlanan ve geciken takipleri izleyin.',{crmTab:'followups'})]:[])],
 products:[step('[data-bk="new-product"]','Ürün bilgileri','Ürün adı, HS kodu, ambalaj ağırlığı, onaylı maliyet ve fiyat/kg ekleyin. Geçmiş fiyatlar ayrı referanstır.'),step('[data-bk="catalog-country"]','Ülkeye özel ambalaj','Ülke, çuval ve etiket rengini seçip kaydedin. Aynı ürünün başka ülkedeki kuralı değişmez.'),step('#productSearch','Katalog arama','Ürün adı, HS veya kodla arayın.'),step('#content tr[data-row="products"]','Ürün kartı','Ürün satırına tıklayıp kaynak reçete, COA ve etiket arşivini açın.')],
 shortcuts:[step('#content .module-grid','Hızlı erişim','İç modüller ve sık kullanılan şirket bağlantıları burada bulunur.'),step('[data-bk="new-shortcut"]','Kısayol ekle','HTTPS bağlantısını ve açıklamasını kaydedin.')],
 vault:[step('#content .card','Şifre kasası','Sadece yöneticiler erişir. Ana parola ayrı ve güvenli olmalı; kasa otomatik kilitlenir. Şifreleri Excel dışa aktarımından önce güvenli konumu doğrulayın.')],
 settings:[step('#content .settings','Excel ve yedek','Operasyon dosyalarını ayrı Excel olarak indirin. JSON yedek şifre kasasını içermez. Merkezi kayıtlar Supabase üzerinde saklanır.')],
 audit:[step('#content .card','İşlem geçmişi','Yönetici, kayıt değişikliklerini tarih ve kullanıcı kimliğiyle görebilir. İncele ile eski/yeni değerleri açın.')],
 help:[step('#content .bk-help-grid','Yardım merkezi','Her çalışma alanının sağ üstündeki soru işareti, o sayfaya özel adımları anlatır. Genel turu buradan tekrar başlatın.')]
 };
 if(page==='products'&&productDetailId)return [step('[data-bk="product-edit"]','Ürün kartı','Genel ve ülkeye özel bilgileri ayrı düzenleyin.'),...(memberRole==='admin'&&window.BKFeatureCenter?.enabled('productTechnical')!==false?[step('[data-product-archive="recipe"]','Reçeteler','Yetkili yönetici orijinal reçeteyi Drive’da açabilir.')]:[]),...(window.BKFeatureCenter?.enabled('productTechnical')!==false?[step('[data-product-archive="coa"]','Analiz','Analiz tablosundan Yeni COA oluştur; yeni parti, tarih ve gerçek sonuçları gir.'),step('[data-product-archive="technical"]','Etiket ve belgeler','Drive’da aç veya Belge arşivi / yeni kayıt ile yeni belge bağla.')]:[])];
 if(page==='documents'&&!docDraft)return [step('[data-bk="doc-new"]','Yeni evrak dosyası','Yeni sipariş / evrak ile proforma oluşturun. Kabulden sonra kesin siparişe dönüştürün.'),step('[data-bk="doc-history-tab"][data-bkid="active"]','Kesin siparişler','Kesin sipariş kaydedilince otomatik lojistiğe bağlanır.'),...(state.doc_settings.some(x=>x.id==='example-bsf-26'&&x.doc)?[step('[data-bk="doc-example"]','Geçmiş örnek (test)','Gerçek kayıt oluşturmadan örnek üzerinden hesapları ve çıktıları inceleyin.')]:[]),step('[data-bk="doc-history-tab"][data-bkid="history"]','Sipariş geçmişi','Tamamlanan siparişleri açın; Excel/PDF arşiv kopyasını alın. Yeni siparişe aktarırken önceki miktar ve fiyatlar gelir; güncel değerleri kontrol edin.'),step('[data-bk="doc-import"]','Eski Excel dosyası','Controller XLSM dosyasını içe aktararak bir taslak oluşturabilirsiniz. Verileri doğrulayıp kaydedin.')];
 if(page==='documents'&&docDraft?.purpose==='proforma'&&!docDraft.archivedAt)return [step('#bkSellerProfile','Proforma','Satıcı, müşteri, para birimi, referans ve şartları kontrol edin.'),step('.bk-products','Ürünler','Ürün, kg, fiyat ve paket bilgilerini kontrol edin.'),step('.bk-v35-quick-output','Çıktı','Excel/PDF öncesi toplamı ve banka bilgilerini doğrulayın.'),step('[data-bk="proforma-convert"]','Kesin siparişe dönüştür','Kabulden sonra dönüştürün ve kaydedin; lojistik otomatik bağlanır.')];
 if(page==='documents'&&docDraft?.archivedAt&&!archiveEditMode)return [step('.bk-history-explainer','Geçmiş sipariş','Arşiv salt okunurdur. Çıktılar yeniden üretilen arşiv kopyalarıdır.'),step('[data-bk="archive-copy"]','Tekrarla','Yeni sipariş taslağı oluşturur; miktar, fiyat ve tarihleri yeniden doğrulayın.')];
 if(page==='documents'&&docDraft){
  const tabs={
   main:[step('#docCustomer','CRM müşterisi','Müşteri seçildiğinde adres, ülke, iletişim, liman ve ödeme koşulları doldurulur.'),step('[data-df="reference"]','Belge referansı','Sipariş/proforma numarasını ve tarihleri girin. Ticari fatura -C, packing list -P olarak oluşur.'),step('[data-df="bankName"]','Banka bilgisi','Banka ve IBAN değişikliklerini doğrulayın. Şirket varsayılanını sadece doğrulanmış bilgilerle kaydedin.')],
   items:[step('.bk-products','Ürün tablosu','Ürün seçin, HS kodu, kg ve fiyatı kontrol edin. Çuval ve etiket rengi ülkeye özel kuraldan gelir; farklıysa düzenleyin.'),step('[data-bk="product-reference"]','Fiyat referansı','Tarih ve müşteriye bağlı fiyatları inceleyin. USD/ton birimini ve teslim şartını onaylamadan kullanmayın.'),step('[data-bk="doc-add-item"]','Yeni ürün','Satır ekleyin. Enter sonraki giriş alanına geçer; son alandan sonraki adıma ilerleyebilirsiniz.')],
   shipping:[step('[data-df="packageKg"]','Paket ve brüt hesap','Ambalaj kg, brüt faktör ve taşıma türünü girin. Çuval adedi net kg / paket kg olarak hesaplanır.'),step('[data-df="blType"]','Konşimento seçenekleri','Konşimento türü ve navlun ödeme şekli, taşıma ve notify bilgilerini seçin.'),step('#containerEditor','Konteyner dağıtımı','Konteyner sayısı ve limitini belirleyin; otomatik veya manuel dağıtım kullanın. Numara ve mühür sonradan girilebilir.')],
   profit:[step('.bk-form-grid','Maliyet ve navlun','Müşteriye yansıtılan navlun ile gerçek taşıma maliyetini ayırın. Sigorta ve diğer giderleri girin.'),step('#profitSummary','Kâr ve alacak','Maliyetler tam olduğunda kâr ve marj hesaplanır. Eksik maliyet varsa kâr boş kalır.')],
   output:[step('.bk-doc-output','Excel / PDF çıktı','Her belgenin Excel veya PDF butonu ayrı çalışır. PDF penceresinde PDF olarak kaydet seçin.'),step('#docOutputChecks','Belge kontrolü','Eksik bilgileri tamamlayın. Taslak uyarılarını ve müşteriye gidecek belgeleri kontrol edin.')],
   health:[step('.bk-health-customer','Ana sipariş verisi','Müşteri, ülke ve ürünler siparişten gelir; değişken alanları doğrulayın.'),step('.bk-warranty-table','Garanti şablonları','Ürün reçetesini kaynakla karşılaştırın ve teyit edin.'),step('.bk-checklist','Başvuru kontrol listesi','Ekli liste, ön izin ve taahhütnameler dahil belge ve nüsha durumunu işaretleyin. Kurum onay alanları boş kalır.')]
  };return [...(tabs[docTab]||[]),step('.bk-stage-footer','Sonraki adım','Zorunlu alanlar tamamlanınca sonraki adıma geçin. Maliyet, banka teyidi ve konteyner numarası gibi sonradan girilen alanlar gerektiğinde tamamlanır. Kaydet ile ortak veritabanına yazın.')];
 }
 return basic[page]||[step('#content','Bu sayfa','Satıra tıklayarak ayrıntıları açın, gerekli alanları düzenleyin ve kaydedin.')];
}
function startPageGuide(){
 if(!session)return;if(drawer){guideLastFocus=document.activeElement;guideSteps=[{p:page,stay:true,target:'.drawer-body',title:'Kayıt düzenleme',body:'Alanları tamamlayın. Kaydet ortak veri tabanına yazar; Vazgeç kaydetmeden kapatır.'}];}else{guideLastFocus=document.activeElement;guideSteps=pageGuideSteps()}guideStep=0;showGuideStep();
}


const sellerKeys=['sellerName','sellerAddress','sellerPhone','sellerEmail','sellerFax','sellerCity','sellerPostal','sellerCountry','sellerTax'];
const profileSettings=()=>state.doc_settings.find(x=>x.id==='seller-profiles-v35')||{id:'seller-profiles-v35',profiles:[]};
const sellerProfileFor=d=>{const a=profileSettings().profiles||[],name=canonSeller(d.sellerName),key=clean(d.sellerKey);if(name)return a.find(p=>p.key===key&&canonSeller(p.name)===name)||a.find(p=>canonSeller(p.name)===name)||null;if(key)return a.find(p=>p.key===key)||null;return a.find(p=>p.key==='birsen')||null};
const canonSeller=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const brandSettings=()=>state.doc_settings.find(x=>x.id==='commercial-brand-v35');
const isNigeria=d=>['nigeria','nijerya','ng'].includes(countryKey(d.country))||/^(nigeria|nijerya|ng)$/i.test(clean(d.country));
const langOf=d=>d.documentLanguage==='tr'?'tr':'en';
const ui=(tr,en)=>window.BKI18n?.lang()==='en'?en:tr;
function countrySettings(){return state.doc_settings.find(x=>x.id==='country-doc-rules-v35')||{id:'country-doc-rules-v35',rules:[]}}
function isBirsenSeller(d){const p=sellerProfileFor(d);if(p)return p.key==='birsen';const name=canonSeller(String(d.sellerName||'').replace(/ı/g,'i').replace(/İ/g,'I'));return /^birsenkimya(?:san(?:ayi)?(?:tic(?:aret)?)?(?:as|anonimsirketi)?|as)?$/.test(name)||(!name&&(!d.sellerKey||d.sellerKey==='birsen'))}
function countryRule(d){const found=(countrySettings().rules||[]).find(r=>countryKey(r.country)===countryKey(d.country));return found||{country:d.country,docs:docTypes.map(([k])=>k),formM:isNigeria(d),baNumber:isNigeria(d),health:true}}
function availableTypes(d){const rule=countryRule(d);return docTypes.filter(([k])=>k==='pi'||!Array.isArray(rule.docs)||rule.docs.includes(k))}
function accountFor(profile,cur){return (profile?.accounts||[]).find(a=>a.currency===cur)||null}
function bankComplete(d){return ['bankName','iban','swift'].every(k=>!!clean(d?.[k]))}
function restoreSavedBank(d){
 const p=sellerProfileFor(d),a=accountFor(p,d.currency);
 if(!p||!a?.approved||!bankComplete(a))return false;
 const norm=v=>clean(v).toUpperCase().replace(/\s+/g,'');
 if(['bankName','iban','swift'].some(k=>clean(d[k])&&norm(d[k])!==norm(a[k])))return false;
 if(bankComplete(d)&&d.bankCurrency===d.currency&&d.bankReviewed==='Onaylandı')return false;
 if(!clean(d.sellerName)){d.sellerName=p.name;for(const k of sellerKeys)if(k!=='sellerName'&&!clean(d[k])&&clean(p.details?.[k]))d[k]=p.details[k]}
 d.sellerKey=p.key;
 Object.assign(d,{bankName:a.bankName,iban:a.iban,swift:a.swift,bankBranch:a.branch||d.bankBranch||'',bankCurrency:a.currency,bankReviewed:'Onaylandı',signatureApproved:false});
 return true;
}
function fillBank(d,p){
 const a=accountFor(p,d.currency);
 Object.assign(d,{bankName:a?.bankName||'',swift:a?.swift||'',iban:a?.iban||'',bankBranch:a?.branch||'',bankCurrency:d.currency,bankReviewed:a?.approved&&a.bankName&&a.iban&&a.swift?'Onaylandı':'Kontrol edilmedi',signatureApproved:false});
}
function initSeller(d,seedNew=false){
 const p=sellerProfileFor(d);
 if(p){d.sellerKey=p.key;if(seedNew){Object.assign(d,p.details||{}, {sellerName:p.name});fillBank(d,p)}else restoreSavedBank(d)}
 if(!d.documentLanguage)d.documentLanguage='en';
 if(!d.invoiceUnit)d.invoiceUnit='KG';
 if(!d.purpose)d.purpose='order';
 return d
}
async function switchSeller(key){
 const p=(profileSettings().profiles||[]).find(p=>p.key===key);if(!p||!docDraft)return;
 const d=docDraft;if(d.sellerKey===key)return;
 if(!await panelConfirm(ui('Satıcı şirket ve banka bilgileri seçilen şirket profiliyle değiştirilsin mi?','Replace seller and bank details with the selected company profile?'))){render();return}
 for(const k of sellerKeys)d[k]='';Object.assign(d,p.details||{},{sellerKey:p.key,sellerName:p.name});fillBank(d,p);if(d.health){d.health.reviewed=false;d.health.warranties={}}docDirty=!d.__example;render();
}
async function switchCurrency(next){
 const d=docDraft;if(!d||!currencies.includes(next)||next===d.currency)return;
 const money=['freightRevenue','fobOverride','manualTotal','freightCost','insuranceCost','otherCost','paid'];
 const has=d.items.some(x=>clean(x.price)||clean(x.cost))||money.some(k=>n0(d[k])!==0);
 if(has&&!await panelConfirm(ui('Para birimi değişirse eski tutarlar yanlış para biriminde kalabilir. Satış, maliyet, navlun ve tahsilat tutarları temizlensin mi?','Changing currency will clear existing prices, costs, freight and payments to avoid mislabelling values. Continue?'))){render();return}
 if(has){for(const x of d.items){x.price='';x.cost='';x.priceReference=null;x.costReference=null;x.priceScope=null;x.costScope=null}for(const k of money)d[k]=''}
 d.currency=next;fillBank(d,sellerProfileFor(d));docDirty=!d.__example;render();
}
function companyProfileControl(d){
 const profiles=profileSettings().profiles||[],p=sellerProfileFor(d),bank=accountFor(p,d.currency);
 const label=ui('Satıcı şirket','Seller company'),bankState=d.bankReviewed==='Onaylandı'&&bankComplete(d)&&d.bankCurrency===d.currency;
 return `<div class="bk-v35-company"><div class="bk-v35-company-grid">${fieldWrap(label,`<select id="bkSellerProfile"><option value="">${esc(ui('Manuel / şirket seç','Manual / choose company'))}</option>${profiles.map(x=>`<option value="${esc(x.key)}"${x.key===p?.key?' selected':''}>${esc(x.name)}</option>`).join('')}</select>`)}${fieldSelect('currency',ui('Para birimi','Currency'),currencies,d.currency)}${fieldWrap(ui('Banka hesabı','Bank account'),`<div class="bk-v35-bank-summary ${bankState?'verified':''}"><b>${esc(d.bankName||ui('Hesap tanımlanmadı','No account configured'))}</b><small>${esc(d.currency)} · ${esc(bankState?ui('Doğrulandı','Verified'):ui('Teyit gerekli','Review required'))}</small></div>`)}${fieldWrap(ui('Belge dili','Document language'),`<select data-df="documentLanguage"><option value="en"${langOf(d)==='en'?' selected':''}>English</option><option value="tr"${langOf(d)==='tr'?' selected':''}>Türkçe</option></select>`)}</div>${!bank&&p?`<div class="bk-v35-small-warn">${esc(ui('Bu para biriminde kayıtlı hesap yok. Başka para biriminin IBAN’ı kullanılmayacak.','No saved account for this currency. An IBAN for another currency will not be reused.'))}</div>`:''}${memberRole==='admin'?`<div class="bk-inline">${action('seller-profiles',ui('Şirket / banka ayarları','Company / bank settings'),'tiny')}${action('brand-settings',ui('Logo / kaşe ayarları','Logo / signature settings'),'tiny')}${action('country-rules',ui('Ülke evrak kuralları','Country document rules'),'tiny')}</div>`:''}</div>`;
}
function bankFieldsV35(d){
 const bankOk=clean(d.bankName)&&clean(d.iban)&&clean(d.swift)&&d.bankCurrency===d.currency;
 return `<details class="bk-v35-details"${bankOk&&d.bankReviewed==='Onaylandı'?'':' open'}><summary>${esc(ui('Banka bilgileri','Bank details'))} · ${esc(d.currency)} <small>${esc(d.bankReviewed==='Onaylandı'&&bankOk?ui('Teyitli','Verified'):ui('Kontrol gerekli','Review required'))}</small></summary><div class="bk-form-grid">${fieldInput('bankName',ui('Banka','Bank'),'text',d.bankName)}${fieldInput('bankBranch',ui('Şube (isteğe bağlı)','Branch (optional)'),'text',d.bankBranch)}${fieldInput('swift','SWIFT','text',d.swift)}${fieldInput('iban','IBAN','text',d.iban)}${fieldWrap(ui('Hesap para birimi','Account currency'),`<div class="bk-v35-readonly">${esc(d.bankCurrency||d.currency)}</div>`)}${fieldSelect('bankReviewed',ui('Banka kontrolü','Bank review'),['Kontrol edilmedi','Onaylandı'],d.bankReviewed)}</div>${action('reload-bank',ui('Kayıtlı banka hesabını yükle','Reload saved bank account'),'tiny','','title="Şirket ayarlarındaki seçili para birimine ait kayıtlı banka hesabını yeniden getirir. / Reload the saved account for the selected seller and currency."')}<p class="table-note">${esc(ui('Şirket veya para birimi değiştiğinde uygun hesap seçilir. IBAN, SWIFT veya banka bilgisi değişirse teyit sıfırlanır.','Changing seller or currency selects the matching account. Editing bank details resets the verification.'))}</p></details>`;
}
function countryRefs(d){
 const rule=countryRule(d);
 return rule.formM||rule.baNumber?`<details class="bk-v35-details" open><summary>${esc(ui('Ülkeye özel ithalat referansları','Country-specific import references'))} · ${esc(d.country)}</summary><div class="bk-form-grid">${rule.formM?fieldInput('formM','Form M Number','text',d.formM):''}${rule.baNumber?fieldInput('baNumber','BA Number','text',d.baNumber):''}</div><p class="table-note">${esc(ui('Müşteri tarafından verildiğinde doldurun; proforma için boş bırakılabilir.','Fill only when issued by the customer; optional at proforma stage.'))}</p></details>`:'';
}
function customerFieldsV35(d,customerOptions,orderOptions,quick){
 return `<div class="card bk-form"><h2 class="bk-numbered-heading">${esc(ui('1 · Müşteri bilgileri','1 · Customer information'))}</h2><div class="bk-form-grid">${fieldWrap(ui('CRM müşterisi','CRM customer'),customSelect('docCustomer',customerOptions,d.customerId,ui('Manuel / müşteri seçiniz','Manual / select customer'),'id="docCustomer"'))}${fieldInput('company',ui('Firma / Consignee','Company / consignee'),'text',d.company)}${fieldWrap(ui('Ülke','Country'),`<input data-df="country" list="docCountries" value="${esc(d.country)}"><datalist id="docCountries">${countryList().map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`)}${fieldInput('city',ui('Şehir','City'),'text',d.city)}${fieldText('address',ui('Adres','Address'),d.address)}${fieldInput('person',ui('Yetkili kişi','Contact person'),'text',d.person)}${fieldInput('email',ui('E-posta','Email'),'email',d.email)}${fieldInput('phone',ui('Telefon','Phone'),'text',d.phone)}${fieldInput('taxId',ui('Vergi / NTN no','Tax / NTN no'),'text',d.taxId)}${fieldInput('mobile',ui('Mobil / WhatsApp','Mobile / WhatsApp'),'text',d.mobile)}${fieldInput('website',ui('Web sitesi','Website'),'text',d.website)}</div>${!quick?`<details class="bk-v35-details"><summary>${esc(ui('Mevcut lojistik kaydından al (isteğe bağlı)','Use existing logistics record (optional)'))}</summary><div class="bk-form-grid">${fieldWrap(ui('Mevcut lojistik siparişi','Existing logistics order'),customSelect('docOrder',orderOptions,d.sourceOrderId,ui('Manuel / sipariş seçiniz','Manual / select order'),'id="docOrder"'))}</div></details>`:''}</div>`;
}
function sellerDetailsV35(d){
 return `<details class="bk-v35-details"><summary>${esc(ui('Sabit satıcı / şirket bilgileri','Saved seller / company details'))} <small>${esc(d.sellerName)}</small></summary><div class="bk-form-grid">${fieldInput('sellerName',ui('Firma adı','Company name'),'text',d.sellerName)}${fieldText('sellerAddress',ui('Firma adresi','Company address'),d.sellerAddress)}${fieldInput('sellerPhone',ui('Firma telefon','Company phone'),'text',d.sellerPhone)}${fieldInput('sellerEmail',ui('Firma e-posta','Company email'),'email',d.sellerEmail)}${fieldInput('sellerFax',ui('Firma faks','Company fax'),'text',d.sellerFax)}${fieldInput('sellerCity',ui('Satıcı şehir','Seller city'),'text',d.sellerCity)}${fieldInput('sellerPostal',ui('Posta kodu','Postal code'),'text',d.sellerPostal)}${fieldInput('sellerCountry',ui('Satıcı ülke','Seller country'),'text',d.sellerCountry)}${fieldInput('sellerTax',ui('Satıcı vergi no','Seller tax ID'),'text',d.sellerTax)}</div><p class="table-note">${esc(ui('Kalıcı şirket bilgilerini Şirket / banka ayarları bölümünden düzenleyin. Buradaki düzenleme yalnızca bu evrakı değiştirir.','Use Company / bank settings to update saved company details. Changes here affect only this document.'))}</p></details>`;
}
function mainEditorV35(d,customers,orders,quick=false){
 return `<div class="card bk-form"><h2>${esc(ui('Satıcı, para birimi ve belge dili','Seller, currency and document language'))}</h2>${companyProfileControl(d)}</div>${customerFieldsV35(d,customers,orders,quick)}<div class="card bk-form"><h2 class="bk-numbered-heading">${esc(ui('2 · Belge numarası ve satış koşulları','2 · Document reference and sales terms'))}</h2><div class="bk-form-grid">${fieldInput('reference',ui('Sipariş / proforma no','Order / proforma no'),'text',d.reference)}${fieldInput('orderDate',ui('Proforma tarihi','Proforma date'),'date',d.orderDate)}${!quick?fieldInput('invoiceDate',ui('Fatura / PL tarihi','Invoice / PL date'),'date',d.invoiceDate):''}${fieldSelect('incoterm','Incoterm',terms,d.incoterm)}${fieldSelect('invoiceUnit',ui('Fatura miktar birimi','Invoice quantity unit'),['KG','MT'],d.invoiceUnit||'KG')}${fieldText('payment',ui('Ödeme koşulları','Payment terms'),d.payment)}${fieldInput('validity',ui('Fiyat geçerliliği','Price validity'),'text',d.validity)}${fieldInput('shipmentTime',ui('Sevkiyat süresi','Shipment time'),'text',d.shipmentTime)}${!quick?fieldSelect('status',ui('Kayıt durumu','Record status'),['Taslak','Hazır','Gönderildi','Tamamlandı'],d.status):''}${fieldText('notes',ui('Dahili notlar','Internal notes'),d.notes)}</div>${countryRefs(d)}${!quick?`<div class="callout">${esc(ui('Fatura no','Invoice no'))}: <b id="autoCINo">${esc(docNo(d,'ci'))}</b> · Packing list no: <b id="autoPLNo">${esc(docNo(d,'pl'))}</b></div>`:''}</div><div class="card bk-form"><h2>${esc(ui('Şirket ve ödeme hesabı','Company and payment account'))}</h2>${bankFieldsV35(d)}${sellerDetailsV35(d)}</div>`;
}
function legacySignatureControl(d){
 const b=brandSettings(),available=isBirsenSeller(d)&&b?.sellerKey==='birsen'&&b.gmpApproved&&b.stampApproved&&assetValid(b.gmp)&&assetValid(b.stamp)&&assetValid(assetForLogo());
 return `<div class="bk-v35-sign"><div><b>${esc(ui('A4 çıktı · logo, GMP+ ve kaşe / imza','A4 export · logo, GMP+ and stamp / signature'))}</b><small>${esc(available?ui('Onaylı görseller her satırda varsayılan olarak işaretlidir. Antetli kâğıt için sağdaki işareti kaldırın. Boşluklar korunur; taslaklar kaşesizdir.','Approved artwork is checked by default in each row. Uncheck the right-hand box for letterhead. Reserved spaces remain fixed; drafts remain unstamped.'):ui('Bazı görseller bu satıcı için tanımlı veya onaylı değil. Yalnızca mevcut ve onaylı görseller basılır.','Some artwork is missing or unapproved for this seller. Only available approved artwork is printed.'))}</small></div>${memberRole==='admin'?action('brand-settings',ui('Görsel ayarları','Artwork settings'),'tiny'):''}</div>`;
}
function signatureControl(d){
 if(!isBirsenSeller(d))return legacySignatureControl(d);
 const b=brandSettings(),available=isBirsenSeller(d)&&b?.sellerKey==='birsen'&&b.gmpApproved&&b.stampApproved&&assetValid(b.gmp)&&assetValid(b.stamp)&&assetValid(assetForLogo());
 return `<div class="bk-v35-sign"><div><b>${esc(ui('A4 çıktı · logo, GMP+ ve kaşe / imza','A4 export · logo, GMP+ and stamp / signature'))}</b><small>${esc(available?ui('Birsen logosu ve dijital alt bant varsayılan açık. Antetli kâğıt için kaldırın; onaylı GMP+ korunur. Dijital çıktıda kaşe/imza varsayılan seçilidir; antetli kâğıtta kapatılır.','Birsen logo and digital footer are selected by default. Uncheck for preprinted letterhead; approved GMP+ remains. Stamp/signature is selected by default in digital mode and cleared for preprinted letterhead.'):ui('Bazı görseller bu satıcı için tanımlı veya onaylı değil. Yalnızca mevcut ve onaylı görseller basılır.','Some artwork is missing or unapproved for this seller. Only available approved artwork is printed.'))}</small></div>${memberRole==='admin'?action('brand-settings',ui('Görsel ayarları','Artwork settings'),'tiny'):''}</div>`;
}
function commercialExtras(d){
 return `<div class="bk-form-grid">${fieldSelect('includeStandardDocs',ui('Standart evrak notu','Standard documents note'),['Hayır','Evet'],d.includeStandardDocs||'Hayır')}${fieldText('commercialNote',ui('Müşteriye özel belge notu','Customer-facing document note'),d.commercialNote||'')}</div>`;
}
function quickProformaEditor(d,c,customers,orders){
 const piWarn=warningsForDoc(d,'pi'),total=c.total;
 return heading(ui('Evrak dosyası','Document file'),`${d.reference||ui('Yeni taslak','New draft')} · ${d.company||ui('Müşteri seç','Select customer')}`,(!d.__example?action('doc-save',ui('Kaydet','Save'),'primary'):'')+action('doc-audit',ui('Evrak kontrolü','Check documents'))+action('sales-calculator',ui('Satış fiyatı hesapla','Calculate selling price'))+action('doc-tab','Excel / PDF','','output'))+docModeControl(d)+copiedOrderNotice(d)+`<div class="bk-doc-status"><span id="docDirtyState">${docDirty?esc(ui('Kaydedilmemiş değişiklikler','Unsaved changes')):esc(docRev===null?ui('Yeni taslak','New draft'):ui('Kayıtlı','Saved'))}</span><span id="docQuickTotals">${quickTotals(c,d)}</span></div>${mainEditorV35(d,customers,orders,true)}${itemsEditorV33(d,c)}<div class="card bk-form"><h2 class="bk-numbered-heading">${esc(ui('3 · Teslim, paket ve teklif toplamı','3 · Delivery, package and quotation total'))}</h2><div class="bk-form-grid">${fieldSuggest('loadingPort',ui('Yükleme limanı','Port of loading'),d.loadingPort,['Mersin','Yarımca','Derince','Ambarlı','Gemlik','İzmir'])}${fieldSuggest('port',ui('Varış limanı','Port of discharge'),d.port,portsFor(d.country,d.port))}${fieldInput('origin',ui('Menşe ülke','Country of origin'),'text',d.origin)}${fieldInput('supplyCountry',ui('Tedarik ülkesi','Country of supply'),'text',d.supplyCountry||'')}${packageModeFields(d)}${fieldInput('freightRevenue',ui('Müşteriye eklenen navlun','Freight charged to customer'),'number',d.freightRevenue,'min="0" step="any"')}</div>${signatureControl(d)}<div id="docOutputChecks">${piWarn.length?`<div class="callout bk-warn"><b>${esc(ui('Kontrol gereken bilgiler','Review required'))}</b><ul>${piWarn.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:`<div class="callout bk-ready">${esc(ui('Proforma bilgileri tamamlandı. Göndermeden önce doğrulayın.','Proforma fields complete. Verify before sending.'))}</div>`}</div><div class="bk-v35-quick-output"><div><small>${esc(ui('Proforma toplamı','Proforma total'))}</small><b id="bkQuickTotal">${amt(total,d.currency)}</b></div>${exportControls(d,'pi')}</div></div>`+documentLifecycle(d);
}
function integrityIssues(d,k='all',c=calcDoc(d)){
 const tr=ui,issues=[],add=(ok,a,b)=>{if(!ok)issues.push(tr(a,b))},sale=['all','pi','ci','delivery'].includes(k),ship=['all','pl','order','instruction','container'].includes(k)&&d.purpose!=='proforma',pack=k==='all'||['pi','pl','order','instruction','container','delivery'].includes(k);
 const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||''))&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
 add(!!clean(d.company),'Firma adı eksik.','Company name missing.');
 add(!!clean(d.country),'Ülke eksik.','Country missing.');
 if(!clean(baseRef(d.reference)))issues.push(referenceExportWarning(d));
 add(validDate(d.orderDate)&&(k==='pi'||d.purpose==='proforma'||validDate(d.invoiceDate)),'Belge tarihi eksik veya geçersiz.','Document date missing or invalid.');
 add(c.rows.length>0,'Ürün satırı bulunmuyor.','No product lines.');
 add(currencies.includes(d.currency),'Para birimi geçersiz.','Invalid currency.');
 if(pack&&!isBulk(d))add(c.pack>0,'Ambalaj kg değeri pozitif olmalı.','Package weight must be positive.');
 for(const x of c.rows){
  const name=x.name||tr('İsimsiz ürün','Unnamed product'),prefix=name+': ',hs=clean(x.hs).replace(/[.\s]/g,'');
  add(!!clean(x.name)&&x.qty!==null&&x.qty>0,prefix+'ürün adı veya net miktar eksik.',prefix+'missing product name or net quantity.');
  add(/^(?:\d{6}|\d{8}|\d{10}|\d{12})$/.test(hs),prefix+'HS kodu 6, 8, 10 veya 12 haneli olmalı.',prefix+'HS code must contain 6, 8, 10 or 12 digits.');
  if(sale)add(x.price!==null&&x.price>=0,prefix+'satış fiyatını kontrol edin.',prefix+'check selling price.');
  if(pack&&!isBulk(d)&&x.qty>0)add(x.bags!==null&&Math.abs(x.bags-Math.round(x.bags))<1e-8,prefix+'net kg ve çuval adedi uyuşmuyor.',prefix+'net kg and bag count do not match.');
  if(ship&&['all','order','instruction'].includes(k)&&!isBulk(d))add(!!clean(x.bag)&&!!labelColorKey(x.labelColor),prefix+'çuval veya etiket rengi eksik.',prefix+'bag or label colour missing.');
  if(ship&&['all','pl','order','instruction','container'].includes(k))add(!!clean(x.batch),prefix+'parti numarası eksik.',prefix+'batch number missing.');
 }
 if(d.productionDate||d.expiryDate||ship&&['all','pl','order','instruction'].includes(k)){
  add(validDate(d.productionDate)&&validDate(d.expiryDate),'Üretim tarihi veya SKT eksik/geçersiz.','Production or expiry date missing/invalid.');
  if(validDate(d.productionDate)&&validDate(d.expiryDate)){
   add(d.expiryDate>d.productionDate,'SKT üretim tarihinden sonra olmalı.','Expiry must be after production.');
   if(validDate(d.invoiceDate)&&d.purpose==='order')add(d.expiryDate>=d.invoiceDate,'SKT fatura tarihinden önce.','Expiry precedes the invoice date.');
  }
 }
 if(ship&&d.containerCount>0){
  const numbers=c.containers.map(x=>clean(x.number).toUpperCase()).filter(Boolean);
  add(new Set(numbers).size===numbers.length,'Aynı konteyner numarası birden fazla kez girilmiş.','Duplicate container number.');
  if(['all','container'].includes(k))add(c.containers.length===Number(d.containerCount)&&Math.abs(c.unallocated??0)<.001,'Konteyner toplamı sipariş net miktarına eşit değil.','Container total does not equal order net quantity.');
 }
 if(sale){
  add(numeric(d.fobOverride)===null||c.itemTotal===null||Math.abs(n0(d.fobOverride)-c.itemTotal)<.005,'Manuel FOB toplamı ürün tutarlarıyla uyuşmuyor.','Manual FOB does not match line amounts.');
  add(numeric(d.manualTotal)===null||c.fob===null||Math.abs(n0(d.manualTotal)-c.fob-c.freightRevenue)<.005,'Manuel nihai toplam ürün ve navlun tutarıyla uyuşmuyor.','Manual final total does not match products plus freight.');
 }
 if(k==='all'&&d.purpose==='order'&&c.total!==null)add(c.paid<=c.total,'Tahsilat satış toplamından fazla; teyit edin.','Received amount exceeds sales total; verify.');
 if(ship&&d.health?.reviewed&&clean(d.health.country))add(countryKey(d.health.country)===countryKey(d.country),'Sağlık belgesi ülkesi sipariş ülkesiyle farklı.','Health document country differs from order.');
 return distinct(issues);
}
function warningsForDoc(d,k){
 let a=relevantWarnings(calcDoc(d),k);
 if(k==='pi')a=a.filter(x=>!/Belge tarihleri/.test(x)||!d.orderDate);
 if(k==='pi'||k==='ci'){
 if(!clean(d.incoterm))a.push('Teslim şekli seçilmeli.');
 if(!clean(d.payment))a.push('Ödeme koşulu girilmeli.');
 a=a.filter(w=>!/Banka bilgileri doğrulanmadı/i.test(w));
 if(!bankComplete(d))a.push(ui('Seçilen şirket ve para birimi için banka hesabı eksik.','Bank account missing for the selected seller and currency.'));
 else if(d.bankCurrency!==d.currency)a.push(ui('Banka hesabı para birimi belge ile eşleşmiyor.','Bank account currency differs from document currency.'));
 else if(d.bankReviewed!=='Onaylandı')a.push(ui('Banka bilgileri doğrulanmadı; müşteri evrakından önce teyit edin.','Verify bank details before issuing customer documents.'));
 }
 return distinct([...a,...integrityIssues(d,k)])
}
async function saveSettingV35(o){const rev=revisionMap.get(rk('doc_settings',o.id));await saveRecord('doc_settings',o,rev==null,rev)}
function profileEditor(){
 if(memberRole!=='admin')return;
 const record=profileSettings(),profiles=deep(record.profiles||[]);if(!profiles.length){toast('Şirket profili bulunamadı.');return}
 const el=makeV33Dialog(ui('Şirket / banka ayarları','Company / bank settings'),`<form><div class="callout">${esc(ui('Her şirket ve para birimi için doğrulanmış ayrı hesap saklanır. Yeni kayıtlar bu bilgileri kullanır; eski belgeler değişmez.','Store a verified account for each seller and currency. New documents use these details; old documents are unchanged.'))}</div><div class="field"><label>${esc(ui('Şirket','Company'))}</label><select name="profile">${profiles.map(p=>`<option value="${esc(p.key)}">${esc(p.name)}</option>`).join('')}</select></div><div class="field"><label>${esc(ui('Para birimi','Currency'))}</label><select name="currency">${currencies.map(c=>`<option>${esc(c)}</option>`).join('')}</select></div><div id="bkProfileEditor"></div><button class="btn primary" type="submit">${esc(ui('Şirket ve hesabı kaydet','Save company and account'))}</button></form>`);
 const form=el.querySelector('form'),holder=el.querySelector('#bkProfileEditor');
 const names={sellerName:ui('Resmî firma adı','Legal company name'),sellerAddress:ui('Adres','Address'),sellerPhone:ui('Telefon','Phone'),sellerEmail:ui('E-posta','Email'),sellerFax:ui('Faks','Fax'),sellerCity:ui('Şehir','City'),sellerPostal:ui('Posta kodu','Postal code'),sellerCountry:ui('Ülke','Country'),sellerTax:ui('Vergi no','Tax ID')};
 function inp(name,label,value,type='text'){return `<div class="field"><label>${esc(label)}</label><input type="${type}" name="${name}" value="${esc(value||'')}"></div>`}
 function draw(){
 const p=profiles.find(x=>x.key===form.elements.profile.value),cur=form.elements.currency.value,a=accountFor(p,cur)||{};
 holder.innerHTML=`<div class="bk-v35-settings-grid">${sellerKeys.map(k=>inp(k,names[k],k==='sellerName'?p.name:p.details?.[k],k==='sellerEmail'?'email':'text')).join('')}</div><h3>${esc(cur)} ${esc(ui('banka hesabı','bank account'))}</h3><div class="bk-v35-settings-grid">${inp('bankName',ui('Banka','Bank'),a.bankName)}${inp('branch',ui('Şube','Branch'),a.branch)}${inp('swift','SWIFT',a.swift)}${inp('iban','IBAN',a.iban)}</div><label class="bk-confirm"><input type="checkbox" name="approved"${a.approved?' checked':''}>${esc(ui('Bu şirketin ve para biriminin banka bilgilerini yetkili kaynaktan doğruladım.','I verified the bank account for this seller and currency against an authorized source.'))}</label>${a.source?`<p class="table-note">${esc(ui('Kaynak','Source'))}: <a href="${esc(safeLink(a.source))}" target="_blank" rel="noopener noreferrer">${esc(ui('Kaynak belge','Source document'))}</a></p>`:''}`;
 }
 form.elements.profile.value=sellerProfileFor(docDraft||{})?.key||profiles[0].key;form.elements.currency.value=docDraft?.currency||'USD';draw();
 form.elements.profile.addEventListener('change',draw);form.elements.currency.addEventListener('change',draw);
 holder.addEventListener('input',e=>{if(['bankName','swift','iban','branch','sellerName'].includes(e.target.name))form.elements.approved.checked=false});
 form.addEventListener('submit',async e=>{e.preventDefault();if(saveBusy)return;const fd=new FormData(form),p=profiles.find(x=>x.key===fd.get('profile')),cur=String(fd.get('currency')),details=Object.fromEntries(sellerKeys.map(k=>[k,clean(fd.get(k))])),a={currency:cur,bankName:clean(fd.get('bankName')),branch:clean(fd.get('branch')),swift:clean(fd.get('swift')),iban:clean(fd.get('iban')),approved:fd.has('approved'),source:accountFor(p,cur)?.source||'',updatedAt:localDate()};
 if(!details.sellerName){toast(ui('Firma adı gerekli.','Company name required.'));return}
 if(a.approved&&(!a.bankName||!a.iban||!a.swift)){toast(ui('Onay için banka, IBAN ve SWIFT gerekli.','Bank, IBAN and SWIFT are required for approval.'));return}
 if(a.approved&&!await panelConfirm(ui('Bu hesap doğrulanmış olarak yeni belgelerde kullanılacak. Onaylıyor musunuz?','This account will be used as verified on new documents. Confirm?')))return;
 p.name=details.sellerName;p.details=details;p.accounts=[...(p.accounts||[]).filter(x=>x.currency!==cur),a];try{saveBusy=true;await saveSettingV35({...record,profiles});if(docDraft&&!docDraft.__example&&docDraft.sellerKey===p.key&&docDraft.currency===cur){Object.assign(docDraft,details);fillBank(docDraft,p);docDirty=true}el.close();render();toast(ui('Şirket ve banka hesabı kaydedildi.','Company and bank account saved.'))}catch(err){toast(err.message)}finally{saveBusy=false}
 });
}
function brandEditor(){
 if(memberRole!=='admin')return;const b=brandSettings()||{id:'commercial-brand-v35',sellerKey:'birsen',gmpApproved:false,stampApproved:false};
 const el=makeV33Dialog(ui('Logo ve kaşe / imza','Logo and stamp / signature'),`<form><p>${esc(ui('Görseller kaynak Birsen Kimya proforma şablonundan alındı. Başka satıcıya veya resmî sağlık belgesine uygulanmaz.','Artwork is taken from the source Birsen Kimya proforma template. It is not applied to other sellers or official health forms.'))}</p><div class="bk-v35-art">${assetURI(b.gmp)?`<img src="${assetURI(b.gmp)}" alt="GMP+">`:''}${assetURI(b.stamp)?`<img src="${assetURI(b.stamp)}" alt="${esc(ui('Kaşe / imza','Stamp / signature'))}">`:''}</div><label class="bk-confirm"><input type="checkbox" name="gmp"${b.gmpApproved?' checked':''}${assetValid(b.gmp)?'':' disabled'}>${esc(ui('GMP+ marka kullanım yetkisini ve güncelliğini doğruladım. Birsen ticari belgelerinde göster.','I verified current permission to use the GMP+ mark. Show on Birsen commercial documents.'))}</label><label class="bk-confirm"><input type="checkbox" name="stamp"${b.stampApproved?' checked':''}${assetValid(b.stamp)?'':' disabled'}>${esc(ui('Şirket kaşe/imza görselinin yetkili ticari belge kullanımını onaylıyorum.','I authorize use of the company stamp/signature artwork on reviewed commercial documents.'))}</label><p class="table-note">${esc(ui('Kaşe, kontrol edilmemiş veya örnek belgeye eklenmez. Uygun belgede çıktı ayarındaki seçili kaşe/imza ile çıktı alınması kullanım onayıdır.','No stamp is added to unreviewed or sample documents. Exporting an eligible document with the stamp/signature selected authorizes its use.'))}</p><button type="submit" class="btn primary">${esc(ui('Görsel ayarlarını kaydet','Save artwork settings'))}</button></form>`);
 el.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();if(saveBusy)return;const f=new FormData(e.target);try{saveBusy=true;await saveSettingV35({...b,gmpApproved:f.has('gmp')&&assetValid(b.gmp),stampApproved:f.has('stamp')&&assetValid(b.stamp),reviewedAt:localDate()});if(docDraft)docDraft.signatureApproved=false;el.close();render();toast(ui('Görsel ayarları kaydedildi.','Artwork settings saved.'))}catch(err){toast(err.message)}finally{saveBusy=false}});
}
function countryRuleEditor(){
 if(memberRole!=='admin')return;
 const record=countrySettings(),rules=deep(record.rules||[]),initial=docDraft?.country||'Nijerya';
 const el=makeV33Dialog(ui('Ülkeye göre evrak ayarları','Country document settings'),`<form><div class="callout">${esc(ui('Bu ayarlar operasyonel görünümü düzenler; resmî ülke mevzuatı veya zorunlu belge teyidi değildir. Proforma her zaman kullanılabilir. Sağlık başvuru kurallarını ayrıca doğrulayın.','These are operational display settings, not a determination of statutory document requirements. Proforma is always available. Verify health requirements separately.'))}</div><div class="field"><label>${esc(ui('Ülke','Country'))}</label><input name="country" list="bkV35Countries" value="${esc(initial)}" required><datalist id="bkV35Countries">${countryList().map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div><div id="bkCountryControls"></div><button class="btn primary" type="submit">${esc(ui('Ülke kuralını kaydet','Save country rule'))}</button></form>`);
 const form=el.querySelector('form'),holder=el.querySelector('#bkCountryControls');
 function draw(){const country=form.elements.country.value,r=countryRule({country});holder.innerHTML=`<h3>${esc(ui('İthalat referansları','Import references'))}</h3><label class="bk-confirm"><input type="checkbox" name="formM"${r.formM?' checked':''}>Form M Number</label><label class="bk-confirm"><input type="checkbox" name="baNumber"${r.baNumber?' checked':''}>BA Number</label><h3>${esc(ui('Görüntülenecek ticari / operasyon belgeleri','Visible commercial / operational documents'))}</h3>${docTypes.filter(([k])=>k!=='pi').map(([k,t])=>`<label class="bk-confirm"><input type="checkbox" name="docs" value="${esc(k)}"${r.docs.includes(k)?' checked':''}>${esc(t)}</label>`).join('')}`;}
 form.elements.country.addEventListener('change',draw);draw();
 form.addEventListener('submit',async e=>{e.preventDefault();if(saveBusy)return;const f=new FormData(form),country=clean(f.get('country'));if(!country)return;try{saveBusy=true;await saveSettingV35({...record,rules:[...rules.filter(x=>countryKey(x.country)!==countryKey(country)),{country,docs:['pi',...f.getAll('docs')],formM:f.has('formM'),baNumber:f.has('baNumber'),health:true}]});el.close();render();toast(ui('Ülke evrak görünümü kaydedildi.','Country document display saved.'))}catch(err){toast(err.message)}finally{saveBusy=false}});
}
const enLabels={
 'SİPARİŞ FORMU':'ORDER FORM','İRSALİYE FATURA':'DELIVERY INVOICE','YÜKLEME TALİMATI':'SHIPPING INSTRUCTIONS','Ülke':'Country','Parti no':'Batch no','Üretim tarihi':'Production date','Tüketim tarihi':'Expiry date','Ambalaj':'Package','Teslim şekli':'Delivery terms','Para birimi':'Currency','Gönderim şekli':'Shipping method','Ödeme şekli':'Payment terms','Navlun (dahili)':'Freight (internal)','Teslim yeri':'Place of delivery','Toplam net (kg)':'Total net (kg)','Toplam brüt (kg)':'Total gross (kg)','Palet / ünite':'Pallet / units','Üretici':'Manufacturer','Menşe':'Country of origin','Not':'Note','Üretim / SKT':'Production / expiry','Konteyner':'Container','Özel yükleme notu':'Special loading instructions','YÜKLENECEK ÜRÜNLER':'PRODUCTS TO LOAD','KONTEYNER / MÜHÜR':'CONTAINER / SEAL','Konteyner no':'Container no.','Mühür no':'Seal no.','Paket':'Packages','NO':'NO','ÜRÜNLER':'PRODUCTS','MİKTAR':'QUANTITY','BİRİM':'UNIT','KAP ADEDİ':'PACKAGES','TESLİM ŞEKLİ':'DELIVERY TERMS','G.T.İ.P.':'HS CODE','ÜRÜN KODU VE ADI':'PRODUCT CODE AND NAME','MİKTAR (KG)':'QUANTITY (KG)','ÇUVAL ADET':'BAGS','ÇUVAL ADI':'BAG NAME','ÇUVAL GÖRSELİ':'BAG IMAGE','ETİKET ADI':'LABEL NAME','ETİKET RENGİ':'LABEL COLOUR','PARTİ NO':'BATCH NO','GTİP / HS CODE':'HS CODE','ÜRÜN ADI':'PRODUCT NAME','PAKET ADEDİ':'PACKAGES','AMBALAJ':'PACKAGE','NET KG':'NET KG','BRÜT KG':'GROSS KG','TOPLAM':'TOTAL','Brüt kg':'Gross kg','Net kg':'Net kg','Dahili belge şablonu; resmî e-Fatura veya e-İrsaliye değildir.':'Internal document template; not an official electronic invoice or dispatch note.'
};
const trLabels={
 'PROFORMA INVOICE':'PROFORMA FATURA','COMMERCIAL INVOICE':'TİCARİ FATURA','PACKING LIST':'ÇEKİ LİSTESİ','CONTAINER LOADING':'KONTEYNER YÜKLEME PLANI','Consignee':'Alıcı','Country / city':'Ülke / şehir','Address':'Adres','Authorized person':'Yetkili kişi','Tax ID / NTN':'Vergi / NTN no','Email / web':'E-posta / web','Telephone / mobile':'Telefon / mobil','Port of loading':'Yükleme limanı','Port of discharge':'Varış limanı','Country of origin':'Menşe ülke','Vessel / voyage':'Gemi / sefer','Booking ref':'Rezervasyon no','Shipping method':'Taşıma şekli','Delivery terms':'Teslim şekli','Currency':'Para birimi','Item No':'Sıra no','Description of Goods':'Ürün açıklaması','Quantity':'Miktar','Unit':'Birim','FOB TOTAL':'FOB TOPLAM','PRODUCT TOTAL':'ÜRÜN TOPLAMI','Amount in words':'Yazıyla tutar','Payment terms':'Ödeme koşulları','Price validity':'Fiyat geçerliliği','Shipment time':'Sevkiyat süresi','Package':'Ambalaj','Bank':'Banka','Branch':'Şube','Account currency':'Hesap para birimi','Note':'Not','Standard documents':'Standart belgeler','Batch no':'Parti no','Production date':'Üretim tarihi','Expiry date':'Son tüketim tarihi','Package type':'Ambalaj türü','Pallet / units':'Palet / ünite','Quantity / Bags':'Adet / Çuval','Net Weight (kg)':'Net ağırlık (kg)','Gross Weight (kg)':'Brüt ağırlık (kg)','TOTAL':'TOPLAM','CONTAINER / SEAL DETAILS':'KONTEYNER / MÜHÜR BİLGİLERİ','Container number':'Konteyner no','Seal number':'Mühür no','Net limit (t)':'Net limit (t)','Net (kg)':'Net (kg)','Gross (kg)':'Brüt (kg)','Shipper':'Gönderici','Shipper address':'Gönderici adresi','Shipper tel / fax':'Gönderici tel / faks','Shipper VAT':'Gönderici vergi no','BL type':'Konşimento türü','Freight':'Navlun ödeme şekli','Notify party':'İhbar tarafı','Notify address':'İhbar adresi','Notify tel':'İhbar telefon','Second notify':'İkinci ihbar tarafı','Second notify address':'İkinci ihbar adresi','Second notify tel':'İkinci ihbar telefon','Place of receipt':'Teslim alma yeri','Place of delivery':'Teslim yeri','Gross factor':'Brüt faktör','Default net limit (t)':'Varsayılan net limit (t)','CONTAINER SUMMARY':'KONTEYNER ÖZETİ','Container no.':'Konteyner no','Seal no.':'Mühür no','Max bags':'Azami paket','Loaded bags':'Yüklenen paket','Gross kg':'Brüt kg','Free net kg':'Boş net kg','PRODUCT ALLOCATION':'ÜRÜN DAĞILIMI','Container':'Konteyner','Product':'Ürün','HS Code':'GTİP','Bags':'Paket','Batch':'Parti','Unallocated net (kg)':'Dağıtılmayan net (kg)','Control':'Kontrol','No.':'No'
};
function labelDoc(s,lang){
 const t=String(s??'');if(lang==='en'){if(enLabels[t])return enLabels[t];return t.replace(/^BİRİM FİYAT/,'UNIT PRICE').replace(/^TUTAR/,'AMOUNT')}
 if(trLabels[t])return trLabels[t];if(t==='Price basis')return 'Fiyat esası';
 return t.replace(/^Unit Price/,'Birim fiyat').replace(/^Amount \(/,'Tutar (').replace(/^SHIPPING COST/,'NAVLUN').replace(/^TOTAL /,'TOPLAM ').replace(/^CONTAINER /,'KONTEYNER ')
}
function wordsTr(n){
 const a=['','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'],b=['','on','yirmi','otuz','kırk','elli','altmış','yetmiş','seksen','doksan'],units=['','bin','milyon','milyar','trilyon'];
 n=Math.trunc(n);if(n===0)return 'sıfır';let out=[],i=0;while(n>0&&i<units.length){let z=n%1000;if(z){let s=(z>=100?(z>=200?a[Math.floor(z/100)]+' ':'')+'yüz ':'')+b[Math.floor(z%100/10)]+' '+a[z%10];s=s.trim().replace(/\s+/g,' ');if(i===1&&z===1)s='';out.unshift([s,units[i]].filter(Boolean).join(' '))}n=Math.floor(n/1000);i++}return out.join(' ')
}
function amountWords35(amount,currency,lang){if(lang!=='tr')return amountWords(amount,currency);if(amount==null||amount<0)return '';const cents=Math.round(amount*100),major=Math.floor(cents/100),minor=cents%100,names=({USD:['Amerikan Doları','sent'],EUR:['Euro','sent'],GBP:['İngiliz Sterlini','peni'],TRY:['Türk Lirası','kuruş']}[currency]||[currency,'alt birim']);return `${wordsTr(major)} ${names[0]}${minor?' '+wordsTr(minor)+' '+names[1]:''}`.toLocaleUpperCase('tr-TR')}
function localizeModel(m,d){
 const lang=documentLanguageFor(d,m.kind),tr=lang==='tr',p=sellerProfileFor(d),b=brandSettings(),companyIsBirsen=p?.key==='birsen'||(!p&&canonSeller(d.sellerName)===canonSeller('BIRSEN KIMYA SAN. A.S.'));
 m.language=lang;m.signatureLabel=tr?'Yetkili imza / Kaşe':'Authorized signature / Company stamp';m.dateLabel=tr?'Tarih':'Date';
 m.title=labelDoc(m.title.replace(/ — TEST \/ SAMPLE$/,'').split(' · CONTAINER ')[0],lang)+(m.title.includes(' · CONTAINER ')?' · '+(tr?'KONTEYNER ':'CONTAINER ')+m.title.split(' · CONTAINER ')[1].split(' — ')[0]:'')+(d.__example?' — '+(tr?'TEST / ÖRNEK':'TEST / SAMPLE'):'');
 if(d.archivedAt){m.title+=' — '+(tr?'ARŞİV KOPYASI':'ARCHIVE COPY');m.draft=true;m.stamp=null;}
 m.sheet=labelDoc(m.sheet,lang).slice(0,31);
 m.meta=m.meta.map(([k,v])=>[labelDoc(k,lang),(['Shipping method','Gönderim şekli'].includes(k)&&!tr?({'DENİZ YOLU':'SEA FREIGHT','KARA YOLU':'ROAD FREIGHT','HAVA YOLU':'AIR FREIGHT','DEMİR YOLU':'RAIL FREIGHT','MULTIMODAL':'MULTIMODAL'}[v]||v):v)]);
 m.notes=m.notes.map(([k,v])=>[labelDoc(k,lang),k==='Amount in words'?amountWords35(calcDoc(d).total,d.currency,lang):k==='Price basis'&&tr?'Birim fiyatlara ek satış bedelleri oransal olarak dağıtılmıştır; toplam tutar değişmez.':k==='Standard documents'&&tr?'Konşimento, sağlık sertifikası, ticari fatura, çeki listesi, menşe belgesi.':k==='Note'&&tr&&v==='If any extra documents other than standard documents are requested, the costs belong to the Consignee.'?'Standart belgeler dışındaki ek belge masrafları alıcıya aittir.':!tr?enLabels[v]||v:v]);
 m.sections=m.sections.map(s=>({...s,title:labelDoc(s.title,lang),headers:s.headers.map(x=>labelDoc(x,lang)),rows:s.rows.map(r=>r.map(x=>x?.labelColor?{...x,v:lang==='en'?({'Beyaz':'White','Sarı':'Yellow','Turuncu':'Orange','Kırmızı':'Red','Yeşil':'Green','Mor':'Purple','Pembe':'Pink','Mavi':'Blue'}[x.labelColor]||x.v):x.v}:x)),totals:s.totals.map(r=>[labelDoc(r[0],lang),...r.slice(1)])}));
 // The grouping prefix must stay stable for sheet/PDF group detection; translate other column labels only.
 if(!companyIsBirsen)m.logo=p?.logo&&assetValid(p.logo)?p.logo:null;
 if(companyIsBirsen&&!!p&&!!b&&p.key===b.sellerKey&&['pi','ci','pl'].includes(m.kind)&&b.gmpApproved&&assetValid(b.gmp))m.rightLogo=b.gmp;
 if(companyIsBirsen&&!!p&&!!b&&p.key===b.sellerKey&&['pi','ci','pl'].includes(m.kind)&&!m.draft&&d.signatureApproved&&b.stampApproved&&assetValid(b.stamp)&&!d.__example&&!d.archivedAt&&(m.kind==='pl'||d.bankReviewed==='Onaylandı'&&d.bankCurrency===d.currency))m.stamp=b.stamp;
 return m;
}

function calculateExpression(input){
 const s=String(input).replace(/,/g,'.').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/\s+/g,'');
 if(!s||s.length>160||!/^[0-9.+*/()%\-]+$/.test(s))throw Error('Invalid expression');
 let i=0,depth=0;
 function atom(){if(++depth>40)throw Error('Too complex');let v;if(s[i]==='+'){i++;v=atom()}else if(s[i]==='-'){i++;v=-atom()}else if(s[i]==='('){i++;v=expr();if(s[i++]!==')')throw Error('Missing parenthesis')}else{const m=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/);if(!m)throw Error('Invalid number');i+=m[0].length;v=Number(m[0])}while(s[i]==='%'){v/=100;i++}depth--;return v}
 function term(){let v=atom();while(s[i]==='*'||s[i]==='/'){const op=s[i++],r=atom();if(op==='/'&&r===0)throw Error('Division by zero');v=op==='*'?v*r:v/r}return v}
 function expr(){let v=term();while(s[i]==='+'||s[i]==='-'){const op=s[i++],r=term();v=op==='+'?v+r:v-r}return v}
 const value=expr();if(i!==s.length||!Number.isFinite(value))throw Error('Invalid result');return Number(value.toPrecision(13));
}
function costSaleCalculation(v){
 const parse=x=>{const raw=String(x??'').trim();if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(raw))return null;const n=Number(raw.replace(',','.'));return Number.isFinite(n)?n:null};
 const cost=parse(v.cost),qty=parse(v.qty),extra=String(v.extra??'').trim()===''?0:parse(v.extra),freight=String(v.freight??'').trim()===''?0:parse(v.freight),target=parse(v.target);
 if(cost===null||cost<0||qty===null||qty<=0||extra===null||extra<0||freight===null||freight<0||target===null||!['kg','mt'].includes(v.unit))return null;
 const totalCost=cost*qty+extra+freight,unitCost=totalCost/qty;
 let sale;
 if(v.mode==='markup'){if(target< -100)return null;sale=unitCost*(1+target/100)}
 else if(v.mode==='margin'){if(target>=100||unitCost<=0)return null;sale=unitCost/(1-target/100)}
 else if(v.mode==='factor'){if(target<0)return null;sale=unitCost*target}
 else if(v.mode==='price'){if(target<0)return null;sale=target}
 else return null;
 const kg=sale/(v.unit==='mt'?1000:1),revenue=sale*qty,profit=revenue-totalCost;
 if(![totalCost,unitCost,sale,kg,kg*1000,revenue,profit].every(Number.isFinite))return null;
 const margin=revenue>0?profit/revenue*100:null,markup=totalCost>0?profit/totalCost*100:null;
 if((margin!==null&&!Number.isFinite(margin))||(markup!==null&&!Number.isFinite(markup)))return null;
 return {totalCost,unitCost,sale,kg,revenue,profit,margin,markup};
}
function openCalculator(sale=false){
 if(window.BKFeatureCenter?.available(sale?'saleCalc':'calculator',true)===false)return;
 const tr=(a,b)=>ui(a,b),owner=session?.user?.id;if(!owner)return;
 const current=()=>session?.user?.id===owner,doc=page==='documents'&&canWrite()&&docDraft&&(!docDraft.archivedAt||archiveEditMode&&mayTrashDocs())?docDraft:null;
 const old=document.getElementById('bkCalcDialog');if(old){if(old.open)old.close();old.remove()}
 const el=document.createElement('dialog');el.id='bkCalcDialog';el.className='bk-calc-dialog bk-calc-dual';el.setAttribute('aria-labelledby','bkCalcTitle');
 const currencies=[...new Set(['USD','EUR','TRY','GBP',...(doc?.currency?[doc.currency]:[])])],cur=doc?.currency||'USD';
 const field=(label,id,html)=>'<div class="field"><label for="'+id+'">'+esc(label)+'</label>'+html+'</div>';
 const amount=(id,value='',placeholder='')=>'<input id="'+id+'" inputmode="decimal" autocomplete="off" value="'+esc(value)+'" placeholder="'+esc(placeholder)+'">';
 const select=(id,options,val)=>'<select id="'+id+'">'+options.map(([v,label])=>'<option value="'+esc(v)+'"'+(v===val?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select>';
 const metrics=[[tr('Toplam maliyet','Total cost'),'bkCostTotal'],[tr('Birim maliyet','Unit cost'),'bkCostUnit'],[tr('Toplam satış','Total sales'),'bkSaleTotal'],[tr('Toplam kâr','Total profit'),'bkSaleProfit'],[tr('Kâr marjı','Profit margin'),'bkSaleMargin'],[tr('Maliyet üzerine kâr','Markup on cost'),'bkSaleMarkup']];
 const buttons=['AC','(',')','⌫','7','8','9','÷','4','5','6','×','1','2','3','−','0','.','%','+','='].map(k=>'<button type="button" data-calc="'+esc(k)+'"'+(k==='='?' class="equals"':'')+'>'+esc(k)+'</button>').join('');
 const docItems=doc?select('bkCalcItem',[['',tr('Sadece hesapla','Calculate only')],...doc.items.map((x,i)=>[String(i),(i+1)+' · '+(x.name||tr('Boş satır','Empty line'))])],''):'';
 const modes=[['markup',tr('Maliyet üzerine kâr (%)','Markup on cost (%)')],['margin',tr('Hedef kâr marjı (%)','Target profit margin (%)')],['factor',tr('Satış katsayısı','Sales multiplier')],['price',tr('Satış fiyatından kâr hesabı','Profit from selling price')]];
 el.innerHTML='<div class="bk-dialog-head"><h2 id="bkCalcTitle">'+esc(tr('Hesaplama araçları','Calculation tools'))+'</h2><button type="button" class="btn tiny" data-calc="close" aria-label="'+esc(tr('Kapat','Close'))+'">×</button></div>'+
 '<div class="bk-calc-switch"><button type="button" class="btn" data-calc-tab="normal" aria-pressed="true">'+esc(tr('Hesap makinesi','Calculator'))+'</button><button type="button" class="btn" data-calc-tab="sale" aria-pressed="false">'+esc(tr('Maliyet / Satış','Cost / Sales'))+'</button></div>'+
 '<section data-calc-panel="normal"><input id="bkCalcExpr" class="bk-calc-display" aria-label="'+esc(tr('Hesaplama','Expression'))+'" placeholder="0" inputmode="decimal"><output id="bkCalcAnswer" aria-live="polite">0</output><div class="bk-calc-keys">'+buttons+'</div><button class="btn bk-calc-transfer" data-calc="to-cost" type="button">'+esc(tr('Sonucu maliyet hesabına aktar','Use result as cost'))+'</button></section>'+
 '<section class="bk-sale-calc" data-calc-panel="sale" hidden><div class="bk-calc-form">'+
 field(tr('Para birimi','Currency'),'bkCalcCurrency',select('bkCalcCurrency',currencies.map(c=>[c,c]),cur))+
 field(tr('Maliyet / satış birimi','Cost / sale unit'),'bkCalcUnit',select('bkCalcUnit',[['mt','MT'],['kg','KG']],'mt'))+
 field(tr('Ürün birim maliyeti','Product unit cost'),'bkCalcCost',amount('bkCalcCost','','800'))+
 field(tr('Miktar (seçilen birim)','Quantity (selected unit)'),'bkCalcQty',amount('bkCalcQty','1'))+
 field(tr('Toplam navlun (isteğe bağlı)','Total freight (optional)'),'bkCalcFreight',amount('bkCalcFreight','','0'))+
 field(tr('Diğer toplam giderler','Other total expenses'),'bkCalcExtra',amount('bkCalcExtra','','0'))+
 field(tr('Hesaplama yöntemi','Calculation method'),'bkCalcMode',select('bkCalcMode',modes,'markup'))+
 field(tr('Kâr oranı (%)','Markup (%)'),'bkCalcTarget',amount('bkCalcTarget','25'))+
 '</div><div class="bk-calc-result" aria-live="polite"><small>'+esc(tr('Satış fiyatı','Selling price'))+'</small><b id="bkSaleMt">—</b><span id="bkSaleKg">—</span></div><div class="bk-calc-metrics">'+metrics.map(([label,id])=>'<div><small>'+esc(label)+'</small><strong id="'+id+'">—</strong></div>').join('')+'</div><p id="bkCalcHint" class="bk-calc-hint" role="status"></p>'+
 (doc?'<div class="bk-calc-apply">'+field(tr('Evrak ürün satırı','Document product line'),'bkCalcItem',docItems)+'<button class="btn primary" data-calc="apply" type="button" disabled>'+esc(tr('Satış fiyatını satıra aktar','Apply selling price to line'))+'</button></div>':'')+
 '<div class="bk-calc-footer"><small>'+esc(tr('Maliyetler kaydedilmez. Tüm tutarlar aynı para biriminde olmalıdır. Kur dönüşümü ve otomatik vergi hesabı yapılmaz.','Costs are not saved. All amounts must use the same currency. No exchange-rate conversion or automatic tax calculation.'))+'</small><button class="btn" type="button" data-calc="reset-sale">'+esc(tr('Temizle','Reset'))+'</button></div></section>';
 document.body.append(el);
 const q=id=>el.querySelector('#'+id),close=()=>{if(el.open)el.close();el.remove()},input=q('bkCalcExpr'),out=q('bkCalcAnswer');
 const locale=window.BKI18n?.locale?.()||'tr-TR',number=(n,d=2)=>n===null||!Number.isFinite(n)?'—':new Intl.NumberFormat(locale,{maximumFractionDigits:d}).format(n);
 const value=()=>costSaleCalculation({cost:q('bkCalcCost').value,qty:q('bkCalcQty').value,freight:q('bkCalcFreight').value,extra:q('bkCalcExtra').value,target:q('bkCalcTarget').value,unit:q('bkCalcUnit').value,mode:q('bkCalcMode').value});
 const canApply=()=>current()&&doc&&docDraft===doc&&page==='documents'&&canWrite()&&(!doc.archivedAt||archiveEditMode&&mayTrashDocs())&&q('bkCalcItem')?.value!==''&&q('bkCalcCurrency').value===doc.currency;
 function draw(){
  const v=value(),c=q('bkCalcCurrency').value,u=q('bkCalcUnit').value==='mt'?'MT':'KG',mode=q('bkCalcMode').value,fmt=(n,d=2)=>n===null?'—':number(n,d)+' '+c;
  const labels={markup:tr('Kâr oranı (%)','Markup (%)'),margin:tr('Hedef kâr marjı (%)','Target margin (%)'),factor:tr('Katsayı','Multiplier'),price:tr('Satış fiyatı','Selling price')+' ('+c+'/'+u+')'};
  el.querySelector('label[for="bkCalcTarget"]').textContent=labels[mode];
  q('bkSaleMt').textContent=v?fmt(v.kg*1000,4)+'/MT':'—';q('bkSaleKg').textContent=v?fmt(v.kg,6)+'/kg':'—';
  for(const [id,n,d,suffix] of [['bkCostTotal',v?.totalCost??null,2,''],['bkCostUnit',v?.unitCost??null,6,'/'+u],['bkSaleTotal',v?.revenue??null,2,''],['bkSaleProfit',v?.profit??null,2,'']])q(id).textContent=n===null?'—':fmt(n,d)+suffix;
  q('bkSaleMargin').textContent=v&&v.margin!==null?number(v.margin,2)+'%':'—';q('bkSaleMarkup').textContent=v&&v.markup!==null?number(v.markup,2)+'%':'—';
  q('bkSaleProfit').classList.toggle('bk-calc-loss',!!v&&v.profit<0);
  const info=mode==='margin'?tr('Marj = kâr / satış. Hedef marj %100’den küçük olmalıdır.','Margin = profit / sales. Target margin must be below 100%.'):mode==='markup'?tr('Kâr oranı = kâr / maliyet. %25 eklemek, %20 satış marjı verir.','Markup = profit / cost. A 25% markup gives a 20% sales margin.'):mode==='factor'?tr('Örnek: 1,25 katsayı, maliyete %25 ekler.','Example: factor 1.25 adds 25% to cost.'):tr('Satış fiyatını girerek kâr ve marjı hesaplayın.','Enter the selling price to calculate profit and margin.');
  q('bkCalcHint').textContent=(v||!q('bkCalcCost').value?'':tr('Maliyet, miktar ve hesaplama değerlerini kontrol edin. ','Check cost, quantity and calculation values. '))+info+(doc&&q('bkCalcCurrency').value!==doc.currency?' '+tr('Evraka aktarmak için evrak para birimini seçin.','Select the document currency to apply a price.'):'');
  const apply=el.querySelector('[data-calc="apply"]');if(apply)apply.disabled=!v||!canApply();
 }
 function switchTab(tab){if(tab==='sale'&&window.BKFeatureCenter?.available('saleCalc',true)===false)return;for(const p of el.querySelectorAll('[data-calc-panel]'))p.hidden=p.dataset.calcPanel!==tab;for(const x of el.querySelectorAll('[data-calc-tab]'))x.setAttribute('aria-pressed',String(x.dataset.calcTab===tab));el.classList.toggle('bk-calc-sale-open',tab==='sale');if(tab==='sale')draw();(tab==='sale'?q('bkCalcCost'):input).focus()}
 function compute(){try{const v=calculateExpression(input.value);out.textContent=String(v);input.value=String(v);return v}catch{out.textContent=tr('Geçersiz işlem','Invalid calculation');return null}}
 el.addEventListener('cancel',e=>{e.preventDefault();close()});
 el.addEventListener('input',e=>{if(e.target.closest('[data-calc-panel="sale"]'))draw()});
 el.addEventListener('change',e=>{if(e.target.id==='bkCalcMode'){q('bkCalcTarget').value=({markup:'25',margin:'20',factor:'1.25',price:''})[q('bkCalcMode').value]}if(e.target.closest('[data-calc-panel="sale"]'))draw()});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();compute()}});
 el.addEventListener('click',e=>{
  const tab=e.target.closest('[data-calc-tab]')?.dataset.calcTab;if(tab){switchTab(tab);return}
  const a=e.target.closest('[data-calc]')?.dataset.calc;if(!a)return;
  if(a==='close'){close();return}
  if(a==='to-cost'){if(window.BKFeatureCenter?.available('saleCalc',true)===false)return;const v=compute();if(v!==null&&v>=0){q('bkCalcCost').value=String(v);switchTab('sale')}return}
  if(a==='reset-sale'){q('bkCalcCurrency').value=cur;q('bkCalcUnit').value='mt';q('bkCalcCost').value='';q('bkCalcQty').value='1';q('bkCalcFreight').value='';q('bkCalcExtra').value='';q('bkCalcMode').value='markup';q('bkCalcTarget').value='25';if(q('bkCalcItem'))q('bkCalcItem').value='';draw();return}
  if(a==='apply'){const v=value(),i=Number(q('bkCalcItem')?.value),x=doc?.items[i];if(!canApply()||!x||!v)return;const price=round(v.kg,6);if(!Number.isFinite(price))return;x.price=price;x.priceScope=null;x.priceReference=null;doc.signatureApproved=false;docDirty=!doc.__example;close();render();toast(tr('Satış fiyatı aktarıldı.','Selling price applied.'));return}
  if(a==='AC'){input.value='';out.textContent='0'}else if(a==='⌫')input.value=input.value.slice(0,-1);else if(a==='=')compute();else input.value+=a;input.focus()
 });
 el.showModal();switchTab(sale?'sale':'normal')
}
// Only navigation metadata is remembered, never editable document contents or passwords.
function getViewState(){
 if(page==='crm')return {crmTab,crmQuery,crmCustomerId,crmCountry,crmRegion,crmStatus};
 if(page==='products')return {catalogCountry,productQuery,productDetailId};
 if(page==='documents')return {docHistoryTab,docHistoryCountry,docQuery,docTab,archiveSourceId:archiveSelection?.kind==='source'?archiveSelection.id:'',archiveLogisticsId:archiveSelection?.kind==='logistics'?archiveSelection.id:'',docId:docDraft&&!docDraft.__example&&state.documents.some(d=>d.id===docDraft.id&&!d.deletedAt)?docDraft.id:''};
 return {};
}
function restoreViewState(v){
 if(!v||!isSales())return false;
 const val=(k,n=180)=>typeof v[k]==='string'?v[k].slice(0,n):'';
 if(page==='crm'){if(crmTabs().some(([k])=>k===v.crmTab))crmTab=v.crmTab;crmQuery=val('crmQuery');crmCustomerId=val('crmCustomerId');crmCountry=val('crmCountry');crmRegion=[...crmRegionCodes.map(x=>x[0]),'Belirtilmedi'].includes(val('crmRegion'))?val('crmRegion'):'';crmStatus=val('crmStatus');}
 if(page==='products'){catalogCountry=val('catalogCountry');productQuery=val('productQuery');productDetailId=val('productDetailId');}
 if(page==='documents'){
  if(['quotes','active','history'].includes(v.docHistoryTab)||v.docHistoryTab==='trash'&&mayTrashDocs())docHistoryTab=v.docHistoryTab;
  docHistoryCountry=val('docHistoryCountry');docQuery=val('docQuery');
  const saved=state.documents.find(d=>d.id===val('docId')&&!d.deletedAt);
  if(!saved&&val('archiveSourceId')&&historicalSourceOrders().some(x=>x.sourceId===val('archiveSourceId'))){sourceHistoryDialog(val('archiveSourceId'));return true}
   if(!saved&&val('archiveLogisticsId')&&state.orders.some(x=>x.id===val('archiveLogisticsId'))){void openLogisticsHistory(val('archiveLogisticsId'));return true}
   if(saved){openDoc(saved);if(!saved.archivedAt&&saved.purpose!=='proforma'&&docStepKeys.includes(v.docTab)){docTab=v.docTab;docOpenSections.add(docTab);render()}return true}
 }
 return false;
}
// Safe operational fields only; no banking, credentials, or signature approvals.
let offlineRestoreBlockedId='';
const localDocKeys=['id','purpose','documentLanguage','invoiceUnit','includeStandardDocs','status','customerId','sourceOrderId','opportunityId','company','country','city','reference','orderDate','invoiceDate','currency','payment','incoterm','validity','shipmentTime','origin','loadingPort','port','vessel','booking','batch','productionDate','expiryDate','packageKg','packageType','packingMode','pallet','unitCount','grossFactor','freightRevenue','fobOverride','manualTotal','containerCount','allocationMode','formM','baNumber','packingPort','containerType','netLimitMt','shippingMethod','shippingIncoterm','blType','freightTerm','placeReceipt','placeDelivery','freightCost','insuranceCost','otherCost','targetMargin','copiedFromRef','copiedFromDate','repeatReviewNote','items','containers'];
const localItemKeys=['id','productId','name','hs','qty','price','cost','bag','label','labelColor','batch','priceScope','costScope','priceReference','costReference'];
function localDraftSnapshot(){
 if(!docDraft||!docDirty||!isSales()||docDraft.__example||docDraft.archivedAt||page!=='documents')return null;
 const fields={};for(const k of localDocKeys)if(docDraft[k]!==undefined)fields[k]=deep(docDraft[k]);
 fields.items=(docDraft.items||[]).map(x=>Object.fromEntries(localItemKeys.filter(k=>x[k]!==undefined).map(k=>[k,deep(x[k])])));return {kind:'documents',id:docDraft.id,revision:docRev??null,isNew:docRev===null,fields}
}
function restoreLocalDraft(snapshot,current){
 if(!canWrite()||!snapshot?.fields||docDirty||snapshot.kind!=='documents'||current?.archivedAt||current?.deletedAt)throw Error('Taslak açılamadı.');
 const d=current?{...defaultDoc(),...deep(current)}:defaultDoc();
 if(!current){if(snapshot.fields.customerId){const c=state.customers.find(x=>x.id===snapshot.fields.customerId);if(c)chooseCustomer(d,c)}initSeller(d,true)}
 for(const k of localDocKeys)if(snapshot.fields[k]!==undefined)d[k]=deep(snapshot.fields[k]);
 d.id=snapshot.id;d.signatureApproved=false;d.bankReviewed='Kontrol edilmedi';d.health=healthData(d);d.health.reviewed=false;
 if(!current)d.status='Taslak';offlineRestoreBlockedId=d.id;
 outputArtChoices.clear();outputArtOrder=null;validationOrder=null;validationMode=null;archiveEditMode=false;rememberDocumentOrigin();docDraft=d;docRev=current?revisionMap.get(rk('documents',current.id)):null;docDirty=true;docTab='main';docOpenSections=new Set(['main','items']);containerOpen=new Set([0]);page='documents';render();window.scrollTo(0,0)
}
function restoreDrawerDraft(snapshot,current){
 if(!canWrite()||drawer||!['orders','quotes'].includes(snapshot.kind))throw Error('Form açılamadı.');
 if(snapshot.kind==='quotes'&&!current&&!state.ports.some(p=>p.port===selectedPort))throw Error('Kayıtlı liman bulunamadı.');
 openDrawer(snapshot.kind,current);if(!drawer)throw Error('Form açılamadı.');
 if(!current){drawer.id=snapshot.id;drawer.original.id=snapshot.id}
 for(const [k,v] of Object.entries(snapshot.seed||{}))if(['sourceDocumentId','freightBasis','currency','requestId','priceBasis','quotedPrice','quotedBasis','origin'].includes(k)&&!(k==='sourceDocumentId'&&linkedOrderDocument(drawer.original)))drawer.original[k]=v;
 if(snapshot.fields.country&&snapshot.fields.country!=='__custom__'){setDrawerValue('country',snapshot.fields.country);updateComboList('port',portsFor(snapshot.fields.country,snapshot.fields.port),snapshot.fields.port,true)}
 for(const [k,v] of Object.entries(snapshot.fields)){setDrawerValue(k,v);const el=$('#editForm [name="'+k+'"]');if(el&&k.endsWith('_custom')){const parent=$('#editForm [name="'+k.slice(0,-7)+'"]');if(parent?.value==='__custom__'){el.hidden=false;el.disabled=false}}}
}
function openShipmentDocument(d,o){
 if(!canWrite()||!d||d.archivedAt||d.deletedAt||!o||d.purpose!=='order')return;
 if(docDirty){requestDocExit(()=>openShipmentDocument(d,o));return}
 openDoc(d);if(!docDraft||docDraft.id!==d.id)return;
 if(o.freightBasis==='total'&&docDraft.currency==='USD'&&numeric(o.price)!==null&&numeric(docDraft.freightCost)!==numeric(o.price)&&confirm(ui('Lojistikte kayıtlı toplam USD navlun tutarı maliyet alanına aktarılsın mı? Ortak sipariş bilgileri değişmez.','Import the total USD freight into the cost field? Shared order fields stay unchanged.'))){
  docDraft.freightCost=o.price;docDraft.signatureApproved=false;docDirty=true;render();
 }
}

function flowBtn(action,label,kind='',id=''){return '<button type="button" class="btn" data-flow="'+esc(action)+'" data-kind="'+esc(kind)+'" data-id="'+esc(id)+'">'+esc(label)+'</button>'}
document.addEventListener('change',e=>{const x=e.target;if(x?.matches?.('[data-crm-feature]')&&page==='settings'){setCrmFeature(x.dataset.crmFeature,x.checked);return}if(page==='crm'&&['crmCountry','crmRegion','crmStatus'].includes(x?.id)){crmQuery=$('#crmSearch')?.value??crmQuery;if(x.id==='crmCountry')crmCountry=x.value;if(x.id==='crmRegion')crmRegion=x.value;if(x.id==='crmStatus')crmStatus=x.value;render()}});
window.BK={openOrderHistory:key=>openLogisticsHistory(key,false),feedLogo:()=>assetForLogo(),xlsxMap,linkedOrderDocument,linkedOrderSharedFields,trashDocument,currentDocumentId:()=>docDraft&&!docDraft.__example?docDraft.id:'',reportContext,openCustomerDetails,openProductDetails,backWithinPage,crmFeatureEnabled,crmRecordEnabled,crmFeatureSettingsHTML,syncCrmCustomerSchema,openSeeded,openShipmentDocument,localDraftSnapshot,restoreLocalDraft,restoreDrawerDraft,assistantAudit,assistantIssues,openDocumentPrint,closeDocumentPrint,closeFeedDocumentPrint,getViewState,restoreViewState,paintDocumentIssues,documentHTML,healthDocumentHTML,previewHTML,showDocPreview,closeDocPreview,autoSaveProforma,reservationPreview,reservationPanel,documentLanguageFor,proformaAmounts,packingModeOf,isBulk,packageDescription,calculateExpression,reviewPriceScope,countryPrice,countryHasProduct,docModeControl,requestDocExit,sellerProfileFor,accountFor,fillBank,countryRule,availableTypes,warningsForDoc,localizeModel,initSeller,helpContext:()=>({page,drawerType:drawer?.type||null,hasDraft:!!docDraft,purpose:docDraft?.purpose||'order',docTab,crmTab,quotesTab,productDetail:!!productDetailId}),outputCellFmt,goDocTab,startPageGuide,itemsEditorV33,packagingFor,productForItem,matchPackaging,requiredStage,pageGuideSteps,helpPage,maybeGuide,startGuide,healthModel,makeHealthDocx,healthModelToBook,warrantyModel,healthData,warrantyFor,healthPrint,openExample,crmPage,productsPage,shortcutsPage,documentsPage,normalizeRecord,beforeNavigate,canRefresh,clear,usdDisplay:v=>numeric(v)===null?text(v):amt(numeric(v),'USD'),calcDoc,docModel,makeDocBook,makeDocSheet,amountWords,dateFromExcel,isoPlus,portsFor,defaultDoc,openDoc,updateTransit};
})();
