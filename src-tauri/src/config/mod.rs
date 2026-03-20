use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub general: GeneralConfig,
    pub context: ContextConfig,
    pub cheatsheet: CheatsheetConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeneralConfig {
    pub hotkey: String,
    pub language: String,
    pub theme: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContextConfig {
    pub capture_lines: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CheatsheetConfig {
    pub exclude_mastered: bool,
    pub mastery_threshold: f64,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            general: GeneralConfig {
                hotkey: "Cmd+Shift+K".to_string(),
                language: "ja".to_string(),
                theme: "dark".to_string(),
            },
            context: ContextConfig { capture_lines: 50 },
            cheatsheet: CheatsheetConfig {
                exclude_mastered: false,
                mastery_threshold: 0.8,
            },
        }
    }
}

pub fn get_config_path() -> PathBuf {
    let config_dir = dirs::config_dir().unwrap_or_else(|| PathBuf::from("."));
    let app_dir = config_dir.join("devshortcutcoach");
    std::fs::create_dir_all(&app_dir).ok();
    app_dir.join("config.toml")
}

pub fn load_config() -> AppConfig {
    let path = get_config_path();
    if path.exists() {
        let content = std::fs::read_to_string(&path).unwrap_or_default();
        toml::from_str(&content).unwrap_or_default()
    } else {
        let config = AppConfig::default();
        save_config(&config).ok();
        config
    }
}

pub fn save_config(config: &AppConfig) -> Result<(), Box<dyn std::error::Error>> {
    let path = get_config_path();
    let content = toml::to_string_pretty(config)?;
    std::fs::write(path, content)?;
    Ok(())
}
