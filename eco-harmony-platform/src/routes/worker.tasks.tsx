import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest, getAssetUrl } from "@/lib/api";
import { getToken } from "@/lib/auth-store";
import { CheckCircle2, ExternalLink, MapPin, Send, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";

export const Route = createFileRoute("/worker/tasks")({
  component: WorkerTasksPage,
});

interface WorkerTask {
  _id: string;
  trackingId?: string;
  title?: string;
  description: string;
  issueType: string;
  severity: "low" | "medium" | "high";
  status: string;
  workerAccepted?: boolean;
  address?: string;
  city?: string;
  landmark?: string;
  image?: string;
  beforeImages?: string[];
  afterImages?: string[];
  workerNotes?: string;
  location: { latitude: number; longitude: number };
  userId?: { name?: string; mobile?: string };
  responses?: Array<{ sender: string; text: string }>;
  createdAt: string;
}

function WorkerTasksPage() {
  const [tasks, setTasks] = useState<WorkerTask[]>([]);
  const [active, setActive] = useState<WorkerTask | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [L, setL] = useState<any>(null);

  const [nextStatus, setNextStatus] = useState("in-progress");
  const [notes, setNotes] = useState("");
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [updating, setUpdating] = useState(false);
  const [reply, setReply] = useState("");

  useEffect(() => {
    import("leaflet").then((leaflet) => {
      // @ts-ignore
      delete leaflet.Icon.Default.prototype._getIconUrl;
      leaflet.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });
      setL(leaflet);
    });
  }, []);

  const loadTasks = async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const q = statusFilter !== "all" ? `?status=${statusFilter}` : "";
      const res = await apiRequest<{ tasks: WorkerTask[] }>(`/worker/tasks${q}`, { token });
      const list = res.tasks || [];
      setTasks(list);
      if (list.length > 0) {
        const current = active ? list.find((t) => t._id === active._id) || list[0] : list[0];
        setActive(current);
        setNextStatus(current.status === "resolved" ? "resolved" : "in-progress");
        setNotes(current.workerNotes || "");
      } else {
        setActive(null);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [statusFilter]);

  const acceptTask = async (id: string) => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await apiRequest<{ task: WorkerTask }>(`/worker/tasks/${id}/accept`, {
        method: "PUT",
        token,
      });
      setActive(res.task);
      setTasks((prev) => prev.map((t) => (t._id === id ? res.task : t)));
      toast.success("Task accepted!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to accept task");
    }
  };

  const updateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    const token = getToken();
    if (!token) return;
    try {
      setUpdating(true);
      const fd = new FormData();
      fd.append("status", nextStatus);
      fd.append("workerNotes", notes);
      if (beforeFile) fd.append("beforeImages", beforeFile);
      if (afterFile) fd.append("afterImages", afterFile);

      const res = await apiRequest<{ task: WorkerTask }>(`/worker/tasks/${active._id}/status`, {
        method: "PUT",
        token,
        body: fd,
      });

      setActive(res.task);
      setTasks((prev) => prev.map((t) => (t._id === active._id ? res.task : t)));
      setBeforeFile(null);
      setAfterFile(null);
      toast.success(nextStatus === "resolved" ? "Work marked as completed! +25 points" : "Task updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update task");
    } finally {
      setUpdating(false);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !reply.trim()) return;
    const token = getToken();
    if (!token) return;
    try {
      const res = await apiRequest<{ responses: WorkerTask["responses"] }>(`/issues/${active._id}/respond`, {
        method: "POST",
        token,
        body: { text: reply.trim(), voice: false },
      });
      const updated = { ...active, responses: res.responses };
      setActive(updated);
      setTasks((prev) => prev.map((t) => (t._id === active._id ? updated : t)));
      setReply("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send message");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Assigned Tasks</h1>
          <p className="text-muted-foreground mt-1">Only tasks assigned to your account are shown here.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-border bg-card text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="assigned">Assigned</option>
          <option value="in-progress">In Progress</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-2 shadow-card lg:col-span-1 max-h-[75vh] overflow-y-auto">
          {loading && <div className="p-4 text-sm text-muted-foreground">Loading tasks...</div>}
          {!loading && tasks.length === 0 && (
            <div className="p-4 text-sm text-muted-foreground">No tasks match this filter.</div>
          )}
          {tasks.map((t) => (
            <button
              key={t._id}
              type="button"
              onClick={() => {
                setActive(t);
                setNextStatus(t.status === "resolved" ? "resolved" : "in-progress");
                setNotes(t.workerNotes || "");
              }}
              className={`w-full text-left p-3 rounded-xl mb-1 transition-colors ${
                active?._id === t._id ? "bg-primary-soft" : "hover:bg-secondary"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-primary font-semibold">{t.trackingId || t._id.slice(-8)}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-background border capitalize">{t.status}</span>
              </div>
              <div className="font-medium text-sm mt-1 truncate">{t.title || t.issueType}</div>
              <div className="text-xs text-muted-foreground truncate">
                {t.city || "Pinned"} · Severity: {t.severity}
              </div>
            </button>
          ))}
        </Card>

        <Card className="p-6 shadow-card lg:col-span-2">
          {!active ? (
            <div className="text-sm text-muted-foreground">Select a task to view details and update progress.</div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-primary font-semibold">{active.trackingId || active._id}</div>
                  <h2 className="text-xl font-bold mt-0.5">{active.title || active.issueType}</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Category: {active.issueType} · Severity: <span className="uppercase font-semibold">{active.severity}</span>
                  </p>
                </div>
                {active.status === "assigned" && !active.workerAccepted && (
                  <Button onClick={() => acceptTask(active._id)}>
                    <CheckCircle2 className="h-4 w-4 mr-1.5" /> Accept Task
                  </Button>
                )}
              </div>

              <p className="text-sm">{active.description}</p>

              <div className="p-3.5 rounded-xl bg-secondary/40 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <MapPin className="h-3.5 w-3.5 text-primary" /> Location Details
                </div>
                <div>Address: {active.address || "Pinned on map"} {active.landmark ? `(Near ${active.landmark})` : ""}</div>
                <div>City: {active.city || "-"} · Citizen: {active.userId?.name || "Citizen"} ({active.userId?.mobile || "-"})</div>
                <a
                  href={`https://www.google.com/maps?q=${active.location.latitude},${active.location.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary font-medium hover:underline pt-1"
                >
                  Navigate in Google Maps <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {active.image && (
                <div>
                  <div className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">Citizen Reported Photo</div>
                  <img src={getAssetUrl(active.image)} alt="Issue" className="rounded-xl max-h-52 object-cover border" />
                </div>
              )}

              {L && (
                <div className="h-52 rounded-xl overflow-hidden border border-border">
                  <MapContainer
                    key={active._id}
                    center={[active.location.latitude, active.location.longitude]}
                    zoom={14}
                    className="h-full w-full"
                  >
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <Marker position={[active.location.latitude, active.location.longitude]} />
                  </MapContainer>
                </div>
              )}

              {/* Existing Before/After Photos */}
              {((active.beforeImages && active.beforeImages.length > 0) ||
                (active.afterImages && active.afterImages.length > 0)) && (
                <div className="grid sm:grid-cols-2 gap-3">
                  {active.beforeImages?.map((img, i) => (
                    <div key={`b-${i}`}>
                      <div className="text-xs font-semibold text-muted-foreground mb-1">Before Cleanup</div>
                      <img src={getAssetUrl(img)} alt="Before" className="h-32 w-full object-cover rounded-xl border" />
                    </div>
                  ))}
                  {active.afterImages?.map((img, i) => (
                    <div key={`a-${i}`}>
                      <div className="text-xs font-semibold text-muted-foreground mb-1">After Cleanup</div>
                      <img src={getAssetUrl(img)} alt="After" className="h-32 w-full object-cover rounded-xl border" />
                    </div>
                  ))}
                </div>
              )}

              {/* Update Work Form */}
              <form onSubmit={updateTask} className="border-t border-border pt-5 space-y-4">
                <h3 className="font-semibold text-sm">Update Task Progress & Upload Proof</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground uppercase">Task Status</label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    >
                      <option value="in-progress">In Progress</option>
                      <option value="resolved">Completed / Resolved</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground uppercase">Worker Notes</label>
                    <input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Cleanup details..."
                      className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 rounded-xl border border-dashed border-border p-3 cursor-pointer text-xs">
                    <Upload className="h-4 w-4 text-primary" />
                    <span className="truncate">{beforeFile ? beforeFile.name : "Upload Before Photo"}</span>
                    <input type="file" accept="image/*" onChange={(e) => setBeforeFile(e.target.files?.[0] || null)} className="hidden" />
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-dashed border-border p-3 cursor-pointer text-xs">
                    <Upload className="h-4 w-4 text-primary" />
                    <span className="truncate">{afterFile ? afterFile.name : "Upload After Photo"}</span>
                    <input type="file" accept="image/*" onChange={(e) => setAfterFile(e.target.files?.[0] || null)} className="hidden" />
                  </label>
                </div>

                <Button type="submit" disabled={updating}>
                  {updating ? "Updating..." : nextStatus === "resolved" ? "Mark Work as Completed" : "Save Progress Update"}
                </Button>
              </form>

              {/* Thread */}
              <div className="border-t border-border pt-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Citizen / Admin Messages</div>
                <div className="space-y-2 max-h-40 overflow-y-auto mb-3">
                  {(active.responses || []).map((m, i) => (
                    <div key={i} className={`flex ${m.sender === "worker" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${m.sender === "worker" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                        <span className="font-semibold capitalize mr-1">[{m.sender}]</span>
                        {m.text}
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendMessage} className="flex gap-2">
                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Message citizen or admin..."
                    className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  />
                  <Button type="submit" size="sm"><Send className="h-4 w-4" /></Button>
                </form>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
