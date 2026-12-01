import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest, getAssetUrl } from "@/lib/api";
import { getToken, useAuth } from "@/lib/auth-store";
import { Award, Check, Flame, History, Medal, Trophy, Upload, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/challenges")({
  component: ChallengesPage,
});

interface ChallengeItem {
  _id: string;
  title: string;
  description: string;
  category?: string;
  points: number;
  startDate?: string;
  endDate?: string;
  requiresProof?: boolean;
  completed?: boolean;
}

interface LeaderboardRow {
  rank: number;
  userId: string;
  name: string;
  city: string;
  totalPoints: number;
  streak: number;
  completedCount: number;
  badges?: Array<{ name: string }>;
}

interface HistoryRow {
  _id: string;
  proofText?: string;
  proofImage?: string;
  pointsAwarded: number;
  createdAt: string;
  challengeId?: { title: string; category?: string };
}

function ChallengesPage() {
  const { user, setUser, token: authToken } = useAuth();
  const [tab, setTab] = useState<"challenges" | "leaderboard" | "history">("challenges");
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState<ChallengeItem[]>([]);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [points, setPoints] = useState(0);
  const [streak, setStreak] = useState(0);
  const [badges, setBadges] = useState<Array<{ name: string }>>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);

  // Proof modal state
  const [proofTarget, setProofTarget] = useState<ChallengeItem | null>(null);
  const [proofText, setProofText] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const doneCount = useMemo(() => done.size, [done]);

  const loadAll = async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const [cRes, dRes, lRes, hRes] = await Promise.all([
        apiRequest<{ challenges: ChallengeItem[] }>("/challenges", { token }),
        apiRequest<{
          dashboard: {
            badges?: Array<{ name: string }>;
            userProgress?: {
              completedChallenges?: Array<{ _id: string }>;
              totalPoints?: number;
              streak?: number;
            };
          };
        }>("/dashboard", { token }),
        apiRequest<{ leaderboard: LeaderboardRow[] }>("/challenges/leaderboard", { token }),
        apiRequest<{ history: HistoryRow[] }>("/challenges/history", { token }),
      ]);

      setList(cRes.challenges || []);
      const completed = dRes.dashboard?.userProgress?.completedChallenges || [];
      setDone(new Set(completed.map((c) => c._id)));
      setPoints(dRes.dashboard?.userProgress?.totalPoints || 0);
      setStreak(dRes.dashboard?.userProgress?.streak || 0);
      setBadges(dRes.dashboard?.badges || user?.badges || []);
      setLeaderboard(lRes.leaderboard || []);
      setHistory(hRes.history || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load challenges");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const submitCompletion = async (challenge: ChallengeItem, withProofText = "", withProofFile: File | null = null) => {
    const token = getToken();
    if (!token) {
      toast.error("Please sign in first");
      return;
    }

    try {
      setSubmitting(true);
      const fd = new FormData();
      fd.append("challengeId", challenge._id);
      if (withProofText.trim()) fd.append("proofText", withProofText.trim());
      if (withProofFile) fd.append("proofImage", withProofFile);

      const res = await apiRequest<{
        message: string;
        alreadyCompleted?: boolean;
        earnedPoints?: number;
        badges?: Array<{ name: string }>;
        progress: { completedChallenges: string[]; totalPoints: number; streak: number };
      }>("/challenges/complete", {
        method: "POST",
        token,
        body: fd,
      });

      setDone(new Set((res.progress.completedChallenges || []).map(String)));
      setPoints(res.progress.totalPoints || 0);
      setStreak(res.progress.streak || 0);
      if (res.badges) {
        setBadges(res.badges);
        if (user) setUser({ ...user, badges: res.badges }, authToken);
      }
      setProofTarget(null);
      setProofText("");
      setProofFile(null);

      if (res.alreadyCompleted) {
        toast.info(res.message);
      } else {
        toast.success(`Nice work! +${res.earnedPoints} eco-points`);
        loadAll();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to complete challenge");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteClick = (c: ChallengeItem) => {
    if (c.requiresProof) {
      setProofTarget(c);
    } else {
      submitCompletion(c);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-4 gap-4">
        <Card className="p-5 bg-gradient-leaf text-primary-foreground border-0 shadow-soft">
          <Flame className="h-6 w-6 mb-2" />
          <div className="text-3xl font-bold font-display">{streak} days</div>
          <div className="text-sm opacity-90">Current streak</div>
        </Card>
        <Card className="p-5 shadow-card">
          <Trophy className="h-6 w-6 mb-2 text-accent" />
          <div className="text-3xl font-bold font-display">{points}</div>
          <div className="text-sm text-muted-foreground">Eco-points earned</div>
        </Card>
        <Card className="p-5 shadow-card">
          <Check className="h-6 w-6 mb-2 text-success" />
          <div className="text-3xl font-bold font-display">{doneCount}/{list.length}</div>
          <div className="text-sm text-muted-foreground">Challenges complete</div>
        </Card>
        <Card className="p-5 shadow-card">
          <Award className="h-6 w-6 mb-2 text-primary" />
          <div className="text-3xl font-bold font-display">{badges.length}</div>
          <div className="text-sm text-muted-foreground">Badges unlocked</div>
        </Card>
      </div>

      {/* Achievement Badges Strip */}
      {badges.length > 0 && (
        <Card className="p-4 shadow-card flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-2">
            Your Badges:
          </span>
          {badges.map((b) => (
            <span key={b.name} className="px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-semibold">
              🏅 {b.name}
            </span>
          ))}
        </Card>
      )}

      {/* Tabs */}
      <div className="inline-flex rounded-xl bg-secondary p-1">
        <button
          type="button"
          onClick={() => setTab("challenges")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === "challenges" ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground"
          }`}
        >
          Challenges
        </button>
        <button
          type="button"
          onClick={() => setTab("leaderboard")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
            tab === "leaderboard" ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground"
          }`}
        >
          <Medal className="h-4 w-4" /> Leaderboard
        </button>
        <button
          type="button"
          onClick={() => setTab("history")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
            tab === "history" ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground"
          }`}
        >
          <History className="h-4 w-4" /> History
        </button>
      </div>

      {tab === "challenges" && (
        <div>
          <h2 className="font-semibold text-xl mb-4">Daily & Weekly Eco Challenges</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {loading && <Card className="p-5">Loading challenges...</Card>}
            {!loading && list.map((c) => {
              const isDone = done.has(c._id);
              return (
                <Card key={c._id} className={`p-5 shadow-card transition-all ${isDone ? "bg-primary-soft border-primary/30" : ""}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                          {c.category || "Daily"}
                        </span>
                        {c.requiresProof && !isDone && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/25 text-earth-foreground font-medium">
                            Proof required
                          </span>
                        )}
                      </div>
                      <h3 className={`mt-2 font-semibold ${isDone ? "line-through opacity-70" : ""}`}>{c.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1">{c.description}</p>
                      <div className="text-xs font-medium text-primary mt-2">+{c.points} eco-points</div>
                    </div>
                    <Button size="sm" variant={isDone ? "secondary" : "default"} disabled={isDone} onClick={() => handleCompleteClick(c)}>
                      {isDone ? <><Check className="h-4 w-4 mr-1" /> Done</> : c.requiresProof ? "Submit Proof" : "Mark done"}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {tab === "leaderboard" && (
        <Card className="shadow-card overflow-hidden">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold text-lg">Community Eco Leaderboard</h2>
            <p className="text-xs text-muted-foreground">Top citizens earning eco-points across cities & villages</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 text-xs uppercase text-muted-foreground text-left">
                <tr>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Citizen</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4">Streak</th>
                  <th className="py-3 px-4 text-right">Points</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.length === 0 && (
                  <tr><td className="py-4 px-4 text-muted-foreground" colSpan={5}>No leaderboard entries yet.</td></tr>
                )}
                {leaderboard.map((row) => (
                  <tr key={row.userId} className="border-t border-border/60">
                    <td className="py-3 px-4 font-bold">#{row.rank}</td>
                    <td className="py-3 px-4 font-medium">{row.name}</td>
                    <td className="py-3 px-4 text-muted-foreground">{row.city}</td>
                    <td className="py-3 px-4">{row.streak}d</td>
                    <td className="py-3 px-4 text-right font-bold text-primary">{row.totalPoints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "history" && (
        <Card className="p-6 shadow-card">
          <h2 className="font-semibold text-lg mb-4">Your Completion History</h2>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">You haven't completed any challenges yet.</p>
          ) : (
            <div className="space-y-3">
              {history.map((h) => (
                <div key={h._id} className="p-4 rounded-xl border border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-sm">{h.challengeId?.title || "Eco Challenge"}</div>
                    {h.proofText && <p className="text-xs text-muted-foreground mt-1">Proof: {h.proofText}</p>}
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {new Date(h.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {h.proofImage && (
                      <img src={getAssetUrl(h.proofImage)} alt="Proof" className="h-12 w-12 rounded-lg object-cover border" />
                    )}
                    <span className="px-2.5 py-1 rounded-full bg-primary-soft text-primary text-xs font-semibold">
                      +{h.pointsAwarded} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Proof Modal */}
      {proofTarget && (
        <div className="fixed inset-0 z-50 bg-foreground/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 shadow-glow">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-lg">Submit Completion Proof</h3>
              <button type="button" onClick={() => setProofTarget(null)} className="p-1 rounded hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Challenge: <strong>{proofTarget.title}</strong> (+{proofTarget.points} points)
            </p>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase">What did you do?</label>
                <textarea
                  rows={3}
                  value={proofText}
                  onChange={(e) => setProofText(e.target.value)}
                  placeholder="Describe your eco-action (e.g., planted a neem sapling in ward 4 park)..."
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase">Photo Proof (Optional if note provided)</label>
                <label className="mt-1.5 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-secondary/40 px-4 py-4 cursor-pointer">
                  <Upload className="h-4 w-4 text-primary" />
                  <span className="text-xs text-muted-foreground">
                    {proofFile ? proofFile.name : "Upload photo"}
                  </span>
                  <input type="file" accept="image/*" onChange={(e) => setProofFile(e.target.files?.[0] || null)} className="hidden" />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setProofTarget(null)}>Cancel</Button>
                <Button disabled={submitting} onClick={() => submitCompletion(proofTarget, proofText, proofFile)}>
                  {submitting ? "Submitting..." : "Complete & Claim Points"}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
