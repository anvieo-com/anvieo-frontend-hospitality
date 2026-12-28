import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export const runtime = 'nodejs';

const CACHE_HEADERS = {
  'Content-Type': 'image/png',
  'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
};
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const MAX_TILE_SIZE = 1024 * 1024;
const inFlight = new Map<string, Promise<Buffer | null>>();

function validCoordinate(value: string): boolean {
  return /^\d{1,10}$/.test(value);
}

function isPng(data: Buffer): boolean {
  return data.length > PNG_SIGNATURE.length
    && data.length <= MAX_TILE_SIZE
    && data.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE);
}

async function readTile(tilePath: string): Promise<Buffer | null> {
  try {
    const data = await fs.readFile(tilePath);
    return isPng(data) ? data : null;
  } catch {
    return null;
  }
}

async function fetchTile(z: number, x: number, y: number, tilePath: string): Promise<Buffer | null> {
  const key = `${z}/${x}/${y}`;
  const existing = inFlight.get(key);
  if (existing) return existing;

  const pending = (async () => {
    try {
      const response = await fetch(`https://tile.openstreetmap.org/${key}.png`, {
        headers: {
          'User-Agent': 'Anvieo-Portal-App/1.0 (contact@anvieo.com; https://anvieo.com)',
          'Accept': 'image/png',
        },
        // Also cache in Next.js when the deployment filesystem is read-only.
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) return null;
      const buffer = Buffer.from(await response.arrayBuffer());
      if (!isPng(buffer)) return null;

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

  inFlight.set(key, pending);
  try {
    return await pending;
  } finally {
    inFlight.delete(key);
  }
}

export async function GET(
  _request: NextRequest,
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

  const tilePath = path.join(process.cwd(), 'public', 'tiles', String(z), String(x), `${y}.png`);
  const buffer = await readTile(tilePath) ?? await fetchTile(z, x, y, tilePath);
  if (!buffer) {
    return new NextResponse('Map tile unavailable', {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
  return new NextResponse(new Uint8Array(buffer), { headers: CACHE_HEADERS });
}
