/**
 * Identitas hotel untuk dokumen cetak: nama, alamat, kontak, NPWP, dan rekening pembayaran.
 *
 * Sumbernya Konfigurasi > Property Information, dikirim server bersama tanggal bisnis. Yang belum
 * diisi tetap kosong; dokumen tidak boleh memakai identitas contoh.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { api } from './api';

export interface HotelIdentity {
  /** undefined = belum diminta ke server; kosong = hotel belum punya logo */
  logo_base64?: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  npwp: string;
  payment_accounts: string;
  checkin_time: string;
  checkout_time: string;
}

export const NO_IDENTITY: HotelIdentity = {
  name: '', address: '', phone: '', email: '', npwp: '', payment_accounts: '', checkin_time: '14:00', checkout_time: '12:00',
};

let current = NO_IDENTITY;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getIdentity = () => current;
const getServerIdentity = () => NO_IDENTITY;

export const setHotelIdentity = (value?: Partial<HotelIdentity> | null) => {
  if (!value) return;
  // Tanggal bisnis diambil berkala tanpa logo, jadi logo yang sudah ada dipertahankan
  const next = { ...NO_IDENTITY, logo_base64: current.logo_base64, ...value };
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  current = next;
  listeners.forEach((listener) => listener());
};

/** Ambil ulang dari server, misalnya setelah profil hotel disimpan */
export const loadHotelIdentity = (): Promise<void> => {
  loading ??= api
    .get<{ property?: HotelIdentity }>('/hotel/business-date?logo=true')
    .then((res) => setHotelIdentity(res?.property))
    .finally(() => {
      loading = null;
    });
  return loading;
};

export const useHotelIdentity = (): HotelIdentity => {
  const identity = useSyncExternalStore(subscribe, getIdentity, getServerIdentity);
  useEffect(() => {
    if (current.logo_base64 === undefined) loadHotelIdentity().catch((e) => console.error('Gagal memuat identitas hotel:', e));
  }, []);
  return identity;
};

/** Nama hotel untuk kop; terlihat jelas bila belum diisi */
export const hotelTitle = (hotel: Pick<HotelIdentity, 'name'>): string => hotel.name || '(Nama hotel belum diisi)';

/** "Telp: ... | Email: ... | NPWP: ...", hanya yang terisi */
export const hotelContactLine = (hotel: Pick<HotelIdentity, 'phone' | 'email' | 'npwp'>, separator = ' | '): string =>
  [
    hotel.phone && `Telp: ${hotel.phone}`,
    hotel.email && `Email: ${hotel.email}`,
    hotel.npwp && `NPWP: ${hotel.npwp}`,
  ].filter(Boolean).join(separator);
