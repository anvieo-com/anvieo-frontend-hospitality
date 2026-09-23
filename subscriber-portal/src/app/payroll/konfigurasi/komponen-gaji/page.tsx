'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Layers, X } from 'lucide-react';

export default function KomponenGajiPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    type: 'EARNING',
    category: '',
    is_taxable: false,
    is_bpjs_base: false,
    is_thr_component: false,
    is_severance_component: false,
    calculation_order: 0,
    description: '',
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/payroll/salary-component';

  const typeOptions = [
    { value: 'EARNING', label: 'EARNING' },
    { value: 'DEDUCTION', label: 'DEDUCTION' },
    { value: 'EMPLOYER_COST', label: 'EMPLOYER_COST' },
  ];

  const typeColorMap: Record<string, { bg: string; text: string }> = {
    EARNING: { bg: '#dcfce7', text: '#166534' },
    DEDUCTION: { bg: '#fef2f2', text: '#991b1b' },
    EMPLOYER_COST: { bg: '#dbeafe', text: '#1e40af' },
  };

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
    setForm({ code: '', name: '', type: 'EARNING', category: '', is_taxable: false, is_bpjs_base: false, is_thr_component: false, is_severance_component: false, calculation_order: 0, description: '' });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      code: item.code || '',
      name: item.name || '',
      type: item.type || 'EARNING',
      category: item.category || '',
      is_taxable: item.is_taxable || false,
      is_bpjs_base: item.is_bpjs_base || false,
      is_thr_component: item.is_thr_component || false,
      is_severance_component: item.is_severance_component || false,
      calculation_order: item.calculation_order || 0,
      description: item.description || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.code.trim()) { setToast({ message: 'Kode wajib diisi!', type: 'error' }); return; }
    if (!form.name.trim()) { setToast({ message: 'Nama wajib diisi!', type: 'error' }); return; }
    if (!form.category.trim()) { setToast({ message: 'Kategori wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      await apiRequest(endpoint, { method: 'POST', body: JSON.stringify({ id: editId, ...form }) });
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan data', type: 'error' });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Yakin ingin menghapus komponen gaji ini?')) return;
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
    (item.code || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.category || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Komponen Gaji</div>
          <div className="erp-topbar-sub">Kelola komponen gaji (earning, deduction, employer cost)</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari komponen..."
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
            <div className="erp-empty"><Layers size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Komponen Gaji</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Kode</th>
                  <th>Nama</th>
                  <th>Tipe</th>
                  <th>Kategori</th>
                  <th>Pajak</th>
                  <th>Urutan</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const tc = typeColorMap[item.type] || typeColorMap.EARNING;
                  return (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.code || '—'}</td>
                      <td style={{ fontWeight: 600 }}>{item.name || '—'}</td>
                      <td>
                        <span style={{
                          display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                          background: tc.bg, color: tc.text,
                        }}>{item.type || '—'}</span>
                      </td>
                      <td>{item.category || '—'}</td>
                      <td>
                        <span style={{
                          display: 'inline-block', padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600,
                          background: item.is_taxable ? '#dcfce7' : '#fee2e2', color: item.is_taxable ? '#16a34a' : '#dc2626',
                        }}>{item.is_taxable ? 'Ya' : 'Tidak'}</span>
                      </td>
                      <td>{item.calculation_order ?? '—'}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                          <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit2 size={13} color="#3b82f6" /></button>
                          <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={13} color="#ef4444" /></button>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} komponen gaji terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Komponen Gaji</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ marginTop: 16, flex: 1 }}>
                  <label className="erp-label">Kode <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="Contoh: BASIC_SAL" />
                </div>
                <div className="erp-field" style={{ marginTop: 16, flex: 1 }}>
                  <label className="erp-label">Nama <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Gaji Pokok" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ marginTop: 12, flex: 1 }}>
                  <label className="erp-label">Tipe <span style={{ color: '#ef4444' }}>*</span></label>
                  <select className="erp-input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                    {typeOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div className="erp-field" style={{ marginTop: 12, flex: 1 }}>
                  <label className="erp-label">Kategori <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Contoh: Tunjangan" />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Urutan Kalkulasi</label>
                <input className="erp-input" type="number" value={form.calculation_order} onChange={e => setForm({ ...form, calculation_order: parseInt(e.target.value) || 0 })} placeholder="0" />
              </div>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_taxable} onChange={e => setForm({ ...form, is_taxable: e.target.checked })} /> Kena Pajak
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_bpjs_base} onChange={e => setForm({ ...form, is_bpjs_base: e.target.checked })} /> Dasar BPJS
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_thr_component} onChange={e => setForm({ ...form, is_thr_component: e.target.checked })} /> Komponen THR
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_severance_component} onChange={e => setForm({ ...form, is_severance_component: e.target.checked })} /> Komponen Pesangon
                </label>
              </div>
              <div className="erp-field" style={{ marginTop: 12, marginBottom: 16 }}>
                <label className="erp-label">Keterangan</label>
                <textarea className="erp-input" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi komponen..." style={{ resize: 'vertical' }} />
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
