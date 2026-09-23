'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  CheckCircle2, XCircle, Clock, Search,
  RefreshCw, Check, X, AlertCircle, DollarSign,
  UserCheck, Briefcase, Calendar, Loader2, Save, CheckCircle
} from 'lucide-react';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);

interface TimesheetItem {
  id: string;
  employee_id: string;
  employee_name: string;
  project_id: string;
  project_code: string;
  project_name: string;
  timesheet_date: string;
  hours_worked: number;
  rate_per_hour: number;
  billable_amount: number;
  is_billable: boolean;
  description: string;
  status: string;
  rejection_reason?: string;
}

const STATUS_BADGES: Record<string, { bg: string; color: string }> = {
  Approved: { bg: '#d1fae5', color: '#059669' },
  Submitted: { bg: '#fef3c7', color: '#d97706' },
  Rejected: { bg: '#fee2e2', color: '#dc2626' },
  Draft: { bg: '#f1f5f9', color: '#475569' },
};

function StatusChip({ status }: { status: string }) {
  const s = STATUS_BADGES[status] || { bg: '#f1f5f9', color: '#475569' };
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>{status}</span>;
}

export default function TimesheetApprovalPage() {
  const { canApprove, canUpdate } = usePerm('/project/timesheets/approval');

  const [timesheets, setTimesheets] = useState<TimesheetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);

  const [showRejectDrawer, setShowRejectDrawer] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [search, setSearch] = useState('');
  const [selectedProject, setSelectedProject] = useState('');

  const fetchTimesheets = useCallback(async () => {
    setLoading(true);
    try {
      let url = `/project/timesheets?limit=100`;
      if (activeTab === 'pending') url += `&status=Submitted`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (selectedProject) url += `&project_id=${encodeURIComponent(selectedProject)}`;
      const res = await api.get(url);
      if (res.success) setTimesheets(res.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [activeTab, selectedProject, search]);

  useEffect(() => { setSelectedIds([]); fetchTimesheets(); }, [fetchTimesheets]);

  const handleSearchSubmit = (e: React.FormEvent) => { e.preventDefault(); fetchTimesheets(); };

  const handleApprove = async (id: string) => {
    try {
      const res = await api.post(`/project/timesheets/${id}/approve`);
      if (res.success) { fetchTimesheets(); notify('Timesheet berhasil disetujui'); }
    } catch (err: any) { notify(err?.message || 'Gagal menyetujui', false); }
  };

  const handleBatchApprove = async () => {
    if (!selectedIds.length) return;
    setProcessing(true);
    try {
      const res = await api.post('/project/timesheets/batch-approve', { ids: selectedIds });
      if (res.success) { setSelectedIds([]); fetchTimesheets(); notify('Timesheet berhasil disetujui'); }
    } catch (err: any) { notify(err?.message || 'Gagal batch approve', false); }
    finally { setProcessing(false); }
  };

  const openRejectDrawer = (id: string) => {
    setRejectingId(id);
    setRejectReason('');
    setShowRejectDrawer(true);
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingId) return;
    if (!rejectReason.trim()) { notify('Alasan penolakan wajib diisi', false); return; }
    setProcessing(true);
    try {
      const res = await api.post(`/project/timesheets/${rejectingId}/reject`, { reason: rejectReason });
      if (res.success) { setShowRejectDrawer(false); setRejectingId(null); fetchTimesheets(); notify('Timesheet ditolak'); }
    } catch (err: any) { notify(err?.message || 'Gagal menolak timesheet', false); }
    finally { setProcessing(false); }
  };

  const handleToggleSelectAll = (checked: boolean) => {
    if (checked) setSelectedIds(timesheets.filter(t => t.status === 'Submitted').map(t => t.id));
    else setSelectedIds([]);
  };

  const pendingItems = timesheets.filter(t => t.status === 'Submitted');
  const pendingHours = pendingItems.reduce((acc, t) => acc + (t.hours_worked || 0), 0);
  const pendingAmount = pendingItems.reduce((acc, t) => acc + (t.billable_amount || 0), 0);

  const uniqueProjects = Array.from(new Map(timesheets.map(t => [t.project_id, { id: t.project_id, code: t.project_code, name: t.project_name }])).values());

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data approval..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(5,150,105,0.1)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><UserCheck size={20} /></div>
          <div>
            <h1 className="erp-topbar-title">Approval Timesheet</h1>
            <p className="erp-topbar-sub">Verifikasi dan setujui alokasi jam kerja tim proyek</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {selectedIds.length > 0 && canApprove && (
            <button onClick={handleBatchApprove} disabled={processing} className="erp-btn" style={{ background: '#059669', color: '#fff', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <Check size={16} /><span>Setujui ({selectedIds.length}) Terpilih</span>
            </button>
          )}
          <button onClick={fetchTimesheets} className="erp-btn" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={14} className={loading ? 'erp-spin' : ''} /><span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              { label: 'Menunggu Approval', value: `${pendingItems.length} Pengajuan`, color: '#d97706', icon: <Clock size={20} /> },
              { label: 'Total Jam Menunggu', value: `${pendingHours} Jam`, color: '#2563eb', icon: <Calendar size={20} /> },
              { label: 'Total Estimasi Nilai', value: formatIDR(pendingAmount), color: '#059669', icon: <DollarSign size={20} /> },
            ].map((kpi, i) => (
              <div key={i} className="erp-card" style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8' }}>{kpi.label}</span>
                  <h4 style={{ fontSize: 16, fontWeight: 700, marginTop: 4, color: kpi.color, fontFamily: 'monospace' }}>{kpi.value}</h4>
                </div>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: `${kpi.color}15`, color: kpi.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{kpi.icon}</div>
              </div>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 12 }}>
            <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, flex: 1 }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
                  <Search size={15} style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }} />
                  <input type="text" placeholder="Cari nama, deskripsi..." value={search} onChange={e => setSearch(e.target.value)} className="erp-input" style={{ paddingLeft: 36 }} />
                </div>
                <select value={selectedProject} onChange={e => setSelectedProject(e.target.value)} className="erp-select" style={{ width: 200 }}>
                  <option value="">Semua Proyek</option>
                  {uniqueProjects.filter(p => p.id).map(p => <option key={p.id} value={p.id}>{p.code} - {p.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button type="submit" className="erp-btn erp-btn-primary">Cari</button>
                <button type="button" onClick={() => { setSearch(''); setSelectedProject(''); }} className="erp-btn"><RefreshCw size={14} /><span>Reset</span></button>
              </div>
            </form>
          </div>

          <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', gap: 4 }}>
            {[
              { id: 'pending' as const, label: `Menunggu Approval (${pendingItems.length})`, icon: <Clock size={15} /> },
              { id: 'history' as const, label: 'Riwayat Approval', icon: <CheckCircle2 size={15} /> },
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', fontSize: 12, fontWeight: 600, borderBottom: `2px solid ${activeTab === tab.id ? '#2563eb' : 'transparent'}`, color: activeTab === tab.id ? '#2563eb' : '#94a3b8' }}>
                {tab.icon}<span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    {activeTab === 'pending' && canApprove && <th className="w-10 text-center"><input type="checkbox" checked={selectedIds.length > 0 && selectedIds.length === pendingItems.length} onChange={e => handleToggleSelectAll(e.target.checked)} className="w-4 h-4 rounded" /></th>}
                    <th>Tanggal</th><th>Nama Karyawan</th><th>Proyek</th><th>Deskripsi</th><th>Jam Kerja</th><th>Rate/Jam</th><th>Billable</th><th>Status</th><th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={9} style={{ textAlign: 'center', padding: 48 }}><Loader2 size={24} className="erp-spin" style={{ color: '#2563eb', margin: '0 auto 8px', display: 'block' }} /><p style={{ fontSize: 12, color: '#94a3b8' }}>Memuat data...</p></td></tr>
                  ) : timesheets.length === 0 ? (
                    <tr><td colSpan={9} style={{ textAlign: 'center', padding: 48 }}><CheckCircle2 size={32} style={{ color: '#059669', margin: '0 auto 8px', display: 'block' }} /><p style={{ fontSize: 13, fontWeight: 600 }}>{activeTab === 'pending' ? 'Semua pengajuan telah diproses' : 'Belum ada riwayat approval'}</p></td></tr>
                  ) : (
                    timesheets.map((t) => {
                      const isSelected = selectedIds.includes(t.id);
                      return (
                        <tr key={t.id} style={{ background: isSelected ? 'rgba(37,99,235,0.05)' : 'transparent' }}>
                          {activeTab === 'pending' && canApprove && (
                            <td style={{ textAlign: 'center' }}>
                              {t.status === 'Submitted' && <input type="checkbox" checked={isSelected} onChange={e => { if (e.target.checked) setSelectedIds([...selectedIds, t.id]); else setSelectedIds(selectedIds.filter(id => id !== t.id)); }} className="w-4 h-4 rounded" />}
                            </td>
                          )}
                          <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{t.timesheet_date}</td>
                          <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.employee_name}</td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontWeight: 600, color: '#2563eb' }}>{t.project_code}</span>
                              <span style={{ fontSize: 11, color: '#94a3b8' }}>{t.project_name}</span>
                            </div>
                          </td>
                          <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.description || '-'}</td>
                          <td><strong>{t.hours_worked} Jam</strong></td>
                          <td>{formatIDR(t.rate_per_hour)}</td>
                          <td style={{ fontWeight: 700, color: '#059669' }}>{t.is_billable ? formatIDR(t.billable_amount) : <span style={{ color: '#94a3b8', fontWeight: 400 }}>Non-billable</span>}</td>
                          <td>
                            <StatusChip status={t.status} />
                            {t.rejection_reason && <p style={{ fontSize: 10, color: '#dc2626', marginTop: 2 }}>{t.rejection_reason}</p>}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {t.status === 'Submitted' && canApprove ? (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                                <button onClick={() => handleApprove(t.id)} className="erp-btn" style={{ fontSize: 11, fontWeight: 600, background: '#059669', color: '#fff', padding: '4px 12px' }}>
                                  <Check size={14} /><span>Approve</span>
                                </button>
                                <button onClick={() => openRejectDrawer(t.id)} className="erp-btn" style={{ fontSize: 11, fontWeight: 600, background: '#fee2e2', color: '#dc2626', padding: '4px 10px' }}>
                                  <X size={14} /><span>Tolak</span>
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: 11, color: '#94a3b8' }}>Telah diproses</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* DRAWER: REJECT TIMESHEET */}
      {showRejectDrawer && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowRejectDrawer(false)}>
          <div className="erp-drawer erp-drawer-half" onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Tolak Pengajuan Timesheet</span>
              <button className="erp-btn-icon" onClick={() => setShowRejectDrawer(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleConfirmReject}>
              <div className="erp-drawer-body">
                <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>Masukkan alasan penolakan agar karyawan dapat memperbaiki entri log jam kerja:</p>
                <div className="erp-field">
                  <label className="erp-label">Alasan Penolakan *</label>
                  <textarea required rows={4} placeholder="misal: Jam kerja melebihi batas estimasi sprint..." value={rejectReason} onChange={e => setRejectReason(e.target.value)} className="erp-textarea" />
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowRejectDrawer(false)}>Batal</button>
                <button type="submit" disabled={processing} className="erp-btn" style={{ background: '#dc2626', color: '#fff', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  {processing ? <Loader2 size={14} className="erp-spin" /> : <XCircle size={14} />}
                  <span>Konfirmasi Penolakan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
