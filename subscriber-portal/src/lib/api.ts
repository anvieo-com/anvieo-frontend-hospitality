import { cookieHelper } from './cookieHelper';

// Use proxy route instead of direct backend URL
// Backend URL is only known server-side in the proxy route
const API_BASE = '/api/proxy';

interface FetchOptions extends RequestInit {
  token?: string;
}

class ApiClient {
  private refreshPromise: Promise<boolean> | null = null;

  private getToken(): string | null {
    if (typeof document === "undefined") return null;
    return cookieHelper.get('auth_token');
  }

  private async refreshToken(): Promise<boolean> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        
        if (res.ok) {
          const data = await res.json();
          if (data.access_token) {
            cookieHelper.set('auth_token', data.access_token, 7);
            return true;
          }
        }
        return false;
      } catch {
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  async fetch<T = any>(endpoint: string, options: FetchOptions = {}): Promise<T> {
    const { token, ...fetchOptions } = options;
    const authToken = token || this.getToken();

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(fetchOptions.headers as Record<string, string>),
    };

    if (typeof window !== 'undefined' && window.location.pathname === '/hotel/stay-view' &&
        endpoint.startsWith('/hotel/') && !['GET', 'HEAD'].includes((fetchOptions.method || 'GET').toUpperCase())) {
      headers['X-Stay-View'] = '1';
    }

    if (authToken) {
      headers["Authorization"] = `Bearer ${authToken}`;
    }

    let res = await fetch(`${API_BASE}${endpoint}`, {
      ...fetchOptions,
      credentials: fetchOptions.credentials ?? 'include',
      headers,
      cache: 'no-store',
    });

    // If 401 and not a login/auth endpoint, try to refresh token
    if (res.status === 401 && !endpoint.startsWith('/auth/')) {
      const refreshed = await this.refreshToken();
      if (refreshed) {
        const newToken = this.getToken();
        if (newToken) {
          headers["Authorization"] = `Bearer ${newToken}`;
        }
        res = await fetch(`${API_BASE}${endpoint}`, {
          ...fetchOptions,
          credentials: fetchOptions.credentials ?? 'include',
          headers,
          cache: 'no-store',
        });
      }
    }

    if (res.status === 401) {
      const error = await res
        .json()
        .catch(async () => ({ detail: await res.text().catch(() => "Unauthorized") }));
      let message = "Unauthorized";
      if (typeof error.detail === 'string') {
        message = error.detail;
      } else if (Array.isArray(error.detail)) {
        message = error.detail.map((d: any) => `${d.loc.join('.')}: ${d.msg}`).join(', ');
      } else if (typeof error.detail === 'object' && error.detail !== null) {
        message = JSON.stringify(error.detail);
      }

      const revokedHeader = res.headers.get('X-Revoked-Reason');
      const isSessionRevoked = message.toLowerCase().includes('session revoked') || Boolean(revokedHeader);

      if (isSessionRevoked && typeof window !== "undefined") {
        cookieHelper.remove('auth_token');
        window.dispatchEvent(new CustomEvent('concurrent-session-revoked', {
          detail: { 
            message: revokedHeader || message,
            reason: revokedHeader || message
          }
        }));
        throw new Error(revokedHeader || message);
      }

      const noRedirect401 =
        endpoint.startsWith('/auth/login') ||
        endpoint.startsWith('/auth/login-requests') ||
        endpoint.startsWith('/auth/refresh') ||
        endpoint.startsWith('/auth/session-status');

      if (typeof window !== "undefined") {
        if (!noRedirect401) {
          cookieHelper.remove('auth_token');
          if (window.location.pathname !== "/login") {
            window.location.href = "/login";
          }
        }
      }
      throw new Error(message || "Unauthorized");
    }

    if (!res.ok) {
      const error = await res
        .json()
        .catch(async () => ({ detail: await res.text().catch(() => "Request failed") }));
      let message = "Request failed";
      if (typeof error.detail === 'string') {
        message = error.detail;
      } else if (Array.isArray(error.detail)) {
        message = error.detail.map((d: any) => `${d.loc.join('.')}: ${d.msg}`).join(', ');
      } else if (typeof error.detail === 'object' && error.detail !== null) {
        message = JSON.stringify(error.detail);
      }
      const statusText = res.statusText ? ` ${res.statusText}` : "";
      const method = fetchOptions.method || 'GET';
      const errorMsg = `${res.status}${statusText}: ${message} (${method} ${endpoint})`;
      console.error(`[API Error]`, errorMsg);
      throw new Error(errorMsg);
    }

    const data = await res.json();
    if (typeof window !== 'undefined' && headers['X-Stay-View'] === '1' && !endpoint.startsWith('/hotel/cashier/current-shift')) {
      window.dispatchEvent(new Event('anvieo:cashier-shift-refresh'));
    }
    return data;
  }

  get<T = any>(endpoint: string, options?: FetchOptions) {
    return this.fetch<T>(endpoint, { ...options, method: "GET" });
  }

  post<T = any>(endpoint: string, body?: any, options?: FetchOptions) {
    return this.fetch<T>(endpoint, {
      ...options,
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  patch<T = any>(endpoint: string, body?: any, options?: FetchOptions) {
    return this.fetch<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  put<T = any>(endpoint: string, body?: any, options?: FetchOptions) {
    return this.fetch<T>(endpoint, {
      ...options,
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  delete<T = any>(endpoint: string, options?: FetchOptions) {
    return this.fetch<T>(endpoint, { ...options, method: "DELETE" });
  }

  async upload<T = any>(endpoint: string, formData: FormData, options?: FetchOptions): Promise<T> {
    const authToken = options?.token || this.getToken();
    const headers: Record<string, string> = {};
    if (authToken) {
      headers["Authorization"] = `Bearer ${authToken}`;
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: "POST",
      credentials: "include",
      headers,
      body: formData,
    });

    if (!res.ok) {
      const error = await res.json().catch(async () => ({ detail: await res.text().catch(() => "Upload failed") }));
      let message = "Upload failed";
      if (typeof error.detail === 'string') message = error.detail;
      throw new Error(message);
    }

    return res.json();
  }
}

export const api = new ApiClient();

export const apiRequest = async <T = any>(endpoint: string, options?: RequestInit): Promise<T> => {
  return api.fetch<T>(endpoint, options as any);
};

/** Pesan galat untuk pengguna, tanpa kode HTTP di depan dan "(POST /...)" di belakang. */
export const apiErrorMessage = (error: unknown, fallback: string): string => {
  const raw = error instanceof Error ? error.message : '';
  return raw
    .replace(/^Error:\s*/, '')
    .replace(/^\d{3}[^:]*:\s*/, '')
    .replace(/\s*\([A-Z]+\s+\/[^)]+\)$/, '')
    .trim() || fallback;
};
