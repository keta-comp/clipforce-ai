import { Link } from "react-router-dom";
import { Play, Pencil, Download, AlertCircle, Clock } from "lucide-react";
import { Badge, Button, useToast } from "./ui";
import type { Clip } from "../types";
import { formatDuration } from "../lib/utils";

export default function ClipCard({ clip }: { clip: Clip }) {
  const { toast } = useToast();

  return (
    <div className="card-surface overflow-hidden group">
      <div className="relative aspect-[9/16] bg-gradient-to-b from-primary/30 to-accent/20 grid place-items-center">
        {clip.thumbnail_url ? (
          <img src={clip.thumbnail_url} alt={clip.title} className="absolute inset-0 h-full w-full object-cover" />
        ) : null}
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
          <a href={clip.video_url ?? "#"} target="_blank" rel="noreferrer">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-black">
              <Play className="h-5 w-5" />
            </span>
          </a>
        </div>
        {clip.duration != null && (
          <span className="absolute bottom-2 right-2 text-[11px] bg-black/70 px-1.5 py-0.5 rounded">
            {formatDuration(clip.duration)}
          </span>
        )}
        {clip.mock && (
          <span className="absolute top-2 left-2 text-[10px] bg-warning/80 text-black px-1.5 py-0.5 rounded font-medium">
            MOCK
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="text-sm font-medium truncate">{clip.title}</p>
        <div className="flex items-center gap-2 mt-2">
          {clip.status === "READY" ? (
            <Badge tone="success">Ready</Badge>
          ) : clip.status === "RENDERING" ? (
            <Badge tone="primary"><Clock className="h-3 w-3 mr-1" />Rendering</Badge>
          ) : clip.status === "FAILED" ? (
            <Badge tone="danger"><AlertCircle className="h-3 w-3 mr-1" />Failed</Badge>
          ) : (
            <Badge tone="muted">Pending</Badge>
          )}
          {clip.watermark && <Badge tone="muted">Watermark</Badge>}
        </div>
        <div className="flex gap-2 mt-3">
          <Link to={`/editor/${clip.id}`} className="flex-1">
            <Button variant="secondary" size="sm" className="w-full">
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
          </Link>
          <a href={clip.video_url ?? "#"} target="_blank" rel="noreferrer" download>
            <Button variant="outline" size="sm" onClick={() => toast("Download started.", "info")}>
              <Download className="h-3.5 w-3.5" />
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
