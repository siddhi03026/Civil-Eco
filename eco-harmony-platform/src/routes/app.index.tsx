import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getToken, useAuth } from "@/lib/auth-store";
import { apiRequest } from "@/lib/api";
import {
  Camera,
  Trophy,
  Leaf,
  TrendingUp,
  Sparkles,
  Megaphone,
  Clock,
  CheckCircle2,
  Award,
  ArrowRight,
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
} from "recharts";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/")({
  component: DashboardPage,
});

interface DashboardResponse {
  dashboard: {
    totalIssues: number;
    issueStatus: {
      resolved: number;
      inProgress: number;
      pending: number;
      approved?: number;
      assigned?: number;
      rejected?: number;
    };
    userProgress?: {
      totalPoints?: number;
      streak?: number;
      completedChallenges?: Array<{ _id: string; title: string; points: number }>;
    };
    badges?: Array<{ name: string; icon?: string }>;
    recentIssues?: Array<{
      _id: string;
      trackingId?: string;
      title?: string;
      issueType: string;
      city?: string;
      status: string;
      severity: string;
      createdAt: string;
      assignedWorker?: { name: string; mobile?: string };
    }>;
    announcements?: Array<{
      _id: string;
      title: string;
      description: string;
      category: string;
      publishedAt: string;
    }>;
    weeklyActivity?: Array<{ d: string; points: number; reports: number }>;
    activityHistory?: Array<{
      id: string;
      kind: string;
      title: string;
      subtitle: string;
      date: string;
    }>;
  };
}

function DashboardPage() {
  const { user } = useAuth();
  const name = user?.name?.split(" ")[0] || "Friend";

  const [streak, setStreak] = useState(0);
  const [points, setPoints] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [totalIssues, setTotalIssues] = useState(0);
  const [resolved, setResolved] = useState(0);
  const [inProgress, setInProgress] = useState(0);
  const [pending, setPending] = useState(0);
  const [weekly, setWeekly] = useState<Array<{ d: string; points: number; reports: number }>>([]);
  const [recentIssues, setRecentIssues] = useState<NonNullable<DashboardResponse["dashboard"]["recentIssues"]>>([]);
  const [announcements, setAnnouncements] = useState<NonNullable<DashboardResponse["dashboard"]["announcements"]>>([]);
  const [activityHistory, setActivityHistory] = useState<NonNullable<DashboardResponse["dashboard"]["activityHistory"]>>([]);
  const [badges, setBadges] = useState<Array<{ name: string; icon?: string }>>([]);

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    apiRequest<DashboardResponse>("/dashboard", { token })
      .then((res) => {
        const d = res.dashboard;
        setTotalIssues(d.totalIssues || 0);
        setResolved(d.issueStatus?.resolved || 0);
        setInProgress(d.issueStatus?.inProgress || 0);
        setPending(d.issueStatus?.pending || 0);
        setPoints(d.userProgress?.totalPoints || 0);
        setStreak(d.userProgress?.streak || 0);
        setCompletedCount(d.userProgress?.completedChallenges?.length || 0);
        setWeekly(d.weeklyActivity || []);
        setRecentIssues(d.recentIssues || []);
        setAnnouncements(d.announcements || []);
        setActivityHistory(d.activityHistory || []);
        setBadges(d.badges || []);
      })
      .catch((err) =>
        toast.error(err instanceof Error ? err.message : "Failed to load dashboard")
      );
  }, []);

  const PIE = useMemo(
    () => [
      { name: "Resolved", value: resolved, fill: "var(--color-primary)" },
      { name: "In progress", value: inProgress, fill: "var(--color-accent)" },
      { name: "Pending", value: pending, fill: "var(--color-earth)" },
    ],
    [resolved, inProgress, pending]
  );

  const monthlyGoal = 500;
  const progressValue = Math.min(100, Math.round((points / monthlyGoal) * 100));

  return (
    <div className="space-y-6">
      {/* HERO SECTION */}
      <div className="rounded-3xl bg-gradient-leaf text-primary-foreground p-6 md:p-8 shadow-soft relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 opacity-15">
          <Leaf className="h-56 w-56" />
        </div>

        <div className="relative">
          <div className="flex-1">
            <span className="text-xs uppercase tracking-widest opacity-80">
              Citizen Eco-Dashboard
            </span>
            <h1 className="mt-1 text-2xl md:text-3xl font-bold">
              Hello, {name} 🌿
            </h1>
            <p className="mt-2 text-primary-foreground/90 max-w-lg text-sm md:text-base">
              You're on a {streak}-day streak with {completedCount} completed eco-challenges. One small action today keeps your community greener.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Button asChild size="sm" variant="secondary">
                <Link to="/app/report">
                  <Camera className="h-4 w-4 mr-1.5" />
                  Report Issue
                </Link>
              </Button>
              <Button asChild size="sm" variant="secondary">
                <Link to="/app/challenges">
                  <Trophy className="h-4 w-4 mr-1.5" />
                  Eco Challenges
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* STATS */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Issues reported"
          value={totalIssues.toString()}
          sub={`${resolved} resolved`}
          tone="leaf"
          icon={Camera}
        />
        <StatCard
          label="Resolved"
          value={resolved.toString()}
          sub="Completed cleanups"
          tone="leaf"
          icon={CheckCircle2}
        />
        <StatCard
          label="In progress"
          value={inProgress.toString()}
          sub={`${pending} pending`}
          tone="warm"
          icon={Clock}
        />
        <StatCard
          label="Eco-points"
          value={points.toString()}
          sub={`${streak}-day streak`}
          tone="warm"
          icon={Sparkles}
        />
        <StatCard
          label="Challenges"
          value={completedCount.toString()}
          sub={`${badges.length} badges earned`}
          tone="leaf"
          icon={Trophy}
        />
      </div>

      {/* CHART SECTION */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-2 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-lg">Last 7 days activity</h2>
              <p className="text-xs text-muted-foreground">
                Real eco-points earned from challenges & reports
              </p>
            </div>
            <div className="text-xs text-success flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              Live DB
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="d" stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--color-border)",
                    background: "var(--color-card)",
                  }}
                />
                <Bar dataKey="points" fill="var(--color-primary)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <h2 className="font-semibold text-lg">Issues breakdown</h2>
          <p className="text-xs text-muted-foreground">Across your reports</p>

          <div className="h-48 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={PIE} dataKey="value" innerRadius={50} outerRadius={75} paddingAngle={3}>
                  {PIE.map((e, i) => (
                    <Cell key={i} fill={e.fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--color-border)",
                    background: "var(--color-card)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 mt-2">
            {PIE.map((p) => (
              <div key={p.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.fill }} />
                  {p.name}
                </div>
                <span className="font-semibold">{p.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* RECENT ISSUES & ANNOUNCEMENTS */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-lg">Recent reported issues</h2>
              <p className="text-xs text-muted-foreground">Live status & worker assignment</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/app/report">View all <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
            </Button>
          </div>
          <div className="space-y-2.5">
            {recentIssues.length === 0 && (
              <p className="text-sm text-muted-foreground py-4">
                No issues reported yet. Spot a sanitation problem? Report it with a photo and map pin!
              </p>
            )}
            {recentIssues.map((item) => (
              <div key={item._id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-secondary/40">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {item.trackingId && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-background border border-border">
                        {item.trackingId}
                      </span>
                    )}
                    <span className="font-medium text-sm truncate">{item.title || item.issueType}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {item.city || "Location pinned"}
                    {item.assignedWorker ? ` · Worker: ${item.assignedWorker.name}` : ""}
                  </div>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-primary-soft text-primary font-medium capitalize shrink-0">
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <Megaphone className="h-5 w-5 text-primary" />
            <div>
              <h2 className="font-semibold text-lg">Platform announcements</h2>
              <p className="text-xs text-muted-foreground">Community drives & sanitation updates</p>
            </div>
          </div>
          <div className="space-y-3">
            {announcements.length === 0 && (
              <p className="text-sm text-muted-foreground py-4">No announcements right now.</p>
            )}
            {announcements.map((a) => (
              <div key={a._id} className="p-3.5 rounded-xl border border-border/70 bg-secondary/20">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary-soft text-primary font-semibold">
                    {a.category}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(a.publishedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="font-semibold text-sm mt-1.5">{a.title}</div>
                <p className="text-xs text-muted-foreground mt-1">{a.description}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ACTIVITY HISTORY & MONTHLY GOAL */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 shadow-card">
          <h2 className="font-semibold text-lg mb-3">Personal activity history</h2>
          <div className="space-y-2.5">
            {activityHistory.length === 0 && (
              <p className="text-sm text-muted-foreground py-2">Start by completing a challenge or reporting an issue.</p>
            )}
            {activityHistory.map((act) => (
              <div key={act.id} className="flex items-center justify-between gap-3 py-2 border-b border-border/50 last:border-0">
                <div>
                  <div className="text-sm font-medium">{act.title}</div>
                  <div className="text-xs text-muted-foreground capitalize">{act.subtitle}</div>
                </div>
                <div className="text-[11px] text-muted-foreground shrink-0">
                  {new Date(act.date).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-semibold text-lg">Monthly eco-goal</h2>
                <p className="text-xs text-muted-foreground">Earn 500 eco-points by end of month</p>
              </div>
              <span className="text-sm font-semibold text-primary">{points} / 500</span>
            </div>
            <Progress value={progressValue} className="h-3" />
          </div>

          <div className="mt-6 pt-4 border-t border-border/60">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
              <Award className="h-4 w-4 text-primary" /> Your Earned Badges
            </div>
            {badges.length === 0 ? (
              <p className="text-xs text-muted-foreground">Complete challenges to unlock badges!</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {badges.map((b) => (
                  <span key={b.name} className="text-xs px-3 py-1 rounded-full bg-primary-soft text-primary font-medium">
                    🏅 {b.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub: string;
  tone: "leaf" | "warm";
  icon: any;
}) {
  return (
    <Card className="p-5 shadow-card">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
          <div className="mt-1 text-2xl font-bold font-display">{value}</div>
          <div className="text-xs text-success mt-0.5">{sub}</div>
        </div>
        <div
          className={`h-10 w-10 rounded-xl flex items-center justify-center ${
            tone === "leaf" ? "bg-gradient-leaf" : "bg-gradient-warm"
          }`}
        >
          <Icon className="h-5 w-5 text-primary-foreground" />
        </div>
      </div>
    </Card>
  );
}
