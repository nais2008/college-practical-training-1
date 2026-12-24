# Service Desk

Веб-приложение для управления заявками с разделением ролей (`applicant`, `executor`, `admin`), вложениями, журналом аудита и email-уведомлениями.

## Сервисы проекта

| Сервис | Каталог | Назначение | Документация по ручному запуску |
| --- | --- | --- | --- |
| Frontend | [`front/`](./front) | Next.js + Tailwind CSS v4 + Liquid Glass | [`front/README.md`](./front/README.md) |
| API | [`api/`](./api) | aiohttp + SQLAlchemy + Alembic + RabbitMQ | [`api/README.md`](./api/README.md) |
| Notifications | [`notification/`](./notification) | Воркер отправки email-уведомлений из RabbitMQ | [`notification/README.md`](./notification/README.md) |
| Shared | [`shared/`](./shared) | Общие конфигурации, события и работа с RabbitMQ | — |

## Запуск через Docker Compose

### 1. Подготовка переменных окружения

Скопируйте шаблон `.env.template` в `.env`:

```bash
cp .env.template .env
```

В Windows PowerShell:

```powershell
Copy-Item .env.template .env
```

### 2. Сборка и запуск всех контейнеров

```bash
docker compose up --build
```

Для запуска в фоновом режиме:

```bash
docker compose up --build -d
```

Фронтенд внутри Docker собирается командой `bun run build` (production-сборка Next.js с Turbopack и скомпилированными стилями Tailwind CSS v4) и запускается через `bun run start`.

### 3. Применение миграций базы данных

После первого запуска PostgreSQL примените миграции Alembic:

```bash
docker compose exec api /workspace/api/.venv/bin/alembic upgrade head
```

## Порты и адреса

| Сервис | Адрес | Описание |
| --- | --- | --- |
| Frontend | `http://localhost:3000` | Веб-интерфейс (проксирует `/api/*` в `http://api:8080`) |
| API | `http://localhost:8080` | HTTP API сервиса |
| Swagger UI | `http://localhost:8080/docs` | Интерактивная документация API |
| PostgreSQL | `localhost:5432` | База данных (`thx_doctor` по умолчанию) |
| RabbitMQ AMQP | `localhost:5672` | Брокер сообщений |
| RabbitMQ Management | `http://localhost:15672` | Веб-интерфейс брокера (`guest` / `guest`) |
| Mailpit UI | `http://localhost:8025` | Локальный перехватчик писем |
| Mailpit SMTP | `localhost:1025` | SMTP-сервер для локальной разработки |

## Полезные команды

Пересобрать и перезапустить только один сервис (например, фронтенд):

```bash
docker compose up --build -d front
```

Посмотреть логи:

```bash
docker compose logs -f api
docker compose logs -f front
docker compose logs -f notification
```

Остановить контейнеры:

```bash
docker compose down
```

Остановить контейнеры вместе с данными PostgreSQL:

```bash
docker compose down -v
```

## Загруженные файлы и почта

- Файлы заявок и изображения сохраняются в каталог `./uploads`, примонтированный в контейнер `api` по пути `/workspace/api/uploads`.
- API публикует события успешной авторизации и изменения статуса заявки в RabbitMQ, а сервис `notification` отправляет письма по SMTP.
- Для production замените значения `SMTP_*` и `EMAIL_*` в `.env`, а также настройте SPF, DKIM и DMARC для домена отправителя.

## Ручной запуск без Docker

Подробные инструкции для каждого сервиса находятся в отдельных README:

- [API (`api/README.md`)](./api/README.md) — включает ER-диаграмму связей базы данных
- [Frontend (`front/README.md`)](./front/README.md) — включает скриншот главной страницы
- [Notification (`notification/README.md`)](./notification/README.md)
