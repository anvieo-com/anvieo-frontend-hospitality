'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, TrendingUp, X, Save } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const STATUS_LIST = ['Pending', 'Approved', 'Processed'];

const statusBadge: Record<string, string> = {
  Pending: 'erp-badge erp-badge-warning',
  Approved: 'erp-badge erp-badge-info',
  Processed: 'erp-badge erp-badge-success',
};

function calcRapel(gajiLama: number, gajiBaru: number, efektifDate: string) {
  if (!gajiLama || !gajiBaru || !efektifDate) return { selisihBulan: 0, totalRapel: 0 };
  const now = new Date();
  const efektif = new Date(efektifDate);
  if (efektif >= now) return { selisihBulan: 0, totalRapel: 0 };
  let months = (now.getFullYear() - efektif.getFullYear()) * 12 + (now.getMonth() - efektif.getMonth());
  if (months < 0) months = 0;
  const selisih = gajiBaru - gajiLama;
  const totalRapel = selisih * months;
  return { selisihBulan: months, totalRapel };
}

export default function RapelPage() {
  const perm = usePerm('payroll-rapel');
  const [items, setItems] = useState<any[]>([]);
  const [karyawanList, setKaryawanList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState({
    karyawan_id: '',
    gaji_lama: '',
    gaji_baru: '',
    efektif_date: '',
    selisih_bulan: '',
    total_rapel: '',
    status: 'Pending',
  });

  const endpoint = '/payroll/rapel';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint).catch(() => []);
      setItems(data || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchKaryawan = useCallback(async () => {
    try {
      const data = await apiRequest('/hr/karyawan').catch(() => []);
      setKaryawanList(data || []);
    } catch {}
  }, []);

  useEffect(() => { fetchData(); fetchKaryawan(); }, [fetchData, fetchKaryawan]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  useEffect(() => {
    if (form.gaji_lama && form.gaji_baru && form.efektif_date) {
      const { selisihBulan, totalRapel } = calcRapel(Number(form.gaji_lama), Number(form.gaji_baru), form.efektif_date);
      setForm((prev) => ({ ...prev, selisih_bulan: selisihBulan.toString(), total_rapel: totalRapel.toString() }));
    }
  }, [form.gaji_lama, form.gaji_baru, form.efektif_date]);

  const openAdd = () => {
    setEditId(null);
    setForm({ karyawan_id: '', gaji_lama: '', gaji_baru: '', efektif_date: '', selisih_bulan: '', total_rapel: '', status: 'Pending' });
    setShowModal(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      karyawan_id: item.karyawan_id?.toString() || '',
      gaji_lama: item.gaji_lama?.toString() || '',
      gaji_baru: item.gaji_baru?.toString() || '',
      efektif_date: item.efektif_date || '',
      selisih_bulan: item.selisih_bulan?.toString() || '',
      total_rapel: item.total_rapel?.toString() || '',
      status: item.status || 'Pending',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        karyawan_id: Number(form.karyawan_id),
        gaji_lama: Number(form.gaji_lama),
        gaji_baru: Number(form.gaji_baru),
        selisih_bulan: Number(form.selisih_bulan),
        total_rapel: Number(form.total_rapel),
      };
      if (editId) {
        await apiRequest(`${endpoint}/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(payload) });
      }
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan data', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Yakin ingin menghapus data ini?')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menghapus data', type: 'error' });
    }
  };

  const getKaryawanName = (id: number) => {
    const k = karyawanList.find((k: any) => k.id === id);
    return k?.nama || k?.name || `ID: ${id}`;
  };

  const filtered = items.filter((item: any) => {
    const name = getKaryawanName(item.karyawan_id).toLowerCase();
    const matchSearch = name.includes(search.toLowerCase());
    const matchStatus = filterStatus ? item.status === filterStatus : true;
    return matchSearch && matchStatus;
  });

  return (
    <div className="erp-page">
      {toast && (
        <div className={`erp-toast erp-toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="erp-topbar">
        <div className="erp-topbar-left">
          <TrendingUp size={20} />
          <h1>Rapel Gaji</h1>
        </div>
        <div className="erp-topbar-right">
          <div className="erp-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-input"
            style={{ width: 140 }}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Semua Status</option>
            {STATUS_LIST.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          {perm.canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openAdd}>
              <Plus size={16} /> Tambah
            </button>
          )}
        </div>
      </div>

      <div className="erp-card">
        {loading ? (
          <div className="erp-loading"><Loader2 size={24} className="erp-spin" /></div>
        ) : (
          <div className="erp-table-wrapper">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama</th>
                  <th>Gaji Lama</th>
                  <th>Gaji Baru</th>
                  <th>Efektif</th>
                  <th>Selisih Bulan</th>
                  <th>Total Rapel</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={9} className="erp-empty">Tidak ada data</td></tr>
                ) : (
                  filtered.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{getKaryawanName(item.karyawan_id)}</td>
                      <td>Rp {new Intl.NumberFormat('id-ID').format(item.gaji_lama)}</td>
                      <td>Rp {new Intl.NumberFormat('id-ID').format(item.gaji_baru)}</td>
                      <td>{item.efektif_date}</td>
                      <td>{item.selisih_bulan} bulan</td>
                      <td>Rp {new Intl.NumberFormat('id-ID').format(item.total_rapel)}</td>
                      <td><span className={statusBadge[item.status] || 'erp-badge'}>{item.status}</span></td>
                      <td>
                        <div className="erp-actions">
                          {perm.canUpdate && (
                            <button className="erp-btn erp-btn-sm erp-btn-ghost" onClick={() => openEdit(item)} title="Edit">
                              <Edit2 size={14} />
                            </button>
                          )}
                          {perm.canDelete && (
                            <button className="erp-btn erp-btn-sm erp-btn-danger" onClick={() => handleDelete(item.id)} title="Hapus">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <>
          <div className="erp-overlay" onClick={() => setShowModal(false)} />
          <div className="erp-modal">
            <div className="erp-modal-header">
              <h3>{editId ? 'Edit Rapel Gaji' : 'Tambah Rapel Gaji'}</h3>
              <button className="erp-btn erp-btn-ghost erp-btn-sm" onClick={() => setShowModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-grid">
                <div className="erp-form-group">
                  <label>Karyawan <span className="erp-required">*</span></label>
                  <select
                    className="erp-input"
                    value={form.karyawan_id}
                    onChange={(e) => setForm({ ...form, karyawan_id: e.target.value })}
                  >
                    <option value="">Pilih Karyawan</option>
                    {karyawanList.map((k: any) => (
                      <option key={k.id} value={k.id}>{k.nama || k.name}</option>
                    ))}
                  </select>
                </div>
                <div className="erp-form-group">
                  <label>Gaji Lama <span className="erp-required">*</span></label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.gaji_lama}
                    onChange={(e) => setForm({ ...form, gaji_lama: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Gaji Baru <span className="erp-required">*</span></label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.gaji_baru}
                    onChange={(e) => setForm({ ...form, gaji_baru: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Tanggal Efektif <span className="erp-required">*</span></label>
                  <input
                    type="date"
                    className="erp-input"
                    value={form.efektif_date}
                    onChange={(e) => setForm({ ...form, efektif_date: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Selisih Bulan</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.selisih_bulan}
                    readOnly
                    style={{ background: 'var(--bg-muted, #f3f4f6)' }}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Total Rapel</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.total_rapel}
                    readOnly
                    style={{ background: 'var(--bg-muted, #f3f4f6)' }}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Status</label>
                  <select
                    className="erp-input"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    {STATUS_LIST.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn erp-btn-secondary" onClick={() => setShowModal(false)}>
                <X size={16} /> Batal
              </button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 size={16} className="erp-spin" /> : <Save size={16} />}
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
