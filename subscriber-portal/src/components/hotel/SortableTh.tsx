'use client';

import React from 'react';
import { ChevronUp, ChevronDown, ArrowUpDown } from 'lucide-react';

/**
 * Kolom header tabel yang bisa diklik untuk mengurutkan (Table List View Stay View).
 *
 * Diekstrak dari `app/hotel/stay-view/page.tsx` pada 27 Sep 2026 agar logika
 * sorting tampilan tidak menumpuk di file page yang sudah 18.000+ baris.
 */

export type TableSortKey =
  | 'room_number'
  | 'floor'
  | 'building'
  | 'room_type_name'
  | 'bed_type'
  | 'room_size_sqm'
  | 'max_occupancy'
  | 'front_desk_status'
  | 'housekeeping_status'
  | 'guest_name'
  | 'base_rate';

export const TABLE_SORT_LABELS: Record<TableSortKey, string> = {
  room_number: 'Nomor Kamar',
  floor: 'Lantai',
  building: 'Gedung',
  room_type_name: 'Tipe Kamar',
  bed_type: 'Tipe Bed',
  room_size_sqm: 'Luas (m2)',
  max_occupancy: 'Kapasitas',
  front_desk_status: 'Status Operasional',
  housekeeping_status: 'Housekeeping',
  guest_name: 'Nama Tamu',
  base_rate: 'Tarif Dasar',
};

const SortableTh: React.FC<{
  label: string;
  sortKey: TableSortKey;
  activeKey: TableSortKey | null;
  dir: 'asc' | 'desc';
  onSort: (key: TableSortKey) => void;
  width?: number;
  align?: 'left' | 'center';
  hint?: string;
}> = ({ label, sortKey, activeKey, dir, onSort, width, align = 'left', hint }) => {
  const isActive = activeKey === sortKey;
  return (
    <th
      onClick={() => onSort(sortKey)}
      title={hint ? `${hint} — klik untuk urutkan` : 'Klik untuk urutkan'}
      aria-sort={isActive ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      style={{
        width,
        textAlign: align,
        cursor: 'pointer',
        userSelect: 'none',
        color: isActive ? 'var(--brand)' : undefined,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <span>{label}</span>
        {isActive ? (
          dir === 'asc' ? <ChevronUp size={12} style={{ flexShrink: 0 }} /> : <ChevronDown size={12} style={{ flexShrink: 0 }} />
        ) : (
          <ArrowUpDown size={11} style={{ flexShrink: 0, opacity: 0.4 }} />
        )}
      </span>
    </th>
  );
};

export default SortableTh;
