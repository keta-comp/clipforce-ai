import type { SubtitleStyle, AspectRatio } from "../types";

export const SUBTITLE_PRESETS: { value: SubtitleStyle; label: string; description: string }[] = [
  { value: "classic", label: "Classic", description: "White text with a subtle shadow." },
  { value: "bold", label: "Bold", description: "Large, bold, high-impact text." },
  { value: "highlight", label: "Highlight", description: "Key words emphasized." },
  { value: "minimal", label: "Minimal", description: "Clean modern captions." },
  { value: "creator", label: "Creator", description: "Dynamic word-by-word captions." },
];

export const ASPECT_RATIOS: AspectRatio[] = ["9:16", "1:1", "4:5", "16:9"];

/** Tailwind classes used to preview a subtitle preset in the editor. */
export const SUBTITLE_PREVIEW: Record<SubtitleStyle, string> = {
  classic: "text-white font-medium drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]",
  bold: "text-white font-extrabold text-3xl drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)]",
  highlight: "text-white font-bold text-2xl drop-shadow-[0_2px_5px_rgba(0,0,0,0.9)]",
  minimal: "text-white/90 font-light text-xl tracking-wide",
  creator: "text-white font-bold text-2xl drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]",
};

export const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/projects/new", label: "New Project" },
  { to: "/projects", label: "My Projects" },
  { to: "/shorts", label: "Shorts" },
  { to: "/templates", label: "Templates" },
  { to: "/settings", label: "Settings" },
];
