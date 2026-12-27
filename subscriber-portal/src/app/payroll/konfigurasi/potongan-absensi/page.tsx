'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, UserMinus, X } from 'lucide-react';

const fmtPct = (n: number | string) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(n));

export default function PotonganAbsensiPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    rule_name: '',
    late_tolerance_min: 0,
    deduction_per_occurrence: 0,
    deduction_type: 'FIXED',
    max_deduction_pct: 0,
    effective_date: '',
    is_active: true,
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/payroll/absence-deduction-rule';

  const typeOptions = [
    { value: 'FIXED', label: 'FIXED' },
    { value: 'PERCENTAGE', label: 'PERCENTAGE' },
  ];

  const typeColorMap: Record<string, { bg: string; text: string }> = {
    FIXED: { bg: '#dbeafe', text: '#1e40af' },
    PERCENTAGE: { bg: '#fef3c7', text: '#92400e' },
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
    setForm({ rule_name: '', late_tolerance_min: 0, deduction_per_occurrence: 0, deduction_type: 'FIXED', max_deduction_pct: 0, effective_date: '', is_active: true });
    setShowDrawer(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      rule_name: item.rule_name || '',
      late_tolerance_min: item.late_tolerance_min || 0,
      deduction_per_occurrence: item.deduction_per_occurrence || 0,
      deduction_type: item.deduction_type || 'FIXED',
      max_deduction_pct: item.max_deduction_pct || 0,
      effective_date: item.effective_date ? item.effective_date.substring(0, 10) : '',
      is_active: item.is_active ?? true,
    });
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.rule_name.trim()) { setToast({ message: 'Nama Aturan wajib diisi!', type: 'error' }); return; }
    if (!form.effective_date) { setToast({ message: 'Tanggal Efektif wajib diisi!', type: 'error' }); return; }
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
    (item.rule_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.deduction_type || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Potongan Absensi</div>
          <div className="erp-topbar-sub">Kelola aturan potongan absensi karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari aturan..."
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
            <div className="erp-empty"><UserMinus size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Aturan Potongan Absensi</p><p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah&quot; untuk menambahkan data baru.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Nama Aturan</th>
                  <th>Toleransi Terlambat</th>
                  <th>Potongan per Kejadian</th>
                  <th>Tipe Potongan</th>
                  <th>Maks Potongan %</th>
                  <th>Tanggal Efektif</th>
                  <th>Status</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const tc = typeColorMap[item.deduction_type] || typeColorMap.FIXED;
                  return (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>{item.rule_name || '—'}</td>
                      <td>{item.late_tolerance_min != null ? `${item.late_tolerance_min} menit` : '—'}</td>
                      <td>{item.deduction_per_occurrence != null ? (item.deduction_type === 'PERCENTAGE' ? `${fmtPct(item.deduction_per_occurrence)}%` : `Rp ${new Intl.NumberFormat('id-ID').format(item.deduction_per_occurrence)}`) : '—'}</td>
                      <td>
                        <span style={{
                          display: 'inline-block', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                          background: tc.bg, color: tc.text,
                        }}>{item.deduction_type || '—'}</span>
                      </td>
                      <td>{item.max_deduction_pct != null ? `${fmtPct(item.max_deduction_pct)}%` : '—'}</td>
                      <td>{item.effective_date ? new Date(item.effective_date).toLocaleDateString('id-ID') : '—'}</td>
                      <td>
                        <span style={{
                          display: 'inline-block', padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600,
                          background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626',
                        }}>{item.is_active ? 'Aktif' : 'Nonaktif'}</span>
                      </td>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} aturan terdaftar</span>
      </div>

      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Potongan Absensi</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ paddingTop: 0, paddingBottom: 0 }}>
              <div className="erp-field" style={{ marginTop: 16 }}>
                <label className="erp-label">Nama Aturan <span style={{ color: '#ef4444' }}>*</span></label>
                <input className="erp-input" value={form.rule_name} onChange={e => setForm({ ...form, rule_name: e.target.value })} placeholder="Contoh: Potongan Absensi Reguler" />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ marginTop: 12, flex: 1 }}>
                  <label className="erp-label">Toleransi Terlambat (menit)</label>
                  <input className="erp-input" type="number" value={form.late_tolerance_min} onChange={e => setForm({ ...form, late_tolerance_min: parseInt(e.target.value) || 0 })} placeholder="0" />
                </div>
                <div className="erp-field" style={{ marginTop: 12, flex: 1 }}>
                  <label className="erp-label">Potongan per kejadian ({form.deduction_type === 'PERCENTAGE' ? '% gaji pokok' : 'Rp'})</label>
                  <input className="erp-input" type="number" value={form.deduction_per_occurrence} onChange={e => setForm({ ...form, deduction_per_occurrence: parseFloat(e.target.value) || 0 })} placeholder="0" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ marginTop: 12, flex: 1 }}>
                  <label className="erp-label">Tipe Potongan</label>
                  <select className="erp-input" value={form.deduction_type} onChange={e => setForm({ ...form, deduction_type: e.target.value })}>
                    {typeOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div className="erp-field" style={{ marginTop: 12, flex: 1 }}>
                  <label className="erp-label">Maks potongan sebulan (% gaji pokok)</label>
                  <input className="erp-input" type="number" step="0.01" value={form.max_deduction_pct} onChange={e => setForm({ ...form, max_deduction_pct: parseFloat(e.target.value) || 0 })} placeholder="Contoh: 10 untuk 10%" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="erp-field" style={{ marginTop: 12, flex: 1 }}>
                  <label className="erp-label">Tanggal Efektif <span style={{ color: '#ef4444' }}>*</span></label>
                  <input className="erp-input" type="date" value={form.effective_date} onChange={e => setForm({ ...form, effective_date: e.target.value })} />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12, marginBottom: 16 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Aktif
                </label>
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
