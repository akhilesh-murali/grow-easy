"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { listImports } from "@/lib/api";
import { ImportSummary } from "@/types";

export default function ImportsPage() {
  const [imports, setImports] = useState<ImportSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listImports(true)
      .then((data) => setImports(data.imports))
      .catch(() => setImports([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Saved Imports
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Previously imported and saved CSV files.
          </p>
        </div>
        <Link
          href="/"
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
        >
          &larr; Back to Upload
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-400 dark:text-zinc-500 text-center py-8">
          Loading...
        </p>
      ) : imports.length === 0 ? (
        <div className="text-center py-12 space-y-3">
          <p className="text-sm text-zinc-400 dark:text-zinc-500">
            No saved imports yet.
          </p>
          <Link
            href="/"
            className="inline-block px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            Import a CSV File
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-700">
          <table className="min-w-full text-sm divide-y divide-zinc-200 dark:divide-zinc-700">
            <thead className="bg-zinc-50 dark:bg-zinc-800">
              <tr>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Filename</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Imported</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Skipped</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Date</th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Duration</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {imports.map((imp) => (
                <tr key={imp.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <td className="px-4 py-2.5 text-sm text-zinc-700 dark:text-zinc-300 max-w-[200px] truncate">
                    {imp.filename}
                  </td>
                  <td className="px-4 py-2.5 text-sm text-green-600 dark:text-green-400">
                    {imp.processedRows}
                  </td>
                  <td className="px-4 py-2.5 text-sm text-amber-600 dark:text-amber-400">
                    {imp.skippedRows}
                  </td>
                  <td className="px-4 py-2.5 text-sm text-zinc-500 dark:text-zinc-400">
                    {new Date(imp.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2.5 text-sm text-zinc-500 dark:text-zinc-400">
                    {imp.durationMs ? `${(imp.durationMs / 1000).toFixed(1)}s` : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      href={`/imports/${imp.id}`}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      View &rarr;
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
