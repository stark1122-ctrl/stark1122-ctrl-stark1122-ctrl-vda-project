import type { ColumnInfo } from "./dataProcessing.js";

export type TrendDirection = "increasing" | "decreasing" | "stable" | "volatile";
export type Severity = "info" | "warning" | "critical";

export interface TrendSignal {
  column: string;
  direction: TrendDirection;
  change_pct: number;
  first_half_mean: number;
  second_half_mean: number;
  cv: number;
  severity: Severity;
}

export interface AnomalySignal {
  column: string;
  row_index: number;
  value: number | string;
  z_score: number;
  severity: Severity;
}

export interface CorrelationSignal {
  column_a: string;
  column_b: string;
  coefficient: number;
  strength: "strong_positive" | "moderate_positive" | "weak" | "moderate_negative" | "strong_negative";
}

function mean(arr: number[]): number {
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function stdDev(arr: number[], m?: number): number {
  const mu = m ?? mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - mu) ** 2, 0) / arr.length);
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return 0;
  const mx = mean(xs.slice(0, n));
  const my = mean(ys.slice(0, n));
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : num / denom;
}

export function detectTrends(columns: ColumnInfo[]): TrendSignal[] {
  const signals: TrendSignal[] = [];

  for (const col of columns) {
    if (col.type !== "numeric" || col.numericValues.length < 4) continue;

    const vals = col.numericValues;
    const mid = Math.floor(vals.length / 2);
    const firstHalf = vals.slice(0, mid);
    const secondHalf = vals.slice(mid);

    const m1 = mean(firstHalf);
    const m2 = mean(secondHalf);
    const mu = mean(vals);
    const sd = stdDev(vals, mu);
    const cv = mu !== 0 ? (sd / Math.abs(mu)) * 100 : 0;

    const change_pct = m1 !== 0 ? parseFloat((((m2 - m1) / Math.abs(m1)) * 100).toFixed(2)) : 0;

    let direction: TrendDirection;
    if (cv > 50) {
      direction = "volatile";
    } else if (Math.abs(change_pct) < 3) {
      direction = "stable";
    } else if (change_pct > 0) {
      direction = "increasing";
    } else {
      direction = "decreasing";
    }

    let severity: Severity = "info";
    if (Math.abs(change_pct) > 50 || cv > 80) severity = "critical";
    else if (Math.abs(change_pct) > 20 || cv > 40) severity = "warning";

    signals.push({
      column: col.name,
      direction,
      change_pct,
      first_half_mean: parseFloat(m1.toFixed(4)),
      second_half_mean: parseFloat(m2.toFixed(4)),
      cv: parseFloat(cv.toFixed(2)),
      severity,
    });
  }

  return signals;
}

export function detectAnomalies(columns: ColumnInfo[], maxPerColumn = 5): AnomalySignal[] {
  const signals: AnomalySignal[] = [];

  for (const col of columns) {
    if (col.type !== "numeric" || col.numericValues.length < 4) continue;

    const vals = col.numericValues;
    const mu = mean(vals);
    const sd = stdDev(vals, mu);
    if (sd === 0) continue;

    const withIndex: { i: number; v: number; z: number }[] = [];
    col.values.forEach((v, i) => {
      if (v === null || typeof v !== "number") return;
      const z = Math.abs((v - mu) / sd);
      if (z > 2.5) {
        withIndex.push({ i, v, z });
      }
    });

    withIndex.sort((a, b) => b.z - a.z);
    const top = withIndex.slice(0, maxPerColumn);

    for (const { i, v, z } of top) {
      let severity: Severity = "info";
      if (z > 4) severity = "critical";
      else if (z > 3) severity = "warning";

      signals.push({
        column: col.name,
        row_index: i + 1,
        value: v,
        z_score: parseFloat(z.toFixed(3)),
        severity,
      });
    }
  }

  return signals;
}

export function detectCorrelations(columns: ColumnInfo[]): CorrelationSignal[] {
  const numCols = columns.filter((c) => c.type === "numeric" && c.numericValues.length >= 4);
  const signals: CorrelationSignal[] = [];

  for (let i = 0; i < numCols.length; i++) {
    for (let j = i + 1; j < numCols.length; j++) {
      const coeff = pearsonCorrelation(numCols[i].numericValues, numCols[j].numericValues);
      const abs = Math.abs(coeff);
      if (abs < 0.3) continue;

      let strength: CorrelationSignal["strength"];
      if (coeff > 0.7) strength = "strong_positive";
      else if (coeff > 0.3) strength = "moderate_positive";
      else if (coeff < -0.7) strength = "strong_negative";
      else if (coeff < -0.3) strength = "moderate_negative";
      else strength = "weak";

      signals.push({
        column_a: numCols[i].name,
        column_b: numCols[j].name,
        coefficient: parseFloat(coeff.toFixed(4)),
        strength,
      });
    }
  }

  signals.sort((a, b) => Math.abs(b.coefficient) - Math.abs(a.coefficient));
  return signals.slice(0, 15);
}
