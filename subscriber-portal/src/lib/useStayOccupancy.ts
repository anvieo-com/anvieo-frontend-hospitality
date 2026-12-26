/**
 * Hunian kamar untuk tanggal yang dipilih di formulir. Stay View hanya memuat beberapa hari
 * di layar, jadi reservasi untuk tanggal lain diambil sendiri dari server.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { roomConflict, type RoomBlock } from './stayRules';

interface Occupancy {
  key: string;
  reservations: any[];
  blocks: Map<string, RoomBlock[]>;
}

const DAY_MS = 86400000;

export const useStayOccupancy = (isOpen: boolean, checkIn: string, checkOut: string, onScreen: any[]) => {
  const [loaded, setLoaded] = useState<Occupancy | null>(null);
  const nights = Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / DAY_MS);
  const key = isOpen && nights > 0 ? `${checkIn}|${nights}` : '';

  useEffect(() => {
    if (!key) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        // Tambah dua minggu agar "reservasi berikutnya" di kamar itu ikut terlihat
        const res = await api.get<any>(`/hotel/stay-view/timeline?start_date=${checkIn}&days=${Math.min(nights + 14, 180)}`);
        if (!active) return;
        setLoaded({
          key,
          reservations: res?.reservations || [],
          blocks: new Map((res?.rooms || []).map((r: any) => [r.id, r.blocks || []]))
        });
      } catch {
        // Data di layar tetap dipakai; server memeriksa ulang bentrok saat disimpan
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [key, checkIn, nights, onScreen]);

  const current = loaded?.key === key ? loaded : null;
  const reservations = useMemo(() => current?.reservations || onScreen, [current, onScreen]);

  const conflictOf = useCallback(
    (room: any, from: string, to: string, excludeId?: string | null): string | null =>
      roomConflict({ ...room, blocks: current?.blocks.get(room.id) || room.blocks }, from, to, reservations, excludeId),
    [current, reservations]
  );
  const blockedOf = useCallback(
    (room: any, from: string, to: string): string | null =>
      roomConflict({ ...room, blocks: current?.blocks.get(room.id) || room.blocks }, from, to, []),
    [current]
  );

  return { reservations, conflictOf, blockedOf };
};
