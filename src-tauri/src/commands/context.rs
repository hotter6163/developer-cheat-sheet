use crate::context::{self, TerminalContext};

#[tauri::command]
pub fn get_context() -> TerminalContext {
    context::detect_context()
}
