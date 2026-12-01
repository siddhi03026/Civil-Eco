import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { apiRequest, getAssetUrl } from "@/lib/api";
import { getToken } from "@/lib/auth-store";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/worker/history")({
  component: WorkerHistoryPage,
});

interface CompletedTask {
  _id: string;
  trackingId?: string;
  title?: string;
  issueType: string;
  city?: string;
  workerNotes?: string;
  beforeImages?: string[];
  afterImages?: string[];
  resolvedAt?: string;
  updatedAt: string;
}

function WorkerHistoryPage() {
  const [tasks, setTasks] = useState<CompletedTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest<{ tasks: CompletedTask[] }>("/worker/tasks?status=resolved", { token })
      .then((res) => setTasks(res.tasks || []))
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load history"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Completed Work History</h1>
        <p className="text-muted-foreground mt-1">All resolved sanitation tasks and before/after proofs.</p>
      </div>

      {loading && <Card className="p-5 text-sm text-muted-foreground">Loading history...</Card>}
      {!loading && tasks.length === 0 && (
        <Card className="p-6 text-sm text-muted-foreground">No completed tasks yet.</Card>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {tasks.map((t) => (
          <Card key={t._id} className="p-5 shadow-card space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-primary font-semibold">{t.trackingId || t._id.slice(-8)}</div>
                <h2 className="font-semibold text-base mt-0.5">{t.title || t.issueType}</h2>
                <p className="text-xs text-muted-foreground">
                  {t.city || "-"} · Resolved {new Date(t.resolvedAt || t.updatedAt).toLocaleDateString()}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-primary-soft text-primary font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
              </span>
            </div>
            {t.workerNotes && <p className="text-xs text-muted-foreground">Notes: {t.workerNotes}</p>}
            {((t.beforeImages && t.beforeImages.length > 0) || (t.afterImages && t.afterImages.length > 0)) && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                {t.beforeImages?.[0] && (
                  <div>
                    <div className="text-[10px] uppercase text-muted-foreground mb-1">Before</div>
                    <img src={getAssetUrl(t.beforeImages[0])} alt="Before" className="h-28 w-full object-cover rounded-lg border" />
                  </div>
                )}
                {t.afterImages?.[0] && (
                  <div>
                    <div className="text-[10px] uppercase text-muted-foreground mb-1">After</div>
                    <img src={getAssetUrl(t.afterImages[0])} alt="After" className="h-28 w-full object-cover rounded-lg border" />
                  </div>
                )}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
