// Versioned, same-origin static assets. Keep user-provided images unchanged.
const ASSETS = '/assets/v1';

export const PROFILE_AVATARS = [
  `${ASSETS}/avatars/avatar-1.png`,
  `${ASSETS}/avatars/avatar-2.png`,
  `${ASSETS}/avatars/avatar-3.png`,
  `${ASSETS}/avatars/avatar-4.png`,
] as const;

export const PRODUCT_PLACEHOLDER = `${ASSETS}/placeholders/product.png`;
export const STOREFRONT_PLACEHOLDER = `${ASSETS}/placeholders/storefront.png`;

// Old presets may still be stored in user profiles and demo records.
const LEGACY_PROFILE_PATHS = [
  '/photo-1534528741775-53994a69daeb',
  '/photo-1507003211169-0a1dd7228f2d',
  '/photo-1494790108377-be9c29b29330',
  '/photo-1500648767791-00dcc994a43e',
];
const LEGACY_PRODUCT_PATHS = new Set([
  '/photo-1505740420928-5e560c06d30e',
  '/photo-1559056199-641a0ac8b55e',
  '/photo-1526947425960-945c6e72858f',
  '/photo-1615066390971-03e4e1c36ddf',
  '/photo-1544816155-12df9643f363',
  '/photo-1596040033229-a9821ebd058d',
  '/photo-1586023492125-27b2c045efd7',
]);

function externalUrl(value: string): URL | null {
  if (!/^(https?:)?\/\//i.test(value)) return null;
  try {
    return new URL(value, 'https://anvieo.invalid');
  } catch {
    return null;
  }
}

export function resolveProfileAvatar(value?: string | null): string {
  if (!value) return '';
  const url = externalUrl(value);
  // Initials are rendered by the caller instead of sending names to an avatar service.
  if (url?.hostname === 'ui-avatars.com') return '';
  if (url?.hostname === 'images.unsplash.com') {
    const index = LEGACY_PROFILE_PATHS.indexOf(url.pathname);
    if (index !== -1) return PROFILE_AVATARS[index];
  }
  return value;
}

export function resolveProductImage(value?: string | null): string {
  if (!value) return PRODUCT_PLACEHOLDER;
  const url = externalUrl(value);
  return url?.hostname === 'images.unsplash.com' && LEGACY_PRODUCT_PATHS.has(url.pathname)
    ? PRODUCT_PLACEHOLDER : value;
}

export function resolveStorefrontImage(value?: string | null): string {
  if (!value) return STOREFRONT_PLACEHOLDER;
  const url = externalUrl(value);
  return url?.hostname === 'images.unsplash.com' && url.pathname === '/photo-1578575437130-527eed3abbec'
    ? STOREFRONT_PLACEHOLDER : value;
}

export const MAP_TILE_URL = '/api/tiles/{z}/{x}/{y}.png';
export const MAP_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export type MapLayerId = 'satellite' | 'hybrid' | 'street' | 'contour';

interface MapTiles { url: string; attribution: string; maxNativeZoom: number }

const ESRI = 'Citra &copy; Esri, Maxar, Earthstar Geographics';
const SATELLITE: MapTiles = { url: `${MAP_TILE_URL}?layer=satellite`, attribution: ESRI, maxNativeZoom: 18 };

// Tiles are stacked in order. Beyond maxNativeZoom the last available tile is enlarged.
export const MAP_LAYERS: { id: MapLayerId; label: string; tiles: MapTiles[] }[] = [
  { id: 'satellite', label: 'Satelit', tiles: [SATELLITE] },
  {
    id: 'hybrid', label: 'Satelit + Label', tiles: [
      SATELLITE,
      { url: `${MAP_TILE_URL}?layer=roads`, attribution: ESRI, maxNativeZoom: 18 },
      { url: `${MAP_TILE_URL}?layer=places`, attribution: ESRI, maxNativeZoom: 18 },
    ],
  },
  { id: 'street', label: 'Peta Jalan', tiles: [{ url: MAP_TILE_URL, attribution: MAP_ATTRIBUTION, maxNativeZoom: 19 }] },
  {
    id: 'contour', label: 'Kontur', tiles: [{
      url: `${MAP_TILE_URL}?layer=contour`,
      attribution: `${MAP_ATTRIBUTION}, SRTM | &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)`,
      maxNativeZoom: 17,
    }],
  },
];

export const MAP_MARKER_ASSETS = {
  iconUrl: `${ASSETS}/leaflet/marker-icon.png`,
  iconRetinaUrl: `${ASSETS}/leaflet/marker-icon-2x.png`,
  shadowUrl: `${ASSETS}/leaflet/marker-shadow.png`,
};
