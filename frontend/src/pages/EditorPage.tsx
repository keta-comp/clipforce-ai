import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, Play, Download, Save, Sparkles, Captions, Crop, Type, AudioLines, Palette,
  RotateCcw, Loader2, AlertCircle,
} from "lucide-react";
import { api, ApiError } from "../lib/api";
import { Button, Card, CardContent, Label, Textarea, Input, Slider, Select, Tabs, useToast, Badge, Spinner } from "../components/ui";
import { SUBTITLE_PRESETS, SUBTITLE_PREVIEW, ASPECT_RATIOS } from "../lib/constants";
import type { SubtitleStyle, AspectRatio } from "../types";
import { formatDuration } from "../lib/utils";

type EditorTab = "captions" | "crop" | "text" | "audio" | "style";

export default function EditorPage() {
  const { clipId = "" } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["clip", clipId],
    queryFn: () => api.getClip(clipId),
  });
  const clip = data?.clip;

  const [tab, setTab] = useState<EditorTab>("captions");
  const [caption, setCaption] = useState("");
  const [style, setStyle] = useState<SubtitleStyle>("creator");
  const [fontSize, setFontSize] = useState(28);
  const [position, setPosition] = useState<"bottom" | "middle">("bottom");
  const [animation, setAnimation] = useState(true);
  const [aspect, setAspect] = useState<AspectRatio>("9:16");
  const [cropX, setCropX] = useState(50);
  const [cropY, setCropY] = useState(50);
  const [title, setTitle] = useState("");
  const [hook, setHook] = useState("");
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);

  // Initialize local state from clip once loaded.
  const [initialized, setInitialized] = useState(false);
  if (clip && !initialized) {
    setCaption(clip.title);
    setStyle(clip.subtitle_style);
    setAspect(clip.aspect_ratio);
    setTitle(clip.title);
    setHook(clip.hook ?? "");
    setTrimEnd(clip.duration ?? 30);
    setInitialized(true);
  }

  const isVideo = clip?.video_url?.endsWith(".mp4") && !clip.mock;

  const hooksQuery = useQuery({
    queryKey: ["hooks", clipId],
    queryFn: () => api.clipHooks(clipId),
    enabled: false,
  });

  const save = useMutation({
    mutationFn: () =>
      api.renderClip(clipId, {
        subtitle_style: style,
        aspect_ratio: aspect,
        title,
        hook,
        trimStart,
        trimEnd,
        captionText: caption,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clip", clipId] });
      toast("Re-rendering with your edits…", "success");
    },
    onError: (e) => toast(e instanceof ApiError ? e.message : "Render failed.", "error"),
  });

  if (isLoading) return <div className="min-h-screen grid place-items-center"><Spinner className="h-8 w-8" /></div>;
  if (isError || !clip) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <div className="text-center space-y-3">
          <AlertCircle className="h-6 w-6 text-danger mx-auto" />
          <p className="text-muted-foreground">Clip not found.</p>
          <Link to="/shorts"><Button variant="outline">Back to Shorts</Button></Link>
        </div>
      </div>
    );
  }

  const isRendering = clip.status === "RENDERING";

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <header className="h-14 border-b border-border flex items-center gap-3 px-4">
        <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="font-semibold truncate">{title || clip.title}</span>
        {clip.mock && <Badge tone="warning">Mock preview</Badge>}
        <div className="ml-auto flex items-center gap-2">
          <a href={clip.video_url ?? "#"} target="_blank" rel="noreferrer" download>
            <Button variant="outline" size="sm"><Download className="h-4 w-4" /> Download</Button>
          </a>
          <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending || isRendering}>
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save & Render
          </Button>
        </div>
      </header>

      <div className="flex-1 grid lg:grid-cols-[1fr_420px] overflow-hidden">
        {/* Preview */}
        <div className="flex items-center justify-center bg-black/40 p-6 overflow-auto">
          <div
            className="relative bg-gradient-to-b from-primary/30 to-accent/20 rounded-xl overflow-hidden shadow-2xl"
            style={aspect === "9:16" ? { width: 300, height: 533 } : aspect === "1:1" ? { width: 360, height: 360 } : aspect === "4:5" ? { width: 320, height: 400 } : { width: 480, height: 270 }}
          >
            {isVideo ? (
              <video src={clip.video_url!} className="absolute inset-0 h-full w-full object-cover" controls />
            ) : clip.thumbnail_url ? (
              <img src={clip.thumbnail_url} className="absolute inset-0 h-full w-full object-cover" alt={clip.title} />
            ) : null}

            {/* Caption overlay (preview of burned subtitle) */}
            <div
              className={`absolute inset-x-0 px-4 text-center ${SUBTITLE_PREVIEW[style]} ${position === "middle" ? "top-1/2 -translate-y-1/2" : "bottom-10"} ${animation ? "animate-fade-in" : ""}`}
              style={{ fontSize: `${fontSize}px` }}
            >
              {caption || clip.title}
            </div>

            {clip.watermark && (
              <span className="absolute bottom-2 right-2 text-[10px] text-white/70 bg-black/40 px-1.5 py-0.5 rounded">
                ClipForge AI
              </span>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="border-l border-border overflow-y-auto p-4 space-y-4">
          <Tabs
            value={tab}
            onChange={(v) => setTab(v as EditorTab)}
            items={[
              { value: "captions", label: "Captions", icon: <Captions className="h-4 w-4" /> },
              { value: "crop", label: "Crop", icon: <Crop className="h-4 w-4" /> },
              { value: "text", label: "Text", icon: <Type className="h-4 w-4" /> },
              { value: "audio", label: "Audio", icon: <AudioLines className="h-4 w-4" /> },
              { value: "style", label: "Style", icon: <Palette className="h-4 w-4" /> },
            ]}
          />

          {tab === "captions" && (
            <div className="space-y-4">
              <div>
                <Label>Caption text</Label>
                <Textarea rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} className="mt-1.5" />
              </div>
              <div>
                <Label>Font size — {fontSize}px</Label>
                <Slider value={fontSize} min={16} max={48} onChange={setFontSize} className="mt-2" />
              </div>
              <div>
                <Label>Position</Label>
                <Select value={position} onChange={(e) => setPosition(e.target.value as "bottom" | "middle")} className="mt-1.5">
                  <option value="bottom">Lower third</option>
                  <option value="middle">Center</option>
                </Select>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={animation} onChange={(e) => setAnimation(e.target.checked)} className="accent-primary" />
                Animated word highlight
              </label>
            </div>
          )}

          {tab === "crop" && (
            <div className="space-y-4">
              <div>
                <Label>Aspect ratio</Label>
                <Select value={aspect} onChange={(e) => setAspect(e.target.value as AspectRatio)} className="mt-1.5">
                  {ASPECT_RATIOS.map((r) => <option key={r} value={r}>{r}</option>)}
                </Select>
              </div>
              <div>
                <Label>Horizontal framing — {cropX}%</Label>
                <Slider value={cropX} min={0} max={100} onChange={setCropX} className="mt-2" />
              </div>
              <div>
                <Label>Vertical framing — {cropY}%</Label>
                <Slider value={cropY} min={0} max={100} onChange={setCropY} className="mt-2" />
              </div>
              <p className="text-xs text-muted-foreground">
                Smart subject tracking is used when face detection is available; otherwise the frame is centered on your selection.
              </p>
            </div>
          )}

          {tab === "text" && (
            <div className="space-y-4">
              <div>
                <Label>Title</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1.5" />
              </div>
              <div>
                <Label>Hook</Label>
                <Input value={hook} onChange={(e) => setHook(e.target.value)} className="mt-1.5" />
              </div>
              <Button variant="outline" className="w-full" onClick={() => hooksQuery.refetch()} disabled={hooksQuery.isFetching}>
                <Sparkles className="h-4 w-4" /> {hooksQuery.isFetching ? "Generating…" : "Generate hooks & titles"}
              </Button>
              {hooksQuery.data && (
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-xs uppercase text-muted-foreground mb-1">Hooks</p>
                    {hooksQuery.data.hooks.map((h, i) => (
                      <button key={i} onClick={() => setHook(h)} className="block w-full text-left card-surface p-2 rounded mb-1 hover:border-primary/40">
                        {h}
                      </button>
                    ))}
                  </div>
                  <div>
                    <p className="text-xs uppercase text-muted-foreground mb-1">Titles</p>
                    {hooksQuery.data.titles.map((t, i) => (
                      <button key={i} onClick={() => setTitle(t)} className="block w-full text-left card-surface p-2 rounded mb-1 hover:border-primary/40">
                        {t}
                      </button>
                    ))}
                  </div>
                  <div>
                    <p className="text-xs uppercase text-muted-foreground mb-1">Hashtags</p>
                    <div className="flex flex-wrap gap-1">
                      {hooksQuery.data.hashtags.map((h) => <Badge key={h} tone="muted">#{h}</Badge>)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "audio" && (
            <div className="space-y-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={muted} onChange={(e) => setMuted(e.target.checked)} className="accent-primary" />
                Mute audio
              </label>
              <div>
                <Label>Volume — {volume}%</Label>
                <Slider value={volume} min={0} max={100} onChange={setVolume} disabled={muted} className="mt-2" />
              </div>
              <p className="text-xs text-muted-foreground">Audio normalization is applied during render.</p>
            </div>
          )}

          {tab === "style" && (
            <div className="space-y-3">
              <Label>Subtitle preset</Label>
              {SUBTITLE_PRESETS.map((p) => (
                <button
                  key={p.value}
                  onClick={() => setStyle(p.value)}
                  className={`w-full text-left card-surface p-3 rounded-md flex items-center justify-between ${style === p.value ? "border-primary/60" : ""}`}
                >
                  <div>
                    <p className="font-medium text-sm">{p.label}</p>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                  </div>
                  {style === p.value && <span className="h-2 w-2 rounded-full bg-primary" />}
                </button>
              ))}
            </div>
          )}

          {/* Timeline */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Label>Timeline</Label>
                <span className="text-xs text-muted-foreground">
                  {formatDuration(trimStart)} — {formatDuration(trimEnd)} ({formatDuration(trimEnd - trimStart)})
                </span>
              </div>
              <div className="relative h-10 rounded-md bg-muted overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 bg-primary/40 border-x border-primary"
                  style={{ left: `${(trimStart / (clip.duration || 1)) * 100}%`, right: `${100 - (trimEnd / (clip.duration || 1)) * 100}%` }}
                />
                <div className="absolute inset-0 flex items-center px-2 text-[10px] text-muted-foreground">
                  ████████████████████████████
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <Label>Trim start</Label>
                  <Slider value={trimStart} min={0} max={(clip.duration || 30) - 1} onChange={(v) => setTrimStart(Math.min(v, trimEnd - 1))} />
                </div>
                <div>
                  <Label>Trim end</Label>
                  <Slider value={trimEnd} min={1} max={clip.duration || 30} onChange={(v) => setTrimEnd(Math.max(v, trimStart + 1))} />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => navigate(-1)}><RotateCcw className="h-4 w-4" /> Back</Button>
            <Button className="flex-1" onClick={() => save.mutate()} disabled={save.isPending || isRendering}>
              {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save & Render
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
