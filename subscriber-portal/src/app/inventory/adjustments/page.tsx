'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Save, X, Trash2, Loader2, CheckCircle, AlertCircle,
  Package, ChevronLeft, ChevronRight, Send, Eye, ArrowUpCircle, ArrowDownCircle
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface AdjustmentItem {
  id: string;
  adjustment_number: string;
  adjustment_date: string;
  warehouse_id: string;
  adjustment_type: string;
  reason: string;
  total_value: number;
  status: string;
}

interface AdjustmentLine {
  id?: string;
  product_id: string;
  qty_system: number;
  qty_physical: number;
  unit_cost: number;
}

interface AdjustmentDetail {
  id: string;
  adjustment_number: string;
  adjustment_date: string;
  warehouse_id: string;
  adjustment_type: string;
  reason: string;
  notes: string;
  status: string;
  lines: AdjustmentLine[];
}

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  approved: { bg: '#dbeafe', color: '#2563eb', label: 'Disetujui' },
  posted: { bg: '#dcfce7', color: '#16a34a', label: 'Diposting' },
};

const ADJUSTMENT_TYPES = [
  { value: 'increase', label: 'Penambahan' },
  { value: 'decrease', label: 'Pengurangan' },
];

const REASON_TYPES = [
  { value: 'stock_opname', label: 'Stok Opname' },
  { value: 'damage', label: 'Kerusakan' },
  { value: 'correction', label: 'Koreksi' },
  { value: 'write_off', label: 'Penghapusan' },
  { value: 'other', label: 'Lainnya' },
];

const emptyLine = (): AdjustmentLine => ({ product_id: '', qty_system: 0, qty_physical: 0, unit_cost: 0 });

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function AdjustmentsPage() {
  const { canCreate, canUpdate, canApprove, canDelete } = usePerm('/inventory/adjustments');
  const [items, setItems] = useState<AdjustmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [detailItem, setDetailItem] = useState<AdjustmentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [form, setForm] = useState({
    adjustment_date: new Date().toISOString().slice(0, 10),
    warehouse_id: '',
    adjustment_type: 'increase',
    reason: 'stock_opname',
    notes: '',
    lines: [emptyLine()] as AdjustmentLine[],
  });

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterStatus) params.set('status', filterStatus);
      if (search) params.set('search', search);
      const res = await api.get(`/inventory/adjustments?${params}`);
      setItems(res.data || res.items || []);
      setTotalPages(res.total_pages || res.pagination?.total_pages || 1);
    } catch {} finally { setLoading(false); }
  }, [page, filterStatus, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const updateLine = (idx: number, field: keyof AdjustmentLine, value: any) => {
    const updated = [...form.lines];
    updated[idx] = { ...updated[idx], [field]: value };
    setForm({ ...form, lines: updated });
  };

  const addLine = () => setForm({ ...form, lines: [...form.lines, emptyLine()] });

  const removeLine = (idx: number) => {
    if (form.lines.length <= 1) { notify('Minimal 1 baris', false); return; }
    setForm({ ...form, lines: form.lines.filter((_, i) => i !== idx) });
  };

  const handleSave = async () => {
    if (!form.warehouse_id) { notify('Warehouse ID wajib diisi', false); return; }
    const validLines = form.lines.filter(l => l.product_id && l.qty_physical >= 0);
    if (validLines.length < 1) { notify('Minimal 1 baris dengan produk', false); return; }
    setSaving(true);
    try {
      const payload = {
        adjustment_date: form.adjustment_date,
        warehouse_id: form.warehouse_id,
        adjustment_type: form.adjustment_type,
        reason: form.reason,
        notes: form.notes,
        lines: validLines.map(l => ({
          product_id: l.product_id,
          qty_system: Number(l.qty_system) || 0,
          qty_physical: Number(l.qty_physical) || 0,
          unit_cost: Number(l.unit_cost) || 0,
        })),
      };
      await api.post('/inventory/adjustments', payload);
      setShowForm(false);
      setForm({
        adjustment_date: new Date().toISOString().slice(0, 10),
        warehouse_id: '',
        adjustment_type: 'increase',
        reason: 'stock_opname',
        notes: '',
        lines: [emptyLine()],
      });
      fetchData();
      notify('Penyesuaian stok berhasil dibuat');
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handleApprove = async (id: string) => {
    if (!confirm('Setujui penyesuaian ini?')) return;
    try {
      await api.post(`/inventory/adjustments/${id}/approve`);
      fetchData(); notify('Penyesuaian berhasil disetujui');
    } catch (e: any) { notify(e?.message || 'Gagal menyetujui', false); }
  };

  const handlePost = async (id: string) => {
    if (!confirm('Posting penyesuaian ini? Stok akan diperbarui.')) return;
    try {
      await api.post(`/inventory/adjustments/${id}/post`);
      fetchData(); notify('Penyesuaian berhasil diposting');
    } catch (e: any) { notify(e?.message || 'Gagal posting', false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus penyesuaian draft ini?')) return;
    try {
      await api.delete(`/inventory/adjustments/${id}`);
      fetchData(); notify('Penyesuaian berhasil dihapus');
    } catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const openDetail = async (item: AdjustmentItem) => {
    setDetailLoading(true);
    try {
      const res = await api.get(`/inventory/adjustments/${item.id}`);
      setDetailItem(res.data || res);
    } catch { notify('Gagal memuat detail', false); } finally { setDetailLoading(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat penyesuaian stok..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Penyesuaian Stok</div>
          <div className="erp-topbar-sub">Kelola penyesuaian inventaris</div>
        </div>
        {canCreate && (
          <button className="erp-btn erp-btn-primary" onClick={() => {
            setForm({
              adjustment_date: new Date().toISOString().slice(0, 10),
              warehouse_id: '',
              adjustment_type: 'increase',
              reason: 'stock_opname',
              notes: '',
              lines: [emptyLine()],
            });
            setShowForm(true);
          }}>
            <Plus size={14} /> Buat Penyesuaian
          </button>
        )}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nomor penyesuaian..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" style={{ width: 140 }} value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(STATUS_COLORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nomor</th>
                <th>Tanggal</th>
                <th>Warehouse ID</th>
                <th>Tipe</th>
                <th>Alasan</th>
                <th style={{ textAlign: 'right' }}>Nilai</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center', width: 120 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <Package size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada penyesuaian stok.</p>
                </td></tr>
              ) : items.map(item => {
                const st = STATUS_COLORS[item.status] || STATUS_COLORS.draft;
                const tp = ADJUSTMENT_TYPES.find(t => t.value === item.adjustment_type);
                const rs = REASON_TYPES.find(r => r.value === item.reason);
                return (
                  <tr key={item.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.adjustment_number}</td>
                    <td style={{ fontSize: 12 }}>{item.adjustment_date}</td>
                    <td style={{ fontSize: 12 }}>{item.warehouse_id}</td>
                    <td style={{ fontSize: 12 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        {item.adjustment_type === 'increase' ? <ArrowUpCircle size={12} color="#16a34a" /> : <ArrowDownCircle size={12} color="#dc2626" />}
                        {tp?.label || item.adjustment_type}
                      </span>
                    </td>
                    <td style={{ fontSize: 12 }}>{rs?.label || item.reason}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.total_value)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        <button className="erp-btn-icon" onClick={() => openDetail(item)} title="Detail"><Eye size={12} /></button>
                        {item.status === 'draft' && canApprove && (
                          <button className="erp-btn-icon" onClick={() => handleApprove(item.id)} title="Setujui"><CheckCircle size={12} color="#2563eb" /></button>
                        )}
                        {item.status === 'approved' && canApprove && (
                          <button className="erp-btn-icon" onClick={() => handlePost(item.id)} title="Posting"><Send size={12} color="#16a34a" /></button>
                        )}
                        {item.status === 'draft' && canDelete && (
                          <button className="erp-btn-icon" onClick={() => handleDelete(item.id)} title="Hapus"><Trash2 size={12} color="#dc2626" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {totalPages}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
              <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
            </div>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 720 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Buat Penyesuaian Stok</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Tanggal *</label><input className="erp-input" type="date" value={form.adjustment_date} onChange={e => setForm({ ...form, adjustment_date: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Warehouse ID *</label><input className="erp-input" value={form.warehouse_id} onChange={e => setForm({ ...form, warehouse_id: e.target.value })} placeholder="ID Gudang" /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Tipe Penyesuaian *</label>
                  <select className="erp-select" value={form.adjustment_type} onChange={e => setForm({ ...form, adjustment_type: e.target.value })}>
                    {ADJUSTMENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="erp-field"><label className="erp-label">Alasan *</label>
                  <select className="erp-select" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })}>
                    {REASON_TYPES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan penyesuaian" /></div>

              <div style={{ marginTop: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label className="erp-label" style={{ margin: 0 }}>Baris Penyesuaian</label>
                  <button className="erp-btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={addLine}><Plus size={12} /> Tambah Baris</button>
                </div>
                <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)', width: 40 }}>#</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Product ID</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 100 }}>Qty Sistem</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 100 }}>Qty Fisik</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 120 }}>Harga Satuan</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid var(--border)', width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {form.lines.map((line, idx) => (
                        <tr key={idx}>
                          <td style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', color: 'var(--text-faint)' }}>{idx + 1}</td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ fontSize: 11 }} value={line.product_id} onChange={e => updateLine(idx, 'product_id', e.target.value)} placeholder="Product ID" />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ textAlign: 'right', fontSize: 11 }} type="number" min={0} value={line.qty_system || ''} onChange={e => updateLine(idx, 'qty_system', parseFloat(e.target.value) || 0)} />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ textAlign: 'right', fontSize: 11 }} type="number" min={0} value={line.qty_physical || ''} onChange={e => updateLine(idx, 'qty_physical', parseFloat(e.target.value) || 0)} />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ textAlign: 'right', fontSize: 11 }} type="number" min={0} value={line.unit_cost || ''} onChange={e => updateLine(idx, 'unit_cost', parseFloat(e.target.value) || 0)} />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)', textAlign: 'center' }}>
                            <button className="erp-btn-icon" onClick={() => removeLine(idx)}><Trash2 size={12} color="var(--danger)" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {detailItem && (
        <div className="erp-drawer-overlay" onClick={e => { if (e.target === e.currentTarget) setDetailItem(null); }}>
          <div className="erp-drawer" style={{ width: 640 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Detail: {detailItem.adjustment_number}</span>
              <button className="erp-btn-icon" onClick={() => setDetailItem(null)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              {detailLoading ? (
                <div style={{ textAlign: 'center', padding: 40 }}><Loader2 size={24} className="erp-spin" /></div>
              ) : (
                <>
                  <div className="erp-form-row">
                    <div className="erp-field"><label className="erp-label">Tanggal</label><div style={{ fontSize: 13, padding: '6px 0' }}>{detailItem.adjustment_date}</div></div>
                    <div className="erp-field"><label className="erp-label">Warehouse</label><div style={{ fontSize: 13, padding: '6px 0' }}>{detailItem.warehouse_id}</div></div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field"><label className="erp-label">Tipe</label><div style={{ fontSize: 13, padding: '6px 0' }}>{ADJUSTMENT_TYPES.find(t => t.value === detailItem.adjustment_type)?.label || detailItem.adjustment_type}</div></div>
                    <div className="erp-field"><label className="erp-label">Alasan</label><div style={{ fontSize: 13, padding: '6px 0' }}>{REASON_TYPES.find(r => r.value === detailItem.reason)?.label || detailItem.reason}</div></div>
                  </div>
                  {detailItem.notes && <div className="erp-field" style={{ marginTop: 8 }}><label className="erp-label">Catatan</label><div style={{ fontSize: 13, padding: '6px 0' }}>{detailItem.notes}</div></div>}

                  <div style={{ marginTop: 16 }}>
                    <label className="erp-label">Baris Penyesuaian</label>
                    <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden', marginTop: 6 }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                        <thead>
                          <tr style={{ background: '#f8fafc' }}>
                            <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Product ID</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)' }}>Qty Sistem</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)' }}>Qty Fisik</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)' }}>Selisih</th>
                            <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)' }}>Harga Satuan</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(detailItem.lines || []).map((line, idx) => (
                            <tr key={idx}>
                              <td style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)' }}>{line.product_id}</td>
                              <td style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', textAlign: 'right', fontFamily: 'monospace' }}>{line.qty_system}</td>
                              <td style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', textAlign: 'right', fontFamily: 'monospace' }}>{line.qty_physical}</td>
                              <td style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', color: line.qty_physical - line.qty_system >= 0 ? '#16a34a' : '#dc2626' }}>{line.qty_physical - line.qty_system}</td>
                              <td style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', textAlign: 'right', fontFamily: 'monospace' }}>{fmt(line.unit_cost)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setDetailItem(null)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
