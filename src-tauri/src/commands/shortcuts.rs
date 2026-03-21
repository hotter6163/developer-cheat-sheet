use crate::db::queries::{self, Shortcut, Category, Tool};
use rusqlite::Connection;
use std::sync::Mutex;
use tauri::State;

pub struct DbState(pub Mutex<Connection>);

#[tauri::command]
pub fn get_tools(db: State<DbState>) -> Result<Vec<Tool>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::get_tools(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_categories(db: State<DbState>, tool_id: String) -> Result<Vec<Category>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::get_categories(&conn, &tool_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_shortcuts(db: State<DbState>, tool_id: String) -> Result<Vec<Shortcut>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::get_shortcuts(&conn, &tool_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn search_shortcuts(db: State<DbState>, query: String, tool_id: Option<String>) -> Result<Vec<Shortcut>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::search_shortcuts(&conn, &query, tool_id.as_deref()).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn record_shortcut_shown(db: State<DbState>, shortcut_id: i64) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::record_shown(&conn, shortcut_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn record_shortcuts_shown(db: State<DbState>, shortcut_ids: Vec<i64>) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::record_shown_batch(&conn, &shortcut_ids).map_err(|e| e.to_string())
}
