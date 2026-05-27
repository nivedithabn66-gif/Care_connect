import { createFileRoute, Link } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/services/api";
import { RoleGuard } from "@/components/role-guard";
import { useState, useEffect } from "react";
import { CalendarPlus, Stethoscope, Clock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/auth-context";



export const Route = createFileRoute("/book-appointment")({
  head: () => ({ meta: [{ title: "Book Appointment — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["patient"]}><Book /></RoleGuard></AppLayout>,
});

const departments = ["General Medicine", "Cardiology", "Orthopedics", "Pediatrics", "Neurology", "Oncology"];

function Book() {
  const { user } = useAuth();
  const { data: hospitals = [] } = useQuery({ queryKey: ["hospitals-book"], queryFn: api.hospitals.list as any });
  const [hospital, setHospital] = useState("");
  const [dept, setDept] = useState(departments[0]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("10:00");
  const [reason, setReason] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (hospitals.length > 0 && !hospital) setHospital(hospitals[0].hospital_id);
  }, [hospitals]);

  const bookMutation = useMutation({
    mutationFn: (data: any) => api.appointments.create(data),
    onSuccess: () => {
      setDone(true);
      toast.success("Appointment booked!", { description: "Confirmation pushed to your appointment tracker." });
    }
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return toast.error("Please pick a date");
    const h = hospitals.find((x: any) => x.hospital_id.toString() === hospital.toString());
    bookMutation.mutate({
      patient_id: user?.user_id || 0,
      patient_name: user?.name || "Patient",
      patient_email: user?.email || "",
      patient_phone: user?.phone || "N/A",
      hospital_id: hospital,
      hospital_name: h?.hospital_name || "Unknown Hospital",
      department: dept,
      symptoms: reason || "Routine checkup",
      appointment_date: date,
      appointment_time: time,
      emergency_level: "Low",
      notes: reason
    });
  };


  if (done) {
    const h = hospitals.find((x: any) => x.hospital_id.toString() === hospital.toString());
    return (
      <div className="max-w-xl mx-auto rounded-2xl bg-card border border-border shadow-soft p-8 text-center mt-8">
        <div className="size-14 mx-auto rounded-full bg-success/10 text-success grid place-items-center"><CheckCircle2 className="size-7" /></div>
        <h2 className="mt-4 font-display text-2xl font-bold">Appointment confirmed</h2>
        <p className="text-sm text-muted-foreground mt-2">{dept} at <b>{h?.hospital_name || "Unknown"}</b> on {date} at {time}.</p>
        <div className="flex gap-3 justify-center mt-6">
          <Link to="/my-appointments" className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm">View status</Link>
          <button onClick={() => setDone(false)} className="px-4 py-2 rounded-md border border-border text-sm">Book another</button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Care portal</div>
        <h1 className="text-3xl font-display font-bold mt-1">Book Appointment</h1>
        <p className="text-sm text-muted-foreground mt-1">Choose a hospital, department and time that works for you</p>
      </div>

      <form onSubmit={submit} className="rounded-2xl bg-card border border-border shadow-soft p-6 space-y-5">
        <Field label="Hospital">
          <select value={hospital} onChange={e => setHospital(e.target.value)} className="input">
            {hospitals.map((h: any) => <option key={h.hospital_id} value={h.hospital_id}>{h.hospital_name} — {h.city}</option>)}
          </select>
        </Field>
        <Field label="Department">
          <select value={dept} onChange={e => setDept(e.target.value)} className="input">
            {departments.map(d => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Date"><input type="date" value={date} onChange={e => setDate(e.target.value)} className="input" /></Field>
          <Field label="Time"><input type="time" value={time} onChange={e => setTime(e.target.value)} className="input" /></Field>
        </div>
        <Field label="Reason for visit (optional)">
          <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} className="input" placeholder="Brief description of symptoms..." />
        </Field>
        <button type="submit" className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 inline-flex items-center justify-center gap-2"><CalendarPlus className="size-4" /> Confirm booking</button>
      </form>

      <style>{`.input { width: 100%; padding: 0.625rem 0.75rem; border-radius: 0.5rem; background: var(--color-secondary); border: 1px solid transparent; font-size: 0.875rem; }
      .input:focus { outline: none; border-color: var(--color-ring); }`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}
