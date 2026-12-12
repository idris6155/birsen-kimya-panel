/* BİRBot knowledge library — internal training, not official approvals. */
(function(){'use strict';
const A=(id,title,keys,summary,sections,page='',links=[])=>({id,title,keys:keys.split('|'),summary,sections,page,links});
const links={
 nafdac:['NAFDAC veteriner ve yem rehberleri','https://nafdac.gov.ng/veterinary/veterinary-guidelines/'],
 trade:['Nigeria Single Trade Window','https://trade.gov.ng/'],
 customs:['Nigeria Customs Service','https://customs.gov.ng/'],
 tarim:['Tarım ve Orman Bakanlığı','https://www.tarimorman.gov.tr/'],
 gkgm:['Gıda ve Kontrol Genel Müdürlüğü','https://www.tarimorman.gov.tr/GKGM'],
 haygem:['Hayvancılık Genel Müdürlüğü','https://www.tarimorman.gov.tr/HAYGEM'],
 icc:['ICC Incoterms','https://iccwbo.org/business-solutions/incoterms-rules/'],
 ticaret:['Ticaret Bakanlığı','https://www.ticaret.gov.tr/'],
 tobb:['TOBB','https://www.tobb.org.tr/'],
 birsen:['Birsen Kimya','https://www.birsenkimya.com/'],
 patent:['Türk Patent','https://www.turkpatent.gov.tr/']
};
const articles=[
A('order-form','Ürün sipariş formu nasıl oluşturulur?','siparis formu|urun siparis formu|order form|siparis olustur|kesin siparis|siparis hazirla','Onaylanan müşteri siparişinin üretim ve operasyon için ortak çalışma belgesidir.',[
['1. Müşteri ve referans','Evrak Hazırlama bölümünde müşteri seç, firma, ülke, referans, sipariş tarihi, ödeme ve teslim koşullarını doğrula. Müşteri kabul ettiğinde mevcut proformayı Kesin siparişe dönüştür; ikinci kayıt açma.'],
['2. Ürün satırları','Doğru ticari ürün adı, HS kodu, net kg, satış/kg, çuval ve etiket kuralını seç. Parti, üretim ve SKT bilgilerini kalite biriminden doğrula. Farklı reçeteleri aynı ürün sayma.'],
['3. Miktar ve paket','Net ton = kg / 1.000. 26.000 kg, 25 kg çuval = 1.040 çuval. Ambalajlı yükte miktar paket ağırlığına tam bölünmeli. Dökme yükte çuval hesabı uygulanmaz.'],
['4. Çıktı','Kaydet → Evrak çıktıları → Sipariş Formu Excel/PDF. Üretim, depo ve dış ticaret aynı referans ve revizyonu kullanmalı. Lojistik kaydı ayrıca kontrol edilir.'],
['Son kontrol','Müşterinin onayladığı ürün ve miktarla karşılaştır. Çuval, etiket, parti ve tüketim tarihlerini doğrula. Örnek veya proforma gerçek satış değildir.']],'documents'),
A('proforma','Proforma Invoice (PI)','proforma|pi|teklif faturasi|proforma invoice','Müşteriye satış şartlarını ve tahmini bedeli sunan teklif belgesidir; ticari fatura veya ödeme kanıtı değildir.',[
['İçerik','Satıcı/alıcı, referans, tarih, ürün, miktar, birim fiyat, para birimi, toplam, Incoterm, ödeme koşulu, geçerlilik ve banka bilgileri.'],
['Panelde','Evrak Hazırlama → Yeni sipariş/evrak → Proforma. Katalogdan ürün seç, güncel fiyatı ve doğru banka hesabını doğrula; Excel/PDF al. Proforma stok ayırmaz.'],
['Kabul sonrası','Müşteri kabul edince aynı kaydı kesin siparişe dönüştür. Değişiklikler müşteri onayıyla yapılmalı.']],'documents'),
A('invoice','Commercial Invoice (CI) / Ticari fatura','commercial invoice|ci|ticari fatura|fatura nasil|invoice','Malın bedelini ve ticari şartlarını gösteren ihracat faturasıdır.',[
['Alanlar','Taraflar, belge no/tarih, ürün, HS, miktar, birim, fiyat, para birimi, Incoterm ve gerektiğinde navlun.'],
['Panelde','Kesin sipariş → müşteri ve ürün bilgilerini doğrula → banka ve tarih kontrolü → Ticari Fatura çıktısı.'],
['Çapraz kontrol','Packing list, fatura ve beyannamedeki ürün, miktar, menşe ve referanslar uyuşmalı. Muhasebe ve gümrük müşaviri ile e-fatura ve beyan yükümlülüklerini teyit et.']],'documents'),
A('packing','Packing List (PL) / Çeki listesi','packing list|pl|ceki listesi|paketleme listesi|packing|net brut','Sevkiyatın fiziksel içeriğini ve ambalaj dağılımını gösterir.',[
['Alanlar','Alıcı, referans, ürün, paket, net/brüt kg, parti, konteyner ve varsa palet.'],
['Hesap','Brüt ağırlık gerçek ürün ve ambalaj ağırlığıdır; brüt faktörü doğrulanmadan kullanma. Net toplam ürün satırlarıyla uyuşmalı.'],
['Panelde','Kesin sipariş → Nakliye & paket → Konteyner dağılımı → Packing List. Konteyner başına miktar ve paket toplamını ayrı kontrol et.']],'documents'),
A('bl','Bill of Lading (B/L) / Konşimento','konsimento|konsimanto|konsumento|bill of lading|bl|b/l|sea waybill|telex release','Deniz taşımasında taşıyıcının düzenlediği belgedir; belge türüne göre teslim ve tasarruf işlevleri değişir.',[
['Bilgiler','Shipper, consignee, notify, limanlar, gemi/sefer, konteyner/mühür, mal tanımı, net/brüt ve paket.'],
['Türler','Original B/L, sea waybill ve telex release farklı teslim süreçleridir. Ödeme ve teslim şartına uygun seçeneği taşıyıcı/alıcıyla teyit et.'],
['İş akışı','Booking → Shipping Instructions → taslak B/L → kontrol/onay → taşıyıcının nihai belgesi. Panel takip eder; resmi konşimento düzenlemez.']],'orders'),
A('loading','Shipping Instructions / Yükleme talimatı','shipping instructions|si|yukleme talimati|yukleme plani|konteyner|booking','Taşıyıcıya ve operasyon ekibine sevkiyatın doğru bilgilerinin verilmesidir.',[
['Planlama','Yükleme tarihi, araç/konteyner adedi, kapasite, cut-off ve liman teyidi. Ürün ve ambalajları konteynere dağıt.'],
['Talimat','Shipper/consignee/notify, booking, liman, mühür, paket, net/brüt ağırlık; taslak B/L ile karşılaştır.'],
['Panelde','Kesin sipariş → Nakliye & paket → konteyner planı → Yükleme talimatı. Lojistik kaydında gerçek yükleme ve taşıyıcı teyidini güncelle.']],'documents'),
A('freight','Navlun, Forwarder, ETD, ETA, TT, FT ve Cut-off','navlun|forwarder|etd|eta|tt|ft|cut off|cutoff|free time|transit time|rds|ardiye|demurrage|detention','Navlun taşıma bedelidir. Forwarder taşımayı organize eder. ETD/ETA tahmini kalkış/varış, TT transit süre, FT serbest süredir.',[
['Teklif','Aynı ülke, liman, konteyner tipi, yük ve masraf kapsamını karşılaştır. Navlun, yerel masraf, aktarma, geçerlilik, TT ve FT ayrı teyit edilir.'],
['Tarih ve masraf','Cut-off yük/evrak teslim son zamanıdır. RDS/ardiyesiz tarih ve free time başlangıcı taşıyıcı sözleşmesine bağlıdır. ETA teslim kanıtı değildir.'],
['Panelde','Navlun Teklifleri → ülke/liman seç → Yeni teklif. Tarihli teklifi kaydet; lojistik siparişinde seç ve booking öncesi teyit et.']],'quotes'),
A('health','Sağlık sertifikası (Health Certificate)','saglik sertifikasi|health certificate|veteriner saglik|hc|saglik belgesi|ihracat on izin|taahhutname','Ürüne göre yetkili resmi kurumun düzenlediği uygunluk belgesi; şirket içi taslak başvuru belgesi değildir.',[
['Kapsam','Yem katkısının bileşimi, hayvansal/bitkisel kökeni, HS/GTİP ve hedef ülkenin istediği model belirlenir. Yetkili İl/İlçe Tarım ve Orman Müdürlüğü ile güncel şartları teyit et.'],
['Başvuru','İhracatçı/alıcı, ürün listesi, parti, miktar, ambalaj, menşe, taşıma, gerektiğinde analiz, etiket, garanti, taahhüt ve ön izin belgelerini hazırla. Gerekli nüsha ve numuneyi resmi birimden öğren.'],
['Panelde','Kesin sipariş → Sağlık sertifikası. Otomatik gelen alanları doğrula, ekli liste ve garanti şablonunu kontrol et. Yetkili kurumun onayını veya sertifika numarasını uydurma.'],
['Kaynak','Ürünün sınıfına göre Tarım ve Orman Bakanlığının güncel talimatını ve alıcının taleplerini incele.']],'documents',[links.tarim,links.gkgm,links.haygem]),
A('phyto','Phytosanitary Certificate / Bitki sağlık sertifikası','phytosanitary|fitosaniter|fitosanitar|fiziksel sertifika|fito sertifika|bitki saglik sertifikasi|phyto','Bitki sağlığı şartlarına ilişkin resmi sertifikadır; veteriner sağlık sertifikasıyla aynı değildir.',[
['Kapsam','Ürün, menşe, işlenme derecesi ve ithalatçı ülkenin karantina şartlarına göre gerekebilir. Her yem katkısında zorunlu değildir.'],
['İş akışı','Alıcının istediği belgenin tam adını teyit et. Ürün sınıfı ve GTİP ile yetkili bitki sağlığı birimine danış; gereken resmi kontrolü tamamla.'],
['Not','“Fiziksel sertifika” belirsiz bir ifadedir; bitki sağlık sertifikası olası eşleşmedir. Belge türünü kesinleştirmeden hazırlama.']],'documents',[links.gkgm]),
A('coa','Certificate of Analysis (COA) / Analiz ve garanti belgesi','coa|analiz sertifikasi|certificate of analysis|analiz raporu|kompozisyon|garanti belgesi|warranty certificate','COA belirli partinin analiz sonuçlarını; garanti belgesi doğrulanmış ürün özellikleri ve beyanı gösterir.',[
['COA','Ürün, parti, analiz tarihi, parametre, sonuç, birim, yöntem/limit ve kalite onayı. Şablon gerçek analiz sonucu değildir.'],
['Garanti','İçeriği güncel reçete ile karşılaştır. Panel Sağlık bölümünde şablonu seçip yetkili doğrulaması yap. Eski şablon güncel reçetenin kanıtı değildir.'],
['Eşleşme','COA, etiket, packing list ve sağlık setinde ürün adı, parti, üretim/SKT bilgileri tutarlı olmalı. Eksik değer tahmin edilmez.']],'documents'),
A('origin','Certificate of Origin / Menşe şahadetnamesi','certificate of origin|coo|mense|mense sahadetnamesi|atr|eur1|eur 1','Malın menşeini gösterir. Tercihli dolaşım belgeleriyle aynı amaçta olmayabilir.',[
['Menşe','Üretim ve gümrük kurallarıyla menşei doğrula; fatura ve taşıma belgelerini tutarlı tut.'],
['A.TR / EUR.1','A.TR serbest dolaşım statüsüne; EUR.1 uygulanabilir tercihli menşe anlaşmasına bağlıdır. Her ihracatta otomatik gerekli değildir.'],
['Süreç','Müşavir ve ilgili oda ile belge türünü belirle. Lojistikte durumunu gerçekten onaylandığında güncelle.']],'orders',[links.ticaret,links.tobb]),
A('nigeria','Nijerya yem ve yem katkısı ihracatı — işlem rehberi','nijerya evrak|nigeria documents|nijerya ihracat|nijerya saglik|nijerya ithalat|nijerya belge|nigeria import|form m|formm|paar|ba numarasi|nafdac|nijerya nasil','Ürün izinleri, ithalatçı işlemleri, Türkiye çıkış belgeleri ve sevkiyat planı birlikte yürütülür.',[
['1. Sipariş öncesi','Ürün adı, bileşim, kullanım, HS/GTİP, ambalaj ve Nijerya ithalatçısının yetkisini doğrula. NAFDAC kapsamı ürün sınıfına göre değişir; kayıt ve izin durumunu ithalatçı ile resmi kaynaklardan teyit et.'],
['2. Proforma ve Form M','Proformayı müşteriye gönder. İthalatçı, ilgili banka ve Nijerya ticaret sistemi üzerinden gereken işlemleri yürütür. Form M/BA numarası gerekiyorsa alıcıdan doğrulanmış numarayı iste, panelin ilgili alanlarına gir.'],
['3. Üretim ve evrak','Kesin sipariş, ürün, net kg, çuval/etiket, parti, üretim/SKT. Ticari fatura ve packing list aynı ürün ve miktarı taşımalı. COA ve sağlık başvuru setini gerçek parti bilgisiyle hazırla.'],
['4. Taşıma ve menşe','Booking, yükleme, taslak ve nihai B/L, menşe ile alıcının istediği diğer belgeler. Müşavir, taşıyıcı ve resmi birimlerle kontrol et.'],
['5. Varış öncesi','İthalatçı ve banka ile PAAR/ithalat süreçlerinin güncel gerekliliklerini doğrula. Nihai belgelerin iletilmesi, varış ve teslim takibini kaydet.'],
['Önemli','Bu bir şirket içi kontrol rehberidir; her ürün için kesin zorunlu evrak listesi değildir. İzin, sertifika ve geçerli kurallar sevkiyat tarihinde teyit edilmeli. Resmi numara veya onay uydurulmaz.']],'documents',[links.nafdac,links.trade,links.customs,links.tarim]),
A('incoterms','Incoterms — EXW, FCA, FOB, CFR, CIF, DAP, DDP','incoterm|incoterms|exw|fca|fob|cfr|cif|dap|ddp|teslim sekli','Teslim kuralları maliyet, risk ve yükümlülükleri taraflar arasında dağıtır.',[
['EXW/FCA','EXW belirtilen yerde malı hazır etme; FCA belirlenen yerde taşıyıcıya teslim esasına dayanır. Yükleme ve ihracat gümrüğünü teyit et.'],
['FOB/CFR/CIF','Deniz ve iç su taşımalarında kullanılır. CFR/CIF varış limanına navlunu içerir; CIF belirli sigorta yükümlülüğü getirir. Risk geçiş noktası ile navlun ödenen yer aynı değildir.'],
['DAP/DDP','DAP belirlenen yerde teslim; DDP ithalat işlemleri ve vergileri de kapsayan daha geniş satıcı yükümlülüğüdür. Ülkenin uygulamasını kontrol et.'],
['Panelde','Teklif ve kesin siparişe kuralı, belirtilen yer/limanı ve sürümü yaz. Sözleşme ve ICC kurallarına göre doğrula.']],'documents',[links.icc]),
A('stock','Etiket stoku ve rezervasyon','etiket stok|etiket sayim|etiket rezervasyon|stok nasil|paket adedi','İki kattaki fiziksel stok, ayrılan etiketler ve bekleyen siparişler birlikte yönetilir.',[
['Hesap','Fiziksel stok = iki katın tam paket × paket adedi + açık adet toplamı. Kullanılabilir = fiziksel stok − otomatik ve manuel rezervasyon. Bilinmeyen sayım sıfır değildir.'],
['Rezervasyon','Kesin sipariş ambalajlı ise çuval adedine göre etiket ayrılır. Proforma ayırmaz. Etiket fiziksel stoktan düşüldüğünde rezervasyonu kapat.'],
['Sipariş','Minimum stok ve bekleyen paketleri ayrı kontrol et. Teslim geldiğinde fiziksel sayımı ve bekleyen miktarı güncelle.']],'labels'),
A('research','Yeni ülke, müşteri ve tedarikçi araştırması','musteri bul|distributor bul|firma bul|tedarikci bul|nasil bul|pazar arastirma|ithalatci bul|distributor|potansiyel musteri|yeni pazar','Yem üreticisi, ithalatçı, distribütör veya tedarikçi bulmak için araştırma yöntemi.',[
['1. Hedef','Ülke, hayvan türü, ürün kategorisi, müşteri tipi ve limanı belirle. Örneğin “animal feed importer Nigeria”, “poultry premix distributor Lagos”, “feed mill Nigeria”.'],
['2. Kaynak','Kamuya açık sektör kayıtları, resmi kurumlar, ticaret odaları, üretici dernekleri, fuar katılımcıları ve firma sitelerinden aday listesi oluştur.'],
['3. Doğrulama','Yasal ad, şehir, resmi web alan adı, ürün portföyü, ithalat yetkisi ve iletişim kanalını bağımsız kaynaklarla kontrol et.'],
['4. CRM','Firma, ülke, site, iletişim, kaynak notu ve sonraki takip tarihini kaydet. Teklif ile gerçekleşmiş satış ayrı tutulur.'],
['Sınır','BİRBot kayıtlı müşterileri ve bağlantıları arar; interneti kendiliğinden taramaz. Yeni araştırmayı kaynaklardan başlat.']],'crm',[links.nafdac,links.ticaret,links.birsen]),
A('ingredients','Yem katkısı, premix, probiyotik, enzim ve aktif madde','yem katkisi|premix|probiyotik|probiotic|enzim|enzyme|fitaz|phytase|bacillus subtilis|bacillus|basilus|basillus|toksin baglayici|aktif madde','Yem katkısı ve premix ürünleri kullanım amacı, içerik ve doğrulanmış teknik spesifikasyonla ayrılır.',[
['Premix','Vitamin/mineral veya diğer katkıların belirli dozda karışımıdır. Ürün sınıfı ve doz teknik belgeyle doğrulanır.'],
['Probiyotik ve enzim','Bacillus türleri bazı mikrobiyal katkılarda bulunabilir. Tür, suş ve CFU bilgisi ürünün güncel etiketi/garantisiyle doğrulanır. Enzimlerde aktivite birimi önemlidir; fitaz için FTU örneği.'],
['İçerik arama','“Bacillus subtilis hangi üründe var?” sorusu katalog açıklamasını ve kayıtlı garanti bileşenlerini tarar. Geçmiş şablon güncel reçete kanıtı değildir. Bulunamadı demek ürün içermiyor demek değildir.'],
['Kontrol','Onaysız doz, bileşim veya ürün iddiası üretme; teknik belge, laboratuvar ve güncel etiket kaynağına dön.']],'products'),
A('sales','Satış ve sipariş geçmişi nasıl sorgulanır?','satis gecmisi|siparis gecmisi|kac ton|kac kg|ne kadar sattik|son siparis|toplam satis|ciro|satis raporu','Tonaj ve bedel kayıtlı kesin siparişlerden hesaplanır; lojistik kaydı veya proforma tek başına satış değildir.',[
['Sorgu','“Nijerya’ya en son kaç ton sattık?”, “Nijerya 2026 toplam satış”, “Tüm ülkeler toplam satış” gibi ülke ve varsa yıl yaz.'],
['Hesap','Pozitif net kg satırlarını topla. Eksik miktarı sıfır sayma. Son sipariş belge tarihine göre bulunur; gerçek teslim/ödeme ayrıca teyit edilmeli.'],
['Para birimi','USD ve EUR ayrı hesaplanır. Kur dönüşümü veya kâr varsayımı yapılmaz.']],'documents'),
A('sources','Resmi kaynaklar ve kayıtlı web siteleri','site|web sitesi|link|kaynak|resmi site|nafdac sitesi|gumruk sitesi|birsen kimya sitesi|tarim bakanligi','Resmi kurumlar ve kayıtlı şirket bağlantıları.',[
['Kullanım','Kurum veya firma adını yaz. CRM web sitesi ve kayıtlı kısayollar taranır. Bilinmeyen alan adı tahmin edilmez.'],
['Resmi kaynaklar','Ürün izin ve evrak şartları için ilgili kurumun güncel sayfasını aç. Siteyi doğrulamadan ödeme veya belge paylaşma.']],'settings',Object.values(links))
];
window.BKBirArticles={articles,article:id=>articles.find(a=>a.id===id),links};
})();