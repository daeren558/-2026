// 律助理 · Tauri 2 后端入口（桌面壳，只负责开窗口、加载 dist/，不跑模型）
// 模型调用由前端直接发 HTTP 到本地模型地址，不经过 Rust 后端。
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    lu_zhushou_lib::run();
}
