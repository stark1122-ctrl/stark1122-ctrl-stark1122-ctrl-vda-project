import type { AnalysisResult } from "@workspace/api-client-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Activity,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  Zap,
  Hash,
  AlignLeft,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardProps {
  result: AnalysisResult;
  onReset: () => void;
}

function severityBadge(severity: string) {
  if (severity === "critical") return <Badge variant="destructive">Critical</Badge>;
  if (severity === "warning")
    return (
      <Badge variant="outline" className="text-amber-500 border-amber-500/50">
        Warning
      </Badge>
    );
  return <Badge variant="secondary">Info</Badge>;
}

function trendIcon(direction: string) {
  if (direction === "increasing") return <TrendingUp className="w-6 h-6" />;
  if (direction === "decreasing") return <TrendingDown className="w-6 h-6" />;
  return <Minus className="w-6 h-6" />;
}

function trendColorClass(direction: string) {
  if (direction === "increasing") return "bg-green-500/10 text-green-500";
  if (direction === "decreasing") return "bg-destructive/10 text-destructive";
  return "bg-blue-500/10 text-blue-500";
}

function priorityBorderClass(priority: string) {
  if (priority === "high") return "border-destructive/50";
  if (priority === "medium") return "border-amber-500/30";
  return "border-border";
}

function priorityIcon(priority: string) {
  if (priority === "high") return <AlertTriangle className="w-5 h-5 text-destructive" />;
  if (priority === "medium") return <Activity className="w-5 h-5 text-amber-500" />;
  return <Info className="w-5 h-5 text-muted-foreground" />;
}

export function Dashboard({ result, onReset }: DashboardProps) {
  const {
    dataset_summary: summary,
    columns,
    trends,
    anomalies,
    correlations,
    recommendations,
    processing_time_ms,
  } = result;

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
      <div className="border-b border-border/50 bg-card/50 p-4 shrink-0">
        <div className="flex items-center justify-between max-w-7xl mx-auto w-full">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" onClick={onReset} className="h-8">
              <ArrowLeft className="w-4 h-4 mr-2" />
              New Analysis
            </Button>
            <div className="h-4 w-px bg-border" />
            <div className="flex items-center space-x-2 text-sm text-muted-foreground font-mono">
              <Zap className="w-3.5 h-3.5 text-primary" />
              <span>Processed in {processing_time_ms}ms</span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge
              variant="outline"
              className="font-mono bg-primary/10 text-primary border-primary/20"
            >
              Score: {summary.data_quality_score}/100
            </Badge>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-7xl mx-auto w-full space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Total Rows
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono">
                  {summary.row_count.toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Columns
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono">{summary.column_count}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {summary.numeric_columns} num, {summary.categorical_columns} cat
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Missing Data
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono">
                  {summary.missing_pct.toFixed(1)}%
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {summary.total_missing.toLocaleString()} empty cells
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Quality Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline space-x-2">
                  <div className="text-3xl font-bold font-mono text-primary">
                    {summary.data_quality_score}
                  </div>
                  <span className="text-sm text-muted-foreground">/100</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="columns" className="w-full">
            <TabsList className="w-full justify-start bg-transparent border-b border-border rounded-none h-auto p-0 space-x-6">
              <TabsTrigger
                value="columns"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 font-medium"
              >
                Columns
              </TabsTrigger>
              <TabsTrigger
                value="trends"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 font-medium"
              >
                Trends ({trends.length})
              </TabsTrigger>
              <TabsTrigger
                value="anomalies"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 font-medium"
              >
                Anomalies ({anomalies.length})
              </TabsTrigger>
              <TabsTrigger
                value="correlations"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 font-medium"
              >
                Correlations
              </TabsTrigger>
              <TabsTrigger
                value="actions"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 font-medium"
              >
                Actions ({recommendations.length})
              </TabsTrigger>
            </TabsList>

            <div className="mt-6">
              <TabsContent value="columns" className="space-y-4 outline-none m-0">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {columns.map((col) => (
                    <Card key={col.name} className="flex flex-col">
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start gap-2">
                          <CardTitle className="text-base font-bold font-mono break-all leading-tight">
                            {col.name}
                          </CardTitle>
                          <Badge
                            variant="secondary"
                            className="flex items-center gap-1 uppercase text-[10px] shrink-0"
                          >
                            {col.type === "numeric" && <Hash className="w-3 h-3" />}
                            {col.type === "categorical" && <AlignLeft className="w-3 h-3" />}
                            {col.type === "datetime" && <Calendar className="w-3 h-3" />}
                            <span>{col.type}</span>
                          </Badge>
                        </div>
                        <CardDescription className="flex items-center space-x-2 text-xs mt-1">
                          <span>Unique: {col.unique_count}</span>
                          <span>&bull;</span>
                          <span
                            className={col.missing_pct > 10 ? "text-destructive font-medium" : ""}
                          >
                            Missing: {col.missing_pct.toFixed(1)}%
                          </span>
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="flex-1 flex flex-col justify-end space-y-3">
                        {col.stats && (
                          <div className="bg-muted/50 rounded p-2 text-xs font-mono grid grid-cols-2 gap-x-4 gap-y-1">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Min:</span>
                              <span>
                                {typeof col.stats.min === "number"
                                  ? col.stats.min.toFixed(2)
                                  : "-"}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Max:</span>
                              <span>
                                {typeof col.stats.max === "number"
                                  ? col.stats.max.toFixed(2)
                                  : "-"}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Mean:</span>
                              <span>
                                {typeof col.stats.mean === "number"
                                  ? col.stats.mean.toFixed(2)
                                  : "-"}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Median:</span>
                              <span>
                                {typeof col.stats.median === "number"
                                  ? col.stats.median.toFixed(2)
                                  : "-"}
                              </span>
                            </div>
                          </div>
                        )}
                        <div className="text-xs text-muted-foreground truncate">
                          Samples: {col.sample_values.slice(0, 3).join(", ")}
                          {col.sample_values.length > 3 ? "..." : ""}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="trends" className="space-y-4 outline-none m-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {trends.map((trend, i) => (
                    <Card key={i}>
                      <CardContent className="p-6 flex items-start space-x-4">
                        <div
                          className={cn(
                            "p-3 rounded-lg flex-shrink-0",
                            trendColorClass(trend.direction)
                          )}
                        >
                          {trendIcon(trend.direction)}
                        </div>
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold font-mono truncate">{trend.column}</h3>
                            {severityBadge(trend.severity)}
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {trend.description}
                          </p>
                          <div className="text-xl font-bold font-mono mt-2">
                            {trend.change_pct > 0 ? "+" : ""}
                            {trend.change_pct.toFixed(1)}%
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {trends.length === 0 && (
                    <div className="col-span-full py-12 text-center text-muted-foreground border border-dashed rounded-lg">
                      No significant trends detected.
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="anomalies" className="space-y-4 outline-none m-0">
                <div className="overflow-x-auto border rounded-lg bg-card">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-muted/50 border-b text-muted-foreground font-mono uppercase text-xs">
                      <tr>
                        <th className="px-4 py-3 font-medium">Severity</th>
                        <th className="px-4 py-3 font-medium">Column</th>
                        <th className="px-4 py-3 font-medium">Row</th>
                        <th className="px-4 py-3 font-medium">Value</th>
                        <th className="px-4 py-3 font-medium">Z-Score</th>
                        <th className="px-4 py-3 font-medium">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {anomalies.map((anom, i) => (
                        <tr key={i} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3">{severityBadge(anom.severity)}</td>
                          <td className="px-4 py-3 font-mono font-medium">{anom.column}</td>
                          <td className="px-4 py-3 font-mono text-muted-foreground">
                            #{anom.row_index}
                          </td>
                          <td className="px-4 py-3 font-mono font-bold">{String(anom.value)}</td>
                          <td className="px-4 py-3 font-mono text-muted-foreground">
                            {anom.z_score != null ? anom.z_score.toFixed(2) : "-"}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground max-w-xs">
                            {anom.description}
                          </td>
                        </tr>
                      ))}
                      {anomalies.length === 0 && (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No anomalies detected. Data appears clean.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              <TabsContent value="correlations" className="space-y-4 outline-none m-0">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {correlations.map((corr, i) => (
                    <Card
                      key={i}
                      className="border-l-4"
                      style={{
                        borderLeftColor:
                          corr.coefficient > 0 ? "hsl(142 71% 45%)" : "hsl(0 84% 60%)",
                      }}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
                            {corr.strength.replace(/_/g, " ")}
                          </div>
                          <div className="font-mono font-bold text-lg">
                            {corr.coefficient.toFixed(2)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-medium font-mono mb-2 flex-wrap">
                          <span className="bg-muted px-1.5 py-0.5 rounded">{corr.column_a}</span>
                          <span className="text-muted-foreground">&harr;</span>
                          <span className="bg-muted px-1.5 py-0.5 rounded">{corr.column_b}</span>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {corr.description}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                  {correlations.length === 0 && (
                    <div className="col-span-full py-12 text-center text-muted-foreground border border-dashed rounded-lg">
                      No strong correlations found between numeric columns.
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="actions" className="space-y-4 outline-none m-0">
                <div className="space-y-3">
                  {recommendations.map((rec, i) => (
                    <div
                      key={i}
                      className={cn(
                        "p-4 border rounded-lg flex items-start space-x-4 bg-card transition-colors hover:bg-muted/20",
                        priorityBorderClass(rec.priority)
                      )}
                    >
                      <div className="mt-0.5 shrink-0">{priorityIcon(rec.priority)}</div>
                      <div className="flex-1 space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold">{rec.title}</h4>
                          <Badge
                            variant="secondary"
                            className="text-[10px] uppercase font-mono shrink-0"
                          >
                            {rec.category.replace(/_/g, " ")}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {rec.description}
                        </p>
                        {rec.related_columns && rec.related_columns.length > 0 && (
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <span className="text-xs text-muted-foreground font-medium">
                              Related:
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {rec.related_columns.map((col) => (
                                <span
                                  key={col}
                                  className="text-xs font-mono bg-muted/50 px-1.5 py-0.5 rounded text-foreground"
                                >
                                  {col}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {recommendations.length === 0 && (
                    <div className="py-12 text-center text-muted-foreground border border-dashed rounded-lg">
                      No actions recommended at this time.
                    </div>
                  )}
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
