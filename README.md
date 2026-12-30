# TaalMel

A rehearsal and musician network for Nepal. The first increment implements role-based accounts.
Use Node LTS and PostgreSQL 16. Run npm ci in server and client. Start PostgreSQL with docker compose up -d and copy server/.env.example to server/.env for the local database. Run npm run migrate:up then npm run dev in server, and npm run dev in client. Open http://localhost:5173 and follow the verification link printed by the API.

Use Development for integration. Each task branch starts at its epic tip. Open a merge-commit PR to the epic, then one epic PR to Development. Keep main empty until final validation. Each subtask has one authored commit with its Jira key. Merge commits record the pull requests separately.
