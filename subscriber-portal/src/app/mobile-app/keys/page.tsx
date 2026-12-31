'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Ban, Copy, Download, KeyRound, Lock, Plus, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { useToast } from '@/components/ToastProvider';
import { FEATURES, LOCKED_FEATURES } from '../components/features';
import { Person } from '../components/Avatar';
import ListFrame, { ACTIONS, EmptyRow, FilterSelect, RowActions, SearchBox } from '../components/ListFrame';
import { SettingRow, Switch, formatTime } from '../components/SettingRow';

interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  status: 'active' | 'expired' | 'revoked';
  features: Record<string, boolean>;
  created_by: string | null;
  created_at: string;
  expires_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
  is_public?: boolean;
}

const STATUS = {
  active: { label: 'Aktif', chip: 'chip-success' },
  expired: { label: 'Kedaluwarsa', chip: 'chip-warning' },
  revoked: { label: 'Dicabut', chip: 'chip-danger' },
};
const COLUMNS = ['Kunci', 'Status', 'Akses', 'Dibuat / Terakhir dipakai', ACTIONS];

const validity = (key: ApiKey) => {
  if (key.revoked_at) return `${formatTime(key.revoked_at)} oleh ${key.revoked_by || '-'}`;
  return key.expires_at ? `Sampai ${formatTime(key.expires_at)}` : 'Tanpa batas';
};

const ALL_FEATURES = Object.fromEntries(FEATURES.map(f => [f.id, true]));

const accessLabel = (features: Record<string, boolean>) => {
  const open = FEATURES.filter(f => features[f.id]);
  if (open.length === FEATURES.length) return 'Semua fitur';
  return open.length ? open.map(f => f.title).join(', ') : 'Hanya login dan profil';
};

const groupTitle: React.CSSProperties = { padding: '12px 16px', borderBottom: '1px solid var(--border)', fontSize: 13, fontWeight: 700, color: 'var(--text-main)' };

function FeaturePicker({ value, onChange }: { value: Record<string, boolean>; onChange: (value: Record<string, boolean>) => void }) {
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

/** Slider 90% layar untuk membuat kunci dan mengatur aksesnya. */
function KeyDrawer({ title, sub, submitLabel, disabled, onClose, onSubmit, children }: {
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

export default function MobileKeysPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/mobile-app/keys');
  const { showToast } = useToast();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<{ name: string; days: string; features: Record<string, boolean>; isPublic: boolean } | null>(null);
  const [editing, setEditing] = useState<ApiKey | null>(null);
  const [created, setCreated] = useState<{ name: string; api_key: string } | null>(null);
  const [revoking, setRevoking] = useState<ApiKey | null>(null);
  const [purging, setPurging] = useState<ApiKey | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);

  useEffect(() => {
    api.get('/workspace/config').then(c => {
      // Kunci publik (semua perusahaan) hanya boleh dibuat super admin.
      setIsSuperAdmin(Boolean(c.user?.is_primary_contact || c.user?.is_super_admin));
      // Hapus permanen kunci hanya untuk admin platform Anvieo; tenant tidak bisa.
      setIsPlatformAdmin(Boolean(c.user?.is_platform_admin));
    }).catch(() => {});
  }, []);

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

  const create = async () => {
    if (!form) return;
    setBusy(true);
    try {
      const res = await api.post('/mobile-app/keys', { name: form.name, expires_in_days: form.days ? Number(form.days) : null, features: form.features, is_public: form.isPublic });
      setForm(null);
      setCreated(res.data);
      load();
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal membuat kunci API.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveAccess = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await api.put(`/mobile-app/keys/${editing.id}/features`, { features: editing.features });
      showToast(`Akses kunci "${editing.name}" disimpan. Berlaku paling lama 15 detik lagi.`);
      setEditing(null);
      load();
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal menyimpan akses kunci.'), 'error');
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

  const purge = async () => {
    if (!purging) return;
    setBusy(true);
    try {
      await api.delete(`/mobile-app/keys/${purging.id}/purge`);
      showToast(`Kunci "${purging.name}" dihapus permanen.`);
      setPurging(null);
      load();
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal menghapus kunci API.'), 'error');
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

  // Kunci penuh tidak tersimpan (hanya hash), jadi dari daftar hanya awalannya yang bisa disalin.
  const copyPrefix = async (prefix: string) => {
    try {
      await navigator.clipboard.writeText(prefix);
      showToast('Awalan kunci disalin. Kunci penuh hanya tampil sekali saat dibuat.');
    } catch {
      showToast('Browser menolak menyalin. Blok teksnya lalu salin manual.', 'error');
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

  const term = query.trim().toLowerCase();
  const shown = keys.filter(key => (!status || key.status === status)
    && (!term || [key.name, key.key_prefix, key.created_by].some(text => text?.toLowerCase().includes(term))));

  return (
    <>
      <ListFrame title="Kunci API" description="Kunci yang dipasang di aplikasi karyawan agar terhubung ke data perusahaan ini"
        columns={COLUMNS} loading={loading}
        actions={(canCreate || canUpdate) && (
          <button className="erp-btn erp-btn-primary" onClick={() => setForm({ name: '', days: '', features: ALL_FEATURES, isPublic: false })}><Plus size={14} /> Buat Kunci</button>
        )}
        toolbar={(
          <>
            <SearchBox value={query} onChange={setQuery} placeholder="Cari nama kunci atau pembuat" />
            <FilterSelect label="Semua Status" options={STATUS} value={status} onChange={setStatus} />
          </>
        )}
        footer={!loading && (
          <span aria-live="polite">
            Menampilkan {shown.length} dari {keys.length} kunci · {keys.filter(key => key.status === 'active').length} aktif
          </span>
        )}>
        {shown.map(key => (
          <tr key={key.id}>
            <td>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span aria-hidden="true" style={{ width: 36, height: 36, borderRadius: 8, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--brand-light)', color: 'var(--brand)' }}><KeyRound size={16} /></span>
                <div>
                  <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {key.name}
                    {key.is_public && <span className="chip" style={{ fontSize: 10, background: 'var(--brand-light)', color: 'var(--brand)' }}>Publik</span>}
                  </div>
                  <div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>{key.key_prefix}…</span>
                    <button type="button" aria-label="Salin awalan kunci" title="Salin awalan kunci"
                      onClick={() => copyPrefix(key.key_prefix)}
                      style={{ width: 22, height: 22, padding: 0, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)', borderRadius: 6, background: 'var(--surface)', color: 'var(--text-sub)', cursor: 'pointer' }}>
                      <Copy size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </td>
            <td>
              <span className={`chip ${STATUS[key.status].chip}`}>{STATUS[key.status].label}</span>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>{validity(key)}</div>
            </td>
            <td style={{ maxWidth: 300 }}>{key.is_public ? 'Semua perusahaan · semua fitur' : accessLabel(key.features)}</td>
            <td>
              <Person name={key.created_by || '-'} sub={formatTime(key.created_at)} size={28} />
              <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                Dipakai: {key.last_used_at ? formatTime(key.last_used_at) : 'belum pernah'}
              </div>
            </td>
            <td>
              {(key.status === 'active' || isPlatformAdmin) && (
                <RowActions>
                  {key.status === 'active' && canUpdate && <button className="erp-btn erp-btn-sm erp-btn-secondary" onClick={() => setEditing(key)}><SlidersHorizontal size={13} /> Atur akses</button>}
                  {key.status === 'active' && canDelete && <button className="erp-btn erp-btn-sm erp-btn-secondary" onClick={() => setRevoking(key)}><Ban size={13} /> Cabut</button>}
                  {isPlatformAdmin && <button className="erp-btn erp-btn-sm erp-btn-danger" onClick={() => setPurging(key)}><Trash2 size={13} /> Hapus</button>}
                </RowActions>
              )}
            </td>
          </tr>
        ))}
        {!loading && !shown.length && (
          <EmptyRow columns={COLUMNS.length}>
            {error ? <span role="alert">{error}</span> : keys.length ? 'Tidak ada hasil yang sesuai.' : 'Belum ada kunci API. Buat satu untuk dipasang di aplikasi.'}
          </EmptyRow>
        )}
      </ListFrame>

      {form && (
        <KeyDrawer title="Buat Kunci API" submitLabel="Buat" disabled={busy || !form.name.trim()} onClose={() => setForm(null)} onSubmit={create}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 16, alignItems: 'start' }}>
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
          {isSuperAdmin && (
            <label className="erp-card" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: 16, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.isPublic} onChange={e => setForm({ ...form, isPublic: e.target.checked })} style={{ marginTop: 3 }} />
              <span>
                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>Kunci publik — untuk aplikasi bersama semua perusahaan</span>
                <span style={{ display: 'block', fontSize: 12, color: 'var(--text-sub)', marginTop: 2, lineHeight: 1.5 }}>
                  Karyawan perusahaan mana pun bisa login memakai kunci ini. Pilih hanya untuk aplikasi Anvieo ESS yang dibagikan ke semua tenant, bukan untuk APK whitelabel satu perusahaan. Semua fitur terbuka; tiap perusahaan tetap bisa menonaktifkan aplikasinya atau mengubah aturannya lewat Aturan Aplikasi.
                </span>
              </span>
            </label>
          )}
          {form.isPublic
            ? <div className="erp-card" style={{ padding: 16, fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.5 }}>Kunci publik membuka semua fitur, jadi pengaturan fitur per kunci tidak berlaku.</div>
            : <FeaturePicker value={form.features} onChange={features => setForm({ ...form, features })} />}
        </KeyDrawer>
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

      {editing && (
        <KeyDrawer title={`Akses kunci "${editing.name}"`} submitLabel="Simpan" disabled={busy} onClose={() => setEditing(null)} onSubmit={saveAccess}
          sub={`${editing.key_prefix}… · ${editing.expires_at ? `Berlaku sampai ${formatTime(editing.expires_at)}` : 'Tanpa batas waktu'} · ${editing.last_used_at ? `Terakhir dipakai ${formatTime(editing.last_used_at)}` : 'Belum pernah dipakai'}`}>
          <FeaturePicker value={editing.features} onChange={features => setEditing({ ...editing, features })} />
          <span className="erp-hint">Berlaku untuk semua aplikasi yang memakai kunci ini, tanpa perlu memasang ulang.</span>
        </KeyDrawer>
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

      {purging && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" role="dialog" aria-label="Hapus permanen kunci API" style={{ maxWidth: 440 }}>
            <div className="erp-modal-header"><span className="erp-modal-title">Hapus permanen kunci &quot;{purging.name}&quot;?</span></div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13, color: 'var(--text-main)', lineHeight: 1.5 }}>
                Barisnya dan seluruh riwayatnya dihapus dari basis data dan tidak bisa dikembalikan. Semua aplikasi yang memakai kunci ini langsung berhenti terhubung. Hanya admin platform Anvieo yang bisa melakukan ini.
              </p>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn erp-btn-secondary" onClick={() => setPurging(null)}>Batal</button>
              <button className="erp-btn erp-btn-danger" disabled={busy} onClick={purge}>Hapus permanen</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
