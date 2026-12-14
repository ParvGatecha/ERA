# ERA — AI Personal Transformation Platform

> *"Discover the versions of yourself you haven't met yet."*

ERA is a consumer AI web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Supabase (PostgreSQL, Auth, Storage)**, **OpenAI Image Generation (`gpt-image-1`)**, **Razorpay**, and **PostHog**.

---

## Key Capabilities

- **Consumer Editorial Experience**: Landing showcase (`/`), 10-template Explorer (`/explore`), 5-step guided Create Studio (`/create`), private Results Gallery (`/results`), User Dashboard (`/dashboard`), Pricing (`/pricing`), Viral Public Share pages (`/share/[slug]`), and Admin Funnel Analytics (`/admin/analytics`).
- **Provider-Independent AI Engine**: Supports **Cloudflare Workers AI** (`src/lib/ai/providers/cloudflare.ts`, free daily neuron tier), **Hugging Face Inference** (`src/lib/ai/providers/huggingface.ts`), and **OpenAI** (`src/lib/ai/providers/openai.ts`) paired with a structured 9-part prompt engine (`src/lib/ai/prompt-engine.ts`) prioritizing facial likeness retention without claiming perfection.
- **Security & Privacy First**:
  - Supabase Row Level Security (RLS) across all tables and private buckets (`era-originals`, `era-generated`, `era-avatars`).
  - Server-side magic-byte & pixel-dimension validation (`256×256px` to `8192×8192px`, max `15 MB`).
  - Explicit likeness permission consent & `training_opt_out = true` enforcement.
  - Granular deletion controls for original uploads, generated outputs, or full transformations.
  - Opt-in public sharing (`/share/[slug]`) exposes **only** the generated image—never original uploaded photos.
- **Monetization & Growth**:
  - Configurable INR plans & credit packs (`Free ₹0`, `Starter ₹49`, `Premium ₹99`, `ERA Plus ₹199/mo`).
  - Razorpay order creation, server-side HMAC-SHA256 payment verification, and idempotent webhook settlement across India INR (UPI/Cards/NetBanking) and international currencies.
  - Referral attribution with anti-abuse checks (self-referral, email alias, IP-hash limits) and qualifying-action rewards.
  - PostHog event tracking + internal `/admin/analytics` dashboard.

---

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and supply your credentials:
```bash
cp .env.example .env.local
```
See `.env.example` for all required and optional keys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `ADMIN_EMAILS`, `NEXT_PUBLIC_POSTHOG_KEY`).

### 3. Run Supabase Migrations
Execute the SQL migrations in `supabase/migrations/` in numeric order using the Supabase CLI (`supabase db push`) or the Supabase SQL Editor:
1. `202612070001_initial_schema.sql`
2. `202612070002_storage_buckets.sql`
3. `202612070003_seed_templates.sql`
4. `202612080004_prompt_engine_and_idempotency.sql`
5. `202612080005_monetization_viral_referrals_analytics.sql`

### 4. Configure Supabase Auth & OAuth
1. In **Supabase Dashboard → Authentication → Providers**, enable **Email** and **Google**.
2. Add redirect URLs under **Authentication → URL Configuration**:
   - `http://localhost:3000/auth/callback`
   - `https://<your-domain>/auth/callback`

### 5. Run Tests, Typecheck & Start Server
```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
npm run dev
```

---

## Deploy on Oracle Cloud (OCI + Docker Compose + Auto HTTPS)

ERA ships with a multi-stage [Dockerfile](Dockerfile), [docker-compose.yml](docker-compose.yml), and [deploy/Caddyfile](deploy/Caddyfile) tuned for Oracle Cloud Compute (including OCI's **Always Free** `VM.Standard.A1.Flex` ARM64 or `VM.Standard.E2.1.Micro` AMD64 Ubuntu instances).

1. **Provision an OCI Compute VM**:
   - OS: **Ubuntu 24.04 Minimal**
   - Download your SSH private key (`.key`) during creation.
2. **Open Ports 80 & 443 in OCI VCN**:
   - In **OCI Console → Networking → Virtual Cloud Networks → Security Lists → Default Security List**, add Ingress Rules for Source `0.0.0.0/0`, TCP destination ports `80` and `443`.
3. **Install Docker & Open Ubuntu Firewall (OCI `iptables` quirk)**:
   - SSH into your VM (`ssh -i your-key.key ubuntu@<OCI_PUBLIC_IP>`) and run:
   ```bash
   sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2 git
   sudo usermod -aG docker $USER
   # Open ports 80 & 443 in Oracle Ubuntu default iptables rules
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
   sudo netfilter-persistent save || true
   ```
   *(Log out and back in once so `docker` group permissions take effect.)*
4. **Clone, Configure `.env`, & Launch**:
   ```bash
   git clone <your-repo-url> era && cd era
   # Create .env with production values (set NEXT_PUBLIC_APP_URL to https://yourdomain.com or http://<OCI_PUBLIC_IP>)
   nano .env
   # Point Caddy to your domain for free automatic HTTPS SSL:
   nano deploy/Caddyfile
   docker compose up -d --build
   ```
5. **Update Auth & Razorpay Callbacks**:
   - **Supabase → Authentication → URL Configuration**: set Site URL and Redirect URL (`https://yourdomain.com/auth/callback`).
   - **Razorpay → Webhooks**: point `payment.captured`, `order.paid`, and `payment.failed` to `https://yourdomain.com/api/webhooks/payments` and add `RAZORPAY_WEBHOOK_SECRET` to `.env`.
   - Verify health at `https://yourdomain.com/api/health`.

---

## Deployment Checklist (Controlled Public Beta)

1. **Hosting**: Deploy via Oracle Cloud Docker Compose ([docker-compose.yml](docker-compose.yml)) or Node.js standalone server with all `.env.example` secrets configured.
2. **Razorpay Webhooks**: Point Razorpay Dashboard Webhooks (`payment.captured`, `order.paid`, `payment.failed`) to `https://<your-domain>/api/webhooks/payments` using `RAZORPAY_WEBHOOK_SECRET`.
3. **Admin Analytics**: Add team emails to `ADMIN_EMAILS` (comma-separated) to access `/admin/analytics`.
4. **SEO**: Set `NEXT_PUBLIC_APP_URL` to your canonical `https://` origin so `sitemap.xml`, `robots.txt`, and `/opengraph-image` emit production URLs.
