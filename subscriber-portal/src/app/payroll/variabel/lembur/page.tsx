'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Clock, X, Save } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const STATUS_LIST = ['Pending', 'Approved', 'Paid'];

const statusBadge: Record<string, string> = {
  Pending: 'erp-badge erp-badge-warning',
  Approved: 'erp-badge erp-badge-info',
  Paid: 'erp-badge erp-badge-success',
};

function calcOvertime(jamMulai: string, jamSelesai: string, tanggal: string, tarif: number) {
  if (!jamMulai || !jamSelesai || !tarif) return { jamLembur: 0, total: 0, multiplier: 1.5 };
  const [h1, m1] = jamMulai.split(':').map(Number);
  const [h2, m2] = jamSelesai.split(':').map(Number);
  let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
  if (diff < 0) diff += 24 * 60;
  const jam = Math.round((diff / 60) * 100) / 100;

  let multiplier = 1.5;
  if (tanggal) {
    const day = new Date(tanggal).getDay();
    if (day === 0) multiplier = 3;
    else if (day === 6) multiplier = 2;
  }

  const total = Math.round(jam * tarif * multiplier);
  return { jamLembur: jam, total, multiplier };
}

export default function LemburPage() {
  const perm = usePerm('payroll-overtime');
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
    tanggal: '',
    jam_mulai: '',
    jam_selesai: '',
    jam_lembur: '',
    tarif: '',
    total: '',
    status: 'Pending',
  });

  const endpoint = '/payroll/overtime';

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
    if (form.jam_mulai && form.jam_selesai && form.tarif) {
      const { jamLembur, total } = calcOvertime(form.jam_mulai, form.jam_selesai, form.tanggal, Number(form.tarif));
      setForm((prev) => ({ ...prev, jam_lembur: jamLembur.toString(), total: total.toString() }));
    }
  }, [form.jam_mulai, form.jam_selesai, form.tarif, form.tanggal]);

  const openAdd = () => {
    setEditId(null);
    setForm({ karyawan_id: '', tanggal: '', jam_mulai: '', jam_selesai: '', jam_lembur: '', tarif: '', total: '', status: 'Pending' });
    setShowModal(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      karyawan_id: item.karyawan_id?.toString() || '',
      tanggal: item.tanggal || '',
      jam_mulai: item.jam_mulai || '',
      jam_selesai: item.jam_selesai || '',
      jam_lembur: item.jam_lembur?.toString() || '',
      tarif: item.tarif?.toString() || '',
      total: item.total?.toString() || '',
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
        jam_lembur: Number(form.jam_lembur),
        tarif: Number(form.tarif),
        total: Number(form.total),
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
          <Clock size={20} />
          <h1>Lembur (Overtime)</h1>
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
                  <th>Tanggal</th>
                  <th>Jam</th>
                  <th>Tarif</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} className="erp-empty">Tidak ada data</td></tr>
                ) : (
                  filtered.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{getKaryawanName(item.karyawan_id)}</td>
                      <td>{item.tanggal}</td>
                      <td>{item.jam_mulai} - {item.jam_selesai} ({item.jam_lembur}j)</td>
                      <td>Rp {new Intl.NumberFormat('id-ID').format(item.tarif)}</td>
                      <td>Rp {new Intl.NumberFormat('id-ID').format(item.total)}</td>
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
              <h3>{editId ? 'Edit Lembur' : 'Tambah Lembur'}</h3>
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
                  <label>Tanggal <span className="erp-required">*</span></label>
                  <input
                    type="date"
                    className="erp-input"
                    value={form.tanggal}
                    onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Jam Mulai <span className="erp-required">*</span></label>
                  <input
                    type="time"
                    className="erp-input"
                    value={form.jam_mulai}
                    onChange={(e) => setForm({ ...form, jam_mulai: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Jam Selesai <span className="erp-required">*</span></label>
                  <input
                    type="time"
                    className="erp-input"
                    value={form.jam_selesai}
                    onChange={(e) => setForm({ ...form, jam_selesai: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Jam Lembur</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.jam_lembur}
                    readOnly
                    style={{ background: 'var(--bg-muted, #f3f4f6)' }}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Tarif / Jam <span className="erp-required">*</span></label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.tarif}
                    onChange={(e) => setForm({ ...form, tarif: e.target.value })}
                  />
                </div>
                <div className="erp-form-group">
                  <label>Total</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.total}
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
