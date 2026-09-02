
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct Task {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub category_id: Option<String>,
    pub priority: i64,
    pub due_date: Option<String>,
    pub completed: i64,
    pub completed_at: Option<String>,
    pub created_at: String,
    pub reminder_at: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct NewTask {
    pub title: String,
    pub description: Option<String>,
    pub category_id: Option<String>,
    pub priority: Option<i64>,
    pub due_date: Option<String>,
}
