# Hostinger Business Web Hosting — Production Deployment Guide
**Application**: Awesome Adventure Tours  
**Target Canonical Production Domain**: `https://awesomeadventure.tours`  
**Authoritative Supabase Project**: `uvtbtpxtrrmaublrztgv` (`https://uvtbtpxtrrmaublrztgv.supabase.co`)  
**Production Runtime**: Node.js 22.x LTS (ESM Full-Stack Express + Vite SPA)

---

## 1. Architectural Summary & Fix for "Entry File Not Found"

### Why the Previous Build Failed on Hostinger
1. **Missing Production Server Bundle**: Vite only builds frontend static assets into `dist/`. The backend server `server.ts` was in TypeScript. Node cannot execute TypeScript files natively without transpilation.
2. **Missing Startup File**: Hostinger's Node.js Application Manager looks for a compiled entry file (`server.js` or `app.js`). Because `package.json` had `"start": "node server.ts"` and `"clean": "rm -rf dist server.js"` without a server compilation step, Hostinger halted with `"Entry file not found"`.
3. **The Solution Implemented**:
   - `package.json` build script now compiles both client and server:  
     `"build": "vite build && esbuild server.ts --bundle --platform=node --format=esm --packages=external --outfile=server.js"`
   - `package.json` start script now points directly to the compiled entry file:  
     `"start": "node server.js"`
   - Production entry file `server.js` serves `dist/` static files, handles `/api/*` endpoints, and routes all SPA navigation to `dist/index.html`.
   - `server.js` listens dynamically on `process.env.PORT || 3000` with graceful SIGTERM/SIGINT shutdown.

---

## 2. Hostinger hPanel Step-by-Step Setup

### Step 2.1: Create / Select the Node.js Application
1. Log in to **Hostinger hPanel** (`hpanel.hostinger.com`).
2. Navigate to **Websites** > select or create domain **`awesomeadventure.tours`**.
3. Under **Advanced** / **Hosting**, open **Node.js** (or search "Node.js" in the top bar).
4. Configure the application runtime:
   - **Node.js version**: Select **Node.js 22.x**. Node.js 20 is outside the version range declared by `package.json` and is not supported.
   - **Application mode**: `Production`.
   - **Application root**: `/` (or `public_html`, matching your repository clone directory).
   - **Application startup file**: `server.js` *(Crucial: must be exactly `server.js`)*.
5. Click **Save Changes**.

---

### Step 2.2: Connect Git Repository or Upload Files
#### Option A: Automatic Git Deployment (Recommended)
1. In hPanel, go to **Advanced** > **Git**.
2. Set Repository URL: `https://github.com/sardeeena/Tours-system`.
3. Branch: `main`.
4. Install directory: `/` (or root of your website directory).
5. Click **Create** / **Deploy**.

#### Option B: Manual Upload / Deployment
If uploading manually via FTP or File Manager:
1. Ensure all project files are uploaded to the application root.
2. Never upload `.env` or secret files to the public web root. Configure production values only in Hostinger's server-side Environment Variables panel (see Section 3).

---

### Step 2.3: Install Dependencies & Run Production Build
In Hostinger hPanel via the **Node.js** control screen or **SSH / Terminal**:
1. Run the package installation:
   ```bash
   npm install
   ```
2. Run the unified production build:
   ```bash
   npm run build
   ```
   *Verification*: Check that both `dist/` (client assets) and `server.js` (66 kB Node.js production server) are present in the project directory.

3. Start or Restart the application in hPanel:
   - Click the green **Restart** or **Start** button in the Node.js Application Manager.

---

## 3. Environment Variables Configuration (Hostinger hPanel)

In Hostinger hPanel > **Node.js** > **Environment Variables** (or create a `.env` file in the root):

| Variable Name | Production Value | Description |
|---|---|---|
| `NODE_ENV` | `production` | Enables production static asset caching and disables Vite dev middleware |
| `PORT` | `3000` | Port for Express server (Hostinger sets this dynamically if left blank) |
| `VITE_SUPABASE_URL` | `https://uvtbtpxtrrmaublrztgv.supabase.co` | Authoritative production Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | *(Your Supabase publishable key)* | Public browser API key; database access remains governed by RLS and least-privilege grants |
| `SUPABASE_URL` | `https://uvtbtpxtrrmaublrztgv.supabase.co` | Server-side Supabase URL |
| `SUPABASE_ANON_KEY` | *(Same publishable key)* | Server-side user-scoped key used with verified user JWTs |
| `SUPABASE_SECRET_KEY` | *(Server-only Supabase secret key)* | Application server privileged operations; never add a `VITE_` prefix |
| `SUPABASE_SERVICE_ROLE_KEY` | *(Optional legacy fallback only)* | Leave empty when using `SUPABASE_SECRET_KEY`; server-only and never add a `VITE_` prefix |
| `RESEND_API_KEY` | *(Resend API key)* | Server-only email delivery secret |
| `RESEND_FROM_EMAIL` | *(Verified sender address)* | Must be verified in Resend |
| `RESEND_FROM_NAME` | `Awesome Adventure Tours` | Email sender display name |
| `WHATSAPP_ACCESS_TOKEN` | *(Meta system-user access token)* | Server-only Meta WhatsApp Cloud API token |
| `WHATSAPP_PHONE_NUMBER_ID` | *(Meta phone number ID)* | WhatsApp Cloud API sender ID |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | *(Meta WABA ID)* | Optional account metadata |
| `WHATSAPP_FROM_NUMBER` | *(E.164 sender number)* | Optional display metadata |
| `WHATSAPP_GRAPH_API_VERSION` | *(Supported Meta Graph API version)* | Required explicit Graph API version |
| `GEMINI_API_KEY` | *(Your Google AI Studio Gemini API key)* | Powers the AI Concierge assistant (`the configured Gemini model`) |

> **Communications Note**: Resend and Meta Cloud API credentials must be stored only in Hostinger server environment variables. The admin UI intentionally discards API keys typed into the browser. Email uses Resend; WhatsApp uses Meta Cloud API. The WhatsApp adapter sends text messages and Meta may reject free-form messages outside its customer-service window unless an approved template is used.  
>
> **Security Note**:  
> `SUPABASE_SECRET_KEY` must **NEVER** be added to client environment variables (`VITE_...`) and is never committed to Git. The `scripts/setup-admin.ts` CLI currently expects `SUPABASE_SERVICE_ROLE_KEY`; export that legacy compatibility variable solely in the terminal session when the script explicitly requires it, and never persist it in browser-visible configuration.

---

## 4. Supabase Auth & Redirect URL Configuration

To ensure seamless Google/email authentication and password reset flows on the new domain:

1. Open the [Supabase Dashboard](https://supabase.com/dashboard/project/uvtbtpxtrrmaublrztgv).
2. Go to **Authentication** > **URL Configuration**.
3. Set **Site URL**:
   ```
   https://awesomeadventure.tours
   ```
4. In **Redirect URLs**, add:
   ```
   https://awesomeadventure.tours/**
   https://www.awesomeadventure.tours/**
   http://localhost:3000/**
   ```
5. Click **Save**.

---

## 5. Domain DNS & SSL Activation

1. In your domain registrar (Hostinger DNS Zone / Cloudflare / Namecheap):
   - **A Record**: `@` points to your Hostinger server IP address.
   - **CNAME Record**: `www` points to `awesomeadventure.tours`.
2. In Hostinger hPanel:
   - Go to **Security** > **SSL**.
   - Issue a free Let's Encrypt SSL certificate for `awesomeadventure.tours` and `www.awesomeadventure.tours`.
   - Enable **Force HTTPS**.

---

## 6. Verification & Health Check Checklist

After starting the server on Hostinger, verify the live deployment:

- [ ] **Health Endpoint**: Visit `https://awesomeadventure.tours/api/health`  
  *Expected response*: JSON containing `status: "ok"`, `version: "2.4.0"`, `uptimeSeconds` and `timestamp`. The public liveness endpoint intentionally does not disclose the deployment environment or Supabase configuration.  
- [ ] **Readiness Endpoint**: Visit `https://awesomeadventure.tours/api/health/ready`  
  *Expected*: HTTP 200 only when the public RLS-scoped catalogue dependency is reachable; otherwise investigate the reported readiness failure.
- [ ] **Frontend Homepage**: Visit `https://awesomeadventure.tours/`  
  *Expected*: Fast load, Hero section, Why Choose Us, Featured Tours, Footer with Egyptian marine licensing details.
- [ ] **Excursion Catalog**: Visit `https://awesomeadventure.tours/excursions`  
  *Expected*: Tour cards display real dynamic prices and destinations.
- [ ] **Booking Flow**: Visit `https://awesomeadventure.tours/booking`  
  *Expected*: Authoritative pricing calculator, guest selector, and pickup selector.
- [ ] **Voucher Lookup**: Visit `https://awesomeadventure.tours/my-booking`  
  *Expected*: Two-factor booking reference + email verification.
- [ ] **Admin Portal**: Visit `https://awesomeadventure.tours/admin`  
  *Expected*: Secure login screen leading to 15 CRM and Operations back-office modules.
- [ ] **AI Concierge**: Click the chat widget on the bottom right and ask: *"Recommend a snorkeling trip for families"*.  
  *Expected*: Live streaming advice powered by Gemini with tour cards.


## Durable staff notification worker

The production Node process starts the database-backed staff notification scanner when the server-only Supabase secret is configured. It runs every five minutes and uses unique database deduplication keys. Set `STAFF_NOTIFICATION_WORKER_ENABLED=false` only for a controlled maintenance window. It is separate from `BOOKING_NOTIFICATION_WORKER_ENABLED`, which controls customer email delivery through Resend.


## Production remediation addendum — 29 November 2026

Current production hosting is the Awesome Adventure Tours Hostinger application, not the legacy Vercel setup described in any historical sections above. The active release path is GitHub-reviewed changes merged to the configured production branch followed by Hostinger's configured deployment automation. For this remediation, do not merge or deploy. Before a future release, verify the intended branch and commit, Node runtime, build command, server entry point, required environment variable names (without printing values), health checks, domain/SSL, and rollback target. Never apply Supabase migrations as an incidental part of a hosting deployment without a separately reviewed database release plan.


## Current production build pipeline — 2 December 2026

Hostinger's current application settings are Node.js 22, Express, repository root, no separate output directory, build command `npm run build`, and entry file `server.js`. The package build pipeline is:

1. Generate the private UI translation catalogue.
2. Run `vite build`.
3. Run `scripts/write_release_marker.mjs`, which stamps both `public/robots.txt` and `dist/robots.txt` with the exact Git commit and generates `src/lib/hostingerRelease.ts` for the server bundle.
4. Bundle `server.ts` to `server.js` with esbuild.
5. Prune development dependencies for production.

Do not edit the release marker manually. Verify the deployed SHA using the GitHub production availability/browser workflows, which wait for the exact marker in the public `/robots.txt` response. The 2 December deployment of `64812a3f1c48b887b34156a863cdd4ee2164764f` completed successfully. See [the dated production verification report](../reports/audits/2026-12-02-production-verification.md).
