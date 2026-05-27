import type { HospitalStatus } from "@/lib/mock-data";

const map: Record<string, string> = {
  available: "bg-success/10 text-success border-success/30",
  limited: "bg-warning/15 text-warning border-warning/30",
  critical: "bg-critical/10 text-critical border-critical/30",
  pending: "bg-info/10 text-info border-info/30",
  assigned: "bg-primary/10 text-primary border-primary/30",
  "en-route": "bg-warning/15 text-warning border-warning/30",
  completed: "bg-success/10 text-success border-success/30",
  cancelled: "bg-muted text-muted-foreground border-border",
  dispatched: "bg-warning/15 text-warning border-warning/30",
  maintenance: "bg-muted text-muted-foreground border-border",
  critical_p: "bg-critical text-critical-foreground border-critical",
  high: "bg-warning/15 text-warning border-warning/30",
  medium: "bg-info/10 text-info border-info/30",
  low: "bg-muted text-muted-foreground border-border",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const cls = map[status] || "bg-muted text-muted-foreground border-border";
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${cls}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {label || status.replace("-", " ")}
    </span>
  );
}

export function statusFromAvailability(avail: number, total: number): HospitalStatus {
  const r = avail / total;
  if (r > 0.25) return "available";
  if (r > 0.1) return "limited";
  return "critical";
}
