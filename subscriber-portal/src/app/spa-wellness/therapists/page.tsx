'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DoorOpen, Edit, Plus, Save, Upload, UserCheck, Users } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SearchFilterBar,
  SectionCard,
  SimpleModal,
  StatusBadge,
  TherapistAvatar,
  btnPrimaryCls,
  btnSecondaryCls,
  btnSmSecondaryCls,
  fileToAvatarDataUrl,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { HrmEmployeeOption, SpaCategory, SpaRoom, SpaTherapist, SpaTherapistLevel, extractErrorMessage } from '../components/spaTypes';

interface CommissionRateRow {
  id: string;
  level_id: string;
  category_id: string;
  rate_percent: number;
}

export default function SpaTherapistsPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [therapists, setTherapists] = useState<SpaTherapist[]>([]);
  const [hrmEmployees, setHrmEmployees] = useState<HrmEmployeeOption[]>([]);
  const [levels, setLevels] = useState<SpaTherapistLevel[]>([]);
  const [categories, setCategories] = useState<SpaCategory[]>([]);
  const [rates, setRates] = useState<CommissionRateRow[]>([]);
  const [rooms, setRooms] = useState<SpaRoom[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<'therapist' | 'edit_therapist' | 'level' | 'rate' | 'room' | null>(null);
  const [editId, setEditId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [tForm, setTForm] = useState({
    hrm_employee_id: '',
    employee_code: '',
    full_name: '',
    phone: '',
    email: '',
    avatar_url: '',
    employment_status: 'karyawan',
    level_id: '',
    base_salary: '0',
    sync_to_hrm: true,
    status: 'ACTIVE',
  });
  const [lvlForm, setLvlForm] = useState({ code: '', name: '', rank_order: 1 });
  const [rateForm, setRateForm] = useState({ level_id: '', category_id: '', rate_percent: '25', effective_from: new Date().toISOString().slice(0, 10) });
  const [roomForm, setRoomForm] = useState({ code: '', name: '', room_type: 'single', bed_count: 1 });

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [t, hrm, lv, cat, cr, rm] = await Promise.all([
        api.get<SpaTherapist[]>(`/spa-wellness/therapists?outlet_id=${selectedOutletId}`),
        api.get<HrmEmployeeOption[]>(`/spa-wellness/hrm-employees`).catch(() => []),
        api.get<SpaTherapistLevel[]>(`/spa-wellness/therapist-levels`),
        api.get<SpaCategory[]>(`/spa-wellness/categories`),
        api.get<CommissionRateRow[]>(`/spa-wellness/commission-rates?outlet_id=${selectedOutletId}`),
        api.get<SpaRoom[]>(`/spa-wellness/rooms?outlet_id=${selectedOutletId}`),
      ]);
      setTherapists(t || []);
      setHrmEmployees(hrm || []);
      setLevels(lv || []);
      setCategories(cat || []);
      setRates(cr || []);
      setRooms(rm || []);
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [selectedOutletId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredTherapists = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return therapists;
    return therapists.filter((t) => t.full_name.toLowerCase().includes(q) || t.employee_code.toLowerCase().includes(q));
  }, [therapists, search]);

  const postAndReload = async (url: string, payload: unknown, msg: string, method: 'post' | 'put' = 'post') => {
    setError(null);
    try {
      if (method === 'put') {
        await api.put(url, payload);
      } else {
        await api.post(url, payload);
      }
      setModal(null);
      setSuccess(msg);
      await loadData();
    } catch (e) {
      setError(extractErrorMessage(e));
    }
  };

  const handleLinkHrmEmployee = (empId: string) => {
    const found = hrmEmployees.find((e) => e.id === empId);
    if (!found) {
      setTForm((prev) => ({ ...prev, hrm_employee_id: '' }));
      return;
    }
    setTForm((prev) => ({
      ...prev,
      hrm_employee_id: found.id,
      employee_code: prev.employee_code || found.emp_number,
      full_name: found.name,
      phone: found.mobile || prev.phone,
      email: found.email || prev.email,
      avatar_url: found.foto || prev.avatar_url,
    }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const dataUrl = await fileToAvatarDataUrl(f, 192);
      setTForm((prev) => ({ ...prev, avatar_url: dataUrl }));
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const openCreateTherapist = () => {
    setEditId('');
    setTForm({
      hrm_employee_id: '',
      employee_code: '',
      full_name: '',
      phone: '',
      email: '',
      avatar_url: '',
      employment_status: 'karyawan',
      level_id: levels[0]?.id || '',
      base_salary: '0',
      sync_to_hrm: true,
      status: 'ACTIVE',
    });
    setModal('therapist');
  };

  const openEditTherapist = (t: SpaTherapist) => {
    setEditId(t.id);
    setTForm({
      hrm_employee_id: t.hrm_employee_id || '',
      employee_code: t.employee_code,
      full_name: t.full_name,
      phone: t.phone || '',
      email: '',
      avatar_url: t.avatar_url || '',
      employment_status: t.employment_status,
      level_id: t.level_id,
      base_salary: '0',
      sync_to_hrm: true,
      status: t.status,
    });
    setModal('edit_therapist');
  };

  return (
    <SpaShell
      title="Terapis, Avatar & Sinkronisasi HR"
      subtitle="Avatar foto terapis · Tersimpan otomatis di HR Karyawan bersama Kasir, Resto & Sales"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setModal('level')} className={btnSecondaryCls}><Plus size={14} /> Tambah Level</button>
          <button type="button" onClick={() => setModal('rate')} className={btnSecondaryCls}><Plus size={14} /> Tambah Tarif</button>
          <button type="button" onClick={() => setModal('room')} className={btnSecondaryCls}><DoorOpen size={14} /> Tambah Room</button>
          <button type="button" onClick={openCreateTherapist} className={btnPrimaryCls}><Plus size={14} /> Tambah Terapis Baru</button>
        </div>
      }
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SearchFilterBar search={search} onSearchChange={setSearch} placeholder="Cari kode atau nama terapis..." />

      <SectionCard
        title={`Daftar Terapis Outlet (${filteredTherapists.length})`}
        subtitle="Setiap terapis memiliki avatar foto dan tersinkron ke tabel Karyawan HR (hrm_employees)"
        icon={<UserCheck size={14} />}
        flushTable
        footer={<span style={{ fontSize: 11 }}>Total: {filteredTherapists.length} terapis</span>}
      >
        {filteredTherapists.length === 0 ? (
          <EmptyState message="Belum ada terapis terdaftar." />
        ) : (
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ minWidth: 250 }}>Terapis, Foto & Kode</th>
                <th style={{ width: 140 }}>Status Hubungan (K3)</th>
                <th style={{ width: 130 }}>Level</th>
                <th style={{ width: 130, textAlign: 'center' }}>Sinkron HR</th>
                <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                <th style={{ width: 110, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredTherapists.map((t) => {
                const lv = levels.find((l) => l.id === t.level_id);
                return (
                  <tr key={t.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <TherapistAvatar name={t.full_name} avatarUrl={t.avatar_url} size={36} />
                        <div>
                          <div style={{ fontWeight: 700 }}>{t.full_name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                            <span style={{ fontFamily: 'monospace', color: 'var(--brand)', fontWeight: 600 }}>{t.employee_code}</span>
                            {t.phone ? ` · ${t.phone}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ textTransform: 'uppercase', fontWeight: 600 }}>{t.employment_status}</td>
                    <td>{lv?.name || t.level_id.slice(0, 8)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${t.is_hrm_synced ? 'chip-success' : 'chip-warning'}`}>
                        {t.is_hrm_synced ? 'Synced HR' : 'Belum Link'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}><StatusBadge status={t.status} /></td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" onClick={() => openEditTherapist(t)} className={btnSmSecondaryCls}>
                        <Edit size={12} /> Ubah
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </SectionCard>

      {/* Direktori Terintegrasi HR Lintas Divisi (Spa, Kasir, Resto, Sales, Hotel) */}
      <div style={{ marginTop: 16 }}>
        <SectionCard
          title={`Direktori Karyawan HR Terhubung (${hrmEmployees.length})`}
          subtitle="Data terpadu HR (hrm_employees) lintas divisi: Spa & Wellnes, Kasir Outlet, Restoran & F&B, Sales & Marketing, Front Desk"
          icon={<Users size={14} />}
          flushTable
          footer={<span style={{ fontSize: 11 }}>Total terdaftar di HR: {hrmEmployees.length} karyawan</span>}
        >
          {hrmEmployees.length === 0 ? (
            <EmptyState message="Belum ada karyawan tercatat di HR." />
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ minWidth: 240 }}>Karyawan & Foto</th>
                  <th style={{ width: 170 }}>Unit / Departemen</th>
                  <th style={{ width: 170 }}>Kontak</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {hrmEmployees.map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <TherapistAvatar name={emp.name} avatarUrl={emp.foto} size={30} />
                        <div>
                          <div style={{ fontWeight: 600 }}>{emp.name}</div>
                          <div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--brand)' }}>{emp.emp_number}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="chip chip-info">{emp.work}</span></td>
                    <td style={{ fontSize: 11.5 }}>{emp.mobile || emp.email || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${emp.active ? 'chip-success' : 'chip-danger'}`}>
                        {emp.active ? 'AKTIF' : 'NONAKTIF'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>

      <div className="erp-two-col-grid" style={{ marginTop: 16 }}>
        <SectionCard title="Matriks Tarif Komisi (Level × Kategori)" subtitle="Dibekukan saat START sesi" flushTable>
          {rates.length === 0 ? <EmptyState message="Belum ada tarif komisi." /> : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th>Level & Kategori</th>
                  <th style={{ width: 110, textAlign: 'right' }}>Tarif (%)</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((r) => {
                  const lv = levels.find((l) => l.id === r.level_id);
                  const cat = categories.find((c) => c.id === r.category_id);
                  return (
                    <tr key={r.id}>
                      <td>{lv?.name || r.level_id.slice(0, 8)} × {cat?.name || r.category_id.slice(0, 8)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>{r.rate_percent}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </SectionCard>

        <SectionCard title="Ruangan & Bed Outlet" subtitle="Kapasitas ruang treatment" flushTable>
          {rooms.length === 0 ? <EmptyState message="Belum ada ruangan." /> : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th>Ruangan</th>
                  <th style={{ width: 130 }}>Tipe / Bed</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((rm) => (
                  <tr key={rm.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{rm.name}</div>
                      <div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--brand)' }}>{rm.code}</div>
                    </td>
                    <td>{rm.room_type} ({rm.bed_count} bed)</td>
                    <td style={{ textAlign: 'center' }}><StatusBadge status={rm.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>

      {/* Drawer Tambah / Edit Terapis dengan Upload Avatar Foto & Sync HR */}
      <SimpleModal
        open={modal === 'therapist' || modal === 'edit_therapist'}
        title={modal === 'edit_therapist' ? 'Ubah Data Terapis & Avatar' : 'Tambah Terapis Baru (Sinkron ke HR)'}
        onClose={() => setModal(null)}
        variant="drawer"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (modal === 'edit_therapist' && editId) {
              postAndReload(
                `/spa-wellness/therapists/${editId}`,
                {
                  full_name: tForm.full_name,
                  phone: tForm.phone || null,
                  email: tForm.email || null,
                  avatar_url: tForm.avatar_url || null,
                  employment_status: tForm.employment_status,
                  level_id: tForm.level_id,
                  status: tForm.status,
                  hrm_employee_id: tForm.hrm_employee_id || null,
                  sync_to_hrm: tForm.sync_to_hrm,
                },
                'Data terapis & HR Karyawan berhasil diperbarui.',
                'put'
              );
            } else {
              postAndReload(
                '/spa-wellness/therapists',
                {
                  outlet_id: selectedOutletId,
                  hrm_employee_id: tForm.hrm_employee_id || null,
                  employee_code: tForm.employee_code,
                  full_name: tForm.full_name,
                  phone: tForm.phone || null,
                  email: tForm.email || null,
                  avatar_url: tForm.avatar_url || null,
                  employment_status: tForm.employment_status,
                  level_id: tForm.level_id,
                  base_salary: Number(tForm.base_salary || 0),
                  sync_to_hrm: tForm.sync_to_hrm,
                },
                'Terapis berhasil dibuat & tersimpan di Data Karyawan HR.'
              );
            }
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          {/* Preview & Upload Foto Avatar */}
          <div className="erp-card" style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 14 }}>
            <TherapistAvatar name={tForm.full_name || 'Terapis'} avatarUrl={tForm.avatar_url} size={56} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label className="erp-label" style={{ margin: 0 }}>Foto Avatar Terapis</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <label className={btnSmSecondaryCls} style={{ cursor: 'pointer' }}>
                  <Upload size={12} /> Upload Foto
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
                </label>
                {tForm.avatar_url && (
                  <button type="button" onClick={() => setTForm({ ...tForm, avatar_url: '' })} className={btnSmSecondaryCls}>
                    Reset Avatar
                  </button>
                )}
              </div>
            </div>
          </div>

          {modal === 'therapist' && hrmEmployees.length > 0 && (
            <ErpField
              label="Ambil / Tautkan dari Karyawan HR (Opsional)"
              hint="Bisa memilih karyawan HR yang sudah ada (Spa, Kasir, Resto, Sales, dll) atau isi baru di bawah."
            >
              <select
                value={tForm.hrm_employee_id}
                onChange={(e) => handleLinkHrmEmployee(e.target.value)}
                className={selectCls}
              >
                <option value="">-- Buat Karyawan Baru di HR --</option>
                {hrmEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.emp_number} — {emp.name} ({emp.work})
                  </option>
                ))}
              </select>
            </ErpField>
          )}

          <div className="erp-form-row">
            <ErpField label="Kode NIP / Terapis *">
              <input
                required
                disabled={modal === 'edit_therapist'}
                placeholder="TH-005"
                value={tForm.employee_code}
                onChange={(e) => setTForm({ ...tForm, employee_code: e.target.value })}
                className={inputCls}
              />
            </ErpField>
            <ErpField label="Nama Lengkap *">
              <input
                required
                placeholder="Rina Wijaya"
                value={tForm.full_name}
                onChange={(e) => setTForm({ ...tForm, full_name: e.target.value })}
                className={inputCls}
              />
            </ErpField>
          </div>

          <div className="erp-form-row">
            <ErpField label="No. HP">
              <input placeholder="0812..." value={tForm.phone} onChange={(e) => setTForm({ ...tForm, phone: e.target.value })} className={inputCls} />
            </ErpField>
            <ErpField label="URL Foto (Opsional)">
              <input placeholder="https://... atau hasil upload" value={tForm.avatar_url} onChange={(e) => setTForm({ ...tForm, avatar_url: e.target.value })} className={inputCls} />
            </ErpField>
          </div>

          <div className="erp-form-row">
            <ErpField label="Status Kepegawaian (K3) *">
              <select value={tForm.employment_status} onChange={(e) => setTForm({ ...tForm, employment_status: e.target.value })} className={selectCls}>
                <option value="karyawan">Karyawan (Gaji + Komisi)</option>
                <option value="mitra">Mitra (Komisi Murni)</option>
              </select>
            </ErpField>
            <ErpField label="Level Terapis *">
              <select required value={tForm.level_id} onChange={(e) => setTForm({ ...tForm, level_id: e.target.value })} className={selectCls}>
                <option value="">-- Pilih Level --</option>
                {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </ErpField>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
            <input type="checkbox" checked={tForm.sync_to_hrm} onChange={(e) => setTForm({ ...tForm, sync_to_hrm: e.target.checked })} />
            <span>Simpan &amp; sinkronkan otomatis ke Data Karyawan HR (`hrm_employees`)</span>
          </label>

          <div className="erp-drawer-footer" style={{ margin: '12px -24px -24px', padding: '16px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}>
              <Save size={14} /> {modal === 'edit_therapist' ? 'Perbarui Terapis' : 'Simpan Terapis Baru'}
            </button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'level'} title="Tambah Level Terapis" onClose={() => setModal(null)}>
        <form onSubmit={(e) => { e.preventDefault(); postAndReload('/spa-wellness/therapist-levels', lvlForm, 'Level terapis dibuat.'); }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Kode Level *"><input required placeholder="JUNIOR / SENIOR / MASTER" value={lvlForm.code} onChange={(e) => setLvlForm({ ...lvlForm, code: e.target.value })} className={inputCls} /></ErpField>
          <ErpField label="Nama Level *"><input required placeholder="Senior Therapist" value={lvlForm.name} onChange={(e) => setLvlForm({ ...lvlForm, name: e.target.value })} className={inputCls} /></ErpField>
          <ErpField label="Urutan Rank"><input type="number" min="1" value={lvlForm.rank_order} onChange={(e) => setLvlForm({ ...lvlForm, rank_order: Number(e.target.value) })} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Level Baru</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'rate'} title="Tambah Tarif Komisi Level × Kategori" onClose={() => setModal(null)}>
        <form onSubmit={(e) => { e.preventDefault(); postAndReload('/spa-wellness/commission-rates', { ...rateForm, outlet_id: selectedOutletId, rate_percent: Number(rateForm.rate_percent) }, 'Tarif komisi disimpan.'); }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Level *">
            <select required value={rateForm.level_id} onChange={(e) => setRateForm({ ...rateForm, level_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Level --</option>
              {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </ErpField>
          <ErpField label="Kategori Layanan *">
            <select required value={rateForm.category_id} onChange={(e) => setRateForm({ ...rateForm, category_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Kategori --</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Persen Komisi (%) *"><input type="number" step="0.5" value={rateForm.rate_percent} onChange={(e) => setRateForm({ ...rateForm, rate_percent: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Efektif Mulai *"><input type="date" value={rateForm.effective_from} onChange={(e) => setRateForm({ ...rateForm, effective_from: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Tarif Baru</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={modal === 'room'} title="Tambah Ruangan Treatment" onClose={() => setModal(null)}>
        <form onSubmit={(e) => { e.preventDefault(); postAndReload('/spa-wellness/rooms', { ...roomForm, outlet_id: selectedOutletId }, 'Ruangan dibuat.'); }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-form-row">
            <ErpField label="Kode Room *"><input required placeholder="RM-01" value={roomForm.code} onChange={(e) => setRoomForm({ ...roomForm, code: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Nama Room *"><input required placeholder="Lotus VIP 1" value={roomForm.name} onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-form-row">
            <ErpField label="Tipe Ruangan">
              <select value={roomForm.room_type} onChange={(e) => setRoomForm({ ...roomForm, room_type: e.target.value })} className={selectCls}>
                <option value="single">Single</option><option value="couple">Couple</option><option value="vip">VIP</option><option value="hair_station">Hair Station</option>
              </select>
            </ErpField>
            <ErpField label="Jumlah Bed"><input type="number" min="1" value={roomForm.bed_count} onChange={(e) => setRoomForm({ ...roomForm, bed_count: Number(e.target.value) })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setModal(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Ruangan Baru</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
