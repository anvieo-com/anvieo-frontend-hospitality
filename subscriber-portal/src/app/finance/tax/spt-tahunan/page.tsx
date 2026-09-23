'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText, RefreshCw, Loader2, CheckCircle, AlertCircle,
  TrendingUp, TrendingDown, Calculator, X, Save, Plus, Trash2, Edit2,
  Download, Send, FileCheck, ChevronRight
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));

interface CommercialData {
  revenue: number;
  cogs: number;
  gross_profit: number;
  operating_expenses: number;
  operating_income: number;
  other_income_expense: number;
  income_before_tax: number;
  income_tax: number;
  net_income: number;
}

interface FiscalItem {
  item_code: string;
  item_name: string;
  amount: number;
  category: string;
  description: string;
}

interface FiscalReconciliation {
  laba_komersial: number;
  fiskal_additions: FiscalItem[];
  fiskal_deductions: FiscalItem[];
  total_additions: number;
  total_deductions: number;
  laba_fiskal: number;
}

interface TaxCalculation {
  laba_fiskal: number;
  tarif_pph: number;
  pph_terutang: number;
  kredit_pajak: {
    pph_21: number;
    pph_23: number;
    pph_4_2: number;
    pph_25: number;
    total_kredit: number;
  };
  pph_29_kurang_lebih_bayar: number;
}

interface Lampiran {
  id: string;
  code: string;
  name: string;
  status: 'draft' | 'generated' | 'submitted';
  record_count: number;
}

interface SPTData {
  year: number;
  status: 'draft' | 'generated' | 'submitted';
  commercial: CommercialData;
  fiscal_reconciliation: FiscalReconciliation;
  tax_calculation: TaxCalculation;
  lampiran: Lampiran[];
}

const STATUS_BADGE: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  generated: { bg: '#dbeafe', color: '#2563eb', label: 'Generated' },
  submitted: { bg: '#dcfce7', color: '#16a34a', label: 'Submitted' },
};

export default function SPTTahunanPage() {
  const { canCreate, canUpdate } = usePerm('/finance/tax/spt-tahunan');
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState<SPTData | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [showKoreksi, setShowKoreksi] = useState(false);
  const [koreksiItems, setKoreksiItems] = useState<FiscalItem[]>([]);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/finance/tax/spt-tahunan/${year}`);
      setData(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data SPT', false); }
    finally { setLoading(false); }
  }, [year]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleGenerate = async () => {
    setSaving(true);
    try {
      await api.post(`/finance/tax/spt-tahunan/${year}/generate`);
      fetchData();
      notify('SPT Tahunan berhasil di-generate');
    } catch (e: any) { notify(e?.message || 'Gagal generate SPT', false); }
    finally { setSaving(false); }
  };

  const handleExportDJP = async () => {
    setSaving(true);
    try {
      const res = await api.get(`/finance/tax/spt-tahunan/${year}/export-djp`, { responseType: 'blob' } as any);
      const blob = new Blob([res.data || res], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SPT_Tahunan_${year}_DJP.zip`;
      a.click();
      URL.revokeObjectURL(url);
      notify('File format DJP berhasil di-export');
    } catch (e: any) { notify(e?.message || 'Gagal export format DJP', false); }
    finally { setSaving(false); }
  };

  const handleSubmit = async () => {
    if (!confirm(`Submit SPT Tahunan ${year}? Pastikan semua data sudah benar.`)) return;
    setSaving(true);
    try {
      await api.post(`/finance/tax/spt-tahunan/${year}/submit`);
      fetchData();
      notify('SPT Tahunan berhasil di-submit');
    } catch (e: any) { notify(e?.message || 'Gagal submit SPT', false); }
    finally { setSaving(false); }
  };

  const openKoreksi = () => {
    const additions = data?.fiscal_reconciliation?.fiskal_additions || [];
    const deductions = data?.fiscal_reconciliation?.fiskal_deductions || [];
    setKoreksiItems([...additions, ...deductions].length > 0 ? [...additions, ...deductions] : [
      { item_code: '', item_name: '', amount: 0, category: 'addition', description: '' },
    ]);
    setShowKoreksi(true);
  };

  const updateKoreksiItem = (idx: number, field: keyof FiscalItem, value: any) => {
    const updated = [...koreksiItems];
    updated[idx] = { ...updated[idx], [field]: value };
    setKoreksiItems(updated);
  };

  const addKoreksiItem = () => {
    setKoreksiItems([...koreksiItems, { item_code: '', item_name: '', amount: 0, category: 'addition', description: '' }]);
  };

  const removeKoreksiItem = (idx: number) => {
    if (koreksiItems.length <= 1) { notify('Minimal 1 item', false); return; }
    setKoreksiItems(koreksiItems.filter((_, i) => i !== idx));
  };

  const handleSaveKoreksi = async () => {
    const validItems = koreksiItems.filter(i => i.item_code && i.item_name);
    if (validItems.length === 0) { notify('Minimal 1 item dengan kode dan nama', false); return; }
    setSaving(true);
    try {
      await api.put(`/finance/tax/spt-tahunan/${year}/koreksi`, validItems);
      setShowKoreksi(false);
      fetchData();
      notify('Koreksi fiskal berhasil disimpan');
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan koreksi', false); }
    finally { setSaving(false); }
  };

  const comm = data?.commercial;
  const fiscal = data?.fiscal_reconciliation;
  const tax = data?.tax_calculation;
  const kurangBayar = (tax?.pph_29_kurang_lebih_bayar || 0) > 0;
  const statusBadge = STATUS_BADGE[data?.status || 'draft'] || STATUS_BADGE.draft;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data SPT Tahunan..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            SPT Tahunan
            {data && (
              <span style={{ padding: '3px 10px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: statusBadge.bg, color: statusBadge.color }}>
                {statusBadge.label}
              </span>
            )}
          </div>
          <div className="erp-topbar-sub">Surat Pemberitahuan Tahunan Pajak Penghasilan Badan</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div className="erp-field" style={{ margin: 0 }}>
            <input className="erp-input" type="number" style={{ width: 100 }} value={year} onChange={e => setYear(parseInt(e.target.value) || new Date().getFullYear())} />
          </div>
          <button className="erp-btn" onClick={fetchData} disabled={loading}><RefreshCw size={14} /></button>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={handleGenerate} disabled={saving}>
              {saving ? <Loader2 size={14} className="erp-spin" /> : <FileText size={14} />} Generate SPT
            </button>
          )}
          {canUpdate && data && (
            <>
              <button className="erp-btn" onClick={openKoreksi} disabled={saving} style={{ background: '#fffbeb', color: '#d97706', border: '1px solid #fde68a' }}>
                <Edit2 size={14} /> Koreksi
              </button>
              <button className="erp-btn" onClick={handleExportDJP} disabled={saving} style={{ background: '#dbeafe', color: '#2563eb', border: '1px solid #bfdbfe' }}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Download size={14} />} Export DJP
              </button>
              {data.status !== 'submitted' && (
                <button className="erp-btn" onClick={handleSubmit} disabled={saving} style={{ background: '#dcfce7', color: '#16a34a', border: '1px solid #86efac' }}>
                  {saving ? <Loader2 size={14} className="erp-spin" /> : <Send size={14} />} Submit
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {!data && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <FileText size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih tahun dan klik Generate SPT atau muat data yang sudah ada.</p>
          </div>
        )}

        {data && (
          <>
            <div className="erp-card" style={{ marginBottom: 16 }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#2563eb', display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={16} /> Laba Komersial
              </div>
              <table className="erp-table">
                <thead><tr><th>Komponen</th><th style={{ textAlign: 'right' }}>Amount (Rp)</th></tr></thead>
                <tbody>
                  <tr><td>Pendapatan (Revenue)</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(comm?.revenue || 0)}</td></tr>
                  <tr><td>(-) Harga Pokok Penjualan (COGS)</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>({fmt(comm?.cogs || 0)})</td></tr>
                  <tr style={{ fontWeight: 700, background: '#f0fdf4' }}><td>Laba Kotor (Gross Profit)</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(comm?.gross_profit || 0)}</td></tr>
                  <tr><td>(-) Beban Operasional (Operating Expenses)</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>({fmt(comm?.operating_expenses || 0)})</td></tr>
                  <tr style={{ fontWeight: 700, background: '#f8fafc' }}><td>Laba Operasional (Operating Income)</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(comm?.operating_income || 0)}</td></tr>
                  <tr><td>Pendapatan/Beban Lain-lain (Other Income/Expense)</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(comm?.other_income_expense || 0)}</td></tr>
                  <tr style={{ fontWeight: 700, background: '#eff6ff' }}><td>Laba Sebelum Pajak (Income Before Tax)</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#2563eb' }}>{fmt(comm?.income_before_tax || 0)}</td></tr>
                  <tr><td>(-) Pajak Penghasilan (Income Tax)</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>({fmt(comm?.income_tax || 0)})</td></tr>
                  <tr style={{ fontWeight: 800, background: comm && comm.net_income >= 0 ? '#f0fdf4' : '#fef2f2' }}>
                    <td style={{ fontSize: 13 }}>LABA BERSIH (Net Income)</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 14, color: comm && comm.net_income >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(comm?.net_income || 0)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="erp-card" style={{ marginBottom: 16 }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Calculator size={16} /> Rekonsiliasi Fiskal
                </div>
                {canUpdate && (
                  <button className="erp-btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={openKoreksi}>
                    <Edit2 size={12} /> Input Koreksi Fiskal
                  </button>
                )}
              </div>
              <table className="erp-table">
                <thead><tr><th>Komponen</th><th style={{ textAlign: 'right' }}>Amount (Rp)</th></tr></thead>
                <tbody>
                  <tr style={{ fontWeight: 600 }}><td>Laba Komersial</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(fiscal?.laba_komersial || 0)}</td></tr>
                  <tr><td colSpan={2} style={{ fontWeight: 700, background: '#fffbeb', fontSize: 12, padding: '8px 10px' }}>(+) Koreksi Positif</td></tr>
                  {(fiscal?.fiskal_additions || []).length === 0 ? (
                    <tr><td style={{ paddingLeft: 24, color: 'var(--text-faint)', fontSize: 11 }}>Tidak ada koreksi positif</td><td></td></tr>
                  ) : (fiscal?.fiskal_additions || []).map((item, idx) => (
                    <tr key={`add-${idx}`}>
                      <td style={{ paddingLeft: 24, fontSize: 12 }}>{item.item_code} - {item.item_name}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>+ {fmt(item.amount)}</td>
                    </tr>
                  ))}
                  <tr style={{ fontWeight: 600, background: '#f0fdf4' }}>
                    <td style={{ paddingLeft: 24 }}>Total Koreksi Positif</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>+ {fmt(fiscal?.total_additions || 0)}</td>
                  </tr>
                  <tr><td colSpan={2} style={{ fontWeight: 700, background: '#fef2f2', fontSize: 12, padding: '8px 10px' }}>(-) Koreksi Negatif</td></tr>
                  {(fiscal?.fiskal_deductions || []).length === 0 ? (
                    <tr><td style={{ paddingLeft: 24, color: 'var(--text-faint)', fontSize: 11 }}>Tidak ada koreksi negatif</td><td></td></tr>
                  ) : (fiscal?.fiskal_deductions || []).map((item, idx) => (
                    <tr key={`ded-${idx}`}>
                      <td style={{ paddingLeft: 24, fontSize: 12 }}>{item.item_code} - {item.item_name}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>- {fmt(item.amount)}</td>
                    </tr>
                  ))}
                  <tr style={{ fontWeight: 600, background: '#fef2f2' }}>
                    <td style={{ paddingLeft: 24 }}>Total Koreksi Negatif</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#dc2626' }}>- {fmt(fiscal?.total_deductions || 0)}</td>
                  </tr>
                  <tr style={{ fontWeight: 800, background: '#eff6ff' }}>
                    <td style={{ fontSize: 13 }}>LABA FISKAL</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 14, color: '#2563eb' }}>{fmt(fiscal?.laba_fiskal || 0)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="erp-card" style={{ marginBottom: 16 }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#7c3aed', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calculator size={16} /> Perhitungan PPh Badan
              </div>
              <table className="erp-table">
                <thead><tr><th>Komponen</th><th style={{ textAlign: 'right' }}>Amount (Rp)</th></tr></thead>
                <tbody>
                  <tr style={{ fontWeight: 600 }}><td>Laba Fiskal</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(tax?.laba_fiskal || 0)}</td></tr>
                  <tr><td>Tarif PPh Badan</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{tax?.tarif_pph || 22}%</td></tr>
                  <tr style={{ fontWeight: 700, background: '#faf5ff' }}><td>PPh Terutang</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#7c3aed' }}>{fmt(tax?.pph_terutang || 0)}</td></tr>
                  <tr><td colSpan={2} style={{ fontWeight: 700, background: '#f0fdf4', fontSize: 12, padding: '8px 10px' }}>(-) Kredit Pajak</td></tr>
                  <tr><td style={{ paddingLeft: 24, fontSize: 12 }}>PPh 21</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(tax?.kredit_pajak?.pph_21 || 0)}</td></tr>
                  <tr><td style={{ paddingLeft: 24, fontSize: 12 }}>PPh 23</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(tax?.kredit_pajak?.pph_23 || 0)}</td></tr>
                  <tr><td style={{ paddingLeft: 24, fontSize: 12 }}>PPh 4(2)</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(tax?.kredit_pajak?.pph_4_2 || 0)}</td></tr>
                  <tr><td style={{ paddingLeft: 24, fontSize: 12 }}>PPh 25</td><td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(tax?.kredit_pajak?.pph_25 || 0)}</td></tr>
                  <tr style={{ fontWeight: 600, background: '#f0fdf4' }}>
                    <td style={{ paddingLeft: 24 }}>Total Kredit Pajak</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(tax?.kredit_pajak?.total_kredit || 0)}</td>
                  </tr>
                  <tr style={{ fontWeight: 800, background: kurangBayar ? '#fef2f2' : '#f0fdf4' }}>
                    <td style={{ fontSize: 13 }}>PPh 29 Kurang/Lebih Bayar</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 14, color: kurangBayar ? '#dc2626' : '#16a34a' }}>
                      {kurangBayar ? '' : '+'}{fmt(tax?.pph_29_kurang_lebih_bayar || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
              <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', background: kurangBayar ? '#fef2f2' : '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                {kurangBayar ? <AlertCircle size={16} color="#dc2626" /> : <CheckCircle size={16} color="#16a34a" />}
                <span style={{ fontWeight: 700, fontSize: 14, color: kurangBayar ? '#dc2626' : '#16a34a' }}>
                  {kurangBayar ? 'KURANG BAYAR' : 'LEBIH BAYAR'}: Rp {fmt(Math.abs(tax?.pph_29_kurang_lebih_bayar || 0))}
                </span>
              </div>
            </div>

            <div className="erp-card" style={{ marginBottom: 16 }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color: '#0d9488', display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileCheck size={16} /> Lampiran Summary
              </div>
              <div style={{ padding: 16 }}>
                {(data.lampiran || []).length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                    <FileText size={32} style={{ opacity: 0.15, marginBottom: 8 }} />
                    <p style={{ fontSize: 13 }}>Belum ada lampiran. Generate SPT terlebih dahulu.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {data.lampiran.map(lamp => {
                      const lampBadge = STATUS_BADGE[lamp.status] || STATUS_BADGE.draft;
                      return (
                        <div key={lamp.id} style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '10px 14px', borderRadius: 8,
                          background: '#f8fafc', border: '1px solid var(--border)',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{
                              width: 36, height: 36, borderRadius: 8,
                              background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                              <FileText size={18} color="#0d9488" />
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: 13 }}>{lamp.code} - {lamp.name}</div>
                              <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{lamp.record_count} record</div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: lampBadge.bg, color: lampBadge.color }}>
                              {lampBadge.label}
                            </span>
                            <ChevronRight size={14} color="var(--text-faint)" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {showKoreksi && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowKoreksi(false)}>
          <div className="erp-drawer" style={{ width: 720 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Input Koreksi Fiskal</span>
              <button className="erp-btn-icon" onClick={() => setShowKoreksi(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <p style={{ fontSize: 12, color: 'var(--text-faint)', marginBottom: 16 }}>
                Tambahkan item koreksi positif (penambah laba fiskal) atau negatif (pengurang laba fiskal).
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                <button className="erp-btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={addKoreksiItem}><Plus size={12} /> Tambah Item</button>
              </div>
              <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc' }}>
                      <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)', width: 90 }}>Kode</th>
                      <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Nama Item</th>
                      <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)', width: 110 }}>Kategori</th>
                      <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 130 }}>Amount</th>
                      <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid var(--border)', width: 40 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {koreksiItems.map((item, idx) => (
                      <tr key={idx}>
                        <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                          <input className="erp-input" style={{ fontSize: 11 }} value={item.item_code} onChange={e => updateKoreksiItem(idx, 'item_code', e.target.value)} placeholder="Kode" />
                        </td>
                        <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                          <input className="erp-input" style={{ fontSize: 11 }} value={item.item_name} onChange={e => updateKoreksiItem(idx, 'item_name', e.target.value)} placeholder="Nama item" />
                        </td>
                        <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                          <select className="erp-select" style={{ fontSize: 11 }} value={item.category} onChange={e => updateKoreksiItem(idx, 'category', e.target.value)}>
                            <option value="addition">Positif (+)</option>
                            <option value="deduction">Negatif (-)</option>
                          </select>
                        </td>
                        <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                          <input className="erp-input" style={{ textAlign: 'right', fontSize: 11 }} type="number" min={0} value={item.amount} onChange={e => updateKoreksiItem(idx, 'amount', parseFloat(e.target.value) || 0)} />
                        </td>
                        <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)', textAlign: 'center' }}>
                          <button className="erp-btn-icon" onClick={() => removeKoreksiItem(idx)}><Trash2 size={12} color="var(--danger)" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowKoreksi(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSaveKoreksi} disabled={saving}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan Koreksi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
