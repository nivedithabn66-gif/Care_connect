import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { RoleGuard } from "@/components/role-guard";
import { useEffect, useState } from "react";
import { Radio, AlertTriangle, MapPin, Clock } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/sos-alerts")({
  head: () => ({ meta: [{ title: "SOS Alerts — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["operator"]}><Alerts /></RoleGuard></AppLayout>,
});

interface Alert { id: string; location: string; severity: "critical" | "high"; minutesAgo: number; description: string; }

const seed: Alert[] = [
  { id: "SOS-7711", location: "MG Road, Chennai", severity: "critical", minutesAgo: 2, description: "Cardiac event reported by patient" },
  { id: "SOS-7710", location: "Sector 50, Gurugram", severity: "high", minutesAgo: 7, description: "RTA — minor injuries" },
  { id: "SOS-7708", location: "Indiranagar, Bengaluru", severity: "critical", minutesAgo: 14, description: "Severe respiratory distress" },
];

function Alerts() {
  const [list, setList] = useState(seed);
  const [accepted, setAccepted] = useState<string[]>([]);

  useEffect(() => {
    const t = setInterval(() => {
      if (Math.random() > 0.7) {
        const newAlert: Alert = { id: "SOS-" + (7700 + Math.floor(Math.random() * 100)), location: "Live incoming", severity: Math.random() > 0.5 ? "critical" : "high", minutesAgo: 0, description: "Live SOS broadcast" };
        setList(prev => [newAlert, ...prev]);
        toast.error("New SOS alert", { description: newAlert.id });
      }
    }, 18000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-critical">Live broadcast</div>
        <h1 className="text-3xl font-display font-bold mt-1">SOS Alerts</h1>
        <p className="text-sm text-muted-foreground mt-1">Real-time emergency broadcasts requiring response</p>
      </div>

      <div className="space-y-3">
        {list.map(a => {
          const taken = accepted.includes(a.id);
          return (
            <div key={a.id} className={`rounded-xl border p-4 flex items-center gap-4 ${a.severity === "critical" ? "border-critical/30 bg-critical/5" : "border-warning/30 bg-warning/5"} ${!taken ? "pulse-ring" : ""}`}>
              <div className={`size-12 rounded-lg grid place-items-center shrink-0 ${a.severity === "critical" ? "bg-critical/10 text-critical" : "bg-warning/15 text-warning"}`}><AlertTriangle className="size-6" /></div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2"><span className="font-mono text-xs text-muted-foreground">{a.id}</span><span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${a.severity === "critical" ? "bg-critical text-critical-foreground" : "bg-warning text-warning-foreground"}`}>{a.severity}</span></div>
                <div className="font-medium mt-1">{a.description}</div>
                <div className="text-xs text-muted-foreground flex gap-3 mt-1"><span className="flex items-center gap-1"><MapPin className="size-3" /> {a.location}</span><span className="flex items-center gap-1"><Clock className="size-3" /> {a.minutesAgo}m ago</span></div>
              </div>
              <button disabled={taken} onClick={() => { setAccepted(p => [...p, a.id]); toast.success(`Accepted ${a.id}`); }} className={`px-4 py-2 rounded-md text-sm font-medium ${taken ? "bg-success/15 text-success cursor-default" : "bg-critical text-critical-foreground hover:bg-critical/90"}`}>{taken ? "Accepted" : "Accept"}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
