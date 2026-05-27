import { createFileRoute } from '@tanstack/react-router'
import AppLayout from "@/layouts/app-layout";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { type EmergencyRequest, type Priority } from "@/lib/mock-data";
import { StatusBadge } from "@/components/status-badge";
import { Plus, X, Siren, User, Phone, Clock, Hospital as HospIcon, Truck } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";


export const Route = createFileRoute("/emergencies")({
  head: () => ({ meta: [{ title: "Emergency requests — MedTrack OPS" }] }),
  component: () => <AppLayout><EmergenciesPage /></AppLayout>,
});

function EmergenciesPage() {
  const queryClient = useQueryClient();
  const { data: list = [], isLoading } = useQuery({
    queryKey: ["emergency-requests"],
    queryFn: async () => {
      const data = await api.emergencyRequests.list() as any[];
      return data.map(r => ({
        id: r.request_id?.toString() || r.id,
        patient: r.patient_name || r.patient,
        age: r.age || 0,
        priority: (r.emergency_level || r.priority || "high").toLowerCase() as Priority,
        bedType: r.required_bed_type || r.bedType || "ICU",
        status: r.status || "pending",
        createdAt: r.request_time || r.createdAt || new Date().toISOString(),
        hospitalName: r.hospital_name,
        contact: r.contact_number || r.contact,
        notes: r.notes || "",
        needsAmbulance: true,
      })) as EmergencyRequest[];
    }
  });

  const [show, setShow] = useState(false);
  const [tab, setTab] = useState<"active" | "all">("active");

  const visible = tab === "active" ? list.filter(r => r.status !== "completed" && r.status !== "cancelled") : list;
  const counts = {
    critical: list.filter(r => r.priority === "critical" && r.status !== "completed").length,
    high: list.filter(r => r.priority === "high" && r.status !== "completed").length,
    medium: list.filter(r => r.priority === "medium" && r.status !== "completed").length,
    low: list.filter(r => r.priority === "low" && r.status !== "completed").length,
  };

  const createMutation = useMutation({
    mutationFn: (data: any) => api.emergencyRequests.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["emergency-requests"] });
      toast.success("Request created and assigned");
      setShow(false);
    }
  });

  const create = (req: any) => {
    createMutation.mutate({
      patient_name: req.patient,
      age: req.age,
      gender: "Other",
      contact_number: req.contact,
      emergency_level: req.priority,
      required_bed_type: req.bedType,
      notes: req.notes
    });
  };

  const advance = (id: string) => {
    // Backend doesn't have advance yet, so we mock the local state for now
    // In a real app, this would be an api call
    toast.info("Status update pending API integration");
  };

  if (isLoading) return <div className="p-10 text-center">Loading emergency queue...</div>;


  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Dispatch</div>
          <h1 className="text-3xl font-display font-bold mt-1">Emergency requests</h1>
          <p className="text-sm text-muted-foreground mt-1">Triage, assign and track patient requests</p>
        </div>
        <button onClick={() => setShow(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-critical text-critical-foreground hover:bg-critical/90 text-sm font-medium pulse-ring">
          <Siren className="size-4" /> New emergency request
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {([
          { p: "critical", v: counts.critical, c: "border-critical/30 bg-critical/5 text-critical" },
          { p: "high", v: counts.high, c: "border-warning/30 bg-warning/5 text-warning" },
          { p: "medium", v: counts.medium, c: "border-info/30 bg-info/5 text-info" },
          { p: "low", v: counts.low, c: "border-border bg-muted/40 text-foreground" },
        ] as const).map(s => (
          <div key={s.p} className={`rounded-xl border p-4 ${s.c}`}>
            <div className="text-xs uppercase tracking-wider opacity-80">{s.p}</div>
            <div className="text-3xl font-display font-bold mt-1">{s.v}</div>
            <div className="text-xs opacity-70 mt-0.5">active</div>
          </div>
        ))}
      </div>

      <div className="flex gap-1 bg-secondary rounded-lg p-1 w-fit">
        {(["active", "all"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-xs font-medium capitalize ${tab === t ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground"}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="grid gap-3">
        {visible.map(r => (
          <div key={r.id} className={`rounded-xl bg-card border shadow-soft p-4 flex flex-wrap gap-4 items-center ${r.priority === "critical" ? "border-critical/40" : "border-border"}`}>
            <div className={`size-12 rounded-lg grid place-items-center shrink-0 ${r.priority === "critical" ? "bg-critical/10 text-critical pulse-ring" : "bg-primary/10 text-primary"}`}>
              <Siren className="size-5" />
            </div>
            <div className="flex-1 min-w-[180px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">{r.id}</span>
                <StatusBadge status={r.priority === "critical" ? "critical_p" : r.priority} label={r.priority} />
                <StatusBadge status={r.status} />
              </div>
              <div className="mt-1 font-semibold">{r.patient} <span className="text-muted-foreground font-normal">· {r.age}y</span></div>
              <div className="text-xs text-muted-foreground mt-0.5">{r.notes}</div>
            </div>
            <div className="text-xs space-y-1 min-w-[160px]">
              <div className="flex items-center gap-1.5"><HospIcon className="size-3 text-muted-foreground" />{r.hospitalName ?? "Unassigned"}</div>
              <div className="flex items-center gap-1.5"><Truck className="size-3 text-muted-foreground" />{r.needsAmbulance ? "Ambulance required" : "Self transport"}</div>
              <div className="flex items-center gap-1.5"><Phone className="size-3 text-muted-foreground" />{r.contact}</div>
              <div className="flex items-center gap-1.5"><Clock className="size-3 text-muted-foreground" />{new Date(r.createdAt).toLocaleTimeString()}</div>
            </div>
            <button onClick={() => advance(r.id)} disabled={r.status === "completed"}
              className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-50">
              {r.status === "pending" ? "Assign" : r.status === "assigned" ? "Mark en-route" : r.status === "en-route" ? "Complete" : "Done"}
            </button>
          </div>
        ))}
        {visible.length === 0 && <div className="text-center py-16 text-muted-foreground">No requests in this view.</div>}
      </div>

      {show && <NewRequestModal onClose={() => setShow(false)} onCreate={create} />}
    </div>
  );
}

function NewRequestModal({ onClose, onCreate }: { onClose: () => void; onCreate: (r: EmergencyRequest) => void }) {
  const [f, setF] = useState({ patient: "", age: 30, priority: "high" as Priority, bedType: "ICU" as EmergencyRequest["bedType"], needsAmbulance: true, contact: "", notes: "" });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF(s => ({ ...s, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.patient) return toast.error("Patient name is required");
    onCreate({
      id: `ER-${Math.floor(2400 + Math.random() * 999)}`,
      ...f, status: "pending", createdAt: new Date().toISOString(),
    });
  };

  const priorities: { v: Priority; label: string; cls: string }[] = [
    { v: "critical", label: "Critical", cls: "border-critical text-critical bg-critical/5" },
    { v: "high", label: "High", cls: "border-warning text-warning bg-warning/5" },
    { v: "medium", label: "Medium", cls: "border-info text-info bg-info/5" },
    { v: "low", label: "Low", cls: "border-border text-foreground" },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-card border border-border rounded-2xl shadow-xl max-w-xl w-full" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div>
            <h3 className="font-display font-semibold text-lg">New emergency request</h3>
            <p className="text-xs text-muted-foreground">Auto-assignment will route to nearest available hospital.</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-muted"><X className="size-4" /></button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-4">
          <div>
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Priority</label>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {priorities.map(p => (
                <button type="button" key={p.v} onClick={() => set("priority", p.v)}
                  className={`p-2.5 rounded-lg border text-xs font-medium transition-all ${f.priority === p.v ? `${p.cls} ring-2 ring-offset-1 ring-current` : "border-border hover:bg-muted/40"}`}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Patient name"><input className="input" value={f.patient} onChange={e => set("patient", e.target.value)} required /></Field>
            <Field label="Age"><input type="number" className="input" value={f.age} onChange={e => set("age", +e.target.value)} /></Field>
            <Field label="Bed type">
              <select className="input" value={f.bedType} onChange={e => set("bedType", e.target.value as any)}>
                <option>ICU</option><option>General</option><option>Pediatric</option><option>Emergency</option>
              </select>
            </Field>
            <Field label="Contact"><input className="input" value={f.contact} onChange={e => set("contact", e.target.value)} placeholder="+91 …" /></Field>
          </div>
          <Field label="Clinical notes"><textarea className="input min-h-[80px]" value={f.notes} onChange={e => set("notes", e.target.value)} /></Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.needsAmbulance} onChange={e => set("needsAmbulance", e.target.checked)} />
            Ambulance dispatch required
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-border hover:bg-muted text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-critical text-critical-foreground hover:bg-critical/90 text-sm font-medium inline-flex items-center gap-2">
              <Siren className="size-4" /> Dispatch
            </button>
          </div>
        </form>
        <style>{`.input{width:100%;padding:.5rem .75rem;border-radius:.5rem;background:var(--color-secondary);border:1px solid transparent;font-size:.875rem}.input:focus{outline:none;border-color:var(--color-ring)}`}</style>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span><div className="mt-1.5">{children}</div></label>;
}
