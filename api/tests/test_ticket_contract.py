import datetime
from types import SimpleNamespace

from aiohttp import web

from app.auth.models import AccountRole
from app.tickets.models import TicketStatus
from app.tickets.schemas import TicketEditSchema, TicketResponseSchema
from app.tickets.views import TicketStatusView
from app.users.schemas import UserFilterSchema
from app.web.mixins import AuthRequiredView
from app.web.routes import setup_routes


def test_new_routes_are_registered():
    app = web.Application()
    setup_routes(app)
    routes = {resource.canonical for resource in app.router.resources()}

    assert "/users" in routes
    assert "/tickets/{ticket_id}" in routes
    assert "/tickets/attachments/{attachment_id}" in routes


def test_user_filter_accepts_executor_role():
    assert UserFilterSchema().load({"role": "executor"}) == {"role": "executor"}


def test_ticket_edit_schema_contains_editable_fields():
    assert TicketEditSchema().load(
        {
            "name": "Updated subject",
            "text": "Updated description",
            "category_id": 4,
            "tag_ids": [2, 5],
        }
    ) == {
        "name": "Updated subject",
        "text": "Updated description",
        "category_id": 4,
        "tag_ids": [2, 5],
    }


def test_ticket_response_includes_emails_for_people_and_history():
    author = SimpleNamespace(email="author@example.com")
    executor = SimpleNamespace(email="executor@example.com")
    history_account = SimpleNamespace(email="admin@example.com")
    ticket = SimpleNamespace(
        id=1,
        name="VPN",
        text="Cannot connect",
        status=TicketStatus.NEW.value,
        priority="medium",
        image_path=None,
        category=SimpleNamespace(id=1, name="Access", description=None),
        tags=[SimpleNamespace(id=2, name="vpn")],
        author_id=10,
        author=author,
        executor_id=11,
        executor=executor,
        attachments=[],
        history=[
            SimpleNamespace(
                id=3,
                action="created",
                old_value=None,
                new_value="new",
                created_at=datetime.datetime.now(datetime.UTC),
                account_id=12,
                account=history_account,
            )
        ],
        created_at=datetime.datetime.now(datetime.UTC),
        updated_at=datetime.datetime.now(datetime.UTC),
    )

    data = TicketResponseSchema().dump(ticket)

    assert data["author_email"] == "author@example.com"
    assert data["executor_email"] == "executor@example.com"
    assert data["history"][0]["email"] == "admin@example.com"


def test_status_view_allows_authenticated_admins():
    assert issubclass(TicketStatusView, AuthRequiredView)
    assert AccountRole.ADMIN.value == "admin"
