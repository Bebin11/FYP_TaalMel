# TaalMel

A web platform for musicians in Nepal — jam room booking with a concurrency-safe engine, musician-band matching, and gig recruitment.

**Final-year project** built by Bebin Jung Thapa.

## Stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite), plain CSS / CSS Modules |
| Backend | Node.js (LTS) with Express |
| Database | PostgreSQL (Neon for dev, Docker Compose for local/tests) |
| Migrations | node-pg-migrate with plain SQL |
| API Tests | Jest + Supertest |
| Frontend Tests | Vitest |
| CI | GitHub Actions |
| Auth | Argon2 password hashing, httpOnly secure session cookies, CSRF protection |

## Project Structure

```
TaalMel/
├── client/          # React (Vite) frontend
├── server/          # Express API backend
├── docs/            # Architecture docs, progress log
├── docker-compose.yml
└── .github/workflows/
```

## Getting Started

### Prerequisites

- Node.js (LTS)
- npm
- Docker and Docker Compose (for local PostgreSQL)

### Setup

```bash
# Clone the repo
git clone https://github.com/Bebin11/FYP_TaalMel.git
cd FYP_TaalMel

# Install backend dependencies
cd server
cp .env.example .env   # then fill in your values
npm install

# Install frontend dependencies
cd ../client
npm install
```

### Running

```bash
# Start local PostgreSQL (for tests)
docker compose up -d

# Run migrations
[cd server]
npm run migrate:up

# Start backend
npm run dev

# In another terminal — start frontend
cd client
npm run dev
```

### Testing

```bash
# Backend tests
cd server
npm test

# Frontend tests
cd client
npm test
```

## Git Workflow

This project follows a strict branching and commit strategy for academic evidence.

### Branching

- `main` — stable, always passing. Receives merge commits only.
- `sprint/<n>-<goal>` — sprint branches where development happens.

### Commit Rules

1. **Conventional Commits** — e.g. `feat(auth): add registration endpoint`, `test(auth): reject login for unverified email`.
2. **One task at a time** — complete and merge before moving on.
3. **Merge with `--no-ff`** — every task is visible as a merge commit on `main`.
4. **Never force-push or rewrite history** — real commit dates, no squashing.
5. **Never commit secrets** — use `.env.example` with placeholder values.

## Environment Variables

See `server/.env.example` for the full list of required variables.

## License

This project is part of an academic submission and is not licensed for redistribution.
