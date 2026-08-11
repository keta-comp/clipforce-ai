import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-white/5 bg-card/40">
      <div className="mx-auto max-w-7xl px-5 py-12 grid gap-8 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 font-bold text-lg mb-3">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M10 8l6 4-6 4V8z" /></svg>
            </span>
            ClipForge AI
          </div>
          <p className="text-sm text-muted-foreground max-w-xs">
            Turn long videos into ready-to-publish vertical Shorts with AI.
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-sm">Product</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><a href="#features" className="hover:text-foreground">Features</a></li>
            <li><a href="#pricing" className="hover:text-foreground">Pricing</a></li>
            <li><Link to="/signup" className="hover:text-foreground">Get started</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-sm">Legal</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>Terms</li>
            <li>Privacy</li>
            <li>Processing policy</li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-sm">Notice</h4>
          <p className="text-xs text-muted-foreground">
            Built for videos you own or have permission to process. We do not bypass
            DRM, authentication, or access restrictions.
          </p>
        </div>
      </div>
      <div className="border-t border-white/5 py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} ClipForge AI. All rights reserved.
      </div>
    </footer>
  );
}
