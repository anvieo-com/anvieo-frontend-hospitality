'use client';

import React from 'react';
import { TrendingUp, AlertTriangle, CheckCircle, BarChart3 } from 'lucide-react';

export interface MonthlyTargetRow {
  month: number;
  month_name?: string;
  revenue_target: number | string;
  actual_won_revenue: number | string;
  actual_hospitality_realized?: number | string;
  achievement_rate?: number;
  pacing_status?: 'ahead' | 'on_track' | 'behind' | string;
}

export interface TargetBreakdownMatrixProps {
  monthlyData: MonthlyTargetRow[];
  totalAnnualTarget?: number | string;
  currencyCode?: string;
  onEditMonth?: (row: MonthlyTargetRow) => void;
  canEdit?: boolean;
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const fmtIDR = (val?: number | string | null) => {
  if (val === null || val === undefined) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(val));
};

export default function TargetBreakdownMatrix({
  monthlyData,
  totalAnnualTarget,
  onEditMonth,
  canEdit = false,
}: TargetBreakdownMatrixProps) {
  // Sort by month ascending
  const sorted = [...monthlyData].sort((a, b) => a.month - b.month);

  const totalTarget = sorted.reduce((sum, r) => sum + Number(r.revenue_target || 0), 0);
  const totalWon = sorted.reduce((sum, r) => sum + Number(r.actual_won_revenue || 0), 0);
  const totalRealized = sorted.reduce((sum, r) => sum + Number(r.actual_hospitality_realized || 0), 0);
  const overallAchieved = totalTarget > 0 ? (totalWon / totalTarget) * 100 : 0;

  return (
    <div className="erp-card" style={{ padding: 16 }}>
      {/* KPI Header */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div style={{ padding: 12, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase' }}>Target Tahunan</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)', marginTop: 4 }}>
            {fmtIDR(totalAnnualTarget || totalTarget)}
          </div>
        </div>

        <div style={{ padding: 12, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase' }}>Total CRM Won (Paced)</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#16a34a', marginTop: 4 }}>
            {fmtIDR(totalWon)}
          </div>
        </div>

        <div style={{ padding: 12, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase' }}>Hospitality Realized (Folio)</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#2563eb', marginTop: 4 }}>
            {fmtIDR(totalRealized)}
          </div>
        </div>

        <div style={{ padding: 12, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase' }}>Pencapaian Keseluruhan</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: overallAchieved >= 100 ? '#16a34a' : overallAchieved >= 70 ? '#d97706' : '#dc2626', marginTop: 4 }}>
            {overallAchieved.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Monthly Matrix Table */}
      <div style={{ overflowX: 'auto' }}>
        <table className="erp-table">
          <thead>
            <tr>
              <th>Bulan</th>
              <th style={{ textAlign: 'right' }}>Target Revenue</th>
              <th style={{ textAlign: 'right' }}>CRM Won Revenue</th>
              <th style={{ textAlign: 'right' }}>Realized Folio (Net)</th>
              <th style={{ textAlign: 'center' }}>Achieved (%)</th>
              <th style={{ textAlign: 'center' }}>Pacing Status</th>
              {canEdit && <th style={{ textAlign: 'center' }}>Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => {
              const target = Number(row.revenue_target || 0);
              const won = Number(row.actual_won_revenue || 0);
              const realized = Number(row.actual_hospitality_realized || 0);
              const pct = target > 0 ? (won / target) * 100 : 0;
              const monthLabel = MONTH_NAMES[row.month - 1] || `Bulan ${row.month}`;

              return (
                <tr key={row.month}>
                  <td style={{ fontWeight: 600 }}>{monthLabel}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmtIDR(target)}</td>
                  <td style={{ textAlign: 'right', color: '#16a34a', fontWeight: 600 }}>{fmtIDR(won)}</td>
                  <td style={{ textAlign: 'right', color: '#2563eb' }}>{fmtIDR(realized)}</td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <div
                        style={{
                          width: 48,
                          height: 6,
                          background: 'var(--border, #e2e8f0)',
                          borderRadius: 3,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${Math.min(100, pct)}%`,
                            height: '100%',
                            background: pct >= 100 ? '#16a34a' : pct >= 70 ? '#d97706' : '#dc2626',
                          }}
                        />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{pct.toFixed(0)}%</span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {pct >= 100 ? (
                      <span className="erp-badge success" style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#dcfce7', color: '#15803d' }}>
                        Ahead
                      </span>
                    ) : pct >= 70 ? (
                      <span className="erp-badge warning" style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#fef3c7', color: '#b45309' }}>
                        On Track
                      </span>
                    ) : (
                      <span className="erp-badge danger" style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#fee2e2', color: '#dc2626' }}>
                        Behind
                      </span>
                    )}
                  </td>
                  {canEdit && (
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className="erp-btn-icon"
                        onClick={() => onEditMonth?.(row)}
                        style={{ fontSize: 11 }}
                      >
                        Sesuaikan
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr style={{ fontWeight: 700, background: 'var(--surface-hover, #f8fafc)' }}>
              <td>Total Tahunan</td>
              <td style={{ textAlign: 'right' }}>{fmtIDR(totalTarget)}</td>
              <td style={{ textAlign: 'right', color: '#16a34a' }}>{fmtIDR(totalWon)}</td>
              <td style={{ textAlign: 'right', color: '#2563eb' }}>{fmtIDR(totalRealized)}</td>
              <td style={{ textAlign: 'center' }}>{overallAchieved.toFixed(1)}%</td>
              <td colSpan={canEdit ? 2 : 1} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
