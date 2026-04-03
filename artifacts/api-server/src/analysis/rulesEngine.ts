import type { ColumnInfo } from "./dataProcessing.js";
import type { TrendSignal, AnomalySignal, CorrelationSignal, Severity } from "./analysisEngine.js";

export interface TrendInsight {
  column: string;
  direction: "increasing" | "decreasing" | "stable" | "volatile";
  change_pct: number;
  description: string;
  severity: Severity;
}

export interface AnomalyInsight {
  column: string;
  row_index: number;
  value: number | string;
  z_score?: number;
  description: string;
  severity: Severity;
}

export interface CorrelationInsight {
  column_a: string;
  column_b: string;
  coefficient: number;
  strength: "strong_positive" | "moderate_positive" | "weak" | "moderate_negative" | "strong_negative";
  description: string;
}

export function generateTrendInsights(signals: TrendSignal[]): TrendInsight[] {
  return signals.map((s) => {
    let description = "";
    const pct = Math.abs(s.change_pct).toFixed(1);
    const col = `"${s.column}"`;

    switch (s.direction) {
      case "increasing":
        if (s.change_pct > 50)
          description = `${col} surged ${pct}% — exceptional growth that warrants immediate investigation. Possible drivers include demand spikes, data entry errors, or seasonal outliers.`;
        else if (s.change_pct > 20)
          description = `${col} grew ${pct}% across the dataset. This is a strong upward trend suggesting positive momentum or expanding activity.`;
        else
          description = `${col} shows a moderate upward trend of ${pct}%. Growth is steady and consistent across the period.`;
        break;
      case "decreasing":
        if (s.change_pct < -50)
          description = `${col} dropped ${pct}% — a severe decline that demands urgent attention. Could indicate systemic issues, market contraction, or data quality problems.`;
        else if (s.change_pct < -20)
          description = `${col} declined ${pct}%. A significant downward trend that may signal deteriorating performance or reduced activity.`;
        else
          description = `${col} shows a moderate decline of ${pct}%. Worth monitoring but not immediately alarming.`;
        break;
      case "volatile":
        description = `${col} is highly volatile (CV: ${s.cv.toFixed(0)}%). Extreme variability makes forecasting difficult and suggests the data may be noisy, seasonal, or impacted by external shocks.`;
        break;
      case "stable":
        description = `${col} is remarkably stable with only ${pct}% change. Consistent performance with low variance — predictable and reliable.`;
        break;
    }

    return {
      column: s.column,
      direction: s.direction,
      change_pct: s.change_pct,
      description,
      severity: s.severity,
    };
  });
}

export function generateAnomalyInsights(signals: AnomalySignal[], columns: ColumnInfo[]): AnomalyInsight[] {
  return signals.map((s) => {
    const col = columns.find((c) => c.name === s.column);
    const stats = col?.stats;
    const z = s.z_score.toFixed(1);

    let context = "";
    if (stats) {
      context = ` The column average is ${stats.mean.toFixed(2)} with standard deviation ${stats.std_dev.toFixed(2)}.`;
    }

    let description = "";
    if (s.severity === "critical") {
      description = `Extreme outlier in "${s.column}" at row ${s.row_index}: value ${s.value} is ${z} standard deviations from the mean.${context} Investigate for data entry errors, system anomalies, or genuine exceptional events.`;
    } else if (s.severity === "warning") {
      description = `Significant outlier in "${s.column}" at row ${s.row_index}: value ${s.value} deviates ${z} standard deviations from the mean.${context} Review this record for accuracy.`;
    } else {
      description = `Notable outlier in "${s.column}" at row ${s.row_index}: value ${s.value} is ${z} standard deviations from the mean.${context}`;
    }

    return {
      column: s.column,
      row_index: s.row_index,
      value: s.value,
      z_score: s.z_score,
      description,
      severity: s.severity,
    };
  });
}

export function generateCorrelationInsights(signals: CorrelationSignal[]): CorrelationInsight[] {
  return signals.map((s) => {
    const c = s.coefficient.toFixed(3);
    const a = `"${s.column_a}"`;
    const b = `"${s.column_b}"`;
    let description = "";

    switch (s.strength) {
      case "strong_positive":
        description = `Strong positive correlation (r=${c}) between ${a} and ${b}. When one increases, the other almost certainly increases — these variables move in lockstep. Consider bundling analysis or targeting both simultaneously.`;
        break;
      case "moderate_positive":
        description = `Moderate positive correlation (r=${c}) between ${a} and ${b}. These variables tend to increase together. Useful for predictive modeling or root cause analysis.`;
        break;
      case "strong_negative":
        description = `Strong negative correlation (r=${c}) between ${a} and ${b}. An inverse relationship — as one rises, the other falls. May indicate a trade-off or balancing mechanism in your data.`;
        break;
      case "moderate_negative":
        description = `Moderate negative correlation (r=${c}) between ${a} and ${b}. These variables tend to move in opposite directions. Worth exploring whether this reflects a real business dynamic.`;
        break;
      default:
        description = `Weak correlation (r=${c}) between ${a} and ${b}. These variables have limited linear relationship.`;
    }

    return {
      column_a: s.column_a,
      column_b: s.column_b,
      coefficient: s.coefficient,
      strength: s.strength,
      description,
    };
  });
}
