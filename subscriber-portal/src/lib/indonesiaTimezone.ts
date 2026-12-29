/** Zona waktu Indonesia menurut provinsi. */
export const INDONESIA_TIMEZONES = [
  { value: 'Asia/Jakarta', label: 'WIB (Asia/Jakarta)' },
  { value: 'Asia/Makassar', label: 'WITA (Asia/Makassar)' },
  { value: 'Asia/Jayapura', label: 'WIT (Asia/Jayapura)' },
];

// Kode ISO 3166-2; Kalimantan Barat (KB) dan Tengah (KT) WIB, sisanya WITA.
const PROVINCES: Record<string, string> = {
  'Asia/Jakarta': 'AC SU SB RI KR JA SS BB BE LA BT JK JB JT YO JI KB KT',
  'Asia/Makassar': 'BA NB NT KS KI KU SA GO ST SR SN SG',
  'Asia/Jayapura': 'MA MU PA PB PD PE PS PT',
};

/** Zona waktu dari kode provinsi seperti "ID-KI"; kosong bila tidak dikenal atau di luar Indonesia. */
export function timezoneOfProvince(code?: string | null): string {
  const province = /^ID-([A-Z]{2})$/.exec(code ?? '')?.[1];
  if (!province) return '';
  return Object.keys(PROVINCES).find(zone => PROVINCES[zone].split(' ').includes(province)) ?? '';
}
