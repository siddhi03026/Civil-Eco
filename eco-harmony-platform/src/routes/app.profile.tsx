import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import { getToken, useAuth } from "@/lib/auth-store";
import { Award, Edit3, Mail, MapPin, Phone, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/profile")({
  component: ProfilePage,
});

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-warning/20 text-earth-foreground",
  approved: "bg-sky/30 text-foreground",
  assigned: "bg-accent/25 text-earth-foreground",
  "in-progress": "bg-sky/40 text-foreground",
  resolved: "bg-primary-soft text-primary",
  rejected: "bg-destructive/15 text-destructive",
};

function ProfilePage() {
  const { user, token: authToken, setUser } = useAuth();
  const u = user || {
    id: "",
    name: "Citizen",
    email: "",
    area: "Urban" as const,
    mobile: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    role: "user" as const,
  };
  const [myIssues, setMyIssues] = useState<
    Array<{
      _id: string;
      trackingId?: string;
      title?: string;
      issueType: string;
      status: string;
      city?: string;
      createdAt: string;
      location: { latitude: number; longitude: number };
    }>
  >([]);
  const [points, setPoints] = useState(0);
  const [badges, setBadges] = useState<Array<{ name: string }>>([]);

  // Edit profile modal
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: u.name || "",
    mobile: u.mobile || "",
    address: u.address || "",
    city: u.city || "",
    state: u.state || "",
  });

  useEffect(() => {
    setForm({
      name: u.name || "",
      mobile: u.mobile || "",
      address: u.address || "",
      city: u.city || "",
      state: u.state || "",
    });
  }, [user]);

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    Promise.all([
      apiRequest<{ issues: typeof myIssues }>("/issues/user", { token }),
      apiRequest<{ dashboard: { userProgress?: { totalPoints?: number }; badges?: Array<{ name: string }> } }>("/dashboard", { token }),
    ])
      .then(([issuesRes, dashRes]) => {
        setMyIssues(issuesRes.issues || []);
        setPoints(dashRes.dashboard?.userProgress?.totalPoints || 0);
        setBadges(dashRes.dashboard?.badges || user?.badges || []);
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load profile data"));
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    try {
      setSaving(true);
      const res = await apiRequest<{ user: typeof u }>("/user/update", {
        method: "PUT",
        token,
        body: form,
      });
      setUser(res.user, authToken);
      setEditing(false);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 md:p-8 shadow-card">
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          <div className="h-24 w-24 rounded-2xl bg-gradient-leaf flex items-center justify-center text-primary-foreground text-3xl font-bold font-display shadow-soft">
            {u.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl md:text-3xl font-bold">{u.name}</h1>
            <div className="mt-1 text-sm text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> {u.email}</span>
              {u.mobile && <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> {u.mobile}</span>}
              <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {u.address ? `${u.address}, ` : ""}{u.city}, {u.state}</span>
            </div>
            <span className="mt-3 inline-block px-2.5 py-1 rounded-full text-xs bg-primary-soft text-primary font-medium">
              {u.area} Citizen
            </span>
          </div>
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Edit3 className="h-4 w-4 mr-2" /> Edit profile
          </Button>
        </div>
      </Card>

      <div className="grid md:grid-cols-3 gap-4">
        <Card className="p-5 shadow-card"><div className="text-xs text-muted-foreground uppercase tracking-wider">Country</div><div className="mt-1 font-semibold">{u.country || "India"}</div></Card>
        <Card className="p-5 shadow-card"><div className="text-xs text-muted-foreground uppercase tracking-wider">Eco-points</div><div className="mt-1 font-semibold">{points}</div></Card>
        <Card className="p-5 shadow-card">
          <div className="text-xs text-muted-foreground uppercase tracking-wider">Member since</div>
          <div className="mt-1 font-semibold">
            {u.createdAt ? new Date(u.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "EcoSetu Member"}
          </div>
        </Card>
      </div>

      {badges.length > 0 && (
        <Card className="p-5 shadow-card">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
            <Award className="h-4 w-4 text-primary" /> Achievement Badges
          </div>
          <div className="flex flex-wrap gap-2">
            {badges.map((b) => (
              <span key={b.name} className="px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-semibold">
                🏅 {b.name}
              </span>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-6 shadow-card">
        <h2 className="font-semibold text-lg mb-4">Your reported issues</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-muted-foreground uppercase tracking-wider text-left border-b border-border">
                <th className="py-2.5 pr-4">Tracking ID</th>
                <th className="py-2.5 pr-4">Issue</th>
                <th className="py-2.5 pr-4 hidden md:table-cell">Location</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">When</th>
              </tr>
            </thead>
            <tbody>
              {myIssues.length === 0 && (
                <tr><td className="py-4 text-muted-foreground" colSpan={5}>No issues submitted yet.</td></tr>
              )}
              {myIssues.map((i) => (
                <tr key={i._id} className="border-b border-border/60 last:border-0">
                  <td className="py-3 pr-4 font-mono text-xs text-primary font-semibold">
                    {i.trackingId || i._id.slice(-8)}
                  </td>
                  <td className="py-3 pr-4 font-medium">{i.title || i.issueType}</td>
                  <td className="py-3 pr-4 text-muted-foreground hidden md:table-cell">
                    {i.city || `Lat ${i.location.latitude.toFixed(3)}, Lng ${i.location.longitude.toFixed(3)}`}
                  </td>
                  <td className="py-3 pr-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs capitalize ${STATUS_STYLES[i.status] || "bg-muted"}`}>{i.status}</span>
                  </td>
                  <td className="py-3 text-muted-foreground">{new Date(i.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {editing && (
        <div className="fixed inset-0 z-50 bg-foreground/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 shadow-glow">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Edit Profile</h3>
              <button type="button" onClick={() => setEditing(false)} className="p-1 rounded hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={saveProfile} className="space-y-3">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm" />
              <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="Phone number" className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm" />
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address" className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm" />
                <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State" className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
