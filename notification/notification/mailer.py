import asyncio
import smtplib
from email.message import EmailMessage
from email.utils import formatdate, make_msgid

from shared.config import SMTPSettings


class TemporaryMailError(Exception):
    """An SMTP error that may succeed on a later attempt."""


class PermanentMailError(Exception):
    """An SMTP error that will not succeed by retrying the same message."""


class SMTPMailer:
    def __init__(self, settings: SMTPSettings) -> None:
        self.settings = settings

    async def send(
        self,
        recipient: str,
        subject: str,
        text_body: str,
        html_body: str,
        *,
        event_id: str,
    ) -> None:
        message = EmailMessage()
        message["From"] = self.settings.sender
        message["To"] = recipient
        message["Subject"] = subject
        message["Date"] = formatdate(localtime=True)
        message["Message-ID"] = make_msgid(idstring=event_id)
        message["Auto-Submitted"] = "auto-generated"
        message["X-Auto-Response-Suppress"] = "All"

        if self.settings.reply_to:
            message["Reply-To"] = self.settings.reply_to

        message.set_content(text_body)
        message.add_alternative(html_body, subtype="html")

        try:
            await asyncio.to_thread(self._send_message, message)
        except smtplib.SMTPRecipientsRefused as exc:
            raise PermanentMailError(str(exc)) from exc
        except smtplib.SMTPDataError as exc:
            if 500 <= exc.smtp_code < 600:
                raise PermanentMailError(str(exc)) from exc

            raise TemporaryMailError(str(exc)) from exc
        except smtplib.SMTPResponseException as exc:
            if 500 <= exc.smtp_code < 600:
                raise PermanentMailError(str(exc)) from exc

            raise TemporaryMailError(str(exc)) from exc
        except (OSError, smtplib.SMTPException) as exc:
            raise TemporaryMailError(str(exc)) from exc

    def _send_message(self, message: EmailMessage) -> None:
        smtp_class = smtplib.SMTP_SSL if self.settings.use_ssl else smtplib.SMTP

        with smtp_class(
            self.settings.host,
            self.settings.port,
            timeout=30,
        ) as server:
            server.ehlo()

            if self.settings.use_tls and not self.settings.use_ssl:
                server.starttls()
                server.ehlo()

            if self.settings.user and self.settings.password:
                server.login(self.settings.user, self.settings.password)

            server.send_message(message)
