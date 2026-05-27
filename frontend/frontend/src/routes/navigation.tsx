import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { RoleGuard } from "@/components/role-guard";
import { missions } from "@/lib/mock-data";
import { Navigation as NavIcon, MapPin, Clock, Truck } from "lucide-react";
import { useEffect, useRef } from "react";

export const Route = createFileRoute("/navigation")({
  head: () => ({ meta: [{ title: "Navigation — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleGuard allow={["staff", "admin"]}><Nav /></RoleGuard></AppLayout>,
});


function Nav() {
  const m = missions.find(x => x.status === "en-route") ?? missions[0];
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current || typeof window === "undefined") return;
    let map: any;
    (async () => {
      const L = (await import("leaflet")).default;
      map = L.map(ref.current!).setView([(m.pickupCoords[0] + m.destCoords[0]) / 2, (m.pickupCoords[1] + m.destCoords[1]) / 2], 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap" }).addTo(map);
      L.circleMarker(m.pickupCoords, { color: "#eab308", fillColor: "#eab308", fillOpacity: 0.8, radius: 10 }).addTo(map).bindPopup("Pickup: " + m.pickup);
      L.circleMarker(m.destCoords, { color: "#10b981", fillColor: "#10b981", fillOpacity: 0.8, radius: 10 }).addTo(map).bindPopup("Destination: " + m.destination);
      L.polyline([m.pickupCoords, m.destCoords], { color: "#3b82f6", weight: 4, dashArray: "6 8" }).addTo(map);
    })();
    return () => { try { map?.remove(); } catch {} };
  }, [m]);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Dispatch cabin</div>
        <h1 className="text-3xl font-display font-bold mt-1">Live Navigation</h1>
        <p className="text-sm text-muted-foreground mt-1">Mission {m.id} · {m.ambulance}</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div ref={ref} className="lg:col-span-2 h-[500px] rounded-xl border border-border shadow-soft" />
        <div className="space-y-4">
          <div className="rounded-xl bg-card border border-border shadow-soft p-5">
            <div className="flex items-center gap-2"><Truck className="size-4 text-primary" /><h3 className="font-display font-semibold">Mission details</h3></div>
            <div className="mt-3 space-y-3 text-sm">
              <Row icon={MapPin} label="Pickup" value={m.pickup} tone="warning" />
              <Row icon={MapPin} label="Destination" value={m.destination} tone="success" />
              <Row icon={Clock} label="ETA" value={m.eta} tone="info" />
              <Row icon={NavIcon} label="Distance" value={m.distance} tone="info" />
            </div>
          </div>
          <div className="rounded-xl bg-card border border-border shadow-soft p-5">
            <h3 className="font-display font-semibold">Turn-by-turn</h3>
            <ol className="mt-3 space-y-2 text-sm text-muted-foreground list-decimal list-inside">
              <li>Head north on MG Road for 800m</li>
              <li>Turn right onto Mount Road</li>
              <li>Continue 1.2 km, hospital on left</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ icon: Icon, label, value, tone }: { icon: any; label: string; value: string; tone: "warning" | "success" | "info" }) {
  const t = { warning: "bg-warning/15 text-warning", success: "bg-success/15 text-success", info: "bg-info/10 text-info" }[tone];
  return (
    <div className="flex items-start gap-2.5">
      <div className={`size-8 rounded-lg grid place-items-center ${t}`}><Icon className="size-4" /></div>
      <div><div className="text-xs text-muted-foreground">{label}</div><div className="font-medium">{value}</div></div>
    </div>
  );
}
