'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Gift, X, Save } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const JENIS_LIST = ['kinerja', 'project', 'holiday', 'referral'];
const STATUS_LIST = ['Pending', 'Approved', 'Paid'];

const jenisBadge: Record<string, string> = {
  kinerja: 'erp-badge erp-badge-success',
  project: 'erp-badge erp-badge-info',
  holiday: 'erp-badge erp-badge-warning',
  referral: 'erp-badge erp-badge-purple',
};

const statusBadge: Record<string, string> = {
  Pending: 'erp-badge erp-badge-warning',
  Approved: 'erp-badge erp-badge-info',
  Paid: 'erp-badge erp-badge-success',
};

export default function BonusPage() {
  const perm = usePerm('payroll-bonus');
  const [items, setItems] = useState<any[]>([]);
  const [karyawanList, setKaryawanList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterJenis, setFilterJenis] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState({
    karyawan_id: '',
    jenis_bonus: 'kinerja',
    nominal: '',
    tanggal: '',
    status: 'Pending',
  });

  const endpoint = '/payroll/bonuses';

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

  const openAdd = () => {
    setEditId(null);
    setForm({ karyawan_id: '', jenis_bonus: 'kinerja', nominal: '', tanggal: '', status: 'Pending' });
    setShowModal(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      karyawan_id: item.karyawan_id?.toString() || '',
      jenis_bonus: item.jenis_bonus || 'kinerja',
      nominal: item.nominal?.toString() || '',
      tanggal: item.tanggal || '',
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
        nominal: Number(form.nominal),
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
    const matchSearch = name.includes(search.toLowerCase()) || item.jenis_bonus?.toLowerCase().includes(search.toLowerCase());
    const matchJenis = filterJenis ? item.jenis_bonus === filterJenis : true;
    const matchStatus = filterStatus ? item.status === filterStatus : true;
    return matchSearch && matchJenis && matchStatus;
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
          <Gift size={20} />
          <h1>Bonus</h1>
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
            value={filterJenis}
            onChange={(e) => setFilterJenis(e.target.value)}
          >
            <option value="">Semua Jenis</option>
            {JENIS_LIST.map((j) => (
              <option key={j} value={j}>{j.charAt(0).toUpperCase() + j.slice(1)}</option>
            ))}
          </select>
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
                  <th>Jenis</th>
                  <th>Nominal</th>
                  <th>Tanggal</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="erp-empty">Tidak ada data</td></tr>
                ) : (
                  filtered.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{getKaryawanName(item.karyawan_id)}</td>
                      <td><span className={jenisBadge[item.jenis_bonus] || 'erp-badge'}>{item.jenis_bonus}</span></td>
                      <td>Rp {new Intl.NumberFormat('id-ID').format(item.nominal)}</td>
                      <td>{item.tanggal}</td>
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
              <h3>{editId ? 'Edit Bonus' : 'Tambah Bonus'}</h3>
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
                  <label>Jenis Bonus <span className="erp-required">*</span></label>
                  <select
                    className="erp-input"
                    value={form.jenis_bonus}
                    onChange={(e) => setForm({ ...form, jenis_bonus: e.target.value })}
                  >
                    {JENIS_LIST.map((j) => (
                      <option key={j} value={j}>{j.charAt(0).toUpperCase() + j.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div className="erp-form-group">
                  <label>Nominal <span className="erp-required">*</span></label>
                  <input
                    type="number"
                    className="erp-input"
                    value={form.nominal}
                    onChange={(e) => setForm({ ...form, nominal: e.target.value })}
                  />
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
