# ERA Backend Setup & Environment Guide

## 1. Environment Variables

Copy `.env.example` to `.env.local` and supply your Supabase project credentials:

| Variable | Visibility | Description |
| --- | --- | --- |
| `SUPABASE_URL` | Public (via `next.config.ts`) | Supabase project URL (`https://<ref>.supabase.co`). |
| `SUPABASE_ANON_KEY` | Public (via `next.config.ts`) | Supabase anonymous public key used by browser SSR client & RLS-enforced queries. |
| `APP_URL` | Public (via `next.config.ts`) | Canonical site origin (e.g. `http://localhost:3000` or production domain) for OAuth & password reset callbacks. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Privileged service-role key used exclusively inside server modules (`src/lib/supabase/admin.ts`) for atomic credit RPCs, signed URL minting, and storage cleanup. Never expose to the client. |
| `ERA_IMAGE_PROVIDER` | **Server-Only** | Active AI provider adapter key (`openai` by default via `src/lib/ai/registry.ts`). |
| `OPENAI_API_KEY` | **Server-Only** | Official OpenAI API key used by `OpenAIImageProvider` (`src/lib/ai/providers/openai.ts`). Never expose to the client. |
| `OPENAI_IMAGE_MODEL` | **Server-Only** | OpenAI image model (`gpt-image-1` by default). |
| `OPENAI_IMAGE_TIMEOUT_MS` | **Server-Only** | Request timeout in milliseconds (`90000` by default). |
| `PAYMENT_WEBHOOK_SECRET` | **Server-Only** | HMAC-SHA256 secret used to verify incoming payment settlement webhooks (`x-era-signature` header) at `/api/webhooks/payments`. |

---

## 2. Database & Storage Migrations

Run the SQL migrations in `supabase/migrations/` in order via the Supabase CLI (`supabase db push`) or the Supabase SQL Editor:

1. `supabase/migrations/202612070001_initial_schema.sql`
   - Creates `profiles`, `templates`, `transformations`, `generation_jobs`, `transactions`, `saved_collections`, `collection_items`.
   - Installs `handle_new_user()` trigger (creates profile with 3 credits + default `"Favorites"` collection).
   - Installs `prevent_profile_privilege_escalation()` trigger blocking client-side modifications to `credits` or `subscription_plan`.
   - Installs `service_role`-only RPCs: `deduct_user_credits`, `refund_user_credits`, `apply_completed_transaction`.
   - Enables Row Level Security (RLS) across all 7 tables.
2. `supabase/migrations/202612070002_storage_buckets.sql`
   - Creates three **private** storage buckets (`era-originals`, `era-generated`, `era-avatars`) with MIME & file size limits and owner-only folder RLS policies (`{user_id}/...`).
3. `supabase/migrations/202612070003_seed_templates.sql`
   - Seeds the 10 curated ERA templates.

---

## 3. Authentication & Google OAuth Setup

1. In Supabase Dashboard → **Authentication → Providers**, enable **Email** and **Google**.
2. Add your callback URL under **Authentication → URL Configuration → Redirect URLs**:
   - `http://localhost:3000/auth/callback`
   - `https://your-production-domain.com/auth/callback`
3. Route protection for `/dashboard` is enforced in `src/proxy.ts` (Next.js 16 `proxy` convention).

---

## 4. API Endpoints Overview

| Method & Path | Auth | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | Reports Supabase & inference configuration status. |
| `GET /api/templates` | Public | Lists active transformation templates from `public.templates`. |
| `GET, PATCH /api/profile` | Auth | Reads signed profile & updates allowed fields (`username`). |
| `POST, DELETE /api/profile/avatar` | Auth | Uploads/deletes private avatar in `era-avatars/{user_id}/avatar.*`. |
| `GET, POST /api/transformations` | Auth | Lists user transformations with signed URLs; validates magic bytes + likeness consent + deducts credits + stores original in `era-originals/{user_id}/{id}.*`. |
| `GET, DELETE /api/transformations/[id]` | Owner | Fetches single transformation or deletes `original`, `generated`, or `all` objects & rows. |
| `GET /api/transformations/[id]/signed-url` | Owner | Mints short-lived download (5 min) or share (15 min) signed URLs after verifying ownership. |
| `GET, POST /api/collections` | Auth | Lists/creates user `saved_collections`. |
| `POST, DELETE /api/collections/items` | Owner | Adds/removes owned transformations to/from owned collections. |
| `GET, POST /api/transactions` | Auth | Lists user transactions or initializes pending INR checkout intent. |
| `POST /api/webhooks/payments` | HMAC | Verifies `x-era-signature` and settles credits/plan atomically via `apply_completed_transaction`. |
| `POST /api/auth/logout` | Session | Signs out and clears auth cookies. |
