use thiserror::Error;

#[derive(Debug, Error)]
pub enum CoreError {
    #[error("Geçersiz URL: {0}")]
    InvalidUrl(String),

    #[error("Ağ hatası: {0}")]
    Network(#[from] reqwest::Error),

    #[error("Dosya sistemi hatası: {0}")]
    Io(#[from] std::io::Error),

    #[error("Veri serileştirme hatası: {0}")]
    Json(#[from] serde_json::Error),

    #[error("Görsel işleme hatası: {0}")]
    Image(String),

    #[error("Platform hatası: {0}")]
    Platform(String),

    #[error("Kayıt bulunamadı: {0}")]
    NotFound(String),
}

pub type Result<T> = std::result::Result<T, CoreError>;
