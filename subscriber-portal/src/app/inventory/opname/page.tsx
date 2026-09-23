'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ClipboardCheck, Plus, Search, Save, X, Loader2, ChevronLeft, ChevronRight, Eye, Calculator, CheckCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  Draft: { bg: '#f3f4f6', color: '#374151', label: 'Draft' },
  InProgress: { bg: '#fef3c7', color: '#d97706', label: 'In Progress' },
  Calculated: { bg: '#dbeafe', color: '#2563eb', label: 'Calculated' },
  Posted: { bg: '#d1fae5', color: '#059669', label: 'Posted' },
};

export default function OpnamePage() {
  const { canCreate, canUpdate, canRead, canApprove, canDelete } = usePerm('/inventory/opname');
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

  const [form, setForm] = useState({ opname_date: '', warehouse_id: '', notes: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterStatus) params.set('status', filterStatus);
      if (search) params.set('search', search);
      const res = await api.get(`/inventory/opname?${params}`);
      setItems(res.data || []);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [page, filterStatus, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async () => {
    if (!form.opname_date || !form.warehouse_id) { notify('Lengkapi data opname', false); return; }
    setSaving(true);
    try {
      await api.post('/inventory/opname', form);
      notify('Stok opname berhasil dibuat');
      setShowForm(false);
      setForm({ opname_date: '', warehouse_id: '', notes: '' });
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); }
    finally { setSaving(false); }
  };

  const openDetail = async (id: string) => {
    try {
      const res = await api.get(`/inventory/opname/${id}`);
      setDetail(res.data || res);
      setShowDetail(true);
    } catch (e: any) { notify(e?.message || 'Gagal memuat detail', false); }
  };

  const handleCalculate = async (id: string) => {
    try {
      await api.post(`/inventory/opname/${id}/calculate`);
      notify('Selisih dihitung');
      openDetail(id);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghitung', false); }
  };

  const handlePost = async (id: string) => {
    if (!confirm('Post stok opname ini? Akan dibuat penyesuaian stok otomatis.')) return;
    try {
      await api.post(`/inventory/opname/${id}/post`);
      notify('Stok opname diposting');
      setShowDetail(false);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal posting', false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus opname draft ini?')) return;
    try {
      await api.delete(`/inventory/opname/${id}`);
      notify('Opname berhasil dihapus');
      setShowDetail(false);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat opname..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Stok Opname</div>
          <div className="erp-topbar-sub">Penghitungan fisik persediaan</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={() => setShowForm(true)}><Plus size={14} /> Buat Opname</button>}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nomor opname..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" style={{ width: 150 }} value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            <option value="Draft">Draft</option>
            <option value="InProgress">In Progress</option>
            <option value="Calculated">Calculated</option>
            <option value="Posted">Posted</option>
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr><th>Nomor</th><th>Tanggal</th><th>Warehouse ID</th><th style={{ textAlign: 'right' }}>Total Selisih</th><th>Status</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><ClipboardCheck size={32} style={{ opacity: 0.3, marginBottom: 8 }} /><p>Belum ada stok opname</p></td></tr>
              ) : items.map(item => {
                const st = STATUS_BADGES[item.status] || STATUS_BADGES.Draft;
                return (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600 }}>{item.opname_number}</td>
                    <td>{item.opname_date}</td>
                    <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{item.warehouse_id}</td>
                    <td style={{ textAlign: 'right' }}>Rp {fmt(item.total_selisih_value)}</td>
                    <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {canRead && <button className="erp-btn-icon" title="Detail" onClick={() => openDetail(item.id)}><Eye size={14} /></button>}
                        {canUpdate && item.status === 'InProgress' && <button className="erp-btn-icon" title="Hitung" onClick={() => handleCalculate(item.id)}><Calculator size={14} color="#2563eb" /></button>}
                        {canApprove && item.status === 'Calculated' && <button className="erp-btn-icon" title="Post" onClick={() => handlePost(item.id)}><CheckCircle size={14} color="#059669" /></button>}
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
          <div className="erp-drawer" style={{ width: 520 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Buat Stok Opname</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Tanggal Opname</label><input className="erp-input" type="date" value={form.opname_date} onChange={e => setForm(f => ({ ...f, opname_date: e.target.value }))} /></div>
              </div>
              <div className="erp-field"><label className="erp-label">Warehouse ID</label><input className="erp-input" placeholder="UUID gudang" value={form.warehouse_id} onChange={e => setForm(f => ({ ...f, warehouse_id: e.target.value }))} /></div>
              <div className="erp-field"><label className="erp-label">Catatan</label><textarea className="erp-textarea" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <p style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 8 }}>Item akan diisi otomatis dari stok gudang yang dipilih. Input qty fisik setelah opname dibuat.</p>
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
          <div className="erp-drawer" style={{ width: 720 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Detail Opname</span>
              <button className="erp-btn-icon" onClick={() => setShowDetail(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Nomor</label><div style={{ fontWeight: 600 }}>{detail.opname_number}</div></div>
                <div className="erp-field"><label className="erp-label">Tanggal</label><div>{detail.opname_date}</div></div>
                <div className="erp-field"><label className="erp-label">Status</label><div><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: (STATUS_BADGES[detail.status] || STATUS_BADGES.Draft).bg, color: (STATUS_BADGES[detail.status] || STATUS_BADGES.Draft).color }}>{detail.status}</span></div></div>
              </div>
              <div className="erp-field"><label className="erp-label">Total Selisih Value</label><div style={{ fontWeight: 700, fontSize: 16 }}>Rp {fmt(detail.total_selisih_value)}</div></div>
              {detail.notes && <div className="erp-field"><label className="erp-label">Catatan</label><div>{detail.notes}</div></div>}
              <div style={{ marginTop: 16 }}>
                <label className="erp-label">Item Opname</label>
                <table className="erp-table" style={{ marginTop: 8 }}>
                  <thead><tr><th>Product ID</th><th style={{ textAlign: 'right' }}>Qty Sistem</th><th style={{ textAlign: 'right' }}>Qty Fisik</th><th style={{ textAlign: 'right' }}>Selisih</th><th style={{ textAlign: 'right' }}>Value</th></tr></thead>
                  <tbody>
                    {(detail.lines || []).map((line: any, i: number) => {
                      const selisih = Number(line.qty_selisih || 0);
                      return (
                        <tr key={i}>
                          <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{line.product_id}</td>
                          <td style={{ textAlign: 'right' }}>{fmt(line.qty_system)}</td>
                          <td style={{ textAlign: 'right' }}>{line.qty_physical != null ? fmt(line.qty_physical) : '-'}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600, color: selisih > 0 ? '#059669' : selisih < 0 ? '#dc2626' : '#374151' }}>{selisih > 0 ? '+' : ''}{fmt(selisih)}</td>
                          <td style={{ textAlign: 'right' }}>Rp {fmt(line.total_value)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowDetail(false)}>Tutup</button>
              {canUpdate && detail.status === 'InProgress' && <button className="erp-btn erp-btn-primary" onClick={() => handleCalculate(detail.id)}><Calculator size={14} /> Hitung Selisih</button>}
              {canApprove && detail.status === 'Calculated' && <button className="erp-btn erp-btn-primary" onClick={() => handlePost(detail.id)}><CheckCircle size={14} /> Post</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
