"use client";

interface ImportProgressProps {
  processed: number;
  skipped: number;
  total: number;
  aiCalls: number;
  retries: number;
  durationMs?: number;
}

export default function ImportProgress({
  processed,
  skipped,
  total,
  aiCalls,
  retries,
  durationMs,
}: ImportProgressProps) {
  const completed = processed + skipped;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const isComplete = completed >= total;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {isComplete ? "Complete" : "Processing..."}
          </span>
          <span className="text-xs text-zinc-400 dark:text-zinc-500">
            {completed} / {total} rows ({percent}%)
          </span>
        </div>
        <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isComplete
                ? "bg-green-500"
                : "bg-blue-500 animate-pulse"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <Metric label="Imported" value={processed} color="text-green-600 dark:text-green-400" />
        <Metric label="Skipped" value={skipped} color="text-amber-600 dark:text-amber-400" />
        <Metric label="AI Calls" value={aiCalls} />
        <Metric label="Retries" value={retries} />
        {durationMs !== undefined && (
          <Metric
            label="Duration"
            value={`${(durationMs / 1000).toFixed(1)}s`}
          />
        )}
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color?: string;
}) {
  return (
    <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-2.5 text-center">
      <div className={`font-semibold text-sm ${color || "text-zinc-800 dark:text-zinc-200"}`}>
        {value}
      </div>
      <div className="text-zinc-400 dark:text-zinc-500 mt-0.5">{label}</div>
    </div>
  );
}
