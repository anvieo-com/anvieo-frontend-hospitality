/** Jam dan tanggal menurut zona waktu sebuah data (mis. absensi), bukan zona waktu browser. */
const DEFAULT_ZONE = 'Asia/Jakarta';

const ZONE_LABELS: Record<string, string> = {
  'Asia/Jakarta': 'WIB',
  'Asia/Pontianak': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
};

/** Zona yang kosong atau tidak dikenal dibaca sebagai Asia/Jakarta, sama dengan backend. */
export function resolveZone(timeZone?: string | null): string {
  const zone = timeZone?.trim();
  if (!zone) return DEFAULT_ZONE;
  try {
    new Intl.DateTimeFormat('id-ID', { timeZone: zone });
    return zone;
  } catch {
    return DEFAULT_ZONE;
  }
}

/** WIB, WITA, atau WIT; zona di luar Indonesia ditulis dengan namanya. */
export function zoneLabel(timeZone?: string | null): string {
  const zone = resolveZone(timeZone);
  return ZONE_LABELS[zone] ?? zone;
}

export function formatInZone(iso: string, timeZone: string | null | undefined, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('id-ID', { ...options, timeZone: resolveZone(timeZone) }).format(new Date(iso));
}

/** Nilai untuk <input type="datetime-local">: "2026-12-30T07:30:00" di zona itu. */
export function toZonedInput(iso: string, timeZone?: string | null): string {
  // Locale sv-SE menulis tanggal dan jam dalam urutan ISO.
  return new Date(iso).toLocaleString('sv-SE', { timeZone: resolveZone(timeZone) }).replace(' ', 'T');
}

/** Tanggal "2026-12-30" di zona itu. */
export function zonedDate(iso: string, timeZone?: string | null): string {
  return toZonedInput(iso, timeZone).slice(0, 10);
}

/** Kebalikan `toZonedInput`: jam di zona itu menjadi waktu ISO (UTC). */
export function fromZonedInput(value: string, timeZone?: string | null): string {
  const wallClock = new Date(`${value}Z`).getTime();
  const offsetAt = (time: number) => new Date(`${toZonedInput(new Date(time).toISOString(), timeZone)}Z`).getTime() - time;
  // Dihitung dua kali supaya zona yang mengenal waktu musim panas tetap benar.
  const estimate = wallClock - offsetAt(wallClock);
  return new Date(wallClock - offsetAt(estimate)).toISOString();
}
