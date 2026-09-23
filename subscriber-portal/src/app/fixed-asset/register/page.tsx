'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit, Trash2, Save, X, Loader2, CheckCircle, AlertCircle, Building2, Eye, ArrowRightLeft, FileText, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const catLabels: Record<string, string> = { tanah: 'Tanah', bangunan: 'Bangunan', kendaraan: 'Kendaraan', mesin: 'Mesin', inventaris: 'Inventaris', komputer_it: 'Komputer/IT' };
const catOptions = ['', 'tanah', 'bangunan', 'kendaraan', 'mesin', 'inventaris', 'komputer_it'];
const statusColors: Record<string, { bg: string; color: string }> = { Active: { bg: '#dcfce7', color: '#16a34a' }, Disposed: { bg: '#fee2e2', color: '#dc2626' }, Transferred: { bg: '#dbeafe', color: '#2563eb' } };
const emptyForm = { description: '', category: 'inventaris', acquisition_date: new Date().toISOString().split('T')[0], acquisition_cost: '', useful_life_years: 5, residual_value: '0', depreciation_method: 'straight_line', location: '', pic_name: '' };

export default function RegisterPage() {
  const { canCreate, canUpdate } = usePerm('/fixed-asset/register');
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState<any>(null);
  const [detailTab, setDetailTab] = useState<'info' | 'schedule' | 'journal'>('info');
  const [schedule, setSchedule] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [showDispose, setShowDispose] = useState<any>(null);
  const [disposeForm, setDisposeForm] = useState({ disposal_type: 'sold', disposal_price: '0', disposal_date: new Date().toISOString().split('T')[0] });

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };
  const fmt = (n: number) => n?.toLocaleString('id-ID', { maximumFractionDigits: 0 }) || '0';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (catFilter) params.set('category', catFilter);
      if (statusFilter) params.set('status', statusFilter);
      params.set('page', String(page));
      params.set('limit', '50');
      const res = await api.get(`/fixed-asset/register?${params}`);
      if (res.success) { setItems(res.data || []); setTotal(res.total || 0); }
    } catch {} finally { setLoading(false); }
  }, [search, catFilter, statusFilter, page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async () => {
    if (!form.description || !form.acquisition_cost) { notify('Deskripsi dan biaya wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload = { ...form, acquisition_cost: parseFloat(form.acquisition_cost) || 0, useful_life_years: parseInt(form.useful_life_years) || 5, residual_value: parseFloat(form.residual_value) || 0 };
      await api.post('/fixed-asset/register', payload);
      setShowModal(false); fetchData(); notify('Aset berhasil ditambahkan');
    } catch (e: any) { notify(e?.message || 'Gagal', false); } finally { setSaving(false); }
  };

  const openDetail = async (item: any) => {
    setShowDetail(item); setDetailTab('info');
    try {
      const res = await api.get(`/fixed-asset/register/${item.id}/depreciation-schedule`);
      if (res.success) setSchedule(res.data || []);
    } catch { setSchedule([]); }
  };

  const handleDispose = async () => {
    if (!showDispose) return;
    setSaving(true);
    try {
      await api.post(`/fixed-asset/register/${showDispose.id}/dispose`, { ...disposeForm, disposal_price: parseFloat(disposeForm.disposal_price) || 0 });
      setShowDispose(null); fetchData(); notify('Aset berhasil di-dispose');
    } catch (e: any) { notify(e?.message || 'Gagal', false); } finally { setSaving(false); }
  };

  const monthlyDepr = (item: any) => {
    if (item.category === 'tanah') return 0;
    return (parseFloat(item.acquisition_cost) - parseFloat(item.residual_value || 0)) / (item.useful_life_years * 12);
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat register aset..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Register Aset Tetap</div>
          <div className="erp-topbar-sub">Kelola data aset tetap perusahaan</div>
        </div>
        {canCreate && <button className="erp-btn erp-btn-primary" onClick={() => { setForm({ ...emptyForm }); setShowModal(true); }}><Plus size={14} /> Tambah Aset</button>}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" style={{ paddingLeft: 30, fontSize: 12 }} placeholder="Cari kode/deskripsi..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" style={{ width: 140 }} value={catFilter} onChange={e => { setCatFilter(e.target.value); setPage(1); }}>
            <option value="">Semua Kategori</option>
            {catOptions.filter(Boolean).map(c => <option key={c} value={c}>{catLabels[c]}</option>)}
          </select>
          <select className="erp-select" style={{ width: 120 }} value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            <option value="Active">Active</option>
            <option value="Disposed">Disposed</option>
            <option value="Transferred">Transferred</option>
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 100 }}>Kode</th>
                <th>Deskripsi</th>
                <th style={{ width: 100, textAlign: 'center' }}>Kategori</th>
                <th style={{ width: 100 }}>Tgl Perolehan</th>
                <th style={{ width: 130, textAlign: 'right' }}>Biaya</th>
                <th style={{ width: 130, textAlign: 'right' }}>Akum Depr</th>
                <th style={{ width: 130, textAlign: 'right' }}>NBV</th>
                <th style={{ width: 80, textAlign: 'center' }}>Status</th>
                <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><Building2 size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada aset terdaftar.</p></td></tr>
              ) : items.map((item: any) => {
                const sc = statusColors[item.status] || statusColors.Active;
                return (
                  <tr key={item.id}>
                    <td><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{item.asset_code}</span></td>
                    <td style={{ fontWeight: 500, fontSize: 12 }}>{item.description}</td>
                    <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#f1f5f9', color: '#475569' }}>{catLabels[item.category] || item.category}</span></td>
                    <td style={{ fontSize: 11 }}>{item.acquisition_date}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.acquisition_cost)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#d97706' }}>{fmt(item.accumulated_depreciation)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmt(item.net_book_value)}</td>
                    <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: sc.bg, color: sc.color }}>{item.status}</span></td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        <button className="erp-btn-icon" title="Detail" onClick={() => openDetail(item)}><Eye size={12} /></button>
                        {canUpdate && item.status === 'Active' && <button className="erp-btn-icon" title="Dispose" onClick={() => { setShowDispose(item); setDisposeForm({ disposal_type: 'sold', disposal_price: '0', disposal_date: new Date().toISOString().split('T')[0] }); }}><FileText size={12} color="#d97706" /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)', display: 'flex', justifyContent: 'space-between' }}>
            <span>Total: {total} aset</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="erp-btn" style={{ padding: '2px 10px', fontSize: 11 }} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span style={{ lineHeight: '24px' }}>Hal {page}</span>
              <button className="erp-btn" style={{ padding: '2px 10px', fontSize: 11 }} disabled={items.length < 50} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Tambah Aset Tetap</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-field">
                <label className="erp-label">Deskripsi *</label>
                <input className="erp-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Gedung Kantor Pusat" />
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Kategori *</label>
                  <select className="erp-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    {catOptions.filter(Boolean).map(c => <option key={c} value={c}>{catLabels[c]}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tanggal Perolehan *</label>
                  <input className="erp-input" type="date" value={form.acquisition_date} onChange={e => setForm({ ...form, acquisition_date: e.target.value })} />
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Biaya Perolehan *</label>
                  <input className="erp-input" type="number" value={form.acquisition_cost} onChange={e => setForm({ ...form, acquisition_cost: e.target.value })} placeholder="500000000" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nilai Residu</label>
                  <input className="erp-input" type="number" value={form.residual_value} onChange={e => setForm({ ...form, residual_value: e.target.value })} />
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Umur Ekonomis (Tahun) *</label>
                  <input className="erp-input" type="number" min={1} value={form.useful_life_years} onChange={e => setForm({ ...form, useful_life_years: e.target.value })} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Metode</label>
                  <select className="erp-select" value={form.depreciation_method} onChange={e => setForm({ ...form, depreciation_method: e.target.value })}>
                    <option value="straight_line">Garis Lurus</option>
                    <option value="declining_balance">Saldo Menurun</option>
                  </select>
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Lokasi</label>
                  <input className="erp-input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Jakarta" />
                </div>
                <div className="erp-field">
                  <label className="erp-label">PIC</label>
                  <input className="erp-input" value={form.pic_name} onChange={e => setForm({ ...form, pic_name: e.target.value })} placeholder="Nama penanggung jawab" />
                </div>
              </div>
              {form.acquisition_cost && form.useful_life_years && form.category !== 'tanah' && (
                <div style={{ marginTop: 12, padding: '10px 14px', background: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0', fontSize: 12 }}>
                  <strong>Preview:</strong> Penyusutan bulanan ≈ <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                    Rp {fmt((parseFloat(form.acquisition_cost) - parseFloat(form.residual_value || 0)) / (parseInt(form.useful_life_years) * 12))}
                  </span>
                </div>
              )}
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan</button>
            </div>
          </div>
        </div>
      )}

      {showDetail && (
        <div className="erp-overlay" onClick={() => setShowDetail(null)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 800, maxHeight: '90vh' }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{showDetail.asset_code} — {showDetail.description}</span>
              <button className="erp-btn-icon" onClick={() => setShowDetail(null)}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 20px' }}>
              {(['info', 'schedule'] as const).map(tab => (
                <button key={tab} onClick={() => setDetailTab(tab)} style={{ padding: '10px 16px', fontSize: 12, fontWeight: detailTab === tab ? 700 : 500, color: detailTab === tab ? '#2563eb' : 'var(--text-sub)', background: 'none', border: 'none', borderBottom: detailTab === tab ? '2px solid #2563eb' : '2px solid transparent', cursor: 'pointer' }}>
                  {tab === 'info' ? 'Informasi' : 'Jadwal Penyusutan'}
                </button>
              ))}
            </div>
            <div className="erp-modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              {detailTab === 'info' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px', fontSize: 12 }}>
                  {[
                    ['Kode', showDetail.asset_code],
                    ['Kategori', catLabels[showDetail.category]],
                    ['Tanggal Perolehan', showDetail.acquisition_date],
                    ['Biaya', `Rp ${fmt(showDetail.acquisition_cost)}`],
                    ['Umur Ekonomis', `${showDetail.useful_life_years} tahun`],
                    ['Metode', showDetail.depreciation_method === 'straight_line' ? 'Garis Lurus' : 'Saldo Menurun'],
                    ['Nilai Residu', `Rp ${fmt(showDetail.residual_value)}`],
                    ['Penyusutan/Bulan', `Rp ${fmt(showDetail.monthly_depreciation)}`],
                    ['Akumulasi Penyusutan', `Rp ${fmt(showDetail.accumulated_depreciation)}`],
                    ['NBV', `Rp ${fmt(showDetail.net_book_value)}`],
                    ['Lokasi', showDetail.location || '-'],
                    ['PIC', showDetail.pic_name || '-'],
                    ['Status', showDetail.status],
                  ].map(([label, val]) => (
                    <React.Fragment key={label}>
                      <div style={{ color: 'var(--text-faint)' }}>{label}</div>
                      <div style={{ fontWeight: 600 }}>{val}</div>
                    </React.Fragment>
                  ))}
                </div>
              )}
              {detailTab === 'schedule' && (
                <table className="erp-table">
                  <thead><tr><th>Periode</th><th style={{ textAlign: 'right' }}>Opening NBV</th><th style={{ textAlign: 'right' }}>Depr</th><th style={{ textAlign: 'right' }}>Akum</th><th style={{ textAlign: 'right' }}>Closing NBV</th><th style={{ textAlign: 'center' }}>Status</th></tr></thead>
                  <tbody>
                    {schedule.map((s: any) => (
                      <tr key={s.id}>
                        <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{s.period_year}-{String(s.period_month).padStart(2, '0')}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{fmt(s.opening_nbv)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11, color: '#d97706' }}>{fmt(s.depreciation_amount)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{fmt(s.accumulated_depreciation)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11, fontWeight: 600 }}>{fmt(s.closing_nbv)}</td>
                        <td style={{ textAlign: 'center' }}><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: s.status === 'Posted' ? '#dcfce7' : s.status === 'Skipped' ? '#fee2e2' : '#fef3c7', color: s.status === 'Posted' ? '#16a34a' : s.status === 'Skipped' ? '#dc2626' : '#92400e' }}>{s.status}</span></td>
                      </tr>
                    ))}
                    {schedule.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)' }}>Tidak ada jadwal penyusutan (tanah tidak disusutkan)</td></tr>}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {showDispose && (
        <div className="erp-overlay" onClick={() => setShowDispose(null)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Pelepasan Aset — {showDispose.asset_code}</span>
              <button className="erp-btn-icon" onClick={() => setShowDispose(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div style={{ marginBottom: 12, padding: '10px 14px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }}>
                <div><strong>Biaya:</strong> Rp {fmt(showDispose.acquisition_cost)}</div>
                <div><strong>Akum Depr:</strong> Rp {fmt(showDispose.accumulated_depreciation)}</div>
                <div><strong>NBV:</strong> Rp {fmt(showDispose.net_book_value)}</div>
              </div>
              <div className="erp-field">
                <label className="erp-label">Tipe Pelepasan</label>
                <select className="erp-select" value={disposeForm.disposal_type} onChange={e => setDisposeForm({ ...disposeForm, disposal_type: e.target.value })}>
                  <option value="sold">Dijual</option>
                  <option value="scrapped">Dihapus</option>
                  <option value="donated">Disumbangkan</option>
                </select>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Harga Jual</label>
                  <input className="erp-input" type="number" value={disposeForm.disposal_price} onChange={e => setDisposeForm({ ...disposeForm, disposal_price: e.target.value })} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tanggal</label>
                  <input className="erp-input" type="date" value={disposeForm.disposal_date} onChange={e => setDisposeForm({ ...disposeForm, disposal_date: e.target.value })} />
                </div>
              </div>
              {disposeForm.disposal_price && (
                <div style={{ marginTop: 12, padding: '10px 14px', background: parseFloat(disposeForm.disposal_price) > showDispose.net_book_value ? '#f0fdf4' : '#fef2f2', borderRadius: 8, border: `1px solid ${parseFloat(disposeForm.disposal_price) > showDispose.net_book_value ? '#bbf7d0' : '#fecaca'}`, fontSize: 12 }}>
                  <strong>{parseFloat(disposeForm.disposal_price) > showDispose.net_book_value ? 'Keuntungan' : 'Kerugian'}:</strong> Rp {fmt(Math.abs(parseFloat(disposeForm.disposal_price) - showDispose.net_book_value))}
                </div>
              )}
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowDispose(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleDispose} disabled={saving}>{saving ? <Loader2 size={14} className="erp-spin" /> : <FileText size={14} />} Proses Pelepasan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
