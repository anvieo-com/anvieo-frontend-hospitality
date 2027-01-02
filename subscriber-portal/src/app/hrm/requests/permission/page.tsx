'use client';

import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { RefreshCw, Search, Plus, Check, X, Clock, FileText, Loader2, AlertTriangle, ChevronRight, Calendar, User, Image as ImageIcon, Trash2, Building2, Inbox, History } from 'lucide-react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import LoadingOverlay from "@/components/LoadingOverlay";
import { usePerm } from '@/components/PermissionGate';
import { useBadge } from '@/components/BadgeProvider';
import styles from './permission.module.css';

interface Employee {
  id: string;
  name: string;
  emp_number: string;
}

interface PermissionRequest {
  id: string;
  employee_name: string;
  employee_id?: string;
  employee_foto?: string;
  employee_nik?: string;
  employee_branch?: string;
  permission_type: string;
  date?: string;
  start_date?: string;
  end_date?: string;
  start_time?: string;
  end_time?: string;
  reason: string;
  attachment_url?: string;
  status: string;
  created_at?: string;
  decided_at?: string | null;
  decided_by_name?: string | null;
  rejection_reason?: string | null;
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  PENDING:  { color: '#ca8a04', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  Pending:  { color: '#ca8a04', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  APPROVED: { color: '#16a34a', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  Approved: { color: '#16a34a', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  REJECTED: { color: '#dc2626', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
  Rejected: { color: '#dc2626', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
};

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
  // Already a full data URL
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  // Standard HTTP / HTTPS / Blob URL
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  // Local static asset path (/static/..., /images/..., /uploads/...)
  if (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('/9j/') &&
    trimmed.length < 500 &&
    (trimmed.endsWith('.jpg') || trimmed.endsWith('.jpeg') || trimmed.endsWith('.png') || trimmed.endsWith('.webp') || trimmed.endsWith('.gif') || trimmed.includes('/static/') || trimmed.includes('/images/'))
  ) {
    return trimmed;
  }
  // Specific base64 formats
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
  // Default fallback for raw base64 string
  return `data:image/jpeg;base64,${trimmed}`;
}

/** Alasan penolakan, wajib diisi karena karyawan membacanya di aplikasi. */
function RejectionReason({ value, error, onChange }: { value: string; error: string; onChange: (value: string) => void }) {
  return (
    <div style={{ padding: '14px 20px 0' }}>
      <label htmlFor="rejection-reason" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 6 }}>
        Alasan penolakan
      </label>
      <textarea
        id="rejection-reason"
        className="erp-textarea"
        autoFocus
        rows={3}
        maxLength={1000}
        placeholder="Contoh: Mohon kabari sebelum jam masuk."
        value={value}
        aria-invalid={!!error}
        aria-describedby="rejection-reason-hint"
        onChange={event => onChange(event.target.value)}
      />
      <p id="rejection-reason-hint" aria-live="polite" style={{ margin: '4px 0 0', fontSize: 12, color: error ? 'var(--danger, #dc2626)' : 'var(--text-sub)' }}>
        {error || 'Karyawan bisa membaca alasan ini di aplikasi.'}
      </p>
    </div>
  );
}

export default function PermissionRequestPage() {
  const { canCreate, canApprove } = usePerm('/hrm/requests/permission');
  const { refreshBadges } = useBadge();
  const [loading, setLoading] = useState(true);
  const [permissions, setPermissions] = useState<PermissionRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [permissionTypes, setPermissionTypes] = useState<any[]>([]);
  const [typesError, setTypesError] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Selected item for Right Slide-over Drawer
  const [selectedPerm, setSelectedPerm] = useState<PermissionRequest | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Tab: daftar permintaan (pending) atau data log (sudah diputuskan)
  const [activeTab, setActiveTab] = useState<'request' | 'log'>('request');
  // Multi-select untuk aksi massal (setujui/tolak)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkConfirm, setBulkConfirm] = useState<{ open: boolean; status: string }>({ open: false, status: '' });
  const [bulkProcessing, setBulkProcessing] = useState(false);
  // Bersihkan gambar data log
  const [clearConfirm, setClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);

  // Form state
  const [formEmployee, setFormEmployee] = useState('');
  const [formType, setFormType] = useState('Datang Terlambat');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formStartTime, setFormStartTime] = useState('');
  const [formEndTime, setFormEndTime] = useState('');
  const [formReason, setFormReason] = useState('');
  const [formAttachment, setFormAttachment] = useState<string>('');

  // Confirm modal state
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean; id: string; newStatus: string;
  }>({ open: false, id: '', newStatus: '' });

  // Alasan penolakan, dipakai bersama oleh aksi satuan dan massal
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionError, setRejectionError] = useState('');
  const changeRejectionReason = (value: string) => {
    setRejectionReason(value);
    setRejectionError('');
  };
  /** False bila menolak tanpa alasan; pesannya tampil di bawah isian. */
  const reasonReady = (status: string) => {
    if (status !== 'REJECTED' || rejectionReason.trim()) return true;
    setRejectionError('Tulis alasannya dulu.');
    return false;
  };
  const decision = (status: string) => ({
    status,
    ...(status === 'REJECTED' ? { rejection_reason: rejectionReason.trim() } : {}),
  });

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
      const data = await apiRequest('/hrm/permissions');
      setPermissions(Array.isArray(data) ? data : data.items || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data izin');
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

  const fetchPermissionTypes = async () => {
    try {
      const data = await apiRequest('/hrm/master/tipe-ijin');
      // Pilihannya persis master Tipe Izin yang aktif, sama dengan aplikasi karyawan.
      const items = Array.isArray(data) ? data.filter((t: any) => t.is_active !== false) : [];
      setPermissionTypes(items);
      setFormType(current => items.some((t: any) => t.name === current) ? current : items[0]?.name ?? '');
      setTypesError('');
    } catch (err) {
      setPermissionTypes([]);
      setFormType('');
      setTypesError(apiErrorMessage(err, 'Tipe izin gagal dimuat.'));
    }
  };

  useEffect(() => {
    fetchData();
    fetchEmployees();
    fetchPermissionTypes();
  }, []);

  // Pilihan ter-reset saat berpindah tab
  useEffect(() => {
    setSelectedIds(new Set());
  }, [activeTab]);

  const resetForm = () => {
    setFormEmployee('');
    setFormType(permissionTypes[0]?.name ?? '');
    setFormStartDate('');
    setFormEndDate('');
    setFormStartTime('');
    setFormEndTime('');
    setFormReason('');
    setFormAttachment('');
  };

  const handleCreate = async () => {
    if (!formEmployee || !formType || !formStartDate || !formReason) {
      showAlert('Form Tidak Lengkap', 'Lengkapi field wajib: Karyawan, Tipe Izin, Tanggal, dan Alasan.', true);
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/hrm/permissions', {
        method: 'POST',
        body: JSON.stringify({
          employee_id: formEmployee,
          permission_type: formType,
          date: formStartDate,
          start_date: formStartDate,
          end_date: formEndDate || formStartDate,
          start_time: formStartTime || null,
          end_time: formEndTime || null,
          reason: formReason,
          attachment_url: formAttachment || null,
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
    changeRejectionReason('');
    setConfirmModal({ open: true, id, newStatus });
  };

  const doStatusChange = async () => {
    const { id, newStatus } = confirmModal;
    if (!reasonReady(newStatus)) return;
    setConfirmModal(c => ({ ...c, open: false }));
    try {
      const saved = await apiRequest(`/hrm/permissions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(decision(newStatus)),
      });
      if (selectedPerm && selectedPerm.id === id) {
        setSelectedPerm(p => p ? {
          ...p,
          status: newStatus,
          decided_at: saved?.decided_at,
          decided_by_name: saved?.decided_by_name,
          rejection_reason: saved?.rejection_reason,
        } : null);
      }
      await fetchData();
      refreshBadges();
    } catch (err: any) {
      showAlert('Gagal Mengubah Status', err.message || String(err), true);
    }
  };

  // Dasar: buang jenis non-izin + terapkan pencarian.
  const baseFiltered = permissions.filter(p => {
    const pt = (p.permission_type || '').toLowerCase();
    if (pt.includes('dinas') || pt.includes('lembur') || pt.includes('overtime')) return false;
    return true;
  }).filter(p => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return p.employee_name?.toLowerCase().includes(q) || p.reason?.toLowerCase().includes(q) || p.employee_nik?.toLowerCase().includes(q);
  });

  const isPending = (p: PermissionRequest) => (p.status || '').toUpperCase() === 'PENDING';
  // Tab Permintaan = hanya yang masih pending. Tab Data Log = yang sudah diputuskan.
  const requestItems = baseFiltered.filter(isPending);
  const logItems = baseFiltered.filter(p => !isPending(p)).filter(p => {
    if (!statusFilter) return true;
    return p.status?.toUpperCase() === statusFilter;
  });
  const pendingCount = baseFiltered.filter(isPending).length;
  const logCount = baseFiltered.filter(p => !isPending(p)).length;
  const logHasImages = baseFiltered.some(p => !isPending(p) && !!getValidImage(p.attachment_url));
  const displayedItems = activeTab === 'request' ? requestItems : logItems;

  // --- Multi-select (tab Permintaan) ---
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };
  const allSelected = requestItems.length > 0 && requestItems.every(p => selectedIds.has(p.id));
  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? new Set() : new Set(requestItems.map(p => p.id)));
  };
  const clearSelection = () => setSelectedIds(new Set());

  const openBulk = (status: string) => {
    changeRejectionReason('');
    setBulkConfirm({ open: true, status });
  };

  const doBulkStatus = async () => {
    const { status } = bulkConfirm;
    if (!reasonReady(status)) return;
    const ids = Array.from(selectedIds);
    setBulkConfirm({ open: false, status: '' });
    if (ids.length === 0) return;
    setBulkProcessing(true);
    try {
      await apiRequest('/hrm/permissions/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids, ...decision(status) }),
      });
      clearSelection();
      await fetchData();
      refreshBadges();
      const label = status === 'APPROVED' ? 'disetujui' : 'ditolak';
      showAlert('Berhasil', `${ids.length} permintaan telah ${label}.`);
    } catch (err: any) {
      showAlert('Gagal Memproses', err.message || String(err), true);
    } finally {
      setBulkProcessing(false);
    }
  };

  const doClearImages = async () => {
    setClearConfirm(false);
    setClearing(true);
    try {
      const res = await apiRequest('/hrm/permissions/clear-images', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      await fetchData();
      const n = (res && typeof res.cleared === 'number') ? res.cleared : 0;
      showAlert('Gambar Dibersihkan', `${n} lampiran gambar pada data log telah dihapus untuk mengurangi beban storage.`);
    } catch (err: any) {
      showAlert('Gagal Membersihkan', err.message || String(err), true);
    } finally {
      setClearing(false);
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
                  {isApproving ? 'Setujui Permintaan Izin?' : 'Tolak Permintaan Izin?'}
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                  Apakah Anda yakin ingin mengubah status menjadi &quot;{confirmStatusLabel}&quot;?
                </p>
              </div>
            </div>
            {confirmModal.newStatus === 'REJECTED' && (
              <RejectionReason value={rejectionReason} error={rejectionError} onChange={changeRejectionReason} />
            )}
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

      {/* ── Bulk Confirm Modal ── */}
      {bulkConfirm.open && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className={styles.modalBackdrop} onClick={() => setBulkConfirm(c => ({ ...c, open: false }))}>
          <div className={styles.modalContent} style={{ width: 380 }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '18px 20px 0', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#fff7ed', border: '1px solid #fde68a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <AlertTriangle size={18} style={{ color: '#d97706' }} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                  {bulkConfirm.status === 'APPROVED' ? 'Setujui' : 'Tolak'} {selectedIds.size} permintaan?
                </h3>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                  Status {selectedIds.size} permintaan izin yang dipilih akan diubah sekaligus dan dipindahkan ke Data Log.
                </p>
              </div>
            </div>
            {bulkConfirm.status === 'REJECTED' && (
              <RejectionReason value={rejectionReason} error={rejectionError} onChange={changeRejectionReason} />
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '18px 20px' }}>
              <button className={styles.cancelBtn} onClick={() => setBulkConfirm(c => ({ ...c, open: false }))}>Batal</button>
              <button
                className={bulkConfirm.status === 'APPROVED' ? styles.bulkApproveBtn : styles.bulkRejectBtn}
                onClick={doBulkStatus}
                disabled={bulkProcessing}
              >
                {bulkProcessing ? 'Memproses…' : (bulkConfirm.status === 'APPROVED' ? 'Setujui Semua' : 'Tolak Semua')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Clear Images Confirm Modal ── */}
      {clearConfirm && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className={styles.modalBackdrop} onClick={() => setClearConfirm(false)}>
          <div className={styles.modalContent} style={{ width: 400 }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '18px 20px 0', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#fef2f2', border: '1px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Trash2 size={18} style={{ color: '#dc2626' }} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>Bersihkan gambar data log?</h3>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                  Semua lampiran gambar pada permintaan yang sudah diputuskan (disetujui/ditolak) akan dihapus permanen untuk mengurangi beban storage. Data permintaannya tetap tersimpan.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '18px 20px' }}>
              <button className={styles.cancelBtn} onClick={() => setClearConfirm(false)}>Batal</button>
              <button className={styles.clearImagesBtn} onClick={doClearImages} disabled={clearing}>
                {clearing ? 'Membersihkan…' : 'Hapus Gambar'}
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
          <h1 className={styles.headerTitle}>Permintaan Izin</h1>
          <p className={styles.headerSubtitle}>Kelola izin keterlambatan, pulang awal, dan izin keluar karyawan</p>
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
          {activeTab === 'log' && (
            <div className={styles.formGroup}>
              <span className={styles.filterLabel}>Status</span>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="">Semua Status</option>
                <option value="APPROVED">Disetujui</option>
                <option value="REJECTED">Ditolak</option>
              </select>
            </div>
          )}
          <button
            onClick={() => { setSearchQuery(''); setStatusFilter(''); }}
            className={styles.resetBtn}
          >
            <RefreshCw size={11} />Reset Filter
          </button>
        </div>

        {/* ── LIST CONTENT ── */}
        <div className={styles.contentArea}>
          {/* ── Tab: Permintaan vs Data Log ── */}
          <div className={styles.tabBar}>
            <button
              className={activeTab === 'request' ? `${styles.tabBtn} ${styles.tabBtnActive}` : styles.tabBtn}
              onClick={() => setActiveTab('request')}
            >
              <Inbox size={14} />
              Permintaan
              <span className={styles.tabCount}>{pendingCount}</span>
            </button>
            <button
              className={activeTab === 'log' ? `${styles.tabBtn} ${styles.tabBtnActive}` : styles.tabBtn}
              onClick={() => setActiveTab('log')}
            >
              <History size={14} />
              Data Log
              <span className={styles.tabCount}>{logCount}</span>
            </button>
          </div>

          {/* ── Toolbar aksi ── */}
          {activeTab === 'request' && canApprove && requestItems.length > 0 && (
            <div className={styles.bulkToolbar}>
              <label className={styles.selectAllLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={allSelected}
                  onChange={toggleSelectAll}
                />
                {selectedIds.size > 0 ? `${selectedIds.size} dipilih` : 'Pilih semua'}
              </label>
              {selectedIds.size > 0 && (
                <div className={styles.bulkActions}>
                  <button
                    className={styles.bulkApproveBtn}
                    onClick={() => openBulk('APPROVED')}
                  >
                    <Check size={14} />Setujui ({selectedIds.size})
                  </button>
                  <button
                    className={styles.bulkRejectBtn}
                    onClick={() => openBulk('REJECTED')}
                  >
                    <X size={14} />Tolak ({selectedIds.size})
                  </button>
                  <button className={styles.bulkClearBtn} onClick={clearSelection}>Batal</button>
                </div>
              )}
            </div>
          )}
          {activeTab === 'log' && (
            <div className={styles.bulkToolbar}>
              <span className={styles.logHint}>Riwayat permintaan yang sudah diputuskan.</span>
              {canApprove && logHasImages && (
                <button
                  className={styles.clearImagesBtn}
                  onClick={() => setClearConfirm(true)}
                  disabled={clearing}
                >
                  <Trash2 size={14} />Bersihkan Gambar
                </button>
              )}
            </div>
          )}

          <div className={styles.scrollArea}>
            <LoadingOverlay loading={loading} text="Memuat data izin..." />
            {error ? (
              <div className={styles.emptyCard}>
                <Clock size={40} style={{ color: '#ef4444' }} />
                <h3>Terjadi Kesalahan</h3>
                <p>{error}</p>
              </div>
            ) : displayedItems.length === 0 ? (
              <div className={styles.emptyCard}>
                {activeTab === 'request' ? <Inbox size={40} /> : <History size={40} />}
                <h3>{activeTab === 'request' ? 'Tidak Ada Permintaan' : 'Belum Ada Data Log'}</h3>
                <p>
                  {activeTab === 'request'
                    ? 'Tidak ada permintaan izin yang menunggu persetujuan.'
                    : 'Permintaan yang sudah disetujui atau ditolak akan muncul di sini.'}
                </p>
              </div>
            ) : (
              <div className={styles.cardList}>
                {displayedItems.map(perm => {
                  const sc = STATUS_CONFIG[perm.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                  const empName = perm.employee_name || '-';
                  const empPhoto = getValidImage(perm.employee_foto);
                  const proofImg = getValidImage(perm.attachment_url);

                  const selectable = activeTab === 'request' && canApprove;
                  const isSelected = selectedIds.has(perm.id);

                  return (
                    <div
                      key={perm.id}
                      className={isSelected ? `${styles.permCard} ${styles.permCardSelected}` : styles.permCard}
                      onClick={() => setSelectedPerm(perm)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className={styles.statusStripe} style={{ background: sc.color }} />
                      <div className={styles.cardInner}>
                        <div className={styles.cardHeader}>
                          <div className={styles.empHeaderGroup}>
                            {selectable && (
                              <input
                                type="checkbox"
                                className={styles.checkbox}
                                checked={isSelected}
                                onClick={(e) => e.stopPropagation()}
                                onChange={() => toggleSelect(perm.id)}
                              />
                            )}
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
                                {perm.employee_nik && (
                                  <span className={styles.empNik}>NIK: {perm.employee_nik}</span>
                                )}
                                {perm.employee_branch && (
                                  <span
                                    className={styles.empNik}
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                    title={`Cabang: ${perm.employee_branch}`}
                                  >
                                    <Building2 size={10} /> {perm.employee_branch}
                                  </span>
                                )}
                                <span
                                  className={styles.typeBadge}
                                  style={{ background: '#eff6ff', color: '#2563eb' }}
                                >
                                  {perm.permission_type}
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
                            <strong>Tanggal:</strong> {formatDate(perm.date || perm.start_date)}
                            {perm.end_date && perm.end_date !== (perm.date || perm.start_date) && ` \u2192 ${formatDate(perm.end_date)}`}
                          </span>
                          {(perm.start_time || perm.end_time) && (
                            <span className={styles.metaItem}>
                              <Clock size={12} style={{ color: 'var(--text-sub)' }} />
                              <strong>Jam:</strong> {perm.start_time || '-'} &rarr; {perm.end_time || '-'}
                            </span>
                          )}
                          {perm.reason && (
                            <span className={styles.metaItem}>
                              <strong>Alasan:</strong> {perm.reason}
                            </span>
                          )}
                        </div>

                        <div className={styles.actionsRow} onClick={e => e.stopPropagation()}>
                          {canApprove && perm.status?.toUpperCase() === 'PENDING' && (
                            <>
                              <button
                                onClick={() => handleStatusChange(perm.id, 'APPROVED')}
                                className={styles.approveBtn}
                              >
                                <Check size={11} />Setujui
                              </button>
                              <button
                                onClick={() => handleStatusChange(perm.id, 'REJECTED')}
                                className={styles.rejectBtn}
                              >
                                <X size={11} />Tolak
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setSelectedPerm(perm)}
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
      {selectedPerm && (
        <div className="erp-drawer-overlay" onClick={() => setSelectedPerm(null)}>
          <div className={`erp-drawer ${styles.drawer40}`} onClick={e => e.stopPropagation()}>
            
            {/* Hero Header */}
            <div className={styles.drawerHero}>
              <div className={styles.drawerHeroAvatar}>
                {getValidImage(selectedPerm.employee_foto) ? (
                  <img
                    src={getValidImage(selectedPerm.employee_foto)!}
                    alt={selectedPerm.employee_name}
                    className={styles.drawerHeroImg}
                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  />
                ) : (
                  <div
                    className={styles.drawerHeroInitial}
                    style={{ background: getAvatarColor(selectedPerm.employee_name) }}
                  >
                    {getInitials(selectedPerm.employee_name)}
                  </div>
                )}
              </div>
              <div className={styles.drawerHeroInfo}>
                <span className={styles.drawerHeroName}>{selectedPerm.employee_name}</span>
                <div className={styles.drawerHeroMeta}>
                  {selectedPerm.employee_nik && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>
                      NIK: {selectedPerm.employee_nik}
                    </span>
                  )}
                  {(() => {
                    const sc = STATUS_CONFIG[selectedPerm.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                    return (
                      <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 800, background: sc.bg, color: sc.color, border: `1px solid ${sc.border}`, textTransform: 'uppercase' }}>
                        {sc.label}
                      </span>
                    );
                  })()}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 4, fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>
                  <Building2 size={12} />
                  Cabang: {selectedPerm.employee_branch || 'HEAD OFFICE'}
                </div>
              </div>
              <button
                onClick={() => setSelectedPerm(null)}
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
                  <span className={styles.drawerMetricLabel}>Jenis Izin</span>
                  <span className={styles.drawerMetricValue} style={{ color: 'var(--brand)' }}>{selectedPerm.permission_type}</span>
                </div>
                <div className={styles.drawerMetricCard}>
                  <span className={styles.drawerMetricLabel}>Tanggal Pengajuan</span>
                  <span className={styles.drawerMetricValue}>
                    {formatDate(selectedPerm.created_at || selectedPerm.date || selectedPerm.start_date)}
                  </span>
                </div>
              </div>

              {/* Detail Info Card */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <FileText size={13} style={{ color: 'var(--brand)' }} />
                  Informasi Detail Izin
                </div>
                <div className={styles.drawerRowItem}>
                  <span className={styles.drawerRowLabel}>Periode Tanggal</span>
                  <span className={styles.drawerRowValue}>
                    {formatDate(selectedPerm.date || selectedPerm.start_date)}
                    {selectedPerm.end_date && selectedPerm.end_date !== (selectedPerm.date || selectedPerm.start_date) ? ` \u2192 ${formatDate(selectedPerm.end_date)}` : ''}
                  </span>
                </div>
                {(selectedPerm.start_time || selectedPerm.end_time) && (
                  <div className={styles.drawerRowItem}>
                    <span className={styles.drawerRowLabel}>Jam Izin</span>
                    <span className={styles.drawerRowValue}>{selectedPerm.start_time || '-'} &rarr; {selectedPerm.end_time || '-'}</span>
                  </div>
                )}
              </div>

              {/* Reason Box */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <Clock size={13} style={{ color: 'var(--brand)' }} />
                  Alasan & Keterangan
                </div>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.6, background: 'var(--surface-hover)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                  {selectedPerm.reason || 'Tidak ada alasan tertulis.'}
                </p>
              </div>

              {/* Keputusan; ijin lama tidak punya catatannya */}
              {!isPending(selectedPerm) && (selectedPerm.decided_by_name || selectedPerm.decided_at || selectedPerm.rejection_reason) && (
                <div className={styles.drawerCardBox}>
                  <div className={styles.drawerSectionTitle}>
                    <History size={13} style={{ color: 'var(--brand)' }} />
                    Keputusan
                  </div>
                  {selectedPerm.decided_by_name && (
                    <div className={styles.drawerRowItem}>
                      <span className={styles.drawerRowLabel}>Diputuskan oleh</span>
                      <span className={styles.drawerRowValue}>{selectedPerm.decided_by_name}</span>
                    </div>
                  )}
                  {selectedPerm.decided_at && (
                    <div className={styles.drawerRowItem}>
                      <span className={styles.drawerRowLabel}>Waktu</span>
                      <span className={styles.drawerRowValue}>
                        {new Date(selectedPerm.decided_at).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  )}
                  {selectedPerm.rejection_reason && (
                    <div className={styles.drawerRowItem}>
                      <span className={styles.drawerRowLabel}>Alasan penolakan</span>
                      <span className={styles.drawerRowValue}>{selectedPerm.rejection_reason}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Proof / Attachment Image Box */}
              {getValidImage(selectedPerm.attachment_url) && (
                <div className={styles.drawerCardBox}>
                  <div className={styles.drawerSectionTitle}>
                    <ImageIcon size={13} style={{ color: 'var(--brand)' }} />
                    Bukti Foto / Surat Izin
                  </div>
                  <div
                    onClick={() => setPreviewImage(getValidImage(selectedPerm.attachment_url))}
                    style={{
                      borderRadius: 8,
                      overflow: 'hidden',
                      border: '1px solid var(--border)',
                      background: 'var(--bg)',
                      display: 'flex',
                      justifyContent: 'center',
                      padding: 8,
                      cursor: 'pointer',
                      position: 'relative',
                    }}
                    title="Klik untuk memperbesar gambar"
                  >
                    <img
                      src={getValidImage(selectedPerm.attachment_url)!}
                      alt="Bukti Izin"
                      style={{ width: '100%', maxHeight: 280, objectFit: 'contain', borderRadius: 6 }}
                    />
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--text-faint)', textAlign: 'center', display: 'block' }}>
                    🔍 Klik gambar untuk melihat ukuran penuh
                  </span>
                </div>
              )}
            </div>

            {/* Footer Action Buttons */}
            {canApprove && selectedPerm.status?.toUpperCase() === 'PENDING' && (
              <div className="erp-drawer-footer" style={{ padding: '14px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
                <button
                  onClick={() => handleStatusChange(selectedPerm.id, 'REJECTED')}
                  style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, color: '#991b1b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <X size={13} /> Tolak Permintaan
                </button>
                <button
                  onClick={() => handleStatusChange(selectedPerm.id, 'APPROVED')}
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
          <div className={styles.modalContent} style={{ width: 460, maxHeight: '85vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Buat Permintaan Izin</h3>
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
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Tipe Izin *</label>
                <select
                  value={formType}
                  onChange={e => setFormType(e.target.value)}
                  className={styles.formSelect}
                >
                  {permissionTypes.map((t: any) => (
                    <option key={t.id ?? t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
                {permissionTypes.length === 0 && (
                  <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-sub)', display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span>{typesError || 'Belum ada tipe izin yang aktif. Tambahkan di menu Tipe Izin.'}</span>
                    {typesError && (
                      <button type="button" className="erp-btn" onClick={fetchPermissionTypes}>Coba lagi</button>
                    )}
                  </div>
                )}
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
                  <label className={styles.formLabel}>Jam Mulai (Opsional)</label>
                  <input
                    type="time"
                    value={formStartTime}
                    onChange={e => setFormStartTime(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Jam Selesai (Opsional)</label>
                  <input
                    type="time"
                    value={formEndTime}
                    onChange={e => setFormEndTime(e.target.value)}
                    className={styles.formInput}
                  />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Alasan / Keterangan *</label>
                <textarea
                  value={formReason}
                  onChange={e => setFormReason(e.target.value)}
                  rows={3}
                  placeholder="Deskripsi keperluan izin..."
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
      {/* ── IMAGE ZOOM LIGHTBOX ── */}
      {previewImage && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999999,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
          onClick={() => setPreviewImage(null)}
        >
          <div style={{ position: 'relative', maxWidth: '92vw', maxHeight: '90vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={e => e.stopPropagation()}>
            <img
              src={previewImage}
              alt="Bukti Izin (Ukuran Penuh)"
              style={{
                maxWidth: '100%',
                maxHeight: '88vh',
                objectFit: 'contain',
                borderRadius: 10,
                boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
                border: '2px solid rgba(255,255,255,0.15)',
              }}
            />
            <button
              onClick={() => setPreviewImage(null)}
              style={{
                position: 'absolute',
                top: -14,
                right: -14,
                background: '#ffffff',
                color: '#0f172a',
                borderRadius: '50%',
                width: 34,
                height: 34,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(0,0,0,0.4)',
                fontWeight: 'bold',
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
