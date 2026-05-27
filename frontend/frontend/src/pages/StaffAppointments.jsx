import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, XCircle, User, Calendar, Clock, 
  AlertCircle, Phone, Mail, Filter, Search, RefreshCw, Hospital 
} from "lucide-react";
import NotificationBell from '@/components/NotificationBell';
import Chatbot from '@/components/Chatbot';
import { useAuth } from '@/context/auth-context';
import { api } from '@/services/api';
import { toast } from 'sonner';

const StaffAppointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('All');

  const fetchAppointments = async () => {
    setIsLoading(true);
    try {
      const response = await api.appointments.pending();
      setAppointments(response);
    } catch (err) {
      console.error("Fetch failed:", err);
      toast.error("Failed to load appointment requests.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchAppointments();
      // Auto refresh every 30 seconds
      const interval = setInterval(fetchAppointments, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);


  const handleAction = async (id, action) => {
    try {
      if (action === 'approve') {
        await api.appointments.approve(id);
        toast.success("Appointment Approved");
      } else {
        await api.appointments.reject(id);
        toast.error("Appointment Rejected");
      }
      // Refresh list after action
      fetchAppointments();
    } catch (err) {
      console.error("Action failed:", err);
      const msg = err.response?.data?.error || err.message || "Unknown error";
      toast.error(`Failed to ${action} appointment: ${msg}`);
    }
  };



  const filtered = filter === 'All' 
    ? appointments 
    : appointments.filter(a => a.emergency_level === filter);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-bold">Clinical Operations</div>
          <h1 className="text-3xl font-display font-bold mt-1">Appointment Requests</h1>
          <p className="text-sm text-muted-foreground mt-1">Review and manage incoming patient requests for your facility.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchAppointments}
            className="p-2.5 rounded-xl bg-secondary hover:bg-muted transition-all active:rotate-180 duration-500"
            title="Refresh list"
          >
            <RefreshCw className={`size-5 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <NotificationBell user={user} />
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
        <Filter className="size-4 text-muted-foreground mr-2 shrink-0" />
        {['All', 'Critical', 'High', 'Medium', 'Low'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
              filter === f 
              ? 'bg-primary text-primary-foreground shadow-sm' 
              : 'bg-card border border-border text-muted-foreground hover:border-primary/30'
            }`}
          >
            {f} {f !== 'All' && `(${appointments.filter(a => a.emergency_level === f).length})`}
          </button>
        ))}
      </div>

      {/* Appointment Grid */}
      {isLoading && appointments.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-64 bg-muted rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-20 bg-muted/20 rounded-3xl border-2 border-dashed border-border text-center">
           <div className="size-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <CheckCircle2 className="size-8 text-muted-foreground" />
           </div>
           <h3 className="text-xl font-display font-bold text-foreground">All caught up!</h3>
           <p className="text-sm text-muted-foreground mt-2 max-w-xs">There are no pending {filter !== 'All' ? filter.toLowerCase() : ''} appointment requests at this time.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((apt) => (
            <div 
              key={apt.appointment_id} 
              className="bg-card border border-border rounded-2xl overflow-hidden shadow-soft hover:shadow-glow transition-all duration-300 flex flex-col group"
            >
              <div className={`h-1.5 w-full ${
                apt.emergency_level === 'Critical' ? 'bg-critical' :
                apt.emergency_level === 'High' ? 'bg-warning' :
                'bg-primary'
              }`} />
              
              <div className="p-5 flex-1 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                      {apt.patient_name?.[0] || 'P'}
                    </div>
                    <div>
                      <div className="font-display font-bold text-lg leading-tight mb-1">{apt.patient_name}</div>
                      <div className="flex flex-col gap-1">
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                          <Mail className="size-3 text-primary" /> {apt.patient_email || 'No email provided'}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Hospital className="size-3 text-primary" /> {apt.hospital_name || 'General Facility'}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-bold uppercase tracking-wider mt-0.5">
                          <AlertCircle className={`size-3 ${apt.emergency_level === 'Critical' ? 'text-critical' : 'text-muted-foreground'}`} />
                          {apt.emergency_level} Priority
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Ref ID</div>
                    <div className="text-xs font-mono font-bold">#{apt.appointment_id}</div>
                  </div>
                </div>

                <div className="space-y-2 p-3 rounded-xl bg-muted/30 border border-border/50">
                   <div className="flex items-center gap-2 text-xs">
                      <Calendar className="size-3.5 text-primary" />
                      <span className="font-semibold">{new Date(apt.appointment_date).toLocaleDateString()}</span>
                   </div>
                   <div className="flex items-center gap-2 text-xs">
                      <Clock className="size-3.5 text-primary" />
                      <span className="font-semibold">{apt.appointment_time}</span>
                   </div>
                </div>

                <div className="space-y-1">
                   <div className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground flex items-center gap-1.5">
                      <User className="size-3" /> Symptoms
                   </div>
                   <p className="text-xs leading-relaxed line-clamp-3 bg-secondary/50 p-2 rounded-lg italic">
                     "{apt.symptoms || 'No description provided'}"
                   </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                   <div className="flex flex-col">
                      <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-tighter">Contact</span>
                      <span className="text-xs font-semibold flex items-center gap-1 truncate"><Phone className="size-2.5" /> {apt.patient_phone || 'N/A'}</span>
                   </div>
                   <div className="flex flex-col">
                      <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-tighter">Email</span>
                      <span className="text-xs font-semibold flex items-center gap-1 truncate"><Mail className="size-2.5" /> {apt.patient_email || 'N/A'}</span>
                   </div>
                </div>
              </div>

              <div className="p-4 border-t border-border bg-muted/20 grid grid-cols-2 gap-3">
                 <button
                   onClick={() => handleAction(apt.appointment_id, 'reject')}
                   className="px-3 py-1.5 rounded-lg bg-critical text-critical-foreground text-[10px] font-bold uppercase tracking-wider hover:bg-critical/90 transition-colors"
                 >
                   Reject
                 </button>
                 <button
                   onClick={() => handleAction(apt.appointment_id, 'approve')}
                   className="px-3 py-1.5 rounded-lg bg-success text-success-foreground text-[10px] font-bold uppercase tracking-wider hover:bg-success/90 transition-colors"
                 >
                   Approve
                 </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Chatbot user={user} />
    </div>
  );
};

export default StaffAppointments;