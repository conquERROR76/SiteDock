<div align="center">

<img src="docs/images/banner.jpg" alt="SiteDock Banner" width="100%" />

# SiteDock.

**Windows & Android için Tarayıcı Seçimli PWA / WebApp Yöneticisi**<br />
*Browser-Selectable PWA & WebApp Manager for Windows & Android*

[![Release](https://img.shields.io/badge/Release-v0.1.1-ffdd00?style=for-the-badge&labelColor=0d0d0f)](https://github.com/conquERROR76/SiteDock/releases)
[![bykyo](https://img.shields.io/badge/bykyo-Brand%20Theme-18181d?style=for-the-badge&labelColor=0d0d0f)](https://buymeacoffee.com/bykyo)
[![Language](https://img.shields.io/badge/Language-TR%20%7C%20EN-ffdd00?style=for-the-badge&labelColor=0d0d0f)](#özellikler)
[![License](https://img.shields.io/badge/License-MIT-18181d?style=for-the-badge&labelColor=0d0d0f)](LICENSE)

[![Windows](https://img.shields.io/badge/Windows-Portable%20%26%20Setup-18181d?style=for-the-badge&logo=windows&logoColor=ffdd00&labelColor=0d0d0f)](https://github.com/conquERROR76/SiteDock/releases/latest)
[![Android](https://img.shields.io/badge/Android-Universal%20APK-18181d?style=for-the-badge&logo=android&logoColor=ffdd00&labelColor=0d0d0f)](https://github.com/conquERROR76/SiteDock/releases/latest)
[![Rust + Tauri v2](https://img.shields.io/badge/Rust-Tauri%20v2-18181d?style=for-the-badge&logo=rust&logoColor=ffdd00&labelColor=0d0d0f)](#️-mimari)

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-Destek%20Ol%20%2F%20Support-ffdd00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=ffdd00&labelColor=18181d)](https://buymeacoffee.com/bykyo)
[![Öneri / Geri Bildirim](https://img.shields.io/badge/GitHub-%C3%96neri%20%2F%20Feedback-0d0d0f?style=for-the-badge&logo=github&logoColor=ffdd00&labelColor=18181d)](https://github.com/conquERROR76/SiteDock/issues)

[İndir (Releases)](https://github.com/conquERROR76/SiteDock/releases) · [Özellikler](#özellikler) · [Ekran Görüntüleri](#ekran-görüntüleri) · [Mimari](#️-mimari) · [Derleme](#kaynak-koddan-derleme)

</div>

---

## Neden SiteDock?

Linux dağıtımlarındaki *Web Apps Manager* yaklaşımını **Windows** ve **Android** platformlarına modern, hızlı ve esnek biçimde taşır. Tarayıcıların dahili *"Uygulama olarak yükle"* özelliklerindeki tek tarayıcıya bağlı kalma kısıtını ortadan kaldırır:

- **İstediğiniz tarayıcıyı seçin:** Bir uygulamayı Chrome'da, diğerini Edge, Brave, Vivaldi, Opera, Zen Browser veya Helium'da açın.
- **Otomatik en yüksek kaliteli ikon:** Sitenin `manifest.json`, `apple-touch-icon`, yüksek çözünürlüklü `favicon` veya OpenGraph görsellerini tarar; Windows için otomatik çoklu çözünürlüklü `.ico` (16/32/48/64/256 px), Android için yüksek çözünürlüklü PNG üretir.
- **İzole profil desteği:** İş ve kişisel hesaplarınızı ayırmak için uygulama başına ayrı `--user-data-dir` profili oluşturun.
- **Çift Dil (TR / EN):** Varsayılan olarak Türkçe açılır; tek tıkla eksiksiz İngilizce arayüze geçebilirsiniz.
- **bykyo Tasarım Dili:** `#0D0D0F` koyu zemin, `#F5F5F7` kırık beyaz ve `#FFDD00` vurgu sarısı ile yüksek kontrastlı, göz yormayan arayüz.

---

## Ekran Görüntüleri

### Windows Masaüstü Arayüzü
<p align="center">
  <img src="docs/images/windows-desktop.png" alt="SiteDock Windows Masaüstü Arayüzü" width="92%" />
</p>

### Yeni WebApp Oluşturma & Otomatik İkon Çekme
<p align="center">
  <img src="docs/images/windows-modal.png" alt="SiteDock Yeni WebApp Oluşturma Ekranı" width="92%" />
</p>

### Android Mobil Uygulaması
<p align="center">
  <img src="docs/images/android-mobile.png" alt="SiteDock Android Uygulaması" width="320" />
</p>

---

## Özellikler

| Özellik | Windows (PC) | Android |
| :--- | :---: | :---: |
| URL & İsim ile WebApp oluşturma | ✅ | ✅ |
| Otomatik logo çekme (`manifest`, `apple-touch-icon`, `favicon`, `og:image`) | ✅ | ✅ |
| Özel ikon yükleme | ✅ | ✅ |
| Kurulu tarayıcıları otomatik algılama | ✅ *(Chrome, Edge, Brave, Vivaldi, Opera, Firefox, Zen, Helium...)* | ✅ *(`PackageManager` ile tüm tarayıcılar)* |
| Bağımsız uygulama penceresi (`--app=<url>`) | ✅ | ✅ *(Seçili tarayıcıda doğrudan açılış)* |
| İzole tarayıcı profili (`--user-data-dir`) | ✅ | — |
| Masaüstü & Başlat Menüsü kısayolu (`.lnk` + `.ico`) | ✅ | — |
| Ana Ekrana Kısayol Sabitleme (`ShortcutManagerCompat`) | — | ✅ |
| Çift Dil Desteği (Türkçe / English) | ✅ | ✅ |
| Hafif & Hızlı Rust çekirdeği | ✅ | ✅ |

---

## İndirme & Kurulum

En güncel sürümleri [Releases](https://github.com/conquERROR76/SiteDock/releases/latest) sayfasından indirebilirsiniz:

| Platform | Paket | Açıklama |
| :--- | :--- | :--- |
| **Windows (x64)** | `SiteDock.exe` | **Taşınabilir (Kurulumsuz)** — Çift tıklayıp doğrudan çalıştırın. |
| **Windows (x64)** | `SiteDock-Setup-0.1.1-x64.exe` | **Kurulum Sihirbazı (NSIS)** — Başlat Menüsü ve Program Ekle/Kaldır kaydı ile kurar. |
| **Android** | `SiteDock-0.1.1-android.apk` | **Evrensel İmzalı APK** — Gerçek cihazlar (`arm64-v8a`) ve emülatörler (`x86_64`) ile uyumludur. |

> [!TIP]
> Windows'ta kurulumla uğraşmak istemiyorsanız doğrudan taşınabilir **`SiteDock.exe`** sürümünü kullanabilirsiniz.

---

## 🏗️ Mimari

```mermaid
flowchart LR
    UI["Responsive UI<br/>(TR / EN)<br/>bykyo Theme<br/>(#0D0D0F · #FFDD00)"]
    IPC["Tauri v2 IPC &<br/>Commands"]
    WIN["Windows Platform<br/>Tarayıcı Algılama &<br/>.lnk / .ico Kısayolları"]
    AND["Android Platform<br/>SiteDockPlugin.kt<br/>(PackageManager &<br/>ShortcutManagerCompat)"]
    CORE["sitedock-core<br/>(Saf Rust)<br/>İkon Keşfi • .ico / PNG •<br/>Depo & Profil Yönetimi"]

    UI <--> IPC
    IPC <--> CORE
    WIN <--> CORE
    AND <--> CORE
```

- `crates/sitedock-core`: PC ve Android arasında %100 paylaşılan saf Rust motoru (`models`, `icon`, `storage`, `platform`).
- `src-tauri`: Tauri v2 uygulama kabuğu, Windows Registry/kısayol katmanı, Android köprüsü (`android_bridge.rs`) ve Kotlin `SiteDockPlugin.kt`.
- `src`: Duyarlı TypeScript + Vite arayüzü (`bykyo` teması + eksiksiz `TR / EN` dil desteği).

---

## Kaynak Koddan Derleme

### Gereksinimler
- [Rust](https://rustup.rs/) (stable)
- [Node.js](https://nodejs.org/) & [pnpm](https://pnpm.io/)
- Android derlemesi için: Android SDK, NDK ve JDK 17 (`rustup target add aarch64-linux-android x86_64-linux-android`)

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
