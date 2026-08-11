import { Link } from "react-router-dom";
import { Card, CardContent, Badge } from "../components/ui";
import { SUBTITLE_PRESETS, SUBTITLE_PREVIEW, ASPECT_RATIOS } from "../lib/constants";

export default function TemplatesPage() {
  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Templates</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Start with a caption style and aspect ratio. Everything is editable in the Short editor.
        </p>
      </div>

      <div>
        <h2 className="font-semibold mb-3">Subtitle styles</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SUBTITLE_PRESETS.map((p) => (
            <Card key={p.value} className="overflow-hidden">
              <div className="aspect-video bg-gradient-to-br from-primary/40 to-accent/30 grid place-items-center p-4">
                <span className={SUBTITLE_PREVIEW[p.value]}>Caption preview</span>
              </div>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{p.label}</p>
                  <Badge tone="muted" className="capitalize">{p.value}</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">{p.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="font-semibold mb-3">Aspect ratios</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {ASPECT_RATIOS.map((r) => (
            <Card key={r}>
              <CardContent className="p-4 flex flex-col items-center gap-2">
                <div
                  className="bg-primary/30 border border-primary/40"
                  style={{
                    width: r === "9:16" ? 36 : r === "1:1" ? 56 : r === "4:5" ? 48 : 72,
                    height: r === "9:16" ? 64 : r === "1:1" ? 56 : r === "4:5" ? 70 : 40,
                  }}
                />
                <Badge tone="muted">{r}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Link to="/projects/new" className="inline-block text-sm text-primary hover:underline">
        Start a new project →
      </Link>
    </div>
  );
}
