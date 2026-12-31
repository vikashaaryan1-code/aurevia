# AUREVIA HEALTH v7.0 — Production Deployment & Rollback Runbook

## 1. Pre-Deployment Release Gates
Before switching `APP_MODE="PRODUCTION"`, verify every gate below:
1. **Database Backup & Restore Proven:**
   - Pilot SQLite: `npm run backup` then `npm run restore -- <file>.db --verify-only`
   - Production PostgreSQL: automated `pg_dump` to encrypted offsite storage + periodic restore drill.
2. **Environment Secrets (Never commit `.env`):**
   - `SESSION_SECRET`: >= 32 random hex bytes (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `PAYMENT_WEBHOOK_SECRET` / `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (or Soupay / Cashfree / Stripe live keys)
   - `ROBOTICS_WEBHOOK_SECRET` (if hardware telemetry is enabled)
   - `WHATSAPP_API_TOKEN` & DLT SMS OTP credentials
3. **Database & PostgreSQL RLS Activation:**
   - Update `prisma/schema.prisma` `provider = "postgresql"` and run `npx prisma db push` (or `npx prisma migrate deploy`).
   - Apply RLS **after** Prisma tables exist:
     ```bash
     psql "$DATABASE_URL" -f prisma/rls_policies.sql
     ```
   - Use `withTenantRls()` in `src/lib/prisma.ts` for transaction-scoped `app.current_tenant_id`.
4. **TLS & Reverse Proxy:**
   - Place valid TLS certificates in `deploy/certs/fullchain.pem` and `deploy/certs/privkey.pem`.
   - Start stack: `docker compose up --build -d`.
   - Verify `/api/v1/health` returns `200 OK` (`version: "7.0.0"`).
5. **Legal & Clinical Sign-Off:**
   - Confirm State Drug Licences (Form 20/21), Clinical Establishment Registration, NMC doctor credentials, State Pharmacy Council R.Ph credentials, and DPDP Act 2023/2025 notices with qualified counsel.

---

## 2. Controlled Rollback Procedure
If any issue occurs after deployment:
1. **Pause Risky Automation Immediately:**
   - Toggle Global / Tenant AI Kill Switch in `/platform/ai-control`.
   - Trigger Global E-STOP in `/robotics` if hardware is connected.
   - Disable affected payment gateway in `/platform/gateways` (never silently swap untested API versions).
2. **Application Rollback:**
   - Revert container image tag or git commit and run `docker compose up -d --no-deps app`.
3. **Database Rollback:**
   - Verify backup integrity first: `npm run restore -- <backup>.db --verify-only` (never bypass checksum unless explicitly authorized with `--allow-unsigned`).
   - Restore verified snapshot and verify `/api/v1/platform/readiness`.
