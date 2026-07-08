"use client";

import { useState, useEffect, useCallback } from "react";
import { CrmRecord } from "@/types";
import { getRecords } from "@/lib/api";

const CRM_FIELDS: { key: keyof CrmRecord; label: string }[] = [
  { key: "created_at", label: "Created At" },
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "country_code", label: "Code" },
  { key: "mobile_without_country_code", label: "Mobile" },
  { key: "company", label: "Company" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "country", label: "Country" },
  { key: "lead_owner", label: "Lead Owner" },
  { key: "crm_status", label: "Status" },
  { key: "crm_note", label: "Notes" },
  { key: "data_source", label: "Source" },
  { key: "possession_time", label: "Possession" },
  { key: "description", label: "Description" },
];

const PAGE_SIZE = 50;

interface ResultsTableProps {
  importId: string;
  status: "parsed" | "skipped";
  total: number;
  title: string;
  emptyMessage?: string;
}

export default function ResultsTable({
  importId,
  status,
  total,
  title,
  emptyMessage = "No records",
}: ResultsTableProps) {
  const [records, setRecords] = useState<CrmRecord[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchPage = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const result = await getRecords(importId, status, p, PAGE_SIZE);
      setRecords(result.records);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [importId, status]);

  useEffect(() => {
    fetchPage(page);
  }, [page, fetchPage]);

  useEffect(() => {
    setPage(1);
  }, [total]);

  return (
    <div>
      <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
        {title} ({total})
      </h3>

      {total === 0 ? (
        <p className="text-sm text-zinc-400 dark:text-zinc-500 py-4 text-center">
          {emptyMessage}
        </p>
      ) : (
        <div>
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-700">
            <table className="min-w-full text-sm divide-y divide-zinc-200 dark:divide-zinc-700">
              <thead className="bg-zinc-50 dark:bg-zinc-800">
                <tr>
                  {CRM_FIELDS.map((f) => (
                    <th
                      key={f.key}
                      className="sticky top-0 px-3 py-2 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 whitespace-nowrap bg-zinc-50 dark:bg-zinc-800"
                    >
                      {f.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={CRM_FIELDS.length}
                      className="px-3 py-8 text-center text-xs text-zinc-400 dark:text-zinc-500"
                    >
                      Loading...
                    </td>
                  </tr>
                ) : (
                  records.map((record, i) => (
                    <tr
                      key={i}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    >
                      {CRM_FIELDS.map((f) => (
                        <td
                          key={f.key}
                          className="px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300 whitespace-nowrap max-w-[200px] truncate"
                          title={record[f.key] || ""}
                        >
                          {record[f.key] || "—"}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-1 mt-3">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                    onClick={() => setPage(p as number)}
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
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-2.5 py-1 text-xs font-medium rounded border border-zinc-300 dark:border-zinc-600 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          )}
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

  if (current > 3) pages.push("...");

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);

  if (current < total - 2) pages.push("...");

  pages.push(total);
  return pages;
}
