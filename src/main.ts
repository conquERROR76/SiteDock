import "./styles.css";
import {
  addCustomBrowser,
  checkForUpdates,
  clearProfile,
  deleteApp,
  exportData,
  fetchSiteMeta,
  getAppVersion,
  getPendingSharedUrl,
  getPlatformInfo,
  getProfileStats,
  importData,
  importFromUrl,
  isPlayStoreBuild,
  launchApp,
  launchWorkspace,
  listApps,
  listBrowserProfiles,
  listBrowsers,
  listCustomBrowsers,
  openExternalUrl,
  pickBrowserExe,
  pinAndroidShortcut,
  removeCustomBrowser,
  reorderApps,
  saveApp,
  saveExportFile,
  startLanSync,
  toggleFavorite,
} from "./api";
import { POPULAR_CATALOG, type CatalogItem } from "./catalog";
import { detectDeviceLang, getMessages, loadSavedLang, localizeError, saveLang, type Lang } from "./i18n";
import type {
  BrowserEngine,
  BrowserInfo,
  BrowserProfile,
  CustomBrowser,
  IconCandidatePreview,
  LanSyncInfo,
  PlatformInfo,
  ProfileStats,
  UpdateInfo,
  WebApp,
} from "./types";

const BUY_ME_A_COFFEE_URL = "https://buymeacoffee.com/bykyo";
const PRIVACY_POLICY_URL = "https://github.com/conquERROR76/SiteDock/blob/main/PRIVACY_POLICY.md";
const GITHUB_ISSUES_URL = "https://github.com/conquERROR76/SiteDock/issues";

type ActiveModal = "none" | "edit" | "catalog" | "sync" | "customBrowsers" | "delete";

interface UIState {
  version: string;
  lang: Lang;
  playStore: boolean;
  platform: PlatformInfo | null;
  browsers: BrowserInfo[];
  customBrowsers: CustomBrowser[];
  apps: WebApp[];
  profileStats: Record<string, ProfileStats>;
  search: string;
  selectedCategory: string; // "__all__", "__favorites__", or category name
  loading: boolean;
  updateInfo: UpdateInfo | null;
  updateDismissed: boolean;

  activeModal: ActiveModal;

  // Create/Edit form state
  editingId: string | null;
  formUrl: string;
  formName: string;
  formCategory: string;
  formFavorite: boolean;
  formBrowserId: string;
  formBrowserProfiles: BrowserProfile[];
  formBrowserProfile: string;
  formIconDataUrl: string | null;
  formIconCandidates: IconCandidatePreview[];
  formIconBgColor: string;
  formIconRounded: boolean;
  formIconInfo: string;
  formIsolated: boolean;
  formDesktopShortcut: boolean;
  formStartMenuShortcut: boolean;
  formAdvancedOpen: boolean;
  formIncognito: boolean;
  formStartMaximized: boolean;
  formFirefoxMinimalUi: boolean;
  formExtraArgs: string;
  fetchingMeta: boolean;
  saving: boolean;

  // Delete modal
  deletingApp: WebApp | null;
  deleteAlsoProfile: boolean;

  // Sync / QR modal
  lanSync: LanSyncInfo | null;
  lanSyncLoading: boolean;
  importUrlInput: string;
  importing: boolean;

  // Custom browser form
  cbName: string;
  cbExe: string;
  cbEngine: BrowserEngine;

  // Drag state
  draggingCardId: string | null;
  dragOverCardId: string | null;
  draggingUrlOverlay: boolean;

  toast: { text: string; isError: boolean } | null;
}

const initialLang = loadSavedLang();

const state: UIState = {
  version: "0.2.2",
  lang: initialLang,
  playStore: false,
  platform: null,
  browsers: [],
  customBrowsers: [],
  apps: [],
  profileStats: {},
  search: "",
  selectedCategory: "__all__",
  loading: true,
  updateInfo: null,
  updateDismissed: false,

  activeModal: "none",

  editingId: null,
  formUrl: "",
  formName: "",
  formCategory: "",
  formFavorite: false,
  formBrowserId: "",
  formBrowserProfiles: [],
  formBrowserProfile: "",
  formIconDataUrl: null,
  formIconCandidates: [],
  formIconBgColor: "",
  formIconRounded: true,
  formIconInfo: getMessages(initialLang).defaultIconHint,
  formIsolated: false,
  formDesktopShortcut: true,
  formStartMenuShortcut: true,
  formAdvancedOpen: false,
  formIncognito: false,
  formStartMaximized: false,
  formFirefoxMinimalUi: false,
  formExtraArgs: "",
  fetchingMeta: false,
  saving: false,

  deletingApp: null,
  deleteAlsoProfile: false,

  lanSync: null,
  lanSyncLoading: false,
  importUrlInput: "",
  importing: false,

  cbName: "",
  cbExe: "",
  cbEngine: "chromium",

  draggingCardId: null,
  dragOverCardId: null,
  draggingUrlOverlay: false,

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
  state.toast = { text: isError ? localizeError(text, state.lang) : text, isError };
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

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

async function refreshProfileStats() {
  if (state.platform?.isMobile) return;
  const isolated = state.apps.filter((a) => a.isolatedProfile);
  const results = await Promise.all(
    isolated.map(async (a) => {
      try {
        const stats = await getProfileStats(a.id);
        return [a.id, stats] as const;
      } catch {
        return null;
      }
    })
  );
  const next: Record<string, ProfileStats> = {};
  for (const r of results) {
    if (r) next[r[0]] = r[1];
  }
  state.profileStats = next;
}

async function loadProfilesForSelectedBrowser() {
  if (state.platform?.isMobile) {
    state.formBrowserProfiles = [];
    return;
  }
  const browser = state.browsers.find((b) => b.id === state.formBrowserId);
  if (!browser) {
    state.formBrowserProfiles = [];
    return;
  }
  try {
    state.formBrowserProfiles = await listBrowserProfiles(browser.executable, browser.engine);
  } catch {
    state.formBrowserProfiles = [];
  }
}

async function openCreateModal(prefill?: { url?: string; name?: string; category?: string; autoFetch?: boolean }) {
  const m = t();
  state.activeModal = "edit";
  state.editingId = null;
  state.formUrl = prefill?.url ?? "";
  state.formName = prefill?.name ?? "";
  state.formCategory = prefill?.category ?? "";
  state.formFavorite = false;
  state.formBrowserId = state.browsers[0]?.id ?? "";
  state.formBrowserProfile = "";
  state.formIconDataUrl = null;
  state.formIconCandidates = [];
  state.formIconBgColor = "";
  state.formIconRounded = true;
  state.formIconInfo = m.defaultIconHint;
  state.formIsolated = false;
  state.formDesktopShortcut = state.platform?.supportsDesktopShortcuts ?? false;
  state.formStartMenuShortcut = state.platform?.supportsStartMenuShortcuts ?? false;
  state.formAdvancedOpen = false;
  state.formIncognito = false;
  state.formStartMaximized = false;
  state.formFirefoxMinimalUi = false;
  state.formExtraArgs = "";
  await loadProfilesForSelectedBrowser();
  render();
  if (prefill?.autoFetch && state.formUrl) {
    void handleFetchMeta();
  }
}

async function openEditModal(app: WebApp) {
  const m = t();
  state.activeModal = "edit";
  state.editingId = app.id;
  state.formUrl = app.url;
  state.formName = app.name;
  state.formCategory = app.category || "";
  state.formFavorite = app.favorite;
  state.formBrowserId = app.browserId || state.browsers[0]?.id || "";
  state.formBrowserProfile = app.browserProfile || "";
  state.formIconDataUrl = app.iconDataUrl;
  state.formIconCandidates = [];
  state.formIconBgColor = app.iconBgColor || "";
  state.formIconRounded = app.iconRounded ?? true;
  state.formIconInfo = app.iconDataUrl ? m.existingIconHint : m.noExistingIconHint;
  state.formIsolated = app.isolatedProfile;
  state.formDesktopShortcut = app.createDesktopShortcut;
  state.formStartMenuShortcut = app.createStartMenuShortcut;
  state.formAdvancedOpen = Boolean(
    app.incognito || app.startMaximized || app.firefoxMinimalUi || app.extraArgs
  );
  state.formIncognito = app.incognito;
  state.formStartMaximized = app.startMaximized;
  state.formFirefoxMinimalUi = app.firefoxMinimalUi;
  state.formExtraArgs = app.extraArgs || "";
  await loadProfilesForSelectedBrowser();
  render();
}

function closeModal() {
  state.activeModal = "none";
  state.deletingApp = null;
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
    state.formIconCandidates = meta.iconCandidates ?? [];
    if (meta.iconDataUrl) {
      state.formIconDataUrl = meta.iconDataUrl;
      const dims =
        meta.iconWidth && meta.iconHeight ? `${meta.iconWidth}×${meta.iconHeight}px` : "PNG";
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
      category: state.formCategory.trim(),
      favorite: state.formFavorite,
      browserProfile: state.formIsolated ? null : state.formBrowserProfile || null,
      extraArgs: state.formExtraArgs.trim() || null,
      incognito: state.formIncognito,
      startMaximized: state.formStartMaximized,
      firefoxMinimalUi: state.formIsolated && state.formFirefoxMinimalUi,
      iconBgColor: state.formIconBgColor || null,
      iconRounded: state.formIconRounded,
    });
    state.apps = await listApps();
    await refreshProfileStats();
    state.activeModal = "none";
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

async function handleLaunchWorkspace() {
  const m = t();
  try {
    const count = await launchWorkspace(state.selectedCategory);
    showToast(m.toastWorkspaceLaunched(count));
  } catch (err) {
    showToast(m.toastWorkspaceFailed(String(err)), true);
  }
}

async function handleToggleFavorite(app: WebApp) {
  try {
    await toggleFavorite(app.id);
    state.apps = await listApps();
    render();
  } catch (err) {
    showToast(String(err), true);
  }
}

async function handleClearProfile(app: WebApp) {
  const m = t();
  try {
    const cleared = await clearProfile(app.id);
    await refreshProfileStats();
    showToast(cleared ? m.toastProfileCleared(app.name) : m.toastProfileClearEmpty);
  } catch (err) {
    showToast(String(err), true);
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

function openDeleteModal(app: WebApp) {
  state.deletingApp = app;
  state.deleteAlsoProfile = false;
  state.activeModal = "delete";
  render();
}

async function handleConfirmDelete() {
  const app = state.deletingApp;
  if (!app) return;
  const m = t();
  try {
    await deleteApp(app.id, state.deleteAlsoProfile);
    state.apps = await listApps();
    await refreshProfileStats();
    state.activeModal = "none";
    state.deletingApp = null;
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

async function handleExportJson() {
  const m = t();
  try {
    const json = await exportData();
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map((n) => String(n).padStart(2, "0"))
      .join("-");
    const fileName = `sitedock-backup-${day}.json`;
    if (state.platform?.isMobile) {
      if (await saveExportFile(fileName, json)) showToast(m.toastExported);
      return;
    }
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(m.toastExported);
  } catch (err) {
    showToast(String(err), true);
  }
}

function handleImportJsonFile(file: File) {
  const m = t();
  const reader = new FileReader();
  reader.onload = async () => {
    if (typeof reader.result !== "string") return;
    state.importing = true;
    render();
    try {
      const res = await importData(reader.result);
      state.apps = await listApps();
      state.browsers = await listBrowsers();
      await refreshProfileStats();
      showToast(m.toastImported(res.importedApps, res.updatedApps));
    } catch (err) {
      showToast(String(err), true);
    } finally {
      state.importing = false;
      render();
    }
  };
  reader.readAsText(file);
}

async function handleStartLanSync() {
  state.lanSyncLoading = true;
  render();
  try {
    state.lanSync = await startLanSync();
  } catch (err) {
    showToast(String(err), true);
  } finally {
    state.lanSyncLoading = false;
    render();
  }
}

async function handleImportFromUrl() {
  const m = t();
  const url = state.importUrlInput.trim();
  if (!url) return;
  state.importing = true;
  render();
  try {
    const res = await importFromUrl(url);
    state.apps = await listApps();
    state.browsers = await listBrowsers();
    await refreshProfileStats();
    state.importUrlInput = "";
    showToast(m.toastImported(res.importedApps, res.updatedApps));
  } catch (err) {
    showToast(String(err), true);
  } finally {
    state.importing = false;
    render();
  }
}

async function handlePickCustomBrowserExe() {
  try {
    const picked = await pickBrowserExe();
    if (picked) {
      state.cbExe = picked;
      if (!state.cbName.trim()) {
        const file = picked.split(/[\\/]/).pop() ?? "";
        state.cbName = file.replace(/\.exe$/i, "");
      }
      render();
    }
  } catch (err) {
    showToast(String(err), true);
  }
}

async function handleAddCustomBrowser() {
  const m = t();
  if (!state.cbName.trim() || !state.cbExe.trim()) return;
  try {
    const added = await addCustomBrowser(state.cbName.trim(), state.cbExe.trim(), state.cbEngine);
    state.customBrowsers = await listCustomBrowsers();
    state.browsers = await listBrowsers();
    state.cbName = "";
    state.cbExe = "";
    showToast(m.toastCustomBrowserAdded(added.name));
  } catch (err) {
    showToast(String(err), true);
  }
}

async function handleRemoveCustomBrowser(id: string) {
  const m = t();
  try {
    await removeCustomBrowser(id);
    state.customBrowsers = await listCustomBrowsers();
    state.browsers = await listBrowsers();
    showToast(m.toastCustomBrowserRemoved);
  } catch (err) {
    showToast(String(err), true);
  }
}

function getCategories(): string[] {
  const set = new Set<string>();
  for (const a of state.apps) {
    const c = (a.category || "").trim();
    if (c) set.add(c);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function getFilteredApps(): WebApp[] {
  const q = state.search.trim().toLowerCase();
  return state.apps.filter((a) => {
    if (state.selectedCategory === "__favorites__" && !a.favorite) return false;
    if (
      state.selectedCategory !== "__all__" &&
      state.selectedCategory !== "__favorites__" &&
      (a.category || "").trim().toLowerCase() !== state.selectedCategory.toLowerCase()
    ) {
      return false;
    }
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.url.toLowerCase().includes(q) ||
      a.browserName.toLowerCase().includes(q) ||
      (a.category || "").toLowerCase().includes(q)
    );
  });
}

function renderModal(): string {
  const m = t();
  if (state.activeModal === "none") return "";

  if (state.activeModal === "catalog") {
    return `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal modal-wide" role="dialog" aria-modal="true">
          <div class="modal-header">
            <div>
              <h2>${escapeHtml(m.catalogModalTitle)}</h2>
              <div class="hint">${escapeHtml(m.catalogModalSub)}</div>
            </div>
            <button id="btn-close-modal" class="btn btn-ghost btn-sm">✕</button>
          </div>
          <div class="catalog-grid">
            ${POPULAR_CATALOG.map((item, idx) => {
              const cat = state.lang === "en" ? item.categoryEn : item.categoryTr;
              const tag = state.lang === "en" ? item.taglineEn : item.taglineTr;
              return `
                <div class="catalog-card">
                  <div class="catalog-head">
                    <div class="catalog-avatar" style="background:${item.badgeColor};">${escapeHtml(item.initials)}</div>
                    <div>
                      <div class="catalog-name">${escapeHtml(item.name)}</div>
                      <div class="catalog-cat">${escapeHtml(cat)}</div>
                    </div>
                  </div>
                  <div class="catalog-tag">${escapeHtml(tag)}</div>
                  <button class="btn btn-ghost btn-sm" data-catalog-idx="${idx}">${escapeHtml(m.catalogAddBtn)}</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }

  if (state.activeModal === "sync") {
    return `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2>${escapeHtml(m.syncModalTitle)}</h2>
            <button id="btn-close-modal" class="btn btn-ghost btn-sm">✕</button>
          </div>

          <div class="sync-section">
            <h3>${escapeHtml(m.syncExportTitle)}</h3>
            <p class="hint">${escapeHtml(m.syncExportDesc)}</p>
            <div class="input-row" style="flex-wrap:wrap;">
              <button id="btn-export-json" class="btn btn-primary btn-sm">${escapeHtml(m.syncExportBtn)}</button>
              <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
                ${escapeHtml(m.syncImportFileBtn)}
                <input id="f-import-json" type="file" accept="application/json,.json" style="display:none;" />
              </label>
            </div>
          </div>

          ${
            !state.platform?.isMobile
              ? `
            <div class="sync-section">
              <h3>${escapeHtml(m.syncLanTitle)}</h3>
              <p class="hint">${escapeHtml(m.syncLanDesc)}</p>
              <div>
                <button id="btn-start-lan-sync" class="btn btn-ghost btn-sm" ${state.lanSyncLoading ? "disabled" : ""}>
                  ${escapeHtml(m.syncLanStartBtn)}
                </button>
              </div>
              ${
                state.lanSync
                  ? `
                <div class="qr-box">
                  <div class="qr-svg-wrap">${state.lanSync.qrSvg}</div>
                  <div class="qr-url">${escapeHtml(state.lanSync.url)}</div>
                  <div class="hint">${escapeHtml(m.syncLanExpires)}</div>
                  <button id="btn-copy-lan-url" class="btn btn-ghost btn-xs">${escapeHtml(m.syncLanCopyBtn)}</button>
                </div>
              `
                  : ""
              }
            </div>
          `
              : ""
          }

          <div class="sync-section">
            <h3>${escapeHtml(m.syncImportUrlTitle)}</h3>
            <div class="input-row">
              <input
                id="f-import-url"
                class="input"
                type="url"
                placeholder="${escapeHtml(m.syncImportUrlPlaceholder)}"
                value="${escapeHtml(state.importUrlInput)}"
              />
              <button id="btn-import-url" class="btn btn-primary btn-sm" ${state.importing ? "disabled" : ""}>
                ${escapeHtml(m.syncImportUrlBtn)}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  if (state.activeModal === "customBrowsers") {
    return `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2>${escapeHtml(m.customBrowsersTitle)}</h2>
            <button id="btn-close-modal" class="btn btn-ghost btn-sm">✕</button>
          </div>

          <div class="field">
            <label for="cb-name">${escapeHtml(m.customBrowserNameLabel)}</label>
            <input id="cb-name" class="input" type="text" placeholder="${escapeHtml(m.customBrowserNamePlaceholder)}" value="${escapeHtml(state.cbName)}" />
          </div>

          <div class="field">
            <label for="cb-exe">${escapeHtml(m.customBrowserExeLabel)}</label>
            <div class="input-row">
              <input id="cb-exe" class="input" type="text" placeholder="${escapeHtml(m.customBrowserExePlaceholder)}" value="${escapeHtml(state.cbExe)}" />
              <button id="btn-pick-exe" class="btn btn-ghost btn-sm">${escapeHtml(m.customBrowserBrowseBtn)}</button>
            </div>
          </div>

          <div class="field">
            <label for="cb-engine">${escapeHtml(m.customBrowserEngineLabel)}</label>
            <select id="cb-engine" class="select">
              <option value="chromium" ${state.cbEngine === "chromium" ? "selected" : ""}>Chromium (--app)</option>
              <option value="firefox" ${state.cbEngine === "firefox" ? "selected" : ""}>Firefox / Gecko</option>
              <option value="other" ${state.cbEngine === "other" ? "selected" : ""}>Other</option>
            </select>
          </div>

          <div>
            <button id="btn-add-cb" class="btn btn-primary btn-sm">${escapeHtml(m.customBrowserAddBtn)}</button>
          </div>

          <div class="field" style="gap:8px;margin-top:4px;">
            ${
              state.customBrowsers.length === 0
                ? `<div class="hint">${escapeHtml(m.customBrowserEmpty)}</div>`
                : state.customBrowsers
                    .map(
                      (cb) => `
                  <div class="custom-browser-item">
                    <div class="custom-browser-meta">
                      <div><strong>${escapeHtml(cb.name)}</strong> <span class="badge">${escapeHtml(cb.engine)}</span></div>
                      <div class="custom-browser-path">${escapeHtml(cb.executable)}</div>
                    </div>
                    <button class="btn btn-danger btn-xs" data-remove-cb="${escapeHtml(cb.id)}">${escapeHtml(m.btnDelete)}</button>
                  </div>
                `
                    )
                    .join("")
            }
          </div>
        </div>
      </div>
    `;
  }

  if (state.activeModal === "delete" && state.deletingApp) {
    const app = state.deletingApp;
    return `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2>${escapeHtml(m.deleteModalTitle)}</h2>
            <button id="btn-close-modal" class="btn btn-ghost btn-sm">✕</button>
          </div>
          <p>${escapeHtml(m.deleteModalBody(app.name))}</p>
          ${
            app.isolatedProfile && !state.platform?.isMobile
              ? `
            <div class="checks">
              <label class="check-row">
                <input id="f-delete-profile" type="checkbox" ${state.deleteAlsoProfile ? "checked" : ""} />
                <span>${escapeHtml(m.deleteAlsoProfileLabel)}</span>
              </label>
            </div>
          `
              : ""
          }
          <div class="modal-footer">
            <button id="btn-cancel" class="btn btn-ghost">${escapeHtml(m.btnCancel)}</button>
            <button id="btn-confirm-delete" class="btn btn-danger">${escapeHtml(m.btnConfirmDelete)}</button>
          </div>
        </div>
      </div>
    `;
  }

  // Edit / Create Modal
  const selectedBrowser = state.browsers.find((b) => b.id === state.formBrowserId);
  const isFirefox = selectedBrowser?.engine === "firefox";
  const previewBgStyle = state.formIconBgColor
    ? `background:${escapeHtml(state.formIconBgColor)};padding:6px;`
    : "";
  const previewRadiusStyle = state.formIconRounded ? "border-radius:14px;" : "border-radius:4px;";
  const existingCategories = getCategories();

  return `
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

        <div class="field-row-2">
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
            <label for="f-category">${escapeHtml(m.fieldCategoryLabel)}</label>
            <input
              id="f-category"
              class="input"
              type="text"
              list="category-suggestions"
              placeholder="${escapeHtml(m.fieldCategoryPlaceholder)}"
              value="${escapeHtml(state.formCategory)}"
            />
            <datalist id="category-suggestions">
              ${existingCategories.map((c) => `<option value="${escapeHtml(c)}"></option>`).join("")}
              <option value="${state.lang === "en" ? "Work" : "İş"}"></option>
              <option value="${state.lang === "en" ? "AI" : "Yapay Zeka"}"></option>
              <option value="${state.lang === "en" ? "Media" : "Medya"}"></option>
              <option value="${state.lang === "en" ? "Social" : "Sosyal"}"></option>
              <option value="${state.lang === "en" ? "Dev" : "Geliştirme"}"></option>
            </datalist>
          </div>
        </div>

        <div class="field-row-2">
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
                          }>${escapeHtml(b.name)}${b.isCustom ? " ★" : ""}</option>`
                      )
                      .join("")
              }
            </select>
          </div>

          ${
            !state.platform?.isMobile && !state.formIsolated && state.formBrowserProfiles.length > 0
              ? `
            <div class="field">
              <label for="f-browser-profile">${escapeHtml(m.fieldBrowserProfileLabel)}</label>
              <select id="f-browser-profile" class="select">
                <option value="">${escapeHtml(m.browserProfileDefault)}</option>
                ${state.formBrowserProfiles
                  .map(
                    (p) =>
                      `<option value="${escapeHtml(p.directory)}" ${
                        p.directory === state.formBrowserProfile ? "selected" : ""
                      }>${escapeHtml(p.name)} (${escapeHtml(p.directory)})</option>`
                  )
                  .join("")}
              </select>
            </div>
          `
              : `<div></div>`
          }
        </div>

        <div class="field">
          <label>${escapeHtml(m.fieldIconLabel)}</label>
          <div class="icon-preview-row">
            <div class="icon-preview-box" style="${previewBgStyle}${previewRadiusStyle}">
              ${
                state.formIconDataUrl
                  ? `<img src="${escapeHtml(state.formIconDataUrl)}" alt="Icon" />`
                  : `<span style="color:#71717a;font-size:12px;">${escapeHtml(m.noIcon)}</span>`
              }
            </div>
            <div class="icon-preview-actions">
              <span class="hint">${escapeHtml(state.formIconInfo)}</span>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <label class="btn btn-ghost btn-xs" style="display:inline-flex;cursor:pointer;">
                  ${escapeHtml(m.btnSelectCustomIcon)}
                  <input id="f-icon-file" type="file" accept="image/*" style="display:none;" />
                </label>
              </div>
              <div class="icon-style-bar">
                <span>${escapeHtml(m.iconStyleLabel)}</span>
                <button type="button" class="color-swatch color-swatch-transparent ${state.formIconBgColor === "" ? "active" : ""}" data-bg-color="" title="${escapeHtml(m.iconBgTransparent)}">∅</button>
                <button type="button" class="color-swatch ${state.formIconBgColor === "#0D0D0F" ? "active" : ""}" style="background:#0D0D0F;" data-bg-color="#0D0D0F"></button>
                <button type="button" class="color-swatch ${state.formIconBgColor === "#FFFFFF" ? "active" : ""}" style="background:#FFFFFF;" data-bg-color="#FFFFFF"></button>
                <button type="button" class="color-swatch ${state.formIconBgColor === "#FFDD00" ? "active" : ""}" style="background:#FFDD00;" data-bg-color="#FFDD00"></button>
                <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
                  <input id="f-icon-rounded" type="checkbox" ${state.formIconRounded ? "checked" : ""} style="accent-color:var(--accent);" />
                  <span>${escapeHtml(m.iconRoundedLabel)}</span>
                </label>
              </div>
            </div>
          </div>

          ${
            state.formIconCandidates.length > 1
              ? `
            <div class="icon-candidates-wrap">
              <span class="hint">${escapeHtml(m.iconCandidatesLabel)}</span>
              <div class="icon-candidates-strip">
                ${state.formIconCandidates
                  .map(
                    (c, idx) => `
                  <button
                    type="button"
                    class="icon-cand-btn ${state.formIconDataUrl === c.dataUrl ? "selected" : ""}"
                    data-cand-idx="${idx}"
                    title="${c.width}×${c.height}px"
                  >
                    <img src="${escapeHtml(c.dataUrl)}" alt="Candidate ${idx + 1}" />
                    <span class="icon-cand-dim">${c.width}</span>
                  </button>
                `
                  )
                  .join("")}
              </div>
            </div>
          `
              : ""
          }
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

          <div class="advanced-box">
            <button type="button" id="btn-toggle-advanced" class="advanced-toggle">
              <span>${escapeHtml(m.advancedToggle)}</span>
              <span>${state.formAdvancedOpen ? "▾" : "▸"}</span>
            </button>
            ${
              state.formAdvancedOpen
                ? `
              <div class="advanced-body">
                <label class="check-row">
                  <input id="f-incognito" type="checkbox" ${state.formIncognito ? "checked" : ""} />
                  <span>${escapeHtml(m.checkIncognito)}</span>
                </label>
                <label class="check-row">
                  <input id="f-maximized" type="checkbox" ${state.formStartMaximized ? "checked" : ""} />
                  <span>${escapeHtml(m.checkStartMaximized)}</span>
                </label>
                ${
                  isFirefox
                    ? `
                  <label class="check-row">
                    <input id="f-ff-minimal" type="checkbox" ${state.formFirefoxMinimalUi ? "checked" : ""} ${!state.formIsolated ? "disabled" : ""} />
                    <span>${escapeHtml(m.checkFirefoxMinimalUi)}</span>
                  </label>
                `
                    : ""
                }
                <div class="field">
                  <label for="f-extra-args">${escapeHtml(m.fieldExtraArgsLabel)}</label>
                  <input
                    id="f-extra-args"
                    class="input"
                    type="text"
                    placeholder="${escapeHtml(m.fieldExtraArgsPlaceholder)}"
                    value="${escapeHtml(state.formExtraArgs)}"
                  />
                </div>
              </div>
            `
                : ""
            }
          </div>
        `
            : `<div class="hint">${m.androidPinHint}</div>`
        }

        <div class="modal-footer">
          <button id="btn-cancel" class="btn btn-ghost">${escapeHtml(m.btnCancel)}</button>
          <button id="btn-save" class="btn btn-primary" ${state.saving ? "disabled" : ""}>
            ${escapeHtml(state.saving ? m.btnSaving : state.editingId ? m.btnUpdate : m.btnCreate)}
          </button>
        </div>
      </div>
    </div>
  `;
}

function render() {
  const root = document.getElementById("app");
  if (!root) return;

  const m = t();
  const filtered = getFilteredApps();
  const categories = getCategories();
  const favCount = state.apps.filter((a) => a.favorite).length;

  const platformLabel = state.platform
    ? state.platform.isMobile
      ? "Android"
      : state.platform.os.toUpperCase()
    : "...";

  const canLaunchWorkspace =
    !state.platform?.isMobile &&
    state.selectedCategory !== "__all__" &&
    filtered.length > 0;

  root.innerHTML = `
    <div class="shell">
      ${
        state.updateInfo?.hasUpdate && !state.updateDismissed
          ? `
        <div class="update-banner">
          <div class="update-banner-left">
            <span class="pill">v${escapeHtml(state.updateInfo.latestVersion)}</span>
            <span>${escapeHtml(m.updateAvailable(state.updateInfo.latestVersion))}</span>
          </div>
          <div style="display:flex;gap:8px;">
            <button id="btn-update-download" class="btn btn-primary btn-xs">${escapeHtml(m.updateDownloadBtn)}</button>
            <button id="btn-update-dismiss" class="btn btn-ghost btn-xs">✕</button>
          </div>
        </div>
      `
          : ""
      }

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
            placeholder="${escapeHtml(state.platform?.isMobile ? m.searchPlaceholder.replace(" (Ctrl+K)", "") : m.searchPlaceholder)}"
            value="${escapeHtml(state.search)}"
          />
          <button id="btn-catalog" class="btn btn-ghost btn-sm">${escapeHtml(m.catalogBtn)}</button>
          <button id="btn-sync" class="btn btn-ghost btn-sm">${escapeHtml(state.platform?.isMobile ? m.syncBtn.replace(" / QR", "") : m.syncBtn)}</button>
          <button id="btn-new" class="btn btn-primary btn-sm">${escapeHtml(m.newWebApp)}</button>
        </div>
      </header>

      <div class="status-bar">
        <div class="status-left">
          <span class="pill">${escapeHtml(platformLabel)}</span>
          <span>${escapeHtml(m.browsersAndApps(state.browsers.length, state.apps.length))}</span>
        </div>
        <div class="status-right">
          ${
            !state.platform?.isMobile
              ? `<button id="btn-custom-browsers" class="btn btn-ghost btn-xs">${escapeHtml(m.customBrowsersBtn)}</button>`
              : ""
          }
          <button id="btn-refresh" class="btn btn-ghost btn-xs">${escapeHtml(m.refreshBrowsers)}</button>
        </div>
      </div>

      ${
        state.apps.length > 0
          ? `
        <div class="category-bar">
          <div class="category-tabs">
            <button class="cat-chip ${state.selectedCategory === "__all__" ? "active" : ""}" data-cat="__all__">
              ${escapeHtml(m.catAll)} <span class="cat-count">${state.apps.length}</span>
            </button>
            <button class="cat-chip ${state.selectedCategory === "__favorites__" ? "active" : ""}" data-cat="__favorites__">
              ★ ${escapeHtml(m.catFavorites)} <span class="cat-count">${favCount}</span>
            </button>
            ${categories
              .map((cat) => {
                const count = state.apps.filter(
                  (a) => (a.category || "").trim().toLowerCase() === cat.toLowerCase()
                ).length;
                return `
                  <button class="cat-chip ${state.selectedCategory === cat ? "active" : ""}" data-cat="${escapeHtml(cat)}">
                    ${escapeHtml(cat)} <span class="cat-count">${count}</span>
                  </button>
                `;
              })
              .join("")}
          </div>
          ${
            canLaunchWorkspace
              ? `<button id="btn-launch-workspace" class="btn btn-primary btn-xs">${escapeHtml(m.launchWorkspace(filtered.length))}</button>`
              : ""
          }
        </div>
      `
          : ""
      }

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
                    ? `
                      <div class="empty-actions">
                        <button id="btn-empty-new" class="btn btn-primary">${escapeHtml(m.createFirstWebApp)}</button>
                        <button id="btn-empty-catalog" class="btn btn-ghost">${escapeHtml(m.catalogBtn)}</button>
                      </div>
                    `
                    : ""
                }
              </div>
            `
            : `
              <section class="grid">
                ${filtered
                  .map((app) => {
                    const pStats = state.profileStats[app.id];
                    const dragClass =
                      state.draggingCardId === app.id
                        ? "dragging"
                        : state.dragOverCardId === app.id
                          ? "drag-over"
                          : "";
                    return `
                  <article class="card ${dragClass}" data-id="${escapeHtml(app.id)}" draggable="${state.platform?.isMobile ? "false" : "true"}">
                    <div class="card-head">
                      <div class="app-icon">
                        ${
                          app.iconDataUrl
                            ? `<img src="${escapeHtml(app.iconDataUrl)}" alt="${escapeHtml(app.name)}" />`
                            : escapeHtml(app.name.slice(0, 2).toUpperCase())
                        }
                      </div>
                      <div class="card-meta">
                        <div class="card-title-row">
                          <div class="card-title">${escapeHtml(app.name)}</div>
                        </div>
                        <div class="card-url">${escapeHtml(app.url)}</div>
                      </div>
                      <button
                        class="fav-btn ${app.favorite ? "active" : ""}"
                        data-action="fav"
                        data-id="${escapeHtml(app.id)}"
                        title="${escapeHtml(m.catFavorites)}"
                      >
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="${app.favorite ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                        </svg>
                      </button>
                    </div>

                    <div class="card-badges">
                      <span class="badge badge-browser">${escapeHtml(app.browserName)}</span>
                      ${app.category ? `<span class="badge badge-category">${escapeHtml(app.category)}</span>` : ""}
                      ${app.isolatedProfile ? `<span class="badge">${escapeHtml(m.badgeIsolated)}</span>` : ""}
                      ${!app.isolatedProfile && app.browserProfile ? `<span class="badge">${escapeHtml(m.badgeProfile(app.browserProfile))}</span>` : ""}
                      ${app.incognito ? `<span class="badge">${escapeHtml(m.badgeIncognito)}</span>` : ""}
                      ${app.firefoxMinimalUi ? `<span class="badge">${escapeHtml(m.badgeMinimalUi)}</span>` : ""}
                      ${app.desktopShortcutPath ? `<span class="badge">${escapeHtml(m.badgeDesktop)}</span>` : ""}
                      ${app.startMenuShortcutPath ? `<span class="badge">${escapeHtml(m.badgeStartMenu)}</span>` : ""}
                    </div>

                    ${
                      app.isolatedProfile && !state.platform?.isMobile && pStats?.exists
                        ? `
                      <div class="card-profile-row">
                        <span>${escapeHtml(m.profileSizeLabel(formatBytes(pStats.sizeBytes)))}</span>
                        <button class="btn btn-ghost btn-xs" data-action="clearProfile" data-id="${escapeHtml(app.id)}">${escapeHtml(m.btnClearProfile)}</button>
                      </div>
                    `
                        : ""
                    }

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
                `;
                  })
                  .join("")}
              </section>
            `
      }

      <footer class="app-footer">
        <div class="footer-left">
          <span class="footer-version">SiteDock v${escapeHtml(state.version)} · <span class="bykyo-tag">bykyo<span class="dot">.</span></span></span>
          ${state.platform?.isMobile ? "" : `<span class="footer-shortcuts">${escapeHtml(m.shortcutHint)}</span>`}
        </div>
        <div class="footer-links">
          <button id="btn-github-issues" class="btn btn-footer-gh btn-sm" type="button">
            <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
            <span>${escapeHtml(m.footerFeedback)}</span>
          </button>
          ${
            state.playStore
              ? `<button id="btn-privacy" class="btn btn-footer-gh btn-sm" type="button"><span>${escapeHtml(m.footerPrivacy)}</span></button>`
              : `<button id="btn-buy-coffee" class="btn btn-coffee btn-sm" type="button">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>
            <span>${escapeHtml(m.footerCoffee)}</span>
          </button>`
          }
        </div>
      </footer>
    </div>

    ${renderModal()}

    ${
      state.draggingUrlOverlay
        ? `<div class="drop-overlay"><div class="drop-overlay-box">${escapeHtml(m.dropUrlOverlay)}</div></div>`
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

  document.getElementById("btn-update-download")?.addEventListener("click", () => {
    if (state.updateInfo?.releaseUrl) {
      void openExternalUrl(state.updateInfo.releaseUrl);
    }
  });
  document.getElementById("btn-update-dismiss")?.addEventListener("click", () => {
    state.updateDismissed = true;
    render();
  });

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

  document.getElementById("btn-new")?.addEventListener("click", () => void openCreateModal());
  document.getElementById("btn-empty-new")?.addEventListener("click", () => void openCreateModal());
  document.getElementById("btn-catalog")?.addEventListener("click", () => {
    state.activeModal = "catalog";
    render();
  });
  document.getElementById("btn-empty-catalog")?.addEventListener("click", () => {
    state.activeModal = "catalog";
    render();
  });
  document.getElementById("btn-sync")?.addEventListener("click", () => {
    state.activeModal = "sync";
    render();
  });
  document.getElementById("btn-custom-browsers")?.addEventListener("click", async () => {
    try {
      state.customBrowsers = await listCustomBrowsers();
    } catch {
      state.customBrowsers = [];
    }
    state.activeModal = "customBrowsers";
    render();
  });

  document.getElementById("btn-refresh")?.addEventListener("click", async () => {
    try {
      state.browsers = await listBrowsers();
      await refreshProfileStats();
      showToast(t().refreshedBrowsersToast(state.browsers.length));
    } catch (err) {
      showToast(t().refreshErrorToast(String(err)), true);
    }
  });

  document.getElementById("btn-launch-workspace")?.addEventListener("click", () => {
    void handleLaunchWorkspace();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedCategory = btn.dataset.cat || "__all__";
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      const app = state.apps.find((a) => a.id === id);
      if (!app) return;
      if (action === "launch") void handleLaunch(app);
      if (action === "fav") void handleToggleFavorite(app);
      if (action === "clearProfile") void handleClearProfile(app);
      if (action === "pin") void handlePinAndroid(app);
      if (action === "edit") void openEditModal(app);
      if (action === "delete") openDeleteModal(app);
    });
  });

  // Card drag-and-drop reordering
  document.querySelectorAll<HTMLElement>(".card[data-id]").forEach((card) => {
    const id = card.dataset.id!;
    card.addEventListener("dragstart", (e) => {
      state.draggingCardId = id;
      e.dataTransfer?.setData("text/x-sitedock-card", id);
      card.classList.add("dragging");
    });
    card.addEventListener("dragend", () => {
      state.draggingCardId = null;
      state.dragOverCardId = null;
      render();
    });
    card.addEventListener("dragover", (e) => {
      if (!state.draggingCardId || state.draggingCardId === id) return;
      e.preventDefault();
      if (state.dragOverCardId !== id) {
        state.dragOverCardId = id;
        document.querySelectorAll(".card.drag-over").forEach((el) => el.classList.remove("drag-over"));
        card.classList.add("drag-over");
      }
    });
    card.addEventListener("drop", async (e) => {
      if (!state.draggingCardId || state.draggingCardId === id) return;
      e.preventDefault();
      const fromId = state.draggingCardId;
      const ids = state.apps.map((a) => a.id);
      const fromIdx = ids.indexOf(fromId);
      const toIdx = ids.indexOf(id);
      if (fromIdx !== -1 && toIdx !== -1) {
        ids.splice(fromIdx, 1);
        ids.splice(toIdx, 0, fromId);
        state.draggingCardId = null;
        state.dragOverCardId = null;
        try {
          state.apps = await reorderApps(ids);
        } catch (err) {
          showToast(String(err), true);
        }
        render();
      }
    });
  });

  // Modal common close
  document.getElementById("btn-close-modal")?.addEventListener("click", closeModal);
  document.getElementById("btn-cancel")?.addEventListener("click", closeModal);
  document.getElementById("modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  // Catalog items
  document.querySelectorAll<HTMLButtonElement>("[data-catalog-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.catalogIdx);
      const item: CatalogItem | undefined = POPULAR_CATALOG[idx];
      if (!item) return;
      const cat = state.lang === "en" ? item.categoryEn : item.categoryTr;
      void openCreateModal({ url: item.url, name: item.name, category: cat, autoFetch: true });
    });
  });

  // Sync modal events
  document.getElementById("btn-export-json")?.addEventListener("click", () => void handleExportJson());
  (document.getElementById("f-import-json") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) handleImportJsonFile(file);
  });
  document.getElementById("btn-start-lan-sync")?.addEventListener("click", () => void handleStartLanSync());
  document.getElementById("btn-copy-lan-url")?.addEventListener("click", async () => {
    if (!state.lanSync?.url) return;
    try {
      await navigator.clipboard.writeText(state.lanSync.url);
      showToast(m.toastLanCopied);
    } catch {
      showToast(state.lanSync.url);
    }
  });
  (document.getElementById("f-import-url") as HTMLInputElement | null)?.addEventListener("input", (e) => {
    state.importUrlInput = (e.target as HTMLInputElement).value;
  });
  document.getElementById("btn-import-url")?.addEventListener("click", () => void handleImportFromUrl());

  // Custom browsers modal events
  (document.getElementById("cb-name") as HTMLInputElement | null)?.addEventListener("input", (e) => {
    state.cbName = (e.target as HTMLInputElement).value;
  });
  (document.getElementById("cb-exe") as HTMLInputElement | null)?.addEventListener("input", (e) => {
    state.cbExe = (e.target as HTMLInputElement).value;
  });
  (document.getElementById("cb-engine") as HTMLSelectElement | null)?.addEventListener("change", (e) => {
    state.cbEngine = (e.target as HTMLSelectElement).value as BrowserEngine;
  });
  document.getElementById("btn-pick-exe")?.addEventListener("click", () => void handlePickCustomBrowserExe());
  document.getElementById("btn-add-cb")?.addEventListener("click", () => void handleAddCustomBrowser());
  document.querySelectorAll<HTMLButtonElement>("[data-remove-cb]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.removeCb) void handleRemoveCustomBrowser(btn.dataset.removeCb);
    });
  });

  // Delete confirm modal events
  (document.getElementById("f-delete-profile") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.deleteAlsoProfile = (e.target as HTMLInputElement).checked;
  });
  document.getElementById("btn-confirm-delete")?.addEventListener("click", () => void handleConfirmDelete());

  // Edit/Create modal events
  (document.getElementById("f-url") as HTMLInputElement | null)?.addEventListener("input", (e) => {
    state.formUrl = (e.target as HTMLInputElement).value;
  });
  (document.getElementById("f-name") as HTMLInputElement | null)?.addEventListener("input", (e) => {
    state.formName = (e.target as HTMLInputElement).value;
  });
  (document.getElementById("f-category") as HTMLInputElement | null)?.addEventListener("input", (e) => {
    state.formCategory = (e.target as HTMLInputElement).value;
  });
  (document.getElementById("f-browser") as HTMLSelectElement | null)?.addEventListener("change", async (e) => {
    state.formBrowserId = (e.target as HTMLSelectElement).value;
    state.formBrowserProfile = "";
    await loadProfilesForSelectedBrowser();
    render();
  });
  (document.getElementById("f-browser-profile") as HTMLSelectElement | null)?.addEventListener("change", (e) => {
    state.formBrowserProfile = (e.target as HTMLSelectElement).value;
  });
  (document.getElementById("f-desktop") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.formDesktopShortcut = (e.target as HTMLInputElement).checked;
  });
  (document.getElementById("f-start") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.formStartMenuShortcut = (e.target as HTMLInputElement).checked;
  });
  (document.getElementById("f-isolated") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.formIsolated = (e.target as HTMLInputElement).checked;
    render();
  });
  document.getElementById("btn-toggle-advanced")?.addEventListener("click", () => {
    state.formAdvancedOpen = !state.formAdvancedOpen;
    render();
  });
  (document.getElementById("f-incognito") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.formIncognito = (e.target as HTMLInputElement).checked;
  });
  (document.getElementById("f-maximized") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.formStartMaximized = (e.target as HTMLInputElement).checked;
  });
  (document.getElementById("f-ff-minimal") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.formFirefoxMinimalUi = (e.target as HTMLInputElement).checked;
  });
  (document.getElementById("f-extra-args") as HTMLInputElement | null)?.addEventListener("input", (e) => {
    state.formExtraArgs = (e.target as HTMLInputElement).value;
  });
  (document.getElementById("f-icon-file") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) handleCustomIconUpload(file);
  });
  (document.getElementById("f-icon-rounded") as HTMLInputElement | null)?.addEventListener("change", (e) => {
    state.formIconRounded = (e.target as HTMLInputElement).checked;
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-bg-color]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.formIconBgColor = btn.dataset.bgColor ?? "";
      render();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-cand-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.candIdx);
      const cand = state.formIconCandidates[idx];
      if (!cand) return;
      state.formIconDataUrl = cand.dataUrl;
      state.formIconInfo = m.autoFetchedIcon(`${cand.width}×${cand.height}px`);
      render();
    });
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

  document.getElementById("btn-privacy")?.addEventListener("click", async () => {
    try {
      await openExternalUrl(PRIVACY_POLICY_URL);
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

// Global keyboard shortcuts & URL drag-and-drop onto window
function setupGlobalListeners() {
  // Called by MainActivity.kt on Android back; returns true when a dialog was closed
  (window as unknown as { __sitedockBack: () => boolean }).__sitedockBack = () => {
    if (state.activeModal === "none") return false;
    closeModal();
    return true;
  };

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.activeModal !== "none") {
      closeModal();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      const input = document.getElementById("search-input") as HTMLInputElement | null;
      input?.focus();
      input?.select();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n" && state.activeModal === "none") {
      e.preventDefault();
      void openCreateModal();
    }
  });

  // External URL drop from browser
  let dragCounter = 0;
  window.addEventListener("dragenter", (e) => {
    if (state.draggingCardId) return;
    if (e.dataTransfer?.types.includes("text/uri-list") || e.dataTransfer?.types.includes("text/plain")) {
      dragCounter++;
      if (!state.draggingUrlOverlay) {
        state.draggingUrlOverlay = true;
        render();
      }
    }
  });
  window.addEventListener("dragover", (e) => {
    if (state.draggingCardId) return;
    if (state.draggingUrlOverlay) {
      e.preventDefault();
    }
  });
  window.addEventListener("dragleave", () => {
    if (state.draggingCardId) return;
    dragCounter = Math.max(0, dragCounter - 1);
    if (dragCounter === 0 && state.draggingUrlOverlay) {
      state.draggingUrlOverlay = false;
      render();
    }
  });
  window.addEventListener("drop", (e) => {
    if (state.draggingCardId) return;
    dragCounter = 0;
    if (state.draggingUrlOverlay) {
      e.preventDefault();
      state.draggingUrlOverlay = false;
      const raw =
        e.dataTransfer?.getData("text/uri-list") || e.dataTransfer?.getData("text/plain") || "";
      const match = raw.match(/https?:\/\/\S+/);
      if (match) {
        void openCreateModal({ url: match[0], autoFetch: true });
        return;
      }
      render();
    }
  });
}

async function checkPendingShareIntent() {
  try {
    const shared = await getPendingSharedUrl();
    if (shared) {
      showToast(t().toastSharedUrlReceived);
      void openCreateModal({ url: shared, autoFetch: true });
    }
  } catch {
    // ignore on non-android
  }
}

async function bootstrap() {
  state.playStore = await isPlayStoreBuild().catch(() => false);
  if (state.playStore) state.lang = detectDeviceLang();
  document.documentElement.lang = state.lang;
  setupGlobalListeners();
  render();
  try {
    const [version, platform, browsers, apps] = await Promise.all([
      getAppVersion().catch(() => "0.2.2"),
      getPlatformInfo(),
      listBrowsers(),
      listApps(),
    ]);
    state.version = version;
    state.platform = platform;
    state.browsers = browsers;
    state.apps = apps;
    await refreshProfileStats();
  } catch (err) {
    showToast(t().toastBootFailed(String(err)), true);
  } finally {
    state.loading = false;
    render();
  }

  // Check for Android share intent & also re-check on window focus
  void checkPendingShareIntent();
  window.addEventListener("focus", () => void checkPendingShareIntent());
  // Called by MainActivity.kt when a link is shared while the app is already running
  (window as unknown as { __sitedockShare: () => void }).__sitedockShare = () => void checkPendingShareIntent();

  // Google Play updates the Play build
  if (state.playStore) return;

  // Non-blocking background update check
  checkForUpdates()
    .then((info) => {
      if (info.hasUpdate) {
        state.updateInfo = info;
        render();
      }
    })
    .catch(() => {
      // silent offline failure
    });
}

void bootstrap();
