import React, { useState, useEffect } from 'react';
import { ShieldAlert, MapPin, PhoneCall, Siren, CalendarPlus, Search, Compass, Info } from "lucide-react";
import NearbyHospitalCards from '@/components/NearbyHospitalCards';
import AppointmentModal from '@/components/AppointmentModal';
import AmbulanceModal from '@/components/AmbulanceModal';
import NotificationBell from '@/components/NotificationBell';
import Chatbot from '@/components/Chatbot';
import { useAuth } from '@/context/auth-context';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { hospitals as mockHospitals } from '@/lib/mock-data';
import { calculateDistance } from '@/lib/distance';

export default function PatientDashboard() {
  const { user } = useAuth();
  const [hospitals, setHospitals] = useState([]);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAmbulanceModalOpen, setIsAmbulanceModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [location, setLocation] = useState(null);
  const [radius, setRadius] = useState(20);

  useEffect(() => {
    if (!user) return;

    if ("geolocation" in navigator) {
      setIsLoading(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = { lat: position.coords.latitude, lng: position.coords.longitude };
          setLocation(coords);
        },
        (error) => {
          console.error("Location error:", error);
          if (error.code === error.PERMISSION_DENIED) {
            toast.error("Location access is required to find nearby hospitals.");
          } else {
            toast.error("Location access is required to find nearby hospitals.");
          }
          setLocation(null);
          setIsLoading(false);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    } else {
      toast.error("Location access is required to find nearby hospitals.");
      setLocation(null);
    }
  }, [user]);

  useEffect(() => {
    if (location) {
      fetchNearbyHospitals(location.lat, location.lng, radius);
    } else {
      setHospitals([]);
      setIsLoading(false);
    }
  }, [location, radius]);

  const fetchNearbyHospitals = async (lat, lng, searchRadius) => {
    setIsLoading(true);
    try {
      const response = await api.hospitals.nearby(lat, lng, searchRadius);
      const fetched = response.hospitals || response;
      if (fetched.length > 0) {
        setHospitals(fetched);
      } else {
        setHospitals([]);
        toast.info("No live hospitals found within this radius. Try expanding the search range.");
      }
    } catch (err) {
      console.error("Failed to fetch live hospitals:", err);
      toast.error("Network issue. Unable to fetch nearby hospitals right now.");
      setHospitals([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookAppointment = (hospital) => {
    setSelectedHospital(hospital);
    setIsModalOpen(true);
  };

  const handleSubmitAmbulance = async (formData) => {
    try {
      await api.ambulance.request(formData);
      toast.success("Ambulance Dispatched", {
        description: "Emergency unit is on its way.",
      });
      setIsAmbulanceModalOpen(false);
    } catch (err) {
      console.error("Booking error:", err);
      toast.error("Failed to request ambulance.");
    }
  };

  const handleSubmitAppointment = async (formData) => {
    try {
      // Build the appointment payload
      const payload = {
        patient_id: user.user_id,
        patient_name: user.name,
        patient_email: user.email,
        hospital_id: selectedHospital.hospital_id,
        hospital_name: selectedHospital.hospital_name,
        ...formData,
      };

      // If this is a live-discovered (OSM) hospital, include osm_data
      // so the backend can persist it on first booking
      if (selectedHospital.is_live && selectedHospital.osm_data) {
        payload.osm_data = selectedHospital.osm_data;
      }

      await api.appointments.create(payload);
      toast.success("Appointment Requested", {
        description: "Your request has been sent to " + selectedHospital.hospital_name,
      });
      setIsModalOpen(false);
    } catch (err) {
      console.error("Booking error:", err);
      toast.error("Failed to submit request.");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20">
      {/* Header section with Notification Bell */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-bold">Patient Portal</div>
          <h1 className="text-3xl font-display font-bold mt-1">Hello, {user?.name || 'User'} 👋</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your health and emergency requests from one place.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-success/10 border border-success/20 text-[10px] font-bold text-success uppercase tracking-wider">
            <span className="size-2 rounded-full bg-success animate-pulse" />
            Grid Active
          </div>
          <NotificationBell user={user} />
        </div>
      </div>

      {/* Hero Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <QuickAction 
          icon={CalendarPlus} 
          label="Book Appointment" 
          desc="Schedule clinical care"
          onClick={() => {
            const el = document.getElementById('hospital-grid');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
        <QuickAction icon={MapPin} label="Find Hospitals" desc="Live bed availability" active />
        <QuickAction icon={PhoneCall} label="Ambulance" desc="Emergency transport" color="bg-info" onClick={() => setIsAmbulanceModalOpen(true)} />
        <QuickAction icon={Siren} label="SOS Emergency" desc="Critical escalation" color="bg-critical" pulse onClick={() => setIsAmbulanceModalOpen(true)} />
      </div>

      {/* Main Content: Nearby Hospital Suggestions */}
      <div id="hospital-grid" className="space-y-4 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-display font-bold flex items-center gap-2">
              <Compass className="size-6 text-primary" />
              Nearby Hospital Suggestions
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Top recommendations based on your current location and real-time availability.
              {location && (
                <span className="block mt-1.5 font-mono text-xs bg-primary/10 text-primary px-2 py-1 rounded-md inline-block">
                  Detected Location: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </span>
              )}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
             <div className="flex items-center gap-2 bg-card border border-border px-3 py-1.5 rounded-xl shadow-soft">
               <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Radius:</span>
               <select 
                 value={radius} 
                 onChange={(e) => setRadius(Number(e.target.value))}
                 className="bg-transparent text-sm font-semibold focus:outline-none cursor-pointer"
               >
                 <option value={2}>2 KM</option>
                 <option value={5}>5 KM</option>
                 <option value={10}>10 KM</option>
                 <option value={20}>20 KM</option>
                 <option value={50}>50 KM</option>
               </select>
             </div>
             <button 
               onClick={() => location && fetchNearbyHospitals(location.lat, location.lng, radius)}
               className="p-2 rounded-xl bg-secondary hover:bg-muted transition-colors border border-border"
               title="Refresh suggestions"
             >
               <Search className="size-4" />
             </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 bg-muted/20 rounded-2xl border-2 border-dashed border-border/50">
             <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
             <p className="text-muted-foreground font-semibold">Searching Nearby Hospitals...</p>
          </div>
        ) : (
          <NearbyHospitalCards hospitals={hospitals} onBookAppointment={handleBookAppointment} />
        )}
      </div>

      {/* Info Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
        <Tile 
          title="24/7 Support" 
          desc="Our medical assistants are available round the clock for your care." 
          icon={Info}
        />
        <Tile 
          title="Live Tracking" 
          desc="Track assigned ambulances in real-time until they reach your door." 
          icon={MapPin}
        />
        <Tile 
          title="Secure Data" 
          desc="Your medical records and booking info are encrypted and HIPAA-compliant." 
          icon={ShieldAlert}
        />
      </div>

      {/* Modals and Widgets */}
      <AppointmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmitAppointment}
        patient={user}
        hospital={selectedHospital}
      />
      
      <AmbulanceModal
        isOpen={isAmbulanceModalOpen}
        onClose={() => setIsAmbulanceModalOpen(false)}
        onSubmit={handleSubmitAmbulance}
        patient={user}
        hospitals={hospitals}
      />

      <Chatbot user={user} />
    </div>
  );
}

const QuickAction = ({ icon: Icon, label, desc, color = "bg-primary", onClick, pulse, active }) => (
  <button 
    onClick={onClick}
    className={`group p-4 rounded-3xl transition-all duration-300 text-left border relative overflow-hidden ${
      active ? 'border-primary/50 shadow-glow' : 'border-border hover:border-primary/30 shadow-soft'
    }`}
  >
    <div className={`size-12 rounded-2xl flex items-center justify-center mb-3 transition-transform group-hover:scale-110 ${color} text-white ${pulse ? 'pulse-ring' : ''}`}>
      <Icon className="size-6" />
    </div>
    <div className="font-display font-bold text-sm">{label}</div>
    <div className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wider font-semibold">{desc}</div>
    {active && <div className="absolute top-2 right-2 size-2 rounded-full bg-primary" />}
  </button>
);

const Tile = ({ icon: Icon, title, desc }) => (
  <div className="p-5 rounded-2xl bg-card border border-border shadow-soft flex items-start gap-4">
    <div className="size-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
      <Icon className="size-5 text-muted-foreground" />
    </div>
    <div>
      <div className="font-bold text-sm">{title}</div>
      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{desc}</p>
    </div>
  </div>
);