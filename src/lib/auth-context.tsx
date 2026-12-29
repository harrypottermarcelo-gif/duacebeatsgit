"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { AccountStatus, Permission, UserRole } from "@/server/rbac";
import { IS_PANEL_ENABLED } from "@/lib/demo-mode";

export interface AuthUser {
  id: string;
  username: string | null;
  email: string;
  role: UserRole;
  status: AccountStatus;
  permissions: Permission[];
  fullName: string;
  artistName: string;
  phone: string;
  avatarUrl: string | null;
  address?: string;
  city?: string;
  country?: string;
  bio?: string;
  socialLinks?: {
    instagram?: string;
    youtube?: string;
    spotify?: string;
    appleMusic?: string;
    tiktok?: string;
    website?: string;
  };
  isOwner: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  dashboardPath: string;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [dashboardPath, setDashboardPath] = useState("/minha-conta");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!IS_PANEL_ENABLED) {
      setUser(null);
      setDashboardPath("/minha-conta");
      setLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated && data.user) {
          setUser(data.user);
          setDashboardPath(data.dashboardPath || "/dashboard");
        } else {
          setUser(null);
          setDashboardPath("/minha-conta");
        }
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setDashboardPath("/minha-conta");
  }, []);

  return (
    <AuthContext.Provider value={{ user, dashboardPath, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

