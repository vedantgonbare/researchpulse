  const BASE_URL = import.meta.env.VITE_API_URL || "/api";

  export async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: "Request failed" }));
    const err = new Error(error.detail || "Request failed");
    err.status = res.status;
    throw err;
  }

  return res.status === 204 ? null : res.json();
}