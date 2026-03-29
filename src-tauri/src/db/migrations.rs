use rusqlite::Connection;

pub fn run_migrations(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch("
        CREATE TABLE IF NOT EXISTS tools (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            version TEXT,
            config_path TEXT
        );
        CREATE TABLE IF NOT EXISTS categories (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            name_en TEXT,
            tool_id TEXT NOT NULL REFERENCES tools(id)
        );
        CREATE TABLE IF NOT EXISTS shortcuts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tool_id TEXT NOT NULL REFERENCES tools(id),
            category_id TEXT REFERENCES categories(id),
            keys TEXT NOT NULL,
            keys_raw TEXT NOT NULL,
            action TEXT NOT NULL,
            action_en TEXT,
            description TEXT,
            context TEXT,
            difficulty INTEGER DEFAULT 1,
            tags TEXT,
            source TEXT DEFAULT 'builtin'
        );
        CREATE TABLE IF NOT EXISTS user_progress (
            shortcut_id INTEGER PRIMARY KEY REFERENCES shortcuts(id),
            times_shown INTEGER DEFAULT 0,
            last_shown DATETIME,
            mastery REAL DEFAULT 0.0
        );
    ")?;
    conn.execute_batch("
        CREATE VIRTUAL TABLE IF NOT EXISTS shortcuts_fts USING fts5(
            keys, action, action_en, description, tags,
            content='shortcuts', content_rowid='id'
        );
    ").ok();

    conn.execute_batch("
        CREATE TABLE IF NOT EXISTS chat_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tool_id TEXT NOT NULL,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            summary TEXT,
            created_at DATETIME DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_chat_history_tool ON chat_history(tool_id);
        CREATE INDEX IF NOT EXISTS idx_chat_history_created ON chat_history(created_at DESC);
    ")?;

    Ok(())
}
