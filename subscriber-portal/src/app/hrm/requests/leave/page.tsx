'use client';

import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { RefreshCw, Search, Plus, Check, X, Calendar, FileText, Clock, Loader2, CalendarDays, AlertTriangle, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import LoadingOverlay from "@/components/LoadingOverlay";
import { usePerm } from '@/components/PermissionGate';
import { useBadge } from '@/components/BadgeProvider';
import styles from '../permission/permission.module.css';

interface Employee {
  id: string;
  name: string;
  emp_number: string;
}

interface LeaveRequest {
  req_id: string;
  id?: string;
  employee_name: string;
  employee_id?: string;
  employee_foto?: string;
  employee_nik?: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  attachment_url?: string;
  status: string;
  created_at?: string;
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  PENDING:  { color: '#ca8a04', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  Pending:  { color: '#ca8a04', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  APPROVED: { color: '#16a34a', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  Approved: { color: '#16a34a', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  REJECTED: { color: '#dc2626', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
  Rejected: { color: '#dc2626', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
  Paid:     { color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', label: 'Dibayar' },
};

const LEAVE_TYPE_COLORS: Record<string, { color: string; bg: string }> = {
  Annual:      { color: '#16a34a', bg: '#dcfce7' },
  Tahunan:     { color: '#16a34a', bg: '#dcfce7' },
  Sick:        { color: '#ea580c', bg: '#fff7ed' },
  Sakit:       { color: '#ea580c', bg: '#fff7ed' },
  Special:     { color: '#9333ea', bg: '#faf5ff' },
  Khusus:      { color: '#9333ea', bg: '#faf5ff' },
  Maternity:   { color: '#db2777', bg: '#fdf2f8' },
  Melahirkan:  { color: '#db2777', bg: '#fdf2f8' },
  Paternity:   { color: '#0284c7', bg: '#f0f9ff' },
  Bereavement: { color: '#475569', bg: '#f1f5f9' },
  Duka:        { color: '#475569', bg: '#f1f5f9' },
};

const DEFAULT_LEAVE_TYPES = ['Cuti Tahunan', 'Cuti Sakit', 'Cuti Melahirkan', 'Cuti Menikah', 'Cuti Khusus / Duka Cita', 'Cuti Tanpa Gaji (Unpaid)'];

const AVATAR_COLORS = [
  '#2563eb','#dc2626','#16a34a','#9333ea','#ea580c',
  '#0891b2','#4f46e5','#db2777','#65a30d','#0d9488',
];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name: string) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getValidImage(img?: string | null): string | null {
  if (!img || typeof img !== 'string') return null;
  const trimmed = img.trim();
  if (
    !trimmed ||
    trimmed === '0' ||
    trimmed === 'null' ||
    trimmed === 'undefined' ||
    trimmed === 'false' ||
    trimmed === 'none'
  ) {
    return null;
  }
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  if (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('/9j/') &&
    trimmed.length < 500 &&
    (trimmed.endsWith('.jpg') || trimmed.endsWith('.jpeg') || trimmed.endsWith('.png') || trimmed.endsWith('.webp') || trimmed.endsWith('.gif') || trimmed.includes('/static/') || trimmed.includes('/images/'))
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('iVBORw0KGgo')) {
    return `data:image/png;base64,${trimmed}`;
  }
  if (trimmed.startsWith('/9j/')) {
    return `data:image/jpeg;base64,${trimmed}`;
  }
  if (trimmed.startsWith('R0lGOD')) {
    return `data:image/gif;base64,${trimmed}`;
  }
  if (trimmed.startsWith('UklGR')) {
    return `data:image/webp;base64,${trimmed}`;
  }
  return `data:image/jpeg;base64,${trimmed}`;
}

export default function LeaveRequestPage() {
  const { canCreate, canApprove } = usePerm('/hrm/requests/leave');
  const { refreshBadges } = useBadge();
  const [loading, setLoading] = useState(true);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [selectedLeave, setSelectedLeave] = useState<LeaveRequest | null>(null);

  const [formEmployee, setFormEmployee] = useState('');
  const [formLeaveType, setFormLeaveType] = useState('');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formReason, setFormReason] = useState('');

  // Confirm modal state
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean; id: string; newStatus: string;
  }>({ open: false, id: '', newStatus: '' });

  // Alert modal state
  const [alertModal, setAlertModal] = useState<{
    open: boolean; title: string; message: string; isError: boolean;
  }>({ open: false, title: '', message: '', isError: false });

  const showAlert = (title: string, message: string, isError = false) => {
    setAlertModal({ open: true, title, message, isError });
  };

  const fetchLeaves = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest('/hrm/leaves');
      setLeaves(Array.isArray(data) ? data : data.items || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data cuti');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const data = await apiRequest('/hrm/employees/dropdown');
      setEmployees(Array.isArray(data) ? data : []);
    } catch {}
  };

  const fetchLeaveTypes = async () => {
    try {
      const data = await apiRequest('/hrm/master/tipe-cuti');
      const items = Array.isArray(data) ? data.filter((t: any) => t.is_active !== false) : [];
      if (items.length > 0) {
        setLeaveTypes(items);
        if (!formLeaveType) setFormLeaveType(items[0].name);
      } else {
        const defaults = DEFAULT_LEAVE_TYPES.map((name, i) => ({ id: i + 1, name }));
        setLeaveTypes(defaults);
        if (!formLeaveType) setFormLeaveType(defaults[0].name);
      }
    } catch {
      const defaults = DEFAULT_LEAVE_TYPES.map((name, i) => ({ id: i + 1, name }));
      setLeaveTypes(defaults);
      if (!formLeaveType) setFormLeaveType(defaults[0].name);
    }
  };

  useEffect(() => {
    fetchLeaves();
    fetchEmployees();
    fetchLeaveTypes();
  }, []);

  const handleCreate = async () => {
    if (!formEmployee || !formLeaveType || !formStartDate || !formEndDate) {
      showAlert('Form Tidak Lengkap', 'Lengkapi semua field wajib: Karyawan, Tipe Cuti, Tanggal Mulai, dan Tanggal Selesai.', true);
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/hrm/leaves', {
        method: 'POST',
        body: JSON.stringify({
          employee_id: formEmployee,
          leave_type: formLeaveType,
          start_date: formStartDate,
          end_date: formEndDate,
          reason: formReason,
        }),
      });
      setShowCreateModal(false);
      setFormEmployee('');
      setFormLeaveType('');
      setFormStartDate('');
      setFormEndDate('');
      setFormReason('');
      await fetchLeaves();
      refreshBadges();
    } catch (err: any) {
      showAlert('Gagal Menyimpan', err.message || String(err), true);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (id: string, newStatus: string) => {
    setConfirmModal({ open: true, id, newStatus });
  };

  const doStatusChange = async () => {
    const { id, newStatus } = confirmModal;
    setConfirmModal(c => ({ ...c, open: false }));
    try {
      await apiRequest(`/hrm/leaves/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      if (selectedLeave && (selectedLeave.req_id === id || selectedLeave.id === id)) {
        setSelectedLeave(l => l ? { ...l, status: newStatus } : null);
      }
      await fetchLeaves();
      refreshBadges();
    } catch (err: any) {
      showAlert('Gagal Mengubah Status', err.message || String(err), true);
    }
  };

  const filteredLeaves = leaves.filter(l => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return l.employee_name?.toLowerCase().includes(q) || l.reason?.toLowerCase().includes(q) || l.employee_nik?.toLowerCase().includes(q);
  }).filter(l => {
    if (!statusFilter) return true;
    return l.status?.toUpperCase() === statusFilter;
  });

  const formatDate = (d?: string) => d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

  const confirmStatusLabel = STATUS_CONFIG[confirmModal.newStatus]?.label || confirmModal.newStatus;
  const isApproving = confirmModal.newStatus === 'APPROVED';

  return (
    <div className={styles.pageContainer}>

      {/* ── Confirm Modal ── */}
      {confirmModal.open && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className={styles.modalBackdrop} onClick={() => setConfirmModal(c => ({ ...c, open: false }))}>
          <div className={styles.modalContent} style={{ width: 380 }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '18px 20px 0', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#fff7ed', border: '1px solid #fde68a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <AlertTriangle size={18} style={{ color: '#d97706' }} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: 'var(--text-main)' }}>
                  {isApproving ? 'Setujui Permintaan Cuti?' : 'Tolak Permintaan Cuti?'}
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                  Apakah Anda yakin ingin mengubah status menjadi &quot;{confirmStatusLabel}&quot;?
                </p>
              </div>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={() => setConfirmModal(c => ({ ...c, open: false }))} className={styles.cancelBtn}>
                Batal
              </button>
              <button onClick={doStatusChange}
                style={{ background: isApproving ? '#16a34a' : '#dc2626', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: '#ffffff', cursor: 'pointer' }}>
                {isApproving ? 'Ya, Setujui' : 'Ya, Tolak'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Alert Modal ── */}
      {alertModal.open && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className={styles.modalBackdrop} onClick={() => setAlertModal(c => ({ ...c, open: false }))}>
          <div className={styles.modalContent} style={{ width: 360 }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '18px 20px 0', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', background: alertModal.isError ? '#fee2e2' : '#dcfce7', border: `1px solid ${alertModal.isError ? '#fca5a5' : '#bbf7d0'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {alertModal.isError ? <X size={18} style={{ color: '#dc2626' }} /> : <Check size={18} style={{ color: '#16a34a' }} />}
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: 'var(--text-main)' }}>{alertModal.title}</h3>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>{alertModal.message}</p>
              </div>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => setAlertModal(c => ({ ...c, open: false }))}
                style={{ background: alertModal.isError ? '#fee2e2' : '#dcfce7', border: `1px solid ${alertModal.isError ? '#fca5a5' : '#bbf7d0'}`, borderRadius: 8, padding: '7px 20px', fontSize: 12, fontWeight: 700, color: alertModal.isError ? '#991b1b' : '#166534', cursor: 'pointer' }}>
                OK
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── HEADER ── */}
      <div className={styles.headerBar}>
        <div>
          <h1 className={styles.headerTitle}>Permintaan Cuti</h1>
          <p className={styles.headerSubtitle}>Kelola pengajuan cuti tahunan, sakit, melahirkan, dan cuti khusus</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={() => { fetchLeaves(); refreshBadges(); }} className={styles.refreshBtn}>
            <RefreshCw size={12} />Refresh
          </button>
          {canCreate && (
            <button onClick={() => setShowCreateModal(true)} className={styles.createBtn}>
              <Plus size={13} />Buat Permintaan
            </button>
          )}
        </div>
      </div>

      <div className={styles.mainLayout}>

        {/* ── SIDEBAR FILTER ── */}
        <div className={styles.filterSidebar}>
          <div className={styles.filterHeading}>
            <FileText size={12} />Filter
          </div>
          <div className={styles.formGroup}>
            <span className={styles.filterLabel}>Cari</span>
            <div className={styles.searchInputWrapper}>
              <Search size={14} style={{ color: 'var(--text-faint)' }} />
              <input
                type="text"
                placeholder="Nama / NIK / Alasan..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className={styles.searchInput}
              />
            </div>
          </div>
          <div className={styles.formGroup}>
            <span className={styles.filterLabel}>Status</span>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className={styles.filterSelect}
            >
              <option value="">Semua Status</option>
              <option value="PENDING">Menunggu</option>
              <option value="APPROVED">Disetujui</option>
              <option value="REJECTED">Ditolak</option>
            </select>
          </div>
          <button
            onClick={() => { setSearchQuery(''); setStatusFilter(''); }}
            className={styles.resetBtn}
          >
            <RefreshCw size={11} />Reset Filter
          </button>
        </div>

        {/* ── LIST CONTENT ── */}
        <div className={styles.contentArea}>
          <div className={styles.scrollArea}>
            <LoadingOverlay loading={loading} text="Memuat data cuti..." />
            {error ? (
              <div className={styles.emptyCard}>
                <CalendarDays size={40} style={{ color: '#ef4444' }} />
                <h3>Terjadi Kesalahan</h3>
                <p>{error}</p>
              </div>
            ) : filteredLeaves.length === 0 ? (
              <div className={styles.emptyCard}>
                <CalendarDays size={40} />
                <h3>Belum Ada Permintaan</h3>
                <p>Belum ada permintaan cuti yang sesuai filter.</p>
              </div>
            ) : (
              <div className={styles.cardList}>
                {filteredLeaves.map(leave => {
                  const sc = STATUS_CONFIG[leave.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                  const lc = LEAVE_TYPE_COLORS[leave.leave_type] || { color: '#64748b', bg: '#f1f5f9' };
                  const empName = leave.employee_name || '-';
                  const empPhoto = getValidImage(leave.employee_foto);
                  const proofImg = getValidImage(leave.attachment_url);

                  return (
                    <div
                      key={leave.req_id || leave.id}
                      className={styles.permCard}
                      onClick={() => setSelectedLeave(leave)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className={styles.statusStripe} style={{ background: sc.color }} />
                      <div className={styles.cardInner}>
                        <div className={styles.cardHeader}>
                          <div className={styles.empHeaderGroup}>
                            <div className={styles.avatarContainer}>
                              {empPhoto ? (
                                <img
                                  src={empPhoto}
                                  alt={empName}
                                  className={styles.avatarImg}
                                  onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                                />
                              ) : (
                                <div
                                  className={styles.avatarInitial}
                                  style={{ backgroundColor: getAvatarColor(empName) }}
                                >
                                  {getInitials(empName)}
                                </div>
                              )}
                            </div>
                            <div className={styles.empInfo}>
                              <span className={styles.empName}>{empName}</span>
                              <div className={styles.empSub}>
                                {leave.employee_nik && (
                                  <span className={styles.empNik}>NIK: {leave.employee_nik}</span>
                                )}
                                <span
                                  className={styles.typeBadge}
                                  data-keep-color
                                  style={{ background: lc.bg, color: lc.color }}
                                >
                                  {leave.leave_type}
                                </span>
                                {proofImg && (
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 3,
                                      background: 'var(--surface-hover)',
                                      border: '1px solid var(--border)',
                                      borderRadius: 4,
                                      padding: '1px 6px',
                                      fontSize: 10,
                                      color: 'var(--brand)',
                                      fontWeight: 700,
                                    }}
                                    title="Foto / Surat Terlampir"
                                  >
                                    <ImageIcon size={10} /> Lampiran
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              className={styles.statusBadge}
                              data-keep-color
                              style={{ background: sc.bg, color: sc.color, border: `1px solid ${sc.border}` }}
                            >
                              {sc.label}
                            </span>
                            <ChevronRight size={14} style={{ color: 'var(--text-faint)' }} />
                          </div>
                        </div>

                        <div className={styles.metaRow}>
                          <span className={styles.metaItem}>
                            <Calendar size={12} style={{ color: 'var(--text-sub)' }} />
                            <strong>Periode:</strong> {formatDate(leave.start_date)} &rarr; {formatDate(leave.end_date)}
                          </span>
                          <span className={styles.metaItem}>
                            <Clock size={12} style={{ color: 'var(--text-sub)' }} />
                            <strong>Durasi:</strong> {leave.total_days || 1} hari
                          </span>
                          {leave.reason && (
                            <span className={styles.metaItem}>
                              <strong>Alasan:</strong> {leave.reason}
                            </span>
                          )}
                        </div>

                        <div className={styles.actionsRow} onClick={e => e.stopPropagation()}>
                          {canApprove && leave.status?.toUpperCase() === 'PENDING' && (
                            <>
                              <button
                                onClick={() => handleStatusChange(leave.req_id || leave.id || '', 'APPROVED')}
                                className={styles.approveBtn}
                              >
                                <Check size={11} />Setujui
                              </button>
                              <button
                                onClick={() => handleStatusChange(leave.req_id || leave.id || '', 'REJECTED')}
                                className={styles.rejectBtn}
                              >
                                <X size={11} />Tolak
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setSelectedLeave(leave)}
                            style={{ marginLeft: 'auto', background: 'transparent', border: 'none', fontSize: 11, fontWeight: 700, color: 'var(--brand)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 2 }}
                          >
                            Detail Slider &rarr;
                          </button>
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

      {/* ── RIGHT SLIDER DRAWER (DETAIL 40% WIDTH) ── */}
      {selectedLeave && (
        <div className="erp-drawer-overlay" onClick={() => setSelectedLeave(null)}>
          <div className={`erp-drawer ${styles.drawer40}`} onClick={e => e.stopPropagation()}>
            
            {/* Hero Header */}
            <div className={styles.drawerHero}>
              <div className={styles.drawerHeroAvatar}>
                {getValidImage(selectedLeave.employee_foto) ? (
                  <img
                    src={getValidImage(selectedLeave.employee_foto)!}
                    alt={selectedLeave.employee_name}
                    className={styles.drawerHeroImg}
                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  />
                ) : (
                  <div
                    className={styles.drawerHeroInitial}
                    style={{ background: getAvatarColor(selectedLeave.employee_name) }}
                  >
                    {getInitials(selectedLeave.employee_name)}
                  </div>
                )}
              </div>
              <div className={styles.drawerHeroInfo}>
                <span className={styles.drawerHeroName}>{selectedLeave.employee_name}</span>
                <div className={styles.drawerHeroMeta}>
                  {selectedLeave.employee_nik && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>
                      NIK: {selectedLeave.employee_nik}
                    </span>
                  )}
                  {(() => {
                    const sc = STATUS_CONFIG[selectedLeave.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                    return (
                      <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 800, background: sc.bg, color: sc.color, border: `1px solid ${sc.border}`, textTransform: 'uppercase' }}>
                        {sc.label}
                      </span>
                    );
                  })()}
                </div>
              </div>
              <button
                onClick={() => setSelectedLeave(null)}
                className={styles.closeBtn}
                style={{ position: 'absolute', top: 16, right: 16 }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Body */}
            <div className="erp-drawer-body" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              
              {/* Metric 2-Column Cards */}
              <div className={styles.drawerGrid2}>
                <div className={styles.drawerMetricCard}>
                  <span className={styles.drawerMetricLabel}>Jenis Cuti</span>
                  <span className={styles.drawerMetricValue} style={{ color: 'var(--brand)' }}>{selectedLeave.leave_type}</span>
                </div>
                <div className={styles.drawerMetricCard}>
                  <span className={styles.drawerMetricLabel}>Tanggal Pengajuan</span>
                  <span className={styles.drawerMetricValue}>
                    {formatDate(selectedLeave.created_at || selectedLeave.start_date)}
                  </span>
                </div>
              </div>

              {/* Detail Info Card */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <CalendarDays size={13} style={{ color: 'var(--brand)' }} />
                  Informasi Detail Cuti
                </div>
                <div className={styles.drawerRowItem}>
                  <span className={styles.drawerRowLabel}>Periode Tanggal</span>
                  <span className={styles.drawerRowValue}>{formatDate(selectedLeave.start_date)} &rarr; {formatDate(selectedLeave.end_date)}</span>
                </div>
                <div className={styles.drawerRowItem}>
                  <span className={styles.drawerRowLabel}>Total Durasi</span>
                  <span className={styles.drawerRowValue}>{selectedLeave.total_days || 1} Hari Kerja</span>
                </div>
              </div>

              {/* Reason Box */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <FileText size={13} style={{ color: 'var(--brand)' }} />
                  Alasan & Keterangan Cuti
                </div>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.6, background: 'var(--surface-hover)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  {selectedLeave.reason || 'Tidak ada alasan tertulis.'}
                </p>
              </div>

              {/* Proof / Attachment Image Box */}
              {getValidImage(selectedLeave.attachment_url) && (
                <div className={styles.drawerCardBox}>
                  <div className={styles.drawerSectionTitle}>
                    <ImageIcon size={13} style={{ color: 'var(--brand)' }} />
                    Bukti Surat Dokter / Lampiran Cuti
                  </div>
                  <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', justifyContent: 'center', padding: 8 }}>
                    <img
                      src={getValidImage(selectedLeave.attachment_url)!}
                      alt="Bukti Lampiran Cuti"
                      style={{ width: '100%', maxHeight: 260, objectFit: 'contain', borderRadius: 6 }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer Action Buttons */}
            {canApprove && selectedLeave.status?.toUpperCase() === 'PENDING' && (
              <div className="erp-drawer-footer" style={{ padding: '14px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
                <button
                  onClick={() => handleStatusChange(selectedLeave.req_id || selectedLeave.id || '', 'REJECTED')}
                  style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, color: '#991b1b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <X size={13} /> Tolak Permintaan
                </button>
                <button
                  onClick={() => handleStatusChange(selectedLeave.req_id || selectedLeave.id || '', 'APPROVED')}
                  style={{ background: '#16a34a', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 700, color: '#ffffff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <Check size={13} /> Setujui Permintaan
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── CREATE MODAL ── */}
      {showCreateModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className={styles.modalBackdrop} onClick={() => setShowCreateModal(false)}>
          <div className={styles.modalContent} style={{ width: 460, maxHeight: '85vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Buat Permintaan Cuti</h3>
              <button onClick={() => setShowCreateModal(false)} className={styles.closeBtn}>×</button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Karyawan *</label>
                <select
                  value={formEmployee}
                  onChange={e => setFormEmployee(e.target.value)}
                  className={styles.formSelect}
                >
                  <option value="">Pilih Karyawan...</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.emp_number} - {e.name}</option>)}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Tipe Cuti *</label>
                <select
                  value={formLeaveType}
                  onChange={e => setFormLeaveType(e.target.value)}
                  className={styles.formSelect}
                >
                  <option value="">Pilih Tipe Cuti...</option>
                  {leaveTypes.map((t: any) => <option key={t.id ?? t.name} value={t.name}>{t.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Tanggal Mulai *</label>
                  <input
                    type="date"
                    value={formStartDate}
                    onChange={e => setFormStartDate(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Tanggal Selesai *</label>
                  <input
                    type="date"
                    value={formEndDate}
                    onChange={e => setFormEndDate(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Alasan Cuti</label>
                <textarea
                  value={formReason}
                  onChange={e => setFormReason(e.target.value)}
                  rows={3}
                  placeholder="Keterangan keperluan cuti..."
                  className={styles.formTextarea}
                  style={{ resize: 'none' }}
                />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button onClick={() => setShowCreateModal(false)} className={styles.cancelBtn}>
                Batal
              </button>
              <button onClick={handleCreate} disabled={saving} className={styles.submitBtn} style={{ opacity: saving ? 0.7 : 1 }}>
                {saving ? <><Loader2 size={12} className="animate-spin" />Menyimpan...</> : 'Simpan'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
