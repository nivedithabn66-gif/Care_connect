import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import { Plus, Search, MapPin, Phone, Trash2, Hospital as HospitalIcon, ChevronRight, Edit2, X } from "lucide-react";
import { StatusBadge, statusFromAvailability } from "@/components/status-badge";
import { toast } from "sonner";
import { useState } from "react";


import { RoleGuard } from "@/components/role-guard";
import type { Hospital } from "@/lib/mock-data";

export const Route = createFileRoute("/hospitals")({
  head: () => ({ meta: [{ title: "Hospitals — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["staff", "admin"]}><HospitalsPage /></RoleGuard></AppLayout>,
});

function HospitalsPage() {
  const queryClient = useQueryClient();
  const { data: list = [], isLoading, error } = useQuery({
    queryKey: ["hospitals"],
    queryFn: async () => {
      const data = await api.hospitals.list() as any[];
      return data.map(h => ({
        id: h.hospital_id?.toString() || h.id,
        name: h.hospital_name || h.name,
        address: h.address,
        city: h.city,
        phone: h.contact_number || h.phone,
        icuTotal: h.icu_beds || h.icuTotal || 50,
        icuAvailable: h.available_icu_beds || h.icuAvailable || 0,
        generalTotal: h.general_beds || h.generalTotal || 200,
        generalAvailable: h.available_general_beds || h.generalAvailable || 0,
        ambulancesTotal: h.ambulancesTotal || 10,
        ambulancesAvailable: h.ambulancesAvailable || 5,
        status: h.status || statusFromAvailability((h.available_icu_beds || 0) + (h.available_general_beds || 0), (h.icu_beds || 50) + (h.general_beds || 200))
      })) as Hospital[];
    }
  });

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "available" | "limited" | "critical">("all");
  const [editing, setEditing] = useState<Hospital | null>(null);
  const [showNew, setShowNew] = useState(false);

  const filtered = list.filter(h =>
    (filter === "all" || h.status === filter) &&
    (h.name.toLowerCase().includes(q.toLowerCase()) || h.city.toLowerCase().includes(q.toLowerCase()))
  );

  const remove = async (id: string) => {
    try {
      await api.hospitals.remove(id);
      toast.success("Hospital removed");
      queryClient.invalidateQueries({ queryKey: ["hospitals"] });
    } catch (e) {
      toast.error("Failed to remove hospital");
    }
  };

  const save = async (h: Hospital) => {
    try {
      if (editing) {
        await api.hospitals.update(h.id, h);
      } else {
        await api.hospitals.create(h);
      }
      toast.success(editing ? "Hospital updated" : "Hospital added");
      queryClient.invalidateQueries({ queryKey: ["hospitals"] });
      setEditing(null); setShowNew(false);
    } catch (e) {
      const msg = (e as any)?.message || "Failed to save hospital";
      toast.error(msg);
    }
  };

  if (isLoading) return <div className="p-10 text-center">Loading hospitals...</div>;
  if (error) return <div className="p-10 text-center text-critical">Error loading hospitals.</div>;


  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Network</div>
          <h1 className="text-3xl font-display font-bold mt-1">Hospital management</h1>
          <p className="text-sm text-muted-foreground mt-1">{filtered.length} of {list.length} facilities</p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium">
          <Plus className="size-4" /> Add hospital
        </button>
      </div>

      {/* Toolbar */}
      <div className="rounded-xl bg-card border border-border p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by hospital or city…"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-secondary text-sm border border-transparent focus:border-ring focus:outline-none" />
        </div>
        <div className="flex gap-1 bg-secondary rounded-lg p-1">
          {(["all", "available", "limited", "critical"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${filter === f ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground"}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-card border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">Hospital</th>
                <th className="text-left px-4 py-3 hidden md:table-cell">Location</th>
                <th className="text-center px-4 py-3">ICU</th>
                <th className="text-center px-4 py-3">General</th>
                <th className="text-center px-4 py-3 hidden sm:table-cell">Ambulance</th>
                <th className="text-center px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(h => (
                <tr key={h.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                        <HospitalIcon className="size-4" />
                      </div>
                      <div>
                        <div className="font-medium">{h.name}</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="size-3" />{h.phone}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <div className="text-sm">{h.city}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="size-3" />{h.address}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`font-semibold ${h.icuAvailable / h.icuTotal < 0.15 ? "text-critical" : ""}`}>{h.icuAvailable}</span>
                    <span className="text-muted-foreground">/{h.icuTotal}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-semibold">{h.generalAvailable}</span>
                    <span className="text-muted-foreground">/{h.generalTotal}</span>
                  </td>
                  <td className="px-4 py-3 text-center hidden sm:table-cell">
                    <span className="font-semibold">{h.ambulancesAvailable}</span>
                    <span className="text-muted-foreground">/{h.ambulancesTotal}</span>
                  </td>
                  <td className="px-4 py-3 text-center"><StatusBadge status={h.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button onClick={() => setEditing(h)} className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-primary" aria-label="Edit"><Edit2 className="size-4" /></button>
                      <button onClick={() => remove(h.id)} className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-critical" aria-label="Delete"><Trash2 className="size-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12 text-muted-foreground">No hospitals match your filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(editing || showNew) && (
        <HospitalModal hospital={editing} onClose={() => { setEditing(null); setShowNew(false); }} onSave={save} />
      )}
    </div>
  );
}

function HospitalModal({ hospital, onClose, onSave }: { hospital: Hospital | null; onClose: () => void; onSave: (h: Hospital) => void }) {
  const blank: Hospital = {
    id: `H${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    name: "", address: "", city: "", phone: "", lat: 20, lng: 78,
    icuTotal: 50, icuAvailable: 10, generalTotal: 200, generalAvailable: 50,
    ambulancesTotal: 10, ambulancesAvailable: 5, status: "available",
  };
  const [form, setForm] = useState<Hospital>(hospital ?? blank);
  const set = <K extends keyof Hospital>(k: K, v: Hospital[K]) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4" onClick={onClose}>
      <div className="bg-card border border-border rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h3 className="font-display font-semibold text-lg">{hospital ? "Edit hospital" : "Add hospital"}</h3>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-muted"><X className="size-4" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); if (!form.name) return toast.error("Name required"); onSave(form); }} className="p-5 grid grid-cols-2 gap-4">
          <Field label="Name" className="col-span-2"><input className="input" value={form.name} onChange={e => set("name", e.target.value)} required /></Field>
          <Field label="City"><input className="input" value={form.city} onChange={e => set("city", e.target.value)} /></Field>
          <Field label="Phone"><input className="input" value={form.phone} onChange={e => set("phone", e.target.value)} /></Field>
          <Field label="Address" className="col-span-2"><input className="input" value={form.address} onChange={e => set("address", e.target.value)} /></Field>
          <Field label="ICU available"><input type="number" className="input" value={form.icuAvailable} onChange={e => set("icuAvailable", +e.target.value)} /></Field>
          <Field label="ICU total"><input type="number" className="input" value={form.icuTotal} onChange={e => set("icuTotal", +e.target.value)} /></Field>
          <Field label="General available"><input type="number" className="input" value={form.generalAvailable} onChange={e => set("generalAvailable", +e.target.value)} /></Field>
          <Field label="General total"><input type="number" className="input" value={form.generalTotal} onChange={e => set("generalTotal", +e.target.value)} /></Field>
          <Field label="Ambulances available"><input type="number" className="input" value={form.ambulancesAvailable} onChange={e => set("ambulancesAvailable", +e.target.value)} /></Field>
          <Field label="Ambulances total"><input type="number" className="input" value={form.ambulancesTotal} onChange={e => set("ambulancesTotal", +e.target.value)} /></Field>
          <div className="col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-border hover:bg-muted text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium">Save</button>
          </div>
        </form>
        <style>{`.input{width:100%;padding:.5rem .75rem;border-radius:.5rem;background:var(--color-secondary);border:1px solid transparent;font-size:.875rem}.input:focus{outline:none;border-color:var(--color-ring)}`}</style>
      </div>
    </div>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
