import html
from dataclasses import dataclass

from shared.events import NotificationEvent, NotificationEventType


@dataclass(frozen=True, slots=True)
class EmailContent:
    subject: str
    text: str
    html: str


STATUS_LABELS = {
    "new": "Новый",
    "in_work": "В работе",
    "checking": "На проверке",
    "rejected": "Отклонён",
    "closed": "Закрыт",
}


def render_event(event: NotificationEvent) -> EmailContent:
    if event.event_type == NotificationEventType.LOGIN_SUCCEEDED:
        return _render_login(event)

    if event.event_type == NotificationEventType.TICKET_STATUS_CHANGED:
        return _render_status_change(event)

    raise ValueError(f"Unsupported notification event: {event.event_type}")


def _render_login(event: NotificationEvent) -> EmailContent:
    subject = "[Service Desk] Выполнен вход в аккаунт"
    text = (
        "Здравствуйте!\n\n"
        "В ваш аккаунт Service Desk только что выполнили вход.\n\n"
        "Если это были не вы, смените пароль и обратитесь к администратору."
    )
    html_body = _layout(
        title="Вход в аккаунт",
        body=(
            "<p>В ваш аккаунт Service Desk только что выполнили вход.</p>"
            "<p>Если это были не вы, смените пароль и обратитесь к "
            "администратору.</p>"
        ),
    )
    return EmailContent(subject=subject, text=text, html=html_body)


def _render_status_change(event: NotificationEvent) -> EmailContent:
    payload = event.payload
    ticket_id = html.escape(str(payload["ticket_id"]))
    ticket_name = html.escape(str(payload["ticket_name"]))
    old_status = STATUS_LABELS.get(
        str(payload["old_status"]),
        str(payload["old_status"]),
    )
    new_status = STATUS_LABELS.get(
        str(payload["new_status"]),
        str(payload["new_status"]),
    )
    subject = f"[Service Desk] Статус тикета #{ticket_id} изменён"
    text = (
        f"Статус тикета #{ticket_id} «{payload['ticket_name']}» изменён.\n\n"
        f"Было: {old_status}\n"
        f"Стало: {new_status}"
    )
    html_body = _layout(
        title="Изменение статуса тикета",
        body=(
            f"<p>Статус тикета <strong>#{ticket_id}</strong> "
            f"«{ticket_name}» изменён.</p>"
            f"<p><strong>Было:</strong> {html.escape(old_status)}<br>"
            f"<strong>Стало:</strong> {html.escape(new_status)}</p>"
        ),
    )
    return EmailContent(subject=subject, text=text, html=html_body)


def _layout(*, title: str, body: str) -> str:
    safe_title = html.escape(title)
    return f"""<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{safe_title}</title>
  </head>
  <body style="margin:0;background:#f3f4f6;color:#111827;font-family:Arial,sans-serif">
    <div style="max-width:560px;margin:32px auto;padding:24px;background:#ffffff">
      <h1 style="font-size:22px;margin:0 0 20px;color:#1f2937">{safe_title}</h1>
      <div style="font-size:16px;line-height:1.55">{body}</div>
      <p style="margin:28px 0 0;color:#6b7280;font-size:12px">
        Это автоматическое сообщение Service Desk. Отвечать на него не нужно.
      </p>
    </div>
  </body>
</html>"""
