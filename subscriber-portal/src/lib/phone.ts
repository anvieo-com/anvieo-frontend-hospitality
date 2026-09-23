/**
 * Normalisasi nomor HP ke format 62xxx
 * 
 * Rules:
 * - 08xxx → 628xxx (ganti 0 di depan dengan 62)
 * - +62xxx → 62xxx (hapus +)
 * - 62xxx → 62xxx (tetap)
 * - 8xxx → 628xxx (tambah 62 di depan)
 * - (spasi, dash, titik) dihapus
 */
export function normalizePhone(input: string): string {
  if (!input) return '';
  
  // Hapus spasi, dash, titik, kurung
  let clean = input.replace(/[\s\-\.\(\)]/g, '');
  
  // Hapus + di depan
  if (clean.startsWith('+')) {
    clean = clean.substring(1);
  }
  
  // 08xxx → 628xxx
  if (clean.startsWith('0')) {
    clean = '62' + clean.substring(1);
  }
  
  // 8xxx → 628xxx (hanya jika dimulai dengan 8 dan panjang 10-13 digit)
  if (clean.startsWith('8') && /^\d{10,13}$/.test(clean)) {
    clean = '62' + clean;
  }
  
  return clean;
}

/**
 * Format nomor HP untuk display (628xxx → 08xxx)
 */
export function formatPhoneDisplay(input: string): string {
  if (!input) return '';
  if (input.startsWith('62')) {
    return '0' + input.substring(2);
  }
  return input;
}

/**
 * Validasi nomor HP Indonesia
 */
export function isValidPhone(input: string): boolean {
  const normalized = normalizePhone(input);
  // 62 diikuti 8-12 digit (total 12-15 digit)
  return /^62\d{8,13}$/.test(normalized);
}
