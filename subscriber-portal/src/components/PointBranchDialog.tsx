'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';
import { apiErrorMessage, apiRequest } from '@/lib/api';

/** Lokasi yang akan menjadi cabang: titik yang sudah disetujui, atau pengajuannya. */
export interface BranchPlace {
  nama_lokasi?: string | null;
  alamat?: string | null;
  id_cabang?: string | null;
  cabang_name?: string | null;
  /** Karyawan yang mengajukan titik ini. */
  employee_id?: string | null;
}

export interface NewBranchPayload {
  name: string;
  code: string;
  jenis_bisnis_id: string;
  id_prov: string;
  id_kab_kota: string;
  id_kec: string | null;
  employee_ids: string[];
  keep_point?: boolean;
}

interface FormOptions {
  units: { id: string; name: string }[];
  needs_district: boolean;
  id_prov: string | null;
  id_kab_kota: string | null;
  can_move: boolean;
  employees: { id: string; name: string; emp_number?: string | null; id_cabang?: string | null; cabang_name?: string | null }[];
}

type GeoItem = { code: string; name: string };

/** Izin membuat cabang; sama dengan BRANCH_MENUS di backend. */
export function useCanOpenBranch() {
  const settings = usePerm('/settings/branches').canCreate;
  const property = usePerm('/hotel/configuration/property-info').canCreate;
  return settings || property;
}

/** Daftar wilayah dari `path`; kosong selama belum dimuat atau `path` kosong. */
function useGeo(path: string) {
  const [loaded, setLoaded] = useState<{ path: string; items: GeoItem[] }>({ path: '', items: [] });
  useEffect(() => {
    if (!path) return;
    let active = true;
    apiRequest(path)
      .then((items) => { if (active) setLoaded({ path, items: Array.isArray(items) ? items : [] }); })
      .catch(() => { if (active) setLoaded({ path, items: [] }); });
    return () => { active = false; };
  }, [path]);
  return loaded.path === path ? loaded.items : [];
}

/**
 * Menyetujui pengajuan titik (`approve`: titik absen saja atau cabang baru), atau menjadikan titik yang
 * sudah disetujui sebagai cabang (`convert`). `onSubmit(null)` berarti titik absen saja.
 */
export default function PointBranchDialog({ mode, place, onClose, onSubmit }: {
  mode: 'approve' | 'convert';
  place: BranchPlace;
  onClose: () => void;
  onSubmit: (branch: NewBranchPayload | null) => Promise<void>;
}) {
  const canOpenBranch = useCanOpenBranch();
  const [asBranch, setAsBranch] = useState(mode === 'convert');
  const [options, setOptions] = useState<FormOptions | null>(null);
  const [form, setForm] = useState({
    name: (place.nama_lokasi || '').slice(0, 100), code: '', jenis_bisnis_id: '', id_prov: '', id_kab_kota: '', id_kec: '',
  });
  const [moved, setMoved] = useState<string[]>([]);
  const [keepPoint, setKeepPoint] = useState(false);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const originId = place.id_cabang || '';
  const originName = place.cabang_name || 'cabang asal';
  useEffect(() => {
    if (!asBranch) return;
    let active = true;
    apiRequest(`/hrm/attendance-points/branch-form?id_cabang=${encodeURIComponent(originId)}`)
      .then((data: FormOptions) => {
        if (!active) return;
        setOptions(data);
        setForm((f) => ({ ...f, id_prov: f.id_prov || data.id_prov || '', id_kab_kota: f.id_kab_kota || data.id_kab_kota || '' }));
      })
      .catch((err) => { if (active) setError(apiErrorMessage(err, 'Pilihan cabang gagal dimuat.')); });
    return () => { active = false; };
  }, [asBranch, originId]);

  const provinces = useGeo(asBranch ? '/hrm/geo/provinsi' : '');
  const cities = useGeo(form.id_prov ? `/hrm/geo/kabupaten-kota?province_code=${form.id_prov}` : '');
  const districts = useGeo(options?.needs_district && form.id_kab_kota ? `/hrm/geo/kecamatan?kab_kota_code=${form.id_kab_kota}` : '');

  // Pengaju dan karyawan cabang asal paling mungkin dipindah, jadi tampil lebih dulu.
  const rank = (e: FormOptions['employees'][number]) => (e.id === place.employee_id ? 0 : e.id_cabang === originId ? 1 : 2);
  const people = (options?.employees || [])
    .filter((e) => `${e.name} ${e.emp_number || ''}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => rank(a) - rank(b));
  const nobodyCanAttend = mode === 'approve' && moved.length === 0 && !keepPoint;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit(asBranch ? {
        ...form, name: form.name.trim(), code: form.code.trim(), id_kec: form.id_kec || null, employee_ids: moved,
        ...(mode === 'approve' ? { keep_point: keepPoint } : {}),
      } : null);
    } catch (err) {
      setError(apiErrorMessage(err, 'Gagal menyimpan.'));
      setSaving(false);
    }
  };

  const geoSelect = (label: string, value: string, items: GeoItem[], pick: (code: string) => void) => (
    <label className="erp-field">
      <span className="erp-label">{label} *</span>
      <select className="erp-select" required value={value} onChange={(e) => pick(e.target.value)}>
        <option value="">Pilih {label.toLowerCase()}</option>
        {items.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
      </select>
    </label>
  );

  const choice = (value: boolean, title: string, hint: string, disabled = false) => (
    <label style={{
      display: 'flex', gap: 10, alignItems: 'flex-start', padding: 12, borderRadius: 8, cursor: disabled ? 'not-allowed' : 'pointer',
      border: `1px solid ${asBranch === value ? 'var(--brand)' : 'var(--border)'}`, opacity: disabled ? 0.6 : 1,
    }}>
      <input type="radio" name="jenis-titik" checked={asBranch === value} disabled={disabled} onChange={() => { setAsBranch(value); setError(''); }} style={{ marginTop: 2 }} />
      <span>
        <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>{title}</span>
        <span className="erp-hint">{hint}</span>
      </span>
    </label>
  );

  const title = mode === 'approve' ? 'Setujui titik absensi' : 'Jadikan cabang';
  return createPortal(
    <div className="erp-modal-overlay">
      <form className="erp-modal" role="dialog" aria-modal="true" aria-labelledby="point-branch-title" onSubmit={submit}>
        <div className="erp-modal-header">
          <span id="point-branch-title" className="erp-modal-title">{title}</span>
          <button type="button" className="erp-modal-close" aria-label="Tutup" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>{place.nama_lokasi || 'Tanpa nama'}</div>
            {place.alamat && <div className="erp-hint">{place.alamat}</div>}
          </div>

          {mode === 'approve' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} role="radiogroup" aria-label="Jenis titik">
              {choice(false, 'Titik absen saja', `Misalnya titik kumpul. Berlaku bagi karyawan ${originName}.`)}
              {choice(true, 'Cabang baru', canOpenBranch
                ? 'Masuk ke Daftar Unit Bisnis seperti cabang lain.'
                : 'Butuh izin menambah Unit Bisnis. Hubungi administrator.', !canOpenBranch)}
            </div>
          )}

          {asBranch && !options && !error && <div className="erp-hint" role="status">Memuat pilihan cabang...</div>}
          {asBranch && options && <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px', gap: 12 }}>
              <label className="erp-field">
                <span className="erp-label">Nama cabang *</span>
                <input className="erp-input" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="erp-field">
                <span className="erp-label">Kode cabang *</span>
                <input className="erp-input" required maxLength={20} placeholder="Contoh: CAF-BPN" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
              </label>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label className="erp-field">
                <span className="erp-label">Jenis bisnis *</span>
                <select className="erp-select" required value={form.jenis_bisnis_id} onChange={(e) => setForm({ ...form, jenis_bisnis_id: e.target.value })}>
                  <option value="">Pilih jenis bisnis</option>
                  {options.units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                </select>
              </label>
              {geoSelect('Provinsi', form.id_prov, provinces, (code) => setForm({ ...form, id_prov: code, id_kab_kota: '', id_kec: '' }))}
              {geoSelect('Kabupaten/kota', form.id_kab_kota, cities, (code) => setForm({ ...form, id_kab_kota: code, id_kec: '' }))}
              {options.needs_district && geoSelect('Kecamatan', form.id_kec, districts, (code) => setForm({ ...form, id_kec: code }))}
            </div>

            {options.can_move ? (
              <div className="erp-field">
                <span className="erp-label">Karyawan yang dipindah ke cabang ini{moved.length > 0 && ` (${moved.length})`}</span>
                <input className="erp-input" type="search" aria-label="Cari karyawan" placeholder="Cari nama atau NIK" value={search} onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />
                <div style={{ border: '1px solid var(--border)', borderRadius: 8, maxHeight: 170, overflowY: 'auto' }}>
                  {people.map((person) => (
                    <label key={person.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 12px', fontSize: 12.5, cursor: 'pointer', color: 'var(--text-main)' }}>
                      <input type="checkbox" checked={moved.includes(person.id)}
                        onChange={(e) => setMoved(e.target.checked ? [...moved, person.id] : moved.filter((id) => id !== person.id))} />
                      <span style={{ flex: 1, minWidth: 0 }}>{person.name}{person.id === place.employee_id && ' (pengaju)'}</span>
                      <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>{person.cabang_name || 'Belum ada cabang'}</span>
                    </label>
                  ))}
                  {people.length === 0 && <div className="erp-hint" style={{ padding: '8px 12px' }}>Tidak ada karyawan yang cocok.</div>}
                </div>
                <span className="erp-hint">Yang dipindah absen di cabang baru ini, bukan lagi di lokasi lamanya.</span>
              </div>
            ) : (
              <span className="erp-hint">Memindahkan karyawan butuh izin ubah data karyawan. Cabangnya tetap bisa dibuat, karyawannya dipindah nanti lewat Mutasi.</span>
            )}

            {mode === 'approve' ? (
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: 'var(--text-main)', cursor: 'pointer' }}>
                <input type="checkbox" checked={keepPoint} onChange={(e) => setKeepPoint(e.target.checked)} />
                Karyawan {originName} juga boleh absen di sini
              </label>
            ) : (
              <span className="erp-hint">Titik lamanya tetap ada, jadi karyawan {originName} masih bisa absen di sini. Hapus titiknya di Titik Absensi bila sudah tidak diperlukan.</span>
            )}
            {nobodyCanAttend && <span className="erp-hint" role="status">Belum ada karyawan yang bisa absen di cabang ini.</span>}
          </>}
        </div>
        {error && <div role="alert" style={{ padding: '10px 20px', fontSize: 12.5, color: 'var(--danger)', borderTop: '1px solid var(--border)' }}>{error}</div>}
        <div className="erp-modal-footer">
          <button type="button" className="erp-btn" onClick={onClose}>Batal</button>
          <button type="submit" className="erp-btn erp-btn-primary" disabled={saving || (asBranch && !options)}>
            {saving && <Loader2 size={13} className="erp-spin" />}
            {mode === 'convert' ? 'Jadikan cabang' : asBranch ? 'Setujui sebagai cabang' : 'Setujui'}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
