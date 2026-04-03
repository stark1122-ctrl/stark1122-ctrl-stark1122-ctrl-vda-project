"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processCSV = processCSV;
const papaparse_1 = __importDefault(require("papaparse"));
function detectColumnType(values) {
    const nonEmpty = values.filter((v) => v != null && v !== "" && v !== "null" && v !== "NA" && v !== "N/A" && v !== "nan");
    if (nonEmpty.length === 0)
        return "unknown";
    const boolPatterns = new Set(["true", "false", "yes", "no", "1", "0", "t", "f", "y", "n"]);
    const allBool = nonEmpty.every((v) => boolPatterns.has(v.toLowerCase()));
    if (allBool)
        return "boolean";
    const numericCount = nonEmpty.filter((v) => !isNaN(Number(v)) && v.trim() !== "").length;
    if (numericCount / nonEmpty.length >= 0.85)
        return "numeric";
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
    if (dateCount / nonEmpty.length >= 0.7)
        return "datetime";
    return "categorical";
}
function computeStats(nums) {
    if (nums.length === 0)
        return undefined;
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
function processCSV(csvContent) {
    const parsed = papaparse_1.default.parse(csvContent.trim(), {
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
    const MAX_ROWS = 500000;
    const trimmedRows = rows.slice(0, MAX_ROWS);
    const columns = headers.map((name) => {
        const rawValues = trimmedRows.map((row) => (row[name] ?? "").toString().trim());
        const missing_count = rawValues.filter((v) => v === "" || v === "null" || v === "NA" || v === "N/A" || v === "nan").length;
        const missing_pct = parseFloat(((missing_count / rawValues.length) * 100).toFixed(2));
        const nonMissing = rawValues.filter((v) => v !== "" && v !== "null" && v !== "NA" && v !== "N/A" && v !== "nan");
        const unique_count = new Set(nonMissing).size;
        const sample_values = [...new Set(nonMissing)].slice(0, 5);
        const type = detectColumnType(rawValues);
        const values = rawValues.map((v) => {
            if (v === "" || v === "null" || v === "NA" || v === "N/A" || v === "nan")
                return null;
            if (type === "numeric")
                return parseFloat(v);
            return v;
        });
        const numericValues = type === "numeric"
            ? values.filter((v) => v !== null && !isNaN(v))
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
