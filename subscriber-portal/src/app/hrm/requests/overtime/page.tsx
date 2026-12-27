'use client';

import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { RefreshCw, Search, Plus, Check, X, Clock, FileText, Loader2, AlertTriangle, ChevronRight, Calendar, Timer, DollarSign, Image as ImageIcon } from 'lucide-react';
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

interface OvertimeRequest {
  req_id: string;
  id?: string;
  employee_name: string;
  employee_id?: string;
  employee_foto?: string;
  employee_nik?: string;
  date: string;
  start_time: string;
  end_time: string;
  overtime_type: string;
  duration_hours: number;
  rate_multiplier: number;
  amount: number;
  reason: string;
  attachment_url?: string;
  status: string;
  created_at?: string;
}

interface AttendanceRecord {
  date: string;
  employee_id?: string;
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  PENDING:  { color: '#ca8a04', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  Pending:  { color: '#ca8a04', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  APPROVED: { color: '#16a34a', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  Approved: { color: '#16a34a', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  REJECTED: { color: '#dc2626', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
  Rejected: { color: '#dc2626', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
};

const OT_TYPE_COLORS: Record<string, { color: string; bg: string }> = {
  Weekday:       { color: '#2563eb', bg: '#eff6ff' },
  Weekend:       { color: '#ea580c', bg: '#fff7ed' },
  Holiday:       { color: '#16a34a', bg: '#dcfce7' },
  'Night Shift': { color: '#9333ea', bg: '#faf5ff' },
};

const OT_TYPES = ['Weekday', 'Weekend', 'Holiday', 'Night Shift'];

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

function calcDurationDecimal(startTime: string, endTime: string): number {
  if (!startTime || !endTime) return 0;
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const startMin = sh * 60 + sm;
  let endMin = eh * 60 + em;
  if (endMin < startMin) endMin += 24 * 60;
  return Math.round(((endMin - startMin) / 60) * 10) / 10;
}

export default function OvertimeRequestPage() {
  const { canCreate, canApprove } = usePerm('/hrm/requests/overtime');
  const { refreshBadges } = useBadge();
  const [loading, setLoading] = useState(true);
  const [overtimes, setOvertimes] = useState<OvertimeRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendanceDates, setAttendanceDates] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [selectedOt, setSelectedOt] = useState<OvertimeRequest | null>(null);

  const [formEmployee, setFormEmployee] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formStartTime, setFormStartTime] = useState('');
  const [formEndTime, setFormEndTime] = useState('');
  const [formOvertimeType, setFormOvertimeType] = useState('Weekday');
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

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest('/hrm/overtimes');
      setOvertimes(Array.isArray(data) ? data : data.items || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data lembur');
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

  const fetchAttendance = async () => {
    try {
      const data = await apiRequest('/hrm/attendance/history');
      const records: AttendanceRecord[] = Array.isArray(data) ? data : data.items || [];
      const dateSet = new Set<string>();
      records.forEach(r => {
        if (r.date) dateSet.add(r.date.split('T')[0]);
      });
      setAttendanceDates(dateSet);
    } catch {}
  };

  useEffect(() => { fetchData(); fetchEmployees(); fetchAttendance(); }, []);

  const resetForm = () => {
    setFormEmployee('');
    setFormDate('');
    setFormStartTime('');
    setFormEndTime('');
    setFormOvertimeType('Weekday');
    setFormReason('');
  };

  const calculatedHours = useMemo(() => {
    return calcDurationDecimal(formStartTime, formEndTime);
  }, [formStartTime, formEndTime]);

  const handleCreate = async () => {
    if (!formEmployee || !formDate || !formStartTime || !formEndTime) {
      showAlert('Form Tidak Lengkap', 'Lengkapi semua field wajib: Karyawan, Tanggal, Jam Mulai, dan Jam Selesai.', true);
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/hrm/overtimes', {
        method: 'POST',
        body: JSON.stringify({
          employee_id: formEmployee,
          date: formDate,
          start_time: formStartTime.length === 5 ? `${formStartTime}:00` : formStartTime,
          end_time: formEndTime.length === 5 ? `${formEndTime}:00` : formEndTime,
          overtime_type: formOvertimeType,
          reason: formReason,
        }),
      });
      setShowModal(false);
      resetForm();
      await fetchData();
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
      await apiRequest(`/hrm/overtimes/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      if (selectedOt && (selectedOt.req_id === id || selectedOt.id === id)) {
        setSelectedOt(o => o ? { ...o, status: newStatus } : null);
      }
      await fetchData();
      refreshBadges();
    } catch (err: any) {
      showAlert('Gagal Mengubah Status', err.message || String(err), true);
    }
  };

  const filteredOvertimes = overtimes.filter(o => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return o.employee_name?.toLowerCase().includes(q) || o.reason?.toLowerCase().includes(q) || o.employee_nik?.toLowerCase().includes(q);
  }).filter(o => {
    if (!statusFilter) return true;
    return o.status?.toUpperCase() === statusFilter;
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
                  {isApproving ? 'Setujui Permintaan Lembur?' : 'Tolak Permintaan Lembur?'}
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
          <h1 className={styles.headerTitle}>Permintaan Lembur</h1>
          <p className={styles.headerSubtitle}>Kelola pengajuan jam lembur karyawan dan kalkulasi durasi</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={() => { fetchData(); refreshBadges(); }} className={styles.refreshBtn}>
            <RefreshCw size={12} />Refresh
          </button>
          {canCreate && (
            <button onClick={() => setShowModal(true)} className={styles.createBtn}>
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
            <LoadingOverlay loading={loading} text="Memuat data lembur..." />
            {error ? (
              <div className={styles.emptyCard}>
                <Clock size={40} style={{ color: '#ef4444' }} />
                <h3>Terjadi Kesalahan</h3>
                <p>{error}</p>
              </div>
            ) : filteredOvertimes.length === 0 ? (
              <div className={styles.emptyCard}>
                <Clock size={40} />
                <h3>Belum Ada Permintaan</h3>
                <p>Belum ada permintaan lembur yang sesuai filter.</p>
              </div>
            ) : (
              <div className={styles.cardList}>
                {filteredOvertimes.map(ot => {
                  const sc = STATUS_CONFIG[ot.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                  const tc = OT_TYPE_COLORS[ot.overtime_type] || { color: '#64748b', bg: '#f1f5f9' };
                  const empName = ot.employee_name || '-';
                  const empPhoto = getValidImage(ot.employee_foto);
                  const proofImg = getValidImage(ot.attachment_url);

                  return (
                    <div
                      key={ot.req_id || ot.id}
                      className={styles.permCard}
                      onClick={() => setSelectedOt(ot)}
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
                                {ot.employee_nik && (
                                  <span className={styles.empNik}>NIK: {ot.employee_nik}</span>
                                )}
                                {ot.overtime_type && (
                                  <span
                                    className={styles.typeBadge}
                                    data-keep-color
                                    style={{ background: tc.bg, color: tc.color }}
                                  >
                                    {ot.overtime_type}
                                  </span>
                                )}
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
                                    title="Foto / Lampiran Terlampir"
                                  >
                                    <ImageIcon size={10} /> Foto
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
                            <strong>Tanggal:</strong> {formatDate(ot.date)}
                          </span>
                          <span className={styles.metaItem}>
                            <Clock size={12} style={{ color: 'var(--text-sub)' }} />
                            <strong>Jam:</strong> {ot.start_time} &rarr; {ot.end_time}
                          </span>
                          {ot.reason && (
                            <span className={styles.metaItem}>
                              <strong>Alasan:</strong> {ot.reason}
                            </span>
                          )}
                        </div>

                        <div className={styles.actionsRow} onClick={e => e.stopPropagation()}>
                          {canApprove && ot.status?.toUpperCase() === 'PENDING' && (
                            <>
                              <button
                                onClick={() => handleStatusChange(ot.req_id || ot.id || '', 'APPROVED')}
                                className={styles.approveBtn}
                              >
                                <Check size={11} />Setujui
                              </button>
                              <button
                                onClick={() => handleStatusChange(ot.req_id || ot.id || '', 'REJECTED')}
                                className={styles.rejectBtn}
                              >
                                <X size={11} />Tolak
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setSelectedOt(ot)}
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
      {selectedOt && (
        <div className="erp-drawer-overlay" onClick={() => setSelectedOt(null)}>
          <div className={`erp-drawer ${styles.drawer40}`} onClick={e => e.stopPropagation()}>
            
            {/* Hero Header */}
            <div className={styles.drawerHero}>
              <div className={styles.drawerHeroAvatar}>
                {getValidImage(selectedOt.employee_foto) ? (
                  <img
                    src={getValidImage(selectedOt.employee_foto)!}
                    alt={selectedOt.employee_name}
                    className={styles.drawerHeroImg}
                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  />
                ) : (
                  <div
                    className={styles.drawerHeroInitial}
                    style={{ background: getAvatarColor(selectedOt.employee_name) }}
                  >
                    {getInitials(selectedOt.employee_name)}
                  </div>
                )}
              </div>
              <div className={styles.drawerHeroInfo}>
                <span className={styles.drawerHeroName}>{selectedOt.employee_name}</span>
                <div className={styles.drawerHeroMeta}>
                  {selectedOt.employee_nik && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>
                      NIK: {selectedOt.employee_nik}
                    </span>
                  )}
                  {(() => {
                    const sc = STATUS_CONFIG[selectedOt.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                    return (
                      <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 800, background: sc.bg, color: sc.color, border: `1px solid ${sc.border}`, textTransform: 'uppercase' }}>
                        {sc.label}
                      </span>
                    );
                  })()}
                </div>
              </div>
              <button
                onClick={() => setSelectedOt(null)}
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
                  <span className={styles.drawerMetricLabel}>Tipe Lembur</span>
                  <span className={styles.drawerMetricValue} style={{ color: 'var(--brand)' }}>{selectedOt.overtime_type || 'Weekday'}</span>
                </div>
                <div className={styles.drawerMetricCard}>
                  <span className={styles.drawerMetricLabel}>Tanggal Pengajuan</span>
                  <span className={styles.drawerMetricValue}>
                    {formatDate(selectedOt.created_at || selectedOt.date)}
                  </span>
                </div>
              </div>

              {/* Detail Info Card */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <Timer size={13} style={{ color: 'var(--brand)' }} />
                  Informasi Jam & Durasi Lembur
                </div>
                <div className={styles.drawerRowItem}>
                  <span className={styles.drawerRowLabel}>Tanggal Pelaksanaan</span>
                  <span className={styles.drawerRowValue}>{formatDate(selectedOt.date)}</span>
                </div>
                <div className={styles.drawerRowItem}>
                  <span className={styles.drawerRowLabel}>Jam Mulai & Selesai</span>
                  <span className={styles.drawerRowValue}>{selectedOt.start_time} &rarr; {selectedOt.end_time}</span>
                </div>
              </div>

              {/* Reason Box */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <FileText size={13} style={{ color: 'var(--brand)' }} />
                  Tugas / Alasan Lembur
                </div>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.6, background: 'var(--surface-hover)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  {selectedOt.reason || 'Tidak ada alasan tertulis.'}
                </p>
              </div>

              {/* Proof / Attachment Image Box */}
              {getValidImage(selectedOt.attachment_url) && (
                <div className={styles.drawerCardBox}>
                  <div className={styles.drawerSectionTitle}>
                    <ImageIcon size={13} style={{ color: 'var(--brand)' }} />
                    Bukti Foto / Hasil Lembur
                  </div>
                  <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', justifyContent: 'center', padding: 8 }}>
                    <img
                      src={getValidImage(selectedOt.attachment_url)!}
                      alt="Bukti Lembur"
                      style={{ width: '100%', maxHeight: 260, objectFit: 'contain', borderRadius: 6 }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer Action Buttons */}
            {canApprove && selectedOt.status?.toUpperCase() === 'PENDING' && (
              <div className="erp-drawer-footer" style={{ padding: '14px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
                <button
                  onClick={() => handleStatusChange(selectedOt.req_id || selectedOt.id || '', 'REJECTED')}
                  style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, color: '#991b1b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <X size={13} /> Tolak Permintaan
                </button>
                <button
                  onClick={() => handleStatusChange(selectedOt.req_id || selectedOt.id || '', 'APPROVED')}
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
      {showModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className={styles.modalBackdrop} onClick={() => setShowModal(false)}>
          <div className={styles.modalContent} style={{ width: 480, maxHeight: '85vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Buat Permintaan Lembur</h3>
              <button onClick={() => setShowModal(false)} className={styles.closeBtn}>×</button>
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
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Tanggal *</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={e => setFormDate(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Tipe Lembur *</label>
                  <select
                    value={formOvertimeType}
                    onChange={e => setFormOvertimeType(e.target.value)}
                    className={styles.formSelect}
                  >
                    {OT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Jam Mulai *</label>
                  <input
                    type="time"
                    value={formStartTime}
                    onChange={e => setFormStartTime(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Jam Selesai *</label>
                  <input
                    type="time"
                    value={formEndTime}
                    onChange={e => setFormEndTime(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
              </div>
              {calculatedHours > 0 && (
                <div style={{ background: 'var(--surface-hover)', padding: '8px 12px', borderRadius: 6, fontSize: 12, color: 'var(--brand)', fontWeight: 700 }}>
                  Estimasi Durasi: {calculatedHours} jam
                </div>
              )}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Alasan / Pekerjaan</label>
                <textarea
                  value={formReason}
                  onChange={e => setFormReason(e.target.value)}
                  rows={3}
                  placeholder="Deskripsi pekerjaan lembur..."
                  className={styles.formTextarea}
                  style={{ resize: 'none' }}
                />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button onClick={() => setShowModal(false)} className={styles.cancelBtn}>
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
