use super::ActiveTool;

pub fn detect_tool_from_command(command: &str) -> ActiveTool {
    let cmd = command.to_lowercase();
    if cmd.contains("nvim") || cmd.contains("neovim") {
        ActiveTool::Neovim { mode: None, buffer_name: None }
    } else if cmd.contains("lazygit") {
        ActiveTool::Lazygit { panel: None }
    } else if cmd == "tmux" {
        ActiveTool::Tmux
    } else if cmd.contains("zsh") || cmd.contains("bash") || cmd.contains("fish") {
        ActiveTool::Shell { cwd: None }
    } else {
        ActiveTool::Unknown
    }
}
