import pLimit from "p-limit";
import logger from "../middleware/logger.js";
import { extractWithGemini } from "./gemini.js";
import { sseManager } from "./sse.js";
import { crmBatchSchema } from "../validation/crm.schema.js";
import { createImport, updateImportStatus } from "../models/imports.js";
import { insertRecords } from "../models/records.js";
import { CrmRecord, RecordStatus } from "../types/index.js";

const CONCURRENCY = 3;
const BATCH_SIZE = 10;
const MAX_RETRIES = 2;

type ParsedRow = Record<string, string>;

interface BatchRecord {
  recordStatus: RecordStatus;
  skipReason?: string;
  batchNumber: number;
  aiLatencyMs: number;
  rawData: ParsedRow;
  created_at?: string;
  name?: string;
  email?: string;
  country_code?: string;
  mobile_without_country_code?: string;
  company?: string;
  city?: string;
  state?: string;
  country?: string;
  lead_owner?: string;
  crm_status?: string;
  crm_note?: string;
  data_source?: string;
  possession_time?: string;
  description?: string;
}

export async function startImport(
  filename: string,
  rows: ParsedRow[]
): Promise<string> {
  const importId = await createImport(filename, rows.length);

  updateImportStatus(importId, "processing", {
    startedAt: new Date().toISOString(),
  });

  processRows(importId, rows).catch((err) => {
    logger.error({ err, importId }, "Import processing failed");
    sseManager.sendEvent(importId, {
      type: "error",
      data: { message: "Import processing failed" },
    });
  });

  return importId;
}

async function processRows(importId: string, rows: ParsedRow[]) {
  const startTime = Date.now();
  const batches: ParsedRow[][] = [];

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    batches.push(rows.slice(i, i + BATCH_SIZE));
  }

  logger.info({ importId, totalRows: rows.length, batches: batches.length }, "Starting import");

  const limit = pLimit(CONCURRENCY);
  let processedCount = 0;
  let skippedCount = 0;
  let totalAiCalls = 0;
  let totalRetries = 0;

  const results = await Promise.allSettled(
    batches.map((batch, index) =>
      limit(async () => {
        const batchNumber = index + 1;
        const result = await processBatchWithRetry(importId, batch, batchNumber);

        const batchValidCount = result.records.filter(
          (r) => r.recordStatus === "parsed"
        ).length;
        const batchSkippedCount = result.records.filter(
          (r) => r.recordStatus === "skipped"
        ).length;
        processedCount += batchValidCount;
        skippedCount += batchSkippedCount;
        totalAiCalls += result.aiCalls;
        totalRetries += result.retries;

        await updateImportStatus(importId, "processing", {
          processedRows: processedCount,
          skippedRows: skippedCount,
          aiCalls: totalAiCalls,
          retryCount: totalRetries,
        });

        sseManager.sendEvent(importId, {
          type: "progress",
          data: {
            processed: processedCount,
            skipped: skippedCount,
            total: rows.length,
            aiCalls: totalAiCalls,
            retries: totalRetries,
          },
        });

        sseManager.sendEvent(importId, {
          type: "batch_complete",
          data: {
            batchNumber,
            records: result.records.length,
            latencyMs: result.latencyMs,
          },
        });
      })
    )
  );

  const durationMs = Date.now() - startTime;

  const failedBatches = results.filter(
    (r) => r.status === "rejected"
  ).length;

  if (failedBatches > 0) {
    logger.warn({ importId, failedBatches }, "Some batches failed");
  }

  await updateImportStatus(importId, "completed", {
    processedRows: processedCount,
    skippedRows: skippedCount,
    aiCalls: totalAiCalls,
    retryCount: totalRetries,
    completedAt: new Date().toISOString(),
    durationMs,
  });

  sseManager.sendEvent(importId, {
    type: "complete",
    data: {
      importId,
      processed: processedCount,
      skipped: skippedCount,
      total: rows.length,
      durationMs,
      aiCalls: totalAiCalls,
      retryCount: totalRetries,
    },
  });

  logger.info(
    { importId, processedCount, skippedCount, durationMs, aiCalls: totalAiCalls },
    "Import completed"
  );
}

async function processBatchWithRetry(
  importId: string,
  batch: ParsedRow[],
  batchNumber: number
): Promise<{
  records: BatchRecord[];
  skipped: boolean;
  aiCalls: number;
  retries: number;
  latencyMs: number;
}> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const { records: aiRecords, latencyMs } = await extractWithGemini(batch);

      const { validRecords, skippedRecords } = validateAiRecords(
        aiRecords,
        batch,
        batchNumber,
        latencyMs
      );

      const allRecords = [...validRecords, ...skippedRecords];
      await insertRecords(importId, allRecords);

      return {
        records: allRecords,
        skipped: skippedRecords.length > 0,
        aiCalls: attempt + 1,
        retries: attempt,
        latencyMs,
      };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      logger.warn(
        { importId, batchNumber, attempt, err: lastError.message },
        "Batch attempt failed, retrying..."
      );
    }
  }

  logger.error(
    { importId, batchNumber, err: lastError?.message },
    "Batch failed after all retries, skipping"
  );

  sseManager.sendEvent(importId, {
    type: "warning",
    data: {
      batchNumber,
      message: `Batch failed after ${MAX_RETRIES + 1} attempts: ${lastError?.message}`,
      skipped: true,
    },
  });

  return {
    records: [],
    skipped: true,
    aiCalls: MAX_RETRIES + 1,
    retries: MAX_RETRIES,
    latencyMs: 0,
  };
}

export function validateAiRecords(
  aiRecords: CrmRecord[],
  originalBatch: ParsedRow[],
  batchNumber: number,
  aiLatencyMs: number
) {
  console.log("ai",aiRecords,"or",originalBatch,"bn",batchNumber,"al",aiLatencyMs);
  
  const validRecords: BatchRecord[] = [];
  const skippedRecords: BatchRecord[] = [];

  for (let i = 0; i < aiRecords.length; i++) {
    const aiRecord = aiRecords[i];
    const rawRow = originalBatch[i] || {};

    const parseResult = crmBatchSchema.safeParse([aiRecord]);

    if (!parseResult.success) {
      const issues = parseResult.error.issues;
      const errors = issues.map((e: { message: string }) => e.message).join("; ");
      skippedRecords.push({
        ...aiRecord,
        recordStatus: "skipped" as RecordStatus,
        skipReason: `Validation failed: ${errors}`,
        batchNumber,
        aiLatencyMs,
        rawData: rawRow,
      });
      continue;
    }

    const validated = parseResult.data[0];
    // console.dir(validated, { depth: null });

    if (validated._skip) {
      skippedRecords.push({
        ...aiRecord,
        recordStatus: "skipped" as RecordStatus,
        skipReason: validated._skip_reason || "Skipped by AI",
        batchNumber,
        aiLatencyMs,
        rawData: rawRow,
      });
      continue;
    }

    if (!validated.email && !validated.mobile_without_country_code) {
      skippedRecords.push({
        ...aiRecord,
        recordStatus: "skipped" as RecordStatus,
        skipReason: "No email or mobile number found",
        batchNumber,
        aiLatencyMs,
        rawData: rawRow,
      });
      continue;
    }

    validRecords.push({
      ...aiRecord,
      recordStatus: "parsed" as RecordStatus,
      batchNumber,
      aiLatencyMs,
      rawData: rawRow,
    });
  }

  return { validRecords, skippedRecords };
}
