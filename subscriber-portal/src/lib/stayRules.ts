/**
 * Aturan ketersediaan kamar dan harga untuk Stay View. Pasangannya di backend adalah
 * `modules/hotel/stay_rules.py`; server tetap penentu akhir, fungsi di sini hanya agar layar
 * menampilkan hal yang sama sebelum disimpan.
 */
export interface RoomBlock {
  start_date: string;
  end_date: string | null; // null = sampai dibuka
  severity: string;
}

interface RoomLike {
  id?: string;
  room_number?: string;
  blocks?: RoomBlock[];
}

interface StayLike {
  id?: string;
  room_id?: string | null;
  room_number?: string | null;
  check_in_date?: string;
  check_out_date?: string;
  status?: string;
  guest_name?: string;
}

const RELEASED = ['cancelled', 'no_show', 'checked_out', 'void'];
const day = (value?: string | null) => (value || '').slice(0, 10);

/** Reservasi batal, no-show, dan sudah check-out tidak lagi memakai kamar */
export const occupiesRoom = (status?: string): boolean => !RELEASED.includes(status || '');

export const isSameRoom = (stay: StayLike, room: RoomLike): boolean =>
  stay.room_id && room.id ? stay.room_id === room.id : Boolean(stay.room_number) && stay.room_number === room.room_number;

/** Blokir OOO/OOS yang berlaku pada satu tanggal */
export const roomBlockOn = (room: RoomLike, date: string): RoomBlock | undefined =>
  room.blocks?.find((b) => b.start_date <= date && (!b.end_date || date <= b.end_date));

/**
 * Alasan kamar tidak bisa dipakai pada malam [checkIn, checkOut), atau null bila bebas.
 */
export const roomConflict = (
  room: RoomLike,
  checkIn: string,
  checkOut: string,
  reservations: StayLike[],
  excludeId?: string | null
): string | null => {
  const from = day(checkIn);
  const to = day(checkOut);
  const block = room.blocks?.find((b) => b.start_date < to && (!b.end_date || b.end_date >= from));
  if (block) {
    const label = block.severity === 'out_of_service' ? 'Out of Service (OOS)' : 'Out of Order (OOO)';
    return `Kamar ${room.room_number} diblokir ${label}${block.end_date ? ` sampai ${block.end_date}` : ''}.`;
  }
  const other = reservations.find(
    (r) =>
      r.id !== excludeId &&
      occupiesRoom(r.status) &&
      isSameRoom(r, room) &&
      day(r.check_in_date) < to &&
      day(r.check_out_date) > from
  );
  return other
    ? `Kamar ${room.room_number} sudah terisi ${other.guest_name || 'tamu lain'} (${day(other.check_in_date)} s/d ${day(other.check_out_date)}).`
    : null;
};

// ── Harga ────────────────────────────────────────────────────────────────────

export interface TaxRates {
  service: number;
  vat: number;
  luxury: number;
}

export interface TaxExempt {
  service?: boolean;
  vat?: boolean;
  luxury?: boolean;
}

export const DEFAULT_TAX_RATES: TaxRates = { service: 5, vat: 10, luxury: 0 };

interface TaxRow {
  caption?: string;
  rate_value?: number | string;
  is_active?: boolean;
}

/** Persentase dari Konfigurasi > Pajak Kamar; tiap baris dihitung satu kali menurut namanya */
export const taxRatesFromConfig = (taxes?: TaxRow[] | null): TaxRates => {
  if (!taxes || taxes.length === 0) return DEFAULT_TAX_RATES;
  const rates: TaxRates = { service: 0, vat: 0, luxury: 0 };
  taxes.forEach((t) => {
    if (t.is_active === false) return;
    const caption = (t.caption || '').toLowerCase();
    const value = Number(t.rate_value || 0);
    if (caption.includes('service') || caption.includes('layanan')) rates.service += value;
    else if (caption.includes('luxury') || caption.includes('mewah')) rates.luxury += value;
    else rates.vat += value;
  });
  return rates;
};

export interface StayPriceInput {
  rate: number;
  nights: number;
  rates: TaxRates;
  inclusive: boolean;
  exempt?: TaxExempt;
  roomDiscount?: number;
  flatDiscount?: number;
}

export interface StayPrice {
  roomCharge: number;
  service: number;
  vat: number;
  luxury: number;
  grandTotal: number;
}

/** Total masa inap; `inclusive` berarti tarif sudah termasuk service dan pajak */
export const priceStay = ({
  rate, nights, rates, inclusive, exempt = {}, roomDiscount = 0, flatDiscount = 0,
}: StayPriceInput): StayPrice => {
  const n = Math.max(1, Math.trunc(nights) || 1);
  const servicePct = exempt.service ? 0 : rates.service / 100;
  const vatPct = exempt.vat ? 0 : rates.vat / 100;
  const luxuryPct = exempt.luxury ? 0 : rates.luxury / 100;
  const cents = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
  const round = inclusive ? Math.round : cents;

  const offered = Math.max(0, rate * n - roomDiscount) / n;
  let net = inclusive ? Math.round(offered / ((1 + servicePct + luxuryPct) * (1 + vatPct))) : cents(offered);
  let service = round(net * servicePct);
  let luxury = round(net * luxuryPct);
  let vat = round((net + service + luxury) * vatPct);
  let total = inclusive ? cents(offered) : net + service + luxury + vat;
  if (total > 0 && flatDiscount > 0) {
    const discounted = Math.max(0, total - flatDiscount / n);
    const factor = discounted / total;
    total = cents(discounted);
    service = cents(service * factor);
    vat = cents(vat * factor);
    luxury = cents(luxury * factor);
  }
  net = total - service - luxury - vat;
  return {
    roomCharge: cents(net * n),
    service: cents(service * n),
    vat: cents(vat * n),
    luxury: cents(luxury * n),
    grandTotal: cents(total * n),
  };
};

// ── Tarif berbeda per malam ─────────────────────────────────────────────────

/** Tarif khusus menurut tanggal malam; malam yang tidak disebut memakai tarif dasar */
export type NightRates = Record<string, number>;

export interface NightlyRate {
  date: string;
  rate: number;
}

export const NO_NIGHT_RATES: NightRates = {};

const nextDay = (date: string, days: number): string => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

export const ratesPerNight = (checkIn: string, nights: number, base: number, special: NightRates): NightlyRate[] => {
  const from = day(checkIn);
  if (!from) return [];
  return Array.from({ length: Math.max(1, Math.trunc(nights) || 1) }, (_, i) => {
    const date = nextDay(from, i);
    return { date, rate: special[date] ?? base };
  });
};

/** Tarif setelah kamar dipilih: tarif yang diketik sendiri tidak ditimpa tarif dasar kamar */
export const rateForRoom = (
  current: number, previous: { base_rate?: number | string } | null | undefined, next: { base_rate?: number | string }
): number => {
  const typed = current > 0 && current !== Number(previous?.base_rate || 0);
  return typed ? current : Number(next.base_rate || 0) || current;
};

/** Daftar untuk dikirim ke server, atau undefined bila semua malam memakai tarif dasar */
export const nightlyRatesPayload = (
  checkIn: string, nights: number, base: number, special: NightRates
): NightlyRate[] | undefined => {
  const list = ratesPerNight(checkIn, nights, base, special);
  return list.some((n) => n.rate !== base) ? list : undefined;
};

/**
 * Tarif tersimpan menjadi tarif khusus per tanggal. Malam yang ditambahkan server lewat
 * perpanjangan mengikuti malam tersimpan sebelumnya, sama seperti di server.
 */
export const savedNightRates = (saved: NightlyRate[] | undefined, checkIn: string, nights: number): NightRates => {
  if (!Array.isArray(saved) || saved.length === 0) return {};
  const list = [...saved].sort((a, b) => a.date.localeCompare(b.date));
  const rates: NightRates = {};
  ratesPerNight(checkIn, nights, 0, {}).forEach(({ date }) => {
    const source = list.filter((n) => n.date <= date).pop() || list[0];
    rates[date] = Number(source.rate);
  });
  return rates;
};

/** Harga masa inap yang tarifnya bisa berbeda tiap malam; potongan dibagi rata per malam */
export const priceNights = ({
  nightly, roomDiscount = 0, flatDiscount = 0, ...offer
}: Omit<StayPriceInput, 'rate' | 'nights'> & { nightly: NightlyRate[] }): StayPrice => {
  const count = Math.max(1, nightly.length);
  const first = nightly[0]?.rate ?? 0;
  if (nightly.every((n) => n.rate === first)) {
    return priceStay({ ...offer, rate: first, nights: count, roomDiscount, flatDiscount });
  }
  const total: StayPrice = { roomCharge: 0, service: 0, vat: 0, luxury: 0, grandTotal: 0 };
  nightly.forEach(({ rate }) => {
    const night = priceStay({
      ...offer, rate, nights: 1, roomDiscount: roomDiscount / count, flatDiscount: flatDiscount / count,
    });
    (Object.keys(total) as (keyof StayPrice)[]).forEach((key) => {
      total[key] = Math.round((total[key] + night[key]) * 100) / 100;
    });
  });
  return total;
};
