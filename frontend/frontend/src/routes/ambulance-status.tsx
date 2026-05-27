import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { RoleGuard } from "@/components/role-guard";
import { Truck, Wrench, CheckCircle2, AlertCircle } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { toast } from "sonner";
import { hospitals } from "@/lib/mock-data";


export const Route = createFileRoute("/ambulance-status")({
  head: () => ({ meta: [{ title: "Ambulance Status — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["staff", "admin"]}><AmbulanceStatus /></RoleGuard></AppLayout>,
});

function AmbulanceStatus() {
  const { data: list = [], isLoading, error } = useQuery({
    queryKey: ["ambulances"],
    queryFn: async () => {
      const data = await api.ambulances.list() as any[];
      return data.map(a => ({
        id: a.ambulance_id?.toString() || a.id,
        code: a.ambulance_number || a.code,
        hospitalId: a.hospital_id?.toString() || a.hospitalId,
        hospitalName: a.hospital_name,
        driver: a.driver_name || a.driver,
        status: a.status as any
      }));
    }
  });

  const setStatus = (id: string, status: any) => {
    // API doesn't have setStatus yet, but we'll mock it for now
    toast.success(`${id} marked ${status}`);
  };

  if (isLoading) return <div className="p-10 text-center">Loading ambulances...</div>;
  if (error) return <div className="p-10 text-center text-critical">Error loading fleet.</div>;


  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Resource console</div>
        <h1 className="text-3xl font-display font-bold mt-1">Ambulance Status</h1>
        <p className="text-sm text-muted-foreground mt-1">Track and update fleet availability across hospitals</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Stat label="Available" value={list.filter(a => a.status === "available").length} tone="success" icon={CheckCircle2} />
        <Stat label="Dispatched" value={list.filter(a => a.status === "dispatched").length} tone="warning" icon={Truck} />
        <Stat label="Maintenance" value={list.filter(a => a.status === "maintenance").length} tone="critical" icon={Wrench} />
      </div>

      <div className="rounded-xl bg-card border border-border shadow-soft overflow-hidden">
        <div className="p-5 border-b border-border"><h3 className="font-display font-semibold">Fleet</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
              <tr><th className="text-left p-4">Code</th><th className="text-left p-4">Hospital</th><th className="text-left p-4">Driver</th><th className="text-left p-4">Status</th><th className="text-left p-4">Quick update</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map(a => (
                <tr key={a.id} className="hover:bg-muted/20">
                  <td className="p-4 font-mono">{a.code}</td>
                  <td className="p-4">{hospitals.find(h => h.id === a.hospitalId)?.name ?? "—"}</td>
                  <td className="p-4">{a.driver}</td>
                  <td className="p-4"><StatusBadge status={a.status} /></td>
                  <td className="p-4">
                    <div className="flex gap-1.5">
                      {(["available", "dispatched", "maintenance"] as const).map(s => (
                        <button key={s} onClick={() => setStatus(a.id, s)} className={`text-xs px-2.5 py-1 rounded border transition-colors ${a.status === s ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"}`}>{s}</button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, tone, icon: Icon }: { label: string; value: number; tone: "success" | "warning" | "critical"; icon: any }) {
  const t = { success: "text-success bg-success/10", warning: "text-warning bg-warning/15", critical: "text-critical bg-critical/10" }[tone];
  return (
    <div className="rounded-xl bg-card border border-border p-5 shadow-soft flex items-center gap-4">
      <div className={`size-12 rounded-lg grid place-items-center ${t}`}><Icon className="size-5" /></div>
      <div><div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div><div className="text-2xl font-display font-bold">{value}</div></div>
    </div>
  );
}
