'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import CrmImportModal from '@/components/crm/CrmImportModal';
import {
  Users, Search, Plus, RefreshCw, Trash2, Building2, UserPlus,
  ChevronLeft, ChevronRight, Mail, Phone, Briefcase, Edit, Upload, Download, X
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

interface Contact {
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
  created_at?: string;
}

const fullName = (c: Contact) => [c.first_name, c.last_name].filter(Boolean).join(' ') || '-';

const SAMPLE_COLUMNS = [
  { key: 'first_name', label: 'Nama Depan', example: 'Ahmad', required: true },
  { key: 'last_name', label: 'Nama Belakang', example: 'Fauzi' },
  { key: 'email', label: 'Email', example: 'ahmad@perusahaan.com' },
  { key: 'phone', label: 'No Telepon', example: '081298765432' },
  { key: 'job_title', label: 'Jabatan', example: 'Procurement Manager' },
  { key: 'company_name', label: 'Perusahaan', example: 'PT Sumber Makmur' },
];

export default function ContactsPage() {
  const { canCreate, canDelete, canRead } = usePerm('/crm/contacts');

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [owners, setOwners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals & Drawers
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    job_title: '',
    company_id: '',
    owner_id: '',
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
      if (companyFilter) params.set('company_id', companyFilter);
      const res = await api.get(`/crm/contacts?${params.toString()}`);
      setContacts(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data kontak', false); }
    finally { setLoading(false); }
  }, [page, search, companyFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/crm/companies?limit=100').then((res: any) => setCompanies(res.data || [])).catch(() => {});
    api.get('/crm/masters/sales-reps').then((res: any) => setOwners(res.data || [])).catch(() => {});
  }, []);

  const summary = {
    total,
    companies: new Set(contacts.map((c) => c.company_id).filter(Boolean)).size,
    withEmail: contacts.filter((c) => c.email).length,
    newThisMonth: contacts.filter((c) => {
      if (!c.created_at) return false;
      const d = new Date(c.created_at);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length,
  };

  const openCreateModal = () => {
    setEditingContact(null);
    setFormData({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      job_title: '',
      company_id: '',
      owner_id: '',
    });
    setIsFormOpen(true);
  };

  const openEditModal = (c: Contact) => {
    setEditingContact(c);
    setFormData({
      first_name: c.first_name || '',
      last_name: c.last_name || '',
      email: c.email || '',
      phone: c.phone || '',
      job_title: c.job_title || '',
      company_id: c.company_id || '',
      owner_id: c.owner_id || '',
    });
    setIsFormOpen(true);
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.first_name.trim()) return notify('Nama depan wajib diisi', false);
    setFormSaving(true);
    try {
      const payload = {
        ...formData,
        company_id: formData.company_id || undefined,
        owner_id: formData.owner_id || undefined,
      };
      if (editingContact) {
        await api.put(`/crm/contacts/${editingContact.id}`, payload);
        notify('Kontak berhasil diperbarui');
      } else {
        await api.post('/crm/contacts', payload);
        notify('Kontak baru berhasil ditambahkan');
      }
      setIsFormOpen(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan kontak', false);
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/contacts/${deleteTarget.id}`);
      notify('Kontak berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus kontak', false); }
  };

  const handleImportRows = async (rows: Record<string, string>[]) => {
    const contactsToImport = rows.map(r => ({
      first_name: r.first_name || r['Nama Depan'] || '',
      last_name: r.last_name || r['Nama Belakang'] || '',
      email: r.email || r['Email'] || null,
      phone: r.phone || r['No Telepon'] || null,
      job_title: r.job_title || r['Jabatan'] || null,
    })).filter(c => c.first_name);

    if (contactsToImport.length === 0) throw new Error('Tidak ada data dengan nama depan valid');
    await api.post('/crm/contacts/import', { contacts: contactsToImport });
    notify(`Berhasil mengimpor ${contactsToImport.length} kontak`);
    fetchData();
  };

  const handleExport = () => {
    try {
      const header = 'Nama Depan,Nama Belakang,Email,Telepon,Jabatan,Perusahaan,PIC,Dibuat\n';
      const csv = contacts.map(c =>
        [c.first_name, c.last_name, c.email, c.phone, c.job_title, c.company_name, c.owner_name, c.created_at]
          .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
      ).join('\n');
      const blob = new Blob(['\ufeff' + header + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Kontak_${new Date().toISOString().slice(0, 10)}.csv`;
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
      <LoadingOverlay loading={loading} text="Memuat kontak..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Kontak</div>
          <div className="erp-topbar-sub">Kelola kontak pelanggan & prospek — {total} data</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
              <Plus size={14} /> Kontak Baru
            </button>
          )}
          {canCreate && (
            <button className="erp-btn" onClick={() => setIsImportOpen(true)}>
              <Upload size={14} /> Import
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
            { label: 'Total Kontak', value: fmt(summary.total), icon: Users, color: '#2563eb', bg: '#dbeafe' },
            { label: 'Perusahaan Terhubung', value: fmt(summary.companies), icon: Building2, color: '#7c3aed', bg: '#ede9fe' },
            { label: 'Kontak Baru (Bulan Ini)', value: fmt(summary.newThisMonth), icon: UserPlus, color: '#059669', bg: '#d1fae5' },
            { label: 'Punya Email', value: fmt(summary.withEmail), icon: Mail, color: '#d97706', bg: '#fef3c7' },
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
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flex: 1, minWidth: 260 }}>
            <input
              type="text"
              placeholder="Cari nama, email, telepon, jabatan..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="erp-input"
              style={{ flex: 1 }}
            />
            <button type="submit" className="erp-btn erp-btn-primary"><Search size={14} /></button>
          </form>

          <select
            value={companyFilter}
            onChange={(e) => { setCompanyFilter(e.target.value); setPage(1); }}
            className="erp-select"
            style={{ width: 220 }}
          >
            <option value="">Semua Perusahaan</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {(search || companyFilter) && (
            <button
              onClick={() => { setSearch(''); setSearchInput(''); setCompanyFilter(''); setPage(1); }}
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
                  <th>Nama Lengkap</th>
                  <th>Perusahaan</th>
                  <th>Jabatan</th>
                  <th>Kontak</th>
                  <th>PIC Sales</th>
                  <th>Terdaftar</th>
                  <th style={{ textAlign: 'right', width: 100 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {contacts.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                      Tidak ada data kontak ditemukan.
                    </td>
                  </tr>
                ) : (
                  contacts.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{fullName(c)}</div>
                      </td>
                      <td>
                        {c.company_name ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Building2 size={13} style={{ color: 'var(--text-sub)' }} />
                            <span>{c.company_name}</span>
                          </div>
                        ) : '-'}
                      </td>
                      <td>
                        {c.job_title ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Briefcase size={13} style={{ color: 'var(--text-sub)' }} />
                            <span>{c.job_title}</span>
                          </div>
                        ) : '-'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 12 }}>
                          {c.email && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              <Mail size={12} style={{ color: '#2563eb' }} />
                              <a href={`mailto:${c.email}`} style={{ color: 'inherit' }}>{c.email}</a>
                            </div>
                          )}
                          {c.phone && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-sub)' }}>
                              <Phone size={12} style={{ color: '#16a34a' }} />
                              <span>{c.phone}</span>
                            </div>
                          )}
                          {!c.email && !c.phone && '-'}
                        </div>
                      </td>
                      <td>{c.owner_name || '-'}</td>
                      <td style={{ fontSize: 12 }}>{fmtDate(c.created_at)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          <button
                            className="erp-btn-icon"
                            title="Edit Kontak"
                            onClick={() => openEditModal(c)}
                          >
                            <Edit size={14} />
                          </button>
                          {canDelete && (
                            <button
                              className="erp-btn-icon"
                              title="Hapus Kontak"
                              onClick={() => setDeleteTarget(c)}
                              style={{ color: '#dc2626' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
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
                {editingContact ? 'Edit Kontak' : 'Tambah Kontak Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setIsFormOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveContact} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Nama Depan *</label>
                      <input
                        className="erp-input"
                        placeholder="e.g. Ahmad"
                        value={formData.first_name}
                        onChange={e => setFormData({ ...formData, first_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Nama Belakang</label>
                      <input
                        className="erp-input"
                        placeholder="e.g. Fauzi"
                        value={formData.last_name}
                        onChange={e => setFormData({ ...formData, last_name: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Email</label>
                      <input
                        type="email"
                        className="erp-input"
                        placeholder="ahmad@company.com"
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">No. Telepon / WhatsApp</label>
                      <input
                        className="erp-input"
                        placeholder="+62 812 3456 7890"
                        value={formData.phone}
                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Jabatan</label>
                      <input
                        className="erp-input"
                        placeholder="e.g. Direktur Operasional"
                        value={formData.job_title}
                        onChange={e => setFormData({ ...formData, job_title: e.target.value })}
                      />
                    </div>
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
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">PIC Sales</label>
                    <select
                      className="erp-select"
                      value={formData.owner_id}
                      onChange={e => setFormData({ ...formData, owner_id: e.target.value })}
                    >
                      <option value="">Pilih PIC Sales...</option>
                      {owners.map(r => (
                        <option key={r.id} value={r.id}>{r.name || r.full_name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setIsFormOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={formSaving}>
                  {formSaving ? 'Menyimpan...' : (editingContact ? 'Simpan Perubahan' : 'Tambah Kontak')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IMPORT MODAL */}
      <CrmImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        title="Impor Data Kontak"
        entityName="Kontak"
        sampleColumns={SAMPLE_COLUMNS}
        onImport={handleImportRows}
      />

      {/* DELETE MODAL */}
      {deleteTarget && (
        <div className="erp-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="erp-modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Hapus Kontak</span>
              <button className="erp-btn-icon" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13 }}>
                Apakah Anda yakin ingin menghapus kontak <strong>{fullName(deleteTarget)}</strong>?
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
