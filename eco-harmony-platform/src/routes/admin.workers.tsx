import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest, getAssetUrl } from "@/lib/api";
import { getToken } from "@/lib/auth-store";
import { Check, ExternalLink, FileCheck2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/workers")({
  component: AdminWorkersPage,
});

interface WorkerApplication {
  _id: string;
  govIdType: string;
  govIdProof: string;
  approvalStatus: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  assignedTasks?: string[];
  completedTasks?: string[];
  points: number;
  createdAt: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    mobile: string;
    address?: string;
    city: string;
    state: string;
  };
}

function AdminWorkersPage() {
  const [workers, setWorkers] = useState<WorkerApplication[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [loading, setLoading] = useState(true);

  const loadWorkers = async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const q = filter !== "all" ? `?approvalStatus=${filter}` : "";
      const res = await apiRequest<{ workers: WorkerApplication[] }>(`/admin/workers${q}`, { token });
      setWorkers(res.workers || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load workers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkers();
  }, [filter]);

  const review = async (id: string, status: "approved" | "rejected") => {
    const token = getToken();
    if (!token) return;
    let rejectionReason = "";
    if (status === "rejected") {
      rejectionReason = window.prompt("Optional reason for rejection:") || "";
    }

    try {
      await apiRequest(`/admin/workers/${id}/review`, {
        method: "PUT",
        token,
        body: { status, rejectionReason },
      });
      toast.success(`Worker ${status}`);
      loadWorkers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update worker status");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Sanitation Workers</h1>
          <p className="text-muted-foreground mt-1">Verify Government ID proofs, approve applications, and monitor worker metrics.</p>
        </div>
        <div className="inline-flex rounded-xl bg-card border border-border p-1">
          {(["all", "pending", "approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${
                filter === s ? "bg-foreground text-background" : "text-muted-foreground"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading && <Card className="p-6 text-sm text-muted-foreground">Loading worker applications...</Card>}
      {!loading && workers.length === 0 && (
        <Card className="p-6 text-sm text-muted-foreground">No worker records match this filter.</Card>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {workers.map((w) => (
          <Card key={w._id} className="p-5 shadow-card space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-lg">{w.userId?.name || "Worker"}</h2>
                <div className="text-xs text-muted-foreground">{w.userId?.email} · {w.userId?.mobile}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {w.userId?.address ? `${w.userId.address}, ` : ""}{w.userId?.city}, {w.userId?.state}
                </div>
              </div>
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-semibold capitalize ${
                  w.approvalStatus === "approved"
                    ? "bg-primary-soft text-primary"
                    : w.approvalStatus === "rejected"
                    ? "bg-destructive/15 text-destructive"
                    : "bg-warning/20 text-earth-foreground"
                }`}
              >
                {w.approvalStatus}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-secondary/50 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-primary" />
                <span>ID Type: <strong>{w.govIdType}</strong></span>
              </div>
              {w.govIdProof && (
                <a
                  href={getAssetUrl(w.govIdProof)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                >
                  View ID Proof <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {w.approvalStatus === "approved" && (
              <div className="grid grid-cols-3 gap-2 text-center text-xs bg-secondary/30 rounded-xl p-2.5">
                <div><div className="font-bold">{w.assignedTasks?.length || 0}</div><div className="text-muted-foreground">Active</div></div>
                <div><div className="font-bold">{w.completedTasks?.length || 0}</div><div className="text-muted-foreground">Completed</div></div>
                <div><div className="font-bold text-primary">{w.points || 0}</div><div className="text-muted-foreground">Points</div></div>
              </div>
            )}

            {w.approvalStatus === "pending" && (
              <div className="flex gap-2 pt-1">
                <Button size="sm" className="flex-1" onClick={() => review(w._id, "approved")}>
                  <Check className="h-4 w-4 mr-1" /> Approve
                </Button>
                <Button size="sm" variant="destructive" className="flex-1" onClick={() => review(w._id, "rejected")}>
                  <X className="h-4 w-4 mr-1" /> Reject
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
