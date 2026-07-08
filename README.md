# GrowEasy AI-Powered CSV Importer

An intelligent CSV import system that uses AI (Gemini) to automatically map arbitrary CSV columns to a standardized CRM format. No manual column mapping required — just upload and confirm.

## How the AI Understands Arbitrary CSVs

The core challenge is **semantic field mapping**. Different sources use different column names for the same data:

| Source Column | AI Maps To | Why |
|---|---|---|
| `Client Name`, `Full Name`, `Name`, `Customer` | `name` | All refer to the person's name |
| `Contact`, `Phone`, `Mobile`, `Cell`, `Telephone` | `mobile_without_country_code` | All refer to a phone number |
| `Email Address`, `E-mail`, `Email ID`, `Mail` | `email` | All refer to an email address |
| `Remarks`, `Notes`, `Comments`, `Description` | `crm_note` | All contain additional information |
| `Lead Owner`, `Assigned To`, `Sales Person`, `Owner` | `lead_owner` | All refer to the person responsible |
| `Company Name`, `Organization`, `Business`, `Firm` | `company` | All refer to the organization |
| `Status`, `Lead Status`, `Stage` | `crm_status` | All refer to the lead's current state |
| `Source`, `Lead Source`, `Campaign`, `Channel` | `data_source` | All refer to where the lead came from |

The AI doesn't just match column names — it understands the **semantic meaning** of each column based on its header, the data within it, and the context of other columns.

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                   Client (Next.js)                     │
│                                                        │
│  Upload CSV → PapaParse (client-side) → Preview →     │
│  Confirm → POST /api/imports → SSE events → Results   │
└─────────────────────┬──────────────────────────────────┘
                      │
                      ▼
┌──────────────────────────────────────────────────────┐
│                  Server (Express)                      │
│                                                        │
│  POST /api/imports → Create import → Process batches  │
│  ├─ Batch 1 → Gemini 1.5 Flash → Zod validate → DB   │
│  ├─ Batch 2 → Gemini 1.5 Flash → Zod validate → DB   │
│  ├─ Batch 3 (concurrent, p-limit(3))                  │
│  ├─ ...                                               │
│  └─ SSE stream: progress | complete | error           │
└─────────────────────┬──────────────────────────────────┘
                      │
                      ▼
┌──────────────────────────────────────────────────────┐
│                 PostgreSQL Database                    │
│                                                        │
│  imports: id, filename, status, rows, metrics         │
│  records: id, import_id, status, all 15 CRM fields    │
└──────────────────────────────────────────────────────┘
```

## Folder Structure

```
growEasy/
├── frontend/                    # Next.js application
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx       # Root layout with header
│   │   │   ├── page.tsx         # Upload + preview + confirm flow
│   │   │   └── imports/
│   │   │       └── [id]/
│   │   │           └── page.tsx # Import detail page
│   │   ├── components/
│   │   │   ├── UploadZone.tsx   # Drag & drop file upload
│   │   │   ├── CSVPreview.tsx   # Raw CSV data table
│   │   │   ├── ImportProgress.tsx # AI processing progress bar
│   │   │   └── ResultsTable.tsx # Parsed CRM records table
│   │   ├── lib/
│   │   │   ├── api.ts           # API client + SSE subscriber
│   │   │   └── csv.ts           # PapaParse wrapper
│   │   └── types/
│   │       └── index.ts         # Shared TypeScript types
│   └── package.json
├── backend/                     # Express server
│   ├── src/
│   │   ├── app.ts               # Server entry point
│   │   ├── routes/
│   │   │   └── imports.ts       # API routes
│   │   ├── services/
│   │   │   ├── importer.ts      # Orchestrator (batch, retry, concurrency)
│   │   │   ├── gemini.ts        # Gemini API integration
│   │   │   └── sse.ts           # Server-Sent Events manager
│   │   ├── prompts/
│   │   │   └── crm.prompt.ts    # AI prompt template (versioned)
│   │   ├── validation/
│   │   │   └── crm.schema.ts    # Zod schemas for CRM records
│   │   ├── models/
│   │   │   ├── imports.ts       # Import DB queries
│   │   │   └── records.ts       # Records DB queries
│   │   ├── middleware/
│   │   │   ├── logger.ts        # Pino logger
│   │   │   └── error.ts         # Error handler
│   │   ├── db/
│   │   │   ├── pool.ts          # PostgreSQL connection pool
│   │   │   └── migrate.ts       # Schema migrations
│   │   └── types/
│   │       └── index.ts         # Shared types
│   └── package.json
├── docs/
│   ├── overview-and-use-case.md
│   ├── tech-stack.md
│   ├── architecture.md
│   └── problems-and-solutions.md
├── docker-compose.yml           # PostgreSQL for local dev
└── .gitignore
```

## Database Schema

### `imports` — tracks each uploaded file

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| filename | VARCHAR | Original filename |
| status | VARCHAR | pending → processing → completed / failed |
| total_rows | INT | Total rows in uploaded CSV |
| processed_rows | INT | Successfully parsed rows |
| skipped_rows | INT | Rows skipped (no email/mobile) |
| ai_calls | INT | Total Gemini API calls made |
| retry_count | INT | Total batch retries |
| duration_ms | INT | Total processing time |
| started_at | TIMESTAMPTZ | When processing started |
| completed_at | TIMESTAMPTZ | When processing completed |
| created_at | TIMESTAMPTZ | Record created |

### `records` — each extracted lead

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| import_id | UUID | Foreign key → imports |
| record_status | VARCHAR | parsed / skipped |
| skip_reason | TEXT | Why the record was skipped |
| batch_number | INT | Which batch processed this |
| ai_latency_ms | INT | AI response time |
| created_at | TIMESTAMPTZ | Lead creation date |
| name | VARCHAR | Lead name |
| email | VARCHAR | Primary email |
| country_code | VARCHAR | e.g., +91 |
| mobile_without_country_code | VARCHAR | Mobile number |
| company | VARCHAR | Company name |
| city | VARCHAR | City |
| state | VARCHAR | State |
| country | VARCHAR | Country |
| lead_owner | VARCHAR | Assigned owner |
| crm_status | VARCHAR | Lead status (enum) |
| crm_note | TEXT | Notes, extra emails/phones |
| data_source | VARCHAR | Source (enum) |
| possession_time | VARCHAR | Property possession time |
| description | TEXT | Additional description |
| raw_data | JSONB | Original CSV row preserved |
| _created_at | TIMESTAMPTZ | Record created |

## Prompt Design

The AI prompt (`backend/src/prompts/crm.prompt.ts`) is a versioned template that:

1. **Defines all 15 CRM fields** with semantic descriptions (not just names)
2. **Lists allowed enum values** for `crm_status` and `data_source`
3. **Specifies rules** for handling multiple emails/phones, date format, skip conditions
4. **Provides the actual CSV data** as JSON rows
5. **Requires JSON output** (no markdown, no explanation)

The prompt is versioned (`CRM_PROMPT_VERSION`) so prompt improvements can be tracked alongside import history.

## Batch Processing

- **Batch size**: 10 rows per Gemini call
- **Concurrency**: 3 batches at a time (`p-limit`)
- **Retry**: Failed batches retry up to 2 times (LLM output is non-deterministic)
- **Validation**: Every AI response is validated with Zod before storage
- **Skip**: Records without email AND mobile are skipped

## SSE Event Flow

```
Client subscribes: GET /api/imports/:id/events

event: connected          → Connection established
event: progress           → { processed, skipped, total, aiCalls }
event: batch_complete     → { batchNumber, records, latencyMs }
event: warning            → { batchNumber, message }
event: complete           → { importId, processed, skipped, durationMs, ... }
event: error              → { message }
```

## API Reference

### POST /api/imports
Create a new import and start AI processing.

```json
// Request
{ "filename": "leads.csv", "rows": [{ "Name": "John", ... }, ...] }

// Response (201)
{ "importId": "uuid" }
```

### GET /api/imports/:id/events
Subscribe to SSE events for real-time progress.

### GET /api/imports/:id
Get import summary.

```json
{
  "id": "uuid",
  "filename": "leads.csv",
  "status": "completed",
  "totalRows": 100,
  "processedRows": 95,
  "skippedRows": 5,
  "aiCalls": 12,
  "retryCount": 1,
  "durationMs": 45000,
  "startedAt": "...",
  "completedAt": "...",
  "createdAt": "..."
}
```

### GET /api/imports/:id/records
Get paginated records. Filter by `?status=parsed|skipped`.

```json
{
  "records": [{ "name": "John", "email": "...", ... }],
  "total": 95
}
```

### GET /api/imports
List all imports.

## Getting Started

### Prerequisites

- Node.js 20+
- Docker (for local PostgreSQL)
- Gemini API key (free tier available)

### Setup

```bash
# 1. Clone and install
git clone <repo>
cd growEasy
npm install

# 2. Start PostgreSQL
docker compose up -d

# 3. Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env and set GEMINI_API_KEY

# 4. Start backend
cd backend
npm run dev

# 5. Start frontend (new terminal)
cd frontend
npm run dev
```

Open http://localhost:3000.

## Deployment

- **Frontend**: Deploy `frontend/` to Vercel
- **Backend**: Deploy `backend/` to Railway (includes PostgreSQL)
- Set environment variables on each platform

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS, PapaParse |
| Backend | Node.js, Express, TypeScript, Pino |
| AI | Gemini 1.5 Flash |
| Validation | Zod |
| Database | PostgreSQL |
| Infrastructure | Docker Compose, Vercel, Railway |

## Future Improvements

- Row limit with clear messaging for very large CSVs
- Virtualized table for rendering thousands of records
- Manual column mapping fallback (if AI confidence is low)
- Support for Excel (.xlsx) files
- CSV download of parsed results
- Authentication and multi-tenant support
- Webhook notifications on import completion
