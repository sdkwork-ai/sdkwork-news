use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::Json;
use serde::Deserialize;
use serde_json::{json, Value};
use sqlx::Row;
use std::sync::Arc;

use sdkwork_routes_news_open_api::api_response::success_cursor_items;

#[derive(Deserialize)]
pub struct ListParams {
    pub category_id: Option<String>,
    pub q: Option<String>,
    pub status: Option<String>,
    pub page_size: Option<i64>,
    pub cursor: Option<String>,
}

pub async fn list_items(
    State(state): State<Arc<sdkwork_routes_news_open_api::state::NewsHttpState>>,
    Query(params): Query<ListParams>,
) -> Json<Value> {
    let page_size = page_size(params.page_size);
    if params
        .status
        .as_deref()
        .is_some_and(|status| status != "published")
    {
        return success_cursor_items(Vec::new(), page_size, false, None);
    }
    let offset = parse_offset(params.cursor.as_deref());
    match fetch_published_items(
        &state.pool,
        params.category_id.as_deref(),
        params.q.as_deref(),
        None,
        offset,
        page_size,
    )
    .await
    {
        Ok(rows) => public_page(rows, page_size, offset),
        Err(error) => {
            tracing::error!(%error, "Failed to list published news items");
            success_cursor_items(Vec::new(), page_size, false, None)
        }
    }
}

pub async fn get_item(
    State(state): State<Arc<sdkwork_routes_news_open_api::state::NewsHttpState>>,
    Path(item_id): Path<String>,
) -> (StatusCode, Json<Value>) {
    published_item_response(&state, "id", &item_id).await
}

pub async fn get_item_by_slug(
    State(state): State<Arc<sdkwork_routes_news_open_api::state::NewsHttpState>>,
    Path(slug): Path<String>,
) -> (StatusCode, Json<Value>) {
    published_item_response(&state, "slug", &slug).await
}

pub async fn list_categories(
    State(state): State<Arc<sdkwork_routes_news_open_api::state::NewsHttpState>>,
    Query(params): Query<ListParams>,
) -> Json<Value> {
    let page_size = page_size(params.page_size);
    let offset = parse_offset(params.cursor.as_deref());
    let result = sqlx::query(
        "SELECT id, tenant_id, slug, title, description, priority, enabled
         FROM news_category
         WHERE enabled = TRUE
         ORDER BY priority ASC, title ASC, id ASC
         LIMIT $1 OFFSET $2",
    )
    .bind(page_size + 1)
    .bind(offset)
    .fetch_all(&state.pool)
    .await;

    match result {
        Ok(rows) => {
            let categories: Vec<Value> = rows
                .iter()
                .map(|row| {
                    json!({
                        "id": row.get::<String, _>("id"),
                        "tenantId": row.get::<String, _>("tenant_id"),
                        "slug": row.get::<String, _>("slug"),
                        "title": row.get::<String, _>("title"),
                        "description": row.get::<Option<String>, _>("description"),
                        "priority": row.get::<i32, _>("priority"),
                        "enabled": row.get::<bool, _>("enabled"),
                    })
                })
                .collect();
            public_page(categories, page_size, offset)
        }
        Err(e) => {
            tracing::error!("Failed to list categories: {}", e);
            success_cursor_items(Vec::new(), page_size, false, None)
        }
    }
}

pub async fn list_channels(
    State(state): State<Arc<sdkwork_routes_news_open_api::state::NewsHttpState>>,
    Query(params): Query<ListParams>,
) -> Json<Value> {
    let page_size = page_size(params.page_size);
    let offset = parse_offset(params.cursor.as_deref());
    let result = sqlx::query(
        "SELECT id, tenant_id, slug, title, description, channel_type, status, priority
         FROM news_channel
         WHERE status = 'active' AND deleted_at IS NULL
         ORDER BY priority ASC, title ASC, id ASC
         LIMIT $1 OFFSET $2",
    )
    .bind(page_size + 1)
    .bind(offset)
    .fetch_all(&state.pool)
    .await;

    match result {
        Ok(rows) => {
            let channels: Vec<Value> = rows
                .iter()
                .map(|row| {
                    json!({
                        "id": row.get::<String, _>("id"),
                        "tenantId": row.get::<String, _>("tenant_id"),
                        "slug": row.get::<String, _>("slug"),
                        "title": row.get::<String, _>("title"),
                        "description": row.get::<Option<String>, _>("description"),
                        "type": row.get::<String, _>("channel_type"),
                        "status": row.get::<String, _>("status"),
                        "priority": row.get::<i32, _>("priority"),
                    })
                })
                .collect();
            public_page(channels, page_size, offset)
        }
        Err(error) => {
            tracing::error!(%error, "Failed to list active news channels");
            success_cursor_items(Vec::new(), page_size, false, None)
        }
    }
}

pub async fn list_related(
    State(state): State<Arc<sdkwork_routes_news_open_api::state::NewsHttpState>>,
    Path(item_id): Path<String>,
    Query(params): Query<ListParams>,
) -> Json<Value> {
    let page_size = page_size(params.page_size);
    let offset = parse_offset(params.cursor.as_deref());
    let category_id = sqlx::query_scalar::<_, String>(
        "SELECT category_id FROM news_item
         WHERE id = $1 AND status = 'published' AND archived_at IS NULL",
    )
    .bind(&item_id)
    .fetch_optional(&state.pool)
    .await;
    let Ok(Some(category_id)) = category_id else {
        return success_cursor_items(Vec::new(), page_size, false, None);
    };
    match fetch_published_items(
        &state.pool,
        Some(&category_id),
        None,
        Some(&item_id),
        offset,
        page_size,
    )
    .await
    {
        Ok(rows) => public_page(rows, page_size, offset),
        Err(error) => {
            tracing::error!(%error, %item_id, "Failed to list related news items");
            success_cursor_items(Vec::new(), page_size, false, None)
        }
    }
}

pub async fn list_trending(
    State(state): State<Arc<sdkwork_routes_news_open_api::state::NewsHttpState>>,
    Query(params): Query<ListParams>,
) -> Json<Value> {
    let page_size = page_size(params.page_size);
    let offset = parse_offset(params.cursor.as_deref());
    match fetch_published_items(&state.pool, None, None, None, offset, page_size).await {
        Ok(rows) => public_page(rows, page_size, offset),
        Err(error) => {
            tracing::error!(%error, "Failed to list trending news items");
            success_cursor_items(Vec::new(), page_size, false, None)
        }
    }
}

#[derive(Deserialize)]
pub struct SearchParams {
    pub q: Option<String>,
    pub cursor: Option<String>,
    pub page_size: Option<i64>,
}

pub async fn search(
    State(state): State<Arc<sdkwork_routes_news_open_api::state::NewsHttpState>>,
    Query(params): Query<SearchParams>,
) -> Json<Value> {
    let page_size = page_size(params.page_size);
    let offset = parse_offset(params.cursor.as_deref());
    let Some(query) = params
        .q
        .as_deref()
        .map(str::trim)
        .filter(|value| !value.is_empty())
    else {
        return success_cursor_items(Vec::new(), page_size, false, None);
    };
    match fetch_published_items(&state.pool, None, Some(query), None, offset, page_size).await {
        Ok(rows) => public_page(
            rows.into_iter()
                .map(|item| json!({ "item": item, "score": 1.0 }))
                .collect(),
            page_size,
            offset,
        ),
        Err(error) => {
            tracing::error!(%error, %query, "Failed to search published news items");
            success_cursor_items(Vec::new(), page_size, false, None)
        }
    }
}

fn page_size(requested: Option<i64>) -> i64 {
    requested.unwrap_or(20).clamp(1, 100)
}

fn parse_offset(cursor: Option<&str>) -> i64 {
    cursor
        .and_then(|value| value.trim().parse::<i64>().ok())
        .filter(|value| *value >= 0)
        .unwrap_or(0)
}

fn public_page(mut rows: Vec<Value>, page_size: i64, offset: i64) -> Json<Value> {
    let has_more = rows.len() > page_size as usize;
    rows.truncate(page_size as usize);
    let next_cursor = has_more.then(|| (offset + page_size).to_string());
    success_cursor_items(rows, page_size, has_more, next_cursor)
}

fn map_news_item(row: &sqlx::postgres::PgRow) -> Value {
    let body = row.get::<Option<String>, _>("body");
    let mut item = json!({
        "id": row.get::<String, _>("id"),
        "tenantId": row.get::<String, _>("tenant_id"),
        "categoryId": row.get::<String, _>("category_id"),
        "slug": row.get::<String, _>("slug"),
        "title": row.get::<String, _>("title"),
        "summary": row.get::<String, _>("summary"),
        "status": row.get::<String, _>("status"),
        "authorName": row.get::<Option<String>, _>("author_name"),
        "featured": row.get::<bool, _>("featured"),
        "priority": row.get::<i32, _>("priority"),
        "estimatedReadMinutes": row.get::<i32, _>("estimated_read_minutes"),
        "publishedAt": row.get::<Option<String>, _>("published_at"),
        "updatedAt": row.get::<String, _>("updated_at"),
    });
    if let Some(body) = body {
        item["body"] = Value::String(body);
    }
    item
}

async fn fetch_published_items(
    pool: &sqlx::PgPool,
    category_id: Option<&str>,
    query: Option<&str>,
    exclude_id: Option<&str>,
    offset: i64,
    page_size: i64,
) -> Result<Vec<Value>, sqlx::Error> {
    let rows = sqlx::query(
        r#"
        SELECT id, tenant_id, category_id, slug, title, summary, status, author_name,
               featured, priority, estimated_read_minutes, published_at, updated_at,
               NULL::text AS body
        FROM news_item
        WHERE status = 'published' AND archived_at IS NULL
          AND ($1::text IS NULL OR category_id = $1)
          AND (
            $2::text IS NULL
            OR title ILIKE ('%' || $2 || '%')
            OR summary ILIKE ('%' || $2 || '%')
          )
          AND ($3::text IS NULL OR id <> $3)
        ORDER BY published_at DESC NULLS LAST, priority ASC, id DESC
        LIMIT $4 OFFSET $5
        "#,
    )
    .bind(category_id)
    .bind(query)
    .bind(exclude_id)
    .bind(page_size + 1)
    .bind(offset)
    .fetch_all(pool)
    .await?;
    Ok(rows.iter().map(map_news_item).collect())
}

async fn published_item_response(
    state: &sdkwork_routes_news_open_api::state::NewsHttpState,
    column: &str,
    value: &str,
) -> (StatusCode, Json<Value>) {
    let sql = if column == "slug" {
        r#"
        SELECT i.id, i.tenant_id, i.category_id, i.slug, i.title, i.summary, i.status,
               i.author_name, i.featured, i.priority, i.estimated_read_minutes,
               i.published_at, i.updated_at, b.body_markdown AS body
        FROM news_item i
        LEFT JOIN news_item_body b ON b.item_id = i.id
        WHERE i.slug = $1 AND i.status = 'published' AND i.archived_at IS NULL
        "#
    } else {
        r#"
        SELECT i.id, i.tenant_id, i.category_id, i.slug, i.title, i.summary, i.status,
               i.author_name, i.featured, i.priority, i.estimated_read_minutes,
               i.published_at, i.updated_at, b.body_markdown AS body
        FROM news_item i
        LEFT JOIN news_item_body b ON b.item_id = i.id
        WHERE i.id = $1 AND i.status = 'published' AND i.archived_at IS NULL
        "#
    };
    let row = sqlx::query(sql)
        .bind(value)
        .fetch_optional(&state.pool)
        .await;
    let row = match row {
        Ok(Some(row)) => row,
        Ok(None) => {
            return (
                StatusCode::NOT_FOUND,
                problem_detail(
                    StatusCode::NOT_FOUND,
                    40401,
                    "Published news item was not found.",
                ),
            );
        }
        Err(error) => {
            tracing::error!(%error, %value, "Failed to retrieve published news item");
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                problem_detail(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    50001,
                    "Published news item could not be loaded.",
                ),
            );
        }
    };
    let item_id = row.get::<String, _>("id");
    let tags = sqlx::query_scalar::<_, String>(
        "SELECT t.title
         FROM news_item_tag it
         JOIN news_tag t ON t.id = it.tag_id
         WHERE it.item_id = $1
         ORDER BY t.title ASC",
    )
    .bind(&item_id)
    .fetch_all(&state.pool)
    .await;
    let mut item = map_news_item(&row);
    match tags {
        Ok(tags) if !tags.is_empty() => item["tags"] = json!(tags),
        Ok(_) => {}
        Err(error) => tracing::warn!(%error, %item_id, "Failed to load news item tags"),
    }
    (
        StatusCode::OK,
        Json(json!({
            "code": 0,
            "data": { "item": item },
            "traceId": uuid::Uuid::new_v4().to_string(),
        })),
    )
}

fn problem_detail(status: StatusCode, code: i32, detail: &str) -> Json<Value> {
    Json(json!({
        "type": "about:blank",
        "title": status.canonical_reason().unwrap_or("News request failed"),
        "status": status.as_u16(),
        "detail": detail,
        "code": code,
        "traceId": uuid::Uuid::new_v4().to_string(),
    }))
}

#[derive(Deserialize)]
pub struct FeedParams {
    pub page_size: Option<i64>,
    pub cursor: Option<String>,
}

pub async fn list_channel_feed(
    State(state): State<Arc<sdkwork_routes_news_open_api::state::NewsHttpState>>,
    Path(channel_id): Path<String>,
    Query(params): Query<FeedParams>,
) -> Json<Value> {
    let limit = page_size(params.page_size);
    match sdkwork_routes_news_open_api::feed_pages::list_channel_feed_page(
        &state.pool,
        &channel_id,
        params.cursor,
        limit,
    )
    .await
    {
        Ok(page) => wrap_cursor_page(page, limit),
        Err(error) => {
            tracing::error!("Failed to list channel feed: {}", error);
            success_cursor_items(Vec::new(), limit, false, None)
        }
    }
}

fn wrap_cursor_page(page: Value, page_size: i64) -> Json<Value> {
    let items = page
        .get("items")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let info = page.get("pageInfo");
    let has_more = info
        .and_then(|value| value.get("hasMore"))
        .and_then(Value::as_bool)
        .unwrap_or(false);
    let next_cursor = info
        .and_then(|value| value.get("nextCursor"))
        .and_then(Value::as_str)
        .map(str::to_owned);
    success_cursor_items(items, page_size, has_more, next_cursor)
}
