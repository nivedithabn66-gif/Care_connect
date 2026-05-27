import React from 'react';
import { LayoutDashboard, Hospital, BarChart3, Users, Settings, Plus, Activity, Bell } from "lucide-react";
import NotificationBell from '@/components/NotificationBell';
import Chatbot from '@/components/Chatbot';
import { useAuth } from '@/context/auth-context';
import { Link } from '@tanstack/react-router';

export default function AdminDashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-bold">System Administration</div>
          <h1 className="text-3xl font-display font-bold mt-1">Admin Control Center</h1>
          <p className="text-sm text-muted-foreground mt-1">Global oversight of hospitals, bed capacity, and network health.</p>
        </div>
        <div className="flex items-center gap-3">
          <NotificationBell user={user} />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Hospitals" value="6" delta="+1 this month" icon={Hospital} color="text-primary" />
        <KpiCard label="Total Beds" value="1,840" delta="82% Occupancy" icon={Activity} color="text-success" />
        <KpiCard label="Active Users" value="24" icon={Users} color="text-info" />
        <KpiCard label="System Health" value="99.9%" icon={Settings} color="text-warning" />
      </div>

      {/* Admin Actions */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
           <div className="p-6 bg-card border border-border rounded-3xl shadow-soft">
              <div className="flex items-center justify-between mb-6">
                 <h3 className="text-lg font-display font-bold">Network Analytics</h3>
                 <Link to="/analytics" className="text-xs text-primary font-bold hover:underline">Full Report</Link>
              </div>
              <div className="h-64 flex items-center justify-center bg-muted/20 rounded-2xl border border-dashed border-border">
                 <div className="text-center">
                    <BarChart3 className="size-10 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground italic">Interactive analytics visualization would be rendered here.</p>
                 </div>
              </div>
           </div>

           <div className="p-6 bg-card border border-border rounded-3xl shadow-soft">
              <div className="flex items-center justify-between mb-6">
                 <h3 className="text-lg font-display font-bold">Hospital Management</h3>
                 <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-all">
                    <Plus className="size-4" /> Add Hospital
                 </button>
              </div>
              <div className="space-y-3">
                 {['Apollo Central', 'Fortis Memorial', 'AIIMS New Delhi'].map((h, i) => (
                   <div key={h} className="p-4 flex items-center justify-between bg-muted/30 rounded-2xl border border-border/50 group hover:border-primary/30 transition-all">
                      <div className="flex items-center gap-4">
                         <div className="size-10 rounded-xl bg-card border border-border flex items-center justify-center font-bold text-primary">
                            {h[0]}
                         </div>
                         <div>
                            <div className="text-sm font-bold">{h}</div>
                            <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Facility Active · 24/7 Monitoring</div>
                         </div>
                      </div>
                      <Link to="/hospitals" className="size-8 rounded-lg bg-card border border-border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <Settings className="size-4 text-muted-foreground" />
                      </Link>
                   </div>
                 ))}
              </div>
           </div>
        </div>

        <div className="space-y-6">
           <div className="p-6 bg-primary text-primary-foreground rounded-3xl shadow-glow relative overflow-hidden group">
              <div className="absolute -bottom-6 -right-6 size-32 bg-white/10 rounded-full blur-2xl group-hover:scale-110 transition-transform" />
              <h3 className="text-sm font-bold uppercase tracking-wider opacity-80 mb-4">System Insights</h3>
              <div className="space-y-4 relative z-10">
                 <InsightRow label="Avg Response Time" value="11.2 min" status="stable" />
                 <InsightRow label="Critical Capacity" value="94%" status="warning" />
                 <InsightRow label="Ambulance Up-time" value="98.4%" status="stable" />
              </div>
              <button className="w-full mt-6 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 transition-all text-xs font-bold uppercase tracking-widest border border-white/20">
                 Download Audit Log
              </button>
           </div>

           <div className="p-6 bg-card border border-border rounded-3xl shadow-soft">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Recent Alerts</h3>
              <div className="space-y-4">
                 {[
                   { msg: 'System maintenance scheduled', time: '2h ago' },
                   { msg: 'New hospital node registered', time: '5h ago' },
                   { msg: 'Global bed sync successful', time: '12h ago' },
                 ].map((a, i) => (
                   <div key={i} className="flex gap-3">
                      <div className="size-2 rounded-full bg-primary mt-1.5 shrink-0" />
                      <div>
                         <div className="text-xs font-bold">{a.msg}</div>
                         <div className="text-[10px] text-muted-foreground">{a.time}</div>
                      </div>
                   </div>
                 ))}
              </div>
           </div>
        </div>
      </div>

      <Chatbot user={user} />
    </div>
  );
}

const KpiCard = ({ label, value, delta, icon: Icon, color }) => (
  <div className="p-5 bg-card border border-border rounded-3xl shadow-soft">
    <div className={`size-10 rounded-xl bg-muted flex items-center justify-center mb-4 ${color}`}>
      <Icon className="size-5" />
    </div>
    <div className="text-2xl font-display font-bold leading-tight">{value}</div>
    <div className="text-xs text-muted-foreground font-medium">{label}</div>
    {delta && <div className="text-[9px] font-bold text-success mt-1 uppercase tracking-tighter">{delta}</div>}
  </div>
);

const InsightRow = ({ label, value, status }) => (
  <div className="flex items-center justify-between">
    <span className="text-xs opacity-80">{label}</span>
    <div className="flex items-center gap-2">
       <span className="text-sm font-bold">{value}</span>
       <div className={`size-1.5 rounded-full ${status === 'warning' ? 'bg-warning' : 'bg-success'}`} />
    </div>
  </div>
);
