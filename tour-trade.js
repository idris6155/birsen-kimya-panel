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
 help:[0,['','Öğrenme hedefi','Lojistik · ETD ve ETA','İlgili sayfayı aç. Bilgi simgesi alanın amacını, Örnek işlem düğmesi uygulama sırasını gösterir.'],1,2],
 shortcuts:[1,['','Adres','https://example.org','Kısayola parolalı bağlantı veya oturum anahtarı ekleme.'],2]
 };
 const subsections={
 contacts:['Forwarder rehberi','Navlun isteyeceğin kişinin firma ve iletişim bilgilerini birlikte tut.',['[data-action="add-contact"]','Yeni iletişim aç','','Aynı firmadan iki kişiye yanlışlıkla teklif isteği göndermemek için önce rehberi kontrol et.'],['','Firma','Demo Lojistik','Forwarder ile gemi hattını ayrı takip et.'],['','E-posta','navlun@example.org','Teklif talebini göndermeden önce alıcının güncel kurumsal adresini doğrula.']],
 opportunities:['Satış fırsatları','Beklenen satışı ve takip tarihini izle.',['[data-bk="new-opportunity"]','Yeni fırsat aç','','Kesinleşmemiş bir satış stok veya sevkiyat oluşturmamalı.'],['','Müşteri','Demo Yem Ltd.','Raporun doğru firmada görünmesi için mevcut kartı seç.'],['','Tutar','10.000 USD','Müşteriye verilen teklif tutarını para birimiyle kontrol et.'],['','Olasılık','%60','Bu örnekte ağırlıklı beklenti 6.000 USD olur. Kesin sipariş için müşteri teyidi bekle.']],
 activities:['Görüşme kaydı','Konuşmanın sonucunu bir sonraki işe bağla.',['[data-bk="new-activity"]','Görüşme ekle','','Kişi ve firma kartını kontrol et.'],['','Görüşme özeti','Numune talep edildi','Karşı tarafın ne istediğini ve verdiğin sözü kısa yaz.'],['','Sonraki takip','18.12.2026','Numune gönderildikten sonra teslim bilgisini doğrula.']],
 followups:['Takip listesi','Geciken veya yaklaşan görüşmeleri önceliklendir.',['.bk-crm-filters','Takip tarihine bak','','Önce vadesi geçen kayıtları incele.'],['','Takip konusu','DEMO-01 · Fiyat teyidi','Teklif referansını görüşme notuyla eşleştir.'],['[data-bk="new-activity"]','Sonucu görüşmeye ekle','','Yanıt gelmediyse yeni bir takip günü belirle.']],
 prospects:['Aday müşteriler','Araştırma bilgisini doğrulayıp müşteri kartına taşı.',['.bk-crm-filters','Aday firmayı ara','','Aynı unvanla açılmış bir kart varsa bağlantıları kontrol et.'],['','Firma','Demo Yem Ltd.','Resmî unvanı ve ülkeyi kaynağından teyit et.'],['','Kaynak','Fuar görüşmesi','İlk temasın nerede yapıldığını belirt.']]
 };
 function labelLesson(){
  const steps=[
   ['','Renk kaydını aç','Beyaz','Etiket Stok listesindeki mevcut renk satırına tıklayın. Yeni renk gerekiyorsa Yeni renk düğmesini kullanın. Sağdaki örnek, gerçek düzenleme formunun alanlarını gösterir.'],
   ['','Paket adedi ve minimum','1.050 adet / 5 paket','Bir tam rulonun kapasitesini ve uyarı eşiğini kontrol edin. Beyaz için örnekte minimum 5 paket, yani 5.250 adet kullanılıyor.'],
   ['','Muhasebe / Alt kat','2.900 adet','2 tam paket × 1.050 + 800 açık adet = 2.900. Gerçekten sıfır saydıysanız 0 yazın; sayılmadıysa boş bırakın.'],
   ['','Laboratuvar / Üst kat','3.150 adet','3 tam paket ve 0 açık adet girildiğinde üst kat 3.150 olur. İki katın fiziksel toplamı 6.050 adettir.'],
   ['','Rezervasyon ve kullanılabilir stok','4.850 adet','Kesin siparişlerden otomatik ayrılan 1.000 adet ve panel dışı manuel ayrılan 200 adet örneğinde: 6.050 − 1.200 = 4.850. Otomatik rezervasyonu tekrar manuel girmeyin.'],
   ['','Yeni sipariş / bekleyen paket','5 paket','Bekleyen 5 paket fiziksel stok değildir. 4.850 + 5 × 1.050 = teslimler sonrası tahmini 10.100 adet. Beklenen teslim tarihini kaydedin.'],
   ['','Kısmi teslim al','2 paket teslim, 3 paket bekliyor','2 paket üst kata geldiyse üst kat tam paket sayısını 3’ten 5’e çıkarın. Bekleyen paketi 5’ten 3’e düşürün. Son teslim alanına 2 yazın; bu güncellemeler otomatik gerçekleşmez.'],
   ['','Son durumu kontrol et ve kaydet','6.950 kullanılabilir adet','Fiziksel toplam 8.150 − 1.200 rezervasyon = 6.950 adet. Minimum 5.250 adet aşıldığı için durum YETERLİ. Alınacak ek paket 0. Gerçek kaydı kaydetmeden önce sayım tarihini kontrol edin.']
  ];
  const formGroups=[
   [['Renk','Beyaz'],['İşlem','Mevcut renk → Düzenle']],
   [['Paket içi adet','1050'],['Minimum paket','5']],
   [['Muhasebe tam paket','2'],['Muhasebe açık adet','800']],
   [['Laboratuvar tam paket','3'],['Laboratuvar açık adet','0'],['Fiziksel toplam','6.050']],
   [['Otomatik rezervasyon','1000 (sistem hesabı)'],['Manuel ayrılan adet (panel dışı)','200']],
   [['Bekleyen paket','5'],['Sipariş tarihi','2026-12-15'],['Beklenen teslim tarihi','2026-12-22']],
   [['Laboratuvar tam paket','5'],['Bekleyen paket','3'],['Teslim alınan paket (son teslim)','2'],['Teslim alınan tarih','2026-12-22']],
   [['Fiziksel toplam','8.150'],['Toplam rezervasyon','1.200'],['Kullanılabilir stok','6.950'],['Durum','YETERLİ'],['Alınacak paket','0']]
  ];
  return {title:'Etiket Stok · Örnek işlem',intro:'Temsili beyaz etiket kaydı: iki kat sayımı, sipariş rezervasyonu, yeni etiket siparişi ve kısmi teslim. Gerçek stok değiştirilmez.',formTitle:'Etiket rengi düzenleme',steps,formGroups,result:'Fiziksel 8.150, kullanılabilir 6.950, bekleyen 3 paket. Sipariş ve teslim tarihleri ile iki katın sayımı birbirinden ayrı tutulur.'}
 }

 function orderLesson(){
 const steps=[
 ['','Siparişe başla','Örnek müşteri · DEMO-01','Evrak Hazırlama ekranından yeni proforma açın. Aynı müşteri ve sipariş referansı daha önce oluşturulmuş mu kontrol edin.'],
 ['','Müşteri ve satıcı','Demo Yem Ltd. / Birsen Kimya','Mevcut müşteri kartını seçin. Alıcı adresi, yetkili kişi, telefon ve e-postayı kaynakla karşılaştırın. Satıcı şirket ve banka hesabı doğru olmalı.'],
 ['','Belge tarihi ve teslim koşulu','15.12.2026 · CIF · USD','Proforma tarihini, para birimini, yükleme ve varış limanını, teslim koşulunu ve ödeme vadesini teyit edin. Örnekte %50 avans, %50 yükleme öncesi.'],
 ['','Ürün ve satış bedeli','26.000 kg × 1,15 USD/kg','Ürün kataloğundan doğru ürünü ve ambalajını seçin. Net miktar 26.000 kg, ürün bedeli 29.900 USD. GTİP ve ticari isim kaynakla doğrulanır.'],
 ['','Ambalaj ve etiket','1.040 çuval · 25 kg','26.000 / 25 = 1.040 çuval. Etiket rengini ve güncel reçeteyi kontrol edin. Proforma aşamasında kesin sipariş rezervasyonu yapılmaz.'],
 ['','Navlun ve toplam','29.900 + 2.400 = 32.300 USD','Örnek CIF teklifinde ürün fiyatına ayrıca ek navlun bedeli varsa kaydedin; fiyat zaten navlunu içeriyorsa ikinci kez eklemeyin. Gerçek sigorta ve diğer masrafları doğrulayın.'],
 ['','Proforma kontrolü','Önizle → Excel / PDF','Alıcı, referans, miktar, ürün satırları, toplam, banka, teslim ve ödeme koşullarını inceleyin. Onaylı şirket görselleri elektronik çıktıda seçili; antetli kâğıt için kutuyu kaldırın.'],
 ['','Kesin sipariş','Müşteri teyidi alındı','Müşteri onayından sonra proformayı kesin siparişe dönüştürün. Kayıt taslakken kesinleşmiş satış veya lojistik kaydı olarak kullanılmamalı. Müşteri ve ürün bilgileri tekrar kontrol edilir.'],
 ['','Etiket rezervasyonu ve lojistik','1.040 etiket · 1 konteyner (örnek)','Kesin sipariş kaydedildiğinde etiket ihtiyacını ve lojistik kaydını kontrol edin. Konteyner sayısı ve yük dağılımı gerçek ekipman kapasitesi ile doğrulanır.'],
 ['','Tahsilat ve maliyet','Avans: 16.150 USD','32.300 USD tutarın %50 avansı 16.150 USD. Gerçek banka dekontu geldiğinde ödeme kaydını girin. Navlun maliyeti, ürün maliyeti ve diğer masraflar tamamlanmadan net kâr tahmini kesinleştirilmez.'],
 ['','Evrak seti','CI · PL · Sipariş Formu · Yükleme Talimatı','Kesin siparişin net/brüt ağırlığını, çuval adedini, parti ve SKT bilgisini, konşimento ve sevkiyat verilerini eşleştirin. Ülke şartlarına göre gerekli belgeleri hazırlayın.'],
 ['','Arşiv ve kapanış','DEMO-01 · tamamlandı','Yükleme, varış ve tahsilat teyidini kaydedin. Etiket rezervasyonunun doğru kapandığını kontrol edin. Geçmiş sipariş ve kaynak belgeler aynı referanstan bulunabilmeli.']
 ];
 const formGroups=[
 [['İşlem','Yeni proforma'],['Referans','DEMO-01']],
 [['Alıcı','Demo Yem Ltd.'],['Satıcı','Birsen Kimya'],['İletişim','Temsili müşteri kartı']],
 [['Para birimi','USD'],['Teslim','CIF'],['Ödeme','%50 / %50']],
 [['Ürün','Demo Premiks'],['Net kg','26000'],['USD/kg','1,15'],['Ürün toplamı','29.900 USD']],
 [['Paket neti','25 kg'],['Çuval','1040'],['Etiket','Örnek renk']],
 [['Ürün bedeli','29.900 USD'],['Ek navlun','2.400 USD'],['Toplam','32.300 USD']],
 [['Önizleme','Proforma Invoice'],['Çıktı','Excel / PDF'],['Logo / kaşe / imza','Uygun belge için seçili']],
 [['Durum','Kesin sipariş (temsili)'],['Teyit','Müşteri onayı']],
 [['Etiket ihtiyacı','1040'],['Lojistik','DEMO-01'],['Yük dağılımı','Kapasite kontrolü gerekli']],
 [['Tahsilat','16.150 USD'],['Bakiye','16.150 USD'],['Maliyet','Gerçek kayıt bekleniyor']],
 [['Net kg','26000'],['Çuval','1040'],['Parti/SKT','Üretimden teyit']],
 [['Referans','DEMO-01'],['Durum','Arşiv (örnek)']]
 ];
 return {title:'Sipariş hazırlama · Baştan sona',formTitle:'Evrak hazırlama / örnek sipariş',intro:'12 aşamalı animasyonlu örnek: proforma, kesin sipariş, lojistik, etiket, evrak ve arşiv. Tüm değerler temsili; gerçek kayıtlar değişmez.',steps,formGroups,result:'32.300 USD tutarlı temsili sipariş, 26.000 kg ve 1.040 çuval ile tamamlandı. Gerçek işlemlerde tüm ticari, ürün, ödeme ve sevkiyat bilgileri kaynaklarla teyit edilmelidir.'}
 }

 function freightLesson(){
  const steps=[
   ['#bkQuoteCountry','Rota belirle','Türkiye → Nijerya / Apapa','Ülke ve limanı seçin. Yükleme noktası Ankara, teslim limanı Apapa; tekliflerde çıkış noktası ve masraf kapsamı aynı olmalı.'],
   ['[data-ops-open="mail"]','Fiyat talebi oluştur','2 × 40 HC · örnek yük','Yükleme dönemi, yük tipi, net/brüt ağırlık ve konteyner adedini belirtin. Uygun forwarder kişilerini seçin, CC listesini kontrol edin.'],
   ['[data-rfq-open="history"]','Yanıtı takip et','Talep → fiyat geldi','Gelen teklifin taşıyıcı, transit süre, free time, cut-off, geçerlilik ve hariç masraflarını kontrol edin. Talep geçmişini kullanın.'],
   ['[data-action="add-quote"]','Teklif bilgilerini gir','Demo A · 2.100 USD / 40 HC','Fiyatın konteyner başı mı tüm sevkiyat mı olduğunu belirleyin. 2 × 2.100 = 4.200 USD baz navlun; yerel 350 USD eklenirse 4.550 USD.'],
   ['','İkinci teklifi karşılaştır','Demo B · 4.500 USD toplam','Demo B, 2 konteyner ve aynı masraf kapsamıyla toplam 4.500 USD. Her iki fiyatı toplam sevkiyat bedeline dönüştürün.'],
   ['[data-ops-open="compare"]','Koşulları eşitle','A: 4.550 / B: 4.500 USD','B 50 USD daha düşük. A 25 gün TT ve 14 gün FT, B 29 gün TT ve 10 gün FT. Fiyat dışında süre ve ardiye riskini değerlendirin.'],
   ['#quoteTable','Kayıt ve kontrol','Geçerlilik · hat · masraf kapsamı','Gerçek teklif belgelerindeki değerleri kontrol edip kaydedin; aynı konteyner ve kapsam dışındaki fiyatları doğrudan sıralamayın.'],
   ['[data-action="tab-contacts"]','Forwarder rehberi','Firma · yetkili · e-posta','Güncel iletişim bilgilerini tek kartta tutun. Sonraki fiyat taleplerinde kayıtlı kişiyi kullanın.']
  ];
  const formGroups=[
   [['Yükleme','Ankara'],['Ülke / liman','Nijerya / Apapa']],
   [['Ekipman','40 HC'],['Adet','2'],['Yük','Örnek yük']],
   [['Talep durumu','Yanıt alındı'],['TT / FT','Tekliften teyit']],
   [['Baz navlun','2 × 2.100 USD'],['Ek gider','350 USD'],['Toplam','4.550 USD']],
   [['Demo B toplam','4.500 USD'],['Adet','2'],['Kapsam','A ile aynı']],
   [['Demo A','4.550 USD · 25 gün · FT 14'],['Demo B','4.500 USD · 29 gün · FT 10']],
   [['Tercih','Operasyon koşullarına göre'],['Geçerlilik','Teyit edildi (örnek)']],
   [['Forwarder','Demo Lojistik'],['İlgili kişi','Deniz Örnek'],['E-posta','navlun@example.org']]
  ];
  return {title:'Navlun teklifleri · Baştan sona',intro:'8 aşamalı örnek: talep oluştur, iki teklifi aynı kapsamda karşılaştır ve kaydet. Gerçek kayıtlar değişmez.',formTitle:'Navlun teklif karşılaştırması',steps,formGroups,result:'Örnek: B 50 USD daha düşük; A daha kısa transit ve daha uzun free time sunuyor. Karar, gerçek koşullara göre verilir.'}
 }

 function lesson(){
  const c=ctx(),h=window.BKHelp;
  if(c.page==='labels'||c.drawerType==='labels')return labelLesson();
  if(c.page==='quotes'&&!c.drawerType&&c.quotesTab!=='contacts')return freightLesson();
  if(c.page==='documents'&&!c.drawerType&&(!c.hasDraft||c.docTab==='main'))return orderLesson();
  const doc=c.page==='documents'&&c.hasDraft&&!c.drawerType;
  const tab=doc&&(c.purpose==='proforma'?'proforma':c.docTab);
  const g=tab&&h.docGuides[tab]||h.selectedGuide(c);
  const id=c.drawerType?'drawer':tab||(c.page==='products'&&c.productDetail?'productDetail':c.page);
  const sub=!c.drawerType&&subsections[c.page==='crm'?c.crmTab:c.page==='quotes'?c.quotesTab:''];
  if(sub)return {title:sub[0],intro:sub[1],steps:sub.slice(2),result:sub.at(-1)[3]};
  if(!g?.steps)return null;const slots=[...(custom[id]||[]),...g.steps.map((_,i)=>i).filter(i=>!(custom[id]||[]).includes(i))];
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
