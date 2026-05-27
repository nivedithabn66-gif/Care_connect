import { createFileRoute } from '@tanstack/react-router'
import AppLayout from "@/layouts/app-layout";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { occupancyTrend, dailyRequests, responseTimes } from "@/lib/mock-data";


export const Route = createFileRoute("/analytics")({
  head: () => ({ meta: [{ title: "Analytics — MedTrack OPS" }] }),
  component: () => <AppLayout><AnalyticsPage /></AppLayout>,
});

const COLORS = ["oklch(0.52 0.14 220)", "oklch(0.65 0.16 155)", "oklch(0.78 0.16 75)", "oklch(0.58 0.23 25)"];

function AnalyticsPage() {
  const { data: summary } = useQuery({ queryKey: ["analytics-summary"], queryFn: api.analytics.summary });
  const { data: hospitals = [] } = useQuery({ queryKey: ["hospitals-analytics"], queryFn: api.hospitals.list as any });

  const statusDist = ["available", "limited", "critical"].map((s, i) => ({
    name: s, value: hospitals.filter((h: any) => (h.status || "available") === s).length, color: ["oklch(0.65 0.16 155)", "oklch(0.78 0.16 75)", "oklch(0.58 0.23 25)"][i],
  }));


  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Insights</div>
        <h1 className="text-3xl font-display font-bold mt-1">Analytics & reports</h1>
        <p className="text-sm text-muted-foreground mt-1">Network performance, response times and capacity trends</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="ICU occupancy (24h)" subtitle="Live demand pattern">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={occupancyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="ICU" stroke={COLORS[0]} strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="General" stroke={COLORS[1]} strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Daily emergency requests" subtitle="By priority — last 7 days">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={dailyRequests}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="critical" stackId="a" fill={COLORS[3]} radius={[0, 0, 0, 0]} />
              <Bar dataKey="high" stackId="a" fill={COLORS[2]} />
              <Bar dataKey="medium" stackId="a" fill={COLORS[0]} />
              <Bar dataKey="low" stackId="a" fill={COLORS[1]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Avg ambulance response time (min)" subtitle="Weekly improvement trend">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={responseTimes}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="minutes" stroke={COLORS[0]} strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Network status distribution" subtitle="Hospitals by current status">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={statusDist} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={3}>
                {statusDist.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="rounded-xl bg-card border border-border shadow-soft overflow-hidden">
        <div className="p-5 border-b border-border">
          <h3 className="font-display font-semibold">Hospital performance</h3>
          <p className="text-xs text-muted-foreground">Capacity utilization across the network</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-3">Hospital</th>
                <th className="text-left px-4 py-3">City</th>
                <th className="text-center px-4 py-3">ICU util.</th>
                <th className="text-center px-4 py-3">Gen util.</th>
                <th className="text-center px-4 py-3">Ambulance util.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {hospitals.map((h: any) => {
                const icuT = h.icu_beds || 50;
                const icuA = h.available_icu_beds || 0;
                const genT = h.general_beds || 200;
                const genA = h.available_general_beds || 0;
                
                const icu = Math.round((1 - icuA / icuT) * 100);
                const gen = Math.round((1 - genA / genT) * 100);
                const amb = 40; // placeholder
                return (
                  <tr key={h.hospital_id}>
                    <td className="px-4 py-3 font-medium">{h.hospital_name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{h.city}</td>
                    <td className="px-4 py-3"><Bar2 v={icu} /></td>
                    <td className="px-4 py-3"><Bar2 v={gen} /></td>
                    <td className="px-4 py-3"><Bar2 v={amb} /></td>
                  </tr>
                );
              })}
            </tbody>

          </table>
        </div>
      </div>
    </div>
  );
}

const tooltipStyle = { background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 };

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-card border border-border shadow-soft p-5">
      <div className="mb-3">
        <h3 className="font-display font-semibold">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function Bar2({ v }: { v: number }) {
  const color = v > 85 ? "bg-critical" : v > 70 ? "bg-warning" : "bg-success";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden min-w-[60px]">
        <div className={`h-full ${color}`} style={{ width: `${v}%` }} />
      </div>
      <span className="text-xs tabular-nums w-8 text-right">{v}%</span>
    </div>
  );
}
