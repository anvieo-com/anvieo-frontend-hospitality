'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit, Trash2, Save, X, Loader2, CheckCircle, AlertCircle, TrendingUp, RefreshCw, Download } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function ExchangeRatePage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/finance/exchange-rate');
  const [items, setItems] = useState<any[]>([]);
  const [currencies, setCurrencies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ currency_id: '', rate_date: new Date().toISOString().split('T')[0], rate_to_base: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [liveRates, setLiveRates] = useState<any>(null);
  const [liveLoading, setLiveLoading] = useState(false);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [rateRes, currRes] = await Promise.all([
        api.get('/finance/exchange-rates?limit=200'),
        api.get('/finance/currencies?limit=200'),
      ]);
      setItems(rateRes.success ? (rateRes.data || []) : []);
      setCurrencies(currRes.success ? (currRes.data || []) : []);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setEditId(null); setForm({ currency_id: '', rate_date: new Date().toISOString().split('T')[0], rate_to_base: '' }); setShowModal(true); };
  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({ currency_id: item.currency_id, rate_date: item.rate_date, rate_to_base: item.rate_to_base });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.currency_id || !form.rate_to_base) { notify('Mata uang dan kurs wajib diisi', false); return; }
    setSaving(true);
    try {
      if (editId) await api.put(`/finance/exchange-rates/${editId}`, form);
      else await api.post('/finance/exchange-rates', form);
      setShowModal(false); fetchData(); notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
    } catch (e: any) { notify(e?.message || 'Gagal', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus kurs ini?')) return;
    try { await api.delete(`/finance/exchange-rates/${id}`); fetchData(); notify('Berhasil dihapus'); }
    catch (e: any) { notify(e?.message || 'Gagal menghapus', false); }
  };

  const fetchLiveRates = async () => {
    setLiveLoading(true);
    try {
      const res = await api.get('/finance/exchange-rates/live/major');
      if (res.success) setLiveRates(res.data);
    } catch (e: any) { notify(e?.message || 'Gagal mengambil kurs live', false); }
    finally { setLiveLoading(false); }
  };

  const syncToDb = async () => {
    try {
      const res = await api.post('/finance/exchange-rates/sync-to-db?base=USD');
      if (res.success) { fetchData(); notify(`Berhasil sync ${res.data?.synced_count || 0} kurs ke database`); }
    } catch (e: any) { notify(e?.message || 'Gagal sync', false); }
  };

  const getCurrencyCode = (id: string) => currencies.find(c => c.id === id)?.code || id;
  const getCurrencyName = (id: string) => currencies.find(c => c.id === id)?.name || '';

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat kurs mata uang..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Kurs Mata Uang</div>
          <div className="erp-topbar-sub">Kelola nilai tukar mata uang & lihat kurs pasar real-time</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="erp-btn" onClick={fetchLiveRates} disabled={liveLoading}>{liveLoading ? <Loader2 size={14} className="erp-spin" /> : <TrendingUp size={14} />} Kurs Live</button>
          {canCreate && <button className="erp-btn" onClick={syncToDb}><Download size={14} /> Sync ke DB</button>}
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openCreate}><Plus size={14} /> Tambah Kurs</button>}
        </div>
      </div>

      <div className="erp-scroll">
        {liveRates && (
          <div className="erp-card" style={{ marginBottom: 16, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <span style={{ fontWeight: 700, fontSize: 13 }}>Kurs Live</span>
                <span style={{ fontSize: 11, color: 'var(--text-faint)', marginLeft: 8 }}>Base: {liveRates.base} • {liveRates.timestamp}</span>
              </div>
              <button className="erp-btn-icon" onClick={() => setLiveRates(null)}><X size={14} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }}>
              {Object.entries(liveRates.rates).map(([code, rate]: any) => (
                <div key={code} style={{ padding: '8px 10px', background: '#f8fafc', borderRadius: 6, border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{code}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, fontFamily: 'monospace' }}>{typeof rate === 'number' ? rate.toLocaleString('en-US', { maximumFractionDigits: 4 }) : rate}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Mata Uang</th>
                <th style={{ textAlign: 'center', width: 120 }}>Kode</th>
                <th style={{ textAlign: 'right', width: 160 }}>Kurs ke Base</th>
                <th style={{ textAlign: 'center', width: 110 }}>Tanggal</th>
                <th style={{ textAlign: 'center', width: 80 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><TrendingUp size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada data kurs.</p></td></tr>
              ) : items.map((item: any) => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 500, fontSize: 12 }}>{getCurrencyName(item.currency_id)}</td>
                  <td style={{ textAlign: 'center' }}><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#2563eb' }}>{getCurrencyCode(item.currency_id)}</span></td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, fontSize: 13 }}>{Number(item.rate_to_base).toLocaleString('en-US', { maximumFractionDigits: 6 })}</td>
                  <td style={{ textAlign: 'center', fontSize: 11 }}>{item.rate_date}</td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                      {canUpdate && <button className="erp-btn-icon" title="Edit" onClick={() => openEdit(item)}><Edit size={12} /></button>}
                      {canDelete && <button className="erp-btn-icon" title="Hapus" onClick={() => handleDelete(item.id)}><Trash2 size={12} color="var(--danger)" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>Total: {items.length} kurs</div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit Kurs' : 'Tambah Kurs'}</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-field">
                <label className="erp-label">Mata Uang *</label>
                <select className="erp-select" value={form.currency_id} onChange={e => setForm({ ...form, currency_id: e.target.value })} disabled={!!editId}>
                  <option value="">-- Pilih Mata Uang --</option>
                  {currencies.map((c: any) => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                </select>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Tanggal *</label>
                  <input className="erp-input" type="date" value={form.rate_date} onChange={e => setForm({ ...form, rate_date: e.target.value })} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Kurs ke Base *</label>
                  <input className="erp-input" type="number" step="0.000001" value={form.rate_to_base} onChange={e => setForm({ ...form, rate_to_base: e.target.value })} placeholder="15000.00" />
                </div>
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
