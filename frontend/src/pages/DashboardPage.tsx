import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, FolderOpen, PlusCircle, Clock, AlertCircle } from "lucide-react";
import ProjectCreator from "../components/ProjectCreator";
import { api } from "../lib/api";
import { Card, CardContent, Badge, Spinner, Progress } from "../components/ui";
import type { Project } from "../types";
import { formatDuration, timeAgo } from "../lib/utils";
import { useAuth } from "../context/AuthContext";

const STATUS_TONE: Record<string, "muted" | "primary" | "success" | "warning" | "danger"> = {
  COMPLETED: "success",
  FAILED: "danger",
  CREATED: "muted",
  RENDERING: "primary",
};

export default function DashboardPage() {
  const { profile } = useAuth();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["projects"],
    queryFn: api.listProjects,
  });
  const projects = data?.projects ?? [];
  const recent = projects.slice(0, 4);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Create your next Short{profile?.name ? `, ${profile.name}` : ""}?
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Paste a video link or upload a video to get started.
        </p>
      </div>

      <ProjectCreator />

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold flex items-center gap-2">
            <FolderOpen className="h-4 w-4" /> Recent projects
          </h2>
          <Link to="/projects" className="text-sm text-primary hover:underline">View all</Link>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : isError ? (
          <Card><CardContent className="p-6 text-sm text-danger flex items-center gap-2"><AlertCircle className="h-4 w-4" /> Failed to load projects.</CardContent></Card>
        ) : recent.length === 0 ? (
          <Card><CardContent className="p-8 text-center text-muted-foreground">
            <PlusCircle className="h-8 w-8 mx-auto mb-3 opacity-50" />
            No projects yet. Paste a URL above to create your first one.
          </CardContent></Card>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {recent.map((p: Project) => (
              <Link key={p.id} to={`/projects/${p.id}`}>
                <Card className="hover:border-primary/40 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium truncate">{p.title}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Clock className="h-3 w-3" /> {timeAgo(p.created_at)}
                          {p.source_duration ? ` · ${formatDuration(p.source_duration)}` : ""}
                        </p>
                      </div>
                      <Badge tone={STATUS_TONE[p.status] ?? "muted"}>{p.status}</Badge>
                    </div>
                    {p.status === "RENDERING" || p.status === "ANALYZING" || p.status === "TRANSCRIBING" ? (
                      <Progress value={50} className="mt-3" />
                    ) : null}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
