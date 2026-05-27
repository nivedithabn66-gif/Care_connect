import { useAuth, type Role } from "@/context/auth-context";
import { ShieldAlert } from "lucide-react";
import { Link } from "@tanstack/react-router";

export function RoleGuard({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return null;
  const role = user.role.toLowerCase() as Role;
  const isAllowed = allow.some(r => r.toLowerCase() === role);
  
  if (!isAllowed) {

    return (
      <div className="max-w-md mx-auto mt-20 rounded-xl border border-border bg-card p-8 text-center shadow-soft">
        <div className="size-12 mx-auto rounded-full bg-critical/10 text-critical grid place-items-center">
          <ShieldAlert className="size-6" />
        </div>
        <h2 className="mt-4 font-display text-xl font-bold">Unauthorized</h2>
        <p className="text-sm text-muted-foreground mt-2">
          This area is restricted to {allow.join(" / ")} accounts. Your current role is <b className="capitalize">{user.role}</b>.
        </p>
        <Link to="/" className="inline-flex mt-6 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          Back to dashboard
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}
