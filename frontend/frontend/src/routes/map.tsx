import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { useEffect, useState } from "react";
import { hospitals, ambulances } from "@/lib/mock-data";
import { Hospital as HIcon, Truck, MapPin, Navigation, Loader2 } from "lucide-react";
import { toast } from "sonner";


export const Route = createFileRoute("/map")({
  head: () => ({ meta: [{ title: "Live map — MedTrack OPS" }] }),
  component: () => <AppLayout><MapPage /></AppLayout>,
});

function MapPage() {
  const [Mod, setMod] = useState<any>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [nearestHospital, setNearestHospital] = useState<any>(null);
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([import("react-leaflet"), import("leaflet")]).then(([rl, L]) => {
      if (!mounted) return;
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });
      setMod({ ...rl, L });
    });
    return () => { mounted = false; };
  }, []);

  const detectLocation = () => {
    setDetecting(true);
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      setDetecting(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(coords);
        findNearest(coords);
        setDetecting(false);
        toast.success("Location detected");
      },
      (err) => {
        toast.error("Could not detect location. Using default center.");
        setUserLocation([13.0827, 80.2707]);
        setDetecting(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const findNearest = (coords: [number, number]) => {
    let minDistance = Infinity;
    let nearest = null;

    hospitals.forEach(h => {
      const dist = Math.sqrt(Math.pow(h.lat - coords[0], 2) + Math.pow(h.lng - coords[1], 2));
      if (dist < minDistance && h.status !== "critical") {
        minDistance = dist;
        nearest = h;
      }
    });
    setNearestHospital(nearest);
  };

  const colorFor = (s: string) => s === "available" ? "#16a34a" : s === "limited" ? "#ca8a04" : "#dc2626";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Geo intelligence</div>
          <h1 className="text-3xl font-display font-bold mt-1">Live operations map</h1>
          <p className="text-sm text-muted-foreground mt-1">Hospital availability and ambulance positions</p>
        </div>
        <div className="flex items-center gap-2 mb-1">
           <div className="size-2 rounded-full bg-success animate-ping" />
           <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Live Feed Active</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 rounded-xl bg-card border border-border shadow-soft overflow-hidden h-[600px] relative">
          {Mod ? (
            <Mod.MapContainer center={userLocation || [22.5, 79]} zoom={userLocation ? 13 : 5} style={{ height: "100%", width: "100%" }}>
              <Mod.TileLayer
                attribution='&copy; OpenStreetMap'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              {userLocation && (
                <Mod.CircleMarker center={userLocation} radius={10} pathOptions={{ color: '#2563eb', fillColor: '#2563eb', fillOpacity: 0.8 }}>
                  <Mod.Popup>Your Current Location</Mod.Popup>
                </Mod.CircleMarker>
              )}

              {hospitals.map(h => (
                <Mod.CircleMarker key={h.id} center={[h.lat, h.lng]} radius={h.id === nearestHospital?.id ? 18 : 12}
                  pathOptions={{ 
                    color: h.id === nearestHospital?.id ? "#2563eb" : colorFor(h.status), 
                    fillColor: colorFor(h.status), 
                    fillOpacity: 0.5, 
                    weight: h.id === nearestHospital?.id ? 4 : 2 
                  }}>
                  <Mod.Popup>
                    <div className="text-sm">
                      <div className="font-semibold">{h.name} {h.id === nearestHospital?.id && "⭐ (Nearest)"}</div>
                      <div className="text-xs opacity-70">{h.city}</div>
                      <div className="mt-2 text-xs">ICU: {h.icuAvailable}/{h.icuTotal} · Gen: {h.generalAvailable}/{h.generalTotal}</div>
                    </div>
                  </Mod.Popup>
                </Mod.CircleMarker>
              ))}
              
              {ambulances.map(a => (
                <Mod.Marker key={a.id} position={[a.lat, a.lng]} 
                  icon={new Mod.L.DivIcon({
                    html: `<div class="p-1 rounded-full bg-white shadow-md border-2 border-primary"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.28a1 1 0 0 0-.684-.948l-4.893-1.631A2 2 0 0 0 14 13.06V18"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg></div>`,
                    className: '',
                    iconSize: [24, 24]
                  })}>
                  <Mod.Popup>
                    <div className="text-sm">
                      <div className="font-semibold">Ambulance {a.code}</div>
                      <div className="text-xs">Driver: {a.driver}</div>
                      <div className="text-xs capitalize">Status: <span className={a.status === 'available' ? 'text-success' : 'text-warning'}>{a.status}</span></div>
                    </div>
                  </Mod.Popup>
                </Mod.Marker>
              ))}
            </Mod.MapContainer>
          ) : (
            <div className="h-full grid place-items-center text-muted-foreground text-sm">Loading map…</div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl bg-card border border-border p-4 shadow-soft">
            <h3 className="font-display font-semibold text-sm">Map legend</h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-success" /> Available beds</li>
              <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-warning" /> Limited capacity</li>
              <li className="flex items-center gap-2"><span className="size-3 rounded-full bg-critical" /> Critical / full</li>
              <li className="flex items-center gap-2"><span className="size-2 rounded-full bg-info" /> Ambulance tracking</li>
            </ul>
          </div>

          <div className="rounded-xl bg-card border border-border p-4 shadow-soft">
            <h3 className="font-display font-semibold text-sm flex items-center gap-2"><MapPin className="size-4 text-primary" />Nearest hospital</h3>
            {nearestHospital ? (
              <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
                <div className="font-bold text-xs text-primary">{nearestHospital.name}</div>
                <div className="text-[10px] text-muted-foreground mt-1">Recommended based on proximity and bed availability.</div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground mt-2">Detect your location to find the closest facility.</p>
            )}
            <button 
              onClick={detectLocation}
              disabled={detecting}
              className="mt-3 w-full py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 flex items-center justify-center gap-2"
            >
              {detecting ? <Loader2 className="size-3 animate-spin" /> : <Navigation className="size-3" />}
              {detecting ? "Detecting..." : "Detect from current location"}
            </button>
          </div>

          <div className="rounded-xl bg-card border border-border p-4 shadow-soft overflow-hidden">
            <h3 className="font-display font-semibold text-sm flex items-center gap-2"><Truck className="size-4 text-warning" />Live Tracking</h3>
            <ul className="mt-2 divide-y divide-border">
              {ambulances.map(a => (
                <li key={a.id} className="py-2.5 text-xs flex items-center justify-between group">
                  <div className="flex items-center gap-2">
                    <div className={`size-1.5 rounded-full ${a.status === 'available' ? 'bg-success' : 'bg-warning animate-pulse'}`} />
                    <span className="font-mono font-bold">{a.code}</span>
                  </div>
                  <span className="text-muted-foreground group-hover:text-foreground transition-colors">{a.driver}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

