import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PlusCircle, FolderOpen, Clock, AlertCircle, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { Card, CardContent, Badge, Spinner, Button, useToast, Progress } from "../components/ui";
import type { Project } from "../types";
import { formatDuration, timeAgo } from "../lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

const STATUS_TONE: Record<string, "muted" | "primary" | "success" | "warning" | "danger"> = {
  COMPLETED: "success",
  FAILED: "danger",
  CREATED: "muted",
  RENDERING: "primary",
};

export default function ProjectsPage() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["projects"], queryFn: api.listProjects });
  const qc = useQueryClient();
  const { toast } = useToast();
  const [filter, setFilter] = useState<"all" | "processing" | "completed" | "failed">("all");

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteProject(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      toast("Project deleted.", "info");
    },
    onError: () => toast("Could not delete project.", "error"),
  });

  const projects = (data?.projects ?? []).filter((p) => {
    if (filter === "all") return true;
    if (filter === "processing") return !["COMPLETED", "FAILED"].includes(p.status);
    return p.status.toLowerCase() === filter;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FolderOpen className="h-5 w-5" /> My Projects
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{data?.projects.length ?? 0} total</p>
        </div>
        <Link to="/projects/new">
          <Button><PlusCircle className="h-4 w-4" /> New Project</Button>
        </Link>
      </div>

      <div className="flex gap-2">
        {(["all", "processing", "completed", "failed"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-xs px-3 py-1.5 rounded-md capitalize transition ${
              filter === f ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : isError ? (
        <Card><CardContent className="p-6 text-danger flex items-center gap-2"><AlertCircle className="h-4 w-4" /> Failed to load.</CardContent></Card>
      ) : projects.length === 0 ? (
        <Card><CardContent className="p-10 text-center text-muted-foreground">
          No projects in this view. <Link to="/projects/new" className="text-primary hover:underline">Create one</Link>.
        </CardContent></Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p: Project) => (
            <Card key={p.id} className="group">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/projects/${p.id}`} className="min-w-0 flex-1">
                    <p className="font-medium truncate">{p.title}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                      <Clock className="h-3 w-3" /> {timeAgo(p.created_at)}
                      {p.source_duration ? ` · ${formatDuration(p.source_duration)}` : ""}
                    </p>
                  </Link>
                  <Badge tone={STATUS_TONE[p.status] ?? "muted"}>{p.status}</Badge>
                </div>
                {["RENDERING", "ANALYZING", "TRANSCRIBING", "SELECTING_MOMENTS", "GENERATING_CLIPS", "GENERATING_SUBTITLES"].includes(p.status) && (
                  <Progress value={50} className="mt-3" />
                )}
                <div className="flex justify-end mt-3">
                  <button
                    onClick={() => remove.mutate(p.id)}
                    className="text-muted-foreground hover:text-danger text-xs flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
