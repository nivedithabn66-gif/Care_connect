import React from 'react';
import { Hospital, MapPin, Phone, BedDouble, Shield, Wind } from 'lucide-react';
import { StatusBadge } from '@/components/status-badge';

const NearbyHospitalCards = ({ hospitals, onBookAppointment }) => {
  if (!hospitals || hospitals.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-muted/30 rounded-2xl border-2 border-dashed border-border">
        <Hospital className="size-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground">No nearby hospitals found within selected range.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
      {hospitals.map((hospital) => {
        const isLive = hospital.is_live || hospital.source === 'osm' || hospital.source === 'osm_api';
        return (
        <div key={hospital.hospital_id || hospital.id} className="group relative bg-card rounded-2xl border border-border p-5 shadow-soft hover:shadow-glow transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="size-12 rounded-xl bg-primary/10 text-primary grid place-items-center">
              <Hospital className="size-6" />
            </div>
              <div className="flex flex-col items-end gap-1.5">
              <StatusBadge status={hospital.emergency_status?.toLowerCase() || 'available'} />
              {hospital.source === 'mock' ? (
                <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800">Demo</span>
              ) : (
                <span className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isLive 
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' 
                    : 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'
                }`}>
                  {isLive ? '🌐 Live' : '🏥 DB'}
                </span>
              )}
            </div>
          </div>

          <h3 className="text-lg font-display font-bold truncate mb-1">{hospital.hospital_name}</h3>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
            <MapPin className="size-3.5" />
            <span>{hospital.distance_km?.toFixed(1)} km away · {hospital.city}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-5">
            <Stat icon={BedDouble} label="General" value={hospital.available_general_beds} total={hospital.total_general_beds} color="text-info" />
            <Stat icon={Shield} label="ICU" value={hospital.available_icu_beds} total={hospital.total_icu_beds} color="text-critical" />
            <Stat icon={Wind} label="Oxygen" value={hospital.available_oxygen_beds} total={hospital.total_oxygen_beds} color="text-success" />
            <div className="flex flex-col p-2.5 rounded-lg bg-muted/50 border border-border">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
                <Phone className="size-3" />
                <span>Contact</span>
              </div>
              <span className="text-xs font-mono font-bold truncate">{hospital.contact_number || 'N/A'}</span>
            </div>
          </div>

          <button
            onClick={() => onBookAppointment(hospital)}
            className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all shadow-soft flex items-center justify-center gap-2"
          >
            Book Appointment
          </button>
        </div>
        );
      })}
    </div>
  );
};

const Stat = ({ icon: Icon, label, value, total, color }) => (
  <div className="flex flex-col p-2.5 rounded-lg bg-muted/50 border border-border">
    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
      <Icon className={`size-3 ${color}`} />
      <span>{label}</span>
    </div>
    <div className="flex items-baseline gap-1">
      <span className={`text-sm font-bold ${color}`}>{value || 0}</span>
      <span className="text-[10px] text-muted-foreground">/ {total || 0}</span>
    </div>
  </div>
);

export default NearbyHospitalCards;