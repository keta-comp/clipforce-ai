import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/layout/AuthLayout";
import { Button, Input, Label, useToast } from "../components/ui";
import { ApiError } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, signup } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast("Welcome back!", "success");
      navigate("/dashboard");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Login failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = async () => {
    setLoading(true);
    try {
      await signup("Demo Creator", `demo${Date.now()}@clipforge.app`, "demodemo");
      toast("Demo account created & signed in.", "success");
      navigate("/dashboard");
    } catch {
      toast("Could not create demo account.", "error");
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to your ClipForge AI workspace."
      footer={<span>New here? <Link to="/signup" className="text-primary hover:underline">Create an account</Link></span>}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@email.com" />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" />
        </div>
        <div className="text-right">
          <Link to="/forgot" className="text-xs text-primary hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Logging in..." : "Log in"}
        </Button>
      </form>
      <button onClick={demoLogin} className="w-full mt-3 text-xs text-muted-foreground hover:text-foreground border border-border rounded-md py-2">
        Try a demo account
      </button>
    </AuthLayout>
  );
}
