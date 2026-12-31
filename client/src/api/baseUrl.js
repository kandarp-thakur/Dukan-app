// Resolves the base URL every API request is sent to.
// When VITE_API_URL is unset, requests target the same-origin /api/v1 path
// (proxied to localhost:5000 in Vite dev, or served directly by Express in production).
export function resolveApiBaseUrl(env = import.meta.env) {
    const explicit = typeof env?.VITE_API_URL === 'string' ? env.VITE_API_URL.trim() : '';
    if (explicit) return explicit;

    return '/api/v1';
}
