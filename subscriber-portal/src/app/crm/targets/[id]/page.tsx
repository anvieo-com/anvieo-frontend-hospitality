'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import TargetBreakdownMatrix, { MonthlyTargetRow } from '@/components/crm/TargetBreakdownMatrix';
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  RefreshCw,
  Users,
  Target,
  FileSpreadsheet,
  AlertTriangle,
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

export default function TargetPlanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = React.use(params);
  const planId = unwrappedParams.id;

  const { can, canManage, hasCode } = useCrmPerm('targets');
  const canExportReport = hasCode('crm.reports.export');

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [plan, setPlan] = useState<any>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyTargetRow[]>([]);
  const [allocations, setAllocations] = useState<any[]>([]);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchPlanDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/targets/plans/${planId}`);
      const data = res?.data || res || {};
      setPlan(data);
      setMonthlyData(data.monthly_targets || []);
      setAllocations(data.allocations || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat detail target', false);
    } finally {
      setLoading(false);
    }
  }, [planId]);

  useEffect(() => {
    fetchPlanDetail();
  }, [fetchPlanDetail]);

  const handleSyncRealized = async () => {
    setSyncing(true);
    try {
      const res = await api.post(`/crm/targets/plans/${planId}/sync-realized`);
      notify('Realisasi operasional Front Desk & Banquet berhasil disinkronkan');
      fetchPlanDetail();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyinkronkan realisasi operasional', false);
    } finally {
      setSyncing(false);
    }
  };

  const handleExportXLSX = () => {
    window.open(`/api/v1/crm/targets/plans/${planId}/export`, '_blank');
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Rincian Target..." />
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/targets" className="erp-btn-icon" aria-label="Kembali">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="erp-topbar-title">{plan?.name || 'Detail Target Penjualan'}</div>
            <div className="erp-topbar-sub">
              Kode: {plan?.plan_code} &bull; Tahun Fiskal: {plan?.fiscal_year} &bull; Unit:{' '}
              {plan?.business_unit || 'Semua Unit'}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canManage && (
            <button
              type="button"
              className="erp-btn"
              onClick={handleSyncRealized}
              disabled={syncing}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Menyinkronkan...' : 'Sinkron Realisasi Folio'}
            </button>
          )}
          {canExportReport && (
            <button
              type="button"
              className="erp-btn"
              onClick={handleExportXLSX}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <FileSpreadsheet size={14} /> Ekspor Excel
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* Breakdown Matrix Component */}
        <div style={{ marginBottom: 24 }}>
          <TargetBreakdownMatrix
            monthlyData={monthlyData}
            totalAnnualTarget={plan?.total_annual_revenue_target}
            currencyCode={plan?.currency_code || 'IDR'}
            canEdit={canManage}
          />
        </div>

        {/* Team / Rep Allocations Table */}
        <div className="erp-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Users size={16} style={{ color: 'var(--brand, #2563eb)' }} />
            <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-main)' }}>
              Alokasi Target per Tim & Sales Representative
            </div>
          </div>

          <table className="erp-table">
            <thead>
              <tr>
                <th>Scope Alokasi</th>
                <th>Nama Entitas / Pengguna</th>
                <th style={{ textAlign: 'right' }}>Target Revenue Tahunan</th>
                <th style={{ textAlign: 'right' }}>Realisasi Won</th>
                <th style={{ textAlign: 'center' }}>% Pencapaian</th>
              </tr>
            </thead>
            <tbody>
              {allocations.map((a: any) => {
                const target = Number(a.annual_revenue_target || 0);
                const won = Number(a.actual_won_revenue || 0);
                const pct = target > 0 ? (won / target) * 100 : 0;
                return (
                  <tr key={a.id}>
                    <td style={{ textTransform: 'capitalize', fontWeight: 600 }}>{a.allocation_scope}</td>
                    <td>{a.entity_name || a.user_name || 'Semua Tim'}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmtIDR(target)}</td>
                    <td style={{ textAlign: 'right', color: '#16a34a', fontWeight: 600 }}>{fmtIDR(won)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span
                        style={{
                          fontWeight: 700,
                          color: pct >= 100 ? '#16a34a' : pct >= 70 ? '#d97706' : '#dc2626',
                        }}
                      >
                        {pct.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
              {allocations.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                    Alokasi spesifik tim/rep belum ditentukan. Target diterapkan secara terpusat.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
