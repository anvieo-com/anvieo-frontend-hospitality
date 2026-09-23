'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Loader2, CheckCircle, AlertCircle, FileText, Download, Zap,
  RefreshCw, Send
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

interface SPTData {
  id: string;
  period_id: string;
  status: string;
  masa_pajak: string;
  tahun_pajak: number;
  npwp: string;
  nama_pkp: string;
  alamat_pkp: string;
  kode_jenis_setoran: string;
  jenis_setoran: string;
  jumlah_setoran: number;
  ppn_keluaran: number;
  ppn_masukan_kreditable: number;
  ppn_masukan_non_kreditable: number;
  ppn_terutang: number;
  ppn_lebih_bayar: number;
  created_at: string;
}

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string; icon: any }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft', icon: FileText },
  generated: { bg: '#dbeafe', color: '#2563eb', label: 'Generated', icon: CheckCircle },
  submitted: { bg: '#dcfce7', color: '#16a34a', label: 'Submitted', icon: Send },
};

const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function SPTMasaPPNPage() {
  const { canCreate } = usePerm('/finance/tax/ppn/spt');
  const [periods, setPeriods] = useState<Period[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [sptData, setSptData] = useState<SPTData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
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

  const fetchSPT = useCallback(async () => {
    if (!selectedPeriod) { setLoading(false); return; }
    setLoading(true);
    try {
      const res = await api.get(`/finance/tax/ppn/spt/${selectedPeriod}`);
      setSptData(res.data || res);
    } catch {
      setSptData(null);
    } finally { setLoading(false); }
  }, [selectedPeriod]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);
  useEffect(() => { fetchSPT(); }, [fetchSPT]);

  const handleGenerate = async () => {
    if (!selectedPeriod) { notify('Pilih periode terlebih dahulu', false); return; }
    if (!confirm('Generate SPT Masa PPN untuk periode ini?')) return;
    setGenerating(true);
    try {
      const res = await api.post('/finance/tax/ppn/spt/generate', { period_id: selectedPeriod });
      setSptData(res.data || res);
      notify('SPT berhasil di-generate');
    } catch (e: any) { notify(e?.message || 'Gagal generate SPT', false); }
    finally { setGenerating(false); }
  };

  const handleExport = () => {
    if (!selectedPeriod || !sptData) { notify('Pilih periode dan generate SPT terlebih dahulu', false); return; }
    const rows = [
      ['SPT Masa PPN'],
      ['Masa Pajak', sptData.masa_pajak || ''],
      ['Tahun Pajak', String(sptData.tahun_pajak || '')],
      ['NPWP', sptData.npwp || ''],
      ['Nama PKP', sptData.nama_pkp || ''],
      ['Alamat PKP', sptData.alamat_pkp || ''],
      [],
      ['Komponen', 'Amount'],
      ['PPN Keluaran', String(sptData.ppn_keluaran || 0)],
      ['PPN Masukan Kreditable', String(sptData.ppn_masukan_kreditable || 0)],
      ['PPN Masukan Non-Kreditable', String(sptData.ppn_masukan_non_kreditable || 0)],
      ['PPN Terutang', String(sptData.ppn_terutang || 0)],
      ['PPN Lebih Bayar', String(sptData.ppn_lebih_bayar || 0)],
      ['Jumlah Setoran', String(sptData.jumlah_setoran || 0)],
    ];
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spt-masa-ppn-${selectedPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('CSV e-Filing berhasil di-export');
  };

  const st = sptData ? (STATUS_COLORS[sptData.status] || STATUS_COLORS.draft) : null;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat SPT Masa PPN..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">SPT Masa PPN</div>
          <div className="erp-topbar-sub">Surat Pemberitahuan Masa Pajak Pertambahan Nilai</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 200 }} value={selectedPeriod} onChange={e => setSelectedPeriod(e.target.value)}>
            <option value="">Pilih Periode</option>
            {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={handleGenerate} disabled={generating || !selectedPeriod}>
              {generating ? <Loader2 size={14} className="erp-spin" /> : <Zap size={14} />} Generate SPT
            </button>
          )}
          <button className="erp-btn" onClick={handleExport} disabled={!selectedPeriod || !sptData}>
            <Download size={14} /> Export CSV e-Filing
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {!sptData && !loading && (
          <div className="erp-card" style={{ padding: 60, textAlign: 'center', color: 'var(--text-faint)' }}>
            <FileText size={48} style={{ opacity: 0.1, marginBottom: 12 }} />
            <p style={{ fontSize: 14 }}>SPT belum di-generate untuk periode ini.</p>
            <p style={{ fontSize: 12, marginTop: 4 }}>Klik &quot;Generate SPT&quot; untuk membuat SPT Masa PPN.</p>
          </div>
        )}

        {sptData && (
          <>
            <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>SPT Masa PPN</h3>
                  <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>
                    Masa Pajak: {sptData.masa_pajak || '-'} | Tahun: {sptData.tahun_pajak || '-'}
                  </div>
                </div>
                {st && (
                  <span style={{ padding: '4px 12px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: st.bg, color: st.color, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <st.icon size={12} /> {st.label}
                  </span>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                <div style={{ background: '#f8fafc', borderRadius: 'var(--radius)', padding: 14 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>NPWP</div>
                  <div style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 600 }}>{sptData.npwp || '-'}</div>
                </div>
                <div style={{ background: '#f8fafc', borderRadius: 'var(--radius)', padding: 14 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>Nama PKP</div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{sptData.nama_pkp || '-'}</div>
                </div>
                <div style={{ background: '#f8fafc', borderRadius: 'var(--radius)', padding: 14 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>Alamat PKP</div>
                  <div style={{ fontSize: 12 }}>{sptData.alamat_pkp || '-'}</div>
                </div>
                <div style={{ background: '#f8fafc', borderRadius: 'var(--radius)', padding: 14 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>Jenis Setoran</div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{sptData.jenis_setoran || '-'}</div>
                </div>
              </div>

              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Rincian PPN (Format DJP)</h4>
              <table className="erp-table">
                <thead><tr><th>Kode</th><th>Komponen</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
                <tbody>
                  <tr>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>A</td>
                    <td>PPN Keluaran</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(sptData.ppn_keluaran || 0)}</td>
                  </tr>
                  <tr>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>B</td>
                    <td>(-) PPN Masukan Kreditable</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(sptData.ppn_masukan_kreditable || 0)}</td>
                  </tr>
                  <tr>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>C</td>
                    <td>PPN Masukan Non-Kreditable</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(sptData.ppn_masukan_non_kreditable || 0)}</td>
                  </tr>
                  <tr style={{ fontWeight: 700, background: '#f9fafb' }}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>D</td>
                    <td>PPN Terutang (A - B)</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', color: Number(sptData.ppn_terutang || 0) > 0 ? '#dc2626' : '#16a34a' }}>
                      {formatRupiah(sptData.ppn_terutang || 0)}
                    </td>
                  </tr>
                  {Number(sptData.ppn_lebih_bayar || 0) > 0 && (
                    <tr style={{ fontWeight: 700 }}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>E</td>
                      <td>PPN Lebih Bayar</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', color: '#16a34a' }}>{formatRupiah(sptData.ppn_lebih_bayar)}</td>
                    </tr>
                  )}
                  {Number(sptData.jumlah_setoran || 0) > 0 && (
                    <tr style={{ fontWeight: 700, background: '#eff6ff' }}>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>F</td>
                      <td>Jumlah Setoran</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', color: '#2563eb' }}>{formatRupiah(sptData.jumlah_setoran)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 11, color: 'var(--text-faint)', display: 'flex', justifyContent: 'space-between' }}>
                <span>SPT ID: {sptData.id}</span>
                <span>Dibuat: {sptData.created_at ? new Date(sptData.created_at).toLocaleString('id-ID') : '-'}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
