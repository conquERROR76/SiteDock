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
  browsersAndApps: (browsers: number, apps: number) => string;
  refreshBrowsers: string;
  refreshedBrowsersToast: (count: number) => string;
  refreshErrorToast: (err: string) => string;
  loading: string;
  emptyTitle: string;
  noSearchMatchTitle: string;
  emptyDescription: string;
  createFirstWebApp: string;
  badgeIsolated: string;
  badgeDesktop: string;
  badgeStartMenu: string;
  btnOpen: string;
  btnPinHome: string;
  btnEdit: string;
  btnDelete: string;
  modalEditTitle: string;
  modalCreateTitle: string;
  fieldUrlLabel: string;
  fieldUrlPlaceholder: string;
  btnFetchIcon: string;
  btnFetchingIcon: string;
  fieldNameLabel: string;
  fieldNamePlaceholder: string;
  fieldBrowserLabel: string;
  noBrowserOption: string;
  fieldIconLabel: string;
  noIcon: string;
  btnSelectCustomIcon: string;
  defaultIconHint: string;
  existingIconHint: string;
  noExistingIconHint: string;
  autoFetchedIcon: (dims: string) => string;
  iconNotFoundHint: string;
  customIconSelected: (fileName: string) => string;
  checkDesktopShortcut: string;
  checkStartMenuShortcut: string;
  checkIsolatedProfile: string;
  androidPinHint: string;
  btnCancel: string;
  btnSaving: string;
  btnUpdate: string;
  btnCreate: string;
  footerFeedback: string;
  footerCoffee: string;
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
  confirmDelete: (name: string) => string;
  toastDeleted: (name: string) => string;
  toastDeleteFailed: (err: string) => string;
  toastBootFailed: (err: string) => string;
  toastOpenLinkFailed: (err: string) => string;
}

const TR: Messages = {
  brandSub: "Tarayıcı Seçimli WebApp Yöneticisi",
  searchPlaceholder: "Uygulama veya tarayıcı ara...",
  newWebApp: "+ Yeni WebApp",
  browsersAndApps: (browsers, apps) => `${browsers} tarayıcı algılandı · ${apps} uygulama`,
  refreshBrowsers: "Tarayıcıları Yenile",
  refreshedBrowsersToast: (count) => `${count} tarayıcı algılandı.`,
  refreshErrorToast: (err) => `Yenilenemedi: ${err}`,
  loading: "Yükleniyor...",
  emptyTitle: "Henüz WebApp eklenmedi",
  noSearchMatchTitle: "Aramayla eşleşen uygulama yok",
  emptyDescription:
    "Herhangi bir web sitesini seçtiğiniz tarayıcıyla açılan bağımsız bir uygulamaya dönüştürmek için yeni bir WebApp oluşturun.",
  createFirstWebApp: "+ İlk WebApp'i Oluştur",
  badgeIsolated: "İzole Profil",
  badgeDesktop: "Masaüstü",
  badgeStartMenu: "Başlat Menüsü",
  btnOpen: "Aç",
  btnPinHome: "Ana Ekrana Ekle",
  btnEdit: "Düzenle",
  btnDelete: "Sil",
  modalEditTitle: "WebApp Düzenle",
  modalCreateTitle: "Yeni WebApp Oluştur",
  fieldUrlLabel: "1. Site Adresi (URL)",
  fieldUrlPlaceholder: "https://youtube.com",
  btnFetchIcon: "İkonu Çek",
  btnFetchingIcon: "Çekiliyor...",
  fieldNameLabel: "2. Uygulama Adı",
  fieldNamePlaceholder: "Örn. YouTube, WhatsApp Web",
  fieldBrowserLabel: "3. Açılacak Tarayıcı",
  noBrowserOption: "Tarayıcı bulunamadı",
  fieldIconLabel: "Uygulama İkonu",
  noIcon: "Yok",
  btnSelectCustomIcon: "Özel İkon Seç",
  defaultIconHint: "URL girip 'İkonu Çek' butonuna basın veya özel görsel seçin.",
  existingIconHint: "Mevcut ikon yüklü. Yeniden çekebilir veya değiştirebilirsiniz.",
  noExistingIconHint: "Henüz ikon seçilmedi.",
  autoFetchedIcon: (dims) => `Otomatik çekildi (${dims})`,
  iconNotFoundHint: "Siteden ikon bulunamadı; isterseniz kendiniz seçebilirsiniz.",
  customIconSelected: (fileName) => `Özel ikon seçildi: ${fileName}`,
  checkDesktopShortcut: "Masaüstü kısayolu (.lnk) oluştur",
  checkStartMenuShortcut: "Başlat Menüsü kısayolu oluştur",
  checkIsolatedProfile: "İzole tarayıcı profili kullan (ayrı oturum / çerezler)",
  androidPinHint:
    "Kaydettikten sonra kart üzerindeki <strong>Ana Ekrana Ekle</strong> butonuyla Android ana ekranına kısayol sabitleyebilirsiniz.",
  btnCancel: "İptal",
  btnSaving: "Kaydediliyor...",
  btnUpdate: "Güncelle",
  btnCreate: "Oluştur",
  footerFeedback: "Öneri / Geri Bildirim",
  footerCoffee: "Buy Me a Coffee",
  toastEnterUrlFirst: "Önce bir site adresi (URL) girin.",
  toastMetaFetched: "Site bilgileri ve ikon çekildi.",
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
  confirmDelete: (name) => `"${name}" uygulamasını ve kısayollarını kaldırmak istiyor musunuz?`,
  toastDeleted: (name) => `"${name}" kaldırıldı.`,
  toastDeleteFailed: (err) => `Silinemedi: ${err}`,
  toastBootFailed: (err) => `Başlatma hatası: ${err}`,
  toastOpenLinkFailed: (err) => `Bağlantı açılamadı: ${err}`,
};

const EN: Messages = {
  brandSub: "Browser-Selectable WebApp Manager",
  searchPlaceholder: "Search apps or browsers...",
  newWebApp: "+ New WebApp",
  browsersAndApps: (browsers, apps) =>
    `${browsers} ${browsers === 1 ? "browser" : "browsers"} detected · ${apps} ${apps === 1 ? "app" : "apps"}`,
  refreshBrowsers: "Refresh Browsers",
  refreshedBrowsersToast: (count) =>
    `${count} ${count === 1 ? "browser" : "browsers"} detected.`,
  refreshErrorToast: (err) => `Failed to refresh: ${err}`,
  loading: "Loading...",
  emptyTitle: "No WebApps yet",
  noSearchMatchTitle: "No matching WebApps",
  emptyDescription:
    "Create a new WebApp to turn any website into a standalone desktop or mobile app launched in your chosen browser.",
  createFirstWebApp: "+ Create First WebApp",
  badgeIsolated: "Isolated Profile",
  badgeDesktop: "Desktop",
  badgeStartMenu: "Start Menu",
  btnOpen: "Open",
  btnPinHome: "Add to Home",
  btnEdit: "Edit",
  btnDelete: "Delete",
  modalEditTitle: "Edit WebApp",
  modalCreateTitle: "Create New WebApp",
  fieldUrlLabel: "1. Website Address (URL)",
  fieldUrlPlaceholder: "https://youtube.com",
  btnFetchIcon: "Fetch Icon",
  btnFetchingIcon: "Fetching...",
  fieldNameLabel: "2. App Name",
  fieldNamePlaceholder: "e.g. YouTube, WhatsApp Web",
  fieldBrowserLabel: "3. Target Browser",
  noBrowserOption: "No browsers found",
  fieldIconLabel: "App Icon",
  noIcon: "None",
  btnSelectCustomIcon: "Choose Custom Icon",
  defaultIconHint: "Enter a URL and click 'Fetch Icon', or choose a custom image.",
  existingIconHint: "Current icon loaded. You can fetch again or pick a new one.",
  noExistingIconHint: "No icon selected yet.",
  autoFetchedIcon: (dims) => `Auto-fetched (${dims})`,
  iconNotFoundHint: "No icon found on the site; you can upload a custom image.",
  customIconSelected: (fileName) => `Custom icon selected: ${fileName}`,
  checkDesktopShortcut: "Create Desktop shortcut (.lnk)",
  checkStartMenuShortcut: "Create Start Menu shortcut",
  checkIsolatedProfile: "Use isolated browser profile (separate session / cookies)",
  androidPinHint:
    "After saving, tap <strong>Add to Home</strong> on the card to pin this shortcut to your Android home screen.",
  btnCancel: "Cancel",
  btnSaving: "Saving...",
  btnUpdate: "Update",
  btnCreate: "Create",
  footerFeedback: "Suggestions / Feedback",
  footerCoffee: "Buy Me a Coffee",
  toastEnterUrlFirst: "Please enter a website URL first.",
  toastMetaFetched: "Site info and icon fetched.",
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
  confirmDelete: (name) => `Remove "${name}" and its shortcuts?`,
  toastDeleted: (name) => `"${name}" removed.`,
  toastDeleteFailed: (err) => `Could not delete: ${err}`,
  toastBootFailed: (err) => `Initialization error: ${err}`,
  toastOpenLinkFailed: (err) => `Could not open link: ${err}`,
};

export function getMessages(lang: Lang): Messages {
  return lang === "en" ? EN : TR;
}
