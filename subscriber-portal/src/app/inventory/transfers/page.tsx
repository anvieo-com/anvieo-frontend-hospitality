'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeftRight, Plus, Search, Save, X, Loader2, ChevronLeft, ChevronRight, Eye, CheckCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  Draft: { bg: '#f3f4f6', color: '#374151', label: 'Draft' },
  InTransit: { bg: '#fef3c7', color: '#d97706', label: 'In Transit' },
  Confirmed: { bg: '#d1fae5', color: '#059669', label: 'Confirmed' },
  Cancelled: { bg: '#fee2e2', color: '#dc2626', label: 'Cancelled' },
};

export default function TransfersPage() {
  const { canCreate, canRead, canApprove, canDelete } = usePerm('/inventory/transfers');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const [form, setForm] = useState({ transfer_date: '', warehouse_from_id: '', warehouse_to_id: '', notes: '', lines: [{ product_id: '', qty: '', unit_cost: '', notes: '' }] });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterStatus) params.set('status', filterStatus);
      if (search) params.set('search', search);
      const res = await api.get(`/inventory/transfers?${params}`);
      setItems(res.data || []);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [page, filterStatus, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async () => {
    if (!form.transfer_date || !form.warehouse_from_id || !form.warehouse_to_id) { notify('Lengkapi data transfer', false); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        lines: form.lines.filter(l => l.product_id && Number(l.qty) > 0).map(l => ({ product_id: l.product_id, qty: Number(l.qty), unit_cost: Number(l.unit_cost || 0), notes: l.notes })),
      };
      await api.post('/inventory/transfers', payload);
      notify('Transfer berhasil dibuat');
      setShowForm(false);
      setForm({ transfer_date: '', warehouse_from_id: '', warehouse_to_id: '', notes: '', lines: [{ product_id: '', qty: '', unit_cost: '', notes: '' }] });
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); }
    finally { setSaving(false); }
  };

  const handleConfirm = async (id: string) => {
    if (!confirm('Konfirmasi transfer ini? Stok akan dikurangi dari gudang asal dan ditambah ke gudang tujuan.')) return;
    try {
      await api.post(`/inventory/transfers/${id}/confirm`);
      notify('Transfer dikonfirmasi');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal konfirmasi', false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus transfer draft ini?')) return;
    try {
      await api.delete(`/inventory/transfers/${id}`);
      notify('Transfer berhasil dihapus');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const openDetail = async (id: string) => {
    try {
      const res = await api.get(`/inventory/transfers/${id}`);
      setDetail(res.data || res);
      setShowDetail(true);
    } catch (e: any) { notify(e?.message || 'Gagal memuat detail', false); }
  };

  const addLine = () => setForm(f => ({ ...f, lines: [...f.lines, { product_id: '', qty: '', unit_cost: '', notes: '' }] }));
  const removeLine = (i: number) => setForm(f => ({ ...f, lines: f.lines.filter((_, idx) => idx !== i) }));
  const updateLine = (i: number, field: string, value: string) => setForm(f => ({ ...f, lines: f.lines.map((l, idx) => idx === i ? { ...l, [field]: value } : l) }));

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat transfer..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Transfer Antar Gudang</div>
          <div className="erp-topbar-sub">Mutasi stok antar lokasi gudang</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={() => setShowForm(true)}><Plus size={14} /> Buat Transfer</button>}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nomor transfer..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" style={{ width: 150 }} value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="InTransit">In Transit</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr><th>Nomor</th><th>Tanggal</th><th>Dari Gudang</th><th>Ke Gudang</th><th>Status</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><ArrowLeftRight size={32} style={{ opacity: 0.3, marginBottom: 8 }} /><p>Belum ada transfer</p></td></tr>
              ) : items.map(item => {
                const st = STATUS_BADGES[item.status] || STATUS_BADGES.Draft;
                return (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600 }}>{item.transfer_number}</td>
                    <td>{item.transfer_date}</td>
                    <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{item.warehouse_from_id}</td>
                    <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{item.warehouse_to_id}</td>
                    <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {canRead && <button className="erp-btn-icon" title="Detail" onClick={() => openDetail(item.id)}><Eye size={14} /></button>}
                        {canApprove && item.status === 'Draft' && <button className="erp-btn-icon" title="Konfirmasi" onClick={() => handleConfirm(item.id)}><CheckCircle size={14} color="#059669" /></button>}
                        {canDelete && item.status === 'Draft' && <button className="erp-btn-icon" title="Hapus" onClick={() => handleDelete(item.id)}><X size={14} color="#dc2626" /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {items.length > 0 && (
            <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {totalPages}</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
                <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 640 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Buat Transfer</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Tanggal</label><input className="erp-input" type="date" value={form.transfer_date} onChange={e => setForm(f => ({ ...f, transfer_date: e.target.value }))} /></div>
              </div>
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Gudang Asal (ID)</label><input className="erp-input" placeholder="Warehouse ID" value={form.warehouse_from_id} onChange={e => setForm(f => ({ ...f, warehouse_from_id: e.target.value }))} /></div>
                <div className="erp-field"><label className="erp-label">Gudang Tujuan (ID)</label><input className="erp-input" placeholder="Warehouse ID" value={form.warehouse_to_id} onChange={e => setForm(f => ({ ...f, warehouse_to_id: e.target.value }))} /></div>
              </div>
              <div className="erp-field"><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <div style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label className="erp-label">Item Transfer</label>
                  <button className="erp-btn" style={{ fontSize: 11 }} onClick={addLine}><Plus size={12} /> Tambah</button>
                </div>
                {form.lines.map((line, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'end' }}>
                    <div className="erp-field" style={{ flex: 2 }}><label className="erp-label" style={{ fontSize: 10 }}>Product ID</label><input className="erp-input" value={line.product_id} onChange={e => updateLine(i, 'product_id', e.target.value)} /></div>
                    <div className="erp-field" style={{ flex: 1 }}><label className="erp-label" style={{ fontSize: 10 }}>Qty</label><input className="erp-input" type="number" value={line.qty} onChange={e => updateLine(i, 'qty', e.target.value)} /></div>
                    <div className="erp-field" style={{ flex: 1 }}><label className="erp-label" style={{ fontSize: 10 }}>Unit Cost</label><input className="erp-input" type="number" value={line.unit_cost} onChange={e => updateLine(i, 'unit_cost', e.target.value)} /></div>
                    {form.lines.length > 1 && <button className="erp-btn-icon" onClick={() => removeLine(i)}><X size={14} /></button>}
                  </div>
                ))}
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan</button>
            </div>
          </div>
        </div>
      )}

      {showDetail && detail && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowDetail(false)}>
          <div className="erp-drawer" style={{ width: 640 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Detail Transfer</span>
              <button className="erp-btn-icon" onClick={() => setShowDetail(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Nomor</label><div style={{ fontWeight: 600 }}>{detail.transfer_number}</div></div>
                <div className="erp-field"><label className="erp-label">Tanggal</label><div>{detail.transfer_date}</div></div>
              </div>
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Dari Gudang</label><div style={{ fontFamily: 'monospace', fontSize: 12 }}>{detail.warehouse_from_id}</div></div>
                <div className="erp-field"><label className="erp-label">Ke Gudang</label><div style={{ fontFamily: 'monospace', fontSize: 12 }}>{detail.warehouse_to_id}</div></div>
              </div>
              <div className="erp-field"><label className="erp-label">Status</label><div><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: (STATUS_BADGES[detail.status] || STATUS_BADGES.Draft).bg, color: (STATUS_BADGES[detail.status] || STATUS_BADGES.Draft).color }}>{detail.status}</span></div></div>
              {detail.notes && <div className="erp-field"><label className="erp-label">Catatan</label><div>{detail.notes}</div></div>}
              <div style={{ marginTop: 16 }}>
                <label className="erp-label">Item</label>
                <table className="erp-table" style={{ marginTop: 8 }}>
                  <thead><tr><th>Product ID</th><th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Unit Cost</th></tr></thead>
                  <tbody>
                    {(detail.lines || []).map((line: any, i: number) => (
                      <tr key={i}>
                        <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{line.product_id}</td>
                        <td style={{ textAlign: 'right' }}>{fmt(line.qty)}</td>
                        <td style={{ textAlign: 'right' }}>Rp {fmt(line.unit_cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowDetail(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
