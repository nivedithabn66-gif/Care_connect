import { MetricCard } from "@/components/metric-card";
import { ActivityFeed } from "@/components/activity-feed";
import { StatusBadge, statusFromAvailability } from "@/components/status-badge";
import { useAuth } from "@/context/auth-context";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { occupancyTrend } from "@/lib/mock-data";
import { Hospital, BedDouble, Truck, Siren, AlertTriangle, Activity, TrendingUp, Heart, CheckCircle2 } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { useEffect, useState } from "react";

function useTicker(initial: number) {
  const [v, setV] = useState(initial);
  useEffect(() => {
    const t = setInterval(() => setV(p => Math.max(0, p + (Math.random() > 0.5 ? 1 : -1))), 6000);
    return () => clearInterval(t);
  }, []);
  return v;
}

export default function StaffDashboard() {
  const { data: list = [], isLoading, error } = useQuery({
    queryKey: ["hospitals"],
    queryFn: async () => {
      const data = await api.hospitals.list() as any[];
      return data.map(h => {
        const icuTotal = h.icu_beds || 50;
        const icuAvailable = h.available_icu_beds || 0;
        const generalTotal = h.general_beds || 200;
        const generalAvailable = h.available_general_beds || 0;
        const status = h.status || statusFromAvailability(icuAvailable + generalAvailable, icuTotal + generalTotal);
        return {
          id: h.hospital_id?.toString() || h.id,
          name: h.hospital_name || h.name,
          address: h.address,
          city: h.city,
          phone: h.contact_number || h.phone,
          icuTotal,
          icuAvailable,
          generalTotal,
          generalAvailable,
          ambulancesTotal: h.ambulancesTotal || 10,
          ambulancesAvailable: h.ambulancesAvailable || 5,
          status
        };
      });
    }
  });

  const { data: analytics } = useQuery({
    queryKey: ["analytics"],
    queryFn: () => api.analytics.summary(),
    refetchInterval: 10000,
  });

  const totalIcu = list.reduce((acc, h) => acc + h.icuTotal, 0);
  const availIcu = list.reduce((acc, h) => acc + h.icuAvailable, 0);
  const totalGen = list.reduce((acc, h) => acc + h.generalTotal, 0);
  const availGen = list.reduce((acc, h) => acc + h.generalAvailable, 0);
  const totalAmb = list.reduce((acc, h) => acc + h.ambulancesTotal, 0);
  const availAmb = list.reduce((acc, h) => acc + h.ambulancesAvailable, 0);
  
  const totalBeds = totalIcu + totalGen;
  const availBeds = availIcu + availGen;
  const occupancy = totalBeds > 0 ? Math.round((1 - availBeds / totalBeds) * 100) : 0;
  
  const criticalHospitals = list.filter(h => h.status === "critical").length;

  const k = {
    hospitals: list.length,
    availIcu: availIcu,
    totalIcu: totalIcu,
    availGen: availGen,
    totalGen: totalGen,
    availAmb: availAmb,
    totalAmb: totalAmb,
    active: 3,
    critical: criticalHospitals,
    occupancy: occupancy,
    dispatched: (analytics as any)?.dispatched_ambulances || 0,
    completed: (analytics as any)?.completed_missions || 0,
  };

  const liveICU = availIcu;
  const liveAmb = availAmb;

  if (isLoading) return <div className="p-10 text-center text-muted-foreground">Syncing Dashboard data...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Operations overview</div>
          <h1 className="text-3xl font-display font-bold mt-1">Resource Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Live network health across {k.hospitals} facilities</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Activity className="size-4 text-success" />
          {new Date().toLocaleString()}
        </div>
      </div>

      {k.critical > 0 && (
        <div className="rounded-xl border border-critical/30 bg-critical/5 p-4 flex items-start gap-3">
          <div className="size-10 rounded-lg bg-critical/10 text-critical grid place-items-center pulse-ring">
            <AlertTriangle className="size-5" />
          </div>
          <div className="flex-1">
            <div className="font-semibold text-critical">Critical situation: {k.critical} hospital{k.critical > 1 ? "s" : ""} at critical capacity</div>
            <p className="text-sm text-muted-foreground mt-0.5">Please check bed/ICU allocations or redirect incoming emergencies.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Hospitals online" value={k.hospitals} icon={Hospital} tone="info" hint="All systems syncing" />
        <MetricCard label="ICU beds available" value={liveICU} icon={BedDouble} tone="success" delta="+2" hint={`of ${k.totalIcu} total`} />
        <MetricCard label="General beds" value={k.availGen} icon={Heart} tone="default" hint={`of ${k.totalGen} total`} />
        <MetricCard label="Ambulances ready" value={liveAmb} icon={Truck} tone="default" hint={`of ${k.totalAmb} fleet`} />
        <MetricCard label="Ambulances Dispatched" value={k.dispatched} icon={Siren} tone="warning" hint="Currently en-route" />
        <MetricCard label="Completed Missions" value={k.completed} icon={CheckCircle2} tone="success" hint="Successfully resolved" />
        <MetricCard label="Critical alerts" value={k.critical} icon={AlertTriangle} tone="critical" delta="-1" />
        <MetricCard label="Network occupancy" value={`${k.occupancy}%`} icon={TrendingUp} tone="warning" hint="Across all bed types" />
        <MetricCard label="Avg response" value="11.2m" icon={Activity} tone="success" delta="-0.4m" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl bg-card border border-border shadow-soft p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold">Occupancy trend (24h)</h3>
              <p className="text-xs text-muted-foreground">Percentage of capacity in use across bed types</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={occupancyTrend}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.52 0.14 220)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="oklch(0.52 0.14 220)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.65 0.16 155)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="oklch(0.65 0.16 155)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.78 0.16 75)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="oklch(0.78 0.16 75)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} stroke="var(--color-border)" />
              <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} stroke="var(--color-border)" />
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="ICU" stroke="oklch(0.52 0.14 220)" fill="url(#g1)" strokeWidth={2} />
              <Area type="monotone" dataKey="General" stroke="oklch(0.65 0.16 155)" fill="url(#g2)" strokeWidth={2} />
              <Area type="monotone" dataKey="Emergency" stroke="oklch(0.78 0.16 75)" fill="url(#g3)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <ActivityFeed />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl bg-card border border-border shadow-soft">
          <div className="p-5 border-b border-border">
            <h3 className="font-display font-semibold">Network status</h3>
            <p className="text-xs text-muted-foreground">Real-time bed & ambulance availability</p>
          </div>
          <div className="divide-y divide-border">
            {list.map(h => {
              const occ = Math.round((1 - (h.icuAvailable + h.generalAvailable) / (h.icuTotal + h.generalTotal)) * 100);
              return (
                <div key={h.id} className="p-4 flex items-center gap-4 hover:bg-muted/30">
                  <div className="size-10 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                    <Hospital className="size-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium truncate">{h.name}</span>
                      <StatusBadge status={h.status} />
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 truncate">{h.city} · {h.icuAvailable} ICU · {h.generalAvailable} general · {h.ambulancesAvailable} ambulances</div>
                  </div>
                  <div className="hidden sm:block w-32">
                    <div className="text-xs text-muted-foreground mb-1">Occupancy {occ}%</div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className={`h-full ${occ > 85 ? "bg-critical" : occ > 70 ? "bg-warning" : "bg-success"}`} style={{ width: `${occ}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl bg-card border border-border shadow-soft">
          <div className="p-5 border-b border-border">
            <h3 className="font-display font-semibold">Priority queue</h3>
            <p className="text-xs text-muted-foreground">Active emergency requests</p>
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            <LivePriorityQueue />
          </div>
        </div>
      </div>
    </div>
  );
}

function LivePriorityQueue() {
  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["emergency-requests"],
    queryFn: () => api.emergencyRequests.list() as Promise<any[]>,
    refetchInterval: 10000,
  });

  if (isLoading) return <div className="p-10 text-center text-xs text-muted-foreground">Syncing queue...</div>;
  if (requests.length === 0) return <div className="p-10 text-center text-xs text-muted-foreground">No active requests</div>;

  return (
    <ul className="divide-y divide-border">
      {requests.map((r: any) => {
        const priority = r.priority_level || r.emergency_level || 'Low';
        let badgeTone = 'default';
        if (priority === 'Critical') badgeTone = 'critical_p';
        else if (priority === 'High') badgeTone = 'warning';
        else if (priority === 'Medium') badgeTone = 'info';
        else if (priority === 'Low') badgeTone = 'success';
        
        return (
        <li key={r.request_id} className="p-4 hover:bg-muted/30">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-muted-foreground uppercase">Ref #{r.request_id}</span>
            <StatusBadge status={badgeTone} label={priority} />
          </div>
          <div className="mt-1.5 font-medium text-sm">{r.patient_name}</div>
          <div className="text-xs text-muted-foreground">Emergency Type: {r.required_bed_type || "Emergency"}</div>
          <div className="mt-2 flex items-center justify-between">
            <StatusBadge status={r.status} />
            <span className="text-[10px] text-muted-foreground font-mono">{new Date(r.created_at).toLocaleTimeString()}</span>
          </div>
        </li>
      )})}
    </ul>
  );
}

