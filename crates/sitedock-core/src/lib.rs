pub mod error;
pub mod icon;
pub mod models;
pub mod platform;
pub mod storage;

use chrono::Utc;
use uuid::Uuid;

use crate::error::{CoreError, Result};
use crate::icon::{build_http_client, fetch_site_meta, normalize_url, save_icon_assets_styled};
use crate::models::{
    BrowserEngine, BrowserInfo, BrowserProfile, CustomBrowser, ExportBundle, FetchedSiteMeta,
    ImportResult, PlatformInfo, ProfileStats, SaveWebAppRequest, UpdateInfo, WebApp,
};
use crate::storage::AppStore;

pub struct SiteDockService {
    store: AppStore,
}

impl SiteDockService {
    pub fn new(store: AppStore) -> Self {
        Self { store }
    }

    pub fn platform_info(&self) -> PlatformInfo {
        platform::platform_info()
    }

    pub fn list_browsers(&self) -> Vec<BrowserInfo> {
        let mut detected = platform::detect_browsers();
        if let Ok(customs) = self.store.list_custom_browsers() {
            for cb in customs {
                if !detected
                    .iter()
                    .any(|b| b.executable.eq_ignore_ascii_case(&cb.executable))
                {
                    let supports_app = matches!(cb.engine, BrowserEngine::Chromium);
                    let supports_iso =
                        matches!(cb.engine, BrowserEngine::Chromium | BrowserEngine::Firefox);
                    detected.push(BrowserInfo {
                        id: cb.id,
                        name: cb.name,
                        executable: cb.executable,
                        engine: cb.engine,
                        supports_app_mode: supports_app,
                        supports_isolated_profile: supports_iso,
                        is_custom: true,
                    });
                }
            }
        }
        detected
    }

    pub fn list_custom_browsers(&self) -> Result<Vec<CustomBrowser>> {
        self.store.list_custom_browsers()
    }

    pub fn add_custom_browser(
        &self,
        name: String,
        executable: String,
        engine: BrowserEngine,
    ) -> Result<CustomBrowser> {
        let name = name.trim().to_string();
        let executable = executable.trim().to_string();
        if name.is_empty() || executable.is_empty() {
            return Err(CoreError::InvalidUrl(
                "Tarayıcı adı ve yolu boş olamaz".into(),
            ));
        }
        let cb = CustomBrowser {
            id: format!("custom-{}", Uuid::new_v4()),
            name,
            executable,
            engine,
        };
        self.store.upsert_custom_browser(cb)
    }

    pub fn remove_custom_browser(&self, id: &str) -> Result<bool> {
        self.store.remove_custom_browser(id)
    }

    pub fn list_browser_profiles(
        &self,
        executable: &str,
        engine: &BrowserEngine,
    ) -> Vec<BrowserProfile> {
        platform::list_browser_profiles(executable, engine)
    }

    pub fn list_apps(&self) -> Result<Vec<WebApp>> {
        self.store.list()
    }

    pub async fn fetch_meta(&self, raw_url: &str) -> Result<FetchedSiteMeta> {
        fetch_site_meta(raw_url).await
    }

    pub fn save_app(&self, req: SaveWebAppRequest) -> Result<WebApp> {
        let normalized_url = normalize_url(&req.url)?.to_string();
        let name = req.name.trim().to_string();
        if name.is_empty() {
            return Err(CoreError::InvalidUrl("Uygulama adı boş olamaz".into()));
        }

        let now = Utc::now();
        let existing = match &req.id {
            Some(id) => self.store.get(id)?,
            None => None,
        };

        // Remove old desktop/start-menu shortcuts if updating (e.g. name changed)
        if let Some(prev) = &existing {
            platform::remove_shortcuts(prev);
        }

        let id = existing
            .as_ref()
            .map(|e| e.id.clone())
            .unwrap_or_else(|| Uuid::new_v4().to_string());

        let clean_bg = req
            .icon_bg_color
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);

        let (icon_png_path, icon_ico_path, icon_data_url) = match &req.icon_data_url {
            Some(data_url) if !data_url.trim().is_empty() => {
                let (png, ico, norm_data) = save_icon_assets_styled(
                    &self.store.icons_dir(),
                    &id,
                    data_url,
                    clean_bg.as_deref(),
                    req.icon_rounded,
                )?;
                (
                    Some(png.to_string_lossy().to_string()),
                    Some(ico.to_string_lossy().to_string()),
                    Some(norm_data),
                )
            }
            _ => match &existing {
                Some(prev) => (
                    prev.icon_png_path.clone(),
                    prev.icon_ico_path.clone(),
                    prev.icon_data_url.clone(),
                ),
                None => (None, None, None),
            },
        };

        let profile_dir = if req.isolated_profile {
            Some(
                self.store
                    .profiles_dir()
                    .join(&id)
                    .to_string_lossy()
                    .to_string(),
            )
        } else {
            None
        };

        let clean_browser_profile = req
            .browser_profile
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);

        let clean_extra_args = req
            .extra_args
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);

        let mut app = WebApp {
            id,
            name,
            url: normalized_url,
            browser_id: req.browser_id,
            browser_name: req.browser_name,
            browser_executable: req.browser_executable,
            browser_engine: req.browser_engine,
            isolated_profile: req.isolated_profile,
            create_desktop_shortcut: req.create_desktop_shortcut,
            create_start_menu_shortcut: req.create_start_menu_shortcut,
            icon_png_path,
            icon_ico_path,
            icon_data_url,
            desktop_shortcut_path: None,
            start_menu_shortcut_path: None,
            profile_dir,
            created_at: existing.as_ref().map(|e| e.created_at).unwrap_or(now),
            updated_at: now,
            category: req.category.trim().to_string(),
            favorite: req.favorite,
            sort_order: existing.as_ref().map(|e| e.sort_order).unwrap_or(0),
            browser_profile: clean_browser_profile,
            extra_args: clean_extra_args,
            incognito: req.incognito,
            start_maximized: req.start_maximized,
            firefox_minimal_ui: req.firefox_minimal_ui,
            icon_bg_color: clean_bg,
            icon_rounded: req.icon_rounded,
        };

        let (desktop_sc, start_menu_sc) = platform::create_shortcuts(&app)?;
        app.desktop_shortcut_path = desktop_sc;
        app.start_menu_shortcut_path = start_menu_sc;

        self.store.upsert(app)
    }

    pub fn toggle_favorite(&self, id: &str) -> Result<WebApp> {
        let mut app = self
            .store
            .get(id)?
            .ok_or_else(|| CoreError::NotFound(id.to_string()))?;
        app.favorite = !app.favorite;
        app.updated_at = Utc::now();
        self.store.upsert(app)
    }

    pub fn reorder_apps(&self, ordered_ids: &[String]) -> Result<Vec<WebApp>> {
        self.store.reorder(ordered_ids)
    }

    pub fn delete_app(&self, id: &str, delete_profile: bool) -> Result<bool> {
        let Some(removed) = self.store.remove(id)? else {
            return Ok(false);
        };
        platform::remove_shortcuts(&removed);
        if let Some(p) = &removed.icon_png_path {
            let _ = std::fs::remove_file(p);
        }
        if let Some(p) = &removed.icon_ico_path {
            let _ = std::fs::remove_file(p);
        }
        if delete_profile {
            let _ = platform::clear_profile_dir(removed.profile_dir.as_deref());
        }
        Ok(true)
    }

    pub fn get_profile_stats(&self, id: &str) -> Result<ProfileStats> {
        let app = self
            .store
            .get(id)?
            .ok_or_else(|| CoreError::NotFound(id.to_string()))?;
        Ok(platform::profile_stats(app.profile_dir.as_deref()))
    }

    pub fn clear_profile(&self, id: &str) -> Result<bool> {
        let app = self
            .store
            .get(id)?
            .ok_or_else(|| CoreError::NotFound(id.to_string()))?;
        platform::clear_profile_dir(app.profile_dir.as_deref())
    }

    pub fn launch_app(&self, id: &str) -> Result<WebApp> {
        let app = self
            .store
            .get(id)?
            .ok_or_else(|| CoreError::NotFound(id.to_string()))?;
        platform::launch_app(&app)?;
        Ok(app)
    }

    pub fn launch_workspace(&self, category: &str) -> Result<usize> {
        let apps = self.store.list()?;
        let target: Vec<WebApp> = if category == "__favorites__" {
            apps.into_iter().filter(|a| a.favorite).collect()
        } else {
            apps.into_iter()
                .filter(|a| a.category.eq_ignore_ascii_case(category))
                .collect()
        };
        let mut launched = 0usize;
        for app in &target {
            if platform::launch_app(app).is_ok() {
                launched += 1;
            }
        }
        Ok(launched)
    }

    pub fn export_bundle(&self, version: &str) -> Result<ExportBundle> {
        Ok(ExportBundle {
            version: version.to_string(),
            exported_at: Utc::now(),
            apps: self.store.list()?,
            custom_browsers: self.store.list_custom_browsers()?,
        })
    }

    pub fn import_bundle(
        &self,
        bundle: ExportBundle,
        platform_browsers: &[BrowserInfo],
    ) -> Result<ImportResult> {
        let mut imported_browsers = 0usize;
        for cb in bundle.custom_browsers {
            if self.store.upsert_custom_browser(cb).is_ok() {
                imported_browsers += 1;
            }
        }

        let existing_apps = self.store.list()?;
        // Android browsers come from the native plugin, the core cannot detect them itself
        let available_browsers = if platform_browsers.is_empty() {
            self.list_browsers()
        } else {
            platform_browsers.to_vec()
        };
        let mut imported_apps = 0usize;
        let mut updated_apps = 0usize;

        // New entries are inserted at the top, so go backwards to keep the order of the backup
        for mut incoming in bundle.apps.into_iter().rev() {
            let exists = existing_apps.iter().any(|a| a.id == incoming.id);
            // Remap browser if incoming executable doesn't exist on this platform (e.g. Windows -> Android)
            let browser_matches = available_browsers
                .iter()
                .any(|b| b.executable.eq_ignore_ascii_case(&incoming.browser_executable));

            if !browser_matches {
                if let Some(fallback) = available_browsers.first() {
                    incoming.browser_id = fallback.id.clone();
                    incoming.browser_name = fallback.name.clone();
                    incoming.browser_executable = fallback.executable.clone();
                    incoming.browser_engine = fallback.engine.clone();
                }
            }

            // Re-save icon assets locally if icon_data_url is present
            if let Some(data_url) = &incoming.icon_data_url {
                if let Ok((png, ico, norm)) = save_icon_assets_styled(
                    &self.store.icons_dir(),
                    &incoming.id,
                    data_url,
                    None,
                    false,
                ) {
                    incoming.icon_png_path = Some(png.to_string_lossy().to_string());
                    incoming.icon_ico_path = Some(ico.to_string_lossy().to_string());
                    incoming.icon_data_url = Some(norm);
                }
            }

            incoming.desktop_shortcut_path = None;
            incoming.start_menu_shortcut_path = None;
            if incoming.isolated_profile {
                incoming.profile_dir = Some(
                    self.store
                        .profiles_dir()
                        .join(&incoming.id)
                        .to_string_lossy()
                        .to_string(),
                );
            } else {
                incoming.profile_dir = None;
            }

            self.store.upsert(incoming)?;
            if exists {
                updated_apps += 1;
            } else {
                imported_apps += 1;
            }
        }

        Ok(ImportResult {
            imported_apps,
            updated_apps,
            imported_browsers,
        })
    }

    pub async fn check_for_updates(&self, current_version: &str) -> Result<UpdateInfo> {
        let client = build_http_client()?;
        let resp = client
            .get("https://api.github.com/repos/conquERROR76/SiteDock/releases/latest")
            .header("Accept", "application/vnd.github+json")
            .send()
            .await?;

        if !resp.status().is_success() {
            return Err(CoreError::Platform(format!(
                "GitHub API HTTP {}",
                resp.status()
            )));
        }

        #[derive(serde::Deserialize)]
        struct GhRelease {
            tag_name: String,
            html_url: String,
            body: Option<String>,
        }

        let rel: GhRelease = resp.json().await?;
        let latest = rel.tag_name.trim_start_matches('v').trim().to_string();
        let current = current_version.trim_start_matches('v').trim().to_string();
        let has_update = is_newer_version(&current, &latest);

        Ok(UpdateInfo {
            current_version: current,
            latest_version: latest,
            has_update,
            release_url: rel.html_url,
            release_notes: rel.body,
        })
    }
}

fn is_newer_version(current: &str, latest: &str) -> bool {
    let parse = |s: &str| -> Vec<u32> {
        s.split('.')
            .map(|p| {
                p.chars()
                    .take_while(|c| c.is_ascii_digit())
                    .collect::<String>()
                    .parse::<u32>()
                    .unwrap_or(0)
            })
            .collect()
    };
    let c = parse(current);
    let l = parse(latest);
    let len = c.len().max(l.len());
    for i in 0..len {
        let cv = *c.get(i).unwrap_or(&0);
        let lv = *l.get(i).unwrap_or(&0);
        if lv > cv {
            return true;
        }
        if lv < cv {
            return false;
        }
    }
    false
}
