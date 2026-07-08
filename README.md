# GrowEasy AI CSV Lead Importer

An AI-powered CSV importer that ingests **any** lead CSV — Facebook Lead exports, Google Ads
exports, Excel sheets, other CRM exports, or manually made spreadsheets — and intelligently maps
it into the GrowEasy CRM schema, regardless of column names or layout.

Built for the GrowEasy Software Developer assignment.

## Live Links

## Live Links

- **Hosted app:** https://groweasy-csv-importer-eight-theta.vercel.app
- **Backend API:** https://groweasy-csv-importer-br9h.onrender.com
- **GitHub repo:** https://github.com/naganasur/groweasy-csv-importer

> Note: the backend runs on Render's free tier, which spins down after ~15 minutes of inactivity. The very first request after idle time can take 30-50 seconds while it wakes back up — this is expected, not a bug.

## How it works

1. **Upload** — user drags/drops or picks a CSV (frontend only, no server call yet).
2. **Preview** — the file is sent to `POST /api/csv/preview`, which parses it with `csv-parse`
   and returns the raw rows exactly as uploaded. No AI is involved at this step, per spec.
3. **Confirm** — user reviews the preview table, then clicks "Confirm & Import with AI".
4. **AI Import** — the raw rows are sent to `POST /api/csv/import`, which batches them
   (default 15 rows/batch) and sends each batch to an LLM (OpenAI by default) with a system
   prompt that encodes every mapping rule from the assignment (allowed `crm_status` values,
   allowed `data_source` values, date normalization, multi-email/phone handling, skip logic).
   Results are validated/sanitized server-side (never trust the LLM's enum output blindly) and
   returned as structured JSON with `records`, `skipped`, `totalImported`, `totalSkipped`.
5. **Result** — the frontend renders the final CRM table plus a skipped-rows table and summary
   stat cards.

## Project structure

```
groweasy-csv-importer/
├── backend/                    Express API
│   ├── server.js               App entry point
│   ├── routes/csvRoutes.js     /preview and /import endpoints
│   ├── services/
│   │   └── aiExtractionService.js   Batching + OpenAI calls + retries
│   └── utils/
│       ├── crmSchema.js        Single source of truth for fields/enums
│       ├── promptBuilder.js    System + per-batch user prompt
│       └── validator.js        Post-AI sanitization/defensive checks
├── frontend/                   Next.js app (App Router)
│   ├── app/page.js             4-step flow (Upload → Preview → Confirm → Result)
│   ├── components/
│   │   ├── UploadStep.jsx      Drag & drop + file picker
│   │   └── DataTable.jsx       Reusable sticky-header scrollable table
│   └── lib/api.js              Fetch wrapper for the backend
└── sample-data/                Two intentionally messy sample CSVs for testing
```

## Prerequisites

- Node.js 18+
- An OpenAI API key (or swap in Gemini/Claude — see "Using a different AI provider" below)

## Local setup

### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env and paste your OPENAI_API_KEY
npm install
npm run dev
```

Runs on `http://localhost:5000` by default. Health check: `GET /health`.

### 2. Frontend

```bash
cd frontend
cp .env.local.example .env.local
# NEXT_PUBLIC_API_BASE_URL should point at your backend (http://localhost:5000 for local dev)
npm install
npm run dev
```

Runs on `http://localhost:3000`.

### 3. Try it

Upload one of the CSVs in `sample-data/` — both intentionally use different, non-standard column
names to demonstrate the AI mapping working on unfamiliar layouts.

## API Reference

### `POST /api/csv/preview`
- Body: `multipart/form-data` with field `file` (the CSV)
- Response: `{ headers: string[], rows: object[], totalRows: number }`
- No AI calls happen here.

### `POST /api/csv/import`
- Body: `{ "rows": object[] }` — typically the `rows` array returned by `/preview`
- Response:
  ```json
  {
    "records": [ { "created_at": "...", "name": "...", ... } ],
    "skipped": [ { "row_index": 4, "reason": "No email or mobile number" } ],
    "totalImported": 4,
    "totalSkipped": 1,
    "totalReceived": 5,
    "batchErrors": []
  }
  ```

## Design decisions worth noting

- **Batching, not one-shot**: rows are chunked (default 15/batch, configurable via `BATCH_SIZE`)
  to stay within token limits and keep failures isolated to a single batch rather than the whole
  file.
- **Retry logic**: each batch retries up to 2 times with backoff before it's marked failed; if a
  batch ultimately fails, its rows are reported in `skipped` with a clear reason instead of
  silently vanishing or crashing the request.
- **Server-side validation after the AI call**: the LLM is asked to only use the 4 allowed
  `crm_status` values and 5 allowed `data_source` values, but the backend re-validates every
  record against those exact enums and blanks anything that slipped through — the schema is never
  trusted to the model alone.
- **Two-step network flow matches the spec exactly**: `/preview` never touches the AI provider;
  `/import` is only ever called after explicit user confirmation, so no AI cost is incurred just
  from uploading a file.

## Using a different AI provider

The AI call is isolated in `backend/services/aiExtractionService.js`. To swap OpenAI for Gemini or
Claude, replace the `openai.chat.completions.create(...)` call with the equivalent call for your
provider, keeping the same system/user prompt strings from `utils/promptBuilder.js` — the prompt
itself is provider-agnostic (plain JSON in / JSON out).

## Deployment

- **Frontend**: deploy `frontend/` to Vercel. Set `NEXT_PUBLIC_API_BASE_URL` to your backend's
  public URL in Vercel's environment variables.
- **Backend**: deploy `backend/` to Railway or Render. Set `OPENAI_API_KEY`, `OPENAI_MODEL`,
  `ALLOWED_ORIGINS` (your Vercel frontend URL), and optionally `BATCH_SIZE` as environment
  variables there.

## Possible next steps (bonus scope)

- Streaming batch progress to the frontend via Server-Sent Events for a live progress bar
- Virtualized rendering for the results table on very large CSVs
- A lightweight test suite around `validator.js` and `promptBuilder.js`
- Docker Compose setup for one-command local start of both services
