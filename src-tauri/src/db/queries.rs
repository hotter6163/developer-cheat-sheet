use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Shortcut {
    pub id: i64,
    pub tool_id: String,
    pub category_id: Option<String>,
    pub keys: String,
    pub keys_raw: String,
    pub action: String,
    pub action_en: Option<String>,
    pub description: Option<String>,
    pub context: Option<String>,
    pub difficulty: i32,
    pub tags: Option<String>,
    pub source: String,
    pub times_shown: Option<i32>,
    pub mastery: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Category {
    pub id: String,
    pub name: String,
    pub name_en: Option<String>,
    pub tool_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Tool {
    pub id: String,
    pub name: String,
}

pub fn get_tools(conn: &Connection) -> rusqlite::Result<Vec<Tool>> {
    let mut stmt = conn.prepare("SELECT id, name FROM tools ORDER BY name")?;
    let tools = stmt.query_map([], |row| {
        Ok(Tool { id: row.get(0)?, name: row.get(1)? })
    })?.collect::<Result<Vec<_>, _>>()?;
    Ok(tools)
}

pub fn get_categories(conn: &Connection, tool_id: &str) -> rusqlite::Result<Vec<Category>> {
    let mut stmt = conn.prepare(
        "SELECT id, name, name_en, tool_id FROM categories WHERE tool_id = ? ORDER BY rowid"
    )?;
    let cats = stmt.query_map(params![tool_id], |row| {
        Ok(Category { id: row.get(0)?, name: row.get(1)?, name_en: row.get(2)?, tool_id: row.get(3)? })
    })?.collect::<Result<Vec<_>, _>>()?;
    Ok(cats)
}

pub fn get_shortcuts(conn: &Connection, tool_id: &str) -> rusqlite::Result<Vec<Shortcut>> {
    let mut stmt = conn.prepare(
        "SELECT s.id, s.tool_id, s.category_id, s.keys, s.keys_raw, s.action, s.action_en,
                s.description, s.context, s.difficulty, s.tags, s.source,
                p.times_shown, p.mastery
         FROM shortcuts s LEFT JOIN user_progress p ON s.id = p.shortcut_id
         WHERE s.tool_id = ? ORDER BY s.category_id, s.difficulty, s.id"
    )?;
    let shortcuts = stmt.query_map(params![tool_id], |row| {
        Ok(Shortcut {
            id: row.get(0)?, tool_id: row.get(1)?, category_id: row.get(2)?,
            keys: row.get(3)?, keys_raw: row.get(4)?, action: row.get(5)?,
            action_en: row.get(6)?, description: row.get(7)?, context: row.get(8)?,
            difficulty: row.get(9)?, tags: row.get(10)?, source: row.get(11)?,
            times_shown: row.get(12)?, mastery: row.get(13)?,
        })
    })?.collect::<Result<Vec<_>, _>>()?;
    Ok(shortcuts)
}

pub fn search_shortcuts(conn: &Connection, query: &str, tool_id: Option<&str>) -> rusqlite::Result<Vec<Shortcut>> {
    if query.trim().is_empty() {
        if let Some(tid) = tool_id {
            return get_shortcuts(conn, tid);
        }
        return Ok(vec![]);
    }
    let fts_query = format!("{}*", query.replace('"', ""));
    let sql = if tool_id.is_some() {
        "SELECT s.id, s.tool_id, s.category_id, s.keys, s.keys_raw, s.action, s.action_en,
                s.description, s.context, s.difficulty, s.tags, s.source,
                p.times_shown, p.mastery
         FROM shortcuts s JOIN shortcuts_fts ON shortcuts_fts.rowid = s.id
         LEFT JOIN user_progress p ON s.id = p.shortcut_id
         WHERE shortcuts_fts MATCH ?1 AND s.tool_id = ?2 ORDER BY rank"
    } else {
        "SELECT s.id, s.tool_id, s.category_id, s.keys, s.keys_raw, s.action, s.action_en,
                s.description, s.context, s.difficulty, s.tags, s.source,
                p.times_shown, p.mastery
         FROM shortcuts s JOIN shortcuts_fts ON shortcuts_fts.rowid = s.id
         LEFT JOIN user_progress p ON s.id = p.shortcut_id
         WHERE shortcuts_fts MATCH ?1 ORDER BY rank"
    };
    let mut stmt = conn.prepare(sql)?;
    let map_row = |row: &rusqlite::Row| -> rusqlite::Result<Shortcut> {
        Ok(Shortcut {
            id: row.get(0)?, tool_id: row.get(1)?, category_id: row.get(2)?,
            keys: row.get(3)?, keys_raw: row.get(4)?, action: row.get(5)?,
            action_en: row.get(6)?, description: row.get(7)?, context: row.get(8)?,
            difficulty: row.get(9)?, tags: row.get(10)?, source: row.get(11)?,
            times_shown: row.get(12)?, mastery: row.get(13)?,
        })
    };
    let shortcuts = if let Some(tid) = tool_id {
        stmt.query_map(params![fts_query, tid], map_row)?.collect::<Result<Vec<_>, _>>()?
    } else {
        stmt.query_map(params![fts_query], map_row)?.collect::<Result<Vec<_>, _>>()?
    };
    Ok(shortcuts)
}

pub fn record_shown(conn: &Connection, shortcut_id: i64) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO user_progress (shortcut_id, times_shown, last_shown, mastery)
         VALUES (?1, 1, datetime('now'), 0.0)
         ON CONFLICT(shortcut_id) DO UPDATE SET times_shown = times_shown + 1, last_shown = datetime('now')",
        params![shortcut_id],
    )?;
    Ok(())
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChatHistoryEntry {
    pub id: i64,
    pub tool_id: String,
    pub question: String,
    pub answer: String,
    pub summary: Option<String>,
    pub created_at: String,
}

pub fn insert_chat_history(
    conn: &Connection,
    tool_id: &str,
    question: &str,
    answer: &str,
    summary: Option<&str>,
) -> rusqlite::Result<i64> {
    conn.execute(
        "INSERT INTO chat_history (tool_id, question, answer, summary) VALUES (?1, ?2, ?3, ?4)",
        params![tool_id, question, answer, summary],
    )?;
    Ok(conn.last_insert_rowid())
}

pub fn get_chat_history(
    conn: &Connection,
    tool_id: Option<&str>,
    limit: i64,
) -> rusqlite::Result<Vec<ChatHistoryEntry>> {
    let map_row = |row: &rusqlite::Row| -> rusqlite::Result<ChatHistoryEntry> {
        Ok(ChatHistoryEntry {
            id: row.get(0)?,
            tool_id: row.get(1)?,
            question: row.get(2)?,
            answer: row.get(3)?,
            summary: row.get(4)?,
            created_at: row.get(5)?,
        })
    };

    if let Some(tid) = tool_id {
        let mut stmt = conn.prepare(
            "SELECT id, tool_id, question, answer, summary, created_at
             FROM chat_history WHERE tool_id = ?1
             ORDER BY created_at DESC LIMIT ?2"
        )?;
        let entries = stmt.query_map(params![tid, limit], map_row)?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(entries)
    } else {
        let mut stmt = conn.prepare(
            "SELECT id, tool_id, question, answer, summary, created_at
             FROM chat_history ORDER BY created_at DESC LIMIT ?1"
        )?;
        let entries = stmt.query_map(params![limit], map_row)?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(entries)
    }
}

pub fn update_chat_summary(conn: &Connection, id: i64, summary: &str) -> rusqlite::Result<()> {
    conn.execute(
        "UPDATE chat_history SET summary = ?1 WHERE id = ?2",
        params![summary, id],
    )?;
    Ok(())
}

pub fn delete_chat_history_entry(conn: &Connection, id: i64) -> rusqlite::Result<()> {
    conn.execute("DELETE FROM chat_history WHERE id = ?1", params![id])?;
    Ok(())
}

pub fn clear_chat_history(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute("DELETE FROM chat_history", [])?;
    Ok(())
}

pub fn record_shown_batch(conn: &Connection, shortcut_ids: &[i64]) -> rusqlite::Result<()> {
    let tx = conn.unchecked_transaction()?;
    for id in shortcut_ids {
        tx.execute(
            "INSERT INTO user_progress (shortcut_id, times_shown, last_shown, mastery)
             VALUES (?1, 1, datetime('now'), 0.0)
             ON CONFLICT(shortcut_id) DO UPDATE SET times_shown = times_shown + 1, last_shown = datetime('now')",
            params![id],
        )?;
    }
    tx.commit()?;
    Ok(())
}
