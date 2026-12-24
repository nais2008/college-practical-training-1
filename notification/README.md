# Notification Worker

Асинхронный воркер, который слушает очередь событий в **RabbitMQ** и отправляет email-уведомления по **SMTP** (успешная авторизация, изменение статуса заявки).

## Ручной запуск

### Требования

- Python `>= 3.11`
- [`uv`](https://docs.astral.sh/uv/)
- Запущенные RabbitMQ и SMTP-сервер (например, локальный Mailpit на порту `1025`)

### 1. Установка зависимостей

```bash
cd notification
uv sync
```

### 2. Переменные окружения

Воркер читает переменные окружения напрямую из процесса. Укажите нужные значения перед запуском (в локальной разработке вместо `mailpit` обычно указывается `localhost`):

| Переменная | По умолчанию | Обязательная | Описание |
| --- | --- | --- | --- |
| `RABBITMQ_HOST` | — | да | Хост RabbitMQ |
| `RABBITMQ_PORT` | `5672` | нет | Порт RabbitMQ |
| `RABBITMQ_USER` | — | да | Пользователь RabbitMQ |
| `RABBITMQ_PASSWORD` | — | да | Пароль RabbitMQ |
| `RABBITMQ_VHOST` | `/` | нет | Virtual host RabbitMQ |
| `SMTP_HOST` | — | да | Хост SMTP-сервера |
| `SMTP_PORT` | `587` | нет | Порт SMTP (`1025` для Mailpit) |
| `SMTP_USER` | пусто | нет | Логин SMTP |
| `SMTP_PASSWORD` | пусто | нет | Пароль SMTP |
| `SMTP_TLS` | `true` | нет | Использовать STARTTLS (`false` для Mailpit) |
| `SMTP_SSL` | `false` | нет | Использовать SSL |
| `EMAIL_FROM` | — | да | Адрес отправителя |
| `EMAIL_REPLY_TO` | пусто | нет | Адрес для ответа |

Пример для bash/zsh (с локальным RabbitMQ и Mailpit):

```bash
export RABBITMQ_HOST=localhost
export RABBITMQ_PORT=5672
export RABBITMQ_USER=guest
export RABBITMQ_PASSWORD=guest
export RABBITMQ_VHOST=/
export SMTP_HOST=localhost
export SMTP_PORT=1025
export SMTP_TLS=false
export SMTP_SSL=false
export EMAIL_FROM=service-desk@example.local
```

Пример для Windows PowerShell:

```powershell
$env:RABBITMQ_HOST="localhost"
$env:RABBITMQ_PORT="5672"
$env:RABBITMQ_USER="guest"
$env:RABBITMQ_PASSWORD="guest"
$env:RABBITMQ_VHOST="/"
$env:SMTP_HOST="localhost"
$env:SMTP_PORT="1025"
$env:SMTP_TLS="false"
$env:SMTP_SSL="false"
$env:EMAIL_FROM="service-desk@example.local"
```

### 3. Запуск воркера

```bash
uv run python -m notification.worker
```

## Проверки

```bash
cd notification
uv run pytest -q
uv run ruff check .
uv run ruff format --check .
```
