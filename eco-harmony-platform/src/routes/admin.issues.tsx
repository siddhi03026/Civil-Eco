import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ISSUE_TYPES } from "@/lib/mock-data";
import { apiRequest, getAssetUrl } from "@/lib/api";
import { getToken } from "@/lib/auth-store";
import { useEffect, useMemo, useState } from "react";
import { Send, Filter, Search, HardHat, MapPin } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/issues")({
  component: IssueManagement,
});

type Severity = "high" | "medium" | "low";
type Status = "pending" | "approved" | "assigned" | "in-progress" | "resolved" | "rejected";

type IssueItem = {
  _id: string;
  trackingId?: string;
  title?: string;
  description: string;
  issueType: string;
  severity: Severity;
  status: Status;
  address?: string;
  city?: string;
  landmark?: string;
  image?: string;
  beforeImages?: string[];
  afterImages?: string[];
  createdAt: string;
  location: { latitude: number; longitude: number };
  userId?: { name?: string; city?: string; mobile?: string };
  assignedWorker?: { _id: string; name: string; mobile?: string; city?: string };
  responses?: Array<{ sender: "admin" | "user" | "worker"; text: string }>;
};

interface ApprovedWorker {
  userId: { _id: string; name: string; city: string; mobile: string };
}

const SEV_BADGE: Record<Severity, string> = {
  high: "bg-destructive/15 text-destructive",
  medium: "bg-warning/20 text-earth-foreground",
  low: "bg-success/15 text-success",
};

const STATUS_OPTIONS: Status[] = ["pending", "approved", "assigned", "in-progress", "resolved", "rejected"];

function IssueManagement() {
  const [list, setList] = useState<IssueItem[]>([]);
  const [workers, setWorkers] = useState<ApprovedWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const [sev, setSev] = useState<"all" | Severity>("all");
  const [status, setStatus] = useState<"all" | Status>("all");
  const [category, setCategory] = useState<string>("all");
  const [cityFilter, setCityFilter] = useState("");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<IssueItem | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState("");
  const [reply, setReply] = useState("");

  const loadData = async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const [issuesRes, workersRes] = await Promise.all([
        apiRequest<{ issues: IssueItem[] }>("/admin/issues", { token }),
        apiRequest<{ workers: ApprovedWorker[] }>("/admin/workers?approvalStatus=approved", { token }),
      ]);
      const issues = issuesRes.issues || [];
      setList(issues);
      setWorkers((workersRes.workers || []).filter((w) => w.userId));
      if (issues.length > 0) {
        const nextActive = active ? issues.find((x) => x._id === active._id) || issues[0] : issues[0];
        setActive(nextActive);
        setSelectedWorkerId(nextActive.assignedWorker?._id || "");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load issues");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(
    () =>
      list.filter((i) => {
        const matchesSev = sev === "all" || i.severity === sev;
        const matchesStatus = status === "all" || i.status === status;
        const matchesCat = category === "all" || i.issueType === category;
        const matchesCity = !cityFilter.trim() || (i.city || "").toLowerCase().includes(cityFilter.toLowerCase());
        const q = search.trim().toLowerCase();
        const matchesSearch =
          !q ||
          (i.trackingId || "").toLowerCase().includes(q) ||
          (i.title || "").toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          (i.userId?.name || "").toLowerCase().includes(q);
        return matchesSev && matchesStatus && matchesCat && matchesCity && matchesSearch;
      }),
    [list, sev, status, category, cityFilter, search]
  );

  const updateStatus = async (id: string, s: Status) => {
    const token = getToken();
    if (!token) return;
    let rejectionReason = "";
    if (s === "rejected") {
      rejectionReason = window.prompt("Reason for rejecting this report:") || "Invalid report";
    }
    try {
      const res = await apiRequest<{ issue: IssueItem }>(`/issues/${id}/status`, {
        method: "PUT",
        token,
        body: { status: s, rejectionReason },
      });
      setList((l) => l.map((x) => (x._id === id ? res.issue : x)));
      setActive(res.issue);
      toast.success(`Status updated to ${s}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const assignWorker = async () => {
    if (!active || !selectedWorkerId) {
      toast.error("Select an approved worker first");
      return;
    }
    const token = getToken();
    if (!token) return;
    try {
      const res = await apiRequest<{ issue: IssueItem; message: string }>(`/issues/${active._id}/assign`, {
        method: "PUT",
        token,
        body: { workerId: selectedWorkerId },
      });
      setList((l) => l.map((x) => (x._id === active._id ? res.issue : x)));
      setActive(res.issue);
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to assign worker");
    }
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim() || !active) return;
    const token = getToken();
    if (!token) return;

    try {
      const text = reply.trim();
      setReply("");
      const res = await apiRequest<{ responses: IssueItem["responses"] }>(`/issues/${active._id}/respond`, {
        method: "POST",
        token,
        body: { text, voice: false },
      });

      setActive({ ...active, responses: res.responses });
      setList((l) => l.map((x) => (x._id === active._id ? { ...x, responses: res.responses } : x)));
      toast.success("Reply sent");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send reply");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Issue management</h1>
        <p className="text-muted-foreground mt-1">Filter complaints, assign sanitation workers, and manage resolution status.</p>
      </div>

      <Card className="p-4 shadow-card flex flex-wrap items-center gap-3">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <div className="relative flex-1 min-w-[180px]">
          <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tracking ID, title, citizen..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-secondary text-sm outline-none"
          />
        </div>
        <select className="px-3 py-1.5 rounded-lg bg-secondary text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All categories</option>
          {ISSUE_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          placeholder="Filter city..."
          className="px-3 py-1.5 rounded-lg bg-secondary text-sm outline-none w-32"
        />
        <select className="px-3 py-1.5 rounded-lg bg-secondary text-sm" value={sev} onChange={(e) => setSev(e.target.value as any)}>
          <option value="all">All severities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select className="px-3 py-1.5 rounded-lg bg-secondary text-sm" value={status} onChange={(e) => setStatus(e.target.value as any)}>
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className="text-xs text-muted-foreground ml-auto">{filtered.length} of {list.length}</span>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-2 shadow-card lg:col-span-1 max-h-[75vh] overflow-y-auto">
          {loading && <div className="p-3 text-sm text-muted-foreground">Loading issues...</div>}
          {filtered.map((i) => (
            <button
              key={i._id}
              onClick={() => {
                setActive(i);
                setSelectedWorkerId(i.assignedWorker?._id || "");
              }}
              className={`w-full text-left p-3 rounded-xl mb-1 transition-colors ${active?._id === i._id ? "bg-primary-soft" : "hover:bg-secondary"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-primary font-semibold">{i.trackingId || i._id.slice(-8)}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider ${SEV_BADGE[i.severity]}`}>{i.severity}</span>
              </div>
              <div className="font-medium text-sm mt-1 truncate">{i.title || i.issueType}</div>
              <div className="text-xs text-muted-foreground truncate">
                {i.city || i.userId?.city || "Unknown city"} · <span className="capitalize">{i.status}</span>
              </div>
            </button>
          ))}
          {!loading && filtered.length === 0 && <div className="p-3 text-sm text-muted-foreground">No issues found.</div>}
        </Card>

        <Card className="p-6 shadow-card lg:col-span-2">
          {!active ? (
            <div className="text-sm text-muted-foreground">Select an issue to view details.</div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-primary font-semibold">{active.trackingId || active._id}</div>
                  <h2 className="font-semibold text-xl mt-0.5">{active.title || active.issueType}</h2>
                  <div className="text-xs text-muted-foreground mt-1 flex flex-wrap items-center gap-2">
                    <span>Category: {active.issueType}</span>
                    <span>· City: {active.city || active.userId?.city || "-"}</span>
                    <span>· By: {active.userId?.name || "Citizen"}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    {active.address || `Lat ${active.location.latitude.toFixed(4)}, Lng ${active.location.longitude.toFixed(4)}`}
                    {active.landmark ? ` (${active.landmark})` : ""}
                  </div>
                </div>
                <span className={`text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider ${SEV_BADGE[active.severity]}`}>{active.severity}</span>
              </div>

              <p className="text-sm">{active.description}</p>

              {active.image && (
                <img src={getAssetUrl(active.image)} alt="Issue" className="rounded-xl max-h-56 object-cover border" />
              )}

              {/* Assign Worker */}
              <div className="p-4 rounded-xl bg-secondary/40 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <HardHat className="h-3.5 w-3.5 text-primary" /> Assign Sanitation Worker
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedWorkerId}
                    onChange={(e) => setSelectedWorkerId(e.target.value)}
                    className="flex-1 min-w-[200px] rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option value="">-- Select approved worker --</option>
                    {workers.map((w) => (
                      <option key={w.userId._id} value={w.userId._id}>
                        {w.userId.name} ({w.userId.city})
                      </option>
                    ))}
                  </select>
                  <Button size="sm" onClick={assignWorker}>Assign Worker</Button>
                </div>
                {active.assignedWorker && (
                  <p className="text-xs text-primary font-medium">
                    Currently assigned: {active.assignedWorker.name} ({active.assignedWorker.mobile || active.assignedWorker.city})
                  </p>
                )}
              </div>

              {/* Status Actions */}
              <div>
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Update status</div>
                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => updateStatus(active._id, s)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize ${
                        active.status === s ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-muted"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Worker Before/After Photos */}
              {((active.beforeImages && active.beforeImages.length > 0) ||
                (active.afterImages && active.afterImages.length > 0)) && (
                <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-border">
                  {active.beforeImages?.[0] && (
                    <div>
                      <div className="text-xs font-semibold text-muted-foreground mb-1">Worker Before Photo</div>
                      <img src={getAssetUrl(active.beforeImages[0])} alt="Before" className="h-32 w-full object-cover rounded-xl border" />
                    </div>
                  )}
                  {active.afterImages?.[0] && (
                    <div>
                      <div className="text-xs font-semibold text-muted-foreground mb-1">Worker After Photo</div>
                      <img src={getAssetUrl(active.afterImages[0])} alt="After" className="h-32 w-full object-cover rounded-xl border" />
                    </div>
                  )}
                </div>
              )}

              {/* Thread */}
              <div className="border-t border-border pt-5">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Issue thread</div>
                <div className="space-y-2 max-h-48 overflow-y-auto mb-3">
                  {(active.responses || []).map((m, idx) => (
                    <div key={idx} className={`flex ${m.sender === "admin" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${m.sender === "admin" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                        <span className="text-[10px] font-bold uppercase mr-1 opacity-75">[{m.sender}]</span>
                        {m.text}
                      </div>
                    </div>
                  ))}
                  {(!active.responses || active.responses.length === 0) && (
                    <p className="text-sm text-muted-foreground">No messages yet.</p>
                  )}
                </div>
                <form onSubmit={sendReply} className="flex gap-2">
                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Reply to citizen or worker…"
                    className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                  />
                  <Button type="submit"><Send className="h-4 w-4 mr-1" /> Send</Button>
                </form>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
