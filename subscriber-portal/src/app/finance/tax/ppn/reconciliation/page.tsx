'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Loader2, CheckCircle, AlertCircle, TrendingUp, TrendingDown,
  RefreshCw, FileText, Download
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface Period {
  id: string;
  name: string;
  fiscal_year: number;
  period_number: number;
}

interface ReconciliationData {
  period: { id: string; name: string };
  ppn_keluaran: {
    total_dpp: number;
    total_ppn: number;
    invoice_count: number;
    items: any[];
  };
  ppn_masukan: {
    total_dpp: number;
    total_ppn: number;
    kreditable: number;
    non_kreditable: number;
    faktur_count: number;
    items: any[];
  };
  reconciliation: {
    ppn_keluaran: number;
    ppn_masukan_kreditable: number;
    ppn_masukan_non_kreditable: number;
    ppn_terutang: number;
    ppn_lebih_bayar: number;
  };
}

const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function RekonsiliasiPPNPage() {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [data, setData] = useState<ReconciliationData | null>(null);
  const [loading, setLoading] = useState(true);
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
      const res = await api.get(`/finance/tax/ppn/summary/${selectedPeriod}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [selectedPeriod]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const recon = data?.reconciliation || { ppn_keluaran: 0, ppn_masukan_kreditable: 0, ppn_masukan_non_kreditable: 0, ppn_terutang: 0, ppn_lebih_bayar: 0 };
  const isTerutang = Number(recon.ppn_terutang || 0) > 0;

  const handleExport = () => {
    if (!selectedPeriod) { notify('Pilih periode terlebih dahulu', false); return; }
    const rows = [
      ['Komponen', 'Amount'],
      ['A. PPN Keluaran', String(recon.ppn_keluaran)],
      ['B. PPN Masukan Kreditable', String(recon.ppn_masukan_kreditable)],
      ['C. PPN Masukan Non-Kreditable', String(recon.ppn_masukan_non_kreditable)],
      ['D. PPN Terutang / Lebih Bayar', String(isTerutang ? recon.ppn_terutang : -recon.ppn_lebih_bayar)],
      [],
      ['Detail PPN Keluaran'],
      ['Invoice', 'Customer', 'DPP', 'PPN'],
      ...(data?.ppn_keluaran?.items || []).map((i: any) => [i.invoice_number || '', i.customer_name || '', String(i.dpp || 0), String(i.ppn || 0)]),
      [],
      ['Detail PPN Masukan'],
      ['No Faktur', 'Vendor', 'DPP', 'PPN', 'K/NK'],
      ...(data?.ppn_masukan?.items || []).map((i: any) => [i.faktur_number || '', i.partner_name || '', String(i.dpp || 0), String(i.ppn || 0), i.is_kreditable ? 'K' : 'NK']),
    ];
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekonsiliasi-ppn-${selectedPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('CSV berhasil di-export');
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat rekonsiliasi PPN..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Rekonsiliasi PPN</div>
          <div className="erp-topbar-sub">Rekonsiliasi PPN Keluaran dan Masukan sesuai format SPT</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 200 }} value={selectedPeriod} onChange={e => setSelectedPeriod(e.target.value)}>
            <option value="">Pilih Periode</option>
            {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className="erp-btn" onClick={handleExport} disabled={!selectedPeriod || !data}>
            <Download size={14} /> Export CSV
          </button>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /></button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><TrendingUp size={20} color="#2563eb" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total PPN Keluaran</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatRupiah(data?.ppn_keluaran?.total_ppn || 0)}</div>
              </div>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>DPP: {formatRupiah(data?.ppn_keluaran?.total_dpp || 0)} | {data?.ppn_keluaran?.invoice_count || 0} invoice</div>
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><TrendingDown size={20} color="#d97706" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total PPN Masukan</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatRupiah(data?.ppn_masukan?.total_ppn || 0)}</div>
              </div>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
              Kreditable: {formatRupiah(data?.ppn_masukan?.kreditable || 0)} | Non-K: {formatRupiah(data?.ppn_masukan?.non_kreditable || 0)}
            </div>
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: isTerutang ? '#fee2e2' : '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {isTerutang ? <AlertCircle size={20} color="#dc2626" /> : <CheckCircle size={20} color="#16a34a" />}
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{isTerutang ? 'PPN Terutang' : 'PPN Lebih Bayar'}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: isTerutang ? '#dc2626' : '#16a34a' }}>
                  {formatRupiah(isTerutang ? recon.ppn_terutang : recon.ppn_lebih_bayar)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Rekonsiliasi PPN (Format SPT)</h3>
          <table className="erp-table">
            <thead><tr><th>Komponen</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
            <tbody>
              <tr>
                <td><strong>A.</strong> PPN Keluaran</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(recon.ppn_keluaran)}</td>
              </tr>
              <tr>
                <td><strong>B.</strong> PPN Masukan Kreditable</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(recon.ppn_masukan_kreditable)}</td>
              </tr>
              <tr>
                <td><strong>C.</strong> PPN Masukan Non-Kreditable</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(recon.ppn_masukan_non_kreditable)}</td>
              </tr>
              <tr style={{ fontWeight: 700, background: '#f9fafb' }}>
                <td><strong>D.</strong> PPN Terutang (A - B)</td>
                <td style={{ textAlign: 'right', fontFamily: 'monospace', color: isTerutang ? '#dc2626' : '#16a34a' }}>
                  {formatRupiah(isTerutang ? recon.ppn_terutang : recon.ppn_lebih_bayar)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Detail PPN Keluaran</h3>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th style={{ textAlign: 'right' }}>DPP</th>
                  <th style={{ textAlign: 'right' }}>PPN</th>
                </tr>
              </thead>
              <tbody>
                {(data?.ppn_keluaran?.items || []).length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data</td></tr>
                ) : (data?.ppn_keluaran?.items || []).map((item: any, idx: number) => (
                  <tr key={idx}>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{item.invoice_number || '-'}</td>
                    <td style={{ fontSize: 11 }}>{item.customer_name || '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatRupiah(item.dpp || 0)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatRupiah(item.ppn || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Detail PPN Masukan</h3>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No Faktur</th>
                  <th>Vendor</th>
                  <th style={{ textAlign: 'right' }}>DPP</th>
                  <th style={{ textAlign: 'right' }}>PPN</th>
                  <th style={{ textAlign: 'center' }}>K/NK</th>
                </tr>
              </thead>
              <tbody>
                {(data?.ppn_masukan?.items || []).length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data</td></tr>
                ) : (data?.ppn_masukan?.items || []).map((item: any, idx: number) => (
                  <tr key={idx}>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{item.faktur_number || '-'}</td>
                    <td style={{ fontSize: 11 }}>{item.partner_name || '-'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatRupiah(item.dpp || 0)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatRupiah(item.ppn || 0)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        padding: '1px 6px', borderRadius: 8, fontSize: 9, fontWeight: 700,
                        background: item.is_kreditable ? '#dcfce7' : '#fee2e2',
                        color: item.is_kreditable ? '#16a34a' : '#dc2626',
                      }}>
                        {item.is_kreditable ? 'K' : 'NK'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
