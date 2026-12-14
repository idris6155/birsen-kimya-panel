/* Birsen · examples are fictional and displayed only in the tutor's shadow tree. */
(()=>{
 if(!window.BK?.helpContext||!window.BKHelp||!window.birsenTutor)return;
 const ctx=()=>window.BK.helpContext(), key=()=>JSON.stringify(ctx());
 const examples={productSearch:'Demo Premiks',vaultPass:'••••••••',docCustomer:'Demo Yem Ltd.',reference:'DEMO-01',incoterm:'CIF',qty:'26000',bag:'25 kg',packageKg:'25',loadingPort:'Mersin',blType:'Original B/L',freightRevenue:'2400',freightCost:'2100',paid:'14950',hs12:'XXXX.XX.XX.XX.XX',company:'Demo Yem Ltd.',etd:'10.12.2026',price:'2100',date:'03.12.2026',pack:'1050',lowerFull:'2',pending:'5',receivedPackages:'2',person:'Deniz Örnek',nextContact:'18.12.2026',customerId:'Demo Yem Ltd.',probability:'60',name:'Demo Premiks',port:'APAPA',program:'Demo portal',url:'https://example.org'};
 const custom={
 home:[0,1,['','Takip görevini tanımla','DEMO-01 · Booking teyidi','Sipariş referansını ekle. Böylece ertesi gün hangi rezervasyon için arama yapacağını bilirsin.'],2,3],
 orders:[['[data-filter=search]','Önce mevcut siparişi ara','DEMO-01','Kesin sipariş kaydedilince lojistik kaydı otomatik oluşur. Aynı siparişi iki kez açmamak için referansı ara.'],0,['','Varış limanı','Apapa','Bağımsız bir yük için ülkeyi ve teklifin geçerli olduğu limanı seç.'],['','Tahmini hareket · ETD','10.12.2026','Gemi kalkışını booking belgesinden al. Yükleme tarihi ile karıştırma.'],['','Transit süre','25 gün','Örnekte 4 Ocak 2027 tahmini varış günüdür. Teslim için ayrıca teyit bekle.'],3],
 quotes:[0,1,['','Ekipman','40 HC','Aynı liman için aynı konteyner tipindeki teklifleri karşılaştır.'],['','Konteyner başı fiyat','2.100 USD','İki konteynerin baz navlunu 4.200 USD olur. Yerel masrafları ve geçerlilik gününü ayrıca kontrol et.'],2,4],
 labels:[0,['','Rulo kapasitesi','1050','Bir tam rulodaki etiket adedini ambalajdan kontrol et.'],['','Tam rulo','3','Üç tam beyaz rulo 3.150 etiket eder. Açık rulodaki etiketleri ayrıca say.'],['','Yoldaki rulo','5','Henüz teslim alınmayan siparişi kullanılabilir stoka ekleme.'],2],
 crm:[0,['','Firma','Demo Yem Ltd.','Sonraki görüşmeleri aynı kartta tutmak için önce mükerrer kayıt kontrolü yap.'],['','Sonraki takip','18.12.2026','Teklif gönderildiyse yanıtı ne zaman soracağını planla.'],1,2],
 products:[0,1,['','Ambalaj','25 kg','26 tonluk bir siparişte 1.040 çuval gerekir. Ürün kartıyla etiketin aynı olduğunu doğrula.'],2,4,5],
 productDetail:[0,['','Belge sürümü','Demo · Rev. 02','Eski belgeyi yanlışlıkla göndermemek için ürün kodu ve revizyonu karşılaştır.'],1,2,4],
 documents:[0,['','Müşteri','Demo Yem Ltd.','Belge başlığında alıcının resmî unvanını kullan.'],['','Referans','DEMO-01','Tekliften sevkiyata kadar bu numara üzerinden takip et.'],['','Net miktar · kg','26000','26 ton için kilogram alanına 26000 gir.'],2,4,6],
 proforma:[0,['[data-df="reference"]','Teklif referansı','DEMO-01','Müşteri onayı geldiğinde doğru teklifi bulmak için benzersiz bir numara kullan.'],['[data-ik="qty"]','Net kg','26000','Sipariş miktarını kilogram cinsinden gir.'],['[data-ik="price"]','Satış / kg','1,15','26.000 kg için ürün bedeli 29.900 USD olur. Ek masrafları ayrıca kontrol et.'],2],
 items:[0,1,['[data-ik="price"]','Birim satış fiyatı','1,15','Ton fiyatı 1.150 USD ise kilogram başına 1,15 USD gir. 26 ton için satır toplamı 29.900 USD olur.'],3,4],
 shipping:[0,['[data-df="packageKg"]','Paket neti · kg','25','26.000 kg ÷ 25 kg = 1.040 çuval. Brüt ağırlığa ambalaj darasını da ekle.'],1,2,3],
 profit:[1,2,3,['','Navlun farkını oku','300 USD','2.400 USD tahsilat kaleminden 2.100 USD maliyeti düş. Bu fark siparişin toplam kârını göstermez.'],4],
 output:[0,['','Belge eşleştirme','DEMO-01','Fatura ve çeki listesinde müşteri, referans, net miktar ve ambalaj adedini karşılaştır.'],2,3,4,5],
 health:[0,1,['','Kontrol notu','GTİP teyidi bekleniyor','X işaretleri yer tutucudur. Doğrulanmış kod ve firma bilgileri olmadan başvuruyu tamamlama.'],2,4,5],
 settings:[0,1,['','Yedek kontrolü','Demo · 14 Aralık','Yedeğin tarihini ve kapsamını kontrol et. Dosyayı yalnızca yetkili kişilerin erişebildiği yerde sakla.'],2],
 audit:[0,['','Örnek kayıt','DEMO-01 · Güncelleme','İşlem zamanı ve kayıt referansı üzerinden hangi değişikliği inceleyeceğini belirle.'],1,2],
 help:[0,['','Öğrenme hedefi','Lojistik · ETD ve ETA','İlgili sayfayı aç. Ünlem simgesi alanın amacını, Örnek işlem düğmesi uygulama sırasını gösterir.'],1,2],
 shortcuts:[1,['','Adres','https://example.org','Kısayola parolalı bağlantı veya oturum anahtarı ekleme.'],2]
 };
 const subsections={
 contacts:['Forwarder rehberi','Navlun isteyeceğin kişinin firma ve iletişim bilgilerini birlikte tut.',['[data-action="add-contact"]','Yeni iletişim aç','','Aynı firmadan iki kişiye yanlışlıkla teklif isteği göndermemek için önce rehberi kontrol et.'],['','Firma','Demo Lojistik','Forwarder ile gemi hattını ayrı takip et.'],['','E-posta','navlun@example.org','Teklif talebini göndermeden önce alıcının güncel kurumsal adresini doğrula.']],
 opportunities:['Satış fırsatları','Beklenen satışı ve takip tarihini izle.',['[data-bk="new-opportunity"]','Yeni fırsat aç','','Kesinleşmemiş bir satış stok veya sevkiyat oluşturmamalı.'],['','Müşteri','Demo Yem Ltd.','Raporun doğru firmada görünmesi için mevcut kartı seç.'],['','Tutar','10.000 USD','Müşteriye verilen teklif tutarını para birimiyle kontrol et.'],['','Olasılık','%60','Bu örnekte ağırlıklı beklenti 6.000 USD olur. Kesin sipariş için müşteri teyidi bekle.']],
 activities:['Görüşme kaydı','Konuşmanın sonucunu bir sonraki işe bağla.',['[data-bk="new-activity"]','Görüşme ekle','','Kişi ve firma kartını kontrol et.'],['','Görüşme özeti','Numune talep edildi','Karşı tarafın ne istediğini ve verdiğin sözü kısa yaz.'],['','Sonraki takip','18.12.2026','Numune gönderildikten sonra teslim bilgisini doğrula.']],
 followups:['Takip listesi','Geciken veya yaklaşan görüşmeleri önceliklendir.',['.bk-crm-filters','Takip tarihine bak','','Önce vadesi geçen kayıtları incele.'],['','Takip konusu','DEMO-01 · Fiyat teyidi','Teklif referansını görüşme notuyla eşleştir.'],['[data-bk="new-activity"]','Sonucu görüşmeye ekle','','Yanıt gelmediyse yeni bir takip günü belirle.']],
 prospects:['Aday müşteriler','Araştırma bilgisini doğrulayıp müşteri kartına taşı.',['.bk-crm-filters','Aday firmayı ara','','Aynı unvanla açılmış bir kart varsa bağlantıları kontrol et.'],['','Firma','Demo Yem Ltd.','Resmî unvanı ve ülkeyi kaynağından teyit et.'],['','Kaynak','Fuar görüşmesi','İlk temasın nerede yapıldığını belirt.']]
 };
 function lesson(){
  const c=ctx(),h=window.BKHelp;
  const doc=c.page==='documents'&&c.hasDraft&&!c.drawerType;
  const tab=doc&&(c.purpose==='proforma'?'proforma':c.docTab);
  const g=tab&&h.docGuides[tab]||h.selectedGuide(c);
  const id=c.drawerType?'drawer':tab||(c.page==='products'&&c.productDetail?'productDetail':c.page);
  const sub=!c.drawerType&&subsections[c.page==='crm'?c.crmTab:c.page==='quotes'?c.quotesTab:''];
  if(sub)return {title:sub[0],intro:sub[1],steps:sub.slice(2),result:sub.at(-1)[3]};
  const slots=custom[id]||g.steps.map((_,i)=>i);
  const steps=slots.map(n=>{
   if(Array.isArray(n))return n;
   const x=g.steps[n];if(!x)return null;
   const k=x.target.match(/(?:^#|\[.*?=")(\w+)/)?.[1];
   let v=Object.hasOwn(examples,k)?examples[k]:'';
   if(c.drawerType==='products')v=k==='pack'?'25 kg':k==='price'?'1,15':v;
   if(['quotes','contacts'].includes(c.drawerType)&&k==='company')v='Demo Lojistik';
   return [(c.drawerType?'#drawerRoot ':'')+x.target,x.title,v,x.body]
  }).filter(Boolean);
  return {title:g.title,intro:g.intro,result:[g.finish,g.check?.[0]].filter(Boolean).join(' '),steps}
 }
 const canAdvance=()=>{const c=ctx();return !c.drawerType&&!(c.page==='documents'&&c.hasDraft)&&!c.productDetail};
 const tutor=birsenTutor({context:key,getLesson:lesson,canAdvance,after:()=>{
  if(!canAdvance())return;
  const pages=[...new Set([...document.querySelectorAll('#nav [data-page]')].filter(x=>!x.disabled&&!x.hidden).map(x=>x.dataset.page).filter(x=>BKHelp.pageGuides[x]&&x!=='shortcuts'))];
  const next=pages[(pages.indexOf(ctx().page)+1)%pages.length];
  if(next){navigate(next);requestAnimationFrame(()=>{if(ctx().page===next)tutor.start()})}
 }});
 const css=document.createElement('style');css.textContent='.bk-header-identity>.play12{margin-inline:5px}.drawer-head .play12{flex-shrink:0}@media(max-width:760px){.play12 .tour12:not(.tip12){padding:5px;font-size:11px}.drawer-head{flex-wrap:wrap}.bk-header-identity .play12{margin:0}}@media print{.play12{display:none!important}}';document.head.append(css);
 function decorate(){
  const mount=(el,where)=>{
   if(!el||el.parentElement.querySelector(':scope>.play12'))return;
   const tmp=document.createElement('div');tutor.install(tmp);el[where](tmp.firstChild)
  };
  mount(document.querySelector('#crumb')?.parentElement,'after');
  mount(document.querySelector('#drawerRoot .bk-page-help'),'before')
 }
 const drawer=document.getElementById('drawerRoot');
 if(drawer)new MutationObserver(decorate).observe(drawer,{childList:true,subtree:true});
 window.BKTours={schedule:()=>requestAnimationFrame(decorate),stop:tutor.stop};decorate()
})();
