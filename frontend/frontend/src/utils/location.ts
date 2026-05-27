/**
 * Browser Geolocation utility for patient location detection.
 * Wraps navigator.geolocation with Promise-based API and error handling.
 */

export interface PatientLocation {
  lat: number;
  lng: number;
  accuracy: number; // meters
  timestamp: number;
}

export interface LocationError {
  code: "UNSUPPORTED" | "PERMISSION_DENIED" | "POSITION_UNAVAILABLE" | "TIMEOUT";
  message: string;
}

/**
 * Get the patient's current position using the browser Geolocation API.
 * Returns a Promise that resolves with coordinates or rejects with a structured error.
 */
export function getCurrentLocation(): Promise<PatientLocation> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject({
        code: "UNSUPPORTED",
        message: "Geolocation is not supported by your browser.",
      } satisfies LocationError);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        });
      },
      (err) => {
        const errorMap: Record<number, LocationError> = {
          [err.PERMISSION_DENIED]: {
            code: "PERMISSION_DENIED",
            message:
              "Location permission denied. Please allow location access in your browser settings and refresh.",
          },
          [err.POSITION_UNAVAILABLE]: {
            code: "POSITION_UNAVAILABLE",
            message:
              "Location information is unavailable. Please check your device's location services.",
          },
          [err.TIMEOUT]: {
            code: "TIMEOUT",
            message: "Location request timed out. Please try again.",
          },
        };
        reject(errorMap[err.code] || { code: "TIMEOUT", message: err.message });
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000, // Cache for 1 minute
      }
    );
  });
}
