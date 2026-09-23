'use client';

import { useState, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Search, RefreshCw, UserCheck, Building2,
  Clock, TrendingUp, AlertTriangle, ShieldCheck, LifeBuoy, Calendar,
  Download, Printer,
} from 'lucide-react';

const formatIDR = (num: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(num) || 0);

export default function Customer360Page() {
  const { canRead } = usePerm('/crm/reports');
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [searchResults, setSearchResults] = useState<any[]>([]);

  const performSearch = useCallback(async (query: string) => {
    if (!query.trim()) { setSearchResults([]); return; }
    try {
      const [contactRes, companyRes] = await Promise.all([
        api.get(`/crm/contacts?search=${encodeURIComponent(query)}&limit=20`).catch(() => ({ data: [] })),
        api.get(`/crm/companies?search=${encodeURIComponent(query)}&limit=20`).catch(() => ({ data: [] })),
      ]);
      const contacts = Array.isArray(contactRes.data) ? contactRes.data : (contactRes.data?.items || contactRes.data?.data || []);
      const companies = Array.isArray(companyRes.data) ? companyRes.data : (companyRes.data?.items || companyRes.data?.data || []);
      const results = [
        ...contacts.map((c: any) => ({ type: 'contact', ...c })),
        ...companies.map((c: any) => ({ type: 'company', ...c })),
      ];
      setSearchResults(results);
    } catch (e: any) { console.error(e); }
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(searchInput);
  };

  const fetchCustomerDetail = useCallback(async (customer: any) => {
    setLoading(true);
    try {
      if (customer.type === 'contact') {
        const oppRes = api.get(`/crm/opportunities?search=${encodeURIComponent(customer.email || customer.name || '')}&limit=100`).catch(() => ({ data: [] }));
        const actRes = api.get(`/crm/activities?search=${encodeURIComponent(customer.name || '')}&limit=100`).catch(() => ({ data: [] }));
        const ticketRes = api.get(`/crm/support-tickets?search=${encodeURIComponent(customer.name || '')}&limit=50`).catch(() => ({ data: [] }));
        const [oppData, actData, ticketData] = await Promise.all([oppRes, actRes, ticketRes]);
        setSelectedCustomer({
          ...customer,
          opportunities: Array.isArray(oppData.data) ? oppData.data : [],
          activities: Array.isArray(actData.data) ? actData.data : [],
          tickets: Array.isArray(ticketData.data) ? ticketData.data : [],
        });
      } else {
        const oppRes = api.get(`/crm/opportunities?search=${encodeURIComponent(customer.name || '')}&limit=100`).catch(() => ({ data: [] }));
        const contactRes = api.get(`/crm/contacts?company_id=${customer.id}&limit=100`).catch(() => ({ data: [] }));
        const actRes = api.get(`/crm/activities?search=${encodeURIComponent(customer.name || '')}&limit=100`).catch(() => ({ data: [] }));
        const [oppData, contactData, actData] = await Promise.all([oppRes, contactRes, actRes]);
        setSelectedCustomer({
          ...customer,
          opportunities: Array.isArray(oppData.data) ? oppData.data : [],
          contacts: Array.isArray(contactData.data) ? contactData.data : [],
          activities: Array.isArray(actData.data) ? actData.data : [],
          tickets: [],
        });
      }
    } catch (e: any) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  const now = useMemo(() => new Date().getTime(), []);

  const wonDeals = useMemo(() => (selectedCustomer?.opportunities || []).filter((o: any) => o.won === true), [selectedCustomer]);
  const openDeals = useMemo(() => (selectedCustomer?.opportunities || []).filter((o: any) => !o.won || o.won === null || o.won === undefined), [selectedCustomer]);

  const totalRevenue = useMemo(() => wonDeals.reduce((s: number, o: any) => s + Number(o.expected_revenue || 0), 0), [wonDeals]);
  const totalDeals = useMemo(() => selectedCustomer?.opportunities?.length || 0, [selectedCustomer]);
  const activities = useMemo(() => selectedCustomer?.activities || [] as any[], [selectedCustomer]);
  const tickets = useMemo(() => selectedCustomer?.tickets || [] as any[], [selectedCustomer]);

  const avgDealSize = useMemo(() => totalDeals > 0 ? totalRevenue / totalDeals : 0, [totalRevenue, totalDeals]);
  const winRate = useMemo(() => totalDeals > 0 ? (wonDeals.length / totalDeals) * 100 : 0, [totalDeals, wonDeals]);

  const recentActivityCount = useMemo(() => {
    const nowMs = now;
    return activities.filter((a: any) => {
      const d = new Date(a.created_at || a.due_date || 0);
      return (nowMs - d.getTime()) / (1000 * 60 * 60 * 24) <= 30;
    }).length;
  }, [activities, now]);

  const healthScore = useMemo(() => {
    let score = 50;
    if (winRate >= 50) score += 15;
    if (totalRevenue > 100000000) score += 10;
    if (recentActivityCount >= 3) score += 15;
    if (recentActivityCount >= 1) score += 5;
    if (tickets.some((t: any) => t.status === 'open')) score -= 10;
    if (tickets.some((t: any) => t.status === 'urgent')) score -= 15;
    if (openDeals.some((o: any) => (now - new Date(o.created_at || 0).getTime()) / (1000*60*60*24) > 30)) score -= 10;
    return Math.max(0, Math.min(100, score));
  }, [winRate, totalRevenue, recentActivityCount, tickets, openDeals, now]);

  const healthLabel = healthScore >= 80 ? 'Sehat' : healthScore >= 60 ? 'Sedang' : healthScore >= 40 ? 'Risiko' : 'Kritis';
  const healthColor = healthScore >= 80 ? '#059669' : healthScore >= 60 ? '#d97706' : healthScore >= 40 ? '#dc2626' : '#7c3aed';

  const churnRisk = useMemo(() => {
    if (openDeals.length === 0 && totalRevenue === 0) return { level: 'high', label: 'Tinggi', color: '#dc2626' };
    if (healthScore < 50) return { level: 'high', label: 'Tinggi', color: '#dc2626' };
    if (healthScore < 70) return { level: 'medium', label: 'Sedang', color: '#d97706' };
    if (recentActivityCount === 0) return { level: 'medium', label: 'Sedang', color: '#d97706' };
    return { level: 'low', label: 'Rendah', color: '#059669' };
  }, [healthScore, openDeals, totalRevenue, recentActivityCount]);

  if (!canRead) return <div className="erp-page erp-scroll"><div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat laporan ini.</div></div>;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat customer 360..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(124,58,237,0.1)', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><UserCheck size={20} /></div>
          <div>
            <div className="erp-topbar-title">Customer 360</div>
            <div className="erp-topbar-sub">Profil lengkap customer — deals, aktivitas, tiket, health score, CLV</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={() => window.print()}><Printer size={14} /> Cetak</button>
        </div>
      </div>

      <div className="erp-scroll">
        {!selectedCustomer ? (
          <div style={{ marginBottom: 24 }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              <input
                type="text"
                className="erp-input"
                style={{ flex: 1, maxWidth: 400 }}
                placeholder="Cari customer (nama / email / perusahaan)..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <button type="submit" className="erp-btn-primary"><Search size={14} /> Cari</button>
              <button type="button" className="erp-btn" onClick={() => { setSearchInput(''); setSearchResults([]); }}><RefreshCw size={14} /></button>
            </form>
            {searchResults.length > 0 && (
              <div className="erp-card" style={{ overflow: 'hidden', marginBottom: 16 }}>
                <table className="erp-table">
                  <thead>
                    <tr><th>Nama</th><th>Tipe</th><th>Email</th><th>Perusahaan</th><th></th></tr>
                  </thead>
                  <tbody>
                    {searchResults.map((r, i) => (
                      <tr key={r.id || i}>
                        <td style={{ fontWeight: 600, fontSize: 12 }}>{r.name || r.first_name}</td>
                        <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: r.type === 'company' ? 'rgba(37,99,235,0.1)' : 'rgba(5,150,105,0.1)', color: r.type === 'company' ? '#2563eb' : '#059669' }}>{r.type === 'company' ? 'Company' : 'Contact'}</span></td>
                        <td style={{ fontSize: 11 }}>{r.email || '-'}</td>
                        <td style={{ fontSize: 11 }}>{r.company?.name || r.company_name || '-'}</td>
                        <td><button className="erp-btn" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => fetchCustomerDetail(r)}><Search size={12} /> Pilih</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {searchInput && searchResults.length === 0 && !loading && (
              <div className="erp-card" style={{ padding: 24, textAlign: 'center' }}>
                <UserCheck size={32} style={{ color: '#94a3b8', marginBottom: 8 }} />
                <p style={{ fontSize: 12, color: '#94a3b8' }}>Customer tidak ditemukan. Coba kata kunci lain.</p>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <button className="erp-btn" onClick={() => setSelectedCustomer(null)}><RefreshCw size={14} /> Kembali ke Pencarian</button>
              <button className="erp-btn" onClick={() => window.print()}><Download size={14} /> Export</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16, marginBottom: 24 }}>
              <div className="erp-card" style={{ padding: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#e0e7ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {selectedCustomer.type === 'company' ? <Building2 size={28} /> : <UserCheck size={28} />}
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>{selectedCustomer.type === 'company' ? selectedCustomer.name : `${selectedCustomer.first_name || ''} ${selectedCustomer.last_name || ''}`.trim()}</h2>
                    <p style={{ margin: 4, fontSize: 12, color: '#94a3b8' }}>{selectedCustomer.email}</p>
                    {selectedCustomer.company?.name && <p style={{ margin: 4, fontSize: 12, color: '#94a3b8' }}>{selectedCustomer.company.name}</p>}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 6 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', marginBottom: 4 }}>Total Revenue</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#059669' }}>{formatIDR(totalRevenue)}</div>
                  </div>
                  <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 6 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', marginBottom: 4 }}>Total Deals</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#2563eb' }}>{totalDeals}</div>
                  </div>
                  <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 6 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', marginBottom: 4 }}>Win Rate</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: winRate >= 50 ? '#059669' : '#dc2626' }}>{winRate.toFixed(1)}%</div>
                  </div>
                  <div style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 6 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', marginBottom: 4 }}>Avg Deal Size</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#d97706' }}>{formatIDR(avgDealSize)}</div>
                  </div>
                </div>
              </div>

              <div>
                <div className="erp-card" style={{ padding: 20, marginBottom: 16, textAlign: 'center' }}>
                  <div className="erp-card-label">Health Score</div>
                  <div style={{ position: 'relative', width: '100%', height: 120, margin: '20px 0' }}>
                    <svg width="100%" height="100%" viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r="48" fill="none" stroke="var(--border)" strokeWidth="8" />
                      <circle
                        cx="60" cy="60" r="48" fill="none"
                        stroke={healthColor}
                        strokeWidth="8" strokeDasharray={`${2 * Math.PI * 48}`}
                        strokeDashoffset={2 * Math.PI * 48 * (1 - healthScore / 100)}
                        style={{ transition: 'stroke-dashoffset 0.5s', transform: 'rotate(-90deg)', transformOrigin: 'center' }}
                      />
                      <text x="60" y="65" textAnchor="middle" style={{ fontSize: '20', fontWeight: 700, fill: healthColor }}>{healthScore}</text>
                      <text x="60" y="82" textAnchor="middle" style={{ fontSize: '9', fill: '#94a3b8' }}>dari 100</text>
                    </svg>
                    <div style={{ marginTop: 8, fontSize: 12, fontWeight: 600, color: healthColor }}>{healthLabel}</div>
                  </div>
                </div>

                <div className="erp-card" style={{ padding: 20, marginBottom: 16, textAlign: 'center' }}>
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}><ShieldCheck size={14} />CLV Estimate</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: '#059669' }}>{formatIDR(totalRevenue * 3)}</div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 4 }}>Projeksi 3x rata-rata periode</div>
                </div>

                <div className="erp-card" style={{ padding: 20, textAlign: 'center' }}>
                  <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}><AlertTriangle size={14} />Churn Risk</div>
                  <div style={{ fontSize: 20, fontWeight: 700, marginTop: 8, color: churnRisk.color }}>{churnRisk.label}</div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 4 }}>Berdasarkan aktivitas, revenue trend, & ticket sentiment</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
              <div className="erp-card" style={{ overflow: 'hidden' }}>
                <div className="erp-card-label" style={{ padding: '12px 16px', background: 'rgba(5,150,105,0.05)' }}>
                  <TrendingUp size={14} />
                  <span>Winning Deals</span>
                </div>
                <table className="erp-table">
                  <thead>
                    <tr><th>Opportunity</th><th style={{ textAlign: 'right' }}>Value</th><th>Close Date</th></tr>
                  </thead>
                  <tbody>
                    {wonDeals.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: '#94a3b8', fontSize: 11 }}>Belum ada deal won</td></tr>}
                    {wonDeals.map((o: any) => (
                      <tr key={o.id}>
                        <td style={{ fontSize: 11 }}>{o.name}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(o.expected_revenue)}</td>
                        <td style={{ fontSize: 11 }}>{o.actual_close_date ? new Date(o.actual_close_date).toLocaleDateString('id-ID') : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="erp-card" style={{ overflow: 'hidden' }}>
                <div className="erp-card-label" style={{ padding: '12px 16px', background: 'rgba(37,99,235,0.05)' }}>
                  <Clock size={14} />
                  <span>Open Deals</span>
                </div>
                <table className="erp-table">
                  <thead>
                    <tr><th>Opportunity</th><th style={{ textAlign: 'right' }}>Value</th><th>Owner</th></tr>
                  </thead>
                  <tbody>
                    {openDeals.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: '#94a3b8', fontSize: 11 }}>Tidak ada deal terbuka</td></tr>}
                    {openDeals.map((o: any) => (
                      <tr key={o.id}>
                        <td style={{ fontSize: 11 }}>{o.name}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>{formatIDR(o.expected_revenue)}</td>
                        <td style={{ fontSize: 11 }}>{o.owner_name || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
              <div className="erp-card" style={{ overflow: 'hidden' }}>
                <div className="erp-card-label" style={{ padding: '12px 16px', background: 'rgba(217,119,6,0.05)' }}>
                  <LifeBuoy size={14} />
                  <span>Support Tickets ({tickets.length})</span>
                </div>
                <table className="erp-table">
                  <thead>
                    <tr><th>Subject</th><th>Status</th><th>Created</th></tr>
                  </thead>
                  <tbody>
                    {tickets.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: '#94a3b8', fontSize: 11 }}>Tidak ada tiket</td></tr>}
                    {tickets.map((t: any) => (
                      <tr key={t.id}>
                        <td style={{ fontSize: 11 }}>{t.subject || t.title || '-'}</td>
                        <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 9, fontWeight: 700, background: t.status === 'open' ? 'rgba(220,38,38,0.1)' : t.status === 'pending' ? 'rgba(217,119,6,0.1)' : 'rgba(5,150,105,0.1)', color: t.status === 'open' ? '#dc2626' : t.status === 'pending' ? '#d97706' : '#059669' }}>{t.status}</span></td>
                        <td style={{ fontSize: 11 }}>{t.created_at ? new Date(t.created_at).toLocaleDateString('id-ID') : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="erp-card" style={{ overflow: 'hidden' }}>
                <div className="erp-card-label" style={{ padding: '12px 16px', background: 'rgba(124,58,237,0.05)' }}>
                  <Calendar size={14} />
                  <span>Recent Activities ({activities.length})</span>
                </div>
                <table className="erp-table">
                  <thead>
                    <tr><th>Activity</th><th>Type</th><th>Date</th></tr>
                  </thead>
                  <tbody>
                    {activities.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: '#94a3b8', fontSize: 11 }}>Tidak ada aktivitas</td></tr>}
                    {activities.slice(0, 10).map((a: any) => (
                      <tr key={a.id}>
                        <td style={{ fontSize: 11 }}>{a.subject || a.title || a.notes || '-'}</td>
                        <td style={{ fontSize: 11, color: '#94a3b8' }}>{a.type || a.activity_type || '-'}
</td>
                        <td style={{ fontSize: 11 }}>{a.created_at ? new Date(a.created_at).toLocaleDateString('id-ID') : a.due_date ? new Date(a.due_date).toLocaleDateString('id-ID') : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
