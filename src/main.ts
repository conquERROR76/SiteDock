import "./styles.css";
import {
  deleteApp,
  fetchSiteMeta,
  getPlatformInfo,
  launchApp,
  listApps,
  listBrowsers,
  openExternalUrl,
  pinAndroidShortcut,
  saveApp,
} from "./api";

const BUY_ME_A_COFFEE_URL = "https://buymeacoffee.com/bykyo";
const GITHUB_ISSUES_URL = "https://github.com/conquERROR76/SiteDock/issues";
import type { BrowserInfo, PlatformInfo, WebApp } from "./types";

interface UIState {
  platform: PlatformInfo | null;
  browsers: BrowserInfo[];
  apps: WebApp[];
  search: string;
  loading: boolean;
  modalOpen: boolean;
  editingId: string | null;
  formUrl: string;
  formName: string;
  formBrowserId: string;
  formIconDataUrl: string | null;
  formIconInfo: string;
  formIsolated: boolean;
  formDesktopShortcut: boolean;
  formStartMenuShortcut: boolean;
  fetchingMeta: boolean;
  saving: boolean;
  toast: { text: string; isError: boolean } | null;
}

const state: UIState = {
  platform: null,
  browsers: [],
  apps: [],
  search: "",
  loading: true,
  modalOpen: false,
  editingId: null,
  formUrl: "",
  formName: "",
  formBrowserId: "",
  formIconDataUrl: null,
  formIconInfo: "URL girip 'İkonu Çek' butonuna basın veya özel görsel seçin.",
  formIsolated: false,
  formDesktopShortcut: true,
  formStartMenuShortcut: true,
  fetchingMeta: false,
  saving: false,
  toast: null,
};

let toastTimer: number | null = null;

function showToast(text: string, isError = false) {
  state.toast = { text, isError };
  render();
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    state.toast = null;
    render();
  }, 3400);
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function openCreateModal() {
  state.modalOpen = true;
  state.editingId = null;
  state.formUrl = "";
  state.formName = "";
  state.formBrowserId = state.browsers[0]?.id ?? "";
  state.formIconDataUrl = null;
  state.formIconInfo = "URL girip 'İkonu Çek' butonuna basın veya özel görsel seçin.";
  state.formIsolated = false;
  state.formDesktopShortcut = state.platform?.supportsDesktopShortcuts ?? false;
  state.formStartMenuShortcut = state.platform?.supportsStartMenuShortcuts ?? false;
  render();
}

function openEditModal(app: WebApp) {
  state.modalOpen = true;
  state.editingId = app.id;
  state.formUrl = app.url;
  state.formName = app.name;
  state.formBrowserId = app.browserId || state.browsers[0]?.id || "";
  state.formIconDataUrl = app.iconDataUrl;
  state.formIconInfo = app.iconDataUrl
    ? "Mevcut ikon yüklü. Yeniden çekebilir veya değiştirebilirsiniz."
    : "Henüz ikon seçilmedi.";
  state.formIsolated = app.isolatedProfile;
  state.formDesktopShortcut = app.createDesktopShortcut;
  state.formStartMenuShortcut = app.createStartMenuShortcut;
  render();
}

function closeModal() {
  state.modalOpen = false;
  render();
}

async function handleFetchMeta() {
  const url = state.formUrl.trim();
  if (!url) {
    showToast("Önce bir site adresi (URL) girin.", true);
    return;
  }
  state.fetchingMeta = true;
  render();
  try {
    const meta = await fetchSiteMeta(url);
    state.formUrl = meta.normalizedUrl;
    if (!state.formName.trim()) {
      state.formName = meta.suggestedName;
    }
    if (meta.iconDataUrl) {
      state.formIconDataUrl = meta.iconDataUrl;
      const dims =
        meta.iconWidth && meta.iconHeight
          ? `${meta.iconWidth}×${meta.iconHeight}px`
          : "PNG";
      state.formIconInfo = `Otomatik çekildi (${dims})`;
    } else {
      state.formIconInfo = "Siteden ikon bulunamadı; isterseniz kendiniz seçebilirsiniz.";
    }
    showToast("Site bilgileri ve ikon çekildi.");
  } catch (err) {
    showToast(`İkon çekilemedi: ${String(err)}`, true);
  } finally {
    state.fetchingMeta = false;
    render();
  }
}

async function handleSave() {
  const name = state.formName.trim();
  const url = state.formUrl.trim();
  const browser = state.browsers.find((b) => b.id === state.formBrowserId);

  if (!url) {
    showToast("Site adresi zorunludur.", true);
    return;
  }
  if (!name) {
    showToast("Uygulama adı zorunludur.", true);
    return;
  }
  if (!browser) {
    showToast("Lütfen bir tarayıcı seçin.", true);
    return;
  }

  state.saving = true;
  render();
  try {
    const saved = await saveApp({
      id: state.editingId,
      name,
      url,
      browserId: browser.id,
      browserName: browser.name,
      browserExecutable: browser.executable,
      browserEngine: browser.engine,
      isolatedProfile: state.formIsolated,
      createDesktopShortcut: state.formDesktopShortcut,
      createStartMenuShortcut: state.formStartMenuShortcut,
      iconDataUrl: state.formIconDataUrl,
    });
    state.apps = await listApps();
    state.modalOpen = false;
    showToast(
      state.editingId
        ? `"${saved.name}" güncellendi.`
        : `"${saved.name}" oluşturuldu.`
    );
  } catch (err) {
    showToast(`Kaydedilemedi: ${String(err)}`, true);
  } finally {
    state.saving = false;
    render();
  }
}

async function handleLaunch(app: WebApp) {
  try {
    await launchApp(app.id);
    showToast(`${app.name} (${app.browserName}) açılıyor...`);
  } catch (err) {
    showToast(`Başlatılamadı: ${String(err)}`, true);
  }
}

async function handlePinAndroid(app: WebApp) {
  try {
    const ok = await pinAndroidShortcut(app.id);
    showToast(
      ok
        ? `"${app.name}" için ana ekran kısayolu istendi.`
        : "Başlatıcınız sabitlenmiş kısayolları desteklemiyor.",
      !ok
    );
  } catch (err) {
    showToast(`Sabitlenemedi: ${String(err)}`, true);
  }
}

async function handleDelete(app: WebApp) {
  if (!window.confirm(`"${app.name}" uygulamasını ve kısayollarını kaldırmak istiyor musunuz?`)) {
    return;
  }
  try {
    await deleteApp(app.id);
    state.apps = await listApps();
    showToast(`"${app.name}" kaldırıldı.`);
  } catch (err) {
    showToast(`Silinemedi: ${String(err)}`, true);
  }
}

function handleCustomIconUpload(file: File) {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === "string") {
      state.formIconDataUrl = reader.result;
      state.formIconInfo = `Özel ikon seçildi: ${file.name}`;
      render();
    }
  };
  reader.readAsDataURL(file);
}

function render() {
  const root = document.getElementById("app");
  if (!root) return;

  const q = state.search.trim().toLowerCase();
  const filtered = state.apps.filter(
    (a) =>
      !q ||
      a.name.toLowerCase().includes(q) ||
      a.url.toLowerCase().includes(q) ||
      a.browserName.toLowerCase().includes(q)
  );

  const platformLabel = state.platform
    ? state.platform.isMobile
      ? `Android`
      : state.platform.os.toUpperCase()
    : "...";

  root.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div class="brand">
          <div class="brand-mark">SD</div>
          <div>
            <h1>SiteDock</h1>
            <div class="brand-sub">Tarayıcı Seçimli WebApp Yöneticisi</div>
          </div>
        </div>
        <div class="topbar-actions">
          <input
            id="search-input"
            class="search-input"
            type="search"
            placeholder="Uygulama veya tarayıcı ara..."
            value="${escapeHtml(state.search)}"
          />
          <button id="btn-new" class="btn btn-primary">+ Yeni WebApp</button>
        </div>
      </header>

      <div class="status-bar">
        <div>
          <span class="pill">${escapeHtml(platformLabel)}</span>
          <span style="margin-left: 8px;">${state.browsers.length} tarayıcı algılandı · ${state.apps.length} uygulama</span>
        </div>
        <button id="btn-refresh" class="btn btn-ghost btn-sm">Tarayıcıları Yenile</button>
      </div>

      ${
        state.loading
          ? `<div class="empty-state"><p>Yükleniyor...</p></div>`
          : filtered.length === 0
            ? `
              <div class="empty-state">
                <h2>${state.apps.length === 0 ? "Henüz WebApp eklenmedi" : "Aramayla eşleşen uygulama yok"}</h2>
                <p>
                  Herhangi bir web sitesini seçtiğiniz tarayıcıyla açılan bağımsız bir uygulamaya dönüştürmek için yeni bir WebApp oluşturun.
                </p>
                ${
                  state.apps.length === 0
                    ? `<button id="btn-empty-new" class="btn btn-primary">+ İlk WebApp'i Oluştur</button>`
                    : ""
                }
              </div>
            `
            : `
              <section class="grid">
                ${filtered
                  .map(
                    (app) => `
                  <article class="card" data-id="${escapeHtml(app.id)}">
                    <div class="card-head">
                      <div class="app-icon">
                        ${
                          app.iconDataUrl
                            ? `<img src="${escapeHtml(app.iconDataUrl)}" alt="${escapeHtml(app.name)}" />`
                            : escapeHtml(app.name.slice(0, 2).toUpperCase())
                        }
                      </div>
                      <div class="card-meta">
                        <div class="card-title">${escapeHtml(app.name)}</div>
                        <div class="card-url">${escapeHtml(app.url)}</div>
                      </div>
                    </div>

                    <div class="card-badges">
                      <span class="badge">${escapeHtml(app.browserName)}</span>
                      ${app.isolatedProfile ? `<span class="badge">İzole Profil</span>` : ""}
                      ${app.desktopShortcutPath ? `<span class="badge">Masaüstü</span>` : ""}
                      ${app.startMenuShortcutPath ? `<span class="badge">Başlat Menüsü</span>` : ""}
                    </div>

                    <div class="card-actions">
                      <button class="btn btn-primary btn-sm" data-action="launch" data-id="${escapeHtml(app.id)}">Aç</button>
                      ${
                        state.platform?.supportsHomeScreenPin
                          ? `<button class="btn btn-ghost btn-sm" data-action="pin" data-id="${escapeHtml(app.id)}">Ana Ekrana Ekle</button>`
                          : ""
                      }
                      <button class="btn btn-ghost btn-sm" data-action="edit" data-id="${escapeHtml(app.id)}">Düzenle</button>
                      <button class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(app.id)}">Sil</button>
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </section>
            `
      }

      <footer class="app-footer">
        <span class="footer-version">SiteDock v0.1.0</span>
        <div class="footer-links">
          <button id="btn-github-issues" class="btn btn-footer-gh btn-sm" type="button">
            <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
            <span>Öneri / Geri Bildirim</span>
          </button>
          <button id="btn-buy-coffee" class="btn btn-coffee btn-sm" type="button">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>
            <span>Buy Me a Coffee</span>
          </button>
        </div>
      </footer>
    </div>

    ${
      state.modalOpen
        ? `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2>${state.editingId ? "WebApp Düzenle" : "Yeni WebApp Oluştur"}</h2>
            <button id="btn-close-modal" class="btn btn-ghost btn-sm">✕</button>
          </div>

          <div class="field">
            <label for="f-url">1. Site Adresi (URL)</label>
            <div class="input-row">
              <input
                id="f-url"
                class="input"
                type="url"
                placeholder="https://youtube.com"
                value="${escapeHtml(state.formUrl)}"
              />
              <button id="btn-fetch-meta" class="btn btn-ghost" ${state.fetchingMeta ? "disabled" : ""}>
                ${state.fetchingMeta ? "Çekiliyor..." : "İkonu Çek"}
              </button>
            </div>
          </div>

          <div class="field">
            <label for="f-name">2. Uygulama Adı</label>
            <input
              id="f-name"
              class="input"
              type="text"
              placeholder="Örn. YouTube, WhatsApp Web"
              value="${escapeHtml(state.formName)}"
            />
          </div>

          <div class="field">
            <label for="f-browser">3. Açılacak Tarayıcı</label>
            <select id="f-browser" class="select">
              ${
                state.browsers.length === 0
                  ? `<option value="">Tarayıcı bulunamadı</option>`
                  : state.browsers
                      .map(
                        (b) =>
                          `<option value="${escapeHtml(b.id)}" ${
                            b.id === state.formBrowserId ? "selected" : ""
                          }>${escapeHtml(b.name)}</option>`
                      )
                      .join("")
              }
            </select>
          </div>

          <div class="field">
            <label>Uygulama İkonu</label>
            <div class="icon-preview-row">
              <div class="icon-preview-box">
                ${
                  state.formIconDataUrl
                    ? `<img src="${escapeHtml(state.formIconDataUrl)}" alt="İkon önizleme" />`
                    : `<span style="color:#64748b;font-size:12px;">Yok</span>`
                }
              </div>
              <div class="icon-preview-actions">
                <span class="hint">${escapeHtml(state.formIconInfo)}</span>
                <div>
                  <label class="btn btn-ghost btn-sm" style="display:inline-flex;cursor:pointer;">
                    Özel İkon Seç
                    <input id="f-icon-file" type="file" accept="image/*" style="display:none;" />
                  </label>
                </div>
              </div>
            </div>
          </div>

          ${
            !state.platform?.isMobile
              ? `
            <div class="checks">
              <label class="check-row">
                <input id="f-desktop" type="checkbox" ${state.formDesktopShortcut ? "checked" : ""} />
                <span>Masaüstü kısayolu (.lnk) oluştur</span>
              </label>
              <label class="check-row">
                <input id="f-start" type="checkbox" ${state.formStartMenuShortcut ? "checked" : ""} />
                <span>Başlat Menüsü kısayolu oluştur</span>
              </label>
              <label class="check-row">
                <input id="f-isolated" type="checkbox" ${state.formIsolated ? "checked" : ""} />
                <span>İzole tarayıcı profili kullan (ayrı oturum / çerezler)</span>
              </label>
            </div>
          `
              : `
            <div class="hint">
              Kaydettikten sonra kart üzerindeki <strong>Ana Ekrana Ekle</strong> butonuyla Android ana ekranına kısayol sabitleyebilirsiniz.
            </div>
          `
          }

          <div class="modal-footer">
            <button id="btn-cancel" class="btn btn-ghost">İptal</button>
            <button id="btn-save" class="btn btn-primary" ${state.saving ? "disabled" : ""}>
              ${state.saving ? "Kaydediliyor..." : state.editingId ? "Güncelle" : "Oluştur"}
            </button>
          </div>
        </div>
      </div>
    `
        : ""
    }

    ${
      state.toast
        ? `<div class="toast ${state.toast.isError ? "error" : ""}">${escapeHtml(state.toast.text)}</div>`
        : ""
    }
  `;

  bindEvents();
}

function bindEvents() {
  const searchInput = document.getElementById("search-input") as HTMLInputElement | null;
  searchInput?.addEventListener("input", (e) => {
    state.search = (e.target as HTMLInputElement).value;
    render();
    const el = document.getElementById("search-input") as HTMLInputElement | null;
    if (el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  });

  document.getElementById("btn-new")?.addEventListener("click", openCreateModal);
  document.getElementById("btn-empty-new")?.addEventListener("click", openCreateModal);
  document.getElementById("btn-refresh")?.addEventListener("click", async () => {
    try {
      state.browsers = await listBrowsers();
      showToast(`${state.browsers.length} tarayıcı algılandı.`);
    } catch (err) {
      showToast(`Yenilenemedi: ${String(err)}`, true);
    }
  });

  document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      const app = state.apps.find((a) => a.id === id);
      if (!app) return;
      if (action === "launch") void handleLaunch(app);
      if (action === "pin") void handlePinAndroid(app);
      if (action === "edit") openEditModal(app);
      if (action === "delete") void handleDelete(app);
    });
  });

  document.getElementById("btn-close-modal")?.addEventListener("click", closeModal);
  document.getElementById("btn-cancel")?.addEventListener("click", closeModal);
  document.getElementById("modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  (document.getElementById("f-url") as HTMLInputElement | null)?.addEventListener("input", (e) => {
    state.formUrl = (e.target as HTMLInputElement).value;
  });
  (document.getElementById("f-name") as HTMLInputElement | null)?.addEventListener("input", (e) => {
    state.formName = (e.target as HTMLInputElement).value;
  });
  (document.getElementById("f-browser") as HTMLSelectElement | null)?.addEventListener("change", (e) => {
    state.formBrowserId = (e.target as HTMLSelectElement).value;
  });
  (document.getElementById("f-desktop") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.formDesktopShortcut = (e.target as HTMLInputElement).checked;
  });
  (document.getElementById("f-start") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.formStartMenuShortcut = (e.target as HTMLInputElement).checked;
  });
  (document.getElementById("f-isolated") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.formIsolated = (e.target as HTMLInputElement).checked;
  });
  (document.getElementById("f-icon-file") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) handleCustomIconUpload(file);
  });

  document.getElementById("btn-fetch-meta")?.addEventListener("click", () => void handleFetchMeta());
  document.getElementById("btn-save")?.addEventListener("click", () => void handleSave());

  document.getElementById("btn-buy-coffee")?.addEventListener("click", async () => {
    try {
      await openExternalUrl(BUY_ME_A_COFFEE_URL);
    } catch (err) {
      showToast(`Bağlantı açılamadı: ${String(err)}`, true);
    }
  });

  document.getElementById("btn-github-issues")?.addEventListener("click", async () => {
    try {
      await openExternalUrl(GITHUB_ISSUES_URL);
    } catch (err) {
      showToast(`Bağlantı açılamadı: ${String(err)}`, true);
    }
  });
}

async function bootstrap() {
  render();
  try {
    const [platform, browsers, apps] = await Promise.all([
      getPlatformInfo(),
      listBrowsers(),
      listApps(),
    ]);
    state.platform = platform;
    state.browsers = browsers;
    state.apps = apps;
  } catch (err) {
    showToast(`Başlatma hatası: ${String(err)}`, true);
  } finally {
    state.loading = false;
    render();
  }
}

void bootstrap();
