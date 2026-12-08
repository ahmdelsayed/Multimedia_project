export function getCurrentRoute() {
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  if (!raw) return { name: "home", params: [] };
  const [name, ...params] = raw.split("/").filter(Boolean);
  return { name, params };
}

export function navigate(path) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  window.location.hash = `#${normalized}`;
}

export function onRouteChange(callback) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}
