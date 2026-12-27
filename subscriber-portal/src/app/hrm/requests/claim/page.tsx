'use client';

import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { RefreshCw, Search, Plus, Check, X, Calendar, FileText, Loader2, Receipt, AlertTriangle, ChevronRight, Upload, DollarSign, Image as ImageIcon } from 'lucide-react';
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

interface ClaimItem {
  id?: string;
  description: string;
  amount: number;
}

interface ClaimRequest {
  id: string;
  employee_name: string;
  employee_id?: string;
  employee_foto?: string;
  employee_nik?: string;
  claim_date: string;
  amount: number;
  description: string;
  attachment_url?: string;
  status: string;
  created_at?: string;
  items?: ClaimItem[];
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

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}

export default function ClaimRequestPage() {
  const { canCreate, canApprove, canDelete } = usePerm('/hrm/requests/claim');
  const { refreshBadges } = useBadge();
  const [loading, setLoading] = useState(true);
  const [claims, setClaims] = useState<ClaimRequest[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [selectedClaim, setSelectedClaim] = useState<ClaimRequest | null>(null);

  const [formEmployee, setFormEmployee] = useState('');
  const [formClaimDate, setFormClaimDate] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formAttachment, setFormAttachment] = useState<File | null>(null);
  const [formAttachmentPreview, setFormAttachmentPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formItems, setFormItems] = useState<{ description: string; amount: string }[]>([{ description: '', amount: '' }]);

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

  const fetchClaims = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest('/hrm/claims');
      setClaims(Array.isArray(data) ? data : data.items || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data klaim');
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

  useEffect(() => { fetchClaims(); }, []);
  useEffect(() => { fetchEmployees(); }, []);

  const addItem = () => setFormItems([...formItems, { description: '', amount: '' }]);
  const removeItem = (idx: number) => {
    if (formItems.length <= 1) return;
    setFormItems(formItems.filter((_, i) => i !== idx));
  };
  const updateItem = (idx: number, field: 'description' | 'amount', value: string) => {
    const updated = [...formItems];
    updated[idx][field] = value;
    setFormItems(updated);
  };
  const calcTotal = () => formItems.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);

  const resetForm = () => {
    setFormEmployee(''); setFormClaimDate(''); setFormDescription('');
    setFormItems([{ description: '', amount: '' }]);
    setFormAttachment(null); setFormAttachmentPreview(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormAttachment(file);
      const reader = new FileReader();
      reader.onloadend = () => setFormAttachmentPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleCreate = async () => {
    if (!formEmployee || !formClaimDate) {
      showAlert('Form Tidak Lengkap', 'Pilih karyawan dan tanggal klaim.', true);
      return;
    }
    const validItems = formItems.filter(i => i.description && parseFloat(i.amount) > 0);
    if (validItems.length === 0) {
      showAlert('Item Kosong', 'Tambahkan minimal 1 item klaim dengan deskripsi dan jumlah yang valid.', true);
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/hrm/claims', {
        method: 'POST',
        body: JSON.stringify({
          employee_id: formEmployee,
          claim_date: formClaimDate,
          amount: calcTotal(),
          description: formDescription,
          attachment_url: formAttachmentPreview || undefined,
          items: validItems.map(i => ({ description: i.description, amount: parseFloat(i.amount) })),
        }),
      });
      setShowCreateModal(false);
      resetForm();
      await fetchClaims();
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
      await apiRequest(`/hrm/claims/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      if (selectedClaim && selectedClaim.id === id) {
        setSelectedClaim(c => c ? { ...c, status: newStatus } : null);
      }
      await fetchClaims();
      refreshBadges();
    } catch (err: any) {
      showAlert('Gagal Mengubah Status', err.message || String(err), true);
    }
  };

  const filteredClaims = claims.filter(c => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return c.employee_name?.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q) || c.employee_nik?.toLowerCase().includes(q);
  }).filter(c => {
    if (!statusFilter) return true;
    return c.status?.toUpperCase() === statusFilter;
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
                  {isApproving ? 'Setujui Pengajuan Klaim?' : 'Tolak Pengajuan Klaim?'}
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
          <h1 className={styles.headerTitle}>Klaim & Reimbursement</h1>
          <p className={styles.headerSubtitle}>Kelola pengajuan klaim biaya, medis, dan reimbursement karyawan</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={() => { fetchClaims(); refreshBadges(); }} className={styles.refreshBtn}>
            <RefreshCw size={12} />Refresh
          </button>
          {canCreate && (
            <button onClick={() => setShowCreateModal(true)} className={styles.createBtn}>
              <Plus size={13} />Buat Klaim Baru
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
                placeholder="Nama / NIK / Deskripsi..."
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
              <option value="PAID">Dibayar</option>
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
            <LoadingOverlay loading={loading} text="Memuat data klaim..." />
            {error ? (
              <div className={styles.emptyCard}>
                <Receipt size={40} style={{ color: '#ef4444' }} />
                <h3>Terjadi Kesalahan</h3>
                <p>{error}</p>
              </div>
            ) : filteredClaims.length === 0 ? (
              <div className={styles.emptyCard}>
                <Receipt size={40} />
                <h3>Belum Ada Klaim</h3>
                <p>Belum ada pengajuan klaim yang sesuai filter.</p>
              </div>
            ) : (
              <div className={styles.cardList}>
                {filteredClaims.map(claim => {
                  const sc = STATUS_CONFIG[claim.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                  const empName = claim.employee_name || '-';
                  const empPhoto = getValidImage(claim.employee_foto);
                  const proofImg = getValidImage(claim.attachment_url);

                  return (
                    <div
                      key={claim.id}
                      className={styles.permCard}
                      onClick={() => setSelectedClaim(claim)}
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
                                {claim.employee_nik && (
                                  <span className={styles.empNik}>NIK: {claim.employee_nik}</span>
                                )}
                                <span
                                  className={styles.typeBadge}
                                  data-keep-color
                                  style={{ background: '#eff6ff', color: '#1e40af', fontWeight: 800 }}
                                >
                                  {formatCurrency(claim.amount)}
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
                                    title="Struk/Kwitansi Terlampir"
                                  >
                                    <ImageIcon size={10} /> Kwitansi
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
                            <strong>Tanggal:</strong> {formatDate(claim.claim_date)}
                          </span>
                          {claim.description && (
                            <span className={styles.metaItem}>
                              <strong>Deskripsi:</strong> {claim.description}
                            </span>
                          )}
                          {claim.items && claim.items.length > 0 && (
                            <span className={styles.metaItem}>
                              <strong>({claim.items.length} Rincian Item)</strong>
                            </span>
                          )}
                        </div>

                        <div className={styles.actionsRow} onClick={e => e.stopPropagation()}>
                          {canApprove && claim.status?.toUpperCase() === 'PENDING' && (
                            <>
                              <button
                                onClick={() => handleStatusChange(claim.id, 'APPROVED')}
                                className={styles.approveBtn}
                              >
                                <Check size={11} />Setujui
                              </button>
                              <button
                                onClick={() => handleStatusChange(claim.id, 'REJECTED')}
                                className={styles.rejectBtn}
                              >
                                <X size={11} />Tolak
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setSelectedClaim(claim)}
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
      {selectedClaim && (
        <div className="erp-drawer-overlay" onClick={() => setSelectedClaim(null)}>
          <div className={`erp-drawer ${styles.drawer40}`} onClick={e => e.stopPropagation()}>
            
            {/* Hero Header */}
            <div className={styles.drawerHero}>
              <div className={styles.drawerHeroAvatar}>
                {getValidImage(selectedClaim.employee_foto) ? (
                  <img
                    src={getValidImage(selectedClaim.employee_foto)!}
                    alt={selectedClaim.employee_name}
                    className={styles.drawerHeroImg}
                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  />
                ) : (
                  <div
                    className={styles.drawerHeroInitial}
                    style={{ background: getAvatarColor(selectedClaim.employee_name) }}
                  >
                    {getInitials(selectedClaim.employee_name)}
                  </div>
                )}
              </div>
              <div className={styles.drawerHeroInfo}>
                <span className={styles.drawerHeroName}>{selectedClaim.employee_name}</span>
                <div className={styles.drawerHeroMeta}>
                  {selectedClaim.employee_nik && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>
                      NIK: {selectedClaim.employee_nik}
                    </span>
                  )}
                  {(() => {
                    const sc = STATUS_CONFIG[selectedClaim.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                    return (
                      <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 800, background: sc.bg, color: sc.color, border: `1px solid ${sc.border}`, textTransform: 'uppercase' }}>
                        {sc.label}
                      </span>
                    );
                  })()}
                </div>
              </div>
              <button
                onClick={() => setSelectedClaim(null)}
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
                  <span className={styles.drawerMetricLabel}>Total Nominal Klaim</span>
                  <span className={styles.drawerMetricValue} style={{ color: 'var(--brand)' }}>{formatCurrency(selectedClaim.amount)}</span>
                </div>
                <div className={styles.drawerMetricCard}>
                  <span className={styles.drawerMetricLabel}>Tanggal Pengajuan</span>
                  <span className={styles.drawerMetricValue}>
                    {formatDate(selectedClaim.created_at || selectedClaim.claim_date)}
                  </span>
                </div>
              </div>

              {/* Detail Info Card */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <Receipt size={13} style={{ color: 'var(--brand)' }} />
                  Informasi Pengajuan Klaim
                </div>
                <div className={styles.drawerRowItem}>
                  <span className={styles.drawerRowLabel}>Tanggal Pengeluaran/Kwitansi</span>
                  <span className={styles.drawerRowValue}>{formatDate(selectedClaim.claim_date)}</span>
                </div>
              </div>

              {/* Description */}
              {selectedClaim.description && (
                <div className={styles.drawerCardBox}>
                  <div className={styles.drawerSectionTitle}>
                    <FileText size={13} style={{ color: 'var(--brand)' }} />
                    Keterangan & Catatan
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.6, background: 'var(--surface-hover)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                    {selectedClaim.description}
                  </p>
                </div>
              )}

              {/* Items Breakdown */}
              {selectedClaim.items && selectedClaim.items.length > 0 && (
                <div className={styles.drawerCardBox}>
                  <div className={styles.drawerSectionTitle}>
                    <DollarSign size={13} style={{ color: 'var(--brand)' }} />
                    Rincian Item Biaya
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {selectedClaim.items.map((it, idx) => (
                      <div key={idx} className={styles.drawerRowItem}>
                        <span style={{ fontSize: 12, color: 'var(--text-main)' }}>{it.description}</span>
                        <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-main)' }}>{formatCurrency(it.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Proof / Attachment Image Box */}
              {getValidImage(selectedClaim.attachment_url) && (
                <div className={styles.drawerCardBox}>
                  <div className={styles.drawerSectionTitle}>
                    <ImageIcon size={13} style={{ color: 'var(--brand)' }} />
                    Bukti Kwitansi / Struk (Base64)
                  </div>
                  <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', justifyContent: 'center', padding: 8 }}>
                    <img
                      src={getValidImage(selectedClaim.attachment_url)!}
                      alt="Bukti Klaim"
                      style={{ width: '100%', maxHeight: 260, objectFit: 'contain', borderRadius: 6 }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer Action Buttons */}
            {canApprove && selectedClaim.status?.toUpperCase() === 'PENDING' && (
              <div className="erp-drawer-footer" style={{ padding: '14px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
                <button
                  onClick={() => handleStatusChange(selectedClaim.id, 'REJECTED')}
                  style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, color: '#991b1b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <X size={13} /> Tolak Klaim
                </button>
                <button
                  onClick={() => handleStatusChange(selectedClaim.id, 'APPROVED')}
                  style={{ background: '#16a34a', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 700, color: '#ffffff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <Check size={13} /> Setujui Klaim
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── CREATE MODAL ── */}
      {showCreateModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className={styles.modalBackdrop} onClick={() => setShowCreateModal(false)}>
          <div className={styles.modalContent} style={{ width: 520, maxHeight: '85vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Buat Pengajuan Klaim Baru</h3>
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
                <label className={styles.formLabel}>Tanggal Klaim *</label>
                <input
                  type="date"
                  value={formClaimDate}
                  onChange={e => setFormClaimDate(e.target.value)}
                  className={styles.formInput}
                />
              </div>

              {/* Dynamic Items */}
              <div className={styles.formGroup}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label className={styles.formLabel}>Rincian Biaya</label>
                  <button type="button" onClick={addItem} style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer' }}>+ Tambah Baris</button>
                </div>
                {formItems.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                    <input
                      type="text"
                      placeholder="Deskripsi pengeluaran..."
                      value={item.description}
                      onChange={e => updateItem(idx, 'description', e.target.value)}
                      className={styles.formInput}
                      style={{ flex: 2 }}
                    />
                    <input
                      type="number"
                      placeholder="Nominal (Rp)"
                      value={item.amount}
                      onChange={e => updateItem(idx, 'amount', e.target.value)}
                      className={styles.formInput}
                      style={{ flex: 1 }}
                    />
                    {formItems.length > 1 && (
                      <button type="button" onClick={() => removeItem(idx)} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}>&times;</button>
                    )}
                  </div>
                ))}
                <div style={{ textAlign: 'right', fontSize: 12, fontWeight: 700, color: 'var(--brand)', marginTop: 4 }}>
                  Total: {formatCurrency(calcTotal())}
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Keterangan</label>
                <textarea
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  rows={2}
                  placeholder="Keterangan keperluan reimbursement..."
                  className={styles.formTextarea}
                  style={{ resize: 'none' }}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Unggah Bukti Struk / Kwitansi</label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  style={{ fontSize: 12 }}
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
