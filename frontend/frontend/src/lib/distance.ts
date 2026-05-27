/**
 * Haversine Formula - Calculate distance between two geographic points
 * Returns distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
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
  return R * c;
}

/**
 * Estimate travel time based on distance and average speed
 * Assumes average speed of 40 km/h in city
 */
export function estimateTravelTime(distanceKm: number): string {
  const avgSpeed = 40; // km/h
  const timeMinutes = Math.round((distanceKm / avgSpeed) * 60);

  if (timeMinutes < 1) return "< 1 min";
  if (timeMinutes < 60) return `${timeMinutes} min`;

  const hours = Math.floor(timeMinutes / 60);
  const minutes = timeMinutes % 60;
  return `${hours}h ${minutes}m`;
}

/**
 * Get marker color based on bed availability
 */
export function getMarkerColor(availableBeds: number): string {
  if (availableBeds > 10) return "green";
  if (availableBeds > 0) return "yellow";
  return "red";
}

/**
 * Format distance to readable string
 */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

/**
 * Get bed status badge text
 */
export function getBedStatus(available: number): string {
  if (available > 10) return "Available";
  if (available > 0) return "Limited";
  return "Full";
}

/**
 * Build Google Maps navigation URL
 */
export function getGoogleMapsUrl(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): string {
  return `https://www.google.com/maps/dir/${fromLat},${fromLng}/${toLat},${toLng}`;
}
