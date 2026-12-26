use std::fs;
use std::path::{Path, PathBuf};

use crate::error::{CoreError, Result};
use crate::models::WebApp;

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
        self.save_all(&apps)?;
        Ok(app)
    }

    pub fn remove(&self, id: &str) -> Result<Option<WebApp>> {
        let mut apps = self.list()?;
        let pos = apps.iter().position(|a| a.id == id);
        let removed = pos.map(|i| apps.remove(i));
        if removed.is_some() {
            self.save_all(&apps)?;
        }
        Ok(removed)
    }

    fn save_all(&self, apps: &[WebApp]) -> Result<()> {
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
}
