export type User = {
  id: number;
  email: string;
  name: string;
  status: string;
  role: string;
};

export type Client = {
  id: number;
  name: string;
  place: string;
  notes: string;
  dob?: string;
  tob?: string;
  lat?: number | null;
  lng?: number | null;
  tz?: string;
  gender?: string;
  fatherName?: string;
  motherName?: string;
  chartStyle?: string;
  ayanamsa?: string;
  groupName?: string;
  createdAt?: string | null;
};

export type ApiError = Error & { code?: string };

const apiUrl = String(import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function hasApi() {
  return Boolean(apiUrl);
}

export function getToken() {
  return sessionStorage.getItem("astro_preview_token");
}

export function setToken(token: string | null) {
  if (token) sessionStorage.setItem("astro_preview_token", token);
  else sessionStorage.removeItem("astro_preview_token");
}

export async function api<T>(path: string, options: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.auth !== false) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${apiUrl}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  let payload: { error?: string } | null = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const error = new Error(payload?.error || "request_failed") as ApiError;
    error.code = payload?.error || "request_failed";
    throw error;
  }
  return payload as T;
}

export const googleClientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
