# ZELQIO architecture and implementation status

## Product

ZELQIO — Intelligent AI Assistant. Created by Muhammad Rafay Abubakar | MRA Digital.

## Runtime

- `frontend/`: static HTML, CSS and browser ES modules.
- `backend/`: Express API, Supabase Auth verification, privileged database/storage access and Gemini provider calls.
- `database/schema.sql`: new-project schema, row-level policies, private Storage bucket and atomic first-owner trigger.
- `database/migrations/002_upgrade_owner_and_seo_vault.sql`: upgrade path for the earlier schema.
- Root `Dockerfile`: one Node container serves both frontend and `/api/*`; no separate frontend host is configured.

## Security boundaries

- Provider credentials are read by backend `dotenv`/process environment only.
- Supabase access tokens are held in an HttpOnly, same-site session cookie; the browser API does not persist bearer tokens in localStorage. Supabase verifies the token before private routes run.
- Backend data queries include the authenticated user's ID. Conversation and project IDs are checked before chat writes.
- The first Auth user is assigned an owner claim inside a PostgreSQL trigger. An advisory transaction lock serializes competing signups. Later accounts are regular users.
- `requireOwner` checks the singleton `owner_claims` row on every Owner API request. A frontend navigation item is not an authorization control.
- User file uploads are written to a private Storage bucket under a path prefixed by the authenticated user ID.
- Helmet security headers, a restrictive Content Security Policy, JSON/body limits, Zod validation and API rate limiting are enabled.

## Gemini

The backend calls the Google Generative Language `generateContent` REST endpoint and passes the API key in a server-side request header. The model ID is environment-configured and has no hard-coded default. Use a model ID listed as available in the user's Google AI Studio project. The fallback key/model are used only for configured retryable provider errors; keys do not combine quotas.

## Implemented workspace features

- Supabase email/password signup/login/logout, `/me`, and password-reset email request.
- Chat conversations and messages, project and note create/list/update/delete endpoints.
- Private binary file upload and delete endpoints (25 MB max). Uploaded files are stored but not parsed/indexed.
- Owner-only SEO record CRUD/import/export groundwork, CSV import/export, simple server-side filters, and audit log writes.
- Health endpoints `/health` and `/api/health`.

## Known incomplete work

- Document parsing for PDF, XLSX, XLS, DOCX, CSV, TXT, MD, JSON and HTML; chunk generation; semantic retrieval; and source/page/sheet/row citations.
- Large-workbook processing and XLSX import/export.
- Full SEO Vault spreadsheet workflow, review/approval, version history/undo, and live Moz/Ahrefs provider adapters.
- Google OAuth, full password-reset completion UX, persistent memory/preferences UI, and complete profile management.
- Production integration tests against live Supabase and Gemini accounts.

Do not infer these features from UI labels, database placeholders, or environment-variable names.

## Deployment

Render Docker Web Service is the supported deployment shape in this repository. Render health-check path is `/health`. The app serves frontend and backend from the same origin, so no separate CORS configuration is needed for this topology. Vercel split deployment is not configured.
