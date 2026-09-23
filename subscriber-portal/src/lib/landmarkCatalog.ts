'use client';

export type LandmarkCategory =
  | 'navigasi'
  | 'olahraga'
  | 'alam'
  | 'fnb'
  | 'akses'
  | 'gedung'
  | 'layanan'
  | 'kustom';

export interface LandmarkCategoryMeta {
  id: LandmarkCategory;
  label: string;
  icon: string;
}

export const LANDMARK_CATEGORIES: LandmarkCategoryMeta[] = [
  { id: 'navigasi', label: '🧭 Arah & Navigasi', icon: '🧭' },
  { id: 'olahraga', label: '🏊‍♂️ Rekreasi & Olahraga', icon: '🏊‍♂️' },
  { id: 'alam', label: '🌳 Alam & Lansekap', icon: '🌳' },
  { id: 'fnb', label: '🍽️ F&B & Belanja', icon: '🍽️' },
  { id: 'akses', label: '🚗 Akses & Eksterior', icon: '🚗' },
  { id: 'gedung', label: '🏢 Sirkulasi Gedung', icon: '🏢' },
  { id: 'layanan', label: '🧹 Layanan & Fasilitas', icon: '🧹' },
  { id: 'kustom', label: '⚡ Elemen Kustom', icon: '⚡' }
];

export interface LandmarkCatalogItem {
  type: string;
  label: string;
  category: LandmarkCategory;
  categoryLabel: string;
  icon: string;
  defaultWidth: number;
  defaultHeight: number;
  color: string;
  desc: string;
  isCustom?: boolean;
  createdAt?: string;
}

export const BUILTIN_LANDMARK_CATALOG: LandmarkCatalogItem[] = [
  // 🧭 Navigasi & Orientasi
  {
    type: 'compass',
    label: 'Kompas Arah Mata Angin',
    category: 'navigasi',
    categoryLabel: '🧭 Arah & Navigasi',
    icon: '🧭',
    defaultWidth: 110,
    defaultHeight: 110,
    color: '#ef4444',
    desc: 'Penunjuk arah mata angin denah (Utara/North) yang bisa diputar 0°-360°'
  },
  // 🏊‍♂️ Rekreasi & Olahraga
  {
    type: 'pool',
    label: 'Kolam Renang (Pool)',
    category: 'olahraga',
    categoryLabel: '🏊‍♂️ Rekreasi & Olahraga',
    icon: '🏊‍♂️',
    defaultWidth: 260,
    defaultHeight: 130,
    color: '#0284c7',
    desc: 'Area kolam renang tamu, resort waterpark, atau jacuzzi'
  },
  {
    type: 'court',
    label: 'Lapangan Olahraga',
    category: 'olahraga',
    categoryLabel: '🏊‍♂️ Rekreasi & Olahraga',
    icon: '🎾',
    defaultWidth: 220,
    defaultHeight: 120,
    color: '#15803d',
    desc: 'Lapangan tenis, basket, badminton, atau futsal bergaris blueprint'
  },
  {
    type: 'sport_facility',
    label: 'Pusat Kebugaran / Gym',
    category: 'olahraga',
    categoryLabel: '🏊‍♂️ Rekreasi & Olahraga',
    icon: '🏋️',
    defaultWidth: 160,
    defaultHeight: 100,
    color: '#ea580c',
    desc: 'Fasilitas fitness center, yoga room, atau gym hotel'
  },
  // 🌳 Alam & Lansekap
  {
    type: 'tree',
    label: 'Pohon & Penghijauan',
    category: 'alam',
    categoryLabel: '🌳 Alam & Lansekap',
    icon: '🌳',
    defaultWidth: 90,
    defaultHeight: 90,
    color: '#16a34a',
    desc: 'Pohon pelindung, tanaman peneduh hijau, atau vegetasi taman'
  },
  {
    type: 'garden',
    label: 'Taman Bunga & Gazebo',
    category: 'alam',
    categoryLabel: '🌳 Alam & Lansekap',
    icon: '🌷',
    defaultWidth: 160,
    defaultHeight: 110,
    color: '#059669',
    desc: 'Area taman terbuka, gazebo santai, dan lanskap lanskap hijau'
  },
  // 🍽️ F&B & Belanja
  {
    type: 'restaurant',
    label: 'Restoran & Cafe Dining',
    category: 'fnb',
    categoryLabel: '🍽️ F&B & Belanja',
    icon: '🍽️',
    defaultWidth: 180,
    defaultHeight: 110,
    color: '#d97706',
    desc: 'Restoran utama hotel, coffee shop, lounge bar, atau ruang makan'
  },
  {
    type: 'minimarket',
    label: 'Mini Market / Convenience Store',
    category: 'fnb',
    categoryLabel: '🍽️ F&B & Belanja',
    icon: '🏪',
    defaultWidth: 140,
    defaultHeight: 95,
    color: '#0d9488',
    desc: 'Toko kelontong tamu, gift souvenir shop, mart belanja praktis'
  },
  // 🚗 Akses & Eksterior
  {
    type: 'road',
    label: 'Jalan Raya / Akses Kendaraan',
    category: 'akses',
    categoryLabel: '🚗 Akses & Eksterior',
    icon: '🚗',
    defaultWidth: 460,
    defaultHeight: 65,
    color: '#334155',
    desc: 'Jalan aspal dengan marka kuning putus-putus dan jalur masuk mobil'
  },
  {
    type: 'parking',
    label: 'Area Parkir Kendaraan',
    category: 'akses',
    categoryLabel: '🚗 Akses & Eksterior',
    icon: '🅿️',
    defaultWidth: 240,
    defaultHeight: 110,
    color: '#475569',
    desc: 'Slot parkir kendaraan mobil & motor tamu hotel'
  },
  {
    type: 'lobby',
    label: 'Lobi Utama & Drop-off',
    category: 'akses',
    categoryLabel: '🚗 Akses & Eksterior',
    icon: '🏨',
    defaultWidth: 200,
    defaultHeight: 110,
    color: '#b45309',
    desc: 'Gerbang masuk utama, foyer tamu, resepsionis, dan drop-off area'
  },
  {
    type: 'security',
    label: 'Pos Keamanan / Gate',
    category: 'akses',
    categoryLabel: '🚗 Akses & Eksterior',
    icon: '🛡️',
    defaultWidth: 90,
    defaultHeight: 70,
    color: '#b91c1c',
    desc: 'Pos satpam, palang pintu masuk, dan pos pengawasan security'
  },
  // 🏢 Sirkulasi Gedung
  {
    type: 'corridor',
    label: 'Koridor / Selasar Utama',
    category: 'gedung',
    categoryLabel: '🏢 Sirkulasi Gedung',
    icon: '🏢',
    defaultWidth: 400,
    defaultHeight: 40,
    color: '#64748b',
    desc: 'Lorong jalan utama penghubung antar kamar dan fasilitas'
  },
  {
    type: 'lift',
    label: 'Lift Tamu & Barang',
    category: 'gedung',
    categoryLabel: '🏢 Sirkulasi Gedung',
    icon: '🚪',
    defaultWidth: 85,
    defaultHeight: 75,
    color: '#6366f1',
    desc: 'Elevator tamu lantai dan lift operasional staf'
  },
  {
    type: 'stairs',
    label: 'Tangga Darurat / Fire Escape',
    category: 'gedung',
    categoryLabel: '🏢 Sirkulasi Gedung',
    icon: '🚨',
    defaultWidth: 95,
    defaultHeight: 75,
    color: '#ef4444',
    desc: 'Tangga evakuasi darurat kebakaran dan sirkulasi tangga antar lantai'
  },
  // 🧹 Layanan & Utilitas
  {
    type: 'linen',
    label: 'Linen Station & HK Room',
    category: 'layanan',
    categoryLabel: '🧹 Layanan & Fasilitas',
    icon: '🧹',
    defaultWidth: 110,
    defaultHeight: 75,
    color: '#06b6d4',
    desc: 'Gudang sprei, handuk, troli housekeeping, dan ruang cuci bersih'
  },
  {
    type: 'toilet',
    label: 'Toilet / Restroom Umum',
    category: 'layanan',
    categoryLabel: '🧹 Layanan & Fasilitas',
    icon: '🚻',
    defaultWidth: 95,
    defaultHeight: 65,
    color: '#8b5cf6',
    desc: 'Fasilitas kamar mandi dan toilet umum pria/wanita di lantai ini'
  }
];

export const STORAGE_KEY_CUSTOM_LANDMARKS = 'hotel_custom_floorplan_elements';
export const STORAGE_KEY_VIEWPORTS = 'hotel_floorplan_viewports';

export function getCustomLandmarks(): LandmarkCatalogItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CUSTOM_LANDMARKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to parse custom landmarks:', e);
    return [];
  }
}

export function getAllLandmarkCatalog(): LandmarkCatalogItem[] {
  const custom = getCustomLandmarks();
  return [...BUILTIN_LANDMARK_CATALOG, ...custom];
}

export function saveCustomLandmark(item: Omit<LandmarkCatalogItem, 'isCustom'>): LandmarkCatalogItem {
  if (typeof window === 'undefined') {
    return { ...item, isCustom: true };
  }
  const current = getCustomLandmarks();
  const existingIdx = current.findIndex(c => c.type === item.type);
  const updatedItem: LandmarkCatalogItem = {
    ...item,
    isCustom: true,
    createdAt: item.createdAt || new Date().toISOString()
  };

  if (existingIdx >= 0) {
    current[existingIdx] = updatedItem;
  } else {
    current.push(updatedItem);
  }

  try {
    localStorage.setItem(STORAGE_KEY_CUSTOM_LANDMARKS, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent('hotel:floorplan:catalog_updated'));
  } catch (e) {
    console.error('Failed to save custom landmark:', e);
  }

  return updatedItem;
}

export function deleteCustomLandmark(type: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const current = getCustomLandmarks();
    const filtered = current.filter(c => c.type !== type);
    localStorage.setItem(STORAGE_KEY_CUSTOM_LANDMARKS, JSON.stringify(filtered));
    window.dispatchEvent(new CustomEvent('hotel:floorplan:catalog_updated'));
    return true;
  } catch (e) {
    console.error('Failed to delete custom landmark:', e);
    return false;
  }
}

export interface FloorViewport {
  zoom: number;
  panX: number;
  panY: number;
  savedAt?: string;
}

export function getFloorViewport(floorId: string): FloorViewport | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VIEWPORTS);
    if (!raw) return null;
    const map = JSON.parse(raw);
    return map[floorId] || null;
  } catch {
    return null;
  }
}

export function saveFloorViewport(floorId: string, viewport: { zoom: number; panX: number; panY: number }): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VIEWPORTS);
    const map: Record<string, FloorViewport> = raw ? JSON.parse(raw) : {};
    map[floorId] = {
      zoom: Number(viewport.zoom.toFixed(2)),
      panX: Math.round(viewport.panX),
      panY: Math.round(viewport.panY),
      savedAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY_VIEWPORTS, JSON.stringify(map));
  } catch (e) {
    console.error('Failed to save floor viewport:', e);
  }
}
