'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft, User, Mail, Phone, Briefcase, Building2, Calendar,
  Activity, Handshake, LifeBuoy, History, Pencil, Trash2, AlertCircle,
  ChevronRight, Clock,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
const fmtDateTime = (d?: string) => (d ? new Date(d).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-');

interface ContactDetail {
  id: string;
  first_name: string;
  last_name?: string;
  email?: string;
  phone?: string;
  job_title?: string;
  company_id?: string;
  company_name?: string;
  owner_id?: string;
  owner_name?: string;
  partner_id?: string;
  created_at?: string;
  updated_at?: string;
}

interface Deal {
  id: string; name: string; stage_name?: string; expected_revenue?: number; won?: boolean | null; expected_close_date?: string;
}
interface Ticket {
  id: string; ticket_number: string; subject: string; status: string; priority?: string; created_at?: string;
}
interface ActivityItem {
  id: string; type: string; subject: string; description?: string; status: string; due_date?: string; completed_at?: string; created_at?: string;
}

const DEAL_STATUS: Record<string, { bg: string; color: string; label: string }> = {
  open: { bg: '#dbeafe', color: '#2563eb', label: 'Terbuka' },
  won: { bg: '#d1fae5', color: '#059669', label: 'Menang' },
  lost: { bg: '#fee2e2', color: '#dc2626', label: 'Kalah' },
};

const TICKET_STATUS: Record<string, { bg: string; color: string; label: string }> = {
  new: { bg: '#dbeafe', color: '#2563eb', label: 'Baru' },
  open: { bg: '#dbeafe', color: '#2563eb', label: 'Dibuka' },
  in_progress: { bg: '#fef3c7', color: '#d97706', label: 'Diproses' },
  waiting_customer: { bg: '#ede9fe', color: '#7c3aed', label: 'Menunggu Pelanggan' },
  resolved: { bg: '#d1fae5', color: '#059669', label: 'Selesai' },
  closed: { bg: '#f1f5f9', color: '#475569', label: 'Ditutup' },
};

const ACTIVITY_LABEL: Record<string, string> = {
  call: 'Panggilan', meeting: 'Rapat', email: 'Email', task: 'Tugas',
  note: 'Catatan', demo: 'Demo', follow_up: 'Tindak Lanjut',
};

function Chip({ bg, color, label }: { bg: string; color: string; label: string }) {
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: bg, color }}>{label}</span>;
}

export default function ContactDetailPage() {
  const params = useParams();
  const router = useRouter();
  const contactId = params.id as string;
  const { canUpdate, canDelete, canRead } = usePerm('/crm/contacts');

  const [contact, setContact] = useState<ContactDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('activities');

  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [tabLoading, setTabLoading] = useState(false);

  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({ first_name: '', last_name: '', email: '', phone: '', job_title: '' });
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fullName = contact ? [contact.first_name, contact.last_name].filter(Boolean).join(' ') : '-';

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/crm/contacts/${contactId}`);
      if (res.success && res.data) {
        setContact(res.data);
        setEditForm({
          first_name: res.data.first_name || '',
          last_name: res.data.last_name || '',
          email: res.data.email || '',
          phone: res.data.phone || '',
          job_title: res.data.job_title || '',
        });
      } else {
        setError('Kontak tidak ditemukan');
      }
    } catch (e: any) { setError(e?.message || 'Gagal memuat detail kontak'); }
    finally { setLoading(false); }
  }, [contactId]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const fetchTabData = useCallback(async (tab: string) => {
    setTabLoading(true);
    try {
      if (tab === 'activities') {
        const res = await api.get(`/crm/activities?contact_id=${contactId}&limit=100`);
        setActivities(res.data || []);
      } else if (tab === 'deals') {
        const res = await api.get(`/crm/opportunities?contact_id=${contactId}&limit=100`);
        setDeals(res.data || []);
      } else if (tab === 'tickets') {
        const res = await api.get(`/crm/support-tickets?contact_id=${contactId}&limit=100`);
        setTickets(res.data || []);
      }
    } catch (e: any) { notify(e?.message || 'Gagal memuat data tab', false); }
    finally { setTabLoading(false); }
  }, [contactId]);

  useEffect(() => { fetchTabData(activeTab); }, [activeTab, fetchTabData]);

  const stats = useMemo(() => {
    const openDeals = deals.filter((d) => d.won === null || d.won === undefined);
    const wonDeals = deals.filter((d) => d.won === true);
    return {
      dealCount: deals.length,
      pipelineValue: openDeals.reduce((s, d) => s + Number(d.expected_revenue || 0), 0),
      wonValue: wonDeals.reduce((s, d) => s + Number(d.expected_revenue || 0), 0),
      ticketCount: tickets.length,
      activityCount: activities.length,
    };
  }, [deals, tickets, activities]);

  const timeline = useMemo(() => {
    const items: { date: string; kind: string; title: string; desc?: string; chipBg: string; chipColor: string; chipLabel: string }[] = [];
    activities.forEach((a) => items.push({
      date: a.completed_at || a.created_at || a.due_date || '',
      kind: 'activity', title: a.subject, desc: a.description,
      chipBg: '#dbeafe', chipColor: '#2563eb', chipLabel: ACTIVITY_LABEL[a.type] || a.type,
    }));
    deals.forEach((d) => items.push({
      date: d.expected_close_date || '', kind: 'deal', title: d.name,
      desc: `Nilai: ${formatIDR(Number(d.expected_revenue || 0))}`,
      chipBg: '#d1fae5', chipColor: '#059669', chipLabel: 'Deal',
    }));
    tickets.forEach((t) => items.push({
      date: t.created_at || '', kind: 'ticket', title: `${t.ticket_number} — ${t.subject}`,
      chipBg: '#fef3c7', chipColor: '#d97706', chipLabel: 'Tiket',
    }));
    return items
      .filter((i) => i.date)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 50);
  }, [activities, deals, tickets]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.first_name.trim()) { notify('Nama depan wajib diisi', false); return; }
    setSaving(true);
    try {
      await api.put(`/crm/contacts/${contactId}`, {
        first_name: editForm.first_name.trim(),
        last_name: editForm.last_name.trim() || null,
        email: editForm.email.trim() || null,
        phone: editForm.phone.trim() || null,
        job_title: editForm.job_title.trim() || null,
      });
      notify('Kontak berhasil diperbarui');
      setShowEdit(false);
      fetchDetail();
    } catch (e: any) { notify(e?.message || 'Gagal memperbarui kontak', false); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/crm/contacts/${contactId}`);
      notify('Kontak berhasil dihapus');
      router.push('/crm/contacts');
    } catch (e: any) { notify(e?.message || 'Gagal menghapus kontak', false); }
  };

  if (loading && !contact) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat detail kontak..." /></div>;
  }

  if (error || !contact) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', maxWidth: 420 }}>
            <AlertCircle size={40} style={{ color: '#dc2626', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{error || 'Kontak tidak ditemukan'}</h3>
            <Link href="/crm/contacts" className="erp-btn erp-btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>
              Kembali ke Daftar Kontak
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
          <button className="erp-btn-icon" onClick={() => router.push('/crm/contacts')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">{fullName}</div>
            <div className="erp-topbar-sub">Detail kontak</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canUpdate && <button className="erp-btn" onClick={() => setShowEdit(true)}><Pencil size={14} /> Edit</button>}
          {canDelete && <button className="erp-btn" onClick={() => setDeleteConfirm(true)}><Trash2 size={14} style={{ color: '#dc2626' }} /> Hapus</button>}
        </div>
      </div>

      <div className="erp-scroll">
        {/* HEADER CARD */}
        <div className="erp-card" style={{ padding: 20, marginBottom: 16, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: '#2563eb1a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <User size={26} style={{ color: '#2563eb' }} />
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-main)' }}>{fullName}</div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 6, fontSize: 12, color: '#94a3b8' }}>
              {contact.email && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Mail size={12} /> {contact.email}</span>}
              {contact.phone && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Phone size={12} /> {contact.phone}</span>}
              {contact.job_title && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Briefcase size={12} /> {contact.job_title}</span>}
            </div>
          </div>
          {contact.company_id && (
            <Link href={`/crm/companies/${contact.company_id}`} className="erp-btn" style={{ textDecoration: 'none' }}>
              <Building2 size={14} /> {contact.company_name || 'Lihat Perusahaan'} <ChevronRight size={12} />
            </Link>
          )}
        </div>

        {/* STATS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 16 }}>
          {[
            { label: 'Total Deal', value: fmt(stats.dealCount), color: '#2563eb' },
            { label: 'Nilai Pipeline', value: formatIDR(stats.pipelineValue), color: '#d97706' },
            { label: 'Nilai Dimenangkan', value: formatIDR(stats.wonValue), color: '#059669' },
            { label: 'Tiket Support', value: fmt(stats.ticketCount), color: '#dc2626' },
            { label: 'Aktivitas', value: fmt(stats.activityCount), color: '#7c3aed' },
          ].map((s, i) => (
            <div key={i} className="erp-card" style={{ padding: 14 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{s.value}</div>
              <div style={{ width: 28, height: 3, borderRadius: 2, background: s.color, marginTop: 8 }} className="dark-keep-bg" />
            </div>
          ))}
        </div>

        {/* TABS */}
        <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', gap: 4, overflowX: 'auto' }}>
            {[
              { id: 'activities', label: `Aktivitas (${activities.length})`, icon: Activity },
              { id: 'deals', label: `Deal (${deals.length})`, icon: Handshake },
              { id: 'tickets', label: `Tiket (${tickets.length})`, icon: LifeBuoy },
              { id: 'timeline', label: 'Timeline', icon: History },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', fontSize: 12, fontWeight: 600,
                    borderBottom: `2px solid ${isActive ? '#2563eb' : 'transparent'}`,
                    color: isActive ? '#2563eb' : '#94a3b8',
                    whiteSpace: 'nowrap', transition: 'all 0.15s', background: 'transparent', border: 'none',
                    borderBottomWidth: 2, borderBottomStyle: 'solid', borderBottomColor: isActive ? '#2563eb' : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div style={{ padding: 0 }}>
            {/* TAB: ACTIVITIES */}
            {activeTab === 'activities' && (
              <table className="erp-table">
                <thead><tr><th>Jenis</th><th>Subjek</th><th>Status</th><th>Jatuh Tempo</th><th>Selesai</th></tr></thead>
                <tbody>
                  {activities.length === 0 && (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada aktivitas</td></tr>
                  )}
                  {activities.map((a) => (
                    <tr key={a.id}>
                      <td><Chip bg="#dbeafe" color="#2563eb" label={ACTIVITY_LABEL[a.type] || a.type} /></td>
                      <td style={{ fontWeight: 600 }}>{a.subject}</td>
                      <td>
                        {a.status === 'completed'
                          ? <Chip bg="#d1fae5" color="#059669" label="Selesai" />
                          : <Chip bg="#fef3c7" color="#d97706" label={a.status === 'planned' ? 'Direncanakan' : a.status} />}
                      </td>
                      <td>{fmtDateTime(a.due_date)}</td>
                      <td>{fmtDateTime(a.completed_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* TAB: DEALS */}
            {activeTab === 'deals' && (
              <table className="erp-table">
                <thead><tr><th>Nama Deal</th><th>Tahap</th><th>Nilai</th><th>Status</th><th>Target Tutup</th></tr></thead>
                <tbody>
                  {deals.length === 0 && (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada deal</td></tr>
                  )}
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

            {/* TAB: TICKETS */}
            {activeTab === 'tickets' && (
              <table className="erp-table">
                <thead><tr><th>Nomor</th><th>Subjek</th><th>Status</th><th>Dibuat</th></tr></thead>
                <tbody>
                  {tickets.length === 0 && (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada tiket</td></tr>
                  )}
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

            {/* TAB: TIMELINE */}
            {activeTab === 'timeline' && (
              <div style={{ padding: 20 }}>
                {timeline.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>
                    <History size={28} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    Belum ada riwayat aktivitas
                  </div>
                )}
                {timeline.map((item, i) => (
                  <div key={i} style={{ display: 'flex', gap: 12, paddingBottom: i < timeline.length - 1 ? 16 : 0, position: 'relative' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={{ width: 9, height: 9, borderRadius: '50%', background: item.chipColor, flexShrink: 0 }} className="dark-keep-bg" />
                      {i < timeline.length - 1 && <div style={{ width: 2, flex: 1, background: 'var(--border)', marginTop: 4 }} />}
                    </div>
                    <div style={{ flex: 1, paddingBottom: 2 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-main)' }}>{item.title}</span>
                        <Chip bg={item.chipBg} color={item.chipColor} label={item.chipLabel} />
                      </div>
                      {item.desc && <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>{item.desc}</div>}
                      <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 3, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={10} /> {fmtDateTime(item.date)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: 12, fontSize: 11, color: '#94a3b8', display: 'flex', gap: 16 }}>
          <span>Dibuat: {fmtDate(contact.created_at)}</span>
          <span>Diperbarui: {fmtDate(contact.updated_at)}</span>
          {contact.owner_name && <span>Owner: {contact.owner_name}</span>}
        </div>
      </div>

      {/* EDIT DRAWER */}
      {showEdit && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowEdit(false)}>
          <div className="erp-drawer" style={{ width: 560 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">Edit Kontak</span>
              <button className="erp-btn-icon" onClick={() => setShowEdit(false)}>×</button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="erp-drawer-body">
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Depan *</label>
                    <input className="erp-input" value={editForm.first_name} onChange={(e) => setEditForm((f) => ({ ...f, first_name: e.target.value }))} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nama Belakang</label>
                    <input className="erp-input" value={editForm.last_name} onChange={(e) => setEditForm((f) => ({ ...f, last_name: e.target.value }))} />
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
                    <label className="erp-label">Jabatan</label>
                    <input className="erp-input" value={editForm.job_title} onChange={(e) => setEditForm((f) => ({ ...f, job_title: e.target.value }))} />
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
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Hapus Kontak</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>
              Yakin ingin menghapus kontak <strong>{fullName}</strong>?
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
