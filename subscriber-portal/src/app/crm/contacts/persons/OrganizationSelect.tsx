'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';
import { Select2, Select2Option } from '@/components/Select2';

interface OrganizationRow {
  id: string;
  name: string;
  address?: { city?: string } | null;
}

interface OrganizationPage {
  data?: OrganizationRow[];
  total_pages?: number;
}

interface Props {
  /** ID perusahaan; '' = tidak tertaut */
  value: string;
  onChange: (organizationId: string) => void;
  /** Nama perusahaan yang sekarang tertaut, bila tidak termasuk daftar yang boleh dilihat pengguna */
  currentName?: string | null;
  disabled?: boolean;
}

/** Pilihan perusahaan CRM untuk sebuah kontak */
export default function OrganizationSelect({ value, onChange, currentName, disabled }: Props) {
  const [initialId] = useState(value);
  const [rows, setRows] = useState<OrganizationRow[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const all: OrganizationRow[] = [];
        for (let page = 1, pages = 1; page <= pages; page++) {
          const res = await api.get<OrganizationPage>(`/crm/contacts/organizations?limit=200&page=${page}`);
          all.push(...(res?.data || []));
          pages = res?.total_pages || 1;
        }
        if (active) setRows(all.sort((a, b) => a.name.localeCompare(b.name)));
      } catch (e) {
        if (active) setError(apiErrorMessage(e, 'Gagal memuat daftar perusahaan'));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const options = useMemo<Select2Option[]>(() => {
    const list = (rows || []).map((o) => ({ value: o.id, label: o.name, subLabel: o.address?.city }));
    if (initialId && currentName && !list.some((o) => o.value === initialId)) {
      list.unshift({ value: initialId, label: currentName, subLabel: undefined });
    }
    return list;
  }, [rows, initialId, currentName]);

  return (
    <>
      <Select2
        value={value}
        onChange={onChange}
        options={options}
        placeholder={rows || error ? '-- Tanpa perusahaan --' : 'Memuat perusahaan...'}
        searchPlaceholder="Cari perusahaan..."
        allowClear
        disabled={disabled || !!error}
      />
      {error && <div style={{ fontSize: 11, color: 'var(--danger)', marginTop: 4 }}>{error}</div>}
    </>
  );
}
