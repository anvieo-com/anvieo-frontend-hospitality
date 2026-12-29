'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Ban, Copy, Download, Plus, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import { formatTime } from '../components/SettingRow';

interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  status: 'active' | 'expired' | 'revoked';
  created_by: string | null;
  created_at: string;
  expires_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
}

const STATUS = {
  active: { label: 'Aktif', background: '#dcfce7', color: '#166534' },
  expired: { label: 'Kedaluwarsa', background: '#fef3c7', color: '#92400e' },
  revoked: { label: 'Dicabut', background: '#fee2e2', color: '#991b1b' },
};

export default function MobileKeysPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/mobile-app/keys');
  const { showToast } = useToast();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<{ name: string; days: string } | null>(null);
  const [created, setCreated] = useState<{ name: string; api_key: string } | null>(null);
  const [revoking, setRevoking] = useState<ApiKey | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/mobile-app/keys');
      setKeys(res.data);
      setError('');
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal memuat kunci API.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      const res = await api.post('/mobile-app/keys', { name: form.name, expires_in_days: form.days ? Number(form.days) : null });
      setForm(null);
      setCreated(res.data);
      load();
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal membuat kunci API.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const revoke = async () => {
    if (!revoking) return;
    setBusy(true);
    try {
      await api.delete(`/mobile-app/keys/${revoking.id}`);
      showToast(`Kunci "${revoking.name}" dicabut.`);
      setRevoking(null);
      load();
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal mencabut kunci API.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.api_key);
      showToast('Kunci API disalin.');
    } catch {
      showToast('Browser menolak menyalin. Blok kuncinya lalu salin manual.', 'error');
    }
  };

  // Nama dan isinya sesuai README anvieo-mobile.
  const download = () => {
    if (!created) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify({ ANVIEO_API_KEY: created.api_key }, null, 2) + '\n'], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'env.mobile.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Kunci API</div>
          <div className="erp-topbar-sub">Kunci yang dipasang di aplikasi karyawan agar bisa terhubung ke data perusahaan ini</div>
        </div>
        {(canCreate || canUpdate) && (
          <button className="erp-btn erp-btn-primary" onClick={() => setForm({ name: '', days: '' })}><Plus size={14} /> Buat Kunci</button>
        )}
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table erp-table-compact">
            <thead>
              <tr><th>Nama</th><th>Status</th><th>Dibuat</th><th>Berlaku sampai</th><th>Terakhir dipakai</th><th></th></tr>
            </thead>
            <tbody>
              {keys.map(key => (
                <tr key={key.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{key.name}</div>
                    <div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-sub)' }}>{key.key_prefix}…</div>
                  </td>
                  <td>
                    <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: STATUS[key.status].background, color: STATUS[key.status].color }}>
                      {STATUS[key.status].label}
                    </span>
                    {key.revoked_at && <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>{formatTime(key.revoked_at)} oleh {key.revoked_by || '-'}</div>}
                  </td>
                  <td>{formatTime(key.created_at)}<div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{key.created_by}</div></td>
                  <td>{key.expires_at ? formatTime(key.expires_at) : 'Tanpa batas'}</td>
                  <td>{key.last_used_at ? formatTime(key.last_used_at) : 'Belum pernah'}</td>
                  <td style={{ textAlign: 'right' }}>
                    {canDelete && key.status === 'active' && (
                      <button className="erp-btn erp-btn-sm erp-btn-secondary" onClick={() => setRevoking(key)}><Ban size={13} /> Cabut</button>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && keys.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-sub)', padding: 32 }}>
                  {error || 'Belum ada kunci API. Buat satu untuk dipasang di aplikasi.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {form && (
        <div className="erp-modal-overlay">
          <form className="erp-modal" style={{ maxWidth: 440 }} onSubmit={create}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Buat Kunci API</span>
              <button type="button" className="erp-modal-close" aria-label="Tutup" onClick={() => setForm(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="erp-field">
                <label className="erp-label" htmlFor="key-name">Nama</label>
                <input id="key-name" className="erp-input" autoFocus required maxLength={100} placeholder="Contoh: Aplikasi iPhone"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="erp-field">
                <label className="erp-label" htmlFor="key-days">Masa berlaku</label>
                <select id="key-days" className="erp-select" value={form.days} onChange={e => setForm({ ...form, days: e.target.value })}>
                  <option value="">Tanpa batas</option>
                  <option value="90">90 hari</option>
                  <option value="180">180 hari</option>
                  <option value="365">1 tahun</option>
                </select>
                <span className="erp-hint">Setelah kedaluwarsa, aplikasi yang memakai kunci ini berhenti terhubung sampai diperbarui.</span>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setForm(null)}>Batal</button>
              <button type="submit" className="erp-btn erp-btn-primary" disabled={busy || !form.name.trim()}>Buat</button>
            </div>
          </form>
        </div>
      )}

      {created && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" role="dialog" aria-label="Kunci API baru" style={{ maxWidth: 560 }}>
            <div className="erp-modal-header"><span className="erp-modal-title">Kunci &quot;{created.name}&quot; siap dipakai</span></div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <p style={{ fontSize: 13, color: 'var(--text-main)', lineHeight: 1.5 }}>
                Simpan sekarang. Kunci ini hanya ditampilkan sekali dan tidak bisa dilihat lagi setelah jendela ini ditutup.
              </p>
              <code style={{ padding: 12, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-hover)', color: 'var(--text-main)', fontSize: 13, wordBreak: 'break-all', userSelect: 'all' }}>
                {created.api_key}
              </code>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="erp-btn erp-btn-primary" onClick={copy}><Copy size={14} /> Salin kunci</button>
                <button className="erp-btn erp-btn-secondary" onClick={download}><Download size={14} /> Unduh berkas build</button>
              </div>
              <span className="erp-hint">Berkas build diganti namanya menjadi .env.mobile.json di folder anvieo-mobile sebelum aplikasi di-build.</span>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn erp-btn-secondary" onClick={() => setCreated(null)}>Sudah saya simpan</button>
            </div>
          </div>
        </div>
      )}

      {revoking && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" role="dialog" aria-label="Cabut kunci API" style={{ maxWidth: 440 }}>
            <div className="erp-modal-header"><span className="erp-modal-title">Cabut kunci &quot;{revoking.name}&quot;?</span></div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13, color: 'var(--text-main)', lineHeight: 1.5 }}>
                Semua aplikasi yang memakai kunci ini langsung berhenti terhubung dan harus dipasang ulang dengan kunci baru. Pencabutan tidak bisa dibatalkan.
              </p>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn erp-btn-secondary" onClick={() => setRevoking(null)}>Batal</button>
              <button className="erp-btn erp-btn-danger" disabled={busy} onClick={revoke}>Cabut kunci</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
