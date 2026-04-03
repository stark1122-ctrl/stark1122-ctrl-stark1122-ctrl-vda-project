import Papa from "papaparse";

export type ColumnType = "numeric" | "categorical" | "datetime" | "boolean" | "unknown";

export interface ColumnInfo {
  name: string;
  type: ColumnType;
  values: (number | string | null)[];
  numericValues: number[];
  missing_count: number;
  missing_pct: number;
  unique_count: number;
  sample_values: unknown[];
  stats?: {
    min: number;
    max: number;
    mean: number;
    median: number;
    std_dev: number;
    q1: number;
    q3: number;
  };
}

export interface ProcessedDataset {
  rows: Record<string, string>[];
  columns: ColumnInfo[];
  row_count: number;
  column_count: number;
}

function detectColumnType(values: string[]): ColumnType {
  const nonEmpty = values.filter((v) => v != null && v !== "" && v !== "null" && v !== "NA" && v !== "N/A" && v !== "nan");
  if (nonEmpty.length === 0) return "unknown";

  const boolPatterns = new Set(["true", "false", "yes", "no", "1", "0", "t", "f", "y", "n"]);
  const allBool = nonEmpty.every((v) => boolPatterns.has(v.toLowerCase()));
  if (allBool) return "boolean";

  const numericCount = nonEmpty.filter((v) => !isNaN(Number(v)) && v.trim() !== "").length;
  if (numericCount / nonEmpty.length >= 0.85) return "numeric";

  const datePatterns = [
    /^\d{4}-\d{2}-\d{2}/,
    /^\d{2}\/\d{2}\/\d{4}/,
    /^\d{2}-\d{2}-\d{4}/,
    /^\d{4}\/\d{2}\/\d{2}/,
    /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}/,
    /^\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}/,
  ];
  const dateCount = nonEmpty.filter((v) => {
    return datePatterns.some((p) => p.test(v.trim())) && !isNaN(Date.parse(v));
  }).length;
  if (dateCount / nonEmpty.length >= 0.7) return "datetime";

  return "categorical";
}

function computeStats(nums: number[]) {
  if (nums.length === 0) return undefined;
  const sorted = [...nums].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = nums.reduce((s, v) => s + v, 0) / n;
  const median = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)];
  const variance = nums.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  const std_dev = Math.sqrt(variance);
  const q1 = sorted[Math.floor(n * 0.25)];
  const q3 = sorted[Math.floor(n * 0.75)];
  return {
    min: sorted[0],
    max: sorted[n - 1],
    mean: parseFloat(mean.toFixed(4)),
    median: parseFloat(median.toFixed(4)),
    std_dev: parseFloat(std_dev.toFixed(4)),
    q1,
    q3,
  };
}

export function processCSV(csvContent: string): ProcessedDataset {
  const parsed = Papa.parse<Record<string, string>>(csvContent.trim(), {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });

  if (!parsed.data || parsed.data.length === 0) {
    throw new Error("CSV file contains no data rows");
  }

  const rows = parsed.data;
  const headers = parsed.meta.fields ?? Object.keys(rows[0]);

  if (headers.length === 0) {
    throw new Error("CSV file contains no columns");
  }

  const MAX_ROWS = 500_000;
  const trimmedRows = rows.slice(0, MAX_ROWS);

  const columns: ColumnInfo[] = headers.map((name) => {
    const rawValues = trimmedRows.map((row) => (row[name] ?? "").toString().trim());
    const missing_count = rawValues.filter(
      (v) => v === "" || v === "null" || v === "NA" || v === "N/A" || v === "nan"
    ).length;
    const missing_pct = parseFloat(((missing_count / rawValues.length) * 100).toFixed(2));
    const nonMissing = rawValues.filter(
      (v) => v !== "" && v !== "null" && v !== "NA" && v !== "N/A" && v !== "nan"
    );
    const unique_count = new Set(nonMissing).size;
    const sample_values = [...new Set(nonMissing)].slice(0, 5);
    const type = detectColumnType(rawValues);

    const values: (number | string | null)[] = rawValues.map((v) => {
      if (v === "" || v === "null" || v === "NA" || v === "N/A" || v === "nan") return null;
      if (type === "numeric") return parseFloat(v);
      return v;
    });

    const numericValues =
      type === "numeric"
        ? (values.filter((v) => v !== null && !isNaN(v as number)) as number[])
        : [];

    const stats = type === "numeric" ? computeStats(numericValues) : undefined;

    return {
      name,
      type,
      values,
      numericValues,
      missing_count,
      missing_pct,
      unique_count,
      sample_values,
      stats,
    };
  });

  return {
    rows: trimmedRows,
    columns,
    row_count: trimmedRows.length,
    column_count: headers.length,
  };
}
