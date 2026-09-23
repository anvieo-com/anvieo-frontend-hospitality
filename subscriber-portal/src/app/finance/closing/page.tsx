'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Lock, ChevronRight, Loader2, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const STATUS_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  Open: { bg: '#d1fae5', color: '#059669', border: '#6ee7b7' },
  Closed: { bg: '#fef3c7', color: '#d97706', border: '#fcd34d' },
  Archived: { bg: '#e0e7ff', color: '#4f46e5', border: '#a5b4fc' },
};

export default function ClosingDashboardPage() {
  const { canRead, canApprove } = usePerm('/finance/closing');
  const [periods, setPeriods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchPeriods = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/finance/fiscal-periods?fiscal_year=${selectedYear}&limit=12`);
      setPeriods(res.data || res.items || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [selectedYear]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data closing..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Penutupan Periode</div>
          <div className="erp-topbar-sub">Timeline status periode akuntansi</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input className="erp-input" type="number" style={{ width: 100 }} value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} />
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          {periods.map((period) => {
            const st = STATUS_COLORS[period.status] || STATUS_COLORS.Open;
            const isCurrent = period.fiscal_year === currentYear && period.period_number === currentMonth;
            return (
              <div key={period.id} className="erp-card" style={{ padding: 16, border: `2px solid ${isCurrent ? '#2563eb' : st.border}`, background: isCurrent ? '#eff6ff' : st.bg, cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => window.location.href = `/finance/closing/${period.id}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: st.color }}>{period.name}</span>
                  {isCurrent && <span style={{ fontSize: 9, background: '#2563eb', color: '#fff', padding: '2px 6px', borderRadius: 8, fontWeight: 700 }}>CURRENT</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  {period.status === 'Open' ? <Clock size={14} color={st.color} /> : period.status === 'Closed' ? <CheckCircle size={14} color={st.color} /> : <Lock size={14} color={st.color} />}
                  <span style={{ fontSize: 11, color: st.color, fontWeight: 600 }}>{period.status}</span>
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{period.start_date} s/d {period.end_date}</div>
                {period.closed_at && <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 4 }}>Ditutup: {new Date(period.closed_at).toLocaleDateString('id-ID')}</div>}
                <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
                  <ChevronRight size={14} color="var(--text-faint)" />
                </div>
              </div>
            );
          })}
        </div>

        {periods.length === 0 && !loading && (
          <div className="erp-card" style={{ padding: 40, textAlign: 'center' }}>
            <Lock size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
            <p style={{ color: 'var(--text-faint)' }}>Tidak ada periode fiskal untuk tahun {selectedYear}</p>
          </div>
        )}

        <div className="erp-card" style={{ padding: 20, marginTop: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Legend</h3>
          <div style={{ display: 'flex', gap: 24 }}>
            {Object.entries(STATUS_COLORS).map(([status, colors]) => (
              <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 12, height: 12, borderRadius: 3, background: colors.bg, border: `2px solid ${colors.border}` }} />
                <span style={{ fontSize: 12 }}>{status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
