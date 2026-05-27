# Hospital Tracker - Live Location Map Architecture

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          USER BROWSER                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              React Application (http://localhost:5173)      │  │
│  │                                                              │  │
│  │  ┌─────────────────────────────────────────────────────┐    │  │
│  │  │         /nearby-hospitals Route                    │    │  │
│  │  │  (hospital-map.tsx)                                │    │  │
│  │  │                                                     │    │  │
│  │  │  State:                                            │    │  │
│  │  │  - userLocation (lat, lng)                        │    │  │
│  │  │  - hospitals (array)                              │    │  │
│  │  │  - loading state                                  │    │  │
│  │  │  - error state                                    │    │  │
│  │  └─────────────────────────────────────────────────────┘    │  │
│  │           │                          │                      │  │
│  │           ▼                          ▼                      │  │
│  │    ┌──────────────────────┐  ┌──────────────────────┐      │  │
│  │    │  LiveHospitalMap     │  │ NearbyHospitalPanel  │      │  │
│  │    │  (2/3 width)         │  │ (1/3 width)          │      │  │
│  │    │                      │  │                      │      │  │
│  │    │ - Leaflet Map        │  │ - Hospital Cards     │      │  │
│  │    │ - OpenStreetMap      │  │ - Bed Type Filter    │      │  │
│  │    │ - User Location      │  │ - Radius Slider      │      │  │
│  │    │ - Hospital Markers   │  │ - Distance/Time      │      │  │
│  │    │ - Popups             │  │ - Contact Button     │      │  │
│  │    │                      │  │ - Navigate Button    │      │  │
│  │    │ Color Coding:        │  │ - Refresh Button     │      │  │
│  │    │ 🟢 > 10 beds         │  │                      │      │  │
│  │    │ 🟡 1-10 beds         │  │ Sorting:             │      │  │
│  │    │ 🔴 0 beds            │  │ - By distance        │      │  │
│  │    │ 🔵 User location     │  │ - Top 5 shown        │      │  │
│  │    └──────────────────────┘  └──────────────────────┘      │  │
│  │                                                              │  │
│  │  API Integration:                                           │  │
│  │  - api.hospitals.nearby(lat, lng, radius)                  │  │
│  │  - Real-time polling every 5 seconds                       │  │
│  │  - Error handling & fallbacks                              │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                    Geolocation API (browser)
                    navigator.geolocation.getCurrentPosition()
                               │
                               │
                 HTTP Requests (REST API)
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│                      BACKEND (Flask)                                 │
│              (http://localhost:5000/api)                            │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │         GET /api/nearby-hospitals                            │   │
│  │  Query Params: lat, lng, radius (optional)                  │   │
│  │                                                              │   │
│  │  Processing:                                                │   │
│  │  1. Parse latitude & longitude from query params            │   │
│  │  2. Query hospitals from database                           │   │
│  │  3. For each hospital:                                      │   │
│  │     - Calculate distance using Haversine formula            │   │
│  │     - Include bed availability data                         │   │
│  │  4. Filter by radius (default: 20 km)                       │   │
│  │  5. Sort by distance (nearest first)                        │   │
│  │  6. Return JSON response                                    │   │
│  │                                                              │   │
│  │  Haversine Formula:                                         │   │
│  │  distance = 2*R*asin(sqrt(sin²((lat2-lat1)/2) +           │   │
│  │              cos(lat1)*cos(lat2)*sin²((lng2-lng1)/2)))    │   │
│  │  where R = 6371 km (Earth's radius)                        │   │
│  │                                                              │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                          │                                           │
│                          ▼                                           │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │        Database Query & Response Formatting                 │   │
│  │                                                              │   │
│  │  Response Structure:                                        │   │
│  │  [                                                          │   │
│  │    {                                                        │   │
│  │      "hospital_id": 1,                                      │   │
│  │      "hospital_name": "Apollo Hospital",                    │   │
│  │      "latitude": 12.9716,                                   │   │
│  │      "longitude": 77.5946,                                  │   │
│  │      "city": "Bangalore",                                   │   │
│  │      "address": "...",                                      │   │
│  │      "contact_number": "+91-80-XXXXX",                      │   │
│  │      "available_icu_beds": 5,                               │   │
│  │      "available_oxygen_beds": 10,                           │   │
│  │      "available_general_beds": 20,                          │   │
│  │      "emergency_status": "AVAILABLE",                       │   │
│  │      "distance_km": 0.45,  ← Calculated!                   │   │
│  │      "total_beds": 35  ← Computed!                          │   │
│  │    },                                                       │   │
│  │    ...                                                      │   │
│  │  ]                                                          │   │
│  │                                                              │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
└──────────────────────────────┬───────────────────────────────────────┘
                               │
                      MySQL Query
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     MYSQL DATABASE                                   │
│                   (hospital_tracker)                                 │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────────────┐  ┌──────────────────────────────────┐    │
│  │  hospitals           │  │  bed_availability               │    │
│  │  ├─ hospital_id      │  │  ├─ bed_id                      │    │
│  │  ├─ hospital_name    │  │  ├─ hospital_id (FK)            │    │
│  │  ├─ address          │  │  ├─ available_icu_beds          │    │
│  │  ├─ city             │  │  ├─ available_oxygen_beds       │    │
│  │  ├─ latitude ✨      │  │  ├─ available_general_beds      │    │
│  │  ├─ longitude ✨     │  │  ├─ total_icu_beds              │    │
│  │  ├─ contact_number   │  │  ├─ total_oxygen_beds           │    │
│  │  ├─ email            │  │  ├─ total_general_beds          │    │
│  │  ├─ status           │  │  └─ last_updated                │    │
│  │  └─ created_at       │  └──────────────────────────────────┘    │
│  └──────────────────────┘                                           │
│                                                                      │
│  Indexes:                                                            │
│  ✨ idx_latitude_longitude (hospitals)                             │
│  ✨ idx_hospital_id (bed_availability)                             │
│  ✨ idx_last_updated (bed_availability)                            │
│                                                                      │
│  View: hospital_details                                             │
│  Combines hospitals + bed_availability for easy queries             │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Sequence Diagram

```
┌──────────┐                                    ┌──────────┐
│ Browser  │                                    │ Backend  │
└──────────┘                                    └──────────┘
     │                                               │
     │ 1. Page Load                                  │
     │─────────────────────────────────────────────>│
     │                                               │
     │ 2. Request Geolocation (navigator.geo...)    │
     │────────────────────────┐                     │
     │                        │                     │
     │                        ▼                     │
     │    ┌─────────────────────────────────────┐  │
     │    │ Browser asks user for permission    │  │
     │    │ If allowed: get lat/lng             │  │
     │    │ If denied: use default (12.97, 77.59)  │
     │    └─────────────────────────────────────┘  │
     │                        │                     │
     │<───────────────────────┘                     │
     │                                               │
     │ 3. API Request: /api/nearby-hospitals?lat=&lng= │
     │───────────────────────────────────────────────>│
     │                                               │
     │                        4. Query Database     │
     │                        SELECT hospitals...   │
     │                               │              │
     │                               ▼              │
     │                        Database Response    │
     │                        (hospitals + beds)   │
     │                               │              │
     │                        5. Calculate Distances│
     │                        For each hospital:   │
     │                        - Haversine Formula  │
     │                        - Sort by distance   │
     │                               │              │
     │ 6. API Response (JSON)        │              │
     │<───────────────────────────────              │
     │                                               │
     │ 7. Render Map & Panel                        │
     │────────────────────────┐                     │
     │                        │                     │
     │                        ▼                     │
     │    ┌──────────────────────────────────────┐ │
     │    │ Show Leaflet map with markers         │ │
     │    │ Show hospital recommendation cards    │ │
     │    │ Color code markers by bed availability│ │
     │    │ Enable filters (bed type, radius)     │ │
     │    │ Enable navigation buttons             │ │
     │    └──────────────────────────────────────┘ │
     │                        │                     │
     │                        ▼                     │
     │    ┌──────────────────────────────────────┐ │
     │    │ Set Auto-Refresh: 5 seconds          │ │
     │    │ (continuous polling)                  │ │
     │    └──────────────────────────────────────┘ │
     │                                               │
     │ 8. Every 5 seconds:                          │
     │    API Request ──────────────────────────────>│
     │                  <──────────── API Response   │
     │    Update Map & Panel (real-time)            │
     │                                               │
     │ 9. User Interactions:                        │
     │    - Filter by bed type     ──────────────>│ (client-side)
     │    - Adjust radius slider   ──────────────>│ (client-side)
     │    - Click "Navigate"       ──────────────>│ (Google Maps)
     │    - Click "Refresh"        ──────────────>│ (API call)
     │                                               │
```

---

## Component Interaction Diagram

```
┌─────────────────────────────────────────────────────────┐
│              hospital-map.tsx (Route)                  │
│  (Main container, geolocation, API integration)        │
└────────┬────────────────────────────────────────────────┘
         │
         ├─────────────────────┬─────────────────────────┐
         │                     │                         │
         ▼                     ▼                         ▼
    ┌─────────────┐    ┌─────────────┐      ┌───────────────────┐
    │useEffect    │    │useQuery     │      │useState            │
    │for geoloc   │    │hospitals    │      │userLocation        │
    │             │    │             │      │selectedBedType     │
    └─────────────┘    └─────────────┘      │loading, error      │
         │                     │              └───────────────────┘
         │                     │                         │
         └─────────┬───────────┴────────────┬───────────┘
                   │                        │
                   │        Props           │
                   │                        │
         ┌─────────▼────────────┐  ┌───────▼──────────────┐
         │ LiveHospitalMap      │  │NearbyHospitalPanel   │
         │                      │  │                      │
         │ Props:               │  │ Props:               │
         │ - userLocation       │  │ - userLocation       │
         │ - hospitals[]        │  │ - hospitals[]        │
         │ - selectedBedType    │  │ - loading            │
         │ - onHospitalSelect   │  │ - onRefresh()        │
         │                      │  │                      │
         │ Renders:             │  │ Renders:             │
         │ - MapContainer       │  │ - ScrollArea         │
         │ - TileLayer (OSM)    │  │ - Hospital cards     │
         │ - User Marker        │  │ - Filters            │
         │ - Hospital Markers   │  │ - Sliders            │
         │ - Popups             │  │ - Buttons            │
         │                      │  │                      │
         │ Colors via:          │  │ Sorting via:         │
         │ getMarkerColor()     │  │ calculateDistance()  │
         │                      │  │                      │
         └──────────┬───────────┘  └────────┬─────────────┘
                    │                       │
                    └───────────┬───────────┘
                                │
                         distance.ts
                         (utilities)
                                │
                    ┌───────────┼───────────┐
                    │           │           │
                    ▼           ▼           ▼
              calculate    estimate    getMarker
              Distance     Travel      Color
                          Time
```

---

## State Management Flow

```
┌─────────────────────────────────────────────────────────┐
│         React Component State Tree                      │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────────┐
        │   hospital-map.tsx Route Component  │
        └──────────┬────────────────────────────┘
                   │
          ┌────────┼────────┬──────────┐
          │        │        │          │
          ▼        ▼        ▼          ▼
      useState  useState  useState  useRef
         │         │         │        │
         │         │         │        │
    userLoc    bedType   error   interval
    ation                  │      ref
         │         │         │        │
         │         │         │        │
         └────┬────┴────┬────┴────┬───┘
              │         │         │
              ▼         ▼         ▼
      localStorage  local state  UI update
      (optional)    (component)   (render)


Data Flow:
──────────

Geolocation API
    │
    ▼
useState: userLocation { lat, lng }
    │
    ▼
useQuery → Fetch API
    │          │
    │          ▼
    │    api.hospitals.nearby(lat, lng, radius)
    │          │
    │          ▼
    │    Backend: /api/nearby-hospitals
    │          │
    │          ▼
    │    MySQL Database Query
    │          │
    │          ▼
    │    Flask: Calculate distances
    │          │
    │          ▼
    │    JSON Response (hospitals sorted by distance)
    │
    ▼
useState: hospitals[]
    │
    ├─ Props → LiveHospitalMap
    │           │
    │           ▼
    │         Render Map Markers
    │
    └─ Props → NearbyHospitalPanel
              │
              ▼
            Filter & Sort
            Render Cards

Filters (Local State):
──────────────────────
useState: selectedBedType
    │
    ├─ "ICU" → Filter hospitals with ICU beds
    ├─ "OXYGEN" → Filter hospitals with O₂ beds
    ├─ "GENERAL" → Filter hospitals with general beds
    └─ "ALL" → Show all hospitals

useState: searchRadius (slider)
    │
    └─ Filter hospitals within X km

Auto-Refresh:
─────────────
useQuery: refetchInterval = 5000 ms
    │
    ├─ Every 5 seconds
    ├─ Fetches latest hospitals data
    ├─ Updates hospitals[] state
    └─ Components re-render automatically
```

---

## Database Query Flow

```
Client Request:
GET /api/nearby-hospitals?lat=12.9716&lng=77.5946&radius=20

        │
        ▼

Flask Backend (app.py):
@app.route('/api/nearby-hospitals')
def get_nearby_hospitals():
    lat = float(request.args.get('lat'))        → 12.9716
    lng = float(request.args.get('lng'))        → 77.5946
    radius = float(request.args.get('radius', 20))  → 20
        │
        ▼
    SQL Query:
    SELECT h.*, b.*
    FROM hospitals h
    LEFT JOIN bed_availability b
    ON h.hospital_id = b.hospital_id
    WHERE latitude IS NOT NULL
    AND longitude IS NOT NULL
        │
        ▼
    MySQL Database Response:
    ┌────────────────────────────────────┐
    │ hospital_id | hospital_name | ... │
    │ latitude    | longitude      | ... │
    │ ... available_*_beds ...           │
    └────────────────────────────────────┘
        │
        ▼
    Python Processing:
    For each hospital:
        distance = calculate_distance(
            lat,  lng,
            hospital_lat,  hospital_lng
        )
        if distance <= radius:
            hospitals_with_distance.append(h + distance)
        │
        ▼
    Sort by distance (ascending):
    hospitals_with_distance.sort(
        key=lambda x: x['distance_km']
    )
        │
        ▼
    JSON Response:
    [
        {
            "hospital_id": 1,
            "hospital_name": "Apollo Hospital",
            "distance_km": 0.45,    ← Calculated
            "latitude": 12.9716,
            "longitude": 77.5946,
            "city": "Bangalore",
            "available_icu_beds": 5,
            "available_oxygen_beds": 10,
            "available_general_beds": 20,
            ...
        },
        {
            "hospital_id": 3,
            "hospital_name": "Fortis Hospital",
            "distance_km": 2.34,    ← Next nearest
            ...
        },
        ...
    ]
        │
        ▼
    Frontend (React):
    - Stores in hospitals state
    - Passes to LiveHospitalMap
    - Passes to NearbyHospitalPanel
    - Renders markers on map
    - Renders recommendation cards
```

---

## Real-Time Update Cycle

```
┌────────────────────────────────────────┐
│  Initialization (Page Load)            │
└────────────┬─────────────────────────────┘
             │
             ▼
    ┌─────────────────────────┐
    │ 1. Detect user location │
    │    (geolocation API)    │
    └─────────┬───────────────┘
              │
              ▼
    ┌─────────────────────────────────┐
    │ 2. First API call                │
    │    /api/nearby-hospitals         │
    └─────────┬───────────────────────┘
              │
              ▼
    ┌─────────────────────────────────┐
    │ 3. Render map + panel            │
    │    with initial data             │
    └─────────┬───────────────────────┘
              │
              ▼
    ┌─────────────────────────────────┐
    │ 4. Set up auto-refresh (5s)      │
    │    useQuery refetchInterval      │
    └─────────┬───────────────────────┘
              │
              ▼
    ┌─────────────────────────────────┐
    │ ⏰ Timer: 5 seconds              │
    └─────────┬───────────────────────┘
              │
              ▼
    ┌─────────────────────────────────┐
    │ 5. Auto API call (Every 5s)      │
    │    /api/nearby-hospitals         │
    │    (same lat, lng)               │
    └─────────┬───────────────────────┘
              │
              ▼
    ┌─────────────────────────────────┐
    │ 6. Receive updated hospital data │
    │    - New bed counts              │
    │    - Updated availability        │
    └─────────┬───────────────────────┘
              │
              ▼
    ┌─────────────────────────────────┐
    │ 7. Update state (hospitals[])    │
    └─────────┬───────────────────────┘
              │
              ▼
    ┌─────────────────────────────────┐
    │ 8. Components re-render          │
    │    - Marker colors update        │
    │    - Panel data updates          │
    │    - No page refresh needed      │
    └─────────┬───────────────────────┘
              │
              ▼
    ┌─────────────────────────────────┐
    │ ⏰ Timer: 5 seconds              │
    │ → Goes to step 5 (continuous)    │
    └─────────────────────────────────┘

Manual Refresh (User clicks button):
──────────────────────────────────────
    User clicks "Refresh" button
         │
         ▼
    handleRefresh() → refetchHospitals()
         │
         ▼
    Force immediate API call (ignoring timer)
         │
         ▼
    Update hospitals state
         │
         ▼
    Components re-render
         │
         ▼
    Resume normal 5-second cycle
```

---

## Technology Stack Diagram

```
┌─────────────────────────────────────────────┐
│          Frontend Stack                     │
├─────────────────────────────────────────────┤
│                                             │
│  React 19                                   │
│  ├─ Components (functional)                │
│  ├─ Hooks (useState, useEffect, useQuery)  │
│  └─ JSX (TypeScript)                       │
│                                             │
│  TanStack                                   │
│  ├─ React Router (file-based routing)      │
│  ├─ React Query (data fetching + caching)  │
│  └─ Context API (state management)         │
│                                             │
│  Mapping                                    │
│  ├─ Leaflet (map engine)                   │
│  ├─ react-leaflet (React wrapper)          │
│  └─ OpenStreetMap (tiles)                  │
│                                             │
│  UI Framework                               │
│  ├─ Radix UI (headless components)         │
│  ├─ shadcn/ui (pre-built components)       │
│  ├─ Tailwind CSS (styling)                 │
│  └─ Lucide Icons                           │
│                                             │
└─────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────┐
│          Backend Stack                      │
├─────────────────────────────────────────────┤
│                                             │
│  Flask (Python)                             │
│  ├─ HTTP routes (@app.route)               │
│  ├─ JSON responses (jsonify)                │
│  └─ CORS enabled (flask-cors)              │
│                                             │
│  Database Driver                            │
│  ├─ MySQL Connector (mysql.connector)      │
│  ├─ Dictionary cursor (SQL results → dict) │
│  └─ Connection pooling                     │
│                                             │
│  Utilities                                  │
│  ├─ Math (Haversine formula)                │
│  ├─ Security (werkzeug)                    │
│  └─ Serialization (itsdangerous)           │
│                                             │
└─────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────┐
│          Database Stack                     │
├─────────────────────────────────────────────┤
│                                             │
│  MySQL 5.7+                                 │
│  ├─ InnoDB engine                          │
│  ├─ Relational schema                      │
│  └─ Indexes (for performance)              │
│                                             │
│  Tables                                     │
│  ├─ hospitals (with lat/lng)               │
│  ├─ bed_availability                       │
│  ├─ ambulances                             │
│  └─ ... (existing tables)                  │
│                                             │
│  Views                                      │
│  └─ hospital_details (hospitals + beds)    │
│                                             │
└─────────────────────────────────────────────┘
```

---

This architecture provides:
- ✅ Separation of concerns (frontend, backend, database)
- ✅ Real-time data flow
- ✅ Scalable component structure
- ✅ Efficient API communication
- ✅ Interactive user experience
