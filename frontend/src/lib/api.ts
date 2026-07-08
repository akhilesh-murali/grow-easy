import { CrmRecord, ImportSummary } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export async function createImport(
  filename: string,
  rows: Record<string, string>[]
): Promise<{ importId: string }> {
  const res = await fetch(`${API_URL}/api/imports`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename, rows }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Failed to create import" }));
    throw new Error(err.error || "Failed to create import");
  }

  return res.json();
}

export async function getImport(id: string): Promise<ImportSummary> {
  const res = await fetch(`${API_URL}/api/imports/${id}`);
  if (!res.ok) throw new Error("Failed to fetch import");
  return res.json();
}

export async function listImports(confirmedOnly = false): Promise<{ imports: ImportSummary[] }> {
  const params = confirmedOnly ? "?confirmed=true" : "";
  const res = await fetch(`${API_URL}/api/imports${params}`);
  if (!res.ok) throw new Error("Failed to fetch imports");
  return res.json();
}

export async function confirmImport(id: string): Promise<{ success: boolean; processed: number; skipped: number }> {
  const res = await fetch(`${API_URL}/api/imports/${id}/confirm`, {
    method: "POST",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Failed to confirm import" }));
    throw new Error(err.error || "Failed to confirm import");
  }
  return res.json();
}

export async function getRecords(
  id: string,
  status?: "parsed" | "skipped",
  page = 1,
  limit = 50
): Promise<{ records: CrmRecord[]; total: number }> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) params.set("status", status);

  const res = await fetch(`${API_URL}/api/imports/${id}/records?${params}`);
  if (!res.ok) throw new Error("Failed to fetch records");
  return res.json();
}

export function subscribeToEvents(
  id: string,
  handlers: {
    onProgress?: (data: { processed: number; skipped: number; total: number; aiCalls: number; retries: number }) => void;
    onBatchComplete?: (data: { batchNumber: number; records: number; latencyMs: number }) => void;
    onWarning?: (data: { batchNumber: number; message: string }) => void;
    onComplete?: (data: { importId: string; processed: number; skipped: number; total: number; durationMs: number; aiCalls: number; retryCount: number }) => void;
    onError?: (data: { message: string }) => void;
  }
): () => void {
  const eventSource = new EventSource(`${API_URL}/api/imports/${id}/events`);

  eventSource.addEventListener("progress", (e) => {
    handlers.onProgress?.(JSON.parse(e.data));
  });

  eventSource.addEventListener("batch_complete", (e) => {
    handlers.onBatchComplete?.(JSON.parse(e.data));
  });

  eventSource.addEventListener("warning", (e) => {
    handlers.onWarning?.(JSON.parse(e.data));
  });

  eventSource.addEventListener("complete", (e) => {
    handlers.onComplete?.(JSON.parse(e.data));
    eventSource.close();
  });

  eventSource.addEventListener("error", (e) => {
    handlers.onError?.({ message: "Connection lost" });
    eventSource.close();
  });

  return () => eventSource.close();
}
