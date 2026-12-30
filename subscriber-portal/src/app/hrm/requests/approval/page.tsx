'use client';

import React, { useState, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { CheckCircle, XCircle, Clock, FileText, Filter, Search, Loader2, MessageSquare, ChevronRight, X, ShieldCheck, Check, AlertTriangle, Image as ImageIcon } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { useBadge } from '@/components/BadgeProvider';
import styles from '../permission/permission.module.css';
import MobileAttendanceApprovals from './MobileAttendanceApprovals';

interface PendingApproval {
  id: string;
  entity_type: string;
  entity_id: string;
  current_step: number;
  current_approver: string;
  created_at: string;
  requester: string;
  requester_foto?: string;
  requester_nik?: string;
  attachment_url?: string;
  description: string;
  total_steps: number;
  chain_name: string;
  can_decide: boolean;
}

interface ApprovalHistoryItem {
  id: string;
  instance_id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  actor: string;
  requester?: string;
  description?: string;
  notes: string;
  step_order: number;
  created_at: string;
}

interface ApprovalChain {
  id: string;
  name: string;
  description: string;
  module: string;
  is_active: boolean;
  created_at: string;
  steps_count?: number;
}

interface ChainStep {
  id: string;
  chain_id: string;
  step_order: number;
  approver_id: string;
  approver_role: string;
  approver_name?: string;
}

const ENTITY_TYPE_LABELS: Record<string, string> = {
  leave: 'Cuti',
  permission: 'Izin',
  overtime: 'Lembur',
  dinas: 'Dinas Luar',
  claim: 'Klaim / Reimbursement',
  attendance_correction: 'Koreksi Kehadiran',
};

const ENTITY_TYPE_COLORS: Record<string, { color: string; bg: string }> = {
  leave: { color: '#166534', bg: '#dcfce7' },
  permission: { color: '#ea580c', bg: '#fff7ed' },
  overtime: { color: '#9333ea', bg: '#faf5ff' },
  dinas: { color: '#2563eb', bg: '#eff6ff' },
  claim: { color: '#0891b2', bg: '#ecfeff' },
  attendance_correction: { color: '#334155', bg: '#f1f5f9' },
};

const ACTION_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  approve: { color: '#166534', bg: '#dcfce7', label: 'Disetujui' },
  reject: { color: '#dc2626', bg: '#fee2e2', label: 'Ditolak' },
  pending: { color: '#ca8a04', bg: '#fef9c3', label: 'Menunggu' },
};

// Baru pengajuan cuti yang melewati alur berjenjang; jenis lain diputuskan di halamannya masing-masing.
const MODULES = ['leave'];

type TabKey = 'pending' | 'mobile-attendance' | 'history' | 'chains';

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

export default function ApprovalPage() {
  const { canCreate, canApprove, canDelete } = usePerm('/hrm/requests/approval');
  const { refreshBadges, badgeCounts } = useBadge();
  const approvalBadge = badgeCounts["/hrm/requests/approval"];
  const [activeTab, setActiveTab] = useState<TabKey>('pending');
  const [mobileAttendanceCount, setMobileAttendanceCount] = useState(0);
  const [mobileAttendanceRefresh, setMobileAttendanceRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Selected for Right Drawer Detail
  const [selectedPending, setSelectedPending] = useState<PendingApproval | null>(null);
  const [selectedHistory, setSelectedHistory] = useState<ApprovalHistoryItem | null>(null);

  // Pending
  const [pendingList, setPendingList] = useState<PendingApproval[]>([]);
  const [pendingSearch, setPendingSearch] = useState('');
  const [pendingFilter, setPendingFilter] = useState('');
  const [actionNotes, setActionNotes] = useState<Record<string, string>>({});
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // History
  const [historyList, setHistoryList] = useState<ApprovalHistoryItem[]>([]);
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState('');

  // Chains
  const [chainsList, setChainsList] = useState<ApprovalChain[]>([]);
  const [showChainModal, setShowChainModal] = useState(false);
  const [chainForm, setChainForm] = useState({ name: '', description: '', module: '', is_active: true });
  const [chainSaving, setChainSaving] = useState(false);
  const [expandedChain, setExpandedChain] = useState<string | null>(null);
  const [chainSteps, setChainSteps] = useState<Record<string, ChainStep[]>>({});
  const [stepsLoading, setStepsLoading] = useState<string | null>(null);
  const [showStepModal, setShowStepModal] = useState<string | null>(null);
  const [stepForm, setStepForm] = useState({ step_order: 1, approver_id: '', approver_role: '' });
  const [stepSaving, setStepSaving] = useState(false);
  const [approverOptions, setApproverOptions] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/hrm/approval/pending');
      setPendingList(Array.isArray(data) ? data : data.items || []);
    } catch (err: any) {
      setToast({ msg: err.message || 'Gagal memuat data persetujuan', ok: false });
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/hrm/approval/history');
      setHistoryList(Array.isArray(data) ? data : data.items || []);
    } catch (err: any) {
      setToast({ msg: err.message || 'Gagal memuat riwayat persetujuan', ok: false });
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchChains = useCallback(async () => {
    setLoading(true);
    try {
      const [data, options] = await Promise.all([apiRequest('/hrm/approval/chains'), apiRequest('/hrm/approval/approver-options')]);
      setApproverOptions(options);
      setChainsList(Array.isArray(data) ? data : data.items || []);
    } catch (err: any) {
      setToast({ msg: err.message || 'Gagal memuat rantai persetujuan', ok: false });
    } finally {
      setLoading(false);
    }
  }, []);

  const pendingCount = pendingList.length;
  const totalPending = pendingCount + mobileAttendanceCount;
  const fetchMobileAttendanceCount = useCallback(async () => {
    try {
      const data = await apiRequest('/hrm/approvals/pending-count');
      setMobileAttendanceCount(data.mobile_attendance ?? 0);
    } catch {
      setMobileAttendanceCount(0);
    }
  }, []);

  useEffect(() => {
    fetchMobileAttendanceCount();
  }, [fetchMobileAttendanceCount, approvalBadge]);

  useEffect(() => {
    if (activeTab === 'pending') fetchPending();
    else if (activeTab === 'history') fetchHistory();
    else if (activeTab === 'chains') fetchChains();
  }, [activeTab, fetchPending, fetchHistory, fetchChains]);

  const handleAction = async (instanceId: string, action: 'approve' | 'reject') => {
    setActionLoading(instanceId + action);
    try {
      await apiRequest('/hrm/approval/action', {
        method: 'POST',
        body: JSON.stringify({
          instance_id: instanceId,
          action,
          notes: actionNotes[instanceId] || '',
        }),
      });
      setToast({ msg: action === 'approve' ? 'Berhasil disetujui' : 'Berhasil ditolak', ok: true });
      setActionNotes(prev => { const n = { ...prev }; delete n[instanceId]; return n; });
      setSelectedPending(null);
      await fetchPending();
      refreshBadges();
    } catch (err: any) {
      setToast({ msg: err.message || 'Gagal memproses aksi', ok: false });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCreateChain = async () => {
    if (!chainForm.name || !chainForm.module) {
      setToast({ msg: 'Nama dan modul wajib diisi', ok: false });
      return;
    }
    setChainSaving(true);
    try {
      await apiRequest('/hrm/approval/chains', {
        method: 'POST',
        body: JSON.stringify(chainForm),
      });
      setToast({ msg: 'Rantai persetujuan berhasil dibuat', ok: true });
      setShowChainModal(false);
      setChainForm({ name: '', description: '', module: '', is_active: true });
      fetchChains();
    } catch (err: any) {
      setToast({ msg: err.message || 'Gagal membuat rantai persetujuan', ok: false });
    } finally {
      setChainSaving(false);
    }
  };

  const fetchChainSteps = async (chainId: string) => {
    setStepsLoading(chainId);
    try {
      const data = await apiRequest(`/hrm/approval/chains/${chainId}/steps`);
      setChainSteps(prev => ({ ...prev, [chainId]: Array.isArray(data) ? data : data.items || [] }));
    } catch (err: any) {
      setToast({ msg: err.message || 'Gagal memuat langkah', ok: false });
    } finally {
      setStepsLoading(null);
    }
  };

  const handleToggleChain = (chainId: string) => {
    if (expandedChain === chainId) {
      setExpandedChain(null);
    } else {
      setExpandedChain(chainId);
      if (!chainSteps[chainId]) fetchChainSteps(chainId);
    }
  };

  const handleRemoveStep = async (chainId: string, step: ChainStep) => {
    if (!window.confirm(`Hapus langkah ${step.step_order} dari alur ini?`)) return;
    try {
      await apiRequest(`/hrm/approval/chains/${chainId}/steps/${step.id}`, { method: 'DELETE' });
      setToast({ msg: 'Langkah dihapus', ok: true });
      fetchChainSteps(chainId);
    } catch (err: any) {
      setToast({ msg: err.message || 'Gagal menghapus langkah', ok: false });
    }
  };

  const approverLabel = (role?: string) =>
    approverOptions.find(o => o.value === (role || '').toLowerCase().trim().replace(/\s+/g, '-'))?.label;

  const handleAddStep = async (chainId: string) => {
    if (!stepForm.approver_role) {
      setToast({ msg: 'Pilih approver untuk langkah ini', ok: false });
      return;
    }
    setStepSaving(true);
    try {
      await apiRequest(`/hrm/approval/chains/${chainId}/steps`, {
        method: 'POST',
        body: JSON.stringify({ ...stepForm, approver_id: stepForm.approver_id.trim() || null, approver_role: stepForm.approver_role.trim() || null }),
      });
      setToast({ msg: 'Langkah berhasil ditambahkan', ok: true });
      setShowStepModal(null);
      setStepForm({ step_order: 1, approver_id: '', approver_role: '' });
      fetchChainSteps(chainId);
    } catch (err: any) {
      setToast({ msg: err.message || 'Gagal menambahkan langkah', ok: false });
    } finally {
      setStepSaving(false);
    }
  };

  const formatDate = (d?: string) =>
    d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

  const filteredPending = pendingList.filter(item => {
    const matchesSearch = !pendingSearch || item.requester?.toLowerCase().includes(pendingSearch.toLowerCase()) || item.description?.toLowerCase().includes(pendingSearch.toLowerCase());
    const matchesFilter = !pendingFilter || item.entity_type === pendingFilter;
    return matchesSearch && matchesFilter;
  });

  const filteredHistory = historyList.filter(item => {
    const matchesSearch = !historySearch || item.actor?.toLowerCase().includes(historySearch.toLowerCase()) || item.requester?.toLowerCase().includes(historySearch.toLowerCase()) || item.notes?.toLowerCase().includes(historySearch.toLowerCase());
    const matchesFilter = !historyFilter || item.entity_type === historyFilter;
    return matchesSearch && matchesFilter;
  });

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'pending', label: 'Menunggu Persetujuan', icon: <Clock size={14} /> },
    { key: 'mobile-attendance', label: 'Keterlambatan & Lupa Absen', icon: <Clock size={14} /> },
    { key: 'history', label: 'Riwayat', icon: <FileText size={14} /> },
    { key: 'chains', label: 'Rantai Persetujuan', icon: <Filter size={14} /> },
  ];

  return (
    <div className={styles.pageContainer}>
      {toast && (
        <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, display: 'flex', alignItems: 'center', gap: 8, padding: '12px 18px', borderRadius: 10, background: toast.ok ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.ok ? '#bbf7d0' : '#fecaca'}`, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 12, fontWeight: 700, color: toast.ok ? '#166534' : '#991b1b' }}>
          {toast.ok ? <CheckCircle size={14} /> : <XCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* ── HEADER ── */}
      <div className={styles.headerBar}>
        <div>
          <h1 className={styles.headerTitle}>Pusat Persetujuan</h1>
          <p className={styles.headerSubtitle}>Kelola antrean persetujuan dan alur approval pengajuan</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={() => {
            if (activeTab === 'mobile-attendance') setMobileAttendanceRefresh(value => value + 1);
            else if (activeTab === 'pending') fetchPending();
            else if (activeTab === 'history') fetchHistory();
            else fetchChains();
            fetchMobileAttendanceCount();
            refreshBadges();
          }} className={styles.refreshBtn}>
            <Clock size={12} />Refresh
          </button>
          <div className={`chip ${totalPending > 0 ? 'chip-warning' : 'chip-success'}`}>
            {totalPending} Menunggu
          </div>
        </div>
      </div>

      {/* ── TABS ── */}
      <div style={{ display: 'flex', gap: 0, background: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '0 28px', flexShrink: 0 }}>
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 18px',
              fontSize: 12,
              fontWeight: activeTab === tab.key ? 800 : 600,
              color: activeTab === tab.key ? 'var(--brand)' : 'var(--text-sub)',
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab.key ? '2px solid var(--brand)' : '2px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {tab.icon} {tab.label}
            {tab.key === 'pending' && pendingCount > 0 && (
              <span style={{ background: '#ef4444', color: '#ffffff', fontSize: 9, fontWeight: 800, borderRadius: 10, padding: '1px 6px', lineHeight: '14px' }}>
                {pendingCount}
              </span>
            )}
            {tab.key === 'mobile-attendance' && mobileAttendanceCount > 0 && (
              <span className="chip chip-danger">{mobileAttendanceCount}</span>
            )}
          </button>
        ))}
      </div>

      {activeTab === 'mobile-attendance' ? (
        <MobileAttendanceApprovals
          canApprove={canApprove}
          refreshKey={mobileAttendanceRefresh}
          onReview={() => { fetchMobileAttendanceCount(); refreshBadges(); }}
        />
      ) : <div className={styles.mainLayout}>

        {/* ── SIDEBAR FILTER ── */}
        <div className={styles.filterSidebar}>
          <div className={styles.filterHeading}>
            <Filter size={12} />Filter
          </div>
          <div className={styles.formGroup}>
            <span className={styles.filterLabel}>Cari</span>
            <div className={styles.searchInputWrapper}>
              <Search size={14} style={{ color: 'var(--text-faint)' }} />
              <input
                type="text"
                placeholder="Cari..."
                value={activeTab === 'pending' ? pendingSearch : historySearch}
                onChange={e => activeTab === 'pending' ? setPendingSearch(e.target.value) : setHistorySearch(e.target.value)}
                className={styles.searchInput}
              />
            </div>
          </div>
          {activeTab !== 'chains' && (
            <div className={styles.formGroup}>
              <span className={styles.filterLabel}>Jenis Modul</span>
              <select
                value={activeTab === 'pending' ? pendingFilter : historyFilter}
                onChange={e => activeTab === 'pending' ? setPendingFilter(e.target.value) : setHistoryFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="">Semua Jenis</option>
                {MODULES.map(m => <option key={m} value={m}>{ENTITY_TYPE_LABELS[m] || m}</option>)}
              </select>
            </div>
          )}
          <button
            onClick={() => { setPendingSearch(''); setPendingFilter(''); setHistorySearch(''); setHistoryFilter(''); }}
            className={styles.resetBtn}
          >
            <Filter size={11} />Reset Filter
          </button>
        </div>

        {/* ── LIST CONTENT ── */}
        <div className={styles.contentArea}>
          <div className={styles.scrollArea}>
            <LoadingOverlay loading={loading} text="Memuat data..." />

            {activeTab === 'pending' && (
              <>
                {filteredPending.length === 0 ? (
                  <div className={styles.emptyCard}>
                    <CheckCircle size={40} style={{ color: '#16a34a' }} />
                    <h3>Tidak Ada Permintaan</h3>
                    <p>Semua permintaan persetujuan telah selesai diproses.</p>
                  </div>
                ) : (
                  <div className={styles.cardList}>
                    {filteredPending.map(item => {
                      const ec = ENTITY_TYPE_COLORS[item.entity_type] || { color: '#64748b', bg: '#f1f5f9' };
                      const reqName = item.requester || '-';
                      const reqPhoto = getValidImage(item.requester_foto);
                      const proofImg = getValidImage(item.attachment_url);

                      return (
                        <div
                          key={item.id}
                          className={styles.permCard}
                          onClick={() => setSelectedPending(item)}
                          style={{ cursor: 'pointer' }}
                        >
                          <div className={styles.statusStripe} style={{ background: '#ca8a04' }} />
                          <div className={styles.cardInner}>
                            <div className={styles.cardHeader}>
                              <div className={styles.empHeaderGroup}>
                                <div className={styles.avatarContainer}>
                                  {reqPhoto ? (
                                    <img
                                      src={reqPhoto}
                                      alt={reqName}
                                      className={styles.avatarImg}
                                      onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                                    />
                                  ) : (
                                    <div
                                      className={styles.avatarInitial}
                                      style={{ backgroundColor: getAvatarColor(reqName) }}
                                    >
                                      {getInitials(reqName)}
                                    </div>
                                  )}
                                </div>
                                <div className={styles.empInfo}>
                                  <span className={styles.empName}>{reqName}</span>
                                  <div className={styles.empSub}>
                                    <span
                                      className={styles.typeBadge}
                                      style={{ background: ec.bg, color: ec.color, fontWeight: 700 }}
                                    >
                                      {ENTITY_TYPE_LABELS[item.entity_type] || item.entity_type}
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
                                  style={{ background: '#fef9c3', color: '#ca8a04', border: '1px solid #fde68a' }}
                                >
                                  Langkah {item.current_step}/{item.total_steps || 1}
                                </span>
                                <ChevronRight size={14} style={{ color: 'var(--text-faint)' }} />
                              </div>
                            </div>

                            <div className={styles.metaRow}>
                              <span className={styles.metaItem}>
                                <Clock size={12} style={{ color: 'var(--text-sub)' }} />
                                <strong>Diajukan:</strong> {formatDate(item.created_at)}
                              </span>
                              {item.chain_name && (
                                <span className={styles.metaItem}>
                                  <strong>Alur:</strong> {item.chain_name}
                                </span>
                              )}
                              {item.description && (
                                <span className={styles.metaItem}>
                                  <strong>Deskripsi:</strong> {item.description}
                                </span>
                              )}
                            </div>

                            <div className={styles.actionsRow} onClick={e => e.stopPropagation()}>
                              {canApprove && !item.can_decide && (
                                <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Menunggu {item.current_approver || 'approver'}</span>
                              )}
                              {canApprove && item.can_decide && (
                                <>
                                  <button
                                    onClick={() => handleAction(item.id, 'approve')}
                                    disabled={actionLoading === item.id + 'approve'}
                                    className={styles.approveBtn}
                                    style={{ opacity: actionLoading === item.id + 'approve' ? 0.7 : 1 }}
                                  >
                                    {actionLoading === item.id + 'approve' ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
                                    Setujui
                                  </button>
                                  <button
                                    onClick={() => handleAction(item.id, 'reject')}
                                    disabled={actionLoading === item.id + 'reject'}
                                    className={styles.rejectBtn}
                                    style={{ opacity: actionLoading === item.id + 'reject' ? 0.7 : 1 }}
                                  >
                                    {actionLoading === item.id + 'reject' ? <Loader2 size={11} className="animate-spin" /> : <X size={11} />}
                                    Tolak
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => setSelectedPending(item)}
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
              </>
            )}

            {activeTab === 'history' && (
              <>
                {filteredHistory.length === 0 ? (
                  <div className={styles.emptyCard}>
                    <FileText size={40} />
                    <h3>Belum Ada Riwayat</h3>
                    <p>Belum ada riwayat persetujuan tercatat.</p>
                  </div>
                ) : (
                  <div className={styles.cardList}>
                    {filteredHistory.map(item => {
                      const ac = ACTION_CONFIG[item.action] || ACTION_CONFIG.pending;
                      const ec = ENTITY_TYPE_COLORS[item.entity_type] || { color: '#64748b', bg: '#f1f5f9' };

                      return (
                        <div
                          key={item.id}
                          className={styles.permCard}
                          onClick={() => setSelectedHistory(item)}
                          style={{ cursor: 'pointer' }}
                        >
                          <div className={styles.statusStripe} style={{ background: ac.color }} />
                          <div className={styles.cardInner}>
                            <div className={styles.cardHeader}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span
                                  className={styles.typeBadge}
                                  style={{ background: ec.bg, color: ec.color }}
                                >
                                  {ENTITY_TYPE_LABELS[item.entity_type] || item.entity_type}
                                </span>
                                <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-main)' }}>
                                  Oleh: {item.actor || 'System'}
                                </span>
                              </div>
                              <span
                                className={styles.statusBadge}
                                style={{ background: ac.bg, color: ac.color }}
                              >
                                {ac.label}
                              </span>
                            </div>

                            <div className={styles.metaRow}>
                              <span className={styles.metaItem}>
                                <Clock size={12} style={{ color: 'var(--text-sub)' }} />
                                <strong>Waktu:</strong> {formatDate(item.created_at)}
                              </span>
                              {item.requester && (
                                <span className={styles.metaItem}>
                                  <strong>Pengajuan:</strong> {item.requester}. {item.description}
                                </span>
                              )}
                              {item.notes && (
                                <span className={styles.metaItem}>
                                  <strong>Catatan:</strong> {item.notes}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {activeTab === 'chains' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: 'var(--text-main)' }}>Rantai Alur Persetujuan</h3>
                  {canCreate && (
                    <button onClick={() => setShowChainModal(true)} className={styles.createBtn}>
                      + Buat Rantai Baru
                    </button>
                  )}
                </div>
                <div className={styles.cardList}>
                  {chainsList.map(chain => (
                    <div key={chain.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-main)' }}>{chain.name}</span>
                          <span style={{ marginLeft: 8, fontSize: 11, color: 'var(--brand)', fontWeight: 700 }}>({chain.module})</span>
                          <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--text-sub)' }}>{chain.description}</p>
                        </div>
                        <button onClick={() => handleToggleChain(chain.id)} style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer' }}>
                          {expandedChain === chain.id ? 'Tutup Langkah' : 'Lihat Langkah'}
                        </button>
                      </div>

                      {expandedChain === chain.id && (
                        <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                          {stepsLoading === chain.id ? (
                            <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Memuat langkah...</div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {(chainSteps[chain.id] || []).map((step, sIdx) => (
                                <div key={step.id || sIdx} style={{ fontSize: 11, color: 'var(--text-main)', display: 'flex', gap: 8, alignItems: 'center', background: 'var(--surface-hover)', padding: '6px 10px', borderRadius: 6 }}>
                                  <span style={{ fontWeight: 800 }}>Langkah {step.step_order}:</span>
                                  <span>{approverLabel(step.approver_role) || step.approver_role || step.approver_id}</span>
                                  {step.approver_role && !approverLabel(step.approver_role) && (
                                    <span style={{ color: '#b45309' }}>bukan group; diputuskan oleh siapa pun yang punya hak Setujui</span>
                                  )}
                                  {canDelete && (
                                    <button className="erp-btn-icon" style={{ marginLeft: 'auto' }} title="Hapus langkah" onClick={() => handleRemoveStep(chain.id, step)}>
                                      <X size={12} color="#ef4444" />
                                    </button>
                                  )}
                                </div>
                              ))}
                              {canCreate && (
                                <button
                                  onClick={() => { setShowStepModal(chain.id); setStepForm({ step_order: Math.max(0, ...(chainSteps[chain.id] || []).map(s => s.step_order)) + 1, approver_id: '', approver_role: '' }); }}
                                  style={{ alignSelf: 'flex-start', marginTop: 6, fontSize: 11, color: 'var(--brand)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer' }}
                                >
                                  + Tambah Langkah
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>}

      {/* ── RIGHT SLIDER DRAWER (DETAIL 40% WIDTH) ── */}
      {selectedPending && (
        <div className="erp-drawer-overlay" onClick={() => setSelectedPending(null)}>
          <div className={`erp-drawer ${styles.drawer40}`} onClick={e => e.stopPropagation()}>
            
            {/* Hero Header */}
            <div className={styles.drawerHero}>
              <div className={styles.drawerHeroAvatar}>
                {getValidImage(selectedPending.requester_foto) ? (
                  <img
                    src={getValidImage(selectedPending.requester_foto)!}
                    alt={selectedPending.requester}
                    className={styles.drawerHeroImg}
                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  />
                ) : (
                  <div
                    className={styles.drawerHeroInitial}
                    style={{ background: getAvatarColor(selectedPending.requester) }}
                  >
                    {getInitials(selectedPending.requester)}
                  </div>
                )}
              </div>
              <div className={styles.drawerHeroInfo}>
                <span className={styles.drawerHeroName}>{selectedPending.requester}</span>
                <div className={styles.drawerHeroMeta}>
                  {selectedPending.requester_nik && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>
                      NIK: {selectedPending.requester_nik}
                    </span>
                  )}
                  <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 800, background: '#fef9c3', color: '#ca8a04', border: '1px solid #fde68a' }}>
                    Langkah {selectedPending.current_step} / {selectedPending.total_steps || 1}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedPending(null)}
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
                  <span className={styles.drawerMetricLabel}>Jenis Modul</span>
                  <span className={styles.drawerMetricValue} style={{ color: 'var(--brand)' }}>
                    {ENTITY_TYPE_LABELS[selectedPending.entity_type] || selectedPending.entity_type}
                  </span>
                </div>
                <div className={styles.drawerMetricCard}>
                  <span className={styles.drawerMetricLabel}>Tanggal Pengajuan</span>
                  <span className={styles.drawerMetricValue}>{formatDate(selectedPending.created_at)}</span>
                </div>
              </div>

              {/* Detail Info Card */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <ShieldCheck size={13} style={{ color: 'var(--brand)' }} />
                  Informasi Alur Persetujuan
                </div>
                {selectedPending.chain_name && (
                  <div className={styles.drawerRowItem}>
                    <span className={styles.drawerRowLabel}>Rantai Alur</span>
                    <span className={styles.drawerRowValue} style={{ color: 'var(--brand)' }}>{selectedPending.chain_name}</span>
                  </div>
                )}
                <div className={styles.drawerRowItem}>
                  <span className={styles.drawerRowLabel}>Posisi Langkah</span>
                  <span className={styles.drawerRowValue}>Langkah ke-{selectedPending.current_step} dari {selectedPending.total_steps || 1}</span>
                </div>
              </div>

              {/* Description */}
              {selectedPending.description && (
                <div className={styles.drawerCardBox}>
                  <div className={styles.drawerSectionTitle}>
                    <FileText size={13} style={{ color: 'var(--brand)' }} />
                    Rincian Permintaan
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.6, background: 'var(--surface-hover)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                    {selectedPending.description}
                  </p>
                </div>
              )}

              {/* Proof / Attachment Image Box */}
              {getValidImage(selectedPending.attachment_url) && (
                <div className={styles.drawerCardBox}>
                  <div className={styles.drawerSectionTitle}>
                    <ImageIcon size={13} style={{ color: 'var(--brand)' }} />
                    Bukti Foto / Lampiran
                  </div>
                  <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', justifyContent: 'center', padding: 8 }}>
                    <img
                      src={getValidImage(selectedPending.attachment_url)!}
                      alt="Bukti Lampiran"
                      style={{ width: '100%', maxHeight: 260, objectFit: 'contain', borderRadius: 6 }}
                    />
                  </div>
                </div>
              )}

              {/* Action Notes Input */}
              <div className={styles.drawerCardBox}>
                <div className={styles.drawerSectionTitle}>
                  <MessageSquare size={13} style={{ color: 'var(--brand)' }} />
                  Catatan Persetujuan (Opsional)
                </div>
                <textarea
                  placeholder="Tambahkan catatan persetujuan / alasan penolakan..."
                  value={actionNotes[selectedPending.id] || ''}
                  onChange={e => setActionNotes(prev => ({ ...prev, [selectedPending.id]: e.target.value }))}
                  rows={2}
                  className={styles.formTextarea}
                  style={{ resize: 'none' }}
                />
              </div>
            </div>

            {/* Footer Action Buttons */}
            {canApprove && selectedPending.can_decide && (
              <div className="erp-drawer-footer" style={{ padding: '14px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
                <button
                  onClick={() => handleAction(selectedPending.id, 'reject')}
                  disabled={actionLoading === selectedPending.id + 'reject'}
                  style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, color: '#991b1b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <X size={13} /> Tolak Permintaan
                </button>
                <button
                  onClick={() => handleAction(selectedPending.id, 'approve')}
                  disabled={actionLoading === selectedPending.id + 'approve'}
                  style={{ background: '#16a34a', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 700, color: '#ffffff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  <Check size={13} /> Setujui Permintaan
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── CREATE CHAIN MODAL ── */}
      {showChainModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className={styles.modalBackdrop} onClick={() => setShowChainModal(false)}>
          <div className={styles.modalContent} style={{ width: 440 }} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Buat Rantai Persetujuan</h3>
              <button onClick={() => setShowChainModal(false)} className={styles.closeBtn}>×</button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Nama Alur *</label>
                <input
                  type="text"
                  placeholder="Contoh: Approval Cuti Standar"
                  value={chainForm.name}
                  onChange={e => setChainForm(p => ({ ...p, name: e.target.value }))}
                  className={styles.formInput}
                />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Modul *</label>
                <select
                  value={chainForm.module}
                  onChange={e => setChainForm(p => ({ ...p, module: e.target.value }))}
                  className={styles.formSelect}
                >
                  <option value="">Pilih Modul...</option>
                  {MODULES.map(m => <option key={m} value={m}>{ENTITY_TYPE_LABELS[m] || m}</option>)}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Deskripsi</label>
                <textarea
                  value={chainForm.description}
                  onChange={e => setChainForm(p => ({ ...p, description: e.target.value }))}
                  rows={2}
                  className={styles.formTextarea}
                />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button onClick={() => setShowChainModal(false)} className={styles.cancelBtn}>Batal</button>
              <button onClick={handleCreateChain} disabled={chainSaving} className={styles.submitBtn}>
                {chainSaving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── ADD STEP MODAL ── */}
      {showStepModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div className={styles.modalBackdrop} onClick={() => setShowStepModal(null)}>
          <div className={styles.modalContent} style={{ width: 400 }} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h3>Tambah Langkah Approval</h3>
              <button onClick={() => setShowStepModal(null)} className={styles.closeBtn}>×</button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Urutan Langkah *</label>
                <input
                  type="number"
                  value={stepForm.step_order}
                  onChange={e => setStepForm(p => ({ ...p, step_order: parseInt(e.target.value) || 1 }))}
                  className={styles.formInput}
                />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Yang menyetujui *</label>
                <select
                  value={stepForm.approver_role}
                  onChange={e => setStepForm(p => ({ ...p, approver_role: e.target.value }))}
                  className={styles.formSelect}
                >
                  <option value="">Pilih approver...</option>
                  {approverOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Hanya group dengan hak Setujui pada menu ini yang tampil.</span>
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button onClick={() => setShowStepModal(null)} className={styles.cancelBtn}>Batal</button>
              <button onClick={() => showStepModal && handleAddStep(showStepModal)} disabled={stepSaving} className={styles.submitBtn}>
                {stepSaving ? 'Menyimpan...' : 'Tambah'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
