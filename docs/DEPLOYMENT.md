# Backend development

The Vercel project is paused. Keep it paused until the UI phase. Use a dedicated development service for the Express API. No production release from main is authorized.

## Neon

Use a dedicated Neon development branch. Set DATABASE_URL to its pooled PostgreSQL URL and DIRECT_DATABASE_URL to the same branch's direct URL in Render secrets or server/.env. Both use certificate and hostname verification. Run npm run migrate:up before starting Express. Never share credentials in Jira or Git. CI uses isolated PostgreSQL 16.

## Gmail delivery

Enable Gmail API for the sender's Google Cloud project. Authorize offline access with https://www.googleapis.com/auth/gmail.send only. Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN and GMAIL_SENDER in service secrets. Set PUBLIC_API_ORIGIN to the API HTTPS origin without a trailing slash. Redact query parameters in hosting logs. Test mode never contacts Google. Missing settings disable registration and recovery.

POST /api/auth/register sends a verification link to the API. POST /api/auth/resend-verification accepts email and permits retries after one minute. Delivery is asynchronous and best effort. Check service logs for delivery errors.

POST /api/auth/forgot-password accepts email. Only verified active users get a code. Submit token and newPassword as JSON to POST /api/auth/reset-password within 15 minutes. A successful reset invalidates all sessions. No frontend is needed for API testing.
