'use client';

import React from 'react';
import { placementFields, usePlacementLists, type PlacementValue } from '@/lib/placement';

interface Props {
  value: PlacementValue;
  onChange: (value: PlacementValue) => void;
}

/** Saringan lokasi kerja untuk laporan HR; hanya menampilkan tingkat yang dipakai hotel. */
export default function PlacementFilter({ value, onChange }: Props) {
  const lists = usePlacementLists();
  return (
    <>
      {placementFields(lists, value).map((field) => (
        <select key={field.level} className="erp-select" style={{ width: 180 }} aria-label={field.label}
          value={field.value} onChange={(e) => onChange(field.pick(e.target.value))}>
          <option value="">Semua {field.label}</option>
          {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ))}
    </>
  );
}
