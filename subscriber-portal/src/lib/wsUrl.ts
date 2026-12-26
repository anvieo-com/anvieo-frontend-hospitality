/**
 * Build a WebSocket URL targeting the backend server.
 * Uses NEXT_PUBLIC_WS_URL or NEXT_PUBLIC_BASE_URL when configured (e.g. Vercel -> VPS),
 * falling back to the page's own host (production, behind Nginx) or port 8001 (local development).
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
  // Port standar berarti situs berada di belakang Nginx, yang meneruskan /api/v1 dan /ws ke backend.
  const host = window.location.port ? `${window.location.hostname}:8001` : window.location.host;
  return `${protocol}//${host}${normalizedPath}`;
}

/**
 * Open an authenticated WebSocket to the backend.
 * The token travels as a subprotocol, never in the URL: Nginx and the backend log full URLs.
 */
export function openBackendWs(path: string, token: string): WebSocket {
  return new WebSocket(buildBackendWsUrl(path), token ? ['bearer', token] : []);
}
