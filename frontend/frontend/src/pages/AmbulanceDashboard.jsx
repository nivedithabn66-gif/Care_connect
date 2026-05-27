import React from 'react';
import AmbulanceTracker from '@/components/AmbulanceTracker';
import NotificationBell from '@/components/NotificationBell';
import Chatbot from '@/components/Chatbot';
import { useAuth } from '@/context/auth-context';
import { Truck, ShieldAlert, Activity, Route } from 'lucide-react';

export default function AmbulanceDashboard() {
   const { user } = useAuth();

   return (
      <div className="h-[calc(100vh-8rem)] flex flex-col space-y-6 max-w-7xl mx-auto">
         {/* Header section */}
         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-4">
               <div className="size-12 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-glow">
                  <Truck className="size-6" />
               </div>
               <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-bold">Dispatch Cabin</div>
                  <h1 className="text-3xl font-display font-bold mt-1">Live Ambulance Tracking</h1>
                  <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-2">
                     <span className="size-2 rounded-full bg-success animate-pulse" />
                     Connected to Emergency OPS Grid · Unit ID: {user?.user_id || 'AMB-702'}
                  </p>
               </div>
            </div>
            <div className="flex items-center gap-3">
               <div className="hidden sm:flex flex-col text-right">
                  <div className="text-[10px] font-bold uppercase text-muted-foreground">Network Latency</div>
                  <div className="text-xs font-mono font-bold flex items-center justify-end gap-1.5">
                     <Activity className="size-3 text-success" /> 24ms
                  </div>
               </div>
               <NotificationBell user={user} />
            </div>
         </div>

         {/* Main Map Integration */}
         <div className="flex-1 min-h-0 bg-card rounded-3xl border border-border overflow-hidden shadow-soft p-2">
            <AmbulanceTracker user={user} />
         </div>

         {/* Quick Footer Stats */}
         <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 shrink-0">
            <div className="p-3 rounded-2xl bg-muted/30 border border-border flex items-center gap-3">
               <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <ShieldAlert className="size-4" />
               </div>
               <div className="min-w-0">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground truncate">Live Grid</div>
                  <div className="text-sm font-bold">Connected</div>
               </div>
            </div>
            <div className="p-3 rounded-2xl bg-muted/30 border border-border flex items-center gap-3">
               <div className="size-8 rounded-xl bg-success/10 text-success flex items-center justify-center">
                  <Activity className="size-4" />
               </div>
               <div className="min-w-0">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground truncate">GPS Signal</div>
                  <div className="text-sm font-bold text-success">Excellent</div>
               </div>
            </div>
            <div className="p-3 rounded-2xl bg-muted/30 border border-border flex items-center gap-3">
               <div className="size-8 rounded-xl bg-info/10 text-info flex items-center justify-center">
                  <Route className="size-4" />
               </div>
               <div className="min-w-0">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground truncate">Nav Engine</div>
                  <div className="text-sm font-bold">v4.0 Live</div>
               </div>
            </div>
         </div>


         <Chatbot user={user} />
      </div>
   );
}