import { createFileRoute, Link } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/services/api";
import { RoleGuard } from "@/components/role-guard";
import { useState } from "react";
import { Siren, AlertTriangle, MapPin, Hospital as HospitalIcon, Truck, CheckCircle2 } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { toast } from "sonner";


export const Route = createFileRoute("/sos")({
  head: () => ({ meta: [{ title: "SOS Emergency — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["patient"]}><SOS /></RoleGuard></AppLayout>,
});

function SOS() {
  const [stage, setStage] = useState<"idle" | "active" | "dispatched">("idle");
  const { data: hospitals = [] } = useQuery({
    queryKey: ["hospitals-sos"],
    queryFn: api.hospitals.list as any
  });

  const sosMutation = useMutation({
    mutationFn: (data: any) => api.emergencyRequests.create(data),
    onSuccess: () => toast.error("EMERGENCY SOS TRIGGERED", { description: "Operators have been notified." }),
    onError: () => toast.error("SOS Signal failed to send")
  });

  const nearest = [...hospitals].slice(0, 3);
  const noBeds = hospitals.length > 0 && hospitals.every((h: any) => (h.available_icu_beds || 0) < 5);

  const trigger = () => {
    setStage("active");
    sosMutation.mutate({
      patient_name: "Emergency User", // placeholder
      age: 0,
      gender: "Other",
      contact_number: "999",
      emergency_level: "Critical",
      required_bed_type: "ICU"
    });
  };
  const dispatch = () => {
    setStage("dispatched");
    toast.success("Ambulance AMB-1042 dispatched · ETA 6 min");
  };


  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-critical">Emergency escalation</div>
        <h1 className="text-3xl font-display font-bold mt-1">SOS Emergency</h1>
        <p className="text-sm text-muted-foreground mt-1">Use this only for life-threatening situations. We'll route you to the nearest available hospital.</p>
      </div>

      {stage === "idle" && (
        <div className="rounded-2xl bg-gradient-to-br from-critical to-destructive text-critical-foreground p-8 text-center shadow-glow">
          <div className="size-20 mx-auto rounded-full bg-white/20 grid place-items-center pulse-ring"><Siren className="size-10" /></div>
          <h2 className="font-display text-2xl font-bold mt-5">Trigger Emergency SOS</h2>
          <p className="opacity-90 max-w-md mx-auto mt-2 text-sm">Pressing this will alert all nearby hospitals and dispatch the closest available ambulance to your location.</p>
          <button onClick={trigger} className="mt-6 px-8 py-3 rounded-full bg-white text-critical font-bold hover:bg-white/90 transition-colors">PRESS FOR HELP</button>
        </div>
      )}

      {stage !== "idle" && (
        <>
          {noBeds && (
            <div className="rounded-xl border-2 border-critical bg-critical/5 p-5 flex items-start gap-3 animate-pulse">
              <AlertTriangle className="size-6 text-critical shrink-0 mt-0.5" />
              <div>
                <div className="font-display font-bold text-critical">Critical: ICU beds limited in your area</div>
                <p className="text-sm text-muted-foreground mt-1">Escalating to broader network. Ambulance dispatch is recommended immediately.</p>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-card border border-border shadow-soft">
            <div className="p-5 border-b border-border flex items-center gap-2"><MapPin className="size-4 text-primary" /><h3 className="font-display font-semibold">Nearest available hospitals</h3></div>
            <div className="divide-y divide-border">
              {nearest.map((h: any) => (
                <div key={h.hospital_id} className="p-4 flex items-center gap-4">
                  <div className="size-10 rounded-lg bg-primary/10 text-primary grid place-items-center"><HospitalIcon className="size-4" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap"><span className="font-medium">{h.hospital_name}</span><StatusBadge status={h.status || "available"} /></div>
                    <div className="text-xs text-muted-foreground">{h.city} · {h.available_icu_beds} ICU · {h.available_general_beds} general</div>
                  </div>
                  <div className="text-xs text-muted-foreground hidden sm:block">~{(2 + Math.random() * 8).toFixed(1)} km</div>
                </div>
              ))}

            </div>
          </div>

          {stage === "active" && (
            <div className="rounded-xl bg-card border border-border shadow-soft p-6 text-center">
              <h3 className="font-display font-semibold">Ready to dispatch?</h3>
              <p className="text-sm text-muted-foreground mt-1">An advanced ambulance will be sent to your location.</p>
              <button onClick={dispatch} className="mt-4 px-6 py-2.5 rounded-lg bg-critical text-critical-foreground font-medium hover:bg-critical/90 inline-flex items-center gap-2"><Truck className="size-4" /> Dispatch ambulance now</button>
            </div>
          )}

          {stage === "dispatched" && (
            <div className="rounded-2xl bg-success/10 border border-success/30 p-8 text-center">
              <div className="size-14 mx-auto rounded-full bg-success/20 text-success grid place-items-center"><CheckCircle2 className="size-7" /></div>
              <h2 className="mt-4 font-display text-2xl font-bold">Help is on the way</h2>
              <p className="text-sm text-muted-foreground mt-1">AMB-1042 dispatched · ETA <b className="text-foreground">6 min</b></p>
              <Link to="/map" className="inline-block mt-5 px-5 py-2 rounded-md bg-primary text-primary-foreground text-sm">Track ambulance live</Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
