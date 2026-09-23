'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import CrmImportModal from '@/components/crm/CrmImportModal';
import {
  Plus, Search, ChevronLeft, ChevronRight, ArrowUpDown, RefreshCw, X,
  KanbanSquare, Target, Layers, Percent, Edit, Trash2, CheckCircle2, XCircle,
  Upload, Download, Building2, Calendar, DollarSign
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Deal {
  id: string;
  name: string;
  company_id: string | null;
  company_name?: string | null;
  contact_id: string | null;
  contact_name?: string | null;
  stage_id: string | null;
  stage_name?: string | null;
  stage_color?: string | null;
  stage_sequence?: number | null;
  expected_revenue: number | string | null;
  currency_id?: string | null;
  probability: number | null;
  expected_close_date: string | null;
  owner_id: string | null;
  owner_name?: string | null;
  deal_type: string | null;
  won: boolean | null;
  created_at: string;
  last_activity_at?: string | null;
}

interface Stage {
  id: string;
  name: string;
  sequence: number;
  color: string | null;
  probability: number;
  is_won: boolean;
  is_lost: boolean;
}

const DEAL_TYPES = [
  { value: 'product', label: 'Produk' },
  { value: 'service', label: 'Layanan' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'subscription', label: 'Langganan' },
];

const fmt = (n: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(n ?? 0)}`;

const fmtCompact = (n: number | string | null | undefined) => {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1_000_000_000) return `Rp ${(v / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
  if (Math.abs(v) >= 1_000_000) return `Rp ${(v / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  return fmtRp(v);
};

const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

const SAMPLE_COLUMNS = [
  { key: 'name', label: 'Nama Deal', example: 'Pengadaan ERP PT Maju', required: true },
  { key: 'company_name', label: 'Perusahaan', example: 'PT Maju Bersama' },
  { key: 'expected_revenue', label: 'Nilai Pendapatan', example: '150000000' },
  { key: 'probability', label: 'Probabilitas', example: '60' },
  { key: 'expected_close_date', label: 'Target Closing', example: '2026-12-31' },
];

export default function OpportunitiesPage() {
  const { can } = useCrmPerm('opportunities');
  const canCreate = can('create');
  const canUpdate = can('update');
  const canDelete = can('delete');

  const [deals, setDeals] = useState<Deal[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [owners, setOwners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
// filters
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [fStage, setFStage] = useState('');
  const [fOwner, setFOwner] = useState('');
  const [fType, setFType] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // sorting
  const [sort, setSort] = useState('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');

  // Modals & Drawers
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Deal | null>(null);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    company_id: '',
    contact_id: '',
    stage_id: '',
    expected_revenue: 0,
    probability: 50,
    expected_close_date: '',
    deal_type: 'product',
    owner_id: '',
  });
  const [formSaving, setFormSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      p.set('page', String(page));
      p.set('limit', '20');
      p.set('sort', sort);
      p.set('order', order);
      if (search) p.set('search', search);
      if (fStage) p.set('stage_id', fStage);
      if (fOwner) p.set('owner_id', fOwner);
      if (fType) p.set('deal_type', fType);
      const res = await api.get(`/crm/opportunities?${p}`);
      setDeals(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat deals', false); }
    finally { setLoading(false); }
  }, [page, search, sort, order, fStage, fOwner, fType]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/crm/opportunities/stages').then(r => setStages(r.data || [])).catch(() => setStages([]));
    api.get('/crm/companies?limit=100').then(r => setCompanies(r.data || [])).catch(() => setCompanies([]));
    api.get('/crm/contacts?limit=100').then(r => setContacts(r.data || [])).catch(() => setContacts([]));
    api.get('/crm/masters/sales-reps').then(r => setOwners(r.data || [])).catch(() => setOwners([]));
  }, []);

  const openCreateModal = () => {
    setEditingDeal(null);
    setFormData({
      name: '',
      company_id: '',
      contact_id: '',
      stage_id: stages[0]?.id || '',
      expected_revenue: 0,
      probability: stages[0]?.probability || 50,
      expected_close_date: '',
      deal_type: 'product',
      owner_id: '',
    });
    setIsFormOpen(true);
  };

  const openEditModal = (d: Deal) => {
    setEditingDeal(d);
    setFormData({
      name: d.name || '',
      company_id: d.company_id || '',
      contact_id: d.contact_id || '',
      stage_id: d.stage_id || '',
      expected_revenue: Number(d.expected_revenue) || 0,
      probability: d.probability ?? 50,
      expected_close_date: d.expected_close_date || '',
      deal_type: d.deal_type || 'product',
      owner_id: d.owner_id || '',
    });
    setIsFormOpen(true);
  };

  const handleSaveDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama opportunity wajib diisi', false);
    setFormSaving(true);
    try {
      const payload = {
        ...formData,
        company_id: formData.company_id || undefined,
        contact_id: formData.contact_id || undefined,
        stage_id: formData.stage_id || undefined,
        owner_id: formData.owner_id || undefined,
        expected_revenue: Number(formData.expected_revenue) || 0,
        probability: Number(formData.probability) || 0,
        expected_close_date: formData.expected_close_date || undefined,
      };
      if (editingDeal) {
        await api.put(`/crm/opportunities/${editingDeal.id}`, payload);
        notify('Opportunity berhasil diperbarui');
      } else {
        await api.post('/crm/opportunities', payload);
        notify('Opportunity baru berhasil ditambahkan');
      }
      setIsFormOpen(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan opportunity', false);
    } finally {
      setFormSaving(false);
    }
  };

  const handleWinLoss = async (id: string, won: boolean) => {
    try {
      if (won) {
        await api.post(`/crm/opportunities/${id}/win`, {});
        notify('Deal ditandai sebagai WON!');
      } else {
        await api.post(`/crm/opportunities/${id}/lost`, { reason: 'Lost to competitor' });
        notify('Deal ditandai sebagai LOST');
      }
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal memperbarui status', false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/opportunities/${deleteTarget.id}`);
      notify('Opportunity berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus opportunity', false); }
  };

  const handleImportRows = async (rows: Record<string, string>[]) => {
    const dealsToImport = rows.map(r => ({
      name: r.name || r['Nama Deal'] || '',
      expected_revenue: Number(r.expected_revenue) || 0,
      probability: Number(r.probability) || 50,
      expected_close_date: r.expected_close_date || null,
    })).filter(d => d.name);

    if (dealsToImport.length === 0) throw new Error('Tidak ada data deal yang valid');
    await api.post('/crm/opportunities/import', { opportunities: dealsToImport });
    notify(`Berhasil mengimpor ${dealsToImport.length} opportunity`);
    fetchData();
  };

  const handleExport = () => {
    try {
      const header = 'Nama Deal,Perusahaan,Tahap,Nilai Pendapatan,Probabilitas,Target Closing,PIC,Status\n';
      const csv = deals.map(d =>
        [d.name, d.company_name, d.stage_name, d.expected_revenue, `${d.probability}%`, d.expected_close_date, d.owner_name, d.won === true ? 'Won' : d.won === false ? 'Lost' : 'Open']
          .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
      ).join('\n');
      const blob = new Blob(['\ufeff' + header + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Opportunities_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e: any) { notify(e?.message || 'Gagal mengekspor', false); }
  };

  const toggleSort = (col: string) => {
    if (sort === col) setOrder(o => (o === 'asc' ? 'desc' : 'asc'));
    else { setSort(col); setOrder('asc'); }
    setPage(1);
  };

  const applySearch = () => { setPage(1); setSearch(searchInput); };
  const resetFilters = () => {
    setSearchInput(''); setSearch(''); setFStage(''); setFOwner(''); setFType(''); setPage(1);
  };
  const hasFilters = search || fStage || fOwner || fType;

  const summary = useMemo(() => {
    const open = deals.filter(d => d.won === null || d.won === undefined);
    const totalValue = open.reduce((a, d) => a + (Number(d.expected_revenue) || 0), 0);
    const weighted = open.reduce((a, d) => a + (Number(d.expected_revenue) || 0) * (Number(d.probability) || 0) / 100, 0);
    return { count: total, openCount: open.length, totalValue, weighted };
  }, [deals, total]);

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Deals & Opportunities</div>
          <div className="erp-topbar-sub">{total} deals prospek dan pipeline — kelola CRUD & target closing</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
              <Plus size={14} /> Tambah Deal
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
        {/* Summary row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
          {[
            { label: 'Total Nilai Pipeline', value: fmtCompact(summary.totalValue), icon: Layers, bg: '#dbeafe', color: '#1d4ed8' },
            { label: 'Jumlah Deal Terbuka', value: fmt(summary.openCount), icon: Target, bg: '#d1fae5', color: '#059669' },
            { label: 'Nilai Terbobot (Weighted)', value: fmtCompact(summary.weighted), icon: Percent, bg: '#ede9fe', color: '#7c3aed' },
          ].map(c => (
            <div key={c.label} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: c.bg, color: c.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
                <c.icon size={20} />
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>{c.label}</div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{c.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filter bar */}
        <div className="erp-card" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6, flex: 1, minWidth: 240 }}>
            <input
              className="erp-input"
              placeholder="Cari nama deal, perusahaan, PIC..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && applySearch()}
            />
            <button className="erp-btn erp-btn-primary" onClick={applySearch}><Search size={14} /></button>
          </div>

          <select
            className="erp-select"
            style={{ width: 180 }}
            value={fStage}
            onChange={e => { setFStage(e.target.value); setPage(1); }}
          >
            <option value="">Semua Stage</option>
            {stages.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <select
            className="erp-select"
            style={{ width: 180 }}
            value={fOwner}
            onChange={e => { setFOwner(e.target.value); setPage(1); }}
          >
            <option value="">Semua PIC</option>
            {owners.map(r => (
              <option key={r.id} value={r.id}>{r.name || r.full_name}</option>
            ))}
          </select>

          {hasFilters && (
            <button className="erp-btn" onClick={resetFilters} title="Reset Filter">
              <RefreshCw size={14} />
            </button>
          )}
        </div>

        {/* Table */}
        <div className="erp-card" style={{ position: 'relative', overflow: 'hidden' }}>
          <LoadingOverlay loading={loading} />
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('name')}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      Nama Deal <ArrowUpDown size={11} />
                    </span>
                  </th>
                  <th>Perusahaan & Kontak</th>
                  <th>Stage</th>
                  <th style={{ textAlign: 'right', cursor: 'pointer' }} onClick={() => toggleSort('expected_revenue')}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      Nilai Deal <ArrowUpDown size={11} />
                    </span>
                  </th>
                  <th style={{ textAlign: 'center' }}>Probabilitas</th>
                  <th>Target Closing</th>
                  <th>PIC Sales</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right', width: 140 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {deals.length === 0 && !loading ? (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--text-sub)' }}>Tidak ada data opportunity</td></tr>
                ) : (
                  deals.map(deal => {
                    const isWon = deal.won === true;
                    const isLost = deal.won === false;
                    return (
                      <tr key={deal.id}>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{deal.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Tipe: {deal.deal_type || 'Product'}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{deal.company_name || '-'}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{deal.contact_name || ''}</div>
                        </td>
                        <td>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 10,
                              fontSize: 10,
                              fontWeight: 700,
                              background: `${deal.stage_color || '#3b82f6'}22`,
                              color: deal.stage_color || '#3b82f6',
                            }}
                            className="dark-keep-bg"
                          >
                            {deal.stage_name || '-'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmtRp(deal.expected_revenue)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ fontWeight: 700, fontSize: 11 }}>{deal.probability ?? 0}%</span>
                        </td>
                        <td style={{ fontSize: 12 }}>{fmtDate(deal.expected_close_date)}</td>
                        <td>{deal.owner_name || '-'}</td>
                        <td>
                          {isWon ? (
                            <span className="chip chip-success">WON</span>
                          ) : isLost ? (
                            <span className="chip chip-danger">LOST</span>
                          ) : (
                            <span className="chip chip-info">OPEN</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            {!isWon && !isLost && (
                              <>
                                <button
                                  className="erp-btn-icon"
                                  title="Mark as Won"
                                  style={{ color: '#16a34a' }}
                                  onClick={() => handleWinLoss(deal.id, true)}
                                >
                                  <CheckCircle2 size={14} />
                                </button>
                                <button
                                  className="erp-btn-icon"
                                  title="Mark as Lost"
                                  style={{ color: '#dc2626' }}
                                  onClick={() => handleWinLoss(deal.id, false)}
                                >
                                  <XCircle size={14} />
                                </button>
                              </>
                            )}
                            {canUpdate && (
                              <button className="erp-btn-icon" title="Edit Deal" onClick={() => openEditModal(deal)}>
                                <Edit size={14} />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                className="erp-btn-icon"
                                title="Hapus Deal"
                                style={{ color: '#dc2626' }}
                                onClick={() => setDeleteTarget(deal)}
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

          {/* Pagination */}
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
                {editingDeal ? 'Edit Opportunity' : 'Tambah Opportunity Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setIsFormOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveDeal} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Deal / Prospek *</label>
                    <input
                      className="erp-input"
                      placeholder="e.g. Pengadaan Server Cloud PT ABC"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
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
                      <label className="erp-label">Kontak Utama</label>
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
                      <label className="erp-label">Pipeline Stage</label>
                      <select
                        className="erp-select"
                        value={formData.stage_id}
                        onChange={e => {
                          const stg = stages.find(s => s.id === e.target.value);
                          setFormData({
                            ...formData,
                            stage_id: e.target.value,
                            probability: stg?.probability ?? formData.probability
                          });
                        }}
                      >
                        <option value="">Pilih Stage...</option>
                        {stages.map(s => (
                          <option key={s.id} value={s.id}>{s.name} ({s.probability}%)</option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tipe Deal</label>
                      <select
                        className="erp-select"
                        value={formData.deal_type}
                        onChange={e => setFormData({ ...formData, deal_type: e.target.value })}
                      >
                        {DEAL_TYPES.map(t => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Perkiraan Nilai Deal (IDR)</label>
                      <input
                        type="number"
                        className="erp-input"
                        placeholder="e.g. 100000000"
                        value={formData.expected_revenue}
                        onChange={e => setFormData({ ...formData, expected_revenue: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Probabilitas Closing (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className="erp-input"
                        value={formData.probability}
                        onChange={e => setFormData({ ...formData, probability: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Perkiraan Tanggal Closing</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={formData.expected_close_date}
                        onChange={e => setFormData({ ...formData, expected_close_date: e.target.value })}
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
                  {formSaving ? 'Menyimpan...' : (editingDeal ? 'Simpan Perubahan' : 'Tambah Opportunity')}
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
        title="Impor Data Opportunities"
        entityName="Opportunity"
        sampleColumns={SAMPLE_COLUMNS}
        onImport={handleImportRows}
      />

      {/* DELETE MODAL */}
      {deleteTarget && (
        <div className="erp-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="erp-modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Hapus Opportunity</span>
              <button className="erp-btn-icon" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13 }}>
                Apakah Anda yakin ingin menghapus opportunity <strong>{deleteTarget.name}</strong>?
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
