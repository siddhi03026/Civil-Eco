import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { loginAdmin } from "@/lib/auth-store";
import { useState } from "react";
import { toast } from "sonner";
import { Shield, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/admin/login")({
  head: () => ({ meta: [{ title: "Admin Sign in — EcoSetu" }] }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Enter admin email and password");
      return;
    }

    try {
      setLoading(true);
      const user = await loginAdmin(email, password);
      toast.success(`Admin access granted, ${user.name.split(" ")[0]}`);
      nav({ to: "/admin" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Admin login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-secondary/40">
      <Card className="w-full max-w-md p-8 shadow-card">
        <div className="flex items-center justify-between mb-6">
          <Logo />
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-foreground text-background">
            <Shield className="h-3.5 w-3.5 text-accent" /> Admin Only
          </span>
        </div>

        <h1 className="text-2xl font-bold">Administrator Portal</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Restricted access. Public registration is disabled for admin accounts.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Admin Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              placeholder="admin@ecosetu.app"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              placeholder="••••••••"
            />
          </label>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Verifying..." : "Sign in to Admin Console"}
          </Button>
        </form>

        <div className="mt-6 pt-4 border-t border-border/60 text-center">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Citizen / Worker Sign in
          </Link>
        </div>
      </Card>
    </div>
  );
}
