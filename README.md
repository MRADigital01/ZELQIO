# ZELQIO — Intelligent AI Assistant

Created by **Muhammad Rafay Abubakar** | **MRA Digital**.

ZELQIO is a mobile-friendly web assistant built with a static HTML/CSS/JavaScript frontend, an Express backend, Supabase Auth/Postgres/Storage, and the Gemini API. The included Dockerfile serves the frontend and API from one Render web service.

## Current implementation status

Implemented in this source tree:
- Email/password signup, login, logout, current-user endpoint, and password-reset email request through Supabase Auth.
- First-account Owner claim in SQL, serialized with a PostgreSQL advisory transaction lock. Later accounts remain regular users.
- Backend Owner authorization based on the database claim, not a frontend flag or `OWNER_EMAIL`.
- User-scoped conversation/project/note/file queries and conversation/project ownership checks.
- Gemini chat with chronological prior history, server-only API keys, timeout, and configured fallback retry.
- Private Supabase Storage upload for files up to 25 MB; file metadata is recorded per user.
- Owner SEO record API, CSV import/export, basic filters through SQL data, and audit events.
- Health endpoints at `/health` and `/api/health`.

Not complete in this release:
- PDF/XLS/XLSX/DOCX parsing, chunk indexing, semantic retrieval, and citations. Upload stores the original file securely, but does not make its contents searchable. `knowledge_chunks` is schema groundwork only.
- Spreadsheet XLSX import/export, review/approval workflow, version rollback, and full SEO spreadsheet intelligence. The implemented import/export path is CSV/JSON only.
- Live Moz/Ahrefs adapters. Their environment variables are placeholders and do not enable provider calls.
- Google OAuth, Microsoft/GitHub OAuth, and in-app password-change callback handling. Password-reset email request is implemented, but the redirect completion UX needs additional work.
- Persistent user memory/preferences UI and a complete profile editor.

Do not describe these incomplete items as production-ready.

## Requirements

- Node.js 20 or newer.
- A Supabase project with the SQL schema applied.
- A Gemini API key and a model ID currently supported by the selected Google AI Studio project.

## Local setup

1. Copy `.env.example` to `.env` in the repository root.
2. Fill in private backend values. Never commit `.env`.
3. Run `npm ci` (or `npm install` if no lockfile is available).
4. Run `npm run check` and `npm test`.
5. Run `npm start`, then open `http://localhost:3000`.

See `MY_SETUP_GUIDE_ROMAN_URDU.md` for Android-friendly setup and deployment steps.

## Environment variables

See `.env.example`. All values are read by the backend from the repository-root `.env` locally or the Render Environment dashboard in production. No frontend build-time secret variables are used.

## Database

For a new Supabase project, run `database/schema.sql` once in SQL Editor. For an existing older ZELQIO database, run `database/migrations/002_upgrade_owner_and_seo_vault.sql` after reviewing a database backup. The migration claims Owner for the earliest existing Auth account if no owner claim exists.

## Deployment

Deploy the repository as a Docker Web Service on Render. Set health-check path to `/health`. Add environment variables in Render's Environment tab. Never upload `.env` or expose `SUPABASE_SERVICE_ROLE_KEY` or Gemini keys in browser code.
