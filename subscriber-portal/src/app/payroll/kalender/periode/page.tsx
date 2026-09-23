'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Search, Loader2, Calendar, X, CheckCircle, AlertCircle, Lock, Unlock } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const statusColors: Record<string, { bg: string; color: string }> = {
  Open: { bg: '#dcfce7', color: '#16a34a' },
  Processing: { bg: '#dbeafe', color: '#2563eb' },
  Approved: { bg: '#fef3c7', color: '#92400e' },
  Paid: { bg: '#e0e7ff', color: '#4338ca' },
  Closed: { bg: '#f1f5f9', color: '#475569' },
};
const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

export default function PeriodePayrollPage() {
  const { canCreate, canUpdate } = usePerm('/payroll/kalender/periode');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear(), cutoff_start: '', cutoff_end: '', pay_date: '', status: 'Open' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/payroll/payroll-period';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint).catch(() => []);
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch { setItems([]); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openAdd = () => { setEditId(null); setForm({ month: new Date().getMonth() + 1, year: new Date().getFullYear(), cutoff_start: '', cutoff_end: '', pay_date: '', status: 'Open' }); setShowModal(true); };
  const openEdit = (item: any) => { setEditId(item.id); setForm({ month: item.month, year: item.year, cutoff_start: item.cutoff_start || '', cutoff_end: item.cutoff_end || '', pay_date: item.pay_date || '', status: item.status || 'Open' }); setShowModal(true); };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editId) await apiRequest(`${endpoint}/${editId}`, { method: 'PUT', body: JSON.stringify(form) });
      else await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(form) });
      setShowModal(false); fetchData(); setToast({ message: editId ? 'Periode diperbarui' : 'Periode dibuat', type: 'success' });
    } catch (e: any) { setToast({ message: e?.message || 'Gagal', type: 'error' }); } finally { setSaving(false); }
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar">
        <div><div className="erp-topbar-title">Periode Payroll</div><div className="erp-topbar-sub">Kelola periode payroll bulanan</div></div>
        <div style={{ display: 'flex', gap: 10 }}>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}><Plus size={14} /> Tambah Periode</button>}
        </div>
      </div>

      <div className="erp-scroll">
        {loading ? (
              <LoadingOverlay loading text="Memuat..." />
            ) : items.length === 0 ? (
          <div className="erp-empty"><Calendar size={40} style={{ opacity: 0.15 }} /><p>Belum ada periode payroll.</p></div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
            {items.map((item: any) => {
              const sc = statusColors[item.status] || statusColors.Open;
              return (
                <div key={item.id} className="erp-card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{months[(item.month || 1) - 1]} {item.year}</div>
                    <span style={{ padding: '3px 10px', borderRadius: 8, fontSize: 10, fontWeight: 700, background: sc.bg, color: sc.color }}>{item.status}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px' }}>
                    <div>Cut-off: <strong>{item.cutoff_start || '-'}</strong></div>
                    <div>s/d: <strong>{item.cutoff_end || '-'}</strong></div>
                    <div>Tgl Bayar: <strong>{item.pay_date || '-'}</strong></div>
                  </div>
                  {canUpdate && (
                    <div style={{ marginTop: 10, display: 'flex', gap: 6 }}>
                      <button className="erp-btn" style={{ fontSize: 11, padding: '4px 12px', height: 28 }} onClick={() => openEdit(item)}><Edit2 size={12} /> Edit</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="erp-modal-header"><span className="erp-modal-title">{editId ? 'Edit Periode' : 'Tambah Periode'}</span><button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button></div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Bulan</label><select className="erp-select" value={form.month} onChange={e => setForm({ ...form, month: parseInt(e.target.value) })}>{months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}</select></div>
                <div className="erp-field"><label className="erp-label">Tahun</label><input className="erp-input" type="number" value={form.year} onChange={e => setForm({ ...form, year: parseInt(e.target.value) })} /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Cut-off Mulai</label><input className="erp-input" type="date" value={form.cutoff_start} onChange={e => setForm({ ...form, cutoff_start: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Cut-off Akhir</label><input className="erp-input" type="date" value={form.cutoff_end} onChange={e => setForm({ ...form, cutoff_end: e.target.value })} /></div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Tanggal Bayar</label><input className="erp-input" type="date" value={form.pay_date} onChange={e => setForm({ ...form, pay_date: e.target.value })} /></div>
            </div>
            <div className="erp-modal-footer"><button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button><button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? <Loader2 size={14} className="erp-spin" /> : 'Simpan'}</button></div>
          </div>
        </div>
      )}

      {toast && <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>{toast.type === 'success' ? '✓' : '✕'} {toast.message}</div>}
    </div>
  );
}
