# 📖 Hospital Tracker - Code Walkthrough

## Complete Code Guide with Explanations

---

## 🔙 Backend Code

### **Flask App - New Endpoint (app.py)**

```python
import math

def calculate_distance(lat1, lon1, lat2, lon2):
    """
    Haversine formula to calculate distance between two coordinates in kilometers
    
    This is the great-circle distance between two points on Earth.
    Perfect for short distances (< 100 km).
    
    Formula:
    a = sin²(Δφ/2) + cos(φ1) * cos(φ2) * sin²(Δλ/2)
    c = 2 * atan2(√a, √(1-a))
    d = R * c
    
    where R = Earth's radius (6371 km)
    """
    R = 6371  # Earth's radius in kilometers
    dlat = math.radians(lat2 - lat1)  # Convert to radians
    dlon = math.radians(lon2 - lon1)  # Convert to radians
    
    a = (math.sin(dlat / 2) ** 2 + 
         math.cos(math.radians(lat1)) * 
         math.cos(math.radians(lat2)) * 
         math.sin(dlon / 2) ** 2)
    
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c  # Returns distance in km

@app.route('/api/nearby-hospitals', methods=['GET'])
def get_nearby_hospitals():
    """
    GET /api/nearby-hospitals?lat=<lat>&lng=<lng>&radius=<km>
    
    Purpose: Return hospitals sorted by distance from patient location
    
    Flow:
    1. Extract lat, lng, radius from query parameters
    2. Query all hospitals with location data from database
    3. For each hospital:
       - Calculate distance using Haversine formula
       - Include bed availability data
    4. Filter hospitals within specified radius
    5. Sort by distance (nearest first)
    6. Return as JSON
    """
    try:
        # Step 1: Get query parameters
        lat = float(request.args.get('lat'))  # Required
        lng = float(request.args.get('lng'))  # Required
        radius = float(request.args.get('radius', 20))  # Optional, default 20 km
        
        # Step 2: Query hospitals from database
        query = """
        SELECT 
            h.hospital_id,
            h.hospital_name,
            h.address,
            h.city,
            h.state,
            h.latitude,
            h.longitude,
            h.contact_number,
            h.email,
            h.status AS emergency_status,
            b.available_icu_beds,
            b.available_oxygen_beds,
            b.available_general_beds,
            b.total_icu_beds,
            b.total_oxygen_beds,
            b.total_general_beds
        FROM hospitals h
        LEFT JOIN bed_availability b ON h.hospital_id = b.hospital_id
        WHERE h.latitude IS NOT NULL AND h.longitude IS NOT NULL
        """
        
        cursor.execute(query)
        hospitals = cursor.fetchall()
        
        # Step 3 & 4: Calculate distances and filter by radius
        hospitals_with_distance = []
        for h in hospitals:
            # Calculate distance
            distance = calculate_distance(
                lat, lng, 
                float(h['latitude']), float(h['longitude'])
            )
            
            # Only include if within radius
            if distance <= radius:
                hospitals_with_distance.append({
                    **h,  # Spread operator to include all hospital data
                    'distance_km': round(distance, 2),  # Add distance (2 decimals)
                    'total_beds': (
                        (h['available_icu_beds'] or 0) + 
                        (h['available_oxygen_beds'] or 0) + 
                        (h['available_general_beds'] or 0)
                    )  # Calculate total available beds
                })
        
        # Step 5: Sort by distance (nearest first)
        hospitals_with_distance.sort(key=lambda x: x['distance_km'])
        
        # Step 6: Return JSON response
        return jsonify(hospitals_with_distance)
        
    except ValueError:
        # If lat/lng not valid numbers
        return jsonify({'error': 'Invalid lat/lng parameters'}), 400
    except Exception as e:
        # Catch any other errors
        return jsonify({
            'error': 'Failed to fetch nearby hospitals', 
            'details': str(e)
        }), 500
```

---

## 🎨 Frontend Components

### **1. distance.ts - Utility Functions**

```typescript
/**
 * Distance calculation and formatting utilities
 * Used throughout the application for location-based features
 */

export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  /**
   * Haversine formula - calculates great-circle distance
   * 
   * This is the most accurate formula for distances on Earth
   * (within ~0.5% accuracy for all distances)
   * 
   * Better than simpler Pythagorean approximation for
   * distances > 10 km
   * 
   * Time complexity: O(1)
   * Space complexity: O(1)
   */
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;  // Returns distance in km
}

export function estimateTravelTime(distanceKm: number): string {
  /**
   * Estimate travel time based on distance
   * Assumes average city driving speed of 40 km/h
   * (accounting for traffic, stoplights, etc.)
   * 
   * Time complexity: O(1)
   */
  const avgSpeed = 40; // km/h in city
  const timeMinutes = Math.round((distanceKm / avgSpeed) * 60);

  if (timeMinutes < 1) return "< 1 min";
  if (timeMinutes < 60) return `${timeMinutes} min`;

  const hours = Math.floor(timeMinutes / 60);
  const minutes = timeMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export function getMarkerColor(availableBeds: number): string {
  /**
   * Determine marker color based on available beds
   * Used for visual indication on map
   * 
   * Color coding:
   * - Green (> 10): Many beds available
   * - Yellow (1-10): Limited beds
   * - Red (0): No beds available
   */
  if (availableBeds > 10) return "green";
  if (availableBeds > 0) return "yellow";
  return "red";
}

export function formatDistance(km: number): string {
  /**
   * Format distance for display
   * Shows meters for < 1 km, km for >= 1 km
   */
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function getBedStatus(available: number): string {
  /**
   * Get human-readable bed status
   * Used in status badges on recommendation cards
   */
  if (available > 10) return "Available";
  if (available > 0) return "Limited";
  return "Full";
}

export function getGoogleMapsUrl(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): string {
  /**
   * Build Google Maps navigation URL
   * Opens in browser when user clicks "Navigate" button
   * 
   * Example output:
   * https://www.google.com/maps/dir/12.9716,77.5946/13.0827,77.6054
   */
  return `https://www.google.com/maps/dir/${fromLat},${fromLng}/${toLat},${toLng}`;
}
```

### **2. LiveHospitalMap.tsx - Interactive Map**

```typescript
import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/**
 * LiveHospitalMap Component
 * 
 * Purpose: Render an interactive Leaflet map showing:
 * - User's current location (blue marker)
 * - Nearby hospitals (color-coded markers)
 * - Hospital information in popups
 * 
 * Features:
 * - Real-time marker updates
 * - Color coding by bed availability
 * - Zoom and pan controls
 * - Click to show hospital details
 * 
 * Props:
 * - userLocation: User's current GPS coordinates
 * - hospitals: Array of hospital objects with location data
 * - selectedBedType: Filter by ICU/Oxygen/General
 * - onHospitalSelect: Callback when user clicks hospital marker
 */

// Custom marker icons for different states
const createMarkerIcon = (color: "green" | "yellow" | "red" | "blue") => {
  const colorMap = {
    green: "#10b981",    // Tailwind: text-green-600
    yellow: "#f59e0b",   // Tailwind: text-amber-600
    red: "#ef4444",      // Tailwind: text-red-600
    blue: "#3b82f6",     // Tailwind: text-blue-600
  };

  return L.divIcon({
    // HTML content - simple colored circle with H letter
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
    iconSize: [32, 32],      // CSS size
    iconAnchor: [16, 16],    // Center point
    popupAnchor: [0, -16],   // Where popup appears
  });
};

// User location marker (different styling)
const userLocationIcon = L.divIcon({
  html: `
    <div style="
      background-color: #3b82f6;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    ">
      <div style="
        width: 8px;
        height: 8px;
        background: white;
        border-radius: 50%;
        position: relative;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
      "></div>
    </div>
  `,
  className: "user-location-marker",
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
});

// Map center updater component
// Fixes the map view when user location changes
function MapCenterUpdater({ location }) {
  const map = useMap();
  useEffect(() => {
    if (location) {
      map.setView(location, 13);  // Zoom level 13
    }
  }, [location, map]);
  return null;  // Doesn't render anything
}

export default function LiveHospitalMap({
  userLocation,
  hospitals,
  selectedBedType = "ALL",
  onHospitalSelect,
}) {
  // Filter hospitals based on bed type
  const [filteredHospitals, setFilteredHospitals] = useState(hospitals);

  useEffect(() => {
    let filtered = hospitals;

    // Apply bed type filter
    if (selectedBedType === "ICU") {
      filtered = hospitals.filter((h) => (h.available_icu_beds || 0) > 0);
    } else if (selectedBedType === "OXYGEN") {
      filtered = hospitals.filter((h) => (h.available_oxygen_beds || 0) > 0);
    } else if (selectedBedType === "GENERAL") {
      filtered = hospitals.filter((h) => (h.available_general_beds || 0) > 0);
    }

    setFilteredHospitals(filtered);
  }, [hospitals, selectedBedType]);

  // Determine marker color based on total available beds
  const getMarkerColor = (hospital) => {
    const totalBeds =
      (hospital.available_icu_beds || 0) +
      (hospital.available_oxygen_beds || 0) +
      (hospital.available_general_beds || 0);

    if (totalBeds > 10) return "green";
    if (totalBeds > 0) return "yellow";
    return "red";
  };

  // If no location, show loading state
  if (!userLocation) {
    return (
      <div className="flex items-center justify-center h-full bg-muted">
        <p className="text-muted-foreground">Detecting your location...</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full rounded-lg overflow-hidden">
      <MapContainer
        center={[userLocation.lat, userLocation.lng]}
        zoom={13}  // Suitable for city-wide view
        style={{ height: "100%", width: "100%" }}
        zoomControl={true}
      >
        {/* OpenStreetMap tiles */}
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
          maxZoom={19}
        />

        {/* User location marker */}
        <Marker 
          position={[userLocation.lat, userLocation.lng]} 
          icon={userLocationIcon}
        >
          <Popup>
            <div className="text-sm">
              <p className="font-semibold">Your Location</p>
              <p className="text-xs text-muted-foreground">
                {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
              </p>
            </div>
          </Popup>
        </Marker>

        {/* Hospital markers */}
        {filteredHospitals.map((hospital) => (
          <Marker
            key={hospital.hospital_id}
            position={[hospital.latitude, hospital.longitude]}
            icon={createMarkerIcon(getMarkerColor(hospital))}
            eventHandlers={{
              click: () => onHospitalSelect?.(hospital),
            }}
          >
            <Popup>
              {/* Popup content shown when marker is clicked */}
              <div className="w-56">
                <p className="font-semibold text-sm mb-2">
                  {hospital.hospital_name}
                </p>
                <div className="text-xs space-y-1">
                  <p className="text-muted-foreground">{hospital.address}</p>
                  <p className="text-muted-foreground">{hospital.city}</p>
                  <p className="font-medium mt-2">
                    📞 {hospital.contact_number || "N/A"}
                  </p>

                  <div className="mt-2 pt-2 border-t border-border">
                    <p className="font-semibold mb-1">Bed Availability:</p>
                    <p>🏥 ICU: {hospital.available_icu_beds || 0}</p>
                    <p>💨 Oxygen: {hospital.available_oxygen_beds || 0}</p>
                    <p>🛏️ General: {hospital.available_general_beds || 0}</p>
                  </div>

                  {hospital.distance_km && (
                    <div className="mt-2 pt-2 border-t border-border">
                      <p className="font-semibold">
                        📍 {hospital.distance_km.toFixed(1)} km away
                      </p>
                    </div>
                  )}

                  <p
                    className={`mt-2 font-semibold text-xs ${
                      hospital.emergency_status === "AVAILABLE"
                        ? "text-green-600"
                        : hospital.emergency_status === "FULL"
                          ? "text-red-600"
                          : "text-yellow-600"
                    }`}
                  >
                    Status: {hospital.emergency_status}
                  </p>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Update map center when location changes */}
        <MapCenterUpdater location={[userLocation.lat, userLocation.lng]} />
      </MapContainer>
    </div>
  );
}
```

### **3. NearbyHospitalPanel.tsx - Recommendations**

```typescript
/**
 * NearbyHospitalPanel Component
 * 
 * Purpose: Display a scrollable list of nearby hospitals with:
 * - Ranking by distance
 * - Bed availability details
 * - Filtering options
 * - Navigation buttons
 * 
 * Features:
 * - Real-time bed updates
 * - Adjustable search radius
 * - Bed type filtering
 * - Contact and navigation
 */

export default function NearbyHospitalPanel({
  userLocation,
  hospitals,
  loading = false,
  onRefresh,
}) {
  // State for filters
  const [selectedBedType, setSelectedBedType] = useState("ALL");
  const [searchRadius, setSearchRadius] = useState(20); // km

  // Filter logic
  let filtered = hospitals;

  // Filter 1: Bed type
  if (selectedBedType === "ICU") {
    filtered = filtered.filter((h) => (h.available_icu_beds || 0) > 0);
  } else if (selectedBedType === "OXYGEN") {
    filtered = filtered.filter((h) => (h.available_oxygen_beds || 0) > 0);
  } else if (selectedBedType === "GENERAL") {
    filtered = filtered.filter((h) => (h.available_general_beds || 0) > 0);
  }

  // Filter 2: Distance/radius
  if (userLocation && hospitals.length > 0) {
    filtered = filtered.filter((h) => {
      const distance = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        h.latitude,
        h.longitude
      );
      return distance <= searchRadius;
    });
  }

  // Sort by distance (nearest first)
  if (userLocation) {
    filtered = [...filtered].sort((a, b) => {
      const distA = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        a.latitude,
        a.longitude
      );
      const distB = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        b.latitude,
        b.longitude
      );
      return distA - distB;
    });
  }

  // Show only top 5
  const topHospitals = filtered.slice(0, 5);

  return (
    <Card className="h-full flex flex-col border-l">
      {/* Header with filters */}
      <CardHeader className="pb-4">
        <CardTitle>Nearby Hospitals</CardTitle>

        {/* Bed type filter */}
        <div>
          <label className="text-sm font-medium mb-2 block">Bed Type</label>
          <Select value={selectedBedType} onValueChange={setSelectedBedType}>
            <SelectTrigger>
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

        {/* Radius slider */}
        <div>
          <label className="text-sm font-medium mb-2 block">
            Search Radius: {searchRadius} km
          </label>
          <Slider
            value={[searchRadius]}
            onValueChange={(value) => setSearchRadius(value[0])}
            min={1}
            max={20}
            step={1}
          />
        </div>
      </CardHeader>

      {/* Hospital list */}
      <ScrollArea className="flex-1 px-0">
        <div className="space-y-3 px-4">
          {topHospitals.map((hospital) => {
            // Calculate distance for this hospital
            const distance = calculateDistance(
              userLocation.lat,
              userLocation.lng,
              hospital.latitude,
              hospital.longitude
            );

            // Calculate travel time
            const travelTime = estimateTravelTime(distance);

            return (
              <div
                key={hospital.hospital_id}
                className="p-4 rounded-lg border hover:bg-accent transition"
              >
                {/* Hospital name and status */}
                <div className="flex justify-between mb-2">
                  <h3 className="font-semibold text-sm">
                    {hospital.hospital_name}
                  </h3>
                  <Badge variant="secondary">
                    {getBedStatus(totalBeds)}
                  </Badge>
                </div>

                {/* Distance and time */}
                <div className="grid grid-cols-2 gap-2 mb-3 p-2 bg-muted">
                  <div className="text-xs">
                    <p className="text-muted-foreground">Distance</p>
                    <p className="font-semibold">
                      {formatDistance(distance)}
                    </p>
                  </div>
                  <div className="text-xs">
                    <p className="text-muted-foreground">Est. Time</p>
                    <p className="font-semibold">{travelTime}</p>
                  </div>
                </div>

                {/* Bed availability */}
                <div className="grid grid-cols-3 gap-2 mb-3 text-xs">
                  <div className="text-center p-2 bg-blue-50">
                    <p className="text-muted-foreground">ICU</p>
                    <p className="font-bold text-blue-600">
                      {hospital.available_icu_beds || 0}
                    </p>
                  </div>
                  <div className="text-center p-2 bg-amber-50">
                    <p className="text-muted-foreground">O₂</p>
                    <p className="font-bold text-amber-600">
                      {hospital.available_oxygen_beds || 0}
                    </p>
                  </div>
                  <div className="text-center p-2 bg-green-50">
                    <p className="text-muted-foreground">General</p>
                    <p className="font-bold text-green-600">
                      {hospital.available_general_beds || 0}
                    </p>
                  </div>
                </div>

                {/* Contact button */}
                <a
                  href={`tel:${hospital.contact_number}`}
                  className="text-xs text-blue-600 hover:underline mb-3"
                >
                  📞 {hospital.contact_number}
                </a>

                {/* Navigate button */}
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
                  Navigate
                </Button>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </Card>
  );
}
```

### **4. hospital-map.tsx - Route Component**

```typescript
/**
 * Hospital Map Route Component
 * 
 * Purpose: Main page component that orchestrates:
 * - Geolocation detection
 * - Hospital data fetching
 * - Real-time updates
 * - Map and panel integration
 */

export const Route = createFileRoute("/nearby-hospitals")({
  head: () => ({ meta: [{ title: "Hospital Map — MedTrack OPS" }] }),
  component: () => <AppLayout><HospitalMapPage /></AppLayout>,
});

function HospitalMapPage() {
  // State management
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState(null);

  // Geolocation on component mount
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // Success: User granted permission
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setLocationError(null);
        },
        (error) => {
          // Error: User denied or unavailable
          setLocationError(error.code === 1 
            ? "Location permission denied"
            : "Unable to get location"
          );
          
          // Fallback to default location
          setUserLocation({ lat: 12.9716, lng: 77.5946 });
        }
      );
    }
  }, []);

  // Fetch hospitals with real-time updates
  const { 
    data: hospitals = [],
    isLoading,
    error,
    refetch 
  } = useQuery({
    queryKey: ["nearby-hospitals", userLocation?.lat, userLocation?.lng],
    queryFn: async () => {
      if (!userLocation) return [];
      
      // Call API endpoint
      const response = await api.hospitals.nearby(
        userLocation.lat,
        userLocation.lng,
        20  // 20 km radius
      );
      return response;
    },
    enabled: !!userLocation,
    refetchInterval: 5000,  // Auto-refresh every 5 seconds
  });

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="border-b p-4">
        <h1 className="text-3xl font-bold">Hospital Locator</h1>
        <p className="text-muted-foreground">
          Find nearby hospitals with real-time bed availability
        </p>
      </div>

      {/* Error alerts */}
      {locationError && <Alert variant="destructive">{locationError}</Alert>}
      {error && <Alert variant="destructive">Failed to fetch hospitals</Alert>}

      {/* Main layout: Map + Panel */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
        {/* Left: Map (2/3 on desktop) */}
        <div className="lg:col-span-2">
          <LiveHospitalMap
            userLocation={userLocation}
            hospitals={hospitals}
          />
        </div>

        {/* Right: Panel (1/3 on desktop) */}
        <div>
          <NearbyHospitalPanel
            userLocation={userLocation}
            hospitals={hospitals}
            loading={isLoading}
            onRefresh={refetch}
          />
        </div>
      </div>
    </div>
  );
}
```

### **5. API Service Update (api.ts)**

```typescript
/**
 * Updated API service with nearby hospitals endpoint
 */

export const api = {
  // ... existing routes ...
  
  hospitals: {
    list: () => request("/hospitals"),
    create: (data: unknown) => request("/hospitals", { 
      method: "POST", 
      body: JSON.stringify(data) 
    }),
    update: (id: string, data: unknown) => request(`/hospitals/${id}`, { 
      method: "PUT", 
      body: JSON.stringify(data) 
    }),
    remove: (id: string) => request(`/hospitals/${id}`, { 
      method: "DELETE" 
    }),
    
    // NEW: Nearby hospitals endpoint
    nearby: (lat: number, lng: number, radius?: number) => {
      const params = new URLSearchParams({
        lat: lat.toString(),
        lng: lng.toString(),
        ...(radius && { radius: radius.toString() }),
      });
      return request(`/nearby-hospitals?${params.toString()}`);
    },
  },
  
  // ... rest of API ...
};
```

---

## 📊 Data Flow Examples

### **Example 1: User Opens Map Page**

```
1. Component mounts
2. useEffect runs geolocation
3. Browser asks for location permission
4. User clicks "Allow"
5. setUserLocation({ lat: 12.9716, lng: 77.5946 })
6. useQuery dependency triggers
7. queryFn calls api.hospitals.nearby(12.9716, 77.5946, 20)
8. Flask endpoint /api/nearby-hospitals runs
9. Calculates distances for all hospitals
10. Returns hospitals sorted by distance
11. setState: hospitals = [...]
12. Components re-render with data
13. Map shows markers
14. Panel shows recommendation cards
```

### **Example 2: User Filters by ICU Only**

```
1. User opens bed type dropdown
2. Selects "ICU Only"
3. setSelectedBedType("ICU")
4. useEffect triggered in NearbyHospitalPanel
5. Filters hospitals: filter(h => h.available_icu_beds > 0)
6. Only hospitals with ICU beds shown
7. Component re-renders
8. API is NOT called (local filtering)
9. Panel updates instantly
```

### **Example 3: Auto-Refresh Every 5 Seconds**

```
Every 5000 ms:
1. useQuery refetchInterval triggers
2. queryFn executes again
3. api.hospitals.nearby() called
4. Backend queries fresh database data
5. Response received
6. setState: hospitals = [...]
7. Components detect new data
8. Map markers update colors (if bed counts changed)
9. Panel cards update (if distances/times changed)
10. No page refresh needed
```

---

## 🎯 Key Concepts Explained

### **Why Haversine Formula?**
- Accounts for Earth's curvature
- ~0.5% accuracy for all distances
- Better than flat-earth Pythagorean for > 10 km
- Standard in location-based services

### **Why Filter on Frontend?**
- Bed type filter: No new API call needed
- User sees instant results
- Reduces server load
- Better UX (no loading spinner)

### **Why Sort on Backend?**
- Distances calculated once
- Always consistent sorting
- Better performance (calculations done on backend)
- Cleaner frontend code

### **Why Auto-Refresh Every 5 Seconds?**
- Balances freshness vs. server load
- Real-time bed changes visible quickly
- Not too aggressive (would hammer server)
- Customizable if needed

---

## 🐛 Error Handling

```typescript
// Geolocation errors
navigator.geolocation.getCurrentPosition(
  (position) => { /* Success */ },
  (error) => {
    // error.code:
    // 1 = Permission denied
    // 2 = Position unavailable
    // 3 = Timeout
  }
);

// API errors
try {
  const response = await api.hospitals.nearby(lat, lng);
} catch (err) {
  console.error("API failed:", err);
  // Show error alert to user
}

// Flask backend error handling
except ValueError:
  # Invalid lat/lng
  return jsonify({'error': 'Invalid parameters'}), 400
except Exception as e:
  # Any other error
  return jsonify({'error': 'Server error', 'details': str(e)}), 500
```

---

## ✅ Testing Examples

```bash
# Test 1: Geolocation
- Open DevTools
- Simulate location: Chrome → More Tools → Sensors
- Set lat/lng
- Verify marker appears

# Test 2: API Endpoint
curl "http://localhost:5000/api/nearby-hospitals?lat=12.9716&lng=77.5946&radius=20"

# Test 3: Filtering
- Select "ICU Only"
- Verify only ICU hospitals shown
- Count should decrease

# Test 4: Real-Time
- Update bed_availability in MySQL
- Wait 5 seconds
- Verify marker colors change
```

---

This is a complete walkthrough of all code added for the location-based hospital recommendation feature. Each component is self-contained and well-documented.
