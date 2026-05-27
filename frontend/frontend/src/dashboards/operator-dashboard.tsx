import { Link } from "@tanstack/react-router";
import { Siren, Navigation, Truck, Clock, MapPin, Radio, AlertTriangle } from "lucide-react";
import { missions, type Mission } from "@/lib/mock-data";
import { StatusBadge } from "@/components/status-badge";
import { MetricCard } from "@/components/metric-card";

export default function OperatorDashboard() {
  const active = missions.filter(m => m.status !== "completed");
  const critical = missions.filter(m => m.priority === "critical" && m.status !== "completed").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Dispatch cabin</div>
          <h1 className="text-3xl font-display font-bold mt-1">Active Emergencies</h1>
          <p className="text-sm text-muted-foreground mt-1">{active.length} live mission{active.length === 1 ? "" : "s"} assigned to your unit</p>
        </div>
        <Link to="/navigation" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90"><Navigation className="size-4" /> Open navigation</Link>
      </div>

      {critical > 0 && (
        <div className="rounded-xl border border-critical/30 bg-critical/5 p-4 flex items-start gap-3">
          <div className="size-10 rounded-lg bg-critical/10 text-critical grid place-items-center pulse-ring"><AlertTriangle className="size-5" /></div>
          <div className="flex-1">
            <div className="font-semibold text-critical">{critical} CRITICAL mission active</div>
            <p className="text-sm text-muted-foreground mt-0.5">Maintain code-3 response. Update status from each mission card below.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Active missions" value={active.length} icon={Siren} tone="critical" />
        <MetricCard label="En-route" value={missions.filter(m => m.status === "en-route").length} icon={Truck} tone="warning" />
        <MetricCard label="Avg ETA" value="6m" icon={Clock} tone="info" />
        <MetricCard label="SOS alerts today" value={4} icon={Radio} tone="default" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {active.map(m => <MissionCard key={m.id} m={m} />)}
      </div>
    </div>
  );
}

function MissionCard({ m }: { m: Mission }) {
  const flow: Mission["status"][] = ["assigned", "en-route", "arrived", "onboard", "completed"];
  const idx = flow.indexOf(m.status);
  return (
    <div className="rounded-xl bg-card border border-border shadow-soft overflow-hidden">
      <div className="p-5 border-b border-border flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">{m.id}</span>
            <StatusBadge status={m.priority === "critical" ? "critical_p" : m.priority} label={m.priority} />
          </div>
          <div className="font-display font-semibold mt-1">{m.ambulance} · {m.driver}</div>
          <div className="text-xs text-muted-foreground">Patient: {m.patient}</div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-display font-bold tabular-nums">{m.eta}</div>
          <div className="text-xs text-muted-foreground">ETA · {m.distance}</div>
        </div>
      </div>
      <div className="p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="size-7 rounded-full bg-warning/15 text-warning grid place-items-center mt-0.5"><MapPin className="size-3.5" /></div>
          <div className="flex-1 text-sm"><div className="text-xs text-muted-foreground">Pickup</div>{m.pickup}</div>
        </div>
        <div className="flex items-start gap-3">
          <div className="size-7 rounded-full bg-success/15 text-success grid place-items-center mt-0.5"><MapPin className="size-3.5" /></div>
          <div className="flex-1 text-sm"><div className="text-xs text-muted-foreground">Destination</div>{m.destination}</div>
        </div>
      </div>
      <div className="p-5 border-t border-border bg-muted/20">
        <div className="flex items-center gap-1 mb-3">
          {flow.map((s, i) => (
            <div key={s} className="flex-1 flex items-center gap-1">
              <div className={`size-2.5 rounded-full ${i <= idx ? "bg-primary" : "bg-border"}`} />
              {i < flow.length - 1 && <div className={`flex-1 h-0.5 ${i < idx ? "bg-primary" : "bg-border"}`} />}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-1">
          {flow.map((s, i) => (
            <button key={s} disabled={i < idx} className={`text-[10px] py-1.5 rounded capitalize transition-colors ${i === idx ? "bg-primary text-primary-foreground" : i < idx ? "text-muted-foreground" : "bg-secondary hover:bg-secondary/70"}`}>
              {s.replace("-", " ")}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
