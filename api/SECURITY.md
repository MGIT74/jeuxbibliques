# Security deployment notes

- Before deployment, confirm that a separate, working administrator account exists. The legacy bootstrap account is blocked if its original password is still present. No default administrator is created.
- Back up MySQL. The migration adds users.auth_version, expands recovery-token columns to 64 characters and invalidates outstanding legacy verification and recovery links. Users can request fresh links.
- Set a strong unique JWT_SECRET, canonical APP_URL and an explicit CORS_ALLOWED_ORIGINS. Do not use wildcard origins in production.
- Admin sessions expire after 24 hours, other sessions after seven days. Logout and password changes revoke all sessions for that account.
- Run npm run test:security from api/. These tests mock database and JWT verification; they are not a production penetration test.
- Score limits and duplicate checks mitigate abuse but are not authoritative gameplay validation. Clients still calculate scores. A future protocol must issue server-side game sessions and validate moves or answers before granting rewards; older mobile clients must be migrated.
- Remaining work: admin MFA, browser HttpOnly session migration, SMTP secret encryption, full dependency audit, durable security event journal, privacy/parental consent review.
