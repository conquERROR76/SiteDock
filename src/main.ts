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
import { getMessages, loadSavedLang, saveLang, type Lang } from "./i18n";
import type { BrowserInfo, PlatformInfo, WebApp } from "./types";

const BUY_ME_A_COFFEE_URL = "https://buymeacoffee.com/bykyo";
const GITHUB_ISSUES_URL = "https://github.com/conquERROR76/SiteDock/issues";

interface UIState {
  lang: Lang;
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

const initialLang = loadSavedLang();

const state: UIState = {
  lang: initialLang,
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
  formIconInfo: getMessages(initialLang).defaultIconHint,
  formIsolated: false,
  formDesktopShortcut: true,
  formStartMenuShortcut: true,
  fetchingMeta: false,
  saving: false,
  toast: null,
};

let toastTimer: number | null = null;

function t() {
  return getMessages(state.lang);
}

function setLang(lang: Lang) {
  if (state.lang === lang) return;
  state.lang = lang;
  saveLang(lang);
  document.documentElement.lang = lang;
  render();
}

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
  const m = t();
  state.modalOpen = true;
  state.editingId = null;
  state.formUrl = "";
  state.formName = "";
  state.formBrowserId = state.browsers[0]?.id ?? "";
  state.formIconDataUrl = null;
  state.formIconInfo = m.defaultIconHint;
  state.formIsolated = false;
  state.formDesktopShortcut = state.platform?.supportsDesktopShortcuts ?? false;
  state.formStartMenuShortcut = state.platform?.supportsStartMenuShortcuts ?? false;
  render();
}

function openEditModal(app: WebApp) {
  const m = t();
  state.modalOpen = true;
  state.editingId = app.id;
  state.formUrl = app.url;
  state.formName = app.name;
  state.formBrowserId = app.browserId || state.browsers[0]?.id || "";
  state.formIconDataUrl = app.iconDataUrl;
  state.formIconInfo = app.iconDataUrl ? m.existingIconHint : m.noExistingIconHint;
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
  const m = t();
  const url = state.formUrl.trim();
  if (!url) {
    showToast(m.toastEnterUrlFirst, true);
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
      state.formIconInfo = m.autoFetchedIcon(dims);
    } else {
      state.formIconInfo = m.iconNotFoundHint;
    }
    showToast(m.toastMetaFetched);
  } catch (err) {
    showToast(m.toastMetaFetchFailed(String(err)), true);
  } finally {
    state.fetchingMeta = false;
    render();
  }
}

async function handleSave() {
  const m = t();
  const name = state.formName.trim();
  const url = state.formUrl.trim();
  const browser = state.browsers.find((b) => b.id === state.formBrowserId);

  if (!url) {
    showToast(m.toastUrlRequired, true);
    return;
  }
  if (!name) {
    showToast(m.toastNameRequired, true);
    return;
  }
  if (!browser) {
    showToast(m.toastBrowserRequired, true);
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
    showToast(state.editingId ? m.toastUpdated(saved.name) : m.toastCreated(saved.name));
  } catch (err) {
    showToast(m.toastSaveFailed(String(err)), true);
  } finally {
    state.saving = false;
    render();
  }
}

async function handleLaunch(app: WebApp) {
  const m = t();
  try {
    await launchApp(app.id);
    showToast(m.toastLaunching(app.name, app.browserName));
  } catch (err) {
    showToast(m.toastLaunchFailed(String(err)), true);
  }
}

async function handlePinAndroid(app: WebApp) {
  const m = t();
  try {
    const ok = await pinAndroidShortcut(app.id);
    showToast(ok ? m.toastPinRequested(app.name) : m.toastPinUnsupported, !ok);
  } catch (err) {
    showToast(m.toastPinFailed(String(err)), true);
  }
}

async function handleDelete(app: WebApp) {
  const m = t();
  if (!window.confirm(m.confirmDelete(app.name))) {
    return;
  }
  try {
    await deleteApp(app.id);
    state.apps = await listApps();
    showToast(m.toastDeleted(app.name));
  } catch (err) {
    showToast(m.toastDeleteFailed(String(err)), true);
  }
}

function handleCustomIconUpload(file: File) {
  const m = t();
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === "string") {
      state.formIconDataUrl = reader.result;
      state.formIconInfo = m.customIconSelected(file.name);
      render();
    }
  };
  reader.readAsDataURL(file);
}

function render() {
  const root = document.getElementById("app");
  if (!root) return;

  const m = t();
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
      ? "Android"
      : state.platform.os.toUpperCase()
    : "...";

  root.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 1024 1024" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <radialGradient id="sd-brand-bg" cx="50%" cy="20%" r="80%">
                  <stop offset="0%" stop-color="#19191E"/>
                  <stop offset="100%" stop-color="#0D0D0F"/>
                </radialGradient>
              </defs>
              <rect width="1024" height="1024" rx="228" fill="url(#sd-brand-bg)"/>
              <rect x="24" y="24" width="976" height="976" rx="206" fill="none" stroke="#FFDD00" stroke-opacity="0.28" stroke-width="18"/>
              <rect x="176" y="340" width="516" height="498" rx="84" fill="none" stroke="#F5F5F7" stroke-width="52"/>
              <circle cx="272" cy="426" r="24" fill="#F5F5F7" fill-opacity="0.55"/>
              <circle cx="338" cy="426" r="24" fill="#F5F5F7" fill-opacity="0.28"/>
              <circle cx="662" cy="364" r="232" fill="#0D0D0F"/>
              <circle cx="662" cy="364" r="190" fill="#FFDD00"/>
              <g fill="none" stroke="#0D0D0F" stroke-width="46" stroke-linecap="round" stroke-linejoin="round">
                <path d="M 662 256 L 662 406"/>
                <path d="M 596 346 L 662 412 L 728 346"/>
                <path d="M 582 462 L 742 462"/>
              </g>
            </svg>
          </div>
          <div>
            <h1>SiteDock<span class="dot">.</span></h1>
            <div class="brand-sub">${escapeHtml(m.brandSub)}</div>
          </div>
        </div>
        <div class="topbar-actions">
          <div class="lang-switch" role="group" aria-label="Language">
            <button id="btn-lang-tr" class="lang-btn ${state.lang === "tr" ? "active" : ""}" type="button">TR</button>
            <button id="btn-lang-en" class="lang-btn ${state.lang === "en" ? "active" : ""}" type="button">EN</button>
          </div>
          <input
            id="search-input"
            class="search-input"
            type="search"
            placeholder="${escapeHtml(m.searchPlaceholder)}"
            value="${escapeHtml(state.search)}"
          />
          <button id="btn-new" class="btn btn-primary">${escapeHtml(m.newWebApp)}</button>
        </div>
      </header>

      <div class="status-bar">
        <div class="status-left">
          <span class="pill">${escapeHtml(platformLabel)}</span>
          <span>${escapeHtml(m.browsersAndApps(state.browsers.length, state.apps.length))}</span>
        </div>
        <button id="btn-refresh" class="btn btn-ghost btn-sm">${escapeHtml(m.refreshBrowsers)}</button>
      </div>

      ${
        state.loading
          ? `<div class="empty-state"><p>${escapeHtml(m.loading)}</p></div>`
          : filtered.length === 0
            ? `
              <div class="empty-state">
                <h2>${escapeHtml(state.apps.length === 0 ? m.emptyTitle : m.noSearchMatchTitle)}</h2>
                <p>${escapeHtml(m.emptyDescription)}</p>
                ${
                  state.apps.length === 0
                    ? `<button id="btn-empty-new" class="btn btn-primary">${escapeHtml(m.createFirstWebApp)}</button>`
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
                      <span class="badge badge-browser">${escapeHtml(app.browserName)}</span>
                      ${app.isolatedProfile ? `<span class="badge">${escapeHtml(m.badgeIsolated)}</span>` : ""}
                      ${app.desktopShortcutPath ? `<span class="badge">${escapeHtml(m.badgeDesktop)}</span>` : ""}
                      ${app.startMenuShortcutPath ? `<span class="badge">${escapeHtml(m.badgeStartMenu)}</span>` : ""}
                    </div>

                    <div class="card-actions">
                      <button class="btn btn-primary btn-sm" data-action="launch" data-id="${escapeHtml(app.id)}">${escapeHtml(m.btnOpen)}</button>
                      ${
                        state.platform?.supportsHomeScreenPin
                          ? `<button class="btn btn-ghost btn-sm" data-action="pin" data-id="${escapeHtml(app.id)}">${escapeHtml(m.btnPinHome)}</button>`
                          : ""
                      }
                      <button class="btn btn-ghost btn-sm" data-action="edit" data-id="${escapeHtml(app.id)}">${escapeHtml(m.btnEdit)}</button>
                      <button class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(app.id)}">${escapeHtml(m.btnDelete)}</button>
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </section>
            `
      }

      <footer class="app-footer">
        <span class="footer-version">SiteDock v0.1.0 · <span class="bykyo-tag">bykyo<span class="dot">.</span></span></span>
        <div class="footer-links">
          <button id="btn-github-issues" class="btn btn-footer-gh btn-sm" type="button">
            <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
            <span>${escapeHtml(m.footerFeedback)}</span>
          </button>
          <button id="btn-buy-coffee" class="btn btn-coffee btn-sm" type="button">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>
            <span>${escapeHtml(m.footerCoffee)}</span>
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
            <h2>${escapeHtml(state.editingId ? m.modalEditTitle : m.modalCreateTitle)}</h2>
            <button id="btn-close-modal" class="btn btn-ghost btn-sm">✕</button>
          </div>

          <div class="field">
            <label for="f-url">${escapeHtml(m.fieldUrlLabel)}</label>
            <div class="input-row">
              <input
                id="f-url"
                class="input"
                type="url"
                placeholder="${escapeHtml(m.fieldUrlPlaceholder)}"
                value="${escapeHtml(state.formUrl)}"
              />
              <button id="btn-fetch-meta" class="btn btn-ghost" ${state.fetchingMeta ? "disabled" : ""}>
                ${escapeHtml(state.fetchingMeta ? m.btnFetchingIcon : m.btnFetchIcon)}
              </button>
            </div>
          </div>

          <div class="field">
            <label for="f-name">${escapeHtml(m.fieldNameLabel)}</label>
            <input
              id="f-name"
              class="input"
              type="text"
              placeholder="${escapeHtml(m.fieldNamePlaceholder)}"
              value="${escapeHtml(state.formName)}"
            />
          </div>

          <div class="field">
            <label for="f-browser">${escapeHtml(m.fieldBrowserLabel)}</label>
            <select id="f-browser" class="select">
              ${
                state.browsers.length === 0
                  ? `<option value="">${escapeHtml(m.noBrowserOption)}</option>`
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
            <label>${escapeHtml(m.fieldIconLabel)}</label>
            <div class="icon-preview-row">
              <div class="icon-preview-box">
                ${
                  state.formIconDataUrl
                    ? `<img src="${escapeHtml(state.formIconDataUrl)}" alt="Icon" />`
                    : `<span style="color:#71717a;font-size:12px;">${escapeHtml(m.noIcon)}</span>`
                }
              </div>
              <div class="icon-preview-actions">
                <span class="hint">${escapeHtml(state.formIconInfo)}</span>
                <div>
                  <label class="btn btn-ghost btn-sm" style="display:inline-flex;cursor:pointer;">
                    ${escapeHtml(m.btnSelectCustomIcon)}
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
                <span>${escapeHtml(m.checkDesktopShortcut)}</span>
              </label>
              <label class="check-row">
                <input id="f-start" type="checkbox" ${state.formStartMenuShortcut ? "checked" : ""} />
                <span>${escapeHtml(m.checkStartMenuShortcut)}</span>
              </label>
              <label class="check-row">
                <input id="f-isolated" type="checkbox" ${state.formIsolated ? "checked" : ""} />
                <span>${escapeHtml(m.checkIsolatedProfile)}</span>
              </label>
            </div>
          `
              : `
            <div class="hint">${m.androidPinHint}</div>
          `
          }

          <div class="modal-footer">
            <button id="btn-cancel" class="btn btn-ghost">${escapeHtml(m.btnCancel)}</button>
            <button id="btn-save" class="btn btn-primary" ${state.saving ? "disabled" : ""}>
              ${escapeHtml(state.saving ? m.btnSaving : state.editingId ? m.btnUpdate : m.btnCreate)}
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
  const m = t();

  document.getElementById("btn-lang-tr")?.addEventListener("click", () => setLang("tr"));
  document.getElementById("btn-lang-en")?.addEventListener("click", () => setLang("en"));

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
      showToast(t().refreshedBrowsersToast(state.browsers.length));
    } catch (err) {
      showToast(t().refreshErrorToast(String(err)), true);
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
      showToast(m.toastOpenLinkFailed(String(err)), true);
    }
  });

  document.getElementById("btn-github-issues")?.addEventListener("click", async () => {
    try {
      await openExternalUrl(GITHUB_ISSUES_URL);
    } catch (err) {
      showToast(m.toastOpenLinkFailed(String(err)), true);
    }
  });
}

async function bootstrap() {
  document.documentElement.lang = state.lang;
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
    showToast(t().toastBootFailed(String(err)), true);
  } finally {
    state.loading = false;
    render();
  }
}

void bootstrap();
