use std::io::Cursor;
use std::path::{Path, PathBuf};
use std::time::Duration;

use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
use image::imageops::FilterType;
use image::{DynamicImage, GenericImageView, ImageFormat, Rgba, RgbaImage};
use reqwest::Client;
use scraper::{Html, Selector};
use serde::Deserialize;
use url::Url;

use crate::error::{CoreError, Result};
use crate::models::{FetchedSiteMeta, IconCandidatePreview};

#[derive(Debug, Clone)]
struct IconCandidate {
    url: Url,
    priority: u32,
}

#[derive(Debug, Deserialize)]
struct WebManifest {
    name: Option<String>,
    short_name: Option<String>,
    icons: Option<Vec<ManifestIcon>>,
}

#[derive(Debug, Deserialize)]
struct ManifestIcon {
    src: String,
    sizes: Option<String>,
    #[serde(rename = "type")]
    mime_type: Option<String>,
}

pub fn normalize_url(raw: &str) -> Result<Url> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err(CoreError::InvalidUrl("URL boş olamaz".into()));
    }
    let with_scheme = if trimmed.contains("://") {
        trimmed.to_string()
    } else {
        format!("https://{trimmed}")
    };
    let parsed = Url::parse(&with_scheme)
        .map_err(|e| CoreError::InvalidUrl(format!("{trimmed} ({e})")))?;

    match parsed.scheme() {
        "http" | "https" => Ok(parsed),
        other => Err(CoreError::InvalidUrl(format!(
            "Yalnızca http ve https desteklenir (gelen: {other})"
        ))),
    }
}

pub(crate) fn build_http_client() -> Result<Client> {
    Ok(Client::builder()
        .timeout(Duration::from_secs(12))
        .redirect(reqwest::redirect::Policy::limited(6))
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36")
        .build()?)
}

fn parse_size_hint(sizes: Option<&str>) -> u32 {
    let Some(s) = sizes else { return 0 };
    s.split_whitespace()
        .filter_map(|token| {
            let lower = token.to_ascii_lowercase();
            let (w, _) = lower.split_once('x')?;
            w.parse::<u32>().ok()
        })
        .max()
        .unwrap_or(0)
}

fn domain_fallback_name(url: &Url) -> String {
    let host = url.host_str().unwrap_or("WebApp");
    let stripped = host.strip_prefix("www.").unwrap_or(host);
    let first = stripped.split('.').next().unwrap_or(stripped);
    let mut chars = first.chars();
    match chars.next() {
        Some(c) => format!("{}{}", c.to_uppercase(), chars.as_str()),
        None => "WebApp".to_string(),
    }
}

pub async fn fetch_site_meta(raw_url: &str) -> Result<FetchedSiteMeta> {
    let url = normalize_url(raw_url)?;
    let client = build_http_client()?;

    let mut suggested_name = domain_fallback_name(&url);
    let mut candidates: Vec<IconCandidate> = Vec::new();
    let mut manifest_url: Option<Url> = None;
    let mut effective_url = url.clone();

    if let Ok(resp) = client.get(url.clone()).send().await {
        effective_url = resp.url().clone();
        if let Ok(html_text) = resp.text().await {
            let document = Html::parse_document(&html_text);

            // Title / og:site_name
            if let Ok(sel) = Selector::parse("meta[property='og:site_name']") {
                if let Some(el) = document.select(&sel).next() {
                    if let Some(content) = el.value().attr("content") {
                        let cleaned = content.trim();
                        if !cleaned.is_empty() {
                            suggested_name = cleaned.to_string();
                        }
                    }
                }
            }
            if suggested_name == domain_fallback_name(&url) {
                if let Ok(sel) = Selector::parse("title") {
                    if let Some(el) = document.select(&sel).next() {
                        let title = el.text().collect::<String>();
                        let cleaned = title.trim();
                        if !cleaned.is_empty() {
                            let short = cleaned
                                .split(['|', '—', '–', '-'])
                                .next()
                                .unwrap_or(cleaned)
                                .trim();
                            if !short.is_empty() {
                                suggested_name = short.chars().take(48).collect();
                            }
                        }
                    }
                }
            }

            // Collect <link> tags
            if let Ok(sel) = Selector::parse("link[rel][href]") {
                for el in document.select(&sel) {
                    let rel = el.value().attr("rel").unwrap_or("").to_ascii_lowercase();
                    let href = el.value().attr("href").unwrap_or("").trim();
                    if href.is_empty() {
                        continue;
                    }
                    let Ok(resolved) = effective_url.join(href) else {
                        continue;
                    };

                    if rel.split_whitespace().any(|r| r == "manifest") {
                        manifest_url = Some(resolved);
                        continue;
                    }

                    let size_hint = parse_size_hint(el.value().attr("sizes"));
                    if rel.contains("apple-touch-icon") {
                        candidates.push(IconCandidate {
                            url: resolved,
                            priority: 700 + size_hint.min(512),
                        });
                    } else if rel.contains("icon") {
                        let bonus = if resolved.path().ends_with(".svg") {
                            0
                        } else {
                            400 + size_hint.min(512)
                        };
                        candidates.push(IconCandidate {
                            url: resolved,
                            priority: bonus,
                        });
                    }
                }
            }

            // Collect og:image as fallback
            if let Ok(sel) = Selector::parse("meta[property='og:image']") {
                if let Some(el) = document.select(&sel).next() {
                    if let Some(content) = el.value().attr("content") {
                        if let Ok(resolved) = effective_url.join(content.trim()) {
                            candidates.push(IconCandidate {
                                url: resolved,
                                priority: 200,
                            });
                        }
                    }
                }
            }
        }
    }

    // Fetch manifest.json if present
    if let Some(m_url) = manifest_url {
        if let Ok(resp) = client.get(m_url.clone()).send().await {
            if let Ok(manifest) = resp.json::<WebManifest>().await {
                if let Some(name) = manifest.short_name.or(manifest.name) {
                    let cleaned = name.trim();
                    if !cleaned.is_empty() {
                        suggested_name = cleaned.chars().take(48).collect();
                    }
                }
                if let Some(icons) = manifest.icons {
                    for icon in icons {
                        if icon.mime_type.as_deref() == Some("image/svg+xml")
                            || icon.src.ends_with(".svg")
                        {
                            continue;
                        }
                        if let Ok(resolved) = m_url.join(&icon.src) {
                            let size_hint = parse_size_hint(icon.sizes.as_deref());
                            candidates.push(IconCandidate {
                                url: resolved,
                                priority: 1000 + size_hint.min(1024),
                            });
                        }
                    }
                }
            }
        }
    }

    // Standard fallbacks
    if let Ok(fav) = effective_url.join("/favicon.ico") {
        candidates.push(IconCandidate {
            url: fav,
            priority: 150,
        });
    }
    if let Some(host) = effective_url.host_str() {
        if let Ok(google_fav) = Url::parse(&format!(
            "https://www.google.com/s2/favicons?domain={host}&sz=256"
        )) {
            candidates.push(IconCandidate {
                url: google_fav,
                priority: 100,
            });
        }
    }

    // Sort highest priority first & deduplicate URLs
    candidates.sort_by(|a, b| b.priority.cmp(&a.priority));
    let mut seen = std::collections::HashSet::new();
    candidates.retain(|c| seen.insert(c.url.as_str().to_string()));

    // Collect up to 6 distinct decoded icon candidates so user can pick their favorite
    let mut collected: Vec<IconCandidatePreview> = Vec::new();
    let mut seen_hashes: std::collections::HashSet<u64> = std::collections::HashSet::new();

    for candidate in candidates.into_iter().take(12) {
        if collected.len() >= 6 {
            break;
        }
        if let Ok(img) = download_image(&client, &candidate.url).await {
            let (w, h) = img.dimensions();
            if w >= 16 && h >= 16 {
                if let Ok(square) = make_square_png_bytes(&img, 256, None, false) {
                    let fp = quick_fingerprint(&square);
                    if seen_hashes.insert(fp) {
                        let data_url =
                            format!("data:image/png;base64,{}", BASE64.encode(&square));
                        collected.push(IconCandidatePreview {
                            data_url,
                            source_url: candidate.url.to_string(),
                            width: w,
                            height: h,
                        });
                    }
                }
            }
        }
    }

    // Prefer largest square-ish icon as primary default
    collected.sort_by(|a, b| {
        let a_min = a.width.min(a.height);
        let b_min = b.width.min(b.height);
        b_min.cmp(&a_min)
    });

    let (icon_data_url, icon_source_url, icon_width, icon_height) =
        if let Some(first) = collected.first() {
            (
                Some(first.data_url.clone()),
                Some(first.source_url.clone()),
                Some(first.width),
                Some(first.height),
            )
        } else {
            (None, None, None, None)
        };

    Ok(FetchedSiteMeta {
        normalized_url: url.to_string(),
        suggested_name,
        icon_data_url,
        icon_source_url,
        icon_width,
        icon_height,
        icon_candidates: collected,
    })
}

fn quick_fingerprint(bytes: &[u8]) -> u64 {
    let mut hash: u64 = 14695981039346656037;
    for &b in bytes.iter().step_by(7.max(bytes.len() / 512).max(1)) {
        hash ^= b as u64;
        hash = hash.wrapping_mul(1099511628211);
    }
    hash ^ (bytes.len() as u64)
}

async fn download_image(client: &Client, url: &Url) -> Result<DynamicImage> {
    let resp = client.get(url.clone()).send().await?;
    if !resp.status().is_success() {
        return Err(CoreError::Image(format!("HTTP {}", resp.status())));
    }
    let bytes = resp.bytes().await?;
    if bytes.is_empty() || bytes.len() > 8 * 1024 * 1024 {
        return Err(CoreError::Image("Geçersiz görsel boyutu".into()));
    }
    image::load_from_memory(&bytes).map_err(|e| CoreError::Image(e.to_string()))
}

fn parse_hex_color(hex: &str) -> Option<Rgba<u8>> {
    let h = hex.trim().trim_start_matches('#');
    if h.len() != 6 {
        return None;
    }
    let r = u8::from_str_radix(&h[0..2], 16).ok()?;
    let g = u8::from_str_radix(&h[2..4], 16).ok()?;
    let b = u8::from_str_radix(&h[4..6], 16).ok()?;
    Some(Rgba([r, g, b, 255]))
}

fn apply_rounded_mask(img: &mut RgbaImage, radius: f32) {
    let (w, h) = img.dimensions();
    let wf = w as f32;
    let hf = h as f32;
    for y in 0..h {
        for x in 0..w {
            let fx = x as f32 + 0.5;
            let fy = y as f32 + 0.5;
            let dx = if fx < radius {
                radius - fx
            } else if fx > wf - radius {
                fx - (wf - radius)
            } else {
                0.0
            };
            let dy = if fy < radius {
                radius - fy
            } else if fy > hf - radius {
                fy - (hf - radius)
            } else {
                0.0
            };
            if dx > 0.0 && dy > 0.0 {
                let dist = (dx * dx + dy * dy).sqrt();
                if dist > radius {
                    let p = img.get_pixel_mut(x, y);
                    if dist >= radius + 1.0 {
                        p[3] = 0;
                    } else {
                        let coverage = (radius + 1.0 - dist).clamp(0.0, 1.0);
                        p[3] = ((p[3] as f32) * coverage) as u8;
                    }
                }
            }
        }
    }
}

fn make_square_png_bytes(
    img: &DynamicImage,
    target_size: u32,
    bg_hex: Option<&str>,
    rounded: bool,
) -> Result<Vec<u8>> {
    let bg_color = bg_hex.and_then(parse_hex_color);
    let inner_size = if bg_color.is_some() {
        // Add subtle 10% padding when a solid background is chosen
        (target_size as f32 * 0.80) as u32
    } else {
        target_size
    };

    let (w, h) = img.dimensions();
    let scaled = if w == h {
        img.resize_exact(inner_size, inner_size, FilterType::Lanczos3)
    } else {
        img.resize(inner_size, inner_size, FilterType::Lanczos3)
    };

    let (sw, sh) = scaled.dimensions();
    let mut canvas = match bg_color {
        Some(c) => RgbaImage::from_pixel(target_size, target_size, c),
        None => RgbaImage::new(target_size, target_size),
    };
    let ox = (target_size - sw) / 2;
    let oy = (target_size - sh) / 2;
    image::imageops::overlay(&mut canvas, &scaled.to_rgba8(), ox as i64, oy as i64);

    if rounded {
        apply_rounded_mask(&mut canvas, (target_size as f32) * 0.22);
    }

    let mut out = Cursor::new(Vec::new());
    DynamicImage::ImageRgba8(canvas)
        .write_to(&mut out, ImageFormat::Png)
        .map_err(|e| CoreError::Image(e.to_string()))?;
    Ok(out.into_inner())
}

pub fn decode_data_url(data_url: &str) -> Result<Vec<u8>> {
    let encoded = data_url
        .split_once(',')
        .map(|(_, b64)| b64)
        .unwrap_or(data_url);
    BASE64
        .decode(encoded.trim())
        .map_err(|e| CoreError::Image(format!("Base64 çözülemedi: {e}")))
}

/// Saves both a 256x256 PNG (for UI & Android) and a multi-resolution Windows .ico file.
pub fn save_icon_assets(
    icons_dir: &Path,
    app_id: &str,
    data_url: &str,
) -> Result<(PathBuf, PathBuf, String)> {
    save_icon_assets_styled(icons_dir, app_id, data_url, None, false)
}

pub fn save_icon_assets_styled(
    icons_dir: &Path,
    app_id: &str,
    data_url: &str,
    bg_hex: Option<&str>,
    rounded: bool,
) -> Result<(PathBuf, PathBuf, String)> {
    let raw = decode_data_url(data_url)?;
    let img = image::load_from_memory(&raw).map_err(|e| CoreError::Image(e.to_string()))?;

    let png_bytes = make_square_png_bytes(&img, 256, bg_hex, rounded)?;
    let png_path = icons_dir.join(format!("{app_id}.png"));
    std::fs::write(&png_path, &png_bytes)?;

    // Build multi-resolution .ico (16, 32, 48, 64, 256)
    let mut icon_dir = ico::IconDir::new(ico::ResourceType::Icon);
    let square_256 = image::load_from_memory(&png_bytes)
        .map_err(|e| CoreError::Image(e.to_string()))?;

    for size in [16u32, 32, 48, 64, 256] {
        let resized = square_256
            .resize_exact(size, size, FilterType::Lanczos3)
            .to_rgba8();
        let icon_img = ico::IconImage::from_rgba_data(size, size, resized.into_raw());
        let entry = ico::IconDirEntry::encode(&icon_img)
            .map_err(|e| CoreError::Image(format!("ICO kodlama hatası: {e}")))?;
        icon_dir.add_entry(entry);
    }

    let ico_path = icons_dir.join(format!("{app_id}.ico"));
    let mut file = std::fs::File::create(&ico_path)?;
    icon_dir
        .write(&mut file)
        .map_err(|e| CoreError::Image(format!("ICO yazma hatası: {e}")))?;

    let normalized_data_url = format!("data:image/png;base64,{}", BASE64.encode(&png_bytes));
    Ok((png_path, ico_path, normalized_data_url))
}
