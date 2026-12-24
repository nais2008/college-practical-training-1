# API (Service Desk Backend)

Backend-сервис на **aiohttp**, **SQLAlchemy (asyncpg)**, **Alembic**, **Marshmallow / Pydantic** и **aio-pika (RabbitMQ)**.

## Ручной запуск

### Требования

- Python `>= 3.11`
- [`uv`](https://docs.astral.sh/uv/)
- Запущенные PostgreSQL и RabbitMQ

### 1. Переменные окружения

В корне репозитория создайте `.env` из `.env.template` и укажите доступные локально хосты:

```bash
cp .env.template .env
```

```env
ENV=DEV
API_HOST=0.0.0.0
API_PORT=8080

DB_HOST=localhost
DB_PORT=5432
DB_NAME=thx_doctor
DB_USER=postgres
DB_PASSWORD=postgres

RABBITMQ_HOST=localhost
RABBITMQ_PORT=5672
RABBITMQ_USER=guest
RABBITMQ_PASSWORD=guest
RABBITMQ_VHOST=/
```

> `app/web/config.py` читает файл `../.env` относительно каталога `api/`.

### 2. Установка зависимостей

```bash
cd api
uv sync
```

### 3. Применение миграций

```bash
uv run alembic upgrade head
```

### 4. Запуск сервера

```bash
uv run python main.py
```

После запуска:

- API: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/docs`
- OpenAPI JSON: `http://localhost:8080/docs/json`

## Проверки

```bash
cd api
uv run ruff check .
uv run ruff format --check .
uv run pytest -q
```

## Диаграмма связей базы данных

Ниже приведена ER-диаграмма всех таблиц из SQLAlchemy-моделей (`app/auth/models.py`, `app/categories/models.py`, `app/tags/models.py`, `app/tickets/models.py`, `app/audit/models.py`).

```mermaid
erDiagram
    users {
        bigint id PK
        varchar(320) email UK "NOT NULL"
        text password_hash "NOT NULL"
        varchar(20) role "applicant | executor | admin"
        varchar(255) image_path "NULL"
        timestamptz created_at "NOT NULL"
    }

    user_sessions {
        bigint id PK
        bigint user_id FK "ON DELETE CASCADE"
        varchar(255) token_hash UK "NOT NULL"
        timestamptz expires_at "NOT NULL"
        timestamptz created_at "NOT NULL"
        timestamptz revoked_at "NULL"
        varchar(500) user_agent "NULL"
    }

    categories {
        bigint id PK
        varchar(100) name UK "NOT NULL"
        text description "NULL"
    }

    tags {
        bigint id PK
        varchar(50) name UK "NOT NULL"
    }

    tickets {
        bigint id PK
        varchar(200) name "NOT NULL"
        text text "NOT NULL"
        varchar status "new | in_work | checking | rejected | closed"
        varchar priority "low | medium | high | critical"
        varchar(255) image_path "NULL"
        bigint category_id FK "ON DELETE RESTRICT"
        bigint author_id FK "ON DELETE RESTRICT"
        bigint executor_id FK "NULL, ON DELETE SET NULL"
        timestamptz created_at "NOT NULL"
        timestamptz updated_at "NOT NULL"
    }

    ticket_tags {
        bigint ticket_id PK, FK "ON DELETE CASCADE"
        bigint tag_id PK, FK "ON DELETE CASCADE"
    }

    ticket_attachments {
        bigint id PK
        bigint ticket_id FK "ON DELETE CASCADE"
        varchar(255) filename "NOT NULL"
        varchar(500) file_path "NOT NULL"
        varchar(100) content_type "NULL"
        integer size "NOT NULL"
        timestamptz created_at "NOT NULL"
    }

    ticket_history {
        bigint id PK
        bigint ticket_id FK "ON DELETE CASCADE"
        bigint account_id FK "ON DELETE RESTRICT"
        varchar(50) action "NOT NULL"
        text old_value "NULL"
        text new_value "NULL"
        timestamptz created_at "NOT NULL"
    }

    audit_logs {
        bigint id PK
        bigint user_id FK "NULL, ON DELETE SET NULL"
        varchar(100) action "NOT NULL"
        varchar(50) entity_type "NULL"
        bigint entity_id "NULL"
        text description "NOT NULL"
        json details "NULL"
        varchar(45) ip_address "NULL"
        varchar(500) user_agent "NULL"
        timestamptz created_at "NOT NULL"
    }

    users ||--o{ user_sessions : "has sessions"
    users ||--o{ tickets : "authors (author_id)"
    users |o--o{ tickets : "executes (executor_id)"
    users ||--o{ ticket_history : "records (account_id)"
    users |o--o{ audit_logs : "performs (user_id)"

    categories ||--o{ tickets : "categorizes"

    tickets ||--o{ ticket_attachments : "has attachments"
    tickets ||--o{ ticket_history : "has history"
    tickets ||--o{ ticket_tags : "tagged via"
    tags ||--o{ ticket_tags : "used in"
```

### Основные ограничения и индексы

- `tickets.category_id` имеет `ON DELETE RESTRICT` — категорию нельзя удалить, если к ней привязаны заявки.
- `tickets.executor_id` и `audit_logs.user_id` имеют `ON DELETE SET NULL` — могут быть `NULL`.
- `user_sessions`, `ticket_tags`, `ticket_attachments` и `ticket_history` удаляются каскадно при удалении родительской записи.
- В `audit_logs` созданы составные индексы: `(user_id, created_at)`, `(action, created_at)`, `(entity_type, entity_id)`.
