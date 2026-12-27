'use client';

import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import {
  RefreshCw, Search, Plus, Check, X, Clock, Calendar, User, Users,
  ArrowLeftRight, History, ChevronDown, ChevronUp, AlertCircle, CheckCircle2,
  XCircle, Loader2, FileText, Trash2, Edit3, Eye
} from 'lucide-react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import LoadingOverlay from "@/components/LoadingOverlay";
import { usePerm } from '@/components/PermissionGate';

interface ShiftSwap {
  id: string;
  tenant_id: string;
  requestor_id: string;
  target_id: string;
  requestor_schedule_id?: string;
  target_schedule_id?: string;
  date: string;
  reason?: string;
  status: string;
  approved_by?: string;
  approved_at?: string;
  created_at?: string;
  updated_at?: string;
  updated_by?: string;
  requestor_name?: string;
  target_name?: string;
  requestor_nik?: string;
  target_nik?: string;
  requestor_shift?: string;
  target_shift?: string;
  approved_by_name?: string;
  updated_by_name?: string;
}

interface SwapHistory {
  id: string;
  swap_request_id: string;
  action: string;
  old_status?: string;
  new_status?: string;
  changed_by?: string;
  changed_by_name?: string;
  notes?: string;
  created_at?: string;
}

interface Employee {
  id: string;
  name: string;
  emp_number: string;
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  PENDING: { color: '#854d0e', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  APPROVED: { color: '#166534', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  REJECTED: { color: '#991b1b', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
  CANCELLED: { color: '#64748b', bg: '#f1f5f9', border: '#cbd5e1', label: 'Dibatalkan' },
};

const ACTION_LABELS: Record<string, string> = {
  CREATED: 'Dibuat',
  UPDATED: 'Diperbarui',
  DELETED: 'Dihapus',
};

function getActionLabel(action: string): string {
  if (action.startsWith('STATUS_')) {
    const parts = action.split('_TO_');
    if (parts.length === 2) {
      const from = parts[0].replace('STATUS_', '');
      return `Status: ${STATUS_CONFIG[from]?.label || from} → ${STATUS_CONFIG[parts[1]]?.label || parts[1]}`;
    }
  }
  return ACTION_LABELS[action] || action;
}

export default function TukarShiftPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/absensi/tukar-shift');
  const [loading, setLoading] = useState(true);
  const [swaps, setSwaps] = useState<ShiftSwap[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState<ShiftSwap | null>(null);
  const [historyData, setHistoryData] = useState<SwapHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formRequestor, setFormRequestor] = useState('');
  const [formTarget, setFormTarget] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formReason, setFormReason] = useState('');

  const fetchSwaps = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      const data = await apiRequest(`/hrm/tukar-shift${params}`);
      setSwaps(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data tukar shift');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const data = await apiRequest('/hrm/employees/dropdown');
      setEmployees(Array.isArray(data) ? data : []);
    } catch { }
  };

  useEffect(() => { fetchSwaps(); }, [statusFilter]);
  useEffect(() => { fetchEmployees(); }, []);

  const handleCreate = async () => {
    if (!formRequestor || !formTarget || !formDate) { alert('Lengkapi semua field wajib'); return; }
    setSaving(true);
    try {
      await apiRequest('/hrm/tukar-shift', {
        method: 'POST',
        body: JSON.stringify({ requestor_id: formRequestor, target_id: formTarget, date: formDate, reason: formReason }),
      });
      setShowCreateModal(false);
      setFormRequestor(''); setFormTarget(''); setFormDate(''); setFormReason('');
      fetchSwaps();
    } catch (err: any) {
      alert(apiErrorMessage(err, 'Permintaan gagal diproses'));
    } finally { setSaving(false); }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    if (!confirm(newStatus === 'APPROVED' ? 'Setujui tukar shift ini? Jadwal kedua karyawan pada tanggal itu langsung bertukar.' : `Ubah status menjadi ${STATUS_CONFIG[newStatus]?.label || newStatus}?`)) return;
    try {
      await apiRequest(`/hrm/tukar-shift/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      fetchSwaps();
    } catch (err: any) {
      alert(apiErrorMessage(err, 'Permintaan gagal diproses'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus permintaan tukar shift ini?')) return;
    try {
      await apiRequest(`/hrm/tukar-shift/${id}`, { method: 'DELETE' });
      fetchSwaps();
    } catch (err: any) {
      alert(apiErrorMessage(err, 'Permintaan gagal diproses'));
    }
  };

  const openHistory = async (swap: ShiftSwap) => {
    setShowHistoryModal(swap);
    setHistoryLoading(true);
    try {
      const data = await apiRequest(`/hrm/tukar-shift/${swap.id}/history`);
      setHistoryData(Array.isArray(data) ? data : []);
    } catch {
      setHistoryData([]);
    } finally { setHistoryLoading(false); }
  };

  const filteredSwaps = swaps.filter(s => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (s.requestor_name?.toLowerCase().includes(q)) ||
      (s.target_name?.toLowerCase().includes(q)) ||
      (s.requestor_nik?.includes(searchQuery)) ||
      (s.target_nik?.includes(searchQuery)) ||
      (s.reason?.toLowerCase().includes(q));
  });

  const formatDate = (d?: string) => d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
  const formatDateTime = (d?: string) => d ? new Date(d).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

  return (
    <div style={{ padding: 0, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 48px)', overflow: 'hidden', background: 'white' }}>
      <div style={{ background: 'white', padding: '10px 28px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>Tukar Shift</h1>
          <p style={{ color: '#64748b', margin: '2px 0 0', fontSize: 11 }}>Kelola permintaan penukaran shift karyawan</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button onClick={fetchSwaps} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 700, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={12} />Refresh
          </button>
          {canCreate && (
            <button onClick={() => setShowCreateModal(true)} style={{ background: '#2563eb', border: 'none', borderRadius: 8, padding: '7px 14px', fontSize: 11, fontWeight: 700, color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Plus size={13} />Buat Permintaan
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div style={{ width: 240, background: '#f8fafc', borderRight: '1px solid #e2e8f0', padding: '16px 16px', display: 'flex', flexDirection: 'column', gap: 12, flexShrink: 0, overflowY: 'auto' }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 5 }}>
            <FileText size={12} />Filter
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Cari</span>
            <div style={{ display: 'flex', alignItems: 'center', background: 'white', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: 6, gap: 6 }}>
              <Search size={14} style={{ color: '#64748b' }} />
              <input type="text" placeholder="Nama / NIK..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                style={{ background: 'transparent', border: 'none', fontSize: 12, outline: 'none', width: '100%', color: '#1e293b' }} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Status</span>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, background: 'white', color: '#1e293b', outline: 'none', cursor: 'pointer' }}>
              <option value="">Semua Status</option>
              <option value="PENDING">Menunggu</option>
              <option value="APPROVED">Disetujui</option>
              <option value="REJECTED">Ditolak</option>
              <option value="CANCELLED">Dibatalkan</option>
            </select>
          </div>
          <button onClick={() => { setSearchQuery(''); setStatusFilter(''); }}
            style={{ marginTop: 8, background: 'white', border: '1px solid #cbd5e1', padding: 7, borderRadius: 6, fontWeight: 600, fontSize: 11, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
            <RefreshCw size={11} />Reset Filter
          </button>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f8fafc' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', position: 'relative' }}>
            <LoadingOverlay loading={loading} text="Memuat data tukar shift..." />
            {error ? (
              <div style={{ padding: 40, textAlign: 'center', background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <AlertCircle size={40} style={{ color: '#ef4444' }} />
                <h3 style={{ color: '#1e293b', fontSize: 14, fontWeight: 800, margin: '10px 0 4px' }}>Terjadi Kesalahan</h3>
                <p style={{ fontSize: 12 }}>{error}</p>
              </div>
            ) : filteredSwaps.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <ArrowLeftRight size={40} />
                <h3 style={{ color: '#1e293b', fontSize: 14, fontWeight: 800, margin: '10px 0 4px' }}>Belum Ada Permintaan</h3>
                <p style={{ fontSize: 12 }}>Belum ada permintaan tukar shift.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {filteredSwaps.map(swap => {
                  const sc = STATUS_CONFIG[swap.status?.toUpperCase()] || STATUS_CONFIG.PENDING;
                  return (
                    <div key={swap.id} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'visible', display: 'flex', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', transition: 'all 0.2s' }}>
                      <div style={{ width: 6, background: sc.color, borderRadius: '12px 0 0 12px', flexShrink: 0 }} />
                      <div style={{ flex: 1, padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 100 }}>
                              <User size={16} style={{ color: '#2563eb' }} />
                              <span style={{ fontSize: 11, fontWeight: 800, color: '#0f172a', textAlign: 'center' }}>{swap.requestor_name || '-'}</span>
                              <span style={{ fontSize: 9, color: '#64748b' }}>{swap.requestor_nik || ''}</span>
                              {swap.requestor_shift && <span style={{ fontSize: 9, color: '#2563eb', fontWeight: 700 }}>{swap.requestor_shift}</span>}
                            </div>
                            <ArrowLeftRight size={20} style={{ color: '#94a3b8', flexShrink: 0 }} />
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 100 }}>
                              <User size={16} style={{ color: '#ea580c' }} />
                              <span style={{ fontSize: 11, fontWeight: 800, color: '#0f172a', textAlign: 'center' }}>{swap.target_name || '-'}</span>
                              <span style={{ fontSize: 9, color: '#64748b' }}>{swap.target_nik || ''}</span>
                              {swap.target_shift && <span style={{ fontSize: 9, color: '#ea580c', fontWeight: 700 }}>{swap.target_shift}</span>}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 800, textTransform: 'uppercase', background: sc.bg, color: sc.color, border: `1px solid ${sc.border}` }}>{sc.label}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 10, color: '#64748b', display: 'flex', alignItems: 'center', gap: 3 }}>
                            <Calendar size={10} />{formatDate(swap.date)}
                          </span>
                          {swap.reason && <span style={{ fontSize: 10, color: '#64748b' }}>Alasan: {swap.reason}</span>}
                          <span style={{ fontSize: 10, color: '#94a3b8' }}>Dibuat: {formatDateTime(swap.created_at)}</span>
                          {swap.approved_by_name && <span style={{ fontSize: 10, color: '#166534' }}>oleh: {swap.approved_by_name}</span>}
                          {swap.updated_by_name && <span style={{ fontSize: 10, color: '#64748b' }}>Edit: {swap.updated_by_name}</span>}
                        </div>

                        <div style={{ display: 'flex', gap: 6, borderTop: '1px solid #f1f5f9', paddingTop: 8 }}>
                          {canUpdate && swap.status?.toUpperCase() === 'PENDING' && (
                            <>
                              <button onClick={() => handleStatusChange(swap.id, 'APPROVED')} style={{ background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#166534', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}>
                                <Check size={10} />Setujui
                              </button>
                              <button onClick={() => handleStatusChange(swap.id, 'REJECTED')} style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#991b1b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}>
                                <X size={10} />Tolak
                              </button>
                            </>
                          )}
                          <button onClick={() => openHistory(swap)} style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#2563eb', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}>
                            <History size={10} />Riwayat
                          </button>
                          {canDelete && (
                            <button onClick={() => handleDelete(swap.id)} style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#dc2626', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, marginLeft: 'auto' }}>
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

      {showCreateModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={() => setShowCreateModal(false)}>
          <div style={{ background: 'white', borderRadius: 16, width: 480, maxHeight: '80vh', overflow: 'auto', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Buat Permintaan Tukar Shift</h3>
              <button onClick={() => setShowCreateModal(false)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, width: 28, height: 28, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#64748b' }}>×</button>
            </div>
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Pemohon (Requestor) *</label>
                <select value={formRequestor} onChange={e => setFormRequestor(e.target.value)} style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none' }}>
                  <option value="">Pilih Karyawan...</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.emp_number} - {e.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Target (Ditukar Dengan) *</label>
                <select value={formTarget} onChange={e => setFormTarget(e.target.value)} style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none' }}>
                  <option value="">Pilih Karyawan...</option>
                  {employees.filter(e => e.id !== formRequestor).map(e => <option key={e.id} value={e.id}>{e.emp_number} - {e.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Tanggal Shift *</label>
                <input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Alasan</label>
                <textarea value={formReason} onChange={e => setFormReason(e.target.value)} rows={3} placeholder="Alasan penukaran shift..." style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none', resize: 'none' }} />
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={() => setShowCreateModal(false)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: '#475569', cursor: 'pointer' }}>Batal</button>
              <button onClick={handleCreate} disabled={saving} style={{ background: '#2563eb', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: 'white', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: 5 }}>
                {saving ? <><Loader2 size={12} className="animate-spin" />Menyimpan...</> : 'Simpan'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {showHistoryModal && typeof document !== 'undefined' && ReactDOM.createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={() => setShowHistoryModal(null)}>
          <div style={{ background: 'white', borderRadius: 16, width: 560, maxHeight: '75vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#0f172a' }}>Riwayat Penukaran Shift</h3>
                <p style={{ margin: '2px 0 0', fontSize: 11, color: '#64748b' }}>
                  {showHistoryModal.requestor_name} ↔ {showHistoryModal.target_name} — {formatDate(showHistoryModal.date)}
                </p>
              </div>
              <button onClick={() => setShowHistoryModal(null)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, width: 28, height: 28, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#64748b' }}>×</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
              {historyLoading ? (
                <div style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}><Loader2 size={24} className="animate-spin" /><p style={{ fontSize: 12, marginTop: 8 }}>Memuat riwayat...</p></div>
              ) : historyData.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}><History size={32} /><p style={{ fontSize: 12, marginTop: 8 }}>Belum ada riwayat</p></div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {historyData.map((h, idx) => {
                    const isNewest = idx === 0;
                    return (
                      <div key={h.id} style={{ display: 'flex', gap: 12, position: 'relative' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 20, flexShrink: 0 }}>
                          <div style={{ width: 10, height: 10, borderRadius: '50%', background: isNewest ? '#2563eb' : '#cbd5e1', border: `2px solid ${isNewest ? '#2563eb' : '#94a3b8'}`, zIndex: 1 }} />
                          {idx < historyData.length - 1 && <div style={{ width: 2, flex: 1, background: '#e2e8f0' }} />}
                        </div>
                        <div style={{ flex: 1, paddingBottom: 16 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#0f172a' }}>{getActionLabel(h.action)}</span>
                            <span style={{ fontSize: 9, color: '#94a3b8' }}>{formatDateTime(h.created_at)}</span>
                          </div>
                          {h.changed_by_name && <span style={{ fontSize: 10, color: '#64748b' }}>oleh {h.changed_by_name}</span>}
                          {h.notes && <p style={{ fontSize: 10, color: '#64748b', margin: '4px 0 0', fontStyle: 'italic' }}>"{h.notes}"</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
