'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  TrendingUp, Sparkles, RefreshCw, Calculator, DollarSign,
  AlertCircle, CheckCircle2, FileText, ChevronRight, X,
  ArrowRight, PieChart, ShieldCheck, Layers, BookOpen, Loader2, Save
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface ProjectRecognitionSummary {
  id: string; project_code: string; project_name: string; customer_name: string;
  contract_value: number; estimated_total_cost: number; actual_cost: number;
  progress_percent: number; revenue_recognized: number; unrecognized_revenue: number; status: string;
}

interface RecognitionHistoryItem {
  id: string; project_id: string; project_code?: string; project_name?: string;
  recognition_date: string; period_description: string; progress_percent: number;
  cumulative_revenue: number; previously_recognized: number; revenue_this_period: number;
  cost_to_date: number; estimated_total_cost: number; status: string;
}

const STATUS_BADGES: Record<string, { bg: string; color: string }> = {
  Posted: { bg: '#d1fae5', color: '#059669' },
  Draft: { bg: '#f1f5f9', color: '#475569' },
  Submitted: { bg: '#fef3c7', color: '#d97706' },
};

function StatusChip({ status }: { status: string }) {
  const s = STATUS_BADGES[status] || { bg: '#f1f5f9', color: '#475569' };
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>{status}</span>;
}

export default function RevenueRecognitionPage() {
  const { canCreate, canRead } = usePerm('/project/revenue');

  const [projects, setProjects] = useState<ProjectRecognitionSummary[]>([]);
  const [history, setHistory] = useState<RecognitionHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const [showDrawer, setShowDrawer] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectRecognitionSummary | null>(null);
  const [calcPreview, setCalcPreview] = useState<any>(null);
  const [periodDescription, setPeriodDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, histRes] = await Promise.all([
        api.get('/project/list?limit=100'),
        api.get('/project/revenue/history'),
      ]);
      if (projRes.success && projRes.data) {
        const mapped = projRes.data.map((p: any) => ({
          id: p.id, project_code: p.project_code, project_name: p.project_name,
          customer_name: p.customer_name || '-', contract_value: p.contract_value || 0,
          estimated_total_cost: p.estimated_total_cost || 0, actual_cost: p.actual_cost || 0,
          progress_percent: p.progress_percent || 0, revenue_recognized: p.revenue_recognized || 0,
          unrecognized_revenue: Math.max(0, (p.contract_value || 0) - (p.revenue_recognized || 0)),
          status: p.status,
        }));
        setProjects(mapped);
      }
      if (histRes.success && histRes.data) setHistory(histRes.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openRecognitionDrawer = async (project: ProjectRecognitionSummary) => {
    setSelectedProject(project);
    setPeriodDescription(`Periode ${new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })} (Progres ${project.progress_percent}%)`);
    setCalcPreview(null);
    setShowDrawer(true);
    try {
      const res = await api.post('/project/revenue/calculate', {
        project_id: project.id,
        recognition_date: new Date().toISOString().split('T')[0],
        period_description: `Periode ${new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`,
      });
      if (res.success) setCalcPreview(res.data);
    } catch (err: any) { notify(err?.message || 'Gagal menghitung PSAK 72', false); }
  };

  const handlePostRecognition = async () => {
    if (!selectedProject) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/project/list/${selectedProject.id}/revenue-recognition`, {
        recognition_date: new Date().toISOString().split('T')[0],
        period_description: periodDescription,
      });
      if (res.success) { setShowDrawer(false); notify('Pengakuan pendapatan PSAK 72 berhasil diposting'); fetchData(); }
    } catch (err: any) { notify(err?.message || 'Gagal posting pengakuan pendapatan', false); }
    finally { setSubmitting(false); }
  };

  const totalContract = projects.reduce((acc, p) => acc + p.contract_value, 0);
  const totalRecognized = projects.reduce((acc, p) => acc + p.revenue_recognized, 0);
  const totalUnrecognized = projects.reduce((acc, p) => acc + p.unrecognized_revenue, 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data PSAK 72..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(5,150,105,0.1)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><TrendingUp size={20} /></div>
          <div>
            <h1 className="erp-topbar-title">Pengakuan Pendapatan (PSAK 72 / IFRS 15)</h1>
            <p className="erp-topbar-sub">Perhitungan otomatis persentase penyelesaian & integrasi jurnal akuntansi</p>
          </div>
        </div>
        <button onClick={fetchData} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={14} className={loading ? 'erp-spin' : ''} /><span>Refresh</span>
        </button>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
          <div className="erp-card" style={{ padding: 20, background: 'linear-gradient(to right, rgba(16,185,129,0.08), transparent)', border: '1px solid rgba(16,185,129,0.3)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: '#059669', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><BookOpen size={22} /></div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ fontSize: 13, fontWeight: 700, color: '#059669', margin: 0 }}>Prinsip PSAK 72 (Input Method)</h3>
                <p style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.6, margin: 0, maxWidth: 600 }}>
                  Pendapatan diakui sepanjang waktu: <strong style={{ color: '#2563eb' }}>Progres = (Biaya Aktual / Estimasi Total Biaya) × 100%</strong>
                  {' → '}<strong style={{ color: '#059669' }}>Pendapatan Diakui = Progres × Nilai Kontrak - Sebelumnya</strong>
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            {[
              { label: 'Total Nilai Kontrak', value: formatIDR(totalContract), color: '#2563eb', icon: <DollarSign size={20} /> },
              { label: 'Pendapatan Diakui', value: formatIDR(totalRecognized), color: '#059669', icon: <TrendingUp size={20} /> },
              { label: 'Sisa Pengakuan', value: formatIDR(totalUnrecognized), color: '#4f46e5', icon: <PieChart size={20} /> },
            ].map((kpi, i) => (
              <div key={i} className="erp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8' }}>{kpi.label}</span>
                  <h4 style={{ fontSize: 16, fontWeight: 700, marginTop: 4, color: kpi.color, fontFamily: 'monospace' }}>{kpi.value}</h4>
                </div>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: `${kpi.color}15`, color: kpi.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{kpi.icon}</div>
              </div>
            ))}
          </div>

          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div className="erp-card-header">
              <div className="erp-card-label"><Calculator size={15} style={{ color: '#2563eb' }} /><span>Kalkulasi & Status Pengakuan Pendapatan per Proyek</span></div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead><tr><th>Proyek & Klien</th><th>Nilai Kontrak</th><th>Estimasi Biaya</th><th>Biaya Aktual</th><th>Progres</th><th>Revenue Diakui</th><th>Sisa Belum Diakui</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <Link href={`/project/list/${p.id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none', fontSize: 12 }}>{p.project_code} - {p.project_name}</Link>
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>{p.customer_name}</span>
                        </div>
                      </td>
                      <td><strong>{formatIDR(p.contract_value)}</strong></td>
                      <td>{formatIDR(p.estimated_total_cost)}</td>
                      <td><span style={{ color: '#d97706', fontWeight: 600 }}>{formatIDR(p.actual_cost)}</span></td>
                      <td>
                        <div style={{ width: 110 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', marginBottom: 4 }}>{p.progress_percent}%</div>
                          <div style={{ width: '100%', height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(100, p.progress_percent)}%`, height: '100%', background: '#2563eb', borderRadius: 3 }} />
                          </div>
                        </div>
                      </td>
                      <td><strong style={{ color: '#059669' }}>{formatIDR(p.revenue_recognized)}</strong></td>
                      <td><span style={{ color: '#94a3b8' }}>{formatIDR(p.unrecognized_revenue)}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        {canCreate && (
                          <button onClick={() => openRecognitionDrawer(p)} className="erp-btn" style={{ fontSize: 11, fontWeight: 600, background: '#059669', color: '#fff', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Sparkles size={13} /><span>Kalkulasi PSAK 72</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div className="erp-card-header">
              <div className="erp-card-label"><FileText size={15} style={{ color: '#059669' }} /><span>Riwayat Posting Pengakuan Pendapatan</span></div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead><tr><th>Tanggal</th><th>Periode</th><th>Progres</th><th>Biaya s/d Saat Ini</th><th>Pendapatan Kumulatif</th><th>Diakui Periode Ini</th><th>Status</th></tr></thead>
                <tbody>
                  {history.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: 48, color: '#94a3b8' }}>Belum ada riwayat posting PSAK 72</td></tr>
                  ) : (
                    history.map((rec) => (
                      <tr key={rec.id}>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{rec.recognition_date}</td>
                        <td style={{ fontWeight: 600 }}>{rec.period_description}</td>
                        <td><span style={{ fontWeight: 700, color: '#2563eb' }}>{rec.progress_percent}%</span></td>
                        <td>{formatIDR(rec.cost_to_date)}</td>
                        <td>{formatIDR(rec.cumulative_revenue)}</td>
                        <td style={{ fontWeight: 700, color: '#059669' }}>+{formatIDR(rec.revenue_this_period)}</td>
                        <td><StatusChip status={rec.status} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* DRAWER: RECOGNITION */}
      {showDrawer && selectedProject && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowDrawer(false)}>
          <div className="erp-drawer erp-drawer-half" onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div>
                <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Kalkulasi PSAK 72: {selectedProject.project_code}</span>
                <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{selectedProject.project_name}</p>
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-field">
                <label className="erp-label">Keterangan Periode Pengakuan *</label>
                <input type="text" required value={periodDescription} onChange={e => setPeriodDescription(e.target.value)} className="erp-input" />
              </div>
              {calcPreview ? (
                <div style={{ padding: 16, borderRadius: 8, background: 'var(--bg-page, #f8fafc)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>Rincian Perhitungan Input Method:</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                    {[
                      { label: 'Nilai Kontrak Total', value: formatIDR(calcPreview.contract_value) },
                      { label: 'Biaya Aktual Terjadi', value: formatIDR(calcPreview.cost_to_date) },
                      { label: 'Estimasi Total Biaya', value: formatIDR(calcPreview.estimated_total_cost) },
                      { label: 'Persentase Progres', value: `${calcPreview.progress_percent}%`, color: '#2563eb' },
                      { label: 'Pendapatan Kumulatif Layak', value: formatIDR(calcPreview.cumulative_revenue) },
                      { label: 'Diakui Periode Sebelumnya', value: formatIDR(calcPreview.previously_recognized), color: '#94a3b8' },
                    ].map((item, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', ...(i === 5 ? { paddingTop: 8, borderTop: '1px solid var(--border)', fontWeight: 700, fontSize: 13, color: '#059669' } : {}) }}>
                        <span style={{ color: '#94a3b8' }}>{item.label}:</span>
                        <strong style={{ fontFamily: 'monospace', color: item.color }}>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                  <div style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                    <span style={{ fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: 6 }}>Draft Jurnal Akuntansi:</span>
                    <div style={{ background: 'var(--surface)', padding: 10, borderRadius: 8, border: '1px solid var(--border)', fontFamily: 'monospace', fontSize: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2563eb' }}>
                        <span>(Dr) 1-1300 Piutang Belum Ditagih</span><span>{formatIDR(calcPreview.revenue_this_period)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', paddingLeft: 16 }}>
                        <span>(Cr) 4-1000 Pendapatan Proyek</span><span>{formatIDR(calcPreview.revenue_this_period)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 32, fontSize: 12, color: '#94a3b8' }}>
                  <Loader2 size={20} className="erp-spin" style={{ color: '#059669', margin: '0 auto 8px', display: 'block' }} />
                  <span>Menghitung formula PSAK 72...</span>
                </div>
              )}
            </div>
            <div className="erp-drawer-footer">
              <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)}>Batal</button>
              <button disabled={submitting || !calcPreview} onClick={handlePostRecognition} className="erp-btn" style={{ background: '#059669', color: '#fff', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                {submitting ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />}
                <span>Posting Pengakuan Pendapatan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
