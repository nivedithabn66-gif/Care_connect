import { Link } from "@tanstack/react-router";
import { CalendarPlus, MapPin, PhoneCall, Siren, Hospital, BedDouble, Stethoscope, Clock } from "lucide-react";
import { hospitals, appointments } from "@/lib/mock-data";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/context/auth-context";

export default function PatientDashboard() {
  const { user } = useAuth();
  const top = hospitals.slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-primary to-info text-primary-foreground p-6 lg:p-8 shadow-glow">
        <div className="text-xs uppercase tracking-[0.2em] opacity-80">Welcome back</div>
        <h1 className="text-3xl lg:text-4xl font-display font-bold mt-2">Hi {user?.name || "there"} 👋</h1>
        <p className="mt-2 text-primary-foreground/80 max-w-xl">Find hospitals, book appointments, request an ambulance, or trigger an emergency SOS. We've got you covered, around the clock.</p>
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <QuickAction to="/book-appointment" icon={CalendarPlus} label="Book appointment" />
          <QuickAction to="/nearby-hospitals" icon={MapPin} label="Nearby hospitals" />
          <QuickAction to="/ambulance-request" icon={PhoneCall} label="Request ambulance" />
          <QuickAction to="/sos" icon={Siren} label="SOS Emergency" critical />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl bg-card border border-border shadow-soft">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="font-display font-semibold">Top hospitals near you</h3>
              <p className="text-xs text-muted-foreground">Live bed availability — updated in real-time</p>
            </div>
            <Link to="/nearby-hospitals" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-border">
            {top.map(h => (
              <div key={h.id} className="p-4 flex items-center gap-4">
                <div className="size-10 rounded-lg bg-primary/10 text-primary grid place-items-center"><Hospital className="size-4" /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap"><span className="font-medium">{h.name}</span><StatusBadge status={h.status} /></div>
                  <div className="text-xs text-muted-foreground mt-0.5">{h.city} · {h.icuAvailable} ICU · {h.generalAvailable} general beds</div>
                </div>
                <Link to="/book-appointment" className="text-xs px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90">Book</Link>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-card border border-border shadow-soft">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h3 className="font-display font-semibold">Your appointments</h3>
            <Link to="/my-appointments" className="text-xs text-primary hover:underline">All</Link>
          </div>
          <ul className="divide-y divide-border">
            {appointments.slice(0, 3).map(a => (
              <li key={a.id} className="p-4">
                <div className="flex items-center justify-between"><span className="font-mono text-xs text-muted-foreground">{a.id}</span><StatusBadge status={a.status === "confirmed" ? "completed" : a.status === "pending" ? "pending" : a.status === "cancelled" ? "cancelled" : "completed"} label={a.status} /></div>
                <div className="mt-1.5 font-medium text-sm flex items-center gap-1.5"><Stethoscope className="size-3.5 text-muted-foreground" />{a.doctor}</div>
                <div className="text-xs text-muted-foreground">{a.hospitalName} · {a.department}</div>
                <div className="mt-1 text-xs flex items-center gap-1.5 text-muted-foreground"><Clock className="size-3" /> {a.date} at {a.time}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <InfoTile icon={BedDouble} title="1,840 beds tracked" desc="Across our network of 6 partner hospitals" />
        <InfoTile icon={PhoneCall} title="92 ambulances ready" desc="Average dispatch time under 12 minutes" />
        <InfoTile icon={Siren} title="24/7 SOS line" desc="One-tap emergency escalation, anywhere" />
      </div>
    </div>
  );
}

function QuickAction({ to, icon: Icon, label, critical }: { to: string; icon: any; label: string; critical?: boolean }) {
  return (
    <Link to={to} className={`group rounded-xl p-4 flex flex-col gap-2 transition-all ${critical ? "bg-critical text-critical-foreground hover:opacity-90" : "bg-white/15 hover:bg-white/25 backdrop-blur"}`}>
      <Icon className="size-5" />
      <span className="text-sm font-medium">{label}</span>
    </Link>
  );
}

function InfoTile({ icon: Icon, title, desc }: { icon: any; title: string; desc: string }) {
  return (
    <div className="rounded-xl bg-card border border-border p-5 shadow-soft">
      <div className="size-10 rounded-lg bg-primary/10 text-primary grid place-items-center"><Icon className="size-5" /></div>
      <div className="mt-3 font-display font-semibold">{title}</div>
      <p className="text-xs text-muted-foreground mt-1">{desc}</p>
    </div>
  );
}
