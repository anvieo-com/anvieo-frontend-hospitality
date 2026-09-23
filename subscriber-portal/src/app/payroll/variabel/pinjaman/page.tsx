'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, CreditCard, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function PinjamanKaryawanPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    employee_id: '',
    nominal: 0,
    monthly_installment: 0,
    start_date: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canCreate, canUpdate, canDelete } = usePerm('/payroll/variabel/pinjaman');

  const endpoint = '/payroll/employee-loan';

  const formatCurrency = (val: number) => new Intl.NumberFormat('id-ID').format(val || 0);

  const statusColorMap: Record<string, { bg: string; text: string }> = {
    active: { bg: '#dbeafe', text: '#1e40af' },
    paid_off: { bg: '#dcfce7', text: '#166534' },
    defaulted: { bg: '#fef2f2', text: '#991b1b' },
  };

  const statusLabelMap: Record<string, string> = {
    active: 'Active',
    paid_off: 'Paid Off',
    defaulted: 'Defaulted',
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`${endpoint}?type=LOAN`).catch(() => []);
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openAdd = () => {
    setEditId(null);
    setForm({ employee_id: '', nominal: 0, monthly_installment: 0, start_date: '', notes: '' });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      employee_id: item.employee_id || '',
      nominal: item.nominal || 0,
      monthly_installment: item.monthly_installment || 0,
      start_date: item.start_date || '',
      notes: item.notes || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.employee_id.trim()) { setToast({ message: 'Karyawan wajib diisi!', type: 'error' }); return; }
    if (!form.nominal || form.nominal <= 0) { setToast({ message: 'Nominal wajib diisi!', type: 'error' }); return; }
    if (!form.monthly_installment || form.monthly_installment <= 0) { setToast({ message: 'Cicilan per bulan wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload = { ...form, type: 'LOAN' };
      if (editId) {
        await apiRequest(`${endpoint}/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(payload) });
      }
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan data', type: 'error' });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Yakin ingin menghapus data pinjaman ini?')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menghapus data', type: 'error' });
    }
  };

  const filtered = items.filter((item: any) =>
    !search ||
    (item.employee_name || item.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.employee_id || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><CreditCard size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Pinjaman Karyawan</div>
          <div className="erp-topbar-sub">Kelola data pinjaman dan cicilan karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..."
              style={{ paddingLeft: 32, width: 220 }} />
          </div>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><CreditCard size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Pinjaman</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data pinjaman baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama</th>
                  <th style={{ textAlign: 'right' }}>Nominal</th>
                  <th style={{ textAlign: 'right' }}>Cicilan/bln</th>
                  <th style={{ textAlign: 'right' }}>Terbayar</th>
                  <th style={{ textAlign: 'right' }}>Sisa</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const sc = statusColorMap[item.status] || statusColorMap.active;
                  const paid = item.paid_amount || (item.nominal - (item.remaining || item.nominal));
                  const remaining = item.remaining ?? item.nominal - paid;
                  return (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>{item.employee_name || item.name || '—'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>{formatCurrency(item.nominal)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatCurrency(item.monthly_installment)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatCurrency(paid)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: remaining > 0 ? '#dc2626' : '#16a34a' }}>{formatCurrency(remaining)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{
                          display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                          background: sc.bg, color: sc.text,
                        }}>{statusLabelMap[item.status] || item.status || 'Active'}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                          {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                          {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} pinjaman terdaftar</span>
        <span style={{ fontSize: 13, fontWeight: 700 }}>Total Sisa: Rp {formatCurrency(filtered.reduce((s: number, i: any) => s + (i.remaining ?? i.nominal - (i.paid_amount || 0)), 0))}</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Pinjaman</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Karyawan <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })} placeholder="ID atau nama karyawan" />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">Nominal <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" type="number" value={form.nominal} onChange={e => setForm({ ...form, nominal: parseFloat(e.target.value) || 0 })} placeholder="0" />
                </div>
                <div className="erp-field" style={{ flex: 1 }}>
                  <label className="erp-label">Cicilan/bulan <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" type="number" value={form.monthly_installment} onChange={e => setForm({ ...form, monthly_installment: parseFloat(e.target.value) || 0 })} placeholder="0" />
                </div>
              </div>
              <div className="erp-field">
                <label className="erp-label">Tanggal Mulai</label>
                <input className="erp-input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Keterangan</label>
                <textarea className="erp-input" rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan pinjaman..." style={{ resize: 'vertical' }} />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowDrawer(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px',
          background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
          borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b',
        }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
