'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import CrmImportModal from '@/components/crm/CrmImportModal';
import {
  Building2, Search, Plus, RefreshCw, Trash2, Users, DollarSign, Layers,
  ChevronLeft, ChevronRight, Mail, Phone, Globe, Edit, Upload, Download, X
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
const fmtCompact = (num: number) => {
  if (num >= 1_000_000_000) return `Rp ${fmt(Math.round(num / 1_000_000_000))} M`;
  if (num >= 1_000_000) return `Rp ${fmt(Math.round(num / 1_000_000))} Jt`;
  return formatIDR(num);
};
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

interface Company {
  id: string;
  name: string;
  industry_id?: string;
  industry_name?: string;
  segment_id?: string;
  segment_name?: string;
  annual_revenue?: number;
  employee_count?: number;
  phone?: string;
  email?: string;
  website?: string;
  owner_id?: string;
  owner_name?: string;
  created_at?: string;
}

const SAMPLE_COLUMNS = [
  { key: 'name', label: 'Nama Perusahaan', example: 'PT Nusantara Jaya', required: true },
  { key: 'industry_name', label: 'Industri', example: 'Teknologi Informasi' },
  { key: 'segment_name', label: 'Segmen', example: 'Enterprise' },
  { key: 'annual_revenue', label: 'Pendapatan Tahunan', example: '5000000000' },
  { key: 'employee_count', label: 'Jumlah Karyawan', example: '50' },
  { key: 'phone', label: 'Telepon', example: '0215551234' },
  { key: 'email', label: 'Email', example: 'info@nusantarajaya.co.id' },
  { key: 'website', label: 'Website', example: 'https://nusantarajaya.co.id' },
];

export default function CompaniesPage() {
  const { canCreate, canDelete, canRead } = usePerm('/crm/companies');

  const [companies, setCompanies] = useState<Company[]>([]);
  const [industries, setIndustries] = useState<any[]>([]);
  const [segments, setSegments] = useState<any[]>([]);
  const [owners, setOwners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [contactTotal, setContactTotal] = useState(0);

  // Modals & Drawers
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Company | null>(null);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    industry_id: '',
    segment_id: '',
    annual_revenue: 0,
    employee_count: 0,
    phone: '',
    email: '',
    website: '',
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
      if (industryFilter) params.set('industry_id', industryFilter);
      const res = await api.get(`/crm/companies?${params.toString()}`);
      setCompanies(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data perusahaan', false); }
    finally { setLoading(false); }
  }, [page, search, industryFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/crm/contacts?limit=1').then((res: any) => setContactTotal(res.total || 0)).catch(() => {});
    api.get('/crm/masters/industries').then((res: any) => setIndustries(res.data || [])).catch(() => {});
    api.get('/crm/masters/customer-segments').then((res: any) => setSegments(res.data || [])).catch(() => {});
    api.get('/crm/masters/sales-reps').then((res: any) => setOwners(res.data || [])).catch(() => {});
  }, []);

  const summary = {
    total,
    contacts: contactTotal,
    revenue: companies.reduce((s, c) => s + Number(c.annual_revenue || 0), 0),
    industries: new Set(companies.map((c) => c.industry_name).filter(Boolean)).size,
  };

  const openCreateModal = () => {
    setEditingCompany(null);
    setFormData({
      name: '',
      industry_id: '',
      segment_id: '',
      annual_revenue: 0,
      employee_count: 0,
      phone: '',
      email: '',
      website: '',
      owner_id: '',
    });
    setIsFormOpen(true);
  };

  const openEditModal = (c: Company) => {
    setEditingCompany(c);
    setFormData({
      name: c.name || '',
      industry_id: c.industry_id || '',
      segment_id: c.segment_id || '',
      annual_revenue: c.annual_revenue || 0,
      employee_count: c.employee_count || 0,
      phone: c.phone || '',
      email: c.email || '',
      website: c.website || '',
      owner_id: c.owner_id || '',
    });
    setIsFormOpen(true);
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama perusahaan wajib diisi', false);
    setFormSaving(true);
    try {
      const payload = {
        ...formData,
        industry_id: formData.industry_id || undefined,
        segment_id: formData.segment_id || undefined,
        owner_id: formData.owner_id || undefined,
        annual_revenue: Number(formData.annual_revenue) || 0,
        employee_count: Number(formData.employee_count) || 0,
      };
      if (editingCompany) {
        await api.put(`/crm/companies/${editingCompany.id}`, payload);
        notify('Data perusahaan berhasil diperbarui');
      } else {
        await api.post('/crm/companies', payload);
        notify('Perusahaan baru berhasil ditambahkan');
      }
      setIsFormOpen(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan perusahaan', false);
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/companies/${deleteTarget.id}`);
      notify('Perusahaan berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus perusahaan', false); }
  };

  const handleImportRows = async (rows: Record<string, string>[]) => {
    const companiesToImport = rows.map(r => ({
      name: r.name || r['Nama Perusahaan'] || '',
      annual_revenue: Number(r.annual_revenue) || 0,
      employee_count: Number(r.employee_count) || 0,
      phone: r.phone || r['Telepon'] || null,
      email: r.email || r['Email'] || null,
      website: r.website || r['Website'] || null,
    })).filter(c => c.name);

    if (companiesToImport.length === 0) throw new Error('Tidak ada data dengan nama perusahaan valid');
    await api.post('/crm/companies/import', { companies: companiesToImport });
    notify(`Berhasil mengimpor ${companiesToImport.length} perusahaan`);
    fetchData();
  };

  const handleExport = () => {
    try {
      const header = 'Nama Perusahaan,Industri,Segmen,Pendapatan,Karyawan,Telepon,Email,Website,PIC,Dibuat\n';
      const csv = companies.map(c =>
        [c.name, c.industry_name, c.segment_name, c.annual_revenue, c.employee_count, c.phone, c.email, c.website, c.owner_name, c.created_at]
          .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
      ).join('\n');
      const blob = new Blob(['\ufeff' + header + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Perusahaan_${new Date().toISOString().slice(0, 10)}.csv`;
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
      <LoadingOverlay loading={loading} text="Memuat perusahaan..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Perusahaan</div>
          <div className="erp-topbar-sub">Kelola akun dan organisasi pelanggan — {total} data</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
              <Plus size={14} /> Perusahaan Baru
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
            { label: 'Total Perusahaan', value: fmt(summary.total), icon: Building2, color: '#2563eb', bg: '#dbeafe' },
            { label: 'Total Kontak', value: fmt(summary.contacts), icon: Users, color: '#7c3aed', bg: '#ede9fe' },
            { label: 'Total Pendapatan Akun', value: fmtCompact(summary.revenue), icon: DollarSign, color: '#059669', bg: '#d1fae5' },
            { label: 'Sektor Industri', value: fmt(summary.industries), icon: Layers, color: '#d97706', bg: '#fef3c7' },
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
              placeholder="Cari nama perusahaan, email, telepon..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="erp-input"
              style={{ flex: 1 }}
            />
            <button type="submit" className="erp-btn erp-btn-primary"><Search size={14} /></button>
          </form>

          <select
            value={industryFilter}
            onChange={(e) => { setIndustryFilter(e.target.value); setPage(1); }}
            className="erp-select"
            style={{ width: 200 }}
          >
            <option value="">Semua Industri</option>
            {industries.map((ind) => (
              <option key={ind.id} value={ind.id}>{ind.name}</option>
            ))}
          </select>

          {(search || industryFilter) && (
            <button
              onClick={() => { setSearch(''); setSearchInput(''); setIndustryFilter(''); setPage(1); }}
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
                  <th>Nama Perusahaan</th>
                  <th>Industri</th>
                  <th>Segmen</th>
                  <th style={{ textAlign: 'right' }}>Pendapatan Tahunan</th>
                  <th style={{ textAlign: 'center' }}>Karyawan</th>
                  <th>Kontak & Web</th>
                  <th>PIC Sales</th>
                  <th>Terdaftar</th>
                  <th style={{ textAlign: 'right', width: 100 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {companies.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                      Tidak ada data perusahaan ditemukan.
                    </td>
                  </tr>
                ) : (
                  companies.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{c.name}</div>
                      </td>
                      <td>{c.industry_name || '-'}</td>
                      <td>{c.segment_name || '-'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        {c.annual_revenue ? formatIDR(c.annual_revenue) : '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>{c.employee_count ? fmt(c.employee_count) : '-'}</td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 12 }}>
                          {c.phone && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-sub)' }}>
                              <Phone size={11} style={{ color: '#16a34a' }} />
                              <span>{c.phone}</span>
                            </div>
                          )}
                          {c.email && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              <Mail size={11} style={{ color: '#2563eb' }} />
                              <a href={`mailto:${c.email}`} style={{ color: 'inherit' }}>{c.email}</a>
                            </div>
                          )}
                          {c.website && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              <Globe size={11} style={{ color: '#7c3aed' }} />
                              <a href={c.website.startsWith('http') ? c.website : `https://${c.website}`} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb' }}>
                                {c.website.replace(/^https?:\/\//, '')}
                              </a>
                            </div>
                          )}
                          {!c.phone && !c.email && !c.website && '-'}
                        </div>
                      </td>
                      <td>{c.owner_name || '-'}</td>
                      <td style={{ fontSize: 12 }}>{fmtDate(c.created_at)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          <button
                            className="erp-btn-icon"
                            title="Edit Perusahaan"
                            onClick={() => openEditModal(c)}
                          >
                            <Edit size={14} />
                          </button>
                          {canDelete && (
                            <button
                              className="erp-btn-icon"
                              title="Hapus Perusahaan"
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
                {editingCompany ? 'Edit Perusahaan' : 'Tambah Perusahaan Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setIsFormOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveCompany} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Perusahaan *</label>
                    <input
                      className="erp-input"
                      placeholder="e.g. PT Nusantara Jaya"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Sektor Industri</label>
                      <select
                        className="erp-select"
                        value={formData.industry_id}
                        onChange={e => setFormData({ ...formData, industry_id: e.target.value })}
                      >
                        <option value="">Pilih Industri...</option>
                        {industries.map(i => (
                          <option key={i.id} value={i.id}>{i.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Segmen Pelanggan</label>
                      <select
                        className="erp-select"
                        value={formData.segment_id}
                        onChange={e => setFormData({ ...formData, segment_id: e.target.value })}
                      >
                        <option value="">Pilih Segmen...</option>
                        {segments.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Pendapatan Tahunan (IDR)</label>
                      <input
                        type="number"
                        className="erp-input"
                        placeholder="e.g. 5000000000"
                        value={formData.annual_revenue}
                        onChange={e => setFormData({ ...formData, annual_revenue: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Jumlah Karyawan</label>
                      <input
                        type="number"
                        className="erp-input"
                        placeholder="e.g. 50"
                        value={formData.employee_count}
                        onChange={e => setFormData({ ...formData, employee_count: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Email Perusahaan</label>
                      <input
                        type="email"
                        className="erp-input"
                        placeholder="info@nusantarajaya.co.id"
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">No. Telepon Kantor</label>
                      <input
                        className="erp-input"
                        placeholder="+62 21 555 1234"
                        value={formData.phone}
                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Website</label>
                      <input
                        className="erp-input"
                        placeholder="https://nusantarajaya.co.id"
                        value={formData.website}
                        onChange={e => setFormData({ ...formData, website: e.target.value })}
                      />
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
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setIsFormOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={formSaving}>
                  {formSaving ? 'Menyimpan...' : (editingCompany ? 'Simpan Perubahan' : 'Tambah Perusahaan')}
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
        title="Impor Data Perusahaan"
        entityName="Perusahaan"
        sampleColumns={SAMPLE_COLUMNS}
        onImport={handleImportRows}
      />

      {/* DELETE MODAL */}
      {deleteTarget && (
        <div className="erp-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="erp-modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Hapus Perusahaan</span>
              <button className="erp-btn-icon" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13 }}>
                Apakah Anda yakin ingin menghapus perusahaan <strong>{deleteTarget.name}</strong>?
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
