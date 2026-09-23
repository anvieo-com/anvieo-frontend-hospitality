'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Search, FileText, CheckCircle, AlertCircle, ChevronLeft, ChevronRight, Loader2, Warehouse, Package, ArrowUpDown } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);
const fmtRp = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const MOVEMENT_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  purchase: { bg: '#dcfce7', color: '#16a34a', label: 'Purchase' },
  sale: { bg: '#fee2e2', color: '#dc2626', label: 'Sale' },
  adjustment: { bg: '#fef3c7', color: '#d97706', label: 'Adjustment' },
  transfer_in: { bg: '#dbeafe', color: '#2563eb', label: 'Transfer In' },
  transfer_out: { bg: '#e0e7ff', color: '#4338ca', label: 'Transfer Out' },
  return_in: { bg: '#f3e8ff', color: '#7c3aed', label: 'Return In' },
  return_out: { bg: '#fdf2f8', color: '#db2777', label: 'Return Out' },
  production: { bg: '#ecfdf5', color: '#059669', label: 'Production' },
};

export default function StockCardPage() {
  const [items, setItems] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [initLoading, setInitLoading] = useState(true);
  const [searched, setSearched] = useState(false);
  
  const [productId, setProductId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { 
    setToast({ msg, ok }); 
    setTimeout(() => setToast(null), 3500); 
  };

  // Load products & warehouses options on mount
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const res = await api.get('/inventory/stock-card/options');
        const prods = res?.products || [];
        const whs = res?.warehouses || [];
        setProducts(prods);
        setWarehouses(whs);
        if (prods.length > 0) {
          setProductId(prods[0].id);
        }
      } catch (err: any) {
        // Fallback to separate endpoints
        try {
          const [pRes, wRes] = await Promise.all([
            api.get('/inventory/products'),
            api.get('/inventory/warehouses'),
          ]);
          const prods = Array.isArray(pRes) ? pRes : pRes?.data || [];
          const whs = Array.isArray(wRes) ? wRes : wRes?.data || [];
          setProducts(prods);
          setWarehouses(whs);
          if (prods.length > 0) {
            setProductId(prods[0].id);
          }
        } catch {}
      } finally {
        setInitLoading(false);
      }
    };
    loadOptions();
  }, []);

  const fetchData = useCallback(async () => {
    if (!productId.trim()) { 
      notify('Pilih produk terlebih dahulu', false); 
      return; 
    }
    setLoading(true);
    setSearched(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '25');
      if (warehouseId) params.set('warehouse_id', warehouseId);
      if (startDate) params.set('start_date', startDate);
      if (endDate) params.set('end_date', endDate);
      const res = await api.get(`/inventory/stock/${productId.trim()}/card?${params}`);
      setItems(res.data || res.items || []);
      setTotalPages(res.total_pages || res.pagination?.total_pages || 1);
    } catch (e: any) { 
      notify(e?.message || 'Gagal memuat kartu stok', false); 
      setItems([]); 
    } finally { 
      setLoading(false); 
    }
  }, [productId, warehouseId, startDate, endDate, page]);

  const handleSearch = () => { 
    setPage(1); 
    fetchData(); 
  };

  useEffect(() => { 
    if (searched && productId.trim()) fetchData(); 
  }, [page]);

  const selectedProduct = products.find((p) => p.id === productId);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || initLoading} text="Memuat kartu stok pergerakan barang..." />
      
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Kartu Stok (Stock Ledger)</div>
          <div className="erp-topbar-sub">Buku besar mutasi fisik barang: saldo awal, masuk, keluar, dan saldo akhir per produk & gudang</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <label className="erp-label" style={{ fontWeight: 700 }}>Pilih Produk *</label>
              <select
                className="erp-input"
                style={{ width: '100%', fontWeight: 600 }}
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
              >
                <option value="">-- Pilih Produk --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ width: 220 }}>
              <label className="erp-label">Filter Gudang (Opsional)</label>
              <select
                className="erp-input"
                style={{ width: '100%' }}
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
              >
                <option value="">Semua Gudang (Konsolidasi)</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ width: 150 }}>
              <label className="erp-label">Dari Tanggal</label>
              <input 
                className="erp-input" 
                type="date" 
                style={{ width: '100%' }} 
                value={startDate} 
                onChange={e => setStartDate(e.target.value)} 
              />
            </div>

            <div style={{ width: 150 }}>
              <label className="erp-label">Sampai Tanggal</label>
              <input 
                className="erp-input" 
                type="date" 
                style={{ width: '100%' }} 
                value={endDate} 
                onChange={e => setEndDate(e.target.value)} 
              />
            </div>

            <button 
              className="erp-btn primary" 
              onClick={handleSearch} 
              disabled={loading || !productId.trim()}
              style={{ height: 38 }}
            >
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />} Tampilkan Kartu Stok
            </button>
          </div>
        </div>

        {selectedProduct && (
          <div className="erp-card" style={{ padding: '12px 18px', marginBottom: 16, background: '#f8fafc', borderLeft: '4px solid #2563eb' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#1e293b' }}>
                  {selectedProduct.name}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
                  SKU: {selectedProduct.code}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
                <div>Total Transaksi: <strong>{items.length} Baris</strong></div>
              </div>
            </div>
          </div>
        )}

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 140 }}>Tanggal & Waktu</th>
                <th>Jenis Mutasi</th>
                <th>Nomor Referensi</th>
                <th style={{ textAlign: 'right' }}>Masuk (In)</th>
                <th style={{ textAlign: 'right' }}>Keluar (Out)</th>
                <th style={{ textAlign: 'right' }}>Saldo Qty</th>
                <th style={{ textAlign: 'right' }}>Nilai Buku (Rp)</th>
              </tr>
            </thead>
            <tbody>
              {!searched ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 50, color: '#94a3b8' }}>
                    <FileText size={40} style={{ opacity: 0.3, margin: '0 auto 10px' }} />
                    <div style={{ fontSize: 14, fontWeight: 600 }}>Pilih produk dan klik &quot;Tampilkan Kartu Stok&quot;</div>
                    <div style={{ fontSize: 11, marginTop: 4 }}>Sistem akan menyajikan riwayat pergerakan stok, barang masuk (GR), barang keluar, dan retur.</div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <FileText size={32} style={{ opacity: 0.3, margin: '0 auto 8px' }} />
                    <div>Belum ada data pergerakan stok untuk produk ini pada rentang waktu yang dipilih</div>
                  </td>
                </tr>
              ) : (
                items.map((item: any, i: number) => {
                  const mc = MOVEMENT_COLORS[item.movement_type] || MOVEMENT_COLORS.adjustment;
                  return (
                    <tr key={item.id || i}>
                      <td style={{ fontSize: 11, fontFamily: 'monospace' }}>
                        {item.date ? new Date(item.date).toLocaleString('id-ID') : item.movement_date || '-'}
                      </td>
                      <td>
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: mc.bg, color: mc.color }}>
                          {mc.label}
                        </span>
                      </td>
                      <td style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 600 }}>{item.reference_no || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a', fontWeight: 600 }}>
                        {item.qty_in ? `+${fmt(item.qty_in)}` : '-'}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626', fontWeight: 600 }}>
                        {item.qty_out ? `-${fmt(item.qty_out)}` : '-'}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 800 }}>
                        {fmt(item.running_qty || 0)}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>
                        {fmtRp(item.running_value || 0)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {searched && items.length > 0 && (
            <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {totalPages}</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button className="erp-btn icon-only" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                  <ChevronLeft size={14} />
                </button>
                <button className="erp-btn icon-only" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
