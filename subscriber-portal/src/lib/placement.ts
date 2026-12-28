/**
 * Lokasi kerja karyawan: Unit Bisnis, Wilayah, Cabang, Gudang.
 *
 * Daftarnya dari pengaturan unit bisnis dan cabang, sama untuk semua layar HR. Tingkat yang tidak dipakai
 * hotel (misalnya Wilayah) tidak ditampilkan.
 */
import { useEffect, useState } from 'react';
import { apiRequest } from './api';

export type PlacementLevel = 'organisasi' | 'wilayah' | 'cabang' | 'gudang';
export type PlacementValue = Record<PlacementLevel, string>;

export interface PlacementItem {
  id: string;
  name: string;
  jenis_bisnis?: string | null;
  id_prov?: string | null;
  id_kab_kota?: string | null;
  timezone?: string | null;
}

export type PlacementLists = Record<PlacementLevel, PlacementItem[]>;

export interface PlacementField {
  level: PlacementLevel;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  /** Nilai baru semua tingkat bila pilihan ini diubah; tingkat di bawahnya dikosongkan. */
  pick: (id: string) => PlacementValue;
}

export const PLACEMENT_LEVELS: PlacementLevel[] = ['organisasi', 'wilayah', 'cabang', 'gudang'];
export const NO_PLACEMENT: PlacementValue = { organisasi: '', wilayah: '', cabang: '', gudang: '' };

const LABELS: Record<PlacementLevel, string> = {
  organisasi: 'Unit Bisnis', wilayah: 'Wilayah', cabang: 'Cabang', gudang: 'Gudang / Workshop',
};
const same = (a?: string | null, b?: string | null) => (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();

export async function loadPlacementLists(): Promise<PlacementLists> {
  const rows = await Promise.all(PLACEMENT_LEVELS.map((level) => apiRequest(`/hrm/masters/${level}`).catch(() => [])));
  return Object.fromEntries(PLACEMENT_LEVELS.map((level, i) => [level, Array.isArray(rows[i]) ? rows[i] : []])) as PlacementLists;
}

export function usePlacementLists() {
  const [lists, setLists] = useState<PlacementLists>({ organisasi: [], wilayah: [], cabang: [], gudang: [] });
  useEffect(() => {
    let active = true;
    loadPlacementLists().then((next) => { if (active) setLists(next); });
    return () => { active = false; };
  }, []);
  return lists;
}

/** Pilihan yang tampil untuk isian saat ini; satu aturan untuk semua formulir dan saringan. */
export function placementFields(lists: PlacementLists, value: PlacementValue): PlacementField[] {
  const picked = (level: PlacementLevel) => lists[level].find((item) => String(item.id) === value[level]);
  const unit = picked('organisasi');
  const wilayah = picked('wilayah');
  const cabang = picked('cabang');
  // Cabang yang jenis bisnisnya tidak terdaftar sebagai unit bisnis berlaku untuk semua unit.
  const inUnit = (item: PlacementItem) => !unit || same(item.jenis_bisnis, unit.name)
    || !lists.organisasi.some((other) => same(other.name, item.jenis_bisnis));
  const inRegion = (item: PlacementItem) => !wilayah || same(item.id_prov, wilayah.id_prov);
  const matches: Record<PlacementLevel, (item: PlacementItem) => boolean> = {
    organisasi: () => true,
    wilayah: inUnit,
    cabang: (item) => inUnit(item) && inRegion(item),
    gudang: (item) => inUnit(item) && inRegion(item)
      && (!cabang || (same(item.id_prov, cabang.id_prov) && same(item.id_kab_kota, cabang.id_kab_kota))),
  };

  return PLACEMENT_LEVELS.filter((level) => lists[level].length > 0).map((level) => ({
    level,
    label: LABELS[level],
    value: value[level],
    options: lists[level]
      .filter((item) => String(item.id) === value[level] || matches[level](item))
      .map((item) => ({ value: String(item.id), label: item.name })),
    pick: (id) => {
      const next = { ...value, [level]: id };
      PLACEMENT_LEVELS.slice(PLACEMENT_LEVELS.indexOf(level) + 1).forEach((lower) => { next[lower] = ''; });
      return next;
    },
  }));
}

/** Parameter saringan `id_organisasi`, `id_wilayah`, `id_cabang`, `id_gudang` untuk API HRM. */
export function addPlacementParams(params: URLSearchParams, value: PlacementValue) {
  PLACEMENT_LEVELS.forEach((level) => { if (value[level]) params.set(`id_${level}`, value[level]); });
}
