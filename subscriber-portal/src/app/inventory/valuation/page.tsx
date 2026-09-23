'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { DollarSign, CheckCircle, AlertCircle, Settings, Loader2, Save, X } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);
const fmtRp = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const GROUP_OPTIONS = [
  { value: 'warehouse', label: 'Gudang' },
  { value: 'category', label: 'Kategori' },
  { value: 'product', label: 'Produk' },
];

export default function ValuationPage() {
  const { canRead, canUpdate } = usePerm('/inventory/valuation');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupBy, setGroupBy] = useState('warehouse');
  const [method, setMethod] = useState('');
  const [showMethodModal, setShowMethodModal] = useState(false);
  const [newMethod, setNewMethod] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [valRes, methodRes] = await Promise.all([
        api.get(`/inventory/valuation?group_by=${groupBy}`),
        api.get('/inventory/valuation-method'),
      ]);
      setItems(valRes.data || valRes.items || []);
      const m = methodRes.data || methodRes;
      setMethod(m.method || m.valuation_method || '');
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); } finally { setLoading(false); }
  }, [groupBy]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const grandTotal = items.reduce((sum: number, item: any) => sum + (Number(item.total_value) || 0), 0);

  const handleSaveMethod = async () => {
    setSaving(true);
    try {
      await api.put('/inventory/valuation-method', { method: newMethod });
      setMethod(newMethod);
      setShowMethodModal(false);
      fetchData();
      notify('Metode valuasi berhasil diubah');
    } catch (e: any) { notify(e?.message || 'Gagal mengubah metode', false); } finally { setSaving(false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat nilai persediaan..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Nilai Persediaan</div>
          <div className="erp-topbar-sub">Laporan valuasi persediaan barang</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {method && (
            <span style={{ padding: '4px 12px', borderRadius: 8, fontSize: 11, fontWeight: 700, background: '#dbeafe', color: '#2563eb' }}>
              <Settings size={11} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
              Metode: {method}
            </span>
          )}
          {canUpdate && (
            <button className="erp-btn" onClick={() => { setNewMethod(method || 'AVERAGE'); setShowMethodModal(true); }}>
              <Settings size={14} /> Ubah Metode
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <select className="erp-select" style={{ width: 180 }} value={groupBy} onChange={e => setGroupBy(e.target.value)}>
            {GROUP_OPTIONS.map(g => <option key={g.value} value={g.value}>Group by: {g.label}</option>)}
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Product ID</th>
                <th>Warehouse ID</th>
                <th style={{ textAlign: 'right' }}>Qty On Hand</th>
                <th style={{ textAlign: 'right' }}>Unit Cost</th>
                <th style={{ textAlign: 'right' }}>Total Value</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}><DollarSign size={32} style={{ opacity: 0.1, marginBottom: 8 }} /><p>Belum ada data valuasi</p></td></tr>
              ) : items.map((item: any, i: number) => (
                <tr key={item.id || i}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.product_id}</td>
                  <td style={{ fontSize: 11 }}>{item.warehouse_id || '-'}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.qty_on_hand || 0)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmtRp(item.unit_cost || 0)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{fmtRp(item.total_value || 0)}</td>
                </tr>
              ))}
            </tbody>
            {items.length > 0 && (
              <tfoot>
                <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                  <td colSpan={4} style={{ padding: '10px 12px', borderTop: '2px solid var(--border)', textAlign: 'right', fontSize: 12 }}>GRAND TOTAL</td>
                  <td style={{ padding: '10px 12px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#16a34a' }}>{fmtRp(grandTotal)}</td>
                </tr>
              </tfoot>
            )}
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>Total: {items.length} item</div>
        </div>
      </div>

      {showMethodModal && (
        <div className="erp-overlay" onClick={() => setShowMethodModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Ubah Metode Valuasi</span>
              <button className="erp-btn-icon" onClick={() => setShowMethodModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-field">
                <label className="erp-label">Metode Valuasi *</label>
                <select className="erp-select" value={newMethod} onChange={e => setNewMethod(e.target.value)}>
                  <option value="FIFO">FIFO (First In First Out)</option>
                  <option value="AVERAGE">AVERAGE (Weighted Average)</option>
                </select>
              </div>
              <div style={{ marginTop: 12, padding: '10px 14px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, fontSize: 11, color: '#92400e' }}>
                Mengubah metode valuasi akan mempengaruhi perhitungan HPP dan laporan keuangan.
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowMethodModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSaveMethod} disabled={saving}>{saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
