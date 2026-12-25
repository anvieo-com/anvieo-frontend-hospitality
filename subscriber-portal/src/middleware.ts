import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    if (!payload.exp) return false;
    // Check if token expired (with 5 seconds margin)
    return Date.now() >= payload.exp * 1000 - 5000;
  } catch {
    return true;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Skip static assets, Next.js internal paths, API proxy routes, and static file extensions
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/uploads') ||
    pathname.includes('.') // static files like favicon.ico, images, icons, robots.txt, etc.
  ) {
    return NextResponse.next();
  }

  const rawToken = request.cookies.get('auth_token')?.value;
  const isAuthPage = 
    pathname === '/login' ||
    pathname.startsWith('/login/') ||
    pathname === '/register' ||
    pathname.startsWith('/register/') ||
    pathname === '/forgot-password';

  const isTokenValid = Boolean(rawToken && !isJwtExpired(rawToken));

  // 2. Root path routing:
  if (pathname === '/') {
    if (isTokenValid) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    } else {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // 3. Auth pages (/login, /register, etc.):
  // ALWAYS allow access to auth pages. Never forcefully bounce back to /dashboard to prevent looping redirects!
  if (isAuthPage) {
    return NextResponse.next();
  }

  // 4. Protected routes: If token missing or expired, redirect to /login
  if (!isTokenValid) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    const response = NextResponse.redirect(loginUrl);
    if (rawToken) {
      response.cookies.delete('auth_token');
    }
    return response;
  }

  return NextResponse.next();
}

export const proxy = middleware;

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
