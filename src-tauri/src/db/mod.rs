use rusqlite::Connection;
use std::path::PathBuf;

pub mod migrations;
pub mod queries;
pub mod importer;

pub fn get_db_path() -> PathBuf {
    let config_dir = dirs::config_dir().unwrap_or_else(|| PathBuf::from("."));
    let app_dir = config_dir.join("devshortcutcoach").join("data");
    std::fs::create_dir_all(&app_dir).ok();
    app_dir.join("shortcuts.db")
}

pub fn init_db() -> rusqlite::Result<Connection> {
    let db_path = get_db_path();
    let conn = Connection::open(&db_path)?;
    migrations::run_migrations(&conn)?;
    Ok(conn)
}
