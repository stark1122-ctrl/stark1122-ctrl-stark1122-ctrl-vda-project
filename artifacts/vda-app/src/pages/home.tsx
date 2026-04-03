import { useState, useCallback, useRef } from "react";
import { useAnalyzeData } from "@workspace/api-client-react";
import type { AnalysisResult } from "@workspace/api-client-react";
import { UploadCloud, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dashboard } from "@/components/dashboard";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const SAMPLE_CSV = [
  "Month,Revenue,Units_Sold,Customer_Count,Avg_Order_Value,Returns,Marketing_Spend,Region",
  "Jan-2024,125000,450,380,277.78,12,15000,North",
  "Feb-2024,98000,320,290,303.13,8,12000,North",
  "Mar-2024,142000,520,450,273.08,15,18000,North",
  "Apr-2024,165000,610,540,273.97,20,22000,South",
  "May-2024,187000,700,620,267.14,18,25000,South",
  "Jun-2024,210000,780,680,267.95,25,28000,South",
  "Jul-2024,195000,720,650,270.83,22,24000,West",
  "Aug-2024,225000,850,750,264.71,30,30000,West",
  "Sep-2024,198000,730,660,271.23,28,26000,West",
  "Oct-2024,240000,900,800,266.67,35,32000,East",
  "Nov-2024,275000,1050,920,261.90,40,38000,East",
  "Dec-2024,310000,1180,1020,262.71,45,42000,East",
].join("\n");

export default function Home() {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const analyzeMutation = useAnalyzeData();

  const handleAnalyze = useCallback(
    (file: File) => {
      if (!file.name.endsWith(".csv") && file.type !== "text/csv") {
        toast({
          title: "Invalid file type",
          description: "Please upload a CSV file.",
          variant: "destructive",
        });
        return;
      }

      analyzeMutation.mutate(
        { data: { file } },
        {
          onSuccess: (data) => {
            setResult(data);
          },
          onError: (err) => {
            toast({
              title: "Analysis Failed",
              description: err?.error ?? "An unexpected error occurred during analysis.",
              variant: "destructive",
            });
          },
        }
      );
    },
    [analyzeMutation, toast]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleAnalyze(e.dataTransfer.files[0]);
      }
    },
    [handleAnalyze]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleAnalyze(e.target.files[0]);
      }
    },
    [handleAnalyze]
  );

  const loadSample = useCallback(() => {
    const file = new File([SAMPLE_CSV], "sample_data.csv", { type: "text/csv" });
    handleAnalyze(file);
  }, [handleAnalyze]);

  if (result) {
    return <Dashboard result={result} onReset={() => setResult(null)} />;
  }

  return (
    <div className="flex-1 overflow-auto flex items-center justify-center p-6">
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center space-y-4">
          <h2 className="text-4xl font-bold tracking-tight text-foreground">
            Analyze your data instantly.
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Upload a CSV to uncover trends, anomalies, correlations, and data quality insights
            through pure statistical analysis.
          </p>
        </div>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "relative overflow-hidden rounded-xl border-2 border-dashed transition-all duration-300",
            "flex flex-col items-center justify-center p-12 text-center bg-card cursor-pointer",
            isDragging
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50"
          )}
          onClick={() => !analyzeMutation.isPending && fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && !analyzeMutation.isPending && fileInputRef.current?.click()}
        >
          {analyzeMutation.isPending ? (
            <div className="flex flex-col items-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
              <div className="space-y-1">
                <p className="text-lg font-medium">Crunching the numbers...</p>
                <p className="text-sm text-muted-foreground font-mono">Running statistical models</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-6">
              <div className="w-20 h-20 rounded-full bg-secondary/50 flex items-center justify-center">
                <UploadCloud className="w-10 h-10 text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <p className="text-xl font-semibold">Drag and drop your CSV here</p>
                <p className="text-sm text-muted-foreground">
                  Up to 50MB. Click to browse, or drop a file.
                </p>
              </div>
              <Button
                size="lg"
                className="px-8 font-medium"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Select File
              </Button>
            </div>
          )}
        </div>

        <input
          type="file"
          accept=".csv"
          className="hidden"
          ref={fileInputRef}
          onChange={handleFileSelect}
        />

        <div className="flex items-center justify-center space-x-4">
          <div className="h-px bg-border flex-1 max-w-[100px]" />
          <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">
            or try it out
          </span>
          <div className="h-px bg-border flex-1 max-w-[100px]" />
        </div>

        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={loadSample}
            disabled={analyzeMutation.isPending}
            className="group"
          >
            <Play className="w-4 h-4 mr-2 group-hover:text-primary transition-colors" />
            Load Sample Data
          </Button>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          All processing happens locally. Your data never leaves this page.
        </p>
      </div>
    </div>
  );
}
