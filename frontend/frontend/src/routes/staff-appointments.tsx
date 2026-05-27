import { createFileRoute } from "@tanstack/react-router";
import AppLayout from "@/layouts/app-layout";
import { RoleGuard } from "@/components/role-guard";
import StaffAppointments from "@/pages/StaffAppointments";

export const Route = createFileRoute("/staff-appointments")({
  head: () => ({ meta: [{ title: "Appointment Requests — MedTrack OPS" }] }),
  component: () => (
    <AppLayout>
      <RoleGuard allow={["staff", "admin"]}>
        <StaffAppointments />
      </RoleGuard>
    </AppLayout>
  ),
});
