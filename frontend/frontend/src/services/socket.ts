// Socket.IO-ready service layer. Replace with real socket.io-client when backend is live.
type Listener = (payload: any) => void;

class LiveSocket {
  private listeners = new Map<string, Set<Listener>>();
  private timer: ReturnType<typeof setInterval> | null = null;

  connect() {
    if (this.timer) return;
    // Simulate server pushes. Replace with: this.io = io(URL); this.io.on(...)
    this.timer = setInterval(() => {
      const events = [
        { event: "bed-update", payload: { hospitalId: "H002", icuAvailable: 20 + Math.floor(Math.random() * 6) } },
        { event: "dispatch", payload: { ambulance: `AMB-${1000 + Math.floor(Math.random() * 9000)}`, hospital: "Fortis Memorial" } },
        { event: "alert", payload: { message: "Bed availability shifted at Apollo Central", severity: "warning" } },
      ];
      const e = events[Math.floor(Math.random() * events.length)];
      this.emit(e.event, e.payload);
    }, 14000);
  }

  disconnect() { if (this.timer) clearInterval(this.timer); this.timer = null; }

  on(event: string, fn: Listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(fn);
    return () => this.listeners.get(event)!.delete(fn);
  }

  private emit(event: string, payload: any) {
    this.listeners.get(event)?.forEach(fn => fn(payload));
  }
}

export const liveSocket = new LiveSocket();
