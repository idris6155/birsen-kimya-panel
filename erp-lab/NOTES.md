# ERP 0.3 / Geliştirme dalı

Dış ticaret panelindeki ERP penceresi mevcut 0.2 taşıma biçimini okur. JSON içinde moduleVersion 0.3 sürümünü belirtir. Tarayıcı oturumu yalnız temsili veri içindir. Yeni bir firmaya geçmeden ve sayfayı yenilemeden önce yedek indirin. Sadece kendi ürettiğiniz güvenilir dosyaları yükleyin. Görüşme raporları ve yedekler düz metindir.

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

pilot.sql yalnız kurulum dosyası sürümlerini ve bağımsız inceleme kayıtlarını kapsar. Canlı panelle bağlantı kurulmamıştır. Firma ve üyelikleri sadece yetkili yönetim katmanı oluşturur. Düzenleyici aynı firma ve proje için sıradaki sürümü ekler. Eski revizyonun onayı yeni revizyona geçmez. Onay ekranında her zaman son sürüm ve ona ait kararı birlikte okuyun. Birden fazla düzenleyici aynı revizyona yazarsa çakışma durumunda yeniden okuyun ve farkları gösterin.

Ayrı test projesinde oturum doğrulama, istek şeması, üyelik iptali, yedekten dönüş ve kayıt saklama politikasını doğrulayın. Gerçek siparişler için ayrıca sunucu tarafında atomik stok rezervasyonu, tekrar güvenli entegrasyon, çift taraflı muhasebe mutabakatı, belge erişimi ve onay günlüğü gerekir. Tarayıcıya yönetici anahtarı koymayın. Örnek ekranlar bu yetkileri sağlamaz.
