import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ z: string; x: string; y: string }> }
) {
  const { z, x, y } = await params;
  
  // Strip any trailing file extension from y
  const yClean = y.replace('.png', '');
  
  const publicDir = path.join(process.cwd(), 'public');
  const tilePath = path.join(publicDir, 'tiles', z, x, `${yClean}.png`);
  
  // 1. If tile exists in local storage, read and serve it
  if (fs.existsSync(tilePath)) {
    try {
      const imageBuffer = await fs.promises.readFile(tilePath);
      return new NextResponse(imageBuffer, {
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        },
      });
    } catch (err) {
      console.error(`Gagal membaca tile lokal di ${tilePath}:`, err);
    }
  }

  // 2. Fetch from OpenStreetMap with a compliant User-Agent
  const osmUrl = `https://tile.openstreetmap.org/${z}/${x}/${yClean}.png`;
  
  try {
    const response = await fetch(osmUrl, {
      headers: {
        'User-Agent': 'Anvieo-Portal-App/1.0 (contact@anvieo.com; https://anvieo.com)',
        'Accept': 'image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
      },
    });

    if (!response.ok) {
      return new NextResponse(`OSM error: ${response.status}`, { status: response.status });
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 3. Save file asynchronously to public/tiles directory
    try {
      const dirPath = path.dirname(tilePath);
      await fs.promises.mkdir(dirPath, { recursive: true });
      await fs.promises.writeFile(tilePath, buffer);
    } catch (writeErr) {
      console.error(`Gagal menulis tile ke ${tilePath}:`, writeErr);
    }

    // 4. Return the tile image
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    });
  } catch (error: any) {
    console.error(`Gagal mengambil tile dari OSM ${osmUrl}:`, error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
