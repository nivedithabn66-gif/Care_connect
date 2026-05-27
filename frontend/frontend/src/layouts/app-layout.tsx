import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  LayoutDashboard, Hospital, Siren, Map as MapIcon, BarChart3, Bell, Search, Menu,
  Sun, Moon, LogOut, ShieldAlert, BedDouble, Truck, ListChecks, CalendarPlus,
  MapPin, PhoneCall, AlarmClock, Navigation, History, Radio,
} from "lucide-react";
import { useAuth, type Role } from "@/context/auth-context";
import { useTheme } from "@/context/theme-context";
import { Toaster } from "sonner";
import { liveSocket } from "@/services/socket";
import { toast } from "sonner";

type NavItem = { to: string; label: string; icon: any; end?: boolean };

const navByRole: Record<Role, NavItem[]> = {
  staff: [
    { to: "/", label: "Resource Dashboard", icon: LayoutDashboard, end: true },
    { to: "/staff-appointments", label: "Appointment Requests", icon: ListChecks },
    { to: "/bed-management", label: "Bed Management", icon: BedDouble },
    { to: "/hospitals", label: "Hospitals", icon: Hospital },
    { to: "/ambulance-status", label: "Ambulance Status", icon: Truck },
    { to: "/emergency-queue", label: "Emergency Queue", icon: ListChecks },
    { to: "/analytics", label: "Hospital Analytics", icon: BarChart3 },
  ],
  patient: [
    { to: "/", label: "Home", icon: LayoutDashboard, end: true },
    { to: "/my-appointments", label: "My Appointments", icon: AlarmClock },
    { to: "/ambulance-request", label: "Ambulance Request", icon: PhoneCall },
    { to: "/sos", label: "SOS Emergency", icon: Siren },
  ],
  operator: [
    { to: "/", label: "Ambulance Tracking", icon: Siren, end: true },
    { to: "/sos-alerts", label: "SOS Alerts", icon: Radio },
    { to: "/dispatch-history", label: "Dispatch History", icon: History },
  ],

  admin: [
    { to: "/", label: "Admin Dashboard", icon: LayoutDashboard, end: true },
    { to: "/hospitals", label: "Hospital Management", icon: Hospital },
    { to: "/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/bed-management", label: "Bed Management", icon: BedDouble },
  ],
};

const roleMeta: Record<Role, { label: string; tag: string }> = {
  staff: { label: "Hospital Staff", tag: "Resource Console" },
  patient: { label: "Patient", tag: "Care Portal" },
  operator: { label: "Ambulance Operator", tag: "Dispatch Cabin" },
  admin: { label: "Administrator", tag: "Admin Console" },
};

export default function AppLayout({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: s => s.location.pathname });
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) navigate({ to: "/login" });
  }, [user, navigate]);

  useEffect(() => {
    liveSocket.connect();
    const off = liveSocket.on("alert", (p: any) => {
      toast.warning(p.message ?? "Live alert", { description: "Real-time update from operations grid." });
    });
    return () => { off(); liveSocket.disconnect(); };
  }, []);

  const nav = useMemo(() => user ? (navByRole[user.role.toLowerCase() as Role] || []) : [], [user]);

  if (!user) return null;
  const meta = roleMeta[user.role.toLowerCase() as Role] || { label: "User", tag: "Dashboard" };
  const isActive = (to: string, end?: boolean) => end ? path === to : path === to || path.startsWith(to + "/");


  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <aside className={`fixed lg:static z-40 inset-y-0 left-0 w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border transform transition-transform ${open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="h-16 flex items-center gap-2 px-5 border-b border-sidebar-border">
          <div className="size-9 rounded-lg bg-sidebar-primary text-sidebar-primary-foreground grid place-items-center">
            <ShieldAlert className="size-5" />
          </div>
          <div>
            <div className="font-display font-bold text-base tracking-tight">MedTrack</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-sidebar-foreground/60">
              {roleMeta[user.role.toLowerCase() as Role]?.tag || "Dashboard"}
            </div>
          </div>
        </div>

        <nav className="p-3 space-y-1 overflow-y-auto" style={{ maxHeight: "calc(100vh - 9rem)" }}>
          <div className="px-2 pt-1 pb-2 text-[10px] uppercase tracking-[0.2em] text-sidebar-foreground/50">{meta.label}</div>
          {nav.map(item => {
            const active = isActive(item.to, item.end);
            return (
              <Link key={item.to} to={item.to} onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  active ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-soft" : "hover:bg-sidebar-accent text-sidebar-foreground/80"
                }`}>
                <item.icon className="size-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-sidebar-border bg-sidebar">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="size-9 rounded-full bg-sidebar-accent grid place-items-center font-semibold">
              {user.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{user.name}</div>
              <div className="text-xs text-sidebar-foreground/60 capitalize">{meta.label}</div>
            </div>
            <button onClick={logout} className="text-sidebar-foreground/70 hover:text-sidebar-foreground p-1.5 rounded hover:bg-sidebar-accent" aria-label="Logout">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {open && <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 lg:px-6 border-b border-border bg-card/70 backdrop-blur sticky top-0 z-20 flex items-center gap-3">
          <button className="lg:hidden p-2" onClick={() => setOpen(true)}><Menu className="size-5" /></button>

          <div className="hidden md:flex items-center gap-2 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input placeholder="Search hospitals, requests, ambulances…"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-secondary text-sm border border-transparent focus:border-ring focus:outline-none" />
            </div>
          </div>

          <div className="flex-1 md:hidden" />

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-success/10 text-success border border-success/20">
              <span className="size-1.5 rounded-full bg-success animate-pulse" />
              Live grid
            </span>
            <button onClick={toggle} className="p-2 rounded-lg hover:bg-secondary" aria-label="Toggle theme">
              {theme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </button>
            <button className="relative p-2 rounded-lg hover:bg-secondary" aria-label="Notifications">
              <Bell className="size-4" />
              <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-critical pulse-ring" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">{children}</main>

        {user.role === "patient" && path !== "/sos" && (
          <button
            onClick={() => navigate({ to: "/sos" })}
            className="fixed bottom-6 right-6 z-30 size-16 rounded-full bg-critical text-critical-foreground grid place-items-center shadow-glow pulse-ring hover:scale-105 transition-transform"
            aria-label="SOS Emergency"
          >
            <div className="text-center">
              <Siren className="size-5 mx-auto" />
              <div className="text-[10px] font-bold mt-0.5">SOS</div>
            </div>
          </button>
        )}
      </div>

      <Toaster position="top-right" richColors closeButton />
    </div>
  );
}
