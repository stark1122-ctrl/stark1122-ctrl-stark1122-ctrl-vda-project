# Virtual Data Analyst (VDA) — Project Report

**Date:** April 02, 2026  
**Project Type:** Full-Stack Web Application  
**Stack:** TypeScript, React, Vite, Express, Node.js  
**Architecture:** pnpm Monorepo

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture & Directory Structure](#2-architecture--directory-structure)
3. [API Specification (OpenAPI)](#3-api-specification-openapi)
4. [Backend — API Server](#4-backend--api-server)
   - 4.1 [app.ts — Express Application](#41-appts--express-application)
   - 4.2 [dataProcessing.ts — CSV Parsing & Column Analysis](#42-dataprocessingts--csv-parsing--column-analysis)
   - 4.3 [analysisEngine.ts — Statistical Engine](#43-analysisengts--statistical-engine)
   - 4.4 [rulesEngine.ts — Human-Readable Insights](#44-rulesengints--human-readable-insights)
   - 4.5 [recommendationEngine.ts — Prioritized Actions](#45-recommendationengints--prioritized-actions)
   - 4.6 [analyze.ts — Route Handler](#46-analyzets--route-handler)
5. [Frontend — React/Vite App](#5-frontend--reactvite-app)
   - 5.1 [home.tsx — Upload Page](#51-hometsx--upload-page)
   - 5.2 [dashboard.tsx — Results Dashboard](#52-dashboardtsx--results-dashboard)
6. [Shared Libraries](#6-shared-libraries)
7. [Data Flow — End to End](#7-data-flow--end-to-end)
8. [Analysis Algorithms — Technical Detail](#8-analysis-algorithms--technical-detail)
9. [API Response Schema](#9-api-response-schema)
10. [Error Handling & Stability](#10-error-handling--stability)
11. [Deployment & Workflows](#11-deployment--workflows)
12. [Design Decisions](#12-design-decisions)
13. [Known Limitations & Future Improvements](#13-known-limitations--future-improvements)

---

## 1. Project Overview

The **Virtual Data Analyst (VDA)** is a full-stack web application that allows users to upload a CSV file and receive an instant, multi-dimensional statistical analysis of their data. No AI API keys are required — all analysis is performed using pure statistical algorithms running on the backend.

### Core User Flow

1. User visits the web app and sees a drag-and-drop upload area.
2. User uploads a CSV file (up to 50MB) or clicks "Load Sample Data".
3. The file is sent to the backend API via a multipart form POST.
4. The backend runs a 4-stage analysis pipeline and returns a structured JSON result.
5. The frontend renders an interactive dashboard with 5 tabbed views:
   - **Columns** — per-column type, stats (min/max/mean/median), missing data %, sample values
   - **Trends** — directional analysis (increasing / decreasing / stable / volatile) with severity
   - **Anomalies** — statistical outliers by Z-score, row-level detail
   - **Correlations** — Pearson correlation between all numeric column pairs
   - **Actions** — prioritized recommendations derived from all findings

### Key Design Goals

- **No crashes** — The backend never throws unhandled exceptions. All errors are caught and returned as structured JSON.
- **Best interactive UI** — Dark-themed, responsive, tabbed dashboard with semantic color-coding, badge labels, and smooth transitions.
- **Stateless** — No database. The entire analysis is computed in-memory per request, so every call is independent.
- **Fast** — Typical analysis of a 1,000-row CSV completes in under 10ms.

---

## 2. Architecture & Directory Structure

```
workspace/
├── artifacts/
│   ├── api-server/              # Node.js / Express backend
│   │   └── src/
│   │       ├── app.ts           # Express app with middleware
│   │       ├── index.ts         # Server entry point (listens on PORT)
│   │       ├── lib/
│   │       │   └── logger.ts    # Pino structured logger
│   │       ├── routes/
│   │       │   ├── index.ts     # Aggregates all route modules
│   │       │   ├── health.ts    # GET /api/healthz
│   │       │   └── analyze.ts   # POST /api/analyze (main endpoint)
│   │       └── analysis/
│   │           ├── dataProcessing.ts      # CSV parsing, column type inference
│   │           ├── analysisEngine.ts      # Trend, anomaly, correlation algorithms
│   │           ├── rulesEngine.ts         # Signal → human description conversion
│   │           └── recommendationEngine.ts # Context-aware action generator
│   │
│   └── vda-app/                 # React + Vite frontend
│       └── src/
│           ├── main.tsx         # React entry point
│           ├── App.tsx          # Router shell
│           ├── index.css        # Tailwind CSS + CSS variables
│           ├── lib/
│           │   └── utils.ts     # cn() className utility (clsx + tailwind-merge)
│           ├── pages/
│           │   ├── home.tsx     # Upload landing page
│           │   └── not-found.tsx
│           └── components/
│               ├── dashboard.tsx       # Tabbed results dashboard
│               └── ui/                 # shadcn/ui component library
│
├── lib/
│   ├── api-spec/
│   │   └── openapi.yaml         # OpenAPI 3.1 spec (source of truth)
│   ├── api-zod/
│   │   └── src/generated/       # Zod schemas generated from OpenAPI spec
│   └── api-client-react/
│       └── src/
│           ├── generated/api.ts # React Query hooks generated from spec
│           └── custom-fetch.ts  # Fetch wrapper (BASE_URL prefix handling)
│
└── pnpm-workspace.yaml          # Monorepo workspace config
```

### Package Names

| Directory | Package Name |
|---|---|
| `artifacts/api-server` | `@workspace/api-server` |
| `artifacts/vda-app` | `@workspace/vda-app` |
| `lib/api-spec` | `@workspace/api-spec` |
| `lib/api-zod` | `@workspace/api-zod` |
| `lib/api-client-react` | `@workspace/api-client-react` |

---

## 3. API Specification (OpenAPI)

File: `lib/api-spec/openapi.yaml`

The OpenAPI 3.1 spec is the **single source of truth** for the contract between frontend and backend. Both the Zod validation schemas (backend) and the React Query hooks (frontend) are **code-generated** from this spec using Orval.

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/healthz` | Returns `{ status: "ok" }` — used for uptime checks |
| `POST` | `/api/analyze` | Accepts a `multipart/form-data` CSV upload, returns full `AnalysisResult` |

### Key Schema Types

| Schema | Description |
|--------|-------------|
| `AnalysisResult` | Root response — contains all sub-results |
| `DatasetSummary` | Row count, column count, type breakdown, missing %, quality score |
| `ColumnSummary` | Per-column metadata: type, unique count, missing %, sample values, stats |
| `ColumnStats` | Numeric stats: min, max, mean, median, std_dev, q1, q3 |
| `TrendInsight` | Column trend direction, change %, description, severity |
| `AnomalyInsight` | Outlier detail: column, row index, value, Z-score, description, severity |
| `CorrelationInsight` | Pearson r between two columns, strength label, description |
| `Recommendation` | Prioritized action: title, description, priority, category, related columns |
| `ErrorResponse` | `{ error: string, details?: string }` for all 4xx/5xx responses |

---

## 4. Backend — API Server

The backend is a Node.js + Express application written entirely in TypeScript. It runs on the port specified by the `PORT` environment variable (Replit assigns this automatically).

### 4.1 `app.ts` — Express Application

The main Express app is configured with:

- **pino-http** — Structured request/response logging. Every request is logged with method, URL (path only, no query strings), and status code. Sensitive query params are never logged.
- **CORS** — Allowed for all origins (Replit preview proxy requires this). Allowed methods: GET, POST, PUT, PATCH, DELETE, OPTIONS.
- **Body parsers** — JSON up to 10MB and URL-encoded form data.
- **Global 404 handler** — Returns `{ error: "Not found" }` for unmatched routes.
- **Global error handler** — Catches all unhandled Express errors and returns a structured `{ error, details }` JSON response. Never crashes the process.

```typescript
// Global error handler — backend never crashes
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : "Internal server error";
  req.log?.error({ err }, "Unhandled error");
  if (!res.headersSent) {
    res.status(500).json({ error: "Internal server error", details: message });
  }
});
```

### 4.2 `dataProcessing.ts` — CSV Parsing & Column Analysis

Responsible for parsing raw CSV text into a structured `ProcessedDataset`.

**Libraries used:** `papaparse` — robust, battle-tested CSV parser.

**Key behaviors:**
- Handles BOM, mixed line endings, quoted fields, embedded commas
- Caps processing at 500,000 rows to prevent memory exhaustion
- Detects column types using heuristic rules:

| Type | Detection Rule |
|------|---------------|
| `boolean` | All values match: true/false/yes/no/1/0/t/f/y/n (case-insensitive) |
| `numeric` | ≥ 85% of non-empty values are parseable as numbers |
| `datetime` | ≥ 70% match known date patterns AND parse successfully via `Date.parse()` |
| `categorical` | Fallback for everything else |

**Computed per column:**
- `missing_count` / `missing_pct` — cells that are `""`, `"null"`, `"NA"`, `"N/A"`, or `"nan"`
- `unique_count` — distinct non-missing values
- `sample_values` — up to 5 distinct example values
- `stats` (numeric only) — min, max, mean, median, std_dev, Q1, Q3

**Statistics computation:**

```typescript
function computeStats(nums: number[]) {
  const sorted = [...nums].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = nums.reduce((s, v) => s + v, 0) / n;
  const median = n % 2 === 0
    ? (sorted[n/2 - 1] + sorted[n/2]) / 2
    : sorted[Math.floor(n/2)];
  const variance = nums.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  // population std dev (not sample)
  const std_dev = Math.sqrt(variance);
  return { min, max, mean, median, std_dev, q1: sorted[n*0.25], q3: sorted[n*0.75] };
}
```

### 4.3 `analysisEngine.ts` — Statistical Engine

Pure functions that compute statistical signals. No side effects.

#### Trend Detection — `detectTrends(columns)`

For each numeric column with ≥ 4 values:
1. Split values into first half and second half
2. Compute means of each half
3. Compute `change_pct = ((m2 - m1) / |m1|) * 100`
4. Compute coefficient of variation: `CV = (std_dev / |mean|) * 100`

**Direction classification:**
| Condition | Direction |
|-----------|-----------|
| CV > 50% | `volatile` |
| \|change_pct\| < 3% | `stable` |
| change_pct > 3% | `increasing` |
| change_pct < -3% | `decreasing` |

**Severity classification:**
| Condition | Severity |
|-----------|----------|
| \|change_pct\| > 50% OR CV > 80% | `critical` |
| \|change_pct\| > 20% OR CV > 40% | `warning` |
| Otherwise | `info` |

#### Anomaly Detection — `detectAnomalies(columns, maxPerColumn=5)`

Uses **Z-score method**:
1. Compute mean (μ) and standard deviation (σ) for the column
2. For each value: `Z = |value - μ| / σ`
3. Flag values where Z > 2.5 (approximately top 1.2% under normal distribution)
4. Return top N by Z-score (configurable, default 5 per column)

**Severity:**
| Z-score | Severity |
|---------|----------|
| Z > 4 | `critical` |
| Z > 3 | `warning` |
| 2.5 < Z ≤ 3 | `info` |

#### Correlation Analysis — `detectCorrelations(columns)`

Computes **Pearson correlation coefficient** between all pairs of numeric columns:

```
r = Σ((xi - x̄)(yi - ȳ)) / sqrt(Σ(xi-x̄)² * Σ(yi-ȳ)²)
```

- Requires ≥ 3 values per column pair
- Filters out pairs with |r| < 0.3 (weak / noise)
- Returns top 15 pairs sorted by |r| descending

**Strength labels:**
| Range | Label |
|-------|-------|
| r > 0.7 | `strong_positive` |
| 0.3 < r ≤ 0.7 | `moderate_positive` |
| r < -0.7 | `strong_negative` |
| -0.7 ≤ r < -0.3 | `moderate_negative` |

### 4.4 `rulesEngine.ts` — Human-Readable Insights

Converts raw statistical signals into descriptive English text. Each function is a pure mapping: signal → insight object with a `description` field.

**Trend descriptions** vary by direction and magnitude:
- Increasing > 50%: *"surged X% — exceptional growth that warrants immediate investigation..."*
- Decreasing < -50%: *"dropped X% — a severe decline that demands urgent attention..."*
- Volatile: *"highly volatile (CV: X%) — extreme variability makes forecasting difficult..."*

**Anomaly descriptions** include the statistical context:
- *"Extreme outlier in 'Revenue' at row 47: value 9,999,999 is 8.3 standard deviations from the mean. The column average is 25,000 with standard deviation 3,400. Investigate for data entry errors..."*

**Correlation descriptions** explain business implications:
- Strong positive: *"When one increases, the other almost certainly increases — these variables move in lockstep. Consider bundling analysis or targeting both simultaneously."*

### 4.5 `recommendationEngine.ts` — Prioritized Actions

Generates up to 12 context-aware recommendations, sorted by priority (high → medium → low).

**Recommendation categories:**

| Category | Trigger |
|----------|---------|
| `data_quality` | Columns with > 5% or > 20% missing values |
| `trend_action` | Critical or warning-severity trends |
| `anomaly_investigation` | Critical or warning anomalies |
| `correlation_leverage` | Strong correlations (|r| > 0.7) |
| `general` | Categorical columns suitable for segmentation |

**Fallback:** If no issues are found, a "Dataset Appears Healthy" message is returned.

### 4.6 `analyze.ts` — Route Handler

`POST /api/analyze` — The main endpoint.

**Request:** `multipart/form-data` with a `file` field (CSV).

**Multer configuration:**
- Memory storage (buffer) — no disk writes
- 50MB file size limit
- MIME type filter: `text/csv`, `application/csv`, `text/plain`, `application/vnd.ms-excel`, or `.csv` extension

**Processing pipeline:**
```
Upload → processCSV → detectTrends → detectAnomalies → detectCorrelations
       → generateTrendInsights → generateAnomalyInsights
       → generateCorrelationInsights → generateRecommendations
       → compute quality score → return AnalysisResult JSON
```

**Data quality score formula:**
```
score = 100 - (missing_pct × 0.5) - min(50, criticalAnomalyRate × 1000)
```
Clamped to [0, 100].

**Error handling:** All errors from any pipeline stage are caught and returned as `500` with structured JSON. The server process never crashes.

---

## 5. Frontend — React/Vite App

A React 18 + Vite application using TypeScript, Tailwind CSS v4, and shadcn/ui components.

### 5.1 `home.tsx` — Upload Page

The landing page shown before analysis.

**Components rendered:**
- Headline and description text
- **Drag-and-drop zone** — responds to `dragover`, `dragleave`, `drop` events; border turns from `border-border` to `border-primary` with a subtle background tint when dragging
- **File input** (hidden `<input type="file">`) triggered by clicking the drop zone or "Select File" button
- **Loading state** — when `analyzeMutation.isPending`, replaces the upload UI with a spinning loader and "Crunching the numbers..." text
- **Load Sample Data** button — injects a pre-defined 12-month business dataset as a `File` object and submits it

**Validation:**
- Checks file extension ends in `.csv` or MIME type is `text/csv` before submitting
- On error: uses `useToast()` to show a destructive toast notification

**API call:**
```typescript
analyzeMutation.mutate(
  { data: { file } },
  {
    onSuccess: (data) => setResult(data),
    onError: (err) => toast({ title: "Analysis Failed", ... }),
  }
);
```

When `result` is set, the page unmounts and `<Dashboard>` is rendered instead.

### 5.2 `dashboard.tsx` — Results Dashboard

A tabbed results view showing all analysis output.

**Summary strip (top):**
- "New Analysis" button (resets to home)
- Processing time display (e.g. "Processed in 4ms")
- Data quality score badge

**Summary cards (4-grid):**
- Total Rows
- Columns (with numeric/categorical breakdown)
- Missing Data %
- Quality Score (in primary color)

**Tabs:**

| Tab | Content |
|-----|---------|
| Columns | Grid of cards — one per column. Shows: name, type badge, unique count, missing %, stats grid, sample values |
| Trends | Grid of cards — direction icon + color, column name, severity badge, change %, description |
| Anomalies | Full-width table — severity badge, column, row #, value, Z-score, description |
| Correlations | Grid of cards — left-border colored by positive/negative, correlation r value, column pair, description |
| Actions | List of recommendation cards — priority icon + border color, title, category badge, description, related column tags |

**Color semantics:**
- `increasing` trend → green
- `decreasing` trend → destructive (red)
- `stable/volatile` trend → blue
- Correlation positive → `hsl(142 71% 45%)` (green)
- Correlation negative → `hsl(0 84% 60%)` (red)
- Priority `high` → destructive border
- Priority `medium` → amber border

**Helper functions** (extracted from JSX to avoid template literal issues):
- `trendColorClass(direction)` → Tailwind class string
- `trendIcon(direction)` → JSX element
- `severityBadge(severity)` → JSX element
- `priorityBorderClass(priority)` → Tailwind class string
- `priorityIcon(priority)` → JSX element

---

## 6. Shared Libraries

### `lib/api-spec/openapi.yaml`

The OpenAPI 3.1 specification is the contract. All types flow from here.

### `lib/api-zod/src/generated/`

Auto-generated Zod schemas from the OpenAPI spec. Used for runtime validation on the backend. Key exports:
- `AnalyzeDataBody` — validates incoming `{ file: File }`
- `AnalysisResult`, `TrendInsight`, `AnomalyInsight`, etc. — all response types

### `lib/api-client-react/src/`

Auto-generated React Query hooks from the OpenAPI spec. Consumed by the frontend.

**Key exports:**
- `useAnalyzeData()` — returns a React Query mutation. Call `.mutate({ data: { file } })`.
- `useHealthCheck()` — GET /api/healthz (rarely used in UI)
- All TypeScript types re-exported for use in frontend components

**`custom-fetch.ts`** handles:
- Prepending `BASE_URL` (e.g. `/`) to all API calls
- Forwarding to `/api/...` through Vite's proxy
- Parsing response JSON and typed error shapes

---

## 7. Data Flow — End to End

```
User drops CSV file
        │
        ▼
[home.tsx] File validated (type/extension check)
        │
        ▼
[api-client-react] analyzeMutation.mutate({ data: { file } })
        │  multipart/form-data POST to /api/analyze
        ▼
[Express + multer] Receives file buffer (memory storage)
        │
        ▼
[dataProcessing.ts] processCSV(csvContent)
  - PapaParse raw CSV text
  - Detect column types (boolean/numeric/datetime/categorical)
  - Compute per-column stats (min/max/mean/median/std_dev/Q1/Q3)
  - Compute missing counts and sample values
        │
        ▼
[analysisEngine.ts]
  - detectTrends()     → TrendSignal[]
  - detectAnomalies()  → AnomalySignal[]
  - detectCorrelations() → CorrelationSignal[]
        │
        ▼
[rulesEngine.ts]
  - generateTrendInsights()       → TrendInsight[]     (with descriptions)
  - generateAnomalyInsights()     → AnomalyInsight[]   (with descriptions)
  - generateCorrelationInsights() → CorrelationInsight[] (with descriptions)
        │
        ▼
[recommendationEngine.ts]
  - generateRecommendations() → Recommendation[] (sorted by priority)
        │
        ▼
[analyze.ts] Compute quality score, assemble AnalysisResult JSON
        │  HTTP 200 JSON response
        ▼
[api-client-react] Parses response, returns typed data
        │
        ▼
[home.tsx] setResult(data) → unmount upload UI
        │
        ▼
[dashboard.tsx] Renders all 5 tabs with the full result
```

---

## 8. Analysis Algorithms — Technical Detail

### Mean & Standard Deviation

Population (not sample) standard deviation is used throughout, because we are describing the dataset we have, not estimating a larger population:

```
μ = Σxi / n
σ = sqrt(Σ(xi - μ)² / n)
```

### Trend Direction

First-half vs second-half mean comparison:
```
change_pct = ((mean_second_half - mean_first_half) / |mean_first_half|) × 100
CV = (σ / |μ|) × 100
```

### Anomaly Z-Score

```
Z = |value - μ| / σ
```
Threshold: Z > 2.5 (captures ~1.2% of values in a normal distribution).

### Pearson Correlation

```
r(X, Y) = Σ((xi - x̄)(yi - ȳ)) / sqrt(Σ(xi-x̄)² × Σ(yi-ȳ)²)
```
Range: [-1, 1]. Filter: |r| ≥ 0.3 retained.

### Data Quality Score

```
score = 100
      - (overall_missing_pct × 0.5)
      - min(50, (critical_anomaly_count / row_count) × 100 × 10)
      → clamped to [0, 100]
```

---

## 9. API Response Schema

Full `AnalysisResult` JSON structure:

```json
{
  "dataset_summary": {
    "row_count": 1000,
    "column_count": 8,
    "numeric_columns": 5,
    "categorical_columns": 2,
    "datetime_columns": 1,
    "total_missing": 24,
    "missing_pct": 0.3,
    "data_quality_score": 98
  },
  "columns": [
    {
      "name": "Revenue",
      "type": "numeric",
      "missing_count": 0,
      "missing_pct": 0.0,
      "unique_count": 998,
      "sample_values": [125000, 98000, 142000, 165000, 187000],
      "stats": {
        "min": 85000,
        "max": 310000,
        "mean": 197500.0,
        "median": 196500.0,
        "std_dev": 55432.1,
        "q1": 148750,
        "q3": 246250
      }
    }
  ],
  "trends": [
    {
      "column": "Revenue",
      "direction": "increasing",
      "change_pct": 84.7,
      "description": "\"Revenue\" surged 84.7% — exceptional growth that warrants immediate investigation...",
      "severity": "critical"
    }
  ],
  "anomalies": [
    {
      "column": "Returns",
      "row_index": 12,
      "value": 9999,
      "z_score": 5.21,
      "description": "Extreme outlier in \"Returns\" at row 12: value 9999 is 5.2 standard deviations from the mean...",
      "severity": "critical"
    }
  ],
  "correlations": [
    {
      "column_a": "Revenue",
      "column_b": "Units_Sold",
      "coefficient": 0.9982,
      "strength": "strong_positive",
      "description": "Strong positive correlation (r=0.998) between \"Revenue\" and \"Units_Sold\"..."
    }
  ],
  "recommendations": [
    {
      "title": "Investigate Rapid Growth in \"Revenue\"",
      "description": "\"Revenue\" grew 84.7% — an exceptional increase...",
      "priority": "high",
      "category": "trend_action",
      "related_columns": ["Revenue"]
    }
  ],
  "processing_time_ms": 4
}
```

---

## 10. Error Handling & Stability

The backend is designed to never crash the Node.js process under any circumstances.

### Request Validation (400 errors)
- No file uploaded → `{ error: "No file uploaded" }`
- Wrong file type → rejected by multer before reaching route handler
- Empty file content → `{ error: "Empty file" }`
- CSV with headers but no data rows → `{ error: "No data rows" }`
- CSV with no headers → `{ error: "CSV file contains no columns" }`

### Processing Errors (500 errors)
- Any error from `processCSV`, `detectTrends`, etc. is caught in the route's try/catch
- Returns `{ error: "Analysis failed", details: errorMessage }`
- Logs the error with full stack trace via pino (no console.log anywhere)

### Global Error Handler
- Catches errors thrown from any middleware or route handler that weren't caught locally
- Checks `res.headersSent` before responding (prevents double-response crashes)
- Safe to use with async middleware if needed in the future

### File Size Protection
- multer limits: 50MB max file size
- processCSV caps rows at 500,000 to prevent memory exhaustion on large files

---

## 11. Deployment & Workflows

The project runs three workflows in development:

| Workflow | Command | Port |
|----------|---------|------|
| `artifacts/vda-app: web` | `pnpm --filter @workspace/vda-app run dev` | `PORT` (Vite) |
| `artifacts/api-server: API Server` | `pnpm --filter @workspace/api-server run dev` | `PORT` (Express) |
| `artifacts/mockup-sandbox: Component Preview Server` | `pnpm --filter @workspace/mockup-sandbox run dev` | `PORT` (Vite) |

The frontend proxies `/api/*` requests to the API server. This is configured in `vda-app/vite.config.ts`.

---

## 12. Design Decisions

### Why no database?
The analysis is entirely stateless and CPU-bound. Each request is independent — there is nothing to persist between calls. Avoiding a database makes the app zero-config, instant to deploy, and impossible to have data migration issues.

### Why code-generate the API client?
The OpenAPI spec + code generation approach (via Orval) means:
- Frontend types are always in sync with backend contract
- Type errors are caught at compile time, not runtime
- No manual fetch wrappers or duplicated interface definitions

### Why cn() instead of template literals in JSX?
Babel's JSX parser in some versions misinterprets backtick template literals inside JSX attribute expressions (treats the `$` in `${...}` as an invalid Unicode escape). Using `cn()` from `clsx` + `tailwind-merge` is both the correct pattern for Tailwind and avoids this parser edge case entirely.

### Why pino instead of console.log?
Pino is a structured JSON logger with sub-millisecond overhead. All logs include request ID, method, URL, status code, and timing automatically. `console.log` in a production server produces unstructured output and can interfere with log aggregators.

### Why population std dev (not sample)?
We are computing descriptive statistics about the data we have, not inferring properties of a hypothetical larger population. Population std dev is the correct choice for "how spread out is this data."

---

## 13. Known Limitations & Future Improvements

### Current Limitations

| Limitation | Impact |
|------------|--------|
| Max 500,000 rows processed | Very large files (>500K rows) are silently truncated |
| No date-aware trend analysis | DateTime columns are not used in trend detection |
| No multivariate analysis | Analysis is univariate (per-column) or bivariate (correlations) |
| No chart/visualization output | Dashboard uses text and numbers, not charts |
| No file format support beyond CSV | No Excel, JSON, Parquet, etc. |
| No session persistence | Results are lost on page refresh |

### Suggested Future Improvements

1. **Time-series charts** — Recharts `LineChart` for trend visualization per column
2. **Date-aware trends** — When a datetime column exists, use it as the X-axis for all numeric trends instead of row index
3. **Histogram component** — Distribution visualization for numeric columns
4. **Export functionality** — Download the analysis as PDF or JSON
5. **Correlation heatmap** — Visual matrix of all column correlations
6. **File streaming** — Stream large CSVs instead of buffering in memory
7. **Caching** — Cache recent results by file hash for repeat uploads
8. **Multiple file support** — Compare two datasets side-by-side

---

*End of Report*

**Generated:** April 02, 2026  
**Author:** VDA Project Build Agent
