'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  BarChart3, RefreshCw, Download, Printer, TrendingUp, Users, Clock,
} from 'lucide-react';

export default function SupportReportsPage() {
  const { canRead } = usePerm('/crm/tickets');

  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('month');
  const [report, setReport] = useState<any>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/support-tickets/reports?period=${period}`);
      setReport(res.data || {});
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat laporan..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><BarChart3 size={20} /></div>
          <div>
            <div className="erp-topbar-title">Support Reports</div>
            <div className="erp-topbar-sub">Laporan performa support</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 160 }} value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="day">Harian</option>
            <option value="week">Mingguan</option>
            <option value="month">Bulanan</option>
            <option value="quarter">Triwulan</option>
            <option value="year">Tahunan</option>
          </select>
          <button onClick={fetchData} className="erp-btn"><RefreshCw size={14} /> Refresh</button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Avg First Response', value: report.avg_first_response_hours ? `${report.avg_first_response_hours}h` : '-', color: '#2563eb' },
            { label: 'Avg Resolution', value: report.avg_resolution_hours ? `${report.avg_resolution_hours}h` : '-', color: '#059669' },
            { label: 'Resolution Rate', value: report.resolution_rate ? `${report.resolution_rate}%` : '-', color: '#d97706' },
            { label: 'Reopened', value: report.reopened_count ?? '-', color: '#dc2626' },
          ].map((kpi, i) => (
            <div key={i} className="erp-card" style={{ padding: 14, textAlign: 'center' }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', marginBottom: 4 }}>{kpi.label}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: kpi.color }}>{kpi.value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 20 }}>
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>Tickets by Status</div>
            <div style={{ padding: 16 }}>
              {(report.by_status || []).map((s: any) => (
                <div key={s.status} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                  <span style={{ textTransform: 'capitalize' }}>{s.status}</span>
                  <strong>{s.count}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>Tickets by Priority</div>
            <div style={{ padding: 16 }}>
              {(report.by_priority || []).map((p: any) => (
                <div key={p.priority} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                  <span>{p.priority}</span>
                  <strong>{p.count}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>Tickets by Category</div>
            <div style={{ padding: 16 }}>
              {(report.by_category || []).map((c: any) => (
                <div key={c.category} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                  <span>{c.category}</span>
                  <strong>{c.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 700 }}>SLA Compliance</div>
          <table className="erp-table">
            <thead><tr><th>Priority</th><th style={{ textAlign: 'right' }}>Total</th><th style={{ textAlign: 'right' }}>Compliant</th><th style={{ textAlign: 'right' }}>Rate</th></tr></thead>
            <tbody>
              {(report.sla_compliance || []).map((row: any) => (
                <tr key={row.priority}>
                  <td>{row.priority}</td>
                  <td style={{ textAlign: 'right' }}>{row.total}</td>
                  <td style={{ textAlign: 'right' }}>{row.compliant}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: row.rate >= 80 ? '#059669' : row.rate >= 50 ? '#d97706' : '#dc2626' }}>{row.rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
