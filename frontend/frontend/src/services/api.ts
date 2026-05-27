// Centralized API service layer (fetch wrapper).
// Use Vite env var VITE_API_BASE to override in dev/staging/production.
// Default to the backend running on port 5000.
// NOTE: access `import.meta.env.VITE_API_BASE` statically so Vite can statically analyze.
const BASE_URL = typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_BASE
  ? (import.meta as any).env.VITE_API_BASE
  : "http://localhost:5000/api";


async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 30000); // 30s timeout

  try {
    // Attach Authorization header from stored token (if present)
    const token = typeof window !== 'undefined' ? localStorage.getItem('med-track-token') : null;
    const headers = { "Content-Type": "application/json", ...(init?.headers || {}) } as any;
    if (token) headers.Authorization = `Bearer ${token}`;

    // Debug: log outgoing request details
    try { console.debug(`[API REQUEST] ${BASE_URL}${path}`, { method: init?.method || 'GET', headers }); } catch {}

    const res = await fetch(`${BASE_URL}${path}`, {
      headers,
      signal: controller.signal,
      ...init,
    });
    clearTimeout(id);

    if (!res.ok) {
      let msg = `API Error ${res.status}: ${res.statusText}`;
      try {
        const body = await res.json();
        if (body.message) msg = body.message;
        else if (body.error) msg = body.error;
      } catch {}
      console.error(`[API ERROR] ${path}:`, msg);
      throw new Error(msg);
    }
    return res.json() as Promise<T>;
  } catch (err: any) {
    console.error(`[API FETCH FAILED] ${path}:`, err.message);
    if (err.name === 'AbortError') throw new Error("Request timed out. Please check if backend is running on port 5000.");
    throw new Error(`Connection failed: ${err.message}`);
  }
}



export const api = {
  auth: {
    login: (email: string, password: string, role?: string) =>
      request<{ success: boolean; token: string; role: string; user: any; message?: string }>("/auth/login", { 
        method: "POST", 
        body: JSON.stringify({ email, password, role }) 
      }),
    loginPatient: (email: string, password: string) =>
      request<any>("/login/patient", { method: "POST", body: JSON.stringify({ email, password }) }),
    loginStaff: (email: string, password: string) =>
      request<any>("/login/staff", { method: "POST", body: JSON.stringify({ email, password }) }),
    loginAdmin: (email: string, password: string) =>
      request<any>("/login/admin", { method: "POST", body: JSON.stringify({ email, password }) }),
    loginAmbulance: (email: string, password: string) =>
      request<any>("/login/ambulance", { method: "POST", body: JSON.stringify({ email, password }) }),
  },

  hospitals: {
    list: () => request("/hospitals"),
    create: (data: unknown) => request("/hospitals", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: unknown) => request(`/hospitals/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    remove: (id: string) => request(`/hospitals/${id}`, { method: "DELETE" }),
    nearby: (lat: number, lng: number, radius?: number) => {
      const params = new URLSearchParams({
        lat: lat.toString(),
        lng: lng.toString(),
        ...(radius && { range: radius.toString(), radius: radius.toString() }),
      });
      return request<{ hospitals: any[]; meta: { total: number; osm_fetched: number; radius_km: number; patient_lat: number; patient_lng: number } }>(`/hospitals/nearby?${params.toString()}`);
    },
  },
  beds: { update: (hospitalId: string, data: unknown) => request(`/beds/${hospitalId}`, { method: "PUT", body: JSON.stringify(data) }) },
  ambulances: { list: () => request("/ambulances") },
  emergencyRequests: {
    list: () => request("/emergency-requests"),
    create: (data: unknown) => request("/emergency-requests", { method: "POST", body: JSON.stringify(data) }),
  },
  analytics: { summary: () => request("/analytics") },

  // ── Appointments ────────────────────────────
  appointments: {
    create: (data: any) => request("/appointments/create", { method: "POST", body: JSON.stringify(data) }),
    pending: () => request("/appointments/pending"),
    approve: (id: number) => request(`/appointments/approve/${id}`, { method: "PUT" }),
    reject: (id: number) => request(`/appointments/reject/${id}`, { method: "PUT" }),
    patient: (patientId: number) => request(`/my-appointments?patient_id=${patientId}`),
  },

  // ── Notifications ───────────────────────────
  notifications: {
    list: () => request("/notifications"),
    forPatient: (patientId: number) => request<any[]>(`/patient-notifications?patient_id=${patientId}`),
    markRead: (id: number) => request(`/mark-notification-read/${id}`, { method: "POST" }),
    markAllRead: (patientId: number) => request(`/mark-all-read?patient_id=${patientId}`, { method: "POST" }),
  },

  // ── Chatbot ─────────────────────────────────
  chatbot: {
    send: (data: { user_id: number; role: string; message: string }) =>
      request<{ response: string }>("/chatbot", { method: "POST", body: JSON.stringify(data) }),
  },

  // ── Ambulance Tracking & Dispatch ───────────
  ambulance: {
    list: () => request<any[]>("/ambulances"),
    status: (ambulanceId: number) => request<any>(`/ambulance/status?ambulance_id=${ambulanceId}`),
    updateLocation: (data: { ambulance_id: number; current_latitude: number; current_longitude: number }) =>
      request("/ambulance/update-location", { method: "PUT", body: JSON.stringify(data) }),
    updateStatus: (data: { ambulance_id: number; availability_status: string }) =>
      request("/ambulance/update-status", { method: "PUT", body: JSON.stringify(data) }),
    
    // Dispatching
    request: (data: any) => request("/ambulance/request", { method: "POST", body: JSON.stringify(data) }),
    pending: () => request<any[]>("/ambulance/requests/pending"),
    accept: (id: number, ambulanceId: number) => 
      request(`/ambulance/requests/${id}/accept`, { method: "PUT", body: JSON.stringify({ ambulance_id: ambulanceId }) }),
    complete: (id: number) => request(`/dispatch/complete/${id}`, { method: "PUT" }),
    history: () => request<any[]>("/dispatch/history"),
    active: () => request<any[]>("/dispatch/active"),

  },


};
