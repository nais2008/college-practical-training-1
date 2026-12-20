from shared.events import NotificationEvent, NotificationEventType


def test_notification_event_round_trip():
    event = NotificationEvent.create(
        event_type=NotificationEventType.LOGIN_SUCCEEDED,
        recipient="user@example.com",
        payload={"user_id": 42},
    )

    restored = NotificationEvent.from_bytes(event.to_bytes())

    assert restored.event_id == event.event_id
    assert restored.event_type == NotificationEventType.LOGIN_SUCCEEDED
    assert restored.recipient == "user@example.com"
    assert restored.payload == {"user_id": 42}
