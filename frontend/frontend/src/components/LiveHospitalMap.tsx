import React, { useEffect, useState } from "react";
import { AlertCircle, Loader2, Navigation } from "lucide-react";
import { getGoogleMapsUrl, calculateDistance } from "@/lib/distance";

export interface Hospital {
  hospital_id: number;
  hospital_name: string;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  contact_number: string;
  available_icu_beds: number;
  available_oxygen_beds: number;
  available_general_beds: number;
  emergency_status: string;
  distance_km?: number;
  source?: string;
  id?: string | number;
  osm_id?: number | string | null;
}

interface MapProps {
  userLocation: { lat: number; lng: number } | null;
  hospitals: Hospital[];
  selectedBedType?: "ICU" | "OXYGEN" | "GENERAL" | "ALL";
  searchRadius?: number;
  onHospitalSelect?: (hospital: Hospital) => void;
}

export default function LiveHospitalMap({
  userLocation,
  hospitals,
  selectedBedType = "ALL",
  searchRadius = 5,
  onHospitalSelect,
}: MapProps) {
  const [filteredHospitals, setFilteredHospitals] = useState(hospitals);
  const [isClient, setIsClient] = useState(false);
  const [Leaflet, setLeaflet] = useState<any>(null);

  useEffect(() => {
    setIsClient(true);
    if (typeof window !== "undefined") {
      Promise.all([
        import("leaflet"),
        import("react-leaflet"),
        import("leaflet/dist/leaflet.css")
      ]).then(([L, RL]) => {
        // Colored circular marker icons
        const createMarkerIcon = (color: "green" | "yellow" | "red" | "blue") => {
          const colorMap = {
            green: "#10b981",
            yellow: "#f59e0b",
            red: "#ef4444",
            blue: "#3b82f6",
          };

          return L.default.divIcon({
            html: `
              <div style="
                background-color: ${colorMap[color]};
                width: 32px;
                height: 32px;
                border-radius: 50%;
                border: 3px solid white;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                font-weight: bold;
                color: white;
                font-size: 18px;
              ">H</div>
            `,
            className: "custom-marker",
            iconSize: [32, 32],
            iconAnchor: [16, 16],
            popupAnchor: [0, -16],
          });
        };

        const userLocationIcon = L.default.divIcon({
          html: `
            <div style="
              background-color: #3b82f6;
              width: 28px;
              height: 28px;
              border-radius: 50%;
              border: 3px solid white;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 0 0 6px rgba(59,130,246,0.25), 0 2px 8px rgba(0,0,0,0.3);
              animation: pulse 2s infinite;
            ">
              <div style="width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
            </div>
          `,
          className: "user-location-marker",
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          popupAnchor: [0, -14],
        });

        setLeaflet({ L: L.default, ...RL, icons: { createMarkerIcon, userLocationIcon } });
      });
    }
  }, []);

  useEffect(() => {
    let filtered = hospitals;
    if (selectedBedType === "ICU") {
      filtered = hospitals.filter((h) => (h.available_icu_beds || 0) > 0);
    } else if (selectedBedType === "OXYGEN") {
      filtered = hospitals.filter((h) => (h.available_oxygen_beds || 0) > 0);
    } else if (selectedBedType === "GENERAL") {
      filtered = hospitals.filter((h) => (h.available_general_beds || 0) > 0);
    }
    
    if (userLocation) {
      const EPSILON = 0.01; // include near-boundary results (10m tolerance)
      filtered = filtered.filter((h) => {
        const distance = h.distance_km ?? calculateDistance(userLocation.lat, userLocation.lng, h.latitude, h.longitude);
        return distance <= (searchRadius + EPSILON);
      });
    }
    setFilteredHospitals(filtered);
  }, [hospitals, selectedBedType, searchRadius, userLocation]);

  const getMarkerColor = (hospital: Hospital) => {
    const totalBeds =
      (hospital.available_icu_beds || 0) +
      (hospital.available_oxygen_beds || 0) +
      (hospital.available_general_beds || 0);
    if (totalBeds > 10) return "green";
    if (totalBeds > 0) return "yellow";
    return "red";
  };

  if (!isClient || !userLocation || !Leaflet) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] bg-muted rounded-xl">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Initializing live map...</p>
        </div>
      </div>
    );
  }

  const { MapContainer, TileLayer, Marker, Popup, useMap, Circle, icons } = Leaflet;

  // Dynamically update map center when user location changes
  function MapCenterUpdater({ location }: { location: [number, number] | null }) {
    const map = useMap();
    useEffect(() => {
      if (location) {
        map.setView(location, 13);
      }
    }, [location, map]);
    return null;
  }

  return (
    <div className="w-full h-full rounded-xl overflow-hidden border border-border">
      <MapContainer
        center={[userLocation.lat, userLocation.lng]}
        zoom={13}
        style={{ height: "100%", width: "100%", minHeight: 400 }}
        zoomControl={true}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
          maxZoom={19}
        />

        <Circle
          center={[userLocation.lat, userLocation.lng]}
          radius={searchRadius * 1000}
          pathOptions={{
            color: "#3b82f6",
            fillColor: "#3b82f6",
            fillOpacity: 0.06,
            weight: 1,
            dashArray: "8 4",
          }}
        />

        <Marker position={[userLocation.lat, userLocation.lng]} icon={icons.userLocationIcon}>
          <Popup>
            <div style={{ minWidth: 160 }}>
              <p style={{ fontWeight: 600, marginBottom: 4 }}>📍 Your Location</p>
              <p style={{ fontSize: 11, color: "#888" }}>
                {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
              </p>
            </div>
          </Popup>
        </Marker>

        {filteredHospitals.map((hospital) => (
          <Marker
            key={hospital.hospital_id ?? hospital.id ?? `osm_${hospital.osm_id ?? Math.random().toString(36).slice(2,8)}`}
            position={[hospital.latitude, hospital.longitude]}
            icon={icons.createMarkerIcon(getMarkerColor(hospital))}
            eventHandlers={{
              click: () => onHospitalSelect?.(hospital),
            }}
          >
            <Popup>
              <div style={{ minWidth: 220 }}>
                <p style={{ fontWeight: 700, fontSize: 13, marginBottom: 6 }}>
                  {hospital.hospital_name}
                </p>

                <span
                  style={{
                    display: "inline-block",
                    fontSize: 10,
                    padding: "2px 8px",
                    borderRadius: 999,
                    marginBottom: 8,
                    fontWeight: 600,
                    background: (hospital.source === "osm_api" || hospital.source === "osm" || (hospital as any).is_live) ? "#dbeafe" : "#dcfce7",
                    color: (hospital.source === "osm_api" || hospital.source === "osm" || (hospital as any).is_live) ? "#1d4ed8" : "#166534",
                  }}
                >
                  {(hospital.source === "osm_api" || hospital.source === "osm" || (hospital as any).is_live) ? "🌐 Live Discovery" : "🏥 Database"}
                </span>

                <div style={{ fontSize: 11 }}>
                  <p style={{ color: "#666" }}>{hospital.address}</p>
                  <p style={{ color: "#666" }}>{hospital.city}</p>
                  {hospital.contact_number && (
                    <p style={{ marginTop: 4 }}>📞 {hospital.contact_number}</p>
                  )}
                </div>

                <div style={{ marginTop: 8, borderTop: "1px solid #eee", paddingTop: 8 }}>
                  <p style={{ fontWeight: 600, fontSize: 11, marginBottom: 4 }}>Bed Availability:</p>
                  <p style={{ fontSize: 11 }}>🏥 ICU: {hospital.available_icu_beds || 0}</p>
                  <p style={{ fontSize: 11 }}>💨 Oxygen: {hospital.available_oxygen_beds || 0}</p>
                  <p style={{ fontSize: 11 }}>🛏️ General: {hospital.available_general_beds || 0}</p>
                </div>

                {hospital.distance_km != null && (
                  <div style={{ marginTop: 8, borderTop: "1px solid #eee", paddingTop: 8 }}>
                    <p style={{ fontWeight: 600, fontSize: 12 }}>
                      📍 {hospital.distance_km.toFixed(1)} km away
                    </p>
                  </div>
                )}

                <a
                  href={getGoogleMapsUrl(
                    userLocation.lat,
                    userLocation.lng,
                    hospital.latitude,
                    hospital.longitude
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    marginTop: 10,
                    padding: "6px 12px",
                    borderRadius: 6,
                    background: "#3b82f6",
                    color: "white",
                    fontSize: 11,
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  <Navigation style={{ width: 12, height: 12 }} />
                  Navigate
                </a>
              </div>
            </Popup>
          </Marker>
        ))}

        <MapCenterUpdater location={[userLocation.lat, userLocation.lng]} />
      </MapContainer>
    </div>
  );
}
