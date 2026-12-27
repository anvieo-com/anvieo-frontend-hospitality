'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, TimerOff, X } from 'lucide-react';

const fmtPct = (n: number | string) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(n));

export default function PotonganKeterlambatanPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    min_minutes: 0,
    max_minutes: 0,
    deduction_amount: 0,
    deduction_percent: 0,
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/payroll/late-deduction-tier';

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

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openAdd = () => {
    setEditId(null);
    setForm({ min_minutes: 0, max_minutes: 0, deduction_amount: 0, deduction_percent: 0 });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      min_minutes: item.min_minutes || 0,
      max_minutes: item.max_minutes || 0,
      deduction_amount: item.deduction_amount || 0,
      deduction_percent: item.deduction_percent || 0,
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (form.min_minutes <= 0) { setToast({ message: 'Menit Min wajib diisi!', type: 'error' }); return; }
    if (form.max_minutes <= 0) { setToast({ message: 'Menit Max wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      await apiRequest(editId ? `${endpoint}/${editId}` : endpoint, { method: editId ? 'PUT' : 'POST', body: JSON.stringify(form) });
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

  const filtered = items.filter((item: any) =>
    !search ||
    String(item.min_minutes || '').includes(search) ||
    String(item.max_minutes || '').includes(search)
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Potongan Keterlambatan</div>
          <div className="erp-topbar-sub">Kelola tier potongan keterlambatan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari tier..."
              style={{ paddingLeft: 32, width: 220 }} />
          </div>
          <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah</button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><TimerOff size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Tier Potongan</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Menit Min</th>
                  <th>Menit Max</th>
                  <th>Potongan</th>
                  <th>Potongan %</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.min_minutes ?? '—'}</td>
                    <td style={{ fontWeight: 600 }}>{item.max_minutes ?? '—'}</td>
                    <td>{item.deduction_amount != null ? `Rp ${new Intl.NumberFormat('id-ID').format(item.deduction_amount)}` : '—'}</td>
                    <td>{item.deduction_percent != null ? `${fmtPct(item.deduction_percent)}%` : '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>
                        <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} tier terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Tier Keterlambatan</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ marginTop: 16, flex: 1 }}>
                  <label className="erp-label">Menit Min <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" type="number" value={form.min_minutes} onChange={e => setForm({ ...form, min_minutes: parseInt(e.target.value) || 0 })} placeholder="0" />
                </div>
                <div className="erp-field" style={{ marginTop: 16, flex: 1 }}>
                  <label className="erp-label">Menit Max <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" type="number" value={form.max_minutes} onChange={e => setForm({ ...form, max_minutes: parseInt(e.target.value) || 0 })} placeholder="0" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ marginTop: 12, flex: 1 }}>
                  <label className="erp-label">Potongan (Rp) per kejadian</label>
                  <input className="erp-input" type="number" value={form.deduction_amount} onChange={e => setForm({ ...form, deduction_amount: parseFloat(e.target.value) || 0 })} placeholder="0" />
                </div>
                <div className="erp-field" style={{ marginTop: 12, flex: 1 }}>
                  <label className="erp-label">Potongan (% gaji pokok sebulan) per kejadian</label>
                  <input className="erp-input" type="number" step="0.01" value={form.deduction_percent} onChange={e => setForm({ ...form, deduction_percent: parseFloat(e.target.value) || 0 })} placeholder="Contoh: 0.5 untuk 0,5%" />
                </div>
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
