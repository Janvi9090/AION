mod db;
mod models;
mod commands;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_handle = app.handle().clone();
            let app_data_dir = app_handle
                .path()
                .app_data_dir()
                .expect("failed to resolve app data dir");

            tauri::async_runtime::block_on(async move {
                let pool = db::init_db(app_data_dir)
                    .await
                    .expect("failed to initialize database");
                app_handle.manage(pool);
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::create_task,
            commands::get_tasks,
            commands::complete_task,
            commands::uncomplete_task,
            commands::delete_task,
            commands::update_priority,
            commands::set_panel_state
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}