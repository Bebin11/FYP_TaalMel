# TaalMel

A role-based web platform for Nepal's live music scene: concurrency-safe jam room booking, reciprocal musician–band matching, and gig recruitment.

**Final-Year Project (6CS007)** — Bebin Jung Thapa

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 (Vite), React Router, plain CSS |
| Backend | Node.js (LTS) with Express |
| Database | PostgreSQL (Neon for development, Docker Compose for local tests) |
| Migrations | `node-pg-migrate` |
| Auth | Argon2id password hashing, `httpOnly` `SameSite=Lax` session cookies, CSRF synchronizer token |
| Testing | Jest + Supertest (API), Vitest + Testing Library (client) |
| CI | GitHub Actions |

## Project Structure

```
TaalMel/
├── .github/workflows/ci.yml
├── client/                  # React (Vite) frontend
│   ├── src/
│   │   ├── api/             # Fetch wrapper with credentials & CSRF header
│   │   ├── components/      # Layout, ProtectedRoute
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Home, Register, CheckEmail, VerifyEmail, Login, Dashboard
│   │   └── styles/
│   └── tests/
├── server/                  # Express API backend
│   ├── migrations/          # PostgreSQL migrations
│   ├── src/
│   │   ├── config/          # Environment loading & validation
│   │   ├── db/              # pg Pool setup
│   │   ├── middleware/      # auth (session, CSRF, RBAC), rateLimiter, errorHandler, requestLogger
│   │   ├── routes/          # health, auth
│   │   ├── services/        # dev email logger
│   │   └── utils/           # crypto (argon2, SHA-256), validation & sanitisation
│   └── tests/
├── docs/
│   ├── ARCHITECTURE.md
│   └── PROGRESS.md
└── docker-compose.yml
```

## Setup from a Fresh Clone

### Prerequisites

- Node.js (LTS) and npm
- Docker & Docker Compose (or a Neon PostgreSQL connection string)

### 1. Clone & Install

```bash
git clone https://github.com/Bebin11/FYP_TaalMel.git
cd FYP_TaalMel

cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

#### Server (`server/.env`)

| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | `development`, `test`, or `production` | `development` |
| `PORT` | Express API port | `5000` |
| `CLIENT_URL` | Allowed CORS origin & verification link base | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string (Neon pooled URL or local Docker) | `postgres://taalmel:taalmel_dev_password@localhost:5432/taalmel_test` |

#### Client (`client/.env`)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Base URL for API calls (optional in dev; Vite proxies `/api`) | `http://localhost:5000/api` |

### 3. Database & Migrations

```bash
# Start local PostgreSQL
docker compose up -d

# Apply migrations
cd server
npm run migrate:up
```

### 4. Run Locally

```bash
# Terminal 1 — API server (http://localhost:5000)
cd server && npm run dev

# Terminal 2 — React client (http://localhost:5173)
cd client && npm run dev
```

In development, email verification links are printed to the **server** console.

## Available Scripts

### Server (`server/`)
- `npm run dev` — start Express with `--watch`
- `npm start` — start Express for production
- `npm test` — run Jest + Supertest suite
- `npm run lint` — run ESLint
- `npm run migrate:up` / `migrate:down` / `migrate:create` — manage PostgreSQL migrations

### Client (`client/`)
- `npm run dev` — start Vite dev server
- `npm run build` — production build to `client/dist/`
- `npm test` — run Vitest suite
- `npm run lint` — run ESLint

## Git Workflow

- `main` receives `--no-ff` merge commits from sprint branches only.
- Active development happens on `sprint/<n>-<goal>` using Conventional Commits.
- Never force-push, squash, or commit `.env` files.
