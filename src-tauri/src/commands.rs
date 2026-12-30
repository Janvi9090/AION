use crate::models::{NewTask, Task};
use chrono::Utc;
use sqlx::SqlitePool;
use tauri::State;
use uuid::Uuid;

#[tauri::command]
pub async fn create_task(
    pool: State<'_, SqlitePool>,
    task: NewTask,
) -> Result<Task, String> {
    let id = Uuid::new_v4().to_string();
    let created_at = Utc::now().to_rfc3339();
    let priority = task.priority.unwrap_or(1);

    sqlx::query(
        "INSERT INTO tasks (id, title, description, category_id, priority, due_date, completed, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)",
    )
    .bind(&id)
    .bind(&task.title)
    .bind(&task.description)
    .bind(&task.category_id)
    .bind(priority)
    .bind(&task.due_date)
    .bind(&created_at)
    .execute(pool.inner())
    .await
    .map_err(|e| e.to_string())?;

    let inserted = sqlx::query_as::<_, Task>("SELECT * FROM tasks WHERE id = ?")
        .bind(&id)
        .fetch_one(pool.inner())
        .await
        .map_err(|e| e.to_string())?;

    Ok(inserted)
}

#[tauri::command]
pub async fn get_tasks(pool: State<'_, SqlitePool>) -> Result<Vec<Task>, String> {
    sqlx::query_as::<_, Task>("SELECT * FROM tasks ORDER BY created_at DESC")
        .fetch_all(pool.inner())
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn complete_task(pool: State<'_, SqlitePool>, id: String) -> Result<Task, String> {
    let completed_at = chrono::Utc::now().to_rfc3339();

    sqlx::query("UPDATE tasks SET completed = 1, completed_at = ? WHERE id = ?")
        .bind(&completed_at)
        .bind(&id)
        .execute(pool.inner())
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query_as::<_, Task>("SELECT * FROM tasks WHERE id = ?")
        .bind(&id)
        .fetch_one(pool.inner())
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn uncomplete_task(pool: State<'_, SqlitePool>, id: String) -> Result<Task, String> {
    sqlx::query("UPDATE tasks SET completed = 0, completed_at = NULL WHERE id = ?")
        .bind(&id)
        .execute(pool.inner())
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query_as::<_, Task>("SELECT * FROM tasks WHERE id = ?")
        .bind(&id)
        .fetch_one(pool.inner())
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn delete_task(pool: State<'_, SqlitePool>, id: String) -> Result<(), String> {
    sqlx::query("DELETE FROM tasks WHERE id = ?")
        .bind(&id)
        .execute(pool.inner())
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}
#[tauri::command]
pub async fn update_priority(
    pool: State<'_, SqlitePool>,
    id: String,
    priority: i64,
) -> Result<Task, String> {
    sqlx::query("UPDATE tasks SET priority = ? WHERE id = ?")
        .bind(priority)
        .bind(&id)
        .execute(pool.inner())
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query_as::<_, Task>("SELECT * FROM tasks WHERE id = ?")
        .bind(&id)
        .fetch_one(pool.inner())
        .await
        .map_err(|e| e.to_string())
}

use tauri::{LogicalSize, Size};
#[tauri::command]
pub async fn set_panel_state(window: tauri::Window, expanded: bool) -> Result<(), String> {
    let size = if expanded {
        LogicalSize::new(800.0, 600.0)
    } else {
        LogicalSize::new(64.0, 64.0)
    };

    window.set_resizable(true).map_err(|e| e.to_string())?;
    window
        .set_size(Size::Logical(size))
        .map_err(|e| e.to_string())?;
    window.set_resizable(false).map_err(|e| e.to_string())?;

    Ok(())
}