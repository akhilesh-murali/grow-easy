export interface CrmRecord {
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

export interface ImportSummary {
  id: string;
  filename: string;
  status: "pending" | "processing" | "completed" | "failed";
  totalRows: number;
  processedRows: number;
  skippedRows: number;
  aiCalls: number;
  retryCount: number;
  confirmed: boolean;
  durationMs: number | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface SseEvent {
  type: "progress" | "batch_complete" | "warning" | "complete" | "error";
  data: Record<string, unknown>;
}
