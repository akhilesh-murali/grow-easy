"use client";

import { useState, useCallback, useMemo } from "react";
import Link from "next/link";
import UploadZone from "@/components/UploadZone";
import CSVPreview from "@/components/CSVPreview";
import ImportProgress from "@/components/ImportProgress";
import ResultsTable from "@/components/ResultsTable";
import { parseCsvPreview, parseCsvFull } from "@/lib/csv";
import { createImport, subscribeToEvents, confirmImport } from "@/lib/api";

const PAGE_SIZE = 50;

type Stage = "upload" | "preview" | "processing" | "review" | "saved" | "error";

export default function Home() {
  const [stage, setStage] = useState<Stage>("upload");
  const [filename, setFilename] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [fullRows, setFullRows] = useState<Record<string, string>[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  const [importId, setImportId] = useState<string | null>(null);
  const [processed, setProcessed] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [aiCalls, setAiCalls] = useState(0);
  const [retries, setRetries] = useState(0);
  const [durationMs, setDurationMs] = useState<number | undefined>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));

  const currentRows = useMemo(
    () => fullRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [fullRows, currentPage]
  );

  const handleFile = useCallback(async (file: File) => {
    try {
      setError("");

      const preview = await parseCsvPreview(file);
      const full = await parseCsvFull(file);

      setFilename(file.name);
      setHeaders(preview.headers);
      setTotalRows(full.length);
      setFullRows(full);
      setCurrentPage(1);
      setStage("preview");
    } catch {
      setError("Failed to parse CSV file. Please ensure it's valid.");
      setStage("upload");
    }
  }, []);

  const handleConfirm = useCallback(async () => {
    try {
      setStage("processing");
      setError("");

      const { importId: id } = await createImport(filename, fullRows);
      setImportId(id);

      subscribeToEvents(id, {
        onProgress(data) {
          setProcessed(data.processed);
          setSkipped(data.skipped);
          setAiCalls(data.aiCalls);
          setRetries(data.retries);
        },
        onBatchComplete() {},
        onWarning(data) {
          console.warn("Warning:", data.message);
        },
        onComplete(data) {
          setDurationMs(data.durationMs);
          setProcessed(data.processed);
          setSkipped(data.skipped);
          setAiCalls(data.aiCalls);
          setRetries(data.retryCount);
          setStage("review");
        },
        onError(data) {
          setError(data.message);
          setStage("error");
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start import");
      setStage("upload");
    }
  }, [filename, fullRows]);

  const handleSave = useCallback(async () => {
    if (!importId) return;
    setSaving(true);
    setError("");
    try {
      await confirmImport(importId);
      setStage("saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save to database");
    } finally {
      setSaving(false);
    }
  }, [importId]);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">
          Import CSV Leads
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Upload a CSV file with lead data and let AI map it to your CRM format.
        </p>
      </div>

      {stage === "upload" && (
        <div className="space-y-4">
          <UploadZone onFile={handleFile} />
          <div className="text-center">
            <Link
              href="/imports"
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              Browse Saved Imports &rarr;
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 rounded-lg border border-red-200 dark:border-red-800">
          {error}
        </div>
      )}

      {stage === "preview" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="text-sm text-zinc-500 dark:text-zinc-400">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">{filename}</span>
              {" — "}{totalRows} rows, {headers.length} columns
            </div>
          </div>

          <CSVPreview
            headers={headers}
            rows={currentRows}
            totalRows={totalRows}
            page={currentPage}
            totalPages={totalPages}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />

          <div className="flex gap-3">
            <button
              onClick={handleConfirm}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              Confirm Import
            </button>
            <button
              onClick={() => {
                setStage("upload");
                setError("");
                setFullRows([]);
              }}
              className="px-5 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 border border-zinc-300 dark:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {stage === "processing" && (
        <div className="space-y-6">
          <ImportProgress
            processed={processed}
            skipped={skipped}
            total={totalRows}
            aiCalls={aiCalls}
            retries={retries}
          />
          <p className="text-xs text-zinc-400 dark:text-zinc-500 text-center">
            AI is analyzing and mapping your data. This may take a moment...
          </p>
        </div>
      )}

      {stage === "review" && (
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 font-medium">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            AI review complete — review the results before saving
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricBox label="Imported" value={processed} color="text-green-600 dark:text-green-400" />
            <MetricBox label="Skipped" value={skipped} color="text-amber-600 dark:text-amber-400" />
            <MetricBox label="AI Calls" value={aiCalls} />
            <MetricBox label="Duration" value={`${((durationMs || 0) / 1000).toFixed(1)}s`} />
            <MetricBox label="Total Rows" value={totalRows} />
            <MetricBox label="Retries" value={retries} />
          </div>

          {importId && processed > 0 && (
            <ResultsTable
              importId={importId}
              status="parsed"
              total={processed}
              title="Imported Records"
            />
          )}

          {importId && skipped > 0 && (
            <ResultsTable
              importId={importId}
              status="skipped"
              total={skipped}
              title="Skipped Records"
              emptyMessage="No records were skipped"
            />
          )}

          <div className="flex gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:bg-green-400 rounded-lg transition-colors flex items-center gap-2"
            >
              {saving && (
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {saving ? "Saving..." : "Save to Database"}
            </button>
            <button
              onClick={() => {
                setStage("upload");
                setError("");
                setFullRows([]);
                setImportId(null);
                setProcessed(0);
                setSkipped(0);
                setAiCalls(0);
                setRetries(0);
                setDurationMs(undefined);
              }}
              className="px-5 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 border border-zinc-300 dark:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              Discard & Start Over
            </button>
          </div>
        </div>
      )}

      {stage === "saved" && (
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400 font-medium">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Data saved to database successfully
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricBox label="Imported" value={processed} color="text-green-600 dark:text-green-400" />
            <MetricBox label="Skipped" value={skipped} color="text-amber-600 dark:text-amber-400" />
            <MetricBox label="AI Calls" value={aiCalls} />
            <MetricBox label="Duration" value={`${((durationMs || 0) / 1000).toFixed(1)}s`} />
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => {
                setStage("upload");
                setError("");
                setFullRows([]);
                setImportId(null);
                setProcessed(0);
                setSkipped(0);
                setAiCalls(0);
                setRetries(0);
                setDurationMs(undefined);
              }}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              Import Another File
            </button>
            <Link
              href="/imports"
              className="px-5 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 border border-zinc-300 dark:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors inline-flex items-center"
            >
              View Saved Imports
            </Link>
          </div>
        </div>
      )}

      {stage === "error" && (
        <div className="space-y-4">
          <div className="p-3 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 rounded-lg border border-red-200 dark:border-red-800">
            {error || "An error occurred during processing."}
          </div>
          <button
            onClick={() => {
              setStage("upload");
              setError("");
            }}
            className="px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}

function MetricBox({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color?: string;
}) {
  return (
    <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-3 text-center">
      <div className={`text-lg font-bold ${color || "text-zinc-800 dark:text-zinc-200"}`}>
        {value}
      </div>
      <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">{label}</div>
    </div>
  );
}
