# Backend development

The Vercel development project serves the Express API from the `server` directory. `Development` is its production branch. Main remains reserved for final release. The previous React client is deferred.

## Neon

The Neon `TaalMel` project has a dedicated `development` branch. The initial auth and password-reset migrations are applied there. Set `DATABASE_URL` to the pooled development endpoint and `DIRECT_DATABASE_URL` to the direct development endpoint in Vercel project secrets. The application enforces certificate and hostname verification. Run `npm run migrate:up` using the direct URL before deploying later schema migrations. Never share credentials in Jira or Git. CI uses isolated PostgreSQL 16.

Set `CLIENT_URL` and `PUBLIC_API_ORIGIN` to `https://taalmel-development.vercel.app`. Vercel supplies the function port. `NODE_ENV` is `production` for the Development branch's deployment environment.

## Gmail delivery

Enable Gmail API for the sender's Google Cloud project. Authorize offline access with https://www.googleapis.com/auth/gmail.send only. Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN and GMAIL_SENDER in service secrets. Set PUBLIC_API_ORIGIN to the API HTTPS origin without a trailing slash. Redact query parameters in hosting logs. Test mode never contacts Google. Missing settings disable registration and recovery.

POST /api/auth/register sends a verification link to the API. POST /api/auth/resend-verification accepts email and permits retries after one minute. Delivery is asynchronous and best effort. Check service logs for delivery errors.

POST /api/auth/forgot-password accepts email. Only verified active users get a code. Submit token and newPassword as JSON to POST /api/auth/reset-password within 15 minutes. A successful reset invalidates all sessions. No frontend is needed for API testing.
