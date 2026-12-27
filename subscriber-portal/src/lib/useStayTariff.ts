/**
 * Tarif kamar yang diusulkan server dari matriks tarif, akhir pekan, dan musim
 * (`modules/hotel/stay_tariff.py`). Usulan mengisi layar sampai petugas mengetik tarifnya sendiri.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import { rateForRoom, type NightlyRate, type NightRates } from './stayRules';

export type RateMode = 'inclusive' | 'exclusive';

export interface TariffNight {
  date: string;
  rate: number;
  from_matrix: boolean;
  weekend: boolean;
  season: string | null;
}

export interface TariffQuote {
  inclusive: boolean;
  from_matrix: boolean;
  seasons: string[];
  nights: TariffNight[];
}

export interface TariffQuery {
  checkIn: string;
  checkOut: string;
  roomTypeId?: string;
  rateTypeId?: string;
  sourceId?: string;
  applySourceRate?: boolean;
  adults?: number;
  children?: number;
  mode?: RateMode;
}

export interface TariffOffer {
  rate: number;
  nightRates: NightRates;
  mode: RateMode;
}

const isId = (value?: string) => /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value || '');

const queryString = (q: TariffQuery): string => {
  const params = new URLSearchParams({ check_in: q.checkIn, check_out: q.checkOut });
  if (isId(q.roomTypeId)) params.set('room_type_id', q.roomTypeId!);
  if (isId(q.rateTypeId)) params.set('rate_type_id', q.rateTypeId!);
  if (isId(q.sourceId)) params.set('business_source_id', q.sourceId!);
  if (q.applySourceRate !== undefined) params.set('apply_source_rate', String(q.applySourceRate));
  if (q.mode) params.set('inclusive', String(q.mode === 'inclusive'));
  params.set('adults', String(Math.max(1, q.adults || 1)));
  params.set('children', String(Math.max(0, q.children || 0)));
  return params.toString();
};

/** Usulan tarif per id tipe kamar; null selama dimuat atau bila `query` kosong */
export const useTariffQuotes = (query: TariffQuery | null) => {
  const key = query && query.checkIn && query.checkOut > query.checkIn ? queryString(query) : '';
  const [loaded, setLoaded] = useState<{ key: string; quotes: Record<string, TariffQuote> | null }>({ key: '', quotes: null });

  useEffect(() => {
    if (!key) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const quotes = await api.get<Record<string, TariffQuote>>(`/hotel/front-desk/tariff-quote?${key}`);
        if (active) setLoaded({ key, quotes });
      } catch {
        if (active) setLoaded({ key, quotes: null });
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [key]);

  const current = key !== '' && loaded.key === key;
  return { quotes: current ? loaded.quotes : null, failed: current && !loaded.quotes };
};

/** Tarif satu tipe kamar untuk pindah kamar. Malam sebelum `lockedBefore` sudah ditagih, jadi tarifnya tetap. */
export const roomTariff = async (query: TariffQuery, current: NightlyRate[], lockedBefore?: string) => {
  const quotes = await api.get<Record<string, TariffQuote>>(`/hotel/front-desk/tariff-quote?${queryString(query)}`);
  const nights = quotes[query.roomTypeId || '']?.nights || [];
  if (!nights.some((n) => n.rate > 0)) throw new Error('Tarif kamar tujuan belum diatur.');
  const locked = Object.fromEntries(current.filter((n) => lockedBefore && n.date < lockedBefore).map((n) => [n.date, n.rate]));
  return splitNights(nights.map((n) => ({ ...n, rate: locked[n.date] ?? n.rate })));
};

/** Tarif dasar dari malam pertama, dan malam lain yang tarifnya berbeda */
export const splitNights = (nights: TariffNight[]): { rate: number; nightRates: NightRates } => {
  const rate = nights[0]?.rate ?? 0;
  return { rate, nightRates: Object.fromEntries(nights.filter((n) => n.rate !== rate).map((n) => [n.date, n.rate])) };
};

/**
 * Usulan tarif satu kamar. `follow` false = hanya nama musimnya yang dipakai (reservasi lama, kamar gratis),
 * harga yang sudah disepakati tidak diubah.
 */
export const useStayTariff = (query: TariffQuery | null, apply: (offer: TariffOffer) => void, follow = true) => {
  const [typed, setTyped] = useState(false);
  const [mode, setMode] = useState<RateMode | undefined>(undefined);
  const { quotes, failed } = useTariffQuotes(query ? { ...query, mode } : null);
  const quote = (query?.roomTypeId && quotes?.[query.roomTypeId]) || null;

  const applyRef = useRef(apply);
  useEffect(() => {
    applyRef.current = apply;
  });
  useEffect(() => {
    if (!follow || !quote || typed || !quote.nights.some((n) => n.rate > 0)) return;
    applyRef.current({ ...splitNights(quote.nights), mode: quote.inclusive ? 'inclusive' : 'exclusive' });
  }, [follow, quote, typed]);

  const active = follow && query !== null;
  const markTyped = useCallback(() => setTyped(true), []);
  const reset = useCallback(() => {
    setTyped(false);
    setMode(undefined);
  }, []);
  /** Tarif sementara begitu kamar diganti, sampai usulan server tiba */
  const roomRate = (current: number, previous: Parameters<typeof rateForRoom>[1], next: Parameters<typeof rateForRoom>[2]) => {
    if (!active) return rateForRoom(current, previous, next);
    return typed ? current : Number(next.base_rate || 0) || current;
  };
  const seasonOf = useMemo(
    () => Object.fromEntries((quote?.nights || []).map((n) => [n.date, n.season || 'Regular'])),
    [quote]
  );
  return { active, quote, failed, typed, markTyped, chooseMode: setMode, reset, roomRate, seasonOf };
};

export type StayTariff = ReturnType<typeof useStayTariff>;

export interface StayOptions {
  default_inclusive: boolean;
  apply_source_rate: boolean;
  stay_view_days: number;
}

/** Pengaturan front desk dari Configuration Options; dimuat ulang setiap layar dibuka */
export const useStayOptions = (enabled: boolean): StayOptions | null => {
  const [options, setOptions] = useState<StayOptions | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    api.get<StayOptions>('/hotel/front-desk/options')
      .then((res) => {
        if (active) setOptions(res);
      })
      .catch(() => {
        // Tanpa pengaturan, layar memakai nilai bawaannya
      });
    return () => {
      active = false;
    };
  }, [enabled]);
  return options;
};
