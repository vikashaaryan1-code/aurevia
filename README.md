# AUREVIA HEALTH v7.0 — AI + Robotics Connected-Care Super-Platform

A responsive, multi-tenant **Pan-India Healthcare, Pharmacy, Clinic, Hospital, Diagnostics, Suitcase Care, 10-Min Dark-Store, Franchise v3.0 & AUREVIA Nexus Robotics OS** built by **Akul Dravin Digitify Solutions** with **Next.js 15.5 (App Router) + TypeScript + Tailwind CSS + Prisma ORM + SQLite (pilot) / PostgreSQL + RLS (production)**.

> **New in v7.0 (See [docs/AUREVIA_HEALTH_v7_UPGRADE_AUDIT.md](docs/AUREVIA_HEALTH_v7_UPGRADE_AUDIT.md)):**
> - **AUREVIA Nexus Robotics OS** (`/robotics` • `/api/v1/robotics`) — AS/RS Dispensing Arms, 2–8°C Cold-Chain Bots, Hospital AMRs, UV-C Sterilizers, Clinic Triage Kiosks & Dark-Store Tote Pickers with Global/Unit `E-STOP` & **R.Ph Dual-Key Unlock**
> - **Unified Global HMS / ABDM Suite** (`/hms-suite`) — Benchmarks 34 Indian & global HMS platforms (MocDoc & 32 alternatives + AUREVIA), ABDM M1–M3, NHCX 2.0 async claims, Ambient Voice Draft & Handwriting Capture, RIS/PACS (HL7/ASTM/DICOM), OT & Blood Bank (Schedule F Part XIIB / `e-RaktKosh`) & AYUSH Care Mode (NCISM / NAMASTE)
> - **Dual-Logo Co-Branding, Monetization & Marketing** — Global Dual-Logo header/dashboard/document sync (`/documents-studio`, 16 EN/HI templates), **Monthly/Annual Pricing & Auto-Renewals** (`/pricing`, `/renewals`, `/api/v1/renewals`), **Commission Slab Engine** (`/commissions`, `/api/v1/commissions`, NMC 6.4 firewall), and **Brand Marketing & Ad Copy Hub** (`/marketing-hub`, 6 bespoke 16:9 banners)
> - **Smart Clinic OS & Token TV** (`/clinic`) • **Hospital OS (OPD/IPD/ADT)** (`/hospital`) • **Doctor Desk** (`/doctor`) • **Diagnostics LIS** (`/lab`) • **Suitcase Homecare** (`/suitcase`) • **Patient Hub** (`/patient`)
> - **Pharmacy Pro & Wholesale** (`/pharmacy-pro`: Strip/Tab, A/B/C/W rates, 10+1 schemes, Khata ageing, 30/60/90/180 expiry, Cold-Chain, Recalls, GSTR-1/3B JSON, 63-Agent Distributor Map)
> - **10-Min Dark-Store & Logistics** (`/darkstore`) • **Anti-Counterfeit Batch QR** (`/verify-batch`) • **PRD v3.0 Franchise Plans & NMC 6.4 Guard** (`/franchise-plans`)
> - **SEO / AEO / GEO Ready** — `src/app/sitemap.ts`, `src/app/robots.ts`, `public/llms.txt`, OpenGraph/Twitter metadata & global JSON-LD (`WebSite`, `MedicalOrganization`, `SoftwareApplication`, `FAQPage`)

> **Compliance & Demo Notice**: Seeded with **synthetic pilot demonstration data** (`DEMO_PILOT`). This software is **not** a drug licence, State Pharmacy Council registration, medical advice, or statutory certification.

---

## Core Architecture & Security Guarantees

1. **Tenant Isolation & IDOR Protection**: Every tenant-owned entity carries `tenantId` (and outlet-owned records carry `outletId`). All mutations verify `assertTenantAccess()` and `hasOutletAccess()` server-side; cross-tenant attempts log `SecurityEvent` & `AuditEvent`. Production PostgreSQL RLS policies live in [prisma/rls_policies.sql](prisma/rls_policies.sql).
2. **Pharmacy-First Safety Gate**: Schedule `H`, `H1`, `X`, and `Rx` orders cannot be packed, dispatched, or billed without an authorised **Verified Registered Pharmacist** holding an active `STATE_PHARMACY_COUNCIL_REG` credential (academic degrees and company IDs alone are rejected).
3. **Immutable Append-Only Ledgers**:
   - `StockLedger` tracks all FEFO movements (`GOODS_RECEIVED`, `SALE_RESERVED`, `SALE_DISPATCHED`, `SALE_REVERSED`, `CUSTOMER_RETURN`, `TRANSFER_OUT`, `TRANSFER_IN`, `DAMAGE`, `EXPIRY`, `RECALL_HOLD`, `COUNT_ADJUSTMENT`).
   - `FinancialLedger`, `RoyaltyLedger`, and `AuditEvent` never silently overwrite posted history. State-machine guards block duplicate `MARK_PAID`, double `CANCEL`, cancelling `COMPLETED`, and unauthorised `REFUND`.
4. **Hardened Auth, Sessions & Files**:
   - `scrypt` password hashing, DB-backed sessions with remote revocation (`/app/settings/security`), **RFC 6238 TOTP MFA** helper (`src/lib/totp.ts`), sliding-window rate limiting on login/orders/OTP (5-try lockout).
   - Private prescription storage outside `public/`, magic-byte validation, untrusted SVG upload blocking, HMAC short-lived signed URLs served with `Content-Security-Policy: sandbox`.
   - `X-Request-Id` trace propagation via [src/middleware.ts](src/middleware.ts), PII-redacted structured JSON logger (`src/lib/logger.ts`), baseline CSP headers in [next.config.ts](next.config.ts), and CSV formula-injection sanitization.
5. **Pan-India v4.0 Jurisdiction & Document Studio**: All **28 States + 8 Union Territories (36 jurisdictions)** seeded independently. Maker-checker Document Studio (`DRAFT → PENDING_APPROVAL → ISSUED → SUPERSEDED / REVOKED`) with opaque QR tokens (`/verify/[token]`) and minimal public disclosure.
6. **Governed AI Workforce**: Bilingual (EN/HI) Customer AI Concierge (refuses diagnosis/dosage/Rx approval, escalates emergencies) + 10 policy-guarded internal agents (`Tier 0–4`), tenant vs global kill switches, campaign policy blocker, and human approval queue.

---

## Key Portal Routes (73 Total Routes incl. API & Middleware)

- **Customer Storefront & Brand Ecosystem**: `/`, `/login`, `/brand-studio` (live SVG + high-res PNG downloads: T-shirts S–3XL, front shop banners, standees, social sizes, certificates, logos, ID & visiting cards), `/store/makkah-pharmacy` (A–Z Indian Pharma catalogue, studio visuals, health-concern chips, duplicate-salt alert, offline PWA), `/store/[brand]/product/[slug]` (same-salt generic matcher), `/medicines` (live A–Z salt directory), `/services` (8 cinematic healthcare services), `/templates` (8 photorealistic banners + EN/HI copy + 8 Document Studio templates), `/about`, `/contact` (live ticket desk), `/privacy` (DPDP notice), `/terms` (Rx & AI policy), `/prescription/upload`, `/orders/[reference]` (printable summary), `/account`, `/help`, `/verify/[token]` (printable gold-framed QR certificate)
- **Outlet Operations & POS**: `/app/dashboard`, `/app/autopilot` (Tier 0–3 autonomous cycles), `/app/pos`, `/app/orders`, `/app/prescriptions`, `/app/catalogue` (incl. CSV bulk import), `/app/inventory`, `/app/purchases`, `/app/customers`, `/app/crm`, `/app/growth`, `/app/workforce` (incl. leave & attendance approvals), `/app/reviews`, `/app/reports`, `/app/settings`, `/app/settings/security`
- **Enterprise Portals**: `/rider` (QR badge, OTP POD, COD handover), `/franchise` (brand asset acks, royalty drilldown/dispute), `/hq` (territory overlap check, Brand Asset Kit), `/platform` (live readiness panel), `/platform/finance`, `/platform/ai-control`, `/compliance` (Document Studio: Add / Bulk CSV Import / Export / Print PDF, Add Licence / Credential / Rule Change), `/audit` (direct Financial & Stock CSV exports)
- **Key Integration Endpoints**: `/api/v1/health`, `/api/v1/ai/autopilot`, `/api/v1/compliance/export`, `/api/v1/webhooks/payment` (HMAC-SHA256 verified, idempotent), `/api/v1/platform/readiness`, `/api/v1/auth/sessions`

---

## Commands

```bash
npm run dev          # Local dev server (http://localhost:3000)
npm run db:push      # Sync Prisma schema to database
npm run db:seed      # Idempotent pilot seed (safe to re-run)
npm run db:seed:az   # Idempotent A–Z Indian medicine master catalogue seed (101+ SKUs)
npm run db:seed:aurevia  # Idempotent v7.0 Robotics, Clinic, Hospital, Lab, Suitcase & Pharmacy Pro seed
npm run db:reset     # Wipe and re-seed from scratch
npm run typecheck    # TypeScript strict check
npm test             # Run all Vitest suites (8 suites)
npm run build        # Production Prisma generate + Next.js build
npm run backup       # Timestamped DB backup + SHA-256 manifest
npm run restore -- <file>.db --verify-only   # Checksum-verified restore check
```

All synthetic pilot demo accounts share password **`Demo@12345`** (MFA-enabled demo roles use **`123456`**):
- Super Admin (MFA): `superadmin@akuldravin.demo` | HQ Admin (MFA): `hq@makkah.demo`
- Legal/Compliance (MFA): `compliance@akuldravin.demo` | Auditor (MFA): `auditor@makkah.demo`
- Outlet Manager: `manager@makkah.demo` | Registered Pharmacist: `pharmacist@makkah.demo`
- Cashier: `cashier@makkah.demo` | Inventory: `inventory@makkah.demo` | HR: `hr@makkah.demo`
- Marketing: `marketing@makkah.demo` | Franchise Owner: `franchise@makkah.demo`
- Rider: `rider@makkah.demo` | Customer: `customer@makkah.demo` | Tenant B: `owner@careplus.demo`

## Production Docker + PostgreSQL + Nginx Deployment

1. Switch `provider = "postgresql"` in `prisma/schema.prisma` and supply strong `POSTGRES_PASSWORD`, `SESSION_SECRET`, and `PAYMENT_WEBHOOK_SECRET`.
2. Mount TLS certificates at `deploy/certs/fullchain.pem` & `deploy/certs/privkey.pem`.
3. Run `docker compose up --build -d` (includes `postgres` with `rls_policies.sql`, `redis`, `app` with `HEALTHCHECK`, and `nginx` TLS proxy).
4. See [.github/workflows/ci.yml](.github/workflows/ci.yml) for automated CI checks.
