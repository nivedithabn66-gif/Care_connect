# Hospital Tracker - Location-Based Hospital Recommendation Feature
## Complete Implementation Guide

---

## 📋 Overview

This implementation adds a **live location-based hospital recommendation system** to the Hospital Tracker project. Users can now:

✅ See their real-time location on an interactive map  
✅ View nearby hospitals with live bed availability  
✅ Filter hospitals by bed type (ICU, Oxygen, General)  
✅ Get distance and estimated travel time  
✅ Navigate to hospitals using Google Maps  
✅ Real-time updates every 5 seconds  

---

## 📁 Files Created/Modified

### **Backend (Flask)**
- ✅ `app.py` - Added `GET /api/nearby-hospitals` endpoint
- ✅ `sql/migration_add_location_fields.sql` - Schema migration for location tracking

### **Frontend (React/TypeScript)**
- ✅ `src/lib/distance.ts` - Haversine distance calculation utilities
- ✅ `src/components/LiveHospitalMap.tsx` - Interactive Leaflet map component
- ✅ `src/components/NearbyHospitalPanel.tsx` - Hospital recommendations sidebar
- ✅ `src/routes/hospital-map.tsx` - Main page route (uses /nearby-hospitals path)
- ✅ `src/services/api.ts` - Updated with `api.hospitals.nearby()` method

---

## 🔧 Installation & Setup

### **1. Database Migration**

Run the migration to add location indexes:

```sql
mysql -u root -p hospital_tracker < sql/migration_add_location_fields.sql
```

This creates:
- Indexes for faster location queries
- A `hospital_details` view for easy queries
- Sample coordinates for hospitals (if null)

### **2. Backend Setup**

No additional dependencies needed. The Flask app already has all required libraries.

Verify the `/api/nearby-hospitals` endpoint is working:

```bash
curl "http://localhost:5000/api/nearby-hospitals?lat=12.9716&lng=77.5946&radius=20"
```

Expected response:
```json
[
  {
    "hospital_id": 1,
    "hospital_name": "Apollo Hospital",
    "latitude": 12.9716,
    "longitude": 77.5946,
    "address": "...",
    "available_icu_beds": 5,
    "available_oxygen_beds": 10,
    "available_general_beds": 20,
    "emergency_status": "AVAILABLE",
    "distance_km": 0.0,
    "total_beds": 35
  },
  ...
]
```

### **3. Frontend Setup**

Dependencies are already included in `package.json`:
- ✅ `leaflet` - Mapping library
- ✅ `react-leaflet` - React wrapper for Leaflet
- ✅ All Radix UI components
- ✅ Tailwind CSS

Install dependencies (if not done):

```bash
cd frontend/frontend
npm install
```

### **4. Start Development Server**

```bash
cd frontend/frontend
npm run dev
```

Visit: `http://localhost:5173`

---

## 🗺️ How It Works

### **User Flow**

1. **Location Detection** (on page load)
   - Browser requests geolocation permission
   - If granted: Uses GPS coordinates
   - If denied: Falls back to city center (Bangalore: 12.9716, 77.5946)

2. **Map Rendering**
   - Centers on user location
   - Loads hospitals from `/api/nearby-hospitals` endpoint
   - Displays markers with color coding:
     - 🟢 **Green**: > 10 beds available
     - 🟡 **Yellow**: 1-10 beds available
     - 🔴 **Red**: No beds available

3. **Recommendations Panel**
   - Shows top 5 nearest hospitals
   - Filters by bed type (ICU/Oxygen/General)
   - Adjustable search radius (1-20 km)
   - Each card shows:
     - Distance & travel time
     - Available beds by type
     - Contact number
     - Hospital status
     - Navigate button

4. **Real-Time Updates**
   - Automatically refreshes every 5 seconds
   - Manual refresh via button
   - Markers update in real-time

### **Distance Calculation (Haversine Formula)**

```typescript
distance = 2 * R * atan2(√a, √(1-a))

where:
R = Earth's radius (6371 km)
a = sin²(Δφ/2) + cos(φ1) * cos(φ2) * sin²(Δλ/2)
```

This calculates the great-circle distance between two points on Earth.

---

## 🔌 API Endpoints

### **GET /api/nearby-hospitals**

Fetch hospitals sorted by distance from user location.

**Query Parameters:**
```
lat      (required) - Patient latitude
lng      (required) - Patient longitude
radius   (optional) - Search radius in km (default: 20)
```

**Example:**
```bash
GET /api/nearby-hospitals?lat=12.9716&lng=77.5946&radius=20
```

**Response:**
```json
[
  {
    "hospital_id": 1,
    "hospital_name": "Apollo Hospital",
    "latitude": 12.9716,
    "longitude": 77.5946,
    "city": "Bangalore",
    "address": "123 MG Road, Bangalore",
    "contact_number": "+91-80-XXXXX",
    "available_icu_beds": 5,
    "available_oxygen_beds": 10,
    "available_general_beds": 20,
    "total_icu_beds": 50,
    "total_oxygen_beds": 100,
    "total_general_beds": 200,
    "emergency_status": "AVAILABLE",
    "distance_km": 0.45
  }
]
```

---

## 🧩 Component Architecture

### **LiveHospitalMap.tsx**
- Interactive Leaflet map
- OpenStreetMap tiles
- User location marker (blue)
- Hospital markers (color-coded)
- Popup on marker click
- Zoom/pan controls

**Props:**
```typescript
{
  userLocation: { lat: number; lng: number } | null;
  hospitals: Hospital[];
  selectedBedType?: "ICU" | "OXYGEN" | "GENERAL" | "ALL";
  searchRadius?: number;
  onHospitalSelect?: (hospital: Hospital) => void;
}
```

### **NearbyHospitalPanel.tsx**
- Scrollable hospital list
- Bed type filter (dropdown)
- Radius filter (slider)
- Hospital cards with details
- Auto-sorting by distance
- Navigate button (opens Google Maps)
- Refresh button

**Props:**
```typescript
{
  userLocation: { lat: number; lng: number } | null;
  hospitals: Hospital[];
  loading?: boolean;
  onRefresh?: () => void;
}
```

### **hospital-map.tsx Route**
- Main page component
- Handles geolocation
- Fetches hospitals from API
- Manages real-time refresh (5s interval)
- Error handling
- Two-column responsive layout

---

## 🎨 UI Features

### **Map Features**
- Interactive Leaflet map
- Zoom level: 13 (suitable for city-wide view)
- OpenStreetMap attribution
- User location indicator (blue circle)
- Hospital markers with popups showing:
  - Hospital name
  - Address & city
  - Bed availability (ICU, Oxygen, General)
  - Contact number
  - Distance from user
  - Emergency status

### **Panel Features**
- **Bed Type Filter**: All, ICU only, Oxygen only, General only
- **Radius Slider**: 1-20 km adjustable
- **Hospital Cards** showing:
  - Hospital name & city
  - Status badge (Available/Limited/Full)
  - Distance & estimated travel time
  - Bed counts by type (color-coded)
  - Contact number (clickable)
  - Navigate button

### **Responsive Design**
- Desktop: Map (2/3) + Panel (1/3)
- Tablet/Mobile: Stacked vertically
- Full-height layout with proper scrolling

---

## 📊 Marker Color Coding

| Color | Condition | Interpretation |
|-------|-----------|---|
| 🟢 Green | > 10 beds | Many beds available |
| 🟡 Yellow | 1-10 beds | Limited beds |
| 🔴 Red | 0 beds | No beds available |

---

## ⚙️ Configuration

### **Default Settings**
```typescript
// Geolocation fallback (if permission denied)
DEFAULT_LAT = 12.9716  // Bangalore
DEFAULT_LNG = 77.5946  // Bangalore

// Map
INITIAL_ZOOM = 13
MAP_TILES = "OpenStreetMap"

// Real-time updates
AUTO_REFRESH_INTERVAL = 5000 ms  // 5 seconds

// Search
DEFAULT_RADIUS = 20 km
MAX_RADIUS = 20 km
MIN_RADIUS = 1 km

// Display
TOP_HOSPITALS = 5  // Show top 5 nearest
```

### **Customization**

To change default location, update in `hospital-map.tsx`:

```typescript
// Line ~55 - Change fallback location
setUserLocation({ lat: YOUR_LAT, lng: YOUR_LNG });
```

To change refresh interval:

```typescript
// Line ~85 - Change refetchInterval
refetchInterval: 3000,  // 3 seconds
```

---

## 🧪 Testing

### **1. Test Geolocation**
- Click "Allow" when browser asks for location
- Verify blue marker appears at correct location
- Check console for lat/lng coordinates

### **2. Test API Endpoint**
```bash
curl "http://localhost:5000/api/nearby-hospitals?lat=12.9716&lng=77.5946"
```

### **3. Test Bed Type Filter**
- Select "ICU Only" - should show only hospitals with ICU beds
- Select "Oxygen Only" - should show only hospitals with oxygen beds
- Select "General" - should show only hospitals with general beds

### **4. Test Radius Filter**
- Adjust slider from 1-20 km
- Verify hospital count changes accordingly

### **5. Test Navigation**
- Click "Navigate" button
- Should open Google Maps with directions

### **6. Test Real-Time Updates**
- Update bed availability in database
- Wait 5 seconds
- Verify marker colors update
- Verify panel data refreshes

---

## 🚀 Deployment

### **1. Database**
Run migration on production MySQL:

```bash
mysql -u root -p production_db < sql/migration_add_location_fields.sql
```

### **2. Backend**
- Deploy Flask app (no changes to dependencies)
- Ensure `/api/nearby-hospitals` endpoint is accessible
- Test API endpoint

### **3. Frontend**
```bash
cd frontend/frontend
npm run build
```

Deploy the `dist/` folder to your hosting.

---

## 📝 Environment Variables

Add to `.env` if needed:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 🐛 Troubleshooting

### **Map Not Loading**
- Check browser console for errors
- Verify Leaflet CSS is loaded: `leaflet/dist/leaflet.css`
- Check that OpenStreetMap is accessible

### **Geolocation Not Working**
- Browser must support Geolocation API
- HTTPS required in production (HTTP for localhost only)
- User must grant permission

### **Hospitals Not Showing**
- Verify hospitals table has latitude/longitude values
- Check `/api/nearby-hospitals` endpoint manually
- Check browser network tab for API errors

### **Real-Time Updates Not Working**
- Check React Query settings (refetchInterval)
- Verify database is updating correctly
- Check browser's Network tab for API calls

---

## 📚 File Structure

```
hospital_tracker/
├── app.py                          # Flask API (+ /api/nearby-hospitals)
├── sql/
│   └── migration_add_location_fields.sql  # Migration file
└── frontend/frontend/
    └── src/
        ├── lib/
        │   └── distance.ts         # Utility functions
        ├── components/
        │   ├── LiveHospitalMap.tsx     # Map component
        │   └── NearbyHospitalPanel.tsx # Panel component
        ├── routes/
        │   └── hospital-map.tsx    # Route component
        └── services/
            └── api.ts              # API client (updated)
```

---

## ✅ Implementation Checklist

- [x] Database migration created
- [x] Flask API endpoint implemented
- [x] Distance utility functions created
- [x] LiveHospitalMap component built
- [x] NearbyHospitalPanel component built
- [x] Route component created
- [x] API service updated
- [x] Real-time refresh configured
- [x] Error handling added
- [x] Responsive design implemented
- [x] Documentation completed

---

## 🔐 Security Notes

1. **Geolocation**: Only requested on page load
2. **API**: No authentication required for public endpoint
3. **CORS**: Already enabled in Flask app
4. **Data**: No personal data stored beyond coordinates

---

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review Flask logs: `app.py` output
3. Check browser console for errors
4. Verify database connection and data

---

## 🎯 Next Steps

After deployment, consider:
1. **Traffic Layer**: Add real-time traffic integration
2. **Analytics**: Track popular hospitals
3. **Favorites**: Let users save favorite hospitals
4. **Notifications**: Alert when preferred hospital has beds
5. **Ratings**: Allow users to rate hospitals
6. **Reviews**: Add hospital reviews system

---

## 📄 License & Attribution

- **Map**: OpenStreetMap contributors
- **Mapping Library**: Leaflet (BSD 2-Clause)
- **React Wrapper**: react-leaflet (ISC)
- **UI Components**: Radix UI + shadcn/ui
- **Styling**: Tailwind CSS

---

**Version**: 1.0  
**Date**: May 12, 2026  
**Status**: Ready for Deployment ✅
