# TaalMel API

Development is backend-only. The previous React client is preserved in Git at c1c9fdd. The prototype stays outside this repository. See docs/DEPLOYMENT.md for runtime configuration.

Use Node LTS and a disposable PostgreSQL 16 database for tests. In server run npm ci, npm run migrate:up, npm run lint and npm test. Start the API with npm start. Never run tests against a shared database.

Build the schema, business rules, concurrency controls, matching engine and authorization tests before resuming the client. Reintroduce frontend checks in CI alongside the first client commit.
