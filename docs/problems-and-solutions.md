# Problems & Solutions

## 1. AI Output Is Unreliable / Hallucinates

**Problem**: LLMs are non-deterministic. Gemini may invent fields, use incorrect enum values, return malformed JSON, or miss records entirely. Blindly trusting AI output leads to corrupted data.

**Solution**: Always validate AI output with Zod schema before storing. If validation fails, retry the batch (up to 2 times). If still invalid, skip the batch and emit a warning event. This ensures only valid CRM records enter the database.

```
AI Output → Zod Schema → Valid? → Yes → Store
                        → No → Retry (max 2) → Still fails → Skip + Warning
```

Each Zod schema strictly enforces:
- Field types (string, number, date)
- Enum values (crm_status, data_source)
- Required fields (email or mobile)
- Date format (valid JS Date)

## 2. Rate Limits / API Quota Exceeded

**Problem**: Gemini's free tier has rate limits (60 RPM for Gemini 1.5 Flash). Processing 500 rows in batches of 10 requires 50 API calls. Without control, you'll hit limits within seconds.

**Solution**: 
- Use `p-limit(3)` to cap concurrent API calls to 3
- Implement exponential backoff on 429 responses
- Track per-import metrics (ai_calls) to monitor usage
- Emit `error` SSE event if quota is exceeded so user knows immediately

```
p-limit(3): [batch1] [batch2] [batch3]
            ...any finishes → [batch4] starts
            Always max 3 in-flight
```

## 3. CSV Is Too Large

**Problem**: A CSV with 50,000 rows would mean 5,000 AI calls, potentially taking hours. The frontend could also freeze trying to render millions of cells.

**Solution**:
- **Frontend**: PapaParse with `step` callback for streaming parse. Preview shows only first 50 rows. Virtualized table via @tanstack/react-virtual renders only visible rows.
- **Backend**: Server processes batches asynchronously. Frontend shows progress via SSE. User can navigate away and come back.
- **Future**: Implement row limit per import (e.g., 10,000 rows) with clear messaging.

## 4. Network Disruption During Processing

**Problem**: User closes browser tab or loses connection while AI processing is running. Backend continues but user never sees results.

**Solution**:
- SSE connections are "fire and forget" — backend continues processing regardless
- When user reconnects to `/imports/:id`, they see current status from DB
- SSE endpoint handles multiple concurrent listeners for the same import ID
- Results are persisted — no data loss on disconnect

## 5. Ambiguous Column Headers

**Problem**: A column named "Date" could mean lead creation date, birth date, or follow-up date. A column named "Phone" could be mobile or landline.

**Solution**: The Gemini prompt includes **semantic descriptions** for each CRM field, not just field names. For example:

```
name: The full name of the lead/person (e.g., "John Doe", "Sarah Johnson")
email: Primary email address of the lead
mobile_without_country_code: Mobile phone number WITHOUT country code prefix
country_code: Country code for the mobile number (e.g., "+91", "+1")
```

This teaches the AI to distinguish between similar columns by understanding *what each field means*, not just its name. Additionally, multiple phone numbers are handled by taking the first as primary and appending others to `crm_note`.

## 6. AI Uses Wrong Enum Values

**Problem**: Gemini might return `crm_status: "Interested"` instead of allowed values like `GOOD_LEAD_FOLLOW_UP` or create a new data source like `facebook_ads` instead of the allowed list.

**Solution**: Zod schema enforces exact enum values:

```typescript
const crmStatus = z.enum([
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE"
])
```

If AI returns an invalid value, Zod validation fails, triggering a retry. The prompt also explicitly lists allowed values with instructions to only use those.

## 7. Multiple Emails or Phone Numbers in One Field

**Problem**: Source data may have "email1; email2; email3" in a single cell, or multiple phone columns.

**Solution**: Prompt instructs AI:
- First email → `email` field
- Remaining emails → `crm_note` field (prefixed with "Additional emails: ")
- First mobile → `mobile_without_country_code` + `country_code`
- Remaining numbers → `crm_note` field (prefixed with "Additional phones: ")

## 8. No Email AND No Mobile Number

**Problem**: A record has neither email nor phone — impossible to contact, effectively useless as a lead.

**Solution**: Prompt instructs AI to skip such records entirely. The system tracks these as `skipped` with reason "No email or mobile number found". Stored in DB with `record_status: "skipped"` for audit trail.

## 9. Date Format Variations

**Problem**: Dates come in various formats: "2026-05-13", "05/13/2026", "May 13, 2026", "13-05-2026".

**Solution**: The prompt instructs AI to convert any date to ISO format (YYYY-MM-DD HH:mm:ss). Zod validates the output with `z.string().datetime()` or transforms to ensure `new Date(value)` is valid. Invalid dates are logged and set to null.

## 10. Prompt Drift / Changes Over Time

**Problem**: You improve the prompt, but old imports used different prompts. New records may have different structure than old records.

**Solution**: Version the prompt template. Store `prompt_version` in the `imports` table. Keep old prompt versions alongside new ones. This ensures:
- Reproducibility — you can understand why an old import produced specific results
- Backward compatibility — no breaking changes to existing data
- Iteration — you can improve prompts without fear

```
prompts/
  crm.v1.prompt.ts
  crm.v2.prompt.ts  ← current
```

## 11. SSE Memory Leaks

**Problem**: If clients subscribe to SSE but never disconnect cleanly, server accumulates dead connections.

**Solution**:
- Use `req.on('close', ...)` to clean up listeners when client disconnects
- Maintain a `Map<importId, Set<SSEConnection>>` and remove on disconnect
- Set a timeout (e.g., 5 minutes) for inactive connections
- Log connect/disconnect events for monitoring

## 12. Logging Overhead

**Problem**: Structured logging is powerful but verbose. Too much logging slows the application.

**Solution**: Use Pino — the fastest JSON logger for Node.js. Log levels:
- `info`: Import started/completed, batch completed
- `warn`: Batch retry, validation failure, skipped records
- `error`: API errors, unexpected failures
- `debug`: Full AI prompt and response (disabled in production via `level`)

Pino outputs JSON lines, making it easy to pipe to log aggregation tools.

## 13. Production Debugging Without Sensitive Data

**Problem**: Debugging production issues may require examining CSV data, but that could contain PII (emails, phones).

**Solution**:
- Log `batch_number` and `record_count` but not cell values
- Store `raw_data` in database but never log it
- Use correlation IDs (`importId`) to link log entries to specific imports
- For deep debugging, query the database directly (privileged access only)
