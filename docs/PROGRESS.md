# TaalMel Progress Log

## Sprint 1 — Week 1 (Auth, Schema, CI, Roles)

- **Task 1 — Project skeleton**: Initialised repo structure (`server/`, `client/`), `.gitignore`, and `README.md`.
- **Task 2 — Backend skeleton**: Express app with `/api/health`, Helmet, origin-scoped CORS, 16KB body limit, request logger, centralised error handler, env validation, and Supertest health tests.
- **Task 3 — Frontend skeleton**: Vite + React 19 + React Router layout, `api/client.js`, placeholder routes, and Vitest routing tests.
- **Task 4 — Database & migrations**: Added `docker-compose.yml` (PostgreSQL 16), `node-pg-migrate` scripts, initial schema migration (`users`, `user_roles`, `email_verification_tokens`, `sessions`), and constraint tests.
- **Task 5 — Continuous integration**: Added `.github/workflows/ci.yml`, ESLint, and Prettier across `server/` and `client/`.
- **Task 6 — Registration & email verification**: `POST /api/auth/register` (Argon2id hashing, role status rules, SHA-256 24h tokens, enumeration-safe responses) and single-use `GET /api/auth/verify-email`.
- **Task 7 — Login, logout & sessions**: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` with `httpOnly` `SameSite=Lax` cookies, verified-email enforcement, and CSRF synchronizer tokens.
- **Task 8 — Roles & access control**: `requireAuth` and `requireRole(role)` middleware ensuring `pending` roles cannot access protected routes while `active` roles continue working.
- **Task 9 — Rate limiting & hardening**: Fixed-window rate limiters on `/register`, `/login`, and `/verify-email`, control-character input sanitisation, and query-free request logging.
- **Task 10 — Frontend auth screens**: Built `AuthContext`, `Register`, `CheckEmail`, `VerifyEmail`, `Login`, `Dashboard` (roles & statuses + logout), and Vitest auth flow tests.
- **Task 11 — Documentation & wrap-up**: Finalised `README.md`, `docs/ARCHITECTURE.md`, `docs/PROGRESS.md`, and tagged `sprint-1-week-1`.
