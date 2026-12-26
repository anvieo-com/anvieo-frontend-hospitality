'use client';

import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { RefreshCw, Search, Plus, Check, X, Clock, User, FileText, Loader2, AlertCircle, Edit3, Trash2, ShieldCheck, ShieldX } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useLayout } from "@/components/LayoutProvider";
import { usePerm } from '@/components/PermissionGate';

interface Employee {
  id: string;
  name: string;
  emp_number: string;
}

interface AttendanceCorrection {
  id: string;
  employee_id: string;
  employee_name: string;
  attendance_date: string;
  original_time_in: string;
  original_time_out: string;
  proposed_time_in: string;
  proposed_time_out: string;
  reason: string;
  status: string;
  edited_by?: string;
  edited_at?: string;
  edit_reason?: string;
  rejection_reason?: string;
  created_at?: string;
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  PENDING: { color: '#854d0e', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  Pending: { color: '#854d0e', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  APPROVED: { color: '#166534', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  Approved: { color: '#166534', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  REJECTED: { color: '#991b1b', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
  Rejected: { color: '#991b1b', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
};

export default function KoreksiAbsensiPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/absensi/koreksi');
  const { showToast } = useLayout();
  const [loading, setLoading] = useState(true);
  const [corrections, setCorrections] = useState<AttendanceCorrection[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formEmployee, setFormEmployee] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formOrigTimeIn, setFormOrigTimeIn] = useState('');
  const [formOrigTimeOut, setFormOrigTimeOut] = useState('');
  const [formProposedTimeIn, setFormProposedTimeIn] = useState('');
  const [formProposedTimeOut, setFormProposedTimeOut] = useState('');
  const [formReason, setFormReason] = useState('');
  const [formEditedBy, setFormEditedBy] = useState('');

  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/hrm/attendance-corrections${queryStr}`);
      setCorrections(Array.isArray(data) ? data : data.items || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data koreksi absensi');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const data = await apiRequest('/hrm/employees/dropdown');
      setEmployees(Array.isArray(data) ? data : data.items || []);
    } catch {}
  };

  useEffect(() => { fetchData(); fetchEmployees(); }, []);

  useEffect(() => { fetchData(); }, [statusFilter]);

  const resetForm = () => {
    setFormEmployee('');
    setFormDate('');
    setFormOrigTimeIn('');
    setFormOrigTimeOut('');
    setFormProposedTimeIn('');
    setFormProposedTimeOut('');
    setFormReason('');
    setFormEditedBy('');
  };

  const handleCreate = async () => {
    if (!formEmployee || !formDate || !formProposedTimeIn || !formProposedTimeOut) {
      showToast('Lengkapi semua field wajib', 'error');
      return;
    }
    if (!formEditedBy.trim()) {
      showToast('Penanggung jawab wajib diisi', 'error');
      return;
    }
    // Server menyimpan waktu lengkap dengan zona; jam keluar yang lebih kecil berarti shift lewat tengah malam.
    const at = (time: string, start?: string) => {
      if (!time) return null;
      const value = new Date(`${formDate}T${time}`);
      if (start && time < start) value.setDate(value.getDate() + 1);
      return value.toISOString();
    };
    setSaving(true);
    try {
      await apiRequest('/hrm/attendance-corrections', {
        method: 'POST',
        body: JSON.stringify({
          employee_id: formEmployee,
          attendance_date: formDate,
          original_time_in: at(formOrigTimeIn),
          original_time_out: at(formOrigTimeOut, formOrigTimeIn),
          proposed_time_in: at(formProposedTimeIn),
          proposed_time_out: at(formProposedTimeOut, formProposedTimeIn),
          reason: formReason,
          edited_by: formEditedBy.trim(),
        }),
      });
      setShowModal(false);
      resetForm();
      showToast('Koreksi absensi berhasil diajukan', 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Gagal menyimpan koreksi', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await apiRequest(`/hrm/attendance-corrections/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Approved' }),
      });
      showToast('Koreksi absensi disetujui', 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Gagal menyetujui koreksi', 'error');
    }
  };

  const openRejectModal = (id: string) => {
    setRejectTargetId(id);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      showToast('Alasan penolakan wajib diisi', 'error');
      return;
    }
    setRejecting(true);
    try {
      await apiRequest(`/hrm/attendance-corrections/${rejectTargetId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Rejected', rejection_reason: rejectReason }),
      });
      setShowRejectModal(false);
      setRejectTargetId('');
      setRejectReason('');
      showToast('Koreksi absensi ditolak', 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Gagal menolak koreksi', 'error');
    } finally {
      setRejecting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await apiRequest(`/hrm/attendance-corrections/${id}`, { method: 'DELETE' });
      setDeleteConfirmId(null);
      showToast('Koreksi absensi berhasil dihapus', 'success');
      fetchData();
    } catch (err: any) {
      showToast(err.message || 'Gagal menghapus koreksi', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filteredCorrections = useMemo(() => {
    return corrections.filter(c => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!c.employee_name?.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [corrections, searchQuery]);

  const formatDate = (d?: string) => d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

  const formatTime = (t?: string) => {
    if (!t) return '-';
    if (t.includes('T')) return new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    return t;
  };

  const inputStyle: React.CSSProperties = { padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none', width: '100%' };
  const labelStyle: React.CSSProperties = { fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' };

  return (
    <div style={{ padding: 0, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 48px)', overflow: 'hidden', background: 'white' }}>
      {/* HEADER */}
      <div style={{ background: 'white', padding: '10px 28px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>Koreksi Absensi</h1>
          <p style={{ color: '#64748b', margin: '2px 0 0', fontSize: 11 }}>Kelola permintaan koreksi jam absensi karyawan</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={fetchData} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 700, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={12} />Refresh
          </button>
          {canCreate && (
            <button onClick={() => setShowModal(true)} style={{ background: '#2563eb', border: 'none', borderRadius: 8, padding: '7px 14px', fontSize: 11, fontWeight: 700, color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Plus size={13} />Tambah Koreksi
            </button>
          )}
        </div>
      </div>

      {/* BODY */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* LEFT SIDEBAR */}
        <div style={{ width: 240, background: '#f8fafc', borderRight: '1px solid #e2e8f0', padding: '16px', display: 'flex', flexDirection: 'column', gap: 12, flexShrink: 0, overflowY: 'auto' }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 5 }}>
            <FileText size={12} />Filter
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={labelStyle}>Cari</span>
            <div style={{ display: 'flex', alignItems: 'center', background: 'white', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: 6, gap: 6 }}>
              <Search size={14} style={{ color: '#64748b' }} />
              <input type="text" placeholder="Nama karyawan..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                style={{ background: 'transparent', border: 'none', fontSize: 12, outline: 'none', width: '100%', color: '#1e293b' }} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={labelStyle}>Status</span>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, background: 'white', color: '#1e293b', outline: 'none', cursor: 'pointer' }}>
              <option value="">Semua Status</option>
              <option value="PENDING">Menunggu</option>
              <option value="APPROVED">Disetujui</option>
              <option value="REJECTED">Ditolak</option>
            </select>
          </div>

          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10, marginTop: 4 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 8 }}>Ringkasan</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {['PENDING', 'APPROVED', 'REJECTED'].map(st => {
                const sc = STATUS_CONFIG[st];
                const count = corrections.filter(c => c.status?.toUpperCase() === st).length;
                return (
                  <div key={st} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', background: sc.bg, border: `1px solid ${sc.border}`, borderRadius: 6 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: sc.color }}>{sc.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 800, color: sc.color }}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <button onClick={() => { setSearchQuery(''); setStatusFilter(''); }}
            style={{ marginTop: 8, background: 'white', border: '1px solid #cbd5e1', padding: 7, borderRadius: 6, fontWeight: 600, fontSize: 11, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
            <RefreshCw size={11} />Reset Filter
          </button>
        </div>

        {/* RIGHT CONTENT */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f8fafc' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', position: 'relative' }}>
            <LoadingOverlay loading={loading} text="Memuat data koreksi absensi..." />
            {error ? (
              <div style={{ padding: 40, textAlign: 'center', background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <AlertCircle size={40} style={{ color: '#ef4444' }} />
                <h3 style={{ color: '#1e293b', fontSize: 14, fontWeight: 800, margin: '10px 0 4px' }}>Terjadi Kesalahan</h3>
                <p style={{ fontSize: 12 }}>{error}</p>
              </div>
            ) : filteredCorrections.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <Edit3 size={40} />
                <h3 style={{ color: '#1e293b', fontSize: 14, fontWeight: 800, margin: '10px 0 4px' }}>Belum Ada Koreksi</h3>
                <p style={{ fontSize: 12 }}>Belum ada permintaan koreksi absensi.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {filteredCorrections.map(corr => {
                  const sc = STATUS_CONFIG[corr.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                  const id = corr.id || '';
                  return (
                    <div key={id} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'visible', display: 'flex', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                      <div style={{ width: 4, background: sc.color, borderRadius: '12px 0 0 12px', flexShrink: 0 }} />
                      <div style={{ flex: 1, padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <User size={16} style={{ color: '#2563eb' }} />
                            <span style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{corr.employee_name || '-'}</span>
                          </div>
                          <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 800, textTransform: 'uppercase', background: sc.bg, color: sc.color, border: `1px solid ${sc.border}` }}>{sc.label}</span>
                        </div>

                        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 11, color: '#64748b', display: 'flex', alignItems: 'center', gap: 3 }}>
                            <Clock size={11} />{formatDate(corr.attendance_date)}
                          </span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 12px' }}>
                            <div style={{ fontSize: 9, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase', marginBottom: 4 }}>Jam Asli</div>
                            <div style={{ display: 'flex', gap: 12 }}>
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#1e293b' }}>Masuk: {formatTime(corr.original_time_in)}</span>
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#1e293b' }}>Keluar: {formatTime(corr.original_time_out)}</span>
                            </div>
                          </div>
                          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '8px 12px' }}>
                            <div style={{ fontSize: 9, fontWeight: 700, color: '#166534', textTransform: 'uppercase', marginBottom: 4 }}>Jam Usulan</div>
                            <div style={{ display: 'flex', gap: 12 }}>
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#1e293b' }}>Masuk: {formatTime(corr.proposed_time_in)}</span>
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#1e293b' }}>Keluar: {formatTime(corr.proposed_time_out)}</span>
                            </div>
                          </div>
                        </div>

                        {corr.reason && <span style={{ fontSize: 11, color: '#64748b' }}>Alasan: {corr.reason}</span>}
                        {corr.edited_by && <span style={{ fontSize: 11, color: '#64748b' }}>Penanggung Jawab: <b>{corr.edited_by}</b></span>}
                        {corr.edited_at && <span style={{ fontSize: 10, color: '#94a3b8' }}>Diajukan: {new Date(corr.edited_at).toLocaleString('id-ID')}</span>}
                        {corr.rejection_reason && <span style={{ fontSize: 11, color: '#991b1b' }}>Alasan Ditolak: {corr.rejection_reason}</span>}

                        <div style={{ display: 'flex', gap: 6, borderTop: '1px solid #f1f5f9', paddingTop: 8 }}>
                          {canUpdate && (corr.status?.toUpperCase() === 'PENDING') && (
                            <>
                              <button onClick={() => handleApprove(id)} style={{ background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#166534', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}>
                                <ShieldCheck size={10} />Setujui
                              </button>
                              <button onClick={() => openRejectModal(id)} style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#991b1b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}>
                                <ShieldX size={10} />Tolak
                              </button>
                            </>
                          )}
                          {canDelete && (
                            <button onClick={() => setDeleteConfirmId(id)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#94a3b8', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, marginLeft: 'auto' }}>
                              <Trash2 size={10} />Hapus
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CREATE MODAL */}
      {showModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={() => { setShowModal(false); resetForm(); }}>
          <div style={{ background: 'white', borderRadius: 16, width: 520, maxHeight: '85vh', overflow: 'auto', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Tambah Koreksi Absensi</h3>
              <button onClick={() => { setShowModal(false); resetForm(); }} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, width: 28, height: 28, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#64748b' }}>×</button>
            </div>
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={labelStyle}>Karyawan *</label>
                <select value={formEmployee} onChange={e => setFormEmployee(e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                  <option value="">Pilih Karyawan...</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.emp_number} - {e.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={labelStyle}>Tanggal Absensi *</label>
                <input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} style={inputStyle} />
              </div>
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase' }}>Jam Asli (opsional)</span>
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={labelStyle}>Jam Masuk</label>
                    <input type="time" value={formOrigTimeIn} onChange={e => setFormOrigTimeIn(e.target.value)} style={inputStyle} />
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={labelStyle}>Jam Keluar</label>
                    <input type="time" value={formOrigTimeOut} onChange={e => setFormOrigTimeOut(e.target.value)} style={inputStyle} />
                  </div>
                </div>
              </div>
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>Jam Usulan *</span>
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={labelStyle}>Jam Masuk</label>
                    <input type="time" value={formProposedTimeIn} onChange={e => setFormProposedTimeIn(e.target.value)} style={inputStyle} />
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={labelStyle}>Jam Keluar</label>
                    <input type="time" value={formProposedTimeOut} onChange={e => setFormProposedTimeOut(e.target.value)} style={inputStyle} />
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={labelStyle}>Alasan Koreksi</label>
                <textarea value={formReason} onChange={e => setFormReason(e.target.value)} rows={3} placeholder="Alasan koreksi absensi..." style={{ ...inputStyle, resize: 'none' as const }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ ...labelStyle, color: '#dc2626' }}>Penanggung Jawab (Yang Mengedit) *</label>
                <input type="text" value={formEditedBy} onChange={e => setFormEditedBy(e.target.value)} placeholder="Nama penanggung jawab perubahan..."
                  style={{ ...inputStyle, borderColor: !formEditedBy.trim() ? '#fca5a5' : '#cbd5e1' }} />
                {!formEditedBy.trim() && <span style={{ fontSize: 9, color: '#dc2626' }}>Field ini wajib diisi</span>}
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={() => { setShowModal(false); resetForm(); }} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: '#475569', cursor: 'pointer' }}>Batal</button>
              <button onClick={handleCreate} disabled={saving || !formEditedBy.trim()} style={{ background: !formEditedBy.trim() ? '#cbd5e1' : '#2563eb', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: 'white', cursor: saving || !formEditedBy.trim() ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: 5 }}>
                {saving ? <><Loader2 size={12} className="animate-spin" />Menyimpan...</> : 'Simpan'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* REJECT MODAL */}
      {showRejectModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={() => { setShowRejectModal(false); setRejectTargetId(''); setRejectReason(''); }}>
          <div style={{ background: 'white', borderRadius: 16, width: 400, maxHeight: '85vh', overflow: 'auto', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#991b1b' }}>Tolak Koreksi</h3>
              <button onClick={() => { setShowRejectModal(false); setRejectTargetId(''); setRejectReason(''); }} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, width: 28, height: 28, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#64748b' }}>×</button>
            </div>
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={labelStyle}>Alasan Penolakan *</label>
                <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={4} placeholder="Masukkan alasan penolakan..." style={{ ...inputStyle, resize: 'none' as const }} />
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={() => { setShowRejectModal(false); setRejectTargetId(''); setRejectReason(''); }} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: '#475569', cursor: 'pointer' }}>Batal</button>
              <button onClick={handleReject} disabled={rejecting} style={{ background: '#dc2626', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: 'white', cursor: rejecting ? 'not-allowed' : 'pointer', opacity: rejecting ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: 5 }}>
                {rejecting ? <><Loader2 size={12} className="animate-spin" />Menolak...</> : 'Tolak Koreksi'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* DELETE CONFIRM MODAL */}
      {deleteConfirmId && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={() => setDeleteConfirmId(null)}>
          <div style={{ background: 'white', borderRadius: 16, width: 380, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '20px', textAlign: 'center' }}>
              <AlertCircle size={40} style={{ color: '#ef4444', marginBottom: 12 }} />
              <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Hapus Koreksi?</h3>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Data koreksi absensi ini akan dihapus permanen.</p>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'center', gap: 8 }}>
              <button onClick={() => setDeleteConfirmId(null)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: '#475569', cursor: 'pointer' }}>Batal</button>
              <button onClick={() => handleDelete(deleteConfirmId)} disabled={deleting} style={{ background: '#dc2626', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: 'white', cursor: deleting ? 'not-allowed' : 'pointer', opacity: deleting ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: 5 }}>
                {deleting ? <><Loader2 size={12} className="animate-spin" />Menghapus...</> : 'Hapus'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
