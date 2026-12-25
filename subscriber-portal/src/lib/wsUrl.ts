/**
 * Build a WebSocket URL targeting the backend server.
 * Uses NEXT_PUBLIC_WS_URL or NEXT_PUBLIC_BASE_URL when configured (e.g. Vercel -> VPS),
 * falling back to window.location.hostname:8001 for local development.
 */
export function buildBackendWsUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const configured =
    process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_BASE_URL || '';

  if (configured) {
    const trimmed = configured.trim().replace(/\/+$/, '');
    if (trimmed.startsWith('https://')) {
      return `wss://${trimmed.slice('https://'.length)}${normalizedPath}`;
    }
    if (trimmed.startsWith('http://')) {
      return `ws://${trimmed.slice('http://'.length)}${normalizedPath}`;
    }
    if (trimmed.startsWith('wss://') || trimmed.startsWith('ws://')) {
      return `${trimmed}${normalizedPath}`;
    }
    return `wss://${trimmed}${normalizedPath}`;
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.hostname}:8001${normalizedPath}`;
}
