# Development site

Use Development for both services. Keep main reserved for release.

1. Create a dedicated Neon development database. Use its direct connection URL with sslmode=verify-full for migrations and runtime.
2. Import render.yaml from Development as a Render Blueprint. Enter DATABASE_URL only in Render. Confirm /api/health succeeds after migrations.
3. In the taalmel-development Vercel project (root client), set API_ORIGIN only in Production to the exact HTTPS Render origin without a trailing slash. Redeploy Development.
4. Verify /api/auth/me returns 401 when signed out. With a verified test account, check login, session refresh and CSRF-protected logout. Confirm a branch preview still returns 503 with preview=true.

Branch previews display public pages only. Hosted registration stays unavailable until an email provider replaces the local verification logger and the registration guard is removed. Never copy real user data into development.
