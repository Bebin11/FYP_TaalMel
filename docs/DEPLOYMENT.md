# Backend development

The Vercel project is paused. Keep it paused until the UI phase. Use a dedicated development service for the Express API. No production release from main is authorized.

## Neon

Use a dedicated Neon development branch. Set DATABASE_URL to its pooled PostgreSQL URL and DIRECT_DATABASE_URL to the same branch's direct URL in Render secrets or server/.env. Both use certificate and hostname verification. Run npm run migrate:up before starting Express. Never share credentials in Jira or Git. CI uses isolated PostgreSQL 16.
