# ERP 1.1 / Kişisel pilot

Panelde Birsen ERP bölümünü açın. Sadece temsili verilerle çalışın. Birden çok kişi aynı dosyayı düzenleyemez.

## Sürüm 1.1 için hızlı başlangıç

Önce açık dosyayı şifreli bir sürüm olarak saklayın. Birsen pilotu → Yeni pilot dosyası aç düğmesi açık çalışma dosyasını değiştirir. Deneme dosyası önceki şifreli kaydın üzerine yazılmaz. Geri dönmek için Şifreli kayıtlar → Kayıtları listele yolunu kullanın.

| Sürüm | Çalışma alanı | Kabul örneği |
|---|---|---|
| 0.6 | Hat ve vardiya | Bir vardiyayı kesintiyle kaydedin. Aynı hattaki ikinci çakışan vardiya reddedilir. Günlük hat yükünü CSV indirin. |
| 0.7 | Barkod ve raf | Lot etiketini HTML olarak indirip yazdırın. Klavye tipi okuyucu kullanın. Serbest lotun bir bölümünü taşıyın ve üst lot bağlantısını kontrol edin. |
| 0.8 | Numune ve COA | Kriter → numune → ölçüm → kalite kararı → örnek sertifika. Açık uygunsuzluk ve başarısız güncel sonuç serbest bırakmayı engeller. |
| 0.9 | Fiili maliyet | Gerçekleşen kg, malzeme ve gider dağılımını karşılaştırın. Emirdeki gideri ikinci kez gider fişiyle kaydetmeyin. |
| 1.0 | Birsen pilotu | Örnek dosyada 1.000 kg üretin, analiz yapın, sevk edin, faturayı tahsil edin. On kontrol ve mutabakat farklarını izleyin. |
| 1.1 | Firma sihirbazı | Ayar şablonunu indirin, yeni takma adla yükleyin. Önceki müşteriler, lotlar, fiyatlar, reçeteler ve bakiyeler aktarılmaz. |

### Sınırlar

Kapasite 90 günlük takvim üzerinde, hat kartında tanımlı hızla hesaplanır. Gece vardiyalarını iki güne ayırın. Önceki emirlere gelen değişiklikleri otomatik üretim talimatı olarak kullanmayın. Malzeme ve kapasite planları ayrı önerilerdir. Karantina, kalibrasyon, geri çağırma ve COA işlemleri yalnız eğitim içindir. Barkod için gerçek yazıcı ve okuyucuda kabul testi gerekir. Kâr, maliyetiyle eşleşen satış faturalarına dayanır. Tutarlar TL ve tek para birimlidir. Bu sürüm mali mevzuat onayı, resmî e-belge, elektronik imza, çok kullanıcılı üretim veya işletme kabulü içermez.

### Sürüm testi

Depo kökünde Python için Playwright, Pillow ve zxing-cpp kurulu ortamda CHROME=/path/to/chromium python erp-lab/test-release.py çalıştırın. Bu sınama yalnızca yerel anonim örnek kullanır. Canlı kullanıcı hesabına giriş yapmaz. Eski 0.2 taşıma biçimi korunur. İçerik sürümü moduleVersion ile takip edilir.

## Malzeme planı

Kesin siparişi inceleyin. Aktarımdan sonra Plan ayarları altında üretim ve kalite günlerini, kartların minimum stok politikasını ve alım katlarını tanımlayın. Malzeme planı sayfasında ihtiyaç tarihini, son sipariş gününü ve açık talepleri kontrol edin. Kısmi teslimin yalnız kalan miktarı sayılır. Tahmini teslim ve kalite süresi ihtiyaç gününü aşarsa tedarikçiden teyit alın. Satırları yeniden eşleştirerek önceki planla karşılaştırabilirsiniz. Yenileme önceki talepleri iptal etmez. Plan stok ayırmaz ve iş merkezi kapasitesini sınamaz.

## Erişim ve sınamalar

snapshot.sql sonrasında access.sql ile kişisel erişim kısıtlaması uygulanır. Atamayı yalnız veritabanı yöneticisi yapar. Erişim için aktif yönetici olmak ve panel_erp_access tablosunda kullanıcı kaydı bulunması birlikte gerekir. Bu kural kayıtları ve uygulama menüsünü kapsar. Statik örnek kod açık depodadır ve içine gerçek veri eklenmez.

Depo kökünden test-plan.py ve test-panel.py dosyalarını test-bridge.py gibi çalıştırın. test-panel.py yayın dosyalarını yerel Chromium üzerinde deneme verileriyle açar. Ağ istekleri sahte yanıtlarla karşılanır.

## Kayıt ve kurtarma

- Şifreli kayıtlar menüsünde en az 12 karakterlik ayrı bir parola belirleyin ve tekrarlayın. Panel giriş parolanızı kullanmayın. Parola sunucuya gönderilmez. Kaybolursa dosya açılamaz.
- Sürüm kaydet düğmesine basın. Dosya kodu ve sürüm bilgisini görmeden çıkmayın. Her yeni kayıt aynı dosyaya yeni bir sürüm ekler. Otomatik kayıt yoktur.
- Yeniden girişte Kayıtları listele ile kod, tarih ve sürüm seçin. Parolayı girin ve Seçili sürümü aç düğmesine basın. Önceki bir sürümden devam etmek için Yeni dosya olarak kaydet seçeneğini kullanın.
- Yedekle düğmesi şifresiz JSON indirir. İçe aktarma sadece güvendiğiniz yedekler içindir. Çevrimiçi kayda yalnız özel izin verilmiş aktif yönetici hesabınızla ulaşabilirsiniz. Sunucu tarafında sürüm silme ve otomatik saklama süresi henüz yoktur.
- Paneldeki etkin kesin siparişten bir örnek seçin. Satıcı kodunu, her ürün eşlemesini ve yükleme gününü doğrulayın. Farklı bir satıcıya geçmek için ayrı çalışma dosyası açın. Aktarım, belgeyi veya stokları değiştirmez. Plan bir kopyadır ve kaynak değişikliklerini kendiliğinden almaz.
- Bulut kayıtları snapshot.sql tablosunda saklanır. pilot.sql ayrı bir taslaktır ve bu kayıtlar için gerekmez. Şirket genelinde onay ve paylaşım aktif değildir.

## Doğrulama

Depo kökünde Python Playwright ile CHROME=/path/to/chromium python erp-lab/test-bridge.py komutunu çalıştırın. Bu test sahte sunucuyla şifreleme, okuma, çakışma ve sipariş importunu dener. erp-lab dizininde PGlite bağımlılığı ile node test-snapshots.mjs komutu kişisel erişim kurallarını dener.

## Başlangıç

1. Firma ve kapsam ekranında faaliyet türünü seçin. Yeni firma için boş dosyayı kullanın. Profil adını değiştirmek verileri silmez.
2. Test ve geçiş bölümünden boş görüşme formunu indirin. Son tamamlanan siparişi ve bir istisnayı izleyin.
3. Süreç görüşmesinde mevcut sorun, hedef kural ve karar sahibini kaydedin. Kabul testini gerçek hedef sistemin test kopyasında gerçekleştirin. Harici kanıt referansı girin. Kapsam dışı adımlar için de karar belgesi gerekir.
4. Veri aktarımında anonim kartları doğrulayın. İhracat planında tek seviyeli brüt ihtiyaç, mevcut serbest lot ve net açığı karşılaştırın. Plan stok ayırmaz, üretim emri veya taşıma talebi açmaz. Kaynak verisi değişirse evrak kontrollerini tekrarlayın.
5. Kurulum raporu iş sahibine sunulacak taslaktır. Canlı kabul belgesi yerine kullanmayın.

## Yerel test

Depo kökünde Python Playwright ve Chromium ile boş bir çalışma dizininde JSON dosyasının kopyasını kullanın. Test örnek yedek ve ekran görüntüleri üretir.

    CHROME=/path/to/chromium python /path/to/erp-lab/test-erp.py

SQL örneğini yalnız bağımsız, boş test projesinde değerlendirin. Node 22 veya üzeri ile erp-lab dizininde çalıştırın.

    npm install --no-save @electric-sql/pglite@0.6.3
    node pilot-test.mjs

## Pilot öncesi

pilot.sql yalnız kurulum dosyası sürümlerini ve bağımsız inceleme kayıtlarını kapsar. Bu onay şeması canlı panele bağlanmamıştır. Firma ve üyelikleri sadece yetkili yönetim katmanı oluşturur. Düzenleyici aynı firma ve proje için sıradaki sürümü ekler. Eski revizyonun onayı yeni revizyona geçmez. Onay ekranında her zaman son sürüm ve ona ait kararı birlikte okuyun. Birden fazla düzenleyici aynı revizyona yazarsa çakışma durumunda yeniden okuyun ve farkları gösterin.

Ayrı test projesinde oturum doğrulama, istek şeması, üyelik iptali, yedekten dönüş ve kayıt saklama politikasını doğrulayın. Gerçek siparişler için ayrıca sunucu tarafında atomik stok rezervasyonu, tekrar güvenli entegrasyon, çift taraflı muhasebe mutabakatı, belge erişimi ve onay günlüğü gerekir. Tarayıcıya yönetici anahtarı koymayın. Örnek ekranlar bu yetkileri sağlamaz.
