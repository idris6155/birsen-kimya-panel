/* Operational reports. Data comes from the authenticated, loaded panel state. */
(() => {
 'use strict';
 const t=(tr,en)=>panelTr(tr,en), txt=v=>v===null||v===undefined||v===''?'—':String(v), str=v=>String(v??'').trim(), n=v=>str(v)!==''&&Number.isFinite(Number(v))?Number(v):null, rnd=v=>Math.round((v+Number.EPSILON)*100)/100;
 const date=v=>v?String(v):'—', cur=v=>str(v).toUpperCase()||t('Belirsiz','Unknown'), canSales=()=>['admin','editor'].includes(memberRole), sort=(a,key)=>[...a].sort((x,y)=>str(x[key]).localeCompare(str(y[key]),'tr',{numeric:true})), total=a=>rnd(a.reduce((s,v)=>s+v,0));
 const section=(title,headers,rows)=>({title,headers,rows:rows.map(r=>r.map(v=>v==null||v===''?'—':v)),totals:[]});
 const summary=rows=>section(t('Özet','Summary'),[t('Gösterge','Indicator'),t('Değer','Value')],rows);
 const titleFor=k=>({home:t('Genel Bakış Raporu','Overview Report'),orders:t('Lojistik Kontrol Raporu','Logistics Report'),quotes:t('Navlun Teklifleri Raporu','Freight Quotes Report'),contacts:t('Forwarder Rehberi','Forwarder Directory'),labels:t('Etiket Stok Raporu','Label Inventory Report'),crm:t('CRM ve Satış Raporu','CRM & Sales Report'),documents:t('Sipariş ve Proforma Raporu','Orders & Quotations Report'),products:t('Ürün Kataloğu Raporu','Product Catalogue Report'),audit:t('İşlem Geçmişi Raporu','Audit History Report')})[k];
 const allowed=k=>!!session&&!!memberRole&&!!titleFor(k)&&(!['crm','documents','products'].includes(k)||canSales())&&(k!=='audit'||memberRole==='admin');
 const key=v=>str(v).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
 const confirmed=d=>!d.__example&&!d.deletedAt&&(d.purpose==='order'||(!!d.archivedAt&&d.purpose!=='proforma'));
 const loaded=o=>str(o.loadingStatus)==='Yükleme yapıldı';
 function matchCustomer(o,customers){
  if(o.customerId){const c=customers.find(x=>x.id===o.customerId);if(c)return c.id}
  const names=[o.company,o.customer].map(key).filter(Boolean),country=key(o.country);if(!names.length)return null;
  const found=customers.filter(c=>[c.company,c.shortName,c.name].map(key).filter(Boolean).some(v=>names.includes(v))&&(!country||!key(c.country)||key(c.country)===country));
  return found.length===1?found[0].id:null;
 }
 function financialRows(docs){
  const groups=new Map();
  for(const d of docs){
   const currency=cur(d.currency),g=groups.get(currency)||{currency,orders:0,sales:[],profit:[],profitSales:[],outstanding:[],weights:[]};g.orders++;
   try{const c=window.BK.calcDoc(d);if(Number.isFinite(c.total)&&c.rows.length)g.sales.push(c.total);if(Number.isFinite(c.profit)&&c.costComplete){g.profit.push(c.profit);if(Number.isFinite(c.total))g.profitSales.push(c.total)}if(Number.isFinite(c.outstanding)&&c.rows.length)g.outstanding.push(c.outstanding);if(Number.isFinite(c.net)&&c.rows.length)g.weights.push(c.net)}catch{}
   groups.set(currency,g)
  }
  return [...groups.values()].sort((a,b)=>a.currency.localeCompare(b.currency)).map(g=>({currency:g.currency,orders:g.orders,sales:g.sales.length?total(g.sales):null,salesKnown:g.sales.length,profit:g.profit.length?total(g.profit):null,profitKnown:g.profit.length,margin:g.profitSales.length&&total(g.profitSales)>0?rnd(total(g.profit)/total(g.profitSales)*100):null,outstanding:g.outstanding.length?total(g.outstanding):null,net:g.weights.length?total(g.weights):null}));
 }
 function financeSection(docs){
  return section(t('Kesin siparişler · Kaydedilmiş evrak tutarları','Confirmed orders · Saved document amounts'),[t('Para birimi','Currency'),t('Sipariş','Orders'),t('Bilinen satış toplamı','Known sales'),t('Satış hesaplanan','Sales known'),t('Bilinen kâr','Known profit'),t('Kâr hesaplanan','Profit known'),t('Kâr marjı (%)','Profit margin (%)'),t('Bilinen kalan alacak','Known receivables')],financialRows(docs).map(g=>[g.currency,g.orders,g.sales,g.salesKnown,g.profit,g.profitKnown,g.margin,g.outstanding]));
 }
 const financialNote=()=>t('Bu özet kaydedilmiş evrak tutarlarına dayanır; ticari fiyat kaynağı farklıysa analiz bölümü esas alınmalıdır. Eksik maliyet sıfır kabul edilmez. Para birimleri toplanmaz. Marj, yalnızca kârı hesaplanan siparişlerden hesaplanır.','This summary uses saved document amounts; where the commercial price source differs, use the analytics section. Missing costs are not treated as zero. Currencies are not combined. Margin uses only orders with calculated profit.');

 const geoKey=v=>({nigeria:'nijerya',poland:'polonya',iraq:'irak',ghana:'gana',guinea:'gine',egypt:'misir',turkey:'turkiye',bangladesh:'banglades',india:'hindistan',indonesia:'endonezya',netherlands:'hollanda',ethiopia:'etiyopya',lebanon:'lubnan',tanzania:'tanzanya'})[key(v)]||key(v);
 const isoDay=v=>/^\d{4}-\d{2}-\d{2}$/.test(str(v))&&Number.isFinite(Date.parse(v))?str(v):'';
 const validNum=v=>Number.isFinite(v);
 const knownSum=(rows,field)=>{const a=rows.map(r=>r[field]).filter(validNum);return a.length?total(a):null};
 function quantitySignature(items){if(!Array.isArray(items)||!items.length)return null;const m=new Map();for(const x of items){const k=key(x.name),q=n(x.qty);if(!k||q===null||q<=0)return null;m.set(k,(m.get(k)||0)+q)}return JSON.stringify([...m].sort((a,b)=>a[0].localeCompare(b[0])).map(([k,q])=>[k,Math.round(q*1000)/1000]))}
 // Reporting aliases: retain original document data and group only approved product identities.
 function salesProductIdentity(id,name){
  const aliases={'history-bsf-bretox-folic':'catalog-v33-bretox','history-bsf-salcatch-n':'catalog-v33-salcatch'};
  const canonical=aliases[id]||id;
  const display={'catalog-v33-bretox':'Bretox','catalog-v33-salcatch':'Salcatch'};
  return {id:canonical,name:display[canonical]||name};
 }
 function analyticsRows(docs,products=[]){
  const out=[],seen=new Set(),aliases=new Map(),byId=new Map(products.map(p=>[str(p.id),p]));
  for(const p of products)for(const name of [p.name,p.code,...(Array.isArray(p.aliases)?p.aliases:[])]){const k=key(name);if(!k)continue;const ids=aliases.get(k)||new Set();ids.add(str(p.id));aliases.set(k,ids)}
  for(const d of docs){
   if(!confirmed(d)||d.deletedAt||/^(denem|test|example|demo)(?:[-\s_]|$)/i.test(str(d.reference))||!d.id||seen.has(d.id))continue;seen.add(d.id);
   const source=d.commercialPriceSource?.type==='Proforma Invoice 100%'&&Array.isArray(d.commercialPriceSource.items)?d.commercialPriceSource:null;
   const blocked=!source&&(!!d.commercialPriceReview||geoKey(d.country)==='nijerya'&&key(d.company)==='bsfnutritionslimited');
   let calc={};try{calc=window.BK.calcDoc(d)}catch{}
   const items=source?.items||d.items||[],currency=str(source?.currency||d.currency).toUpperCase(),date=isoDay(d.orderDate)||isoDay(source?.date)||isoDay(d.invoiceDate);
   const lines=items.filter(x=>str(x.name)&&n(x.qty)>0).map(x=>{const ids=aliases.get(key(x.name)),id=str(x.productId)||(ids?.size===1?[...ids][0]:'');const p=byId.get(id),identity=salesProductIdentity(id,str(p?.name||x.name)),qty=n(x.qty),price=blocked||!currency||n(x.price)===null||n(x.price)<0?null:n(x.price),cost=!currency||n(x.cost)===null||n(x.cost)<0?null:n(x.cost);return {product:identity.id?'id:'+identity.id:'name:'+key(x.name),name:identity.name,qty,sales:price===null?null:qty*price,cost:cost===null?null:qty*cost}});
   const sale=blocked||!currency?null:source?n(source.total):validNum(calc.total)&&calc.rows?.length?calc.total:null;
   const matching=source?currency===str(d.currency).toUpperCase()&&quantitySignature(source.items)!==null&&quantitySignature(source.items)===quantitySignature(d.items):!!currency;
   const cost=matching&&calc.costComplete&&validNum(calc.totalCost)?calc.totalCost:null;
   const productCost=matching&&calc.costComplete&&validNum(calc.productCost)?calc.productCost:null;
   const expense=k=>matching&&n(d[k])!==null&&n(d[k])>=0?n(d[k]):null;
   out.push({id:d.id,ref:str(d.reference),date,month:date.slice(0,7),year:date.slice(0,4),country:str(d.country||source?.country),countryKey:geoKey(d.country||source?.country),customer:str(d.company||source?.company),currency:currency||'—',sale,cost,profit:sale!==null&&cost!==null?sale-cost:null,productCost,freight:expense('freightCost'),insurance:expense('insuranceCost'),other:expense('otherCost'),qty:lines.reduce((z,x)=>z+x.qty,0),lines,blocked});
  }return out
 }
 function summarizeAnalytics(rows){
  const paired=rows.filter(r=>r.profit!==null),sale=knownSum(rows,'sale'),cost=knownSum(rows,'cost'),profit=knownSum(paired,'profit'),pairedSales=knownSum(paired,'sale');
  return {count:rows.length,sale,cost,profit,margin:pairedSales>0?rnd(profit/pairedSales*100):null,saleN:rows.filter(r=>r.sale!==null).length,costN:rows.filter(r=>r.cost!==null).length,profitN:paired.length,qty:total(rows.map(r=>r.qty)),productCost:knownSum(rows,'productCost'),freight:knownSum(rows,'freight'),insurance:knownSum(rows,'insurance'),other:knownSum(rows,'other')}
 }
 function groupedAnalytics(rows,field){const groups=new Map();for(const r of rows){const group=field==='country'?r.countryKey:r[field],k=JSON.stringify([r.currency,group||'—']),g=groups.get(k)||{label:(field==='country'?r.country:group)||'—',currency:r.currency,rows:[]};g.rows.push(r);groups.set(k,g)}return [...groups.values()].map(g=>({...g,...summarizeAnalytics(g.rows)})).sort((a,b)=>a.currency.localeCompare(b.currency)||a.label.localeCompare(b.label,'tr',{numeric:true}))}
 function rankedProducts(rows){const m=new Map();for(const r of rows)for(const x of r.lines){const k=JSON.stringify([x.product,r.currency]),g=m.get(k)||{product:x.product,name:x.name,currency:r.currency,ids:new Set(),qty:0,sales:[],cost:[],profit:[],profitSales:[],lines:0};g.ids.add(r.id);g.qty+=x.qty;g.lines++;if(x.sales!==null)g.sales.push(x.sales);if(x.cost!==null)g.cost.push(x.cost);if(x.sales!==null&&x.cost!==null){g.profit.push(x.sales-x.cost);g.profitSales.push(x.sales)}m.set(k,g)}return [...m.values()].map(g=>({product:g.product,name:g.name,currency:g.currency,count:g.ids.size,qty:rnd(g.qty),sale:g.sales.length?total(g.sales):null,cost:g.cost.length?total(g.cost):null,profit:g.profit.length?total(g.profit):null,known:g.profit.length,lines:g.lines})).sort((a,b)=>b.qty-a.qty||b.count-a.count||a.name.localeCompare(b.name,'tr'))}
 const preparedBy=()=>window.BKPanelIdentity?.displayName?.(session?.user)||session?.user?.email||'';
 const analyticsNote=()=>t('Analiz yalnız kaydedilmiş kesin siparişleri kapsar; gerçekleşmiş muhasebe geliri veya net şirket kârı değildir. %100 proforma kaynağı varsa satışta o kaynak kullanılır. Teyitsiz ticari fiyat ve eksik maliyet sıfır sayılmaz. Kâr yalnız satış ve maliyeti birlikte bilinen siparişlerdedir. Ürün kârı navlun ve genel giderler öncesi satır farkıdır.','Confirmed orders only; not realized accounting revenue or net company profit. Verified 100% proforma takes priority. Unverified prices and missing costs are not zero. Profit uses orders with both figures; product margin excludes order-level freight and overhead.');
 function analyticsSections(rows){
  const cols=[t('Dönem / grup','Period / group'),t('Para birimi','Currency'),t('Sipariş','Orders'),t('Net kg','Net kg'),t('Bilinen satış','Known sales'),t('Bilinen maliyet','Known cost'),t('Hesaplanan kâr','Calculated profit'),t('Marj %','Margin %'),t('Satış bilinen','Sales known'),t('Maliyet bilinen','Cost known'),t('Kâr bilinen','Profit known')];
  const sec=(name,groups)=>section(name,cols,groups.map(g=>[g.label,g.currency,g.count,g.qty,g.sale,g.cost,g.profit,g.margin,g.saleN,g.costN,g.profitN]));
  return [sec(t('Aylık satış ve kâr','Monthly sales and profit'),groupedAnalytics(rows,'month')),sec(t('Yıllık satış ve kâr','Annual sales and profit'),groupedAnalytics(rows,'year')),sec(t('Ülke bazında satış ve kâr','Sales and profit by country'),groupedAnalytics(rows,'country')),sec(t('Müşteri bazında satış ve kâr','Sales and profit by customer'),groupedAnalytics(rows,'customer')),section(t('Gider dağılımı · bilinen tutarlar','Known expense breakdown'),[t('Para birimi','Currency'),t('Ürün maliyeti (tam kayıtlar)','Product cost (complete orders)'),t('Navlun','Freight'),t('Sigorta','Insurance'),t('Diğer giderler','Other expenses'),t('Tam maliyetli sipariş','Orders with complete costs'),t('Toplam sipariş','All orders')],[...new Set(rows.map(r=>r.currency))].sort().map(currency=>{const g=summarizeAnalytics(rows.filter(r=>r.currency===currency));return [currency,g.productCost,g.freight,g.insurance,g.other,g.costN,g.count]})),section(t('En çok sipariş edilen ürünler','Most ordered products'),[t('Ürün','Product'),t('Para birimi','Currency'),t('Sipariş sayısı','Order count'),t('Net kg','Net kg'),t('Bilinen ürün satışı','Known line sales'),t('Bilinen ürün maliyeti','Known line cost'),t('Ürün brüt farkı','Line gross difference'),t('Kâr bilinen satır','Profit-known lines'),t('Satır','Lines')],rankedProducts(rows).map(g=>[g.name,g.currency,g.count,g.qty,g.sale,g.cost,g.profit,g.known,g.lines]))]
 }
 let analyticsDialog=null;
 function closeAnalytics(){const d=analyticsDialog;analyticsDialog=null;if(d?.open)d.close();d?.remove()}
 function openAnalytics(seed={}){
  if(!session?.user?.id||!canSales()||saveBusy||document.querySelector('dialog[open]'))return;
  const owner=session.user.id,allowedNow=()=>!!session&&session.user.id===owner&&canSales(),rows=analyticsRows(state.documents||[],state.products||[]);
  const E=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=String(txt);if(cls)e.className=cls;return e};
  const B=(text,fn,primary=false)=>{const b=E('button',text,'btn'+(primary?' primary':''));b.type='button';b.onclick=fn;return b};
  const d=E('dialog',undefined,'bk-ops-dialog bk-analytics-dialog');d.id='bkAnalyticsDialog';analyticsDialog=d;const head=E('header',undefined,'bk-feedback-head'),closeBtn=B('×',closeAnalytics);closeBtn.setAttribute('aria-label',t('Kapat','Close'));head.append(E('h2',t('Analiz ve Raporlar','Analytics & Reports')),closeBtn);
  const body=E('div',undefined,'bk-feedback-body'),filters=E('div',undefined,'bk-price-filters'),results=E('div',undefined,'bk-analytics-results');d.append(head,body);document.body.append(d);
  const select=(label,opts)=>{const l=E('label',undefined,'bk-feedback-field'),x=E('select');l.append(E('span',label),x);for(const [v,name] of opts){const o=E('option',name);o.value=v;x.append(o)}filters.append(l);return x};
  const countries=new Map();for(const r of rows)if(r.countryKey)countries.set(r.countryKey,r.country);
  const land=select(t('Ülke','Country'),[['',t('Tümü','All')],...[...countries].sort((a,b)=>a[1].localeCompare(b[1],'tr'))]),year=select(t('Yıl','Year'),[['',t('Tüm yıllar','All years')],...[...new Set(rows.map(r=>r.year).filter(Boolean))].sort().reverse().map(v=>[v,v])]),curr=select(t('Para birimi','Currency'),[['',t('Tümü (ayrı)','All (separate)')],...[...new Set(rows.map(r=>r.currency))].sort().map(v=>[v,v])]);
  if(countries.has(geoKey(seed.country)))land.value=geoKey(seed.country);
  const month=select(t('Ay','Month'),[['',t('Tüm aylar','All months')],...Array.from({length:12},(_,i)=>[String(i+1).padStart(2,'0'),new Intl.DateTimeFormat(window.BKI18n?.locale?.()||'tr-TR',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2020,i,1)))])]);if(seed.year&&[...year.options].some(o=>o.value===seed.year))year.value=seed.year;if(seed.month&&[...month.options].some(o=>o.value===seed.month))month.value=seed.month;
  const customer=select(t('Müşteri','Customer'),[['',t('Tümü','All')],...[...new Set(rows.map(r=>r.customer).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr')).map(v=>[v,v])]);if([...customer.options].some(o=>o.value===seed.customer))customer.value=seed.customer;
  const current=()=>rows.filter(r=>(!land.value||r.countryKey===land.value)&&(!year.value||r.year===year.value)&&(!curr.value||r.currency===curr.value)&&(!month.value||r.month.slice(5,7)===month.value)&&(!customer.value||r.customer===customer.value));
  const report=()=>({kind:'analytics',title:t('Dış Ticaret Analiz Raporu','Foreign Trade Analytics Report'),date:localDate(),preparedBy:preparedBy(),scope:[land.selectedOptions[0]?.textContent,year.selectedOptions[0]?.textContent,month.selectedOptions[0]?.textContent,curr.selectedOptions[0]?.textContent,customer.selectedOptions[0]?.textContent].join(' · '),sections:analyticsSections(current()),notes:[analyticsNote(),[land.selectedOptions[0]?.textContent,year.selectedOptions[0]?.textContent,month.selectedOptions[0]?.textContent,curr.selectedOptions[0]?.textContent,customer.selectedOptions[0]?.textContent].join(' · ')]});
  const exportReport=format=>{if(!allowedNow()||!current().length)return;try{const r=report(),art=artwork();if(format==='xlsx'){download(window.BK.makeDocBook(asModels(r,art)),r.title+' - '+(s.from||'ALL')+' - '+(s.to||r.date)+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');toast(t('Rapor indirildi.','Report downloaded.'))}else{const html=printable(r,art);closeAnalytics();window.BK.openDocumentPrint(html,r.title+' - '+(s.from||'ALL')+' - '+(s.to||r.date)+'.pdf',false,allowedNow)}}catch(e){toast(e.message)}};
  const xlsx=B(t('Excel indir','Download Excel'),()=>exportReport('xlsx')),pdf=B(t('PDF / Yazdır','PDF / Print'),()=>exportReport('pdf'));filters.append(xlsx,pdf);if(window.BKFlow&&window.BKFeatureCenter?.enabled('prices')!==false)filters.append(B(t('Ürün fiyat geçmişi','Product price history'),()=>{closeAnalytics();window.BKFlow.show('prices',{kind:'analytics',country:land.value,year:year.value})}));const sortProduct=E('select');for(const [v,label] of [['qty',t('Miktar (kg)','Quantity (kg)')],['count',t('Sipariş sıklığı','Order frequency')],['sale',t('Bilinen ürün satışı','Known line sales')],['profit',t('Bilinen brüt fark','Known gross difference')]]){const o=E('option',label);o.value=v;sortProduct.append(o)}const tabs=E('div',undefined,'bk-analytics-tabs');let view='summary';const tabButtons=[];for(const [v,label] of [['summary',t('Genel özet','Overview')],['markets',t('Ülke ve müşteri','Markets & customers')],['products',t('Ürün performansı','Product performance')],['orders',t('Siparişler','Orders')]]){const button=B(label,()=>{view=v;draw()});button.dataset.analyticsView=v;button.setAttribute('aria-pressed',String(v===view));tabButtons.push(button);tabs.append(button)}const sorting=E('label',undefined,'bk-price-sort');sorting.hidden=true;sorting.append(E('small',t('Ürünleri sırala','Sort products')),sortProduct);body.append(filters,tabs,sorting,results,E('p',analyticsNote(),'bk-ops-note'));
  const money=v=>v===null||!Number.isFinite(v)?'—':new Intl.NumberFormat(window.BKI18n?.locale?.()||'tr-TR',{maximumFractionDigits:2}).format(v);
  function tableFor(name,heads,records){const card=E('section',undefined,'card bk-price-chart-card');card.append(E('h3',name));const scroll=E('div',undefined,'bk-price-scroll'),table=E('table',undefined,'bk-price-table'),th=E('thead'),tr=E('tr');heads.forEach(x=>tr.append(E('th',x)));th.append(tr);const tb=E('tbody');for(const r of records){const tr=E('tr');for(const x of r)tr.append(E('td',typeof x==='number'?money(x):x??'—'));tb.append(tr)}table.append(th,tb);scroll.append(table);card.append(scroll);return card}
  function draw(){
   if(!allowedNow()){closeAnalytics();return}results.replaceChildren();sorting.hidden=view!=='products';for(const b of tabButtons)b.setAttribute('aria-pressed',String(b.dataset.analyticsView===view));const list=current();xlsx.disabled=pdf.disabled=!list.length;if(!list.length){results.append(E('p',t('Filtreye uygun kesin sipariş yok.','No confirmed orders match the filters.'),'bk-ops-note'));return}
   for(const currency of [...new Set(list.map(r=>r.currency))].sort()){
    const subset=list.filter(r=>r.currency===currency),g=summarizeAnalytics(subset),card=E('section',undefined,'card bk-price-chart-card');card.append(E('h3',currency+' · '+t('Sipariş özeti','Order summary')));
    const metrics=E('div',undefined,'bk-price-summary');const add=(l,v,sub)=>{const box=E('div',undefined,'bk-price-metric');box.append(E('small',l),E('strong',v),E('span',sub,'bk-price-muted'));metrics.append(box)};
    add(t('Satış','Sales'),money(g.sale),g.saleN+'/'+g.count+' '+t('sipariş','orders'));add(t('Toplam maliyet','Total cost'),money(g.cost),g.costN+'/'+g.count+' '+t('sipariş','orders'));add(t('Hesaplanan kâr','Calculated profit'),money(g.profit),g.profitN+'/'+g.count+' '+t('sipariş','orders'));add(t('Marj / hacim','Margin / volume'),g.margin===null?'—':money(g.margin)+'%',money(g.qty/1000)+' '+t('ton','tons'));card.append(metrics);
    const months=groupedAnalytics(subset,'month').filter(g=>g.label!=='—'),max=Math.max(1,...months.flatMap(x=>[x.sale,x.cost,x.profit].filter(validNum).map(Math.abs))),chart=E('div',undefined,'bk-analytics-months');
    card.append(E('h4',t('Aylık satış, maliyet ve kâr','Monthly sales, cost and profit')));const legend=E('div',undefined,'bk-price-legend');legend.append(E('span','● '+t('Satış','Sales'),'sale'),E('span','● '+t('Maliyet','Cost'),'cost'),E('span','● '+t('Kâr','Profit'),'profit'));if(!window.BKCharts)card.append(legend);
    for(const m of months){const row=E('div',undefined,'bk-analytics-month'),labels=E('div',undefined,'bk-analytics-month-label');labels.append(E('b',m.label),E('small',m.count+' '+t('sipariş','orders'),'bk-price-muted'));const bars=E('div',undefined,'bk-analytics-bars');for(const [field,label,cls,count] of [['sale',t('Satış','Sales'),'sale',m.saleN],['cost',t('Maliyet','Cost'),'cost',m.costN],['profit',t('Kâr','Profit'),'profit',m.profitN]]){const v=m[field],line=E('div',undefined,'bk-analytics-bar-row'),track=E('div',undefined,'bk-analytics-track'),bar=E('div',undefined,'bk-analytics-bar '+(v<0?'negative':cls));if(v!==null){bar.style.width=(Math.abs(v)/max*100)+'%';track.append(bar)}line.append(E('small',label),track,E('b',money(v)+(count<m.count?' *':''),v!==null&&v<0?'down':''));line.title=label+': '+money(v)+' '+currency+' · '+count+'/'+m.count+' '+t('sipariş','orders');bars.append(line)}row.append(labels,bars);chart.append(row)}if(window.BKCharts){const plot=E('div'),cfg={title:t('Aylık satış, maliyet ve kâr','Monthly sales, cost and profit'),unit:currency,labels:months.map(m=>m.label),months:true,series:[{name:t('Satış','Sales'),color:'#5470c6',values:months.map(m=>m.sale),partial:months.map(m=>m.saleN<m.count)},{name:t('Maliyet','Cost'),color:'#e68b46',values:months.map(m=>m.cost),partial:months.map(m=>m.costN<m.count)},{name:t('Kâr','Profit'),color:'#16a085',values:months.map(m=>m.profit),partial:months.map(m=>m.profitN<m.count)}]};plot.innerHTML=window.BKCharts.render(cfg);card.append(plot)}else card.append(chart);card.append(E('small',t('* Eksik kayıtlar var. Kâr yalnız maliyeti ve satışı bilinen siparişlerden hesaplanır.','* Incomplete records. Profit covers orders with both sales and cost.'),'bk-price-muted'));
    const best=months.filter(m=>m.profit!==null&&m.profitN===m.count).sort((a,b)=>b.profit-a.profit)[0];if(best)card.append(E('p',t('Tam maliyet kayıtlarına göre en yüksek sipariş kârı: ','Highest order profit among complete-cost months: ')+best.label+' · '+money(best.profit)+' '+currency,'bk-price-best'));else card.append(E('p',t('Tam maliyet ve satış kaydı olan ay bulunamadı; en kârlı ay belirlenemiyor.','No month has complete sales and costs; the most profitable month cannot be determined.'),'bk-price-muted'));
    const expenses=E('div',undefined,'bk-price-summary');for(const [l,v] of [[t('Ürün maliyeti','Product cost'),g.productCost],[t('Navlun gideri','Freight cost'),g.freight],[t('Sigorta','Insurance'),g.insurance],[t('Diğer gider','Other expenses'),g.other]]){const box=E('div',undefined,'bk-price-metric');box.append(E('small',l),E('strong',money(v)));expenses.append(box)}card.append(E('h4',t('Bilinen giderler','Known expenses')),expenses);if(view==='summary')results.append(card);
    const heads=[t('Grup','Group'),t('Sipariş','Orders'),t('Net kg','Net kg'),t('Satış','Sales'),t('Maliyet','Cost'),t('Kâr','Profit'),t('Kâr bilinen','Profit known')],map=g=>[g.label,g.count,g.qty,g.sale,g.cost,g.profit,g.profitN+'/'+g.count];
    if(view==='summary')results.append(tableFor(currency+' · '+t('Yıllara göre performans','Annual performance'),heads,groupedAnalytics(subset,'year').map(map)));if(view==='markets')results.append(tableFor(currency+' · '+t('Ülkelere göre performans','Country performance'),heads,groupedAnalytics(subset,'country').sort((a,b)=>(b.sale??-Infinity)-(a.sale??-Infinity)).map(map)),tableFor(currency+' · '+t('Müşterilere göre performans','Customer performance'),heads,groupedAnalytics(subset,'customer').sort((a,b)=>(b.sale??-Infinity)-(a.sale??-Infinity)).map(map)));
    if(view==='products'){
     const ranked=rankedProducts(subset).sort((a,b)=>(b[sortProduct.value]??-Infinity)-(a[sortProduct.value]??-Infinity)||b.qty-a.qty),panel=E('section',undefined,'card bk-price-chart-card'),barHead=E('div',undefined,'bk-price-list-title');barHead.append(E('h3',currency+' · '+t('Ürün performansı','Product performance')));panel.append(barHead);
     const metric=sortProduct.value,max=Math.max(1,...ranked.slice(0,10).map(r=>Math.abs(r[metric]??0))),list=E('div',undefined,'bk-product-rank');
     for(const r of ranked.slice(0,10)){const row=E('div',undefined,'bk-product-rank-row'),link=B(r.name,()=>{if(!allowedNow()||!window.BKFlow)return;const seed={kind:'analytics',product:r.product,country:land.value,year:year.value};closeAnalytics();window.BKFlow.show('prices',seed)});link.className='bk-price-order-link';const track=E('div',undefined,'bk-analytics-track'),bar=E('div',undefined,'bk-analytics-bar '+((r[metric]??0)<0?'negative':'sale'));if(r[metric]!==null){bar.style.width=(Math.abs(r[metric])/max*100)+'%';track.append(bar)}const value=E('b',money(r[metric]));row.title=r.name+' · '+r.count+' '+t('sipariş','orders')+' · '+money(r.qty)+' kg';row.append(link,track,value);list.append(row)}panel.append(list,E('small',t('İlk 10 ürün gösterilir. Ürün adına tıklayarak fiyat geçmişine geçebilirsiniz.','Top ten products. Select a product name to open price history.'),'bk-price-muted'));results.append(panel,tableFor(currency+' · '+t('Tüm ürünler','All products'),[t('Ürün','Product'),t('Sipariş','Orders'),'kg',t('Ürün satışı','Line sales'),t('Ürün maliyeti','Line cost'),t('Brüt fark','Gross difference'),t('Kâr bilinen satır','Profit-known lines')],ranked.map(r=>[r.name,r.count,r.qty,r.sale,r.cost,r.profit,r.known+'/'+r.lines])))
    }
    if(view==='orders'){const reportCard=tableFor(currency+' · '+t('Kesin sipariş ayrıntısı','Confirmed order details'),[t('Referans','Reference'),t('Tarih','Date'),t('Müşteri','Customer'),t('Satış','Sales'),t('Maliyet','Cost'),t('Kâr','Profit'),t('Maliyet durumu','Cost status')],subset.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(r=>[r.ref||r.id,r.date,r.customer,r.sale,r.cost,r.profit,r.cost===null?t('Eksik','Missing'):t('Tam','Complete')]));results.append(reportCard)}
   }
  }
  for(const x of [land,year,month,curr,customer,sortProduct])x.onchange=draw;d.addEventListener('cancel',e=>{e.preventDefault();closeAnalytics()});d.addEventListener('close',()=>{if(analyticsDialog===d)closeAnalytics()});draw();if(d.isConnected)d.showModal()
 }
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-bk-analytics]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();openAnalytics({country:b.dataset.country||'',customer:b.dataset.customer||''})},true);


 // Observations, not accounting: do not infer currency, price basis, origin or equipment.
 function freightTrendModel(records,kind){
  const quote=kind==='quotes',clean=v=>String(v??'').trim(),day=v=>{const d=isoDay(v);return d&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d?d:''},num=v=>typeof v==='number'||typeof v==='string'&&clean(v)!==''?n(v):null;
  const monthly=new Map(),countries=new Map(),ports=new Map(),groups=new Map(),review=[],seen=new Set();
  let included=0,dated=0,undated=0,planned=0,eligible=0,priced=0;
  const add=(m,k,label)=>{if(!m.has(k))m.set(k,{label,count:0});m.get(k).count++};
  for(const o of records){
   if(!o||o.deletedAt||o.documentDeletedAt||o.__example||!o.id||seen.has(o.id))continue;seen.add(o.id);included++;
   const land=clean(o.country),port=clean(o.port),date=day(quote?o.date:o.loading),isKnown=quote||loaded(o),month=date.slice(0,7);
   const amount=num(o.price),currency=clean(o.currency).toUpperCase(),basis=clean(quote?o.priceBasis:o.freightBasis),origin=clean(quote?o.origin:o.loadingPort);
   const q=quote?quoteParts(o):{type:clean(o.containerType),count:num(o.containerCount)},equipment=clean(q.type).replace(/\s+/g,' ').toUpperCase(),count=q.count;
   if(amount!==null&&amount>0)priced++;
   if(!isKnown)planned++;else if(!date)undated++;else{
    dated++;add(monthly,month,month);add(countries,geoKey(land),land||t('Ülke belirsiz','Unknown country'));add(ports,JSON.stringify([geoKey(land),key(port)]),[land||t('Ülke belirsiz','Unknown country'),port||t('Liman belirsiz','Unknown port')].join(' / '));
   }
   const reasons=[];
   if(!isKnown)reasons.push(t('Yükleme teyidi yok','Loading not confirmed'));
   if(!date)reasons.push(t('Tarih yok','No date'));
   if(amount===null||amount<=0)reasons.push(t('Pozitif fiyat yok','No positive price'));
   if(!/^[A-Z]{3}$/.test(currency))reasons.push(t('Döviz teyitsiz','Currency unverified'));
   if(!['total','unit'].includes(basis))reasons.push(t('Toplam/birim kapsamı teyitsiz','Total/unit basis unverified'));
   if(!land||!port||!origin)reasons.push(t('Güzergâh eksik','Route incomplete'));
   if(!equipment||!Number.isSafeInteger(count)||count<=0)reasons.push(t('Konteyner tipi/adedi eksik','Equipment/count missing'));
   if(reasons.length){
    review.push([[o.company,o.no||o.id].filter(Boolean).join(' / '),land,port,date,amount,currency||'—',basis||'—',equipment,count,origin,reasons.join(' · ')]);continue;
   }
   const rate=basis==='total'?amount/count:amount;
   if(!Number.isFinite(rate)||rate<=0){review.push([[o.company,o.no||o.id].filter(Boolean).join(' / '),land,port,date,amount,currency,basis,equipment,count,origin,t('Geçersiz birim fiyat','Invalid unit rate')]);continue}
   eligible++;
   const id=JSON.stringify([geoKey(land),key(port),key(origin),equipment,count,currency]);
   if(!groups.has(id))groups.set(id,{label:[land,origin+' → '+port,equipment+' × '+count,currency+'/'+t('konteyner','container')].join(' · '),currency,months:new Map()});
   const g=groups.get(id);if(!g.months.has(month))g.months.set(month,[]);g.months.get(month).push(rate);
  }
  const monthKeys=[...monthly.keys()].sort(),months=window.BKCharts?.months(monthKeys[0],monthKeys.at(-1),monthKeys)||monthKeys;
  const ranked=m=>[...m.values()].sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label,'tr'));
  const groupRows=[...groups.values()].sort((a,b)=>a.label.localeCompare(b.label,'tr')).map(g=>{let prior=null,priorMonth='';return {...g,points:months.map(month=>{const rates=g.months.get(month)||[],avg=rates.length?rnd(rates.reduce((z,x)=>z+x,0)/rates.length):null;
    // Month-over-month only; no bridging gaps or implicit zero.
    const change=avg!==null&&prior!==null&&prior>0?rnd((avg/prior-1)*100):null;
    const point={month,avg,n:rates.length,min:rates.length?rnd(Math.min(...rates)):null,max:rates.length?rnd(Math.max(...rates)):null,change,priorMonth:change===null?'':priorMonth};prior=avg;priorMonth=month;return point})}});
  return {kind,included,dated,undated,planned,priced,eligible,months,monthCounts:months.map(m=>monthly.get(m)?.count||0),countries:ranked(countries),ports:ranked(ports),groups:groupRows,review};
 }
 const freightTrendNote=m=>t('Grafikte '+m.dated+' tarihli '+(m.kind==='quotes'?'teklif':'yükleme teyitli sevkiyat')+' var. '+m.priced+' kayıt pozitif fiyatlı; '+m.eligible+' kayıt karşılaştırılabilir. '+m.undated+' tarih eksik; '+m.planned+' yükleme teyitsiz. Fiyat, aynı çıkış/varış limanı, ülke, ekipman, adet ve dövizde konteyner başına aritmetik ortalamadır. Açık kapsamı olmayan kayıtlar fiyat grafiğine alınmaz; tablo ham değeri gösterir. Gerçekleşmiş fatura/maliyet değildir. Aylar, teyitli yükleme tarihi veya teklif tarihi esaslıdır; mevcut rapor kapsamı korunur. Boş ay fiyatı bilinmiyor, sıfır değildir.','Chart: '+m.dated+' dated '+(m.kind==='quotes'?'quotes':'load-confirmed shipments')+'. '+m.priced+' records have a positive price; '+m.eligible+' are comparable. '+m.undated+' missing dates; '+m.planned+' loading unconfirmed. Price is the mean per container for identical origin/destination, country, equipment, count and currency. Unverified price basis is excluded; review shows raw values. Not invoiced/realized cost. Months use confirmed loading or quote date within the existing report scope. A missing month is unknown, not zero.');
 function freightTrendSections(m){
  const tr=t,measure=m.kind==='quotes'?tr('Teklif adedi','Quote count'):tr('Yükleme teyitli kayıt','Load-confirmed records');
  return [
   section(tr('Navlun grafiği · Veri kapsamı','Freight chart · Coverage'),[tr('Gösterge','Indicator'),tr('Kayıt','Records')],[[tr('Seçilen kayıt','Selected records'),m.included],[tr('Tarihli teyitli kayıt','Dated confirmed records'),m.dated],[tr('Tarih eksik','Missing date'),m.undated],[tr('Yükleme teyitsiz','Loading unconfirmed'),m.planned],[tr('Pozitif ham fiyat','Positive raw price'),m.priced],[tr('Karşılaştırılabilir fiyat','Comparable price'),m.eligible]]),
   section(tr('Navlun trendi · Aylık adet','Freight trend · Monthly count'),[tr('Ay','Month'),measure],m.months.map((x,i)=>[x,m.monthCounts[i]])),
   section(tr('Navlun trendi · Ülke','Freight trend · Country'),[tr('Ülke','Country'),measure],m.countries.map(x=>[x.label,x.count])),
   section(tr('Navlun trendi · Liman','Freight trend · Port'),[tr('Ülke / Liman','Country / Port'),measure],m.ports.map(x=>[x.label,x.count])),
   section(tr('Karşılaştırılabilir navlun · Aylık fiyat','Comparable freight · Monthly price'),[tr('Güzergâh / ekipman / adet / döviz','Route / equipment / count / currency'),tr('Ay','Month'),tr('Ortalama / konteyner','Mean / container'),tr('Min / konteyner','Min / container'),tr('Maks / konteyner','Max / container'),tr('Örnek','Observations'),tr('Önceki aya göre (%)','Month-on-month (%)')],m.groups.flatMap(g=>g.points.map(p=>[g.label,p.month,p.avg,p.min,p.max,p.n,p.change]))),
   section(tr('Fiyat karşılaştırması için teyit gereken kayıtlar','Records needing verification before price comparison'),[tr('Firma / Kayıt','Company / Record'),tr('Ülke','Country'),tr('Liman','Port'),tr('Tarih','Date'),tr('Ham fiyat','Raw price'),tr('Döviz','Currency'),tr('Fiyat kapsamı','Price basis'),tr('Konteyner','Equipment'),tr('Adet','Count'),tr('Çıkış limanı','Origin port'),tr('Eksik teyit','Missing verification')],m.review)
  ].filter(x=>x.rows.length);
 }
 function freightTrendHTML(m,print=false){
  const tr=t,chart=(title,labels,series,unit,months=false,details=[],mode='bar')=>'<section class="'+(print?'sales-print-chart':'card bk-price-chart-card')+'" style="margin:10px 0;padding:8px"><h3>'+esc(title)+'</h3>'+(window.BKCharts?.render({title,labels,series,unit,months,pointDetails:details,static:print,smooth:false,compact:true,mode})||'')+'</section>';
  const countName=m.kind==='quotes'?tr('Teklif','Quotes'):tr('Yükleme','Shipments');
  let html='<p class="table-note">'+esc(freightTrendNote(m))+'</p>';
  if(m.months.length)html+=chart(tr('Aylık adet','Monthly count'),m.months,[{name:countName,values:m.monthCounts}],countName,true);
  for(const [title,values] of [[tr('Ülke bazında adet','Count by country'),m.countries],[tr('Liman bazında adet','Count by port'),m.ports]]){
   if(values.length)html+=chart(title,values.map(g=>g.label),[{name:countName,values:values.map(g=>g.count)}],countName);
  }
  if(!m.groups.length)html+='<p class="callout bk-warn">'+esc(tr('Karşılaştırılabilir navlun fiyatı bulunmuyor. Mevcut ham fiyatlar ve teyit eksikleri raporda listelenir.','No comparable freight rates. The report lists raw prices and missing verification.'))+'</p>';
  for(const g of m.groups)html+=chart(g.label,m.months,[{name:tr('Ortalama','Mean'),values:g.points.map(p=>p.avg)}],g.currency+'/'+tr('konteyner','container'),true,g.points.map(p=>p.n+' '+tr('kayıt','records')+(p.change===null?'':' · '+tr('Önceki aya göre','Month-on-month')+' '+p.change+'%')),'line');
  return html;
 }
 function build(k,filter=null){
  if(!allowed(k))throw Error(t('Bu rapor için yetkiniz yok.','You do not have access to this report.'));
  const s=state, sections=[],notes=[],orders=sort((s.orders||[]).filter(o=>!filter||filter(o,'orders')),'company'), quotes=[...(s.quotes||[]).filter(o=>!filter||filter(o,'quotes'))].sort((a,b)=>str(a.country).localeCompare(str(b.country),'tr')||str(a.port).localeCompare(str(b.port),'tr')||str(a.date).localeCompare(str(b.date))), contacts=sort(s.contacts||[],'company'),labels=sort(s.labels||[],'color'), customers=canSales()?sort(s.customers||[],'company'):[],documents=canSales()?(s.documents||[]).filter(d=>!d.__example):[],completed=documents.filter(confirmed);
  const tr=t, ref=o=>[o.company,o.no].filter(Boolean).join(' / '), qref=(q,i)=>[i+1,q.port,q.company,q.date].filter(v=>v!==''&&v!=null).join(' / ');
  if(k==='home'){
   const home=homeSummary(orders,labels);
   sections.push(summary([[tr('Lojistik kaydı','Logistics records'),orders.length],[tr('Yüklemesi teyitli kayıt','Load-confirmed records'),orders.filter(loaded).length],[tr('Tahmini yolda','Estimated in transit'),home.transit],[tr('7 gün içinde ETA','ETA within 7 days'),home.arriving],[tr('Navlun teklifi','Freight quotes'),quotes.length],[tr('Liman','Ports'),s.ports.length],[tr('Forwarder iletişim kaydı','Forwarder contacts'),contacts.length],[tr('Etiket renk kaydı','Label colour records'),labels.length],[tr('Stok uyarısı','Stock alerts'),home.alerts],...(canSales()?[[tr('Müşteriler','Customers'),customers.length],[tr('Kesin siparişler','Confirmed orders'),completed.length],[tr('Proformalar','Quotations'),documents.filter(x=>x.purpose==='proforma').length]]:[])]));
   if(canSales()){sections.push(financeSection(completed));notes.push(financialNote())}
  }
  if(k==='orders'){
   sections.push(summary([[tr('Lojistik kaydı','Logistics records'),orders.length],[tr('Yüklemesi teyitli','Load confirmed'),orders.filter(loaded).length],[tr('Evrakları hazır','Documents ready'),orders.filter(o=>docs(o)==='Hazır').length],[tr('ETA bilgisi mevcut','ETA recorded'),orders.filter(o=>!!o.eta).length]]));
   sections.push(section(tr('Sipariş ve taşıma bilgileri','Orders and transport'),[tr('Firma / Sipariş no','Company / Order no'),tr('Ülke','Country'),tr('Liman','Port'),'Forwarder',tr('Hat','Line'),tr('Navlun (USD)','Freight (USD)'),tr('Konteyner tipi','Container type'),tr('Adet','Qty')],orders.map(o=>[ref(o),o.country,o.port,o.forwarder,o.line,n(o.price)??o.price,o.containerType,o.containerCount])));
   sections.push(section(tr('Yükleme ve seyir takvimi','Loading and transit schedule'),[tr('Firma / Sipariş no','Company / Order no'),tr('Yükleme','Loading'),'ETD','ETA','Cut-off','TT (days)',tr('Booking no','Booking no'),tr('ETA kalan gün','Days to ETA')],orders.map(o=>[ref(o),o.loading,o.etd,o.eta,o.cutoff,n(o.transitDays)??diff(o.eta,o.etd),o.booking,diff(o.eta,localDate())])));
   sections.push(section(tr('Evrak ve üretim takibi','Documents and production'),[tr('Firma / Sipariş no','Company / Order no'),'SS','BL',tr('Menşe','Origin'),'DHL',tr('COA / Etiket','COA / Labels'),tr('Üretim','Production'),tr('Yükleme durumu','Loading status')],orders.map(o=>[ref(o),o.ss,o.bl,o.origin,o.dhl,o.coa,o.production,o.loadingStatus])));
   sections.push(section(tr('Takip bağlantıları ve tahmini durum','Tracking and estimated status'),[tr('Firma / Sipariş no','Company / Order no'),tr('Takip bağlantısı','Tracking link'),tr('Açıklama','Description'),tr('Tahmini durum','Estimated status'),tr('Bağlı navlun teklifi','Linked freight quote')],orders.map(o=>[ref(o),o.tracking,o.trackingLabel,stage(o),o.quoteId])));
   notes.push(tr('ETA ve tahmini durum teslimat teyidi değildir. Yüklemesi teyitli sayısına yalnızca yükleme yapıldı işaretli kayıtlar alınmıştır.','ETA and estimated status are not delivery confirmation. Load-confirmed count uses only records marked loaded.'));
  }
  if(k==='quotes'){
   sections.push(summary([[tr('Toplam teklif','Total quotes'),quotes.length],[tr('Liman','Ports'),filter?new Set(quotes.map(q=>str(q.port)).filter(Boolean)).size:s.ports.length],[tr('Forwarder firma','Forwarder companies'),new Set(quotes.map(x=>key(x.company)).filter(Boolean)).size],[tr('Adedi belirtilmeyen teklif','Quotes without quantity'),quotes.filter(q=>quoteParts(q).count===null).length]]));
   sections.push(section(tr('Tüm limanlar · Navlun fiyatları','All ports · Freight prices'),['#',tr('Ülke / Liman','Country / Port'),'Forwarder',tr('Konteyner tipi','Container type'),tr('Adet','Qty'),tr('Hat','Line'),tr('Teklif (USD)','Quote (USD)'),tr('Tarih','Date')],quotes.map((q,i)=>[i+1,[q.country,q.port].filter(Boolean).join(' / '),q.company,quoteParts(q).type,quoteParts(q).count,q.line,n(q.price)??q.price,q.date])));
   sections.push(section(tr('Tüm limanlar · Transit ve serbest süre','All ports · Transit and free time'),['#',tr('Liman','Port'),'Forwarder',tr('Transit (TT)','Transit (TT)'),tr('Free time (FT)','Free time (FT)'),tr('Ardiyesiz / RDS','Free until / RDS'),'Cut-off'],quotes.map((q,i)=>[i+1,q.port,q.company,q.tt,q.ft,q.freeUntil,q.cutoff])));
   notes.push(tr('Fiyatlar kaydedildiği biçimde gösterilir. Konteyner başına mı, toplam mı olduğu doğrulanmamış tekliflerden otomatik maliyet toplamı üretilmez.','Prices are shown as recorded. Quotes with unverified per-container or total pricing are not automatically summed.'));
  }
  if(k==='contacts'||k==='quotes'){
   sections.push(section(tr('Forwarder iletişim rehberi','Forwarder contact directory'),[tr('Firma','Company'),tr('İlgili kişi','Contact'),tr('E-posta adresleri','Email addresses')],contacts.map(c=>[c.company,c.name,contactEmails(c.email).join('\n')])));
  }
  if(k==='labels'){
   sections.push(summary([[tr('Renk kaydı','Colour records'),labels.length],[tr('Stok uyarısı','Stock alerts'),labels.filter(o=>stock(o).status!=='YETERLİ').length],[tr('Bekleyen paket','Pending packages'),labels.reduce((a,o)=>a+(n(o.pending)??0),0)],[tr('Rezervasyon verisi','Reservation data'),s.labelReservationsReady?tr('Yüklü','Loaded'):tr('Doğrulanamadı','Unverified')]]));
   sections.push(section(tr('Renk bazında stok · Adet','Stock by colour · Labels'),[tr('Renk','Colour'),tr('Muhasebe','Accounting'),tr('Laboratuvar','Laboratory'),tr('Fiziksel stok','Physical stock'),tr('Ayrılan','Reserved'),tr('Kullanılabilir','Available'),tr('Minimum','Minimum'),tr('Durum','Status')],labels.map(o=>{const a=stock(o);return[o.color,a.lower,a.upper,a.total,a.reserved,a.free,a.target,a.status]})));
   sections.push(section(tr('Paket ve sipariş ayrıntıları','Packages and orders'),[tr('Renk','Colour'),tr('Paket içi','Labels / pack'),tr('Alt kat tam / açık','Lower full / open'),tr('Üst kat tam / açık','Upper full / open'),tr('Bekleyen paket','Pending packs'),tr('Alınacak paket','Required packs'),tr('Son sayım','Last count')],labels.map(o=>[o.color,o.pack,txt(o.lowerFull)+' / '+txt(o.lowerOpen),txt(o.upperFull)+' / '+txt(o.upperOpen),o.pending,stock(o).need,o.countDate])));
   sections.push(section(tr('Etiket tedarik ve rezervasyon ayrıntıları','Label supply and reservations'),[tr('Renk','Colour'),tr('Otomatik / manuel ayrılan','Automatic / manual reserved'),tr('Sipariş tarihi','Order date'),tr('Beklenen teslim','Expected receipt'),tr('Teslim paket','Received packs'),tr('Teslim tarihi','Receipt date'),tr('Not','Note')],labels.map(o=>{const a=stock(o);return[o.color,txt(a.auto)+' / '+txt(a.manual),o.orderDate,o.expectedDate,o.receivedPackages,o.receivedDate,o.orderNote]})));
   if(!s.labelReservationsReady)notes.push(tr('Kullanılabilir stok doğrulanmamıştır; bu değerler kesin kabul edilmemelidir.','Available stock is unverified and must not be treated as confirmed.'));
  }
  if(k==='crm'){
   const orderGroups=new Map(),docGroups=new Map();let unmatchedOrders=0,unmatchedDocs=0;
   for(const o of orders){const id=matchCustomer(o,customers);if(!id){unmatchedOrders++;continue}const a=orderGroups.get(id)||[];a.push(o);orderGroups.set(id,a)}
   for(const d of completed){const id=matchCustomer(d,customers);if(!id){unmatchedDocs++;continue}const a=docGroups.get(id)||[];a.push(d);docGroups.set(id,a)}
   sections.push(summary([[tr('Müşteri','Customers'),customers.length],...(window.BK?.crmFeatureEnabled('opportunities')!==false?[[tr('Satış fırsatı','Opportunities'),s.opportunities.length]]:[]),...(window.BK?.crmFeatureEnabled('activities')!==false?[[tr('Görüşme','Activities'),s.crm_activities.length]]:[]),[tr('CRM ile eşleşmeyen lojistik kaydı','Unmatched logistics records'),unmatchedOrders],[tr('CRM ile eşleşmeyen kesin sipariş','Unmatched confirmed orders'),unmatchedDocs]]));
   sections.push(section(tr('Müşteri ve sevkiyat özeti','Customer and shipment summary'),[tr('Müşteri','Customer'),tr('Ülke','Country'),tr('Lojistik kayıt','Logistics records'),tr('Yükleme teyitli','Load confirmed'),tr('Kesin sipariş','Confirmed orders'),tr('Proforma','Quotations'),tr('Sonraki takip','Next follow-up')],customers.map(c=>[c.company,c.country,(orderGroups.get(c.id)||[]).length,(orderGroups.get(c.id)||[]).filter(loaded).length,(docGroups.get(c.id)||[]).length,documents.filter(d=>d.purpose==='proforma'&&matchCustomer(d,customers)===c.id).length,c.nextContact])));
   sections.push(financeSection(completed));
   sections.push(section(tr('Müşteri bazında satış ve kâr','Sales and profit by customer'),[tr('Müşteri','Customer'),tr('Para birimi','Currency'),tr('Sipariş','Orders'),tr('Bilinen satış','Known sales'),tr('Bilinen kâr','Known profit'),tr('Kâr hesaplanan','Profit known'),tr('Marj (%)','Margin (%)'),tr('Kalan alacak (bilinen)','Known receivables')],customers.flatMap(c=>{const a=financialRows(docGroups.get(c.id)||[]);return a.length?a.map(g=>[c.company,g.currency,g.orders,g.sales,g.profit,g.profitKnown,g.margin,g.outstanding]):[[c.company,'—',0,null,null,0,null,null]]})));
   sections.push(section(tr('Müşteri iletişim bilgileri','Customer contacts'),[tr('Müşteri','Customer'),tr('Ülke / Şehir','Country / City'),tr('Yetkili','Contact'),tr('E-posta','Email'),tr('Telefon / Mobil','Phone / Mobile'),tr('Durum','Status'),tr('Sorumlu','Owner')],customers.map(c=>[c.company,[c.country,c.city].filter(Boolean).join(' / '),c.person,c.email,[c.phone,c.mobile].filter(Boolean).join(' / '),c.status,c.owner])));
   if(window.BK?.crmFeatureEnabled('opportunities')!==false)sections.push(section(tr('Satış fırsatları','Sales opportunities'),[tr('Müşteri','Customer'),tr('Fırsat / Referans','Opportunity / Reference'),tr('Aşama','Stage'),tr('Tutar','Amount'),tr('Para birimi','Currency'),tr('Olasılık (%)','Probability (%)'),tr('Takip','Follow-up'),tr('Sorumlu','Owner')],s.opportunities.map(o=>[customers.find(c=>c.id===o.customerId)?.company,[o.title,o.reference].filter(Boolean).join(' / '),o.stage,n(o.amount),o.currency,o.probability,o.nextContact,o.owner])));
   if(window.BK?.crmFeatureEnabled('activities')!==false)sections.push(section(tr('Görüşme ve takip geçmişi','Activities and follow-up'),[tr('Tarih','Date'),tr('Müşteri','Customer'),tr('Kanal','Channel'),tr('Konu','Subject'),tr('Not','Notes'),tr('Takip','Follow-up')],s.crm_activities.map(o=>[o.date,customers.find(c=>c.id===o.customerId)?.company,o.channel,o.subject,o.notes,o.nextContact])));
   notes.push(financialNote(),tr('Müşteri eşleştirmesi kayıtlı müşteri kimliği veya ülke ile uyumlu tekil firma/kısa ad üzerinden yapılır. Eşleşmeyen kayıtlar tahmini müşteriye yazılmaz. Sevkiyat sayısı lojistik kayıt sayısından ayrı, açık yükleme teyidine göre gösterilir.','Customer matching uses customer ID or an unambiguous company/short name with compatible country. Unmatched records are not assigned by guess. Shipment confirmation is reported separately from logistics record counts.'));
  }
  if(k==='documents'){
   sections.push(summary([[tr('Kaydedilmiş proforma','Saved quotations'),documents.filter(d=>d.purpose==='proforma').length],[tr('Kesin sipariş','Confirmed orders'),completed.length],[tr('Arşiv','Archived'),documents.filter(d=>d.archivedAt).length]]));
   const rows=documents.map(d=>{let c={};try{c=window.BK.calcDoc(d)}catch{}return{d,c}});
   sections.push(section(tr('Sipariş / proforma listesi','Order / quotation list'),[tr('Referans','Reference'),tr('Müşteri','Customer'),tr('Ülke','Country'),tr('Aşama','Stage'),tr('Tarih','Date'),tr('Net kg','Net kg'),tr('Para birimi','Currency'),tr('Satış toplamı','Sales total')],rows.map(({d,c})=>[d.reference,d.company,d.country,d.archivedAt?tr('Arşiv','Archived'):d.purpose==='proforma'?tr('Proforma','Quotation'):tr('Kesin sipariş','Confirmed order'),d.invoiceDate||d.orderDate,c.net,d.currency,c.total])));
   sections.push(financeSection(completed));
   sections.push(section(tr('Kesin sipariş finansal ayrıntıları','Confirmed order financial details'),[tr('Referans','Reference'),tr('Müşteri','Customer'),tr('Para birimi','Currency'),tr('Satış','Sales'),tr('Maliyet','Cost'),tr('Kâr','Profit'),tr('Tahsilat','Received'),tr('Kalan','Outstanding')],rows.filter(x=>confirmed(x.d)).map(({d,c})=>[d.reference,d.company,d.currency,c.total,c.totalCost,c.profit,c.paid,c.outstanding])));
   sections.push(section(tr('Kaydedilmiş ürün satırları','Saved product lines'),[tr('Referans','Reference'),tr('Ürün','Product'),'HS Code',tr('Net kg','Net kg'),tr('Birim fiyat','Unit price'),tr('Para birimi','Currency'),tr('Çuval','Bag'),tr('Etiket','Label')],rows.flatMap(({d,c})=>(c.rows||[]).map(x=>[d.reference,x.name,x.hs,x.qty,x.price,d.currency,x.bag,x.labelColor]))));
   notes.push(financialNote(),tr('Rapor yalnızca sunucuya kaydedilmiş evrak dosyalarını içerir; kaydedilmemiş ekran değişiklikleri hariçtir.','Only saved document records are included; unsaved screen edits are excluded.'));
  }
  if(k==='products'){
   const products=sort(s.products,'name');
   sections.push(section(tr('Ürün kartları','Product cards'),[tr('Ürün kodu','Code'),tr('Ürün adı','Product'),'HS Code',tr('Kategori','Category'),tr('Ambalaj kg','Pack kg'),tr('Çuval','Bag'),tr('Etiket rengi','Label colour')],products.map(p=>{const a=window.BK.packagingFor(p,'');return[p.code||p.name,p.name,p.hs||'230990969013',p.category,p.pack,a.bag,a.labelColor]})));
   sections.push(section(tr('Katalog fiyatları','Catalogue pricing'),[tr('Ürün','Product'),tr('Para birimi','Currency'),tr('Maliyet/kg','Cost/kg'),tr('Satış/kg','Price/kg'),tr('Açıklama','Description')],products.map(p=>[p.name,p.currency,n(p.cost),n(p.price),p.description])));
   sections.push(section(tr('Ülkeye özel ambalaj kuralları','Country-specific packaging'),[tr('Ürün','Product'),tr('Ülke','Country'),tr('Çuval','Bag'),tr('Etiket rengi','Label colour')],products.flatMap(p=>(p.packagingRules||[]).map(r=>[p.name,r.country,r.bag,r.labelColor]))));
   notes.push(tr('Katalogda olmayan veya doğrulanmamış fiyatlar boş kalır.','Missing or unverified catalogue prices remain blank.'));
  }
  if(k==='audit'){
   sections.push(section(tr('Son 150 kayıt','Latest 150 records'),[tr('Tarih','Date'),tr('Bölüm','Module'),tr('Kayıt','Record'),tr('İşlem','Action'),tr('Kullanıcı','User')],auditRows.map(x=>[x.occurred_at,x.kind,x.record_id,x.action,x.actor])));
   notes.push(tr('Bu rapor işlem özeti içerir; ham eski/yeni değerler ve şifre kasası içeriği dahil edilmez.','This report includes event metadata only; raw before/after values and vault contents are excluded.'));
  }
  if(canSales()&&['home','crm','documents','products'].includes(k)){sections.push(...analyticsSections(analyticsRows(completed,s.products||[])));notes.push(analyticsNote())}
  return {kind:k,title:titleFor(k),sections,notes,date:localDate(),preparedBy:preparedBy()};
 }
 function validAsset(a){return a&&['image/png','image/jpeg'].includes(a.mime)&&typeof a.data==='string'&&a.data.length>20&&a.data.length<750000&&/^[A-Za-z0-9+/]+={0,2}$/.test(a.data)?a:null}
 function artwork(){
  const b=(state.doc_settings||[]).find(x=>x.id==='commercial-brand-v35'),a=(state.doc_settings||[]).find(x=>x.id==='document-assets');
  let logo=validAsset(a?.logo);if(!logo){const img=document.querySelector('.bk-brand-logo img'),m=img?.src?.match(/^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/);if(m)logo=validAsset({mime:m[1],data:m[2],width:img.naturalWidth||581,height:img.naturalHeight||227})}
  return {logo,gmp:b?.sellerKey==='birsen'&&b.gmpApproved?validAsset(b.gmp):null};
 }
 // Keep full rows, including the identifying columns, when splitting wide report tables.
 function portraitSections(sections){
  const result=[];
  for(const original of sections){
   if(!original.rows?.length)continue;
   const used=original.headers.map((_,i)=>i).filter(i=>i===0||original.rows.some(row=>row[i]!=null&&String(row[i]).trim()!==''&&row[i]!=='—'));
   const s={...original,headers:used.map(i=>original.headers[i]),rows:original.rows.map(row=>used.map(i=>row[i]))};
   if(s.headers.length<=6){result.push(s);continue}
   const first=String(s.headers[0]||''),second=String(s.headers[1]||'');
   const keys=/^(#|No\.?|Referans|Reference)$/i.test(first)||/para birimi|currency/i.test(second)?[0,1]:[0];
   const rest=Array.from({length:s.headers.length},(_,i)=>i).filter(i=>!keys.includes(i)),chunk=6-keys.length,parts=Math.ceil(rest.length/chunk);
   for(let i=0;i<parts;i++){const indices=[...keys,...rest.slice(i*chunk,(i+1)*chunk)];result.push({...s,title:s.title+' · '+t('Bölüm','Part')+' '+(i+1)+'/'+parts,headers:indices.map(j=>s.headers[j]),rows:s.rows.map(row=>indices.map(j=>row[j])),totals:[]})}
  }
  return result;
 }
 function asModels(r,art){
  return r.sections.filter(s=>s.rows?.length).map((s,i)=>({kind:'report',title:r.title,sheet:String(i+1)+' '+s.title.slice(0,27),number:'RPT-'+r.date,date:r.date,dateLabel:t('Tarih','Date'),seller:'BİRSEN KİMYA',sellerDetails:t('Dış Ticaret Merkezi · Dahili rapor','Foreign Trade Centre · Internal report'),logo:art.logo,rightLogo:art.gmp,stamp:null,meta:[[t('Kapsam','Scope'),r.scope||t('Tüm kayıtlar','All records')],...(r.preparedBy?[[t('Hazırlayan','Prepared by'),r.preparedBy]]:[])],sections:[s],notes:i===0?r.notes.map(x=>[t('Not','Note'),x]):[],signatureLabel:t('Dahili rapor · imzasız','Internal report · unsigned'),landscape:false,draft:false}));
 }
 function safeImage(a){return a?'data:'+a.mime+';base64,'+a.data:''}
 function printable(r,art){
  const cell=v=>typeof v==='number'?new Intl.NumberFormat(window.BKI18n?.locale?.()||'tr-TR',{maximumFractionDigits:3}).format(v):txt(v);
  const header='<div class="logos">'+(art.logo?'<img class="logo" src="'+esc(safeImage(art.logo))+'" alt="Birsen Kimya">':'<span>BİRSEN KİMYA</span>')+(art.gmp?'<img class="gmp" src="'+esc(safeImage(art.gmp))+'" alt="GMP+">':'<span></span>')+'</div>';
  const content=portraitSections(r.sections).map(s=>'<section><h2>'+esc(s.title)+' <small>'+s.rows.length+' '+esc(t('satır','rows'))+'</small></h2><table><thead><tr>'+s.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+(s.rows.length?s.rows.map(row=>'<tr>'+row.map(v=>'<td'+(typeof v==='number'?' class="numeric"':'')+'>'+esc(cell(v))+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+s.headers.length+'">'+esc(t('Kayıt yok','No records'))+'</td></tr>')+'</tbody></table></section>').join('');
  return '<!doctype html><html lang="'+(window.BKI18n?.lang()==='en'?'en':'tr')+'"><head><meta charset="utf-8"><title>'+esc(r.title+' - '+r.date)+'</title><style>@page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{margin:0;color:#182d3d;background:white;font:10px/1.4 Arial,sans-serif}main{width:100%;max-width:190mm;margin:0 auto;padding:0}.logos{height:14mm;display:flex;align-items:center;justify-content:space-between}.logo{width:40mm;height:12mm;object-fit:contain;object-position:left}.gmp{width:16mm;height:12mm;object-fit:contain;object-position:right}.heading{border-bottom:2px solid #d75a24;padding:1.5mm 0;margin:0 0 2mm}h1{font-size:20px;margin:0 0 2mm}h2{font-size:12px;margin:2mm 0 1mm;break-after:avoid}small{font-size:10px;color:#526777;font-weight:normal}table{width:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 1.5mm;break-inside:auto}thead{display:table-header-group}th,td{border:1px solid #d2dde4;padding:2.5px 4px;vertical-align:top;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere}th{background:#243f52;color:white;font-weight:700}th:first-child{width:23%}th:only-child{width:auto}tbody tr:nth-child(even){background:#f0f4f7}tr{break-inside:avoid}td.numeric{text-align:right;font-variant-numeric:tabular-nums}.note{background:#f5f7fa;border-left:3px solid #d75a24;padding:6px 9px;white-space:pre-wrap;overflow-wrap:anywhere}.sales-print-chart{margin:2mm 0 4mm;break-inside:avoid}.sales-print-chart svg{display:block;width:100%!important;min-width:0!important;height:auto;max-height:54mm}.sales-print-chart .bk-chart-grid{stroke:#e2e8ef;stroke-dasharray:3 4}.sales-print-chart .bk-chart-zero{stroke:#aab6c4}.sales-print-chart .bk-chart-axis{fill:#5c6e7f;font:11px Arial}.sales-print-chart .bk-chart-hit{display:none}.sales-print-chart .bk-chart-static-label{font:600 10px Arial;fill:#243f52}.foot{margin-top:2mm;display:flex;justify-content:flex-end;color:#526777;font-size:9px}.toolbar{position:sticky;top:0;padding:12px;background:#edf3f6;text-align:right;margin:0 0 10px}.toolbar button{padding:8px 15px;font:600 13px Arial;background:#bd471f;color:white;border:0;border-radius:6px;cursor:pointer}@media print{.toolbar{display:none}body,th,td{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><div class="toolbar"><button onclick="window.print()">'+esc(t('Yazdır / PDF olarak kaydet','Print / Save as PDF'))+'</button></div><main>'+header+'<div class="heading"><h1>'+esc(r.title)+'</h1><small>'+esc((r.scope||t('Tüm kayıtlar','All records'))+' · '+t('Dahili rapor','Internal report')+' · '+r.date+(r.preparedBy?' · '+t('Hazırlayan: ','Prepared by: ')+r.preparedBy:''))+'</small></div>'+(r.kind==='sales'&&r.salesChart?'<div class="sales-print-chart">'+r.salesChart+'</div>':'')+(r.freightChart||'')+r.notes.map(x=>'<p class="note">'+esc(x)+'</p>').join('')+content+'<div class="foot">'+esc(t('BİRSEN KİMYA · Dahili rapor · İmzasız','BİRSEN KİMYA · Internal report · Unsigned'))+'</div></main></body></html>';
 }
 function close(){closeAnalytics();const el=document.getElementById('bkReportDialog');if(el?.open)el.close();el?.remove()}
 function operationalReportContext(k,source,context){
  const available=source.filter(o=>!o.deletedAt&&!o.__example),selected=context?.kind==='record'&&k==='orders'?available.find(o=>o.id===context.recordId):null;
  if(context?.kind==='record'&&!selected)return null;
  const records=selected?[selected]:available,country=geoKey(selected?.country||(context?.kind==='country'?context.country:'')||'');
  if(country&&!records.some(o=>geoKey(o.country)===country))return null;
  return {records,selected,country};
 }
 function open(k,explicitContext=undefined){
  if(!allowed(k)||saveBusy||document.getElementById('bkReportDialog'))return;
  const el=document.createElement('dialog');el.id='bkReportDialog';el.className='bk-confirm-dialog';el.style.width='min(760px,calc(100vw - 28px))';el.setAttribute('aria-labelledby','bkReportTitle');
  el.innerHTML='<div class="bk-confirm-head"><span class="bk-confirm-icon">'+ico('file')+'</span><h2 id="bkReportTitle">'+esc(titleFor(k))+'</h2><button type="button" class="btn" data-close aria-label="'+esc(t('Kapat','Close'))+'">×</button></div><div class="bk-confirm-body"><p>'+esc(t('Raporun kapsamını ve dahil edilecek bölümleri seçin. Eksik bilgiler boş bırakılır; para birimleri ayrı hesaplanır. PDF A4 önizlemeden kaydedilebilir.','Select the scope and report sections. Missing values remain blank; currencies are separate. Save PDF from the A4 preview.'))+'</p><p style="margin-top:12px;color:var(--muted)">'+esc(t('Dahili yönetim raporuna kaşe/imza basılmaz. Şifre kasası içeriği raporlara dahil değildir.','Internal management reports are unsigned. Vault contents are not included.'))+'</p></div><div class="bk-confirm-foot"><button type="button" class="btn" data-close autofocus>'+esc(t('Vazgeç','Cancel'))+'</button><button type="button" class="btn" data-format="xlsx">'+esc(t('Excel indir','Download Excel'))+'</button><button type="button" class="btn primary" data-format="pdf">'+esc(t('PDF raporu','PDF report'))+'</button></div>';
  el.querySelectorAll('[data-close]').forEach(x=>x.onclick=close);el.addEventListener('cancel',e=>{e.preventDefault();close()});el.addEventListener('close',()=>el.remove(),{once:true});
  const uid=session.user?.id;
  const body=el.querySelector('.bk-confirm-body');body.style.maxHeight='65vh';body.style.overflowY='auto';
  const scoped=canSales()&&['crm','documents'].includes(k);
  if(scoped){
   const initial=salesSnapshot(),context=k==='crm'?(explicitContext===undefined?window.BK?.reportContext?.():explicitContext):null,f=initialReportScope(initial,context,state.customers||[]);
   if(explicitContext?.kind==='customer'&&!f.customer){toast(t('Seçili müşteri bulunamadı.','Selected customer was not found.'));return}
   const all=reportScopeRows(initial.m,state.customers||[]);
   if(explicitContext?.kind==='country'&&(!f.country||!all.some(r=>geoKey(r.country)===f.country))){toast(t('Seçili ülke bulunamadı.','Selected country was not found.'));return}
   const fields=document.createElement('div');fields.className='bk-crm-filters';body.prepend(fields);
   const choices=document.createElement('div');body.append(choices);
   const makeSelect=(key,label,options)=>'<label class="bk-crm-filter"><span>'+esc(label)+'</span><select data-report-scope="'+key+'">'+options.map(([v,l])=>'<option value="'+esc(v)+'"'+(f[key]===v?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
   const opts=(rows,get,label)=>[...new Map(rows.filter(get).map(r=>[get(r),label(r)])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'tr'));
   const any=t('Tümü','All');
   const repaint=()=>{
    const snap=salesSnapshot(f);
    fields.innerHTML=makeSelect('period',t('Dönem','Period'),[['all',t('Tüm zamanlar','All time')],...reportYears(initial.m),['custom',t('Tarih aralığı','Date range')]])+
     (f.period==='custom'?['from','to'].map((k,i)=>'<label class="bk-crm-filter"><span>'+esc(i?t('Bitiş','End'):t('Başlangıç','Start'))+'</span><input type="date" data-report-scope="'+k+'" value="'+esc(f[k]||'')+'"></label>').join(''):'')+
     makeSelect('country',t('Ülke','Country'),[['',any],...opts(all,r=>geoKey(r.country),r=>r.country)])+
     makeSelect('customer',t('Firma','Company'),[['',any],...reportCustomerOptions(all,f.country)])+makeSelect('currency',t('Döviz','Currency'),[['',any],...reportCurrencyOptions(initial.m,f)])+
     makeSelect('orderFrom',t('İlk sipariş','First order'),[['',t('Başlangıç','Beginning')],...snap.range.ordered.map(r=>[r.id,[r.date,r.orderNo?'#'+r.orderNo:'',r.ref||r.id,r.customer].filter(Boolean).join(' · ')])])+
     makeSelect('orderTo',t('Son sipariş','Last order'),[['',t('Son kayıt','Last record')],...snap.range.ordered.map(r=>[r.id,[r.date,r.orderNo?'#'+r.orderNo:'',r.ref||r.id,r.customer].filter(Boolean).join(' · ')])]);
   };
   if(!/^year:|^all$|^custom$/.test(f.period)){const [a,b]=salesPeriod(localDate(),f.period);f.period='custom';f.from=a;f.to=b}repaint();
   fields.addEventListener('change',e=>{const key=e.target.dataset.reportScope;if(!key)return;changeSalesScope(f,key,e.target.value,initial.m,state.customers||[]);repaint()});
   setupSalesReportChoices(choices,(format,options)=>{if(session?.user?.id===uid&&allowed(k))exportSalesSnapshot(salesSnapshot(f),format,choices,options)},el);
  }else{
   const r=build(k),choices=document.createElement('div');body.append(choices);
   const options=r.sections.map((x,i)=>[String(i),x.title,!!x.rows.length]).filter(x=>x[2]&&!(k==='quotes'&&explicitContext?.kind==='country'&&Number(x[0])===r.sections.length-1));
   let current=()=>r,trendSnapshot=null;
   if(['orders','quotes'].includes(k)){
    const context=operationalReportContext(k,state[k]||[],explicitContext);
    if(!context){toast(t('Seçili kayıt veya ülke bulunamadı.','Selected record or country was not found.'));return}
    const {records,selected,country}=context,f={country,port:'',from:'',to:'',orderFrom:'',orderTo:''};
    if(selected){const note=document.createElement('p');note.textContent=t('Yalnızca seçili lojistik kaydı: ','Selected logistics record only: ')+[selected.company,selected.no].filter(Boolean).join(' / ');body.prepend(note)}
    const dateOf=o=>k==='quotes'?isoDay(o.date):isoDay(o.orderDate)||isoDay(o.loading)||isoDay(o.etd)||isoDay(o.eta);
    const fields=document.createElement('div');fields.className='bk-crm-filters';body.prepend(fields);
    const countries=[...new Map(records.filter(o=>o.country).map(o=>[geoKey(o.country),o.country])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'tr'));
    const base=()=>records.filter(o=>(!f.country||geoKey(o.country)===f.country)&&(!f.port||key(o.port)===f.port)&&(!(f.from||f.to)||!!dateOf(o)&&(!f.from||dateOf(o)>=f.from)&&(!f.to||dateOf(o)<=f.to)));
    const range=()=>salesRange(base().map(o=>({...o,date:dateOf(o),ref:String(o.no||o.id),duplicate:false})),f);
    const select=(key,label,opts)=>'<label class="bk-crm-filter"><span>'+esc(label)+'</span><select data-report-scope="'+key+'">'+opts.map(([v,l])=>'<option value="'+esc(v)+'"'+(f[key]===v?' selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
    const trend=document.createElement('div');trend.setAttribute('aria-live','polite');body.insertBefore(trend,choices);const selectedRecords=()=>{const a=range();if((f.from&&f.to&&f.from>f.to)||!a.valid)return null;return base().filter(o=>!a.active||a.ids.has(o.id))};trendSnapshot=()=>{const a=selectedRecords();return a?freightTrendModel(a,k):null};const repaint=()=>{const o=range().ordered.map(r=>[r.id,[r.date,r.company,r.ref].filter(Boolean).join(' · ')]);const ports=[...new Map(records.filter(o=>(!f.country||geoKey(o.country)===f.country)&&o.port).map(o=>[key(o.port),o.port])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'tr'));fields.innerHTML=select('country',t('Ülke','Country'),[['',t('Tümü','All')],...countries])+select('port',t('Liman','Port'),[['',t('Tümü','All')],...ports])+['from','to'].map((k,i)=>'<label class="bk-crm-filter"><span>'+esc(i?t('Bitiş','End'):t('Başlangıç','Start'))+'</span><input type="date" data-report-scope="'+k+'" value="'+esc(f[k])+'"></label>').join('')+(k==='orders'?select('orderFrom',t('İlk sipariş','First order'),[['',t('Başlangıç','Beginning')],...o])+select('orderTo',t('Son sipariş','Last order'),[['',t('Son kayıt','Last record')],...o]):'');const model=trendSnapshot();trend.innerHTML=model?freightTrendHTML(model):'<p>'+esc(t('Tarih ve sipariş aralığını kontrol edin.','Check the date and order range.'))+'</p>'};
    repaint();fields.addEventListener('change',e=>{const key=e.target.dataset.reportScope;if(!key)return;f[key]=e.target.value;if(key==='country')f.port='';if(!['orderFrom','orderTo'].includes(key))f.orderFrom=f.orderTo='';repaint()});
    current=()=>{const a=range();if((f.from&&f.to&&f.from>f.to)||!a.valid)throw Error(t('Tarih ve sipariş aralığını kontrol edin.','Check the date and order range.'));const ids=new Set(base().filter(o=>!a.active||a.ids.has(o.id)).map(o=>o.id));return {...build(k,o=>ids.has(o.id)),scope:[...(selected?[t('Seçili kayıt','Selected record')+': '+[selected.company,selected.no].filter(Boolean).join(' / ')]:[]),countries.find(x=>x[0]===f.country)?.[1]||t('Tüm ülkeler','All countries'),records.find(o=>key(o.port)===f.port)?.port||t('Tüm limanlar','All ports'),f.from||'—',f.to||'—',...(a.active?[a.ordered.find(o=>o.id===f.orderFrom)?.ref||t('Başlangıç','Beginning'),a.ordered.find(o=>o.id===f.orderTo)?.ref||t('Son kayıt','Last record')]:[])].join(' · ')}};
   }
   if(trendSnapshot)options.push(['freight-trend',t('Navlun grafikleri ve teyit listesi','Freight charts and verification list'),true]);
   setupReportChoices(choices,options,format=>{const selected=selectedOptions(choices),report=current(),model=selected.has('freight-trend')&&trendSnapshot?trendSnapshot():null;deliverReport({...report,sections:[...report.sections.filter((x,i)=>selected.has(String(i))&&x.rows.length),...(model?freightTrendSections(model):[])],notes:[...report.notes,...(model?[freightTrendNote(model)]:[])],freightChart:model&&format==='pdf'?freightTrendHTML(model,true):''},format,uid,()=>allowed(k))},el);
  }
  document.body.appendChild(el);el.showModal();
 }

 function salesModel(data,calculate,match) {
 const clean=v=>String(v??'').trim(),key=v=>clean(v).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
 const geo=v=>({nigeria:'nijerya',poland:'polonya',iraq:'irak',ghana:'gana',guinea:'gine',egypt:'misir',turkey:'turkiye',bangladesh:'banglades',india:'hindistan',indonesia:'endonezya',netherlands:'hollanda',ethiopia:'etiyopya',lebanon:'lubnan',tanzania:'tanzanya',uganda:'uganda',sierraleone:'sierraleone'})[key(v)]||key(v);
 const number=v=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v))?Number(v):null;
 const nonneg=v=>{const n=number(v);return n!==null&&n>=0?n:null};
 const positive=v=>{const n=number(v);return n!==null&&n>0?n:null};
 const day=v=>{const x=clean(v);return /^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x?x:''};
 const test=v=>/^(?:deneme|denem|test|example|demo)(?:[-_\s]|$)/i.test(clean(v));
 const customers=(data.customers||[]).filter(c=>!c.deletedAt&&!c.__example),products=data.products||[];
 const byProduct=new Map(products.map(p=>[clean(p.id),p])),aliases=new Map();
 for(const p of products){for(const n of [p.name,p.code,...(Array.isArray(p.aliases)?p.aliases:[])]){const k=key(n);if(!k||!p.id)continue;const ids=aliases.get(k)||new Set();ids.add(clean(p.id));aliases.set(k,ids)}}
 const getCustomer=d=>{if(!d||d.deletedAt||d.__example)return null;if(clean(d.customerId))return customers.find(c=>c.id===d.customerId)||null;
  if(typeof match==='function'){try{const c=match(d,customers);if(c&&customers.includes(c))return c}catch{}}
  const name=key(d.company||d.customer),country=geo(d.country);if(!name||!country)return null;
  const hits=customers.filter(c=>geo(c.country)===country&&[c.company,c.name,c.shortName,...(Array.isArray(c.sourceAliases)?c.sourceAliases:[])].some(v=>key(v)===name));return hits.length===1?hits[0]:null};
 const company=d=>{const c=getCustomer(d);return {customer:clean(c?.company||c?.name||c?.shortName||d.company||d.customer),customerId:clean(c?.id),country:clean(c?.country||d.country),reportExcluded:c?.salesReportInformational===true}};
 const identity=x=>x.customerId?'id:'+x.customerId:'name:'+key(x.customer)+'|'+geo(x.country);
 const refs=x=>{const k=key(clean(x.ref).replace(/-(?:CI|PI|PL|C|P)$/i,''));return k&&x.customer&&x.country?identity(x)+'|'+k:''};
 const rows=[],seen=new Set();
 for(const d of data.documents||[]){
  if(!d||d.deletedAt||d.__example||d.purpose==='proforma'||!(d.purpose==='order'||d.archivedAt)||test(d.reference)||!d.id||seen.has(d.id))continue;seen.add(d.id);
  if(/^(iptal|iptal edildi|cancelled|canceled|void)$/i.test(clean(d.status)))continue;
  const source=d.commercialPriceSource?.type==='Proforma Invoice 100%'&&Array.isArray(d.commercialPriceSource.items)?d.commercialPriceSource:null;
  const who=company({...d,company:d.company||source?.company,country:d.country||source?.country});
  const blocked=!source&&(!!d.commercialPriceReview||geo(who.country)==='nijerya'&&key(who.customer)==='bsfnutritionslimited');
  const currency=clean(source?.currency||d.currency).toUpperCase(),validCurrency=/^[A-Z]{3}$/.test(currency);
  let calc={};try{calc=calculate(d)||{}}catch{}
  const items=(source?.items||d.items||[]).filter(x=>x&&[x.name,x.qty,x.price].some(v=>clean(v)!==''));
  const lines=items.map(x=>{const ids=aliases.get(key(x.name)),id=clean(x.productId)||(ids?.size===1?[...ids][0]:'');const p=byProduct.get(id),identity=salesProductIdentity(id,clean(p?.name||x.name)),qty=positive(x.qty),price=blocked||!validCurrency?null:nonneg(x.price);return {product:identity.id?'id:'+identity.id:key(x.name)?'name:'+key(x.name):'',name:identity.name,qty,price,amount:qty!==null&&price!==null?qty*price:null}});
  const row={id:clean(d.id),ref:clean(d.reference||source?.reference),orderNo:clean(d.archiveOrderNo||source?.orderNo),date:day(source?.date)||day(d.orderDate)||day(d.invoiceDate),...who,currency:validCurrency?currency:'',source:source?'PI100':'ORDER',sourceId:clean(source?.driveId),logisticsId:clean(d.sourceOrderId),status:clean(d.status),archived:!!d.archivedAt||clean(d.status)==='Tamamlandı',sourceNote:clean(source?.note),sale:blocked||!validCurrency?null:source?nonneg(source.total):nonneg(calc.total),qty:positive(source?.netKg)??(lines.some(x=>x.qty!==null)?lines.reduce((a,x)=>a+(x.qty??0),0):null),lines,issues:[],blocked,duplicate:false};
  if(!row.date)row.issues.push('date');if(!row.customer)row.issues.push('customer');else if(!row.customerId)row.issues.push('customerLink');if(!row.country)row.issues.push('country');if(!row.ref&&!row.orderNo)row.issues.push('reference');
  if(!validCurrency)row.issues.push('currency');if(blocked)row.issues.push('review');if(row.sale===null)row.issues.push('amount');if(row.qty===null||!lines.length||lines.some(x=>x.qty===null||!x.name))row.issues.push('quantity');if(!lines.length||lines.some(x=>x.price===null))row.issues.push('price');
  rows.push(row)
 }

 // Verified source archives are read-only sales evidence, not new operational documents.
 // A unique loaded logistics record and a matching customer/order number are required.
 const archivedCandidates=[];
 for(const c of customers)for(const d of Array.isArray(c.sourceDocuments)?c.sourceDocuments:[]){
  const a=d.archiveSale;if(!a||a.confirmed!==true||d.verified!==true||!d.driveId)continue;
  const who={customer:clean(c.company||c.name||c.shortName),customerId:clean(c.id),country:clean(c.country),reportExcluded:c.salesReportInformational===true};
  const o=(data.orders||[]).find(x=>x.id===a.logisticsId&&!x.deletedAt&&!x.__example&&clean(x.loadingStatus)==='Yükleme yapıldı');
  if(!o||!clean(a.orderNo)||clean(o.no)!==clean(a.orderNo)||geo(o.country)!==geo(who.country))continue;
  const names=[c.company,c.name,c.shortName,...(Array.isArray(c.sourceAliases)?c.sourceAliases:[])].map(key).filter(Boolean);
  if(company(o).customerId!==who.customerId&&!names.includes(key(o.company))&&!(clean(a.logisticsCompany)&&key(a.logisticsCompany)===key(o.company)))continue;
  const ref=clean(a.reference||d.reference).replace(/-(?:CI|PI|PL|C|P)$/i,''),date=day(a.orderDate),currency=clean(d.currency).toUpperCase(),sale=nonneg(d.amount),qty=a.productNetKg===undefined?positive(d.netKg):positive(a.productNetKg);
  if(a.productNetKg!==undefined&&(qty===null||positive(d.netKg)===null||qty>positive(d.netKg)))continue;
  if(!ref||!date||!who.customerId||!who.country||!(/^[A-Z]{3}$/.test(currency))||sale===null||qty===null||!Array.isArray(a.items)||!a.items.length)continue;
  const lines=a.items.map(x=>{const ids=aliases.get(key(x.name)),id=clean(x.productId)||(ids?.size===1?[...ids][0]:'');const p=byProduct.get(id),identity=salesProductIdentity(id,clean(p?.name||x.name)),q=positive(x.qty),price=nonneg(x.price),unit=clean(x.unit).toUpperCase()||'KG',unitQty=x.unitQty===undefined?(unit==='KG'?q:null):positive(x.unitQty);return {product:identity.id?'id:'+identity.id:key(x.name)?'name:'+key(x.name):'',name:identity.name,qty:q,unit,unitQty,price,amount:unitQty!==null&&price!==null?unitQty*price:null}});
  if(lines.some(x=>!x.name||x.qty===null||x.price===null||x.unitQty===null||!['KG','LT','PC'].includes(x.unit))||Math.abs(lines.reduce((z,x)=>z+x.qty,0)-qty)>0.001)continue;
  const extra=nonneg(a.otherAmount)??0;if(extra>0)lines.push({product:'other:'+key(a.otherLabel||'Other charges'),name:clean(a.otherLabel)||'Other charges',qty:null,price:null,amount:extra});
  // Preserve product unit prices and separately reconcile explicitly approved order-level deductions.
  if(a.deductions!==undefined){if(!Array.isArray(a.deductions)||a.deductions.some(x=>!clean(x?.label)||positive(x?.amount)===null))continue;for(const x of a.deductions)lines.push({product:'adjustment:'+key(x.label),name:clean(x.label),qty:null,price:null,amount:-positive(x.amount)});}
  if(Math.abs(lines.reduce((z,x)=>z+x.amount,0)-sale)>0.011)continue;
  const row={id:'drive:'+clean(d.driveId),ref,orderNo:clean(a.orderNo),date,...who,currency,source:'DRIVE',sourceType:clean(d.type),sourceId:clean(d.driveId),evidence:(c.sourceDocuments||[]).filter(x=>x.driveId&&x.driveId!==d.driveId&&(refs({...who,ref:clean(x.reference)})===refs({...who,ref})||(refs({...who,ref:clean(x.relatedSaleReference)})===refs({...who,ref})&&clean(x.salesReview?.logisticsId)===clean(o.id)))).map(x=>({id:clean(x.driveId),type:clean(x.type),amount:nonneg(x.amount),currency:clean(x.currency)})),logisticsId:clean(o.id),status:'Tamamlandı',archived:true,archiveOnly:true,sourceNote:clean(a.note||d.note),sale,qty,lines,issues:[],blocked:false,duplicate:false};
  // Saved commercial orders take priority. Never count their archive copy twice.
  if(rows.some(x=>x.logisticsId===row.logisticsId||refs(x)===refs(row)||x.id===o.sourceDocumentId||x.id===o.documentId||(x.orderNo&&x.orderNo===row.orderNo&&identity(x)===identity(row))))continue;
  archivedCandidates.push(row)
 }
 for(const row of archivedCandidates){
  if(archivedCandidates.filter(x=>x.logisticsId===row.logisticsId||refs(x)===refs(row)).length===1)rows.push(row)
 }

 const groups=new Map();
 for(const x of rows){for(const k of [x.logisticsId?'log:'+x.logisticsId:'',refs(x)?'ref:'+refs(x):''].filter(Boolean)){const g=groups.get(k)||[];g.push(x);groups.set(k,g)}}
 for(const g of groups.values())if(g.length>1)for(const x of g){if(!x.duplicate){x.duplicate=true;x.issues.push('duplicate')}}
 const ids=new Set(rows.map(x=>x.id)),logs=new Set(rows.map(x=>x.logisticsId).filter(Boolean)),references=new Set(rows.map(refs).filter(Boolean));
 // Do not use freight price as product sales; only show logistics lacking a known commercial record.
 const unlinked=(data.orders||[]).filter(o=>o&&!o.deletedAt&&!o.__example&&!test(o.no)&&!logs.has(o.id)&&!ids.has(o.sourceDocumentId)&&!ids.has(o.documentId)&&!references.has(refs({...company(o),ref:clean(o.no)}))).map(o=>({id:clean(o.id),ref:clean(o.no),...company(o),date:day(o.loading)||day(o.etd)||day(o.eta),dateKind:day(o.loading)?'loading':day(o.etd)?'etd':day(o.eta)?'eta':'',loaded:clean(o.loadingStatus)==='Yükleme yapıldı',status:clean(o.loadingStatus),issues:['logistics']}));
 const sourceChecks=[];
 const seenSources=new Set(rows.map(x=>x.sourceId).filter(Boolean));
 for(const c of customers)for(const d of Array.isArray(c.sourceDocuments)?c.sourceDocuments:[]){
  const id=clean(d.driveId),ref=clean(d.reference),who={customer:clean(c.company||c.name||c.shortName),customerId:clean(c.id),country:clean(c.country),reportExcluded:c.salesReportInformational===true};
  const related=clean(d.relatedSaleReference),linked=related&&rows.find(x=>refs(x)===refs({...who,ref:related})&&x.logisticsId&&x.logisticsId===clean(d.salesReview?.logisticsId)&&!x.duplicate);
  if(!id||seenSources.has(id)||references.has(refs({...who,ref}))||linked)continue;
  seenSources.add(id);sourceChecks.push({id,ref,...who,date:day(d.date),type:clean(d.type),amount:nonneg(d.amount),currency:clean(d.currency).toUpperCase(),qty:positive(d.netKg),verified:d.verified===true,note:clean(d.note),reviewLogistics:clean(d.salesReview?.logisticsId),approval:clean(d.salesApproval),orderGroup:clean(d.salesOrderGroup)})
 }
 const shipments=(data.orders||[]).filter(o=>o&&!o.deletedAt&&!o.__example&&!test(o.no)).map(o=>{
  const found=rows.filter(r=>r.logisticsId===o.id||r.id===o.sourceDocumentId||r.id===o.documentId);
  return {id:clean(o.id),ref:clean(o.no),...company(o),date:day(o.loading)||day(o.etd)||day(o.eta),loaded:clean(o.loadingStatus)==='Yükleme yapıldı',linked:found.length===1?found[0]:null}
 });return {rows,unlinked,sourceChecks,shipments};
}
 function salesPeriod(today,period) {
 if(period==='all')return ['',''];
 if(/^year:\d{4}$/.test(period)){const yr=period.slice(5);return [yr+'-01-01',yr+'-12-31']}
 const d=new Date(today+'T12:00:00Z');if(!Number.isFinite(d.valueOf()))return ['',''];
 const months=Number(period);if(![1,3,6,12,24].includes(months))return ['',''];
 const day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-months);
 const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return [d.toISOString().slice(0,10),today]
}


 function salesSourceGroups(rows) {
 const m=new Map(),clean=v=>String(v??'').trim();
 for(const r of rows){
  const ref=clean(r.ref).replace(/-(?:CI|PI|PL|C|P)$/i,'');
  const k=JSON.stringify([r.customerId||r.customer,r.country,clean(r.orderGroup)|| (ref?ref.toUpperCase():r.id)]);
  const g=m.get(k)||{ref:ref||r.id,customer:r.customer,customerId:r.customerId,country:r.country,docs:[]};
  g.docs.push(r);m.set(k,g)
 }
 return [...m.values()].map(g=>{
  const dated=g.docs.map(r=>r.date).filter(Boolean).sort();
  const verified=g.docs.filter(r=>r.verified&&r.amount!==null&&r.currency);
  const distinct=[...new Set(verified.map(r=>JSON.stringify([r.currency,r.amount])))];
  const hasInvoice=g.docs.some(r=>/commercial\s+invoice|ticari\s+fatura/i.test(r.type||''));
  const hasPacking=g.docs.some(r=>/packing\s+list|çeki\s+listesi/i.test(r.type||''));
  const explicitlyUnapproved=g.docs.some(r=>r.approval==='unapproved');
  const eligible=!explicitlyUnapproved&&hasInvoice&&hasPacking;
  return {...g,date:dated[0]||'',last:dated.at(-1)||'',verified,conflict:distinct.length>1,hasInvoice,hasPacking,eligible};
 }).sort((a,b)=>Number(b.verified.length>0)-Number(a.verified.length>0)||b.date.localeCompare(a.date)||a.customer.localeCompare(b.customer))
}
 let salesFilters=null;
 const issueLabel=k=>({date:t('Sipariş tarihi eksik','Missing order date'),customer:t('Firma eksik','Missing company'),customerLink:t('CRM müşteri eşleştirmesi eksik','Missing CRM customer link'),country:t('Ülke eksik','Missing country'),reference:t('Referans eksik','Missing reference'),currency:t('Para birimi eksik / geçersiz','Missing / invalid currency'),review:t('Ticari fiyat teyidi gerekli','Commercial price needs review'),amount:t('Toplam satış tutarı eksik','Missing order amount'),quantity:t('Ürün / miktar eksik','Missing product / quantity'),price:t('Birim fiyat eksik','Missing unit price'),duplicate:t('Mükerrer sipariş şüphesi; toplam dışı','Possible duplicate; excluded from totals'),logistics:t('Ticari sipariş kaydı yok / eşleşmedi','Commercial order missing / unmatched')})[k]||k;
 const saleFmt=v=>v==null||!Number.isFinite(v)?'—':new Intl.NumberFormat(window.BKI18n?.locale?.()||'tr-TR',{maximumFractionDigits:6}).format(v);
 const saleKey=r=>r.customerId?'id:'+r.customerId:'name:'+key(r.customer)+'|'+geoKey(r.country);
 function reportScopeRows(m,customers){
  const known=(customers||[]).filter(c=>c?.id&&!c.deletedAt&&!c.__example).map(c=>({customerId:String(c.id),customer:str(c.company||c.name||c.shortName),country:str(c.country)}));
  return [...m.rows,...m.unlinked,...m.sourceChecks,...known];
 }
 function reportCustomerOptions(rows,country){
  const found=new Map(rows.filter(r=>r.customer&&(!country||geoKey(r.country)===country)).map(r=>[saleKey(r),r]));
  const labels=new Map();for(const r of found.values()){const label=[r.customer,r.country].filter(Boolean).join(' · ');labels.set(label,(labels.get(label)||0)+1)}
  return [...found].map(([id,r])=>{const label=[r.customer,r.country].filter(Boolean).join(' · ');return[id,labels.get(label)>1?label+' · '+id:label]}).sort((a,b)=>a[1].localeCompare(b[1],'tr'))
 }
 function reportCurrencyOptions(m,f){return [...new Set(m.rows.filter(r=>!r.reportExcluded&&(!f.country||geoKey(r.country)===f.country)&&(!f.customer||saleKey(r)===f.customer)&&/^[A-Z]{3}$/.test(r.currency)).map(r=>r.currency))].sort().map(v=>[v,v])}
 function selectedCountry(rows,customer){
  const countries=[...new Set(rows.filter(r=>saleKey(r)===customer&&r.country).map(r=>geoKey(r.country)))];
  return countries.length===1?countries[0]:'';
 }
 function initialReportScope(initial,context,customers){
  const f={owner:initial.f.owner,period:'all',from:'',to:'',orderFrom:'',orderTo:'',country:'',customer:'',currency:'',view:'products'};
  const rows=reportScopeRows(initial.m,customers);
  if(context?.kind==='customer'){
   const c=(customers||[]).find(c=>c.id===context.customerId&&!c.deletedAt&&!c.__example);
   if(c){f.customer='id:'+c.id;f.country=geoKey(c.country)}
  }else if(context?.kind==='country'){f.country=geoKey(context.country)}
  else if(context?.kind==='sales'){
   f.country=initial.f.country;f.customer=initial.f.customer;f.currency=initial.f.currency;
   if(f.customer&&!f.country)f.country=selectedCountry(rows,f.customer);
  }
  if(f.currency&&!reportCurrencyOptions(initial.m,f).some(([v])=>v===f.currency))f.currency='';
  return f;
 }
 function changeSalesScope(f,k,value,m,customers){
  setSalesScope(f,k,value);
  if(k==='customer'&&value&&!f.country)f.country=selectedCountry(reportScopeRows(m,customers),value);
  if((k==='country'||k==='customer')&&f.currency&&!reportCurrencyOptions(m,f).some(([v])=>v===f.currency))f.currency='';
 }
 function scopeNames(s,customers){
  const rows=reportScopeRows(s.m,customers),exact=rows.filter(r=>saleKey(r)===s.f.customer);
  const customer=exact.at(-1)?.customer||'';
  const country=(s.f.country?rows.filter(r=>geoKey(r.country)===s.f.country).at(-1)?.country:'')||'';
  return {customer,country};
 }
 const saleGroup=(rows,field)=>{const m=new Map();for(const r of rows){const value=field==='customer'?saleKey(r):field==='country'?geoKey(r.country):r.date.slice(0,7),label=field==='customer'?r.customer:field==='country'?r.country:value,k=JSON.stringify([r.currency,value]);const g=m.get(k)||{label:label||'—',currency:r.currency,country:field==='customer'?r.country:'',rows:[]};g.rows.push(r);m.set(k,g)}return [...m.values()].map(g=>({...g,count:g.rows.length,sale:knownSum(g.rows,'sale'),qty:knownSum(g.rows,'qty'),missing:g.rows.filter(r=>r.issues.length).length,known:g.rows.filter(r=>r.sale!==null).length})).sort((a,b)=>a.currency.localeCompare(b.currency)||(field==='month'?a.label.localeCompare(b.label):(b.sale??-Infinity)-(a.sale??-Infinity)||a.label.localeCompare(b.label,'tr')))};
 function salesRange(rows,f){
  const ordered=rows.filter(r=>r.date&&!r.duplicate).slice().sort((a,b)=>a.date.localeCompare(b.date)||String(a.ref||a.id).localeCompare(String(b.ref||b.id),'tr',{numeric:true})||a.id.localeCompare(b.id));
  const start=f.orderFrom?ordered.findIndex(r=>r.id===f.orderFrom):0,end=f.orderTo?ordered.findIndex(r=>r.id===f.orderTo):ordered.length-1;
  const active=!!(f.orderFrom||f.orderTo),valid=!active||(start>=0&&end>=start&&end<ordered.length);
  return {ordered,active,valid,ids:new Set(valid?ordered.slice(start,end+1).map(r=>r.id):[])}
 }
 function reportYears(m){const y=new Set([localDate().slice(0,4)]);for(const r of [...m.rows,...m.unlinked,...m.sourceChecks])if(r.date)y.add(r.date.slice(0,4));return [...y].sort().reverse().map(x=>['year:'+x,x])}
 // Order selectors always cover the complete customer history. Explicit order bounds take priority over the date preset.
 function setSalesScope(f,k,value){
  f[k]=value;
  if(k==='country')f.customer='';
  if(k==='orderFrom'||k==='orderTo'){
   if(value){f.period='all';f.from='';f.to=''}
  }else{f.orderFrom='';f.orderTo=''}
 }
 function salesSnapshot(override=null){
  if(!session?.user?.id||!canSales())return null;
  const owner=session.user.id,today=localDate();
  if(override&&override.owner!==owner)return null;
  if(salesFilters?.owner!==owner)salesFilters={owner,period:'all',from:'',to:'',country:'',customer:'',currency:'',view:'summary',orderFrom:'',orderTo:''};
  const f=override||salesFilters,m=salesModel(state,d=>window.BK.calcDoc(d));
  const [from,to]=f.period==='custom'?[f.from,f.to]:salesPeriod(today,f.period),dateValid=!(from&&to&&from>to);
  const dimension=r=>(!f.country||geoKey(r.country)===f.country)&&(!f.customer||saleKey(r)===f.customer)&&(!f.currency||r.currency===f.currency);
  const dateMatch=r=>dateValid&&(!from||r.date>=from)&&(!to||r.date<=to);
  const filtered=m.rows.filter(r=>!r.reportExcluded&&dimension(r)),dateRows=filtered.filter(r=>r.date&&dateMatch(r)),range=salesRange(filtered,f),valid=dateValid&&range.valid;
  const dated=range.active?dateRows.filter(r=>range.ids.has(r.id)):dateRows,unknown=range.active?[]:filtered.filter(r=>!r.date);
  const included=valid?dated.filter(r=>!r.duplicate):[],missing=[...dated.filter(r=>r.issues.length),...unknown];
  const logisticsScope=r=>!range.active&&(!f.country||geoKey(r.country)===f.country)&&(!f.customer||saleKey(r)===f.customer)&&(!r.date||dateMatch(r));
  const candidates=m.unlinked.filter(r=>!r.reportExcluded&&logisticsScope(r));
  const excludedLogistics=m.unlinked.filter(r=>r.reportExcluded&&logisticsScope(r));
  const excludedOrders=m.rows.filter(r=>r.reportExcluded&&dimension(r)&&(!r.date||dateMatch(r)));
  const excludedSources=m.sourceChecks.filter(r=>r.reportExcluded&&dimension(r)&&(!r.date||dateMatch(r)||excludedLogistics.some(x=>x.id===r.reviewLogistics)));
  const candidateIds=new Set(candidates.map(x=>x.id));
  const sourceGroups=salesSourceGroups(m.sourceChecks.filter(r=>!range.active&&!r.reportExcluded&&dimension(r))).filter(g=>g.eligible&&g.docs.some(r=>!r.date||dateMatch(r)||candidateIds.has(r.reviewLogistics)));
  const sources=sourceGroups.flatMap(g=>g.docs),loadedMissing=candidates.filter(r=>r.loaded&&r.date).sort((a,b)=>b.date.localeCompare(a.date)),otherMissing=candidates.filter(r=>r.loaded&&!r.date);
  const outside=m.shipments.filter(o=>!range.active&&!o.reportExcluded&&o.loaded&&o.date&&dateMatch(o)&&o.linked?.date&&dimension(o.linked)&&!dateMatch(o.linked));
  return {f,m,from,to,valid,range,included,dated,unknown,missing,candidates,sources,sourceGroups,loadedMissing,otherMissing,outside,excludedLogistics,excludedOrders,excludedSources};
 }

 function salesLineTotals(rows){
 const currencies=[...new Set(rows.map(r=>r.currency))].sort();
 const sum=values=>{const n=values.filter(v=>typeof v==='number'&&Number.isFinite(v));return n.length?Math.round(n.reduce((a,b)=>a+b,0)*100)/100:null};
 return currencies.map(currency=>{
 const rs=rows.filter(r=>r.currency===currency),all=rs.flatMap(r=>r.lines||[]),regular=all.filter(x=>!/^other:|^adjustment:/.test(x.product||'')),extras=all.filter(x=>/^other:/.test(x.product||'')),adjustments=all.filter(x=>/^adjustment:/.test(x.product||''));
 const product=sum(regular.map(x=>x.amount)),extra=sum(extras.map(x=>x.amount)),adjustment=sum(adjustments.map(x=>x.amount)),lineTotal=sum(all.map(x=>x.amount)),sales=sum(rs.map(r=>r.sale));
 const complete=rs.every(r=>r.sale!==null&&r.lines?.length&&r.lines.every(x=>x.amount!==null&&Number.isFinite(x.amount)));
 return {currency,qty:sum(regular.map(x=>x.qty)),product,extra,adjustment,lineTotal,sales,known:rs.filter(r=>r.sale!==null).length,count:rs.length,complete,difference:complete&&lineTotal!==null&&sales!==null?Math.round((sales-lineTotal)*100)/100:null}
 })
}
 function productTonnage(rows){
  const groups=new Map();
  for(const r of rows)for(const x of r.lines||[]){
   if(!x.product||/^other:|^adjustment:/.test(x.product))continue;
   const g=groups.get(x.product)||{name:x.name,ids:new Set(),kg:0,completed:0,active:0,known:0,missing:0};
   g.ids.add(r.id);if(Number.isFinite(x.qty)&&x.qty>0){g.kg+=x.qty;g.known++;if(r.archived)g.completed+=x.qty;else g.active+=x.qty}else g.missing++;
   groups.set(x.product,g);
  }
  const all=[...groups.values()],sum=all.reduce((a,g)=>a+g.kg,0);
  return all.sort((a,b)=>b.kg-a.kg||a.name.localeCompare(b.name,'tr')).map(g=>({...g,orders:g.ids.size,tonnes:g.known?g.kg/1000:null,completedTonnes:g.known?g.completed/1000:null,activeTonnes:g.known?g.active/1000:null,share:g.known&&sum?100*g.kg/sum:null}));
 }
 function tonnageSection(rows){
  const groups=productTonnage(rows),known=groups.some(x=>x.known),sum=k=>known?groups.reduce((a,x)=>a+(x[k]??0),0):null;
  const values=groups.map(g=>[g.name+(g.missing?' ('+t('eksik miktar','missing quantity')+': '+g.missing+')':''),g.orders,g.tonnes,g.completedTonnes,g.activeTonnes,g.share===null?null:rnd(g.share)]);
  if(groups.length)values.push([t('GENEL TOPLAM','GRAND TOTAL'),new Set(rows.filter(r=>(r.lines||[]).some(x=>x.product&&!/^other:|^adjustment:/.test(x.product))).map(r=>r.id)).size,sum('tonnes'),sum('completedTonnes'),sum('activeTonnes'),known?100:null]);
  return section(t('Ürün bazında toplam tonaj','Total tonnage by product'),[t('Ürün','Product'),t('Sipariş','Orders'),t('Bilinen net ton','Known net tonnes'),t('Tamamlanan / arşiv (t)','Completed / archive (t)'),t('Aktif kesin (t)','Active confirmed (t)'),t('Pay (%)','Share (%)')],values);
 }
 function salesSections(s){
  const rows=s.included,summaryHeaders=[t('Grup','Group'),t('Ülke','Country'),t('Para birimi','Currency'),t('Sipariş','Orders'),t('Bilinen net kg','Known net kg'),t('Bilinen satış','Known sales'),t('Tutarı bilinen','Amount known'),t('Eksik kayıt','Incomplete')];
  const group=(name,field)=>section(name,summaryHeaders,saleGroup(rows,field).map(g=>[g.label,g.country,g.currency,g.count,g.qty,g.sale,g.known+'/'+g.count,g.missing]));
  const orders=section(t('Sipariş ayrıntıları','Order details'),[t('Referans','Reference'),t('Sipariş no','Order no'),t('Tarih','Date'),t('Firma','Company'),t('Ülke','Country'),t('Net kg','Net kg'),t('Döviz','Currency'),t('Satış tutarı','Sales amount'),t('Fiyat kaynağı','Price source'),t('Kontrol','Review')],s.dated.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(r=>[r.ref||r.id,r.orderNo,r.date,r.customer,r.country,r.qty,r.currency,r.duplicate?null:r.sale,r.source==='PI100'?'100% PI':r.archiveOnly?t('Drive · ticari evrak + yükleme','Drive · commercial document + loading'):t('Sipariş','Order'),r.issues.map(issueLabel).join('; ')||r.sourceNote||t('Tam','Complete')]));
  const lines=section(t('Ürün ve birim fiyat ayrıntıları','Product and unit price details'),[t('Referans','Reference'),t('Tarih','Date'),t('Firma','Company'),t('Ülke','Country'),t('Ürün','Product'),t('Net kg','Net kg'),t('Satış miktarı','Sales quantity'),t('Birim','Unit'),t('Döviz','Currency'),t('Birim fiyat','Unit price'),t('Satır tutarı','Line amount')],rows.flatMap(r=>r.lines.map(x=>[r.ref||r.id,r.date,r.customer,r.country,x.name,x.qty,x.unitQty??x.qty,x.qty===null?'':x.unit||'KG',r.currency,x.price,x.amount])));
  const productGroups=new Map();for(const r of rows)for(const x of r.lines){if(!x.product||/^other:|^adjustment:/.test(x.product))continue;const k=JSON.stringify([r.currency,x.product]),g=productGroups.get(k)||{name:x.name,currency:r.currency,ids:new Set(),qty:[],amount:[],count:0};g.ids.add(r.id);g.count++;if(x.qty!==null)g.qty.push(x.qty);if(x.amount!==null)g.amount.push(x.amount);productGroups.set(k,g)}
  const products=section(t('Ürün bazında satışlar','Sales by product'),[t('Ürün','Product'),t('Döviz','Currency'),t('Sipariş','Orders'),t('Bilinen net kg','Known net kg'),t('Bilinen ürün satışı','Known line sales'),t('Fiyatlı satır','Priced lines')],[...productGroups.values()].sort((a,b)=>b.qty.reduce((x,y)=>x+y,0)-a.qty.reduce((x,y)=>x+y,0)).map(g=>[g.name,g.currency,g.ids.size,g.qty.length?total(g.qty):null,g.amount.length?total(g.amount):null,g.amount.length+'/'+g.count]));
  const missing=section(t('Eksik veya teyit bekleyen siparişler','Missing or unverified orders'),[t('Referans','Reference'),t('Firma','Company'),t('Ülke','Country'),t('Sipariş tarihi','Order date'),t('Eksik bilgiler','Missing information')],s.missing.map(r=>[r.ref||r.id,r.customer,r.country,r.date,r.issues.map(issueLabel).join('; ')]));
  const logistics=section(t('Ticari siparişi eşleşmeyen lojistik kayıtları','Unmatched logistics records'),[t('Referans','Reference'),t('Firma','Company'),t('Ülke','Country'),t('Lojistik tarihi','Logistics date'),t('Tarih türü','Date type'),t('Kontrol','Review')],s.candidates.map(r=>[r.ref||r.id,r.customer,r.country,r.date,({loading:t('Yükleme','Loading'),etd:'ETD',eta:'ETA'})[r.dateKind],issueLabel('logistics')]));
  const sources=section(t('Satışa bağlanmamış kaynak belgeler','Source documents not linked to sales'),[t('Referans','Reference'),t('Firma','Company'),t('Ülke','Country'),t('Belge','Document'),t('Tarih','Date'),t('Kaynak tutarı','Source amount'),t('Döviz','Currency'),t('Net kg','Net kg'),t('Durum','Status')],s.sources.map(r=>[r.ref,r.customer,r.country,r.type,r.date,r.amount,r.currency,r.qty,r.verified?t('İçerik okunmuş; sipariş teyidi bekleniyor','Read; order confirmation pending'):t('Kaynak kontrolü gerekli','Source review required')]));
  const currencies=[...new Set(rows.map(r=>r.currency))].sort(),totals=section(t('Dönem satış özeti','Period sales summary'),[t('Döviz','Currency'),t('Sipariş','Orders'),t('Bilinen satış','Known sales'),t('Tutarı bilinen','Amount known'),t('Bilinen net kg','Known net kg')],currencies.map(c=>{const a=rows.filter(r=>r.currency===c);return[c,a.length,knownSum(a,'sale'),a.filter(r=>r.sale!==null).length+'/'+a.length,knownSum(a,'qty')]}));
  const productTotals=section(t('Ürün satırları ve sipariş toplamı mutabakatı','Product and order total reconciliation'),[t('Döviz','Currency'),t('Net ürün kg','Product net kg'),t('Ürün tutarı','Product amount'),t('İlave kalemler','Additional charges'),t('İndirim ve mahsuplar','Discounts and deductions'),t('Net satır toplamı','Net line total'),t('Bilinen sipariş toplamı','Known order total'),t('Diğer fark / navlun','Other difference / freight'),t('Tutarı bilinen sipariş','Orders with known values')],salesLineTotals(rows).map(x=>[x.currency,x.qty,x.product,x.extra??0,x.adjustment??0,x.lineTotal,x.sales,x.difference,x.known+'/'+x.count]));
  return {tonnage:tonnageSection(rows),totals,months:group(t('Aylık satışlar','Monthly sales'),'month'),companies:group(t('Firma bazında satışlar','Sales by company'),'customer'),countries:group(t('Ülke bazında satışlar','Sales by country'),'country'),products,orders,lines,productTotals,missing,logistics,sources}
 }

 function salesPlanSections(s){
 const tr=t;
 const sourceAmounts=g=>g.verified.map(x=>[x.type,saleFmt(x.amount),x.currency,x.qty!==null?saleFmt(x.qty)+' kg':'',x.note].filter(Boolean).join(' · ')).join('\n')||'—';
 const matching=r=>s.sourceGroups.filter(g=>saleKey(g)===saleKey(r)).map(g=>g.ref).join(', ')||'—';
 const missingRows=rs=>rs.map(r=>[r.country,r.customer,r.ref||r.id,r.date,r.status,matching(r),tr('Gerçek sipariş tarihini ve fatura referansını bulun; ürün, net kg, birim fiyat, döviz ve toplamı girin. Lojistik navlunu satış saymayın.','Find actual order date and invoice reference; enter product, net kg, unit price, currency and total. Do not use freight as sales.')]);
 const heads=[tr('Ülke','Country'),tr('Firma','Company'),tr('Sipariş no','Order no'),tr('Lojistik tarihi','Logistics date'),tr('Yükleme durumu','Loading status'),tr('Aynı firmadaki kaynak adayları','Same-company source candidates'),tr('Yapılacak işlem','Next action')];
 const loaded=section(tr('1. Öncelikli: yüklenmiş, ticari kaydı eksik','1. Priority: loaded without commercial order'),heads,missingRows(s.loadedMissing));
 const other=section(tr('4. Tarihi eksik yüklemeler','4. Undated completed shipments'),heads,missingRows(s.otherMissing));
 const groups=section(tr('2. Tamamlayıcı evrakı bulunan eşleşmemiş işlemler','2. Unmatched transactions with supporting documents'),[tr('Referans','Reference'),tr('Firma','Company'),tr('Ülke','Country'),tr('Kaynak tarihi','Source date'),tr('Belge adedi','Documents'),tr('Okunmuş kaynak tutarları (toplanmaz)','Read source amounts (not summed)'),tr('Yapılacak işlem','Next action')],s.sourceGroups.map(g=>[g.ref,g.customer,g.country,g.date||'—',g.docs.length,sourceAmounts(g),g.conflict?tr('Tutarlar farklı; nihai ticari bedeli teyit edin.','Amounts differ; verify final commercial value.'):tr('Sipariş kabulünü, tarihini ve varsa lojistik no eşleşmesini doğrulayın.','Confirm order acceptance, date and logistics reference if available.')]));
 const fields=section(tr('3. Kayıtlı siparişlerde düzeltilecek alanlar','3. Fields to correct in saved orders'),[tr('Referans','Reference'),tr('Firma','Company'),tr('Ülke','Country'),tr('Tarih','Date'),tr('Eksik bilgi','Missing information'),tr('Yapılacak işlem','Next action')],s.missing.map(r=>[r.ref||r.id,r.customer,r.country,r.date,r.issues.map(issueLabel).join('; '),tr('Mevcut sipariş kaydını açıp kaynaktan doğrulayın; yeni mükerrer kayıt oluşturmayın.','Open and verify the existing order; do not create a duplicate.')]));
 const boundary=section(tr('5. Dönemde yüklenen ancak sipariş tarihi dönem dışında','5. Loaded in period, ordered outside period'),[tr('Lojistik no','Logistics no'),tr('Firma','Company'),tr('Yükleme tarihi','Loading date'),tr('Sipariş tarihi','Order date'),tr('Sipariş tutarı','Order value'),tr('Döviz','Currency')],s.outside.map(o=>[o.ref,o.customer,o.date,o.linked.date,o.linked.duplicate?null:o.linked.sale,o.linked.currency]));
 const informational=section(tr('Bilgi amaçlı kayıtlar (satış ve eksik sayısı dışında)','Information only (excluded from sales and missing count)'),[tr('Firma','Company'),tr('Sipariş / referans','Order / reference'),tr('Tarih','Date'),tr('Kayıt türü','Record type'),tr('Belge tutarı','Document amount'),tr('Döviz','Currency')],[...s.excludedLogistics.map(r=>[r.customer,r.ref,r.date,tr('Lojistik','Logistics'),null,'']),...s.excludedOrders.map(r=>[r.customer,r.orderNo||r.ref,r.date,tr('Sipariş','Order'),r.sale,r.currency]),...s.excludedSources.map(r=>[r.customer,r.ref,r.date,r.type,r.amount,r.currency])]);
 return {loaded,groups,fields,other,boundary,informational};
 }
 function salesPlanHTML(s){
 const tr=t,plan=salesPlanSections(s);
 const link=(kind,id,label)=>id?'<button type="button" class="btn tiny" data-bk="'+esc(kind)+'" data-bkid="'+esc(id)+'">'+esc(label)+'</button>':'';
 const table=(section,actions,key,columns)=>'<section class="card bk-crm-detail-section"><h3>'+esc(section.title)+' · '+section.rows.length+'</h3><div class="tablewrap"><table data-bk-grid-key="'+key+'" data-bk-grid-columns="'+columns+'"><thead><tr>'+section.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'<th>'+esc(tr('İşlem','Action'))+'</th></tr></thead><tbody>'+(section.rows.length?section.rows.map((r,i)=>'<tr>'+r.map(v=>'<td style="white-space:pre-line;overflow-wrap:anywhere">'+esc(typeof v==='number'?saleFmt(v):v)+'</td>').join('')+'<td><div class="bk-inline" style="flex-wrap:wrap;gap:5px">'+(actions?.(i)||'—')+'</div></td></tr>').join(''):'<tr><td colspan="'+(section.headers.length+1)+'">'+esc(tr('Kayıt yok','No records'))+'</td></tr>')+'</tbody></table></div></section>';
 const logActions=r=>link('crm-logistics',r.id,tr('Lojistiği aç','Open logistics'))+link('new-doc-order',r.id,tr('Sipariş kaydı hazırla','Prepare order'))+link('crm-detail',r.customerId,tr('Firma arşivi','Company archive'));
 const totalLoaded=s.loadedMissing.length,datedKnown=s.included.filter(r=>r.sale!==null).length;
 const metrics='<div class="bk-crm-metrics">'+[[tr('Yüklenmiş, kayıt eksik','Loaded, order missing'),totalLoaded],[tr('Eşleşmemiş evrak grubu','Unmatched document groups'),s.sourceGroups.length],[tr('Düzeltilecek sipariş','Orders to correct'),s.missing.length],[tr('Bilinen tutarlı sipariş','Orders with known value'),datedKnown]].map(([l,v])=>'<div><small>'+esc(l)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div>';
 return '<section class="card bk-crm-detail-section"><h3>'+esc(tr('Eksik satış tamamlama planı','Sales reconciliation plan'))+'</h3><p>'+esc(tr('Lojistik kayıtları sipariş değildir. Aşağıdaki adımlar tamamlandığında kaydı kaydedin; aynı lojistik bağlantısı bulunan kesin sipariş veya doğrulanmış Drive arşiv satışı otomatik olarak eksik listesinden düşer. Yeni kayıtta bugünün varsayılan tarihi yerine gerçek sipariş tarihini girin. Kaynak belgeler aynı firmaya ait olsalar bile aynı sipariş oldukları kesin değildir.','Logistics records are not commercial orders. Save the confirmed order after review; the linked logistics record will leave the missing list automatically. Replace the default current date with the actual order date. Documents for the same company are not necessarily for the same order.'))+'</p></section>'+metrics+
 table(plan.loaded,i=>logActions(s.loadedMissing[i]),'sales-missing-loaded','country,!company,!order,date,!status,candidates,!next,!actions')+
 table(plan.groups,i=>s.sourceGroups[i].docs.map(d=>link('crm-source',d.id,d.type||tr('Kaynağı aç','Open source'))).join('')+link('crm-detail',s.sourceGroups[i].customerId,tr('Firma arşivi','Company archive')),'sales-missing-groups','!reference,!company,country,date,documents,amounts,!next,!actions')+
 table(plan.fields,i=>s.missing[i].archiveOnly?link('crm-source',s.missing[i].sourceId,tr('Kaynağı aç','Open source')):link('doc-open',s.missing[i].id,tr('Siparişi aç','Open order')),'sales-missing-fields','!reference,!company,country,date,!missing,!next,!actions')+
 table(plan.other,i=>logActions(s.otherMissing[i]),'sales-missing-other','country,!company,!order,date,!status,candidates,!next,!actions')+
 table(plan.boundary,i=>s.outside[i].linked.archiveOnly?link('crm-source',s.outside[i].linked.sourceId,tr('Kaynağı aç','Open source')):link('doc-open',s.outside[i].linked.id,tr('Siparişi aç','Open order')),'sales-missing-boundary','!order,!company,loading,order-date,amount,!currency,!actions')+
 (plan.informational.rows.length?'<details class="card" style="padding:10px"><summary style="cursor:pointer">'+esc(tr('Bilgi amaçlı – satış dışı','Information only – excluded'))+'</summary>'+table(plan.informational,i=>{if(i<s.excludedLogistics.length){const r=s.excludedLogistics[i];return link('crm-logistics',r.id,tr('Lojistiği aç','Open logistics'))}i-=s.excludedLogistics.length;if(i<s.excludedOrders.length){const r=s.excludedOrders[i];return r.archiveOnly?link('crm-source',r.sourceId,tr('Kaynağı aç','Open source')):link('doc-open',r.id,tr('Siparişi aç','Open order'))}const r=s.excludedSources[i-s.excludedOrders.length];return link('crm-source',r.id,tr('Kaynağı aç','Open source'))},'sales-missing-info','!company,!reference,date,type,amount,currency,!actions')+'</details>':'');
 }

 const salesNote=()=>t('Kesin siparişler ve yükleme kaydıyla tekil eşleştirilmiş, ticari tutarı doğrulanmış Drive arşiv satışları dahil edilir. Drive kayıtlarında proforma tarihi (varsa) ticari tarih olarak kullanılır; evrak hazırlamada yeni sipariş oluşturulmaz. Fiyatı tartışmalı arşivler teyit listesinde kalır. Aynı sipariş panelde kayıtlıysa arşiv kopyası tekrar sayılmaz. Tahsilat veya muhasebe cirosu değildir. Para birimleri ayrıdır. Ürün toplamı navlun ve diğer satırlar nedeniyle farklı olabilir.','Confirmed orders and verified Drive archive sales matched to a unique loaded shipment are included. Archive dates use the proforma date where available; no operational order is created. Conflicting values stay in review. Saved commercial orders take priority, preventing duplicate totals. Not accounting revenue or collections. Currencies are separate. Product totals may differ due to freight or other lines.');

 function salesTotalsHTML(rows){
  const tr=t,money=(v,c)=>v===null?'—':saleFmt(v)+' '+c;
  return '<div style="margin-top:10px;display:grid;gap:8px">'+salesLineTotals(rows).map(g=>'<div class="card" style="padding:10px"><h4>'+esc(tr('Toplamlar','Totals')+' · '+(g.currency||'—'))+'</h4><div class="tablewrap"><table><tbody>'+[[tr('Bilinen ürün miktarı','Known product weight'),g.qty===null?'—':saleFmt(g.qty)+' kg'],[tr('Ürün satırları toplamı','Product line subtotal'),money(g.product,g.currency)],[tr('İlave kalemler','Additional charges'),money(g.extra??0,g.currency)],[tr('İndirim ve mahsuplar','Discounts and deductions'),money(g.adjustment??0,g.currency)],[tr('Net satır toplamı','Net line total'),money(g.lineTotal,g.currency)],[tr('Diğer fark / navlun','Other difference / freight'),money(g.difference,g.currency)],[tr('Bilinen sipariş toplamı','Known order total'),money(g.sales,g.currency)]].map(([l,v],i)=>'<tr><td'+(i===6?' style="font-weight:700"':'')+'>'+esc(l)+'</td><td style="text-align:right;'+(i===6?'font-weight:700':'')+'">'+esc(v)+'</td></tr>').join('')+'</tbody></table></div><small>'+esc(g.known+'/'+g.count+' '+tr('sipariş tutarı biliniyor; ürün tutarı ve ticari bedel aynı olmayabilir.','orders have known values; product and commercial totals may differ.'))+'</small></div>').join('')+'</div>'
 }
 function salesEvidenceHTML(rows,showTotals=true){
  const tr=t,groups=saleGroup(rows,'customer');
  const link=(kind,id,label)=>id?'<button type="button" class="btn tiny" data-bk="'+esc(kind)+'" data-bkid="'+esc(id)+'">'+esc(label)+'</button>':'';
  const sourceButton=(id,label)=>/^[A-Za-z0-9_-]{10,200}$/.test(id||'')?'<button type="button" class="btn tiny" data-bk-source-preview="'+esc(id)+'">'+esc(label)+'</button>':'';
  const source=r=>sourceButton(r.sourceId,tr('Esas alınan evrak','Primary document'))+(r.evidence||[]).filter(x=>x.id!==r.sourceId).map(x=>sourceButton(x.id,x.type+(x.amount!==null?' · '+saleFmt(x.amount)+' '+x.currency:''))).join('');
  const value=r=>r.sale===null?'—':saleFmt(r.sale)+' '+r.currency;
  const lineTable=r=>'<div class="tablewrap"><table><thead><tr>'+[tr('Ürün / kalem','Product / item'),tr('Net kg','Net kg'),tr('Satış miktarı','Sales quantity'),tr('Birim fiyat','Unit price'),tr('Tutar','Amount')].map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+r.lines.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(saleFmt(x.qty))+'</td><td>'+esc(x.qty===null?'—':saleFmt(x.unitQty??x.qty)+' '+(x.unit||'KG'))+'</td><td>'+esc(saleFmt(x.price)+(x.price===null?'':' / '+(x.unit||'KG')))+'</td><td>'+esc(saleFmt(x.amount))+'</td></tr>').join('')+'</tbody><tfoot><tr><th>'+esc(tr('Sipariş toplamı','Order total'))+'</th><th>'+esc(saleFmt(r.qty))+'</th><th>—</th><th>—</th><th>'+esc(value(r))+'</th></tr></tfoot></table></div>';
  const order=r=>'<details style="padding:8px 0;border-top:1px solid var(--line)"><summary style="cursor:pointer"><b>'+esc((r.orderNo?tr('Sipariş','Order')+' '+r.orderNo+' · ':'')+r.ref)+'</b> · '+esc(r.date)+' · <b>'+esc(value(r))+'</b></summary><div style="padding-top:8px"><div class="bk-inline" style="flex-wrap:wrap;gap:6px">'+(r.archiveOnly?link('doc-open-source-history',r.sourceId,tr('Sipariş bilgileri','Order details')):link('doc-open',r.id,tr('Sipariş bilgileri','Order details')))+(r.archiveOnly?link('source-history-copy',r.sourceId,tr('Siparişi Tekrarla','Repeat Order')):link('archive-copy',r.id,tr('Siparişi Tekrarla','Repeat Order')))+source(r)+link('crm-logistics',r.logisticsId,tr('Lojistiği aç','Open logistics'))+link('crm-detail',r.customerId,tr('Firma arşivi','Company archive'))+'</div>'+lineTable(r)+salesTotalsHTML([r])+(r.sourceNote?'<p class="bk-crm-stats-note">'+esc(r.sourceNote)+'</p>':'')+'</div></details>';
  return '<section class="card bk-crm-detail-section"><h3>'+esc(tr('Firma ve siparişler','Companies and orders'))+'</h3><p class="bk-crm-stats-note">'+esc(tr('Firma veya siparişe tıklayın.','Select a company or order.'))+'</p>'+(groups.length?groups.map(g=>'<details style="padding:8px 0;border-bottom:1px solid var(--line)"><summary style="cursor:pointer"><b>'+esc(g.label)+'</b> · '+esc(g.country)+' · '+esc(g.count+' '+tr('sipariş','orders'))+' · <b>'+esc(saleFmt(g.sale)+' '+g.currency)+'</b></summary><div style="padding:8px 4px">'+g.rows.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(order).join('')+'</div></details>').join(''):'<p>'+esc(tr('Kayıt yok','No records'))+'</p>')+(showTotals?salesTotalsHTML(rows):'')+'</section>'
 }


 function salesExecutiveData(s){
  const groups=saleGroup(s.included,'customer'),monthly=saleGroup(s.included,'month');
  return [...new Set(s.included.map(r=>r.currency))].sort().map(currency=>{
   const rows=s.included.filter(r=>r.currency===currency),companies=groups.filter(g=>g.currency===currency),ms=monthly.filter(g=>g.currency===currency),index=new Map(ms.map(g=>[g.label,g]));
   const months=window.BKCharts?.months(s.from,s.to,ms.map(g=>g.label))||ms.map(g=>g.label);
   const records=months.map(month=>{const g=index.get(month);return {month,sale:g?g.sale:0,count:g?.count??0,known:g?.known??0,kg:g?.qty??null}});
   const sales=knownSum(rows,'sale'),best=records.filter(g=>g.count&&Number.isFinite(g.sale)).sort((a,b)=>b.sale-a.sale)[0]||null;
   const top=companies.filter(g=>Number.isFinite(g.sale)&&g.sale>=0).slice(0,5),shareSafe=Number.isFinite(sales)&&sales>0&&companies.every(g=>Number.isFinite(g.sale)&&g.sale>=0);
   return {currency,rows,companies,records,sales,best,top,shareSafe,other:shareSafe?Math.max(0,rnd(sales-top.reduce((n,g)=>n+g.sale,0))):null}
  })
 }
 function salesTrendConfig(g,forPrint=false){
  return {title:t('Aylık satış performansı','Monthly sales performance'),unit:g.currency,labels:g.records.map(x=>x.month),months:true,mode:'line',smooth:true,static:forPrint,compact:forPrint,series:[{name:t('Kayıtlı satış','Recorded sales'),color:forPrint?'#315f8b':(typeof document!=='undefined'&&document.documentElement&&typeof getComputedStyle==='function'?getComputedStyle(document.documentElement).getPropertyValue('--action').trim():'#315f8b'),values:g.records.map(x=>x.sale),partial:g.records.map(x=>x.known<x.count)}],pointDetails:g.records.map(x=>x.count?x.count+' '+t('sipariş','orders')+(x.known<x.count?' · '+t('Eksik tutar','Incomplete value'):''):t('Kayıtlı sipariş yok','No recorded orders'))}
 }
 function salesExecutiveHTML(s){
  const tr=t,fmt=(v,c)=>v===null?'—':saleFmt(v)+' '+(c||'');
  const data=salesExecutiveData(s);
  if(!data.length)return '<section class="card bk-sales-empty"><h3>'+esc(tr('Bu dönemde satış kaydı yok','No sales records in this period'))+'</h3></section>';
  return data.map(g=>{
   const cfg=salesTrendConfig(g),month=x=>window.BKCharts?.monthLabel(x)||x;
   const best=g.best?'<div class="bk-sales-chart-insight"><small>'+esc(tr('En yüksek kayıtlı ay','Highest recorded month'))+'</small><b>'+esc(month(g.best.month))+' · '+esc(fmt(g.best.sale,g.currency))+'</b></div>':'';
   const rank=(name,value,detail,key,share,country)=>'<button type="button" class="bk-sales-rank-row" '+(key?'data-bk-sales-company="'+esc(key)+'" data-bk-sales-company-country="'+esc(country||'')+'"':'data-bk-sales-action="view:companies"')+'><span class="bk-sales-rank-heading"><span class="bk-sales-rank-name" title="'+esc(name)+'">'+esc(name)+'</span><b>'+esc(fmt(value,g.currency))+'</b></span><span class="bk-sales-rank-track"><i style="width:'+Math.max(0,Math.min(100,share??0))+'%"></i></span><span class="bk-sales-rank-meta"><span>'+esc(detail)+'</span><span>'+esc(share===null?'—':new Intl.NumberFormat(window.BKI18n?.locale?.()||'tr-TR',{maximumFractionDigits:1}).format(share)+'%')+'</span></span></button>';
   const ranking=g.top.map(x=>rank(x.label,x.sale,[x.country,x.count+' '+tr('sipariş','orders')].filter(Boolean).join(' · '),saleKey(x.rows[0]),g.shareSafe?100*x.sale/g.sales:null,geoKey(x.rows[0].country))).join('')+(g.other>0?rank(tr('Diğer firmalar','Other companies'),g.other,(g.companies.length-g.top.length)+' '+tr('firma','companies'),'',100*g.other/g.sales):'');
   return '<div class="bk-sales-executive"><section class="card bk-sales-panel bk-sales-trend"><div class="bk-sales-panel-head"><div><h3>'+esc(cfg.title)+'</h3><small>'+esc(tr('Sipariş tarihine göre','By order date'))+'</small></div>'+best+'</div>'+(window.BKCharts?.render(cfg)||'<div>'+esc(fmt(g.sales,g.currency))+'</div>')+'<div class="bk-sales-chart-note">'+esc(tr('Sıfır: kayıtlı sipariş yok. Eksik tutarlar boş gösterilir.','Zero: no recorded orders. Unknown values are left blank.'))+'</div></section><section class="card bk-sales-panel bk-sales-ranking"><div class="bk-sales-panel-head"><div><h3>'+esc(tr('Firma dağılımı','Sales by company'))+'</h3><small>'+esc(g.currency+' · '+g.companies.length+' '+tr('firma','companies'))+'</small></div><button type="button" class="bk-sales-text-button" data-bk-sales-action="view:companies">'+esc(tr('Tümü','View all'))+' ›</button></div><div class="bk-sales-rank-list">'+(ranking||'<p>'+esc(tr('Tutarı bilinen firma yok','No companies with known values'))+'</p>')+'</div></section></div>';
  }).join('')
 }
 function salesExecutiveSections(s){
  const overview=section(t('Genel özet','Executive overview'),[t('Gösterge','Indicator'),t('Değer','Value')],[...salesExecutiveData(s).map(g=>[t('Satış','Sales')+' ('+g.currency+')',g.sales]),[t('Net ton','Net tonnes'),knownSum(s.included,'qty')===null?null:knownSum(s.included,'qty')/1000],[t('Firma','Companies'),new Set(s.included.filter(r=>r.customer).map(saleKey)).size],[t('Sipariş','Orders'),s.included.length],[t('Eksik sipariş','Missing orders'),s.missing.length+s.loadedMissing.length]]);
  const groups=(name,field)=>section(name,[field==='month'?t('Ay','Month'):t('Firma','Company'),t('Döviz','Currency'),t('Sipariş','Orders'),t('Net kg','Net kg'),t('Satış','Sales')],saleGroup(s.included,field).map(g=>[g.label,g.currency,g.count,g.qty,g.sale]));
  const orders=section(t('Siparişler','Orders'),[t('Referans','Reference'),t('Tarih','Date'),t('Firma','Company'),t('Net kg','Net kg'),t('Döviz','Currency'),t('Satış','Sales')],s.included.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(r=>[r.ref||r.id,r.date,r.customer,r.qty,r.currency,r.sale]));
  return [overview,groups(t('Firma bazında satış','Sales by company'),'customer'),groups(t('Aylık satış','Monthly sales'),'month'),orders]
 }


 function salesOrderTable(rows,limit=null,title=t('Tüm siparişler','All orders')){
  const sorted=rows.slice().sort((a,b)=>b.date.localeCompare(a.date)||(a.ref||'').localeCompare(b.ref||''));
  const shown=limit===null?sorted:sorted.slice(0,limit);
  const link=r=>'<button type="button" class="bk-sales-order-link" data-bk="'+(r.archiveOnly?'doc-open-source-history':'doc-open')+'" data-bkid="'+esc(r.archiveOnly?r.sourceId:r.id)+'"><b>'+esc(r.ref||r.orderNo||r.id)+'</b>'+(r.orderNo?'<small>'+esc(t('Sipariş','Order')+' #'+r.orderNo)+'</small>':'')+'</button>';
  const columns=[t('Sipariş','Order'),t('Tarih','Date'),t('Firma','Company'),t('Ülke','Country'),t('Net kg','Net kg'),t('Satış tutarı','Sales amount'),t('Durum','Status')];
  const body=shown.map(x=>'<tr'+(x.customerId?' data-bk-report-customer-id="'+esc(x.customerId)+'"':'')+'><td>'+link(x)+'</td><td>'+esc(x.date)+'</td><td>'+esc(x.customer)+'</td><td>'+esc(x.country)+'</td><td class="bk-sales-numeric">'+esc(saleFmt(x.qty))+'</td><td class="bk-sales-numeric"><b>'+esc(x.duplicate||x.sale===null?'—':saleFmt(x.sale)+' '+x.currency)+'</b></td><td>'+esc(x.issues.length?t('Kontrol','Review'):x.archived?t('Tamamlandı','Completed'):t('Sipariş','Order'))+'</td></tr>').join('');
  return '<section class="card bk-sales-view"><div class="bk-sales-panel-head"><div><h3>'+esc(title)+'</h3><small>'+esc(sorted.length+' '+t('sipariş','orders'))+'</small></div>'+(limit!==null?'<button type="button" class="btn tiny" data-bk-sales-action="view:orders">'+esc(t('Tümü','View all'))+' ›</button>':'')+'</div><div class="tablewrap"><table data-bk-grid-key="sales-orders" data-bk-grid-columns="!order,date,!company,country,weight,amount,!status"><thead><tr>'+columns.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+(body||'<tr><td colspan="7">'+esc(t('Kayıt yok','No records'))+'</td></tr>')+'</tbody></table></div>'+(limit===null?salesTotalsHTML(rows.filter(x=>!x.duplicate)):'')+'</section>'
 }
 function salesDimensionHTML(s,field){
  const company=field==='customer',groups=saleGroup(s.included,field),currencies=[...new Set(groups.map(g=>g.currency))];
  const title=company?t('Firma performansı','Company performance'):t('Ülke performansı','Country performance'),fmt=(v,c)=>v===null?'—':saleFmt(v)+' '+c;
  const card=(g,total)=>{
   const key=company?saleKey(g.rows[0]):geoKey(g.rows[0].country),share=Number.isFinite(total)&&total>0&&g.sale!==null&&g.sale>=0?Math.min(100,100*g.sale/total):null;
   const latest=g.rows.map(x=>x.date).sort().at(-1)||'—',buyers=new Set(g.rows.map(saleKey)).size;
   return '<button type="button" class="bk-sales-dimension-row" '+(company?'data-bk-sales-company-orders':'data-bk-sales-country')+'="'+esc(key)+'"'+(company?' data-bk-sales-company-country="'+esc(geoKey(g.rows[0].country))+'"':'')+'><span class="bk-sales-dimension-name"><b>'+esc(g.label)+'</b><small>'+esc(company?g.country:buyers+' '+t('firma','companies'))+'</small></span><span class="bk-sales-dimension-metric"><small>'+esc(t('Sipariş','Orders'))+'</small><b>'+g.count+'</b></span><span class="bk-sales-dimension-metric"><small>'+esc(t('Net ton','Net tonnes'))+'</small><b>'+esc(saleFmt(g.qty===null?null:g.qty/1000))+'</b></span><span class="bk-sales-dimension-metric"><small>'+esc(t('Son sipariş','Latest order'))+'</small><b>'+esc(latest)+'</b></span><span class="bk-sales-dimension-value"><b>'+esc(fmt(g.sale,g.currency))+'</b><span class="bk-sales-rank-track"><i style="width:'+(share??0)+'%"></i></span><small>'+esc(share===null?'—':saleFmt(share)+'%')+'</small></span><span class="bk-sales-dimension-arrow" aria-hidden="true">›</span></button>'
  };
  const count=new Set(groups.map(g=>company?saleKey(g.rows[0]):geoKey(g.rows[0].country))).size;
  const countLabel=count+' '+(company?t('firma','companies'):t('ülke','countries'));
  return '<section class="card bk-sales-view"><div class="bk-sales-panel-head"><div><h3>'+esc(title)+'</h3><small>'+esc(countLabel)+'</small></div>'+(company&&s.f.country?'<button type="button" class="btn tiny" data-bk-sales-action="clear-country">'+esc(t('Tüm ülkeler','All countries'))+'</button>':'')+'</div>'+(currencies.length?currencies.map(c=>{const a=groups.filter(x=>x.currency===c),total=knownSum(s.included.filter(x=>x.currency===c),'sale');return '<div class="bk-sales-dimension-group"><div class="bk-sales-dimension-heading"><b>'+esc(c)+'</b><span>'+esc(fmt(total,c))+'</span></div>'+a.map(g=>card(g,total)).join('')+'</div>'}).join(''):'<p>'+esc(t('Kayıt yok','No records'))+'</p>')+'</section>'
 }

 function salesExportOptions(){return [
  ['overview',t('Genel özet','Overview'),true],['tonnage',t('Ürün bazında tonaj','Product tonnage'),true],['orders',t('Sipariş ayrıntıları','Order details'),true],['products',t('Ürün tutarları','Product amounts'),false],['months',t('Aylık dağılım','Monthly breakdown'),false],['companies',t('Firma dağılımı','Company breakdown'),false],['countries',t('Ülke dağılımı','Country breakdown'),false],['lines',t('Ürün satırları / fiyatlar','Product lines / prices'),false],['reconcile',t('Tutar mutabakatı','Amount reconciliation'),false],['review',t('Eksik ve teyit bekleyen kayıtlar','Missing and unverified records'),false],['chart',t('Satış grafiği (PDF)','Sales chart (PDF)'),false]]}
 // Compact product-only reports are independent of the interface language.
 function compactSalesReport(s,lang='tr',onlyPI=false){
  const en=lang==='en',tr=(a,b)=>en?b:a,fmt=v=>new Intl.NumberFormat(en?'en-GB':'tr-TR',{maximumFractionDigits:6}).format(v);
  const isPI100=r=>r.source==='PI100'||r.source==='DRIVE'&&/proforma\s*invoice/i.test(r.sourceType||'')&&/(?:100\s*%|%\s*100)/.test(r.sourceType||'');
  const eligible=s.included.filter(r=>!r.blocked&&(!onlyPI||isPI100(r)));
  const groups=productTonnage(eligible),known=groups.filter(g=>g.known);
  if(!known.length)throw Error(tr('Seçilen kapsamda doğrulanmış ürün miktarı yok. Kaynak ve tarih filtrelerini kontrol edin.','No verified product quantities in this scope. Check the source and date filters.'));
  const kg=known.reduce((n,g)=>n+g.kg,0),active=known.reduce((n,g)=>n+g.active,0)/1000;
  const names=scopeNames(s,typeof state==='undefined'?[]:state.customers||[]);
  const company=s.f.customer?(names.customer||s.f.customer):tr('Tüm firmalar','All companies');
  const rawCountry=s.f.country?(names.country||s.f.country):'';
  const countries={nijerya:'Nigeria',gana:'Ghana',irak:'Iraq',misir:'Egypt',tanzanya:'Tanzania',polonya:'Poland',gine:'Guinea',turkiye:'Türkiye',banglades:'Bangladesh',hindistan:'India',endonezya:'Indonesia',hollanda:'Netherlands',etiyopya:'Ethiopia',lubnan:'Lebanon',suriye:'Syria',afganistan:'Afghanistan',malezya:'Malaysia',tayland:'Thailand',filipinler:'Philippines',zimbabve:'Zimbabwe',zambiya:'Zambia',madagaskar:'Madagascar',guneyafrika:'South Africa',birlesikarapemirlikleri:'United Arab Emirates',suudiarabistan:'Saudi Arabia'};
  const country=rawCountry?(en?countries[geoKey(rawCountry)]||rawCountry:rawCountry):tr('Tüm ülkeler','All countries');
  const year=s.from?.slice(0,4),annual=year&&s.from===year+'-01-01'&&s.to===year+'-12-31';
  const title=(annual?year+' ':'')+tr('Satış Tonajı','Sales Volume');
  const period=annual?'':s.from||s.to?[s.from||tr('Başlangıç','Beginning'),s.to||tr('Bugüne kadar','To date')].join(' – '):tr('Tüm tarihler','All dates');
  const range=s.range?.active?[s.range.ordered.find(r=>r.id===s.f.orderFrom)?.ref||tr('Başlangıç','Beginning'),s.range.ordered.find(r=>r.id===s.f.orderTo)?.ref||tr('Son kayıt','Last record')].join(' – '):'';
  const scope=[company,country,period,range,s.f.currency].filter(Boolean).join(' · ');
  const pi=eligible.filter(isPI100).length,other=eligible.length-pi;
  const notes=[tr('Kaynak: ','Source: ')+[pi?pi+' '+tr('adet %100 proforma','100% proforma invoice(s)'):null,other?other+' '+tr('kayıtlı kesin sipariş / doğrulanmış arşiv kaydı','recorded confirmed order(s) / verified archive record(s)'):null].filter(Boolean).join(' + ')+'.'];
  if(active>0)notes.push(tr('Toplama tamamlanmamış '+fmt(active)+' tonluk kesin sipariş dahildir.','The total includes '+fmt(active)+' tonnes of confirmed but not yet completed orders.'));
  const omitted=s.included.length-eligible.length,partial=groups.some(g=>g.missing)||eligible.some(r=>!r.lines?.length||r.issues?.includes('quantity')||Math.abs((r.qty??0)-(r.lines||[]).filter(x=>x.product&&!/^other:|^adjustment:/.test(x.product)).reduce((n,x)=>n+(Number.isFinite(x.qty)?x.qty:0),0))>0.001);
  if(omitted||partial||s.unknown?.length||s.dated?.some(r=>r.duplicate)||s.loadedMissing?.length||s.otherMissing?.length)notes.push(tr('Eksik, seçilen kaynak dışında kalan veya teyit bekleyen miktarlar toplama dahil edilmemiştir.','Missing, out-of-source or unverified quantities are not included.'));
  const headers=[tr('Ürün','Product'),tr('Toplam (ton)','Total (tonnes)')],values=known.map(g=>[g.name,g.tonnes]);
  return {kind:'sales',title,date:localDate(),lang:en?'en':'tr',scope,notes,headers,values,total:kg/1000,totalLabel:tr('GENEL TOPLAM','GRAND TOTAL')};
 }
 function compactSalesHTML(r){
  const fmt=v=>new Intl.NumberFormat(r.lang==='en'?'en-GB':'tr-TR',{maximumFractionDigits:6}).format(v);
  return '<!doctype html><html lang="'+esc(r.lang)+'"><head><meta charset="utf-8"><title>'+esc(r.title)+'</title><style>@page{size:A4 portrait;margin:15mm}*{box-sizing:border-box}body{margin:0;background:white;color:#202b39;font:11pt/1.35 Arial,sans-serif}main{max-width:180mm;margin:0 auto}.brand{font-size:10pt;font-weight:700;color:#243854;margin-bottom:3mm}h1{font-size:23pt;margin:0 0 1mm;line-height:1.2}.scope{font-size:11pt;margin:0 0 9mm;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;table-layout:fixed}thead{display:table-header-group}th,td{padding:3.1mm 4mm;text-align:left;overflow-wrap:anywhere}th{background:#243854;color:white;font-weight:bold}th:last-child,td:last-child{text-align:right;width:28%;font-variant-numeric:tabular-nums}td:last-child{font-weight:700}tbody tr:nth-child(odd){background:#f5f7f9}tr{break-inside:avoid}.total{background:#e8edf3!important;color:#243854;border-top:1.5px solid #243854;font-weight:bold}.notes{font-size:9pt;color:#465466;margin-top:5mm;break-inside:avoid}.notes p{margin:0 0 1mm;overflow-wrap:anywhere}@media print{body,th,td,tr{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><main><div class="brand">BİRSEN KİMYA SAN. A.Ş.</div><h1>'+esc(r.title)+'</h1><p class="scope">'+esc(r.scope)+'</p><table><thead><tr>'+r.headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+r.values.map(([name,value])=>'<tr><td>'+esc(name)+'</td><td>'+esc(fmt(value))+'</td></tr>').join('')+'<tr class="total"><td>'+esc(r.totalLabel)+'</td><td>'+esc(fmt(r.total))+'</td></tr></tbody></table><div class="notes">'+r.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+'</div></main></body></html>';
 }
 function compactSalesModels(r){
  const tr=(a,b)=>r.lang==='en'?b:a;
  return [{kind:'report',title:r.title,sheet:r.title,number:'RPT-'+r.date,date:r.date,dateLabel:tr('Tarih','Date'),seller:'BİRSEN KİMYA SAN. A.Ş.',sellerDetails:'',meta:[[tr('Kapsam','Scope'),r.scope]],sections:[section('',r.headers,[...r.values,[r.totalLabel,r.total]])],notes:r.notes.map(x=>[tr('Not','Note'),x]),signatureLabel:'',landscape:false,draft:false}];
 }
 function setupSalesReportChoices(target,go,dialog){
  target.innerHTML='<div class="bk-crm-filters" style="margin:12px 0"><label class="bk-crm-filter"><span>'+esc(t('Rapor türü','Report type'))+'</span><select data-report-style><option value="detail">'+esc(t('Ayrıntılı rapor','Detailed report'))+'</option><option value="compact">'+esc(t('Sade rapor – ürün ve tonaj','Simple report – product and tonnage'))+'</option></select></label><label class="bk-crm-filter" data-compact-option hidden><span>'+esc(t('Rapor dili','Report language'))+'</span><select data-report-language><option value="tr">Türkçe</option><option value="en">English</option></select></label><label class="bk-crm-filter" data-compact-option hidden><span>'+esc(t('Belge kaynağı','Document source'))+'</span><select data-report-source><option value="all">'+esc(t('%100 proforma öncelikli','100% proforma preferred'))+'</option><option value="pi">'+esc(t('Yalnız %100 proforma','100% proforma only'))+'</option></select></label></div><div data-report-details></div>';
  const mode=target.querySelector('[data-report-style]'),language=target.querySelector('[data-report-language]'),source=target.querySelector('[data-report-source]'),detail=target.querySelector('[data-report-details]');
  language.value=window.BKI18n?.lang()==='en'?'en':'tr';
  const repaint=()=>{const compact=mode.value==='compact';detail.hidden=compact;detail.style.display=compact?'none':'';target.querySelectorAll('[data-compact-option]').forEach(x=>{x.hidden=!compact;x.style.display=compact?'':'none'})};
  mode.addEventListener('change',repaint);repaint();
  setupReportChoices(detail,salesExportOptions(),format=>go(format,{compact:mode.value==='compact',lang:language.value,onlyPI:source.value==='pi'}),dialog);
 }
 function selectedOptions(el){return new Set([...el.querySelectorAll('input[data-report-section]:checked')].map(x=>x.value))}
 function setupReportChoices(target,options,go,dialog){
  target.innerHTML='<h3>'+esc(t('Raporda yer alacak bölümler','Include in report'))+'</h3><div class="bk-report-section-options">'+options.map(([id,label,on])=>'<label class="bk-report-section-option"><input type="checkbox" data-report-section value="'+esc(id)+'"'+(on?' checked':'')+'>'+esc(label)+'</label>').join('')+'</div>';
  dialog.querySelectorAll('[data-format]').forEach(b=>b.onclick=()=>{try{if(!session?.user?.id)return;go(b.dataset.format)}catch(err){toast(t('Rapor oluşturulamadı: ','Report failed: ')+err.message)}});
 }
 function deliverReport(r,format,owner,allowedCheck){
  if(session?.user?.id!==owner||!allowedCheck())return;
  if(!r.sections.length&&!r.salesChart)throw Error(t('En az bir dolu rapor bölümü seçin.','Select at least one non-empty section.'));
  const art=artwork();if(format==='xlsx'){download(window.BK.makeDocBook(asModels(r,art)),r.title+' - '+r.date+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');close();toast(t('Rapor indirildi.','Report downloaded.'))}
  else{const html=printable(r,art);close();window.BK.openDocumentPrint(html,r.title+' - '+r.date+'.pdf',false,()=>session?.user?.id===owner&&allowedCheck())}
 }
 function exportSalesSnapshot(s,format,choices,options={}){
  if(!s?.valid||!canSales())throw Error(t('Tarih ve sipariş aralığını kontrol edin.','Check the date and order range.'));
  if(options.compact){
   const r=compactSalesReport(s,options.lang,options.onlyPI),owner=session.user.id,filename=r.title+' - '+r.date;
   if(format==='xlsx'){download(window.BK.makeDocBook(compactSalesModels(r)),filename+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');close();toast(t('Rapor indirildi.','Report downloaded.'))}
   else{const html=compactSalesHTML(r);close();window.BK.openDocumentPrint(html,filename+'.pdf',false,()=>session?.user?.id===owner&&canSales())}
   return;
  }
  const selected=selectedOptions(choices),x=salesSections(s),p=salesPlanSections(s),summary=salesExecutiveSections(s);
  const sections=[...(selected.has('overview')?[summary[0]]:[]),...(selected.has('tonnage')?[x.tonnage]:[]),...(selected.has('orders')?[x.orders]:[]),...(selected.has('products')?[x.products]:[]),...(selected.has('months')?[x.months]:[]),...(selected.has('companies')?[x.companies]:[]),...(selected.has('countries')?[x.countries]:[]),...(selected.has('lines')?[x.lines]:[]),...(selected.has('reconcile')?[x.productTotals]:[]),...(selected.has('review')?[p.loaded,p.fields,p.groups,p.other,p.boundary,p.informational]:[])].filter(y=>y.rows.length);
  const names=scopeNames(s,state.customers||[]);
  const scope=[s.from||t('Başlangıç','Beginning'),s.to||t('Tüm tarihler','All dates'),s.f.country?(names.country||s.f.country):t('Tüm ülkeler','All countries'),s.f.customer?(names.customer||s.f.customer):t('Tüm firmalar','All companies'),s.f.currency||t('Tüm dövizler','All currencies')];
  if(s.range.active)scope.push(t('Sipariş aralığı','Order range')+' '+(s.range.ordered.find(r=>r.id===s.f.orderFrom)?.ref||t('Başlangıç','Beginning'))+' – '+(s.range.ordered.find(r=>r.id===s.f.orderTo)?.ref||t('Son kayıt','Last record')));
  const r={kind:'sales',title:t('Satış Raporu','Sales Report'),date:localDate(),preparedBy:preparedBy(),scope:scope.join(' · '),sections,salesChart:format==='pdf'&&selected.has('chart')?salesExecutiveData(s).map(g=>window.BKCharts?.render(salesTrendConfig(g,true))||'').join(''):'',notes:[t('Kesin siparişler esas alınır. Tamamlanan/arşiv ile aktif kesin siparişler ayrıdır; tahsilat değildir. Eksik miktarlar toplama dahil edilmez. Sipariş aralığı seçildiğinde eşleşmeyen kayıtlar kapsam dışıdır.','Confirmed orders only. Completed/archive and active confirmed orders are separated; not collections. Missing quantities are excluded. Unmatched records are outside a selected order range.')]};
  deliverReport(r,format,session.user.id,canSales);
 }
 function chooseSalesExport(format){
  if(document.getElementById('bkReportDialog'))return;
  const el=document.createElement('dialog');el.id='bkReportDialog';el.className='bk-confirm-dialog';el.style.width='min(680px,calc(100vw - 28px))';
  el.innerHTML='<div class="bk-confirm-head"><h2>'+esc(t('Rapor içeriği','Report content'))+'</h2><button class="btn" data-close>×</button></div><div class="bk-confirm-body"></div><div class="bk-confirm-foot"><button class="btn" data-close>'+esc(t('Vazgeç','Cancel'))+'</button><button class="btn primary" data-format="'+format+'">'+esc(t('Rapor oluştur','Generate report'))+'</button></div>';
  el.querySelectorAll('[data-close]').forEach(x=>x.onclick=close);el.addEventListener('cancel',e=>{e.preventDefault();close()});
  const owner=session.user.id,choices=el.querySelector('.bk-confirm-body');setupSalesReportChoices(choices,(f,options)=>{if(session?.user?.id!==owner)return;exportSalesSnapshot(salesSnapshot(),f,choices,options)},el);
  document.body.append(el);el.showModal();
 }
 function salesPageHTML(){
  const s=salesSnapshot();if(!s)return '';const {f,m,included}=s,tr=t,sec=f.view==='products'?salesSections(s):null;
  const option=(v,label,val)=>'<option value="'+esc(v)+'"'+(v===val?' selected':'')+'>'+esc(label)+'</option>';
  const select=(k,label,opts)=>'<label class="bk-crm-filter"><span>'+esc(label)+'</span><select data-bk-sales-filter="'+k+'">'+opts.map(([v,l])=>option(v,l,f[k])).join('')+'</select></label>';
  const options=(arr,get,label)=>[...new Map(arr.filter(x=>get(x)).map(x=>[get(x),label(x)])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'tr'));
  const all=reportScopeRows(m,state.customers||[]),any=tr('Tümü','All'),currencies=reportCurrencyOptions(m,f),countries=options(all,r=>geoKey(r.country),r=>r.country),companies=reportCustomerOptions(all,f.country);
  const metric=(l,v,kind='')=>'<div class="bk-sales-kpi '+esc(kind)+'"><small>'+esc(l)+'</small><strong>'+esc(v)+'</strong></div>';
  const amounts=[...new Set(included.map(r=>r.currency))].sort().map(c=>{const a=included.filter(r=>r.currency===c);return metric(tr('Satış toplamı','Sales total')+' · '+(c||tr('Belirsiz','Unknown')),saleFmt(knownSum(a,'sale')),'bk-sales-kpi-primary')}).join('')||metric(tr('Satış toplamı','Sales total'),'—','bk-sales-kpi-primary');
  const btn=(k,label,primary=false)=>'<button type="button" class="btn'+(primary?' primary':'')+'" data-bk-sales-action="'+k+'">'+esc(label)+'</button>';
  const tbl=(s,key,columns,links)=>'<section class="card bk-crm-detail-section"><h3>'+esc(s.title)+'</h3><div class="tablewrap"><table data-bk-grid-key="'+key+'" data-bk-grid-columns="'+columns+'"><thead><tr>'+s.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+(s.rows.length?s.rows.map((r,i)=>'<tr>'+r.map((v,j)=>'<td>'+((j===0&&links?.[i])?'<button type="button" class="btn tiny" data-bk="'+esc(links[i].kind)+'" data-bkid="'+esc(links[i].id)+'">'+esc(v)+'</button>':esc(typeof v==='number'?saleFmt(v):v))+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+s.headers.length+'">'+esc(tr('Kayıt yok','No records'))+'</td></tr>')+'</tbody></table></div></section>';

  const viewOptions=[['summary',tr('Genel özet','Overview')],['companies',tr('Firmalar','Companies')],['countries',tr('Ülkeler','Countries')],['orders',tr('Tüm siparişler','All orders')],['products',tr('Ürünler ve fiyatlar','Products & prices')],['missing',tr('Eksik siparişler','Missing orders')+' ('+(s.missing.length+s.loadedMissing.length)+')']];
  const body=f.view==='companies'?salesDimensionHTML(s,'customer'):f.view==='countries'?salesDimensionHTML(s,'country'):f.view==='orders'?salesOrderTable(s.dated):f.view==='products'?tbl(sec.tonnage,'sales-tonnage','!product,orders,!known-tonnes,completed,active,share')+tbl(sec.products,'sales-products','!product,!currency,orders,weight,!sales,priced')+salesTotalsHTML(included)+tbl(sec.lines,'sales-lines','!reference,date,!company,country,!product,weight,quantity,unit,!currency,price,amount')+tbl(sec.productTotals,'sales-product-totals','!currency,weight,product,extras,discounts,line-total,!order-total,difference,known'):f.view==='missing'?salesPlanHTML(s):salesExecutiveHTML(s)+tbl(tonnageSection(included),'sales-tonnage','!product,orders,!known-tonnes,completed,active,share')+salesOrderTable(included,5,tr('Son siparişler','Recent orders'));
  return '<div id="bkCrmSalesReport" class="bk-crm-profile bk-sales-dashboard"><div class="card bk-sales-filter-card"><div class="toolbar bk-crm-filters" style="margin:0">'+select('period',tr('Dönem','Period'),[...reportYears(m),['1',tr('Son 1 ay','Last month')],['3',tr('Son 3 ay','Last 3 months')],['6',tr('Son 6 ay','Last 6 months')],['12',tr('Son 1 yıl','Last year')],['24',tr('Son 2 yıl','Last 2 years')],['all',tr('Tüm zamanlar','All time')],['custom',tr('Özel dönem','Custom period')]])+(f.period==='custom'?['from','to'].map((k,i)=>'<label class="bk-crm-filter"><span>'+esc(i?tr('Bitiş','End'):tr('Başlangıç','Start'))+'</span><input type="date" data-bk-sales-filter="'+k+'" value="'+esc(f[k])+'"></label>').join(''):'')+select('country',tr('Ülke','Country'),[['',any],...countries])+select('customer',tr('Firma','Company'),[['',any],...companies])+select('currency',tr('Döviz','Currency'),[['',any],...currencies])+select('orderFrom',tr('İlk sipariş','First order'),[['',tr('Başlangıç','Beginning')],...s.range.ordered.map(r=>[r.id,[r.date,r.orderNo?'#'+r.orderNo:'',r.ref||r.id,r.customer].filter(Boolean).join(' · ')])])+select('orderTo',tr('Son sipariş','Last order'),[['',tr('Son kayıt','Last record')],...s.range.ordered.map(r=>[r.id,[r.date,r.orderNo?'#'+r.orderNo:'',r.ref||r.id,r.customer].filter(Boolean).join(' · ')])])+'<div class="bk-crm-actions">'+btn('reset',tr('Temizle','Reset'))+btn('xlsx',tr('Excel raporu','Excel report'),true)+btn('pdf',tr('PDF raporu','PDF report'))+'</div></div><p class="bk-crm-stats-note">'+esc((s.from||tr('Başlangıç','Beginning'))+' – '+(s.to||tr('Tüm tarihler','All dates')))+'</p></div>'+(!s.valid?'<p class="bk-feed-warning">'+esc(tr('Tarih ve sipariş aralığını kontrol edin.','Check the date and order range.'))+'</p>':'')+'<div class="bk-sales-kpis">'+amounts+metric(tr('Net ton','Net tonnes'),saleFmt(knownSum(included,'qty')===null?null:knownSum(included,'qty')/1000))+metric(tr('Firma','Companies'),new Set(included.filter(r=>r.customer).map(saleKey)).size)+'<button type="button" class="bk-sales-kpi bk-sales-kpi-missing" data-bk-sales-action="view:missing"><small>'+esc(tr('Eksik sipariş','Missing orders'))+'</small><strong>'+esc(s.missing.length+s.loadedMissing.length)+'</strong></button></div><div class="tabs bk-sales-tabs">'+viewOptions.map(([k,label])=>btn('view:'+k,label,f.view===k)).join('')+'</div>'+body+'</div>'
 }
 document.addEventListener('change',e=>{const el=e.target.closest?.('#bkCrmSalesReport [data-bk-sales-filter]');if(!el||!session?.user?.id||!canSales()||salesFilters?.owner!==session.user.id)return;const k=el.dataset.bkSalesFilter;if(!['period','from','to','country','customer','currency','orderFrom','orderTo'].includes(k))return;e.stopImmediatePropagation();if(k==='period'&&el.value==='custom'){const p=salesPeriod(localDate(),salesFilters.period);salesFilters.from=p[0];salesFilters.to=p[1]}changeSalesScope(salesFilters,k,el.value,salesSnapshot().m,state.customers||[]);render()},true);
 function drillSalesScope(f,kind,value,country,m,customers){
  if(kind==='country'){changeSalesScope(f,'country',value,m,customers);f.view='companies';return}
  f.country=country||selectedCountry(reportScopeRows(m,customers),value);changeSalesScope(f,'customer',value,m,customers);f.view='orders';
 }
 document.addEventListener('click',e=>{const drill=e.target.closest?.('#bkCrmSalesReport [data-bk-sales-company-orders],#bkCrmSalesReport [data-bk-sales-country]');if(drill&&session?.user?.id&&canSales()&&salesFilters?.owner===session.user.id){e.preventDefault();e.stopImmediatePropagation();if(drill.hasAttribute('data-bk-sales-country')){drillSalesScope(salesFilters,'country',drill.dataset.bkSalesCountry,'',salesSnapshot().m,state.customers||[])}else{drillSalesScope(salesFilters,'customer',drill.dataset.bkSalesCompanyOrders,drill.dataset.bkSalesCompanyCountry,salesSnapshot().m,state.customers||[])}render();return}const company=e.target.closest?.('#bkCrmSalesReport [data-bk-sales-company]');if(company&&session?.user?.id&&canSales()&&salesFilters?.owner===session.user.id){e.preventDefault();e.stopImmediatePropagation();drillSalesScope(salesFilters,'customer',company.dataset.bkSalesCompany,company.dataset.bkSalesCompanyCountry,salesSnapshot().m,state.customers||[]);render();return}const el=e.target.closest?.('#bkCrmSalesReport [data-bk-sales-action]');if(!el||!session?.user?.id||!canSales()||salesFilters?.owner!==session.user.id)return;e.preventDefault();e.stopImmediatePropagation();const a=el.dataset.bkSalesAction;
 if(a==='reset'){salesFilters=null;render();return}if(a==='clear-country'){salesFilters.country='';salesFilters.customer='';salesFilters.orderFrom=salesFilters.orderTo='';render();return}if(a.startsWith('view:')){salesFilters.view=a.slice(5);render();return}
 if(!['xlsx','pdf'].includes(a))return;const s=salesSnapshot();if(!s?.valid){toast(t('Tarih aralığını kontrol edin.','Check the date range.'));return}
 chooseSalesExport(a);
 },true);

 window.BKReports={freightTrendModel,freightTrendSections,freightTrendHTML,compactSalesReport,compactSalesHTML,compactSalesModels,productTonnage,salesRange,tonnageSection,salesPageHTML,salesModel,salesPeriod,salesOrderTable,salesDimensionHTML,salesExecutiveData,salesExecutiveSections,salesLineTotals,salesSourceGroups,allowed,open,close,build,financialRows,analyticsRows,summarizeAnalytics,groupedAnalytics,rankedProducts,openAnalytics,matchCustomer,asModels,printable,portraitSections};
})();
