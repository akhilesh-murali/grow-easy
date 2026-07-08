"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import ResultsTable from "@/components/ResultsTable";
import { getImport } from "@/lib/api";
import { ImportSummary } from "@/types";

export default function ImportDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [imp, setImp] = useState<ImportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    getImport(id)
      .then(setImp)
      .catch(() => setError("Import not found"))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {imp?.filename || "Import Details"}
          </h1>
          {imp && (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Imported on {new Date(imp.createdAt).toLocaleString()}
            </p>
          )}
        </div>
        <Link
          href="/imports"
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
        >
          &larr; Back to Imports
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-400 dark:text-zinc-500 text-center py-8">
          Loading...
        </p>
      ) : error ? (
        <div className="p-3 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/50 rounded-lg border border-red-200 dark:border-red-800">
          {error}
        </div>
      ) : imp ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricBox label="Imported" value={imp.processedRows} color="text-green-600 dark:text-green-400" />
            <MetricBox label="Skipped" value={imp.skippedRows} color="text-amber-600 dark:text-amber-400" />
            <MetricBox label="AI Calls" value={imp.aiCalls} />
            <MetricBox label="Duration" value={imp.durationMs ? `${(imp.durationMs / 1000).toFixed(1)}s` : "—"} />
            <MetricBox label="Total Rows" value={imp.totalRows} />
            <MetricBox label="Retries" value={imp.retryCount} />
          </div>

          {imp.processedRows > 0 && (
            <ResultsTable
              importId={imp.id}
              status="parsed"
              total={imp.processedRows}
              title="Imported Records"
            />
          )}

          {imp.skippedRows > 0 && (
            <ResultsTable
              importId={imp.id}
              status="skipped"
              total={imp.skippedRows}
              title="Skipped Records"
              emptyMessage="No records were skipped"
            />
          )}
        </>
      ) : null}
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
