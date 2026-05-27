import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Role = "staff" | "patient" | "operator" | "admin";
export interface User { name: string; email: string; role: Role; user_id: number; hospital_id?: number; phone?: string; }

interface AuthCtx {
  user: User | null;
  login: (data: Partial<User>) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthCtx | null>(null);
const KEY = "med-track-auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem(KEY);
    if (saved) {
      try {
        const u = JSON.parse(saved);
        setUser(u);
      } catch {}
    }
  }, []);

  const login = (data: Partial<User>) => {
    const u: User = { 
      email: data.email || "", 
      role: data.role || "staff", 
      name: data.name || data.email?.split("@")[0] || "User", 
      user_id: data.user_id || 0,
      hospital_id: data.hospital_id
    };
    setUser(u);
    localStorage.setItem(KEY, JSON.stringify(u));
  };

  const logout = () => { setUser(null); localStorage.removeItem(KEY); };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
}
