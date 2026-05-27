import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { RoleGuard } from "@/components/role-guard";
import { useState, useEffect, useCallback } from "react";
import {
  Navigation,
  Loader2,
  AlertTriangle,
  RefreshCw,
  Globe,
  Database,
  Satellite,
} from "lucide-react";
import LiveHospitalMap from "@/components/LiveHospitalMap";
import NearbyHospitalPanel from "@/components/NearbyHospitalPanel";
import type { Hospital } from "@/components/LiveHospitalMap";

export const Route = createFileRoute("/nearby-hospitals")({
  head: () => ({ meta: [{ title: "Nearby Hospitals — MedTrack OPS" }] }),
  component: () => (
    <AppLayout>
      <RoleGuard allow={["patient"]}>
        <HybridNearbyHospitals />
      </RoleGuard>
    </AppLayout>
  ),
});

/* ------------------------------------------------------------------ */
/*  Location hook — browser Geolocation API                           */
/* ------------------------------------------------------------------ */
type LocationState =
  | { status: "loading" }
  | { status: "success"; lat: number; lng: number }
  | { status: "error"; message: string };

function usePatientLocation() {
  const [location, setLocation] = useState<LocationState>({ status: "loading" });
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    setLocation({ status: "loading" });

    if (!navigator.geolocation) {
      setLocation({
        status: "error",
        message: "Geolocation is not supported by your browser.",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          status: "success",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        let message = "Location access is required to find nearby hospitals.";
        if (err.code === err.PERMISSION_DENIED) {
          message = "Location access is required to find nearby hospitals.";
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          message = "Location information is unavailable. Please check your device's location services.";
        } else if (err.code === err.TIMEOUT) {
          message = "Location request timed out. Please try again.";
        }
        setLocation({ status: "error", message });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [retryKey]);

  const retry = () => setRetryKey((k) => k + 1);
  return { location, retry };
}

/* ------------------------------------------------------------------ */
/*  Main Hybrid Discovery Component                                   */
/* ------------------------------------------------------------------ */
function HybridNearbyHospitals() {
  const { location, retry } = usePatientLocation();
  const [radius, setRadius] = useState(20);
  const [selectedBedType, setSelectedBedType] = useState<
    "ICU" | "OXYGEN" | "GENERAL" | "ALL"
  >("ALL");
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);

  // Hybrid fetch: calls /api/nearby-hospitals which does DB + OSM
  const {
    data: hybridResponse,
    isLoading: isLoadingHospitals,
    refetch,
    dataUpdatedAt,
  } = useQuery({
    queryKey: [
      "hybrid-nearby-hospitals",
      location.status === "success" ? location.lat : null,
      location.status === "success" ? location.lng : null,
      radius,
    ],
    queryFn: () => {
      if (location.status !== "success") return Promise.resolve(null);
      return api.hospitals.nearby(location.lat, location.lng, radius);
    },
    enabled: location.status === "success",
    refetchInterval: 10000, // Auto-refresh every 10 seconds
    staleTime: 5000,
  });

  const hospitals: Hospital[] = hybridResponse?.hospitals ?? [];
  const meta = hybridResponse?.meta ?? null;
  const osmFetched = meta?.osm_fetched ?? 0;

  const dbCount = meta?.db_count ?? hospitals.filter((h) => h.source === "database" || h.source === "manual" || (h.source !== "osm_api" && h.source !== "osm" && !(h as any).is_live)).length;
  const osmCount = meta?.osm_count ?? hospitals.filter((h) => h.source === "osm_api" || h.source === "osm" || (h as any).is_live).length;

  const isLoading =
    location.status === "loading" ||
    (location.status === "success" && isLoadingHospitals);

  const handleRefresh = useCallback(() => {
    retry();
    refetch();
  }, [retry, refetch]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Hybrid Discovery
        </div>
        <h1 className="text-3xl font-display font-bold mt-1">
          Nearby Hospitals
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Real-time hospital discovery using Database + OpenStreetMap
        </p>
      </div>

      {/* Location Status Banner */}
      {location.status === "loading" && (
        <div className="rounded-xl bg-info/10 border border-info/30 p-4 flex items-center gap-3 animate-pulse">
          <Loader2 className="size-5 text-info animate-spin" />
          <div>
            <div className="text-sm font-medium text-info">
              Detecting your location…
            </div>
            <div className="text-xs text-muted-foreground">
              Please allow location access when prompted by your browser.
            </div>
          </div>
        </div>
      )}

      {location.status === "success" && (
        <div className="rounded-xl bg-success/10 border border-success/30 p-4 flex items-center gap-3">
          <Navigation className="size-5 text-success" />
          <div className="flex-1">
            <div className="text-sm font-medium text-success">
              Location detected
            </div>
            <div className="text-xs text-muted-foreground">
              Coordinates: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}{" "}
              — Searching within {radius} km
            </div>
          </div>
          <button
            onClick={handleRefresh}
            className="text-xs px-3 py-1.5 rounded-md border border-border hover:bg-muted flex items-center gap-1.5"
          >
            <RefreshCw className="size-3" /> Refresh
          </button>
        </div>
      )}

      {location.status === "error" && (
        <div className="rounded-xl bg-warning/10 border border-warning/30 p-4 flex items-center gap-3">
          <AlertTriangle className="size-5 text-warning" />
          <div className="flex-1">
            <div className="text-sm font-medium text-warning">
              Location unavailable
            </div>
            <div className="text-xs text-muted-foreground">
              {location.message}
            </div>
          </div>
          <button
            onClick={retry}
            className="text-xs px-3 py-1.5 rounded-md border border-border hover:bg-muted flex items-center gap-1.5"
          >
            <RefreshCw className="size-3" /> Retry
          </button>
        </div>
      )}

      {/* Stats bar */}
      {!isLoading && hospitals.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard
            icon={<Satellite className="size-4" />}
            label="Total Found"
            value={hospitals.length}
            color="bg-primary/10 text-primary"
          />
          <StatCard
            icon={<Database className="size-4" />}
            label="From Database"
            value={dbCount}
            color="bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
          />
          <StatCard
            icon={<Globe className="size-4" />}
            label="From OpenStreetMap"
            value={osmCount}
            color="bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
          />
          <StatCard
            icon={<RefreshCw className="size-4" />}
            label="Newly Discovered"
            value={osmFetched}
            color="bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
          />
        </div>
      )}

      {/* Loading spinner */}
      {isLoading && (
        <div className="p-10 text-center flex flex-col items-center gap-3">
          <Loader2 className="size-8 text-primary animate-spin" />
          <div className="text-muted-foreground font-semibold">
            Searching Nearby Hospitals...
          </div>
          <div className="text-xs text-muted-foreground">
            Searching database + OpenStreetMap
          </div>
        </div>
      )}

      {/* Map + Panel layout */}
      {!isLoading && location.status === "success" && (
        <div className="grid lg:grid-cols-[1fr_380px] gap-4" style={{ minHeight: 500 }}>
          {/* Interactive map */}
          <div className="rounded-xl overflow-hidden" style={{ minHeight: 450 }}>
            <LiveHospitalMap
              userLocation={{ lat: location.lat, lng: location.lng }}
              hospitals={hospitals}
              selectedBedType={selectedBedType}
              searchRadius={radius}
              onHospitalSelect={setSelectedHospital}
            />
          </div>

          {/* Recommendation panel */}
          <NearbyHospitalPanel
            userLocation={{ lat: location.lat, lng: location.lng }}
            hospitals={hospitals}
            loading={isLoadingHospitals}
            onRefresh={handleRefresh}
            osmFetched={osmFetched}
            radius={radius}
            onRadiusChange={setRadius}
          />
        </div>
      )}

      {/* Legend */}
      {!isLoading && hospitals.length > 0 && (
        <div className="rounded-xl bg-card border border-border shadow-soft p-4">
          <h3 className="text-sm font-semibold mb-3">Map Legend</h3>
          <div className="flex flex-wrap gap-4 text-xs">
            <LegendItem color="#3b82f6" label="Your Location" />
            <LegendItem color="#10b981" label="Beds > 10 Available" />
            <LegendItem color="#f59e0b" label="Beds 1-10 (Limited)" />
            <LegendItem color="#ef4444" label="No Beds Available" />
            <span className="flex items-center gap-1.5">
              <Database className="size-3 text-green-600" />
              <span>Database Hospital</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Globe className="size-3 text-blue-600" />
              <span>OpenStreetMap Discovery</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Small helper components                                           */
/* ------------------------------------------------------------------ */
function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="rounded-xl bg-card border border-border shadow-soft p-4 flex items-center gap-3">
      <div
        className={`size-9 rounded-lg grid place-items-center ${color}`}
      >
        {icon}
      </div>
      <div>
        <div className="font-display font-bold text-lg tabular-nums">
          {value}
        </div>
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
      </div>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="inline-block size-3 rounded-full border-2 border-white shadow-sm"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </span>
  );
}
