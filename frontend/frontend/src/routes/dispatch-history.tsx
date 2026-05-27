import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { RoleGuard } from "@/components/role-guard";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { StatusBadge } from "@/components/status-badge";
import { History as HistoryIcon } from "lucide-react";

export const Route = createFileRoute("/dispatch-history")({
  head: () => ({ meta: [{ title: "Dispatch History — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["operator"]}><History /></RoleGuard></AppLayout>,
});

function History() {
  const { data: list = [], isLoading, error } = useQuery({
    queryKey: ["dispatch-history"],
    queryFn: () => api.ambulance.history(),
  });

  if (isLoading) return <div className="p-10 text-center text-muted-foreground">Syncing dispatch history...</div>;
  if (error) return <div className="p-10 text-center text-critical">Failed to load dispatch history.</div>;

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Dispatch cabin</div>
        <h1 className="text-3xl font-display font-bold mt-1">Dispatch History</h1>
        <p className="text-sm text-muted-foreground mt-1">All missions handled by your unit</p>
      </div>

      <div className="rounded-xl bg-card border border-border shadow-soft overflow-hidden">
        <div className="p-5 border-b border-border flex items-center gap-2">
          <HistoryIcon className="size-4 text-primary" />
          <h3 className="font-display font-semibold">Recent missions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left p-4">Mission ID</th>
                <th className="text-left p-4">Ambulance Unit</th>
                <th className="text-left p-4">Patient</th>
                <th className="text-left p-4">Pickup → Destination</th>
                <th className="text-left p-4">Status</th>
                <th className="text-left p-4">Completed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map(m => (
                <tr key={m.request_id} className="hover:bg-muted/20">
                  <td className="p-4">
                    <div className="font-mono text-xs text-muted-foreground">#{m.request_id}</div>
                  </td>
                  <td className="p-4">
                    <div className="font-medium">{m.vehicle_number || `Unit: ${m.ambulance_id || 'N/A'}`}</div>
                  </td>
                  <td className="p-4">{m.patient_name}</td>
                  <td className="p-4 text-xs text-muted-foreground">{m.pickup_address} → {m.hospital_name || 'Assigned Hospital'}</td>
                  <td className="p-4">
                    <StatusBadge status={m.status} label={m.status} />
                  </td>
                  <td className="p-4 text-xs text-muted-foreground">
                    {m.completed_at ? new Date(m.completed_at).toLocaleString() : 'Recently'}
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-muted-foreground text-xs">
                    No dispatch history found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
