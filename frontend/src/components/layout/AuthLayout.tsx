import { Link, useLocation, useNavigate } from "react-router-dom";
import { type ReactNode } from "react";
import { useAuth } from "../../context/AuthContext";
import { Spinner } from "../ui";

export default function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const { profile, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!loading && profile) {
    const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
    navigate(from && from !== "/login" && from !== "/signup" ? from : "/dashboard", { replace: true });
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between hero-gradient p-12 border-r border-border">
        <Link to="/" className="flex items-center gap-2 font-bold text-xl">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M10 8l6 4-6 4V8z" /></svg>
          </span>
          ClipForge <span className="text-primary">AI</span>
        </Link>
        <div>
          <h2 className="text-3xl font-bold leading-tight max-w-sm">
            Find the moments worth watching.
          </h2>
          <p className="text-muted-foreground mt-3 max-w-sm">
            Automatically turn long videos into vertical clips with captions, hooks, and smart framing.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          For videos you own or have permission to process.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 font-bold text-lg mb-8">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M10 8l6 4-6 4V8z" /></svg>
            </span>
            ClipForge AI
          </div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-muted-foreground mb-6">{subtitle}</p>
          {loading ? (
            <div className="flex justify-center py-10"><Spinner className="h-6 w-6" /></div>
          ) : (
            children
          )}
          <div className="mt-6 text-sm text-muted-foreground text-center">{footer}</div>
        </div>
      </div>
    </div>
  );
}
