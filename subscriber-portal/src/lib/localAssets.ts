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

const AVATAR_BASE64_SIGNATURES = [
  ['/9j/', 'jpeg'],
  ['iVBORw0KGgo', 'png'],
  ['R0lGOD', 'gif'],
  ['UklGR', 'webp'],
] as const;

export function resolveProfileAvatar(value?: string | null): string {
  value = value?.trim();
  if (!value) return '';
  if (/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
    const match = AVATAR_BASE64_SIGNATURES.find(([signature]) => value.startsWith(signature));
    if (match) return `data:image/${match[1]};base64,${value}`;
  }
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

export const ATTENDANCE_MAP_TILES = {
  satellite: {
    url: `${MAP_TILE_URL}?layer=satellite`,
    options: { attribution: 'Citra &copy; Esri, Maxar, Earthstar Geographics', maxNativeZoom: 18, maxZoom: 19, zIndex: 1 },
  },
  // Roads are already drawn on this map.
  normal: {
    url: MAP_TILE_URL,
    options: { attribution: MAP_ATTRIBUTION, maxNativeZoom: 19, maxZoom: 19, zIndex: 1 },
  },
  contour: {
    url: `${MAP_TILE_URL}?layer=contour-lines`,
    options: { attribution: 'Kontur &copy; Esri', className: 'map-contour-lines', minZoom: 11, maxZoom: 19, zIndex: 2 },
  },
  roads: {
    url: `${MAP_TILE_URL}?layer=roads`,
    options: { attribution: 'Jalan &copy; Esri', maxNativeZoom: 18, maxZoom: 19, zIndex: 3 },
  },
};

export const MAP_MARKER_ASSETS = {
  iconUrl: `${ASSETS}/leaflet/marker-icon.png`,
  iconRetinaUrl: `${ASSETS}/leaflet/marker-icon-2x.png`,
  shadowUrl: `${ASSETS}/leaflet/marker-shadow.png`,
};
