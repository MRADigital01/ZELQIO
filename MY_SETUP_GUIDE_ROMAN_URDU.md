# ZELQIO Setup Guide — Roman Urdu

**Project:** ZELQIO — Intelligent AI Assistant  
**Creator:** Muhammad Rafay Abubakar  
**Brand:** MRA Digital

Yeh guide Android phone aur beginner user ko madde nazar rakh kar likhi gayi hai. Private keys sirf Supabase, Google AI Studio aur Render ke private settings mein paste karein. Chat, screenshot, GitHub issue ya frontend file mein kabhi share na karein.

## 1. ZIP aur project folder

1. ZIP extract karein. Root folder `ZELQIO` rakhein.
2. Root mein `package.json`, `.env.example`, `backend/`, `frontend/`, `database/`, `Dockerfile` aur yeh guide nazar aani chahiye.
3. GitHub repository ke root mein project ke andar ka content upload karein. ZIP ke andar extra duplicate folder nesting na banayein.
4. `.env` GitHub par upload nahi karni. `.gitignore` isay ignore karta hai.

## 2. Supabase project aur database

1. Chrome mein `https://supabase.com/dashboard` kholein aur login karein.
2. **New project** press karein. Project name `zelqio` rakh sakte hain. Database password private jagah save karein.
3. Project ready ho to left menu se **SQL Editor** kholein, **New query** press karein.
4. GitHub/Acode mein `database/schema.sql` kholein. Poora text copy karke SQL Editor mein paste karein aur **Run** press karein.
5. Run successful ho to tables aur private `zelqio-files` Storage bucket ban jayega.

**Agar pehle se purana ZELQIO database bana hua hai:** naya schema blindly dobara na chalayein. Pehle Supabase **Database > Backups** mein backup check karein, phir `database/migrations/002_upgrade_owner_and_seo_vault.sql` SQL Editor mein run karein. Yeh earliest registered Auth user ko Owner claim deta hai agar pehle se claim nahi hai.

## 3. Supabase Auth

1. Supabase mein **Authentication > Sign In / Providers** kholein.
2. **Email** provider enabled rakhein.
3. Production mein email confirmation enabled rakhna behtar hai. Signup ke baad inbox se confirmation link kholein.
4. **Authentication > URL Configuration** mein local test ke liye `http://localhost:3000` aur deployment ke liye apna Render URL Redirect URLs mein add karein. Password reset email isi allowlist par redirect hoti hai.
4. Google sign-in is build mein implement nahi hai. Sirf Supabase provider enable karne se Google login app mein kaam nahi karega.

## 4. Supabase keys kahan se milengi

1. Supabase **Project Settings > API** kholein.
2. Project URL copy karein.
3. Publishable/anon key copy karein.
4. `service_role` secret key sirf backend environment mein rakhein. Isay frontend, GitHub ya chat mein na daalein.

## 5. Gemini configure karein

1. `https://aistudio.google.com/app/apikey` kholein.
2. Apni Gemini API key create/copy karein.
3. `GEMINI_MODEL` mein woh exact model ID paste karein jo aap ke Google AI Studio/API project mein available aur enabled ho. Is project ne Gemini 3 Flash model ID ko independently verify nahi kiya. Naam guess karke na likhein.
4. Optional fallback ke liye `GEMINI_FALLBACK_API_KEY` aur `GEMINI_FALLBACK_MODEL` dono set karein. Do keys quota double nahi kartin; fallback sirf selected retryable errors par try hota hai.

## 6. Local `.env` file

`.env.example` ko copy karke project root mein exact naam `.env` rakhein. Location:

`ZELQIO/.env`

Acode mein project folder kholein, `.env.example` ki copy banayein, copy ka naam `.env` karein. `.env.txt` na banayein. Values `.env` mein paste karein, `frontend/` mein nahi.

Required values:

- `NODE_ENV=development`
- `PORT=3000`
- `APP_BASE_URL=http://localhost:3000`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`

Optional values:

- `GEMINI_FALLBACK_API_KEY`
- `GEMINI_FALLBACK_MODEL`
- `MOZ_ACCESS_ID`, `MOZ_SECRET_KEY`, `AHREFS_API_KEY` (no live adapters in this build)
- `SESSION_COOKIE_NAME=zelqio_access_token`
- `SESSION_COOKIE_SECURE=false` locally; production HTTPS par `true`

## 7. Owner kaise assign hota hai

Database trigger first Auth user ko atomic owner claim deta hai. PostgreSQL advisory lock race condition se bachata hai. Baad mein register hone wale accounts normal users hain. Owner API har request par backend mein database owner claim check karti hai. Purana `OWNER_EMAIL` variable ab use nahi hota; Owner assignment database mein hoti hai.

Agar aap ne pehle se accounts bana rakhe hain aur migration 002 chala rahe hain, earliest Auth account Owner hoga. Is liye migration se pehle confirm karein ke earliest account aap ka hi hai.

## 8. Local tests

Is project mein terminal/Node environment zaroori hai. Acode Android editor khud Node server ya npm commands run nahi karta. Aap ke current phone-only setup mein local npm tests execute karne ka built-in tareeqa nahi hai.

Desktop/Node environment milne par repository root mein commands:

```bash
npm ci
npm run check
npm test
npm start
```

Browser mein `http://localhost:3000` kholein. Health check: `http://localhost:3000/health`.

## 9. Render deployment

1. `https://github.com` mobile website kholein, sign in karein, **New repository** press karein aur repository **Private** rakhein.
2. Project files upload karein. `.env` upload na karein. Root mein Dockerfile hona chahiye.
3. `https://render.com` kholein, account banayein/login karein.
4. **New + > Web Service** select karein aur GitHub repository connect karein.
5. Environment mein **Docker** select karein. Render root `Dockerfile` use karega.
6. Health Check Path ` /health ` set karein (spaces ke baghair: `/health`).
7. **Environment** tab mein `.env.example` ki required variables add karein. Actual values yahin paste karein, GitHub par nahi.
8. `NODE_ENV=production`, `SESSION_COOKIE_SECURE=true`, aur `APP_BASE_URL` ko deployed Render URL par set karein.
9. **Save, Build & Deploy** press karein. Deploy complete hone ke baad `https://YOUR-SERVICE.onrender.com/health` kholein. JSON mein `ok: true` hona chahiye.

## 10. Features ki current hadain

- Chat real Gemini API call karta hai jab key aur valid model configured hon.
- Email/password signup, login, logout aur password-reset email request available hain.
- Projects aur Notes create/list/edit/delete APIs maujood hain; current UI mein add flows hain.
- Files private Supabase Storage mein upload hoti hain, max 25 MB. Is build mein PDF, Office, CSV aur doosre documents ka text parsing/indexing abhi complete nahi. Upload ka matlab searchable knowledge nahi.
- Owner Vault mein CSV import/export aur SEO record storage hai. XLSX/XLS workbook parsing, 10k-row spreadsheet processing, advanced filters, approval/undo/versioning abhi complete nahi.
- Moz/Ahrefs live metrics adapters aur Google OAuth abhi implement nahi.
- Voice browser Speech API par depend karti hai. Android Chrome mein browser/device support aur language pack ke mutabiq result badal sakta hai.

## 11. Security reminders

- `.env`, Gemini key aur Supabase service-role key GitHub par upload na karein.
- `robots.txt` security nahi hai. Private APIs backend authentication aur Owner authorization se protect hoti hain.
- `SESSION_COOKIE_SECURE=true` production HTTPS par rakhein.
- Agar key leak ho jaye to provider dashboard mein revoke karke nayi key banayein.
- Owner access ke liye first signup account confirm karein. Owner Vault normal users ke liye forbidden hai.

## 12. Basic test checklist

1. Supabase schema apply karein.
2. Render deploy aur `/health` test karein.
3. First account signup karein. Supabase email confirmation ho to confirm karein.
4. Login karke Gemini configured ho to chat message bhejein.
5. Project aur Note add karke list mein dekhein.
6. 25 MB se chhoti allowed file upload karein; Files view mein `stored_pending_parser` status dikhna expected hai.
7. First account se Owner Vault open karein. Dusre account se Owner Vault request 403 honi chahiye.
8. CSV import ke liye header names `domain,niche,da,dr,organic_traffic,traffic_country,spam_score,guest_post_available,notes` use karein. Export CSV button se records download karein.

Agar koi step fail ho to error ka text note karein. Secret ya API key screenshot mein include na karein.
