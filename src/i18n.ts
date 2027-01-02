export type Lang = "tr" | "en";

const STORAGE_KEY = "sitedock_lang";

export function loadSavedLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "tr" || saved === "en") return saved;
  } catch {
    // ignore storage errors
  }
  return "tr";
}

/** Google Play build: follow the device language until the user picks one. */
export function detectDeviceLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "tr" || saved === "en") return saved;
  } catch {
    // ignore storage errors
  }
  return navigator.language.toLowerCase().startsWith("tr") ? "tr" : "en";
}

export function saveLang(lang: Lang): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

export interface Messages {
  brandSub: string;
  searchPlaceholder: string;
  newWebApp: string;
  catalogBtn: string;
  syncBtn: string;
  customBrowsersBtn: string;
  browsersAndApps: (browsers: number, apps: number) => string;
  refreshBrowsers: string;
  refreshedBrowsersToast: (count: number) => string;
  refreshErrorToast: (err: string) => string;
  loading: string;
  emptyTitle: string;
  noSearchMatchTitle: string;
  emptyDescription: string;
  createFirstWebApp: string;
  // Categories & workspaces
  catAll: string;
  catFavorites: string;
  launchWorkspace: (count: number) => string;
  toastWorkspaceLaunched: (count: number) => string;
  toastWorkspaceFailed: (err: string) => string;
  // Badges & card actions
  badgeIsolated: string;
  badgeDesktop: string;
  badgeStartMenu: string;
  badgeIncognito: string;
  badgeMinimalUi: string;
  badgeProfile: (name: string) => string;
  btnOpen: string;
  btnPinHome: string;
  btnEdit: string;
  btnDelete: string;
  btnClearProfile: string;
  profileSizeLabel: (size: string) => string;
  // Modal create/edit
  modalEditTitle: string;
  modalCreateTitle: string;
  fieldUrlLabel: string;
  fieldUrlPlaceholder: string;
  btnFetchIcon: string;
  btnFetchingIcon: string;
  fieldNameLabel: string;
  fieldNamePlaceholder: string;
  fieldCategoryLabel: string;
  fieldCategoryPlaceholder: string;
  fieldBrowserLabel: string;
  noBrowserOption: string;
  fieldBrowserProfileLabel: string;
  browserProfileDefault: string;
  fieldIconLabel: string;
  noIcon: string;
  btnSelectCustomIcon: string;
  iconCandidatesLabel: string;
  iconStyleLabel: string;
  iconBgTransparent: string;
  iconRoundedLabel: string;
  defaultIconHint: string;
  existingIconHint: string;
  noExistingIconHint: string;
  autoFetchedIcon: (dims: string) => string;
  iconNotFoundHint: string;
  customIconSelected: (fileName: string) => string;
  checkDesktopShortcut: string;
  checkStartMenuShortcut: string;
  checkIsolatedProfile: string;
  advancedToggle: string;
  checkIncognito: string;
  checkStartMaximized: string;
  checkFirefoxMinimalUi: string;
  fieldExtraArgsLabel: string;
  fieldExtraArgsPlaceholder: string;
  androidPinHint: string;
  btnCancel: string;
  btnSaving: string;
  btnUpdate: string;
  btnCreate: string;
  // Delete confirm modal
  deleteModalTitle: string;
  deleteModalBody: (name: string) => string;
  deleteAlsoProfileLabel: string;
  btnConfirmDelete: string;
  // Catalog modal
  catalogModalTitle: string;
  catalogModalSub: string;
  catalogAddBtn: string;
  // Sync / Backup modal
  syncModalTitle: string;
  syncExportTitle: string;
  syncExportDesc: string;
  syncExportBtn: string;
  syncImportFileBtn: string;
  syncLanTitle: string;
  syncLanDesc: string;
  syncLanStartBtn: string;
  syncLanExpires: string;
  syncLanCopyBtn: string;
  syncImportUrlTitle: string;
  syncImportUrlPlaceholder: string;
  syncImportUrlBtn: string;
  toastExported: string;
  toastImported: (added: number, updated: number) => string;
  toastLanCopied: string;
  // Custom browsers modal
  customBrowsersTitle: string;
  customBrowserNameLabel: string;
  customBrowserNamePlaceholder: string;
  customBrowserExeLabel: string;
  customBrowserExePlaceholder: string;
  customBrowserBrowseBtn: string;
  customBrowserEngineLabel: string;
  customBrowserAddBtn: string;
  customBrowserEmpty: string;
  toastCustomBrowserAdded: (name: string) => string;
  toastCustomBrowserRemoved: string;
  // Update banner
  updateAvailable: (latest: string) => string;
  updateDownloadBtn: string;
  // Drag & Drop + Shortcuts
  dropUrlOverlay: string;
  shortcutHint: string;
  // Footer & toasts
  footerFeedback: string;
  footerCoffee: string;
  footerPrivacy: string;
  toastEnterUrlFirst: string;
  toastMetaFetched: string;
  toastMetaFetchFailed: (err: string) => string;
  toastUrlRequired: string;
  toastNameRequired: string;
  toastBrowserRequired: string;
  toastUpdated: (name: string) => string;
  toastCreated: (name: string) => string;
  toastSaveFailed: (err: string) => string;
  toastLaunching: (name: string, browser: string) => string;
  toastLaunchFailed: (err: string) => string;
  toastPinRequested: (name: string) => string;
  toastPinUnsupported: string;
  toastPinFailed: (err: string) => string;
  toastDeleted: (name: string) => string;
  toastDeleteFailed: (err: string) => string;
  toastProfileCleared: (name: string) => string;
  toastProfileClearEmpty: string;
  toastSharedUrlReceived: string;
  toastBootFailed: (err: string) => string;
  toastOpenLinkFailed: (err: string) => string;
}

const TR: Messages = {
  brandSub: "Tarayıcı Seçimli WebApp Yöneticisi",
  searchPlaceholder: "Ara... (Ctrl+K)",
  newWebApp: "+ Yeni WebApp",
  catalogBtn: "Katalog",
  syncBtn: "Yedek / QR",
  customBrowsersBtn: "Özel Tarayıcı",
  browsersAndApps: (browsers, apps) => `${browsers} tarayıcı · ${apps} uygulama`,
  refreshBrowsers: "Yenile",
  refreshedBrowsersToast: (count) => `${count} tarayıcı algılandı.`,
  refreshErrorToast: (err) => `Yenilenemedi: ${err}`,
  loading: "Yükleniyor...",
  emptyTitle: "Henüz WebApp eklenmedi",
  noSearchMatchTitle: "Eşleşen uygulama bulunamadı",
  emptyDescription:
    "Herhangi bir web sitesini seçtiğiniz tarayıcıyla açılan bağımsız bir uygulamaya dönüştürün veya hazır katalogdan tek tıkla ekleyin.",
  createFirstWebApp: "+ İlk WebApp'i Oluştur",
  catAll: "Tümü",
  catFavorites: "Favoriler",
  launchWorkspace: (count) => `Grubu Başlat (${count})`,
  toastWorkspaceLaunched: (count) => `${count} uygulama başlatıldı.`,
  toastWorkspaceFailed: (err) => `Grup başlatılamadı: ${err}`,
  badgeIsolated: "İzole Profil",
  badgeDesktop: "Masaüstü",
  badgeStartMenu: "Başlat Menüsü",
  badgeIncognito: "Gizli Mod",
  badgeMinimalUi: "Minimal Pencere",
  badgeProfile: (name) => `Profil: ${name}`,
  btnOpen: "Aç",
  btnPinHome: "Ana Ekrana Ekle",
  btnEdit: "Düzenle",
  btnDelete: "Sil",
  btnClearProfile: "Profili Sıfırla",
  profileSizeLabel: (size) => `Profil: ${size}`,
  modalEditTitle: "WebApp Düzenle",
  modalCreateTitle: "Yeni WebApp Oluştur",
  fieldUrlLabel: "1. Site Adresi (URL)",
  fieldUrlPlaceholder: "https://youtube.com",
  btnFetchIcon: "İkonu Çek",
  btnFetchingIcon: "Çekiliyor...",
  fieldNameLabel: "2. Uygulama Adı",
  fieldNamePlaceholder: "Örn. YouTube, WhatsApp Web",
  fieldCategoryLabel: "Kategori / Çalışma Alanı",
  fieldCategoryPlaceholder: "Örn. İş, Yapay Zeka, Medya, Sosyal",
  fieldBrowserLabel: "3. Açılacak Tarayıcı",
  noBrowserOption: "Tarayıcı bulunamadı",
  fieldBrowserProfileLabel: "Mevcut Tarayıcı Profili (İsteğe Bağlı)",
  browserProfileDefault: "Varsayılan Profil",
  fieldIconLabel: "Uygulama İkonu",
  noIcon: "Yok",
  btnSelectCustomIcon: "Özel İkon Seç",
  iconCandidatesLabel: "Bulunan ikon adayları (seçmek için tıklayın):",
  iconStyleLabel: "Arka Plan & Köşe:",
  iconBgTransparent: "Şeffaf",
  iconRoundedLabel: "Yuvarlat",
  defaultIconHint: "URL girip 'İkonu Çek' butonuna basın veya özel görsel seçin.",
  existingIconHint: "Mevcut ikon yüklü. Yeniden çekebilir veya değiştirebilirsiniz.",
  noExistingIconHint: "Henüz ikon seçilmedi.",
  autoFetchedIcon: (dims) => `Otomatik çekildi (${dims})`,
  iconNotFoundHint: "Siteden ikon bulunamadı; isterseniz kendiniz seçebilirsiniz.",
  customIconSelected: (fileName) => `Özel ikon seçildi: ${fileName}`,
  checkDesktopShortcut: "Masaüstü kısayolu (.lnk) oluştur",
  checkStartMenuShortcut: "Başlat Menüsü kısayolu oluştur",
  checkIsolatedProfile: "İzole tarayıcı profili kullan (ayrı oturum / çerezler)",
  advancedToggle: "İleri Düzey Pencere & CLI Seçenekleri",
  checkIncognito: "Gizli pencerede başlat (--incognito / --private-window)",
  checkStartMaximized: "Tam ekran / büyütülmüş başlat (--start-maximized)",
  checkFirefoxMinimalUi: "Firefox / Zen minimal WebApp penceresi (adres çubuğunu gizle — izole profil gerekir)",
  fieldExtraArgsLabel: "Özel CLI Argümanları",
  fieldExtraArgsPlaceholder: "Örn. --proxy-server=http://127.0.0.1:8080 --lang=en",
  androidPinHint:
    "Kaydettikten sonra kart üzerindeki <strong>Ana Ekrana Ekle</strong> butonuyla Android ana ekranına kısayol sabitleyebilirsiniz.",
  btnCancel: "İptal",
  btnSaving: "Kaydediliyor...",
  btnUpdate: "Güncelle",
  btnCreate: "Oluştur",
  deleteModalTitle: "Uygulamayı Kaldır",
  deleteModalBody: (name) => `"${name}" uygulamasını ve oluşturulan kısayollarını kaldırmak istiyor musunuz?`,
  deleteAlsoProfileLabel: "Bu uygulamanın izole profil verilerini (çerezler/oturum) diskten kalıcı olarak sil",
  btnConfirmDelete: "Evet, Kaldır",
  catalogModalTitle: "Popüler WebApp Kataloğu",
  catalogModalSub: "Tek tıkla formu doldurun; ikon otomatik olarak çekilir.",
  catalogAddBtn: "Seç",
  syncModalTitle: "Yedekle & PC ↔ Android Aktarım",
  syncExportTitle: "JSON Yedekleme & Geri Yükleme",
  syncExportDesc: "Tüm WebApp listenizi ikonlarıyla birlikte tek dosyada yedekleyin veya içe aktarın.",
  syncExportBtn: "JSON Olarak Dışa Aktar",
  syncImportFileBtn: "JSON Dosyasından İçe Aktar",
  syncLanTitle: "Aynı Ağda QR Kod ile Aktar (PC → Android)",
  syncLanDesc: "Yerel ağda geçici bir aktarım sunucusu açar; Android'den QR veya bağlantıyı kullanarak tek tıkla aktarın.",
  syncLanStartBtn: "QR Kod Oluştur",
  syncLanExpires: "Bağlantı 5 dakika boyunca geçerlidir (aynı Wi-Fi ağı gerekir).",
  syncLanCopyBtn: "Bağlantıyı Kopyala",
  syncImportUrlTitle: "Yerel Ağ Bağlantısından İçe Aktar",
  syncImportUrlPlaceholder: "http://192.168.1.x:xxxxx/sitedock-export.json",
  syncImportUrlBtn: "Bağlantıdan Al",
  toastExported: "SiteDock yedeği indirildi.",
  toastImported: (added, updated) => `İçe aktarıldı: ${added} yeni, ${updated} güncellendi.`,
  toastLanCopied: "Yerel aktarım bağlantısı panoya kopyalandı.",
  customBrowsersTitle: "Özel Tarayıcılar (.exe)",
  customBrowserNameLabel: "Tarayıcı Adı",
  customBrowserNamePlaceholder: "Örn. Helium Portable, Thorium",
  customBrowserExeLabel: "Çalıştırılabilir Dosya (.exe)",
  customBrowserExePlaceholder: "C:\\Tools\\Browser\\browser.exe",
  customBrowserBrowseBtn: "Gözat...",
  customBrowserEngineLabel: "Tarayıcı Motoru",
  customBrowserAddBtn: "Tarayıcı Ekle",
  customBrowserEmpty: "Henüz özel tarayıcı eklenmedi.",
  toastCustomBrowserAdded: (name) => `"${name}" özel tarayıcı eklendi.`,
  toastCustomBrowserRemoved: "Özel tarayıcı kaldırıldı.",
  updateAvailable: (latest) => `Yeni sürüm mevcut: v${latest}`,
  updateDownloadBtn: "İndir",
  dropUrlOverlay: "WebApp oluşturmak için bağlantıyı buraya bırakın",
  shortcutHint: "Ctrl+N Yeni · Ctrl+K Ara · Kartları sürükleyerek sıralayın",
  footerFeedback: "Öneri / Geri Bildirim",
  footerCoffee: "Buy Me a Coffee",
  footerPrivacy: "Gizlilik Politikası",
  toastEnterUrlFirst: "Önce bir site adresi (URL) girin.",
  toastMetaFetched: "Site bilgileri ve ikon adayları çekildi.",
  toastMetaFetchFailed: (err) => `İkon çekilemedi: ${err}`,
  toastUrlRequired: "Site adresi zorunludur.",
  toastNameRequired: "Uygulama adı zorunludur.",
  toastBrowserRequired: "Lütfen bir tarayıcı seçin.",
  toastUpdated: (name) => `"${name}" güncellendi.`,
  toastCreated: (name) => `"${name}" oluşturuldu.`,
  toastSaveFailed: (err) => `Kaydedilemedi: ${err}`,
  toastLaunching: (name, browser) => `${name} (${browser}) açılıyor...`,
  toastLaunchFailed: (err) => `Başlatılamadı: ${err}`,
  toastPinRequested: (name) => `"${name}" için ana ekran kısayolu istendi.`,
  toastPinUnsupported: "Başlatıcınız sabitlenmiş kısayolları desteklemiyor.",
  toastPinFailed: (err) => `Sabitlenemedi: ${err}`,
  toastDeleted: (name) => `"${name}" kaldırıldı.`,
  toastDeleteFailed: (err) => `Silinemedi: ${err}`,
  toastProfileCleared: (name) => `"${name}" izole profili sıfırlandı.`,
  toastProfileClearEmpty: "Temizlenecek profil verisi bulunamadı.",
  toastSharedUrlReceived: "Paylaşılan bağlantı algılandı!",
  toastBootFailed: (err) => `Başlatma hatası: ${err}`,
  toastOpenLinkFailed: (err) => `Bağlantı açılamadı: ${err}`,
};

const EN: Messages = {
  brandSub: "Browser-Selectable WebApp Manager",
  searchPlaceholder: "Search... (Ctrl+K)",
  newWebApp: "+ New WebApp",
  catalogBtn: "Catalog",
  syncBtn: "Backup / QR",
  customBrowsersBtn: "Custom Browser",
  browsersAndApps: (browsers, apps) =>
    `${browsers} ${browsers === 1 ? "browser" : "browsers"} · ${apps} ${apps === 1 ? "app" : "apps"}`,
  refreshBrowsers: "Refresh",
  refreshedBrowsersToast: (count) =>
    `${count} ${count === 1 ? "browser" : "browsers"} detected.`,
  refreshErrorToast: (err) => `Failed to refresh: ${err}`,
  loading: "Loading...",
  emptyTitle: "No WebApps yet",
  noSearchMatchTitle: "No matching WebApps",
  emptyDescription:
    "Turn any website into a standalone desktop or mobile app launched in your chosen browser, or pick one from the popular catalog.",
  createFirstWebApp: "+ Create First WebApp",
  catAll: "All",
  catFavorites: "Favorites",
  launchWorkspace: (count) => `Launch Group (${count})`,
  toastWorkspaceLaunched: (count) => `Launched ${count} apps.`,
  toastWorkspaceFailed: (err) => `Could not launch group: ${err}`,
  badgeIsolated: "Isolated Profile",
  badgeDesktop: "Desktop",
  badgeStartMenu: "Start Menu",
  badgeIncognito: "Incognito",
  badgeMinimalUi: "Minimal Window",
  badgeProfile: (name) => `Profile: ${name}`,
  btnOpen: "Open",
  btnPinHome: "Add to Home",
  btnEdit: "Edit",
  btnDelete: "Delete",
  btnClearProfile: "Reset Profile",
  profileSizeLabel: (size) => `Profile: ${size}`,
  modalEditTitle: "Edit WebApp",
  modalCreateTitle: "Create New WebApp",
  fieldUrlLabel: "1. Website Address (URL)",
  fieldUrlPlaceholder: "https://youtube.com",
  btnFetchIcon: "Fetch Icon",
  btnFetchingIcon: "Fetching...",
  fieldNameLabel: "2. App Name",
  fieldNamePlaceholder: "e.g. YouTube, WhatsApp Web",
  fieldCategoryLabel: "Category / Workspace",
  fieldCategoryPlaceholder: "e.g. Work, AI, Media, Social",
  fieldBrowserLabel: "3. Target Browser",
  noBrowserOption: "No browsers found",
  fieldBrowserProfileLabel: "Existing Browser Profile (Optional)",
  browserProfileDefault: "Default Profile",
  fieldIconLabel: "App Icon",
  noIcon: "None",
  btnSelectCustomIcon: "Choose Custom Icon",
  iconCandidatesLabel: "Discovered icon candidates (click to select):",
  iconStyleLabel: "Background & Corners:",
  iconBgTransparent: "Transparent",
  iconRoundedLabel: "Rounded",
  defaultIconHint: "Enter a URL and click 'Fetch Icon', or choose a custom image.",
  existingIconHint: "Current icon loaded. You can fetch again or pick a new one.",
  noExistingIconHint: "No icon selected yet.",
  autoFetchedIcon: (dims) => `Auto-fetched (${dims})`,
  iconNotFoundHint: "No icon found on the site; you can upload a custom image.",
  customIconSelected: (fileName) => `Custom icon selected: ${fileName}`,
  checkDesktopShortcut: "Create Desktop shortcut (.lnk)",
  checkStartMenuShortcut: "Create Start Menu shortcut",
  checkIsolatedProfile: "Use isolated browser profile (separate session / cookies)",
  advancedToggle: "Advanced Window & CLI Options",
  checkIncognito: "Launch in private/incognito mode (--incognito / --private-window)",
  checkStartMaximized: "Start maximized (--start-maximized)",
  checkFirefoxMinimalUi: "Firefox / Zen minimal WebApp window (hide address bar — requires isolated profile)",
  fieldExtraArgsLabel: "Custom CLI Arguments",
  fieldExtraArgsPlaceholder: "e.g. --proxy-server=http://127.0.0.1:8080 --lang=en",
  androidPinHint:
    "After saving, tap <strong>Add to Home</strong> on the card to pin this shortcut to your Android home screen.",
  btnCancel: "Cancel",
  btnSaving: "Saving...",
  btnUpdate: "Update",
  btnCreate: "Create",
  deleteModalTitle: "Remove WebApp",
  deleteModalBody: (name) => `Remove "${name}" and its shortcuts?`,
  deleteAlsoProfileLabel: "Permanently delete this app's isolated profile data (cookies/session) from disk",
  btnConfirmDelete: "Yes, Remove",
  catalogModalTitle: "Popular WebApp Catalog",
  catalogModalSub: "Fill the form in one click; the icon is fetched automatically.",
  catalogAddBtn: "Pick",
  syncModalTitle: "Backup & PC ↔ Android Sync",
  syncExportTitle: "JSON Backup & Restore",
  syncExportDesc: "Export all your WebApps with icons into a single JSON file, or import an existing backup.",
  syncExportBtn: "Export as JSON",
  syncImportFileBtn: "Import from JSON File",
  syncLanTitle: "LAN QR Transfer (PC → Android)",
  syncLanDesc: "Starts a temporary local server; scan or paste the URL on Android to import in one tap.",
  syncLanStartBtn: "Generate QR Code",
  syncLanExpires: "Link stays active for 5 minutes (same Wi-Fi network required).",
  syncLanCopyBtn: "Copy Link",
  syncImportUrlTitle: "Import from LAN Link",
  syncImportUrlPlaceholder: "http://192.168.1.x:xxxxx/sitedock-export.json",
  syncImportUrlBtn: "Import URL",
  toastExported: "SiteDock backup downloaded.",
  toastImported: (added, updated) => `Imported: ${added} new, ${updated} updated.`,
  toastLanCopied: "LAN sync URL copied to clipboard.",
  customBrowsersTitle: "Custom Browsers (.exe)",
  customBrowserNameLabel: "Browser Name",
  customBrowserNamePlaceholder: "e.g. Helium Portable, Thorium",
  customBrowserExeLabel: "Executable Path (.exe)",
  customBrowserExePlaceholder: "C:\\Tools\\Browser\\browser.exe",
  customBrowserBrowseBtn: "Browse...",
  customBrowserEngineLabel: "Browser Engine",
  customBrowserAddBtn: "Add Browser",
  customBrowserEmpty: "No custom browsers added yet.",
  toastCustomBrowserAdded: (name) => `Added custom browser "${name}".`,
  toastCustomBrowserRemoved: "Custom browser removed.",
  updateAvailable: (latest) => `New version available: v${latest}`,
  updateDownloadBtn: "Download",
  dropUrlOverlay: "Drop a URL here to create a new WebApp",
  shortcutHint: "Ctrl+N New · Ctrl+K Search · Drag cards to reorder",
  footerFeedback: "Suggestions / Feedback",
  footerCoffee: "Buy Me a Coffee",
  footerPrivacy: "Privacy Policy",
  toastEnterUrlFirst: "Please enter a website URL first.",
  toastMetaFetched: "Site info and icon candidates fetched.",
  toastMetaFetchFailed: (err) => `Could not fetch icon: ${err}`,
  toastUrlRequired: "Website URL is required.",
  toastNameRequired: "App name is required.",
  toastBrowserRequired: "Please select a browser.",
  toastUpdated: (name) => `"${name}" updated.`,
  toastCreated: (name) => `"${name}" created.`,
  toastSaveFailed: (err) => `Could not save: ${err}`,
  toastLaunching: (name, browser) => `Opening ${name} (${browser})...`,
  toastLaunchFailed: (err) => `Could not launch: ${err}`,
  toastPinRequested: (name) => `Home screen shortcut requested for "${name}".`,
  toastPinUnsupported: "Your launcher does not support pinned shortcuts.",
  toastPinFailed: (err) => `Could not pin shortcut: ${err}`,
  toastDeleted: (name) => `"${name}" removed.`,
  toastDeleteFailed: (err) => `Could not delete: ${err}`,
  toastProfileCleared: (name) => `Isolated profile for "${name}" cleared.`,
  toastProfileClearEmpty: "No isolated profile data found to clear.",
  toastSharedUrlReceived: "Shared link received!",
  toastBootFailed: (err) => `Initialization error: ${err}`,
  toastOpenLinkFailed: (err) => `Could not open link: ${err}`,
};

export function getMessages(lang: Lang): Messages {
  return lang === "en" ? EN : TR;
}

/** Native error texts are written in Turkish; shown in English when the UI is English. */
const ERROR_EN: [string, string][] = [
  ["URL boş olamaz", "URL cannot be empty"],
  ["Uygulama adı boş olamaz", "App name cannot be empty"],
  ["Tarayıcı adı ve yolu boş olamaz", "Browser name and path cannot be empty"],
  ["Yalnızca http ve https desteklenir (gelen:", "Only http and https are supported (got:"],
  ["Geçerli bir http:// veya https:// adresi girin.", "Enter a valid http:// or https:// address."],
  ["Yalnızca http:// veya https:// adresleri açılabilir.", "Only http:// or https:// addresses can be opened."],
  ["Geçersiz yedek JSON formatı", "Invalid backup JSON format"],
  ["Geçersiz görsel boyutu", "Invalid image size"],
  ["Geçersiz URL", "Invalid URL"],
  ["Ağ hatası", "Network error"],
  ["Dosya sistemi hatası", "File system error"],
  ["Veri serileştirme hatası", "Data format error"],
  ["Görsel işleme hatası", "Image processing error"],
  ["Platform hatası", "Platform error"],
  ["Kayıt bulunamadı", "Entry not found"],
  ["Base64 çözülemedi", "Could not decode Base64"],
  ["Bağlantı kurulamadı", "Could not connect"],
  ["Sunucu hatası", "Server error"],
  ["Veri okunamadı", "Could not read the data"],
  ["Bağlantı açılamadı", "Could not open the link"],
  ["Android tarayıcıları alınamadı", "Could not list Android browsers"],
  ["Android tarayıcısı açılamadı", "Could not open the Android browser"],
  ["Tarayıcı listesi alınamadı", "Could not list browsers"],
  ["Tarayıcı açılamadı", "Could not open the browser"],
  ["Paylaşılan URL alınamadı", "Could not read the shared URL"],
  ["Kısayol sabitlenemedi", "Could not pin the shortcut"],
  ["Ana ekrana sabitlenemedi", "Could not add to the home screen"],
  ["Dosya kaydedilemedi", "Could not save the file"],
  ["Dosya seçici açılamadı", "Could not open the file picker"],
  ["Yerel aktarım sunucusu başlatılamadı", "Could not start the local transfer server"],
  ["QR üretilemedi", "Could not create the QR code"],
];

export function localizeError(text: string, lang: Lang): string {
  if (lang !== "en") return text;
  return ERROR_EN.reduce((out, [tr, en]) => out.replace(tr, en), text);
}
