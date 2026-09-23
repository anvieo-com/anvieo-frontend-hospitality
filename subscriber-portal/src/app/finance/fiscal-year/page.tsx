'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit, Trash2, Save, X, Loader2, CheckCircle, AlertCircle, Calendar, ChevronRight, ChevronDown } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function FiscalYearPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/finance/fiscal-year');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ year: new Date().getFullYear(), start_month: 1, is_active: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/finance/fiscal-years?limit=50');
      setItems(res.success ? (res.data || []) : []);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setEditId(null); setForm({ year: new Date().getFullYear(), start_month: 1, is_active: true }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ year: item.year, start_month: 1, is_active: item.is_active });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editId) {
        await api.put(`/finance/fiscal-years/${editId}`, { is_active: form.is_active });
      } else {
        await api.post('/finance/fiscal-years', { year: parseInt(form.year), start_month: parseInt(form.start_month), is_active: form.is_active });
      }
      setShowModal(false); fetchData(); notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
    } catch (e: any) { notify(e?.message || 'Gagal', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, year: number) => {
    if (!confirm(`Hapus tahun fiskal ${year}?`)) return;
    try { await api.delete(`/finance/fiscal-years/${id}`); fetchData(); notify('Berhasil dihapus'); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat tahun fiskal..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Tahun Fiskal</div>
          <div className="erp-topbar-sub">Kelola tahun buku & periode akuntansi</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={openCreate}><Plus size={14} /> Tambah Tahun Fiskal</button>}
      </div>

      <div className="erp-scroll">
        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 40 }}></th>
                <th style={{ width: 80 }}>Tahun</th>
                <th>Tanggal</th>
                <th style={{ width: 80, textAlign: 'center' }}>Periode</th>
                <th style={{ width: 80, textAlign: 'center' }}>Status</th>
                <th style={{ width: 80, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Calendar size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada tahun fiskal.</p></td></tr>
              ) : items.map((item: any) => (
                <React.Fragment key={item.id}>
                  <tr>
                    <td>
                      <button onClick={() => setExpandedId(expandedId === item.id ? null : item.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                        {expandedId === item.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                    </td>
                    <td style={{ fontWeight: 700, fontSize: 14, color: '#2563eb' }}>{item.year}</td>
                    <td style={{ fontSize: 12 }}>{item.start_date} s/d {item.end_date}</td>
                    <td style={{ textAlign: 'center', fontSize: 12 }}>{item.periods?.length || 0}</td>
                    <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span></td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        {canUpdate && <button className="erp-btn-icon" title="Edit" onClick={() => openEdit(item)}><Edit size={12} /></button>}
                        {canDelete && <button className="erp-btn-icon" title="Hapus" onClick={() => handleDelete(item.id, item.year)}><Trash2 size={12} color="var(--danger)" /></button>}
                      </div>
                    </td>
                  </tr>
                  {expandedId === item.id && item.periods && (
                    <tr>
                      <td colSpan={6} style={{ padding: 0 }}>
                        <div style={{ padding: '8px 16px 8px 60px', background: '#f8fafc', borderBottom: '1px solid var(--border)' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 6 }}>
                            {item.periods.sort((a: any, b: any) => a.period_number - b.period_number).map((p: any) => (
                              <div key={p.id} style={{ padding: '6px 10px', background: '#fff', borderRadius: 6, border: '1px solid var(--border)', fontSize: 11 }}>
                                <div style={{ fontWeight: 600 }}>{p.name}</div>
                                <div style={{ color: 'var(--text-faint)', fontSize: 10 }}>{p.start_date} ~ {p.end_date}</div>
                                <span style={{ padding: '1px 4px', borderRadius: 4, fontSize: 9, fontWeight: 600, background: p.status === 'Open' ? '#dcfce7' : p.status === 'Closed' ? '#fef3c7' : '#e0e7ff', color: p.status === 'Open' ? '#16a34a' : p.status === 'Closed' ? '#92400e' : '#4338ca' }}>{p.status}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>Total: {items.length} tahun fiskal</div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit Tahun Fiskal' : 'Tambah Tahun Fiskal'}</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              {!editId && (
                <>
                  <div className="erp-field">
                    <label className="erp-label">Tahun *</label>
                    <input className="erp-input" type="number" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} />
                  </div>
                  <div className="erp-field" style={{ marginTop: 12 }}>
                    <label className="erp-label">Mulai dari Bulan</label>
                    <select className="erp-select" value={form.start_month} onChange={e => setForm({ ...form, start_month: e.target.value })}>
                      {months.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div style={{ marginTop: 14, padding: '12px 16px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  <strong>Aktif</strong> <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>(Nonaktifkan tahun lain otomatis)</span>
                </label>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
