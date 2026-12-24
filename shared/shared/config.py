import os
from dataclasses import dataclass
from urllib.parse import quote


def build_amqp_url(
    host: str,
    port: int,
    user: str,
    password: str,
    vhost: str,
) -> str:
    return (
        f"amqp://{quote(user, safe='')}:"
        f"{quote(password, safe='')}@{host}:{port}/"
        f"{quote(vhost, safe='')}"
    )


@dataclass(frozen=True, slots=True)
class RabbitMQSettings:
    host: str
    port: int
    user: str
    password: str
    vhost: str

    @property
    def url(self) -> str:
        return build_amqp_url(
            host=self.host,
            port=self.port,
            user=self.user,
            password=self.password,
            vhost=self.vhost,
        )

    @classmethod
    def from_env(cls) -> "RabbitMQSettings":
        return cls(
            host=os.environ["RABBITMQ_HOST"],
            port=int(os.getenv("RABBITMQ_PORT", "5672")),
            user=os.environ["RABBITMQ_USER"],
            password=os.environ["RABBITMQ_PASSWORD"],
            vhost=os.getenv("RABBITMQ_VHOST", "/"),
        )


@dataclass(frozen=True, slots=True)
class SMTPSettings:
    host: str
    port: int
    user: str | None
    password: str | None
    sender: str
    reply_to: str | None
    use_tls: bool
    use_ssl: bool

    @classmethod
    def from_env(cls) -> "SMTPSettings":
        return cls(
            host=os.environ["SMTP_HOST"],
            port=int(os.getenv("SMTP_PORT", "587")),
            user=os.getenv("SMTP_USER") or None,
            password=os.getenv("SMTP_PASSWORD") or None,
            sender=os.environ["EMAIL_FROM"],
            reply_to=os.getenv("EMAIL_REPLY_TO") or None,
            use_tls=os.getenv("SMTP_TLS", "true").lower() == "true",
            use_ssl=os.getenv("SMTP_SSL", "false").lower() == "true",
        )
