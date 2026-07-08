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
  _skip?: boolean;
  _skip_reason?: string;
}

export type CrmStatus =
  | "GOOD_LEAD_FOLLOW_UP"
  | "DID_NOT_CONNECT"
  | "BAD_LEAD"
  | "SALE_DONE";

export type DataSource =
  | "leads_on_demand"
  | "meridian_tower"
  | "eden_park"
  | "varah_swamy"
  | "sarjapur_plots"
  | "";

export type ImportStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed";

export type RecordStatus = "parsed" | "skipped";

export type SseEventType =
  | "progress"
  | "batch_complete"
  | "warning"
  | "complete"
  | "error";

export interface SseEvent {
  type: SseEventType;
  data: Record<string, unknown>;
}

export interface ImportSummary {
  id: string;
  filename: string;
  status: ImportStatus;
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
