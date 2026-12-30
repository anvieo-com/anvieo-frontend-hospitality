import React from 'react';
import { Lock, X } from 'lucide-react';
import { FEATURES, LOCKED_FEATURES } from './features';
import { SettingRow, Switch } from './SettingRow';

export const accessLabel = (features: Record<string, boolean>) => {
  const open = FEATURES.filter(f => features[f.id]);
  if (open.length === FEATURES.length) return 'Semua fitur';
  return open.length ? open.map(f => f.title).join(', ') : 'Hanya login dan profil';
};

const groupTitle: React.CSSProperties = { padding: '12px 16px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 700, color: 'var(--text-main)' };

export function FeaturePicker({ value, onChange }: { value: Record<string, boolean>; onChange: (value: Record<string, boolean>) => void }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16, alignItems: 'start' }}>
      <div className="erp-card">
        <div style={groupTitle}>Bisa diatur</div>
        {FEATURES.map(f => (
          <SettingRow key={f.id} title={f.title} desc={f.desc}>
            <Switch label={f.title} checked={!!value[f.id]} onChange={on => onChange({ ...value, [f.id]: on })} />
          </SettingRow>
        ))}
      </div>
      <div className="erp-card">
        <div style={groupTitle}>Selalu terbuka</div>
        {LOCKED_FEATURES.map(f => (
          <SettingRow key={f.id} title={f.title} desc={f.desc}>
            <Lock size={14} aria-label="Tidak bisa dimatikan" style={{ color: 'var(--text-sub)' }} />
          </SettingRow>
        ))}
      </div>
    </div>
  );
}

/** Slider 90% layar untuk mengatur fitur sebuah kunci API atau role. */
export function FeatureDrawer({ title, sub, submitLabel, disabled, onClose, onSubmit, children }: {
  title: string; sub?: string; submitLabel: string; disabled: boolean; onClose: () => void; onSubmit: () => void; children: React.ReactNode;
}) {
  return (
    <div className="erp-drawer-overlay">
      <form className="erp-drawer erp-drawer-90" role="dialog" aria-modal="true" aria-label={title} onSubmit={e => { e.preventDefault(); onSubmit(); }}>
        <div className="erp-drawer-header">
          <div>
            <div className="erp-modal-title">{title}</div>
            {sub && <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 4 }}>{sub}</div>}
          </div>
          <button type="button" className="erp-drawer-close" aria-label="Tutup" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>{children}</div>
        <div className="erp-drawer-footer">
          <button type="button" className="erp-btn erp-btn-secondary" onClick={onClose}>Batal</button>
          <button type="submit" className="erp-btn erp-btn-primary" disabled={disabled}>{submitLabel}</button>
        </div>
      </form>
    </div>
  );
}
