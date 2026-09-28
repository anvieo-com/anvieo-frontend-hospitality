/**
 * Utilitas tanggal & identitas untuk modul Hotel Front Desk.
 *
 * Diekstrak dari `app/hotel/stay-view/page.tsx` (17.000+ baris) pada
 * 27 Sep 2026 supaya dapat dipakai ulang oleh wizard, halaman konfigurasi,
 * dan modul lain tanpa mengimpor seluruh page.
 *
 * PENTING — WHY LOCAL DATE:
 * `new Date('2026-09-27')` di-parse sebagai UTC midnight, sehingga di WIB
 * (UTC+7) tanggal tersebut bergeser ke 26 Sep pukul 17:00 dan semua
 * perhitungan "hari menginap" meleset satu hari. Karena itu seluruh
 * konversi tanggal hotel memakai `getLocalDateIso` / `parseLocalDate`.
 */

/** Get local date formatted as YYYY-MM-DD (menghindari timezone offset UTC pada jam 00:00 - 07:00 WIB) */
export const getLocalDateIso = (dateObj: Date = new Date()): string => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/** Parse YYYY-MM-DD menjadi Date lokal (bukan UTC midnight) */
export const parseLocalDate = (dateStr: string): Date => {
  if (!dateStr) return new Date();
  const parts = dateStr.slice(0, 10).split('-').map(Number);
  if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(dateStr);
};

/** Tambah sejumlah hari ke tanggal YYYY-MM-DD, hasil tetap YYYY-MM-DD */
export const addDays = (dateStr: string, days: number): string => {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return getLocalDateIso(d);
};

/** Selisih hari kalender antara dua tanggal YYYY-MM-DD (bukan selisih malam PSH) */
export const diffDays = (fromIso: string, toIso: string): number => {
  const a = parseLocalDate(fromIso);
  const b = parseLocalDate(toIso);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
};

/** Jumlah malam menginap antara check-in dan check-out (minimal 1) */
export const nightsBetween = (checkInIso: string, checkOutIso: string): number =>
  Math.max(1, diffDays(checkInIso, checkOutIso));

/** Format tanggal menjadi string Indonesia lengkap, mis. "Kamis, 24 September 2026" */
export const formatFullDateIndo = (dateStr: string): string => {
  if (!dateStr) return '';
  return parseLocalDate(dateStr).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

/** Format tanggal ringkas, mis. "24 Sep 2026" */
export const formatDateIndo = (dateStr?: string | null): string => {
  if (!dateStr) return '-';
  const d = parseLocalDate(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

/** Format angka uang Rupiah tanpa simbol */
export const formatRupiah = (n: number | string | null | undefined): string =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n || 0));

/** Format angka uang lengkap dengan prefix "Rp " */
export const formatCurrency = (n: number | string | null | undefined): string =>
  `Rp ${formatRupiah(n)}`;

/**
 * Apakah sebuah ID merupakan UUID sungguhan dari database.
 *
 * Menyaring ID mock/placeholder yang pernah dipakai di Stay View
 * (`unassigned-*`, `RSV-*`, `rm-*`) serta ID pendek buatan sendiri.
 * Dipakai sebelum memanggil API agar tidak mengirim request yang pasti gagal.
 */
export const isRealId = (id?: string | null): boolean => {
  if (!id) return false;
  if (
    id.startsWith('unassigned-') ||
    id.startsWith('RSV-') ||
    id.startsWith('rm-') ||
    id.length < 10
  ) {
    return false;
  }
  return true;
};

/** Inisial untuk avatar tamu: maksimal 2 huruf dari nama depan & belakang */
export const getGuestInitials = (name?: string): string => {
  if (!name) return '?';
  const clean = name.replace(/\([^)]*\)/g, ' ').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

/** Arah mata angin dari derajat (0 = Utara, bertambah searah jarum jam) */
export const getCompassHeading = (deg: number): string => {
  const normalized = ((deg % 360) + 360) % 360;
  if (normalized >= 337.5 || normalized < 22.5) return 'Utara (North)';
  if (normalized >= 22.5 && normalized < 67.5) return 'Timur Laut (NE)';
  if (normalized >= 67.5 && normalized < 112.5) return 'Timur (East)';
  if (normalized >= 112.5 && normalized < 157.5) return 'Tenggara (SE)';
  if (normalized >= 157.5 && normalized < 202.5) return 'Selatan (South)';
  if (normalized >= 202.5 && normalized < 247.5) return 'Barat Daya (SW)';
  if (normalized >= 247.5 && normalized < 292.5) return 'Barat (West)';
  return 'Barat Laut (NW)';
};

/** Format ukuran file untuk UI upload */
export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
