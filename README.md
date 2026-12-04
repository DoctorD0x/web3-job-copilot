# Web3 Job Copilot

An AI job-search copilot for Web3 and traditional roles, with a focus on Canada.

1. **CV & portfolio**: chat with an AI agent that builds a structured CV from your real experience and publishes a portfolio at `/p/<handle>`.
2. **Job scan & fit score**: a daily scan of exchange career pages, Moledao, Canadian company career pages, Adzuna Canada and Remotive. Each job is scored for fit, with reasons, gaps and Canadian work-authorization checks.
3. **Tailored CV & cover letter**: a JD breakdown, a tailored CV (print to PDF) and an editable cover letter for each job, or for any pasted JD.
4. **Recruiter inbox**: paste a message to get a translation, summary, legitimacy check, link check and ready-to-send replies.
5. **Interview prep**: question sets per round with model answers, plus voice or typed practice scored by AI.

Stack: Next.js 14 (App Router), Supabase (auth + Postgres with RLS), the Anthropic API and Vercel (hosting + daily cron). The UI is bilingual (Tiếng Việt / English).

## Setup

### 1. Supabase
1. **SQL Editor → New query**: paste and run `supabase/migrations/0001_init.sql`, then run `0002_tracks_markets.sql`.
2. **Authentication → Providers**: enable **Email** (magic link). Optionally enable **Google**, which needs a Google Cloud OAuth client whose redirect URI is the callback URL shown in Supabase.
3. **Authentication → URL Configuration**:
   - Site URL: `https://<your-vercel-domain>`
   - Redirect URLs: `https://<your-vercel-domain>/auth/callback` and `http://localhost:3000/auth/callback`
4. **Project Settings → API**: copy the Project URL, the `anon` key and the `service_role` key. Paste them only into Vercel, never into a chat.

### 2. Vercel
1. **Add New → Project**: import `DoctorD0x/web3-job-copilot`. The framework is detected as Next.js.
2. **Settings → Environment Variables**: add every variable from `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `ANTHROPIC_API_KEY`
   - `CRON_SECRET`: any long random string
   - `NEXT_PUBLIC_SITE_URL`: `https://<your-vercel-domain>`
   - Optional: `ADZUNA_APP_ID` and `ADZUNA_APP_KEY` (free at developer.adzuna.com) for Canadian traditional jobs
3. Redeploy. The cron in `vercel.json` runs `/api/cron/scan` daily at 01:00 UTC (08:00 Vietnam time).

### 3. First run
- Sign in, open **CV & Portfolio** and paste your old CV into the chat.
- Open **Matched jobs → What you're looking for**. Pick the job types (Web3 or Traditional), the markets (Canada, Vietnam, APAC, Remote) and your Canadian work authorization.
- To fill the job table right away, trigger the scan once: `curl -H "Authorization: Bearer $CRON_SECRET" https://<domain>/api/cron/scan`. The JSON response lists every source and whether it worked.

## Job sources
Edit `lib/sources/companies.ts` to add or remove companies (by ATS slug) or to change search keywords. A wrong slug only skips that company, and the scan report shows which ones failed.

| Source | Track | Notes |
|---|---|---|
| Greenhouse / Lever / Ashby career pages | Web3 + traditional | Exchanges, plus Canadian tech and fintech |
| Moledao | Web3 | Asian exchanges (KCEX, MEXC, Gate, Bitget, BingX...) |
| Adzuna Canada | Traditional | Needs free API keys |
| Remotive | Both | Remote jobs open to Canada or worldwide |

## Local development
```bash
cp .env.example .env.local   # fill in values
npm install
npm run dev
```
