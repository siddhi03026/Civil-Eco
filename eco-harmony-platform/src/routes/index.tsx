import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { IMG } from "@/lib/images";
import { apiRequest } from "@/lib/api";
import { STORIES } from "@/lib/mock-data";
import founderImg from "@/assets/image.png.jpeg";
import {
  Camera, Trophy, BarChart3, Bot, Leaf, ArrowRight, Send, Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EcoSetu — Clean Environment, Healthy Future" },
      {
        name: "description",
        content:
          "Sanitation awareness and management for cities and villages. Report issues, take daily challenges, and build a cleaner future together.",
      },
      { property: "og:title", content: "EcoSetu — Clean Environment, Healthy Future" },
      { property: "og:description", content: "A nature-first sanitation platform connecting urban and rural communities." },
      { property: "og:image", content: IMG.hero },
    ],
  }),
  component: HomePage,
});

const FEATURES = [
  { icon: Camera, title: "Smart Issue Detection", desc: "Snap, describe and pin a sanitation issue in seconds.", tone: "leaf" },
  { icon: Trophy, title: "Daily Challenges", desc: "Tiny eco-actions that build lasting habits and earn points.", tone: "warm" },
  { icon: BarChart3, title: "Personal Dashboard", desc: "Track your impact, streaks and contributions over time.", tone: "leaf" },
  { icon: Bot, title: "AI Assistance", desc: "Hindi or English help, with voice — for everyone, everywhere.", tone: "warm" },
];

function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 overflow-hidden">
        <Hero />
        <div className="relative isolate">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <img
              src={IMG["mountain-lake"]}
              alt="Mountain lake landscape"
              className="h-full w-full object-cover saturate-125"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(250,255,247,0.56)_0%,rgba(248,255,245,0.4)_45%,rgba(246,255,243,0.5)_100%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,rgba(255,255,255,0.2)_0%,rgba(255,255,255,0)_42%)]" />
          </div>
          <Stories />
          <Features />
          <Contact />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Hero() {
  const [stats, setStats] = useState({
    resolvedIssues: 12400,
    communities: 86,
    totalPoints: 2100000,
    activeIssues: 438,
  });

  useEffect(() => {
    apiRequest<{ stats: { resolvedIssues: number; communities: number; totalPoints: number; activeIssues: number } }>("/public/stats")
      .then((res) => {
        if (res?.stats) setStats(res.stats);
      })
      .catch(() => {
        // Keep graceful fallback numbers on public page if API is unavailable.
      });
  }, []);

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <img src={IMG.hero} alt="Blended view of a green city and lush mountains" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-primary/55 via-primary/20 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/35" />
      </div>
      <div className="absolute inset-0 pointer-events-none">
        <div className="hero-orb hero-orb--one animate-float-slow" />
        <div className="hero-orb hero-orb--two animate-drift-right" />
      </div>
      <div className="relative z-10 mx-auto max-w-7xl px-4 md:px-8 pt-12 md:pt-20 lg:pt-24 pb-16 md:pb-28 lg:pb-32">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.15fr_1fr] gap-6 md:gap-8 lg:gap-10 items-center">
          {/* Left: copy */}
          <div className="max-w-2xl animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/85 backdrop-blur border border-border/60 shadow-card text-xs font-medium text-foreground animate-slide-in-left">
              <Leaf className="h-3.5 w-3.5 text-primary animate-sway" />
              Sanitation · Awareness · Action
            </div>
            <h1 className="mt-4 md:mt-6 text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.05] text-white drop-shadow-[0_2px_12px_rgba(0,40,15,0.45)]">
              Clean Environment,<br />
              <span className="text-white">Healthy Future</span>
            </h1>
            <p className="mt-4 md:mt-5 text-sm md:text-base lg:text-lg text-white/95 max-w-xl drop-shadow-[0_1px_6px_rgba(0,30,10,0.5)] animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              Together we can build cleaner cities and greener villages. Report issues,
              take daily challenges, and inspire your community.
            </p>
            <div className="mt-6 md:mt-8 flex flex-col sm:flex-row flex-wrap gap-3 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              <Button asChild size="lg" className="w-full sm:w-auto bg-white text-primary hover:bg-white/90 shadow-glow transition-transform hover:scale-105">
                <Link to="/register">
                  Get Started <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" className="w-full sm:w-auto bg-primary/30 backdrop-blur border-white/40 text-white hover:bg-primary/50 hover:text-white transition-transform hover:scale-105">
                <Link to="/app/report">Report Issue</Link>
              </Button>
            </div>
            <div className="mt-8 md:mt-10 flex flex-col sm:flex-row flex-wrap gap-4 md:gap-6 text-sm text-white/90 animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
              <Stat n={`${stats.resolvedIssues.toLocaleString()}+`} l="Issues resolved" />
              <Stat n={`${stats.communities}`} l="Cities & villages" />
              <Stat n={`${(stats.totalPoints / 1000000).toFixed(1)}M`} l="Eco-points earned" />
            </div>
          </div>

          {/* Right: co-founder profile - Responsive on all screens */}
          <div className="animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <div className="flex flex-col items-center justify-center py-8 md:py-12 lg:pt-12">
              {/* Profile Image */}
              <div className="relative mb-4 md:mb-6">
                <div className="w-36 h-36 sm:w-44 sm:h-44 md:w-48 md:h-48 lg:w-52 lg:h-52 rounded-full bg-gradient-to-br from-emerald-300 via-lime-200 to-green-300 p-1 shadow-lg hover:shadow-xl transition-shadow animate-flip-slow">
                  <div className="w-full h-full rounded-full overflow-hidden bg-emerald-500/20">
                    <img
                      src={founderImg}
                      alt="Co-Founder"
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
              
              {/* Label */}
              <p className="text-xs uppercase tracking-widest text-white/80 font-semibold mb-2">CO-FOUNDER</p>
              
              {/* Name */}
              <h3 className="text-xl sm:text-2xl md:text-2xl lg:text-3xl font-bold text-white drop-shadow-lg text-center">Palak Bhadoriya</h3>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-2xl font-bold font-display">{n}</span>
      <span className="text-xs uppercase tracking-wider opacity-90">{l}</span>
    </div>
  );
}

function Stories() {
  return (
    <section id="stories" className="py-12 md:py-20">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8 md:mb-12">
          <div className="flex-1">
            <span className="text-xs uppercase tracking-widest text-primary font-semibold">Stories</span>
            <h2 className="mt-2 text-2xl sm:text-3xl md:text-4xl font-bold leading-tight">Real change, told simply.</h2>
          </div>
          <Sparkles className="h-6 w-6 text-accent flex-shrink-0 hidden sm:block" />
        </div>
      </div>
      <div className="overflow-x-auto scrollbar-hide pb-6">
        <div className="flex gap-4 md:gap-5 px-4 md:px-8 mx-auto max-w-7xl snap-x snap-mandatory">
          {STORIES.map((s) => (
            <article
              key={s.id}
              className="snap-start shrink-0 w-[280px] md:w-[340px] rounded-2xl bg-card border border-border/60 shadow-card overflow-hidden hover:shadow-soft transition-shadow"
            >
              <div className="aspect-[4/3] overflow-hidden bg-muted">
                <img src={IMG[s.img as keyof typeof IMG]} alt={s.title} loading="lazy" className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
              </div>
              <div className="p-4 md:p-5">
                <span className={`inline-block text-[10px] uppercase tracking-wider px-2 py-1 rounded-full mb-2 ${
                  s.tag === "Urban" ? "bg-sky/30 text-foreground" :
                  s.tag === "Rural" ? "bg-primary-soft text-primary" : "bg-accent/30 text-earth-foreground"
                }`}>{s.tag}</span>
                <h3 className="font-semibold text-base md:text-lg leading-snug">{s.title}</h3>
                <p className="text-sm text-muted-foreground mt-2">{s.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features" className="py-12 md:py-20">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs uppercase tracking-widest text-primary font-semibold">What we offer</span>
          <h2 className="mt-2 text-2xl sm:text-3xl md:text-4xl font-bold">Tools for everyone, everywhere</h2>
          <p className="mt-3 text-sm md:text-base text-muted-foreground">Designed for both city dwellers and village communities — clean, simple and friendly.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="p-5 md:p-6 hover:shadow-soft transition-shadow group border-border/60">
                <div className={`h-12 w-12 rounded-xl flex items-center justify-center mb-4 ${
                  f.tone === "leaf" ? "bg-gradient-leaf" : "bg-gradient-warm"
                } shadow-soft group-hover:scale-110 transition-transform`}>
                  <Icon className="h-6 w-6 text-primary-foreground" />
                </div>
                <h3 className="font-semibold text-base md:text-lg">{f.title}</h3>
                <p className="text-sm text-muted-foreground mt-2">{f.desc}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  return (
    <section id="contact" className="py-20">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="text-center mb-16">
          <span className="text-xs uppercase tracking-widest text-primary font-semibold">Get in touch</span>
          <h2 className="mt-2 text-3xl md:text-4xl font-bold">Get in touch</h2>
          <p className="mt-3 text-muted-foreground">Questions, ideas, or want to volunteer? We'd love to hear from you.</p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
          {/* Left: Contact Information */}
          <div className="space-y-8">
            <Card className="p-6 md:p-8 shadow-card">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <Leaf className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-xl font-bold">Contact Information</h3>
              </div>
              
              <div className="space-y-6">
                <ContactInfoItem 
                  icon={<Leaf className="h-5 w-5" />}
                  label="Name"
                  value="Palak Bhadoriya"
                />
                <ContactInfoItem 
                  icon={<BarChart3 className="h-5 w-5" />}
                  label="Department"
                  value="Civil Engineering Department"
                />
                <ContactInfoItem 
                  icon={<Trophy className="h-5 w-5" />}
                  label="Institution"
                  value="Acropolis Institute of Technology and Research, Indore, Madhya Pradesh"
                />
                <ContactInfoItem 
                  icon={<Send className="h-5 w-5" />}
                  label="Email"
                  value="bhadoriyapalakaloriya@gmail.com"
                  isEmail={true}
                />
              </div>
            </Card>
          </div>

          {/* Right: Contact Form */}
          <div>
            <Card className="p-6 md:p-8 shadow-card">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!form.name || !form.email || !form.message) {
                    toast.error("Please fill in all fields");
                    return;
                  }
                  toast.success("Thanks! We'll get back to you soon 🌱");
                  setForm({ name: "", email: "", message: "" });
                }}
                className="space-y-5"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Name">
                    <input 
                      value={form.name} 
                      onChange={(e) => setForm({ ...form, name: e.target.value })} 
                      className="input" 
                      placeholder="Your name" 
                    />
                  </Field>
                  <Field label="Email">
                    <input 
                      type="email" 
                      value={form.email} 
                      onChange={(e) => setForm({ ...form, email: e.target.value })} 
                      className="input" 
                      placeholder="you@example.com" 
                    />
                  </Field>
                </div>
                <Field label="Message">
                  <textarea 
                    value={form.message} 
                    onChange={(e) => setForm({ ...form, message: e.target.value })} 
                    rows={4} 
                    className="input resize-none" 
                    placeholder="Tell us how we can help..." 
                  />
                </Field>
                <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-white font-semibold">
                  <Send className="mr-2 h-4 w-4" />
                  Send Message
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </div>
      <style>{`
        .input { 
          width: 100%; 
          border-radius: 0.75rem; 
          border: 1px solid var(--color-border); 
          background: var(--color-background); 
          padding: 0.7rem 0.9rem; 
          font-size: 0.9rem; 
          outline: none; 
          transition: border-color .15s, box-shadow .15s; 
        }
        .input:focus { 
          border-color: var(--color-primary); 
          box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-primary) 18%, transparent); 
        }
      `}</style>
    </section>
  );
}

function ContactInfoItem({ 
  icon, 
  label, 
  value, 
  isEmail 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: string;
  isEmail?: boolean;
}) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">{label}</p>
      <div className="flex items-start gap-3">
        <div className="text-primary mt-1 flex-shrink-0">{icon}</div>
        {isEmail ? (
          <a 
            href={`mailto:${value}`} 
            className="text-green-600 hover:underline font-medium"
          >
            {value}
          </a>
        ) : (
          <p className="font-medium leading-relaxed">{value}</p>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
