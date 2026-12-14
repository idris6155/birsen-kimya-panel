(function birsenHelp(){
'use strict';
const root=()=>document.getElementById('content');
const q=(s,r=document)=>r.querySelector(s);
const qa=(s,r=document)=>[...r.querySelectorAll(s)];
const escH=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=(title,body,example='')=>({title,body,example});
const step=(title,body,target='',example='',section='')=>({title,body,target,example,section});
const guide=(title,intro,steps,check,finish)=>({title,intro,steps,check,finish});
const pageGuides={
home:guide('Genel Bakış','Günlük görevleri, takvimi, sevkiyatları ve önemli uyarıları tek ekranda takip et.',[
 step('Operasyon özetini incele','Yoldaki siparişler, yaklaşan varışlar ve stok uyarıları gösterilir. Tahmini tarihler teslim kanıtı değildir.','.bk-home-status'),
 step('Takvim ve uyarıları kontrol et','Takvimde bir güne tıkla. Görevler, yüklemeler, ETD/ETA ve diğer kayıtlar seçili tarihin altında isimleriyle listelenir. Satıra tıklayarak kaydı aç.','.bk-dash-calendar'),
 step('Görevleri yönet','Yeni görev ile başlık, sorumlu, tarih ve öncelik ekle. Tik kutusu tamamlar; tekrar tıklamak görevi yeniden açar. Düzenle ile bilgileri değiştir. Tamamlanan görevler ilgili filtrede görünür.','.bk-dash-tasks'),
 step('Ana sayfanı düzenle','Ana sayfayı düzenle ile alanları gizle veya sırasını değiştir. Diğer çalışma alanlarına sol menüden ulaş.','#bkOperationsDashboard')
],['Bugünkü görevleri ve uyarıları kontrol et.','Gerçek sevkiyat durumunu taşıyıcıdan teyit et.'],'Takvim ve ekip görevleri ortak kayıtlara dayanır; kişisel notlar ve görünüm tercihleri tarayıcıya özeldir.'),
orders:guide('Lojistik Kontrol','Siparişin üretimden sevkiyata ve evrak teslimine kadar tüm durumunu tek kayıtta takip et.',[
 step('Yeni sipariş oluştur','Evrak Hazırlama’da kesin sipariş kaydedildiğinde bağlı lojistik kaydı otomatik oluşur. Firma veya referansla ara; ikinci kayıt açma. Yeni sipariş yalnız evrakı henüz bulunmayan bağımsız lojistik kaydı için kullanılır.','[data-action="add-order"]','Örnek: DEMO-01 · Nijerya · APAPA'),
 step('Navlun ve taşıyıcı seç','Ülke ve liman seçildikten sonra mevcut navlun teklifinden doldur alanıyla forwarder, hat, USD fiyatı ve uygun transit süresini al. Teklif güncelliğini kontrol et.','#orderTable'),
 step('Nakliye tarihlerini gir','Sipariş satırını aç. Booking, cut-off, yükleme tarihi, ETD, transit gün ve ETA bilgilerini düzenle. ETD ile transit gün doluysa ETA hesaplanabilir.','#orderTable','Örnek: 10 Aralık + 25 gün = 4 Ocak'),
 step('Üretim ve evrak durumlarını güncelle','Üretim, CoA / Etiket, yükleme, SS, BL, menşe ve DHL alanlarını gerçekten tamamlandıkça güncelle. Gerekirse takip bağlantısı ekle.','#orderTable'),
 step('Kaydet ve filtrele','Kaydet ile kayıt ortak veri tabanına yazılır. Firma, ülke, liman veya durum filtreleriyle kayıtlarını bul. Satıra tekrar tıklayarak güncelle.','.toolbar'),
 step('Bağlı evrakı aç ve ortak alanları güncelle','Evrak Hazırlama’yı aç ile aynı kayda dön. Firma, referans, ülke, konteyner tipi/adedi, liman, booking ve gemi/sefer gibi ortak alanlar iki ekrandan kaydedilebilir. Forwarder ve operasyon tarihleri lojistiğe özeldir.','#orderTable'),
 step('Silme ve geri getirme','Yönetici bağlı siparişi lojistikten veya evraktan silerse iki kayıt da aktif listelerden çıkar. Evrak Hazırlama > Silinen kayıtlar > Geri getir ile geri yüklenir. Bağımsız lojistik kaydı silmek farklıdır. Müşteri ve ürün kartları korunur.','#orderTable')
],['Booking ve navlun fiyatını forwarder ile teyit et.','ETA geçti ifadesi teslim edildi anlamına gelmez.','Yeni değişikliklerde Kaydet’e bas.'],'Sonuç: güncel lojistik kaydı ve gerekirse ona bağlı evrak dosyası.'),
quotes:guide('Navlun Teklifleri','Ülke ve liman bazında taşıma tekliflerini topla; aynı koşullardaki fiyatları karşılaştır.',[
 step('Ülke ve liman seç','Üstteki ülke ve liman kutularından hedefi seç. Liman listede yoksa Yeni liman ile önce ülkesini ve liman adını tanımla.','.bk-geography','Örnek: Nijerya → APAPA','quotes'),
 step('Teklif kaydet','Yeni teklif ile forwarder, konteyner tipi, denizyolu hattı ve USD fiyatını gir. TT, FT, cut-off, ardiyesiz tarih ve teklif tarihini mümkünse doldur.','[data-action="add-quote"]','Örnek: 40 HC · 3.500 USD · TT 25 gün · FT 14 gün','quotes'),
 step('Doğru koşulları karşılaştır','Konteyner tipini filtrele. Aynı tip içindeki fiyatlar düşükten yükseğe yeşilden kırmızıya renklenir. Kaynak sırası korunur. Hat, transit süre, FT, fiyatın kapsadığı masraflar ve geçerlilik de kararı etkiler.','#quoteTable','En düşük tutar her zaman en uygun toplam teklif değildir.','quotes'),
 step('Teklif değiştiğinde yeni kayıt oluştur','Yeni tarihli fiyatı ayrı teklif olarak ekle. Yazım hatası varsa mevcut satıra tıklayıp düzenle. Teklif tarihi en sağdadır.','#quoteTable','','quotes'),
 step('Forwarder rehberini doldur','Forwarder rehberi sekmesinden firma, ilgili kişi ve e-posta ekle; tekrar fiyat istediğinde bu bilgileri kullan.','[data-action="tab-contacts"]','','contacts'),
 step('Lojistikte seç','Lojistik Kontrol’de ilgili siparişi aç; ülke/liman eşleşen tekliflerden seç ve booking öncesi fiyatı yeniden teyit et.','.tabs','','quotes')
],['Aynı konteyner tipi ve aynı navlun kapsamını karşılaştır.','TT tahmini transit süredir; FT koşullarını yazılı teyit et.','Teklif tarihi ve cut-off tarihini karıştırma.'],'Sonuç: daha sonra lojistik siparişinde seçilebilen tarihli navlun kaydı.'),
labels:guide('Etiket Stok','Her renk için muhasebe ve laboratuvar sayımlarını, rezerve etiketleri ve bekleyen siparişleri birlikte yönet.',[
 step('Renk ve paket bilgilerini seç','Mevcut renk satırına tıkla veya Yeni renk ile tanımla. Paket içi gerçek adet ve minimum paket sınırını kontrol et.','[data-action="add-label"]','Örnek: 1 paket = 1.050 adet, minimum = 3 paket'),
 step('İki katta sayım yap','Muhasebe / Alt kat ve Laboratuvar / Üst kat için tam paket ve açık adetleri ayrı ayrı gir. Saydıysan ve stok yoksa 0; saymadıysan boş bırak.','.bk-label-table','2 tam paket + 800 açık = 2.900 adet'),
 step('Ayrılan etiketleri gir','Kesin siparişler için etiket rezervasyonu hesaplanır. Manuel ayrılan adet yalnız panel dışı ayırmalar içindir. Aynı siparişi iki kez sayma. Proforma rezervasyon oluşturmaz; fiziksel sayım ayrı tutulur.','.bk-label-table','Toplam 6.300 − ayrılan 1.200 = 5.100 adet'),
 step('Yeni etiket siparişi kaydet','Bekleyen paket sayısı, sipariş tarihi ve beklenen teslim tarihini gir. Sipariş gelmeden fiziksel stoka ekleme.','.bk-label-table'),
 step('Teslim alınan etiketi işle','Teslim alınan paket ve teslim tarihini kaydet. İlgili katın tam paket sayımını artır, bekleyen paketi azalt; bu iki işlem otomatik yapılmaz.','.bk-label-table','5 paket bekliyor, 2 geldi → ilgili kata +2 paket, bekleyen 3'),
 step('Uyarı ve ihtiyaç kontrolü yap','Kullanılabilir stok minimumun altına düştüğünde uyarıya bak. Alınacak paket alanı bekleyen siparişi de hesaba katar. Kaydet.','#bkContextActions')
],['Birimleri karıştırma: açık adet ve ayrılan miktar adet; tam/bekleyen paket paket cinsidir.','İki kat da sayılmadan toplam kesinleşmez.','Teslimi iki kez fiziksel stoka ekleme.'],'Sonuç: gerçek stok, boştaki adet ve ilave sipariş ihtiyacı.'),
crm:guide('CRM & Satış','Müşteri ve satış takip merkezini kullan.',[
 step('Müşteri bilgilerini kaydet','Yeni müşteri ile firma, ülke ve iletişim bilgilerini kaydet. Müşteri satırına tıklayarak tüm bilgileri aç. Sol üstteki Geri düğmesi ile listeye dön.','[data-bk="new-customer"]','','customers'),
 step('Listeyi filtrele','Arama ve açık ülke/bölge/durum filtrelerini kullan.','.bk-crm-filters','','customers'),
 step('Özellikleri yönet','Satış fırsatları, görüşmeler ve diğer isteğe bağlı CRM özellikleri Ayarlar > Özellik yönetimi bölümünden açılır veya kapatılır. Kapalı kayıtlar silinmez.','.bk-crm-navrow'),
 step('Excel çıktısı al','Aktif CRM özelliklerinin verilerini Excel olarak indir.','[data-bk="crm-export"]')
],['Müşteri bilgileri bir kez kaydedilir.','Teklif ve sipariş geçmişi kayıtlı evraklardan gelir.'],'Sonuç: sade, özelleştirilebilir müşteri takibi.'),
products:guide('Ürün Listesi','Ürün satırına tıkla; genel bilgileri, fiyatları, reçete, analiz ve etiket arşivini incele. Sol üstteki Geri düğmesi ile listeye dön.',[
 step('Ürünü bul veya ekle','Arama ile mevcut ürünleri kontrol et. Yeni ürün ile ad, kategori, HS kodu ve varsa ürün kodunu gir. Aynı ürünün farklı reçetelerini karıştırma.','#productSearch'),
 step('Ambalaj ağırlığı ve birimi gir','Ürün kartında ambalaj kg, genel çuval ve etiket adını gir. Bunlar ülkeye özel kural yoksa kullanılabilir; gerçek sevkiyatla kontrol et.','[data-bk="new-product"]','Örnek: 25 kg çuval'),
 step('Ülkeye özel kural tanımla','Ülke ayarı düğmesiyle ülke, çuval adı ve etiket rengini seç. Yeni kural eski sipariş kayıtlarını değiştirmez.','[data-bk="catalog-country"]','Aynı ürün: Nijerya için bir çuval, başka ülke için başka çuval'),
 step('Onaylı fiyatı belirle','Ülke ayarından doğrulanan maliyet/kg ve satış/kg değerini seçilen ülke ve para birimine kaydet. Tarihli fiyatlar referanstır; sipariş ekranında ayrıca onaylanır.','#content table','USD/ton doğrulandıysa 1.150 USD/ton = 1,15 USD/kg'),
 step('Ürün kartı ve kaynak belgeler','Ürün satırını aç. Reçeteler yöneticiye, COA ve etiket arşivi yetkili kullanıcılara açıktır. Drive’da aç orijinali mevcut Google izniyle gösterir. Kaynak sipariş, gerçek belge no, parti ve tarihi karşılaştır.','#content tr[data-row="products"]'),
 step('Formül analizi ve rasyon merkezi','Ürün Listesi > Formül Analizi ve Rasyon ile kaynak raporun hesaplanan besin değerlerini COA taslağına veya rasyona aktar. Reçete PDF’lerini yalnız yönetici okur. Çeviri ağacını, birimleri ve 1.000 kg rasyon toplamını kontrol et; laboratuvar sonuçları ayrı girilir. Önizleme, Excel, PDF veya kayıt kontrolünde üstteki hata listesinden ilgili alana git; kırmızı alanın altındaki açıklamaya göre düzelt. Her dönemin onay kutusunu ayrı kontrol et. Önizleme ve PDF ekranında Düzenlemeye dön düğmesi ile aynı taslağa geri dön; Merkezi kapat yalnızca ana düzenleme ekranını kapatır.','[data-feed-open="coa"]'),
 step('Analiz tablosundan yeni COA','Analiz tablosu > Yeni COA oluştur yalnız spesifikasyonları aktarır. Yeni parti, tarih ve gerçek sonuçları gir. Ön izleme, PDF/Yazdır ve Excel taslaktır; kalite onayı gerekir. Belge arşivi / yeni kayıt ile Drive dosyasını bağla veya desteklenen dosya yükle.','#content tr[data-row="products"]'),
 step('Siparişte kullan ve dışa aktar','Evrak hazırlamada katalogdan ürün seç. Ad, doğrulanmış fiyat, HS ve uygun ambalaj bilgilerini kontrol et. Excel indir ile ürünleri ve referansları ayrı sekmelerde al.','[data-bk="products-export"]')
],['HS kodunu ürün ve ülke için doğrula.','Geçmiş maliyet ve fiyatı güncel kabul etme.','Çuval kuralını ülke bazında kontrol et.'],'Sonuç: tekrar kullanılabilir ürün kartları ve daha hızlı sipariş girişi.'),
productDetail:guide('Ürün kartı ve belge arşivi','Teknik belge özelliği etkinse yetkine göre ilgili bölümler görünür.',[
 step('Ürün bilgileri','Düzenle ile genel kartı, Ülke ayarı ile seçilen ülkenin fiyat ve ambalaj kuralını düzenle. Eski siparişlerin kaydedilmiş değerleri korunur.','[data-bk="product-edit"]'),
 step('Reçeteler ve etiketler','Reçete yöneticiye özeldir. Etiket ve teknik dosyalar kaynak siparişle listelenir; Drive’da aç mevcut Google erişimiyle orijinal dosyayı açar.','[data-product-archive="recipe"],[data-product-archive="technical"]'),
 step('COA kaynak bilgileri','Belge no, kaynak sipariş, gerçek parti ve tarihi kontrol et. Eski analiz yeni parti onayı değildir.','[data-product-archive="coa"]'),
 step('Yeni COA','Analiz tablosu > Yeni COA oluştur. Eski ölçümler değil spesifikasyonlar aktarılır. Yeni parti, tarih ve gerçek sonuçları gir. PDF/Excel kalite onayı gerektiren taslaktır.','[data-product-archive="coa"]'),
 step('Belge veya revizyon ekle','Belge arşivi / yeni kayıt ile belge adı ve kaynak bilgisi gir; Drive bağlantısı veya desteklenen yerel dosyadan birini seç. Kaydet eski belgeyi değiştirmez.','[data-product-archive] [data-wb-doc]')
],['Kaynak belgeyi ve gerçek parti bilgisini doğrula.','Reçeteleri herkese açık paylaşma.','Ölçüm sonucu uydurma.'],'Sonuç: aynı ürün kimliğine bağlı kaynak belgeler ve yeni analiz taslağı.'),
documents:guide('Evrak Hazırlama','Önce proforma hazırla; müşteri kabul ettiğinde aynı kaydı Kesin siparişe dönüştür. Kesin sipariş kaydedilince lojistik bağlantısı otomatik kurulur. Altı evrak adımı ve kayıt yaşam döngüsü aşağıda açıklanır.',[
 step('1 · Müşteri ve belge bilgileri','Yeni sipariş / evrak ile proforma aç. CRM müşterisini seç; referans, tarih, ülke, para birimi, teslim ve ödeme şartlarını tamamla. Kabul sonrası Kesin siparişe dönüştür düğmesini kullan.','[data-bk="doc-new"]','Örnek: DEMO-01, USD, CFR','main'),
 step('2 · Ürünler ve fiyatlar','Ürünleri katalogdan seç; HS, net kg ve satış/kg değerlerini kontrol et. Çuval, etiket rengi ve parti numarasını doğrula.','.bk-products','1.000 kg × 0,80 USD/kg = 800 USD','items'),
 step('3 · Nakliye ve paket','Yükleme/varış limanı, ambalaj kg, brüt faktör, taşıma koşulları ve gerekiyorsa konteyner dağıtımını gir.','[data-df="packageKg"]','26.000 kg / 25 kg = 1.040 paket','shipping'),
 step('4 · Satış ve ödeme','Ürün toplamı otomatik hesaplanır. Müşteriye eklenen navlunu, tahsilatı ve vadeyi gir. Ticari faturada FOB ve navlun ayrı gösterilir.','#bkFobValue','80.000 USD ürün + 30.000 USD navlun = 110.000 USD toplam','profit'),
 step('5 · Excel ve PDF','Uyarıları kontrol et. Her belgeyi ayrı Excel veya PDF/Yazdır ile al. PDF penceresinde PDF olarak kaydet seç; müşteriye göndermeden önce belgeyi açıp kontrol et.','.bk-doc-output','','output'),
 step('6 · Sağlık sertifikası evrakları','Taahhütname tarihi, GTİP, menşe, gümrük ve parti bilgilerini doğrula. Ek-4, Ek-5, Ek-2, ön izin ve ürün garanti belgelerini hazırla.','.bk-health-customer','','health'),
 step('Kesin sipariş bağlantısı','Proforma lojistik kaydı veya rezervasyon açmaz. Kesin siparişi kaydet; Lojistik kaydını aç ile ilgili kayda geç. Ortak alanlar iki taraftan güncellenir. Ürün miktarı ve fiyat evrakta kalır.','.bk-doc-mode,.bk-doc-history-tabs'),
 step('Arşiv, silme ve geri yükleme','Tamamla / arşivle geçmişi korur ve rezervasyonu kapatır. Yönetici bağlı siparişi sildiğinde iki kayıt aktif listelerden kalkar. Silinen kayıtlar > Geri getir ile geri yüklenir. Fiziksel stok artmaz.','.bk-doc-history-tabs,.bk-doc-lifecycle')
],['Kaydet ile ortak veri tabanına yaz; tamamlanan siparişleri geçmişe taşı.','Banka, GTİP, fiyat, miktar, reçete ve parti bilgilerini teyit et.','Kurum onayı ve yetkili imzası otomatik oluşturulmaz.'],'Sonuç: aynı kayıttan ticari belgeler, yükleme ve sağlık başvuru dosyaları.'),
shortcuts:guide('Kısayollar','Sık kullanılan sistemleri tek yerden aç.',[
 step('İç modüllere git','Üst kartlardan lojistik, navlun, etiket, CRM, evrak veya ürün ekranına geç.','#nav'),
 step('Yeni bağlantı kaydet','Yeni kısayol ile açıklayıcı ad, güvenli HTTPS adresi ve kategori ekle.','[data-bk="new-shortcut"]','Örnek: Taşıyıcı Takip · https://example.com'),
 step('Bağlantıyı aç veya düzenle','Kaydedilen bağlantıdaki Aç düğmesini kullan. Adres değişmişse düzenle ve kaydet.','#content .setting')
],['Parola veya oturum anahtarı içeren bağlantıları ekleme.','Adresin doğru siteye ait olduğunu kontrol et.'],'Sonuç: ortak kullanıma açık, düzenli bağlantı rehberi.'),
vault:guide('Şifre Kasası','Yalnızca yetkili yöneticiler içindir. Şifreler ana parola ile şifrelenir.',[
 step('Kasayı oluştur veya aç','İlk kullanımda en az 12 karakterli güçlü ana parola belirle. Mevcut kasa için ayrı ana parolanı gir. Ana parolayı güvenli şekilde sakla.','#vaultPass'),
 step('Erişim kaydı ekle','Kasa açıkken program adı, kullanıcı adı, şifre ve HTTPS adresini ekle. Mevcut ŞİFRELER.xlsx dosyasını güvenli ortamda içe aktarabilirsin.','[data-action="add-vault"]'),
 step('Gerektiğinde görüntüle','Şifreyi yalnızca gerektiğinde aç. Paylaşımlı ekranda veya ekran görüntüsünde gösterme.','#content table'),
 step('Kapat ve yedek güvenliğini sağla','Kasa başka bölüme geçildiğinde veya üç dakika boşta kalınca kilitlenir. Şifre Excel çıktısı şifresiz olabilir; yalnızca güvenli yerde sakla.','[data-action="lock-vault"]')
],['Ana parola kaybolursa kasa kurtarılamaz.','Şifreleri açık dosya veya sohbet üzerinden paylaşma.'],'Sonuç: ayrı ana parola ile korunan erişim kayıtları.'),
settings:guide('Veri ve Yedekleme','Kayıtların ortak veri tabanında olduğunu unutma; Excel çıktıları ayrı dosyalar olarak alınır.',[
 step('Dört operasyon Excel’ini ayrı indir','Lojistik Kontrol, Lojistik Teklifler, Etiket Kontrol ve yetkiliysen Şifreler dosyasını kendi düğmesinden indir.','.settings'),
 step('Operasyon yedeği al','JSON yedeği ile operasyon kayıtlarının kopyasını sakla. Şifre kasası bu yedeğe dahil değildir. Yedeği şirketin yetkili dosya alanında tut.','[data-action="backup"]'),
 step('Güncel verileri al','Verileri yenile düğmesi sunucudan güncel kayıtları getirir. Açık kayıt düzenlenirken otomatik yenileme yapılmaz.','[data-action="refresh"]'),
 step('Değişiklik çakışmasını çöz','Aynı kaydı başka biri değiştirdiyse sürüm kontrolü eski kaydın üstüne yazmayı önler. Kaydetmeden önce yaptığın değişiklikleri not alıp güncel kaydı aç.','.callout')
],['Excel indirmek veritabanını değiştirmez.','Excel çıktısındaki değişiklikler kendiliğinden panele dönmez.','Şifre dosyasını ayrı güvenli sakla.'],'Sonuç: ayrı Excel çıktıları ve kontrol edilen operasyon yedekleri.'),
audit:guide('İşlem Geçmişi','Yönetici olarak son değişikliklerin ne zaman ve kim tarafından yapıldığını incele.',[
 step('Son değişiklikleri aç','Liste tarih, bölüm, kayıt kimliği, işlem türü ve kullanıcı kimliğini gösterir. Son 150 değişiklik görüntülenir.','#content table'),
 step('Değişiklik ayrıntısını incele','İncele düğmesi ile önceki ve yeni değerleri karşılaştır. Kullanıcı kimliği hesap kaydıyla eşleştirilebilir.','[data-action="audit-detail"]'),
 step('Güncelle','Güncelle düğmesiyle en son değişiklikleri getir. Hatalı kayıtları ilgili modülden düzelt; geçmiş ekranı değişiklik yapmaz.','[data-action="refresh"]')
],['Kayıt kimliği ile sipariş numarası aynı olmak zorunda değildir.','Denetim ekranı yöneticiye özeldir.'],'Sonuç: değişikliklerin izlenebilirliği.'),
help:guide('Yardım Merkezi','Her çalışma alanının kılavuzu farklıdır. İstediğin bölüme giderek kendi işlem sırasını incele.',[
 step('Bölümü seç','Kartlardan çalışacağın alanı aç. Her sayfanın üstünde Kullanım kılavuzu düğmesi bulunur.','.bk-help-grid'),
 step('Ekranda göster','Kılavuzdaki Ekranda göster düğmeleri ilgili alanı vurgular. Kayıt oluşturmaz veya veri değiştirmez.','.bk-help-grid'),
 step('Alan açıklamalarını kullan','Karmaşık alanların yanındaki küçük bilgi düğmesini aç. Tanım, giriş biçimi ve örnek görüntülenir.','.bk-help-grid')
],['Genel ekran turu isteğe bağlıdır.','Bilgi kutuları işlem sırasında açılıp kapatılabilir.'],'Sonuç: ihtiyaç duyduğun anda erişilebilen modül rehberleri.')
};
const docGuides={
main:guide('Müşteri ve belge bilgileri','Birinci adım: siparişin kim için, hangi şartlarla hazırlandığını tanımla.',[
 step('Müşteriyi seç','CRM müşterisi veya mevcut lojistik siparişi seç. Manuel giriş de mümkün. Otomatik gelen resmî ad, adres ve ülkeyi doğrula.','#docCustomer'),
 step('Belge referansını ve tarihlerini tamamla','Sipariş/proforma numarası, proforma ve fatura tarihlerini gir. Fatura ve packing list numaraları otomatik türetilir.','[data-df="reference"]','DEMO-01 → DEMO-01-C, DEMO-01-P'),
 step('Satış koşullarını belirle','Para birimi, Incoterm, ödeme şekli, fiyat geçerliliği ve sevkiyat süresini teyit et. Form M ve BA yalnızca gerektiğinde girilir.','[data-df="incoterm"]'),
 step('Satıcı ve bankayı doğrula','Şirket ve banka bilgilerini kontrol et. IBAN, SWIFT veya para birimi değişirse banka teyidini tekrar yap.','[data-df="bankReviewed"]'),
 step('Sonraki adıma geç','Sonraki adım veya Enter ile devam et. Zorunlu alan eksikse ilgili kutuya yönlendirilirsin.','.bk-stage-footer')
],['Müşteri, ülke, referans, belge tarihleri, para birimi ve teslim şekli gerekli.','Banka bilgisi doğrulanmadan kesin fatura gönderme.'],'Sonuç: ürün girişine hazır sipariş.'),
items:guide('Ürünler ve fiyatlar','İkinci adım: miktar, ürün kimliği, fiyat ve ambalaj eşleşmesini tamamla.',[
 step('Katalogdan ürün seç','Ürünü listeden seç veya manuel yaz. Katalogdaki doğrulanmış fiyat/kg ve ülke ambalajı gelebilir; farklı reçeteyi aynı ürün kabul etme.','.bk-products'),
 step('HS ve miktarı tamamla','Her satırın HS kodunu, net kg ve satış/kg değerini gir. Tutar otomatik hesaplanır.','[data-ik="qty"]','26 ton = 26.000 kg; fiyat 1,15 USD/kg ise 29.900 USD'),
 step('Maliyet ve fiyat referansını kontrol et','Maliyet/kg sadece dahili kâr hesabı içindir. Fiyat referansı varsa tarih ve müşteri koşulunu kontrol et; birimi doğrulamadan uygulama.','[data-bk="product-reference"]','1.150 USD/ton ÷ 1.000 = 1,15 USD/kg'),
 step('Çuval, etiket ve partiyi seç','Çuval seçildiğinde görsel varsa görüntülenir; ülke kuralını gerektiğinde tanımla. Etiket rengi, etiket adı ve parti no ayrı alanlardır.','[data-ik="bag"]'),
 step('Satırları bitir','Ürün satırı ekle ile diğer ürünleri gir. Boş çuval / etiketleri doldur mevcut fiyatları değiştirmeden katalog eşleşmesini yapar.','[data-bk="doc-add-item"]')
],['HS kodu, ürün adı, net kg ve satış fiyatı zorunlu.','Fiyat birimi kg olmalı; ton fiyatını doğrudan yazma.','Çuval ve etiketleri üretime göndermeden kontrol et.'],'Sonuç: ürün ve sipariş toplamları hazır.'),
shipping:guide('Nakliye ve paket','Üçüncü adım: doğru taşıma ve paket verisiyle packing list ve yükleme talimatı oluştur.',[
 step('Liman ve nakliye türü','Menşe, yükleme/varış limanı, taşıma türü ve booking bilgilerini gir. Packing list limanı yalnızca farklıysa doldur.','[data-df="loadingPort"]'),
 step('Paket ve brüt ağırlık','Paket kg, tür ve brüt faktörü gerçek ambalaj ağırlığına göre gir. Üretim tarihi, SKT ve parti numaralarını kontrol et.','[data-df="grossFactor"]','Net 26.000 kg × 1,0125 = 26.325 kg brüt'),
 step('Konşimento talimatı','BL türü ve freight term alanlarını forwarder ile teyit et. Notify party, place of receipt ve place of delivery bilgilerini taşıma anlaşmasından al.','[data-df="blType"]'),
 step('Konteyner planı','Konteyner tipi, sayısı ve net ton limitini belirle. Gerekli konteyner sayısını hesapla düğmesi ile planı oluştur.','[data-bk="auto-container-count"]','260 ton / 26 ton = 10 konteyner'),
 step('Dağıtımı doğrula','Auto ile sırayla dağıt; manual ile konteyner başına ürün/paket adedini düzenle. Konteyner ve mühür numarası bilindiğinde eklenir.','#containerEditor')
],['Gerçek brüt limit, dara ve VGM taşıyıcıdan teyit edilmeli.','Paket adedi tam sayı olmalı.','Konteyner planı net miktarla eşleşmeli.'],'Sonuç: sevkiyat ve packing list bilgileri hazır.'),
profit:guide('Satış ve ödeme','Dördüncü adım: ticari toplamı, dahili kârlılığı ve tahsilatı ayrı hesapla.',[
 step('Satış toplamını kontrol et','Ürün satırları FOB/ürün toplamını oluşturur. Manuel FOB veya nihai toplam yalnızca gerekirse gir; normalde boş bırak.','[data-df="fobOverride"]'),
 step('Navlunu ayır','Müşteriye eklenen navlun gelir kısmıdır. Gerçek navlun maliyeti gider kısmıdır. Ürün fiyatı zaten CFR ise navlunu iki kez ekleme.','[data-df="freightRevenue"]','80.000 ürün + 30.000 ek navlun = 110.000 USD satış'),
 step('Gerçek maliyetleri tamamla','Ürün maliyetleri ürün adımında kg başına; fiili navlun, sigorta ve diğer giderler toplam tutar olarak girilir. Masraf yoksa 0 yaz.','[data-df="freightCost"]'),
 step('Tahsilatı gir','Tahsil edilen toplam ve varsa ödeme vadesini yaz. Kalan alacak satış toplamından tahsilat düşülerek hesaplanır.','[data-df="paid"]'),
 step('Kârı kontrol et','Maliyetler tamamlanınca tahmini kâr ve marj görünür. Dahili hesaplama müşteri evraklarına eklenmez.','#bkFobValue','Kâr 20.000 / satış 100.000 × 100 = %20')
],['Tüm tutarlar sipariş para biriminde olmalı.','Eksik maliyet varsa kâr gösterilmez.','Manuel toplamla satır toplamını çeliştirme.'],'Sonuç: satış, gider, marj ve kalan alacak bilgisi.'),
output:guide('Evrak çıktıları','Beşinci adım: doğru belgeyi seç, indir ve müşteriye göndermeden kontrol et.',[
 step('Önce uyarıları kontrol et','Eksik alanlar burada görünür. Uygun adımı açıp düzelt; gerekiyorsa yalnızca TASLAK çıktı al.','#docOutputChecks'),
 step('Ticari belgeyi seç','Proforma teklif/ön fatura, Commercial Invoice satış faturası, Packing List paket ve ağırlık bilgisi, Sipariş Formu üretim içindir.','.bk-doc-output'),
 step('Excel indir','İlgili kartın Excel düğmesi tek belgeyi XLSX olarak indirir. Tüm evraklar · ayrı sekmeler seçeneği birleşik çalışma kitabı oluşturur.','[data-bk="doc-xlsx"]'),
 step('PDF kaydet','PDF / Yazdır seçeneği baskı penceresi açar. Hedef olarak PDF olarak kaydet seç; A4 önizleme, taşma ve sayfa sayısını kontrol et.','[data-bk="doc-pdf"]'),
 step('Dahili belgeleri ayır','Dahili maliyet / kâr Excel şirket içindir. Konteyner bazlı packing list gerekirse ayrı alınır. İrsaliye şablonu resmî e-İrsaliye değildir.','[data-bk="doc-internal-xlsx"]'),
 step('Kaydet ve lojistiğe aktar','Kesin sipariş kaydedildiğinde lojistik otomatik bağlanır. Lojistik kaydını aç aynı kayda gider. Arşiv normalde salt okunurdur; yetkili arşiv düzeltmesi ayrı işlemdir.','[data-bk="doc-to-logistics"]')
],['Müşteri adı, referans, GTİP, net/brüt, fiyat ve toplamı kontrol et.','Dahili maliyet belgesini müşteriye gönderme.','Tarayıcı açılır pencere izni gerekebilir.'],'Sonuç: kontrol edilmiş Excel/PDF evrakları.'),
health:guide('Sağlık sertifikası evrakları','Altıncı adım: başvuru belgelerinin değişken alanlarını ve ürün beyanlarını doğrula.',[
 step('Ana sipariş verilerini kontrol et','Müşteri, adres, ülke, ürün ve miktarlar siparişten gelir. Taahhütname tarihi ve üretim/SKT/parti bilgilerini doğrula.','.bk-health-customer'),
 step('Sağlık alanlarını tamamla','12 haneli GTİP, çıkış gümrüğü, menşe, üretim yılı, taşıma, sıcaklık ve işletme kayıt no alanlarını gerçek sevkiyata göre kontrol et.','[data-health="hs12"]'),
 step('Taahhütnameleri ve ön izni al','Ek-4 ve Ek-5 birer, Ek-2 ekli liste ve ön izin ikişer nüsha olarak hazırlanır. Word/PDF ve ekli liste Excel seçenekleri vardır.','[data-bk="health-all"]'),
 step('Garanti belgelerini hazırla','Her ürün için doğru şablonu seç, içeriği ve hayvansal menşe beyanını güncel reçeteyle karşılaştır. Gerekirse düzeltip doğrulama kutusunu işaretle.','.bk-warranty-table'),
 step('Başvuru listesini tamamla','Beyanname, ön bildirim, ekli liste, ön izin, taahhütnameler, garanti, fatura, packing list ve etiketleri kontrol et. Resmî belgeleri yetkili sistemden al.','.bk-checklist'),
 step('Onay ve imzaları tamamla','Kurum referansı, onayı, mühür ve yetkili imza otomatik oluşturulmaz. Hazırlanan belgeleri imza ve resmî başvuru öncesi doğrula.','[data-health-check="reviewed"]')
],['Geçmiş şablonun güncel mevzuat ve reçeteye uyduğunu kontrol et.','Ürün içeriğini doğrulamadan garanti beyanı verme.','Kurumdan alınan sertifika ayrıca dosyaya eklenir.'],'Sonuç: kontrol listesiyle takip edilen sağlık sertifikası başvuru dosyası.')
};
const drawerGuides={
orders:guide('Lojistik siparişi · kayıt formu','Sipariş satırının değişken bilgilerini düzenle.',[
 step('Siparişi tanımla','Bağlı evrak varsa firma, referans, ülke, konteyner ve liman ortaktır. İki ekrandan değiştirip kaydedebilirsin. Teklif seçmeden ekipmanı teyit et.','[name="company"]'),
 step('Nakliyeyi planla','Forwarder, hat, fiyat, booking ve tarihleri tamamla. ETD, ETA ve transit gün alanları birbirine bağlıdır.','[name="etd"]'),
 step('Belge ve üretimi güncelle','SS, BL, menşe, DHL, CoA/Etiket ve üretim durumlarını gerçek duruma göre seç.','[name="ss"]'),
 step('Kaydet','Kaydet ile bağlı evrak da ortak alanları alır. Vazgeç ile değişiklikleri kaydetmeden kapat.','button[form="editForm"]'),
 step('Bağlı evrak ve silme','Evrak Hazırlama’yı aç aynı evraka döner. Yönetici bağlı siparişi silerse evrak da silinen kayıtlara taşınır. Geri getirme Evrak Hazırlama bölümündedir.','.bk-flow-drawer-tools')
],['Teklif USD ve taşıma kapsamını kontrol et.','ETA gerçek varış teyidi değildir.'],'Sonuç: güncel sipariş kaydı.'),
quotes:guide('Navlun teklifi · kayıt formu','Seçilen limana bir taşıma fiyatı ekle.',[
 step('Forwarder ve tipi seç','Forwarder, konteyner tipi ve denizyolu hattını seç.','[name="company"]'),
 step('Tutar ve süreleri gir','USD fiyatı, TT, FT ve varsa ardiyesiz tarih/cut-off bilgilerini tekliften al.','[name="price"]'),
 step('Tarih ve kayıt','Teklifin verildiği tarihi gir; Kaydet ile listeye ekle.','[name="date"]')
],['Kapsamı ve geçerliliği teyit et.'],'Sonuç: karşılaştırılabilir navlun teklifi.'),
labels:guide('Etiket stoku · kayıt formu','Sayımları ve açık etiket siparişlerini doğru birimle güncelle.',[
 step('Paket bilgisi','Paket içi adet ve minimum paket sayısını doğrula.','[name="pack"]'),
 step('İki katı say','Tam paket ve açık adetleri ayrı gir. Saydıysan 0, saymadıysan boş.','[name="lowerFull"]'),
 step('Rezervasyon ve sipariş','Panel siparişleri etiketleri otomatik ayırır. Manuel ayrılan adet alanını yalnızca panel dışı siparişler için kullan. Bekleyen paket ve teslim tarihlerini gir.','[name="pending"]'),
 step('Teslimi işle','Alınan paket/tarihi kaydet. Fiziksel stokta ilgili katı artır ve bekleyeni azalt; Kaydet.','[name="receivedPackages"]')
],['Teslim alınan paket alanı stoku otomatik artırmaz.'],'Sonuç: güncel stok ve ihtiyaç hesabı.'),
customers:guide('Müşteri · kayıt formu','Bir firmanın temel bilgilerini gelecekteki evraklarda kullanmak için kaydet.',[
 step('Resmî firma bilgileri','Firma adı, ülke, varsa kısa lojistik kodu, adres ve vergi no.','[name="company"]'),
 step('İletişim','Yetkili, e-posta, telefon ve WhatsApp bilgilerini gir.','[name="person"]'),
 step('Takip ve ticari şartlar','Müşteri durumu, sorumlu, sonraki takip, ödeme ve teslim şartlarını gir. Kaydet.','[name="nextContact"]')
],['Firma adını ve adresi belgeden teyit et.'],'Sonuç: tekrar kullanılabilir müşteri bilgileri.'),
opportunities:guide('Satış fırsatı · kayıt formu','Henüz gerçekleşmemiş bir satış ihtimalini kaydet.',[
 step('Müşteri ve konu','Müşteriyi seç, teklif/fırsat adını gir.','[name="customerId"]'),
 step('Tahmin ve aşama','Aşama, para birimi, tahmini tutar ve kazanma olasılığını yaz.','[name="probability"]'),
 step('Takip ve kayıt','Tahmini kapanış, sonraki takip, sorumlu ve notları gir; Kaydet.','[name="nextContact"]')
],['Tahmin satış veya fatura değildir.'],'Sonuç: takip edilebilir fırsat.'),
crm_activities:guide('Görüşme · kayıt formu','Müşteriyle kurulan iletişimi ve sonraki adımı kaydet.',[
 step('Görüşmeyi tanımla','Müşteri, tarih, kanal ve konuyu seç.','[name="customerId"]'),
 step('Not ve sonraki adım','Görüşme sonucunu ve tekrar iletişime geçilecek tarihi yaz. Kaydet.','[name="nextContact"]')
],['Tarih girilmezse sonraki takip listesine düşmeyebilir.'],'Sonuç: müşteri görüşme geçmişi.'),
products:guide('Ürün · kayıt formu','Onaylı ürün verisi ile geçmiş fiyat referansını birbirinden ayır.',[
 step('Ürünü tanımla','Ürün adı, varsa kodu, HS ve kategorisini gir.','[name="name"]'),
 step('Ambalajı belirle','Gerçek paket kg, genel çuval ve etiket bilgisi. Ülke kuralları katalogdan ayrıca yönetilir.','[name="pack"]'),
 step('Onaylı fiyat ve maliyet','Para birimini seç, doğrulanmış kg fiyatını gir. Kaydet.','[name="price"]')
],['Kaynak birim ton ise kg fiyatına dönüştür.'],'Sonuç: siparişlerde kullanılabilir ürün kartı.'),
ports:guide('Yeni liman · kayıt formu','Navlun teklifleri için yeni bir ülke-liman eşleşmesi tanımla.',[step('Ülke ve liman','Ülkeyi seç ve resmî liman adını gir. Mevcut limanla aynı kaydı açma.','[name="port"]'),step('Kaydet','Kaydettikten sonra limanı seçip navlun teklifi ekle.','button[form="editForm"]')],['Liman adı daha sonra bu sürümde düzenlenemez.'],'Sonuç: teklif girişine hazır liman.'),
contacts:guide('Forwarder · kayıt formu','Tekrar teklif isteyebileceğin iletişim kaydı.',[step('Firma ve kişi','Firma adı, ilgili kişi ve doğru e-posta adresini gir.','[name="company"]'),step('Kaydet','Rehberde kullanılmak üzere kaydet.','button[form="editForm"]')],['Kişinin iletişim bilgisini doğrula.'],'Sonuç: forwarder rehberi kaydı.'),
vault:guide('Erişim kaydı · kayıt formu','Kasa ana parolasıyla korunan erişim bilgisi.',[step('Bilgileri gir','Program, kullanıcı adı, parola ve güvenli adresi ekle.','[name="program"]'),step('Kaydet ve kilitle','Kaydet ile şifreli kayıt yazılır; işi bitirince kasayı kilitle.','button[form="editForm"]')],['Parolayı ekran paylaşımında gösterme.'],'Sonuç: şifreli erişim kaydı.'),
shortcuts:guide('Kısayol · kayıt formu','Şirket için sık kullanılan bir bağlantıyı kaydet.',[step('Bağlantıyı tanımla','Ad, HTTPS adresi, kategori ve açıklamayı gir.','[name="url"]'),step('Kaydet','Kaydet ile ortak kısayol listesine ekle.','button[form="editForm"]')],['Oturum anahtarı içeren URL ekleme.'],'Sonuç: güvenli hızlı erişim bağlantısı.')
};
const sharedFields={
 country:f('Ülke','Müşterinin veya sevkiyatın hedef ülkesini seç. Liman ve ambalaj kuralları bu bilgiye bağlı olabilir.'),
 port:f('Liman','Varış limanını seç. Navlun fiyatları ülke ve liman eşleşmesine göre listelenir.','APAPA, Lagos'),
 incoterm:f('Incoterm','Satıcı ve alıcının taşıma, masraf ve risk sorumluluklarını belirleyen teslim şeklini seç.','EXW, FOB, CFR, CIF — sözleşmeye göre'),
 currency:f('Para birimi','Bu kaydın tutarlarının para birimi. Kur dönüşümü otomatik varsayılmaz.','USD'),
 payment:f('Ödeme koşulu','Müşteriyle anlaşılan avans, bakiye veya vadeyi yaz.','%50 avans, %50 yükleme öncesi'),
 nextContact:f('Sonraki takip tarihi','Müşteriyle yeniden iletişim kurulacak gün. Bugün ve gecikmiş tarihler CRM Takip listesinde görünür.','18.12.2026'),
 taxId:f('Vergi / NTN no','Müşterinin ülkesindeki resmî vergi kimliği. Belge veya müşteri kaydından doğrula.'),
 hs:f('HS Code','Ürünün gümrük tarife kodu. Ürüne ve hedef ülkenin istediği hane sayısına göre doğrula.','Örnek biçim: 230990'),
 pack:f('Ambalaj kg','Bir ambalajın net ağırlığı, kg cinsinden.','25 kg'),
 bag:f('Çuval adı','Fiziksel çuvalın katalogdaki tasarımı. Ülkeye göre farklı çuval kullanılabilir; etiketten ayrı bir bilgidir.'),
 labelColor:f('Etiket rengi','Ürün için kullanılacak gerçek etiket rengi. Ülkeye göre değişebilir.','Beyaz, kırmızı, sarı'),
 label:f('Etiket adı','Çuvala yapıştırılacak etiketin üzerindeki ürün adı veya etiketi tanımlayan isim.'),
 owner:f('Sorumlu kişi','Bu müşteri veya satış fırsatını takip edecek ekip üyesi.')
};
const fields={
 orders:{
  quoteId:f('Mevcut navlun teklifinden doldur','Ülke ve liman eşleşen bir teklif seç. Forwarder, hat, USD fiyatı, konteyner tipi ve sayısal TT varsa otomatik gelir. Tarih ve şartları teyit et.'),
  price:f('Navlun fiyatı (USD)','Taşıyıcının teyit ettiği navlun tutarını USD olarak gir. Teklifin konteyner başı mı toplam mı olduğunu notta veya ilgili kayıtta kontrol et.','3500'),
  forwarder:f('Forwarder','Nakliye organizasyonunu yapan lojistik firması. Denizyolu hattıyla aynı firma olmak zorunda değildir.'),
  line:f('Denizyolu hattı','Gemiyi/konteyner taşımasını işleten taşıyıcı hat.','MSC, Maersk, CMA CGM'),
  etd:f('ETD','Tahmini kalkış tarihi. Gemi programı değişirse güncelle. ETD + transit süre ile ETA hesaplanabilir.'),
  eta:f('ETA','Tahmini varış tarihi. Gerçek teslim veya limana giriş teyidi değildir.'),
  transitDays:f('Transit süre','Tahmini yolculuk süresi gün cinsinden. ETD ile birlikte girildiğinde ETA hesaplanır.','25 gün'),
  cutoff:f('Cut-off','Taşıyıcının belirttiği yük veya evrak son kabul tarihi. Kesin saat ve cut-off türünü ayrıca teyit et.'),
  loading:f('Yükleme tarihi','Fabrikada/depoda planlanan veya gerçekleşen yükleme günü. Durum alanları tarihe göre tahmin üretir.'),
  booking:f('Booking no','Forwarder veya hattın verdiği rezervasyon referansı.','Taşıyıcı rezervasyon numarası'),
  tracking:f('Tracking bağlantısı','Taşıyıcının gemi veya konteyner takip adresi. Güvenli ve doğru URL gir.'),
  trackingLabel:f('Tracking açıklaması','Takip adresini veya son sevkiyat durumunu tanımlayan kısa not.'),
  ss:f('SS — Sağlık Sertifikası','Başvuru/teslim durumunu seç. Sağlık sertifikasının kendisi yetkili kurumdan alınır.'),
  bl:f('BL — Bill of Lading','Konşimento hazırlık/onay/teslim durumunu seç.'),
  origin:f('Menşe belgesi','Certificate of Origin belgesinin hazırlanma ve teslim durumunu takip et.'),
  dhl:f('DHL / evrak gönderimi','Orijinal belgelerin kargo ile gönderilme ve ulaşma durumunu takip et.'),
  coa:f('CoA / Etiket','Analiz sertifikası ve etiketlerin onay/hazırlık durumunu gerçek duruma göre seç.'),
  production:f('Üretim','Sipariş üretiminin planlama, üretimde veya hazır olma durumunu seç.'),
  loadingStatus:f('Yükleme durumu','Fiziksel yüklemenin planlandığı, sürdüğü veya tamamlandığı durum.'),
  containerType:f('Konteyner tipi','Rezervasyonda belirtilen konteyner ölçüsü/türü.','20 FT, 40 HC'),
  containerCount:f('Konteyner sayısı','Bu sipariş için ayrılan toplam konteyner adedi.','10')
 },
 quotes:{
  company:f('Forwarder','Teklifin geldiği lojistik firması. Taşıyıcı hat ayrı alandır.'),
  size:f('Konteyner tipi','Aynı tip/ölçüdeki fiyatları karşılaştır.','20 FT, 40 HC'),
  line:f('Hat','Teklifi taşıyacak denizyolu hattı.','MSC'),
  price:f('Teklif fiyatı (USD)','Kaynak teklifin USD tutarını gir. Konteyner başı fiyat ve masraf kapsamını forwarder ile teyit et.','3500'),
  tt:f('TT — Transit Time','Taşımanın tahmini süresi. Gün cinsinden yazılır; aralık varsa kaynak ifadeyi koru.','25 gün'),
  ft:f('FT — Free Time','Taşıyıcının tanıdığı ücretsiz süre. Başlangıç noktası, demuraj/detention ve terminal koşullarını teyit et.','14 gün'),
  freeUntil:f('Ardiyesiz tarih','Ücretsiz sürenin bitiş tarihi biliniyorsa gir. FT gün sayısından farklıdır.'),
  cutoff:f('Cut-off','Belirli sefer için son yük/evrak kabul tarihi. Teklifin verilme tarihi değildir.'),
  date:f('Teklif tarihi','Forwarder fiyatı hangi gün verdi? Yeni fiyat geldikçe yeni tarihli teklif ekle.','11.12.2026')
 },
 labels:{
  pack:f('Paket içi adet','Bir tam etiket paketindeki gerçek etiket sayısıdır.','1050 adet'),
  minPack:f('Minimum paket','Stok uyarısının paket cinsinden alt sınırı. Minimum adet = paket içi adet × minimum paket.','3 paket × 1050 = 3150 adet'),
  countDate:f('Son sayım tarihi','Gerçek fiziksel sayımın yapıldığı tarih.'),
  lowerFull:f('Muhasebe tam paket','Alt katta kapalı/tam paketlerin sayısı.','3 paket'),
  upperFull:f('Laboratuvar tam paket','Üst katta kapalı/tam paketlerin sayısı.','2 paket'),
  lowerOpen:f('Muhasebe açık adet','Alt kattaki açılmış paketlerde kalan tekil etiketlerin toplamı.','800 adet'),
  upperOpen:f('Laboratuvar açık adet','Üst kattaki açılmış paketlerde kalan tekil etiketlerin toplamı.','600 adet'),
  pending:f('Bekleyen paket','Sipariş edilmiş fakat henüz teslim alınmamış paket adedi. Fiziksel stoka dahil değildir.','5 paket'),
  reserved:f('Müşteriye ayrılan adet','Belirli siparişlere ayrılmış ve başka siparişte kullanılamayacak etiket adedi.','1200 adet'),
  orderDate:f('Sipariş tarihi','Etiket tedarikçisine siparişin verildiği tarih.'),
  expectedDate:f('Beklenen teslim tarihi','Tedarikçinin planlanan teslim günü; gelene kadar fiziksel stoka ekleme.'),
  receivedPackages:f('Teslim alınan paket','Son teslimde gelen paket sayısını kaydet. Bu alan otomatik stok artırmaz; ilgili katı artırıp bekleyeni azalt.','2 paket geldi: kat +2, bekleyen −2'),
  receivedDate:f('Teslim alınan tarih','Etiketlerin fiilen teslim alındığı gün.')
 },
 customers:{shortName:f('Kısa firma adı / lojistik kodu','Mevcut lojistik kayıtlarında kullanılan kısaltma. Resmî firma adı yerine fatura üzerinde kullanılmaz.'),status:f('Müşteri durumu','Yeni aday: henüz müşteri değil; aktif: güncel müşteri; takipte: temas sürüyor; pasif: aktif takip gerekmiyor.'),lastContact:f('Son görüşme','Müşteriyle en son iletişim kurduğun tarih. Görüşme geçmişi ayrıca kaydedilir.')},
 opportunities:{customerId:f('Müşteri','Fırsatın bağlı olduğu müşteriyi seç.'),stage:f('Aşama','Teklifin güncel satış durumunu seç. Kazanıldı/kaybedildi aşamaları açık fırsatlardan ayrılır.'),amount:f('Tahmini teklif tutarı','Gerçekleşmesi beklenen satışın tahmini toplam değeri. Fatura tutarı değildir.'),probability:f('Kazanma olasılığı (%)','Fırsatın kazanılmasına ilişkin tahmini yüzde. 0–100 arasında girilir.','40'),expectedDate:f('Tahmini kapanış','Satış kararının beklendiği tarih; takip tarihi ile aynı olmak zorunda değil.')},
 crm_activities:{customerId:f('Müşteri','Bu görüşmenin ilgili olduğu kayıtlı müşteriyi seç.'),channel:f('Görüşme kanalı','İletişimin gerçekleştiği yol.','WhatsApp, e-posta, toplantı'),subject:f('Konu','Görüşmenin kısa ve ayırt edici başlığı.','Numune talebi')},
 products:{code:f('Ürün kodu','Şirket içinde ürün tanımlamak için kullanılan kod. HS koduyla aynı değildir.'),price:f('Birim satış / kg','Doğrulanmış güncel satış fiyatı. Para birimi / kg olarak gir.','1150 USD/ton = 1,15 USD/kg'),cost:f('Birim maliyet / kg','Dahili, doğrulanmış üretim/tedarik maliyeti. Para birimi / kg.','750 USD/ton = 0,75 USD/kg')},
 shortcuts:{url:f('HTTPS bağlantısı','Açılacak sitenin güvenli adresi. Şifre, token veya oturum parametresi içeren bağlantı kullanma.')},
 vault:{password:f('Erişim şifresi','Bu, ilgili sisteme ait parola; kasanın ana parolası değildir. Yalnızca yetkili kullanım için kaydet.')}
};
const docFields={
 docCustomer:f('CRM müşterisi','Kayıtlı müşteriyi seçtiğinde firma adı, adres, ülke ve iletişim gibi bilgiler doldurulur. Otomatik gelenleri doğrula.'),
 docOrder:f('Mevcut lojistik siparişi','Daha önce oluşturulan lojistik kaydını seçip nakliye ve müşteri bilgilerini belge dosyasına taşı. Ürünleri ayrıca gir.'),
 reference:f('Sipariş / proforma no','Ana belge referansı. CI ve PL numaraları bu referanstan türetilir.','DEMO-01 → DEMO-01-C / DEMO-01-P'),
 formM:f('Form M Number','İthalat işlemi kapsamında müşteri tarafından verilen referans. Yalnızca ilgili sevkiyat için gerekli ise doldur.'),
 baNumber:f('BA Number','İlgili ithalat/banka işlem referansı. Müşteri evrakındaki gerçek numarayı kullan, yoksa boş bırak.'),
 orderDate:f('Proforma tarihi','Proforma Invoice üzerinde kullanılacak belge tarihi.'),
 invoiceDate:f('Fatura / PL tarihi','Commercial Invoice ve packing list için kullanılacak tarih.'),
 validity:f('Fiyat geçerliliği','Teklif fiyatının geçerli olduğu süre veya bitiş tarihi.','15 gün'),
 shipmentTime:f('Sevkiyat süresi','Ticari anlaşmada belirtilen hazırlık/sevkiyat süresi.','Avans sonrası 20 gün'),
 status:f('Kayıt durumu','İç iş akışını takip eder: taslak, hazır, gönderildi veya tamamlandı. Seçim tek başına belgeyi göndermez.'),
 bankName:f('Banka','Ödeme alınacak şirket hesabının banka adı. Resmî banka bilgileriyle doğrula.'),
 swift:f('SWIFT / BIC','Uluslararası banka tanımlama kodu. Bankanın doğrulanmış bilgisini kullan.'),
 iban:f('IBAN','Ödeme alınacak hesap numarası. Yetkili banka kaydından teyit et; örnek veya tahmini hesap kullanma.'),
 bankCurrency:f('Hesap para birimi','Ödemenin alınacağı banka hesabının para birimi. Sipariş para birimiyle uyumunu kontrol et.'),
 bankReviewed:f('Banka kontrolü','IBAN, SWIFT, banka adı ve hesap para birimini gerçekten teyit ettiğinde Onaylandı seç. Bilgi değişirse teyit sıfırlanır.'),
 sellerTax:f('Satıcı vergi no','Birsen Kimya’nın geçerli resmî vergi numarasını kontrol et.'),
 origin:f('Menşe ülke','Ürünün menşe ülkesi; varış veya yükleme ülkesi ile karıştırma.'),
 loadingPort:f('Yükleme limanı','Gemiye yüklemenin yapıldığı kalkış limanı. Kara/hava taşımalarında gerçek taşıma bilgisine göre doldur.'),
 packingPort:f('Packing list varış limanı','Packing list üzerinde farklı bir varış/terminal adı gerekiyorsa gir. Boşsa ana varış limanı kullanılır.'),
 vessel:f('Vessel & voyage','Gemi adı ve sefer numarası. Booking veya konşimento taslağından al.'),
 booking:f('Booking ref','Rezervasyon referansı. Taşıyıcıdan alınan numara.'),
 batch:f('Genel parti no','Üretimin lot/parti referansı. Ürün satırındaki ayrı parti no varsa önceliklidir.','Örnek: 5617'),
 productionDate:f('Üretim tarihi','Gerçek üretim günü. Etiket, garanti ve sağlık evraklarıyla tutarlı olmalı.'),
 expiryDate:f('SKT — Son tüketim tarihi','Ürünün doğrulanmış raf ömrüne göre son tüketim tarihi.'),
 packageKg:f('Paket kg','Tek ambalajın net ağırlığı. Sistem bütün sipariş için bu ortak değeri kullanır.','26.000 / 25 = 1.040 paket'),
 packageType:f('Paket türü','Fiziksel ambalajın türü.','KRAFT BAGS, PP BAGS, DRUMS'),
 pallet:f('Palet / paket','Sevkiyatta kullanılan palet veya taşıma ünitesinin açıklaması.'),
 unitCount:f('Palet / ünite sayısı','Taşıma ünitesinin adedi, çuval sayısıyla karıştırma.'),
 grossFactor:f('Brüt faktör','Brüt = net × faktör. Ambalaj ağırlığını içeren gerçek oranı gir. 1,0125 nete %1,25 ekler.','26.000 × 1,0125 = 26.325 kg'),
 containerCount:f('Konteyner sayısı','Planlanan konteyner adedi. Gerekli sayı net ağırlık ve ton limiti ile hesaplanabilir.'),
 containerType:f('Konteyner tipi','Taşıyıcı tarafından teyit edilen tip.','20 FT, 40 HC'),
 netLimitMt:f('Net limit / konteyner (ton)','Her konteynere yüklenebilecek net ürün tonajı. Brüt taşıma limiti ve VGM ayrıca kontrol edilir.','26 ton = 26.000 kg'),
 shippingIncoterm:f('Ek navlun teslim şekli','Navlun ilavesinden sonraki teslim şartı. Örneğin ürün toplamı FOB, navlun ilavesiyle CFR ise CFR seç.'),
 blType:f('Konşimento türü','ORIGINAL, EXPRESS RELEASE, TELEX RELEASE veya SEA WAYBILL gibi taşıyıcının teyit ettiği belge türü.'),
 freightTerm:f('Navlun ödeme türü','PREPAID: taşıma ücretinin kalkış tarafında ödenmesi; COLLECT: varışta tahsil edilmesi. Taşıma anlaşmasına göre seç.'),
 placeReceipt:f('Place of receipt — Ön taşıma','Taşıyıcının yükü teslim aldığı yer. Yükleme limanından farklı olabilir.','Kahramankazan, Ankara'),
 placeDelivery:f('Place of delivery — Son taşıma','Taşıyıcının sözleşmeye göre teslim edeceği nihai yer. Varış limanından farklı olabilir.'),
 notifyCompany:f('Notify party','Yükün varışında bilgilendirilecek taraf. Boş bırakılırsa consignee bilgisi kullanılır.'),
 notifyAddress:f('Notify adresi','Bilgilendirilecek firmanın doğru adresi.'),
 secondNotifyCompany:f('Second notify','Gerekliyse ikinci bilgilendirilecek firma; yoksa boş bırak.'),
 secondNotifyAddress:f('Second notify adresi','İkinci bilgilendirme tarafının adresi.'),
 allocationMode:f('Dağıtım biçimi','Auto: ürünleri belirlenen limite göre sırayla dağıtır. Manual: her konteynerin ürün/paket adetlerini sen girersin.'),
 targetMargin:f('Hedef kâr marjı','Kârın satış tutarına oranı. Maliyet üzerinden eklenen yüzde (markup) ile aynı değildir. Marjı uygula satış fiyatlarını değiştirir.','Maliyet 80, hedef marj %20 → satış 100'),
 fobOverride:f('FOB toplamı (manuel)','Normalde ürün satırlarından hesaplanır. Yalnızca doğrulanmış alternatif FOB toplamı gerekiyorsa doldur; aksi halde boş bırak.'),
 freightRevenue:f('Müşteriye eklenen navlun','Müşterinin faturasına ilave edilen taşıma bedeli. Ürün fiyatı zaten CFR ise çift navlun oluşmamalı.','80.000 + 30.000 = 110.000 USD'),
 manualTotal:f('Nihai toplam (manuel)','Satır + navlun toplamı yerine kullanılacak özel nihai tutar. Normalde boş bırak. Fatura tutarı ile tutarlılığı kontrol et.'),
 freightCost:f('Gerçek navlun maliyeti','Şirketin taşıma için ödeyeceği toplam tutar. Faturaya eklenen navlundan farklı olabilir. Masraf yoksa 0.','Müşteriye 5000, taşıyıcıya 4000'),
 insuranceCost:f('Sigorta maliyeti','Şirketin ödeyeceği toplam sigorta bedeli. Yoksa 0 yaz.'),
 otherCost:f('Diğer masraflar','Kâr hesabında dikkate alınacak diğer doğrulanmış giderlerin toplamı. Yoksa 0.'),
 paid:f('Tahsil edilen toplam','Müşteriden alınmış toplam ödeme. Kalan alacak = satış toplamı − tahsilat.'),
 paymentDue:f('Ödeme vadesi','Kalan ödemenin sözleşmeye göre beklenen son tarihi.')
};
const healthFields={
 date:f('Taahhütname tarihi','Ek-4, Ek-5 ve başvuru evrakında kullanılacak gerçek tarih.'),
 country:f('Alıcı ülke (belgede)','Siparişin hedef ülkesi. Belgedeki yazımı ve güncelliği kontrol et.'),
 hs12:f('G.T.İ.P. (12 hane)','Ön izin belgesinin 12 haneli tarife kodu. Geçmiş örnekten gelen varsayılanı ürün ve mevzuat için doğrula.'),
 customs:f('Çıkış gümrüğü','Fiilî ihracatta kullanılacak yetkili gümrük müdürlüğü.'),
 origin:f('Menşe','İhraç edilecek ürünün gerçek menşei.'),
 productionYear:f('Üretim yılı','Üretim tarihindeki yıl.'),
 pack:f('Ambalaj şekli','Ekli liste ve ön izinde kullanılacak ambalaj tanımı.','ÇUVAL'),
 temperature:f('Depolama / nakil sıcaklığı','Ürünün doğrulanmış muhafaza ve taşıma koşulu, °C cinsinden. Geçmiş varsayılanı kontrol et.'),
 transport:f('Nakil aracı','Gerçek taşıma aracı.','Gemi / Vessel veya Kamyon / Truck'),
 registration:f('İşletme kayıt/onay','Yetkili kurum tarafından verilmiş geçerli işletme kayıt veya onay tarihi ve numarası.'),
 reference:f('Ekli liste referansı','Yetkili süreçte verilen referans biliniyorsa gir. Kendiliğinden referans oluşturma.'),
 certificate:f('Sağlık sertifikası no','Resmî olarak verilmiş sertifika numarası biliniyorsa gir; başvuru aşamasında boş kalabilir.'),
 warrantyDate:f('Garanti belgesi tarihi','Garanti belgesinin yetkili tarafından teyit edilen tarihi.'),
 warrantyNo:f('Garanti belge no','Garanti belgesi için kullanılan doğrulanmış şirket referansı.')
};
const itemFields={
 productId:f('Ürün listesi','Ürün seçildiğinde kayıtlı ürün adı, HS, onaylı fiyat ve ülkeye uygun ambalaj bilgisi gelebilir.'),
 qty:f('Net kg','Satılacak net ürün miktarı kg cinsinden. Tonu 1.000 ile çarp.','26 ton = 26000 kg'),
 price:f('Satış / kg','Bir kilogramın satış fiyatı. Geçmiş fiyat referansının birimini ve teslim şartını doğrula.','1150 USD/ton = 1,15 USD/kg'),
 cost:f('Maliyet / kg','Dahili ürün maliyeti. Müşteri evrakında gösterilmez.','750 USD/ton = 0,75 USD/kg'),
 batch:f('Parti no','Üretim lotu. Ürün bazında etikette ve sağlık evrakında eşleşmeli.'),
 bag:sharedFields.bag,labelColor:sharedFields.labelColor,label:sharedFields.label,hs:sharedFields.hs
};
const headerInfo={
 quotes:{'forwarder':fields.orders.forwarder,'hat':fields.orders.line,'konteyner':fields.quotes.size,'teklif (usd)':fields.quotes.price,'tt':fields.quotes.tt,'ft':fields.quotes.ft,'cut-off':fields.quotes.cutoff,'rds / ardiyesiz':fields.quotes.freeUntil,'teklif tarihi':fields.quotes.date},
 orders:{'hat':fields.orders.line,'navlun (usd)':fields.orders.price,'eta':fields.orders.eta,'evrak':f('Evrak durumu','Sağlık sertifikası, BL ve menşe kayıtlarına göre hazırlık özeti.'),'durum':f('Sevkiyat durumu','Yükleme ve ETA tarihleri ile üretim durumundan türetilir. ETA geçti, teslim edildi demek değildir.')},
 labels:{'toplam stok':f('Toplam stok','Muhasebe ve laboratuvar adetlerinin toplamı. İki katın sayımı da gerekli.','3150 + 2100 = 5250 adet'),'boştaki stok':f('Boştaki stok','Toplam fiziksel stoktan müşteriye ayrılan adet düşülür. Bekleyen sipariş henüz dahil değildir.','5250 − 1200 = 4050 adet'),'minimum':fields.labels.minPack,'bekleyen / alınan':f('Bekleyen / alınan paket','Bekleyen: henüz gelmeyen. Alınan: son teslim kaydı. Teslim alındığında fiziksel sayımı ayrıca güncelle.'),'sipariş / teslim tarihi':f('Tarihler','Siparişin verildiği gün, planlanan teslim ve fiilî teslim ayrı kaydedilir.'),'alınacak paket':f('Alınacak paket','Minimum adetten, boştaki stok ve bekleyen siparişin karşılayacağı adet düşülür. Kalan ihtiyaç paket başı adede bölünüp yukarı yuvarlanır.','Eksik 1200 / 1050 → 2 paket'),'durum':f('Stok durumu','Yeterli, sipariş bekleniyor, sipariş gerekli, stok tükendi veya sayım bekleniyor. Minimum ve mevcut sayımlara bağlıdır.')},
 crm:{'aşama':fields.opportunities.stage,'tahmini tutar':fields.opportunities.amount,'sonraki takip':sharedFields.nextContact,'takip':sharedFields.nextContact,'durum':fields.customers.status},
 products:{'hs / paket':f('HS / paket','Gümrük tarife kodu ve tek ambalajın kg ağırlığı.'),'onaylı fiyat / kg':fields.products.price,'kaynak maliyet':f('Kaynak maliyet','Tarihsel maliyet kaydıdır. Birim ve güncellik doğrulanmadan onaylı kg maliyeti olmaz.'),'kaynak satış / yeni':f('Kaynak satış / yeni','Geçmiş satış/fiyat listelerindeki tutarlar. Ülke, müşteri ve teslim şartına bağlı referanstır.'),'ülke · çuval / etiket':f('Ülke ambalaj kuralı','Ülkeye göre ayrı çuval adı ve etiket rengi eşleşmesi.')},
 documents:{'ürün listesi / adı':itemFields.productId,'hs code':sharedFields.hs,'net kg':itemFields.qty,'tutar':f('Satır tutarı','Net kg × satış/kg. Otomatik hesaplanır.','1000 × 1,15 = 1150 USD'),'çuval / görsel':itemFields.bag,'etiket / parti':f('Etiket ve parti','Etiket rengi, ürün etiketi adı ve üretim parti numarası ayrı alanlardır.'),'net limit (t)':docFields.netLimitMt,'boş net kg':f('Boş net kg','Konteynerin net limitinden yüklenen net kg çıkarılır. Negatifse planı kontrol et.'),'mühür no':f('Mühür no','Taşıyıcı/tesis tarafından verilen gerçek konteyner mühür numarası; henüz bilinmiyorsa boş.'),'konteyner no':f('Konteyner no','Fiziksel konteynerin gerçek kimliği. Booking aşamasında bilinmiyorsa daha sonra gir.'),'içerik teyidi':f('Garanti içeriği teyidi','Geçmiş garanti şablonunu güncel reçete ve menşe beyanıyla karşılaştırmadan işaretleme.') }
};
const statInfo={
 'toplam sayılan stok':headerInfo.labels['toplam stok'],
 'kullanılabilir stok':headerInfo.labels['boştaki stok'],
 'bekleyen sipariş':fields.labels.pending,
 'uyarı':headerInfo.labels.durum,
 'stok uyarıları':headerInfo.labels.durum,
 'açık / eta geçmemiş':headerInfo.orders.durum,
 'en düşük kayıtlı fiyat':f('En düşük kayıtlı fiyat','Görünen fiyatların en düşüğü; konteyner tipi ve teklif kapsamını kontrol et.'),
 'hesaplanan kâr':f('Hesaplanan kâr','Maliyetleri tamamlanan kayıtların tahmini kâr toplamı; kesin muhasebe kârı değildir.'),
 'tahmini kâr':f('Tahmini kâr','Satış toplamı − ürün ve fiili sevkiyat maliyetleri. Maliyetler eksikse hesaplanmaz.'),
 'toplam maliyet':f('Toplam maliyet','Ürün maliyetleri + gerçek navlun + sigorta + diğer giderler.'),
 'açık alacak':docFields.paid,'kalan alacak':docFields.paid,
 'satış toplamı':f('Satış toplamı','Ürün/FOB toplamı + müşteriye eklenen navlun, veya doğrulanmış manuel nihai toplam.'),
 'açık fırsatlar':f('Açık satış fırsatları','Kazanıldı veya kaybedildi olarak kapanmamış fırsatlar.'),
 'takip gereken':f('Takip gereken','Bugün veya gecikmiş müşteri, fırsat ve görüşme takipleri.')
};
const docsInfo={
 pi:f('Proforma Invoice','Ön fatura/teklif. Müşteri, ürün, fiyat, ödeme ve teslim şartları.'),
 ci:f('Commercial Invoice','Ticari satış faturası. Göndermeden önce ürün, tutar, banka ve müşteri bilgilerini doğrula.'),
 pl:f('Packing List','Paket, net/brüt ağırlık, ürün ve varsa konteyner dağıtımı.'),
 order:f('Sipariş Formu','Üretim için ürün, miktar, çuval görseli, etiket ve parti bilgileri.'),
 delivery:f('İrsaliye Fatura','Dahili irsaliye/fatura şablonu; resmî e-Fatura/e-İrsaliye entegrasyonu değildir.'),
 instruction:f('Yükleme Talimatı','Shipper, consignee, notify, konşimento ve sevkiyat koşulları.'),
 container:f('Container Loading','Konteyner bazında yüklenen ürün ve miktar planı.'),
 ek4:f('Ek-4 Etiket Taahhütnamesi','Kaynak şablondaki taahhütname. Tarih ve ilgili firma bilgilerini kontrol et; yetkili imza gerekir.'),
 ek5:f('Ek-5 Taahhütname','Alıcı ülke talebine göre üretilen ürünlere ilişkin taahhütname; ülke ve firma verileri doğrulanmalı.'),
 permit:f('İhracat Ön İzin Belgesi','Başvuru için hazırlanan ön izin şablonu. Resmî kurumun referans ve onay alanları boş kalır.'),
 annex:f('Ek-2 Ekli Liste','Ürün, paket, net miktar, parti, SKT ve işletme bilgileri. Geçmiş kontrol listesinde iki nüsha.'),
 healthall:f('Başvuru seti','Ek-2 ve ön izin ikişer; Ek-4, Ek-5 birer nüsha olarak PDF baskı penceresine gider. Garanti ve dış kaynak belgeleri ayrıca hazırlanır.')
};
let manual=null,pop=null,anchor=null,highlight=null,activeSteps=[],infoRecords=new Map(),seq=0,scheduled=false,manualKey='';
const norm=s=>String(s??'').trim().toLocaleLowerCase('tr-TR').replace(/\s+/g,' ');
function ctx(){return window.BK?.helpContext?.()||{page:typeof page!=='undefined'?page:'home',drawerType:null,hasDraft:false}}
function infoButton(data){
 const key='bkh-'+(++seq);infoRecords.set(key,data);
 const button=document.createElement('button');button.type='button';button.className='bkh-info';button.textContent='!';button.dataset.helpAction='info';button.dataset.helpKey=key;button.setAttribute('aria-label',data.title+' hakkında bilgi');button.setAttribute('aria-expanded','false');button.title=data.title+' — bilgi';return button;
}
function addInfo(host,data,style=''){
 if(!host||!data||host.querySelector(':scope > .bkh-info'))return;
 host.classList.add('bkh-has-info');if(style)host.classList.add(style);host.append(infoButton(data));
}
function fieldData(el,c){
 if(el.dataset.health!==undefined)return healthFields[el.dataset.health];
 if(el.dataset.df!==undefined){const k=el.dataset.df;const more={packingMode:f('Yükleme şekli','Paletsiz çuvallı, paletli veya ambalajsız dökme seç. Paletli yükte palet sayısı gerekir; ambalajsız dökmede çuval sayısı kullanılmaz.'),documentLanguage:f('Belge dili','Ticari belgelerde Türkçe veya İngilizce şablon seç. Müşteriye özel serbest metinleri hedef dilde gir.','English'),invoiceUnit:f('Fatura miktar birimi','KG seçilirse kg fiyatı, MT seçilirse ton fiyatı ve ton miktarı gösterilir. Toplam tutar değişmez.','1.000 kg × 1,15 = 1 MT × 1.150'),bankBranch:f('Banka şubesi','Hesabın doğrulanmış şubesi. Gerekmiyorsa boş bırak.'),includeStandardDocs:f('Standart evrak notu','Müşteri evrakına standart belge listesini ve ek belge masraf notunu ekler. Yalnızca anlaşmada varsa Evet seç.'),commercialNote:f('Müşteriye özel belge notu','Proforma ve ticari faturada yer alacak ek ticari açıklama. Dahili notları buraya yazma.')};return more[k]||docFields[k]||sharedFields[k]}
 if(el.id==='docCustomer'||el.id==='docOrder')return docFields[el.id];if(el.id==='bkSellerProfile')return f('Satıcı şirket','Belgenin düzenlendiği şirket. Şirket değişirse resmî firma ve banka hesabı da değişir.','Birsen Kimya veya Bregan Gıda');
 if(el.id==='vaultPass')return f('Ana parola','Şifre kasasını açmak için kullanılan ayrı ana parola. Unutulursa kasa kurtarılamaz.');
 const name=el.name;if(!name)return null;
 return fields[c.drawerType]?.[name]||sharedFields[name];
}
function decorate(){
 scheduled=false;const c=ctx();
 if(anchor&&!anchor.isConnected)closeInfo();
 for(const node of [root(),document.getElementById('drawerRoot'),document.getElementById('bkV33Dialog')].filter(Boolean)){
  for(const field of qa('.field',node)){const label=q('label',field),el=q('input,select,textarea',field);if(!label||!el)continue;const data=fieldData(el,c);addInfo(label,data,'bkh-field-label')}
  for(const th of qa('th',node)){
   const label=norm(window.BKI18n?.original(th.dataset.helpOriginal||th.textContent)||th.dataset.helpOriginal||th.textContent);let d=(headerInfo[c.page]||{})[label];if(c.page==='documents'&&!d){if(label.startsWith('satış / kg'))d=itemFields.price;else if(label.startsWith('maliyet / kg'))d=itemFields.cost;}
   if(d){th.dataset.helpOriginal=th.dataset.helpOriginal||th.textContent;addInfo(th,d,'bkh-table-label')}
  }
  for(const lab of qa('.stat-label,.port-metrics small',node)){const d=statInfo[norm(window.BKI18n?.original(lab.dataset.helpOriginal||lab.textContent)||lab.dataset.helpOriginal||lab.textContent)];if(d){lab.dataset.helpOriginal=lab.dataset.helpOriginal||lab.textContent;addInfo(lab,d,'bkh-stat-label')}}
  for(const card of qa('.bk-doc-output .setting',node)){
   const h=q('h2',card),b=q('[data-bk="doc-xlsx"],[data-bk="health-docx"]',card),d=b&&docsInfo[b.dataset.bkid];addInfo(h,d,'bkh-card-label')
  }
  if(c.page==='documents'&&c.hasDraft){
   for(const el of qa('.bk-item-editor .panel-head small',node))addInfo(el,f('Katalog ve ambalaj','Katalog, ülke kuralı ve elle girilen bilgiler ayrı tutulur. Boş çuval/etiket alanlarını katalogdan doldurmak fiyatları değiştirmez.'),'bkh-stat-label')
  }
  if(c.page==='documents'&&c.hasDraft&&c.docTab==='health'){
   for(const h of qa('.bk-confirm',node))if(q('[data-health-check="reviewed"]',h))addInfo(h,f('Sağlık alanı teyidi','Bu kutu yalnızca müşteri, ürün, GTİP, menşe, işletme kayıt ve taşıma bilgilerini gerçekten kontrol ettikten sonra işaretlenir.'))
  }
 }
 // Drop keys for buttons no longer in the DOM, keeping memory bounded during rerender.
 const alive=new Set(qa('[data-help-key]').map(x=>x.dataset.helpKey));for(const key of infoRecords.keys())if(!alive.has(key))infoRecords.delete(key);
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(decorate)}}
function removeHighlight(){if(highlight){highlight.classList.remove('bkh-highlight');highlight=null}}
function closeInfo(restore=false){if(anchor){anchor.setAttribute('aria-expanded','false');if(restore&&anchor.isConnected)anchor.focus?.()}anchor=null;pop?.remove();pop=null;removeHighlight()}
function placeInfo(){
 if(!pop||!anchor)return;if(!anchor.isConnected){closeInfo();return}const a=anchor.getBoundingClientRect(),v=pop.getBoundingClientRect(),g=12,w=window.innerWidth,h=window.innerHeight;
 if(a.bottom<0||a.top>h||a.right<0||a.left>w){closeInfo();return}
 const x=Math.max(g,Math.min(a.left,w-v.width-g));let y=a.bottom+8;if(y+v.height>h-g)y=a.top-v.height-8;if(y<g)y=Math.max(g,h-v.height-g);pop.style.left=x+'px';pop.style.top=y+'px';
}
function openInfo(el,data,showTarget=false){
 if(!data)return;data=window.BKI18n?.infoText(data)||data;if(anchor===el&&pop&&!showTarget){closeInfo(true);return}closeInfo();anchor=el;
 if(el.classList.contains('bkh-info'))el.setAttribute('aria-expanded','true');
 if(showTarget){highlight=el;el.classList.add('bkh-highlight')}
 pop=document.createElement('aside');pop.id='bkhInfoBox';pop.className='bkh-pop';pop.setAttribute('role','dialog');pop.setAttribute('aria-label',data.title);
 pop.innerHTML=`<div class="bkh-pop-head"><strong>${escH(data.title)}</strong><button type="button" class="bkh-close" data-help-action="close-info" aria-label="Bilgiyi kapat">×</button></div><p>${escH(data.body)}</p>${data.example?`<div class="bkh-example"><b>Örnek</b><span>${escH(data.example)}</span></div>`:''}<div class="bkh-pop-footer">Bu açıklama kaydı değiştirmez.</div>`;
 document.body.append(pop);placeInfo();if(!showTarget)q('.bkh-close',pop)?.focus();
}
function selectedGuide(c){
 if(c.page==='documents'&&c.hasDraft&&c.purpose==='proforma'&&!c.drawerType)return guide('Hızlı Proforma','Tek giriş ekranında müşteriye teklif hazırla; kabul edildiğinde aynı kaydı kesin sipariş yap.',[step('Müşteri ve banka hesabı','Satıcı şirket, para birimi, belge dili ve müşteriyi seç. Referans, tarih, teslim ve ödeme şartlarını gir. Banka profili seçilen para birimine bağlıdır.','#bkSellerProfile'),step('Ürün ve fiyat','Katalogdan ürün seç; HS, net kg ve satış/kg gir. Fatura miktar birimini KG veya MT seçebilirsin. Toplam otomatik hesaplanır.','.bk-products'),step('Excel veya PDF al','Paket, liman ve varsa ek navlunu gir. Bilgileri kontrol et. Proforma Excel veya Proforma PDF düğmesiyle belge al. Kaydet; müşteri onaylayınca Kesin siparişe dönüştür düğmesini kullan. Kesin sipariş kaydedilince lojistik otomatik bağlanır.','.bk-v35-quick-output')],['Teklif fiyatını, ödeme koşulunu ve banka hesabını teyit et.','Proforma gerçek satış veya lojistik kaydı değildir.'],'Sonuç: bağımsız proforma dosyası.');
 if(c.drawerType&&drawerGuides[c.drawerType])return drawerGuides[c.drawerType];
 if(c.page==='products'&&c.productDetail)return pageGuides.productDetail;
 return pageGuides[c.page]||pageGuides.home;
}
function renderManual(mode='all'){
 if(!manual)return;const c=ctx(),g=selectedGuide(c),docMode=c.page==='documents'&&!c.drawerType&&!(c.hasDraft&&c.purpose==='proforma');
 const options=docMode?['all',...Object.keys(docGuides)]:[];
 if(!options.includes(mode))mode='all';manualKey=mode;
 const original=docMode&&mode!=='all'?docGuides[mode]:g;const active=window.BKI18n?.englishGuide(c,original,mode)||original;
 activeSteps=active.steps.map(x=>({...x,section:docMode&&mode!=='all'?mode:x.section||''}));
 const tabs=docMode?`<div class="bkh-manual-tabs">${[['all','Tüm süreç'],['main','1 · Müşteri'],['items','2 · Ürün'],['shipping','3 · Nakliye'],['profit','4 · Satış'],['output','5 · Çıktı'],['health','6 · Sağlık']].map(([k,t])=>`<button type="button" data-help-action="manual-tab" data-help-mode="${k}" aria-pressed="${mode===k}">${t}</button>`).join('')}</div>`:'';
 manual.innerHTML=`<div class="bkh-manual-header"><div><small>KULLANIM KILAVUZU</small><h2 id="bkhManualTitle">${escH((window.BKI18n?.englishGuide(c,g,'all')||g).title)}</h2></div><button type="button" class="bkh-close" data-help-action="close-manual" aria-label="Kapat">×</button></div>${tabs}<div class="bkh-manual-body"><div class="bkh-manual-intro">${mode!=='all'?`<strong>${escH(active.title)}</strong>`:''}<p>${escH(active.intro)}</p></div>${docMode&&mode==='all'&&!c.hasDraft?'<div class="bkh-manual-hint">Belge dosyası henüz açık değil. Önce Yeni sipariş / evrak oluştur veya Sipariş geçmişinden arşiv kaydını aç. Aşamaların ayrıntıları yukarıdaki sekmelerde.</div>':''}<div class="bkh-steps">${activeSteps.map((s,i)=>`<div class="bkh-step"><span class="bkh-num">${i+1}</span><div class="bkh-step-body"><h3>${escH(s.title)}</h3><p>${escH(s.body)}</p>${s.example?`<div class="bkh-example"><b>Örnek</b><span>${escH(s.example)}</span></div>`:''}<div class="bkh-step-actions">${s.target&&(!docMode||c.hasDraft||!s.section||s.section==='main')?`<button type="button" class="bkh-show" data-help-action="show-step" data-help-index="${i}">Ekranda göster <span aria-hidden="true">↗</span></button>`:''}${docMode&&mode==='all'&&s.section?`<button type="button" class="bkh-show" data-help-action="manual-tab" data-help-mode="${s.section}">Adımı ayrıntılı öğren</button>`:''}</div></div></div>`).join('')}</div><section class="bkh-check"><h3>Bitirmeden önce</h3><ul>${active.check.map(v=>`<li>${escH(v)}</li>`).join('')}</ul></section><p class="bkh-finish">${escH(active.finish)}</p></div><div class="bkh-manual-footer"><span>Yardım açmak kayıtları değiştirmez.</span><div>${!c.drawerType&&c.purpose!=='proforma'?'<button type="button" class="btn" data-help-action="tour">Ekran turu</button>':''}<button type="button" class="btn primary" data-help-action="close-manual">Tamam</button></div></div>`;
}
function closeManual(){const el=manual;manual=null;activeSteps=[];if(el){try{el.close()}catch{}el.remove()}}
function openManual(mode){
 closeInfo();closeManual();const c=ctx();if(c.page==='documents'&&c.hasDraft&&c.purpose!=='proforma'&&!c.drawerType&&!mode)mode=c.docTab;
 manual=document.createElement('dialog');manual.id='bkhManual';manual.className='bkh-manual';manual.setAttribute('aria-labelledby','bkhManualTitle');document.body.append(manual);renderManual(mode||'all');
 manual.addEventListener('cancel',e=>{e.preventDefault();closeManual()});manual.showModal();q('[data-help-action="close-manual"]',manual)?.focus();
}
function showStep(index){
 const s=activeSteps[index],c=ctx();if(!s)return;closeManual();
 if(c.page==='documents'&&!c.drawerType&&s.section&&c.hasDraft&&c.purpose!=='proforma' ){window.BK.goDocTab(s.section);if(ctx().docTab!==s.section){toast('Önce bu adımdan önceki zorunlu alanları tamamla.');return}}
 if(c.page==='crm'&&s.section&&c.crmTab!==s.section){q(`[data-bk="crm-tab"][data-bkid="${s.section}"]`)?.click()}
 if(c.page==='quotes'&&s.section&&c.quotesTab!==s.section){q(`[data-action="tab-${s.section}"]`)?.click()}
 requestAnimationFrame(()=>{const current=ctx();const searchRoot=current.drawerType?document.getElementById('drawerRoot'):root();const visible=x=>!!x&&x.getClientRects().length>0&&getComputedStyle(x).visibility!=='hidden'&&!x.closest('[hidden]');let candidates=searchRoot?qa(s.target,searchRoot):[];if(!current.drawerType)candidates=[...candidates,...qa(s.target,document)];for(const x of candidates){const d=x.closest('details.bk-doc-block');if(d&&!d.hidden)d.open=true}let el=candidates.find(visible);if(!el&&candidates.some(x=>x.closest('#bkMobileActionPanel')))el=qa('[data-mobile-actions]').find(visible);if(!el&&current.page==='documents'&&current.hasDraft&&s.section==='main')el=q('#docCustomer',root())||q('[data-df="reference"]',root());
  if(!el&&current.page==='documents'&&!current.hasDraft&&s.section==='main')el=q('[data-bk="doc-new"]',document);
  if(!el){toast('Bu alan henüz görünmüyor. Önce gerekli kaydı aç veya oluştur.');return}
  if(el.closest('details.bk-doc-block'))el.closest('details.bk-doc-block').open=true;el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});openInfo(el,s,true)
 })
}
function dispatch(e){
 const el=e.target.closest?.('[data-help-action]');if(!el)return;
 e.preventDefault();e.stopImmediatePropagation();const a=el.dataset.helpAction;
 if(a==='info'){openInfo(el,infoRecords.get(el.dataset.helpKey));return}
 if(a==='close-info'){closeInfo(true);return}
 if(a==='close-manual'){closeManual();return}
 if(a==='open-manual'){openManual();return}
 if(a==='manual-tab'){renderManual(el.dataset.helpMode);q('.bkh-manual-body',manual)?.scrollTo(0,0);return}
 if(a==='show-step'){showStep(Number(el.dataset.helpIndex));return}
 if(a==='tour'){closeManual();window.BK.startPageGuide();return}
}
document.addEventListener('click',dispatch,true);
document.addEventListener('click',e=>{if(pop&&!pop.contains(e.target)&&!(anchor?.contains?.(e.target)))closeInfo()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pop){e.preventDefault();e.stopImmediatePropagation();closeInfo(true)}},true);
window.addEventListener('resize',placeInfo);
window.addEventListener('scroll',placeInfo,true);
function start(){
 for(const el of [root(),document.getElementById('drawerRoot')].filter(Boolean))new MutationObserver(schedule).observe(el,{childList:true,subtree:true});new MutationObserver(schedule).observe(document.body,{childList:true});
 schedule();
}
window.BKHelp={openManual,decorate,schedule,closeAll:()=>{closeInfo();closeManual()},isOpen:()=>!!(manual||pop),pageGuides,docGuides,drawerGuides,fieldData,selectedGuide};
start();
})();
