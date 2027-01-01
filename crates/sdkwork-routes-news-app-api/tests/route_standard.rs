use sdkwork_routes_news_app_api::{
    app_routes, gateway_route_manifest, is_public_read_operation, HttpMethod,
};
use sdkwork_web_core::RouteAuth;

#[test]
fn news_app_api_routes_use_only_app_prefix() {
    let routes = app_routes();
    assert_eq!(routes.len(), 40);
    assert!(routes
        .iter()
        .all(|route| route.path.starts_with("/app/v3/api/news")));
    assert!(routes.iter().all(|route| route.tag == "news"));
    assert!(routes.iter().all(|route| route.operation_id.contains('.')));
    assert!(routes.iter().any(|route| matches!(
        route.method,
        HttpMethod::Get
            | HttpMethod::Post
            | HttpMethod::Put
            | HttpMethod::Patch
            | HttpMethod::Delete
    )));
}

#[test]
fn public_news_reads_are_anonymous_while_account_operations_remain_protected() {
    let manifest = gateway_route_manifest();
    let route = |operation_id: &str| {
        manifest
            .routes()
            .iter()
            .find(|route| route.operation_id == operation_id)
            .unwrap_or_else(|| panic!("missing route {operation_id}"))
    };

    for operation_id in [
        "categories.list",
        "items.list",
        "items.retrieve",
        "items.bySlug.retrieve",
        "channels.list",
        "channels.feed.list",
        "items.related.list",
        "trending.list",
        "search.list",
    ] {
        assert!(is_public_read_operation(operation_id));
        assert_eq!(route(operation_id).auth, RouteAuth::Public);
    }

    for operation_id in ["feed.personalized.list", "favorites.list", "events.create"] {
        assert!(!is_public_read_operation(operation_id));
        assert_eq!(route(operation_id).auth, RouteAuth::DualToken);
    }
}
