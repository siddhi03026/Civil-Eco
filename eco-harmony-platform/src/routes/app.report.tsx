import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ISSUE_TYPES } from "@/lib/mock-data";
import { apiRequest, getAssetUrl } from "@/lib/api";
import { getToken, useAuth } from "@/lib/auth-store";
import {
  Mic,
  MapPin,
  Send,
  Upload,
  CheckCircle2,
  Search,
  ClipboardList,
  HardHat,
  Clock,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

export const Route = createFileRoute("/app/report")({
  component: ReportPage,
});

interface CitizenIssue {
  _id: string;
  trackingId?: string;
  title?: string;
  description: string;
  issueType: string;
  severity: "low" | "medium" | "high";
  status: string;
  address?: string;
  city?: string;
  landmark?: string;
  image?: string;
  beforeImages?: string[];
  afterImages?: string[];
  location: { latitude: number; longitude: number };
  assignedWorker?: { name: string; mobile?: string; city?: string };
  statusHistory?: Array<{ status: string; role?: string; note?: string; timestamp: string }>;
  responses?: Array<{ sender: "admin" | "user" | "worker"; text: string; timestamp?: string }>;
  createdAt: string;
}

function ReportPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"report" | "track">("report");

  const [title, setTitle] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [desc, setDesc] = useState("");
  const [type, setType] = useState(ISSUE_TYPES[0]);
  const [address, setAddress] = useState("");
  const [city, setCity] = useState(user?.city || "");
  const [landmark, setLandmark] = useState("");
  const [pin, setPin] = useState({ lat: 22.7196, lng: 75.8577 });
  const [L, setL] = useState<any>(null);
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [submitted, setSubmitted] = useState(false);
  const [submittedIssue, setSubmittedIssue] = useState<CitizenIssue | null>(null);
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState("");

  // Tracking state
  const [myIssues, setMyIssues] = useState<CitizenIssue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<CitizenIssue | null>(null);
  const [trackQuery, setTrackQuery] = useState("");
  const [trackReply, setTrackReply] = useState("");
  const [loadingList, setLoadingList] = useState(false);

  useEffect(() => {
    if (user?.city && !city) setCity(user.city);
  }, [user?.city]);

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

  const fetchMyIssues = async () => {
    const token = getToken();
    if (!token) return;
    try {
      setLoadingList(true);
      const res = await apiRequest<{ issues: CitizenIssue[] }>("/issues/user", { token });
      const list = res.issues || [];
      setMyIssues(list);
      if (!selectedIssue && list.length > 0) setSelectedIssue(list[0]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load your issues");
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (tab === "track") {
      fetchMyIssues();
    }
  }, [tab]);

  const onUpload = (f: File | null) => {
    if (!f) return;
    setImageFile(f);
    setImage(URL.createObjectURL(f));
  };

  const startVoice = () => {
    const SR = (typeof window !== "undefined" && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) || null;
    if (!SR) {
      toast.error("Voice not supported in this browser.");
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.onresult = (e: any) => setDesc((d) => (d ? d + " " : "") + e.results[0][0].transcript);
    rec.start();
  };

  const detect = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const coords = { lat: p.coords.latitude, lng: p.coords.longitude };
        setPin(coords);
        if (!address) setAddress(`Lat ${coords.lat.toFixed(4)}, Lng ${coords.lng.toFixed(4)}`);
        toast.success("Location detected!");
      },
      () => toast.error("Unable to fetch GPS location. Please pin on the map.")
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !desc.trim() || !city.trim()) {
      toast.error("Please enter issue title, description, and city");
      return;
    }
    const token = getToken();
    if (!token) {
      toast.error("Please sign in first");
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", desc.trim());
      formData.append("issueType", type);
      formData.append("severity", severity);
      formData.append("address", address.trim());
      formData.append("city", city.trim());
      formData.append("landmark", landmark.trim());
      formData.append("latitude", String(pin.lat));
      formData.append("longitude", String(pin.lng));
      if (imageFile) formData.append("image", imageFile);

      const data = await apiRequest<{ issue: CitizenIssue }>("/issues", {
        method: "POST",
        token,
        body: formData,
      });

      setSubmittedIssue(data.issue);
      setSubmitted(true);
      toast.success(`Report submitted! Tracking ID: ${data.issue.trackingId || data.issue._id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit issue");
    } finally {
      setLoading(false);
    }
  };

  const handleTrackSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackQuery.trim()) return;
    const token = getToken();
    if (!token) return;
    try {
      const res = await apiRequest<{ issue: CitizenIssue }>(
        `/issues/track/${encodeURIComponent(trackQuery.trim())}`,
        { token }
      );
      setSelectedIssue(res.issue);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Tracking ID not found");
    }
  };

  const sendMessageOnIssue = async (issueId: string, text: string, isSubmittedView: boolean) => {
    const token = getToken();
    if (!token || !text.trim()) return;
    try {
      const data = await apiRequest<{ responses: CitizenIssue["responses"] }>(
        `/issues/${issueId}/respond`,
        {
          method: "POST",
          token,
          body: { text: text.trim(), voice: false },
        }
      );
      if (isSubmittedView && submittedIssue) {
        setSubmittedIssue({ ...submittedIssue, responses: data.responses });
        setReply("");
      } else if (selectedIssue) {
        const updated = { ...selectedIssue, responses: data.responses };
        setSelectedIssue(updated);
        setMyIssues((prev) => prev.map((x) => (x._id === issueId ? updated : x)));
        setTrackReply("");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send message");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Report & Track Issues</h1>
          <p className="text-muted-foreground mt-1">
            Submit environmental complaints with map coordinates and track resolution live.
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-secondary p-1 self-start">
          <button
            type="button"
            onClick={() => setTab("report")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === "report" ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground"
            }`}
          >
            Report Issue
          </button>
          <button
            type="button"
            onClick={() => setTab("track")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              tab === "track" ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground"
            }`}
          >
            <ClipboardList className="h-4 w-4" /> Track My Reports
          </button>
        </div>
      </div>

      {tab === "report" && submitted && submittedIssue && (
        <div className="space-y-6">
          <Card className="p-8 shadow-card text-center">
            <div className="h-16 w-16 rounded-full bg-success/15 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="h-8 w-8 text-success" />
            </div>
            <h2 className="text-2xl font-bold">Report submitted!</h2>
            <p className="mt-2 text-muted-foreground">
              Tracking ID:{" "}
              <code className="bg-primary-soft text-primary font-semibold px-2.5 py-1 rounded">
                {submittedIssue.trackingId || submittedIssue._id}
              </code>{" "}
              — Saved to database and visible to administrators.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setSubmitted(false);
                  setSubmittedIssue(null);
                  setTitle("");
                  setDesc("");
                  setImage(null);
                  setImageFile(null);
                  setAddress("");
                  setLandmark("");
                  setReply("");
                }}
              >
                Report another
              </Button>
              <Button
                onClick={() => {
                  setTab("track");
                  setSelectedIssue(submittedIssue);
                }}
              >
                Track this report
              </Button>
            </div>
          </Card>

          <Card className="p-6 shadow-card">
            <h3 className="font-semibold text-lg mb-4">Conversation with admin</h3>
            <div className="space-y-3 max-h-72 overflow-y-auto mb-4">
              {(submittedIssue.responses || []).length === 0 && (
                <p className="text-sm text-muted-foreground">Send a message if you want to add details for the admin.</p>
              )}
              {(submittedIssue.responses || []).map((r, i) => (
                <div key={i} className={`flex ${r.sender === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                      r.sender === "user" ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-secondary rounded-bl-sm"
                    }`}
                  >
                    {r.text}
                  </div>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessageOnIssue(submittedIssue._id, reply, true);
              }}
              className="flex gap-2"
            >
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Add a note for the admin…"
                className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <Button type="submit"><Send className="h-4 w-4" /></Button>
            </form>
          </Card>
        </div>
      )}

      {tab === "report" && !submitted && (
        <Card className="p-6 md:p-8 shadow-card">
          <form onSubmit={submit} className="space-y-6">
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Photo (Optional)</label>
              <div className="mt-2 relative aspect-video max-h-64 rounded-2xl border-2 border-dashed border-border bg-secondary/40 overflow-hidden">
                {image ? (
                  <img src={image} alt="upload" className="w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                    <Upload className="h-8 w-8 mb-2" />
                    <p className="text-sm">Click to upload an image (JPG, PNG, WEBP, max 5MB)</p>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={(e) => onUpload(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer" />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Issue Title *</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Overflowing bin near school gate"
                  className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Issue Category *</label>
                <select value={type} onChange={(e) => setType(e.target.value)} className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring">
                  {ISSUE_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Detailed Description *</label>
              <div className="mt-2 relative">
                <textarea
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  rows={4}
                  placeholder="Describe the environmental issue, duration, and impact..."
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-3 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
                />
                <button type="button" onClick={startVoice} className="absolute bottom-3 right-3 p-2 rounded-lg bg-secondary hover:bg-muted" aria-label="Voice typing">
                  <Mic className="h-4 w-4 text-primary" />
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Severity</label>
                <select value={severity} onChange={(e) => setSeverity(e.target.value as "low" | "medium" | "high")} className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">City *</label>
                <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Landmark</label>
                <input value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Near park / school" className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Location / Street</label>
                <div className="mt-2 flex gap-2">
                  <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address or detect GPS" className="flex-1 min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
                  <Button type="button" variant="outline" onClick={detect} title="Detect GPS location"><MapPin className="h-4 w-4" /></Button>
                </div>
              </div>
            </div>

            <MapPicker
              pin={pin}
              L={L}
              onChange={(coords) => {
                setPin(coords);
                if (!address) setAddress(`Lat ${coords.lat.toFixed(4)}, Lng ${coords.lng.toFixed(4)}`);
              }}
            />

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-muted-foreground">
                Coordinates: {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
              </span>
              <Button type="submit" size="lg" className="shadow-glow" disabled={loading}>
                <Send className="h-4 w-4 mr-2" /> {loading ? "Submitting..." : "Submit report"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === "track" && (
        <div className="space-y-6">
          <Card className="p-4 shadow-card">
            <form onSubmit={handleTrackSearch} className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="Enter Tracking ID (e.g., ECO-2026-XXXXXX)..."
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-border bg-background text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <Button type="submit">Track ID</Button>
              <Button type="button" variant="outline" onClick={fetchMyIssues}>Refresh</Button>
            </form>
          </Card>

          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="p-2 shadow-card lg:col-span-1 max-h-[65vh] overflow-y-auto">
              {loadingList && <div className="p-4 text-sm text-muted-foreground">Loading your reports...</div>}
              {!loadingList && myIssues.length === 0 && (
                <div className="p-4 text-sm text-muted-foreground">You haven't submitted any reports yet.</div>
              )}
              {myIssues.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setSelectedIssue(item)}
                  className={`w-full text-left p-3 rounded-xl mb-1 transition-colors ${
                    selectedIssue?._id === item._id ? "bg-primary-soft" : "hover:bg-secondary"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-primary font-semibold">
                      {item.trackingId || item._id.slice(-8)}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-background border border-border capitalize">
                      {item.status}
                    </span>
                  </div>
                  <div className="font-medium text-sm mt-1 truncate">{item.title || item.issueType}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {item.city || "Pinned"} · {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </Card>

            <Card className="p-6 shadow-card lg:col-span-2">
              {!selectedIssue ? (
                <div className="text-sm text-muted-foreground">Select a report or search by Tracking ID.</div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono text-primary font-semibold">
                        {selectedIssue.trackingId || selectedIssue._id}
                      </div>
                      <h2 className="text-xl font-bold mt-0.5">{selectedIssue.title || selectedIssue.issueType}</h2>
                      <p className="text-xs text-muted-foreground mt-1">
                        Category: {selectedIssue.issueType} · {selectedIssue.city} {selectedIssue.landmark ? `(${selectedIssue.landmark})` : ""}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-primary-soft text-primary capitalize">
                      {selectedIssue.status}
                    </span>
                  </div>

                  <p className="text-sm">{selectedIssue.description}</p>

                  {selectedIssue.image && (
                    <img
                      src={getAssetUrl(selectedIssue.image)}
                      alt="Reported issue"
                      className="rounded-xl max-h-56 object-cover border border-border"
                    />
                  )}

                  {selectedIssue.assignedWorker && (
                    <div className="p-3.5 rounded-xl bg-secondary/50 flex items-center gap-3">
                      <HardHat className="h-5 w-5 text-primary" />
                      <div className="text-xs">
                        <div className="font-semibold">Assigned Worker: {selectedIssue.assignedWorker.name}</div>
                        {selectedIssue.assignedWorker.mobile && (
                          <div className="text-muted-foreground">Contact: {selectedIssue.assignedWorker.mobile}</div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Before/After cleanup proof if worker uploaded */}
                  {((selectedIssue.beforeImages && selectedIssue.beforeImages.length > 0) ||
                    (selectedIssue.afterImages && selectedIssue.afterImages.length > 0)) && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {selectedIssue.beforeImages && selectedIssue.beforeImages.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">Before Cleanup</div>
                          <img src={getAssetUrl(selectedIssue.beforeImages[0])} alt="Before" className="rounded-xl h-36 w-full object-cover border" />
                        </div>
                      )}
                      {selectedIssue.afterImages && selectedIssue.afterImages.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">After Cleanup</div>
                          <img src={getAssetUrl(selectedIssue.afterImages[0])} alt="After" className="rounded-xl h-36 w-full object-cover border" />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Status History Timeline */}
                  <div className="border-t border-border pt-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" /> Status History
                    </div>
                    <div className="space-y-2.5">
                      {(selectedIssue.statusHistory || []).map((h, i) => (
                        <div key={i} className="flex items-start gap-3 text-xs">
                          <span className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0" />
                          <div className="flex-1">
                            <span className="font-semibold capitalize">{h.status}</span>
                            {h.note && <span className="text-muted-foreground"> — {h.note}</span>}
                            <div className="text-[10px] text-muted-foreground">
                              {new Date(h.timestamp).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Conversation */}
                  <div className="border-t border-border pt-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Updates & Messages</div>
                    <div className="space-y-2 max-h-44 overflow-y-auto mb-3">
                      {(selectedIssue.responses || []).map((r, i) => (
                        <div key={i} className={`flex ${r.sender === "user" ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${r.sender === "user" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                            <span className="font-semibold capitalize mr-1">[{r.sender}]</span>
                            {r.text}
                          </div>
                        </div>
                      ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendMessageOnIssue(selectedIssue._id, trackReply, false);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={trackReply}
                        onChange={(e) => setTrackReply(e.target.value)}
                        placeholder="Send a message..."
                        className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none"
                      />
                      <Button type="submit" size="sm"><Send className="h-4 w-4" /></Button>
                    </form>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function MapPicker({
  pin,
  L,
  onChange,
}: {
  pin: { lat: number; lng: number };
  L: any;
  onChange: (coords: { lat: number; lng: number }) => void;
}) {
  const getPinIcon = () => {
    if (!L) return undefined;
    return L.divIcon({
      className: "custom-div-icon",
      html: `<div style="background-color: #ef4444; width: 16px; height: 16px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 6px rgba(0,0,0,0.35);"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
  };

  if (!L) {
    return (
      <div>
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pin exact location on map</label>
        <div className="mt-2 h-[320px] rounded-2xl bg-secondary/40 border border-border flex items-center justify-center text-sm text-muted-foreground">
          Loading map...
        </div>
      </div>
    );
  }

  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pin exact location on map (click anywhere)</label>
      <div className="mt-2 h-[320px] rounded-2xl overflow-hidden border border-border">
        <MapContainer center={[pin.lat, pin.lng]} zoom={12} scrollWheelZoom={true} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onChange={onChange} />
          <Marker position={[pin.lat, pin.lng]} icon={getPinIcon()} />
        </MapContainer>
      </div>
    </div>
  );
}

function MapClickHandler({ onChange }: { onChange: (coords: { lat: number; lng: number }) => void }) {
  useMapEvents({
    click(e) {
      onChange({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}
