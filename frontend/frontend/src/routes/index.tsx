import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { useAuth } from "@/context/auth-context";
import PatientDashboard from "@/pages/PatientDashboard";
import StaffDashboard from "@/dashboards/staff-dashboard";
import StaffAppointments from "@/pages/StaffAppointments";
import AmbulanceDashboard from "@/pages/AmbulanceDashboard";
import AdminDashboard from "@/pages/AdminDashboard";
import { RoleGuard } from "@/components/role-guard";


export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Dashboard — MedTrack OPS" }] }),
  component: () => <AppLayout><RoleDashboard /></AppLayout>,
});

function RoleDashboard() {
  const { user } = useAuth();
  if (!user) return null;
  
  const role = user.role.toLowerCase();
  
  if (role === "patient") return <PatientDashboard />;
  if (role === "operator") return <AmbulanceDashboard />;
  if (role === "staff") return <StaffDashboard />;
  if (role === "admin") return <AdminDashboard />;
  
  return <PatientDashboard />; // Fallback
}

