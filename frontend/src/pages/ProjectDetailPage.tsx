import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Loader2, Circle, AlertTriangle, Wand2, Download, RotateCcw } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { Card, CardContent, Badge, Button, Spinner, Progress, useToast } from "../components/ui";
import ClipCard from "../components/ClipCard";
import type { Moment, ProjectStatusView, Clip } from "../types";
import { formatDuration } from "../lib/utils";

const ANALYZING = ["CREATED", "FETCHING", "TRANSCRIBING", "ANALYZING"];

export default function ProjectDetailPage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: view, isLoading, isError } = useQuery({
    queryKey: ["status", id],
    queryFn: () => api.projectStatus(id),
    refetchInterval: (q) => {
      const s = q.state.data?.project.status;
      return s && !["COMPLETED", "FAILED"].includes(s) ? 1500 : false;
    },
  });

  const status = view?.project.status;
  const isAnalyzing = status ? ANALYZING.includes(status) : false;
  const isRendering = ["GENERATING_CLIPS", "GENERATING_SUBTITLES", "RENDERING"].includes(status ?? "");
  const isSelecting = status === "SELECTING_MOMENTS";
  const isDone = status === "COMPLETED";
  const isFailed = status === "FAILED";

  const momentsQuery = useQuery({
    queryKey: ["moments", id],
    queryFn: () => api.projectMoments(id),
    enabled: Boolean(isSelecting || isDone || isFailed),
  });
  const clipsQuery = useQuery({
    queryKey: ["clips", id],
    queryFn: () => api.projectClips(id),
    enabled: Boolean(isRendering || isDone || isFailed),
    refetchInterval: isRendering ? 2000 : false,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>
    );
  }
  if (isError || !view) {
    return (
      <Card><CardContent className="p-8 text-center text-danger flex flex-col items-center gap-3">
        <AlertTriangle className="h-6 w-6" /> Project not found.
        <Link to="/projects"><Button variant="outline">Back to projects</Button></Link>
      </CardContent></Card>
    );
  }

  const retry = async () => {
    try {
      await api.retryProject(id);
      qc.invalidateQueries({ queryKey: ["status", id] });
      toast("Retrying…", "info");
    } catch {
      toast("Retry failed.", "error");
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/projects" className="text-muted-foreground hover:text-foreground"><ArrowLeft className="h-5 w-5" /></Link>
          <div className="min-w-0">
            <h1 className="text-xl font-bold truncate">{view.project.title}</h1>
            <p className="text-xs text-muted-foreground">
              {view.project.source_type === "youtube" ? "YouTube" : "Upload"} · created {new Date(view.project.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={isFailed ? "danger" : isDone ? "success" : "primary"}>{view.project.status}</Badge>
          {(isFailed) && <Button size="sm" variant="outline" onClick={retry}><RotateCcw className="h-3.5 w-3.5" /> Retry</Button>}
        </div>
      </div>

      {(isAnalyzing || isRendering) && (
        <ProcessingView steps={view.steps} estimatedClips={view.estimatedClips} />
      )}

      {isSelecting && momentsQuery.data && (
        <MomentsView
          moments={momentsQuery.data.moments}
          onGenerate={async (ids) => {
            try {
              await api.selectMoments(id, ids);
              await api.generate(id);
              qc.invalidateQueries({ queryKey: ["status", id] });
              toast("Generating your Shorts…", "success");
            } catch (e) {
              toast(e instanceof ApiError ? e.message : "Generation failed.", "error");
            }
          }}
        />
      )}

      {(isDone || isFailed) && clipsQuery.data && (
        <ClipsView clips={clipsQuery.data.clips} failed={isFailed} onRetry={retry} projectError={view.project.error_message} />
      )}
    </div>
  );
}

function ProcessingView({ steps, estimatedClips }: { steps: ProjectStatusView["steps"]; estimatedClips: number }) {
  return (
    <Card>
      <CardContent className="p-6">
        <h2 className="font-semibold mb-1">Analyzing your video…</h2>
        <p className="text-sm text-muted-foreground mb-5">We're working through each stage. This updates live.</p>
        <div className="space-y-3">
          {steps.map((s, i) => (
            <div key={s.type} className="flex items-center gap-3">
              <div className="w-6">
                {s.status === "complete" ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : s.status === "processing" ? (
                  <Loader2 className="h-5 w-5 text-primary animate-spin" />
                ) : s.status === "failed" ? (
                  <AlertTriangle className="h-5 w-5 text-danger" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground/40" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${s.status === "waiting" ? "text-muted-foreground" : "text-foreground"}`}>
                    {String(i + 1).padStart(2, "0")} {s.label}
                  </span>
                  {s.status === "processing" && <span className="text-xs text-primary">{s.progress}%</span>}
                </div>
                {s.status === "processing" && <Progress value={s.progress} className="mt-1" />}
              </div>
            </div>
          ))}
        </div>
        {estimatedClips > 0 && (
          <p className="mt-5 text-sm text-muted-foreground">Estimated clips: <span className="text-foreground font-medium">{estimatedClips}</span></p>
        )}
      </CardContent>
    </Card>
  );
}

function MomentsView({ moments, onGenerate }: { moments: Moment[]; onGenerate: (ids: string[]) => void }) {
  const [selected, setSelected] = useState<string[]>(moments.filter((m) => m.selected).map((m) => m.id));

  const toggle = (id: string) => {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{moments.length} moments found</h2>
        <Button onClick={() => onGenerate(selected)} disabled={selected.length === 0}>
          <Wand2 className="h-4 w-4" /> Generate Selected Shorts ({selected.length})
        </Button>
      </div>
      <div className="grid gap-3">
        {moments.map((m) => (
          <Card key={m.id} className={selected.includes(m.id) ? "border-primary/50" : ""}>
            <CardContent className="p-4 flex items-start gap-4">
              <input
                type="checkbox"
                checked={selected.includes(m.id)}
                onChange={() => toggle(m.id)}
                className="mt-1 h-4 w-4 accent-primary"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-primary">{m.score}</span>
                  <span className="text-xs text-muted-foreground">/100</span>
                  <Badge tone="muted" className="capitalize">{m.category}</Badge>
                </div>
                <p className="font-medium mt-1">{m.title}</p>
                <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">{m.reason}</p>
                <p className="text-xs text-accent mt-1">“{m.hook}”</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatDuration(m.start_time)} — {formatDuration(m.end_time)} ({formatDuration(m.end_time - m.start_time)})
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ClipsView({ clips, failed, onRetry, projectError }: { clips: Clip[]; failed: boolean; onRetry: () => void; projectError: string | null }) {
  const downloadAll = () => {
    clips.filter((c) => c.video_url && c.status === "READY").forEach((c) => {
      const a = document.createElement("a");
      a.href = c.video_url!;
      a.download = `${c.title}.mp4`;
      a.click();
    });
  };
  const readyCount = clips.filter((c) => c.status === "READY").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{clips.length} Shorts</h2>
        {readyCount > 0 && (
          <Button variant="outline" onClick={downloadAll}><Download className="h-4 w-4" /> Download All</Button>
        )}
      </div>
      {failed && clips.length === 0 && (
        <Card className="border-danger/30">
          <CardContent className="p-6 flex flex-col items-center gap-3 text-center">
            <AlertTriangle className="h-6 w-6 text-danger" />
            <p className="text-sm">{projectError || "Processing failed. Please try again."}</p>
            <Button onClick={onRetry}><RotateCcw className="h-4 w-4" /> Retry</Button>
          </CardContent>
        </Card>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {clips.map((c) => <ClipCard key={c.id} clip={c} />)}
      </div>
    </div>
  );
}
