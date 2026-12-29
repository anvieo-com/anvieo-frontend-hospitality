'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import { NumberUnit, SavedBy, SettingRow, Switch } from '../components/SettingRow';

interface Rules {
  attendance_radius_m: number;
  attendance_require_face: boolean;
  face_valid_minutes: number;
  activation_require_hr_photo: boolean;
  device_binding: boolean;
}

interface RulesData {
  is_enabled: boolean;
  disabled_message: string;
  rules: Rules;
  updated_by: string | null;
  updated_at: string | null;
}

export default function MobileRulesPage() {
  const { canUpdate } = usePerm('/mobile-app/rules');
  const { showToast } = useToast();
  const [data, setData] = useState<RulesData | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setData((await api.get('/mobile-app/rules')).data);
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal memuat aturan aplikasi.'));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!data) return;
    setSaving(true);
    try {
      setData((await api.put('/mobile-app/rules', { is_enabled: data.is_enabled, disabled_message: data.disabled_message, rules: data.rules })).data);
      showToast('Aturan aplikasi disimpan.');
    } catch (e) {
      showToast(apiErrorMessage(e, 'Gagal menyimpan aturan aplikasi.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const rules = data?.rules;
  const set = (change: Partial<Rules>) => data && setData({ ...data, rules: { ...data.rules, ...change } });

  return (
    <form className="erp-page" onSubmit={save}>
      <LoadingOverlay loading={!data && !error} />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Aturan Aplikasi</div>
          <div className="erp-topbar-sub">Berlaku untuk seluruh perusahaan, apa pun kunci API yang dipakai</div>
        </div>
        {canUpdate && data && <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}><Save size={14} /> Simpan</button>}
      </div>

      <div className="erp-scroll">
        {error && <div className="erp-card" style={{ padding: 24, color: 'var(--text-sub)', fontSize: 13 }}>{error}</div>}
        {data && rules && (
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
              <SettingRow title="Radius titik absen" desc="Absen di luar jarak ini tetap tercatat, tetapi ditandai di luar lokasi.">
                <NumberUnit label="Radius titik absen" unit="meter" value={rules.attendance_radius_m} min={20} max={5000} disabled={!canUpdate}
                  onChange={attendance_radius_m => set({ attendance_radius_m })} />
              </SettingRow>
              <SettingRow title="Absen wajib verifikasi wajah" desc="Absen ditolak bila foto selfie belum cocok dengan wajah yang terdaftar.">
                <Switch label="Absen wajib verifikasi wajah" checked={rules.attendance_require_face} disabled={!canUpdate}
                  onChange={attendance_require_face => set({ attendance_require_face })} />
              </SettingRow>
              {rules.attendance_require_face && (
                <SettingRow title="Masa berlaku verifikasi wajah" desc="Batas waktu dari selfie sampai absen dikirim.">
                  <NumberUnit label="Masa berlaku verifikasi wajah" unit="menit" value={rules.face_valid_minutes} min={1} max={60} disabled={!canUpdate}
                    onChange={face_valid_minutes => set({ face_valid_minutes })} />
                </SettingRow>
              )}
            </div>
            <div className="erp-card">
              <SettingRow title="Aktivasi wajib foto HR" desc="Karyawan tanpa foto di data HR ditolak saat aktivasi. Bila dimatikan, mereka tetap bisa aktivasi, tetapi wajahnya tidak dicocokkan.">
                <Switch label="Aktivasi wajib foto HR" checked={rules.activation_require_hr_photo} disabled={!canUpdate}
                  onChange={activation_require_hr_photo => set({ activation_require_hr_photo })} />
              </SettingRow>
              <SettingRow title="Satu akun satu perangkat" desc="Login di HP lain ditolak sampai karyawan logout dari HP lamanya.">
                <Switch label="Satu akun satu perangkat" checked={rules.device_binding} disabled={!canUpdate}
                  onChange={device_binding => set({ device_binding })} />
              </SettingRow>
            </div>
            <SavedBy name={data.updated_by} at={data.updated_at} />
          </div>
        )}
      </div>
    </form>
  );
}
