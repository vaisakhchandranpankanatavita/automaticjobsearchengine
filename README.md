# Automatic Job Search, Apply & Document System

A personal (single-user, no auth) tool built with Next.js that:

- Searches Indeed for jobs via Playwright-based scraping (no official public
  Indeed API exists for third-party apps, so this drives a real browser
  against Indeed's search results).
- Generates a tailored resume and cover letter per job as PDFs, using an LLM
  call against your master resume profile and the job description.
- Auto-fills Indeed's "Easy Apply" flow with Playwright, uploads the
  generated resume, and **pauses before the final submit** for you to review
  a screenshot and confirm — it never submits without your say-so.
- Tracks every job, application, generated document, and automation run
  (scrape + apply) in Postgres, with a full audit trail.

## Stack

Next.js 16 (App Router) + TypeScript, Tailwind CSS, PostgreSQL + Prisma 7
(via `@prisma/adapter-pg`), Playwright, `@react-pdf/renderer`, Anthropic API
for document tailoring.

## Setup

1. **Postgres**: have a running Postgres instance and set `DATABASE_URL` in
   `.env` (copy `.env.example`). Locally:
   ```bash
   createdb jobsearch
   ```
2. **Install deps**:
   ```bash
   npm install
   ```
3. **Migrate the database**:
   ```bash
   npx prisma migrate dev
   ```
4. **Anthropic API key**: set `ANTHROPIC_API_KEY` in `.env` to enable
   document tailoring (resume/cover letter generation). Get one at
   https://console.anthropic.com/.
5. **Playwright browsers** (if not already installed):
   ```bash
   npx playwright install chromium
   ```
6. **Run the app**:
   ```bash
   npm run dev
   ```

## How it works

1. **Profile** (`/profile`) — fill in your master resume data (this is the
   source of truth used for tailoring; it is never invented by the LLM).
2. **Jobs** (`/jobs`) — run a search; a Playwright scrape runs in the
   background and new listings show up here as they're found.
3. Open a job and **Create application**.
4. On the application page, **Generate tailored documents** — renders a
   tailored resume + cover letter as PDFs (viewable/downloadable under
   `/documents/[id]`).
5. **Auto-fill application** — runs Playwright against Indeed's Easy Apply
   flow (if the listing has one; otherwise you're told to apply manually
   using the generated documents) and pauses before submitting.
6. Review the pre-submit screenshot and step log, then **Confirm & submit**
   to actually send the application.
7. Track status manually for downstream stages (interviewing, offer,
   rejected, etc.) on the application page; **Runs** (`/runs`) shows the
   full scrape/apply automation history for debugging.

You can also trigger the background workers directly from the CLI:

```bash
npm run scrape -- --query="frontend engineer" --location="Remote"
npm run apply-run -- --runId=<applyRunId> [--autoSubmit]
```

## Known limitations (v1)

- **Indeed scraping is fragile by nature.** Selectors live in
  `src/lib/indeed-selectors.ts` — when Indeed changes its markup, that's the
  first file to fix. Scraping also runs against Indeed's Terms of Service;
  use responsibly and expect occasional blocking/CAPTCHA.
- **Auto-apply only automates Indeed's own Easy Apply flow.** Listings that
  redirect to a third-party ATS (Greenhouse, Lever, Workday, etc.) are
  flagged `NEEDS_REVIEW` — you still get tailored documents, but submit
  manually.
- Single user, no authentication, sequential (non-concurrent) scrape/apply
  runs, local filesystem document storage — all reasonable simplifications
  for a personal tool, called out as deferred in the original design so they
  can be revisited if this grows beyond one user.

## Project layout

```
prisma/schema.prisma        Data model
src/app/(dashboard)/*        UI pages (jobs, applications, documents, profile, runs)
src/app/api/*                API routes
src/server/scraper/*         Indeed search + job detail scraping (Playwright)
src/server/apply/*           Easy Apply automation (Playwright)
src/server/documents/*       LLM tailoring + PDF templates
src/lib/*                    Shared clients/helpers (prisma, llm, pdf, storage)
workers/*                    Standalone CLI entry points for scrape/apply runs
storage/documents/*          Generated PDFs (gitignored)
```
