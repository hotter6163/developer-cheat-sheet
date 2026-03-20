pub mod tmux;
pub mod process;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type")]
pub enum ActiveTool {
    Neovim { mode: Option<String>, buffer_name: Option<String> },
    Lazygit { panel: Option<String> },
    Tmux,
    Ghostty,
    Shell { cwd: Option<String> },
    Unknown,
}

impl ActiveTool {
    pub fn tool_id(&self) -> &str {
        match self {
            ActiveTool::Neovim { .. } => "neovim",
            ActiveTool::Lazygit { .. } => "lazygit",
            ActiveTool::Tmux => "tmux",
            ActiveTool::Ghostty => "ghostty",
            ActiveTool::Shell { .. } | ActiveTool::Unknown => "tmux",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerminalContext {
    pub active_tool: ActiveTool,
    pub tool_id: String,
    pub tmux_session: Option<String>,
    pub pane_content: Option<String>,
    pub cwd: Option<String>,
}

pub fn detect_context() -> TerminalContext {
    if let Some(tmux_info) = tmux::get_tmux_info() {
        let active_tool = process::detect_tool_from_command(&tmux_info.pane_command);
        let tool_id = active_tool.tool_id().to_string();
        TerminalContext {
            active_tool,
            tool_id,
            tmux_session: Some(tmux_info.session_name),
            pane_content: tmux::capture_pane_content(),
            cwd: tmux_info.pane_cwd,
        }
    } else {
        TerminalContext {
            active_tool: ActiveTool::Ghostty,
            tool_id: "ghostty".to_string(),
            tmux_session: None,
            pane_content: None,
            cwd: None,
        }
    }
}
