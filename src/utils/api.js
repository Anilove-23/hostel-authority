const isRenderHost = typeof window !== "undefined" && window.location.hostname.includes("onrender.com");
const DEFAULT_URL = isRenderHost ? "https://hostel-backend-cveq.onrender.com" : "http://localhost:4000";
const BASE_URL = (import.meta.env.VITE_API_URL || DEFAULT_URL).replace(/\/$/, "");
let refreshPromise = null;

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const sessionId = localStorage.getItem('sessionId');
      if (!sessionId) throw new Error('Session identifier missing');
      const response = await fetch(`${BASE_URL}/api/authority/refresh`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId },
        body: '{}',
      });
      if (!response.ok) throw new Error('Session refresh failed');
      return response.json();
    })().finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

export async function apiFetch(
  endpoint,
  options = {},
  retried = false
) {

  const role = localStorage.getItem("role");

  const response = await fetch(
    `${BASE_URL}${endpoint}`,
    {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        role: role || "",
        ...(options.headers || {}),
      },
    }
  );

  /* ================= AUTO LOGOUT ================= */

  const isAuthEndpoint = 
    endpoint.startsWith("/api/auth/") || 
    endpoint.startsWith("/api/authority/login") ||
    endpoint.startsWith("/api/authority/refresh") ||
    endpoint.startsWith("/api/authority/logout") ||
    endpoint === "/api/authority/me";

  if (!isAuthEndpoint && response.status === 401 && !retried) {
    try {
      await refreshSession();
      return apiFetch(endpoint, options, true);
    } catch {
      localStorage.clear();
      if (window.location.pathname !== "/login") {
        window.location.href = '/login';
      }
      throw new Error('Unauthorized');
    }
  }
  if (!isAuthEndpoint && response.status === 401) {
    localStorage.clear();
    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
    throw new Error("Unauthorized");
  }

  const text =
    await response.text();

  let data = {};

  try {

    data = text
      ? JSON.parse(text)
      : {};

  } catch {

    throw new Error(
      "Invalid server response"
    );
  }

  if (!response.ok) {

    const err = new Error(
      data.message ||
      data.error ||
      "Request failed"
    );
    err.data = data;
    err.status = response.status;
    throw err;
  }

  return data;
}
