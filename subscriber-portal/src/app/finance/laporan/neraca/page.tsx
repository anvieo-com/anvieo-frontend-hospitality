'use client';

import React, { useState } from 'react';
import { Search, Loader2, CheckCircle, AlertCircle, Building2, Scale, Landmark, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ReportLine {
  account_code: string;
  account_name: string;
  amount: number;
}

interface ComparativeLine {
  account_code: string;
  account_name: string;
  current: number;
  previous: number;
  variance_amount: number;
  variance_percent: number;
}

interface NeracaSection {
  title: string;
  lines: ReportLine[];
  total: number;
}

interface ComparativeSection {
  title: string;
  lines: ComparativeLine[];
  total_current: number;
  total_previous: number;
  total_variance: number;
  total_variance_percent: number;
}

interface NeracaData {
  assets: NeracaSection;
  liabilities: NeracaSection;
  equity: NeracaSection;
  total_liabilities_equity: number;
  as_of: string;
}

interface NeracaComparativeData {
  assets: ComparativeSection;
  liabilities: ComparativeSection;
  equity: ComparativeSection;
  total_assets_current: number;
  total_assets_previous: number;
  total_assets_variance: number;
  total_assets_variance_percent: number;
  total_liabilities_equity_current: number;
  total_liabilities_equity_previous: number;
  total_liabilities_equity_variance: number;
  total_liabilities_equity_variance_percent: number;
  as_of: string;
  previous_as_of: string;
}

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);
const fmtPct = (n: number) => `${n >= 0 ? '+' : ''}${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n)}%`;

const varianceColor = (val: number) => val > 0 ? '#16a34a' : val < 0 ? '#dc2626' : '#6b7280';
const VarianceIcon = ({ val }: { val: number }) => {
  if (val > 0) return <ArrowUpRight size={12} color="#16a34a" />;
  if (val < 0) return <ArrowDownRight size={12} color="#dc2626" />;
  return <Minus size={12} color="#6b7280" />;
};

export default function NeracaPage() {
  const { canRead } = usePerm('/finance/laporan/neraca');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<NeracaData | null>(null);
  const [compData, setCompData] = useState<NeracaComparativeData | null>(null);
  const [asOf, setAsOf] = useState(new Date().toISOString().slice(0, 10));
  const [comparative, setComparative] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchReport = async () => {
    if (!asOf) { notify('Pilih tanggal', false); return; }
    setLoading(true);
    try {
      if (comparative) {
        const res = await api.get(`/finance/reports/neraca-comparative?as_of=${asOf}`);
        setCompData(res.data || res);
        setData(null);
      } else {
        const res = await api.get(`/finance/reports/neraca?as_of=${asOf}`);
        setData(res.data || res);
        setCompData(null);
      }
    } catch (e: any) { notify(e?.message || 'Gagal memuat laporan', false); } finally { setLoading(false); }
  };

  const renderToggle = () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Mode Komparatif</span>
      <button
        onClick={() => setComparative(!comparative)}
        style={{
          width: 40, height: 22, borderRadius: 11, border: 'none', cursor: 'pointer', position: 'relative',
          background: comparative ? '#16a34a' : '#d1d5db', transition: 'background 0.2s',
        }}
      >
        <div style={{
          width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 2,
          left: comparative ? 20 : 2, transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        }} />
      </button>
    </div>
  );

  const renderSection = (section: NeracaSection, icon: React.ReactNode, color: string, bgColor: string) => (
    <div className="erp-card">
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color, display: 'flex', alignItems: 'center', gap: 8 }}>
        {icon} {section.title}
      </div>
      <table className="erp-table">
        <thead>
          <tr>
            <th style={{ width: 100 }}>Kode</th>
            <th>Nama Akun</th>
            <th style={{ textAlign: 'right' }}>Jumlah</th>
          </tr>
        </thead>
        <tbody>
          {(!section.lines || section.lines.length === 0) ? (
            <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data</td></tr>
          ) : section.lines.map((line, idx) => (
            <tr key={idx}>
              <td style={{ fontFamily: 'monospace', fontSize: 12, color }}>{line.account_code}</td>
              <td style={{ fontSize: 12 }}>{line.account_name}</td>
              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(line.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ fontWeight: 700, background: bgColor }}>
            <td colSpan={2} style={{ padding: '8px 10px', borderTop: `2px solid ${color}`, textAlign: 'right', fontSize: 12, color }}>Total {section.title}</td>
            <td style={{ padding: '8px 10px', borderTop: `2px solid ${color}`, textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color }}>{fmt(section.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );

  const renderComparativeSection = (section: ComparativeSection, icon: React.ReactNode, color: string, bgColor: string) => (
    <div className="erp-card">
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14, color, display: 'flex', alignItems: 'center', gap: 8 }}>
        {icon} {section.title}
      </div>
      <table className="erp-table">
        <thead>
          <tr>
            <th style={{ width: 100 }}>Kode</th>
            <th>Nama Akun</th>
            <th style={{ textAlign: 'right' }}>Current</th>
            <th style={{ textAlign: 'right' }}>Previous</th>
            <th style={{ textAlign: 'right' }}>Var (Rp)</th>
            <th style={{ textAlign: 'right' }}>Var (%)</th>
          </tr>
        </thead>
        <tbody>
          {(!section.lines || section.lines.length === 0) ? (
            <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 12 }}>Tidak ada data</td></tr>
          ) : section.lines.map((line, idx) => (
            <tr key={idx}>
              <td style={{ fontFamily: 'monospace', fontSize: 12, color }}>{line.account_code}</td>
              <td style={{ fontSize: 12 }}>{line.account_name}</td>
              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(line.current)}</td>
              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#6b7280' }}>{fmt(line.previous)}</td>
              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: varianceColor(line.variance_amount) }}>
                {line.variance_amount >= 0 ? '+' : ''}{fmt(line.variance_amount)}
              </td>
              <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: varianceColor(line.variance_percent) }}>
                {fmtPct(line.variance_percent)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ fontWeight: 700, background: bgColor }}>
            <td colSpan={2} style={{ padding: '8px 10px', borderTop: `2px solid ${color}`, textAlign: 'right', fontSize: 12, color }}>Total {section.title}</td>
            <td style={{ padding: '8px 10px', borderTop: `2px solid ${color}`, textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color }}>{fmt(section.total_current)}</td>
            <td style={{ padding: '8px 10px', borderTop: `2px solid ${color}`, textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: '#6b7280' }}>{fmt(section.total_previous)}</td>
            <td style={{ padding: '8px 10px', borderTop: `2px solid ${color}`, textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: varianceColor(section.total_variance) }}>
              {section.total_variance >= 0 ? '+' : ''}{fmt(section.total_variance)}
            </td>
            <td style={{ padding: '8px 10px', borderTop: `2px solid ${color}`, textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: varianceColor(section.total_variance_percent) }}>
              {fmtPct(section.total_variance_percent)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );

  const renderStandard = () => {
    if (!data) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {renderSection(
          data.assets || { title: 'ASET', lines: [], total: 0 },
          <Building2 size={16} />,
          '#2563eb',
          '#eff6ff'
        )}

        {renderSection(
          data.liabilities || { title: 'KEWAJIBAN', lines: [], total: 0 },
          <Scale size={16} />,
          '#dc2626',
          '#fef2f2'
        )}

        {renderSection(
          data.equity || { title: 'EKUITAS', lines: [], total: 0 },
          <Landmark size={16} />,
          '#7c3aed',
          '#f5f3ff'
        )}

        <div className="erp-card" style={{ padding: 0 }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '16px 20px',
            background: '#f8fafc',
            borderTop: '3px solid #475569',
          }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>TOTAL ASET = KEWAJIBAN + EKUITAS</span>
            <div style={{ display: 'flex', gap: 24 }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Total Aset</div>
                <div style={{ fontSize: 18, fontWeight: 900, fontFamily: 'monospace', color: '#2563eb' }}>{fmt(data.assets?.total || 0)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Kewajiban + Ekuitas</div>
                <div style={{ fontSize: 18, fontWeight: 900, fontFamily: 'monospace', color: '#7c3aed' }}>{fmt(data.total_liabilities_equity || ((data.liabilities?.total || 0) + (data.equity?.total || 0)))}</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-faint)', padding: '8px 0' }}>
          Per tanggal: {data.as_of || asOf}
        </div>
      </div>
    );
  };

  const renderComparative = () => {
    if (!compData) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="erp-card" style={{ flex: 1, padding: 16 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>Total Aset</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Current</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#2563eb' }}>{fmt(compData.total_assets_current)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Previous</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#6b7280' }}>{fmt(compData.total_assets_previous)}</div>
              </div>
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
              <VarianceIcon val={compData.total_assets_variance} />
              <span style={{ fontSize: 12, fontWeight: 700, color: varianceColor(compData.total_assets_variance) }}>
                {fmt(Math.abs(compData.total_assets_variance))} ({fmtPct(compData.total_assets_variance_percent)})
              </span>
            </div>
          </div>
          <div className="erp-card" style={{ flex: 1, padding: 16 }}>
            <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 4 }}>Kewajiban + Ekuitas</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Current</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#7c3aed' }}>{fmt(compData.total_liabilities_equity_current)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Previous</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#6b7280' }}>{fmt(compData.total_liabilities_equity_previous)}</div>
              </div>
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
              <VarianceIcon val={compData.total_liabilities_equity_variance} />
              <span style={{ fontSize: 12, fontWeight: 700, color: varianceColor(compData.total_liabilities_equity_variance) }}>
                {fmt(Math.abs(compData.total_liabilities_equity_variance))} ({fmtPct(compData.total_liabilities_equity_variance_percent)})
              </span>
            </div>
          </div>
        </div>

        {renderComparativeSection(
          compData.assets || { title: 'ASET', lines: [], total_current: 0, total_previous: 0, total_variance: 0, total_variance_percent: 0 },
          <Building2 size={16} />,
          '#2563eb',
          '#eff6ff'
        )}

        {renderComparativeSection(
          compData.liabilities || { title: 'KEWAJIBAN', lines: [], total_current: 0, total_previous: 0, total_variance: 0, total_variance_percent: 0 },
          <Scale size={16} />,
          '#dc2626',
          '#fef2f2'
        )}

        {renderComparativeSection(
          compData.equity || { title: 'EKUITAS', lines: [], total_current: 0, total_previous: 0, total_variance: 0, total_variance_percent: 0 },
          <Landmark size={16} />,
          '#7c3aed',
          '#f5f3ff'
        )}

        <div className="erp-card" style={{ padding: 0 }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '16px 20px',
            background: '#f8fafc',
            borderTop: '3px solid #475569',
          }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>TOTAL ASET = KEWAJIBAN + EKUITAS</span>
            <div style={{ display: 'flex', gap: 24 }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Total Aset</div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                  <div>
                    <div style={{ fontSize: 9, color: 'var(--text-faint)' }}>Current</div>
                    <div style={{ fontSize: 18, fontWeight: 900, fontFamily: 'monospace', color: '#2563eb' }}>{fmt(compData.total_assets_current)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 9, color: 'var(--text-faint)' }}>Prev</div>
                    <div style={{ fontSize: 14, fontWeight: 700, fontFamily: 'monospace', color: '#6b7280' }}>{fmt(compData.total_assets_previous)}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <VarianceIcon val={compData.total_assets_variance} />
                    <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', color: varianceColor(compData.total_assets_variance) }}>
                      {fmtPct(compData.total_assets_variance_percent)}
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Kewajiban + Ekuitas</div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                  <div>
                    <div style={{ fontSize: 9, color: 'var(--text-faint)' }}>Current</div>
                    <div style={{ fontSize: 18, fontWeight: 900, fontFamily: 'monospace', color: '#7c3aed' }}>{fmt(compData.total_liabilities_equity_current)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 9, color: 'var(--text-faint)' }}>Prev</div>
                    <div style={{ fontSize: 14, fontWeight: 700, fontFamily: 'monospace', color: '#6b7280' }}>{fmt(compData.total_liabilities_equity_previous)}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <VarianceIcon val={compData.total_liabilities_equity_variance} />
                    <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', color: varianceColor(compData.total_liabilities_equity_variance) }}>
                      {fmtPct(compData.total_liabilities_equity_variance_percent)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-faint)', padding: '8px 0' }}>
          Current: {compData.as_of || asOf} &nbsp;|&nbsp; Previous: {compData.previous_as_of || '-'}
        </div>
      </div>
    );
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat neraca..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Neraca (Balance Sheet)</div>
          <div className="erp-topbar-sub">Laporan posisi keuangan</div>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <div className="erp-field"><label className="erp-label">Per Tanggal</label><input className="erp-input" type="date" value={asOf} onChange={e => setAsOf(e.target.value)} /></div>
            {renderToggle()}
            <button className="erp-btn erp-btn-primary" onClick={fetchReport} disabled={loading} style={{ height: 34 }}>
              {loading ? <Loader2 size={14} className="erp-spin" /> : <Search size={14} />} Tampilkan
            </button>
          </div>
        </div>

        {comparative ? renderComparative() : renderStandard()}

        {!data && !compData && !loading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
            <Landmark size={40} style={{ opacity: 0.1, marginBottom: 8 }} />
            <p>Pilih tanggal dan klik &quot;Tampilkan&quot; untuk melihat neraca.</p>
          </div>
        )}
      </div>
    </div>
  );
}
