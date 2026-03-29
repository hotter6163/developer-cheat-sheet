use tauri::State;

use crate::commands::shortcuts::DbState;
use crate::db::queries;

#[tauri::command]
pub fn save_chat_history(
    db: State<DbState>,
    tool_id: String,
    question: String,
    answer: String,
    summary: Option<String>,
) -> Result<i64, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::insert_chat_history(&conn, &tool_id, &question, &answer, summary.as_deref())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_chat_history(
    db: State<DbState>,
    tool_id: Option<String>,
    limit: Option<i64>,
) -> Result<Vec<queries::ChatHistoryEntry>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::get_chat_history(&conn, tool_id.as_deref(), limit.unwrap_or(50))
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_chat_summary(
    db: State<DbState>,
    id: i64,
    summary: String,
) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::update_chat_summary(&conn, id, &summary)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_chat_history_entry(
    db: State<DbState>,
    id: i64,
) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::delete_chat_history_entry(&conn, id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn clear_chat_history(
    db: State<DbState>,
) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::clear_chat_history(&conn)
        .map_err(|e| e.to_string())
}
