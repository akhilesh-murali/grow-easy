import Papa from "papaparse";

export interface CsvParseResult {
  headers: string[];
  rows: Record<string, string>[];
  totalRows: number;
}

export function parseCsvPreview(
  file: File,
  previewLimit = 50
): Promise<CsvParseResult> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      preview: previewLimit,
      complete(results) {
        const headers = results.meta.fields || [];
        const rows = results.data as Record<string, string>[];
        resolve({ headers, rows, totalRows: rows.length });
      },
      error(err) {
        reject(err);
      },
    });
  });
}

export function parseCsvFull(
  file: File
): Promise<Record<string, string>[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete(results) {
        resolve(results.data as Record<string, string>[]);
      },
      error(err) {
        reject(err);
      },
    });
  });
}
