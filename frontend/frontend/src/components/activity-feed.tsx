import { activityFeed } from "@/lib/mock-data";
import { Activity, AlertTriangle, BedDouble, Truck, Bell, Sparkles } from "lucide-react";

const iconMap = {
  alert: AlertTriangle,
  dispatch: Truck,
  "bed-update": BedDouble,
  request: Bell,
  system: Sparkles,
} as const;

const sevColor = {
  critical: "text-critical bg-critical/10",
  warning: "text-warning bg-warning/15",
  success: "text-success bg-success/10",
  info: "text-info bg-info/10",
} as const;

function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

export function ActivityFeed() {
  return (
    <div className="rounded-xl bg-card border border-border shadow-soft">
      <div className="flex items-center justify-between p-5 border-b border-border">
        <div className="flex items-center gap-2">
          <Activity className="size-4 text-primary" />
          <h3 className="font-display font-semibold">Live activity</h3>
        </div>
        <span className="text-xs text-muted-foreground">Updated continuously</span>
      </div>
      <ul className="divide-y divide-border max-h-[420px] overflow-y-auto">
        {activityFeed.map(e => {
          const Icon = iconMap[e.type];
          const sev = sevColor[e.severity ?? "info"];
          return (
            <li key={e.id} className="p-4 flex gap-3 hover:bg-muted/40 transition-colors">
              <div className={`size-9 rounded-lg grid place-items-center shrink-0 ${sev}`}>
                <Icon className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm">{e.message}</p>
                <div className="text-xs text-muted-foreground mt-0.5 flex gap-2">
                  {e.hospital && <span>{e.hospital}</span>}
                  <span>•</span>
                  <span>{timeAgo(e.timestamp)}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
