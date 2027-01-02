'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { RefreshCw, Search, Plus, Check, X, Calendar, FileText, Loader2, MapPin, Plane, Building, AlertTriangle, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import LoadingOverlay from "@/components/LoadingOverlay";
import { usePerm } from '@/components/PermissionGate';
import { useBadge } from '@/components/BadgeProvider';
import styles from '../permission/permission.module.css';

interface Employee {
  id: string;
  name: string;
  emp_number: string;
}

interface DinasRequest {
  id: string;
  employee_name: string;
  employee_id?: string;
  employee_foto?: string;
  employee_nik?: string;
  destination: string;
  start_date: string;
  end_date: string;
  purpose: string;
  transport_type: string;
  accommodation_needed: boolean | null;
  start_time?: string | null;
  end_time?: string | null;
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

const TRANSPORT_TYPES = ['Pesawat', 'Kereta', 'Kendaraan Dinas', 'Bus', 'Other'];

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

export default function DinasRequestPage() {
  const { canCreate, canApprove, canDelete } = usePerm('/hrm/requests/dinas');
  const { refreshBadges } = useBadge();
  const [loading, setLoading] = useState(true);
  const [dinasList, setDinasList] = useState<DinasRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const latestRequest = useRef(0);

  const [selectedDinas, setSelectedDinas] = useState<DinasRequest | null>(null);

  const [formEmployee, setFormEmployee] = useState('');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formDestination, setFormDestination] = useState('');
  const [formPurpose, setFormPurpose] = useState('');
  const [formTransportType, setFormTransportType] = useState('');
  const [formAccommodation, setFormAccommodation] = useState(false);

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

  const fetchDinas = useCallback(async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ skip: String((page - 1) * limit), limit: String(limit) });
      if (statusFilter) params.set('status', statusFilter);
      if (searchQuery) params.set('search', searchQuery);
      const data = await apiRequest<{ items: DinasRequest[]; total: number } | DinasRequest[]>(`/hrm/dinas?${params.toString()}`);
      if (request !== latestRequest.current) return;
      const count = Array.isArray(data) ? data.length : data.total;
      setDinasList(Array.isArray(data) ? data : data.items || []);
      setTotal(count);
      setPage(current => Math.min(current, Math.max(1, Math.ceil(count / limit))));
    } catch (error) {
      if (request === latestRequest.current) setError(apiErrorMessage(error, 'Gagal memuat data dinas'));
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [limit, page, searchQuery, statusFilter]);

  const fetchEmployees = async () => {
    try {
      const data = await apiRequest('/hrm/employees/dropdown');
      setEmployees(Array.isArray(data) ? data : []);
    } catch {}
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => { fetchDinas(); }, [fetchDinas]);
  useEffect(() => { fetchEmployees(); }, []);

  const handleCreate = async () => {
    if (!formEmployee || !formStartDate || !formEndDate || !formDestination) {
      showAlert('Form Tidak Lengkap', 'Lengkapi semua field wajib: Karyawan, Tanggal Mulai, Tanggal Selesai, dan Tujuan.', true);
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/hrm/dinas', {
        method: 'POST',
        body: JSON.stringify({
          employee_id: formEmployee,
          start_date: formStartDate,
          end_date: formEndDate,
          destination: formDestination,
          purpose: formPurpose,
          transport_type: formTransportType,
          accommodation_needed: formAccommodation,
        }),
      });
      setShowCreateModal(false);
      setFormEmployee(''); setFormStartDate(''); setFormEndDate(''); setFormDestination(''); setFormPurpose(''); setFormTransportType(''); setFormAccommodation(false);
      await fetchDinas();
      refreshBadges();
    } catch (err: any) {
      showAlert('Gagal Menyimpan', err.message || String(err), true);
    } finally { setSaving(false); }
  };

  const handleStatusChange = (id: string, newStatus: string) => {
    setConfirmModal({ open: true, id, newStatus });
  };

  const doStatusChange = async () => {
    const { id, newStatus } = confirmModal;
    setConfirmModal(c => ({ ...c, open: false }));
    try {
      await apiRequest(`/hrm/dinas/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      if (selectedDinas && selectedDinas.id === id) {
        setSelectedDinas(d => d ? { ...d, status: newStatus } : null);
      }
      await fetchDinas();
      refreshBadges();
    } catch (err: any) {
      showAlert('Gagal Mengubah Status', err.message || String(err), true);
    }
  };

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
                  {isApproving ? 'Setujui Permintaan Dinas?' : 'Tolak Permintaan Dinas?'}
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
          <h1 className={styles.headerTitle}>Permintaan Dinas Luar</h1>
          <p className={styles.headerSubtitle}>Kelola penugasan perjalanan dan dinas luar kota karyawan</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={() => { fetchDinas(); refreshBadges(); }} className={styles.refreshBtn}>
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
                placeholder="Nama / Tujuan / NIK..."
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                className={styles.searchInput}
              />
            </div>
          </div>
          <div className={styles.formGroup}>
            <span className={styles.filterLabel}>Status</span>
            <select
              value={statusFilter}
              onChange={e => { setPage(1); setStatusFilter(e.target.value); }}
              className={styles.filterSelect}
            >
              <option value="">Semua Status</option>
              <option value="pending">Menunggu</option>
              <option value="approved">Disetujui</option>
              <option value="rejected">Ditolak</option>
            </select>
          </div>
          <button
            onClick={() => { setPage(1); setSearchInput(''); setSearchQuery(''); setStatusFilter(''); }}
            className={styles.resetBtn}
          >
            <RefreshCw size={11} />Reset Filter
          </button>
        </div>

        {/* ── LIST CONTENT ── */}
        <div className={styles.contentArea}>
          <div className={styles.scrollArea}>
            <LoadingOverlay loading={loading} text="Memuat data dinas..." />
            {error ? (
              <div className={styles.emptyCard}>
                <Plane size={40} style={{ color: '#ef4444' }} />
                <h3>Terjadi Kesalahan</h3>
                <p>{error}</p>
              </div>
            ) : dinasList.length === 0 ? (
              <div className={styles.emptyCard}>
                <Plane size={40} />
                <h3>Belum Ada Permintaan</h3>
                <p>Belum ada penugasan dinas yang sesuai filter.</p>
              </div>
            ) : (
              <div className={styles.cardList}>
                {dinasList.map(dinas => {
                  const sc = STATUS_CONFIG[dinas.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                  const empName = dinas.employee_name || '-';
                  const empPhoto = getValidImage(dinas.employee_foto);
                  const proofImg = getValidImage(dinas.attachment_url);

                  return (
                    <div
                      key={dinas.id}
                      className={styles.permCard}
                      onClick={() => setSelectedDinas(dinas)}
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
                                {dinas.employee_nik && (
                                  <span className={styles.empNik}>NIK: {dinas.employee_nik}</span>
                                )}
                                <span
                                  className={styles.typeBadge}
                                  style={{ background: '#eff6ff', color: '#2563eb' }}
                                >
                                  <MapPin size={10} style={{ display: 'inline', marginRight: 2 }} />
                                  {dinas.destination}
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
                                    title="Foto / Surat Tugas Terlampir"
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
                            <strong>Tanggal:</strong> {formatDate(dinas.start_date)} &rarr; {formatDate(dinas.end_date)}
                          </span>
                          {dinas.transport_type && (
                            <span className={styles.metaItem}>
                              <Plane size={12} style={{ color: 'var(--text-sub)' }} />
                              <strong>Transportasi:</strong> {dinas.transport_type}
                            </span>
                          )}
                          {dinas.purpose && (
                            <span className={styles.metaItem}>
                              <strong>Tujuan:</strong> {dinas.purpose}
                            </span>
                          )}
                        </div>

                        <div className={styles.actionsRow} onClick={e => e.stopPropagation()}>
                          {canApprove && dinas.status?.toUpperCase() === 'PENDING' && (
                            <>
                              <button
                                onClick={() => handleStatusChange(dinas.id, 'APPROVED')}
                                className={styles.approveBtn}
                              >
                                <Check size={11} />Setujui
                              </button>
                              <button
                                onClick={() => handleStatusChange(dinas.id, 'REJECTED')}
                                className={styles.rejectBtn}
                              >
                                <X size={11} />Tolak
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setSelectedDinas(dinas)}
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
          {!error && totalPages > 1 && (
            <nav aria-label="Paginasi permintaan dinas" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: 12 }}>
              <button type="button" className="erp-btn" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
              <span aria-live="polite">Halaman {page} / {totalPages}</span>
              <button type="button" className="erp-btn" disabled={loading || page >= totalPages} onClick={() => setPage(page + 1)}>Berikutnya</button>
            </nav>
          )}
        </div>
      </div>

      {/* ── RIGHT SLIDER DRAWER (DETAIL 40% WIDTH) ── */}
      {selectedDinas && (
        <div className="erp-drawer-overlay" onClick={() => setSelectedDinas(null)}>
          <div className={`erp-drawer ${styles.drawer40}`} onClick={e => e.stopPropagation()}>
            
            {/* Hero Header */}
            <div className={styles.drawerHero}>
              <div className={styles.drawerHeroAvatar}>
                {getValidImage(selectedDinas.employee_foto) ? (
                  <img
                    src={getValidImage(selectedDinas.employee_foto)!}
                    alt={selectedDinas.employee_name}
                    className={styles.drawerHeroImg}
                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  />
                ) : (
                  <div
                    className={styles.drawerHeroInitial}
                    style={{ background: getAvatarColor(selectedDinas.employee_name) }}
                  >
                    {getInitials(selectedDinas.employee_name)}
                  </div>
                )}
              </div>
              <div className={styles.drawerHeroInfo}>
                <span className={styles.drawerHeroName}>{selectedDinas.employee_name}</span>
                <div className={styles.drawerHeroMeta}>
                  {selectedDinas.employee_nik && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>
                      NIK: {selectedDinas.employee_nik}
                    </span>
                  )}
                  {(() => {
                    const sc = STATUS_CONFIG[selectedDinas.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                    return (
                      <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 800, background: sc.bg, color: sc.color, border: `1px solid ${sc.border}`, textTransform: 'uppercase' }}>
                        {sc.label}
                      </span>
                    );
                  })()}
                </div>
              </div>
              <button
                onClick={() => setSelectedDinas(null)}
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
                  <span className={styles.drawerMetricLabel}>Kota Tujuan</span>
                  <span className={styles.drawerMetricValue} style={{ color: 'var(--brand)' }}>{selectedDinas.destination}</span>
                </div>
                <div className={styles.drawerMetricCard}>
                  <span className={styles.drawerMetricLabel}>Tanggal Pengajuan</span>
                  <span className={styles.drawerMetricValue}>
                    {formatDate(selectedDinas.created_at || selectedDinas.start_date)}
                  </span>
                </div>
              </div>

              {/* Detail Info Card */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <MapPin size={13} style={{ color: 'var(--brand)' }} />
                  Informasi Jadwal & Akomodasi
                </div>
                <div className={styles.drawerRowItem}>
                  <span className={styles.drawerRowLabel}>Periode Dinas</span>
                  <span className={styles.drawerRowValue}>{formatDate(selectedDinas.start_date)} &rarr; {formatDate(selectedDinas.end_date)}</span>
                </div>
                {(selectedDinas.start_time || selectedDinas.end_time) && (
                  <div className={styles.drawerRowItem}>
                    <span className={styles.drawerRowLabel}>Jam Dinas</span>
                    <span className={styles.drawerRowValue}>
                      {selectedDinas.start_time?.slice(0, 5) || '—'} &rarr; {selectedDinas.end_time?.slice(0, 5) || '—'}
                    </span>
                  </div>
                )}
                <div className={styles.drawerRowItem}>
                  <span className={styles.drawerRowLabel}>Moda Transportasi</span>
                  <span className={styles.drawerRowValue}>{selectedDinas.transport_type || '-'}</span>
                </div>
                <div className={styles.drawerRowItem}>
                  <span className={styles.drawerRowLabel}>Akomodasi / Hotel</span>
                  <span className={styles.drawerRowValue} style={{ color: selectedDinas.accommodation_needed ? '#16a34a' : 'var(--text-sub)' }}>
                    {selectedDinas.accommodation_needed == null ? '—' : selectedDinas.accommodation_needed ? 'Perlu Penginapan' : 'Tidak Perlu'}
                  </span>
                </div>
              </div>

              {/* Purpose Box */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <FileText size={13} style={{ color: 'var(--brand)' }} />
                  Agenda & Keperluan Dinas
                </div>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.6, background: 'var(--surface-hover)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  {selectedDinas.purpose || 'Tidak ada keterangan tertulis.'}
                </p>
              </div>

              {/* Proof / Attachment Image Box */}
              {getValidImage(selectedDinas.attachment_url) && (
                <div className={styles.drawerCardBox}>
                  <div className={styles.drawerSectionTitle}>
                    <ImageIcon size={13} style={{ color: 'var(--brand)' }} />
                    Bukti Surat Tugas / Lampiran
                  </div>
                  <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', justifyContent: 'center', padding: 8 }}>
                    <img
                      src={getValidImage(selectedDinas.attachment_url)!}
                      alt="Bukti Dinas"
                      style={{ width: '100%', maxHeight: 260, objectFit: 'contain', borderRadius: 6 }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer Action Buttons */}
            {canApprove && selectedDinas.status?.toUpperCase() === 'PENDING' && (
              <div className="erp-drawer-footer" style={{ padding: '14px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
                <button
                  onClick={() => handleStatusChange(selectedDinas.id, 'REJECTED')}
                  style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, color: '#991b1b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <X size={13} /> Tolak Permintaan
                </button>
                <button
                  onClick={() => handleStatusChange(selectedDinas.id, 'APPROVED')}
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
          <div className={styles.modalContent} style={{ width: 480, maxHeight: '85vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Buat Permintaan Dinas</h3>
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
                <label className={styles.formLabel}>Kota / Lokasi Tujuan *</label>
                <input
                  type="text"
                  placeholder="Contoh: Bandung, Surabaya"
                  value={formDestination}
                  onChange={e => setFormDestination(e.target.value)}
                  className={styles.formInput}
                />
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
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Transportasi</label>
                  <select
                    value={formTransportType}
                    onChange={e => setFormTransportType(e.target.value)}
                    className={styles.formSelect}
                  >
                    <option value="">Pilih Transport...</option>
                    {TRANSPORT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className={styles.formGroup} style={{ justifyContent: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginTop: 16, fontSize: 12, color: 'var(--text-main)' }}>
                    <input
                      type="checkbox"
                      checked={formAccommodation}
                      onChange={e => setFormAccommodation(e.target.checked)}
                    />
                    Butuh Akomodasi/Hotel
                  </label>
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Agenda / Keperluan</label>
                <textarea
                  value={formPurpose}
                  onChange={e => setFormPurpose(e.target.value)}
                  rows={3}
                  placeholder="Deskripsi kegiatan dinas..."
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
