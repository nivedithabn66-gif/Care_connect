import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldAlert, Mail, Lock, Activity, Stethoscope, Radio } from "lucide-react";
import { useAuth, type Role } from "@/context/auth-context";
import { toast } from "sonner";
import { Toaster } from "sonner";
import { api } from "@/services/api";


export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — MedTrack OPS" }] }),
  component: LoginPage,
});

const roles: { value: Role; label: string; icon: any; desc: string }[] = [
  { value: "staff", label: "Hospital Staff", icon: Stethoscope, desc: "Manage beds & ambulances" },
  { value: "patient", label: "Patient / Admin", icon: ShieldAlert, desc: "Book & request care" },
  { value: "operator", label: "Ambulance Operator", icon: Radio, desc: "Dispatch & routing" },
];

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin");
  const [password, setPassword] = useState("admin");
  const [role, setRole] = useState<Role>("operator");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let res;
      if (role === 'patient') res = await api.auth.loginPatient(email, password);
      else if (role === 'staff') res = await api.auth.loginStaff(email, password);
      else if (role === 'operator') res = await api.auth.loginAmbulance(email, password);
      else res = await api.auth.login(email, password, role);

      const userData = res.user || res;
      // Debug: log login response and token
      try { console.debug("[LOGIN RESPONSE]", res); } catch {}
      if (res && (res.token || res.access_token)) {
        const t = res.token || res.access_token;
        try { localStorage.setItem('med-track-token', t); console.debug('[TOKEN STORED]', t ? 'yes' : 'no'); } catch {}
      }
      
      login({ 
        email, 
        role: (userData.role as Role) || role, 
        user_id: userData.user_id,
        hospital_id: userData.hospital_id,
        name: userData.full_name || userData.name
      });
      toast.success("Signed in", { description: `Welcome back, ${userData.full_name || role}.` });
      navigate({ to: "/" });

    } catch (err: any) {
      toast.error("Sign in failed", { description: err.message || "Invalid credentials or server error." });
    } finally {

      setLoading(false);
    }
  };


  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <Toaster position="top-right" richColors />
      {/* Left: brand panel */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 bg-sidebar text-sidebar-foreground overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-[0.06]" />
        <div className="relative flex items-center gap-3">
          <div className="size-10 rounded-xl bg-sidebar-primary text-sidebar-primary-foreground grid place-items-center">
            <ShieldAlert className="size-5" />
          </div>
          <div>
            <div className="font-display font-bold text-lg">MedTrack OPS</div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-sidebar-foreground/60">Emergency Grid</div>
          </div>
        </div>

        <div className="relative max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-sidebar-accent text-xs">
            <span className="size-1.5 rounded-full bg-success animate-pulse" /> 6 facilities online · 92 ambulances tracked
          </div>
          <h1 className="mt-6 text-4xl font-display font-bold leading-tight">
            Real-time control room for hospital capacity & dispatch.
          </h1>
          <p className="mt-4 text-sidebar-foreground/70">
            Coordinate beds, ambulances, and emergency requests across your network — in seconds, not phone calls.
          </p>

          <div className="mt-10 grid grid-cols-3 gap-3">
            {[
              { k: "Beds tracked", v: "1,840" },
              { k: "Ambulances", v: "92" },
              { k: "Avg response", v: "11.2m" },
            ].map(s => (
              <div key={s.k} className="p-3 rounded-lg bg-sidebar-accent/60">
                <div className="text-xl font-display font-bold">{s.v}</div>
                <div className="text-[11px] text-sidebar-foreground/60 uppercase tracking-wider">{s.k}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-xs text-sidebar-foreground/50">
          © {new Date().getFullYear()} MedTrack OPS · Secure · HIPAA-aware
        </div>
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center p-6 lg:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="size-9 rounded-lg bg-primary text-primary-foreground grid place-items-center">
              <ShieldAlert className="size-5" />
            </div>
            <span className="font-display font-bold">MedTrack OPS</span>
          </div>

          <h2 className="text-2xl font-display font-bold">Sign in to operations</h2>
          <p className="text-sm text-muted-foreground mt-1">Use your role-based credentials to access the grid.</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Role</label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {roles.map(r => (
                  <button type="button" key={r.value} onClick={() => setRole(r.value)}
                    className={`p-3 rounded-lg border text-left transition-all ${role === r.value ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/40"}`}>
                    <r.icon className="size-4 text-primary" />
                    <div className="text-xs font-semibold mt-2">{r.label}</div>
                    <div className="text-[10px] text-muted-foreground leading-tight">{r.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Email / Username</label>
              <div className="mt-1.5 relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input type="text" value={email} onChange={e => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm" />
              </div>
              {errors.email && <p className="text-xs text-critical mt-1">{errors.email}</p>}
            </div>

            <div>
              <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Password</label>
              <div className="mt-1.5 relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-secondary border border-transparent focus:border-ring focus:outline-none text-sm" />
              </div>
              {errors.password && <p className="text-xs text-critical mt-1">{errors.password}</p>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
              {loading ? <><Activity className="size-4 animate-spin" /> Signing in…</> : "Sign in to control room"}
            </button>

            <p className="text-xs text-muted-foreground text-center">
              Demo mode — credentials accepted for showcase. Replace via <code className="text-foreground">/auth/login</code>.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
