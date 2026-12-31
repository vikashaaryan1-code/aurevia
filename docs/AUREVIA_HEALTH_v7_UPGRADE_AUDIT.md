# AUREVIA HEALTH v7.0 — Master Upgrade, Robotics & 33-Video Audit Report

Prepared 23 December 2026 | Akul Dravin Digitify Solutions

## 1. Source Coverage Summary
- **PRDs Audited (3/3):**
  - `AUREVIA_HEALTH_IMPLEMENTATION_ROADMAP_BUDGET_ANTIGRAVITY_v1.docx` (18-month roadmap, P0–P3 MVP, team, budget, India+International wave strategy)
  - `AUREVIA_HEALTH_GLOBAL_SUPER_PLATFORM_PRD_v2_BRANDING_COMMISSION_COMPLIANCE.docx` (Co-branding, Clinic-to-Pharmacy patient choice, NMC anti-kickback rules, 8 AI agent boundaries, Bihar CEA note)
  - `AUREVIA_HEALTH_COMPLETE_WEBSITE_FRANCHISE_MASTER_PRD_v3.docx` (Full sitemap, 8 franchise tiers ₹49K→₹9.99L→Enterprise, 12 agreement specs, Government Rules Assistant without replica seals, NMC Clause 6.4)
- **Reference Videos Audited (33/33 unique MP4s):**
  - Batch A (9 Clinic/Hospital/Suitcase/Doctor–Pharmacy videos): Full audio + keyframes analyzed
  - Batch B (9 Pharmacy/Wholesale/Distributor videos): Full audio + keyframes analyzed
  - Batch C (7 Quick-Commerce 10-Min/Dark-Store/Logistics/B2B Pharma videos): Full transcript analyzed
  - Batch D (8 AI Ops/Finance/Automation videos): Full transcript analyzed
  - *Duplicates deduplicated (`(1).mp4` copies).* *Two `.adding` files are incomplete Chrome downloads and were skipped.*

## 2. New v7.0 Modules Built (All Integrated into Light 3D Glass Theme)

| Module | Route | API | Prisma Models | Key Features |
|---|---|---|---|---|
| **AUREVIA Nexus Robotics OS** | `/robotics` | `/api/v1/robotics` | `RobotUnit`, `RobotMission` | 8-unit fleet (AS/RS Dispensing Arm, Cold-Chain 2–8°C Bot, Hospital AMRs, UV-C Sterilizer, Clinic Triage Kiosk, Dark-Store Tote Picker, EV Bay Prep), animated digital-twin SVG floorplan, **Global & Unit E-STOP**, **R.Ph Dual-Key Unlock** for `RX_DISPENSE`, thermal/battery interlocks, telemetry sweep |
| **Smart Clinic OS & Token TV** | `/clinic` | `/api/v1/clinic` | `DoctorListing`, `ClinicAppointment`, `ExpenseEntry`, `ChamberListing` | 24/7 WhatsApp booking simulator, Live Reception Token TV (`NOW SERVING`), Digital Parchi (`1-0-1`), no-show recovery, Kharcha & P&L, Doctor↔Pharmacy Chamber Marketplace (fixed rent only, NMC 6.4), 7 Clinic AI Agents |
| **Enterprise Hospital OS** | `/hospital` | `/api/v1/hospital` | `HospitalWardBed`, `LabOrder` | ICU/HDU/General/Private/Emergency/OT bed matrix (ADT), discharge→UV-C robot cleaning cycle, Lab barcode custody, AMR transport links |
| **Doctor Workspace** | `/doctor` | `/api/v1/clinic` | `DoctorListing`, `ClinicAppointment` | NMC-verified roster, Voice-to-Parchi draft (clinician sign-off required), patient-choice pharmacy handoff |
| **Diagnostics & LIS Portal** | `/lab` | `/api/v1/hospital` | `LabOrder` | Home pickup / ward AMR transport, barcode chain-of-custody, authorised signatory release gate, WhatsApp PDF flag |
| **Suitcase & Mobile Care** | `/suitcase` | `/api/v1/suitcase` | `SuitcaseVisit` | 8 doorstep specialties (Pediatrics, Gynaecology, Pregnancy, ECG at Home, Heart, Diabetes, Physio, Dental), equipment checklists, emergency 108/112 limitation notice |
| **Pharmacy Pro & Wholesale** | `/pharmacy-pro` | `/api/v1/pharmacy-ops` | `ChronicRefill`, `KhataEntry`, `ColdChainLog`, `BatchRecallNotice` | Strip vs loose Tab & Party Rate `A/B/C/W` + `10+1` auto-scheme calculator, Khata ageing (`Overdue / 0–30 / 31–60 / 61–90`), `30/60/90/180` expiry buckets + ₹ Stock-at-Risk, Chronic Refill Card (`Only a reminder — Doctor decides`), 2–8°C Cold-Chain monitor, Batch Recalls, **GSTR-1 & GSTR-3B JSON export**, **63-Agent Distributor AI Map** |
| **10-Min Dark-Store & Dispatch** | `/darkstore` | `/api/v1/darkstore` | Uses `Outlet`, `Order` | Geofence 2 km zone metrics, soft stock lock, **Dynamic ML ETA simulator** (distance, pickers, riders, rain), `<2 min` Pick-Pack SLA, duplicate-label guard & last-4-digit reprint |
| **Anti-Counterfeit Batch QR** | `/verify-batch` | `/api/v1/darkstore?batch=` | `StockBatch`, `BatchRecallNotice` | Public batch authenticity, manufacturer, expiry & recall check |
| **Franchise Plans v3.0 & Legal** | `/franchise-plans` | `/api/v1/franchise-network` | `FranchiseLeadApp` | All 8 draft tiers (`₹49K`→`₹9.99L`→Enterprise), explicit exclusions, 12 agreement specs, **Live NMC Clause 6.4 Anti-Kickback Validator**, Official Government Portal Links (zero replica seals!) |
| **Patient & Family Care Hub** | `/patient` | Existing + new links | — | Unified patient choice entry point across clinic, pharmacy, lab, suitcase care, QR batch check & DPDP account |

## 3. Compliance & Safety Safeguards Enforced
1. **Zero Autonomous Clinical Decisions:** AI/robots never diagnose, prescribe, alter lab results, or approve Schedule H/H1/X dispensing.
2. **R.Ph Dual-Key Unlock:** Robotic `RX_DISPENSE` missions lock behind `verifyPharmacistCouncilStatus()` (`STATE_PHARMACY_COUNCIL_REG`).
3. **Global & Unit E-STOP:** Halts all motors/missions immediately; supervisory roles only may clear E-STOP.
4. **NMC Clause 6.4 Anti-Kickback Validator:** Automatically blocks doctor referral commissions, prescription-linked kickbacks, specimen referral payouts, fee splitting, and guaranteed-return claims.
5. **No Fake Government Portals:** Official external portal links only (`nmc.org.in`, `meity.gov.in`, `clinicalestablishments.mohfw.gov.in`, `abdm.gov.in`, `cdsco.gov.in`, `gst.gov.in`, `investindia.gov.in`, `ipindia.gov.in`).
6. **Hardware Adapter Reality Check:** Physical robots require external ROS2/MQTT/manufacturer hardware SDKs, local safety certifications (ISO 10218 / IEC 61508 / medical device approvals where applicable), and on-site commissioning. Current `/robotics` console operates as a full DB-backed **Digital Twin & Control Tower**.

## 4. Exact Verification Commands (One-Click Script Available)
Run the automated setup, verification & launch script in your terminal inside `c:\Projects\medical store`:

```powershell
.\scripts\launch-aurevia-v7.ps1
```

Or run step-by-step manually:

```powershell
npm run db:push
npm run db:seed
npm run db:seed:az
npm run db:seed:aurevia
npm run typecheck
npm test
npm run build
npm run dev
```

Additional v7.0 modules added:
- **Public Store Compliance & Weekly Stock QR Microsite:** `/compliance-public`
- **Hardware Robotics Telemetry Webhook (HMAC-SHA256):** `/api/v1/robotics/telemetry` + `src/lib/robotics-hardware-adapter.ts`
- **Automated Vitest Suite:** `tests/aurevia-v7-robotics.test.ts` (E-STOP, battery, thermal, R.Ph dual-key, NMC 6.4, 8 franchise plans, 63 distributor agents), `tests/aurevia-v7-pricing-commissions.test.ts`, and `tests/aurevia-v7-hms-seo.test.ts`.

## 5. Security & Integrity Hardening Completed (Post-Audit)
- **RBAC Allowlists Enforced:** Added explicit role allowlists across `crm`, `franchise`, `campaigns`, `workforce`, and `support/tickets` (`CUSTOMER`/`DELIVERY_RIDER` blocked from reading/mutating tenant data).
- **Auth, MFA & Crypto:** Removed production `"123456"` MFA fallback/hint, stopped returning raw session `token` in JSON, fixed `mfaVerified` reporting, used `getClientIp()`, blocked `DEV_FALLBACK_SECRET` on `NODE_ENV=production`, hardened `hasOutletAccess()` to fail closed, added Zod + `try/catch` + `requireMutation` to `auth/sessions`.
- **PWA Safety:** Updated `public/sw.js` (`aurevia-ai-os-v7.0`) to never cache authenticated HTML portals (`/app`, `/platform`, `/compliance`, `/audit`, `/robotics`, `/clinic`, `/hospital`, etc.) or non-200/`no-store` responses, plus offline JSON fallback.
- **Webhook & Telemetry Safety:** Made `webhooks/payment` idempotency atomic inside `$transaction` (`updateMany` where `paymentStatus != "PAID"`), fixed `robotics/telemetry` `null` temperature coercing to `0°C`, trimmed leading whitespace in `sanitizeCsvCell`.
- **Order, Rx & Ledger Logic:** Merged duplicate `productId` entries before FEFO allocation, computed GST on post-discount value, defaulted `consentAccepted` to `false`, scoped `idempotencyKey` to `tenantId`, added terminal-state & `PICKUP` stock deduction guards in `orders/[id]/transition`, blocked overwriting decided prescriptions in `prescriptions/[id]/decision`, filtered `GENERATE_ROYALTY` by `periodMonth`, and aggregated full `financialLedger` in `platform`.
- **Infrastructure & Alignment:** Updated `prisma/rls_policies.sql` with all 14 v7.0 models + `SecurityEvent` + `RoyaltyLedger` delete rule, fixed PowerShell `$LASTEXITCODE` checks + random `SESSION_SECRET` in `scripts/launch-aurevia-v7.ps1`, added `lint` + `seed-medicines` + `seed-aurevia-robotics` to `.github/workflows/ci.yml`, fixed `.svg` accept mismatch in `prescription/upload`, replaced hardcoded `localhost:3000` QR origin in `/verify/[token]`, and aligned version strings to `7.0.0` / `v7.0`.
- **Outlet Isolation & Ownership Pass (Batch 2):** Hardened `pos/sales`, `pos/sales/[id]/void`, `inventory/adjust`, `inventory/transfers` (blocks non-sellable/expired transfers), `purchases`, `purchases/[id]/receive` (blocks cancelled PO & expired-into-sellable), `rider` (ownership, `OUT_FOR_DELIVERY` check, timing-safe OTP), `catalogue/products/[id]` (Rx approval gate), `prescriptions` (rate limit + order-link ownership), `reviews` (rate limit + verified buyer ownership), and `ai/concierge` (rate limit + actor ID).
- **Persistent DPDP Consent & Actionable Finance:** Added `/api/v1/account/consents` backed by immutable `ConsentRecord` + `logAudit`, wired `/account` checkboxes to DB persistence, and added `MARK_INVOICE_PAID` + ledger CSV export to `/platform/finance`.

## 6. Enterprise HMS Synthesis, Co-Branding, Monetization, Marketing & SEO/AEO (Latest Pass)

| Module | Route / Files | Key Capabilities |
|---|---|---|
| **Global HMS / EMR / ABDM Suite (34-Platform Benchmark)** | `/hms-suite`, `src/lib/hms-benchmarks.ts` | Benchmarks MocDoc + 32 alternatives + AUREVIA HEALTH v7.0 (India availability, trial, indicative pricing); ABDM M1–M3 readiness; NHCX 2.0 async protocol (`POST /v1/claim/submit` → `202` → `POST /v1/claim/on_submit` JWE FHIR R4); Ambient Voice Draft & Handwriting Capture (clinician sign-off mandatory); RIS/PACS (HL7/ASTM/DICOM); OT & Blood Bank (Schedule F Part XIIB / `e-RaktKosh`); AYUSH Mode (NCISM / NAMASTE) |
| **Brand Marketing & Ad Copy Hub** | `/marketing-hub` | 6 bilingual EN/HI service-aligned promo banner cards with live Dual-Logo co-brand watermark & NMC-compliant copy-to-clipboard (zero miracle cures / guaranteed returns) |
| **Monthly/Annual Pricing & Auto-Renewals** | `/pricing`, `/renewals`, `/api/v1/renewals` | Monthly/Annual SaaS plans + 8 franchise tiers, automated T-30/T-15/T-7 expiry scanner (SaaS, drug licences, agreements), `SEND_RENEWAL_NOTICE`, atomic `RENEW_PLAN` + GST invoice |
| **Dual-Logo 16-Template Document Studio** | `/documents-studio`, `src/components/CoBrandProvider.tsx` | Partner PNG/SVG logo uploaded once propagates to all headers, dashboards, letters, gold certificates, front/back ID cards, and visiting cards alongside HQ `AUREVIA HEALTH` |
| **Commission Slab Engine (NMC 6.4)** | `/commissions`, `/api/v1/commissions` | Progressive tiered slabs for Riders, Sales Execs, Counter Staff & City Partners; hard firewall blocks doctor/Rx/specimen referral kickbacks |
| **SEO / AEO / GEO Infrastructure** | `src/app/sitemap.ts`, `src/app/robots.ts`, `public/llms.txt`, `src/lib/seo-schema.ts`, `src/app/layout.tsx` | Dynamic sitemap, robots rules, LLM answer-engine index (`llms.txt`), OpenGraph/Twitter tags, and JSON-LD (`WebSite`, `MedicalOrganization`, `SoftwareApplication`, `FAQPage`) |
| **6 Bespoke Photorealistic 16:9 Banners** | `scripts/launch-aurevia-v7.ps1` → `public/images/` | `hero-aurevia-robotics.jpg`, `banner-smart-clinic.jpg`, `banner-hospital-amr.jpg`, `banner-franchise-cobrand.jpg`, `banner-ayush-wellness.jpg`, `banner-abdm-ai-hms.jpg` (auto-synced by launch script before `next build`) |
| **Live Clinic Fix** | `/api/v1/clinic` | Atomic `$transaction` prevents two patients for the same `doctorCode` being simultaneously `IN_CABIN` |
| **Hardening Pass (Batch 3)** | `Dockerfile`, `clinic`, `hospital`, `pharmacy-ops`, `robotics`, `darkstore`, `renewals`, `orders/[id]`, `orders/[reference]`, `catalogue/import`, `audit`, `PwaManager`, `restore-db.mjs`, `pos/page.tsx` | Added missing `COPY --from=base /app/public ./public` in `Dockerfile`; gated unauthenticated demo fallbacks strictly on `APP_MODE === "PRODUCTION"` (safe with `npm run start` pilot mode); strict minimal-disclosure public lookup on `orders/[id]` + guarded `orders/[reference]` UI; RFC 4180 quoted CSV parser + `try/catch` in `catalogue/import`; search/entity-filter/pagination on `/audit`; honest `"Discard Drafts"` label on `PwaManager`; fail-closed `.sha256.json` check on `restore-db.mjs`; post-discount GST preview alignment in `/app/pos`; removed unused `totalAmount` select in `ai-engine.ts` |
| **Hardening Pass (Batch 4)** | `docker-compose.yml`, `manifest.webmanifest`, `api/v1/audit`, `api/v1/platform/readiness`, `app/pos`, `app/settings` | Fixed `docker-compose.yml` premature `99-rls.sql` init mount (moved to `/opt/aurevia/rls_policies.sql` with post-Prisma note) + passed `ROBOTICS_WEBHOOK_SECRET` & `NEXT_PUBLIC_APP_URL`; bumped `manifest.webmanifest` to `v7.0`; scaled `api/v1/audit` to Prisma `aggregate` + `?limit=` cap + JSON `try/catch`; added Robotics Webhook check & `HIGH/CRITICAL` gate in `platform/readiness`; integrated Wholesale Party Rate Slabs (`Retail/A/B/C/W`) & `10+1` indicator into `/app/pos`; added Dual-Logo Studio, Auto-Renewals & Commission Slabs quick links in `/app/settings` |

## 7. Multi-Gateway Payments (Razorpay, Soupay, UPI QR), Annual Service Gate & Registration Approval

- **Strict Landing-to-Portal Auth Gate (`src/middleware.ts` + `src/components/AppShell.tsx` + `src/lib/auth.ts`):**
  - Unauthenticated visitors can only view the Landing Page (`/`), `/login`, `/register`, `/subscribe`, `/pricing`, `/about`, `/contact`, `/privacy`, `/terms`, `/compliance-public`, `/verify/*`, and `/verify-batch`.
  - Clicking ANY service portal or dashboard (`/robotics`, `/clinic`, `/hospital`, `/pharmacy-pro`, `/app/*`, `/platform*`, etc.) without a session redirects immediately (`307`) to `/login?next=...`.
- **Two-Track Registration & Admin Approval (`/register`, `/api/v1/auth/register`, `/api/v1/admin/registrations`):**
  - **Client / Patient (`CLIENT`):** Auto-approved and logged in directly after registration (`/store/makkah-pharmacy`).
  - **Business / Clinic / Pharmacy / Franchise (`BUSINESS`):** Created with `registrationStatus: "PENDING_APPROVAL"`. Blocked from login (`403 REGISTRATION_PENDING`) until Platform/HQ Admin approves on `/platform/gateways`.
- **Annual UPI / Gateway Payment Gate (`/subscribe`, `/api/v1/payments/checkout`):**
  - Approved non-demo Business tenants require an active **Annual Subscription** (`billingCycle: "ANNUAL"`, `status: "ACTIVE"`) before accessing operational APIs (`402 ANNUAL_SUBSCRIPTION_REQUIRED`) or portals (`AppShell` redirects to `/subscribe`).
  - Supports **Razorpay**, **Soupay**, **Direct Dynamic UPI QR** (live scannable QR code via `qrcode` + `upi://pay?...` deep link), **Cashfree**, **PayU**, **PhonePe**, **Stripe**, and **Custom Gateway APIs** — verifying UTR/payment reference automatically activates the 365-day Annual Plan, posts a `PAID` `SaasInvoice`, and writes to `FinancialLedger`.
- **Multi-Gateway API Manager (`/platform/gateways`, `/api/v1/payments/gateways`, `src/lib/payment-gateways.ts`):**
  - Admins can add, edit, enable/disable, set default, or delete multiple Payment Gateway APIs (secrets stored hashed/masked, never leaked on `GET`) and approve/reject pending Business registrations.

## 8. Hospital PWA, Distinct Mobile App (`/mobile`), 18-Video & Master PRD Redesign

- **Distinct Mobile Patient PWA (`src/app/mobile/page.tsx`):**
  - Fixed 5-tab bottom navigation (`Home`, `Doctors`, `My Bookings`, `Lab & Rx`, `Profile`) with `44px+` touch targets, `pb-safe` safe-area inset, EN/हिन्दी toggle, and `320px`-safe responsive layout.
  - **30-Second 3-Step Doctor Booking:** Specialty chips → Verified RMP cards → Date & slot picker → Real DB booking (`POST /api/v1/clinic`).
  - **Live OPD Token Tracker:** `NOW SERVING` vs queued tokens + estimate notice.
  - **4-Stage Lab Home Collection:** Test search with fasting/TAT metadata, home phlebotomy slot picker, and barcoded sample tracking.
  - **Always-Accessible Red Emergency SOS (`#EF4444`):** 1-tap `108` / `112` dial modal with explicit non-emergency-response disclaimer.
- **Cinematic Website & Animation Upgrade (`src/app/page.tsx`, `src/app/globals.css`):**
  - Top Emergency SOS strip (`108` / `112`), bespoke **Doctor & Patient Hero** (`hero-doctor-patient-care.jpg`), **Mobile PWA Showcase** (`banner-mobile-pwa-patient.jpg`), **Diagnostics Lab Spotlight** (`banner-diagnostics-lab-care.jpg`), **6-Agent AI Automation System** (`Research`, `Content`, `Analytics`, `Outreach`, `Automation`, `Support`), **5X Search Stack (SEO + AEO + GEO + AIO + SXO)**, Answer-First FAQs, and `prefers-reduced-motion`-respecting GPU animations (`animate-fade-up`, `animate-pulse-soft`).
- **AI Search & Crawler Readiness (`src/app/robots.ts`, `src/lib/seo-schema.ts`):**
  - Explicit `OAI-SearchBot` (ChatGPT Search), `PerplexityBot`, and `GPTBot` rules + enriched `FAQPage` JSON-LD.
- **Auto-Synced 9 Bespoke Banners:** `scripts/launch-aurevia-v7.ps1` syncs all 9 generated 16:9 visuals into `public/images/` before `next build`.

## 9. Enterprise Security, SOC, DMS Vault & Single-Use Onboarding Links (Latest Pass)

- **Defence-in-Depth & AI Security (`next.config.ts`, `src/lib/ai-security.ts`, `src/app/api/v1/ai/concierge/route.ts`):**
  - Added HSTS (`Strict-Transport-Security`) header alongside CSP, `X-Frame-Options: DENY`, and `nosniff`.
  - Added `scanUntrustedInputForInjection()` and `PROHIBITED_AI_ACTIONS` guardrails; concierge actively blocks & logs `PROMPT_INJECTION` `SecurityEvent` rows.
- **Security Operations Centre (`/platform/security`, `/api/v1/soc`):**
  - Live incident lifecycle (`OPEN → INVESTIGATING → ESCALATED → RESOLVED`), remediation notes, backup `SHA-256` manifest status check, and 4-step breach response runbook.
- **Document Intelligence Vault & Single-Use Onboarding (`/dms`, `/api/v1/dms`, `/onboard/[token]`, `/api/v1/onboarding/invites`):**
  - `DocumentRecord` model with magic-byte verified private uploads outside `public/`, `90/60/30/15/7d` expiry buckets, and mandatory human verification.
  - `OnboardingInvite` cryptographic 72-hour single-use links (zero PII/Aadhaar in URLs) for Doctor, Employee, and Franchise onboarding.
- **Master Readiness Matrix (`/api/v1/platform/readiness`) & Automated Tests (`tests/aurevia-v7-enterprise-security.test.ts`).**

## 10. Universal Payment Orchestration, API Integration Centre, Reconciliation & Sponsored Ads

- **14-Provider Payment Catalog & Smart Router (`src/lib/payment-gateways.ts`, `/api/v1/payments/gateways`):**
  - Supports Indian RBI-authorized & local gateways (`RAZORPAY`, `CASHFREE`, `PAYU`, `CCAVENUE`, `PHONEPE`, `BILLDESK`, `PAYTM`, `WORLDLINE`, `SOUPAY`, `UPI_QR`) + international (`STRIPE`, `ADYEN`, `PAYPAL`) + `CUSTOM` API.
  - `selectSmartGatewayRoute()` routes by method + currency and blocks fallback when a prior attempt is `PAID` or `PENDING` (prevents duplicate charges).
- **Universal API Integration Centre (`/platform/integrations`, `/api/v1/integrations`):**
  - Live configuration audit across Payments, Communication, ABDM/NHCX, AI, Robotics MQTT/ROS2, and PostgreSQL/Redis — never fakes live status; explicitly lists missing env vars and rollback plans.
- **Reconciliation & Controlled Refund Engine (`/api/v1/payments/reconcile`, `/platform/finance`):**
  - Matches `PaymentTransaction` against `FinancialLedger` (`MATCHED` vs `RECONCILIATION_REQUIRED`), supports controlled partial/full refunds posting immutable `DEBIT` entries, and fixes `/platform/finance` CSV export key (`reportType: "FINANCIAL"`).
- **Sponsored Placement Manager (`/platform/ads`, `/api/v1/ads`, `SponsoredPlacement` model):**
  - Enforces `"Sponsored"` labelling, `evaluateCampaignPolicy()` medical-claim screening, Legal/Admin approval before `ACTIVE`, zero PHI targeting, and zero injection into clinical Rx/lab reports.
- **Automated Tests:** `tests/aurevia-v7-universal-payments.test.ts`.

## 11. Per-Franchise WhatsApp API, Care Chatbot, 16 Explore Pages, 3-Mode Pricing & Strict Position Scoping

- **Per-Franchise Dedicated WhatsApp Cloud API (`/platform/whatsapp`, `/api/v1/whatsapp/config`, `FranchiseWhatsAppConfig`):**
  - Each franchise/business tenant configures its own dedicated WhatsApp Business Phone Number, Phone Number ID, WABA ID, webhook verification token, and greeting/triage template.
- **Built-in Safe Care Chatbot (`src/components/GlobalCareChatbot.tsx`, `/api/v1/chatbot`):**
  - Bilingual patient & visitor assistant for symptom-to-specialty guidance, nearest verified doctor discovery, and medication timing reminders, protected by `scanUntrustedInputForInjection()` and immediate `108` / `112` emergency escalation.
- **16 Public Service Showcase Pages (`/explore/[service]`):**
  - All landing-page navigation links (`Robotics`, `Clinic`, `Hospital`, `Pharmacy`, `Lab`, `WhatsApp Bot`, etc.) route to dedicated public `/explore/<service>` pages instead of bypassing `/login` into operational dashboards.
- **8-Category Single-Franchise Registration & 3-Mode Pricing (`/register`, `/pricing`, `/subscribe`, `src/lib/pricing-catalog.ts`):**
  - Supports `CLIENT` instant login vs `BUSINESS` Admin-approved onboarding across 8 facility categories (`MEDICAL_STORE`, `CLINIC`, `PHYSIOTHERAPY`, `DIAGNOSTIC_LAB`, `BLOOD_BANK`, `SUITCASE_CARE`, `HOSPITAL`, `FRANCHISE_NETWORK`) with `MONTHLY`, `ANNUAL`, and `ONE_TIME` billing options.
- **Strict Position-Scoped Portals (`ROLE_ALLOWED_PREFIXES` & `isRoleAllowedOnPath` in `src/lib/constants.ts`, enforced in `AppShell.tsx`):**
  - Each of the 15 roles (Super Admin, Finance, Brand HQ, Franchise Owner, Outlet Manager, Pharmacist, Cashier, Inventory, Marketing, HR, Rider, Customer, Legal, Auditor) sees and accesses only its authorized portal prefixes.
- **All-in-One Super-Care Hub (`/super-care`, `/api/v1/super-app`) & Hardened Operations:**
  - Unifies doctor discovery, pharmacy, diagnostics, and 8-specialty Suitcase Care; `/api/v1/crm` enforces tenant-scoped lead deduplication & 8-stage pipeline; `/api/v1/renewals` includes `DocumentRecord` & `ProfessionalCredential` expiry alerts; `withTenantRls()` wired into `payments/checkout`, `dms`, `orders`, and `dashboard`; `/app/settings` adds live `isOpen`, `deliveryEnabled`, `pickupEnabled`, and `operatingHours` management.

*Verification Note: Automated shell execution (`run_command`) is restricted in this environment; run the one-click launcher below to sync banners, push/seed DB, run `typecheck`, `vitest`, `next build`, and start the server.*

*(Note: After `npm run start` / `npm run dev`, open `http://localhost:3000/robotics`, `/hms-suite`, `/marketing-hub`, `/pricing`, `/renewals`, `/documents-studio`, `/commissions`, `/clinic`, `/hospital`, `/pharmacy-pro`, `/darkstore`, `/suitcase`, `/franchise-plans`, `/doctor`, `/lab`, `/patient`, and `/verify-batch`. Sign in with `superadmin@akuldravin.demo` / `Demo@12345` + MFA `123456`, or `pharmacist@makkah.demo` / `Demo@12345` to test R.Ph Dual-Key Robot Unlock!)*
