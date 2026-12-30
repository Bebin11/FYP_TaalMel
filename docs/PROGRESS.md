# Sprint 1 · TM-1
This is a fresh integration of existing prototype work on the reset branch structure. Commit dates reflect the integration, not the date of original development. The original sprint history was archived on 30 December 2026.

React uses the /api proxy to Express on port 5051. PostgreSQL stores user roles, one-use verification tokens and cookie sessions. Pending roles cannot access protected functions. Mutations require the session CSRF token. Local verification links appear on the server console. Venue verification, booking, payments and matching are later increments.
