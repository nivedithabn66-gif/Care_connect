import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Loader2 } from "lucide-react";
import AppLayout from "@/layouts/app-layout";
import LiveHospitalMap from "@/components/LiveHospitalMap";
import NearbyHospitalPanel from "@/components/NearbyHospitalPanel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { api } from "@/services/api";

export const Route = createFileRoute("/hospital-map")({
  head: () => ({ meta: [{ title: "Hospital Map — MedTrack OPS" }] }),
  component: () => <AppLayout><HospitalMapPage /></AppLayout>,
});

interface Hospital {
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
}

function HospitalMapPage() {
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [selectedBedType, setSelectedBedType] = useState<
    "ICU" | "OXYGEN" | "GENERAL" | "ALL"
  >("ALL");
  const [radiusKm, setRadiusKm] = useState<number>(10); // default radius
  const [hasShownErrorToast, setHasShownErrorToast] = useState(false);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Get user location
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setLocationError(null);
        },
        (error) => {
          setLocationError(
            error.code === 1
              ? "Location permission denied. Please enable location access."
              : "Unable to get your location. Please try again."
          );
          // Use default location (e.g., Bangalore) as fallback
          setUserLocation({ lat: 12.9716, lng: 77.5946 });
        }
      );
    } else {
      setLocationError("Geolocation is not supported by your browser.");
    }
  }, []);

  // Fetch nearby hospitals
  const {
    data: hospitals = [],
    isLoading: hospitalsLoading,
    error: hospitalsError,
    refetch: refetchHospitals,
  } = useQuery({
    queryKey: ["nearby-hospitals-map", userLocation?.lat, userLocation?.lng, radiusKm],
    queryFn: async () => {
      if (!userLocation) return [];
      try {
        const response = await api.hospitals.nearby(
          userLocation.lat,
          userLocation.lng,
          radiusKm // use selected radius
        );
        const list = Array.isArray(response) ? response : (response?.hospitals || []);
        return list as Hospital[];
      } catch (err) {
        console.error("Failed to fetch nearby hospitals:", err);
        throw err;
      }
    },
    enabled: !!userLocation,
    // reduce polling to avoid toast spam; rely on focus/refetch on demand
    refetchInterval: false,
    staleTime: 10 * 1000, // 10s
    retry: 1,
  });

  // Handle refresh button
  const handleRefresh = useCallback(() => {
    refetchHospitals();
  }, [refetchHospitals]);

  // Debounced effect: when hospitalsError appears, show one toast/message only once
  useEffect(() => {
    if (hospitalsError && !hasShownErrorToast) {
      // use UI alert area (we show the Alert component in JSX) but prevent repeated logging
      setHasShownErrorToast(true);
      console.warn("Nearby hospitals fetch failed:", hospitalsError);
    }
  }, [hospitalsError, hasShownErrorToast]);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, []);

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="border-b p-4">
        <h1 className="text-3xl font-bold mb-1">Hospital Locator</h1>
        <p className="text-muted-foreground">
          Find nearby hospitals with real-time bed availability
        </p>
      </div>

      {/* Error Alerts */}
      {locationError && (
        <div className="px-4 pt-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{locationError}</AlertDescription>
          </Alert>
        </div>
      )}

      {hospitalsError && (
        <div className="px-4 pt-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Failed to fetch hospital data. Please try again.
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Main Content - Two Column Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 p-4 overflow-hidden">
        {/* Map (Takes 2/3 on large screens) */}
        <div className="lg:col-span-2 rounded-lg border border-border overflow-hidden">
          {userLocation && !hospitalsLoading ? (
            <LiveHospitalMap
              userLocation={userLocation}
              hospitals={hospitals}
              selectedBedType={selectedBedType}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted">
              <div className="text-center">
                <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">Loading map...</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel (Takes 1/3 on large screens) */}
        <div className="overflow-hidden">
          <NearbyHospitalPanel
            userLocation={userLocation}
            hospitals={hospitals}
            loading={hospitalsLoading}
            onRefresh={handleRefresh}
            osmFetched={0}
            radius={radiusKm}
            onRadiusChange={setRadiusKm}
            error={hospitalsError}
          />
        </div>
      </div>
    </div>
  );
}
