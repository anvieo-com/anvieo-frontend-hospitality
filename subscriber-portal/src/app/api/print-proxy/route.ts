import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const targetUrl = searchParams.get('url');

  if (!targetUrl) {
    return new NextResponse('Missing url parameter', { status: 400 });
  }

  try {
    const response = await fetch(targetUrl, { cache: 'no-store' });
    
    if (!response.ok) {
      return new NextResponse(`Failed to fetch from external URL: ${response.statusText}`, { status: response.status });
    }

    const arrayBuffer = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || 'application/pdf';

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': 'inline', // Ensure it displays inline
        // Deliberately NOT forwarding X-Frame-Options
      },
    });
  } catch (error) {
    console.error('Print Proxy Error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
