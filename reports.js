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
 const confirmed=d=>!d.__example&&(d.purpose==='order'||(!!d.archivedAt&&d.purpose!=='proforma'));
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
  return section(t('Kesin siparişler · Para birimi bazında','Confirmed orders · By currency'),[t('Para birimi','Currency'),t('Sipariş','Orders'),t('Bilinen satış toplamı','Known sales'),t('Satış hesaplanan','Sales known'),t('Bilinen kâr','Known profit'),t('Kâr hesaplanan','Profit known'),t('Kâr marjı (%)','Profit margin (%)'),t('Bilinen kalan alacak','Known receivables')],financialRows(docs).map(g=>[g.currency,g.orders,g.sales,g.salesKnown,g.profit,g.profitKnown,g.margin,g.outstanding]));
 }
 const financialNote=()=>t('Satış ve kâr yalnızca hesaplanabilir kesin siparişlerden gelir. Eksik maliyet sıfır kabul edilmez. Para birimleri toplanmaz. Marj, yalnızca kârı hesaplanan siparişlerden hesaplanır.','Sales and profit include calculable confirmed orders only. Missing costs are not treated as zero. Currencies are not combined. Margin uses only orders with calculated profit.');
 function build(k){
  if(!allowed(k))throw Error(t('Bu rapor için yetkiniz yok.','You do not have access to this report.'));
  const s=state, sections=[],notes=[],orders=sort(s.orders||[],'company'), quotes=[...(s.quotes||[])].sort((a,b)=>str(a.country).localeCompare(str(b.country),'tr')||str(a.port).localeCompare(str(b.port),'tr')||str(a.date).localeCompare(str(b.date))), contacts=sort(s.contacts||[],'company'),labels=sort(s.labels||[],'color'), customers=canSales()?sort(s.customers||[],'company'):[],documents=canSales()?(s.documents||[]).filter(d=>!d.__example):[],completed=documents.filter(confirmed);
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
   sections.push(summary([[tr('Toplam teklif','Total quotes'),quotes.length],[tr('Liman','Ports'),s.ports.length],[tr('Forwarder firma','Forwarder companies'),new Set(quotes.map(x=>key(x.company)).filter(Boolean)).size],[tr('Adedi belirtilmeyen teklif','Quotes without quantity'),quotes.filter(q=>quoteParts(q).count===null).length]]));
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
  return {kind:k,title:titleFor(k),sections,notes,date:localDate()};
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
  for(const s of sections){
   if(s.headers.length<=6){result.push(s);continue}
   const first=String(s.headers[0]||''),second=String(s.headers[1]||'');
   const keys=/^(#|No\.?|Referans|Reference)$/i.test(first)||/para birimi|currency/i.test(second)?[0,1]:[0];
   const rest=Array.from({length:s.headers.length},(_,i)=>i).filter(i=>!keys.includes(i)),chunk=6-keys.length,parts=Math.ceil(rest.length/chunk);
   for(let i=0;i<parts;i++){const indices=[...keys,...rest.slice(i*chunk,(i+1)*chunk)];result.push({...s,title:s.title+' · '+t('Bölüm','Part')+' '+(i+1)+'/'+parts,headers:indices.map(j=>s.headers[j]),rows:s.rows.map(row=>indices.map(j=>row[j])),totals:[]})}
  }
  return result;
 }
 function asModels(r,art){
  return portraitSections(r.sections).map((s,i)=>({kind:'report',title:r.title,sheet:String(i+1)+' '+s.title.slice(0,27),number:'RPT-'+r.date,date:r.date,dateLabel:t('Tarih','Date'),seller:'BİRSEN KİMYA',sellerDetails:t('Dış Ticaret Merkezi · Dahili rapor','Foreign Trade Centre · Internal report'),logo:art.logo,rightLogo:art.gmp,stamp:null,meta:[[t('Kapsam','Scope'),t('Tüm kayıtlar','All records')]],sections:[s],notes:i===0?r.notes.map(x=>[t('Not','Note'),x]):[],signatureLabel:t('Dahili rapor · imzasız','Internal report · unsigned'),landscape:false,draft:false}));
 }
 function safeImage(a){return a?'data:'+a.mime+';base64,'+a.data:''}
 function printable(r,art){
  const cell=v=>typeof v==='number'?new Intl.NumberFormat(window.BKI18n?.locale?.()||'tr-TR',{maximumFractionDigits:3}).format(v):txt(v);
  const header='<div class="logos">'+(art.logo?'<img class="logo" src="'+esc(safeImage(art.logo))+'" alt="Birsen Kimya">':'<span>BİRSEN KİMYA</span>')+(art.gmp?'<img class="gmp" src="'+esc(safeImage(art.gmp))+'" alt="GMP+">':'<span></span>')+'</div>';
  const content=portraitSections(r.sections).map(s=>'<section><h2>'+esc(s.title)+' <small>'+s.rows.length+' '+esc(t('satır','rows'))+'</small></h2><table><thead><tr>'+s.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+(s.rows.length?s.rows.map(row=>'<tr>'+row.map(v=>'<td'+(typeof v==='number'?' class="numeric"':'')+'>'+esc(cell(v))+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+s.headers.length+'">'+esc(t('Kayıt yok','No records'))+'</td></tr>')+'</tbody></table></section>').join('');
  return '<!doctype html><html lang="'+(window.BKI18n?.lang()==='en'?'en':'tr')+'"><head><meta charset="utf-8"><title>'+esc(r.title+' - '+r.date)+'</title><style>@page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{margin:0;color:#182d3d;background:white;font:10px/1.4 Arial,sans-serif}main{width:100%;max-width:190mm;margin:0 auto;padding:0}.logos{height:19mm;display:flex;align-items:center;justify-content:space-between}.logo{width:44mm;height:16mm;object-fit:contain;object-position:left}.gmp{width:19mm;height:16mm;object-fit:contain;object-position:right}.heading{border-bottom:2px solid #d75a24;padding:3mm 0;margin:0 0 4mm}h1{font-size:20px;margin:0 0 2mm}h2{font-size:13px;margin:4mm 0 1.5mm;break-after:avoid}small{font-size:10px;color:#526777;font-weight:normal}table{width:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 3mm;break-inside:auto}thead{display:table-header-group}th,td{border:1px solid #d2dde4;padding:4px 5px;vertical-align:top;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere}th{background:#243f52;color:white;font-weight:700}th:first-child{width:23%}th:only-child{width:auto}tbody tr:nth-child(even){background:#f0f4f7}tr{break-inside:avoid}td.numeric{text-align:right;font-variant-numeric:tabular-nums}.note{background:#f5f7fa;border-left:3px solid #d75a24;padding:6px 9px;white-space:pre-wrap;overflow-wrap:anywhere}.foot{height:20mm;display:flex;justify-content:flex-end;align-items:flex-end;color:#526777;font-size:9px}.toolbar{position:sticky;top:0;padding:12px;background:#edf3f6;text-align:right;margin:0 0 10px}.toolbar button{padding:8px 15px;font:600 13px Arial;background:#bd471f;color:white;border:0;border-radius:6px;cursor:pointer}@media print{.toolbar{display:none}body,th,td{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><div class="toolbar"><button onclick="window.print()">'+esc(t('Yazdır / PDF olarak kaydet','Print / Save as PDF'))+'</button></div><main>'+header+'<div class="heading"><h1>'+esc(r.title)+'</h1><small>'+esc(t('Tüm kayıtlar · Dahili rapor · ','All records · Internal report · ')+r.date)+'</small></div>'+r.notes.map(x=>'<p class="note">'+esc(x)+'</p>').join('')+content+'<div class="foot">'+esc(t('BİRSEN KİMYA · Dahili rapor · İmzasız','BİRSEN KİMYA · Internal report · Unsigned'))+'</div></main></body></html>';
 }
 function close(){const el=document.getElementById('bkReportDialog');if(el?.open)el.close();el?.remove()}
 function open(k){
  if(!allowed(k)||saveBusy||document.getElementById('bkReportDialog'))return;
  const el=document.createElement('dialog');el.id='bkReportDialog';el.className='bk-confirm-dialog';el.setAttribute('aria-labelledby','bkReportTitle');
  el.innerHTML='<div class="bk-confirm-head"><span class="bk-confirm-icon">'+ico('file')+'</span><h2 id="bkReportTitle">'+esc(titleFor(k))+'</h2><button type="button" class="btn" data-close aria-label="'+esc(t('Kapat','Close'))+'">×</button></div><div class="bk-confirm-body"><p>'+esc(t('Rapor, veri tabanından yüklenen tüm kayıtları içerir. Eksik bilgiler boş bırakılır; farklı para birimleri ayrı hesaplanır. PDF dikey A4 yazdırma önizlemesinden kaydedilebilir. Geniş tablolar, kayıt kimlikleri korunarak bölümlere ayrılır. Excel düzenlenebilir olarak indirilir.','The report includes all records loaded from the database. Missing values remain blank; currencies are calculated separately. Save PDF from the A4 portrait print preview. Wide tables are split into sections with identifying columns repeated. Excel is editable.'))+'</p><p style="margin-top:12px;color:var(--muted)">'+esc(t('Dahili yönetim raporuna kaşe/imza basılmaz. Şifre kasası içeriği raporlara dahil değildir.','Internal management reports are unsigned. Vault contents are not included.'))+'</p></div><div class="bk-confirm-foot"><button type="button" class="btn" data-close autofocus>'+esc(t('Vazgeç','Cancel'))+'</button><button type="button" class="btn" data-format="xlsx">'+esc(t('Excel indir','Download Excel'))+'</button><button type="button" class="btn primary" data-format="pdf">'+esc(t('PDF raporu','PDF report'))+'</button></div>';
  el.querySelectorAll('[data-close]').forEach(x=>x.onclick=close);el.addEventListener('cancel',e=>{e.preventDefault();close()});el.addEventListener('close',()=>el.remove(),{once:true});
  const uid=session.user?.id;
  el.querySelectorAll('[data-format]').forEach(b=>b.onclick=()=>{if(!allowed(k)||session.user?.id!==uid){close();return}try{
   const r=build(k),art=artwork(),format=b.dataset.format;if(format==='xlsx'){download(window.BK.makeDocBook(asModels(r,art)),r.title+' - '+r.date+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');close();toast(t('Rapor indirildi.','Report downloaded.'))}
   else{const html=printable(r,art),filename=r.title+' - '+r.date+'.pdf';close();window.BK.openDocumentPrint(html,filename,false,()=>allowed(k)&&session?.user?.id===uid)}
  }catch(err){toast(t('Rapor oluşturulamadı: ','Report could not be generated: ')+err.message)}});
  document.body.appendChild(el);el.showModal();
 }
 window.BKReports={allowed,open,close,build,financialRows,matchCustomer,asModels,printable,portraitSections};
})();
