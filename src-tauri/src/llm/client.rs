use futures_util::StreamExt;
use reqwest::Client;
use serde::Serialize;
use tauri::Emitter;

#[derive(Debug, Serialize, Clone)]
pub struct LlmChunk {
    pub text: String,
}

#[derive(Debug, Serialize, Clone)]
pub struct LlmDone {
    pub full_text: String,
    pub history_id: Option<i64>,
}

#[derive(Debug, Serialize, Clone)]
pub struct LlmError {
    pub message: String,
}

pub async fn stream_chat(
    app_handle: &tauri::AppHandle,
    api_key: &str,
    model: &str,
    system_prompt: &str,
    user_message: &str,
) -> Result<String, String> {
    let client = Client::new();

    let body = serde_json::json!({
        "model": model,
        "max_tokens": 1024,
        "stream": true,
        "system": system_prompt,
        "messages": [
            {"role": "user", "content": user_message}
        ]
    });

    let response = client
        .post("https://api.anthropic.com/v1/messages")
        .header("x-api-key", api_key)
        .header("anthropic-version", "2023-06-01")
        .header("content-type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Network error: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let error_body = response.text().await.unwrap_or_default();
        return Err(format!("API error ({}): {}", status, error_body));
    }

    let mut full_text = String::new();
    let mut stream = response.bytes_stream();
    let mut buffer = String::new();

    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| format!("Stream error: {}", e))?;
        let text = String::from_utf8_lossy(&chunk);
        buffer.push_str(&text);

        // SSE parse: events are separated by \n\n
        while let Some(pos) = buffer.find("\n\n") {
            let event_str = buffer[..pos].to_string();
            buffer = buffer[pos + 2..].to_string();

            for line in event_str.lines() {
                if let Some(data) = line.strip_prefix("data: ") {
                    if data == "[DONE]" {
                        continue;
                    }
                    if let Ok(json) = serde_json::from_str::<serde_json::Value>(data) {
                        if json["type"] == "content_block_delta" {
                            if let Some(delta_text) = json["delta"]["text"].as_str() {
                                full_text.push_str(delta_text);
                                let _ = app_handle.emit(
                                    "llm-chunk",
                                    LlmChunk {
                                        text: delta_text.to_string(),
                                    },
                                );
                            }
                        }
                    }
                }
            }
        }
    }

    Ok(full_text)
}
