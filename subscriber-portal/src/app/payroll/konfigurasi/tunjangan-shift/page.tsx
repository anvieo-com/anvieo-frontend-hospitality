'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, RefreshCw, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function TunjanganShiftPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ shift_code: '', shift_name: '', allowance_amount: '', allowance_percent: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [shifts, setShifts] = useState<{ code: string; name: string }[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canCreate, canUpdate, canDelete } = usePerm('/payroll/konfigurasi/tunjangan-shift');

  const endpoint = '/payroll/shift-differential';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [data, codes] = await Promise.all([apiRequest(endpoint), apiRequest(`${endpoint}/shift-codes`)]);
      setItems(data || []);
      setShifts(codes || []);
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
    setForm({ shift_code: '', shift_name: '', allowance_amount: '', allowance_percent: '', is_active: true });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      shift_code: item.shift_code || '',
      shift_name: item.shift_name || '',
      allowance_amount: item.allowance_amount != null ? item.allowance_amount.toString() : '',
      allowance_percent: item.allowance_percent != null ? String(+(item.allowance_percent * 100).toFixed(2)) : '',
      is_active: item.is_active ?? true,
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.shift_code.trim()) { setToast({ message: 'Kode shift wajib diisi!', type: 'error' }); return; }
    if (!form.shift_name.trim()) { setToast({ message: 'Nama shift wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload: any = {
        shift_code: form.shift_code,
        shift_name: form.shift_name,
        allowance_amount: form.allowance_amount ? parseFloat(form.allowance_amount) : null,
        allowance_percent: form.allowance_percent ? parseFloat(form.allowance_percent) / 100 : null,
        is_active: form.is_active,
      };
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
    if (!confirm('Yakin ingin menghapus data ini?')) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menghapus data', type: 'error' });
    }
  };

  const isKnown = (code: string) => shifts.some(s => s.code.toUpperCase() === (code || '').toUpperCase());

  const filtered = items.filter((item: any) =>
    !search ||
    (item.shift_code || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.shift_name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><RefreshCw size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Tunjangan Shift</div>
          <div className="erp-topbar-sub">Kelola data tunjangan shift karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari shift..."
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
            <div className="erp-empty"><RefreshCw size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Tunjangan Shift</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Kode Shift</th>
                  <th>Nama Shift</th>
                  <th style={{ textAlign: 'right' }}>Tunjangan</th>
                  <th style={{ textAlign: 'right' }}>Persen</th>
                  <th>Status</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>
                      {item.shift_code || '—'}
                      {!isKnown(item.shift_code) && <div style={{ fontSize: 11, fontWeight: 500, color: '#b45309' }}>Tidak dihitung: kode ini tidak ada di shift HRM</div>}
                    </td>
                    <td>{item.shift_name || '—'}</td>
                    <td style={{ textAlign: 'right' }}>{item.allowance_amount != null ? `Rp ${new Intl.NumberFormat('id-ID').format(item.allowance_amount)}` : '—'}</td>
                    <td style={{ textAlign: 'right' }}>{item.allowance_percent != null ? `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(item.allowance_percent * 100)}%` : '—'}</td>
                    <td>
                      <span style={{
                        display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                        background: item.is_active ? '#dcfce7' : '#fecaca', color: item.is_active ? '#166534' : '#991b1b',
                      }}>{item.is_active ? 'Aktif' : 'Nonaktif'}</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        {canUpdate && <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>}
                        {canDelete && <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} shift terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Tunjangan Shift</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Kode Shift <span style={{ color: '#ef4444' }}>*</span></label>
                <select className="erp-select" value={form.shift_code} onChange={e => {
                  const shift = shifts.find(s => s.code === e.target.value);
                  setForm({ ...form, shift_code: e.target.value, shift_name: shift?.name || form.shift_name });
                }}>
                  <option value="">Pilih shift HRM...</option>
                  {form.shift_code && !shifts.some(s => s.code === form.shift_code) && <option value={form.shift_code}>{form.shift_code} (tidak ada di HRM)</option>}
                  {shifts.map(s => <option key={s.code} value={s.code}>{s.code} — {s.name}</option>)}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Nama Shift <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={form.shift_name} onChange={e => setForm({ ...form, shift_name: e.target.value })} placeholder="Contoh: Shift Pagi" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Tunjangan (Rp) per hari masuk</label>
                <input className="erp-input" type="number" value={form.allowance_amount} onChange={e => setForm({ ...form, allowance_amount: e.target.value })} placeholder="Contoh: 50000" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Tunjangan (% upah sehari) per hari masuk</label>
                <input className="erp-input" type="number" step="0.01" value={form.allowance_percent} onChange={e => setForm({ ...form, allowance_percent: e.target.value })} placeholder="Contoh: 10 untuk 10%" />
              </div>
              <div className="erp-field" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} id="is_active" />
                <label className="erp-label" htmlFor="is_active" style={{ margin: 0 }}>Aktif</label>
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
