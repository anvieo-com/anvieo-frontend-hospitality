'use client';

import { useEffect, useId, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';

type Option = { id: string; name: string; emp_number?: string | null; department?: string | null };
type Choices = { employees: Option[]; positions: Option[] };

export default function ReferenceSelect({ endpoint, kind, label, value, selectedName, required, readOnly, onChange }: {
  endpoint: string;
  kind: 'employee' | 'position';
  label: string;
  value: string;
  selectedName?: string;
  required?: boolean;
  readOnly: boolean;
  onChange: (value: string, name: string) => void;
}) {
  const uid = useId();
  const [search, setSearch] = useState('');
  const [choices, setChoices] = useState<Option[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!readOnly);
  useEffect(() => {
    if (readOnly) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const result = await api.get<Choices>(`${endpoint}/options?${new URLSearchParams({ search })}`);
        if (!cancelled) setChoices(result[kind === 'employee' ? 'employees' : 'positions']);
      } catch (e) {
        if (!cancelled) setError(apiErrorMessage(e, 'Gagal memuat pilihan.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 160);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [endpoint, kind, search, readOnly]);

  if (readOnly) return <div className="erp-field"><span className="erp-label">{label}</span><span>{selectedName || '—'}</span></div>;
  return <div className="erp-field">
    <label className="erp-label" htmlFor={uid}>{label}</label>
    <input className="erp-input" aria-label={`Cari ${label.toLowerCase()}`} placeholder={`Cari ${label.toLowerCase()}`}
      value={search} onChange={e => setSearch(e.target.value)} />
    <select id={uid} className="erp-select" value={value} required={required} onChange={e => {
      const choice = choices.find(item => item.id === e.target.value);
      onChange(e.target.value, choice?.name || selectedName || '');
    }}>
      <option value="">{loading ? 'Memuat pilihan…' : 'Pilih dari hasil pencarian'}</option>
      {value && !choices.some(choice => choice.id === value) && <option value={value}>{selectedName || 'Pilihan tersimpan'}</option>}
      {choices.map(choice => <option key={choice.id} value={choice.id}>{choice.emp_number ? `${choice.emp_number} · ` : ''}{choice.name}{choice.department ? ` · ${choice.department}` : ''}</option>)}
    </select>
    {error && <p role="alert">{error}</p>}
  </div>;
}
