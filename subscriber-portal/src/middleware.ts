import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Public routes that don't need authentication
const PUBLIC_PATHS = [
  '/',
  '/login',
  '/register',
  '/forgot-password',
];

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
  const isPublicPath = PUBLIC_PATHS.some(path => pathname === path || pathname.startsWith(path + '/'));
  const isTokenValid = Boolean(rawToken && !isJwtExpired(rawToken));

  // 2. Unauthenticated or expired user accessing protected route -> directly redirect to /login
  if (!isTokenValid) {
    if (!isPublicPath) {
      const loginUrl = new URL('/login', request.url);
      if (pathname !== '/') {
        loginUrl.searchParams.set('redirect', pathname);
      }
      const response = NextResponse.redirect(loginUrl);
      if (rawToken) {
        // Clear invalid / expired cookie
        response.cookies.delete('auth_token');
      }
      return response;
    }
    return NextResponse.next();
  }

  // 3. Authenticated user accessing public auth pages (/login, /register, etc.) -> redirect to app
  if (isTokenValid && isPublicPath) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // 4. Authenticated user accessing root "/" -> redirect to app
  if (isTokenValid && pathname === '/') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
