'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import {
  Plus, Search, RefreshCw, PlayCircle, CheckCircle2, XCircle, Clock,
  Edit, Trash2, Download, ChevronLeft, ChevronRight, X, DollarSign, Target, Layers
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

interface Campaign {
  id: string;
  name: string;
  type: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  budget: number | string | null;
  actual_cost: number | string | null;
  owner_id: string | null;
  owner_name?: string | null;
  description?: string | null;
  created_at: string;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  planned: { bg: '#f1f5f9', color: '#475569', label: 'Direncanakan' },
  active: { bg: '#dbeafe', color: '#1d4ed8', label: 'Aktif' },
  completed: { bg: '#d1fae5', color: '#059669', label: 'Selesai' },
  cancelled: { bg: '#fee2e2', color: '#dc2626', label: 'Dibatalkan' },
};

const TYPE_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  email: { bg: '#ede9fe', color: '#7c3aed', label: 'Email' },
  event: { bg: '#fef3c7', color: '#b45309', label: 'Event' },
  ads: { bg: '#fee2e2', color: '#dc2626', label: 'Iklan' },
  social: { bg: '#dbeafe', color: '#1d4ed8', label: 'Medsos' },
  referral: { bg: '#d1fae5', color: '#059669', label: 'Referral' },
  other: { bg: '#f1f5f9', color: '#475569', label: 'Lainnya' },
};

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export default function CampaignListPage() {
  const { can } = useCrmPerm('campaigns');
  const canCreate = can('create');
  const canUpdate = can('update');
  const canDelete = can('delete');

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [owners, setOwners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fType, setFType] = useState('');
  const [fOwner, setFOwner] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Drawer / Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Campaign | null>(null);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    type: 'email',
    status: 'planned',
    start_date: '',
    end_date: '',
    budget: 0,
    actual_cost: 0,
    owner_id: '',
    description: '',
  });
  const [formSaving, setFormSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      p.set('page', String(page));
      p.set('limit', '20');
      if (search) p.set('search', search);
      if (fStatus) p.set('status', fStatus);
      if (fType) p.set('type', fType);
      if (fOwner) p.set('owner_id', fOwner);
      const res = await api.get(`/crm/campaigns?${p}`);
      setCampaigns(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat campaigns', false); }
    finally { setLoading(false); }
  }, [page, search, fStatus, fType, fOwner]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { api.get('/crm/masters/sales-reps').then(r => setOwners(r.data || [])).catch(() => setOwners([])); }, []);

  const openCreateModal = () => {
    setEditingCampaign(null);
    setFormData({
      name: '',
      type: 'email',
      status: 'planned',
      start_date: new Date().toISOString().slice(0, 10),
      end_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      budget: 0,
      actual_cost: 0,
      owner_id: '',
      description: '',
    });
    setIsFormOpen(true);
  };

  const openEditModal = (c: Campaign) => {
    setEditingCampaign(c);
    setFormData({
      name: c.name || '',
      type: c.type || 'email',
      status: c.status || 'planned',
      start_date: c.start_date || '',
      end_date: c.end_date || '',
      budget: Number(c.budget) || 0,
      actual_cost: Number(c.actual_cost) || 0,
      owner_id: c.owner_id || '',
      description: c.description || '',
    });
    setIsFormOpen(true);
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama campaign wajib diisi', false);
    setFormSaving(true);
    try {
      const payload = {
        ...formData,
        budget: Number(formData.budget) || 0,
        actual_cost: Number(formData.actual_cost) || 0,
        owner_id: formData.owner_id || undefined,
        start_date: formData.start_date || undefined,
        end_date: formData.end_date || undefined,
      };
      if (editingCampaign) {
        await api.put(`/crm/campaigns/${editingCampaign.id}`, payload);
        notify('Campaign berhasil diperbarui');
      } else {
        await api.post('/crm/campaigns', payload);
        notify('Campaign baru berhasil ditambahkan');
      }
      setIsFormOpen(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan campaign', false);
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/campaigns/${deleteTarget.id}`);
      notify('Campaign berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus campaign', false); }
  };

  const handleExport = () => {
    try {
      const header = 'Nama Kampanye,Tipe,Status,Budget,Realisasi Biaya,Mulai,Selesai,PIC,Dibuat\n';
      const csv = campaigns.map(c =>
        [c.name, c.type, c.status, c.budget, c.actual_cost, c.start_date, c.end_date, c.owner_name, c.created_at]
          .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
      ).join('\n');
      const blob = new Blob(['\ufeff' + header + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Campaigns_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e: any) { notify(e?.message || 'Gagal mengekspor', false); }
  };

  const applySearch = () => { setPage(1); setSearch(searchInput); };
  const resetFilters = () => { setSearchInput(''); setSearch(''); setFStatus(''); setFType(''); setFOwner(''); setPage(1); };
  const hasFilters = search || fStatus || fType || fOwner;

  const summary = useCallback(() => {
    const totalBudget = campaigns.reduce((a, c) => a + (Number(c.budget) || 0), 0);
    const totalActual = campaigns.reduce((a, c) => a + (Number(c.actual_cost) || 0), 0);
    const active = campaigns.filter(c => c.status === 'active').length;
    return { total, active, totalBudget, totalActual };
  }, [campaigns, total]);

  const s = summary();

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat campaigns..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Campaigns</div>
          <div className="erp-topbar-sub">Kelola kampanye pemasaran & akuisisi pelanggan — {total} kampanye</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
              <Plus size={14} /> Campaign Baru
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
            { label: 'Total Campaign', value: fmt(s.total), icon: Target, color: '#2563eb', bg: '#dbeafe' },
            { label: 'Campaign Aktif', value: fmt(s.active), icon: PlayCircle, color: '#059669', bg: '#d1fae5' },
            { label: 'Total Budget', value: formatIDR(s.totalBudget), icon: DollarSign, color: '#7c3aed', bg: '#ede9fe' },
            { label: 'Realisasi Biaya', value: formatIDR(s.totalActual), icon: Layers, color: '#d97706', bg: '#fef3c7' },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: card.bg, color: card.color }} className="dark-keep-bg">
                  <Icon size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{card.label}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>{card.value}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* FILTER BAR */}
        <div className="erp-card" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6, flex: 1, minWidth: 240 }}>
            <input
              type="text"
              placeholder="Cari nama campaign..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && applySearch()}
              className="erp-input"
            />
            <button className="erp-btn erp-btn-primary" onClick={applySearch}><Search size={14} /></button>
          </div>

          <select
            value={fStatus}
            onChange={e => { setFStatus(e.target.value); setPage(1); }}
            className="erp-select"
            style={{ width: 170 }}
          >
            <option value="">Semua Status</option>
            {Object.entries(STATUS_BADGES).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>

          <select
            value={fType}
            onChange={e => { setFType(e.target.value); setPage(1); }}
            className="erp-select"
            style={{ width: 170 }}
          >
            <option value="">Semua Tipe</option>
            {Object.entries(TYPE_BADGES).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>

          {hasFilters && (
            <button onClick={resetFilters} className="erp-btn" title="Reset Filter">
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
                  <th>Nama Campaign</th>
                  <th>Tipe</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Budget</th>
                  <th style={{ textAlign: 'right' }}>Biaya Aktual</th>
                  <th>Periode</th>
                  <th>PIC</th>
                  <th style={{ textAlign: 'right', width: 100 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                      Tidak ada data campaign.
                    </td>
                  </tr>
                ) : (
                  campaigns.map((c) => {
                    const stBadge = STATUS_BADGES[c.status] || { bg: '#f1f5f9', color: '#475569', label: c.status };
                    const tpBadge = TYPE_BADGES[c.type] || { bg: '#f1f5f9', color: '#475569', label: c.type };
                    return (
                      <tr key={c.id}>
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{c.name}</div>
                          {c.description && <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{c.description}</div>}
                        </td>
                        <td>
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: tpBadge.bg, color: tpBadge.color }} className="dark-keep-bg">
                            {tpBadge.label}
                          </span>
                        </td>
                        <td>
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: stBadge.bg, color: stBadge.color }} className="dark-keep-bg">
                            {stBadge.label}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatIDR(Number(c.budget) || 0)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatIDR(Number(c.actual_cost) || 0)}</td>
                        <td style={{ fontSize: 12 }}>
                          {c.start_date ? `${fmtDate(c.start_date)} - ${fmtDate(c.end_date)}` : '-'}
                        </td>
                        <td>{c.owner_name || '-'}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            {canUpdate && (
                              <button className="erp-btn-icon" title="Edit Campaign" onClick={() => openEditModal(c)}>
                                <Edit size={14} />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                className="erp-btn-icon"
                                title="Hapus Campaign"
                                style={{ color: '#dc2626' }}
                                onClick={() => setDeleteTarget(c)}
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
                {editingCampaign ? 'Edit Campaign' : 'Buat Campaign Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setIsFormOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveCampaign} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Campaign *</label>
                    <input
                      className="erp-input"
                      placeholder="e.g. Promo Ramadhan 2026"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Tipe Saluran</label>
                      <select
                        className="erp-select"
                        value={formData.type}
                        onChange={e => setFormData({ ...formData, type: e.target.value })}
                      >
                        {Object.entries(TYPE_BADGES).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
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
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Tanggal Mulai</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={formData.start_date}
                        onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tanggal Selesai</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={formData.end_date}
                        onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Anggaran Budget (IDR)</label>
                      <input
                        type="number"
                        className="erp-input"
                        placeholder="e.g. 25000000"
                        value={formData.budget}
                        onChange={e => setFormData({ ...formData, budget: Number(e.target.value) })}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Realisasi Biaya (IDR)</label>
                      <input
                        type="number"
                        className="erp-input"
                        placeholder="e.g. 15000000"
                        value={formData.actual_cost}
                        onChange={e => setFormData({ ...formData, actual_cost: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">PIC Penanggung Jawab</label>
                    <select
                      className="erp-select"
                      value={formData.owner_id}
                      onChange={e => setFormData({ ...formData, owner_id: e.target.value })}
                    >
                      <option value="">Pilih PIC...</option>
                      {owners.map(r => (
                        <option key={r.id} value={r.id}>{r.name || r.full_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Deskripsi / Sasaran Target</label>
                    <textarea
                      className="erp-textarea"
                      rows={3}
                      placeholder="Tujuan kampanye dan target audiens..."
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setIsFormOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={formSaving}>
                  {formSaving ? 'Menyimpan...' : (editingCampaign ? 'Simpan Perubahan' : 'Buat Campaign')}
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
              <span className="erp-modal-title">Hapus Campaign</span>
              <button className="erp-btn-icon" onClick={() => setDeleteTarget(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13 }}>
                Apakah Anda yakin ingin menghapus campaign <strong>{deleteTarget.name}</strong>?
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
