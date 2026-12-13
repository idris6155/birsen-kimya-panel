# Bağımsız şifreli yedek ve test ortamı

## Günlük bağımsız yedek

- Yalnız şirketin yetkilendirdiği, sürekli açık ve güncel bir bilgisayarda Node.js 20+ ile `security/offsite-backup.cjs` çalıştırılır. GitHub Actions, public repo ve üçüncü taraf otomasyonlarda gerçek yedek çalıştırılmaz.
- `BIRSEN_BACKUP_DIR`: şirketin onayladığı, Git deposunun dışında bulunan ayrı disk/NAS veya özel senkronize klasörün tam yolu. Klasörün erişimi kısıtlanır ve senkronizasyon/harici kopya ayrıca doğrulanır.
- `BIRSEN_BACKUP_PUBLIC_KEY`: yalnız Supabase publishable/anon anahtarı. `BIRSEN_BACKUP_EMAIL`: yetkili yedek hesabı. Service role veya secret anahtarı kullanılmaz.
- İşletim sistemi kimlik bilgisi kasası ya da şirketin onaylı gizli anahtar yöneticisi, çalıştırma anında JSON biçiminde `auth_password` ve `archive_passphrase` alanlarını standart girdiye iletir. Gerçek parolaları komut satırında, GitHub'da, görev tanımında ya da açık dosyada tutmayın. Arşiv parolası hesap parolasından farklı olmalıdır; en az 16 karakter ve tercihen rastgele uzun bir parola. Kurtarma parolasını yedeklerden ayrı saklayın.
- Önce `node security/offsite-backup.cjs --self-test` ile sentetik test, ardından yerel yetkili çalıştırma yapılır. Windows Görev Zamanlayıcı veya macOS launchd ile günlük çalıştırma şirket cihazında yapılandırılır. Başarısız çıkış kodu uyarı olarak ele alınır. İki bağımsız depolama kopyası ve saklama planı şirket tarafından belirlenir.
- Araç gerçek dosyaları ve operasyon tablolarını bellekte birleştirir, AES-256-GCM ile şifreler, geçici şifreli dosyaya yazar, yeniden açıp doğrular ve başarılıysa nihai .bkenc dosyasına taşır. 60 MB toplam kaynak ve 500 dosya sınırı vardır. Açık arşiv diske yazılmaz. Auth hesapları, parola kasası, SQL şeması ve sunucu yapılandırması dahil değildir. Eşzamanlı veri güncellemeleri sırasında alınan dosya kopyası bir veritabanı/storage atomik snapshot değildir.
- Tam kurtarma denemesi yalnız ayrı Supabase test projesinde, erişim politikaları ve kullanıcı eşlemeleri yeniden oluşturulup onaylandıktan sonra yapılmalıdır. Canlı kayıtların üzerine otomatik geri yükleme YOKTUR.

## Staging

`staging` dalının canlı API bağlantısı kapalıdır; ayrı test projesi oluşturulup bağlanana kadar giriş yapılmamalıdır. Test için gerçek kullanıcı parolası veya şirket kaydı kullanılmaz. Ücretli Supabase Branching özelliği onay olmadan açılmaz. GitHub Pages ana dalı üretim için korunur.
