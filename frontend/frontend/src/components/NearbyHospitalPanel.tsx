import React, { useState } from "react";
import {
  Phone,
  MapPin,
  Navigation,
  AlertCircle,
  Loader2,
  Filter,
  RefreshCw,
  Globe,
  Database,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  calculateDistance,
  estimateTravelTime,
  getBedStatus,
  getGoogleMapsUrl,
} from "@/lib/distance";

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
  source?: string;
}

interface PanelProps {
  userLocation: { lat: number; lng: number } | null;
  hospitals: Hospital[];
  loading?: boolean;
  onRefresh?: () => void;
  osmFetched?: number;
  radius: number;
  onRadiusChange: (r: number) => void;
  error?: any;
}

export default function NearbyHospitalPanel({
  userLocation,
  hospitals,
  loading = false,
  onRefresh,
  osmFetched = 0,
  radius,
  onRadiusChange,
  error,
}: PanelProps) {
  const [selectedBedType, setSelectedBedType] = useState<
    "ALL" | "ICU" | "OXYGEN" | "GENERAL"
  >("ALL");

  // Filter hospitals
  let filtered = hospitals;

  // Filter by bed type
  if (selectedBedType === "ICU") {
    filtered = filtered.filter((h) => (h.available_icu_beds || 0) > 0);
  } else if (selectedBedType === "OXYGEN") {
    filtered = filtered.filter((h) => (h.available_oxygen_beds || 0) > 0);
  } else if (selectedBedType === "GENERAL") {
    filtered = filtered.filter((h) => (h.available_general_beds || 0) > 0);
  }

  // Filter by radius
  if (userLocation && hospitals.length > 0) {
    const EPSILON = 0.01; // 10 meters tolerance to include edge results
    filtered = filtered.filter((h) => {
      const distance =
        h.distance_km ??
        calculateDistance(userLocation.lat, userLocation.lng, h.latitude, h.longitude);
      return distance <= (radius + EPSILON);
    });
  }

  // Sort by distance
  if (userLocation) {
    filtered = [...filtered].sort((a, b) => {
      const distA =
        a.distance_km ??
        calculateDistance(userLocation.lat, userLocation.lng, a.latitude, a.longitude);
      const distB =
        b.distance_km ??
        calculateDistance(userLocation.lat, userLocation.lng, b.latitude, b.longitude);
      return distA - distB;
    });
  }

  const topHospitals = filtered;

  const getTotalBeds = (h: Hospital) =>
    (h.available_icu_beds || 0) +
    (h.available_oxygen_beds || 0) +
    (h.available_general_beds || 0);

  const getStatusVariant = (
    status: string
  ): "default" | "secondary" | "outline" => {
    if (status === "AVAILABLE") return "default";
    if (status === "FULL") return "secondary";
    return "outline";
  };

  if (!userLocation) {
    return (
      <Card className="h-full flex flex-col">
        <CardHeader>
          <CardTitle className="text-lg">Nearby Hospitals</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">
              Enable location to find nearby hospitals
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col border-l">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Nearest Hospitals</CardTitle>
          <Button
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        {/* OSM discovery indicator */}
        {osmFetched > 0 && (
          <div className="mt-2 flex items-center gap-2 text-xs rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 p-2">
            <Globe className="h-3.5 w-3.5" />
            <span>
              <strong>{osmFetched}</strong> new hospital{osmFetched > 1 ? "s" : ""} discovered via OpenStreetMap
            </span>
          </div>
        )}

        {/* Filters */}
        <div className="space-y-4 mt-4">
          {/* Bed Type Filter */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              <Filter className="inline h-4 w-4 mr-1" />
              Bed Type
            </label>
            <Select
              value={selectedBedType}
              onValueChange={setSelectedBedType as any}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Bed Types</SelectItem>
                <SelectItem value="ICU">ICU Only</SelectItem>
                <SelectItem value="OXYGEN">Oxygen Only</SelectItem>
                <SelectItem value="GENERAL">General Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Search Radius Dropdown */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              <MapPin className="inline h-4 w-4 mr-1" />
              Search Radius
            </label>
            <Select
              value={radius.toString()}
              onValueChange={(val) => onRadiusChange(Number(val))}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2">2 KM</SelectItem>
                <SelectItem value="5">5 KM</SelectItem>
                <SelectItem value="10">10 KM</SelectItem>
                <SelectItem value="20">20 KM</SelectItem>
                <SelectItem value="50">50 KM</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Found {topHospitals.length} hospital
              {topHospitals.length !== 1 ? "s" : ""}
            </span>
            <span className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1">
                <Database className="h-3 w-3" /> DB
              </span>
              <span className="flex items-center gap-1">
                <Globe className="h-3 w-3" /> OSM
              </span>
            </span>
          </div>
        </div>
      </CardHeader>

      {/* Hospital List */}
      <ScrollArea className="flex-1 px-0">
        <div className="space-y-3 px-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : error ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <AlertCircle className="h-8 w-8 mx-auto mb-2 text-destructive-foreground" />
                <p className="text-sm text-destructive-foreground">
                  Unable to retrieve hospitals. Please try again later.
                </p>
              </div>
            </div>
          ) : topHospitals.length > 0 ? (
            topHospitals.map((hospital, idx) => {
              const distance =
                hospital.distance_km ??
                calculateDistance(
                  userLocation.lat,
                  userLocation.lng,
                  hospital.latitude,
                  hospital.longitude
                );
              const travelTime = estimateTravelTime(distance);
              const totalBeds = getTotalBeds(hospital);
              const isOsm = hospital.source === "osm_api" || hospital.source === "osm" || (hospital as any).is_live === true;

              return (
                <div
                  key={hospital.hospital_id}
                  className="p-4 rounded-lg border border-border hover:bg-accent transition-colors relative"
                >
                  {/* Rank badge */}
                  {idx < 3 && (
                    <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shadow-md">
                      #{idx + 1}
                    </div>
                  )}

                  {/* Header */}
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 pr-4">
                      <h3 className="font-semibold text-sm line-clamp-2">
                        {hospital.hospital_name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {hospital.city}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge
                        variant={getStatusVariant(hospital.emergency_status)}
                      >
                        {getBedStatus(totalBeds)}
                      </Badge>
                      {/* Source badge */}
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isOsm
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                            : "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                        }`}
                      >
                        {isOsm ? (
                          <>
                            <Globe className="h-2.5 w-2.5" /> Live API
                          </>
                        ) : (
                          <>
                            <Database className="h-2.5 w-2.5" /> Database
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Distance and Time */}
                  <div className="grid grid-cols-2 gap-2 mb-3 p-2 bg-muted rounded">
                    <div className="text-xs">
                      <p className="text-muted-foreground">Distance</p>
                      <p className="font-semibold">{distance.toFixed(1)} km</p>
                    </div>
                    <div className="text-xs">
                      <p className="text-muted-foreground">Est. Time</p>
                      <p className="font-semibold">{travelTime}</p>
                    </div>
                  </div>

                  {/* Bed Availability */}
                  <div className="grid grid-cols-3 gap-2 mb-3 text-xs">
                    <div className="text-center p-2 bg-blue-50 dark:bg-blue-950 rounded">
                      <p className="text-muted-foreground text-xs">ICU</p>
                      <p className="font-bold text-blue-600 dark:text-blue-400">
                        {hospital.available_icu_beds || 0}
                      </p>
                    </div>
                    <div className="text-center p-2 bg-amber-50 dark:bg-amber-950 rounded">
                      <p className="text-muted-foreground text-xs">O₂</p>
                      <p className="font-bold text-amber-600 dark:text-amber-400">
                        {hospital.available_oxygen_beds || 0}
                      </p>
                    </div>
                    <div className="text-center p-2 bg-green-50 dark:bg-green-950 rounded">
                      <p className="text-muted-foreground text-xs">General</p>
                      <p className="font-bold text-green-600 dark:text-green-400">
                        {hospital.available_general_beds || 0}
                      </p>
                    </div>
                  </div>

                  {/* Contact */}
                  {hospital.contact_number && (
                    <div className="text-xs mb-3 flex items-center gap-1 text-muted-foreground">
                      <Phone className="h-3 w-3" />
                      <a
                        href={`tel:${hospital.contact_number}`}
                        className="hover:underline"
                      >
                        {hospital.contact_number}
                      </a>
                    </div>
                  )}

                  {/* Navigate Button */}
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      const url = getGoogleMapsUrl(
                        userLocation.lat,
                        userLocation.lng,
                        hospital.latitude,
                        hospital.longitude
                      );
                      window.open(url, "_blank");
                    }}
                  >
                    <Navigation className="h-4 w-4 mr-2" />
                    Navigate via Google Maps
                  </Button>
                </div>
              );
            })
          ) : (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  No nearby hospitals found within selected range.
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try increasing the search radius
                </p>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Footer Info */}
      <div className="border-t p-4 bg-muted/50 text-xs text-muted-foreground">
        <p>Auto-refresh every 10 seconds • Hybrid Discovery Model</p>
      </div>
    </Card>
  );
}
