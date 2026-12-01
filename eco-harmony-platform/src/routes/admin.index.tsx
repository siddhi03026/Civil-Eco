import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth-store";
import { useEffect, useState } from "react";
import {
  Users as UsersIcon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  HardHat,
  UserCheck,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

interface AdminDash {
  totalCitizens: number;
  totalWorkers: number;
  pendingWorkerApprovals: number;
  totalIssues: number;
  issueStatus: {
    resolved: number;
    pending: number;
    inProgress: number;
    assigned?: number;
    approved?: number;
    rejected?: number;
  };
}

interface AnalyticsData {
  monthlyIssues: Array<{ month: string; reported: number; resolved: number; pending: number }>;
  categoryBreakdown: Array<{ category: string; count: number }>;
  cityStats: Array<{ city: string; total: number; resolved: number; pending: number }>;
  workerPerformance: Array<{ name: string; city: string; completed: number; assigned: number; points: number }>;
}

function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [dash, setDash] = useState<AdminDash | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [issues, setIssues] = useState<
    Array<{
      _id: string;
      trackingId?: string;
      title?: string;
      issueType: string;
      city?: string;
      severity: "high" | "medium" | "low";
      status: string;
      createdAt: string;
      location: { latitude: number; longitude: number };
    }>
  >([]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    Promise.all([
      apiRequest<{ dashboard: AdminDash }>("/dashboard", { token }),
      apiRequest<{ analytics: AnalyticsData }>("/admin/analytics", { token }),
      apiRequest<{ issues: typeof issues }>("/admin/issues", { token }),
    ])
      .then(([dashRes, analyticsRes, issuesRes]) => {
        setDash(dashRes.dashboard);
        setAnalytics(analyticsRes.analytics);
        setIssues(issuesRes.issues || []);
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load admin dashboard"))
      .finally(() => setLoading(false));
  }, []);

  const resolved = dash?.issueStatus?.resolved || 0;
  const pending = dash?.issueStatus?.pending || 0;
  const inProgress = (dash?.issueStatus?.inProgress || 0) + (dash?.issueStatus?.assigned || 0);

  const PIE = [
    { name: "Resolved", value: resolved, fill: "var(--color-primary)" },
    { name: "In progress / Assigned", value: inProgress, fill: "var(--color-accent)" },
    { name: "Pending", value: pending, fill: "var(--color-destructive)" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Admin overview & analytics</h1>
          <p className="text-muted-foreground mt-1">Real-time platform metrics powered by MongoDB.</p>
        </div>
        {(dash?.pendingWorkerApprovals || 0) > 0 && (
          <Button asChild size="sm">
            <Link to="/admin/workers">
              Review {dash?.pendingWorkerApprovals} Pending Worker(s)
            </Link>
          </Button>
        )}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <Stat icon={UsersIcon} label="Citizens" value={String(dash?.totalCitizens || 0)} sub="Registered" tone="primary" />
        <Stat icon={HardHat} label="Workers" value={String(dash?.totalWorkers || 0)} sub="Field team" tone="primary" />
        <Stat icon={UserCheck} label="Worker Approvals" value={String(dash?.pendingWorkerApprovals || 0)} sub="Pending review" tone="accent" />
        <Stat icon={AlertTriangle} label="Total Issues" value={String(dash?.totalIssues || 0)} sub={`${pending} pending`} tone="destructive" />
        <Stat icon={Clock} label="Active / Assigned" value={String(inProgress)} sub="In progress" tone="accent" />
        <Stat icon={CheckCircle2} label="Resolved" value={String(resolved)} sub="Completed" tone="success" />
      </div>

      {loading && <Card className="p-4 text-sm text-muted-foreground">Loading admin analytics...</Card>}

      {/* Row 1 Charts: Monthly & Status Breakdown */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 shadow-card">
          <h2 className="font-semibold text-lg">Monthly issue reports</h2>
          <p className="text-xs text-muted-foreground">Reported vs Resolved (last 6 months)</p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.monthlyIssues || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
                <Legend />
                <Bar dataKey="reported" name="Reported" fill="var(--color-accent)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <h2 className="font-semibold text-lg">Resolved vs pending issues</h2>
          <p className="text-xs text-muted-foreground">Current resolution distribution</p>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={PIE} dataKey="value" innerRadius={55} outerRadius={88} paddingAngle={3}>
                  {PIE.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs mt-2">
            {PIE.map((p) => (
              <div key={p.name}>
                <div className="h-2 rounded-full" style={{ background: p.fill }} />
                <div className="mt-1 font-medium">{p.name}</div>
                <div className="text-muted-foreground">{p.value}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Row 2 Charts: Category-wise & City-wise */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 shadow-card">
          <h2 className="font-semibold text-lg">Category-wise complaints</h2>
          <p className="text-xs text-muted-foreground">Most reported environmental problems</p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.categoryBreakdown || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="category" stroke="var(--color-muted-foreground)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
                <Bar dataKey="count" name="Reports" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <h2 className="font-semibold text-lg">City-wise cleanliness statistics</h2>
          <p className="text-xs text-muted-foreground">Total vs Resolved issues per city</p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.cityStats || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="city" stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
                <Legend />
                <Bar dataKey="total" name="Total" fill="var(--color-earth)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Worker Performance & Recent Issues */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 shadow-card">
          <h2 className="font-semibold text-lg mb-3">Worker performance</h2>
          {(!analytics?.workerPerformance || analytics.workerPerformance.length === 0) ? (
            <p className="text-sm text-muted-foreground">No approved sanitation workers yet.</p>
          ) : (
            <div className="space-y-2.5">
              {analytics.workerPerformance.map((w, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-secondary/40 text-sm">
                  <div>
                    <div className="font-semibold">{w.name}</div>
                    <div className="text-xs text-muted-foreground">{w.city} · {w.completed} completed / {w.assigned} active</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-primary-soft text-primary text-xs font-semibold">
                    {w.points} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 shadow-card">
          <h2 className="font-semibold text-lg mb-3">Recent issues</h2>
          <div className="space-y-2">
            {issues.slice(0, 5).map((i) => (
              <div key={i._id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary/60">
                <span className={`h-2.5 w-2.5 rounded-full ${i.severity === "high" ? "bg-destructive" : i.severity === "medium" ? "bg-warning" : "bg-success"}`} />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">
                    {i.trackingId ? `${i.trackingId} · ` : ""}{i.title || i.issueType}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {i.city || `Lat ${i.location.latitude.toFixed(3)}, Lng ${i.location.longitude.toFixed(3)}`} · {new Date(i.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-muted capitalize">{i.status}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, tone }: { icon: any; label: string; value: string; sub: string; tone: "primary" | "destructive" | "accent" | "success" }) {
  const map = {
    primary: "bg-primary text-primary-foreground",
    destructive: "bg-destructive text-destructive-foreground",
    accent: "bg-accent text-accent-foreground",
    success: "bg-success text-primary-foreground",
  };
  return (
    <Card className="p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] text-muted-foreground uppercase tracking-wider">{label}</div>
          <div className="mt-1 text-2xl font-bold font-display">{value}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>
        </div>
        <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${map[tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
    </Card>
  );
}
