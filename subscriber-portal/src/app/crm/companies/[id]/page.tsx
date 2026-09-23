'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, Building2, Mail, Phone, Globe, Users, Handshake, LifeBuoy,
  DollarSign, TrendingUp, ExternalLink, Pencil, Trash2, AlertCircle, User, Layers, MapPin, Info,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
const fmtMonth = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' }) : '-');

interface CompanyDetail {
  id: string;
  name: string;
  industry_name?: string;
  segment_name?: string;
  territory_name?: string;
  annual_revenue?: number;
  employee_count?: number;
  website?: string;
  phone?: string;
  email?: string;
  partner_id?: string;
  owner_id?: string;
  owner_name?: string;
  created_at?: string;
}

interface ContactRow { id: string; first_name: string; last_name?: string; email?: string; phone?: string; job_title?: string; }
interface Deal {
  id: string; name: string; stage_name?: string; expected_revenue?: number;
  won?: boolean | null; expected_close_date?: string; actual_close_date?: string;
}
interface Ticket { id: string; ticket_number: string; subject: string; status: string; created_at?: string; }
interface ActivityRow { id: string; type: string; subject: string; status: string; due_date?: string; completed_at?: string; created_at?: string; }

const DEAL_STATUS: Record<string, { bg: string; color: string; label: string }> = {
  open: { bg: '#dbeafe', color: '#2563eb', label: 'Terbuka' },
  won: { bg: '#d1fae5', color: '#059669', label: 'Menang' },
  lost: { bg: '#fee2e2', color: '#dc2626', label: 'Kalah' },
};
const TICKET_STATUS: Record<string, { bg: string; color: string; label: string }> = {
  new: { bg: '#dbeafe', color: '#2563eb', label: 'Baru' },
  open: { bg: '#dbeafe', color: '#2563eb', label: 'Dibuka' },
  in_progress: { bg: '#fef3c7', color: '#d97706', label: 'Diproses' },
  waiting_customer: { bg: '#ede9fe', color: '#7c3aed', label: 'Menunggu' },
  resolved: { bg: '#d1fae5', color: '#059669', label: 'Selesai' },
  closed: { bg: '#f1f5f9', color: '#475569', label: 'Ditutup' },
};

function Chip({ bg, color, label }: { bg: string; color: string; label: string }) {
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: bg, color }}>{label}</span>;
}

export default function CompanyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const companyId = params.id as string;
  const { canUpdate, canDelete, canRead } = usePerm('/crm/companies');

  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('contacts');

  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [tabLoading, setTabLoading] = useState(false);

  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '', email: '', website: '', annual_revenue: '', employee_count: '' });
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/crm/companies/${companyId}`);
      if (res.success && res.data) {
        setCompany(res.data);
        setEditForm({
          name: res.data.name || '',
          phone: res.data.phone || '',
          email: res.data.email || '',
          website: res.data.website || '',
          annual_revenue: res.data.annual_revenue ? String(res.data.annual_revenue) : '',
          employee_count: res.data.employee_count ? String(res.data.employee_count) : '',
        });
      } else {
        setError('Perusahaan tidak ditemukan');
      }
    } catch (e: any) { setError(e?.message || 'Gagal memuat detail perusahaan'); }
    finally { setLoading(false); }
  }, [companyId]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const fetchTabData = useCallback(async (tab: string) => {
    setTabLoading(true);
    try {
      if (tab === 'contacts') {
        const res = await api.get(`/crm/contacts?company_id=${companyId}&limit=100`);
        setContacts(res.data || []);
      } else if (tab === 'deals') {
        const res = await api.get(`/crm/opportunities?company_id=${companyId}&limit=100`);
        setDeals(res.data || []);
      } else if (tab === 'activities') {
        const res = await api.get(`/crm/activities?company_id=${companyId}&limit=100`);
        setActivities(res.data || []);
      } else if (tab === 'tickets') {
        const res = await api.get(`/crm/support-tickets?company_id=${companyId}&limit=100`);
        setTickets(res.data || []);
      } else if (tab === 'revenue') {
        const res = await api.get(`/crm/opportunities?company_id=${companyId}&limit=100`);
        setDeals(res.data || []);
      }
    } catch (e: any) { notify(e?.message || 'Gagal memuat data tab', false); }
    finally { setTabLoading(false); }
  }, [companyId]);

  useEffect(() => { fetchTabData(activeTab); }, [activeTab, fetchTabData]);

  const stats = useMemo(() => {
    const open = deals.filter((d) => d.won === null || d.won === undefined);
    const won = deals.filter((d) => d.won === true);
    return {
      dealCount: deals.length,
      totalRevenue: won.reduce((s, d) => s + Number(d.expected_revenue || 0), 0),
      pipeline: open.reduce((s, d) => s + Number(d.expected_revenue || 0), 0),
      ticketCount: tickets.length,
    };
  }, [deals, tickets]);

  // revenue trend per bulan (dari deal, berdasarkan target/aktual close date)
  const revenueTrend = useMemo(() => {
    const months: { key: string; label: string; value: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('id-ID', { month: 'short' }), value: 0 });
    }
    deals.forEach((d) => {
      const dateStr = d.actual_close_date || d.expected_close_date;
      if (!dateStr) return;
      const dte = new Date(dateStr);
      const m = months.find((x) => x.key === `${dte.getFullYear()}-${dte.getMonth()}`);
      if (m) m.value += Number(d.expected_revenue || 0);
    });
    return months;
  }, [deals]);
  const maxRevenue = Math.max(1, ...revenueTrend.map((m) => m.value));

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.name.trim()) { notify('Nama perusahaan wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload: any = {
        name: editForm.name.trim(),
        phone: editForm.phone.trim() || null,
        email: editForm.email.trim() || null,
        website: editForm.website.trim() || null,
      };
      if (editForm.annual_revenue) payload.annual_revenue = Number(editForm.annual_revenue.replace(/\D/g, ''));
      if (editForm.employee_count) payload.employee_count = Number(editForm.employee_count.replace(/\D/g, ''));
      await api.put(`/crm/companies/${companyId}`, payload);
      notify('Perusahaan berhasil diperbarui');
      setShowEdit(false);
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal memperbarui perusahaan', false); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/crm/companies/${companyId}`);
      notify('Perusahaan berhasil dihapus');
      router.push('/crm/companies');
    } catch (e: any) { notify(e?.message || 'Gagal menghapus perusahaan', false); }
  };

  if (loading && !company) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat perusahaan..." /></div>;
  }

  if (error || !company) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', maxWidth: 420 }}>
            <AlertCircle size={40} style={{ color: '#dc2626', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{error || 'Perusahaan tidak ditemukan'}</h3>
            <Link href="/crm/companies" className="erp-btn erp-btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>
              Kembali ke Daftar Perusahaan
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || tabLoading} text="Memuat..." />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/companies')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">{company.name}</div>
            <div className="erp-topbar-sub">Company 360° View</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canUpdate && <button className="erp-btn" onClick={() => setShowEdit(true)}><Pencil size={14} /> Edit</button>}
          {canDelete && <button className="erp-btn" onClick={() => setDeleteConfirm(true)}><Trash2 size={14} style={{ color: '#dc2626' }} /> Hapus</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, alignItems: 'start' }}>
          {/* KOLOM UTAMA */}
          <div>
            {/* HEADER */}
            <div className="erp-card" style={{ padding: 20, marginBottom: 16, display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div style={{ width: 56, height: 56, borderRadius: 14, background: '#2563eb1a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Building2 size={26} style={{ color: '#2563eb' }} />
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>{company.name}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  {company.industry_name && <Chip bg="#dbeafe" color="#2563eb" label={company.industry_name} />}
                  {company.segment_name && <Chip bg="#ede9fe" color="#7c3aed" label={company.segment_name} />}
                  {company.territory_name && <Chip bg="#fef3c7" color="#d97706" label={company.territory_name} />}
                </div>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 10, fontSize: 12, color: '#94a3b8' }}>
                  {company.email && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Mail size={12} /> {company.email}</span>}
                  {company.phone && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={12} /> {company.phone}</span>}
                  {company.website && (
                    <a href={company.website.startsWith('http') ? company.website : `https://${company.website}`} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#2563eb', textDecoration: 'none' }}>
                      <Globe size={12} /> {company.website} <ExternalLink size={10} />
                    </a>
                  )}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.5px' }}>Annual Revenue</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#059669' }}>{company.annual_revenue ? formatIDR(Number(company.annual_revenue)) : '-'}</div>
                {company.employee_count != null && (
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>{fmt(company.employee_count)} karyawan</div>
                )}
              </div>
            </div>

            {/* STATS */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
              {[
                { label: 'Total Deal', value: fmt(stats.dealCount), color: '#2563eb', icon: Handshake },
                { label: 'Total Revenue (Won)', value: formatIDR(stats.totalRevenue), color: '#059669', icon: DollarSign },
                { label: 'Pipeline Terbuka', value: formatIDR(stats.pipeline), color: '#d97706', icon: TrendingUp },
                { label: 'Tiket Support', value: fmt(stats.ticketCount), color: '#dc2626', icon: LifeBuoy },
              ].map((s, i) => {
                const Icon = s.icon;
                return (
                  <div key={i} className="erp-card" style={{ padding: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8' }}>{s.label}</span>
                      <Icon size={14} style={{ color: s.color }} />
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>{s.value}</div>
                  </div>
                );
              })}
            </div>

            {/* TABS */}
            <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', gap: 4, overflowX: 'auto' }}>
                {[
                  { id: 'contacts', label: `Kontak (${contacts.length})`, icon: Users },
                  { id: 'deals', label: `Deal (${deals.length})`, icon: Handshake },
                  { id: 'activities', label: 'Aktivitas', icon: TrendingUp },
                  { id: 'tickets', label: `Tiket (${tickets.length})`, icon: LifeBuoy },
                  { id: 'revenue', label: 'Revenue', icon: DollarSign },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', fontSize: 12, fontWeight: 600,
                        color: isActive ? '#2563eb' : '#94a3b8', whiteSpace: 'nowrap', cursor: 'pointer',
                        background: 'transparent', border: 'none',
                        borderBottom: `2px solid ${isActive ? '#2563eb' : 'transparent'}`,
                        transition: 'all 0.15s',
                      }}
                    >
                      <Icon size={14} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB: KONTAK */}
              {activeTab === 'contacts' && (
                <table className="erp-table">
                  <thead><tr><th>Nama</th><th>Jabatan</th><th>Email</th><th>Telepon</th></tr></thead>
                  <tbody>
                    {contacts.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada kontak</td></tr>}
                    {contacts.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <Link href={`/crm/contacts/${c.id}`} style={{ fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>
                            {[c.first_name, c.last_name].filter(Boolean).join(' ')}
                          </Link>
                        </td>
                        <td>{c.job_title || '-'}</td>
                        <td>{c.email || '-'}</td>
                        <td>{c.phone || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {/* TAB: DEAL */}
              {activeTab === 'deals' && (
                <table className="erp-table">
                  <thead><tr><th>Nama Deal</th><th>Tahap</th><th>Nilai</th><th>Status</th><th>Target Tutup</th></tr></thead>
                  <tbody>
                    {deals.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada deal</td></tr>}
                    {deals.map((d) => {
                      const st = d.won === true ? DEAL_STATUS.won : d.won === false ? DEAL_STATUS.lost : DEAL_STATUS.open;
                      return (
                        <tr key={d.id}>
                          <td style={{ fontWeight: 600 }}>{d.name}</td>
                          <td>{d.stage_name || '-'}</td>
                          <td>{formatIDR(Number(d.expected_revenue || 0))}</td>
                          <td><Chip bg={st.bg} color={st.color} label={st.label} /></td>
                          <td>{fmtDate(d.expected_close_date)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {/* TAB: AKTIVITAS */}
              {activeTab === 'activities' && (
                <table className="erp-table">
                  <thead><tr><th>Jenis</th><th>Subjek</th><th>Status</th><th>Tanggal</th></tr></thead>
                  <tbody>
                    {activities.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada aktivitas</td></tr>}
                    {activities.map((a) => (
                      <tr key={a.id}>
                        <td><Chip bg="#dbeafe" color="#2563eb" label={a.type} /></td>
                        <td style={{ fontWeight: 600 }}>{a.subject}</td>
                        <td>
                          {a.status === 'completed'
                            ? <Chip bg="#d1fae5" color="#059669" label="Selesai" />
                            : <Chip bg="#fef3c7" color="#d97706" label={a.status} />}
                        </td>
                        <td>{fmtDate(a.completed_at || a.due_date || a.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {/* TAB: TIKET */}
              {activeTab === 'tickets' && (
                <table className="erp-table">
                  <thead><tr><th>Nomor</th><th>Subjek</th><th>Status</th><th>Dibuat</th></tr></thead>
                  <tbody>
                    {tickets.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada tiket</td></tr>}
                    {tickets.map((t) => {
                      const st = TICKET_STATUS[t.status] || { bg: '#f1f5f9', color: '#475569', label: t.status };
                      return (
                        <tr key={t.id}>
                          <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{t.ticket_number}</td>
                          <td style={{ fontWeight: 600 }}>{t.subject}</td>
                          <td><Chip bg={st.bg} color={st.color} label={st.label} /></td>
                          <td>{fmtDate(t.created_at)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {/* TAB: REVENUE */}
              {activeTab === 'revenue' && (
                <div style={{ padding: 20 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
                    <div style={{ padding: 14, borderRadius: 10, background: '#d1fae5' }} className="dark-keep-bg">
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>Revenue Won</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#059669' }}>{formatIDR(stats.totalRevenue)}</div>
                    </div>
                    <div style={{ padding: 14, borderRadius: 10, background: '#dbeafe' }} className="dark-keep-bg">
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#2563eb', textTransform: 'uppercase' }}>Pipeline</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#2563eb' }}>{formatIDR(stats.pipeline)}</div>
                    </div>
                    <div style={{ padding: 14, borderRadius: 10, background: '#ede9fe' }} className="dark-keep-bg">
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase' }}>Annual Revenue</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#7c3aed' }}>{company.annual_revenue ? formatIDR(Number(company.annual_revenue)) : '-'}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', marginBottom: 12 }}>
                    Tren Revenue per Bulan (6 bulan terakhir)
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 130 }}>
                    {revenueTrend.map((m, i) => (
                      <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)' }}>{m.value >= 1_000_000 ? `${fmt(Math.round(m.value / 1_000_000))} Jt` : fmt(m.value)}</span>
                        <div
                          className="dark-keep-bg"
                          style={{ width: '100%', maxWidth: 48, height: `${(m.value / maxRevenue) * 100}%`, minHeight: m.value > 0 ? 6 : 2, background: '#059669', borderRadius: '6px 6px 0 0', opacity: 0.85 }}
                        />
                        <span style={{ fontSize: 10.5, color: '#94a3b8' }}>{m.label}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 16, fontSize: 11, color: '#94a3b8' }}>
                    Berdasarkan {deals.length} deal terkait perusahaan ini (nilai expected_revenue).
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SIDEBAR */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: 20 }}>
              <div className="erp-card-label" style={{ marginBottom: 14 }}>
                <Info size={15} style={{ color: '#2563eb' }} />
                <span>Informasi Cepat</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
                {[
                  { label: 'Industri', value: company.industry_name || '-', icon: Layers },
                  { label: 'Segmen', value: company.segment_name || '-', icon: Building2 },
                  { label: 'Wilayah', value: company.territory_name || '-', icon: MapPin },
                  { label: 'Owner', value: company.owner_name || '-', icon: User },
                  { label: 'Dibuat', value: fmtDate(company.created_at), icon: TrendingUp },
                ].map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Icon size={13} style={{ color: '#94a3b8', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>{item.label}</div>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{item.value}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="erp-card" style={{ padding: 20 }}>
              <div className="erp-card-label" style={{ marginBottom: 14 }}>
                <ExternalLink size={15} style={{ color: '#7c3aed' }} />
                <span>Partner Module</span>
              </div>
              {company.partner_id ? (
                <>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 10 }}>Akun perusahaan ini tertaut dengan partner:</div>
                  <div style={{ fontFamily: 'monospace', fontSize: 11, padding: '8px 10px', borderRadius: 8, background: 'var(--border, #e2e8f0)', wordBreak: 'break-all', marginBottom: 12 }}>
                    {company.partner_id}
                  </div>
                  <Link href="/partner" className="erp-btn erp-btn-primary" style={{ width: '100%', justifyContent: 'center', textDecoration: 'none' }}>
                    Buka Modul Partner
                  </Link>
                </>
              ) : (
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  Perusahaan ini belum tertaut dengan akun partner di modul Partner.
                </div>
              )}
            </div>

            <div className="erp-card" style={{ padding: 20 }}>
              <div className="erp-card-label" style={{ marginBottom: 14 }}>
                <Users size={15} style={{ color: '#059669' }} />
                <span>Tautan Cepat</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link href={`/crm/contacts?company_id=${companyId}`} className="erp-btn" style={{ justifyContent: 'flex-start', textDecoration: 'none' }}>
                  <Users size={14} /> Lihat Semua Kontak
                </Link>
                <Link href="/crm/opportunities" className="erp-btn" style={{ justifyContent: 'flex-start', textDecoration: 'none' }}>
                  <Handshake size={14} /> Pipeline Opportunities
                </Link>
                <Link href="/crm/leads" className="erp-btn" style={{ justifyContent: 'flex-start', textDecoration: 'none' }}>
                  <TrendingUp size={14} /> Daftar Leads
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* EDIT DRAWER */}
      {showEdit && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowEdit(false)}>
          <div className="erp-drawer" style={{ width: 560 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">Edit Perusahaan</span>
              <button className="erp-btn-icon" onClick={() => setShowEdit(false)}>×</button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="erp-drawer-body">
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Perusahaan *</label>
                    <input className="erp-input" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Email</label>
                    <input className="erp-input" type="email" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Telepon</label>
                    <input className="erp-input" value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} />
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Website</label>
                    <input className="erp-input" value={editForm.website} onChange={(e) => setEditForm((f) => ({ ...f, website: e.target.value }))} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Jumlah Karyawan</label>
                    <input className="erp-input" value={editForm.employee_count} onChange={(e) => setEditForm((f) => ({ ...f, employee_count: e.target.value.replace(/\D/g, '') }))} />
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Annual Revenue (Rp)</label>
                    <input className="erp-input" value={editForm.annual_revenue} onChange={(e) => setEditForm((f) => ({ ...f, annual_revenue: e.target.value.replace(/\D/g, '') }))} />
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowEdit(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleteConfirm && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && setDeleteConfirm(false)}>
          <div className="erp-modal" style={{ width: 380, padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Hapus Perusahaan</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>
              Yakin ingin menghapus <strong>{company.name}</strong>?
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="erp-btn" onClick={() => setDeleteConfirm(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleDelete} style={{ background: '#dc2626' }}>Hapus</button>
            </div>
          </div>
        </div>
      )}
</div>
  );
}
