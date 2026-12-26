'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  TrendingUp,
  Target,
  Briefcase,
  Building,
  Download,
  AlertCircle,
  BarChart2,
  Calendar,
  CheckCircle2,
  PieChart,
} from 'lucide-react';

const fmtIDR = (val?: number | string | null) => {
  if (val === null || val === undefined) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(val));
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export default function CrmDashboardPage() {
  const { can, hasCode } = useCrmPerm('leads');
  const canExportReport = hasCode('crm.reports.export');

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/dashboard');
      setData(res?.data || res || {});
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat dashboard CRM', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleExportGMReport = async () => {
    setExporting(true);
    try {
      // In browser, navigate or window.open export stream
      window.open('/api/v1/crm/gm-report/export', '_blank');
      notify('Laporan GM berhasil diunduh');
    } catch (err: any) {
      notify(err?.message || 'Gagal mengekspor laporan GM', false);
    } finally {
      setExporting(false);
    }
  };

  const kpis = data?.kpi || {};
  const rawPacing = data?.pacing || data?.hospitality_pacing;
  const pacing: any[] = Array.isArray(rawPacing)
    ? rawPacing
    : Array.isArray(rawPacing?.monthly)
    ? rawPacing.monthly
    : [];
  const rawStages = data?.by_stage || data?.by_pipeline_stage;
  const stages: any[] = Array.isArray(rawStages) ? rawStages : [];
  const rawBUs = data?.by_business_unit;
  const businessUnits: any[] = Array.isArray(rawBUs) ? rawBUs : [];

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Executive Dashboard..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}
        >
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">CRM Executive Dashboard</div>
          <div className="erp-topbar-sub">
            Pemantauan performa penjualan hospitality, target tahunan, dan pacing realisasi folio
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {canExportReport && (
            <button
              type="button"
              className="erp-btn"
              onClick={handleExportGMReport}
              disabled={exporting}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Download size={14} />
              {exporting ? 'Mengekspor...' : 'Ekspor GM Report (Excel)'}
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* KPI Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 16,
            marginBottom: 20,
          }}
        >
          {/* Annual Target */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-faint)', textTransform: 'uppercase', fontWeight: 600 }}>
                Target Tahunan
              </span>
              <Target size={18} style={{ color: 'var(--brand, #2563eb)' }} />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-main)', marginTop: 8 }}>
              {fmtIDR(kpis.annual_target)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 4 }}>
              Target revenue konsolidasi {data?.fiscal_year || new Date().getFullYear()}
            </div>
          </div>

          {/* CRM Won Deals */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-faint)', textTransform: 'uppercase', fontWeight: 600 }}>
                CRM Won Revenue
              </span>
              <CheckCircle2 size={18} style={{ color: '#16a34a' }} />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#16a34a', marginTop: 8 }}>
              {fmtIDR(kpis.total_won_revenue)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 4 }}>
              Pencapaian: <strong>{Number(kpis.target_achievement_percent || 0).toFixed(1)}%</strong>
            </div>
          </div>

          {/* Hospitality Realized */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-faint)', textTransform: 'uppercase', fontWeight: 600 }}>
                Hospitality Realized
              </span>
              <Building size={18} style={{ color: '#0891b2' }} />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#0891b2', marginTop: 8 }}>
              {fmtIDR(kpis.total_realized_revenue)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 4 }}>
              Realisasi operasional Front Desk & Banquet
            </div>
          </div>

          {/* Active Pipeline */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--text-faint)', textTransform: 'uppercase', fontWeight: 600 }}>
                Active Deals Pipeline
              </span>
              <Briefcase size={18} style={{ color: '#d97706' }} />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-main)', marginTop: 8 }}>
              {fmtIDR(kpis.active_pipeline_value)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 4 }}>
              {kpis.total_open_leads || 0} prospek aktif sedang berjalan
            </div>
          </div>
        </div>

        {/* Realization Pacing & Discrepancy Warnings */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20, marginBottom: 20 }}>
          {/* Hospitality Realized Pacing */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <BarChart2 size={18} style={{ color: 'var(--brand, #2563eb)' }} />
              <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-main)' }}>
                Realisasi Bulanan vs Target
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {pacing.map((p: any) => {
                const target = Number(p.target || 0);
                const won = Number(p.won || 0);
                const pct = target > 0 ? (won / target) * 100 : 0;
                return (
                  <div key={p.month} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{MONTHS[(p.calendar_month || p.month) - 1]}</span>
                      <span style={{ color: 'var(--text-sub)' }}>
                        {fmtIDR(won)} / {fmtIDR(target)} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div style={{ width: '100%', height: 6, background: 'var(--border, #e2e8f0)', borderRadius: 3, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.min(100, pct)}%`,
                          height: '100%',
                          background: pct >= 100 ? '#16a34a' : pct >= 70 ? '#d97706' : '#2563eb',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
              {(!Array.isArray(pacing) || pacing.length === 0) && (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-faint)', fontSize: 13 }}>
                  Belum ada data target pacing tahun ini.
                </div>
              )}
            </div>
          </div>

          {/* Breakdown by Business Unit */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <PieChart size={18} style={{ color: '#7c3aed' }} />
              <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-main)' }}>
                Distribusi Nilai Pipeline per Unit Bisnis
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(Array.isArray(businessUnits) ? businessUnits : []).map((bu: any) => (
                <div
                  key={bu.business_unit}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-hover)',
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: 13, textTransform: 'capitalize' }}>
                    {bu.business_unit || 'Umum'}
                  </span>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                      {fmtIDR(bu.total_value || bu.value)}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{bu.count ?? bu.total_deals ?? 0} prospek</div>
                  </div>
                </div>
              ))}
              {(!Array.isArray(businessUnits) || businessUnits.length === 0) && (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-faint)', fontSize: 13 }}>
                  Tidak ada prospek aktif untuk ditampilkan.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Deals by Pipeline Stage */}
        <div className="erp-card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-main)', marginBottom: 12 }}>
            Progres Deals Menurut Tahapan Pipeline
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
            {(Array.isArray(stages) ? stages : []).map((st: any) => (
              <div
                key={st.stage_id || st.stage_name}
                style={{
                  padding: 12,
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                }}
              >
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{st.stage_name}</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)', marginTop: 4 }}>
                  {st.count}
                </div>
                <div style={{ fontSize: 12, color: '#16a34a', fontWeight: 600, marginTop: 2 }}>
                  {fmtIDR(st.total_value || st.value)}
                </div>
              </div>
            ))}
            {(!Array.isArray(stages) || stages.length === 0) && (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-faint)', fontSize: 13, gridColumn: '1 / -1' }}>
                Tidak ada data tahapan pipeline.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
