export type HospitalStatus = "available" | "limited" | "critical";

export interface Hospital {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  lat: number;
  lng: number;
  icuTotal: number;
  icuAvailable: number;
  generalTotal: number;
  generalAvailable: number;
  ambulancesTotal: number;
  ambulancesAvailable: number;
  status: HospitalStatus;
}

export interface Ambulance {
  id: string;
  code: string;
  hospitalId: string;
  status: "available" | "dispatched" | "maintenance";
  driver: string;
  lat: number;
  lng: number;
}

export type Priority = "critical" | "high" | "medium" | "low";
export type RequestStatus = "pending" | "assigned" | "en-route" | "completed" | "cancelled";

export interface EmergencyRequest {
  id: string;
  patient: string;
  age: number;
  priority: Priority;
  bedType: "ICU" | "General" | "Pediatric" | "Emergency";
  needsAmbulance: boolean;
  hospitalId?: string;
  hospitalName?: string;
  status: RequestStatus;
  createdAt: string;
  notes: string;
  contact: string;
}

export interface ActivityEvent {
  id: string;
  type: "bed-update" | "dispatch" | "alert" | "request" | "system";
  message: string;
  hospital?: string;
  timestamp: string;
  severity?: "info" | "warning" | "critical" | "success";
}

export const hospitals: Hospital[] = [
  { id: "H001", name: "Apollo Central Hospital", address: "21 Greams Road", city: "Chennai", phone: "+91 44 2829 3333", lat: 13.0610, lng: 80.2540, icuTotal: 60, icuAvailable: 8, generalTotal: 240, generalAvailable: 42, ambulancesTotal: 12, ambulancesAvailable: 5, status: "limited" },
  { id: "H002", name: "Fortis Memorial Research Inst.", address: "Sector 44", city: "Gurugram", phone: "+91 124 496 2200", lat: 28.4416, lng: 77.0731, icuTotal: 80, icuAvailable: 22, generalTotal: 320, generalAvailable: 110, ambulancesTotal: 18, ambulancesAvailable: 11, status: "available" },
  { id: "H003", name: "AIIMS New Delhi", address: "Sri Aurobindo Marg", city: "New Delhi", phone: "+91 11 2658 8500", lat: 28.5672, lng: 77.2100, icuTotal: 120, icuAvailable: 3, generalTotal: 800, generalAvailable: 24, ambulancesTotal: 24, ambulancesAvailable: 2, status: "critical" },
  { id: "H004", name: "Manipal Hospital", address: "98 HAL Old Airport Rd", city: "Bengaluru", phone: "+91 80 2502 4444", lat: 12.9582, lng: 77.6486, icuTotal: 50, icuAvailable: 14, generalTotal: 200, generalAvailable: 75, ambulancesTotal: 10, ambulancesAvailable: 6, status: "available" },
  { id: "H005", name: "Kokilaben Dhirubhai Ambani", address: "Rao Saheb Achutrao Patwardhan Marg", city: "Mumbai", phone: "+91 22 4269 6969", lat: 19.1330, lng: 72.8260, icuTotal: 70, icuAvailable: 6, generalTotal: 280, generalAvailable: 38, ambulancesTotal: 14, ambulancesAvailable: 4, status: "limited" },
  { id: "H006", name: "Tata Medical Center", address: "14 MAR (E-W)", city: "Kolkata", phone: "+91 33 6605 7000", lat: 22.5640, lng: 88.4310, icuTotal: 40, icuAvailable: 12, generalTotal: 160, generalAvailable: 60, ambulancesTotal: 8, ambulancesAvailable: 5, status: "available" },
];

export const ambulances: Ambulance[] = [
  { id: "A1", code: "AMB-1042", hospitalId: "H001", status: "dispatched", driver: "R. Kumar", lat: 13.055, lng: 80.249 },
  { id: "A2", code: "AMB-1108", hospitalId: "H002", status: "available", driver: "S. Singh", lat: 28.443, lng: 77.075 },
  { id: "A3", code: "AMB-2201", hospitalId: "H003", status: "dispatched", driver: "A. Verma", lat: 28.572, lng: 77.215 },
  { id: "A4", code: "AMB-3010", hospitalId: "H004", status: "available", driver: "M. Reddy", lat: 12.961, lng: 77.652 },
  { id: "A5", code: "AMB-4501", hospitalId: "H005", status: "maintenance", driver: "P. Joshi", lat: 19.130, lng: 72.828 },
];

export const emergencyRequests: EmergencyRequest[] = [
  { id: "ER-2391", patient: "Ravi Mehta", age: 54, priority: "critical", bedType: "ICU", needsAmbulance: true, hospitalId: "H003", hospitalName: "AIIMS New Delhi", status: "en-route", createdAt: new Date(Date.now() - 5 * 60000).toISOString(), notes: "Cardiac arrest, CPR in progress", contact: "+91 98100 12345" },
  { id: "ER-2390", patient: "Priya Sharma", age: 32, priority: "high", bedType: "Emergency", needsAmbulance: true, hospitalId: "H002", hospitalName: "Fortis Memorial", status: "assigned", createdAt: new Date(Date.now() - 12 * 60000).toISOString(), notes: "RTA, multiple fractures", contact: "+91 98201 88321" },
  { id: "ER-2389", patient: "Asha Iyer", age: 67, priority: "high", bedType: "ICU", needsAmbulance: false, hospitalId: "H001", hospitalName: "Apollo Central", status: "completed", createdAt: new Date(Date.now() - 45 * 60000).toISOString(), notes: "Post-op observation", contact: "+91 90030 44210" },
  { id: "ER-2388", patient: "Mohit Yadav", age: 28, priority: "medium", bedType: "General", needsAmbulance: false, status: "pending", createdAt: new Date(Date.now() - 2 * 60000).toISOString(), notes: "High fever, dehydration", contact: "+91 88002 11192" },
  { id: "ER-2387", patient: "Neha Banerjee", age: 41, priority: "low", bedType: "General", needsAmbulance: false, hospitalId: "H006", hospitalName: "Tata Medical", status: "completed", createdAt: new Date(Date.now() - 120 * 60000).toISOString(), notes: "Routine admission", contact: "+91 90876 11293" },
];

export const activityFeed: ActivityEvent[] = [
  { id: "1", type: "alert", message: "ICU capacity critical at AIIMS New Delhi (3 beds left)", hospital: "AIIMS New Delhi", timestamp: new Date(Date.now() - 30000).toISOString(), severity: "critical" },
  { id: "2", type: "dispatch", message: "AMB-1042 dispatched for ER-2391", hospital: "Apollo Central", timestamp: new Date(Date.now() - 90000).toISOString(), severity: "warning" },
  { id: "3", type: "bed-update", message: "2 ICU beds released at Fortis Memorial", hospital: "Fortis Memorial", timestamp: new Date(Date.now() - 240000).toISOString(), severity: "success" },
  { id: "4", type: "request", message: "New emergency request ER-2388 received", timestamp: new Date(Date.now() - 360000).toISOString(), severity: "info" },
  { id: "5", type: "system", message: "Live sync established with 6 facilities", timestamp: new Date(Date.now() - 600000).toISOString(), severity: "info" },
];

export const occupancyTrend = Array.from({ length: 12 }, (_, i) => ({
  hour: `${i * 2}:00`,
  ICU: 60 + Math.round(Math.sin(i / 2) * 12 + Math.random() * 8),
  General: 45 + Math.round(Math.cos(i / 2) * 10 + Math.random() * 8),
  Emergency: 30 + Math.round(Math.sin(i / 3) * 14 + Math.random() * 10),
}));

export const dailyRequests = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => ({
  day: d,
  critical: 8 + Math.round(Math.random() * 6),
  high: 14 + Math.round(Math.random() * 8),
  medium: 22 + Math.round(Math.random() * 10),
  low: 30 + Math.round(Math.random() * 12),
}));

export const responseTimes = Array.from({ length: 8 }, (_, i) => ({
  week: `W${i + 1}`,
  minutes: 9 + Math.round(Math.random() * 6),
}));

export function getKpis() {
  const totalIcu = hospitals.reduce((s, h) => s + h.icuTotal, 0);
  const availIcu = hospitals.reduce((s, h) => s + h.icuAvailable, 0);
  const totalGen = hospitals.reduce((s, h) => s + h.generalTotal, 0);
  const availGen = hospitals.reduce((s, h) => s + h.generalAvailable, 0);
  const totalAmb = hospitals.reduce((s, h) => s + h.ambulancesTotal, 0);
  const availAmb = hospitals.reduce((s, h) => s + h.ambulancesAvailable, 0);
  const active = emergencyRequests.filter(r => ["pending", "assigned", "en-route"].includes(r.status)).length;
  const critical = emergencyRequests.filter(r => r.priority === "critical" && r.status !== "completed").length;
  const occupancy = Math.round(((totalIcu + totalGen - availIcu - availGen) / (totalIcu + totalGen)) * 100);
  return { hospitals: hospitals.length, totalIcu, availIcu, totalGen, availGen, totalAmb, availAmb, active, critical, occupancy };
}

export interface Appointment {
  id: string;
  patient: string;
  hospitalId: string;
  hospitalName: string;
  department: string;
  doctor: string;
  date: string;
  time: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
}

export const appointments: Appointment[] = [
  { id: "AP-1042", patient: "You", hospitalId: "H002", hospitalName: "Fortis Memorial", department: "Cardiology", doctor: "Dr. R. Mehta", date: "2026-05-12", time: "10:30", status: "confirmed" },
  { id: "AP-1041", patient: "You", hospitalId: "H004", hospitalName: "Manipal Hospital", department: "Orthopedics", doctor: "Dr. S. Iyer", date: "2026-05-15", time: "14:00", status: "pending" },
  { id: "AP-1038", patient: "You", hospitalId: "H001", hospitalName: "Apollo Central", department: "General Medicine", doctor: "Dr. A. Khan", date: "2026-04-28", time: "09:00", status: "completed" },
];

export interface Mission {
  id: string;
  ambulance: string;
  driver: string;
  patient: string;
  priority: Priority;
  pickup: string;
  pickupCoords: [number, number];
  destination: string;
  destCoords: [number, number];
  status: "assigned" | "en-route" | "arrived" | "onboard" | "completed";
  eta: string;
  distance: string;
  startedAt: string;
}

export const missions: Mission[] = [
  { id: "M-9001", ambulance: "AMB-1042", driver: "R. Kumar", patient: "Ravi Mehta, 54", priority: "critical", pickup: "MG Road, Chennai", pickupCoords: [13.058, 80.252], destination: "Apollo Central Hospital", destCoords: [13.061, 80.254], status: "en-route", eta: "4 min", distance: "1.2 km", startedAt: new Date(Date.now() - 6 * 60000).toISOString() },
  { id: "M-9000", ambulance: "AMB-1108", driver: "S. Singh", patient: "Priya Sharma, 32", priority: "high", pickup: "Sector 50, Gurugram", pickupCoords: [28.438, 77.069], destination: "Fortis Memorial", destCoords: [28.442, 77.073], status: "arrived", eta: "0 min", distance: "0.0 km", startedAt: new Date(Date.now() - 18 * 60000).toISOString() },
  { id: "M-8998", ambulance: "AMB-3010", driver: "M. Reddy", patient: "Asha Iyer, 67", priority: "medium", pickup: "Indiranagar, Bengaluru", pickupCoords: [12.972, 77.640], destination: "Manipal Hospital", destCoords: [12.958, 77.649], status: "completed", eta: "—", distance: "3.4 km", startedAt: new Date(Date.now() - 90 * 60000).toISOString() },
];

