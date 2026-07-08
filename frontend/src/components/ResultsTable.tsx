"use client";

import { CrmRecord } from "@/types";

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

interface ResultsTableProps {
  records: CrmRecord[];
  total: number;
  title: string;
  emptyMessage?: string;
}

export default function ResultsTable({
  records,
  total,
  title,
  emptyMessage = "No records",
}: ResultsTableProps) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
        {title} ({total})
      </h3>

      {records.length === 0 ? (
        <p className="text-sm text-zinc-400 dark:text-zinc-500 py-4 text-center">
          {emptyMessage}
        </p>
      ) : (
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
              {records.map((record, i) => (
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
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
