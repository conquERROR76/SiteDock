use std::fs;
use std::path::{Path, PathBuf};

use crate::error::{CoreError, Result};
use crate::models::{CustomBrowser, WebApp};

#[derive(Debug, Clone)]
pub struct AppStore {
    base_dir: PathBuf,
}

impl AppStore {
    pub fn new(base_dir: PathBuf) -> Result<Self> {
        fs::create_dir_all(&base_dir)?;
        fs::create_dir_all(base_dir.join("icons"))?;
        fs::create_dir_all(base_dir.join("profiles"))?;
        Ok(Self { base_dir })
    }

    pub fn base_dir(&self) -> &Path {
        &self.base_dir
    }

    pub fn icons_dir(&self) -> PathBuf {
        self.base_dir.join("icons")
    }

    pub fn profiles_dir(&self) -> PathBuf {
        self.base_dir.join("profiles")
    }

    fn db_path(&self) -> PathBuf {
        self.base_dir.join("apps.json")
    }

    fn custom_browsers_path(&self) -> PathBuf {
        self.base_dir.join("custom_browsers.json")
    }

    pub fn list(&self) -> Result<Vec<WebApp>> {
        let path = self.db_path();
        if !path.exists() {
            return Ok(Vec::new());
        }
        let raw = fs::read_to_string(&path)?;
        let apps: Vec<WebApp> = serde_json::from_str(&raw)?;
        Ok(apps)
    }

    pub fn get(&self, id: &str) -> Result<Option<WebApp>> {
        let apps = self.list()?;
        Ok(apps.into_iter().find(|a| a.id == id))
    }

    pub fn upsert(&self, app: WebApp) -> Result<WebApp> {
        let mut apps = self.list()?;
        if let Some(pos) = apps.iter().position(|a| a.id == app.id) {
            apps[pos] = app.clone();
        } else {
            apps.insert(0, app.clone());
        }
        for (idx, item) in apps.iter_mut().enumerate() {
            item.sort_order = idx as i32;
        }
        self.save_all(&apps)?;
        Ok(app)
    }

    pub fn remove(&self, id: &str) -> Result<Option<WebApp>> {
        let mut apps = self.list()?;
        let pos = apps.iter().position(|a| a.id == id);
        let removed = pos.map(|i| apps.remove(i));
        if removed.is_some() {
            for (idx, item) in apps.iter_mut().enumerate() {
                item.sort_order = idx as i32;
            }
            self.save_all(&apps)?;
        }
        Ok(removed)
    }

    pub fn reorder(&self, ordered_ids: &[String]) -> Result<Vec<WebApp>> {
        let mut apps = self.list()?;
        let mut reordered = Vec::with_capacity(apps.len());
        for id in ordered_ids {
            if let Some(pos) = apps.iter().position(|a| &a.id == id) {
                reordered.push(apps.remove(pos));
            }
        }
        reordered.extend(apps);
        for (idx, item) in reordered.iter_mut().enumerate() {
            item.sort_order = idx as i32;
        }
        self.save_all(&reordered)?;
        Ok(reordered)
    }

    pub fn save_all(&self, apps: &[WebApp]) -> Result<()> {
        let json = serde_json::to_string_pretty(apps)?;
        let path = self.db_path();
        let tmp = self.base_dir.join("apps.json.tmp");
        fs::write(&tmp, json)?;
        fs::rename(&tmp, &path).map_err(|e| {
            let _ = fs::remove_file(&tmp);
            CoreError::Io(e)
        })?;
        Ok(())
    }

    // --- Custom Browsers ---

    pub fn list_custom_browsers(&self) -> Result<Vec<CustomBrowser>> {
        let path = self.custom_browsers_path();
        if !path.exists() {
            return Ok(Vec::new());
        }
        let raw = fs::read_to_string(&path)?;
        let list: Vec<CustomBrowser> = serde_json::from_str(&raw)?;
        Ok(list)
    }

    pub fn upsert_custom_browser(&self, browser: CustomBrowser) -> Result<CustomBrowser> {
        let mut list = self.list_custom_browsers()?;
        if let Some(pos) = list.iter().position(|b| b.id == browser.id) {
            list[pos] = browser.clone();
        } else {
            list.push(browser.clone());
        }
        self.save_custom_browsers(&list)?;
        Ok(browser)
    }

    pub fn remove_custom_browser(&self, id: &str) -> Result<bool> {
        let mut list = self.list_custom_browsers()?;
        let before = list.len();
        list.retain(|b| b.id != id);
        if list.len() != before {
            self.save_custom_browsers(&list)?;
            return Ok(true);
        }
        Ok(false)
    }

    fn save_custom_browsers(&self, list: &[CustomBrowser]) -> Result<()> {
        let json = serde_json::to_string_pretty(list)?;
        let path = self.custom_browsers_path();
        let tmp = self.base_dir.join("custom_browsers.json.tmp");
        fs::write(&tmp, json)?;
        fs::rename(&tmp, &path).map_err(|e| {
            let _ = fs::remove_file(&tmp);
            CoreError::Io(e)
        })?;
        Ok(())
    }
}
