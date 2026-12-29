import React from 'react';

/** Satu baris pengaturan: keterangan di kiri, isian di kanan. */
export function SettingRow({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)' }}>{title}</div>
        <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2, lineHeight: 1.45 }}>{desc}</div>
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

export function Switch({ label, checked, disabled, onChange }: {
  label: string; checked: boolean; disabled?: boolean; onChange: (value: boolean) => void;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      style={{
        width: 40, height: 22, padding: 2, borderRadius: 11, border: 'none', display: 'flex', alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start', background: checked ? 'var(--brand)' : 'var(--text-faint)',
        cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
      }}>
      <span data-keep-color style={{ width: 18, height: 18, borderRadius: '50%', background: '#ffffff' }} />
    </button>
  );
}

export function NumberUnit({ label, unit, value, min, max, disabled, onChange }: {
  label: string; unit: string; value: number; min: number; max: number; disabled?: boolean; onChange: (value: number) => void;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <input className="erp-input" type="number" aria-label={label} min={min} max={max} step={1} required disabled={disabled}
        style={{ width: 90, textAlign: 'right' }} value={Number.isNaN(value) ? '' : value} onChange={e => onChange(e.target.valueAsNumber)} />
      <span style={{ fontSize: 12, color: 'var(--text-sub)', width: 36 }}>{unit}</span>
    </div>
  );
}

export const formatTime = (value?: string | null) =>
  value ? new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';

export function SavedBy({ name, at }: { name?: string | null; at?: string | null }) {
  return (
    <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>
      {at ? `Terakhir diubah ${formatTime(at)} oleh ${name || '-'}. ` : 'Masih memakai pengaturan bawaan. '}
      Perubahan berlaku di aplikasi paling lama 15 detik setelah disimpan.
    </span>
  );
}
