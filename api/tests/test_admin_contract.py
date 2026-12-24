from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer
from aiohttp.web_exceptions import HTTPConflict

from app.web.middlewares import error_handling_middleware
from app.web.routes import setup_routes


def test_admin_routes_are_registered():
    app = web.Application()
    setup_routes(app)
    routes = {resource.canonical for resource in app.router.resources()}

    assert {
        "/audit",
        "/categories",
        "/categories/{category_id}",
        "/tags",
        "/tags/{tag_id}",
        "/users",
        "/users/{user_id}/role",
        "/tickets/{ticket_id}/assign",
        "/tickets/{ticket_id}/priority",
        "/tickets/{ticket_id}/status",
    } <= routes


async def test_error_middleware_keeps_conflict_details():
    def conflict(_request: web.Request):
        raise HTTPConflict(text="Cannot delete category with existing tickets")

    app = web.Application(middlewares=[error_handling_middleware])
    app.router.add_get("/conflict", conflict)

    async with TestClient(TestServer(app)) as client:
        response = await client.get("/conflict")

        assert response.status == 409
        payload = await response.json()
        assert payload["status"] == "conflict"
        assert payload["message"] == (
            "Cannot delete category with existing tickets"
        )
