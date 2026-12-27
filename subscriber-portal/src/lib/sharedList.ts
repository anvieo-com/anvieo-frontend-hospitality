/**
 * Daftar yang disimpan utuh di server dan dipakai bersama semua komputer hotel
 * (libur nasional, elemen denah). Sebelumnya tersimpan di browser masing-masing; isi lama itu
 * hanya dipakai selama server belum pernah menerima daftarnya, lalu dihapus setelah tersimpan.
 */
import { api } from './api';

export interface SharedList<T> {
  /** Isi terakhir yang diketahui, tanpa menunggu server */
  current(): T[];
  /** Ambil isi terbaru dari server */
  load(): Promise<T[]>;
  /** Ubah berdasarkan isi terbaru di server. Galat server dilempar ke pemanggil. */
  update(change: (items: T[]) => T[]): Promise<T[]>;
}

export function createSharedList<T>(options: {
  path: string;
  legacyKey: string;
  eventName: string;
  defaults?: T[];
}): SharedList<T> {
  const { path, legacyKey, eventName, defaults = [] } = options;
  let items: T[] | null = null;

  const readLegacy = (): T[] | null => {
    if (typeof window === 'undefined') return null;
    try {
      const parsed = JSON.parse(localStorage.getItem(legacyKey) || 'null');
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
    } catch {
      return null;
    }
  };

  const publish = (next: T[]) => {
    items = next;
    window.dispatchEvent(new CustomEvent(eventName, { detail: next }));
    return next;
  };

  const current = () => [...(items ?? readLegacy() ?? defaults)];

  const fetchItems = async (): Promise<T[]> => {
    const res = await api.get<{ items: T[] | null }>(path);
    return res?.items ?? readLegacy() ?? [...defaults];
  };

  return {
    current,
    load: async () => publish(await fetchItems()),
    update: async (change) => {
      const next = change(await fetchItems());
      const saved = await api.put<{ items: T[] }>(path, { items: next });
      localStorage.removeItem(legacyKey);
      return publish(saved?.items ?? next);
    },
  };
}
