export const cookieHelper = {
  set(name: string, value: string, days?: number) {
    if (typeof document === 'undefined') return;
    let expires = "";
    if (days) {
      const date = new Date();
      date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
      expires = "; expires=" + date.toUTCString();
    }
    const secureFlag = window.location.protocol === 'https:' ? "; Secure" : "";
    document.cookie = `${name}=${encodeURIComponent(value)}${expires}; path=/; SameSite=Lax${secureFlag}`;
  },

  get(name: string): string | null {
    if (typeof document === 'undefined') return null;
    const nameEQ = name + "=";
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length, c.length));
    }
    return null;
  },

  remove(name: string) {
    this.set(name, "", -1);
  }
};

export function setAuthCookie(token: string, days: number = 7) {
  cookieHelper.set('auth_token', token, days);
}

export function getAuthCookie(): string | null {
  return cookieHelper.get('auth_token');
}

export function removeAuthCookie() {
  cookieHelper.remove('auth_token');
}
