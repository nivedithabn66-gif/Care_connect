import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { RoleGuard } from "@/components/role-guard";
import { StatusBadge } from "@/components/status-badge";
import { Stethoscope, Clock, MapPin, X } from "lucide-react";
import { toast } from "sonner";



import { useAuth } from "@/context/auth-context";

export const Route = createFileRoute("/my-appointments")({
  head: () => ({ meta: [{ title: "My Appointments — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["patient"]}><MyAppointmentsPage /></RoleGuard></AppLayout>,
});

function MyAppointmentsPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({ 
    queryKey: ["my-appointments", user?.user_id], 
    queryFn: () => api.appointments.patient(user?.user_id!)
  });

  const list = data ? [...(data.active || []), ...(data.history || [])] : [];

  const cancel = (id: string) => {
    toast.info("Cancel feature coming soon");
  };

  if (isLoading) return <div className="p-10 text-center">Loading your medical history...</div>;

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground font-bold">Care portal</div>
        <h1 className="text-3xl font-display font-bold mt-1">Appointment Status</h1>
        <p className="text-sm text-muted-foreground mt-1">Track your upcoming and past medical requests</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {list.length === 0 && (
          <div className="md:col-span-2 lg:col-span-3 rounded-2xl border-2 border-dashed border-border p-12 text-center text-muted-foreground bg-muted/10">
            <Clock className="size-10 mx-auto mb-4 opacity-20" />
            <h3 className="font-bold text-lg text-foreground">No bookings found</h3>
            <p className="text-sm mt-1">New requests will appear here once submitted.</p>
          </div>
        )}
        {list.map((a: any) => (
          <div key={a.appointment_id} className="rounded-2xl bg-card border border-border shadow-soft hover:shadow-glow transition-all duration-300 overflow-hidden flex flex-col">
            <div className={`h-1 w-full ${a.status === 'approved' ? 'bg-success' : a.status === 'rejected' ? 'bg-critical' : 'bg-warning'}`} />
            <div className="p-5 flex-1 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Ref #{a.appointment_id}</span>
                <StatusBadge status={a.status} label={a.status} />
              </div>
              
              <div>
                <div className="font-display font-bold flex items-center gap-2">
                  <Stethoscope className="size-4 text-primary" />
                  {a.hospital_name}
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
                  <MapPin className="size-3" /> 
                  Facility ID: {a.hospital_id}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-muted/30 border border-border/50 text-xs space-y-2">
                 <div className="flex items-center gap-2">
                    <Clock className="size-3.5 text-primary" />
                    <span className="font-semibold">{a.appointment_date} at {a.appointment_time}</span>
                 </div>
                 <div className="italic text-muted-foreground line-clamp-1">"{a.symptoms || 'General Checkup'}"</div>
              </div>
            </div>

            {a.status === "pending" && (
              <div className="p-4 bg-muted/10 border-t border-border">
                <button onClick={() => cancel(a.appointment_id)} className="w-full inline-flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-3 py-2 rounded-lg border border-border hover:bg-critical/5 hover:text-critical transition-all"><X className="size-3" /> Cancel request</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

