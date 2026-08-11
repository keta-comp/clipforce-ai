import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Youtube, UploadCloud, Link2, AlertCircle } from "lucide-react";
import { Button, Input, Label, Select, useToast } from "./ui";
import { api, ApiError } from "../lib/api";
import { useQuery } from "@tanstack/react-query";

const COUNTS = [3, 5, 10, 15];

export default function ProjectCreator({ compact = false }: { compact?: boolean }) {
  const [url, setUrl] = useState("");
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  const { data: health } = useQuery({ queryKey: ["health"], queryFn: api.health });
  const isMock = health?.mockMode;

  const createFromUrl = async (e: FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      toast("Paste a YouTube URL first.", "error");
      return;
    }
    setLoading(true);
    try {
      const { project } = await api.createProject({ source_url: url.trim(), source_type: "youtube", count });
      toast("Video queued for analysis.", "success");
      navigate(`/projects/${project.id}`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Could not start analysis.", "error");
    } finally {
      setLoading(false);
    }
  };

  const onUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      toast("Choose a video file to upload.", "error");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("video", uploadFile);
      form.append("count", String(count));
      form.append("title", uploadFile.name.replace(/\.[^.]+$/, ""));
      const { project } = await api.uploadProject(form);
      toast("Upload started.", "success");
      navigate(`/projects/${project.id}`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Upload failed.", "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`card-surface p-6 ${compact ? "" : "md:p-8"}`}>
      <form onSubmit={createFromUrl} className="space-y-4">
        <div>
          <Label htmlFor="yt">Paste YouTube URL</Label>
          <div className="flex gap-2 mt-1.5">
            <div className="relative flex-1">
              <Link2 className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="yt"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="pl-9"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="sm:w-48">
            <Label htmlFor="count">Clips to generate</Label>
            <Select id="count" value={count} onChange={(e) => setCount(Number(e.target.value))} className="mt-1.5">
              {COUNTS.map((c) => (
                <option key={c} value={c}>{c} clips</option>
              ))}
            </Select>
          </div>
          <Button type="submit" disabled={loading} className="flex-1 sm:flex-none">
            <Youtube className="h-4 w-4" /> {loading ? "Analyzing..." : "Analyze Video"}
          </Button>
        </div>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <div className="h-px flex-1 bg-border" /> or <div className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={onUpload} className="space-y-4">
        <div>
          <Label htmlFor="file">Upload Video</Label>
          <label
            htmlFor="file"
            className="mt-1.5 flex items-center justify-center gap-2 border border-dashed border-border rounded-md py-6 px-4 cursor-pointer hover:border-primary/50 transition text-sm text-muted-foreground"
          >
            <UploadCloud className="h-5 w-5" />
            {uploadFile ? uploadFile.name : "Click to select a local video"}
          </label>
          <input
            id="file"
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <Button type="submit" variant="outline" disabled={uploading} className="w-full">
          {uploading ? "Uploading..." : "Upload & Process"}
        </Button>
      </form>

      {isMock && (
        <div className="mt-4 flex items-start gap-2 text-xs text-warning bg-warning/10 border border-warning/20 rounded-md p-3">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            Running in <strong>mock mode</strong>: no external API keys detected, so the flow uses
            sample data and placeholder renders. Connect AI / transcription / storage keys for real output.
          </span>
        </div>
      )}
    </div>
  );
}
