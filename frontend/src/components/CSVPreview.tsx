"use client";

interface CSVPreviewProps {
  headers: string[];
  rows: Record<string, string>[];
  totalRows: number;
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export default function CSVPreview({
  headers,
  rows,
  totalRows,
  page,
  totalPages,
  pageSize,
  onPageChange,
}: CSVPreviewProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
          Preview
        </h3>
        <span className="text-xs text-zinc-400 dark:text-zinc-500">
          Showing {rows.length} of {totalRows} rows
        </span>
      </div>

      <div className="overflow-auto max-h-96 rounded-lg border border-zinc-200 dark:border-zinc-700">
        <table className="min-w-full text-sm divide-y divide-zinc-200 dark:divide-zinc-700">
          <thead className="bg-zinc-50 dark:bg-zinc-800">
            <tr>
              <th className="sticky top-0 z-10 px-3 py-2 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap bg-zinc-50 dark:bg-zinc-800">
                #
              </th>
              {headers.map((h) => (
                <th
                  key={h}
                  className="sticky top-0 z-10 px-3 py-2 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap bg-zinc-50 dark:bg-zinc-800"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {rows.map((row, i) => (
              <tr
                key={i}
                className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
              >
                <td className="px-3 py-2 text-xs text-zinc-400 dark:text-zinc-500 whitespace-nowrap">
                  {(page - 1) * pageSize + i + 1}
                </td>
                {headers.map((h) => (
                  <td
                    key={h}
                    className="px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300 whitespace-nowrap max-w-[200px] truncate"
                    title={row[h] || ""}
                  >
                    {row[h] || "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 mt-3">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="px-2.5 py-1 text-xs font-medium rounded border border-zinc-300 dark:border-zinc-600 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Prev
          </button>

          {generatePageNumbers(page, totalPages).map((p, i) =>
            p === "..." ? (
              <span key={`ellipsis-${i}`} className="px-1 text-xs text-zinc-400 dark:text-zinc-500">
                ...
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onPageChange(p as number)}
                className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                  p === page
                    ? "bg-blue-600 text-white border-blue-600"
                    : "border-zinc-300 dark:border-zinc-600 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                }`}
              >
                {p}
              </button>
            )
          )}

          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="px-2.5 py-1 text-xs font-medium rounded border border-zinc-300 dark:border-zinc-600 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

function generatePageNumbers(
  current: number,
  total: number
): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | "...")[] = [];

  pages.push(1);

  if (current > 3) {
    pages.push("...");
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) {
    pages.push("...");
  }

  pages.push(total);

  return pages;
}
