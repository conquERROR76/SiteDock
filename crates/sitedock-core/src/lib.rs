pub mod error;
pub mod icon;
pub mod models;
pub mod platform;
pub mod storage;

use chrono::Utc;
use uuid::Uuid;

use crate::error::{CoreError, Result};
use crate::icon::{fetch_site_meta, normalize_url, save_icon_assets};
use crate::models::{BrowserInfo, FetchedSiteMeta, PlatformInfo, SaveWebAppRequest, WebApp};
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
        platform::detect_browsers()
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

        let (icon_png_path, icon_ico_path, icon_data_url) = match &req.icon_data_url {
            Some(data_url) if !data_url.trim().is_empty() => {
                let (png, ico, norm_data) =
                    save_icon_assets(&self.store.icons_dir(), &id, data_url)?;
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
        };

        let (desktop_sc, start_menu_sc) = platform::create_shortcuts(&app)?;
        app.desktop_shortcut_path = desktop_sc;
        app.start_menu_shortcut_path = start_menu_sc;

        self.store.upsert(app)
    }

    pub fn delete_app(&self, id: &str) -> Result<bool> {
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
        Ok(true)
    }

    pub fn launch_app(&self, id: &str) -> Result<WebApp> {
        let app = self
            .store
            .get(id)?
            .ok_or_else(|| CoreError::NotFound(id.to_string()))?;
        platform::launch_app(&app)?;
        Ok(app)
    }
}
