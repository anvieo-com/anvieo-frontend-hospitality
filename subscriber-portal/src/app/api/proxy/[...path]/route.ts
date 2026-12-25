import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

let rawBackend = process.env.BACKEND_URL || 'http://127.0.0.1:8001';
if (rawBackend && !rawBackend.startsWith('http://') && !rawBackend.startsWith('https://')) {
  rawBackend = `https://${rawBackend}`;
}
const BACKEND_URL = rawBackend;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, params);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, params);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, params);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, params);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return proxyRequest(request, params);
}

async function proxyRequest(
  request: NextRequest,
  params: Promise<{ path: string[] }>
) {
  try {
    const { path } = await params;
    let apiPath = path.join('/');
    // Normalize if path accidentally contains leading api/v1
    if (apiPath.startsWith('api/v1/')) {
      apiPath = apiPath.replace(/^api\/v1\//, '');
    }
    
    // Build backend URL
    const backendUrl = new URL(`/api/v1/${apiPath}`, BACKEND_URL);
    
    // Copy query parameters
    request.nextUrl.searchParams.forEach((value, key) => {
      backendUrl.searchParams.set(key, value);
    });

    // Prepare headers - forward only necessary headers
    const headers = new Headers();
    headers.set('Content-Type', request.headers.get('Content-Type') || 'application/json');

    // Forward authorization header from incoming request if present, or fallback to cookie
    const authHeader = request.headers.get('Authorization');
    if (authHeader) {
      headers.set('Authorization', authHeader);
    } else {
      const cookieStore = await cookies();
      const authToken = cookieStore.get('auth_token')?.value;
      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
    }

    // Forward all cookies to backend (needed for refresh_token httponly cookie)
    const cookieHeader = request.headers.get('cookie');
    if (cookieHeader) {
      headers.set('cookie', cookieHeader);
    }

    // Forward origin for CORS
    const origin = request.headers.get('origin');
    if (origin) {
      headers.set('Origin', origin);
    }

    // Build fetch options
    const fetchOptions: RequestInit = {
      method: request.method,
      headers,
    };

    // Add body for non-GET requests
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      try {
        const contentType = request.headers.get('Content-Type') || '';
        if (contentType.includes('multipart/form-data')) {
          // For file uploads, forward FormData directly (preserves binary data)
          const formData = await request.formData();
          fetchOptions.body = formData;
          // Remove Content-Type header so browser sets it with correct boundary
          headers.delete('Content-Type');
        } else {
          const body = await request.text();
          if (body) {
            fetchOptions.body = body;
          }
        }
      } catch {}
    }

    // Forward request to backend with 25s timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    fetchOptions.signal = controller.signal;

    let response: Response;
    try {
      try {
        response = await fetch(backendUrl.toString(), fetchOptions);
      } catch (fetchErr: any) {
        // If connection dropped/reset (e.g. backend uvicorn reload in dev), retry once after 400ms for GET/HEAD
        const isConnDrop =
          fetchErr?.cause?.code === 'ECONNRESET' ||
          fetchErr?.cause?.code === 'ECONNREFUSED' ||
          fetchErr?.message?.includes('fetch failed');
        if (isConnDrop && (request.method === 'GET' || request.method === 'HEAD')) {
          await new Promise((resolve) => setTimeout(resolve, 400));
          response = await fetch(backendUrl.toString(), fetchOptions);
        } else {
          throw fetchErr;
        }
      }
    } finally {
      clearTimeout(timeoutId);
    }

    // Binary-safe pass-through: file downloads (xlsx/pdf/image/dll) HARUS dialirkan
    // apa adanya sebagai stream. Mengubahnya ke teks akan merusak byte biner
    // dan membuat file hasil download korup.
    const resContentType = response.headers.get('content-type') || '';
    const isBinary =
      resContentType.includes('application/vnd.') ||
      resContentType.includes('application/octet-stream') ||
      resContentType.includes('application/pdf') ||
      resContentType.includes('application/zip') ||
      resContentType.startsWith('image/') ||
      resContentType.startsWith('audio/') ||
      resContentType.startsWith('video/');

    if (isBinary && response.body) {
      const proxyResponse = new NextResponse(response.body, {
        status: response.status,
        statusText: response.statusText,
      });
      response.headers.forEach((value, key) => {
        if (!['connection', 'keep-alive', 'transfer-encoding', 'te', 'trailer', 'upgrade'].includes(key.toLowerCase())) {
          proxyResponse.headers.set(key, value);
        }
      });
      proxyResponse.headers.set('Access-Control-Allow-Origin', origin || '*');
      proxyResponse.headers.set('Access-Control-Allow-Credentials', 'true');
      proxyResponse.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
      proxyResponse.headers.set('Pragma', 'no-cache');
      return proxyResponse;
    }

    // Get response data
    const responseData = await response.text();
    
    // Create response with same status and headers
    const proxyResponse = new NextResponse(responseData, {
      status: response.status,
      statusText: response.statusText,
    });

    // Forward response headers
    // IMPORTANT: Set-Cookie headers must use .append() not .set(),
    // otherwise only the last cookie survives when backend sends multiple Set-Cookie headers
    response.headers.forEach((value, key) => {
      // Skip hop-by-hop headers
      if (!['connection', 'keep-alive', 'transfer-encoding', 'te', 'trailer', 'upgrade'].includes(key.toLowerCase())) {
        if (key.toLowerCase() === 'set-cookie') {
          proxyResponse.headers.append(key, value);
        } else {
          proxyResponse.headers.set(key, value);
        }
      }
    });

    // Set CORS headers
    proxyResponse.headers.set('Access-Control-Allow-Origin', origin || '*');
    proxyResponse.headers.set('Access-Control-Allow-Credentials', 'true');
    proxyResponse.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    proxyResponse.headers.set('Pragma', 'no-cache');

    return proxyResponse;
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      console.warn('Proxy request timed out after 25s');
      return NextResponse.json(
        { detail: 'Koneksi ke server timeout (backend sedang memuat atau cold-start).' },
        { status: 504 }
      );
    }
    if (error?.cause?.code === 'ECONNRESET' || error?.cause?.code === 'ECONNREFUSED') {
      console.warn('Backend connection dropped/refused:', error?.cause?.code);
      return NextResponse.json(
        { detail: 'Backend service sedang restart atau tidak dapat dihubungi. Silakan refresh halaman.' },
        { status: 502 }
      );
    }
    console.error('Proxy error:', error);
    return NextResponse.json(
      { detail: 'Internal proxy error' },
      { status: 502 }
    );
  }
}

// Handle OPTIONS for CORS preflight
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': request.headers.get('origin') || '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Max-Age': '86400',
    },
  });
}
