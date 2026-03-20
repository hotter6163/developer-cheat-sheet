use rusqlite::{params, Connection};
use serde::Deserialize;
use std::path::Path;

#[derive(Deserialize)]
struct TomlData {
    tool: TomlTool,
    categories: Vec<TomlCategory>,
    shortcuts: Vec<TomlShortcut>,
}

#[derive(Deserialize)]
struct TomlTool {
    id: String,
    name: String,
}

#[derive(Deserialize)]
struct TomlCategory {
    id: String,
    name: String,
    name_en: Option<String>,
}

#[derive(Deserialize)]
struct TomlShortcut {
    keys: String,
    action: String,
    action_en: Option<String>,
    category: String,
    context: Option<String>,
    difficulty: Option<i32>,
    tags: Option<Vec<String>>,
}

pub fn import_toml_file(conn: &Connection, toml_path: &Path) -> Result<usize, Box<dyn std::error::Error>> {
    let content = std::fs::read_to_string(toml_path)?;
    let data: TomlData = toml::from_str(&content)?;

    conn.execute(
        "INSERT OR REPLACE INTO tools (id, name) VALUES (?1, ?2)",
        params![data.tool.id, data.tool.name],
    )?;

    for cat in &data.categories {
        conn.execute(
            "INSERT OR REPLACE INTO categories (id, name, name_en, tool_id) VALUES (?1, ?2, ?3, ?4)",
            params![format!("{}_{}", data.tool.id, cat.id), cat.name, cat.name_en, data.tool.id],
        )?;
    }

    let mut count = 0;
    for sc in &data.shortcuts {
        let keys_raw = sc.keys.to_lowercase().replace(' ', "");
        let tags_json = sc.tags.as_ref().map(|t| serde_json::to_string(t).unwrap_or_default());
        let category_id = format!("{}_{}", data.tool.id, sc.category);
        conn.execute(
            "INSERT INTO shortcuts (tool_id, category_id, keys, keys_raw, action, action_en, context, difficulty, tags, source)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'builtin')",
            params![data.tool.id, category_id, sc.keys, keys_raw, sc.action, sc.action_en, sc.context, sc.difficulty.unwrap_or(1), tags_json],
        )?;
        count += 1;
    }

    conn.execute("INSERT INTO shortcuts_fts(shortcuts_fts) VALUES('rebuild')", [])?;
    Ok(count)
}

pub fn import_all_toml(conn: &Connection, data_dir: &Path) -> Result<usize, Box<dyn std::error::Error>> {
    let mut total = 0;
    if data_dir.exists() {
        for entry in std::fs::read_dir(data_dir)? {
            let entry = entry?;
            let path = entry.path();
            if path.extension().is_some_and(|e| e == "toml") {
                match import_toml_file(conn, &path) {
                    Ok(count) => {
                        total += count;
                        println!("Imported {} shortcuts from {:?}", count, path.file_name());
                    }
                    Err(e) => {
                        eprintln!("Error importing {:?}: {}", path.file_name(), e);
                    }
                }
            }
        }
    }
    Ok(total)
}
