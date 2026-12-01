import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth-store";
import { Megaphone, Plus, Trash2, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/content")({
  component: AdminContent,
});

interface AnnouncementItem {
  _id: string;
  title: string;
  description: string;
  category: string;
  isPublished: boolean;
  publishedAt: string;
}

interface ChallengeItem {
  _id: string;
  title: string;
  description: string;
  category?: string;
  points: number;
  requiresProof?: boolean;
}

function AdminContent() {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [challenges, setChallenges] = useState<ChallengeItem[]>([]);

  const [annForm, setAnnForm] = useState({ title: "", description: "", category: "General" });
  const [chalForm, setChalForm] = useState({ title: "", description: "", category: "Daily", points: 25, requiresProof: false });

  const loadAll = async () => {
    const token = getToken();
    if (!token) return;
    try {
      const [annRes, chalRes] = await Promise.all([
        apiRequest<{ announcements: AnnouncementItem[] }>("/admin/announcements", { token }),
        apiRequest<{ challenges: ChallengeItem[] }>("/challenges", { token }),
      ]);
      setAnnouncements(annRes.announcements || []);
      setChallenges(chalRes.challenges || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load content");
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const createAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token || !annForm.title.trim() || !annForm.description.trim()) {
      toast.error("Title and description required");
      return;
    }
    try {
      await apiRequest("/admin/announcements", {
        method: "POST",
        token,
        body: { ...annForm, isPublished: true },
      });
      setAnnForm({ title: "", description: "", category: "General" });
      toast.success("Announcement published & citizens notified");
      loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to publish announcement");
    }
  };

  const deleteAnnouncement = async (id: string) => {
    const token = getToken();
    if (!token) return;
    try {
      await apiRequest(`/admin/announcements/${id}`, { method: "DELETE", token });
      setAnnouncements((prev) => prev.filter((a) => a._id !== id));
      toast.success("Announcement deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  const createChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token || !chalForm.title.trim() || !chalForm.description.trim()) {
      toast.error("Title and description required");
      return;
    }
    try {
      await apiRequest("/admin/challenges", {
        method: "POST",
        token,
        body: chalForm,
      });
      setChalForm({ title: "", description: "", category: "Daily", points: 25, requiresProof: false });
      toast.success("Eco challenge created");
      loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create challenge");
    }
  };

  const deleteChallenge = async (id: string) => {
    const token = getToken();
    if (!token) return;
    try {
      await apiRequest(`/admin/challenges/${id}`, { method: "DELETE", token });
      setChallenges((prev) => prev.filter((c) => c._id !== id));
      toast.success("Challenge deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Content & Announcements</h1>
        <p className="text-muted-foreground mt-1">Manage platform announcements and eco-challenges stored in MongoDB.</p>
      </div>

      {/* Announcements */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 shadow-card lg:col-span-1">
          <h2 className="font-semibold text-lg mb-3 flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-primary" /> New Announcement
          </h2>
          <form onSubmit={createAnnouncement} className="space-y-3">
            <input
              value={annForm.title}
              onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
              placeholder="Announcement title"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <select
              value={annForm.category}
              onChange={(e) => setAnnForm({ ...annForm, category: e.target.value })}
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="General">General</option>
              <option value="Drive">Cleanliness Drive</option>
              <option value="Alert">Alert</option>
              <option value="Achievement">Achievement</option>
            </select>
            <textarea
              rows={3}
              value={annForm.description}
              onChange={(e) => setAnnForm({ ...annForm, description: e.target.value })}
              placeholder="Details for citizens & workers..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <Button type="submit" className="w-full"><Plus className="h-4 w-4 mr-1" /> Publish Announcement</Button>
          </form>
        </Card>

        <Card className="p-6 shadow-card lg:col-span-2">
          <h2 className="font-semibold text-lg mb-3">Published Announcements</h2>
          <div className="space-y-3">
            {announcements.length === 0 && <p className="text-sm text-muted-foreground">No announcements yet.</p>}
            {announcements.map((a) => (
              <div key={a._id} className="p-4 rounded-xl bg-secondary/40 flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-primary-soft text-primary font-semibold">{a.category}</span>
                  <div className="font-semibold text-sm mt-1">{a.title}</div>
                  <p className="text-xs text-muted-foreground mt-1">{a.description}</p>
                </div>
                <button type="button" onClick={() => deleteAnnouncement(a._id)} className="p-2 rounded-lg text-destructive hover:bg-destructive/10">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Challenges */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 shadow-card lg:col-span-1">
          <h2 className="font-semibold text-lg mb-3 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" /> Add Eco Challenge
          </h2>
          <form onSubmit={createChallenge} className="space-y-3">
            <input
              value={chalForm.title}
              onChange={(e) => setChalForm({ ...chalForm, title: e.target.value })}
              placeholder="Challenge title"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={chalForm.category}
                onChange={(e) => setChalForm({ ...chalForm, category: e.target.value })}
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Habit">Habit</option>
                <option value="Home">Home</option>
                <option value="Community">Community</option>
              </select>
              <input
                type="number"
                min={1}
                value={chalForm.points}
                onChange={(e) => setChalForm({ ...chalForm, points: Number(e.target.value) })}
                placeholder="Points"
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={3}
              value={chalForm.description}
              onChange={(e) => setChalForm({ ...chalForm, description: e.target.value })}
              placeholder="Challenge description..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={chalForm.requiresProof}
                onChange={(e) => setChalForm({ ...chalForm, requiresProof: e.target.checked })}
              />
              Require completion proof
            </label>
            <Button type="submit" className="w-full"><Plus className="h-4 w-4 mr-1" /> Create Challenge</Button>
          </form>
        </Card>

        <Card className="p-6 shadow-card lg:col-span-2">
          <h2 className="font-semibold text-lg mb-3">Active Eco Challenges</h2>
          <div className="divide-y divide-border">
            {challenges.map((c) => (
              <div key={c._id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-muted-foreground">{c.category || "Daily"}</div>
                  <div className="font-medium text-sm">{c.title}</div>
                  <div className="text-xs text-muted-foreground">{c.description}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-primary-soft text-primary font-semibold">+{c.points}</span>
                  <button type="button" onClick={() => deleteChallenge(c._id)} className="p-2 rounded-lg text-destructive hover:bg-destructive/10">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
