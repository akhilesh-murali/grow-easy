import pool from "../db/pool.js";
import { CrmRecord, RecordStatus } from "../types/index.js";

export async function insertRecords(
  importId: string,
  records: (CrmRecord & {
    recordStatus: RecordStatus;
    skipReason?: string;
    batchNumber?: number;
    aiLatencyMs?: number;
    rawData?: Record<string, string>;
  })[]
): Promise<void> {
  if (records.length === 0) return;

  const values: unknown[] = [];
  const placeholders: string[] = [];

  records.forEach((r, i) => {
    const base = i * 20;
    placeholders.push(
      `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13}, $${base + 14}, $${base + 15}, $${base + 16}, $${base + 17}, $${base + 18}, $${base + 19}, $${base + 20})`
    );
    values.push(
      importId,
      r.recordStatus,
      r.skipReason || null,
      r.batchNumber || null,
      r.aiLatencyMs || null,
      false,
      r.created_at || null,
      r.name || null,
      r.email || null,
      r.country_code || null,
      r.mobile_without_country_code || null,
      r.company || null,
      r.city || null,
      r.state || null,
      r.country || null,
      r.lead_owner || null,
      r.crm_status || null,
      r.crm_note || null,
      r.data_source || null,
      r.rawData ? JSON.stringify(r.rawData) : null
    );
  });

  await pool.query(
    `INSERT INTO records (import_id, record_status, skip_reason, batch_number, ai_latency_ms, confirmed,
      created_at, name, email, country_code, mobile_without_country_code,
      company, city, state, country, lead_owner, crm_status, crm_note, data_source, raw_data)
     VALUES ${placeholders.join(", ")}`,
    values
  );
}

export async function getRecords(
  importId: string,
  status?: RecordStatus,
  page = 1,
  limit = 50
): Promise<{ records: CrmRecord[]; total: number }> {
  const conditions = ["import_id = $1"];
  const values: unknown[] = [importId];
  let idx = 2;

  if (status) {
    conditions.push(`record_status = $${idx++}`);
    values.push(status);
  }

  const offset = (page - 1) * limit;

  const countResult = await pool.query(
    `SELECT COUNT(*) FROM records WHERE ${conditions.join(" AND ")}`,
    values
  );
  const total = parseInt(countResult.rows[0].count, 10);

  const { rows } = await pool.query(
    `SELECT created_at, name, email, country_code, mobile_without_country_code,
            company, city, state, country, lead_owner, crm_status, crm_note,
            data_source, possession_time, description
     FROM records
     WHERE ${conditions.join(" AND ")}
     ORDER BY _created_at ASC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    [...values, limit, offset]
  );

  return { records: rows, total };
}
