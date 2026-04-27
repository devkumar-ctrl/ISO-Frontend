/**
 * API origin for fetch calls.
 * In Vite dev, default to same-origin `/api` so vite.config.js proxy forwards to the backend
 * (avoids CORS and the classic "<!DOCTYPE ... is not valid JSON" when the SPA HTML is returned).
 *
 * Production: set VITE_API_URL (e.g. https://api.yourdomain.com).
 */
export function getApiBaseUrl() {
  const fromEnv =
    typeof import.meta.env.VITE_API_URL === 'string' ? import.meta.env.VITE_API_URL.trim() : ''
  if (fromEnv) return fromEnv
  if (import.meta.env.DEV) return ''
  return 'http://localhost:3001'
}
