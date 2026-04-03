"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRecommendations = generateRecommendations;
function generateRecommendations(columns, trends, anomalies, correlations) {
    const recs = [];
    const highMissingCols = columns.filter((c) => c.missing_pct > 20);
    const moderateMissingCols = columns.filter((c) => c.missing_pct > 5 && c.missing_pct <= 20);
    if (highMissingCols.length > 0) {
        recs.push({
            title: "Address Critical Missing Data",
            description: `${highMissingCols.length} column(s) have more than 20% missing values: ${highMissingCols.map((c) => `"${c.name}" (${c.missing_pct}%)`).join(", ")}. Consider data imputation, re-collecting these fields, or excluding them from analysis to avoid biased results.`,
            priority: "high",
            category: "data_quality",
            related_columns: highMissingCols.map((c) => c.name),
        });
    }
    if (moderateMissingCols.length > 0) {
        recs.push({
            title: "Improve Data Completeness",
            description: `${moderateMissingCols.length} column(s) have 5-20% missing values: ${moderateMissingCols.map((c) => `"${c.name}" (${c.missing_pct}%)`).join(", ")}. Review data collection processes to improve completeness. Mean/median imputation may be acceptable for numeric fields.`,
            priority: "medium",
            category: "data_quality",
            related_columns: moderateMissingCols.map((c) => c.name),
        });
    }
    const criticalTrends = trends.filter((t) => t.severity === "critical");
    const warningTrends = trends.filter((t) => t.severity === "warning");
    for (const trend of criticalTrends) {
        if (trend.direction === "increasing") {
            recs.push({
                title: `Investigate Rapid Growth in "${trend.column}"`,
                description: `"${trend.column}" grew ${Math.abs(trend.change_pct).toFixed(1)}% — an exceptional increase. Verify data integrity first, then explore whether this represents genuine business growth or a measurement anomaly. If real, scale resources accordingly.`,
                priority: "high",
                category: "trend_action",
                related_columns: [trend.column],
            });
        }
        else if (trend.direction === "decreasing") {
            recs.push({
                title: `Respond to Severe Decline in "${trend.column}"`,
                description: `"${trend.column}" dropped ${Math.abs(trend.change_pct).toFixed(1)}% — a critical decline requiring immediate action. Identify root causes, assess business impact, and develop a recovery plan. Benchmark against industry standards if available.`,
                priority: "high",
                category: "trend_action",
                related_columns: [trend.column],
            });
        }
        else if (trend.direction === "volatile") {
            recs.push({
                title: `Stabilize Volatile Metric "${trend.column}"`,
                description: `"${trend.column}" shows extreme volatility that undermines reliability. Identify and address the causes of variability — whether seasonal patterns, external factors, or data quality issues. Consider smoothing techniques for reporting.`,
                priority: "high",
                category: "trend_action",
                related_columns: [trend.column],
            });
        }
    }
    for (const trend of warningTrends.slice(0, 3)) {
        if (trend.direction === "increasing") {
            recs.push({
                title: `Monitor Growth Momentum in "${trend.column}"`,
                description: `"${trend.column}" is growing at ${Math.abs(trend.change_pct).toFixed(1)}%. Track this trend closely and ensure resources are aligned with continued growth. Set threshold alerts to catch acceleration or reversal.`,
                priority: "medium",
                category: "trend_action",
                related_columns: [trend.column],
            });
        }
        else if (trend.direction === "decreasing") {
            recs.push({
                title: `Address Declining Trend in "${trend.column}"`,
                description: `"${trend.column}" declined ${Math.abs(trend.change_pct).toFixed(1)}%. While not yet critical, sustained decline signals a problem to solve proactively. Investigate contributing factors and implement corrective measures.`,
                priority: "medium",
                category: "trend_action",
                related_columns: [trend.column],
            });
        }
    }
    const criticalAnomalies = anomalies.filter((a) => a.severity === "critical");
    if (criticalAnomalies.length > 0) {
        const uniqueCols = [...new Set(criticalAnomalies.map((a) => a.column))];
        recs.push({
            title: "Investigate Critical Outliers Immediately",
            description: `${criticalAnomalies.length} extreme outlier(s) detected in: ${uniqueCols.map((c) => `"${c}"`).join(", ")}. These values are statistical impossibilities under normal distribution. Each requires manual review — determine if they're data entry errors, system glitches, or genuine extraordinary events.`,
            priority: "high",
            category: "anomaly_investigation",
            related_columns: uniqueCols,
        });
    }
    const warningAnomalies = anomalies.filter((a) => a.severity === "warning");
    if (warningAnomalies.length > 0) {
        const uniqueCols = [...new Set(warningAnomalies.map((a) => a.column))];
        recs.push({
            title: "Review Significant Statistical Outliers",
            description: `${warningAnomalies.length} significant outlier(s) found in: ${uniqueCols.map((c) => `"${c}"`).join(", ")}. Verify these records are accurate. If valid, segment analysis with and without outliers to understand their impact on insights.`,
            priority: "medium",
            category: "anomaly_investigation",
            related_columns: uniqueCols,
        });
    }
    const strongCorrelations = correlations.filter((c) => c.strength === "strong_positive" || c.strength === "strong_negative");
    for (const corr of strongCorrelations.slice(0, 3)) {
        recs.push({
            title: `Leverage Strong Relationship: "${corr.column_a}" & "${corr.column_b}"`,
            description: `A strong correlation (r=${corr.coefficient}) between "${corr.column_a}" and "${corr.column_b}" means you can use one to predict the other. Build a simple regression model, use this for forecasting, or investigate whether the relationship is causal to unlock strategic levers.`,
            priority: "medium",
            category: "correlation_leverage",
            related_columns: [corr.column_a, corr.column_b],
        });
    }
    const lowCardinalityCols = columns.filter((c) => c.type === "categorical" && c.unique_count >= 2 && c.unique_count <= 10);
    if (lowCardinalityCols.length > 0 && columns.filter((c) => c.type === "numeric").length > 0) {
        recs.push({
            title: "Segment Analysis by Key Categories",
            description: `Columns like ${lowCardinalityCols.slice(0, 3).map((c) => `"${c.name}" (${c.unique_count} values)`).join(", ")} offer good segmentation opportunities. Break down numeric metrics by these categories to uncover hidden patterns — group performance often differs dramatically from aggregate performance.`,
            priority: "low",
            category: "general",
            related_columns: lowCardinalityCols.slice(0, 3).map((c) => c.name),
        });
    }
    if (recs.length === 0) {
        recs.push({
            title: "Dataset Appears Healthy",
            description: "No critical issues detected in this dataset. Continue monitoring key metrics over time and re-analyze as new data arrives to catch emerging trends early.",
            priority: "low",
            category: "general",
            related_columns: [],
        });
    }
    recs.sort((a, b) => {
        const order = { high: 0, medium: 1, low: 2 };
        return order[a.priority] - order[b.priority];
    });
    return recs.slice(0, 12);
}
