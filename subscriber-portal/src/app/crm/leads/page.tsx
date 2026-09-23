'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import CrmImportModal from '@/components/crm/CrmImportModal';
import {
  Plus, Search, Upload, Download, Trash2, UserCheck, RefreshCw, Edit,
  ChevronLeft, ChevronRight, Users, UserPlus, TrendingUp, Target, X,
  Mail, Phone, Building2, CheckCircle2, ArrowRight
} from 'lucide-react';

interface Lead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  source_id: string | null;
  source_name?: string | null;
  status: string;
  score: number;
  assigned_to: string | null;
  assigned_to_name?: string | null;
  last_activity_at?: string | null;
  created_at: string;
}

interface Summary {
  total: number;
  new_this_week: number;
  unassigned: number;
  avg_score: number;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  new: { bg: '#dbeafe', color: '#1d4ed8', label: 'Baru' },
  contacted: { bg: '#fef3c7', color: '#b45309', label: 'Dihubungi' },
  qualified: { bg: '#d1fae5', color: '#059669', label: 'Qualified' },
  unqualified: { bg: '#fee2e2', color: '#dc2626', label: 'Unqualified' },
  converted: { bg: '#ede9fe', color: '#7c3aed', label: 'Terconversi' },
};

const STATUSES = Object.keys(STATUS_BADGES);

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

function ScoreGauge({ score }: { score: number }) {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const color = s >= 70 ? '#059669' : s >= 40 ? '#d97706' : '#dc2626';
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <svg width="26" height="26" viewBox="0 0 26 26" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="13" cy="13" r={r} fill="none" stroke="#e2e8f0" strokeWidth="3" />
        <circle
          cx="13" cy="13" r={r} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round"
          strokeDasharray={`${(s / 100) * c} ${c}`}
        />
      </svg>
      <span style={{ fontSize: 11, fontWeight: 700, color, minWidth: 26 }}>{s}</span>
    </div>
  );
}

const SAMPLE_COLUMNS = [
  { key: 'name', label: 'Nama Lengkap', example: 'Budi Santoso', required: true },
  { key: 'email', label: 'Email', example: 'budi@perusahaan.co.id' },
  { key: 'phone', label: 'No Telepon', example: '081234567890' },
  { key: 'company_name', label: 'Nama Perusahaan', example: 'PT Maju Bersama' },
  { key: 'status', label: 'Status', example: 'new' },
];

export default function CrmLeadsPage() {
  const { can } = useCrmPerm('leads');
  const canCreate = can('create');
  const canUpdate = can('update');
  const canDelete = can('delete');
  const canExport = can('export');

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [items, setItems] = useState<Lead[]>([]);
  const [summary, setSummary] = useState<Summary>({ total: 0, new_this_week: 0, unassigned: 0, avg_score: 0 });
  const [sources, setSources] = useState<any[]>([]);
  const [reps, setReps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // filters
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [fSource, setFSource] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fAssigned, setFAssigned] = useState('');
  const [fScoreMin, setFScoreMin] = useState('');
  const [fScoreMax, setFScoreMax] = useState('');
  const [fDateFrom, setFDateFrom] = useState('');
  const [fDateTo, setFDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // selection & bulk
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkAssignee, setBulkAssignee] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);

  // Modals & Drawers
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [convertTarget, setConvertTarget] = useState<Lead | null>(null);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company_name: '',
    source_id: '',
    status: 'new',
    assigned_to: '',
    score: 0,
  });
  const [formSaving, setFormSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      p.set('page', String(page));
      p.set('limit', '20');
      if (search) p.set('search', search);
      if (fSource) p.set('source_id', fSource);
      if (fStatus) p.set('status', fStatus);
      if (fAssigned) p.set('assigned_to', fAssigned);
      if (fScoreMin) p.set('score_min', fScoreMin);
      if (fScoreMax) p.set('score_max', fScoreMax);
      if (fDateFrom) p.set('date_from', fDateFrom);
      if (fDateTo) p.set('date_to', fDateTo);
      const res = await api.get(`/crm/leads?${p}`);
      const rows: Lead[] = res.data || [];
      setItems(rows);
      setTotal(res.total || rows.length);
      setTotalPages(res.total_pages || 1);
      setSelected(new Set());
      try {
        const sm = await api.get(`/crm/leads/summary?${p}`);
        if (sm?.data) setSummary(sm.data);
        else throw new Error('no summary');
      } catch {
        const now = Date.now();
        const weekAgo = now - 7 * 86400000;
        const scores = rows.map(r => Number(r.score) || 0);
        setSummary({
          total: res.total ?? rows.length,
          new_this_week: rows.filter(r => r.created_at && new Date(r.created_at).getTime() >= weekAgo).length,
          unassigned: rows.filter(r => !r.assigned_to).length,
          avg_score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
        });
      }
    } catch (e: any) { notify(e?.message || 'Gagal memuat leads', false); }
    finally { setLoading(false); }
  }, [page, search, fSource, fStatus, fAssigned, fScoreMin, fScoreMax, fDateFrom, fDateTo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/crm/masters/lead-sources').then(r => setSources(r.data || [])).catch(() => setSources([]));
    api.get('/crm/masters/sales-reps').then(r => setReps(r.data || [])).catch(() => setReps([]));
  }, []);

  const openCreateModal = () => {
    setEditingLead(null);
    setFormData({
      name: '',
      email: '',
      phone: '',
      company_name: '',
      source_id: sources[0]?.id || '',
      status: 'new',
      assigned_to: '',
      score: 0,
    });
    setIsFormOpen(true);
  };

  const openEditModal = (lead: Lead) => {
    setEditingLead(lead);
    setFormData({
      name: lead.name || '',
      email: lead.email || '',
      phone: lead.phone || '',
      company_name: lead.company_name || '',
      source_id: lead.source_id || '',
      status: lead.status || 'new',
      assigned_to: lead.assigned_to || '',
      score: lead.score || 0,
    });
    setIsFormOpen(true);
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama lead wajib diisi', false);
    setFormSaving(true);
    try {
      const payload = {
        ...formData,
        source_id: formData.source_id || undefined,
        assigned_to: formData.assigned_to || undefined,
        score: Number(formData.score) || 0,
      };
      if (editingLead) {
        await api.put(`/crm/leads/${editingLead.id}`, payload);
        notify('Lead berhasil diperbarui');
      } else {
        await api.post('/crm/leads', payload);
        notify('Lead baru berhasil ditambahkan');
      }
      setIsFormOpen(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan lead', false);
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/crm/leads/${deleteTarget.id}`);
      notify('Lead berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus lead', false);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleBulkDeleteConfirm = async () => {
    setBulkBusy(true);
    try {
      await api.post('/crm/leads/bulk', {
        action: 'delete',
        ids: Array.from(selected),
      });
      notify(`Berhasil menghapus ${selected.size} lead`);
      setIsBulkDeleteOpen(false);
      setSelected(new Set());
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus lead terpilih', false);
    } finally {
      setBulkBusy(false);
    }
  };

  const handleConvert = async (lead: Lead) => {
    try {
      await api.post(`/crm/leads/${lead.id}/convert`, {
        create_opportunity: true,
        deal_name: `Deal - ${lead.company_name || lead.name}`,
      });
      notify('Lead berhasil dikonversi menjadi Kontak & Opportunity');
      setIsConvertOpen(false);
      setConvertTarget(null);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal mengonversi lead', false);
    }
  };

  const handleImportRows = async (rows: Record<string, string>[]) => {
    const leadsToImport = rows.map(r => ({
      name: r.name || r['Nama Lengkap'] || '',
      email: r.email || r['Email'] || null,
      phone: r.phone || r['No Telepon'] || null,
      company_name: r.company_name || r['Nama Perusahaan'] || null,
      status: r.status || 'new',
    })).filter(l => l.name);

    if (leadsToImport.length === 0) throw new Error('Tidak ada data dengan nama valid');
    await api.post('/crm/leads/import', { leads: leadsToImport });
    notify(`Berhasil mengimpor ${leadsToImport.length} lead`);
    fetchData();
  };

  const applySearch = () => { setPage(1); setSearch(searchInput); };

  const resetFilters = () => {
    setSearchInput(''); setSearch(''); setFSource(''); setFStatus(''); setFAssigned('');
    setFScoreMin(''); setFScoreMax(''); setFDateFrom(''); setFDateTo(''); setPage(1);
  };

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };
  const toggleAll = () => {
    setSelected(prev => (prev.size === items.length ? new Set() : new Set(items.map(i => i.id))));
  };

  const runBulk = async (action: 'delete' | 'assign' | 'status') => {
    if (selected.size === 0) return;
    if (action === 'delete') {
      setIsBulkDeleteOpen(true);
      return;
    }
    if (action === 'assign' && !bulkAssignee) return notify('Pilih penanggung jawab terlebih dahulu', false);
    if (action === 'status' && !bulkStatus) return notify('Pilih status terlebih dahulu', false);
    setBulkBusy(true);
    try {
      await api.post('/crm/leads/bulk', {
        action,
        ids: Array.from(selected),
        status: bulkStatus || undefined,
        assigned_to: bulkAssignee || undefined,
      });
      notify(`Berhasil memproses ${selected.size} lead`);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal memproses aksi massal', false); }
    finally { setBulkBusy(false); }
  };

  const handleExport = async () => {
    try {
      const p = new URLSearchParams();
      if (search) p.set('search', search);
      if (fSource) p.set('source_id', fSource);
      if (fStatus) p.set('status', fStatus);
      if (fDateFrom) p.set('date_from', fDateFrom);
      if (fDateTo) p.set('date_to', fDateTo);
      const res = await api.get(`/crm/leads/export?${p}`);
      const rows: any[] = res.data || items;
      const header = 'Nama,Email,Telepon,Perusahaan,Sumber,Status,Skor,PIC,Dibuat\n';
      const csv = rows.map((r: any) =>
        [r.name, r.email, r.phone, r.company_name, r.source_name, STATUS_BADGES[r.status]?.label || r.status, r.score, r.assigned_to_name, r.created_at]
          .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
      ).join('\n');
      const blob = new Blob(['\ufeff' + header + csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Leads_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e: any) { notify(e?.message || 'Gagal mengekspor', false); }
  };

  const hasFilters = search || fSource || fStatus || fAssigned || fScoreMin || fScoreMax || fDateFrom || fDateTo;

  const summaryCards = useMemo(() => [
    { label: 'Total Leads', value: fmt(summary.total), icon: Users, bg: '#dbeafe', color: '#1d4ed8' },
    { label: 'Baru Minggu Ini', value: fmt(summary.new_this_week), icon: UserPlus, bg: '#d1fae5', color: '#059669' },
    { label: 'Belum Ditugaskan', value: fmt(summary.unassigned), icon: Target, bg: '#fef3c7', color: '#b45309' },
    { label: 'Rata-rata Skor', value: String(summary.avg_score), icon: TrendingUp, bg: '#ede9fe', color: '#7c3aed' },
  ], [summary]);

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Leads</div>
          <div className="erp-topbar-sub">Kelola prospek penjualan & pipeline awal — {total} data</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
              <Plus size={14} /> Tambah Lead
            </button>
          )}
          {canCreate && (
            <button className="erp-btn" onClick={() => setIsImportOpen(true)}>
              <Upload size={14} /> Import
            </button>
          )}
          {canExport && (
            <button className="erp-btn" onClick={handleExport}>
              <Download size={14} /> Export
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 20 }}>
          {summaryCards.map(c => (
            <div key={c.label} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: c.bg, color: c.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
                <c.icon size={20} />
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>{c.label}</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{c.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filter bar */}
        <div className="erp-card" style={{ padding: 16, marginBottom: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
            <div className="erp-field" style={{ minWidth: 220, flex: 1 }}>
              <label className="erp-label">Cari</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="erp-input" placeholder="Nama, email, telepon, perusahaan..."
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && applySearch()} />
                <button className="erp-btn erp-btn-primary" onClick={applySearch}><Search size={14} /></button>
                {hasFilters && (
                  <button className="erp-btn" onClick={resetFilters} title="Reset filter"><RefreshCw size={14} /></button>
                )}
              </div>
            </div>
            <div className="erp-field" style={{ minWidth: 140 }}>
              <label className="erp-label">Sumber</label>
              <select className="erp-select" value={fSource} onChange={e => { setFSource(e.target.value); setPage(1); }}>
                <option value="">Semua</option>
                {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="erp-field" style={{ minWidth: 130 }}>
              <label className="erp-label">Status</label>
              <select className="erp-select" value={fStatus} onChange={e => { setFStatus(e.target.value); setPage(1); }}>
                <option value="">Semua</option>
                {STATUSES.map(s => <option key={s} value={s}>{STATUS_BADGES[s].label}</option>)}
              </select>
            </div>
            <div className="erp-field" style={{ minWidth: 150 }}>
              <label className="erp-label">PIC</label>
              <select className="erp-select" value={fAssigned} onChange={e => { setFAssigned(e.target.value); setPage(1); }}>
                <option value="">Semua</option>
                <option value="__unassigned__">Belum ditugaskan</option>
                {reps.map(r => <option key={r.id} value={r.id}>{r.name || r.full_name}</option>)}
              </select>
            </div>
            <div className="erp-field" style={{ width: 160 }}>
              <label className="erp-label">Rentang Skor</label>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input className="erp-input" type="number" min={0} max={100} placeholder="Min"
                  value={fScoreMin} onChange={e => { setFScoreMin(e.target.value); setPage(1); }} />
                <span style={{ color: '#94a3b8' }}>–</span>
                <input className="erp-input" type="number" min={0} max={100} placeholder="Maks"
                  value={fScoreMax} onChange={e => { setFScoreMax(e.target.value); setPage(1); }} />
              </div>
            </div>
            <div className="erp-field" style={{ width: 230 }}>
              <label className="erp-label">Tanggal Dibuat</label>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input className="erp-input" type="date" value={fDateFrom} onChange={e => { setFDateFrom(e.target.value); setPage(1); }} />
                <span style={{ color: '#94a3b8' }}>–</span>
                <input className="erp-input" type="date" value={fDateTo} onChange={e => { setFDateTo(e.target.value); setPage(1); }} />
              </div>
            </div>
          </div>
        </div>

        {/* Bulk actions */}
        {selected.size > 0 && (
          <div className="erp-card" style={{ padding: 12, marginBottom: 12, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', border: '1px solid #3b82f6' }}>
            <span style={{ fontSize: 12, fontWeight: 700 }}>{selected.size} dipilih</span>
            {canUpdate && (
              <>
                <select className="erp-select" style={{ width: 150 }} value={bulkStatus} onChange={e => setBulkStatus(e.target.value)}>
                  <option value="">Ubah status ke...</option>
                  {STATUSES.map(s => <option key={s} value={s}>{STATUS_BADGES[s].label}</option>)}
                </select>
                <button className="erp-btn" disabled={bulkBusy} onClick={() => runBulk('status')}>Terapkan Status</button>
                <select className="erp-select" style={{ width: 170 }} value={bulkAssignee} onChange={e => setBulkAssignee(e.target.value)}>
                  <option value="">Tugaskan ke...</option>
                  {reps.map(r => <option key={r.id} value={r.id}>{r.name || r.full_name}</option>)}
                </select>
                <button className="erp-btn" disabled={bulkBusy} onClick={() => runBulk('assign')}>Tugaskan</button>
              </>
            )}
            {canDelete && (
              <button className="erp-btn" disabled={bulkBusy}
                style={{ color: '#dc2626', borderColor: '#fecaca' }}
                onClick={() => runBulk('delete')}>
                <Trash2 size={14} /> Hapus
              </button>
            )}
            <button className="erp-btn erp-btn-icon" onClick={() => setSelected(new Set())}><X size={14} /></button>
          </div>
        )}

        {/* Table */}
        <div className="erp-card" style={{ position: 'relative', overflow: 'hidden' }}>
          <LoadingOverlay loading={loading} />
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 36 }}>
                    <input type="checkbox" checked={items.length > 0 && selected.size === items.length} onChange={toggleAll} />
                  </th>
                  <th>Nama Lead</th>
                  <th>Perusahaan</th>
                  <th>Sumber</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'center' }}>Skor</th>
                  <th>PIC</th>
                  <th>Aktivitas Terakhir</th>
                  <th>Dibuat</th>
                  <th style={{ textAlign: 'right', width: 120 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && !loading ? (
                  <tr><td colSpan={10} style={{ textAlign: 'center', padding: 32, color: 'var(--text-sub)' }}>Tidak ada data lead</td></tr>
                ) : items.map(lead => {
                  const badge = STATUS_BADGES[lead.status] || { bg: '#f1f5f9', color: '#475569', label: lead.status };
                  return (
                    <tr key={lead.id}>
                      <td>
                        <input type="checkbox" checked={selected.has(lead.id)} onChange={() => toggleSelect(lead.id)} />
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{lead.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{lead.email || lead.phone || '-'}</div>
                      </td>
                      <td>{lead.company_name || '-'}</td>
                      <td>{lead.source_name || '-'}</td>
                      <td>
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: badge.bg, color: badge.color }} className="dark-keep-bg">
                          {badge.label}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}><ScoreGauge score={lead.score} /></td>
                      <td>{lead.assigned_to_name || <span style={{ color: '#f59e0b', fontSize: 11, fontWeight: 700 }}>Belum</span>}</td>
                      <td style={{ fontSize: 12 }}>{lead.last_activity_at ? fmtDate(lead.last_activity_at) : '-'}</td>
                      <td style={{ fontSize: 12 }}>{fmtDate(lead.created_at)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          {lead.status !== 'converted' && (
                            <button
                              className="erp-btn-icon"
                              title="Konversi Lead"
                              onClick={() => { setConvertTarget(lead); setIsConvertOpen(true); }}
                              style={{ color: '#16a34a' }}
                            >
                              <UserCheck size={14} />
                            </button>
                          )}
                          {canUpdate && (
                            <button
                              className="erp-btn-icon"
                              title="Edit Lead"
                              onClick={() => openEditModal(lead)}
                            >
                              <Edit size={14} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              className="erp-btn-icon"
                              title="Hapus Lead"
                              onClick={() => setDeleteTarget(lead)}
                              style={{ color: '#dc2626' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
                {editingLead ? 'Edit Lead' : 'Tambah Lead Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setIsFormOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveLead} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Prospek / Kontak *</label>
                    <input
                      className="erp-input"
                      placeholder="e.g. John Doe"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Email</label>
                      <input
                        type="email"
                        className="erp-input"
                        placeholder="john@example.com"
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
                  <div className="erp-field">
                    <label className="erp-label">Nama Perusahaan / Instansi</label>
                    <input
                      className="erp-input"
                      placeholder="e.g. PT Maju Bersama Sejahtera"
                      value={formData.company_name}
                      onChange={e => setFormData({ ...formData, company_name: e.target.value })}
                    />
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Sumber Lead</label>
                      <select
                        className="erp-select"
                        value={formData.source_id}
                        onChange={e => setFormData({ ...formData, source_id: e.target.value })}
                      >
                        <option value="">Pilih Sumber...</option>
                        {sources.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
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
                        {STATUSES.map(s => (
                          <option key={s} value={s}>{STATUS_BADGES[s].label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Penanggung Jawab (PIC Sales)</label>
                      <select
                        className="erp-select"
                        value={formData.assigned_to}
                        onChange={e => setFormData({ ...formData, assigned_to: e.target.value })}
                      >
                        <option value="">Belum Ditugaskan</option>
                        {reps.map(r => (
                          <option key={r.id} value={r.id}>{r.name || r.full_name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Skor Kualifikasi (0 - 100)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className="erp-input"
                        value={formData.score}
                        onChange={e => setFormData({ ...formData, score: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setIsFormOpen(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={formSaving}>
                  {formSaving ? 'Menyimpan...' : (editingLead ? 'Simpan Perubahan' : 'Tambah Lead')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONVERT MODAL */}
      {isConvertOpen && convertTarget && (
        <div className="erp-overlay" onClick={() => setIsConvertOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={18} style={{ color: '#16a34a' }} />
                <span className="erp-modal-title">Konversi Lead ke Opportunity</span>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsConvertOpen(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 13, marginBottom: 12 }}>
                Konversi prospek <strong>{convertTarget.name}</strong> ({convertTarget.company_name || 'Individual'}) menjadi Kontak resmi dan buat Opportunity baru di Pipeline.
              </p>
              <div style={{ padding: 12, background: 'var(--surface-hover)', borderRadius: 8, border: '1px solid var(--border)', fontSize: 12 }}>
                <div><strong>Kontak:</strong> {convertTarget.name} ({convertTarget.email || convertTarget.phone || '-'})</div>
                <div style={{ marginTop: 4 }}><strong>Perusahaan:</strong> {convertTarget.company_name || 'Individual'}</div>
                <div style={{ marginTop: 4 }}><strong>Opportunity Baru:</strong> Deal - {convertTarget.company_name || convertTarget.name}</div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setIsConvertOpen(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={() => handleConvert(convertTarget)}>
                <ArrowRight size={14} /> Konversi Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IMPORT MODAL */}
      <CrmImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        title="Impor Data Leads"
        entityName="Leads"
        sampleColumns={SAMPLE_COLUMNS}
        onImport={handleImportRows}
      />

      {/* DELETE CONFIRMATION */}
      <CrmConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Lead"
        message={
          deleteTarget ? (
            <span>Apakah Anda yakin ingin menghapus lead <strong>{deleteTarget.name}</strong>? Data yang dihapus tidak dapat dikembalikan.</span>
          ) : ''
        }
        confirmText="Hapus"
        type="danger"
        loading={deleteLoading}
      />

      {/* BULK DELETE CONFIRMATION */}
      <CrmConfirmModal
        isOpen={isBulkDeleteOpen}
        onClose={() => setIsBulkDeleteOpen(false)}
        onConfirm={handleBulkDeleteConfirm}
        title="Hapus Lead Terpilih"
        message={`Apakah Anda yakin ingin menghapus ${selected.size} lead terpilih? Data yang dihapus tidak dapat dikembalikan.`}
        confirmText="Hapus Semua"
        type="danger"
        loading={bulkBusy}
      />
    </div>
  );
}
