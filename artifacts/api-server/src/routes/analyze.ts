import { Router, type IRouter } from "express";
import multer from "multer";
import { processCSV } from "../analysis/dataProcessing.js";
import { detectTrends, detectAnomalies, detectCorrelations } from "../analysis/analysisEngine.js";
import { generateTrendInsights, generateAnomalyInsights, generateCorrelationInsights } from "../analysis/rulesEngine.js";
import { generateRecommendations } from "../analysis/recommendationEngine.js";

const router: IRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["text/csv", "application/csv", "text/plain", "application/vnd.ms-excel"];
    if (allowed.includes(file.mimetype) || file.originalname.endsWith(".csv")) {
      cb(null, true);
    } else {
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

    const dataset = processCSV(csvContent);

    if (dataset.row_count === 0) {
      res.status(400).json({ error: "No data rows", details: "The CSV file has headers but no data rows" });
      return;
    }

    const trendSignals = detectTrends(dataset.columns);
    const anomalySignals = detectAnomalies(dataset.columns);
    const correlationSignals = detectCorrelations(dataset.columns);

    const trendInsights = generateTrendInsights(trendSignals);
    const anomalyInsights = generateAnomalyInsights(anomalySignals, dataset.columns);
    const correlationInsights = generateCorrelationInsights(correlationSignals);
    const recommendations = generateRecommendations(
      dataset.columns,
      trendInsights,
      anomalyInsights,
      correlationInsights
    );

    const numericCols = dataset.columns.filter((c) => c.type === "numeric").length;
    const catCols = dataset.columns.filter((c) => c.type === "categorical").length;
    const dtCols = dataset.columns.filter((c) => c.type === "datetime").length;
    const totalCells = dataset.row_count * dataset.column_count;
    const totalMissing = dataset.columns.reduce((s, c) => s + c.missing_count, 0);
    const missing_pct = totalCells > 0 ? parseFloat(((totalMissing / totalCells) * 100).toFixed(2)) : 0;

    const qualityScore = Math.round(
      100 -
        missing_pct * 0.5 -
        Math.min(50, (anomalySignals.filter((a) => a.severity === "critical").length / dataset.row_count) * 100 * 10)
    );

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
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    req.log.error({ err }, "Analysis failed");
    res.status(500).json({ error: "Analysis failed", details: message });
  }
});

export default router;
