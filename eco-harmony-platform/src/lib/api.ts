const API_BASE = import.meta.env.VITE_API_BASE_URL || "https://civil-eco-backend.onrender.com/api";
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, "");

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: Record<string, unknown> | FormData;
  token?: string | null;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token } = options;

  const headers: Record<string, string> = {};
  const isFormData = body instanceof FormData;

  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.message || `Request failed: ${response.status}`);
  }

  return data as T;
}

export function getAssetUrl(filePath?: string | null): string {
  if (!filePath) return "";
  if (/^https?:\/\//i.test(filePath) || filePath.startsWith("blob:") || filePath.startsWith("data:")) {
    return filePath;
  }
  const normalized = filePath.startsWith("/") ? filePath : `/${filePath}`;
  return `${API_ORIGIN}${normalized}`;
}

export { API_BASE, API_ORIGIN };
