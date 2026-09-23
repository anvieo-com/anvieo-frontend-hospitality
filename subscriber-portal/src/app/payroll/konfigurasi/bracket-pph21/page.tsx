'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, TrendingUp, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function BracketPPh21Page() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ effective_year: '', bracket_level: '', income_min: '', income_max: '', rate: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canCreate, canUpdate, canDelete } = usePerm('/payroll/konfigurasi/bracket-pph21');

  const endpoint = '/payroll/pph21-bracket';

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
    setForm({ effective_year: '', bracket_level: '', income_min: '', income_max: '', rate: '', description: '' });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      effective_year: item.effective_year?.toString() || '',
      bracket_level: item.bracket_level?.toString() || '',
      income_min: item.income_min?.toString() || '',
      income_max: item.income_max != null ? item.income_max.toString() : '',
      rate: item.rate?.toString() || '',
      description: item.description || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.effective_year) { setToast({ message: 'Tahun wajib diisi!', type: 'error' }); return; }
    if (!form.bracket_level) { setToast({ message: 'Level bracket wajib diisi!', type: 'error' }); return; }
    if (!form.income_min) { setToast({ message: 'Penghasilan min wajib diisi!', type: 'error' }); return; }
    if (!form.rate) { setToast({ message: 'Tarif wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload: any = {
        effective_year: parseInt(form.effective_year),
        bracket_level: parseInt(form.bracket_level),
        income_min: parseFloat(form.income_min),
        income_max: form.income_max ? parseFloat(form.income_max) : null,
        rate: parseFloat(form.rate),
        description: form.description,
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

  const filtered = items.filter((item: any) =>
    !search ||
    (item.effective_year?.toString() || '').includes(search) ||
    (item.description || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><TrendingUp size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Bracket PPh21</div>
          <div className="erp-topbar-sub">Kelola data bracket tarif PPh 21</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari bracket..."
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
            <div className="erp-empty"><TrendingUp size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Bracket PPh21</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Tahun</th>
                  <th>Level</th>
                  <th style={{ textAlign: 'right' }}>Penghasilan Min</th>
                  <th style={{ textAlign: 'right' }}>Penghasilan Max</th>
                  <th style={{ textAlign: 'right' }}>Tarif</th>
                  <th>Keterangan</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td>{item.effective_year || '—'}</td>
                    <td>{item.bracket_level || '—'}</td>
                    <td style={{ textAlign: 'right' }}>Rp {new Intl.NumberFormat('id-ID').format(item.income_min || 0)}</td>
                    <td style={{ textAlign: 'right' }}>{item.income_max != null ? `Rp ${new Intl.NumberFormat('id-ID').format(item.income_max)}` : '—'}</td>
                    <td style={{ textAlign: 'right' }}>{item.rate != null ? `${(item.rate * 100).toFixed(0)}%` : '—'}</td>
                    <td>{item.description || '—'}</td>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} bracket terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Bracket PPh21</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Tahun <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="number" value={form.effective_year} onChange={e => setForm({ ...form, effective_year: e.target.value })} placeholder="Contoh: 2024" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Level Bracket <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="number" value={form.bracket_level} onChange={e => setForm({ ...form, bracket_level: e.target.value })} placeholder="Contoh: 1" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Penghasilan Min <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="number" value={form.income_min} onChange={e => setForm({ ...form, income_min: e.target.value })} placeholder="Contoh: 0" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Penghasilan Max</label>
                <input className="erp-input" type="number" value={form.income_max} onChange={e => setForm({ ...form, income_max: e.target.value })} placeholder="Kosongkan jika tidak terbatas" />
              </div>
              <div className="erp-field">
                <label className="erp-label">Tarif <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" type="number" step="0.01" value={form.rate} onChange={e => setForm({ ...form, rate: e.target.value })} placeholder="Contoh: 0.05 untuk 5%" />
              </div>
              <div className="erp-field" style={{ marginBottom: 16 }}>
                <label className="erp-label">Keterangan</label>
                <textarea className="erp-input" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Keterangan bracket..." />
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
          {toast.type === 'success' ? '\u2713' : '\u2715'} {toast.message}
        </div>
      )}
    </div>
  );
}
