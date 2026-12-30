'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import { FeatureDrawer, FeaturePicker, accessLabel } from '../components/FeatureDrawer';
import { formatTime } from '../components/SettingRow';

interface Role {
  id: string;
  name: string;
  accounts: number;
  features: Record<string, boolean>;
  customized: boolean;
  updated_by: string | null;
  updated_at: string | null;
}

export default function MobileRolesPage() {
  const { canUpdate } = usePerm('/mobile-app/roles');
  const { showToast } = useToast();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Role | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setRoles((await api.get('/mobile-app/roles')).data);
      setError('');
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal memuat fitur per role.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await api.put(`/mobile-app/roles/${editing.id}`, { features: editing.features });
      showToast(`Fitur role "${editing.name}" disimpan. Berlaku paling lama 15 detik lagi.`);
      setEditing(null);
      load();
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal menyimpan fitur role.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const shown = roles.filter(role => role.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Fitur per Role</div>
          <div className="erp-topbar-sub">Menu aplikasi karyawan yang terbuka bagi tiap role. Role dipilih per akun di Login Mobile Karyawan.</div>
        </div>
        <input className="erp-input" type="search" aria-label="Cari role" placeholder="Cari role..." style={{ width: 220 }}
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="erp-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="erp-card" style={{ overflowX: 'auto' }}>
          <table className="erp-table erp-table-compact">
            <thead>
              <tr><th>Role</th><th style={{ width: 110 }}>Akun mobile</th><th>Fitur terbuka</th><th>Terakhir diubah</th><th></th></tr>
            </thead>
            <tbody>
              {shown.map(role => (
                <tr key={role.id}>
                  <td style={{ fontWeight: 600 }}>{role.name}</td>
                  <td>{role.accounts}</td>
                  <td>{accessLabel(role.features)}</td>
                  <td>
                    {role.customized ? formatTime(role.updated_at) : 'Bawaan'}
                    {role.updated_by && <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{role.updated_by}</div>}
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {canUpdate && (
                      <button className="erp-btn erp-btn-sm erp-btn-secondary" onClick={() => setEditing(role)}><SlidersHorizontal size={13} /> Atur fitur</button>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && shown.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-sub)', padding: 32 }}>
                  {error || (roles.length ? 'Tidak ada role yang cocok.' : 'Belum ada role.')}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <span className="erp-hint">Akun tanpa role memakai fitur bawaan: semua fitur kecuali Persetujuan. Fitur yang ditutup di Kunci API tetap tertutup untuk semua role.</span>
      </div>

      {editing && (
        <FeatureDrawer title={`Fitur role "${editing.name}"`} sub={`${editing.accounts} akun mobile memakai role ini`} submitLabel="Simpan" disabled={busy}
          onClose={() => setEditing(null)} onSubmit={save}>
          <FeaturePicker value={editing.features} onChange={features => setEditing({ ...editing, features })} />
          <span className="erp-hint">Persetujuan juga membutuhkan bagan organisasi: karyawan memutuskan pengajuan orang di bawah jabatannya, di wilayah yang boleh diaksesnya.</span>
        </FeatureDrawer>
      )}
    </div>
  );
}
