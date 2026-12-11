(function localization(){
'use strict';
let current='tr';try{current=localStorage.getItem('bk-ui-language')==='en'?'en':'tr'}catch{}
const raw=`Genel Bakış|Overview
Lojistik Kontrol|Logistics
Navlun Teklifleri|Freight Quotes
Etiket Stok|Label Inventory
CRM & Satış|CRM & Sales
Evrak Hazırlama|Documents
Ürün Kataloğu|Product Catalogue
Kısayollar|Shortcuts
Şifre Kasası|Password Vault
Veri ve Yedekleme|Data & Backups
İşlem Geçmişi|Audit History
Nasıl Kullanılır?|How to use
ŞİRKET YÖNETİM PANELİ|COMPANY MANAGEMENT PANEL
BK · Dış Ticaret Merkezi|BK · Foreign Trade Centre
Kullanım kılavuzu|User guide
Kılavuz|Guide
Bu sayfada|On this page
İşlem sırası|Workflow
Kapat|Close
Tamam|Done
Vazgeç|Cancel
Kaydet|Save
Yeni kayıt|New record
YENİ KAYIT|NEW RECORD
KAYIT AYRINTISI|RECORD DETAILS
Giriş yap|Sign in
Çıkış|Sign out
Çıkış yap|Sign out
E-posta adresi|Email address
E-posta|Email
Şifre|Password
Parola|Password
Yönetici|Administrator
Editör|Editor
Görüntüleyici|Viewer
Yetkilendirilmiş hesabınızla giriş yapın.|Sign in with your authorized account.
Giriş yapın.|Sign in.
Güncelle|Refresh
Verileri yenile|Refresh records
Excel indir|Download Excel
JSON yedeği|JSON backup
Ara|Search
Temizle|Clear
Seçiniz|Select
Seç veya yaz|Select or type
Düzenle|Edit
Aç|Open
İncele|View
Sil|Delete
Kaydı sil|Delete record
Yeni sipariş|New order
Yeni sipariş / evrak|New order / documents
Yeni proforma|New proforma
Proformayı kaydet|Save proforma
Tam siparişe dönüştür|Convert to full order
Yeni teklif|New quote
Teklif ekle|Add quote
Yeni liman|New port
Yeni iletişim|New contact
Yeni renk|New colour
Yeni müşteri|New customer
Yeni fırsat|New opportunity
Görüşme ekle|Add activity
Yeni ürün|New product
Yeni kısayol|New shortcut
Liman teklifleri|Port quotes
Forwarder rehberi|Forwarder directory
Firma / Sipariş|Company / Order
Ülke / Liman|Country / Port
Ülke / liman|Country / port
Tüm ülkeler|All countries
Tüm limanlar|All ports
Tüm durumlar|All statuses
Tüm tipler|All types
Ülke seçin|Select country
Liman seçin|Select port
Ülke seçiniz|Select country
Liman seçiniz|Select port
Önce ülke / liman seçiniz|Select country / port first
Forwarder seçiniz|Select forwarder
Hat seçiniz|Select carrier
Tip seçiniz|Select type
Manuel giriş / teklif seç|Manual entry / select quote
+ Diğer / yeni değer|+ Other / new value
Hat|Carrier
Denizyolu hattı / taşıyıcı|Ocean carrier
Navlun (USD)|Freight (USD)
Navlun fiyatı (USD)|Freight price (USD)
Navlun teklifi|Freight quote
Mevcut navlun teklifinden doldur|Fill from existing quote
Konteyner|Container
Konteyner tipi|Container type
Konteyner sayısı|Container count
Teklif (USD)|Quote (USD)
Teklif tarihi|Quote date
Ardiyesiz tarih|Free time end date
Görünen kayıt|Visible records
Fiyat alınan|Priced quotes
En düşük kayıtlı fiyat|Lowest recorded price
Konteyner grubu|Container group
Firma|Company
Firma adı|Company name
İlgili kişi|Contact person
İletişim bilgileri|Contact details
Firma bilgileri|Company details
Sipariş bilgileri|Order details
Nakliye|Transport
Evraklar|Documents
Ürün / üretim|Product / production
Sipariş no|Order no.
Yükleme|Loading
Yükleme tarihi|Loading date
Yükleme durumu|Loading status
Transit süre (gün)|Transit time (days)
Booking no|Booking no.
Tracking bağlantısı|Tracking link
Tracking açıklaması|Tracking description
Evrak|Documents
Durum|Status
Menşe|Origin certificate
Üretim|Production
Hazırlanıyor|In preparation
Teslim edildi|Submitted
Hazır|Ready
Bekleniyor|Pending
Onaylandı|Approved
Teslim alındı|Received
Gönderildi|Sent
Ulaştı|Delivered
Beklemede|Pending
Planlamada|In planning
Üretiliyor|In production
Planlandı|Planned
Yükleniyor|Loading
Yükleme yapıldı|Loaded
ETA geçti|ETA passed
Yolda|In transit
Ürünler hazır|Products ready
Üretim devam ediyor|Production ongoing
Üretim planlaması|Production planned
Belirtilmedi|Not specified
Renk|Colour
Paket içi adet|Labels per pack
Minimum paket|Minimum packs
Son sayım tarihi|Last count date
Etiket bilgileri|Label details
Muhasebe · Alt kat|Accounting · Ground floor
Laboratuvar · Üst kat|Laboratory · Upper floor
Tam paket|Full packs
Açık adet (tahmini)|Loose labels (estimate)
Sipariş / planlama|Order / planning
Bekleyen paket|Pending packs
Sipariş tarihi|Order date
Beklenen teslim tarihi|Expected delivery date
Teslim alınan paket (son teslim)|Received packs (last delivery)
Teslim alınan tarih|Actual receipt date
Müşteriye ayrılan adet|Reserved labels
Sipariş / teslim notu|Order / delivery note
Toplam stok|Total stock
Toplam sayılan stok|Total counted stock
Kullanılabilir stok|Available stock
Bekleyen sipariş|Pending orders
Boştaki stok|Available stock
Minimum|Minimum
Bekleyen / alınan|Pending / received
Sipariş / teslim tarihi|Order / receipt date
Alınacak paket|Additional packs needed
Uyarı|Alert
Stok uyarıları|Stock alerts
SAYIM BEKLENİYOR|COUNT PENDING
STOK TÜKENDİ|OUT OF STOCK
YETERLİ|SUFFICIENT
SİPARİŞ BEKLENİYOR|ORDER PENDING
SİPARİŞ GEREKLİ|ORDER REQUIRED
Renk bazında stok|Stock by colour
Beyaz|White
Sarı|Yellow
Turuncu|Orange
Kırmızı|Red
Yeşil|Green
Mor|Purple
Pembe|Pink
Mavi|Blue
Müşteriler|Customers
Satış fırsatları|Sales opportunities
Görüşme geçmişi|Activity history
Takip listesi|Follow-up list
Müşteri|Customer
Fırsat|Opportunity
Görüşme|Activity
Görüşme / faaliyet|Activity
Sipariş / evrak|Order / documents
Evrak hazırla|Prepare documents
Kısa firma adı / lojistik kodu|Short name / logistics code
Şehir|City
Tercih edilen liman|Preferred port
Adres|Address
Vergi / NTN no|Tax / NTN no.
Müşteri durumu|Customer status
Yeni aday|New lead
Aktif müşteri|Active customer
Takipte|Following up
Pasif|Inactive
Yetkili kişi|Contact person
Telefon|Phone
WhatsApp / mobil|WhatsApp / mobile
Mobil / WhatsApp|Mobile / WhatsApp
Web sitesi|Website
Takip|Follow-up
Son görüşme|Last contact
Sonraki takip|Next follow-up
Sorumlu kişi|Owner
Sorumlu|Owner
Ödeme koşulu|Payment terms
Teslim şekli|Delivery terms
Notlar|Notes
Teklif / fırsat adı|Quote / opportunity title
Satış fırsatı|Sales opportunity
Referans no|Reference no.
Aşama|Stage
Para birimi|Currency
Tahmini teklif tutarı|Estimated quote value
Tahmini tutar|Estimated value
Kazanma olasılığı (%)|Win probability (%)
Tahmini kapanış|Expected close
Kazanıldı|Won
Kaybedildi|Lost
Görüşme tarihi|Activity date
Kanal|Channel
Konu|Subject
Görüşme notu|Activity note
Toplantı|Meeting
Fuar|Trade show
Numune|Sample
Diğer|Other
İletişim|Contact
Ürün kartı|Product record
Ürün kodu|Product code
Ürün adı|Product name
Kategori|Category
Açıklama|Description
Ambalaj kg|Package kg
Çuval adı|Bag name
Genel çuval (ülke kuralı yoksa)|Default bag (if no country rule)
Etiket adı|Label name
Genel etiket rengi|Default label colour
Fiyatlandırma|Pricing
Birim maliyet / kg|Cost / kg
Birim satış / kg|Selling price / kg
Enzim|Enzyme
Toksin bağlayıcı|Toxin binder
Probiyotik|Probiotic
Mineral|Mineral
Vitamin|Vitamin
Yem katkısı|Feed additive
Ürün / Kod|Product / Code
HS / paket|HS / package
Onaylı fiyat / kg|Approved price / kg
Kaynak maliyet|Source cost
Kaynak satış / yeni|Source selling / new
Ülke · Çuval / Etiket|Country · Bag / Label
Ambalaj kuralı|Packaging rule
Ülkeye özel çuval ve etiket|Country-specific bag and label
Çuval seçiniz|Select bag
Ülke kuralı yok|No country rule
Ülke kuralını kaydet|Save country rule
Ürün, kod veya HS ara…|Search product, code or HS…
Sipariş & Evrak Hazırlama|Orders & Documents
Evrak dosyası|Document file
İlk evrak testi|First document test
Nijerya 26. siparişi aç|Open Nigeria order 26
Evrak işlem sırası|Document workflow
Eski XLSM içe aktar|Import legacy XLSM
Logo / çuval görselleri yükle|Upload logo / bag artwork
Evrak dosyaları|Document files
Toplam satış|Total sales
Hesaplanan kâr|Calculated profit
Açık alacak|Outstanding receivables
Satış / kâr Excel|Sales / profit Excel
Referans / Müşteri|Reference / Customer
Belge tarihi|Document date
Satış|Sales
Kâr|Profit
Müşteri, referans veya ülke…|Customer, reference or country…
Listeye dön|Back to list
Kaydedilmemiş değişiklikler|Unsaved changes
Veri tabanında kayıtlı|Saved to database
Örnek test · kaydedilmez|Sample test · not saved
Yeni taslak|New draft
Müşteri seçilmedi|No customer selected
1 · Müşteri & belge|1 · Customer & document
2 · Ürünler & fiyat|2 · Products & prices
3 · Nakliye & paket|3 · Transport & package
4 · Satış & ödeme|4 · Sales & payment
5 · Evrak çıktıları|5 · Document exports
6 · Sağlık sertifikası|6 · Health certificate
Ürün & fiyat|Products & prices
Maliyet|Costs
Çıktılar|Exports
Sağlık|Health
Kontrol et|Review
Sonraki adım →|Next step →
← Önceki|← Previous
Ürün satırları|Product lines
Boş çuval / etiketleri doldur|Fill missing bags / labels
Ürün satırı ekle|Add product line
Ürün kataloğu / adı|Product catalogue / name
Katalog / manuel|Catalogue / manual
Satış / kg|Selling price / kg
Maliyet / kg|Cost / kg
Tutar|Amount
Çuval / görsel|Bag / artwork
Etiket / parti|Label / batch
Fiyat referansı|Price reference
Çuval seç / yaz|Select / enter bag
Görsel bulunamadı|Artwork not found
Çuval seçin|Select bag
Ülke kuralı|Country rule
Etiket rengi|Label colour
Parti no|Batch no.
Hedef kâr marjı (%)|Target profit margin (%)
Maliyet bazlı satış fiyatı|Cost-based selling price
Marjı ürün fiyatlarına uygula|Apply margin to product prices
Sevkiyat ve paketleme|Shipping and packaging
Menşe ülke|Country of origin
Yükleme limanı|Port of loading
Varış limanı|Port of discharge
Packing list varış limanı (farklıysa)|Packing list port (if different)
Nakliye türü|Transport mode
DENİZ YOLU|SEA FREIGHT
KARA YOLU|ROAD FREIGHT
HAVA YOLU|AIR FREIGHT
DEMİR YOLU|RAIL FREIGHT
Genel parti no|Default batch no.
Üretim tarihi|Production date
SKT|Expiry date
Paket kg|Package kg
Paket türü|Package type
Palet / paket|Pallet / package
Palet / ünite sayısı|Pallet / unit count
Brüt faktör|Gross weight factor
Net limit / konteyner (ton)|Net limit / container (MT)
Ek navlun teslim şekli|Delivery terms incl. freight
Konşimento ve yükleme talimatı|Bill of lading and loading instructions
Konşimento türü|Bill of lading type
Navlun ödeme türü|Freight payment terms
Ön taşıma / place of receipt|Place of receipt
Son taşıma / place of delivery|Place of delivery
Notify party (boşsa consignee)|Notify party (consignee if blank)
Notify adresi|Notify address
Notify telefon|Notify phone
Second notify adresi|Second notify address
Second notify telefon|Second notify phone
Özel yükleme notu|Special loading notes
Gerekli konteyner sayısını hesapla|Calculate required containers
Konteyner satırlarını güncelle|Update container rows
Konteyner dağıtımı|Container allocation
Dağıtım biçimi|Allocation method
Otomatik dağıtımı manuel plana kopyala|Copy automatic allocation to manual
Konteyner no|Container no.
Mühür no|Seal no.
Paket|Packages
Brüt kg|Gross kg
Boş net kg|Remaining net capacity (kg)
Satış, masraf ve ödeme|Sales, expenses and payments
FOB toplamı (opsiyonel manuel)|FOB total (optional override)
Müşteriye eklenen navlun|Freight charged to customer
Nihai toplam (opsiyonel manuel)|Final total (optional override)
Gerçek navlun maliyeti|Actual freight cost
Sigorta maliyeti|Insurance cost
Diğer masraflar|Other expenses
Tahsil edilen toplam|Total received
Ödeme vadesi|Payment due date
Satış toplamı|Sales total
Toplam maliyet|Total cost
Tahmini kâr|Estimated profit
Kalan alacak|Outstanding balance
Maliyet girişi eksik|Cost entry incomplete
Kâr hesaplanamadı|Profit unavailable
Marj hesaplanamadı|Margin unavailable
Evrak seti|Document set
PDF / Yazdır|PDF / Print
Tüm evraklar · ayrı sekmeler|All documents · separate sheets
Tüm evraklar · PDF|All documents · PDF
Dahili maliyet / kâr Excel|Internal cost / profit Excel
Lojistik siparişine aktar|Transfer to logistics
Konteyner bazlı packing list|Packing list by container
SİPARİŞ FORMU|ORDER FORM
İRSALİYE FATURA|DELIVERY INVOICE
YÜKLEME TALİMATI|SHIPPING INSTRUCTIONS
Sağlık evrakları|Health documents
Sağlık sertifikası · başvuru dosyası|Health certificate · application file
Taahhütname tarihi|Declaration date
Alıcı ülke (belgede)|Destination country (on document)
G.T.İ.P. (12 hane)|HS tariff code (12 digits)
Çıkış gümrüğü|Exit customs office
Üretim yılı|Production year
Ambalaj şekli|Packaging type
Depolama / nakil sıcaklığı (°C)|Storage / transport temperature (°C)
Nakil aracı|Means of transport
Kayıt/onay tarih ve no|Registration/approval date and no.
Ekli liste referansı (varsa)|Annex reference (if issued)
Verilmiş sağlık sertifika no (varsa)|Issued health certificate no. (if available)
Hazırlanacak belgeler|Documents to prepare
Başvuru seti · PDF|Application set · PDF
Garanti belgeleri|Warranty certificates
İçeriği incele / düzelt|Review / edit contents
İçerik teyidi|Content verification
Başvuru kontrol listesi|Application checklist
Ek-4 · Etiket Taahhütnamesi|Annex 4 · Label declaration
Ek-5 · Taahhütname|Annex 5 · Declaration
İhracat Ön İzin Belgesi|Export pre-authorization form
Ek-2 · Ekli Liste|Annex 2 · Product list
Taslak|Draft
Tamamlandı|Completed
Kontrol edilmedi|Not verified
Hayır|No
Evet|Yes
Sabit satıcı / şirket bilgileri|Saved seller / company details
Banka bilgileri|Bank details
Kayıt durumu|Record status
Dahili notlar|Internal notes
Satıcı ülke|Seller country
Kontrol gereken bilgiler|Information to review
Ekranda göster|Show on screen
Adımı ayrıntılı öğren|Learn this step
Ekran turu|Screen tour
Bitirmeden önce|Before finishing
KULLANIM KILAVUZU|USER GUIDE
Tüm süreç|Full workflow
1 · Müşteri|1 · Customer
2 · Ürün|2 · Products
3 · Nakliye|3 · Transport
4 · Maliyet|4 · Costs
5 · Çıktı|5 · Exports
6 · Sağlık|6 · Health
Örnek|Example
Bu açıklama kaydı değiştirmez.|This information does not change your record.
Yardım açmak kayıtları değiştirmez.|Opening help does not change records.
Yardım Merkezi|Help centre
Yeni kısayol|New shortcut
Kaydedilen bağlantılar|Saved links
Çalışma alanları|Workspaces
Çalışma alanını aç|Open workspace
Kısayol adı|Shortcut name
HTTPS bağlantısı|HTTPS link
Kargo / tracking|Courier / tracking
Gümrük|Customs
Banka|Bank
Şirket|Company
Kasayı aç|Unlock vault
Yeni kasa oluştur|Create vault
Şifreli kasa oluştur|Create encrypted vault
Ana parola|Master password
Ana parola (tekrar)|Repeat master password
Program|Service
Kullanıcı adı / E-posta|Username / Email
Şifreyi göster|Show password
Şifreyi gizle|Hide password
Erişim kaydı|Access record
Veri ve Yedekleme|Data & Backups
Operasyon yedeği|Operations backup
Ortak veri bağlantısı|Shared data connection
Tarih|Date
Bölüm|Module
Kayıt|Record
İşlem|Action
Kullanıcı kimliği|User ID
Ayrıntı|Details
Ekleme|Insert
Güncelleme|Update
Silme|Delete
Değişiklik ayrıntısı|Change details
Önceki değer|Previous value
Yeni değer|New value
Kayıt bulunamadı.|No records found.
Firma, sipariş no, booking…|Company, order no., booking…
Forwarder veya hat ara…|Search forwarder or carrier…
Firma, ülke, kişi veya konu ara…|Company, country, contact or subject…
Katalogdan seç, miktarı ve fiyatı gir. Çuval ve etiket ülke kuralından gelir.|Choose a product, enter quantity and price. Bag and label come from the country rule.
Referans fiyatlar tarihe ve müşteriye bağlıdır. Ürün seçimi geçmiş fiyatı otomatik satış fiyatı yapmaz. Marj = kâr / satış.|Reference prices depend on date and customer. Product selection does not automatically use historic prices. Margin = profit / sales.
25/26 ton net ürün limitidir; brüt taşıma limiti, dara ve VGM ayrıca taşıyıcıyla teyit edilmelidir.|25/26 MT is the net product limit. Verify payload, tare and VGM with the carrier.
Konteyner sayısını belirleyin veya otomatik hesaplayın.|Set the container count or calculate it automatically.
Maliyetler tamamlanmadan kâr gösterilmez. Dahili maliyet ve kâr hiçbir müşteri evrakına eklenmez.|Profit is shown only when costs are complete. Internal costs and profit are not included in customer documents.
Excel ayrı dosyalar halinde indirilir. PDF düğmesi A4 baskı önizlemesini açar; PDF olarak kaydet seçeneğini kullanın.|Excel files download separately. PDF opens A4 print preview; choose Save as PDF.
Müşteri, ülke ve referans no tamamlanmalı.|Complete customer, country and reference no.
Belge tarihleri tamamlanmalı.|Complete document dates.
Ürün adı ve pozitif miktar girilmeli.|Enter product name and positive quantity.
Tüm ürünler için geçerli satış fiyatı girilmeli.|Enter a valid selling price for every product.
HS kodu eksik olan ürünler var.|Some products are missing HS codes.
Ambalaj ağırlığı veya brüt faktör geçersiz.|Invalid package weight or gross weight factor.
Miktar, paket ağırlığına tam bölünmüyor; çuval adedini kontrol edin.|Quantity is not divisible by package weight; check bag count.
Banka bilgileri doğrulanmadı; müşteri evrakından önce teyit edin.|Bank details are not verified; confirm before issuing customer documents.
Banka hesabı eksik.|Bank account details are missing.
Banka hesap para birimi belge ile eşleşmiyor.|Bank account currency does not match the document.
Teslim şekli seçilmeli.|Select delivery terms.
Ödeme koşulu girilmeli.|Enter payment terms.
Negatif tutar girilmiş.|A negative amount was entered.
Hesap ve zorunlu alan kontrolleri tamam. Belgeyi göndermeden önce ticari bilgileri doğrulayın.|Required fields and calculations are complete. Verify commercial details before sending.
Kayıt ortak veri tabanına kaydedildi.|Record saved to shared database.
Evrak dosyası ortak veri tabanına kaydedildi.|Document saved to shared database.
Excel oluşturuldu.|Excel created.
Şirket veya para birimi değiştiğinde uygun hesap seçilir. IBAN, SWIFT veya banka bilgisi değişirse teyit sıfırlanır.|Changing company or currency selects the matching account. Editing account details resets verification.`;
const dict=new Map(raw.split('\n').filter(x=>x.includes('|')).map(x=>{const i=x.indexOf('|');return[x.slice(0,i),x.slice(i+1)]}));
const extra={
'1. Müşteri ve belge bilgileri':'1. Customer and document details','2. Ürün ve fiyatlar':'2. Products and prices','3. Nakliye ve paket':'3. Shipping and packaging','4. Maliyet ve ödeme (isteğe bağlı)':'4. Sales and payment (optional)','5. Evrak çıktıları':'5. Document exports','6. Sağlık sertifikası dosyası':'6. Health certificate file',
'Önce CRM müşterisini seçin veya firma adını yazın. Ülke, referans, tarihler, para birimi ve teslim şeklini tamamlayın.':'Select a CRM customer or enter the company name. Complete country, reference, dates, currency and delivery terms.',
'Katalogdan ürün seçin; HS, net kg ve satış fiyatını kontrol edin. Çuval ve etiket rengini seçin. Maliyet alanı dahili kâr hesabı için isteğe bağlıdır.':'Select products; check HS, net kg and selling price. Select bag and label colour. Use the selling price calculator if needed; cost is not saved to the document.',
'Paket kg, taşıma türü, brüt faktör ve gerekirse limanları girin. Konteyner numarası ve mühür sonradan eklenebilir.':'Enter package kg, transport mode, gross factor and ports if applicable. Container and seal numbers can be entered later.',
'Maliyet, gerçek navlun, sigorta, diğer masraflar ve tahsilatı girin. Ticari evrak için bu alanları doldurmak zorunlu değil.':'Enter freight charged to the customer, collections and payment due date.',
'Fatura, proforma, packing list ve sipariş formunu kontrol edin. Excel ayrı indirilir; PDF tarayıcı baskı önizlemesinden kaydedilir.':'Review invoice, proforma, packing list and order form. Download Excel or save PDF from print preview.',
'Değişken bilgileri ve ürün reçetelerini doğrulayın; Ek-4, Ek-5, ön izin, ekli liste ve garanti belgelerini alın.':'Verify variable fields and product formulations, then prepare Annex 4, Annex 5, pre-authorization, annex list and warranty certificates.',
'Dış ticaret operasyonlarını tek çalışma alanından yönet.':'Manage foreign trade operations in one workspace.','Nasıl kullanılır?':'How to use','Çalışma alanı /':'Workspace /','Excel\'e aktar':'Export Excel','Yeni sipariş / evrak':'New order / documents','Proforma':'Proforma','Satıcı şirket':'Seller company','Banka şubesi':'Bank branch','Standart evrak notu':'Standard documents note','Müşteriye özel belge notu':'Customer-facing document note',
'Siparişin tüm bilgileri tek kayıt altında. Düzenlemek için satıra tıkla.':'Manage each shipment in one record. Click a row to edit.',
'Ülkeyi ve limanı seç; eski ve yeni teklifleri aynı yerde karşılaştır.':'Select a country and port; compare historic and current quotes.',
'Muhasebe ve laboratuvar stokları, sipariş ve teslim takibi.':'Accounting and laboratory stock, order and receipt tracking.',
'Yeni başlayanlar için adım adım dış ticaret çalışma akışı.':'Step-by-step foreign trade workflow for new users.',
'Ürün kartları, ülkeye göre ambalaj kuralları ve tarihli maliyet/fiyat referansları.':'Product cards, country-specific packaging rules and dated cost/price references.',
'Tek kayıt üzerinden müşteri, ürün, fatura, paketleme, maliyet ve konteyner planı.':'Manage customer, product, invoice, packaging, costs and container plan in one record.',
'Excel çıktıları birbirinden bağımsızdır.':'Excel exports are independent.',
'Sık kullanılan şirket bağlantılarını ve çalışma alanlarını tek noktadan açın.':'Open frequently used company links and workspaces in one place.',
'Yetkili kullanıcılar.':'Authorized users.',
'Bu alan yönetici ve editörlere açıktır.':'Available to administrators and editors.',
'Bu bölüm yalnızca yöneticiler tarafından kullanılabilir.':'Available to administrators only.',
'Yalnızca yönetici ve açık kasa ile.':'Administrator only, with vault unlocked.'
};for(const [k,v] of Object.entries(extra))dict.set(k,v);
for(const [k,v] of Object.entries({'İşlem sırası / Kılavuz':'Workflow / Guide','RDS / Ardiyesiz':'RDS / Free time end','RDS / Ardiyesiz tarih':'RDS / Free time end date','Excel içe aktar':'Import Excel','Örnek sipariş':'Sample order','Ülke ayarı':'Country settings','Ülke ürün ayarları':'Country product settings','Logo / çuval görselleri':'Logo / bag artwork','Tüm ürünler':'All products','Ülke kayıtları':'Country records','Genel ambalaj':'Default packaging','Ayar':'Settings','Çuval / Etiket':'Bag / Label','İşlem aşaması':'Workflow stage','Kesin sipariş':'Confirmed order','Teklif / Proforma':'Quotation / Proforma'}))dict.set(k,v);
for(const [k,v] of Object.entries({'Hesap makinesi':'Calculator','Satış fiyatı hesapla':'Calculate selling price','Satış Excel':'Sales Excel','4 · Satış':'4 · Sales','Satış ve ödeme':'Sales and payment','Kayıtlı banka hesabını yükle':'Reload saved bank account','Yükleme şekli':'Loading / packaging mode','Paletsiz (çuvallı)':'Loose bags / packages','Paletli':'Palletized','Ambalajsız dökme':'Unpackaged bulk','Palet sayısı':'Pallet count','Palet türü / açıklama':'Pallet type / note','Mühür no (ops.)':'Seal no. (optional)','Boş çuval / etiketleri doldur':'Fill missing bags / labels'}))dict.set(k,v);
function t(v){
 const s=String(v??'');if(current!=='en')return s;
 const x=s.trim();if(dict.has(x))return s.replace(x,dict.get(x));
 if(/^Adım \d+ \/ \d+$/.test(x))return s.replace('Adım','Step');
 if(x.startsWith('Satış / kg ('))return s.replace('Satış / kg','Selling price / kg');
 if(x.startsWith('Maliyet / kg ('))return s.replace('Maliyet / kg','Cost / kg');
 if(x.startsWith('Firma ')&&x.endsWith('gerekli.'))return 'Company is required.';
 return s
}
const overview={
home:['İşin durumunu özet kartlarından kontrol et. İlgili modüle geçerek kayıt oluştur veya güncelle.','Review the summary, then open the relevant module to create or update a record.'],
orders:['Siparişi aç → nakliye ve üretim bilgilerini güncelle → evrak durumunu kontrol et → kaydet.','Open an order → update transport and production → review documents → save.'],
quotes:['Ülke ve limanı seç → yeni teklif ekle → aynı konteyner tipindeki teklifleri karşılaştır.','Select country and port → add a quote → compare quotes for the same container type.'],
labels:['İki kattaki tam paket ve açık adetleri gir → ayrılan ve bekleyen paketleri kontrol et.','Enter full packs and loose labels in both locations → review reserved stock and pending orders.'],
crm:['Müşteri oluştur → satış fırsatı aç → görüşme ve sonraki takip tarihini kaydet.','Create customer → add sales opportunity → record activity and follow-up date.'],
products:['Ürün kartı oluştur → doğrulanmış fiyat ve ülkeye özel çuval/etiket kurallarını tanımla.','Create a product → set verified prices and country-specific bag/label rules.'],
documents:['Teklif için Yeni proforma, kesin ihracat işlemi için Yeni sipariş / evrak seç.','Use New order / documents, then select quotation or confirmed order in the same record.'],
shortcuts:['Sık kullandığın bağlantıları güvenli HTTPS adresleriyle kaydet ve tek tıkla aç.','Save frequently used HTTPS links and open them in one click.'],
vault:['Yalnızca yetkili yönetici ana parola ile kasayı açabilir. İşin bitince kilitle.','Authorized administrators unlock with the master password. Lock the vault when finished.'],
settings:['Dört Excel dosyasını ayrı indir, yedek al ve ortak verileri yenile.','Download the four Excel files separately, back up and refresh shared data.'],
audit:['Değişikliğin tarihini ve kullanıcı kimliğini gör; eski ve yeni değerleri karşılaştır.','Review change timestamps and user IDs; compare previous and new values.'],
help:['Her modül için kılavuz, ekrandaki bilgi düğmeleri ve işlem sırasını kullan.','Use module guides, field information buttons and the workflow overview.']};
function addOverview(){return; /* Page guidance is now in the top bar. */
 const c=window.BK?.helpContext?.();if(!c||c.hasDraft&&c.page==='documents')return;
 const root=document.getElementById('content'),heading=root?.querySelector('.heading');if(!heading||root.querySelector('.bk-v35-overview'))return;
 const x=overview[c.page];if(!x)return;const box=document.createElement('div');box.className='bk-v35-overview';const b=document.createElement('b');b.textContent=current==='en'?'On this page':'Bu sayfada';const body=document.createElement('span');body.textContent=x[current==='en'?1:0];const btn=document.createElement('button');btn.type='button';btn.className='btn tiny';btn.dataset.helpAction='open-manual';btn.textContent=current==='en'?'Workflow':'İşlem sırası';box.append(b,body,btn);heading.after(box);
}
const sectionGuides={
home:['Overview','Review operations and identify your next action.',['Review the summary cards|Open orders and stock alerts are operational indicators, not proof of delivery.','Start a sale|Create a CRM customer, verify product details and prepare a proforma or order.','Track operations|Use Logistics, Freight Quotes and Label Inventory.','Review recent orders|Click a shipment row to update its details.']],
orders:['Logistics','Track each export order from production to document dispatch.',['Create an order|Enter company, order reference, country and port.','Select freight|Choose an existing quote or enter carrier and price; confirm the price.','Enter transport dates|Booking, cut-off, loading, ETD and ETA. Transit days can calculate ETA.','Update production and documents|Update actual production, CoA, health certificate, BL and origin status.','Save and filter|Save to the shared database, then filter by country, customer or status.','Prepare documents|Use Prepare documents to create or link the export file.']],
quotes:['Freight Quotes','Collect and compare port-specific quotes.',['Select country and port|Select the destination; create a port first if missing.','Add a quote|Enter forwarder, carrier, container size, USD price, TT, FT, cut-off, free time end and quote date.','Compare offers|Compare equivalent container types and included charges; review validity.','Keep price history|Add a new dated offer rather than overwriting an old price.','Forwarder directory|Save contact details for future quote requests.','Use in logistics|Select the matching quote in the logistics record and reconfirm it.']],
labels:['Label Inventory','Manage stock, reservations and outstanding orders.',['Select colour and package size|Confirm labels per pack and minimum stock.','Count both locations|Enter full packs and loose labels separately; use zero only for counted empty stock.','Reserve labels|Enter reserved labels as individual units. Available stock is calculated.','Record new orders|Enter pending packs and order/expected dates. Do not add undelivered stock.','Record receipts|Increase the actual location count and decrease pending packs; record received quantity and date.','Review alerts|Check minimum stock, remaining need and save.']],
crm:['CRM & Sales','Keep customer, opportunity and activity records separate.',['Create customer|Enter legal company name, country, address and contact.','Add opportunity|Enter topic, estimated amount, stage, probability and follow-up.','Record activity|Save date, channel, subject, notes and next contact.','Review follow-ups|Check due and overdue customers, open opportunities and latest activities.','Prepare order or proforma|Use the customer or opportunity action to start a document.','Export CRM|Download Excel or edit existing records.']],
products:['Product Catalogue','Maintain approved product data and country packaging.',['Find or add product|Search first; enter product name, HS code and category.','Set package information|Enter actual package kg, default bag and label.','Set country rules|Choose country, bag and label colour. Existing orders are unchanged.','Set verified prices|Enter approved cost/kg and selling price/kg. Historic references are not current prices.','Use product in documents|Select product in an order and verify the values before issuing.']],
documents:['Documents','Use a single record for quotation and confirmed order stages.',['Customer and document|Select or enter customer; select seller, currency, document language, reference and terms.','Products and prices|Select products, HS, quantity and unit selling price. Verify packaging.','Transport and package|Enter packaging and shipment details when preparing a full order.','Sales and payment|Enter optional internal costs and receipts.','Excel / PDF|Review and export the relevant document.','Health documents|Prepare and verify source-based health forms; official approval remains separate.']],
proforma:['Quick Proforma','Prepare a customer quotation without logistics or health information.',['Customer and account|Choose seller, currency, customer, reference and terms. Bank details depend on the selected seller and currency.','Products and prices|Enter product, HS, net kg and selling price/kg. Select KG or MT for printed invoice quantities.','Export|Review freight, total and payment conditions. Download Excel or PDF. Save or convert to full order later.']],
shortcuts:['Shortcuts','Open frequently used internal and external links.',['Open modules|Select a workspace.','Add a shortcut|Enter a name and safe HTTPS URL.','Maintain links|Open or edit saved shortcuts.']],
vault:['Password Vault','Access is restricted to authorized administrators.',['Unlock|Use the separate master password.','Add access details|Save a service, username and password only when authorized.','Reveal only when needed|Avoid sharing passwords on screen.','Lock and store backups securely|Lock the vault after use.']],
settings:['Data & Backups','Records are shared in the central database.',['Export independent files|Download logistics, freight, labels and authorized password Excel files separately.','Back up operations|Download JSON backup; vault data is excluded.','Refresh|Get the current records from the server.','Review conflicts|If another user edited a record, reopen the current version before saving.']],
audit:['Audit History','Review recent changes without editing them here.',['Review changes|Inspect date, module, action and user ID.','Compare details|Open previous and new values.','Refresh|Refresh and correct records in the relevant module.']],
help:['Help centre','Use the guide for each workspace.',['Select module|Open its guide from the page header.','Show on screen|Highlight the relevant field without changing records.','Field help|Click the information icon to learn the meaning and an example.']],
main:['Customer and document details','Define the customer, seller, currency, and transaction terms.',['Select customer|Choose CRM customer or enter legal name and address manually.','Set reference and dates|Enter reference and date; invoice/packing references are derived.','Set terms|Choose currency, Incoterm, payment and optional import references.','Review seller and bank|The matching currency account is selected from the company profile; verify bank details.','Continue|Proceed after completing required fields.']],
items:['Products and prices','Enter product, net kg, selling prices and packing details.',['Select product|Choose catalogue or manual entry; verify current product information.','Enter HS and quantity|Use correct HS and net kg. Line total is calculated.','Review prices and costs|Historical price references require review. Cost is internal.','Choose packaging|Verify bag, label colour and batch.','Finish lines|Add further products and continue.']],
shipping:['Transport and package','Prepare accurate packing list and shipping instructions.',['Ports and transport|Enter origin, loading and discharge ports and mode.','Package and gross weight|Enter package kg and actual gross factor.','BL instructions|Confirm bill of lading type, freight payment and notify party.','Container plan|Set number and net MT limit; calculate required containers.','Verify allocation|Automatic or manual distribution; actual seal and number may be entered later.']],
profit:['Sales and payment','Review product total, additional freight and payment.',['Sales total|Normally calculated from lines; manual overrides are exceptional.','Separate freight|Freight revenue and actual freight cost are different. Avoid charging freight twice.','Enter additional freight|Add only the amount charged separately to the customer.','Enter receipts|Enter collected amount and due date.','Review total|Product total plus freight gives the selling total.']],
output:['Document exports','Export the selected document after review.',['Review warnings|Complete missing or unverified fields.','Choose document|Proforma, commercial invoice, packing list or operational form.','Excel|Download a separate file or workbook set.','PDF|Use print preview and Save as PDF.','Separate internal files|Cost/profit export is internal. Electronic invoice filing is not integrated.','Save and transfer|Save or transfer to logistics when appropriate.']],
health:['Health documents','Verify shipment and source-based declarations.',['Review order|Customer, products, batches and quantities come from the order.','Complete health fields|Confirm tariff code, exit customs, origin and registration.','Prepare declarations|Use source Annex 4, Annex 5, annex list and pre-authorization templates.','Review warranty|Verify actual formulation and source certificate.','Check application list|Prepare required originals and copies.','Official approvals|Official signatures and approval references are not generated automatically.']]
};
function englishGuide(c,g,mode){
 if(current!=='en')return g;
 let key=c.drawerType||((c.page==='documents'&&c.purpose==='proforma'&&c.hasDraft)?'proforma':c.page==='documents'&&mode&&mode!=='all'?mode:c.page);
 key=({customers:'crm',opportunities:'crm',crm_activities:'crm',ports:'quotes',contacts:'quotes'})[key]||key;
 const src=sectionGuides[key];if(!src)return {...g,title:t(g.title)};
 const steps=g.steps.map((s,i)=>{const z=src[2][i]||src[2].at(-1),[title,...body]=z.split('|');return {...s,title,body:body.join('|'),example:''}});
 return {...g,title:src[0],intro:src[1],steps,check:['Verify source data and required fields before saving or issuing documents.','Saving updates shared records; opening help does not.'],finish:'Review the result before proceeding.'}
}
const info={
'TT — Transit Time':['TT — Transit Time','Estimated transit duration in days. Check the carrier schedule.','25 days'],
'FT — Free Time':['FT — Free Time','Free time granted by the carrier. Verify the start date, demurrage, detention and terminal conditions.','14 days'],
'ETA':['ETA','Estimated arrival, not proof of delivery.',''],
'ETD':['ETD','Estimated departure. ETD plus transit days can calculate ETA.',''],
'Transit süre':['Transit time','Estimated journey duration in days.','25 days'],
'Cut-off':['Cut-off','The carrier’s cargo or document acceptance deadline; not the quote date.',''],
'Boştaki stok':['Available stock','Physical stock minus reserved labels. Pending orders are excluded.','5,250 − 1,200 = 4,050 labels'],
'Toplam stok':['Total stock','Total counted labels in both locations. Both counts are required.','3,150 + 2,100 = 5,250'],
'Paket içi adet':['Labels per pack','Actual number of labels in one full pack.','1,050'],
'Minimum paket':['Minimum packs','Stock warning threshold in packs.','3 × 1,050 = 3,150 labels'],
'Bekleyen paket':['Pending packs','Ordered but not received. Not included in physical stock.','5 packs'],
'Teslim alınan paket':['Received packs','Record the receipt; separately increase physical stock and decrease pending packs.','2 received: stock +2, pending −2'],
'Alınacak paket':['Additional packs needed','Remaining stock requirement after considering pending packs. Round up to full packs.','1,200 ÷ 1,050 → 2 packs'],
'Incoterm':['Incoterm','Delivery terms defining costs, risk and responsibilities. Select according to the agreement.','EXW, FOB, CFR, CIF'],
'HS Code':['HS Code','Customs tariff code. Verify the product and required number of digits.','230990'],
'Net kg':['Net kg','Net product weight in kilograms. Multiply MT by 1,000.','26 MT = 26,000 kg'],
'Satış / kg':['Selling price / kg','Price for one kilogram. Verify source unit and terms.','1,150 USD/MT = 1.15 USD/kg'],
'Maliyet / kg':['Cost / kg','Internal product cost, not shown on customer documents.','750 USD/MT = 0.75 USD/kg'],
'Birim satış / kg':['Selling price / kg','Approved price per kg in the selected currency.','1,150 USD/MT = 1.15 USD/kg'],
'Birim maliyet / kg':['Cost / kg','Verified internal cost per kg.','750 USD/MT = 0.75 USD/kg'],
'Brüt faktör':['Gross weight factor','Gross weight = net weight × factor. Verify actual packaging weight.','26,000 × 1.0125 = 26,325 kg'],
'Paket kg':['Package kg','Net weight of one package.','26,000 ÷ 25 = 1,040 bags'],
'Net limit / konteyner (ton)':['Net limit / container (MT)','Maximum planned net product weight. Verify payload and VGM separately.','26 MT'],
'Dağıtım biçimi':['Allocation method','Automatic distributes within limits; manual lets you set product quantities per container.',''],
'Konşimento türü':['Bill of lading type','Select the carrier-confirmed bill of lading or release method.','Original, Express, Telex Release'],
'Navlun ödeme türü':['Freight payment terms','Prepaid or collect according to the transport agreement.','PREPAID / COLLECT'],
'Notify party':['Notify party','Party notified on arrival; consignee is used if blank.',''],
'Hedef kâr marjı':['Target profit margin','Profit as a share of selling price, not markup. Applying a margin changes selling prices.','Cost 80, margin 20% → price 100'],
'Müşteriye eklenen navlun':['Freight charged to customer','Freight added to customer invoice. Do not add again if price already includes freight.','80,000 + 30,000 = 110,000 USD'],
'Gerçek navlun maliyeti':['Actual freight cost','Actual freight expense, separate from the amount charged to the customer.',''],
'FOB toplamı (manuel)':['FOB total override','Normally calculated from product lines. Leave blank unless an agreed override is needed.',''],
'Nihai toplam (manuel)':['Final total override','Use only for a verified alternative final total. Normally leave blank.',''],
'Banka kontrolü':['Bank review','Verify bank, IBAN, SWIFT and account currency. Editing details resets the review.',''],
'IBAN':['IBAN','Use the confirmed bank account for the selected seller and currency. Never guess.',''],
'SWIFT / BIC':['SWIFT / BIC','Verified international bank identifier.',''],
'G.T.İ.P. (12 hane)':['HS tariff code (12 digits)','Verify the actual code for the product and export application.',''],
'Form M Number':['Form M Number','Enter the actual customer-issued import reference where applicable.',''],
'BA Number':['BA Number','Enter the actual issued import/bank reference if applicable.',''],
'Çuval adı':['Bag name','Physical bag design, possibly country-specific. Separate from label.',''],
'Etiket rengi':['Label colour','Actual label colour for the product and country.',''],
'Parti no':['Batch no.','Actual production batch matching labels and shipment documents.',''],
'Belge dili':['Document language','Choose English or Turkish for generated commercial documents. Enter customer-facing free text in the intended language.','English'],
'Fatura miktar birimi':['Invoice quantity unit','KG shows price per kg. MT shows quantity divided by 1,000 and price multiplied by 1,000. Totals are unchanged.','1,000 kg at 1.15 USD/kg = 1 MT at 1,150 USD/MT'],
'Kazanma olasılığı (%)':['Win probability (%)','Estimated likelihood of winning an opportunity, 0–100.','40%'],
'Sonraki takip tarihi':['Next follow-up date','Date to contact the customer again. Due and overdue dates appear in the follow-up list.',''],
'Sağlık alanı teyidi':['Health field verification','Confirm customer, product, HS, origin, registration and transport data before issuing drafts.',''],
'İçerik teyidi':['Content verification','Compare actual formulation and claims with the current verified product record.','']
};
function infoText(d){
 if(current!=='en')return d;const a=info[d.title]||({'Satıcı şirket':['Seller company','Select the issuing company. Company details and the matching currency account change with the selected profile.','Birsen Kimya or Bregan Gıda'],'Banka şubesi':['Bank branch','The verified branch of the account, if needed.',''],'Standart evrak notu':['Standard documents note','Include the list and extra-document costs note only if agreed with the customer.',''],'Müşteriye özel belge notu':['Customer-facing document note','Additional text shown on the customer proforma or invoice; do not enter internal notes here.','']}[d.title]);return a?{...d,title:a[0],body:a[1],example:a[2]}:{...d,title:t(d.title)}
}
let pending=false;const textOriginal=new WeakMap(),optionOriginal=new WeakMap(),placeholderOriginal=new WeakMap();
function apply(){
 pending=false;document.documentElement.lang=current;
 {
 const selectors='#nav button,#crumb,.heading h1,.heading .sub,.btn,.tab,.field label,.form-section h3,.drawer-head h2,.drawer-head small,th,.stat-label,.stat-foot,.module h3,.module p,.badge,.callout,.table-note,.sub,h2,h3,.bk-stage-note,.bk-progress button,.bk-stage-footer>span,.bkh-manual-header small,.bkh-manual-tabs button,.bkh-step-actions button,.bkh-check h3,.bkh-manual-footer span,.bkh-pop-footer,.bkh-example b,.port-metrics small,.panel-head small,.bkh-manual button,.bk-v35-details summary,.auth-card label';
 const roots=[...document.querySelectorAll(selectors)];
 for(const el of roots){
 if(el.closest('td.cell-title,.bk-v35-bank-summary')||el.classList.contains('bkh-info'))continue;
 for(const node of [...el.childNodes])if(node.nodeType===3){if(current==='tr'){if(textOriginal.has(node)){node.nodeValue=textOriginal.get(node);textOriginal.delete(node)}}else{const next=t(node.nodeValue);if(next!==node.nodeValue){if(!textOriginal.has(node))textOriginal.set(node,node.nodeValue);node.nodeValue=next}}}
 }
 for(const el of document.querySelectorAll('input[placeholder],textarea[placeholder]')){if(current==='tr'&&placeholderOriginal.has(el)){el.placeholder=placeholderOriginal.get(el);placeholderOriginal.delete(el)}else if(current==='en'){const next=t(el.placeholder);if(next!==el.placeholder){placeholderOriginal.set(el,el.placeholder);el.placeholder=next}}}
 for(const el of document.querySelectorAll('select option')){if(current==='tr'&&optionOriginal.has(el)){el.textContent=optionOriginal.get(el);optionOriginal.delete(el)}else if(current==='en'){const next=t(el.textContent);if(next!==el.textContent){if(!el.hasAttribute('value'))el.value=el.value;optionOriginal.set(el,el.textContent);el.textContent=next}}}
 }
 for(const el of document.querySelectorAll('[data-ui-lang]')){el.setAttribute('aria-pressed',el.dataset.uiLang===current?'true':'false')}
 addOverview();
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(apply)}}
function setLang(v){
 if(!['tr','en'].includes(v)||v===current)return;current=v;try{localStorage.setItem('bk-ui-language',v)}catch{}
 window.BKHelp?.closeAll();if(typeof session!=='undefined'&&session&&typeof render==='function')render();else {for(const el of document.querySelectorAll('[data-auth-tr]'))el.textContent=current==='en'?el.dataset.authEn:el.dataset.authTr}
 schedule()
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ui-lang]');if(b){e.preventDefault();e.stopImmediatePropagation();setLang(b.dataset.uiLang)}},true);
new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
window.BKI18n={lang:()=>current,t,original:v=>{const s=String(v??'');return [...dict].find(([k,x])=>x===s.trim())?.[0]||s},apply,schedule,englishGuide,infoText,overview};
schedule();
})();
