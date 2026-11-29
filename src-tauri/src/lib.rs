// 律助理 · Tauri 2 库入口
// 最小实现：默认 Builder + generate_context，不注册额外插件。
// 如需 shell / fs 等能力，按 Tauri 2 当前文档在 capabilities 里加权限，不要在这里手写。
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_title("律助理");
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
