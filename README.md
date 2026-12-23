## Аутентификация (JWT)

- `POST /api/auth/register` — регистрация `{ "email", "name", "password" }`
- `POST /api/auth/login` — вход `{ "email", "password" }` → `{ "accessToken" }` + cookie `refresh_token`
- `POST /api/auth/refresh` — обновить access-токен по cookie
- `POST /api/auth/logout` — выход (очищает cookie)

## RBAC и защита

- `GET /api/users` — только ADMIN
- `PATCH /api/users/:id`, `DELETE /api/users/:id`, `PATCH /api/users/:id/role` — только ADMIN
- `POST /api/posts`, `PATCH /api/posts/:id`, `DELETE /api/posts/:id` — требуют JWT; редактировать/удалять может автор, MODERATOR или ADMIN

## Безопасность
- Helmet
- CORS + OPTIONS
- Rate limiting: 10 запросов за 15 минут на `/api/auth`
- Лимит тела запроса 1 КБ → 413
- Тесты: `npm test` (Jest + Supertest, 14 тестов)