/**
 * Tanggal bisnis (tanggal audit) hotel.
 *
 * Seluruh transaksi front desk memakai tanggal ini, bukan tanggal komputer: setelah tengah malam
 * hotel masih berada di tanggal kemarin sampai Night Audit memajukannya. Nilainya dibagikan ke
 * semua komponen; sebelum server menjawab, dipakai tanggal komputer.
 */
import { useSyncExternalStore } from 'react';
import { api } from './api';
import { setHotelIdentity, type HotelIdentity } from './hotelIdentity';
import { getLocalDateIso, parseLocalDate } from './hotelDateUtils';

let current: string | null = null;
const listeners = new Set<() => void>();

let loading = false;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // Halaman pertama yang memakai hook ini memuat tanggalnya; bila gagal, dicoba lagi oleh komponen berikutnya
  if (!current && !loading) {
    loading = true;
    loadHotelToday().catch(() => undefined).finally(() => { loading = false; });
  }
  return () => {
    listeners.delete(listener);
  };
};

/** Tanggal bisnis berjalan, YYYY-MM-DD */
export const getHotelToday = (): string => current || getLocalDateIso();

export const setHotelToday = (value?: string | null) => {
  const iso = (value || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso === current) return;
  current = iso;
  listeners.forEach((listener) => listener());
};

/** Ambil tanggal bisnis dari server lalu bagikan ke semua komponen */
export const loadHotelToday = async (): Promise<string> => {
  const res = await api.get<{ current_business_date?: string; property?: HotelIdentity }>('/hotel/business-date');
  setHotelIdentity(res?.property);
  setHotelToday(res?.current_business_date);
  return getHotelToday();
};

/** Tanggal bisnis digeser n hari, YYYY-MM-DD */
export const getHotelDay = (offset: number): string => {
  const d = parseLocalDate(getHotelToday());
  d.setDate(d.getDate() + offset);
  return getLocalDateIso(d);
};

/** Versi hook: komponen ikut dirender ulang saat tanggal bisnis berganti */
export const useHotelToday = (): string =>
  useSyncExternalStore(subscribe, getHotelToday, getHotelToday);
