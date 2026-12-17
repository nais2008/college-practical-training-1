import typing
from enum import StrEnum
from pathlib import Path
from urllib.parse import quote

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

if typing.TYPE_CHECKING:
    from app.web.app import Application

__all__ = ["BASE_DIR", "Config", "setup_config"]

BASE_DIR = Path(__file__).resolve().parents[2]


class Environment(StrEnum):
    DEV = "DEV"
    TEST = "TEST"
    PROD = "PROD"


class Config(BaseSettings):
    model_config = SettingsConfigDict(
        env_file="../.env",
        env_file_encoding="UTF-8",
        case_sensitive=False,
        extra="ignore",
    )

    db_host: str = Field(alias="DB_HOST")
    db_port: int = Field(alias="DB_PORT")
    db_name: str = Field(alias="DB_NAME")
    db_user: str = Field(alias="DB_USER")
    db_password: str = Field(alias="DB_PASSWORD")

    rabbitmq_host: str = Field(alias="RABBITMQ_HOST")
    rabbitmq_port: int = Field(alias="RABBITMQ_PORT", default=5672)
    rabbitmq_user: str = Field(alias="RABBITMQ_USER")
    rabbitmq_password: str = Field(alias="RABBITMQ_PASSWORD")
    rabbitmq_vhost: str = Field(alias="RABBITMQ_VHOST", default="/")

    app_host: str = Field(alias="API_HOST", default="0.0.0.0")
    app_port: int = Field(alias="API_PORT", default=8080)

    env: Environment = Field(alias="ENV")

    @property
    def redis_url(self) -> str:
        auth = f":{self.redis_password}@" if self.redis_password else ""

        return (
            f"redis://{auth}{self.redis_host}:{self.redis_port}/{self.redis_db}"
        )

    @property
    def postgres_url(self) -> str:
        return (
            f"postgresql+asyncpg://"
            f"{self.db_user}:{self.db_password}"
            f"@{self.db_host}:{self.db_port}"
            f"/{self.db_name}"
        )


    @property
    def rabbitmq_url(self) -> str:
        return (
            f"amqp://{quote(self.rabbitmq_user, safe='')}:"
            f"{quote(self.rabbitmq_password, safe='')}"
            f"@{self.rabbitmq_host}:{self.rabbitmq_port}/"
            f"{quote(self.rabbitmq_vhost, safe='')}"
        )

    @property
    def is_dev(self) -> bool:
        return self.env == Environment.DEV

    @property
    def is_test(self) -> bool:
        return self.env == Environment.TEST

    @property
    def is_prod(self) -> bool:
        return self.env == Environment.PROD


def setup_config(app: "Application"):
    app.config = Config()
