'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Plus, RefreshCw, Trash2, ChevronLeft, ChevronRight, Search,
  AlertTriangle, Clock, CheckCircle2, XCircle, Edit, Download, X, LifeBuoy
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Ticket {
  id: string;
  ticket_number: string;
  subject: string;
  description?: string;
  status: string;
  priority_id?: string;
  priority_name?: string;
  category_id?: string;
  category_name?: string;
  company_id?: string;
  company_name?: string;
  contact_id?: string;
  contact_name?: string;
  assigned_to?: string;
  assigned_to_name?: string;
  sla_response_status?: string;
  sla_resolution_status?: string;
  created_at?: string;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  new: { bg: '#f1f5f9', color: '#475569', label: 'Baru' },
  open: { bg: '#dbeafe', color: '#2563eb', label: 'Terbuka' },
  in_progress: { bg: '#fef3c7', color: '#d97706', label: 'Diproses' },
  waiting_customer: { bg: '#f3e8ff', color: '#7c3aed', label: 'Menunggu Customer' },
  resolved: { bg: '#d1fae5', color: '#059669', label: 'Selesai' },
  closed: { bg: '#e0e7ff', color: '#4f46e5', label: 'Ditutup' },
};

const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export default function TicketsPage() {
  const { canCreate, canDelete, canRead } = usePerm('/crm/tickets');

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [priorities, setPriorities] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals & Drawers
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Ticket | null>(null);
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    ticket_number: '',
    subject: '',
    description: '',
    status: 'new',
    priority_id: '',
    category_id: '',
    company_id: '',
    contact_id: '',
    assigned_to: '',
  });
  const [formSaving, setFormSaving] = useState(false);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (priorityFilter) params.set('priority_id', priorityFilter);
      const res = await api.get(`/crm/support-tickets?${params.toString()}`);
      setTickets(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data ticket', false); }
    finally { setLoading(false); }
  }, [page, search, statusFilter, priorityFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/crm/masters/ticket-categories').then(r => setCategories(r.data || [])).catch(() => {});
    api.get('/crm/masters/ticket-priorities').then(r => setPriorities(r.data || [])).catch(() => {});
    api.get('/crm/companies?limit=100').then(r => setCompanies(r.data || [])).catch(() => {});
    api.get('/crm/contacts?limit=100').then(r => setContacts(r.data || [])).catch(() => {});
    api.get('/crm/masters/sales-reps').then(r => setAgents(r.data || [])).catch(() => {});
  }, []);

  const openCreateModal = () => {
    setEditingTicket(null);
    const num = `TKT/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${String(Math.floor(Math.random() * 9000) + 1000)}`;
    setFormData({
      ticket_number: num,
      subject: '',
      description: '',
      status: 'new',
      priority_id: priorities[0]?.id || '',
      category_id: categories[0]?.id || '',
      company_id: '',
      contact_id: '',
      assigned_to: '',
    });
    setIsFormOpen(true);
  };

  const openEditModal = (t: Ticket) => {
    setEditingTicket(t);
    setFormData({
      ticket_number: t.ticket_number || '',
      subject: t.subject || '',
      description: t.description || '',
      status: t.status || 'new',
      priority_id: t.priority_id || '',
      category_id: t.category_id || '',
      company_id: t.company_id || '',
      contact_id: t.contact_id || '',
      assigned_to: t.assigned_to || '',
    });
    setIsFormOpen(true);
  };

  const handleSaveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subject.trim()) return notify('Subjek tiket wajib diisi', false);
    setFormSaving(true);
    try {
      const payload = {
        ...formData,
        priority_id: formData.priority_id || undefined,
        category_id: formData.category_id || undefined,
        company_id: formData.company_id || undefined,
        contact_id: formData.contact_id || undefined,
        assigned_to: formData.assigned_to || undefined,
      };
      if (editingTicket) {
        await api.put(`/crm/support-tickets/${editingTicket.id}`, payload);
        notify('Tiket berhasil diperbarui');
      } else {
        await api.post('/crm/support-tickets', payload);
        notify('Tiket baru berhasil dibuat');
      }
      setIsFormOpen(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan tiket', false);
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/support-tickets/${deleteTarget.id}`);
      notify('Tiket berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus tiket', false); }
  };

  const handleExport = () => {
    try {
      const header = 'No Tiket,Subjek,Perusahaan,Kontak,Status,Prioritas,Petugas,Dibuat\n';
      const csv = tickets.map(t =>
        [t.ticket_number, t.subject, t.company_name, t.contact_name, t.status, t.priority_name, t.assigned_to_name, t.created_at]
          .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
      ).join('\n');
      const blob = new Blob(['\ufeff' + header + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Support_Tickets_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e: any) { notify(e?.message || 'Gagal mengekspor', false); }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat tiket..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Customer Support & Helpdesk</div>
          <div className="erp-topbar-sub">Kelola keluhan, permintaan bantuan, dan tiket layanan — {total} tiket</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
              <Plus size={14} /> Buat Tiket Baru
            </button>
          )}
          <button className="erp-btn" onClick={handleExport}>
            <Download size={14} /> Export
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total Tiket', value: total, icon: LifeBuoy, color: '#2563eb', bg: '#dbeafe' },
            { label: 'Tiket Terbuka & Proses', value: tickets.filter(t => ['new', 'open', 'in_progress'].includes(t.status)).length, icon: Clock, color: '#d97706', bg: '#fef3c7' },
            { label: 'Selesai & Ditutup', value: tickets.filter(t => ['resolved', 'closed'].includes(t.status)).length, icon: CheckCircle2, color: '#059669', bg: '#d1fae5' },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: card.bg, color: card.color }} className="dark-keep-bg">
                  <Icon size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{card.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-main)' }}>{card.value}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* FILTER BAR */}
        <div className="erp-card" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flex: 1, minWidth: 240 }}>
            <input
              type="text"
              placeholder="Cari no tiket, subjek..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="erp-input"
            />
            <button type="submit" className="erp-btn erp-btn-primary"><Search size={14} /></button>
          </form>

          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="erp-select"
            style={{ width: 170 }}
          >
            <option value="">Semua Status</option>
            {Object.entries(STATUS_BADGES).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
            className="erp-select"
            style={{ width: 170 }}
          >
            <option value="">Semua Prioritas</option>
            {priorities.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          {(search || statusFilter || priorityFilter) && (
            <button
              onClick={() => { setSearch(''); setSearchInput(''); setStatusFilter(''); setPriorityFilter(''); setPage(1); }}
              className="erp-btn"
              title="Reset Filter"
            >
              <RefreshCw size={14} />
            </button>
          )}
        </div>

        {/* TABLE */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No Tiket</th>
                  <th>Subjek Permasalahan</th>
                  <th>Perusahaan / Kontak</th>
                  <th>Status</th>
                  <th>Prioritas</th>
                  <th>Petugas (Agent)</th>
                  <th>Tanggal Dibuat</th>
                  <th style={{ textAlign: 'right', width: 100 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {tickets.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                      Tidak ada tiket support ditemukan.
                    </td>
                  </tr>
                ) : (
                  tickets.map((t) => {
                    const badge = STATUS_BADGES[t.status] || { bg: '#f1f5f9', color: '#475569', label: t.status };
                    return (
                      <tr key={t.id}>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13, color: '#2563eb' }}>{t.ticket_number}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{t.subject}</div>
                          {t.description && <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{t.description.slice(0, 60)}...</div>}
                        </td>
                        <td>
                          <div>{t.company_name || '-'}</div>
                          {t.contact_name && <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{t.contact_name}</div>}
                        </td>
                        <td>
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: badge.bg, color: badge.color }} className="dark-keep-bg">
                            {badge.label}
                          </span>
                        </td>
                        <td>{t.priority_name || 'Normal'}</td>
                        <td>{t.assigned_to_name || '-'}</td>
                        <td style={{ fontSize: 12 }}>{fmtDate(t.created_at)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            <button
                              className="erp-btn-icon"
                              title="Edit Tiket"
                              onClick={() => openEditModal(t)}
                            >
                              <Edit size={14} />
                            </button>
                            {canDelete && (
                              <button
                                className="erp-btn-icon"
                                title="Hapus Tiket"
                                style={{ color: '#dc2626' }}
                                onClick={() => setDeleteTarget(t)}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>Halaman {page} dari {totalPages}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="erp-btn erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
                <button className="erp-btn erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CREATE / EDIT DRAWER */}
      {isFormOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsFormOpen(false)}>
          <div className="erp-drawer erp-drawer-half" onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                {editingTicket ? 'Edit Tiket Support' : 'Buat Tiket Support Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setIsFormOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveTicket} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">No. Tiket *</label>
                      <input
                        className="erp-input"
                        value={formData.ticket_number}
                        onChange={e => setFormData({ ...formData, ticket_number: e.target.value })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Status</label>
                      <select
                        className="erp-select"
                        value={formData.status}
                        onChange={e => setFormData({ ...formData, status: e.target.value })}
                      >
                        {Object.entries(STATUS_BADGES).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Subjek / Judul Tiket *</label>
                    <input
                      className="erp-input"
                      placeholder="e.g. Kendala login portal dan sinkronisasi data"
                      value={formData.subject}
                      onChange={e => setFormData({ ...formData, subject: e.target.value })}
                      required
                    />
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Perusahaan</label>
                      <select
                        className="erp-select"
                        value={formData.company_id}
                        onChange={e => setFormData({ ...formData, company_id: e.target.value })}
                      >
                        <option value="">Pilih Perusahaan...</option>
                        {companies.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Kontak Pelapor</label>
                      <select
                        className="erp-select"
                        value={formData.contact_id}
                        onChange={e => setFormData({ ...formData, contact_id: e.target.value })}
                      >
                        <option value="">Pilih Kontak...</option>
                        {contacts.map(c => (
                          <option key={c.id} value={c.id}>{c.first_name} {c.last_name || ''}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Kategori</label>
                      <select
                        className="erp-select"
                        value={formData.category_id}
                        onChange={e => setFormData({ ...formData, category_id: e.target.value })}
                      >
                        <option value="">Pilih Kategori...</option>
                        {categories.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Prioritas</label>
                      <select
                        className="erp-select"
                        value={formData.priority_id}
                        onChange={e => setFormData({ ...formData, priority_id: e.target.value })}
                      >
                        <option value="">Pilih Prioritas...</option>
                        {priorities.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Petugas Helpdesk (Assigned To)</label>
                    <select
                      className="erp-select"
                      value={formData.assigned_to}
                      onChange={e => setFormData({ ...formData, assigned_to: e.target.value })}
                    >
                      <option value="">Pilih Petugas...</option>
                      {agents.map(r => (
                        <option key={r.id} value={r.id}>{r.name || r.full_name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Deskripsi Lengkap Masalah</label>
                    <textarea
                      className="erp-textarea"
                      rows={4}
                      placeholder="Jelaskan detail kendala teknis atau kebutuhan customer..."
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setIsFormOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={formSaving}>
                  {formSaving ? 'Menyimpan...' : (editingTicket ? 'Simpan Perubahan' : 'Buat Tiket')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteTarget && (
        <div className="erp-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="erp-modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Hapus Tiket</span>
              <button className="erp-btn-icon" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13 }}>
                Apakah Anda yakin ingin menghapus tiket <strong>{deleteTarget.ticket_number}</strong>?
              </p>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setDeleteTarget(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" style={{ background: '#dc2626' }} onClick={handleDelete}>
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
</div>
  );
}
