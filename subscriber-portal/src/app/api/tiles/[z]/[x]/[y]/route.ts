import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export const runtime = 'nodejs';

const CACHE_CONTROL = 'public, max-age=86400, stale-while-revalidate=604800';
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';

interface TileSource {
  url: (z: number, x: number, y: number) => string;
  /** Folder under public/tiles. Esri does not allow stored copies, so its layers have none. */
  folder?: string;
}

// Without ?layer= the route keeps serving OpenStreetMap from public/tiles/{z}/{x}/{y}.png.
const SOURCES = new Map<string, TileSource>([
  ['street', { url: (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`, folder: '' }],
  ['contour', { url: (z, x, y) => `https://tile.opentopomap.org/${z}/${x}/${y}.png`, folder: 'contour' }],
  // blankTile=false: answer 404 instead of a "map data not yet available" picture.
  ['satellite', { url: (z, x, y) => `${ESRI}/World_Imagery/MapServer/tile/${z}/${y}/${x}?blankTile=false` }],
  ['roads', { url: (z, x, y) => `${ESRI}/Reference/World_Transportation/MapServer/tile/${z}/${y}/${x}` }],
  ['places', { url: (z, x, y) => `${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/${z}/${y}/${x}` }],
]);
const JPEG_SIGNATURE = Buffer.from([255, 216, 255]);
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const MAX_TILE_SIZE = 1024 * 1024;
const inFlight = new Map<string, Promise<Buffer | null>>();

function validCoordinate(value: string): boolean {
  return /^\d{1,10}$/.test(value);
}

function imageType(data: Buffer): 'image/png' | 'image/jpeg' | null {
  if (data.length <= PNG_SIGNATURE.length || data.length > MAX_TILE_SIZE) return null;
  if (data.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) return 'image/png';
  if (data.subarray(0, JPEG_SIGNATURE.length).equals(JPEG_SIGNATURE)) return 'image/jpeg';
  return null;
}

async function readTile(tilePath: string): Promise<Buffer | null> {
  try {
    const data = await fs.readFile(tilePath);
    return imageType(data) ? data : null;
  } catch {
    return null;
  }
}

async function fetchTile(url: string, tilePath: string | null): Promise<Buffer | null> {
  const existing = inFlight.get(url);
  if (existing) return existing;

  const pending = (async () => {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Anvieo-Portal-App/1.0 (contact@anvieo.com; https://anvieo.com)',
          'Accept': 'image/png,image/jpeg',
        },
        // Also cache in Next.js when the deployment filesystem is read-only.
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return null;
      const buffer = Buffer.from(await response.arrayBuffer());
      if (!imageType(buffer)) return null;
      if (!tilePath) return buffer;

      // Keep existing local tile storage; a read-only deployment can still serve the response.
      const temporaryFile = `${tilePath}.${randomUUID()}.tmp`;
      try {
        await fs.mkdir(path.dirname(tilePath), { recursive: true });
        await fs.writeFile(temporaryFile, buffer);
        await fs.rename(temporaryFile, tilePath);
      } catch {
        await fs.unlink(temporaryFile).catch(() => undefined);
      }
      return buffer;
    } catch {
      return null;
    }
  })();

  inFlight.set(url, pending);
  try {
    return await pending;
  } finally {
    inFlight.delete(url);
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ z: string; x: string; y: string }> },
) {
  const raw = await params;
  const rawY = raw.y.replace(/\.png$/i, '');
  if (!validCoordinate(raw.z) || !validCoordinate(raw.x) || !validCoordinate(rawY)) {
    return new NextResponse('Invalid tile coordinates', { status: 400 });
  }

  const z = Number(raw.z);
  const x = Number(raw.x);
  const y = Number(rawY);
  if (z > 19 || x >= 2 ** z || y >= 2 ** z) {
    return new NextResponse('Invalid tile coordinates', { status: 400 });
  }

  const source = SOURCES.get(new URL(request.url).searchParams.get('layer') ?? 'street');
  if (!source) return new NextResponse('Unknown map layer', { status: 400 });

  const tilePath = source.folder === undefined ? null
    : path.join(process.cwd(), 'public', 'tiles', source.folder, String(z), String(x), `${y}.png`);
  const buffer = (tilePath && await readTile(tilePath)) || await fetchTile(source.url(z, x, y), tilePath);
  if (!buffer) {
    return new NextResponse('Map tile unavailable', {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
  return new NextResponse(new Uint8Array(buffer), {
    headers: { 'Content-Type': imageType(buffer) ?? 'image/png', 'Cache-Control': CACHE_CONTROL },
  });
}
