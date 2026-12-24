# Service Desk Frontend

Клиентская часть на **Next.js 16**, **React 19**, **Tailwind CSS v4** (`@tailwindcss/turbopack`), компонентах **Liquid Glass**, **MobX**, **TanStack Query**, **react-hook-form**, **Zod** и SCSS-модулях.

## Скриншот главной страницы

![Главная страница Service Desk](docs/home.png)

> Корневой маршрут `/` перенаправляет на `/tickets`; при отсутствии активной сессии пользователь попадает на страницу входа `/login`.

## Ручной запуск

### Требования

- [Bun](https://bun.sh/) `1.3+`
- Node.js `20+`
- Запущенный API-сервис (по умолчанию `http://localhost:8080`)

### 1. Переменные окружения

Скопируйте пример окружения:

```bash
cd front
cp .env.example .env.local
```

В Windows PowerShell:

```powershell
Set-Location front
Copy-Item .env.example .env.local
```

Содержимое `.env.example`:

```env
API_URL=http://localhost:8080
NEXT_PUBLIC_API_URL=/api
```

Запросы из браузера идут на `/api/*`, а Next.js проксирует их на `API_URL` (настроено в `next.config.ts`).

### 2. Установка зависимостей

```bash
bun install
```

### 3. Запуск в режиме разработки

```bash
bun run dev
```

Приложение откроется по адресу `http://localhost:3000`.

### 4. Production-сборка и запуск

```bash
bun run build
bun run start
```

> Сборка выполняется через **Turbopack** (без флага `--webpack`), чтобы корректно компилировались стили Tailwind CSS v4 через `@tailwindcss/turbopack`.

## Проверки

```bash
bun run lint
bun run typecheck
bun run format:check
bun run build
```

## Запуск через Docker

Запуск всего проекта в Docker Compose описан в корневом [`README.md`](../README.md).
