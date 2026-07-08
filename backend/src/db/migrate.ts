import pool from "./pool.js";

const migration = `
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  total_rows INTEGER NOT NULL DEFAULT 0,
  processed_rows INTEGER NOT NULL DEFAULT 0,
  skipped_rows INTEGER NOT NULL DEFAULT 0,
  ai_calls INTEGER NOT NULL DEFAULT 0,
  retry_count INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER,
  confirmed BOOLEAN NOT NULL DEFAULT false,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id UUID NOT NULL REFERENCES imports(id) ON DELETE CASCADE,
  record_status VARCHAR(50) NOT NULL DEFAULT 'parsed',
  skip_reason TEXT,
  batch_number INTEGER,
  ai_latency_ms INTEGER,
  confirmed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ,
  name VARCHAR(255),
  email VARCHAR(255),
  country_code VARCHAR(10),
  mobile_without_country_code VARCHAR(50),
  company VARCHAR(255),
  city VARCHAR(255),
  state VARCHAR(255),
  country VARCHAR(255),
  lead_owner VARCHAR(255),
  crm_status VARCHAR(50),
  crm_note TEXT,
  data_source VARCHAR(100),
  possession_time VARCHAR(100),
  description TEXT,
  raw_data JSONB,
  _created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_records_import_id ON records(import_id);
CREATE INDEX IF NOT EXISTS idx_records_status ON records(record_status);
CREATE INDEX IF NOT EXISTS idx_imports_confirmed ON imports(confirmed);
`;

export async function runMigrations() {
  try {
    await pool.query(migration);
    console.log("Migrations completed successfully");
  } catch (err) {
    console.error("Migration failed", err);
    throw err;
  }
}
