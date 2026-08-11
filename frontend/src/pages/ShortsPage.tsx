import { useQuery } from "@tanstack/react-query";
import { Clapperboard, AlertCircle } from "lucide-react";
import { api } from "../lib/api";
import { Card, CardContent, Spinner, Badge } from "../components/ui";
import ClipCard from "../components/ClipCard";
import type { Clip } from "../types";

export default function ShortsPage() {
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: api.listProjects });

  const { data: clipsData, isLoading } = useQuery({
    queryKey: ["all-clips"],
    queryFn: async () => {
      const projects = projectsQuery.data?.projects ?? [];
      const completed = projects.filter((p) => ["COMPLETED", "RENDERING", "FAILED"].includes(p.status));
      const results = await Promise.all(
        completed.map((p) => api.projectClips(p.id).then((r) => r.clips).catch(() => [] as Clip[])),
      );
      return results.flat();
    },
    enabled: Boolean(projectsQuery.data),
  });

  const clips = clipsData ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Clapperboard className="h-5 w-5" /> Shorts
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{clips.length} clips across your projects</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : clips.length === 0 ? (
        <Card><CardContent className="p-10 text-center text-muted-foreground flex flex-col items-center gap-2">
          <AlertCircle className="h-6 w-6 opacity-50" /> No Shorts yet. Generate clips from a project first.
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {clips.map((c) => <ClipCard key={c.id} clip={c} />)}
        </div>
      )}
    </div>
  );
}
