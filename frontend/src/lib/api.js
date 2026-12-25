const configuredApiUrl =
  import.meta.env.VITE_API_URL || "https://shopnest-su9h.onrender.com/api";
const normalizedApiUrl = configuredApiUrl.replace(/\/+$/, "");
const API_URL = /\/api$/i.test(normalizedApiUrl)
  ? normalizedApiUrl
  : `${normalizedApiUrl}/api`;
export async function apiRequest(path, options = {}, token) {
  const headers = {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
  };

  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const raw = await response.text();
  let data = {};

  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    // Preserve the HTTP status when the server sends a non-JSON response.
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
        `Request failed (HTTP ${response.status} at ${path}). Please try again.`,
    );
  }

  return data;
}
