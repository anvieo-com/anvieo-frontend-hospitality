'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Clock, Plus, Search, RefreshCw, Calendar,
  ChevronLeft, ChevronRight, CheckCircle2, AlertCircle,
  Trash2, Edit2, X, DollarSign, User, Briefcase, Loader2, Save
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

interface ProjectOption { id: string; project_code: string; project_name: string; }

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

export default function TimesheetsPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/project/timesheets');

  const [timesheets, setTimesheets] = useState<TimesheetItem[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'calendar' | 'table'>('table');

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [search, setSearch] = useState('');

  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff)).toISOString().split('T')[0];
  });

  const [showDrawer, setShowDrawer] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    project_id: '', employee_name: '', timesheet_date: new Date().toISOString().split('T')[0],
    hours_worked: 8, rate_per_hour: 100000, is_billable: true, description: '',
  });

  const fetchProjects = useCallback(async () => {
    try {
      const res = await api.get('/project/list?limit=100');
      if (res.success && res.data) setProjects(res.data.map((p: any) => ({ id: p.id, project_code: p.project_code, project_name: p.project_name })));
    } catch (e) { console.error(e); }
  }, []);

  const fetchTimesheets = useCallback(async () => {
    setLoading(true);
    try {
      let url = '/project/timesheets?limit=100';
      if (selectedProjectId) url += `&project_id=${selectedProjectId}`;
      if (selectedStatus) url += `&status=${selectedStatus}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      const res = await api.get(url);
      if (res.success) setTimesheets(res.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [selectedProjectId, selectedStatus, search]);

  useEffect(() => { fetchProjects(); fetchTimesheets(); }, [fetchProjects, fetchTimesheets]);

  const openCreateModal = (dateStr?: string) => {
    setModalMode('create');
    setEditingId(null);
    setFormData({ project_id: projects[0]?.id || '', employee_name: '', timesheet_date: dateStr || new Date().toISOString().split('T')[0], hours_worked: 8, rate_per_hour: 125000, is_billable: true, description: '' });
    setShowDrawer(true);
  };

  const openEditModal = (item: TimesheetItem) => {
    setModalMode('edit');
    setEditingId(item.id);
    setFormData({ project_id: item.project_id, employee_name: item.employee_name, timesheet_date: item.timesheet_date, hours_worked: item.hours_worked, rate_per_hour: item.rate_per_hour, is_billable: item.is_billable, description: item.description });
    setShowDrawer(true);
  };

  const handleSaveTimesheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.project_id) { notify('Pilih proyek terlebih dahulu', false); return; }
    setSubmitting(true);
    try {
      const url = modalMode === 'create' ? '/project/timesheets' : `/project/timesheets/${editingId}`;
      const method = modalMode === 'create' ? 'post' : 'put';
      const res = await api[method](url, formData);
      if (res.success) { setShowDrawer(false); fetchTimesheets(); notify(modalMode === 'create' ? 'Timesheet berhasil dibuat' : 'Timesheet berhasil diperbarui'); }
    } catch (err: any) { notify(err?.message || 'Gagal menyimpan timesheet', false); }
    finally { setSubmitting(false); }
  };

  const handleSubmitTimesheet = async (id: string) => {
    try {
      const res = await api.post(`/project/timesheets/${id}/submit`);
      if (res.success) { fetchTimesheets(); notify('Timesheet berhasil disubmit'); }
    } catch (err: any) { notify(err?.message || 'Gagal submit timesheet', false); }
  };

  const handleDeleteTimesheet = async (id: string) => {
    try {
      const res = await api.delete(`/project/timesheets/${id}`);
      if (res.success) { setShowDeleteConfirm(null); fetchTimesheets(); notify('Timesheet berhasil dihapus'); }
    } catch (err: any) { notify(err?.message || 'Gagal menghapus timesheet', false); }
  };

  const getWeekDates = () => {
    const dates = [];
    const monday = new Date(currentWeekStart);
    for (let i = 0; i < 7; i++) { const d = new Date(monday); d.setDate(monday.getDate() + i); dates.push(d.toISOString().split('T')[0]); }
    return dates;
  };
  const weekDates = getWeekDates();
  const dayNames = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

  const totalHours = timesheets.reduce((acc, t) => acc + (t.hours_worked || 0), 0);
  const billableHours = timesheets.filter(t => t.is_billable).reduce((acc, t) => acc + (t.hours_worked || 0), 0);
  const totalBillableAmount = timesheets.filter(t => t.is_billable).reduce((acc, t) => acc + (t.billable_amount || 0), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data timesheet..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Clock size={20} /></div>
          <div>
            <h1 className="erp-topbar-title">Input Timesheet Tim Proyek</h1>
            <p className="erp-topbar-sub">Catat jam kerja, rate per jam, dan alokasi biaya tenaga kerja</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
            {(['table', 'calendar'] as const).map(mode => (
              <button key={mode} onClick={() => setViewMode(mode)} style={{ padding: '6px 12px', fontSize: 12, fontWeight: 600, background: viewMode === mode ? 'var(--surface)' : 'transparent', color: viewMode === mode ? '#2563eb' : '#94a3b8', border: 'none', cursor: 'pointer' }}>{mode === 'table' ? 'Tabel' : 'Mingguan'}</button>
            ))}
          </div>
          {canCreate && (
            <button onClick={() => openCreateModal()} className="erp-btn erp-btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Plus size={16} /><span>Catat Jam Kerja</span>
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 48 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              { label: 'Total Jam', value: `${totalHours} Jam`, color: '#2563eb', icon: <Clock size={20} /> },
              { label: 'Jam Billable', value: `${billableHours} Jam`, color: '#059669', icon: <CheckCircle2 size={20} /> },
              { label: 'Est. Nilai Tagihan', value: formatIDR(totalBillableAmount), color: '#4f46e5', icon: <DollarSign size={20} /> },
              { label: 'Total Entri', value: `${timesheets.length} Log`, color: '#7c3aed', icon: <Briefcase size={20} /> },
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

          <div className="erp-card" style={{ padding: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, flex: 1 }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }} />
                <input type="text" placeholder="Cari karyawan, deskripsi..." value={search} onChange={e => setSearch(e.target.value)} className="erp-input" style={{ paddingLeft: 36 }} />
              </div>
              <select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)} className="erp-select" style={{ width: 200 }}>
                <option value="">Semua Proyek</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.project_code} - {p.project_name}</option>)}
              </select>
              <select value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)} className="erp-select" style={{ width: 130 }}>
                <option value="">Semua Status</option>
                <option value="Draft">Draft</option>
                <option value="Submitted">Submitted</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <button onClick={() => { setSearch(''); setSelectedProjectId(''); setSelectedStatus(''); fetchTimesheets(); }} className="erp-btn">
              <RefreshCw size={14} /><span>Reset</span>
            </button>
          </div>

          {viewMode === 'calendar' && (
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button onClick={() => { const d = new Date(currentWeekStart); d.setDate(d.getDate() - 7); setCurrentWeekStart(d.toISOString().split('T')[0]); }} className="erp-btn-icon"><ChevronLeft size={16} /></button>
                  <button onClick={() => { const d = new Date(currentWeekStart); d.setDate(d.getDate() + 7); setCurrentWeekStart(d.toISOString().split('T')[0]); }} className="erp-btn-icon"><ChevronRight size={16} /></button>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>Minggu: {weekDates[0]} s/d {weekDates[6]}</span>
                </div>
                <button onClick={() => { const d = new Date(); const day = d.getDay(); const diff = d.getDate() - day + (day === 0 ? -6 : 1); setCurrentWeekStart(new Date(d.setDate(diff)).toISOString().split('T')[0]); }} className="erp-btn" style={{ fontSize: 12 }}>Minggu Ini</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
                {weekDates.map((dateStr, idx) => {
                  const dayLogs = timesheets.filter(t => t.timesheet_date === dateStr);
                  const dayTotalHours = dayLogs.reduce((acc, t) => acc + (t.hours_worked || 0), 0);
                  const isToday = dateStr === new Date().toISOString().split('T')[0];
                  return (
                    <div key={dateStr} style={{ border: `1px solid ${isToday ? '#2563eb' : 'var(--border)'}`, borderRadius: 8, padding: 10, minHeight: 200, background: isToday ? 'rgba(37,99,235,0.05)' : 'transparent', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ paddingBottom: 8, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-main)' }}>{dayNames[idx]}</span>
                        <span style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'monospace' }}>{dateStr.slice(5)}</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                        {dayLogs.map(log => (
                          <div key={log.id} style={{ padding: 8, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--surface)', fontSize: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                              <span className="truncate" style={{ maxWidth: 80 }}>{log.employee_name}</span>
                              <span style={{ color: '#2563eb' }}>{log.hours_worked}h</span>
                            </div>
                            <span style={{ color: '#94a3b8' }}>{log.project_code}</span>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <StatusChip status={log.status} />
                              {log.status === 'Draft' && canUpdate && (
                                <button onClick={() => handleSubmitTimesheet(log.id)} style={{ fontSize: 10, color: '#2563eb', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }}>Submit</button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div style={{ paddingTop: 8, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>{dayTotalHours} Jam</span>
                        {canCreate && <button onClick={() => openCreateModal(dateStr)} style={{ width: 24, height: 24, borderRadius: 6, background: 'var(--border)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-main)' }}><Plus size={12} /></button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === 'table' && (
            <div className="erp-card" style={{ overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th>Tanggal</th><th>Nama Karyawan</th><th>Proyek</th><th>Deskripsi</th><th>Jam Kerja</th><th>Rate/Jam</th><th>Billable Amount</th><th>Status</th><th style={{ textAlign: 'right' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={9} style={{ textAlign: 'center', padding: 48 }}><Loader2 size={24} className="erp-spin" style={{ color: '#2563eb', margin: '0 auto 8px', display: 'block' }} /><p style={{ fontSize: 12, color: '#94a3b8' }}>Memuat data...</p></td></tr>
                    ) : timesheets.length === 0 ? (
                      <tr><td colSpan={9} style={{ textAlign: 'center', padding: 48 }}><p style={{ fontSize: 13, fontWeight: 600 }}>Tidak ada data timesheet</p></td></tr>
                    ) : (
                      timesheets.map((t) => (
                        <tr key={t.id}>
                          <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{t.timesheet_date}</td>
                          <td style={{ fontWeight: 600 }}>{t.employee_name}</td>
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
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                              {(t.status === 'Draft' || t.status === 'Rejected') && canUpdate && (
                                <>
                                  {t.status === 'Draft' && <button onClick={() => handleSubmitTimesheet(t.id)} className="erp-btn" style={{ fontSize: 11, fontWeight: 600, background: '#dbeafe', color: '#2563eb', padding: '4px 10px' }}>Submit</button>}
                                  <button onClick={() => openEditModal(t)} className="erp-btn-icon" style={{ color: '#2563eb' }} title="Edit"><Edit2 size={15} /></button>
                                  {canDelete && <button onClick={() => setShowDeleteConfirm(t.id)} className="erp-btn-icon" style={{ color: '#dc2626' }} title="Hapus"><Trash2 size={15} /></button>}
                                </>
                              )}
                              {t.status === 'Submitted' && <span style={{ fontSize: 11, color: '#d97706', fontWeight: 600 }}>Menunggu Approval</span>}
                              {t.status === 'Approved' && <span style={{ fontSize: 11, color: '#059669', fontWeight: 600 }}>Disetujui</span>}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* DRAWER: CREATE/EDIT TIMESHEET */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowDrawer(false)}>
          <div className="erp-drawer erp-drawer-half" onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>{modalMode === 'create' ? 'Catat Jam Kerja Tim Proyek' : 'Edit Log Timesheet'}</span>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveTimesheet}>
              <div className="erp-drawer-body">
                <div className="erp-field">
                  <label className="erp-label">Pilih Proyek *</label>
                  <select required value={formData.project_id} onChange={e => setFormData({ ...formData, project_id: e.target.value })} className="erp-select">
                    <option value="">-- Pilih Proyek --</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.project_code} - {p.project_name}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nama Karyawan *</label>
                  <input type="text" required placeholder="misal: Budi Santoso" value={formData.employee_name} onChange={e => setFormData({ ...formData, employee_name: e.target.value })} className="erp-input" />
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Tanggal Log *</label>
                    <input type="date" required value={formData.timesheet_date} onChange={e => setFormData({ ...formData, timesheet_date: e.target.value })} className="erp-input" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Jam Kerja (Hours) *</label>
                    <input type="number" required min={0.5} max={24} step={0.5} value={formData.hours_worked} onChange={e => setFormData({ ...formData, hours_worked: Number(e.target.value) })} className="erp-input" style={{ fontWeight: 700, fontFamily: 'monospace' }} />
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Rate per Jam (IDR) *</label>
                    <input type="number" required min={0} value={formData.rate_per_hour || ''} onChange={e => setFormData({ ...formData, rate_per_hour: Number(e.target.value) })} placeholder="0" className="erp-input" style={{ fontFamily: 'monospace', fontWeight: 600 }} />
                  </div>
                  <div className="erp-field" style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 4 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                      <input type="checkbox" checked={formData.is_billable} onChange={e => setFormData({ ...formData, is_billable: e.target.checked })} className="w-4 h-4 rounded text-blue-600" />
                      <span>Billable ke Klien</span>
                    </label>
                  </div>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Deskripsi Aktivitas</label>
                  <textarea rows={3} placeholder="misal: Melakukan deployment database..." value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="erp-textarea" />
                </div>
                <div style={{ padding: 12, borderRadius: 8, background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.2)', fontSize: 12, fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#2563eb' }}>
                  <span>Total Alokasi Biaya Tenaga Kerja:</span>
                  <strong style={{ fontFamily: 'monospace', fontSize: 13 }}>{formatIDR(formData.is_billable ? formData.hours_worked * formData.rate_per_hour : 0)}</strong>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)}>Batal</button>
                <button type="submit" disabled={submitting} className="erp-btn erp-btn-primary">
                  {submitting ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />}
                  <span>{modalMode === 'create' ? 'Simpan Log Timesheet' : 'Perbarui Log'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {showDeleteConfirm && (
        <div className="erp-overlay">
          <div className="erp-modal" style={{ maxWidth: 400 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(220,38,38,0.1)', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><AlertCircle size={16} /></div>
                <h3 className="erp-modal-title">Hapus Timesheet?</h3>
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDeleteConfirm(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body"><p style={{ fontSize: 13 }}>Hapus log timesheet ini? Tindakan tidak dapat dibatalkan.</p></div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowDeleteConfirm(null)}>Batal</button>
              <button className="erp-btn" style={{ background: '#dc2626', color: '#fff', fontWeight: 600 }} onClick={() => handleDeleteTimesheet(showDeleteConfirm)}><Trash2 size={14} /><span>Hapus</span></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
