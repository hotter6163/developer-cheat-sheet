use std::process::Command;

pub struct TmuxInfo {
    pub session_name: String,
    pub pane_command: String,
    pub pane_cwd: Option<String>,
}

pub fn get_tmux_info() -> Option<TmuxInfo> {
    let output = Command::new("tmux")
        .args(["display-message", "-p", "#{session_name}|||#{pane_current_command}|||#{pane_current_path}"])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let stdout = String::from_utf8_lossy(&output.stdout);
    let parts: Vec<&str> = stdout.trim().split("|||").collect();
    if parts.len() >= 2 {
        Some(TmuxInfo {
            session_name: parts[0].to_string(),
            pane_command: parts[1].to_string(),
            pane_cwd: parts.get(2).map(|s| s.to_string()),
        })
    } else {
        None
    }
}

pub fn capture_pane_content() -> Option<String> {
    let output = Command::new("tmux")
        .args(["capture-pane", "-p", "-S", "-50"])
        .output()
        .ok()?;
    if output.status.success() {
        Some(String::from_utf8_lossy(&output.stdout).to_string())
    } else {
        None
    }
}
