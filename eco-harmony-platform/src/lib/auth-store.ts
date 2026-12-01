import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

export type UserRole = "user" | "citizen" | "worker" | "admin";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  mobile?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  areaType?: "urban" | "rural";
  area?: "Urban" | "Rural";
  role: UserRole;
  isActive?: boolean;
  badges?: Array<{ name: string; icon?: string; earnedAt?: string }>;
  createdAt?: string;
  workerProfile?: {
    approvalStatus: "pending" | "approved" | "rejected";
    points?: number;
    badges?: Array<{ name: string; earnedAt?: string }>;
  };
  settings?: {
    language: "Hindi" | "English";
    voiceEnabled: boolean;
    notifications: boolean;
  };
}

interface AuthResponse {
  success: boolean;
  token: string;
  user: AppUser;
}

interface WorkerRegisterResponse {
  success: boolean;
  pendingApproval: boolean;
  message: string;
  user: AppUser;
}

const USER_KEY = "eco_user";
const TOKEN_KEY = "eco_token";

function normalizeUser(user: AppUser): AppUser {
  return {
    ...user,
    area: user.areaType === "rural" ? "Rural" : "Urban",
  };
}

export function getDashboardRoute(role?: UserRole): "/admin" | "/worker" | "/app" {
  if (role === "admin") return "/admin";
  if (role === "worker") return "/worker";
  return "/app";
}

export function isCitizenRole(role?: UserRole): boolean {
  return role === "user" || role === "citizen";
}

export function getUser(): AppUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AppUser) : null;
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setUser(u: AppUser | null, token?: string | null) {
  if (typeof window === "undefined") return;
  if (u) {
    localStorage.setItem(USER_KEY, JSON.stringify(normalizeUser(u)));
    if (token) localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }
  window.dispatchEvent(new Event("eco-auth"));
}

export async function loginUser(email: string, password: string) {
  const data = await apiRequest<AuthResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  const user = normalizeUser(data.user);
  setUser(user, data.token);
  return user;
}

export async function loginAdmin(email: string, password: string) {
  const data = await apiRequest<AuthResponse>("/auth/admin/login", {
    method: "POST",
    body: { email, password },
  });
  const user = normalizeUser(data.user);
  setUser(user, data.token);
  return user;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  mobile: string;
  address?: string;
  city: string;
  state: string;
  country: string;
  areaType: "urban" | "rural";
  password: string;
  confirmPassword?: string;
}) {
  const data = await apiRequest<AuthResponse>("/auth/register", {
    method: "POST",
    body: payload,
  });
  const user = normalizeUser(data.user);
  setUser(user, data.token);
  return user;
}

export async function registerWorker(formData: FormData) {
  return apiRequest<WorkerRegisterResponse>("/auth/register-worker", {
    method: "POST",
    body: formData,
  });
}

export function useAuth() {
  const [user, setLocal] = useState<AppUser | null>(() => getUser());
  const [token, setTokenState] = useState<string | null>(() => getToken());

  useEffect(() => {
    const sync = () => {
      setLocal(getUser());
      setTokenState(getToken());
    };
    sync();
    window.addEventListener("eco-auth", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("eco-auth", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return {
    user,
    token,
    setUser,
    logout: () => setUser(null),
  };
}
