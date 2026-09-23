'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, Loader2, CheckCircle, AlertCircle, FileText,
  ChevronLeft, ChevronRight, RefreshCw, Zap, Printer,
  TrendingUp, Hash, Receipt
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface Period {
  id: string;
  name: string;
  fiscal_year: number;
  period_number: number;
}

interface FakturKeluaran {
  id: string;
  tax_date: string;
  invoice_number: string;
  customer_name: string;
  customer_npwp: string;
  dpp: number;
  ppn: number;
  faktur_number: string;
  status: string;
}

interface Summary {
  total_dpp: number;
  total_ppn: number;
  jumlah_faktur: number;
}

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  generated: { bg: '#dbeafe', color: '#2563eb', label: 'Generated' },
  submitted: { bg: '#dcfce7', color: '#16a34a', label: 'Submitted' },
};

const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function FakturKeluaranPage() {
  const { canCreate } = usePerm('/finance/tax/ppn/keluaran');
  const [items, setItems] = useState<FakturKeluaran[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [summary, setSummary] = useState<Summary>({ total_dpp: 0, total_ppn: 0, jumlah_faktur: 0 });
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchPeriods = useCallback(async () => {
    try {
      const res = await api.get('/finance/fiscal-periods');
      const list = res.data || res.items || [];
      setPeriods(list);
      if (list.length > 0) setSelectedPeriod(list[0].id);
    } catch {}
  }, []);

  const fetchData = useCallback(async () => {
    if (!selectedPeriod) { setLoading(false); return; }
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('period_id', selectedPeriod);
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      const res = await api.get(`/finance/tax/ppn/faktur-keluaran?${params}`);
      const data = res.data || res.items || [];
      setItems(data);
      setTotalPages(res.total_pages || res.pagination?.total_pages || 1);
      setSummary({
        total_dpp: res.summary?.total_dpp ?? data.reduce((s: number, i: FakturKeluaran) => s + (i.dpp || 0), 0),
        total_ppn: res.summary?.total_ppn ?? data.reduce((s: number, i: FakturKeluaran) => s + (i.ppn || 0), 0),
        jumlah_faktur: res.summary?.jumlah_faktur ?? res.total ?? data.length,
      });
    } catch {} finally { setLoading(false); }
  }, [selectedPeriod, page, search]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const handleGenerate = async () => {
    if (!selectedPeriod) { notify('Pilih periode terlebih dahulu', false); return; }
    if (!confirm('Generate e-Faktur untuk periode ini?')) return;
    setGenerating(true);
    try {
      await api.post('/finance/tax/ppn/faktur-keluaran/generate', { period_id: selectedPeriod });
      fetchData();
      notify('e-Faktur berhasil di-generate');
    } catch (e: any) { notify(e?.message || 'Gagal generate e-Faktur', false); } finally { setGenerating(false); }
  };

  const handlePrint = () => {
    if (!selectedPeriod) { notify('Pilih periode terlebih dahulu', false); return; }
    window.print();
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat faktur pajak keluaran..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Faktur Keluaran PPN</div>
          <div className="erp-topbar-sub">Kelola faktur pajak keluaran (PPN Output)</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 200 }} value={selectedPeriod} onChange={e => { setSelectedPeriod(e.target.value); setPage(1); }}>
            <option value="">Pilih Periode</option>
            {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={handleGenerate} disabled={generating || !selectedPeriod}>
              {generating ? <Loader2 size={14} className="erp-spin" /> : <Zap size={14} />} Generate e-Faktur
            </button>
          )}
          <button className="erp-btn" onClick={handlePrint} disabled={!selectedPeriod || items.length === 0}>
            <Printer size={14} /> Print
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><TrendingUp size={20} color="#2563eb" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total DPP</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatRupiah(summary.total_dpp)}</div>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Receipt size={20} color="#d97706" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total PPN</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatRupiah(summary.total_ppn)}</div>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Hash size={20} color="#16a34a" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Jumlah Faktur</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{fmt(summary.jumlah_faktur)}</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari customer atau invoice..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /></button>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Invoice</th>
                <th>Customer</th>
                <th>NPWP</th>
                <th style={{ textAlign: 'right' }}>DPP</th>
                <th style={{ textAlign: 'right' }}>PPN</th>
                <th>No Faktur Pajak</th>
                <th style={{ textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <FileText size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada faktur pajak keluaran.</p>
                </td></tr>
              ) : items.map(item => {
                const st = STATUS_COLORS[item.status] || STATUS_COLORS.draft;
                return (
                  <tr key={item.id}>
                    <td style={{ fontSize: 12 }}>{item.tax_date}</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.invoice_number}</td>
                    <td style={{ fontSize: 12 }}>{item.customer_name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-faint)' }}>{item.customer_npwp || '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{formatRupiah(item.dpp)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{formatRupiah(item.ppn)}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{item.faktur_number || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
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
    </div>
  );
}
