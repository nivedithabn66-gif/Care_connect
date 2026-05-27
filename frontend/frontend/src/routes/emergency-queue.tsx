import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { RoleGuard } from "@/components/role-guard";
import { emergencyRequests as initial, type EmergencyRequest } from "@/lib/mock-data";
import { useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import { toast } from "sonner";

export const Route = createFileRoute("/emergency-queue")({
  head: () => ({ meta: [{ title: "Emergency Queue — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["staff"]}><EmergencyQueue /></RoleGuard></AppLayout>,
});

const flow: EmergencyRequest["status"][] = ["pending", "assigned", "en-route", "completed"];

function EmergencyQueue() {
  const [list, setList] = useState(initial);
  const [filter, setFilter] = useState<"all" | "active">("active");

  const advance = (id: string) => {
    setList(prev => prev.map(r => {
      if (r.id !== id) return r;
      const idx = flow.indexOf(r.status);
      const next = flow[Math.min(idx + 1, flow.length - 1)];
      toast.success(`${id} → ${next}`);
      return { ...r, status: next };
    }));
  };

  const visible = list.filter(r => filter === "all" ? true : r.status !== "completed" && r.status !== "cancelled");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Resource console</div>
          <h1 className="text-3xl font-display font-bold mt-1">Emergency Queue</h1>
          <p className="text-sm text-muted-foreground mt-1">Triage and process incoming patient requests</p>
        </div>
        <div className="inline-flex bg-secondary rounded-lg p-1">
          {(["active", "all"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`text-xs px-3 py-1.5 rounded-md capitalize ${filter === f ? "bg-card shadow-soft" : "text-muted-foreground"}`}>{f}</button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map(r => (
          <div key={r.id} className="rounded-xl bg-card border border-border shadow-soft p-5">
            <div className="flex items-center justify-between"><span className="font-mono text-xs text-muted-foreground">{r.id}</span><StatusBadge status={r.priority === "critical" ? "critical_p" : r.priority} label={r.priority} /></div>
            <div className="mt-2 font-display font-semibold">{r.patient}, {r.age}</div>
            <div className="text-xs text-muted-foreground">{r.bedType} · {r.hospitalName ?? "Unassigned"}</div>
            <p className="mt-3 text-sm">{r.notes}</p>
            <div className="mt-4 flex items-center justify-between">
              <StatusBadge status={r.status} />
              {r.status !== "completed" && r.status !== "cancelled" && (
                <button onClick={() => advance(r.id)} className="text-xs px-3 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90">Advance</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
