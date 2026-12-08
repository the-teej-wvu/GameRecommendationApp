const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:8000" : "");

export async function api(path, options = {}) {
  const token = sessionStorage.getItem("access_token");
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const detail = Array.isArray(body.detail)
      ? body.detail.map((item) => `${item.loc?.at(-1) || "Field"}: ${item.msg}`).join(" · ")
      : body.detail;
    throw new Error(typeof detail === "string" ? detail : `Request failed (${response.status})`);
  }
  return response.status === 204 ? null : response.json();
}

export async function signIn(email, password) {
  const result = await api("/auth/login", {
    method: "POST", body: JSON.stringify({ email, password }),
  });
  sessionStorage.setItem("access_token", result.access_token);
  return result.user;
}

export async function signOut() {
  try { await api("/auth/logout", { method: "POST" }); } catch {
    // Logout is stateless; clearing the browser token is enough even if it expired.
  } finally {
    sessionStorage.removeItem("access_token");
  }
}
