# ERP 0.4 / Kişisel pilot

Panelde ERP Geliştirme bölümünü açın. Sadece temsili verilerle çalışın. Birden çok kişi aynı dosyayı düzenleyemez.

## Kayıt ve kurtarma

- Şifreli kayıtlar menüsünde en az 12 karakterlik ayrı bir parola belirleyin ve tekrarlayın. Panel giriş parolanızı kullanmayın. Parola sunucuya gönderilmez. Kaybolursa dosya açılamaz.
- Sürüm kaydet düğmesine basın. Dosya kodu ve sürüm bilgisini görmeden çıkmayın. Her yeni kayıt aynı dosyaya yeni bir sürüm ekler. Otomatik kayıt yoktur.
- Yeniden girişte Kayıtları listele ile kod, tarih ve sürüm seçin. Parolayı girin ve Seçili sürümü aç düğmesine basın. Önceki bir sürümden devam etmek için Yeni dosya olarak kaydet seçeneğini kullanın.
- Yedekle düğmesi şifresiz JSON indirir. İçe aktarma sadece güvendiğiniz yedekler içindir. Çevrimiçi kayda yalnız kendi etkin editör veya yönetici hesabınızla ulaşabilirsiniz. Sunucu tarafında sürüm silme ve otomatik saklama süresi henüz yoktur.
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
