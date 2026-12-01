import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { registerUser, registerWorker } from "@/lib/auth-store";
import { STATES, COUNTRIES, INDIA_DATA } from "@/lib/mock-data";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { CheckCircle2, HardHat, Upload, User } from "lucide-react";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Create account — EcoSetu" }] }),
  component: RegisterPage,
});

function RegisterPage() {
  const nav = useNavigate();
  const [accountType, setAccountType] = useState<"citizen" | "worker">("citizen");
  const [f, setF] = useState({
    name: "",
    email: "",
    mobile: "",
    address: "",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    area: "Urban" as "Urban" | "Rural",
    govIdType: "Aadhaar Card",
  });
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [idProofFile, setIdProofFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [workerPendingSuccess, setWorkerPendingSuccess] = useState(false);

  const citiesForState = INDIA_DATA[f.state] || [];

  useEffect(() => {
    if (citiesForState.length > 0 && !citiesForState.includes(f.city)) {
      setF((prev) => ({ ...prev, city: citiesForState[0] }));
    }
  }, [f.state]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name || !f.email || !f.mobile || !f.address || !password) {
      toast.error("Name, email, phone number, address, and password are required");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      if (accountType === "worker") {
        if (!idProofFile) {
          toast.error("Please upload your Government ID proof");
          setLoading(false);
          return;
        }
        const fd = new FormData();
        fd.append("name", f.name);
        fd.append("email", f.email);
        fd.append("mobile", f.mobile);
        fd.append("address", f.address);
        fd.append("city", f.city);
        fd.append("state", f.state);
        fd.append("country", f.country);
        fd.append("areaType", f.area === "Rural" ? "rural" : "urban");
        fd.append("govIdType", f.govIdType);
        fd.append("password", password);
        fd.append("confirmPassword", confirmPassword);
        fd.append("govIdProof", idProofFile);

        const res = await registerWorker(fd);
        toast.success(res.message);
        setWorkerPendingSuccess(true);
      } else {
        const user = await registerUser({
          name: f.name,
          email: f.email,
          mobile: f.mobile,
          address: f.address,
          city: f.city,
          state: f.state,
          country: f.country,
          areaType: f.area === "Rural" ? "rural" : "urban",
          password,
          confirmPassword,
        });
        toast.success(`Welcome, ${user.name.split(" ")[0]}!`);
        nav({ to: "/app" });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  if (workerPendingSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 md:p-10 bg-secondary/40">
        <Card className="w-full max-w-lg p-8 shadow-card text-center">
          <div className="h-16 w-16 rounded-full bg-primary-soft flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">Application Submitted</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your Sanitation Worker account for <strong>{f.email}</strong> has been created and is currently{" "}
            <span className="font-semibold text-foreground">pending Admin approval</span>. Once verified, you can sign in to access your Worker Dashboard.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button asChild variant="outline"><Link to="/">Back home</Link></Button>
            <Button asChild><Link to="/login">Go to Sign in</Link></Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-10 bg-secondary/40">
      <Card className="w-full max-w-2xl p-6 md:p-10 shadow-card">
        <Logo />
        <h1 className="mt-6 text-2xl md:text-3xl font-bold">Join the movement</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Create your EcoSetu account as a Citizen or register as a Sanitation Worker.
        </p>

        {/* Role Selector */}
        <div className="mt-5 grid grid-cols-2 gap-3 p-1.5 rounded-2xl bg-secondary">
          <button
            type="button"
            onClick={() => setAccountType("citizen")}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${
              accountType === "citizen" ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <User className="h-4 w-4" /> Citizen
          </button>
          <button
            type="button"
            onClick={() => setAccountType("worker")}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all ${
              accountType === "worker" ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <HardHat className="h-4 w-4" /> Sanitation Worker
          </button>
        </div>

        <form onSubmit={submit} className="mt-6 grid md:grid-cols-2 gap-4">
          <Field label="Full name">
            <input className="auth-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Anika Verma" />
          </Field>
          <Field label="Email">
            <input type="email" className="auth-input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="anika@example.com" />
          </Field>
          <Field label="Phone number">
            <input className="auth-input" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} placeholder="+91 98765 43210" />
          </Field>
          <Field label="Area type">
            <select className="auth-input" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value as "Urban" | "Rural" })}>
              <option>Urban</option><option>Rural</option>
            </select>
          </Field>
          <div className="md:col-span-2">
            <Field label="Full Address">
              <input className="auth-input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="House / Street / Ward / Locality" />
            </Field>
          </div>
          <Field label="State">
            <select className="auth-input" value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}>
              {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="City">
            <select className="auth-input" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })}>
              {citiesForState.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Country">
            <select className="auth-input" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })}>
              {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Password">
            <input type="password" className="auth-input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 6 characters" />
          </Field>
          <Field label="Confirm Password">
            <input type="password" className="auth-input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" />
          </Field>

          {accountType === "worker" && (
            <>
              <Field label="Government ID Type">
                <select className="auth-input" value={f.govIdType} onChange={(e) => setF({ ...f, govIdType: e.target.value })}>
                  <option>Aadhaar Card</option>
                  <option>Voter ID</option>
                  <option>Driving License</option>
                  <option>Municipal Worker ID</option>
                </select>
              </Field>
              <div className="md:col-span-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Government ID Proof (Image or PDF, max 5MB)</span>
                <label className="mt-1.5 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-secondary/40 px-4 py-4 cursor-pointer hover:border-primary/50 transition-colors">
                  <Upload className="h-4 w-4 text-primary" />
                  <span className="text-sm text-muted-foreground">
                    {idProofFile ? idProofFile.name : "Click to upload Government ID proof"}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setIdProofFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Worker accounts remain pending until verified and approved by an EcoSetu Admin.
                </p>
              </div>
            </>
          )}

          <div className="md:col-span-2 flex items-center justify-between gap-3 pt-2">
            <p className="text-xs text-muted-foreground">
              Already have an account? <Link to="/login" className="text-primary font-medium hover:underline">Sign in</Link>
            </p>
            <Button type="submit" disabled={loading}>
              {loading ? "Submitting..." : accountType === "worker" ? "Submit Worker Application" : "Create account"}
            </Button>
          </div>
        </form>
      </Card>
      <style>{`
        .auth-input { width: 100%; border-radius: 0.75rem; border: 1px solid var(--color-border); background: var(--color-background); padding: 0.7rem 0.9rem; font-size: 0.9rem; outline: none; transition: border-color .15s, box-shadow .15s; }
        .auth-input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-primary) 18%, transparent); }
      `}</style>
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
