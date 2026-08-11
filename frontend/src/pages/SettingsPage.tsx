import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, CreditCard, Sparkles } from "lucide-react";
import { api } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Select, useToast, Badge } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { SUBTITLE_PRESETS, ASPECT_RATIOS } from "../lib/constants";
import type { SubtitleStyle, AspectRatio } from "../types";

const PREF_KEY = "clipforge_prefs";

function getPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREF_KEY) || "{}");
  } catch {
    return {};
  }
}

export default function SettingsPage() {
  const { profile, setProfile } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [name, setName] = useState(profile?.name ?? "");
  const [avatar, setAvatar] = useState(profile?.avatar_url ?? "");
  const [prefs, setPrefs] = useState(() => ({
    subtitle_style: (getPrefs().subtitle_style ?? "creator") as SubtitleStyle,
    aspect_ratio: (getPrefs().aspect_ratio ?? "9:16") as AspectRatio,
    clip_length: getPrefs().clip_length ?? 45,
  }));

  const usage = useQuery({ queryKey: ["usage"], queryFn: api.usage });
  const health = useQuery({ queryKey: ["health"], queryFn: api.health });

  const saveProfile = useMutation({
    mutationFn: () => api.updateProfile({ name, avatar_url: avatar || undefined }),
    onSuccess: ({ profile: p }) => {
      setProfile(p);
      qc.invalidateQueries({ queryKey: ["usage"] });
      toast("Profile saved.", "success");
    },
    onError: () => toast("Could not save profile.", "error"),
  });

  const savePrefs = () => {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    toast("Preferences saved.", "success");
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold">Settings</h1>

      <Card>
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary to-accent grid place-items-center text-xl font-bold text-white">
              {name.slice(0, 2).toUpperCase()}
            </div>
            <div className="text-sm text-muted-foreground">{profile?.email}</div>
          </div>
          <div>
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="avatar">Avatar URL</Label>
            <Input id="avatar" value={avatar} onChange={(e) => setAvatar(e.target.value)} placeholder="https://…" className="mt-1.5" />
          </div>
          <Button onClick={() => saveProfile.mutate()} disabled={saveProfile.isPending}>
            <Save className="h-4 w-4" /> Save profile
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Preferences</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <Label>Default subtitle style</Label>
              <Select
                className="mt-1.5"
                value={prefs.subtitle_style}
                onChange={(e) => setPrefs({ ...prefs, subtitle_style: e.target.value as SubtitleStyle })}
              >
                {SUBTITLE_PRESETS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </Select>
            </div>
            <div>
              <Label>Default aspect ratio</Label>
              <Select
                className="mt-1.5"
                value={prefs.aspect_ratio}
                onChange={(e) => setPrefs({ ...prefs, aspect_ratio: e.target.value as AspectRatio })}
              >
                {ASPECT_RATIOS.map((r) => <option key={r} value={r}>{r}</option>)}
              </Select>
            </div>
            <div>
              <Label>Default clip length (s)</Label>
              <Input
                type="number"
                className="mt-1.5"
                value={prefs.clip_length}
                onChange={(e) => setPrefs({ ...prefs, clip_length: Number(e.target.value) })}
              />
            </div>
          </div>
          <Button variant="outline" onClick={savePrefs}><Save className="h-4 w-4" /> Save preferences</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> AI & Processing</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <Row k="AI provider" v={String(health.data?.aiProvider ?? "…")} />
          <Row k="Transcription" v={String(health.data?.transcriptionProvider ?? "…")} />
          <Row k="Storage" v={String(health.data?.storageProvider ?? "…")} />
          <Row k="Data provider" v={String(health.data?.dataProvider ?? "…")} />
          <p className="text-xs text-muted-foreground pt-1">
            Providers are configured via environment variables on the server. See the project README.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CreditCard className="h-4 w-4" /> Account & Usage</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Plan:</span>
            <Badge tone="primary" className="capitalize">{usage.data?.plan ?? "free"}</Badge>
          </div>
          {usage.data && (
            <div className="grid grid-cols-3 gap-3 text-center">
              <Stat label="Projects" value={`${usage.data.usage.videos_processed}/${usage.data.limits.projectsPerMonth}`} />
              <Stat label="Clips" value={String(usage.data.usage.clips_generated)} />
              <Stat label="Minutes" value={String(usage.data.usage.minutes_processed)} />
            </div>
          )}
          <Button variant="outline" disabled>Manage billing (coming soon)</Button>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium capitalize">{v}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-surface p-3 rounded-md">
      <div className="text-lg font-bold">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
