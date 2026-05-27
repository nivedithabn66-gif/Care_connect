import type { LucideIcon } from "lucide-react";

interface Props {
  label: string;
  value: string | number;
  icon: LucideIcon;
  delta?: string;
  tone?: "default" | "success" | "warning" | "critical" | "info";
  hint?: string;
}

const tones = {
  default: "bg-primary/10 text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-warning/15 text-warning",
  critical: "bg-critical/10 text-critical",
  info: "bg-info/10 text-info",
};

export function MetricCard({ label, value, icon: Icon, delta, tone = "default", hint }: Props) {
  return (
    <div className="rounded-xl bg-card border border-border p-5 shadow-soft hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="mt-2 text-3xl font-display font-bold tabular-nums">{value}</div>
          {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
        </div>
        <div className={`size-10 rounded-lg grid place-items-center ${tones[tone]}`}>
          <Icon className="size-5" />
        </div>
      </div>
      {delta && (
        <div className="mt-3 text-xs text-muted-foreground">
          <span className={tone === "critical" ? "text-critical" : "text-success"}>{delta}</span> vs last hour
        </div>
      )}
    </div>
  );
}
