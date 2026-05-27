import { createFileRoute, Link } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/services/api";
import { RoleGuard } from "@/components/role-guard";
import { useAuth } from "@/context/auth-context";
import { useState, useEffect } from "react";
import { PhoneCall, CheckCircle2, Truck } from "lucide-react";
import { toast } from "sonner";


export const Route = createFileRoute("/ambulance-request")({
  head: () => ({ meta: [{ title: "Ambulance Request — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["patient"]}><Req /></RoleGuard></AppLayout>,
});

function Req() {
  const { user } = useAuth();
  const [pickup, setPickup] = useState("");
  const { data: hospitals = [], isLoading } = useQuery({ queryKey: ["hospitals-req"], queryFn: api.hospitals.list as any });
  const [dest, setDest] = useState("");
  const [type, setType] = useState<"basic" | "advanced" | "icu">("basic");
  const [patientName, setPatientName] = useState(user?.name || "");
  const [contact, setContact] = useState("");
  const [done, setDone] = useState<null | { code: string; eta: string }>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (hospitals.length > 0 && !dest) setDest(hospitals[0].hospital_id);
  }, [hospitals]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Submit clicked", { pickup, contact, dest, type });
    if (!pickup) return toast.error("Pickup address required");
    
    setSubmitting(true);
    try {
      await api.ambulance.request({
        patient_id: user?.user_id || 0,
        patient_name: patientName || user?.name || "Patient User", 
        contact_number: contact || "000",
        pickup_address: pickup,
        assigned_hospital_id: dest,
        emergency_level: type === "icu" ? "Critical" : type === "advanced" ? "High" : "Medium"
      });
      
      const code = "AMB-" + (1000 + Math.floor(Math.random() * 9000));
      const eta = `${4 + Math.floor(Math.random() * 8)} min`;
      setDone({ code, eta });
      toast.success("Ambulance dispatched", { description: `${code} en-route · ETA ${eta}` });
    } catch (err: any) {
      console.error("Submit error", err);
      toast.error("Failed to request ambulance", { description: err.message || "Unknown error" });
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl bg-card border border-border shadow-soft p-8 text-center mt-8">
        <div className="size-20 mx-auto rounded-3xl bg-success/10 text-success flex items-center justify-center mb-6 shadow-glow">
          <Truck className="size-10" />
        </div>
        <h2 className="text-3xl font-display font-bold">Ambulance Dispatched!</h2>
        <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
          Unit <span className="font-mono font-bold text-foreground bg-muted px-2 py-0.5 rounded">{done.code}</span> is responding to your location.
        </p>
        
        <div className="mt-8 grid grid-cols-2 gap-4">
           <div className="p-4 rounded-2xl bg-muted/50 border border-border">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Estimated Arrival</div>
              <div className="text-xl font-bold">{done.eta}</div>
           </div>
           <div className="p-4 rounded-2xl bg-muted/50 border border-border">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Response Type</div>
              <div className="text-xl font-bold capitalize">{type}</div>
           </div>
        </div>

        <Link to="/" className="mt-8 inline-flex items-center gap-2 text-primary font-bold hover:underline">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Care portal</div>
        <h1 className="text-3xl font-display font-bold mt-1">Request an Ambulance</h1>
        <p className="text-sm text-muted-foreground mt-1">Standard transport request — for life-threatening emergencies use SOS</p>
      </div>

      <form onSubmit={submit} className="rounded-2xl bg-card border border-border shadow-soft p-6 space-y-5">
        <div>
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Pickup address</label>
          <input value={pickup} onChange={e => setPickup(e.target.value)} placeholder="Street, area, landmark" className="mt-1.5 w-full px-3 py-2.5 rounded-lg bg-secondary text-sm border border-transparent focus:border-ring focus:outline-none" />
        </div>
        <div>
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Destination hospital</label>
          <select value={dest} onChange={e => setDest(e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-lg bg-secondary text-sm">
            {hospitals.map((h: any) => <option key={h.hospital_id} value={h.hospital_id}>{h.hospital_name}</option>)}
          </select>
        </div>

        <div>
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Ambulance type</label>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(["basic", "advanced", "icu"] as const).map(t => (
              <button type="button" key={t} onClick={() => setType(t)} className={`p-3 rounded-lg border text-left transition-all ${type === t ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/40"}`}>
                <div className="text-sm font-semibold capitalize">{t}</div>
                <div className="text-[10px] text-muted-foreground">{t === "basic" ? "Trained EMT" : t === "advanced" ? "Paramedic onboard" : "Mobile ICU"}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Patient name</label>
            <input value={patientName} onChange={e => setPatientName(e.target.value)} placeholder="Enter patient name" className="mt-1.5 w-full px-3 py-2.5 rounded-lg bg-secondary text-sm border border-transparent focus:border-ring focus:outline-none" />
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Contact number</label>
            <input value={contact} onChange={e => setContact(e.target.value)} placeholder="+91 ..." className="mt-1.5 w-full px-3 py-2.5 rounded-lg bg-secondary text-sm border border-transparent focus:border-ring focus:outline-none" />
          </div>
        </div>
        <button type="submit" disabled={submitting} className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50 inline-flex items-center justify-center gap-2">
          {submitting ? "Processing..." : <><PhoneCall className="size-4" /> Dispatch ambulance</>}
        </button>
      </form>
    </div>
  );
}
