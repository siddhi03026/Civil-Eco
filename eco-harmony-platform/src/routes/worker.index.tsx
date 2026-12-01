import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import { getToken, useAuth } from "@/lib/auth-store";
import { Award, CheckCircle2, ClipboardList, Clock, HardHat, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/worker/")({
  component: WorkerDashboard,
});

interface WorkerDashData {
  totalAssigned: number;
  assignedCount: number;
  inProgressCount: number;
  completedCount: number;
  pendingAcceptanceCount: number;
  points: number;
  badges: Array<{ name: string }>;
  recentTasks: Array<{
    _id: string;
    trackingId?: string;
    title?: string;
    issueType: string;
    city?: string;
    severity: string;
    status: string;
    workerAccepted?: boolean;
    createdAt: string;
  }>;
}

function WorkerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<WorkerDashData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest<{ dashboard: WorkerDashData }>("/worker/dashboard", { token })
      .then((res) => setData(res.dashboard))
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load worker dashboard"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const acceptTask = async (id: string) => {
    const token = getToken();
    if (!token) return;
    try {
      await apiRequest(`/worker/tasks/${id}/accept`, { method: "PUT", token });
      toast.success("Task accepted! Status updated to in-progress.");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to accept task");
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-leaf text-primary-foreground p-6 md:p-8 shadow-soft relative overflow-hidden">
        <div className="absolute -right-8 -bottom-8 opacity-15">
          <HardHat className="h-44 w-44" />
        </div>
        <div className="relative">
          <span className="text-xs uppercase tracking-widest opacity-80">Sanitation Worker Dashboard</span>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold">Welcome, {user?.name?.split(" ")[0] || "Worker"}</h1>
          <p className="mt-2 text-sm md:text-base text-primary-foreground/90 max-w-xl">
            Manage your assigned cleanup tasks, upload before-and-after proof, and earn recognition for keeping communities clean.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild size="sm" variant="secondary">
              <Link to="/worker/tasks">View Assigned Tasks</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to="/worker/map">Open Task Map</Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Pending Tasks" value={String(data?.assignedCount || 0)} sub={`${data?.pendingAcceptanceCount || 0} need acceptance`} icon={ClipboardList} />
        <StatCard label="In Progress" value={String(data?.inProgressCount || 0)} sub="Active cleanups" icon={Clock} />
        <StatCard label="Completed" value={String(data?.completedCount || 0)} sub="Resolved issues" icon={CheckCircle2} />
        <StatCard label="Worker Points" value={String(data?.points || 0)} sub={`${data?.badges?.length || 0} badges earned`} icon={Sparkles} />
      </div>

      {data?.badges && data.badges.length > 0 && (
        <Card className="p-5 shadow-card flex flex-wrap items-center gap-2">
          <Award className="h-4 w-4 text-primary mr-1" />
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-2">Achievements:</span>
          {data.badges.map((b) => (
            <span key={b.name} className="px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-semibold">
              🏅 {b.name}
            </span>
          ))}
        </Card>
      )}

      <Card className="p-6 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-lg">Recent Assigned Tasks</h2>
            <p className="text-xs text-muted-foreground">Tasks assigned to you by administrators</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/worker/tasks">Manage All</Link>
          </Button>
        </div>
        {loading && <p className="text-sm text-muted-foreground">Loading tasks...</p>}
        {!loading && (!data?.recentTasks || data.recentTasks.length === 0) && (
          <p className="text-sm text-muted-foreground py-4">No tasks assigned to you yet.</p>
        )}
        <div className="space-y-3">
          {(data?.recentTasks || []).map((t) => (
            <div key={t._id} className="p-4 rounded-xl bg-secondary/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-primary font-semibold">{t.trackingId || t._id.slice(-8)}</span>
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-background border capitalize">{t.severity}</span>
                </div>
                <div className="font-semibold text-sm mt-1">{t.title || t.issueType}</div>
                <div className="text-xs text-muted-foreground">{t.city || "Assigned location"} · Status: <span className="capitalize font-medium">{t.status}</span></div>
              </div>
              <div className="flex items-center gap-2">
                {t.status === "assigned" && !t.workerAccepted && (
                  <Button size="sm" onClick={() => acceptTask(t._id)}>Accept Task</Button>
                )}
                <Button asChild size="sm" variant="outline">
                  <Link to="/worker/tasks">Details</Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function StatCard({ label, value, sub, icon: Icon }: { label: string; value: string; sub: string; icon: any }) {
  return (
    <Card className="p-5 shadow-card">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
          <div className="mt-1 text-2xl font-bold font-display">{value}</div>
          <div className="text-xs text-success mt-0.5">{sub}</div>
        </div>
        <div className="h-10 w-10 rounded-xl bg-gradient-leaf flex items-center justify-center text-primary-foreground">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}
