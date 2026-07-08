import pool from "../db/pool.js";
import { ImportSummary, ImportStatus } from "../types/index.js";

export async function createImport(
  filename: string,
  totalRows: number
): Promise<string> {
  const { rows } = await pool.query(
    `INSERT INTO imports (filename, total_rows) VALUES ($1, $2) RETURNING id`,
    [filename, totalRows]
  );
  return rows[0].id as string;
}

export async function getImport(id: string): Promise<ImportSummary | null> {
  const { rows } = await pool.query(
    `SELECT id, filename, status, total_rows, processed_rows, skipped_rows,
            ai_calls, retry_count, confirmed, duration_ms,
            started_at::text, completed_at::text, created_at::text
     FROM imports WHERE id = $1`,
    [id]
  );
  if (rows.length === 0) return null;

  const r = rows[0];
  return {
    id: r.id,
    filename: r.filename,
    status: r.status,
    totalRows: r.total_rows,
    processedRows: r.processed_rows,
    skippedRows: r.skipped_rows,
    aiCalls: r.ai_calls,
    retryCount: r.retry_count,
    confirmed: r.confirmed,
    durationMs: r.duration_ms,
    startedAt: r.started_at,
    completedAt: r.completed_at,
    createdAt: r.created_at,
  };
}

export async function listImports(confirmedOnly = false): Promise<ImportSummary[]> {
  let query = `SELECT id, filename, status, total_rows, processed_rows, skipped_rows,
                      ai_calls, retry_count, confirmed, duration_ms,
                      started_at::text, completed_at::text, created_at::text
               FROM imports`;
  const values: unknown[] = [];
  if (confirmedOnly) {
    query += " WHERE confirmed = true";
  }
  query += " ORDER BY created_at DESC";

  const { rows } = await pool.query(query, values);

  return rows.map((r) => ({
    id: r.id,
    filename: r.filename,
    status: r.status,
    totalRows: r.total_rows,
    processedRows: r.processed_rows,
    skippedRows: r.skipped_rows,
    aiCalls: r.ai_calls,
    retryCount: r.retry_count,
    confirmed: r.confirmed,
    durationMs: r.duration_ms,
    startedAt: r.started_at,
    completedAt: r.completed_at,
    createdAt: r.created_at,
  }));
}

export async function confirmImport(id: string): Promise<void> {
  await pool.query("UPDATE imports SET confirmed = true WHERE id = $1", [id]);
  await pool.query("UPDATE records SET confirmed = true WHERE import_id = $1", [id]);
}

export async function updateImportStatus(
  id: string,
  status: ImportStatus,
  updates?: Partial<{
    processedRows: number;
    skippedRows: number;
    aiCalls: number;
    retryCount: number;
    durationMs: number;
    startedAt: string;
    completedAt: string;
  }>
): Promise<void> {
  const sets: string[] = ["status = $2"];
  const values: (string | number | null)[] = [id, status];
  let idx = 3;

  if (updates?.processedRows !== undefined) {
    sets.push(`processed_rows = $${idx++}`);
    values.push(updates.processedRows);
  }
  if (updates?.skippedRows !== undefined) {
    sets.push(`skipped_rows = $${idx++}`);
    values.push(updates.skippedRows);
  }
  if (updates?.aiCalls !== undefined) {
    sets.push(`ai_calls = $${idx++}`);
    values.push(updates.aiCalls);
  }
  if (updates?.retryCount !== undefined) {
    sets.push(`retry_count = $${idx++}`);
    values.push(updates.retryCount);
  }
  if (updates?.durationMs !== undefined) {
    sets.push(`duration_ms = $${idx++}`);
    values.push(updates.durationMs);
  }
  if (updates?.startedAt !== undefined) {
    sets.push(`started_at = $${idx++}`);
    values.push(updates.startedAt);
  }
  if (updates?.completedAt !== undefined) {
    sets.push(`completed_at = $${idx++}`);
    values.push(updates.completedAt);
  }

  await pool.query(
    `UPDATE imports SET ${sets.join(", ")} WHERE id = $1`,
    values
  );
}
