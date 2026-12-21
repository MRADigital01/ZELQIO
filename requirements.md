# ZELQIO requirements and delivery status

## Identity
- Product: ZELQIO — Intelligent AI Assistant.
- Creator: Muhammad Rafay Abubakar.
- Brand: MRA Digital.

## Implemented in this repository
- Responsive static web UI with English/Roman Urdu/Urdu-compatible text entry.
- Gemini server integration with environment-configured model ID and optional fallback.
- Supabase email/password registration, login, logout, session validation and password-reset email request.
- Atomic first-registered-account Owner claim in SQL and backend-only Owner route enforcement.
- User-scoped conversations, messages, projects, notes and private file records.
- Conversation/project ownership validation before chat writes.
- Private file byte storage in Supabase Storage, max 25 MB.
- Owner SEO records with CSV/JSON import endpoints, CSV export, basic filters and audit events.
- Root Dockerfile and matching `/health` endpoint.

## Not yet implemented
- File parsers and indexing for all requested document formats, large workbook processing, semantic retrieval and source citations.
- XLSX spreadsheet import/export, multi-file batch processing, approval queue, data versioning and undo.
- Complete Owner SEO dashboard workflows and live Moz/Ahrefs adapters.
- Google OAuth and full password reset completion screen.
- Persistent memory/preferences and full profile UI.
- Automated integration tests against real Supabase/Gemini credentials.

## Security requirements
- `.env` is ignored by Git; `.env.example` is placeholders only.
- Gemini and Supabase service-role keys stay backend-side.
- Authenticated endpoints verify the Supabase token.
- Owner role is stored in the database claim and checked on the backend.
- User-owned records are filtered by authenticated user ID; SQL RLS policies are enabled.
- Missing provider configuration produces an explicit error, not a fake answer or invented SEO metric.

## Delivery requirements
- Edited source code, database schema and upgrade migration.
- Roman Urdu setup guide and README aligned with actual implementation.
- Node syntax checks and static contract tests.
