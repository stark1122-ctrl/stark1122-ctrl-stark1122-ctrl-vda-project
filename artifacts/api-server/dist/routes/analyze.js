"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const dataProcessing_js_1 = require("../analysis/dataProcessing.js");
const analysisEngine_js_1 = require("../analysis/analysisEngine.js");
const rulesEngine_js_1 = require("../analysis/rulesEngine.js");
const recommendationEngine_js_1 = require("../analysis/recommendationEngine.js");
const router = (0, express_1.Router)();
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        const allowed = ["text/csv", "application/csv", "text/plain", "application/vnd.ms-excel"];
        if (allowed.includes(file.mimetype) || file.originalname.endsWith(".csv")) {
            cb(null, true);
        }
        else {
            cb(new Error("Only CSV files are accepted"));
        }
    },
});
router.post("/analyze", upload.single("file"), (req, res) => {
    const startTime = Date.now();
    try {
        if (!req.file) {
            res.status(400).json({ error: "No file uploaded", details: "Please provide a CSV file in the 'file' field" });
            return;
        }
        const csvContent = req.file.buffer.toString("utf-8");
        if (!csvContent.trim()) {
            res.status(400).json({ error: "Empty file", details: "The uploaded CSV file contains no content" });
            return;
        }
        const dataset = (0, dataProcessing_js_1.processCSV)(csvContent);
        if (dataset.row_count === 0) {
            res.status(400).json({ error: "No data rows", details: "The CSV file has headers but no data rows" });
            return;
        }
        const trendSignals = (0, analysisEngine_js_1.detectTrends)(dataset.columns);
        const anomalySignals = (0, analysisEngine_js_1.detectAnomalies)(dataset.columns);
        const correlationSignals = (0, analysisEngine_js_1.detectCorrelations)(dataset.columns);
        const trendInsights = (0, rulesEngine_js_1.generateTrendInsights)(trendSignals);
        const anomalyInsights = (0, rulesEngine_js_1.generateAnomalyInsights)(anomalySignals, dataset.columns);
        const correlationInsights = (0, rulesEngine_js_1.generateCorrelationInsights)(correlationSignals);
        const recommendations = (0, recommendationEngine_js_1.generateRecommendations)(dataset.columns, trendInsights, anomalyInsights, correlationInsights);
        const numericCols = dataset.columns.filter((c) => c.type === "numeric").length;
        const catCols = dataset.columns.filter((c) => c.type === "categorical").length;
        const dtCols = dataset.columns.filter((c) => c.type === "datetime").length;
        const totalCells = dataset.row_count * dataset.column_count;
        const totalMissing = dataset.columns.reduce((s, c) => s + c.missing_count, 0);
        const missing_pct = totalCells > 0 ? parseFloat(((totalMissing / totalCells) * 100).toFixed(2)) : 0;
        const qualityScore = Math.round(100 -
            missing_pct * 0.5 -
            Math.min(50, (anomalySignals.filter((a) => a.severity === "critical").length / dataset.row_count) * 100 * 10));
        const columnSummaries = dataset.columns.map((col) => ({
            name: col.name,
            type: col.type,
            missing_count: col.missing_count,
            missing_pct: col.missing_pct,
            unique_count: col.unique_count,
            sample_values: col.sample_values,
            ...(col.stats ? { stats: col.stats } : {}),
        }));
        const result = {
            dataset_summary: {
                row_count: dataset.row_count,
                column_count: dataset.column_count,
                numeric_columns: numericCols,
                categorical_columns: catCols,
                datetime_columns: dtCols,
                total_missing: totalMissing,
                missing_pct,
                data_quality_score: Math.max(0, Math.min(100, qualityScore)),
            },
            columns: columnSummaries,
            trends: trendInsights,
            anomalies: anomalyInsights,
            correlations: correlationInsights,
            recommendations,
            processing_time_ms: Date.now() - startTime,
        };
        req.log.info({ rows: dataset.row_count, cols: dataset.column_count, ms: result.processing_time_ms }, "Analysis complete");
        res.json(result);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        req.log.error({ err }, "Analysis failed");
        res.status(500).json({ error: "Analysis failed", details: message });
    }
});
exports.default = router;
