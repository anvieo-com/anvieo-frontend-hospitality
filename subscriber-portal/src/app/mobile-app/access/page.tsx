'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import { SavedBy, SettingRow, Switch } from '../components/SettingRow';

// Nama fitur sama dengan modules/mobile_app/schemas.py di backend.
const FEATURES = [
  { id: 'attendance', title: 'Absensi', desc: 'Absen masuk, pulang, istirahat, riwayat, dan pengajuan titik absen.' },
  { id: 'leave', title: 'Cuti', desc: 'Pengajuan cuti dan sisa kuota cuti.' },
  { id: 'permit', title: 'Ijin', desc: 'Pengajuan ijin.' },
  { id: 'shift', title: 'Shift', desc: 'Jadwal shift dan tukar shift.' },
  { id: 'kpi', title: 'KPI', desc: 'Ringkasan kehadiran dan kinerja pribadi.' },
  { id: 'announcements', title: 'Pengumuman', desc: 'Pengumuman perusahaan di beranda aplikasi.' },
];

interface Access {
  is_enabled: boolean;
  disabled_message: string;
  modules: Record<string, boolean>;
  updated_by: string | null;
  updated_at: string | null;
}

export default function MobileAccessPage() {
  const { canUpdate } = usePerm('/mobile-app/access');
  const { showToast } = useToast();
  const [data, setData] = useState<Access | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setData((await api.get('/mobile-app/access')).data);
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal memuat akses fitur.'));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const res = await api.put('/mobile-app/access', { is_enabled: data.is_enabled, disabled_message: data.disabled_message, modules: data.modules });
      setData(res.data);
      showToast('Akses fitur disimpan.');
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal menyimpan akses fitur.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={!data && !error} />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Akses Fitur</div>
          <div className="erp-topbar-sub">Pilih bagian API yang boleh dipakai aplikasi karyawan</div>
        </div>
        {canUpdate && data && <button className="erp-btn erp-btn-primary" disabled={saving} onClick={save}><Save size={14} /> Simpan</button>}
      </div>

      <div className="erp-scroll">
        {error && <div className="erp-card" style={{ padding: 24, color: 'var(--text-sub)', fontSize: 13 }}>{error}</div>}
        {data && (
          <div style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card">
              <SettingRow title="Aplikasi karyawan aktif" desc="Bila dimatikan, karyawan tidak bisa login, aktivasi, atau membuka data apa pun di aplikasi.">
                <Switch label="Aplikasi karyawan aktif" checked={data.is_enabled} disabled={!canUpdate} onChange={is_enabled => setData({ ...data, is_enabled })} />
              </SettingRow>
              {!data.is_enabled && (
                <div className="erp-field" style={{ padding: 16 }}>
                  <label className="erp-label" htmlFor="disabled-message">Pesan untuk karyawan</label>
                  <input id="disabled-message" className="erp-input" maxLength={300} disabled={!canUpdate}
                    placeholder="Aplikasi sedang dinonaktifkan oleh perusahaan Anda. Silakan hubungi HR."
                    value={data.disabled_message} onChange={e => setData({ ...data, disabled_message: e.target.value })} />
                </div>
              )}
            </div>
            <div className="erp-card">
              {FEATURES.map(f => (
                <SettingRow key={f.id} title={f.title} desc={f.desc}>
                  <Switch label={f.title} checked={data.modules[f.id]} disabled={!canUpdate || !data.is_enabled}
                    onChange={value => setData({ ...data, modules: { ...data.modules, [f.id]: value } })} />
                </SettingRow>
              ))}
            </div>
            <SavedBy name={data.updated_by} at={data.updated_at} />
          </div>
        )}
      </div>
    </div>
  );
}
