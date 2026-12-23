# Blog REST API

REST API для блог-платформы на Express + Prisma + SQLite.

## Требования
- Node.js 18+ (рекомендуется 20+)
- npm

## Установка и запуск

1. Клонировать репозиторий:
```bash
git clone https://github.com/ВАШ_ЛОГИН/blog-api.git
cd blog-api

npm install

npx prisma generate

npx prisma migrate dev --name init

npx prisma migrate deploy

npm run dev ('Сервер будет доступен на http://localhost:3000')

## Эндпоинты

### Users
- `GET /api/users?page=1&limit=10` — список с пагинацией
- `GET /api/users/:id` — пользователь с постами
- `POST /api/users` — создать пользователя `{ "email", "name" }`
- `PATCH /api/users/:id` — обновить пользователя
- `DELETE /api/users/:id` — удалить пользователя

### Posts
- `GET /api/posts?search=&published=&authorId=&page=1&limit=10` — список с фильтрацией и пагинацией
- `GET /api/posts/:id` — пост с автором и тегами
- `POST /api/posts` — создать пост `{ "title", "content", "published", "authorId", "tags" }`
- `PATCH /api/posts/:id` — обновить пост
- `DELETE /api/posts/:id` — удалить пост