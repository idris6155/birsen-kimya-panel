# Dış Ticaret Merkezi — sürüm ve geri dönüş kayıtları

## Sürüm 3.11.0
- Önceki kararlı kaynak kodu: `restore/v3.10.5`
- Önceki ana dal commit'i: `b3d62e36f206db10e12ed0de77a3738af66263f4`
- Geliştirme dalı: `release/v3.11.0`
- Yeni özellikler: kullanıcıya özel genel bakış ve tablo yoğunluğu, sabit tablo başlıkları, yetki kontrollü genel arama, panel içi bildirim merkezi, ortak A4 belge şablonundan önizleme, mobil yerleşim.
- Veri tabanı şeması ve mevcut operasyon kayıtları değiştirilmedi.
- Kontroller: 22 arama/bildirim/tercih/yetki testi ve 13 belge/önizleme/görsel/A4 testi başarılı. JS kaynakları sözdizimi kontrolünden geçti. Bunlar otomatik mantık testleridir; canlı Safari, iPhone ve fiziksel yazıcı testi değildir.
- PDF: tarayıcının A4 yazdırma/PDF kaydetme işlevi korunur. Sunucu PDF servisi veya doğrudan PDF dosyası üretici kütüphanesi eklenmedi.
- Bildirimler yalnızca panelde gösterilir; e-posta veya telefon push bildirimleri etkin değildir.

## Bundan sonraki sürüm prosedürü
1. Ana dalın güncel commit'ini doğrula. Değişiklik öncesi mevcut sürümü `restore/vX.Y.Z` dalında sabitle. Bu dalı sonradan değiştirme.
2. Kararlı sürümden ayrı `release/vX.Y.Z` geliştirme dalı oluştur. Her bağımsız özellik veya düzeltmeyi ayrı, açıklamalı commit ile kaydet.
3. Kaynak sözdizimi, yetki kontrolleri, hesaplamalar, A4 yerleşimi ve görsel seçeneklerini test et. Yapılamayan canlı/görsel testleri açıkça kaydet.
4. Ana dalın başka bir çalışan tarafından değiştirilmediğini doğrulayıp yalnızca fast-forward yayınla.
5. Yayınlanan sürümü yeni bir restore dalında koru ve bu dosyada hangi sürümün önceki kararlı sürüm olduğunu belirt.
6. Geri dönüş gerekirse eski restore dalının kod ağacını yeni bir düzeltme commit'i olarak ana dala taşı. Git geçmişini zorla silme; önce mevcut sürümü ayrıca koru. Veritabanındaki verileri geri alma, sıfırlama veya silme. Gerekli veri kurtarma işlemleri ayrıca yetkilendirilir ve yedek doğrulanır.

## Kod ve veri farklıdır
GitHub sürüm kaydı HTML, CSS, JS ve uygulama şablonlarını korur. Supabase'deki yeni siparişler, fiyatlar, stoklar, kullanıcılar ve şifre kasası bu dallara aktarılmaz. Operasyon yedeği ve işlem geçmişi ayrı mekanizmalardır. Eski kod sürümüne dönmek, sonradan kaydedilen siparişleri geri almaz.
