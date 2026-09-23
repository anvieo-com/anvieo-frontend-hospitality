'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest } from '@/lib/api';
import {
  Loader2, DollarSign, TrendingUp, Wallet, CreditCard,
  AlertTriangle, Clock, ArrowUpRight, ArrowDownRight, RefreshCw,
  Building2, Calendar, Activity, BarChart3, PieChart,
  FileText, Banknote, Receipt,
} from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);
const fmtRp = (n: number) => `Rp ${fmt(n)}`;
const fmtK = (n: number) => {
  if (Math.abs(n) >= 1e12) return `Rp ${(n / 1e12).toFixed(1)}T`;
  if (Math.abs(n) >= 1e9) return `Rp ${(n / 1e9).toFixed(1)}M`;
  if (Math.abs(n) >= 1e6) return `Rp ${(n / 1e6).toFixed(0)}jt`;
  return `Rp ${fmt(n)}`;
};
const fmtPct = (n: number) => `${(n || 0).toFixed(1)}%`;

const COLORS = {
  blue: '#3b82f6', blueLight: '#eff6ff', green: '#16a34a', greenLight: '#f0fdf4',
  purple: '#7c3aed', purpleLight: '#f5f3ff', amber: '#d97706', amberLight: '#fffbeb',
  red: '#ef4444', redLight: '#fef2f2', cyan: '#0891b2', cyanLight: '#ecfeff',
  indigo: '#4f46e5', indigoLight: '#eef2ff', slate: '#475569', slateLight: '#f8fafc',
};

const agingColors = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];
const agingLabels = ['Current', '1-30 hari', '31-60 hari', '61-90 hari', '>90 hari'];

interface KPIData {
  revenue_mtd: number; revenue_ytd: number; revenue_growth: number;
  net_profit: number; net_profit_growth: number; gross_margin: number; net_margin: number;
  cash_position: number; cash_growth: number;
  ar_outstanding: number; ar_change: number;
  ap_outstanding: number; ap_change: number;
  dso: number; dpo: number; current_ratio: number;
}

interface TrendItem { label: string; revenue: number; expense: number; }
interface CashFlowItem { label: string; inflow: number; outflow: number; net: number; }
interface AgingItem { label: string; value: number; }
interface TopItem { name: string; amount: number; }
interface Alert { type: string; message: string; severity: string; date?: string; }
interface Transaction { date: string; description: string; amount: number; type: string; reference?: string; }

export default function FinanceDashboardPage() {
  const [kpi, setKpi] = useState<KPIData | null>(null);
  const [trend, setTrend] = useState<TrendItem[]>([]);
  const [cashFlow, setCashFlow] = useState<CashFlowItem[]>([]);
  const [arAging, setArAging] = useState<AgingItem[]>([]);
  const [apAging, setApAging] = useState<AgingItem[]>([]);
  const [topCustomers, setTopCustomers] = useState<TopItem[]>([]);
  const [topExpenses, setTopExpenses] = useState<TopItem[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [operational, setOperational] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [selectedCompany, setSelectedCompany] = useState('');
  const [companies, setCompanies] = useState<any[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchCompanies = useCallback(async () => {
    try {
      const data = await apiRequest('/companies').catch(() => []);
      const items = Array.isArray(data) ? data : data?.items || [];
      setCompanies(items);
      if (items.length > 0 && !selectedCompany) setSelectedCompany(items[0].id || '');
    } catch {}
  }, [selectedCompany]);

  const fetchDashboard = useCallback(async (isAutoRefresh = false) => {
    if (!isAutoRefresh) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCompany) params.set('company_id', selectedCompany);
      if (selectedMonth) params.set('month', selectedMonth);
      const qs = params.toString() ? `?${params.toString()}` : '';

      const [execData, opData, kpiData] = await Promise.all([
        apiRequest(`/finance/dashboard/executive${qs}`).catch(() => null),
        apiRequest(`/finance/dashboard/operational${qs}`).catch(() => null),
        apiRequest(`/finance/dashboard/kpi${qs}`).catch(() => null),
      ]);

      if (execData) {
        setKpi({
          revenue_mtd: execData.revenue_mtd || 0,
          revenue_ytd: execData.revenue_ytd || 0,
          revenue_growth: execData.revenue_growth || 0,
          net_profit: execData.net_profit || 0,
          net_profit_growth: execData.net_profit_growth || 0,
          gross_margin: execData.gross_margin || kpiData?.gross_margin || 0,
          net_margin: execData.net_margin || kpiData?.net_margin || 0,
          cash_position: execData.cash_position || 0,
          cash_growth: execData.cash_growth || 0,
          ar_outstanding: execData.ar_outstanding || 0,
          ar_change: execData.ar_change || 0,
          ap_outstanding: execData.ap_outstanding || 0,
          ap_change: execData.ap_change || 0,
          dso: execData.dso || kpiData?.dso || 0,
          dpo: execData.dpo || kpiData?.dpo || 0,
          current_ratio: execData.current_ratio || kpiData?.current_ratio || 0,
        });
        setTrend(execData.charts?.revenue_expense_trend || execData.trend || []);
        setCashFlow(execData.charts?.cash_flow_trend || execData.cash_flow || []);
        setArAging(execData.charts?.ar_aging || execData.ar_aging || []);
        setApAging(execData.charts?.ap_aging || execData.ap_aging || []);
        setTopCustomers(execData.charts?.top_customers || execData.top_customers || []);
        setTopExpenses(execData.charts?.top_expenses || execData.top_expenses || []);
        setAlerts(execData.alerts || []);
        setTransactions(execData.recent_transactions || execData.transactions || []);
      }
      if (opData) setOperational(opData);
      if (kpiData && !execData) {
        setKpi(prev => prev ? { ...prev, gross_margin: kpiData.gross_margin || 0, net_margin: kpiData.net_margin || 0, dso: kpiData.dso || 0, dpo: kpiData.dpo || 0, current_ratio: kpiData.current_ratio || 0 } : prev);
      }
      setLastRefresh(new Date());
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat dashboard', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [selectedCompany, selectedMonth]);

  useEffect(() => { fetchCompanies(); }, [fetchCompanies]);
  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  useEffect(() => {
    refreshTimer.current = setInterval(() => { fetchDashboard(true); }, 5 * 60 * 1000);
    return () => { if (refreshTimer.current) clearInterval(refreshTimer.current); };
  }, [fetchDashboard]);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    return { value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) };
  });

  if (loading && !kpi) {
    return (
      <div className="erp-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={32} className="erp-spin" />
      </div>
    );
  }

  const maxTrend = Math.max(...trend.map(t => Math.max(t.revenue, t.expense)), 1);
  const maxCashFlow = Math.max(...cashFlow.map(c => Math.max(Math.abs(c.inflow), Math.abs(c.outflow))), 1);
  const arTotal = arAging.reduce((s, a) => s + a.value, 0) || 1;
  const apTotal = apAging.reduce((s, a) => s + a.value, 0) || 1;
  const maxCustomer = Math.max(...topCustomers.map(c => c.amount), 1);
  const maxExpense = Math.max(...topExpenses.map(e => e.amount), 1);

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title" style={{ fontSize: 18 }}>Dashboard Keuangan</div>
          <div className="erp-topbar-sub" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            Executive Financial Overview
            <span style={{ fontSize: 10, color: '#94a3b8' }}>• Refresh terakhir: {lastRefresh.toLocaleTimeString('id-ID')}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {companies.length > 0 && (
            <select className="erp-select" value={selectedCompany} onChange={e => setSelectedCompany(e.target.value)} style={{ width: 180 }}>
              <option value="">Semua Perusahaan</option>
              {companies.map((c: any) => <option key={c.id} value={c.id}>{c.name || c.company_name}</option>)}
            </select>
          )}
          <select className="erp-select" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} style={{ width: 160 }}>
            {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <button className="erp-btn-icon" onClick={() => fetchDashboard(false)} title="Refresh"><RefreshCw size={14} color="#3b82f6" /></button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>

        {/* KPI Cards Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 14, marginBottom: 20 }}>
          <KPICard icon={<DollarSign size={18} />} label="Revenue MTD" value={fmtK(kpi?.revenue_mtd || 0)} sub={`YTD: ${fmtK(kpi?.revenue_ytd || 0)}`} change={kpi?.revenue_growth} color={COLORS.blue} bg={COLORS.blueLight} />
          <KPICard icon={<TrendingUp size={18} />} label="Net Profit" value={fmtK(kpi?.net_profit || 0)} sub={`Margin: ${fmtPct(kpi?.net_margin || 0)}`} change={kpi?.net_profit_growth} color={COLORS.green} bg={COLORS.greenLight} />
          <KPICard icon={<Wallet size={18} />} label="Cash Position" value={fmtK(kpi?.cash_position || 0)} sub={`Current Ratio: ${(kpi?.current_ratio || 0).toFixed(2)}`} change={kpi?.cash_growth} color={COLORS.cyan} bg={COLORS.cyanLight} />
          <KPICard icon={<CreditCard size={18} />} label="AR Outstanding" value={fmtK(kpi?.ar_outstanding || 0)} sub={`DSO: ${kpi?.dso || 0} hari`} change={kpi?.ar_change} color={COLORS.purple} bg={COLORS.purpleLight} invertChange />
          <KPICard icon={<Receipt size={18} />} label="AP Outstanding" value={fmtK(kpi?.ap_outstanding || 0)} sub={`DPO: ${kpi?.dpo || 0} hari`} change={kpi?.ap_change} color={COLORS.amber} bg={COLORS.amberLight} />
          <KPICard icon={<BarChart3 size={18} />} label="Gross Margin" value={fmtPct(kpi?.gross_margin || 0)} sub={`Net: ${fmtPct(kpi?.net_margin || 0)}`} change={0} color={COLORS.indigo} bg={COLORS.indigoLight} />
        </div>

        {/* Charts Row 1: Revenue/Expense + Cash Flow */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* Revenue vs Expense Trend */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={15} color={COLORS.blue} /> Revenue vs Expense (12 Bulan)
              </div>
              <div style={{ display: 'flex', gap: 12, fontSize: 10 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS.blue }} /> Revenue</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS.red }} /> Expense</span>
              </div>
            </div>
            {trend.length === 0 ? (
              <div className="erp-empty" style={{ padding: 40 }}><BarChart3 size={28} style={{ color: '#cbd5e1', marginBottom: 8 }} /><p style={{ fontSize: 12 }}>Belum ada data trend</p></div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 200 }}>
                {trend.map((t, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                    <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 170 }}>
                      <div style={{ width: 14, height: Math.max(3, (t.revenue / maxTrend) * 160), background: `linear-gradient(180deg, ${COLORS.blue}, #1d4ed8)`, borderRadius: '3px 3px 0 0' }} title={`Revenue: ${fmtRp(t.revenue)}`} />
                      <div style={{ width: 14, height: Math.max(3, (t.expense / maxTrend) * 160), background: `linear-gradient(180deg, ${COLORS.red}, #b91c1c)`, borderRadius: '3px 3px 0 0' }} title={`Expense: ${fmtRp(t.expense)}`} />
                    </div>
                    <div style={{ fontSize: 8, color: '#94a3b8', textAlign: 'center', lineHeight: 1.1, marginTop: 4 }}>{t.label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cash Flow Trend */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Activity size={15} color={COLORS.cyan} /> Cash Flow Trend (6 Bulan)
              </div>
              <div style={{ display: 'flex', gap: 12, fontSize: 10 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS.green }} /> Inflow</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS.red }} /> Outflow</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: COLORS.blue }} /> Net</span>
              </div>
            </div>
            {cashFlow.length === 0 ? (
              <div className="erp-empty" style={{ padding: 40 }}><Activity size={28} style={{ color: '#cbd5e1', marginBottom: 8 }} /><p style={{ fontSize: 12 }}>Belum ada data cash flow</p></div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 200 }}>
                {cashFlow.map((c, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                    <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 170 }}>
                      <div style={{ width: 12, height: Math.max(3, (c.inflow / maxCashFlow) * 160), background: `linear-gradient(180deg, ${COLORS.green}, #15803d)`, borderRadius: '3px 3px 0 0' }} title={`Inflow: ${fmtRp(c.inflow)}`} />
                      <div style={{ width: 12, height: Math.max(3, (c.outflow / maxCashFlow) * 160), background: `linear-gradient(180deg, ${COLORS.red}, #b91c1c)`, borderRadius: '3px 3px 0 0' }} title={`Outflow: ${fmtRp(c.outflow)}`} />
                      <div style={{ width: 12, height: Math.max(3, (Math.abs(c.net) / maxCashFlow) * 160), background: c.net >= 0 ? `linear-gradient(180deg, ${COLORS.blue}, #1d4ed8)` : `linear-gradient(180deg, ${COLORS.amber}, #b45309)`, borderRadius: '3px 3px 0 0' }} title={`Net: ${fmtRp(c.net)}`} />
                    </div>
                    <div style={{ fontSize: 8, color: '#94a3b8', textAlign: 'center', lineHeight: 1.1, marginTop: 4 }}>{c.label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Charts Row 2: AR Aging + AP Aging */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <PieChartCard title="AR Aging" icon={<PieChart size={15} color={COLORS.purple} />} items={arAging} total={arTotal} colors={agingColors} labels={agingLabels} />
          <PieChartCard title="AP Aging" icon={<PieChart size={15} color={COLORS.amber} />} items={apAging} total={apTotal} colors={agingColors} labels={agingLabels} />
        </div>

        {/* Charts Row 3: Top 5 Customers + Top 5 Expenses */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* Top 5 Customers */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building2 size={15} color={COLORS.blue} /> Top 5 Pelanggan
            </div>
            {topCustomers.length === 0 ? (
              <div className="erp-empty" style={{ padding: 32 }}><p style={{ fontSize: 12 }}>Belum ada data</p></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {topCustomers.slice(0, 5).map((c, i) => (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: '#334155' }}>{c.name}</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 600, color: COLORS.blue }}>{fmtRp(c.amount)}</span>
                    </div>
                    <div style={{ height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${(c.amount / maxCustomer) * 100}%`, background: `linear-gradient(90deg, ${COLORS.blue}, #60a5fa)`, borderRadius: 3, transition: 'width 0.5s' }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top 5 Expenses */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Banknote size={15} color={COLORS.red} /> Top 5 Pengeluaran
            </div>
            {topExpenses.length === 0 ? (
              <div className="erp-empty" style={{ padding: 32 }}><p style={{ fontSize: 12 }}>Belum ada data</p></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {topExpenses.slice(0, 5).map((e, i) => (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: '#334155' }}>{e.name}</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 600, color: COLORS.red }}>{fmtRp(e.amount)}</span>
                    </div>
                    <div style={{ height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${(e.amount / maxExpense) * 100}%`, background: `linear-gradient(90deg, ${COLORS.red}, #f87171)`, borderRadius: 3, transition: 'width 0.5s' }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Row: Alerts + Recent Transactions */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          {/* Alerts & Reminders */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={15} color={COLORS.amber} /> Alerts & Pengingat
            </div>
            {alerts.length === 0 ? (
              <div className="erp-empty" style={{ padding: 32 }}>
                <AlertTriangle size={24} style={{ color: '#22c55e', marginBottom: 8 }} />
                <p style={{ fontSize: 12, color: '#16a34a' }}>Tidak ada alert saat ini</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {alerts.map((a, i) => {
                  const severityColors: Record<string, { bg: string; border: string; icon: string }> = {
                    high: { bg: '#fef2f2', border: '#fecaca', icon: '#ef4444' },
                    medium: { bg: '#fffbeb', border: '#fde68a', icon: '#d97706' },
                    low: { bg: '#eff6ff', border: '#bfdbfe', icon: '#3b82f6' },
                  };
                  const sc = severityColors[a.severity] || severityColors.medium;
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', background: sc.bg, border: `1px solid ${sc.border}`, borderRadius: 8, fontSize: 12 }}>
                      <AlertTriangle size={14} color={sc.icon} style={{ flexShrink: 0, marginTop: 1 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: '#334155' }}>{a.message}</div>
                        {a.date && <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{a.date}</div>}
                      </div>
                      <span style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', color: sc.icon, flexShrink: 0 }}>{a.type}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Transactions */}
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={15} color={COLORS.indigo} /> Transaksi Terakhir
            </div>
            {transactions.length === 0 ? (
              <div className="erp-empty" style={{ padding: 32 }}><FileText size={24} style={{ color: '#cbd5e1', marginBottom: 8 }} /><p style={{ fontSize: 12 }}>Belum ada transaksi</p></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                {transactions.slice(0, 8).map((t, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: i < transactions.length - 1 ? '1px solid #f1f5f9' : 'none', fontSize: 12 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 6, background: t.type === 'income' ? COLORS.greenLight : COLORS.redLight, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {t.type === 'income' ? <ArrowDownRight size={13} color={COLORS.green} /> : <ArrowUpRight size={13} color={COLORS.red} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: '#334155', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.description}</div>
                      <div style={{ fontSize: 10, color: '#94a3b8' }}>{t.date}{t.reference ? ` • ${t.reference}` : ''}</div>
                    </div>
                    <div style={{ fontFamily: 'monospace', fontWeight: 700, color: t.type === 'income' ? COLORS.green : COLORS.red, flexShrink: 0 }}>
                      {t.type === 'income' ? '+' : '-'}{fmtRp(Math.abs(t.amount))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Operational Row */}
        {operational && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
            <MiniStatCard label="Jurnal Hari Ini" value={operational.journal_today || 0} sub={`${operational.journal_pending || 0} pending`} icon={<FileText size={16} />} color={COLORS.blue} />
            <MiniStatCard label="Approval Queue" value={operational.approval_queue || 0} sub="menunggu persetujuan" icon={<Clock size={16} />} color={COLORS.amber} />
            <MiniStatCard label="Bank Reconciliation" value={`${operational.bank_recon_progress || 0}%`} sub={`${operational.bank_recon_pending || 0} bank belum`} icon={<Building2 size={16} />} color={COLORS.cyan} />
            <MiniStatCard label="Closing Progress" value={`${operational.closing_progress || 0}%`} sub={operational.closing_status || 'In Progress'} icon={<Calendar size={16} />} color={COLORS.purple} />
          </div>
        )}

      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}

function KPICard({ icon, label, value, sub, change, color, bg, invertChange }: {
  icon: React.ReactNode; label: string; value: string; sub: string;
  change?: number; color: string; bg: string; invertChange?: boolean;
}) {
  const isPositive = invertChange ? (change || 0) < 0 : (change || 0) >= 0;
  return (
    <div className="erp-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ width: 34, height: 34, borderRadius: 8, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>{icon}</div>
        {change != null && change !== 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 10, fontWeight: 700, color: isPositive ? COLORS.green : COLORS.red }}>
            {isPositive ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
            {Math.abs(change).toFixed(1)}%
          </div>
        )}
      </div>
      <div>
        <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 2 }}>{label}</div>
        <div style={{ fontSize: 15, fontWeight: 800, fontFamily: 'monospace', color: '#0f172a' }}>{value}</div>
        <div style={{ fontSize: 9, color: '#64748b', marginTop: 2 }}>{sub}</div>
      </div>
    </div>
  );
}

function PieChartCard({ title, icon, items, total, colors, labels }: {
  title: string; icon: React.ReactNode; items: AgingItem[]; total: number;
  colors: string[]; labels: string[];
}) {
  let cumulative = 0;
  const gradients: string[] = [];
  items.forEach((item, i) => {
    const pct = (item.value / total) * 100;
    gradients.push(`${colors[i % colors.length]} ${cumulative}% ${cumulative + pct}%`);
    cumulative += pct;
  });

  return (
    <div className="erp-card" style={{ padding: 20 }}>
      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
        {icon} {title}
      </div>
      {items.length === 0 ? (
        <div className="erp-empty" style={{ padding: 32 }}><PieChart size={28} style={{ color: '#cbd5e1', marginBottom: 8 }} /><p style={{ fontSize: 12 }}>Belum ada data</p></div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ width: 120, height: 120, borderRadius: '50%', background: `conic-gradient(${gradients.join(', ')})`, flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {items.map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
                <div style={{ width: 10, height: 10, borderRadius: 3, background: colors[i % colors.length], flexShrink: 0 }} />
                <span style={{ flex: 1, color: '#475569' }}>{labels[i] || item.label}</span>
                <span style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 10 }}>{fmtRp(item.value)}</span>
                <span style={{ fontSize: 9, color: '#94a3b8', width: 36, textAlign: 'right' }}>{((item.value / total) * 100).toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MiniStatCard({ label, value, sub, icon, color }: {
  label: string; value: string | number; sub: string; icon: React.ReactNode; color: string;
}) {
  return (
    <div className="erp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 36, height: 36, borderRadius: 8, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color, flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 10, color: '#94a3b8' }}>{label}</div>
        <div style={{ fontSize: 16, fontWeight: 800, fontFamily: 'monospace' }}>{value}</div>
        <div style={{ fontSize: 9, color: '#64748b' }}>{sub}</div>
      </div>
    </div>
  );
}
