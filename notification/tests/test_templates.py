from shared.events import NotificationEvent, NotificationEventType

from notification.templates import render_event


def test_status_email_escapes_ticket_name():
    event = NotificationEvent.create(
        event_type=NotificationEventType.TICKET_STATUS_CHANGED,
        recipient="author@example.com",
        payload={
            "ticket_id": 7,
            "ticket_name": '<script>alert("x")</script>',
            "old_status": "new",
            "new_status": "in_work",
        },
    )

    content = render_event(event)

    assert "&lt;script&gt;" in content.html
    assert "<script>" not in content.html
    assert "В работе" in content.text


def test_login_email_has_html_and_plain_text_bodies():
    event = NotificationEvent.create(
        event_type=NotificationEventType.LOGIN_SUCCEEDED,
        recipient="user@example.com",
        payload={"user_id": 42},
    )

    content = render_event(event)

    assert "Вход в аккаунт" in content.html
    assert "выполнили вход" in content.text
