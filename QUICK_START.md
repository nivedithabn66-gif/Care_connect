# 🚀 Quick Reference - Hospital Tracker Location Feature

## ⚡ Quick Start (5 Minutes)

### **Step 1: Database Setup**
```bash
mysql -u root -p hospital_tracker < sql/migration_add_location_fields.sql
```

### **Step 2: Start Backend**
```bash
python app.py
```
Backend runs on `http://localhost:5000`

### **Step 3: Start Frontend**
```bash
cd frontend/frontend
npm run dev
```
Frontend runs on `http://localhost:5173`

### **Step 4: Access Feature**
Open browser to:
```
http://localhost:5173/nearby-hospitals
```

---

## 🎯 What You'll See

1. **Interactive Map** (left 2/3)
   - Your location (blue marker)
   - Nearby hospitals (colored markers)
   - Zoom/pan controls

2. **Recommendations Panel** (right 1/3)
   - Top 5 nearest hospitals
   - Distance & travel time
   - Available beds (ICU, O₂, General)
   - Contact number
   - Navigate button

3. **Filters** (top of panel)
   - Bed type: All, ICU, Oxygen, General
   - Radius slider: 1-20 km

---

## 📊 Marker Colors

| Color | Meaning |
|-------|---------|
| 🟢 Green | > 10 beds |
| 🟡 Yellow | 1-10 beds |
| 🔴 Red | 0 beds |
| 🔵 Blue | Your location |

---

## 🔌 API Endpoint

```
GET /api/nearby-hospitals?lat={lat}&lng={lng}&radius={km}
```

**Example:**
```bash
curl "http://localhost:5000/api/nearby-hospitals?lat=12.9716&lng=77.5946&radius=20"
```

**Returns:** JSON array of hospitals sorted by distance

---

## 🗂️ File Structure

```
✅ Backend Files Created/Modified:
   app.py - Added /api/nearby-hospitals endpoint
   sql/migration_add_location_fields.sql - Database setup

✅ Frontend Files Created:
   src/lib/distance.ts - Utility functions
   src/components/LiveHospitalMap.tsx - Map component
   src/components/NearbyHospitalPanel.tsx - Panel component
   src/routes/hospital-map.tsx - Main page

✅ Frontend Files Updated:
   src/services/api.ts - Added api.hospitals.nearby()
```

---

## 🧮 Key Functions

### **distance.ts**
```typescript
calculateDistance(lat1, lon1, lat2, lon2) → km
estimateTravelTime(distanceKm) → "X min" or "Xh Ym"
getMarkerColor(availableBeds) → "green" | "yellow" | "red"
getGoogleMapsUrl(lat1, lng1, lat2, lng2) → URL
```

### **API Integration**
```typescript
await api.hospitals.nearby(lat, lng, radius?)
```

---

## 🔄 Real-Time Behavior

- **Auto-refresh**: Every 5 seconds
- **Manual refresh**: Click refresh button
- **Updates**: Markers and panel update automatically
- **No reload**: Smooth real-time experience

---

## 🎯 Features at a Glance

| Feature | Status |
|---------|--------|
| Live geolocation | ✅ |
| Interactive map | ✅ |
| Distance calculation | ✅ |
| Hospital recommendations | ✅ |
| Bed type filtering | ✅ |
| Radius filtering | ✅ |
| Google Maps navigation | ✅ |
| Real-time updates | ✅ |
| Responsive design | ✅ |
| Error handling | ✅ |

---

## 🐛 Troubleshooting

### **Map not showing?**
- Check browser console (F12)
- Verify Leaflet CSS loaded
- Check OpenStreetMap access

### **No hospitals?**
- Ensure hospitals have lat/lng values
- Test API endpoint manually
- Check database connection

### **Location not working?**
- Allow location permission
- Use HTTPS in production
- Check browser compatibility

### **Updates not working?**
- Verify real-time polling (should see API calls)
- Check network tab in dev tools
- Verify database is updating

---

## 📚 Full Documentation

For detailed information, see:
```
IMPLEMENTATION_GUIDE.md - Complete technical guide
FEATURE_SUMMARY.md - Feature overview
```

---

## 🎨 Customization

### **Change refresh interval** (in hospital-map.tsx, ~line 85):
```typescript
refetchInterval: 3000,  // 3 seconds instead of 5
```

### **Change default location** (in hospital-map.tsx, ~line 55):
```typescript
setUserLocation({ lat: 13.0827, lng: 77.6054 });  // New city
```

### **Change search radius** (in hospital-map.tsx, ~line 79):
```typescript
api.hospitals.nearby(lat, lng, 50)  // 50 km instead of 20
```

---

## ✅ Verification Checklist

- [ ] Database migration ran successfully
- [ ] Backend server starts without errors
- [ ] Frontend server starts without errors
- [ ] Can access http://localhost:5173/nearby-hospitals
- [ ] Location marker appears on map
- [ ] Hospital markers show on map
- [ ] Filters work correctly
- [ ] Real-time updates working (5s interval)
- [ ] Navigation button opens Google Maps
- [ ] No console errors

---

## 📞 Testing Commands

### **Test API directly:**
```bash
curl "http://localhost:5000/api/nearby-hospitals?lat=12.9716&lng=77.5946"
```

### **Test with radius:**
```bash
curl "http://localhost:5000/api/nearby-hospitals?lat=12.9716&lng=77.5946&radius=5"
```

### **Check database:**
```sql
USE hospital_tracker;
SELECT hospital_id, hospital_name, latitude, longitude FROM hospitals LIMIT 5;
```

---

## 🚀 Ready to Deploy?

1. ✅ Run database migration
2. ✅ Test API endpoint
3. ✅ Build frontend: `npm run build`
4. ✅ Deploy to production
5. ✅ Update API URL in environment variables

---

## 📝 Notes

- **No new dependencies needed** - Leaflet already installed
- **No breaking changes** - Existing features untouched
- **Backward compatible** - Old routes still work
- **Production ready** - All error handling included

---

## 🎉 You're All Set!

Your Hospital Tracker now has live location-based recommendations!

Questions? Check `IMPLEMENTATION_GUIDE.md` for detailed docs.

**Happy Deploying!** 🚀
