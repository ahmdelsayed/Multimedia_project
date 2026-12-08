/**
 * Shared Fetch API helper. The default is same-origin so the frontend always
 * talks to the FastAPI instance that served it (including a fallback port).
 * A custom base may be supplied explicitly for controlled development tests.
 */
export async function apiRequest(path, options = {}) {
  const base = String(window.MULTIMEDIA_API_BASE || "").replace(/\/$/, "");
  const normalizedPath = String(path || "").startsWith("/") ? String(path) : `/${path}`;
  const headers = { ...(options.headers || {}) };
  const hasFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (options.body != null && !hasFormData && !Object.keys(headers).some((key) => key.toLowerCase() === "content-type")) {
    headers["Content-Type"] = "application/json";
  }
  const response = await fetch(`${base}${normalizedPath}`, { ...options, headers, cache: options.cache || "no-store" });
  if (!response.ok) {
    let detail = `API request failed (${response.status} ${response.statusText})`;
    try { const payload = await response.clone().json(); if (payload.detail) detail = String(payload.detail); } catch { /* retain HTTP detail */ }
    throw new Error(detail);
  }
  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("application/json") ? response.json() : response.text();
}
