# Service Desk

## Запуск

Скопируйте `.env.template` в `.env`, затем запустите весь контур:

```bash
docker compose up --build
```

API будет доступен на `http://localhost:8080`, RabbitMQ Management — на
`http://localhost:15672`, а локальная почта — в Mailpit на
`http://localhost:8025`.

API публикует события успешной авторизации и изменения статуса тикета в
RabbitMQ. `notification` отправляет их по SMTP. Для production замените
`SMTP_*` и `EMAIL_*` в окружении и настройте SPF, DKIM и DMARC для домена
отправителя.

## Проверки

```bash
cd api
uv run ruff check .
uv run ruff format --check .

cd ../notification
uv run pytest -q
uv run ruff check .
uv run ruff format --check .
```

## Frontend

Frontend documentation and local environment values are in `front/README.md` and `front/.env.example`.

Local development:

```bash
cd front
cp .env.example .env.local
bun install
bun dev
```

The frontend is available at `http://localhost:3000`. In Docker Compose it is exposed on the same port and proxies `/api/*` to the `api` service without a separate browser CORS configuration.
