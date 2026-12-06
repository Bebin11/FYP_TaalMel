# TaalMel Architecture (Sprint 1 — Week 1)

## Folder Layout

- `client/` — React 19 SPA built with Vite. Communicates with the API exclusively through `client/src/api/client.js`, sending `credentials: 'include'` and attaching `X-CSRF-Token` on state-changing requests.
- `server/` — Express 5 REST API backed by PostgreSQL (`pg`).
- `server/migrations/` — Schema migrations managed by `node-pg-migrate`.
- `docs/` — Architecture documentation and sprint progress log.

## Authentication & Session Flow

```mermaid
sequenceDiagram
    participant U as Browser (React)
    participant A as Express API
    participant DB as PostgreSQL

    U->>A: POST /api/auth/register (email, password, displayName, roles)
    A->>DB: BEGIN; INSERT users, user_roles, email_verification_tokens (SHA-256); COMMIT
    A-->>U: 201 Generic message (logs verification link in dev)

    U->>A: GET /api/auth/verify-email?token=...
    A->>DB: UPDATE email_verification_tokens SET used_at=NOW() WHERE unused & unexpired
    A->>DB: UPDATE users SET email_verified_at=NOW()
    A-->>U: 200 Email verified

    U->>A: POST /api/auth/login (email, password)
    A->>DB: Verify Argon2id hash & email_verified_at IS NOT NULL
    A->>DB: INSERT sessions (SHA-256 session_token_hash, csrf_token, expires_at)
    A-->>U: 200 Set-Cookie: taalmel_sid (httpOnly, SameSite=Lax) + { user, csrfToken }

    U->>A: POST /api/auth/logout (Cookie + X-CSRF-Token)
    A->>DB: DELETE FROM sessions
    A-->>U: 200 Clear cookie
```

## Database Tables (Sprint 1)

| Table | Purpose | Key Constraints |
|---|---|---|
| `users` | Core user accounts | `id` UUID PK, `LOWER(email)` unique index, `status` check |
| `user_roles` | Role assignments (`musician`, `venue_owner`, `organiser`, `admin`) and status (`active`/`pending`) | Unique `(user_id, role)`, FK `user_id` cascade |
| `email_verification_tokens` | Single-use 24h email verification tokens | `token_hash` unique (SHA-256), `used_at`, `expires_at` |
| `sessions` | Server-side cookie sessions & CSRF tokens | `session_token_hash` unique (SHA-256), `expires_at` |
