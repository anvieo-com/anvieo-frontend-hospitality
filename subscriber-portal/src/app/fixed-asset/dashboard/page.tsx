'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Building2, DollarSign, TrendingDown, BarChart3, Package, ArrowDownRight, Check } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const catLabels: Record<string, string> = { tanah: 'Tanah', bangunan: 'Bangunan', kendaraan: 'Kendaraan', mesin: 'Mesin', inventaris: 'Inventaris', komputer_it: 'Komputer/IT' };
const catColors: Record<string, string> = { tanah: '#16a34a', bangunan: '#2563eb', kendaraan: '#d97706', mesin: '#7c3aed', inventaris: '#db2777', komputer_it: '#0891b2' };

export default function FixedAssetDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<'mtd' | 'qtd' | 'ytd' | 'custom'>('mtd');
  const [customStartDate, setCustomStartDate] = useState('2026-11-01');
  const [customEndDate, setCustomEndDate] = useState('2026-11-23');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/fixed-asset/dashboard');
      if (res.success) setData(res.data);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fmt = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 0 });

  const cards = data ? [
    { label: 'Total Aset', value: data.total_assets, icon: Package, color: '#2563eb', bg: '#eff6ff' },
    { label: 'Aset Aktif', value: data.active_assets, icon: Building2, color: '#16a34a', bg: '#f0fdf4' },
    { label: 'Total Perolehan', value: `Rp ${fmt(data.total_cost)}`, icon: DollarSign, color: '#7c3aed', bg: '#f5f3ff' },
    { label: 'Akumulasi Penyusutan', value: `Rp ${fmt(data.total_accumulated_depreciation)}`, icon: TrendingDown, color: '#d97706', bg: '#fffbeb' },
    { label: 'Total NBV', value: `Rp ${fmt(data.total_nbv)}`, icon: BarChart3, color: '#0891b2', bg: '#ecfdf5' },
    { label: 'Penyusutan/Bulan', value: `Rp ${fmt(data.monthly_depreciation_total)}`, icon: ArrowDownRight, color: '#dc2626', bg: '#fef2f2' },
  ] : [];

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat dashboard aset..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Dashboard Fixed Asset</div>
          <div className="erp-topbar-sub">Ringkasan Aset Tetap & Depresiasi</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="erp-time-filter-group">
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'mtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('mtd'); fetchData(); }}
            >
              Bulan Ini
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'qtd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('qtd'); fetchData(); }}
            >
              Kuartal
            </button>
            <button
              type="button"
              className={`erp-time-filter-btn ${timeFilter === 'ytd' ? 'active' : ''}`}
              onClick={() => { setTimeFilter('ytd'); fetchData(); }}
            >
              Tahun Ini
            </button>
          </div>

          <div className="erp-filter-separator" />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              className="erp-input"
              type="date"
              value={customStartDate}
              onChange={e => setCustomStartDate(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Mulai"
            />
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>–</span>
            <input
              className="erp-input"
              type="date"
              value={customEndDate}
              onChange={e => setCustomEndDate(e.target.value)}
              style={{ height: 28, fontSize: 11 }}
              title="Tanggal Akhir"
            />
            <button
              type="button"
              className="erp-btn-icon-apply"
              style={{ height: 28, width: 28 }}
              onClick={() => {
                setTimeFilter('custom');
                fetchData();
              }}
              title="Terapkan Rentang Tanggal"
            >
              <Check size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        {data && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
              {cards.map((c, i) => (
                <div key={i} className="erp-card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <c.icon size={20} style={{ color: c.color }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{c.label}</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>{c.value}</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 12 }}>NBV per Kategori</div>
                {data.by_category.map((cat: any) => (
                  <div key={cat.category} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 3, background: catColors[cat.category] || '#94a3b8' }} />
                    <span style={{ fontSize: 12, flex: 1 }}>{catLabels[cat.category] || cat.category}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, fontFamily: 'monospace' }}>Rp {fmt(cat.nbv)}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>({cat.count})</span>
                  </div>
                ))}
              </div>

              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 12 }}>Aset Terbaru</div>
                {data.recent_acquisitions.map((a: any) => (
                  <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                    <div>
                      <span style={{ fontFamily: 'monospace', color: '#2563eb', marginRight: 6 }}>{a.code}</span>
                      {a.description}
                    </div>
                    <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>Rp {fmt(a.cost)}</span>
                  </div>
                ))}
                {data.recent_acquisitions.length === 0 && <div style={{ fontSize: 12, color: 'var(--text-faint)', textAlign: 'center', padding: 20 }}>Belum ada aset</div>}
              </div>
            </div>

            {data.recent_disposals.length > 0 && (
              <div className="erp-card" style={{ padding: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 12 }}>Pelepasan Terbaru</div>
                <table className="erp-table">
                  <thead><tr><th>Kode</th><th>Deskripsi</th><th>Tipe</th><th style={{ textAlign: 'right' }}>Harga</th><th>Tanggal</th></tr></thead>
                  <tbody>
                    {data.recent_disposals.map((d: any) => (
                      <tr key={d.id}>
                        <td style={{ fontFamily: 'monospace', color: '#2563eb' }}>{d.code}</td>
                        <td>{d.description}</td>
                        <td><span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#fef3c7', color: '#92400e' }}>{d.type}</span></td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(d.price)}</td>
                        <td style={{ fontSize: 11 }}>{d.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
