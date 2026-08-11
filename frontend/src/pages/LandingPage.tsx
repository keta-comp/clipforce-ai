import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  Wand2,
  Captions,
  Crop,
  Layers,
  PlayCircle,
  CheckCircle2,
  ChevronRight,
  Quote,
} from "lucide-react";
import LandingNavbar from "../components/layout/LandingNavbar";
import Footer from "../components/layout/Footer";
import { Button } from "../components/ui";

function Section({ id, children, className = "" }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`mx-auto max-w-7xl px-5 py-20 ${className}`}>
      {children}
    </section>
  );
}

function FeatureCard({ icon, title, desc }: { icon: ReactNode; title: string; desc: string }) {
  return (
    <div className="card-surface p-6 hover:border-primary/40 transition-colors group">
      <div className="h-11 w-11 rounded-lg bg-primary/15 text-primary grid place-items-center mb-4 group-hover:scale-105 transition-transform">
        {icon}
      </div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}

const EXAMPLES = [
  { title: "The Business Lesson Nobody Tells You", score: 94, tag: "business" },
  { title: "I Almost Quit. Then This Happened.", score: 91, tag: "story" },
  { title: "The Comment Hack That Doubled Watch Time", score: 88, tag: "growth" },
  { title: "Gear Is Not The Problem", score: 86, tag: "education" },
];

const FAQ = [
  { q: "Do I need to own the videos I process?", a: "Yes. ClipForge AI is built for videos you own, have permission to process, or that are legally provided. We do not bypass DRM, authentication, or access restrictions." },
  { q: "How long does processing take?", a: "Most videos are analyzed in under a minute. Rendering depends on length and your plan, but you can watch live progress the whole time." },
  { q: "What formats do clips support?", a: "Every clip is exported as 9:16 vertical 1080x1920 MP4 (H.264/AAC) by default. 1:1, 4:5, and 16:9 are architected and selectable." },
  { q: "Can I edit the subtitles?", a: "Yes. The editor lets you change text, font, size, position, style, and animation, with a live preview." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <LandingNavbar />

      {/* Hero */}
      <section className="hero-gradient pt-32 pb-20 px-5">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary mb-6">
            <Sparkles className="h-3.5 w-3.5" /> AI-powered clipping
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-tight">
            Turn Long Videos Into <span className="gradient-text">Shorts</span> With AI
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto">
            Paste a video link and let AI find the best moments, add captions, and create
            ready-to-publish vertical clips.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/signup">
              <Button size="lg">Create Shorts</Button>
            </Link>
            <a href="#how">
              <Button size="lg" variant="outline">See How It Works</Button>
            </a>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            For videos you own or have permission to process.
          </p>
        </div>
      </section>

      {/* How it works */}
      <Section id="how">
        <h2 className="text-3xl font-bold text-center mb-12">How it works</h2>
        <div className="grid md:grid-cols-4 gap-6">
          {[
            { n: "01", t: "Paste a link", d: "Drop in a YouTube URL or upload your own video." },
            { n: "02", t: "AI analyzes", d: "We transcribe and find the highest-retention moments." },
            { n: "03", t: "Generate clips", d: "Pick moments and render vertical clips with captions." },
            { n: "04", t: "Publish", d: "Preview, edit, and export ready-to-post Shorts." },
          ].map((s) => (
            <div key={s.n} className="card-surface p-6">
              <div className="text-3xl font-bold text-primary/60 mb-3">{s.n}</div>
              <h3 className="font-semibold mb-1">{s.t}</h3>
              <p className="text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Features */}
      <Section id="features" className="bg-card/30">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold">Everything you need to clip faster</h2>
          <p className="text-muted-foreground mt-2">A professional toolkit, not a toy form.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          <FeatureCard icon={<Wand2 className="h-5 w-5" />} title="AI Moment Detection" desc="AI finds the parts people actually want to watch." />
          <FeatureCard icon={<Captions className="h-5 w-5" />} title="Smart Captions" desc="Generate dynamic subtitles automatically." />
          <FeatureCard icon={<Crop className="h-5 w-5" />} title="Vertical Reframing" desc="Keep your subject centered in every Short." />
          <FeatureCard icon={<Layers className="h-5 w-5" />} title="Batch Generation" desc="Turn one long video into multiple Shorts." />
        </div>
      </Section>

      {/* Examples */}
      <Section>
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold">Example generated Shorts</h2>
          <p className="text-muted-foreground mt-2">Real moments our AI picked from a single talk.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {EXAMPLES.map((ex) => (
            <div key={ex.title} className="card-surface overflow-hidden group">
              <div className="aspect-[9/16] bg-gradient-to-b from-primary/30 to-accent/20 grid place-items-center relative">
                <PlayCircle className="h-12 w-12 text-white/80" />
                <span className="absolute top-2 right-2 bg-black/60 rounded-md px-2 py-0.5 text-xs font-semibold">
                  {ex.score}/100
                </span>
                <span className="absolute bottom-2 left-2 text-[10px] uppercase tracking-wide bg-black/50 px-2 py-0.5 rounded">
                  {ex.tag}
                </span>
              </div>
              <div className="p-3">
                <p className="text-sm font-medium line-clamp-2">{ex.title}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* AI workflow */}
      <Section className="bg-card/30">
        <h2 className="text-3xl font-bold text-center mb-12">The AI workflow</h2>
        <div className="flex flex-col md:flex-row items-center justify-center gap-3 flex-wrap">
          {["Source video", "Transcribe", "AI analysis", "Moments", "Captions", "Render", "Export"].map((step, i, arr) => (
            <div key={step} className="flex items-center gap-3">
              <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium">
                {step}
              </div>
              {i < arr.length - 1 && <ChevronRight className="h-4 w-4 text-muted-foreground hidden md:block" />}
            </div>
          ))}
        </div>
        <p className="text-center text-sm text-muted-foreground mt-8 max-w-2xl mx-auto">
          Each stage is an independent, swappable service. Replace the AI model, transcription
          provider, storage, or video source without rewriting the app.
        </p>
      </Section>

      {/* Pricing */}
      <Section id="pricing">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold">Simple, transparent pricing</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { name: "Free", price: "$0", features: ["3 projects / month", "Up to 30 min source", "Watermark", "5 subtitle styles"], cta: "Get started", highlighted: false },
            { name: "Pro", price: "$19", features: ["50 projects / month", "Up to 2 hr source", "No watermark", "Priority render"], cta: "Choose Pro", highlighted: true },
            { name: "Creator", price: "$49", features: ["200 projects / month", "Up to 4 hr source", "No watermark", "Batch generation"], cta: "Choose Creator", highlighted: false },
          ].map((p) => (
            <div
              key={p.name}
              className={`card-surface p-6 relative ${p.highlighted ? "border-primary/60 ring-1 ring-primary/40" : ""}`}
            >
              {p.highlighted && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs px-3 py-1 rounded-full font-medium">
                  Popular
                </span>
              )}
              <h3 className="font-semibold text-lg">{p.name}</h3>
              <div className="my-4">
                <span className="text-4xl font-extrabold">{p.price}</span>
                <span className="text-muted-foreground text-sm">/mo</span>
              </div>
              <ul className="space-y-2 mb-6">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 text-success" /> {f}
                  </li>
                ))}
              </ul>
              <Link to="/signup" className="block">
                <Button variant={p.highlighted ? "primary" : "outline"} className="w-full">
                  {p.cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </Section>

      {/* FAQ */}
      <Section id="faq" className="bg-card/30">
        <h2 className="text-3xl font-bold text-center mb-12">Frequently asked questions</h2>
        <div className="max-w-3xl mx-auto space-y-4">
          {FAQ.map((f) => (
            <div key={f.q} className="card-surface p-5">
              <h3 className="font-semibold mb-1 flex items-start gap-2">
                <Quote className="h-4 w-4 text-primary mt-1 shrink-0" /> {f.q}
              </h3>
              <p className="text-sm text-muted-foreground">{f.a}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* CTA */}
      <Section>
        <div className="hero-gradient card-surface rounded-2xl p-10 text-center border border-primary/20">
          <h2 className="text-3xl font-bold mb-3">Ready to make your first Short?</h2>
          <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
            Join creators turning long videos into a stream of vertical clips.
          </p>
          <Link to="/signup">
            <Button size="lg">Create Shorts</Button>
          </Link>
        </div>
      </Section>

      <Footer />
    </div>
  );
}
