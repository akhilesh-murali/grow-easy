# Architecture

## High-Level Flow

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT (Next.js)                      │
│                                                              │
│  1. User drops CSV file                                      │
│  2. PapaParse parses CSV entirely on client-side             │
│  3. Preview table shows first 50 rows (no AI yet)            │
│  4. User clicks "Confirm Import"                             │
│  5. POST /api/imports with { filename, rows: [...] }         │
│  6. Subscribe to GET /api/imports/:id/events (SSE)           │
│  7. Receive progress events → animate progress bar           │
│  8. On "complete" → redirect to results page                 │
│  9. Results page shows parsed records, skipped, metrics      │
└────────────────────────┬────────────────────────────────────┘
                         │ POST /api/imports
                         │ GET  /api/imports/:id/events (SSE)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                     SERVER (Express)                         │
│                                                              │
│  POST /api/imports                                           │
│    → Validate input                                          │
│    → Create import record (status: "pending")                │
│    → Respond immediately with { importId }                   │
│    → Start async processing in background                    │
│                                                              │
│  Processing Pipeline:                                        │
│    → Split rows into batches of 10                           │
│    → Process batches concurrently with p-limit(3)            │
│      For each batch:                                         │
│        → Call Gemini 1.5 Flash with CRM prompt               │
│        → Validate response with Zod schema                   │
│        → If valid → store records in DB                      │
│        → If invalid → retry (max 2)                          │
│        → If still invalid → skip batch, emit "warning"       │
│        → Emit SSE event: { type: "progress", ... }           │
│    → On all batches complete:                                │
│        → Update import (status: "completed", metrics)        │
│        → Emit SSE event: { type: "complete", ... }           │
│                                                              │
│  GET /api/imports/:id/events                                 │
│    → Establish SSE connection                                │
│    → Stream events as processing progresses                  │
│    → Clean up on client disconnect                           │
│                                                              │
│  GET /api/imports/:id                                        │
│    → Return import summary + metrics                         │
│                                                              │
│  GET /api/imports/:id/records                                │
│    → Return paginated records (filter by status)             │
│                                                              │
│  GET /api/imports                                            │
│    → List all imports with summaries                         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                     DATABASE (PostgreSQL)                    │
│                                                              │
│  imports  ────  has many  ────  records                     │
│                                                              │
│  imports: id, filename, status, total_rows,                  │
│           processed_rows, skipped_rows, ai_calls,            │
│           retry_count, duration_ms, started_at,              │
│           completed_at, created_at                           │
│                                                              │
│  records: id, import_id (FK), record_status,                 │
│           skip_reason, batch_number, ai_latency_ms,          │
│           name, email, ..., raw_data (JSONB), created_at     │
└─────────────────────────────────────────────────────────────┘
```

## SSE Event Protocol

```
Client → Server:  GET /api/imports/:id/events
Server → Client:  text/event-stream

event: progress
data: {"processed": 10, "total": 100, "skipped": 0, "aiCalls": 1}

event: batch_complete
data: {"batchNumber": 1, "records": 10, "latencyMs": 2340}

event: warning
data: {"batchNumber": 3, "message": "Batch failed after 2 retries", "skipped": true}

event: complete
data: {"importId": "...", "processed": 95, "skipped": 5, "durationMs": 45000, "aiCalls": 12, "retryCount": 2}

event: error
data: {"message": "Gemini API quota exceeded"}
```

## Prompt Architecture

```
prompts/
  └── crm.prompt.ts
      - System instruction (role, rules, constraints)
      - CRM field definitions with semantic descriptions
      - Allowed enum values (crm_status, data_source)
      - Email/phone overflow rules
      - Skip rules (no email AND no mobile)
      - Date format instructions
      - Few-shot examples
      - Output format specification (JSON)
```

The prompt is a single, versioned template. Changing the prompt increments a version number stored alongside the import for reproducibility.

## Retry Logic

```
Batch fails Zod validation
  → Retry 1 (same prompt, same data)
  → Retry 2 (same prompt, same data)
  → Still failing → emit "warning" event, skip batch
```

Retries use the same prompt and data — the idea is that LLM output is non-deterministic, so a retry may produce valid output even if the first attempt failed.

## Key Principles

1. **Client-side first**: Preview before any server call
2. **Async by default**: Processing happens in background, client polls via SSE
3. **Never trust the AI**: Zod validation is mandatory before storage
4. **Observability**: Every AI call, retry, and batch is logged with duration
5. **Graceful degradation**: Failed batches are skipped, not blocking
6. **Idempotent records**: Each record maps to one CSV row, no duplicates
