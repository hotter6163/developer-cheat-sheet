use tauri::Emitter;
use tauri::State;

use crate::commands::shortcuts::DbState;
use crate::config;
use crate::db::queries;
use crate::llm::{client, prompt};

#[tauri::command]
pub async fn ask_llm(
    app: tauri::AppHandle,
    db: State<'_, DbState>,
    tool_id: String,
    question: String,
) -> Result<(), String> {
    // 1. Load config and get API key
    let config = config::load_config();
    let api_key = config
        .llm
        .api_key
        .ok_or_else(|| {
            "API key is not configured. Please set your API key in Settings.".to_string()
        })?;

    // 2. Get shortcuts from DB (release lock quickly)
    let shortcuts = {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        queries::get_shortcuts(&conn, &tool_id).map_err(|e| e.to_string())?
    };

    // 3. Build prompt
    let system_prompt = prompt::build_system_prompt(&tool_id, &shortcuts);

    // 4. Stream LLM request
    let full_text = client::stream_chat(&app, &api_key, &config.llm.model, &system_prompt, &question)
        .await
        .map_err(|e| {
            let _ = app.emit(
                "llm-error",
                client::LlmError {
                    message: e.clone(),
                },
            );
            e
        })?;

    // 5. Save to chat history (skip if empty response)
    let history_id = if !full_text.trim().is_empty() {
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        let id = queries::insert_chat_history(&conn, &tool_id, &question, &full_text, None)
            .map_err(|e| e.to_string())?;
        Some(id)
    } else {
        None
    };

    // 6. Emit llm-done with history_id
    let _ = app.emit(
        "llm-done",
        client::LlmDone {
            full_text,
            history_id,
        },
    );

    Ok(())
}

#[tauri::command]
pub async fn generate_summary(
    db: State<'_, DbState>,
    history_id: i64,
    question: String,
) -> Result<String, String> {
    // 1. Load config and get API key
    let config = config::load_config();
    let api_key = config.llm.api_key.ok_or_else(|| "API key not configured".to_string())?;

    // 2. Build summary prompt and make non-streaming request
    let summary_prompt = prompt::build_summary_prompt(&question);

    let client = reqwest::Client::new();
    let body = serde_json::json!({
        "model": config.llm.model,
        "max_tokens": 50,
        "messages": [
            {"role": "user", "content": summary_prompt}
        ]
    });

    let response = client
        .post("https://api.anthropic.com/v1/messages")
        .header("x-api-key", &api_key)
        .header("anthropic-version", "2023-06-01")
        .header("content-type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Network error: {}", e))?;

    if !response.status().is_success() {
        // Fallback: first 30 chars of question
        let fallback = question.chars().take(30).collect::<String>();
        let conn = db.0.lock().map_err(|e| e.to_string())?;
        queries::update_chat_summary(&conn, history_id, &fallback).map_err(|e| e.to_string())?;
        return Ok(fallback);
    }

    let json: serde_json::Value = response.json().await.map_err(|e| e.to_string())?;
    let summary = json["content"][0]["text"]
        .as_str()
        .unwrap_or("")
        .trim()
        .to_string();

    let summary = if summary.is_empty() {
        question.chars().take(30).collect::<String>()
    } else {
        summary
    };

    // Save summary to DB
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    queries::update_chat_summary(&conn, history_id, &summary).map_err(|e| e.to_string())?;

    Ok(summary)
}
