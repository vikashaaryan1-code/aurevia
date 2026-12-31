# Coolify Deployment Guide — AUREVIA HEALTH v7.0

Follow these exact steps in your Coolify dashboard to deploy **AUREVIA HEALTH v7.0** live with persistent storage, automated database initialization, and HTTPS.

## 1. Repository & Build Settings
- **Source:** Connect your Git repository (GitHub / GitLab / Bitbucket) containing this project.
- **Build Pack:** Select **`Dockerfile`** (already configured at repository root `Dockerfile`).
- **Port Exposes:** `3000`
- **Healthcheck Path:** `/api/v1/health`

## 2. Persistent Storage (Mandatory)
In Coolify → **Storages** → Add **Volume Mount**:
- **Name:** `aurevia-private-storage`
- **Destination Path:** `/app/storage/private`

*(This persists your SQLite database `aurevia.db`, DMS uploads, prescriptions, and call recordings across redeployments.)*

## 3. Environment Variables (Coolify → Environment Variables)
Add these variables (never commit real secrets to Git):

```env
NODE_ENV=production
PORT=3000
APP_MODE=DEMO_PILOT
AUTO_SEED_ON_BOOT=true
COOKIE_SECURE=true
STORAGE_ROOT=/app/storage/private
DATABASE_URL=file:/app/storage/private/aurevia.db
NEXT_PUBLIC_APP_URL=https://aurevia.akuldravin.com
SESSION_SECRET=<generate-64-char-random-hex>
```

> **Production Cutover Note:** Switch `APP_MODE=PRODUCTION` once real merchant keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `GEMINI_API_KEY`, etc.) are added and you are ready to disable synthetic pilot demo fallbacks.

## 4. Domain & SSL (DNS)
- In your DNS provider for `akuldravin.com`, add an **A record**:
  - **Host / Name:** `aurevia`
  - **Value / Points to:** Your Coolify Server IPv4 Address
- In Coolify → Application → **General → Domains**, enter: `https://aurevia.akuldravin.com` (Coolify automatically provisions Let's Encrypt SSL).

## 5. Deploy & Verify
1. Click **Deploy** in Coolify.
2. On first boot, the container automatically runs `npx prisma db push`, seeds the idempotent pilot data (`AUTO_SEED_ON_BOOT=true`), and starts Next.js on port `3000`.
3. Verify `https://aurevia.akuldravin.com/api/v1/health` returns `"status": "healthy"`.
4. Open `https://aurevia.akuldravin.com/`, `/founder`, `/leadership`, `/directory`, `/mobile`, and `/login`.
5. After initial seed completes, you may optionally set `AUTO_SEED_ON_BOOT=false` for faster restarts.
