import React, { useEffect, useState, useRef } from 'react';
import { Navigation, Clock, Route, Truck, ShieldAlert, Activity, MapPin, CheckCircle2, Phone } from "lucide-react";
import { api } from '@/services/api';
import { toast } from 'sonner';

const AmbulanceTracker = ({ user }) => {
  const [location, setLocation] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [status, setStatus] = useState('idle');
  const [isLoading, setIsLoading] = useState(true);
  const [isClient, setIsClient] = useState(false);
  const [Leaflet, setLeaflet] = useState(null);
  const [requests, setRequests] = useState([]);
  const [activeRequest, setActiveRequest] = useState(null);
  const [history, setHistory] = useState([]);

  const watchId = useRef(null);

  const fetchRequests = async () => {
    try {
      const res = await api.ambulance.pending();
      setRequests(res);
    } catch (err) { console.error(err); }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.ambulance.history();
      setHistory(res);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    setIsClient(true);
    if (typeof window !== 'undefined') {
      Promise.all([import('leaflet'), import('react-leaflet')]).then(([L, RL]) => {
        delete L.default.Icon.Default.prototype._getIconUrl;
        L.default.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
          iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
          shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        });
        const ambulanceIcon = L.default.divIcon({
          html: `<div class="bg-primary p-2 rounded-full shadow-glow text-white border-2 border-white animate-pulse"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="10" x="2" y="4" rx="2"/><path d="M10 8h4"/><path d="M12 6v4"/><path d="M18 14v4h2a2 2 0 0 0 2-2v-2h-4Z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg></div>`,
          className: 'custom-div-icon', iconSize: [34, 34], iconAnchor: [17, 17],
        });
        const hospitalIcon = L.default.divIcon({
          html: `<div class="bg-success p-2 rounded-full shadow-soft text-white border-2 border-white"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></div>`,
          className: 'hospital-icon', iconSize: [28, 28], iconAnchor: [14, 14],
        });
        setLeaflet({ L: L.default, ...RL, icons: { ambulanceIcon, hospitalIcon } });
      });
    }

    const initAmbulance = async () => {
      try {
        const amb = await api.ambulance.status(user.user_id);
        if (amb) {
          setStatus(amb.availability_status);
          if (amb.assigned_patient) {
            const activeDispatches = await api.ambulance.active();
            const activeReq = activeDispatches.find(r => r.request_id === amb.assigned_patient);
            if (activeReq) {
              setActiveRequest(activeReq);
            }
          }
        }
      } catch (err) {
        console.error("Failed to initialize ambulance status:", err);
      }
    };

    initAmbulance();

    if ("geolocation" in navigator) {
      watchId.current = navigator.geolocation.watchPosition(
        (pos) => {
          const coords = [pos.coords.latitude, pos.coords.longitude];
          setLocation(coords);
          setIsLoading(false);
          api.ambulance.updateLocation({ 
            ambulance_id: user.user_id, 
            current_latitude: coords[0], 
            current_longitude: coords[1] 
          });
        },
        () => { toast.error("Location denied"); setIsLoading(false); },
        { enableHighAccuracy: true }
      );
    }

    // Refresh requests
    const interval = setInterval(fetchRequests, 5000);
    fetchRequests();
    fetchHistory();
    return () => {
      if (watchId.current) navigator.geolocation.clearWatch(watchId.current);
      clearInterval(interval);
    };
  }, []);

  const handleAccept = async (req) => {
    try {
      await api.ambulance.accept(req.request_id, user.user_id);
      setActiveRequest(req);
      setStatus('busy');
      toast.success("Request accepted. Navigating to patient.");
      fetchRequests();
      fetchHistory();
    } catch (err) { toast.error("Failed to accept"); }
  };

  const handleComplete = async () => {
    if (!activeRequest) return;
    try {
      const res = await api.ambulance.complete(activeRequest.request_id);
      setActiveRequest(null);
      setStatus('available');
      toast.success("Trip completed. Record stored in history.");
      fetchRequests();
      fetchHistory();
    } catch (err) {
      try {
        const msg = err?.message || (err?.response && err.response?.data?.error) || "Failed to complete trip";
        toast.error(msg);
      } catch {
        toast.error("Failed to complete trip");
      }
    }
  };

  if (isLoading || !isClient || !Leaflet) return <div className="h-full grid place-items-center"><Activity className="animate-spin" /></div>;

  const { MapContainer, TileLayer, Marker, Popup, useMap, icons } = Leaflet;

  return (
    <div className="h-full flex flex-col lg:flex-row gap-6">
      <div className="flex-1 rounded-2xl overflow-hidden border border-border shadow-soft bg-card relative min-h-[450px]">
        {location && (
          <MapContainer center={location} zoom={15} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <Marker position={location} icon={icons.ambulanceIcon}><Popup>Your Location</Popup></Marker>
            {hospitals.map(h => (
              <Marker key={h.hospital_id} position={[h.latitude, h.longitude]} icon={icons.hospitalIcon}><Popup>{h.hospital_name}</Popup></Marker>
            ))}
          </MapContainer>
        )}
        <div className="absolute bottom-4 left-4 z-[400] flex flex-col gap-2">
           <div className="bg-card/90 backdrop-blur-md p-4 rounded-2xl border border-border shadow-soft">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Ambulance Status</div>
               <div className="flex gap-2">
                 {['available', 'busy', 'offline'].map(s => (
                   <button 
                     key={s} 
                     onClick={() => {
                       setStatus(s);
                       api.ambulance.updateStatus({ ambulance_id: user.user_id, availability_status: s });
                     }} 
                     className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase ${status === s ? 'bg-primary text-white' : 'bg-muted'}`}
                   >
                     {s}
                   </button>
                 ))}
               </div>

           </div>
        </div>
      </div>

      <div className="w-full lg:w-96 flex flex-col gap-4">
        {/* Active Trip Panel */}
        {activeRequest ? (
          <div className="p-6 rounded-2xl bg-primary text-white shadow-glow animate-in slide-in-from-right">
            <h3 className="text-xs font-bold uppercase tracking-widest opacity-80 mb-4">Active Mission</h3>
            <div className="space-y-4">
              <div>
                <div className="text-[10px] opacity-60 uppercase">Patient</div>
                <div className="font-bold text-lg">{activeRequest.patient_name}</div>
                {activeRequest.contact_number && (
                  <div className="flex items-center gap-1.5 mt-1 text-xs opacity-90">
                    <Phone className="size-3" />
                    {activeRequest.contact_number}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-white/10">
                <MapPin className="size-4" />
                <div className="text-xs truncate">{activeRequest.pickup_address}</div>
              </div>
              <button onClick={handleComplete} className="w-full py-3 rounded-xl bg-white text-primary font-bold hover:bg-white/90 transition-all">Mark as Completed</button>
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-card border border-border shadow-soft">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">Incoming Requests</h3>
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {requests.length === 0 ? (
                <div className="text-center py-8">
                  <div className="size-12 mx-auto rounded-full bg-muted flex items-center justify-center mb-3"><Clock className="size-5 text-muted-foreground" /></div>
                  <p className="text-xs text-muted-foreground">No pending requests</p>
                </div>
              ) : requests.map(r => (
                <div key={r.request_id} className="p-4 rounded-xl border border-border hover:bg-muted/30 transition-all group">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-bold text-sm">{r.patient_name}</div>
                      {r.contact_number && (
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground mt-0.5">
                          <Phone className="size-2.5" /> {r.contact_number}
                        </div>
                      )}
                    </div>
                    <div className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase ${r.priority_level === 'Critical' || r.emergency_level === 'Critical' ? 'bg-critical/10 text-critical' : 'bg-info/10 text-info'}`}>{r.priority_level || r.emergency_level}</div>
                  </div>
                  <div className="text-[10px] text-muted-foreground mb-3 line-clamp-1">{r.pickup_address}</div>
                  <button onClick={() => handleAccept(r)} className="w-full py-2 rounded-lg bg-primary text-white text-[10px] font-bold uppercase opacity-0 group-hover:opacity-100 transition-all">Accept Dispatch</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* History Panel */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-soft flex-1 overflow-hidden flex flex-col">
          <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">Recent History</h3>
          <div className="flex-1 overflow-y-auto space-y-3">
             <HistoryList history={history} />
          </div>
        </div>
      </div>
    </div>
  );
};

const HistoryList = ({ history }) => {
  if (history.length === 0) return <p className="text-[10px] text-muted-foreground text-center py-4">No completion records found</p>;

  return history.map(h => (
    <div key={h.request_id} className="p-3 rounded-xl bg-muted/20 border border-border/50 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
           <div className="size-6 rounded-lg bg-success/10 text-success grid place-items-center"><CheckCircle2 className="size-3" /></div>
           <div className="text-[10px] font-bold">ID: #{h.request_id}</div>
        </div>
        <div className="text-[8px] font-bold uppercase text-success bg-success/5 px-1.5 py-0.5 rounded-full border border-success/10">Completed</div>
      </div>
      
      <div className="space-y-1">
        <div className="text-xs font-bold">{h.patient_name}</div>
        <div className="text-[10px] text-muted-foreground flex items-center gap-1">
          <MapPin className="size-3" /> {h.pickup_address}
        </div>
      </div>

      <div className="pt-2 border-t border-border/30 flex items-center justify-between">
        <div className="text-[8px] text-muted-foreground uppercase flex items-center gap-1">
           <Truck className="size-2" /> Unit: {h.vehicle_number || h.ambulance_id || 'N/A'}
        </div>
        <div className="text-[8px] text-muted-foreground font-mono">
           {h.completed_at ? new Date(h.completed_at).toLocaleString() : 'Recently'}
        </div>
      </div>
    </div>
  ));
};

export default AmbulanceTracker;