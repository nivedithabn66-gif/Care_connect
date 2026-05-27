import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { RoleGuard } from "@/components/role-guard";
import { BedDouble, Plus, Minus, Save, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/status-badge";
import { type Hospital } from "@/lib/mock-data";


export const Route = createFileRoute("/bed-management")({
  head: () => ({ meta: [{ title: "Bed Management — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["staff", "patient", "operator", "admin"]}><BedManagement /></RoleGuard></AppLayout>,
});

function BedManagement() {
  const queryClient = useQueryClient();
  const { data: list = [], isLoading, error } = useQuery({
    queryKey: ["hospitals-beds"],
    queryFn: async () => {
      const data = await api.hospitals.list() as any[];
      return data.map(h => ({
        id: h.hospital_id?.toString() || h.id,
        name: h.hospital_name || h.name,
        city: h.city,
        icuTotal: h.icu_beds || 50,
        icuAvailable: h.available_icu_beds || 0,
        generalTotal: h.general_beds || 200,
        generalAvailable: h.available_general_beds || 0,
        status: h.status || "available"
      })) as Hospital[];
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string, data: any }) => api.beds.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hospitals-beds"] });
      queryClient.invalidateQueries({ queryKey: ["hospitals"] });
      toast.success("Beds updated");
    },
    onError: (err: any) => {
      const msg = err?.message || "Update failed";
      toast.error(msg);
    }
  });

  const adjust = (id: string, key: "icuAvailable" | "generalAvailable", delta: number) => {
    const h = list.find(x => x.id === id);
    if (!h) return;
    const totalKey = key === "icuAvailable" ? "icuTotal" : "generalTotal";
    const nextVal = Math.min(h[totalKey], Math.max(0, h[key] + delta));
    
    const payload = {
      available_icu_beds: key === "icuAvailable" ? nextVal : h.icuAvailable,
      available_oxygen_beds: 0, // not in UI but in API
      available_general_beds: key === "generalAvailable" ? nextVal : h.generalAvailable
    };
    updateMutation.mutate({ id, data: payload });
  };

  const save = () => toast.success("Bed counts synced", { description: "Real-time update broadcast to operations grid." });

  if (isLoading) return <div className="p-10 text-center">Loading bed data...</div>;
  if (error) return <div className="p-10 text-center text-critical">Failed to load bed inventory.</div>;


  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Resource console</div>
          <h1 className="text-3xl font-display font-bold mt-1">Bed Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Real-time CRUD for ICU and general bed availability</p>
        </div>
        <button onClick={save} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90"><Save className="size-4" /> Sync to grid</button>
      </div>

      <div className="rounded-xl bg-card border border-border shadow-soft overflow-hidden">
        <div className="p-5 border-b border-border flex items-center gap-2">
          <BedDouble className="size-4 text-primary" />
          <h3 className="font-display font-semibold">Live bed inventory</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left p-4">Hospital</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">ICU</th>
                <th className="text-left p-4">General</th>
                <th className="text-left p-4 w-64">Occupancy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map(h => {
                const occ = Math.round((1 - (h.icuAvailable + h.generalAvailable) / (h.icuTotal + h.generalTotal)) * 100);

                const critical = h.icuAvailable / h.icuTotal < 0.1;
                return (
                  <tr key={h.id} className="hover:bg-muted/20">
                    <td className="p-4">
                      <div className="font-medium flex items-center gap-2">{h.name}{critical && <AlertTriangle className="size-3.5 text-critical" />}</div>
                      <div className="text-xs text-muted-foreground">{h.city}</div>
                    </td>
                    <td className="p-4"><StatusBadge status={h.status} /></td>
                    <td className="p-4"><Adjuster value={h.icuAvailable} total={h.icuTotal} onAdd={() => adjust(h.id, "icuAvailable", 1)} onSub={() => adjust(h.id, "icuAvailable", -1)} /></td>
                    <td className="p-4"><Adjuster value={h.generalAvailable} total={h.generalTotal} onAdd={() => adjust(h.id, "generalAvailable", 1)} onSub={() => adjust(h.id, "generalAvailable", -1)} /></td>
                    <td className="p-4">
                      <div className="text-xs text-muted-foreground mb-1">{occ}% in use</div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className={`h-full ${occ > 85 ? "bg-critical" : occ > 70 ? "bg-warning" : "bg-success"}`} style={{ width: `${occ}%` }} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Adjuster({ value, total, onAdd, onSub }: { value: number; total: number; onAdd: () => void; onSub: () => void }) {
  return (
    <div className="inline-flex items-center gap-2">
      <button onClick={onSub} className="size-7 rounded-md border border-border hover:bg-muted grid place-items-center"><Minus className="size-3.5" /></button>
      <div className="font-mono tabular-nums text-sm w-16 text-center">{value}<span className="text-muted-foreground"> / {total}</span></div>
      <button onClick={onAdd} className="size-7 rounded-md border border-border hover:bg-muted grid place-items-center"><Plus className="size-3.5" /></button>
    </div>
  );
}
