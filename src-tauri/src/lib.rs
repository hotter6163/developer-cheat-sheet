mod commands;
mod config;
mod context;
mod db;

use commands::shortcuts::DbState;
use std::sync::Mutex;
use tauri::Manager;
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let conn = db::init_db().expect("Failed to initialize database");

    let count: i64 = conn
        .query_row("SELECT COUNT(*) FROM shortcuts", [], |row| row.get(0))
        .unwrap_or(0);

    if count == 0 {
        let possible_dirs = vec![
            // dev mode: CWD is project root
            std::env::current_dir()
                .unwrap_or_default()
                .join("data")
                .join("shortcuts"),
            // dev mode: CWD is src-tauri/
            std::env::current_dir()
                .unwrap_or_default()
                .join("..")
                .join("data")
                .join("shortcuts"),
            // release: next to executable
            std::env::current_exe()
                .ok()
                .and_then(|p| p.parent().map(|p| p.join("data").join("shortcuts")))
                .unwrap_or_default(),
            // release: macOS bundle Resources
            std::env::current_exe()
                .ok()
                .and_then(|p| {
                    p.parent()
                        .and_then(|p| p.parent())
                        .map(|p| p.join("Resources").join("data").join("shortcuts"))
                })
                .unwrap_or_default(),
        ];
        for dir in possible_dirs {
            if dir.exists() {
                if let Ok(imported) = db::importer::import_all_toml(&conn, &dir) {
                    println!("Imported {} total shortcuts from {:?}", imported, dir);
                    break;
                }
            }
        }
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .manage(DbState(Mutex::new(conn)))
        .invoke_handler(tauri::generate_handler![
            commands::context::get_context,
            commands::shortcuts::get_tools,
            commands::shortcuts::get_categories,
            commands::shortcuts::get_shortcuts,
            commands::shortcuts::search_shortcuts,
            commands::shortcuts::record_shortcut_shown,
            commands::shortcuts::record_shortcuts_shown,
            commands::settings::get_config,
            commands::settings::save_config,
        ])
        .setup(|app| {
            // Register global hotkey: Hyper+D = Cmd+Ctrl+Alt+Shift+D
            let shortcut = Shortcut::new(
                Some(Modifiers::SUPER | Modifiers::CONTROL | Modifiers::ALT | Modifiers::SHIFT),
                Code::KeyD,
            );

            app.global_shortcut().on_shortcut(shortcut, |app, _shortcut, event| {
                if event.state == tauri_plugin_global_shortcut::ShortcutState::Pressed {
                    if let Some(window) = app.get_webview_window("main") {
                        if window.is_visible().unwrap_or(false) {
                            let _ = window.hide();
                        } else {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                }
            })?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
