<div align="center">

<img src="docs/images/banner.jpg" alt="SiteDock Banner" width="100%" />

# SiteDock.

**Windows & Android için Tarayıcı Seçimli PWA / WebApp Yöneticisi**<br />
*Browser-Selectable PWA & WebApp Manager for Windows & Android*

[![Release](https://img.shields.io/badge/Release-v0.2.2-ffdd00?style=for-the-badge&labelColor=0d0d0f)](https://github.com/conquERROR76/SiteDock/releases)
[![bykyo](https://img.shields.io/badge/bykyo-Brand%20Theme-18181d?style=for-the-badge&labelColor=0d0d0f)](https://buymeacoffee.com/bykyo)
[![Language](https://img.shields.io/badge/Language-TR%20%7C%20EN-ffdd00?style=for-the-badge&labelColor=0d0d0f)](#özellikler)
[![License](https://img.shields.io/badge/License-MIT-18181d?style=for-the-badge&labelColor=0d0d0f)](LICENSE)

[![Windows](https://img.shields.io/badge/Windows-Portable%20%26%20Setup-18181d?style=for-the-badge&logo=windows&logoColor=ffdd00&labelColor=0d0d0f)](https://github.com/conquERROR76/SiteDock/releases/latest)
[![Android](https://img.shields.io/badge/Android-Universal%20APK-18181d?style=for-the-badge&logo=android&logoColor=ffdd00&labelColor=0d0d0f)](https://github.com/conquERROR76/SiteDock/releases/latest)
[![Rust + Tauri v2](https://img.shields.io/badge/Rust-Tauri%20v2-18181d?style=for-the-badge&logo=rust&logoColor=ffdd00&labelColor=0d0d0f)](#️-mimari)

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-Destek%20Ol%20%2F%20Support-ffdd00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=ffdd00&labelColor=18181d)](https://buymeacoffee.com/bykyo)
[![Öneri / Geri Bildirim](https://img.shields.io/badge/GitHub-%C3%96neri%20%2F%20Feedback-0d0d0f?style=for-the-badge&logo=github&logoColor=ffdd00&labelColor=18181d)](https://github.com/conquERROR76/SiteDock/issues)

[İndir (Releases)](https://github.com/conquERROR76/SiteDock/releases) · [v0.2.1 Düzeltmeleri](#v021-düzeltmeleri) · [Özellikler](#özellikler) · [Ekran Görüntüleri](#ekran-görüntüleri) · [Mimari](#️-mimari) · [Derleme](#kaynak-koddan-derleme)

</div>

---

## Neden SiteDock?

Linux dağıtımlarındaki *Web Apps Manager* yaklaşımını **Windows** ve **Android** platformlarına modern, hızlı ve esnek biçimde taşır. Tarayıcıların dahili *"Uygulama olarak yükle"* özelliklerindeki tek tarayıcıya bağlı kalma kısıtını ortadan kaldırır:

- **İstediğiniz tarayıcıyı seçin:** Bir uygulamayı Edge'de, diğerini Chrome, Brave, Vivaldi, Opera, Zen Browser veya kendi eklediğiniz taşınabilir (`.exe`) tarayıcıda açın.
- **Çoklu ikon adayı & stil seçici:** Sitenin `manifest.json`, `apple-touch-icon`, yüksek çözünürlüklü `favicon` ve OpenGraph görsellerini tarar; bulunan tüm adayları önizlemede sunar, arka plan rengi ve köşe yuvarlatma ile Windows `.ico` (16/32/48/64/256 px) ve PNG üretir.
- **Kategoriler, Favoriler & Çalışma Alanları:** Uygulamalarınızı kategorilere ayırın, sürükle-bırak ile sıralayın ve bir çalışma alanındaki tüm WebApp'leri tek tıkla birlikte başlatın.
- **PC ↔ Android Yedekleme & QR Aktarım:** Uygulama listenizi ikonlarıyla birlikte JSON olarak yedekleyin veya aynı Wi-Fi ağında QR kod / yerel bağlantı ile PC'den Android'e saniyeler içinde aktarın.
- **İzole & Mevcut Profil Desteği:** İsterseniz uygulama başına tamamen izole profil (`--user-data-dir`, disk boyutu takibi ve sıfırlama ile), isterseniz tarayıcınızın mevcut profillerinden (`Default`, `Profile 1`...) birini seçin.
- **Çift Dil (TR / EN) & bykyo Teması:** Varsayılan olarak Türkçe açılır; tek tıkla İngilizceye geçilebilir. `#0D0D0F` koyu zemin, `#F5F5F7` kırık beyaz ve `#FFDD00` vurgu sarısı ile yüksek kontrastlı arayüz sunar.

---

## v0.2.1 Düzeltmeleri

- **Android Adaptive İkon Düzeltmesi:** `ic_launcher_foreground.png` tüm yoğunluklarda (`mdpi`–`xxxhdpi`) Android Adaptive Icon `66dp` güvenli alanına tam oturacak ve optik olarak ortalanacak şekilde yeniden üretildi; arka plan bykyo koyu radial gradyan (`#19191E` → `#0D0D0F`) olarak ayarlandı ve eksik `mipmap-anydpi-v26/ic_launcher_round.xml` eklendi.
- **Android Durum Çubuğu & Çentik (Edge-to-Edge) Koruması:** `MainActivity.kt` içerisine `SystemBarStyle.dark(...)` + `ViewCompat.setOnApplyWindowInsetsListener` ile native `systemBars + displayCutout + ime` boşluk koruması, koyu pencere/sistem çubuğu teması (`themes.xml`) ve `adjustResize` desteği eklendi; WebView `env(safe-area-inset-top)` değeri `0px` dönse dahi arayüzün durum çubuğu veya çentikle çakışması engellendi.

---

## v0.2.0 Yenilikleri

- **PC ↔ Android JSON Yedekleme & Yerel Ağ QR Aktarım:** Geçici yerel ağ sunucusu ve anlık QR kod üretimi ile çift platformlu aktarım.
- **Android "Paylaş" Menüsü Entegrasyonu (Share Intent):** Herhangi bir Android tarayıcısından *Paylaş → SiteDock* diyerek URL'yi tek dokunuşla WebApp oluşturma ekranına aktarma.
- **Kategoriler, Favoriler & Toplu Çalışma Alanı Başlatma:** Kategori sekmeleri, favori yıldızlama ve *"Grubu Başlat (N)"* özelliği.
- **Çoklu İkon Adayı Seçimi & İkon Stili:** Bulunan tüm ikon adaylarını karşılaştırıp seçme, şeffaf ikonlara arka plan rengi ve yuvarlatılmış köşe ekleme.
- **Popüler WebApp Kataloğu:** ChatGPT, Claude, WhatsApp Web, YouTube, Spotify, GitHub, Notion, Figma ve daha fazlasını tek tıkla ekleme.
- **Özel Tarayıcı (`.exe`) & Mevcut Profil Seçici:** Taşınabilir tarayıcı ekleme, Chromium (`Local State`) ve Firefox (`profiles.ini`) mevcut profillerini otomatik listeleme.
- **İleri Düzey Pencere & CLI Seçenekleri:** Gizli mod (`--incognito` / `--private-window`), tam ekran başlatma, özel CLI argümanları ve **Firefox / Zen için `userChrome.css` destekli gerçek minimal WebApp penceresi**.
- **Windows Sistem Tepsisi (System Tray):** Tepsi ikonundan kayıtlı WebApp'lere hızlı başlatma menüsü.
- **İzole Profil Yönetimi:** Kart üzerinde profil disk boyutu gösterimi, *"Profili Sıfırla"* ve silme onayında isteğe bağlı izole profil temizleme.
- **Klavye Kısayolları, Sürükle-Bırak & Güncelleme Kontrolü:** `Ctrl+N`, `Ctrl+K`, `Esc`, kartları sürükle-bırak sıralama, tarayıcıdan pencereye URL bırakma, dinamik sürüm ve GitHub Releases güncelleme bildirimi.

---

## Ekran Görüntüleri

> Tüm ekran görüntüleri doğrudan çalışan gerçek **SiteDock v0.2.1** uygulamalarından alınmıştır.

### Windows Masaüstü Arayüzü
<p align="center">
  <img src="docs/images/windows-desktop.png" alt="SiteDock v0.2.1 Windows Masaüstü Arayüzü" width="92%" />
</p>

### Yeni WebApp Oluşturma & Çoklu İkon Adayı Seçimi
<p align="center">
  <img src="docs/images/windows-modal.png" alt="SiteDock v0.2.1 Yeni WebApp Oluşturma ve Çoklu İkon Seçici" width="92%" />
</p>

### Popüler WebApp Kataloğu
<p align="center">
  <img src="docs/images/windows-catalog.png" alt="SiteDock v0.2.1 Popüler WebApp Kataloğu" width="92%" />
</p>

### Yedekleme & PC ↔ Android QR Kod Aktarım
<p align="center">
  <img src="docs/images/windows-sync.png" alt="SiteDock v0.2.1 Yedekleme ve QR Kod Aktarım" width="92%" />
</p>

### Android Mobil Uygulaması
<p align="center">
  <img src="docs/images/android-mobile.png" alt="SiteDock v0.2.1 Android Uygulaması" width="320" />
</p>

---

## Özellikler

| Özellik | Windows (PC) | Android |
| :--- | :---: | :---: |
| URL & İsim ile WebApp oluşturma | ✅ | ✅ |
| Çoklu ikon adayı seçimi + Arka plan & köşe stili | ✅ | ✅ |
| Özel ikon yükleme | ✅ | ✅ |
| Hazır Popüler WebApp Kataloğu | ✅ | ✅ |
| Kategoriler, Favoriler & Sürükle-Bırak Sıralama | ✅ | ✅ |
| Toplu Çalışma Alanı Başlatma (*Grubu Başlat*) | ✅ | — |
| JSON Yedekleme & İçe Aktarma | ✅ | ✅ |
| Yerel Ağ QR Kod ile PC → Android Aktarım | ✅ *(Gönderici)* | ✅ *(Alıcı)* |
| Kurulu tarayıcıları otomatik algılama | ✅ *(Chrome, Edge, Brave, Vivaldi, Opera, Firefox, Zen, Helium...)* | ✅ *(`PackageManager` ile tüm tarayıcılar)* |
| Özel taşınabilir tarayıcı (`.exe`) ekleme | ✅ | — |
| Mevcut tarayıcı profili seçimi (`Local State` / `profiles.ini`) | ✅ | — |
| İzole profil + boyut takibi + sıfırlama | ✅ | — |
| Bağımsız uygulama penceresi (`--app=<url>` & Firefox `userChrome.css`) | ✅ | ✅ *(Seçili tarayıcıda açılış)* |
| Gizli mod, Tam ekran & Özel CLI argümanları | ✅ | — |
| Sistem Tepsisi (System Tray) hızlı başlatıcı | ✅ | — |
| Masaüstü & Başlat Menüsü kısayolu (`.lnk` + `.ico`) | ✅ | — |
| Ana Ekrana Kısayol Sabitleme (`ShortcutManagerCompat`) | — | ✅ |
| Tarayıcıdan "Paylaş → SiteDock" (Share Intent) | — | ✅ |
| Çift Dil Desteği (Türkçe / English) & Güncelleme Kontrolü | ✅ | ✅ |

---

## İndirme & Kurulum

En güncel sürümleri [Releases](https://github.com/conquERROR76/SiteDock/releases/latest) sayfasından indirebilirsiniz:

| Platform | Paket | Açıklama |
| :--- | :--- | :--- |
| **Windows (x64)** | `SiteDock.exe` | **Taşınabilir (Kurulumsuz)** — Çift tıklayıp doğrudan çalıştırın. |
| **Windows (x64)** | `SiteDock-Setup-0.2.2-x64.exe` | **Kurulum Sihirbazı (NSIS)** — Başlat Menüsü ve Program Ekle/Kaldır kaydı ile kurar. |
| **Android** | `SiteDock-0.2.2-android.apk` | **Evrensel İmzalı APK** — Gerçek cihazlar (`arm64-v8a`) ve emülatörler (`x86_64`) ile uyumludur. |

> [!TIP]
> Windows'ta kurulumla uğraşmak istemiyorsanız doğrudan taşınabilir **`SiteDock.exe`** sürümünü kullanabilirsiniz.

---

## 🏗️ Mimari

```mermaid
flowchart LR
    UI["Responsive UI (TR / EN)<br/>bykyo Theme (#0D0D0F · #FFDD00)<br/>Katalog • Kategoriler • Sürükle-Bırak"]
    IPC["Tauri v2 IPC<br/>Komutlar • System Tray •<br/>LAN QR Sync Sunucusu"]
    WIN["Windows Platform<br/>Tarayıcı & Profil Keşfi •<br/>.lnk / .ico • Firefox Minimal UI"]
    AND["Android Platform<br/>SiteDockPlugin.kt & MainActivity<br/>PackageManager • ShortcutCompat •<br/>Share Intent"]
    CORE["sitedock-core (Saf Rust)<br/>Çoklu İkon Keşfi • Stil & .ico •<br/>Depo • Yedekleme • Güncelleme"]

    UI <--> IPC
    IPC <--> CORE
    WIN <--> CORE
    AND <--> CORE
```

- `crates/sitedock-core`: PC ve Android arasında %100 paylaşılan saf Rust motoru (`models`, `icon`, `storage`, `platform`, profil/yedekleme/güncelleme servisleri).
- `src-tauri`: Tauri v2 uygulama kabuğu, Windows Sistem Tepsisi (Tray), geçici yerel ağ QR aktarım sunucusu, Android köprüsü (`android_bridge.rs`) ve Kotlin `SiteDockPlugin.kt` / `MainActivity.kt` (Share Intent).
- `src`: Duyarlı TypeScript + Vite arayüzü (`bykyo` teması, popüler katalog, çoklu ikon seçici, klavye kısayolları ve eksiksiz `TR / EN` dil desteği).

---

## Kaynak Koddan Derleme

### Gereksinimler
- [Rust](https://rustup.rs/) (stable)
- [Node.js](https://nodejs.org/) & [pnpm](https://pnpm.io/)
- Android derlemesi için: Android SDK, NDK ve JDK 17+ (`rustup target add aarch64-linux-android x86_64-linux-android`)

### Geliştirme & Derleme Komutları

```bash
# Bağımlılıkları yükle
pnpm install

# Windows'ta geliştirme modunda çalıştır
pnpm tauri:dev

# Windows sürümünü derle (.exe + NSIS kurulum)
pnpm tauri build --bundles nsis

# Android evrensel APK derle
pnpm tauri android build --apk --target aarch64 x86_64

# Çekirdek Rust testlerini çalıştır
cargo test -p sitedock-core
```

---

## Destek & Geri Bildirim

- **Öneri veya Hata Bildirimi:** Yeni özellik fikirleriniz veya karşılaştığınız sorunlar için [GitHub Issues](https://github.com/conquERROR76/SiteDock/issues) üzerinden geliştiriciye ulaşabilirsiniz.
- **Projeyi Destekle:** SiteDock işinize yaradıysa [Buy Me a Coffee](https://buymeacoffee.com/bykyo) üzerinden kahve ısmarlayarak destek olabilirsiniz.

---

## Lisans

Bu proje [MIT Lisansı](LICENSE) ile lisanslanmıştır. — **bykyo.**

---

## Marka ve Logo Hakları

Bu projenin kaynak kodu `MIT` lisansı kapsamındadır; ancak **`SiteDock`** ve **`bykyo.`** marka adları, logoları, resmi uygulama ikonları ve banner görselleri bu açık kaynak lisansının **dışındadır** (tüm hakları saklıdır — bykyo.). Ayrıntılar için [BRAND_NOTICE.md](BRAND_NOTICE.md) ve [TRADEMARKS.md](TRADEMARKS.md) dosyalarına bakın.


---

## Sorumluluk Reddi / Disclaimer

> [!WARNING]
> **TR — Sorumluluk Reddi:** Bu yazılım [MIT Lisansı](LICENSE) kapsamında **"OLDUĞU GİBİ" (AS IS)**, açık veya zımni herhangi bir garanti verilmeksizin sunulur. Kurulum, yapılandırma ve kullanım tamamen kullanıcının kendi sorumluluğundadır; geliştirici olası donanım/yazılım sorunları, sistem değişiklikleri, veri kaybı veya diğer zararlardan sorumlu tutulamaz.
>
> **EN — Disclaimer:** This software is provided **"AS IS"**, without warranty of any kind, express or implied, under the [MIT License](LICENSE). Use at your own risk; the author assumes no liability for any hardware/software issues, system changes, data loss, or damages arising from its use.
