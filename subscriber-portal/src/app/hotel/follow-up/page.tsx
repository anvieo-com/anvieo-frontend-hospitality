'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Bell, CheckCircle2, AlertCircle, AlertTriangle, Clock, RefreshCw, 
  Plus, Search, Filter, Shield, Lock, Unlock, Check, X, 
  Calendar, CreditCard, LogOut, Package, Heart, Wrench, Award, 
  FileText, ArrowRight, UserCheck, Eye, Edit2, Trash2, Copy,
  ExternalLink, Layers, Sparkles, MessageSquare
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';

interface FollowUpItem {
  id: string;
  follow_up_no: string;
  reservation_id: string;
  room_number: string;
  guest_name: string;
  guest_profile_id?: string;
  folio_no?: string;
  follow_up_type_id?: string;
  type: string;
  color: string;
  instruction: string;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'DISMISSED';
  is_blocking: boolean;
  triggers: string[];
  due_date: string;
  target_shift: 'ALL' | 'MORNING' | 'EVENING' | 'NIGHT' | 'NIGHT_AUDIT';
  created_by: string;
  created_at?: string;
  resolved_by?: string;
  resolved_at?: string;
  resolution_remarks?: string;
  dismissed_by?: string;
  dismissed_at?: string;
  dismiss_reason?: string;
}

interface FollowUpType {
  id: string;
  code: string;
  alias?: string;
  name: string;
  hex_color: string;
  icon?: string;
  description?: string;
  sort_order: number;
  is_active: boolean;
  active_tasks_count?: number;
}

interface SummaryStats {
  total_pending: number;
  blocking_count: number;
  urgent_high_count: number;
  resolved_today_count: number;
  by_shift: {
    MORNING: number;
    EVENING: number;
    NIGHT: number;
    NIGHT_AUDIT: number;
  };
  date: string;
}

const TRIGGER_EVENTS_LIST = [
  { id: 'CHECK_IN', label: 'Check-In', desc: 'Alert saat tamu tiba di resepsionis' },
  { id: 'CHECK_OUT', label: 'Check-Out', desc: 'Kunci / Tahan proses checkout dan rilis kunci' },
  { id: 'PAYMENT', label: 'Payment', desc: 'Validasi sebelum penerimaan pelunasan folio' },
  { id: 'RESERVATION_EDIT', label: 'Reservation Edit', desc: 'Alert saat staf mengubah tanggal/kamar booking' },
  { id: 'ROOM_MOVE', label: 'Room Move', desc: 'Pemeriksaan saat mutasi / pindah kamar tamu' }
];

const SHIFTS_LIST = [
  { id: 'ALL', label: 'Semua Shift' },
  { id: 'MORNING', label: 'Pagi (Morning 07:00 - 15:00)' },
  { id: 'EVENING', label: 'Siang/Sore (Evening 15:00 - 23:00)' },
  { id: 'NIGHT', label: 'Malam (Night 23:00 - 07:00)' },
  { id: 'NIGHT_AUDIT', label: 'Night Audit (Tutup Buku)' }
];

export default function FollowUpOperationalPage() {
  const [activeTab, setActiveTab] = useState<'queue' | 'interceptor' | 'types' | 'ddl'>('queue');
  const [loading, setLoading] = useState<boolean>(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Operational Queue State
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [stats, setStats] = useState<SummaryStats>({
    total_pending: 0,
    blocking_count: 0,
    urgent_high_count: 0,
    resolved_today_count: 0,
    by_shift: { MORNING: 0, EVENING: 0, NIGHT: 0, NIGHT_AUDIT: 0 },
    date: new Date().toISOString().slice(0, 10)
  });

  // Filter Toolbar State
  const [search, setSearch] = useState('');
  const [shiftFilter, setShiftFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('PENDING'); // PENDING, IN_PROGRESS, RESOLVED, DISMISSED, ALL
  const [triggerFilter, setTriggerFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');

  // Master Types State
  const [types, setTypes] = useState<FollowUpType[]>([]);

  // Modals State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<FollowUpItem | null>(null);

  // Form State: Create Follow Up
  const [createForm, setCreateForm] = useState({
    reservation_id: 'RES-2026-909',
    guest_name: 'Mr. Alexander Smith',
    room_number: '305',
    folio_no: '',
    follow_up_type_id: '',
    priority: 'NORMAL',
    is_blocking: true,
    trigger_events: ['CHECK_OUT', 'PAYMENT'],
    target_shift: 'MORNING',
    due_date: new Date().toISOString().slice(0, 10),
    instruction: '',
    created_by_staff: 'FrontDesk1'
  });

  // Form State: Resolve Follow Up
  const [resolveForm, setResolveForm] = useState({
    resolved_by_staff: 'Cashier_Siti',
    resolution_remarks: ''
  });

  // Form State: Create / Edit Type
  const [typeForm, setTypeForm] = useState({
    id: '',
    code: '',
    alias: '',
    name: '',
    hex_color: '#3B82F6',
    icon: 'Bell',
    description: '',
    sort_order: 0,
    is_active: true
  });
  const [isEditingType, setIsEditingType] = useState(false);

  // Interceptor Simulator State
  const [interceptorSim, setInterceptorSim] = useState({
    reservation_id: 'RES-2026-909',
    event_type: 'CHECK_OUT'
  });
  const [simResult, setSimResult] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch Summary Stats
  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/hotel/follow-ups/summary-stats');
      if (res && res.total_pending !== undefined) {
        setStats(res);
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  }, []);

  // Fetch Operational Follow-Ups Queue
  const fetchQueue = useCallback(async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (statusFilter && statusFilter !== 'ALL') queryParams.set('status', statusFilter);
      if (shiftFilter && shiftFilter !== 'ALL') queryParams.set('shift', shiftFilter);
      if (triggerFilter && triggerFilter !== 'ALL') queryParams.set('trigger_event', triggerFilter);
      if (dateFilter) queryParams.set('filter_date', dateFilter);
      if (search) queryParams.set('search', search);

      const res = await api.get(`/hotel/follow-ups?${queryParams.toString()}`);
      if (Array.isArray(res)) {
        setFollowUps(res);
      }
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat antrean follow-up', false);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, shiftFilter, triggerFilter, dateFilter, search]);

  // Fetch Master Types
  const fetchTypes = useCallback(async () => {
    try {
      const res = await api.get('/hotel/follow-ups/types');
      if (Array.isArray(res)) {
        setTypes(res);
        if (res.length > 0 && !createForm.follow_up_type_id) {
          setCreateForm(prev => ({ ...prev, follow_up_type_id: res[0].id }));
        }
      }
    } catch (err) {
      console.error('Failed to load types:', err);
    }
  }, [createForm.follow_up_type_id]);

  useEffect(() => {
    fetchStats();
    fetchQueue();
    fetchTypes();
  }, [fetchStats, fetchQueue, fetchTypes]);

  // Handle Create Follow Up
  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.reservation_id.trim()) {
      notify('Nomor Reservasi wajib diisi!', false);
      return;
    }
    if (!createForm.guest_name.trim()) {
      notify('Nama Tamu wajib diisi!', false);
      return;
    }
    if (!createForm.instruction.trim()) {
      notify('Detail instruksi tugas wajib diisi!', false);
      return;
    }
    if (createForm.trigger_events.length === 0) {
      notify('Pilih minimal 1 event checkpoint pemicu alert!', false);
      return;
    }

    try {
      const payload = {
        ...createForm,
        reservation_id: createForm.reservation_id.trim().toUpperCase(),
        target_shift: createForm.target_shift || 'ALL'
      };
      await api.post('/hotel/follow-ups', payload);
      notify('Instruksi follow-up baru berhasil ditambahkan ke antrean!');
      setShowCreateModal(false);
      setCreateForm(prev => ({
        ...prev,
        instruction: '',
        room_number: '',
        folio_no: ''
      }));
      fetchQueue();
      fetchStats();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan follow-up', false);
    }
  };

  // Handle Resolve Follow Up
  const handleOpenResolve = (item: FollowUpItem) => {
    setSelectedTask(item);
    setResolveForm({
      resolved_by_staff: 'Cashier_Siti',
      resolution_remarks: `Tugas ${item.type} telah selesai ditindaklanjuti.`
    });
    setShowResolveModal(true);
  };

  const handleConfirmResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    if (!resolveForm.resolved_by_staff.trim()) {
      notify('Nama staf penyelesai wajib diisi!', false);
      return;
    }
    if (!resolveForm.resolution_remarks.trim()) {
      notify('Catatan tindakan perbaikan wajib diisi untuk audit trail!', false);
      return;
    }

    try {
      await api.put(`/hotel/follow-ups/${selectedTask.id}/resolve`, resolveForm);
      notify(`Tugas ${selectedTask.follow_up_no} berhasil diselesaikan! Kunci transaksi dibuka.`);
      setShowResolveModal(false);
      fetchQueue();
      fetchStats();
      if (simResult && simResult.reservation_id === selectedTask.reservation_id) {
        handleRunInterceptor();
      }
    } catch (err: any) {
      notify(err?.message || 'Gagal menyelesaikan follow-up', false);
    }
  };

  // Handle Dismiss (Soft Reminder Only)
  const handleDismiss = async (item: FollowUpItem) => {
    if (item.is_blocking) {
      notify('Tugas Hard Blocking tidak dapat di-dismiss! Wajib diselesaikan (Resolve).', false);
      return;
    }
    const staff = prompt('Masukkan nama staf front desk yang mengarsipkan:', 'FrontDesk1');
    if (!staff) return;

    try {
      await api.put(`/hotel/follow-ups/${item.id}/dismiss`, {
        dismissed_by_staff: staff,
        dismiss_reason: 'Diarsipkan dari antrean kerja kasir'
      });
      notify(`Peringatan ${item.follow_up_no} berhasil diarsipkan.`);
      fetchQueue();
      fetchStats();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengarsipkan reminder', false);
    }
  };

  // Handle In-Progress Status
  const handleSetInProgress = async (item: FollowUpItem) => {
    try {
      await api.put(`/hotel/follow-ups/${item.id}`, { status: 'IN_PROGRESS' });
      notify(`Status ${item.follow_up_no} diubah ke In-Progress (sedang dikerjakan).`);
      fetchQueue();
    } catch (err: any) {
      notify(err?.message || 'Gagal update status', false);
    }
  };

  // Handle Delete
  const handleDelete = async (item: FollowUpItem) => {
    if (!confirm(`Hapus catatan follow up "${item.follow_up_no}" (${item.guest_name})?`)) return;
    try {
      await api.delete(`/hotel/follow-ups/${item.id}`);
      notify(`Catatan ${item.follow_up_no} berhasil dihapus.`);
      fetchQueue();
      fetchStats();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus item', false);
    }
  };

  // Interceptor Simulator Runner
  const handleRunInterceptor = async () => {
    if (!interceptorSim.reservation_id.trim()) {
      notify('Masukkan ID reservasi yang ingin diuji!', false);
      return;
    }
    try {
      setSimLoading(true);
      const res = await api.post('/hotel/follow-ups/check-blocking', {
        reservation_id: interceptorSim.reservation_id.trim().toUpperCase(),
        event_type: interceptorSim.event_type
      });
      setSimResult(res);
    } catch (err: any) {
      notify(err?.message || 'Gagal menjalankan evaluasi interceptor', false);
    } finally {
      setSimLoading(false);
    }
  };

  // Master Type Modal Handlers
  const handleOpenNewType = () => {
    setIsEditingType(false);
    setTypeForm({
      id: '',
      code: '',
      alias: '',
      name: '',
      hex_color: '#3B82F6',
      icon: 'Bell',
      description: '',
      sort_order: types.length + 1,
      is_active: true
    });
    setShowTypeModal(true);
  };

  const handleOpenEditType = (t: FollowUpType) => {
    setIsEditingType(true);
    setTypeForm({
      id: t.id,
      code: t.code,
      alias: t.alias || t.code,
      name: t.name,
      hex_color: t.hex_color || '#3B82F6',
      icon: t.icon || 'Bell',
      description: t.description || '',
      sort_order: t.sort_order,
      is_active: t.is_active
    });
    setShowTypeModal(true);
  };

  const handleSaveType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typeForm.code.trim() || !typeForm.name.trim()) {
      notify('Kode dan Nama Tipe wajib diisi!', false);
      return;
    }
    try {
      if (isEditingType && typeForm.id) {
        await api.put(`/hotel/follow-ups/types/${typeForm.id}`, typeForm);
        notify(`Tipe follow-up "${typeForm.name}" berhasil diperbarui!`);
      } else {
        await api.post('/hotel/follow-ups/types', typeForm);
        notify(`Tipe follow-up baru "${typeForm.name}" berhasil ditambahkan!`);
      }
      setShowTypeModal(false);
      fetchTypes();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan tipe follow-up', false);
    }
  };

  const handleDeleteType = async (t: FollowUpType) => {
    if (!confirm(`Hapus tipe "${t.name}" (${t.code})?`)) return;
    try {
      await api.delete(`/hotel/follow-ups/types/${t.id}`);
      notify(`Tipe "${t.name}" berhasil dihapus.`);
      fetchTypes();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus tipe', false);
    }
  };

  // Seed default items
  const handleSeedDefaults = async () => {
    if (!confirm('Muat ulang master tipe standar dan data sampel follow-up operasional?')) return;
    try {
      await api.post('/hotel/follow-ups/seed-default', {});
      notify('Data master & sampel follow-up operasional berhasil dimuat ulang!');
      fetchStats();
      fetchQueue();
      fetchTypes();
    } catch (err: any) {
      notify(err?.message || 'Gagal me-reset data default', false);
    }
  };

  // DDL SQL
  const ddlSql = `-- 1. Master Kategori & Warna Follow Up
CREATE TABLE IF NOT EXISTS hotel_follow_up_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    code VARCHAR(50) NOT NULL,
    alias VARCHAR(20),
    name VARCHAR(150) NOT NULL,
    hex_color VARCHAR(20) NOT NULL DEFAULT '#3B82F6',
    icon VARCHAR(50) DEFAULT 'Bell',
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Transaksi Operasional Follow Up & Action Guardrail
CREATE TABLE IF NOT EXISTS hotel_operational_follow_ups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    follow_up_no VARCHAR(50) NOT NULL,
    reservation_id VARCHAR(100) NOT NULL,
    room_number VARCHAR(50),
    guest_name VARCHAR(150) NOT NULL,
    guest_profile_id VARCHAR(100),
    folio_no VARCHAR(50),
    follow_up_type_id UUID REFERENCES hotel_follow_up_types(id) ON DELETE RESTRICT,
    type_name VARCHAR(100) NOT NULL DEFAULT 'General',
    hex_color VARCHAR(20) NOT NULL DEFAULT '#3B82F6',
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL', -- 'LOW', 'NORMAL', 'HIGH', 'URGENT'
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',  -- 'PENDING', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED'
    instruction TEXT NOT NULL,
    trigger_events JSON NOT NULL DEFAULT '[]'::json, -- e.g. ["CHECK_IN", "CHECK_OUT", "PAYMENT"]
    is_blocking BOOLEAN NOT NULL DEFAULT FALSE,
    due_date DATE NOT NULL DEFAULT CURRENT_DATE,
    target_shift VARCHAR(30) DEFAULT 'ALL',         -- 'MORNING', 'EVENING', 'NIGHT', 'NIGHT_AUDIT', 'ALL'
    
    -- Audit Staf Pembuat
    created_by_staff VARCHAR(100) NOT NULL DEFAULT 'FrontDesk1',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    -- Audit Staf Penyelesai (Resolve)
    resolved_by_staff VARCHAR(100),
    resolved_at TIMESTAMPTZ,
    resolution_remarks TEXT,

    -- Audit Staf Pengarsip (Dismiss)
    dismissed_by_staff VARCHAR(100),
    dismissed_at TIMESTAMPTZ,
    dismiss_reason TEXT
);

-- 3. Indexes untuk Performa Tinggi Queue & Interceptor
CREATE INDEX IF NOT EXISTS idx_op_followup_status_due 
    ON hotel_operational_follow_ups(tenant_id, status, due_date);
CREATE INDEX IF NOT EXISTS idx_op_followup_res_active 
    ON hotel_operational_follow_ups(tenant_id, reservation_id, status);
CREATE INDEX IF NOT EXISTS idx_op_followup_room 
    ON hotel_operational_follow_ups(tenant_id, room_number);
`;

  const copyDDL = () => {
    navigator.clipboard.writeText(ddlSql);
    notify('Skema SQL DDL berhasil disalin ke clipboard!');
  };

  return (
    <div className="erp-page">
      {/* Toast Notification */}
      {toast && (
        <div 
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`} 
          style={{ 
            position: 'fixed', 
            top: 24, 
            right: 24, 
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 18px',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            background: toast.ok ? '#065f46' : '#991b1b',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: 13
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Topbar Pinned */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <Bell size={18} />
            </div>
            <div>
              <span style={{ fontSize: 17, fontWeight: 800 }}>Menu Follow Up (Reminder & Duty Roster)</span>
              <span className="chip" style={{ marginLeft: 10, fontSize: 11, background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                Operational Engine
              </span>
            </div>
          </div>
          <div className="erp-topbar-sub" style={{ marginTop: 2 }}>
            Front Desk &middot; Transaksi &middot; Layanan Operasional Pemantauan Antrean Shift & Guardrail Interceptor Transaksi
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button 
            type="button" 
            className="erp-btn" 
            onClick={() => { fetchStats(); fetchQueue(); fetchTypes(); }} 
            title="Refresh Data"
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Segarkan</span>
          </button>

          <button 
            type="button" 
            className="erp-btn" 
            onClick={handleSeedDefaults} 
            title="Muat Ulang Sampel Baseline"
          >
            <Sparkles size={14} />
            <span>Reset Baseline</span>
          </button>

          <button 
            type="button" 
            className="erp-btn erp-btn-primary" 
            onClick={() => setShowCreateModal(true)}
            style={{ background: '#2563eb', color: '#ffffff', fontWeight: 700 }}
          >
            <Plus size={15} />
            <span>+ Buat Follow Up Baru</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="erp-scroll">
        {/* 1. KPI Overview Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 18 }}>
          {/* Card 1: Total Pending */}
          <div className="erp-card" style={{ padding: '16px 18px', borderLeft: '4px solid #3b82f6' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Tugas Menunggu (Pending)
              </span>
              <Clock size={16} color="#3b82f6" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-main)', marginTop: 6 }}>
              {stats.total_pending} <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-sub)' }}>Instruksi</span>
            </div>
            <div style={{ fontSize: 11, color: '#3b82f6', marginTop: 4, fontWeight: 600 }}>
              Aktif di seluruh shift hari ini
            </div>
          </div>

          {/* Card 2: Hard Blocking Alerts */}
          <div className="erp-card" style={{ padding: '16px 18px', borderLeft: '4px solid #ef4444' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>
                Hard Blocking (Wajib Selesai)
              </span>
              <Lock size={16} color="#ef4444" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#dc2626', marginTop: 6 }}>
              {stats.blocking_count} <span style={{ fontSize: 13, fontWeight: 600, color: '#b91c1c' }}>Mengunci Transaksi</span>
            </div>
            <div style={{ fontSize: 11, color: '#dc2626', marginTop: 4, fontWeight: 600 }}>
              Menahan Check-Out / Payment tamu
            </div>
          </div>

          {/* Card 3: Urgent & High Priority */}
          <div className="erp-card" style={{ padding: '16px 18px', borderLeft: '4px solid #f59e0b' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>
                Prioritas Urgent & High
              </span>
              <AlertTriangle size={16} color="#f59e0b" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#b45309', marginTop: 6 }}>
              {stats.urgent_high_count} <span style={{ fontSize: 13, fontWeight: 600, color: '#d97706' }}>Tugas Kritis</span>
            </div>
            <div style={{ fontSize: 11, color: '#d97706', marginTop: 4, fontWeight: 600 }}>
              Harus ditindaklanjuti shift berjalan
            </div>
          </div>

          {/* Card 4: Selesai Hari Ini */}
          <div className="erp-card" style={{ padding: '16px 18px', borderLeft: '4px solid #10b981' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#047857', textTransform: 'uppercase' }}>
                Selesai Hari Ini (Resolved)
              </span>
              <CheckCircle2 size={16} color="#10b981" />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#065f46', marginTop: 6 }}>
              {stats.resolved_today_count} <span style={{ fontSize: 13, fontWeight: 600, color: '#047857' }}>Clear</span>
            </div>
            <div style={{ fontSize: 11, color: '#059669', marginTop: 4, fontWeight: 600 }}>
              Audit staf & catatan perbaikan terekam
            </div>
          </div>
        </div>

        {/* 2. Main Navigation Tabs */}
        <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--border-color)', marginBottom: 18 }}>
          <button
            type="button"
            className="erp-btn"
            style={{
              padding: '10px 18px',
              borderRadius: '8px 8px 0 0',
              borderBottom: activeTab === 'queue' ? '3px solid #2563eb' : '3px solid transparent',
              background: activeTab === 'queue' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'queue' ? '#2563eb' : 'var(--text-sub)',
              fontWeight: activeTab === 'queue' ? 800 : 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13
            }}
            onClick={() => setActiveTab('queue')}
          >
            <Clock size={15} />
            <span>Antrean Operasional (Queue Dashboard)</span>
            {stats.total_pending > 0 && (
              <span style={{
                background: '#ef4444',
                color: '#ffffff',
                padding: '2px 7px',
                borderRadius: 12,
                fontSize: 10,
                fontWeight: 800
              }}>
                {stats.total_pending}
              </span>
            )}
          </button>

          <button
            type="button"
            className="erp-btn"
            style={{
              padding: '10px 18px',
              borderRadius: '8px 8px 0 0',
              borderBottom: activeTab === 'interceptor' ? '3px solid #2563eb' : '3px solid transparent',
              background: activeTab === 'interceptor' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'interceptor' ? '#2563eb' : 'var(--text-sub)',
              fontWeight: activeTab === 'interceptor' ? 800 : 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13
            }}
            onClick={() => setActiveTab('interceptor')}
          >
            <Shield size={15} />
            <span>Simulasi Interceptor Gerbang Transaksi</span>
          </button>

          <button
            type="button"
            className="erp-btn"
            style={{
              padding: '10px 18px',
              borderRadius: '8px 8px 0 0',
              borderBottom: activeTab === 'types' ? '3px solid #2563eb' : '3px solid transparent',
              background: activeTab === 'types' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'types' ? '#2563eb' : 'var(--text-sub)',
              fontWeight: activeTab === 'types' ? 800 : 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13
            }}
            onClick={() => setActiveTab('types')}
          >
            <Layers size={15} />
            <span>Master Katalog (Follow-up Types)</span>
            <span style={{ fontSize: 11, color: 'var(--text-faint)', marginLeft: 2 }}>({types.length})</span>
          </button>

          <button
            type="button"
            className="erp-btn"
            style={{
              padding: '10px 18px',
              borderRadius: '8px 8px 0 0',
              borderBottom: activeTab === 'ddl' ? '3px solid #2563eb' : '3px solid transparent',
              background: activeTab === 'ddl' ? 'var(--bg-card)' : 'transparent',
              color: activeTab === 'ddl' ? '#2563eb' : 'var(--text-sub)',
              fontWeight: activeTab === 'ddl' ? 800 : 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13
            }}
            onClick={() => setActiveTab('ddl')}
          >
            <FileText size={15} />
            <span>Skema PostgreSQL (DDL)</span>
          </button>
        </div>

        {/* ── TAB 1: OPERATIONAL QUEUE DASHBOARD ── */}
        {activeTab === 'queue' && (
          <div>
            {/* Shift Pills Selector */}
            <div className="erp-card" style={{ padding: '10px 14px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', marginRight: 6 }}>
                Target Shift:
              </span>
              {SHIFTS_LIST.map(sh => {
                const isSelected = shiftFilter === sh.id;
                const count = sh.id === 'ALL' ? stats.total_pending : stats.by_shift[sh.id as keyof typeof stats.by_shift] || 0;
                return (
                  <button
                    key={sh.id}
                    type="button"
                    className="erp-btn"
                    style={{
                      padding: '6px 12px',
                      borderRadius: 20,
                      fontSize: 11.5,
                      fontWeight: isSelected ? 800 : 600,
                      background: isSelected ? '#2563eb' : 'var(--bg-sub, #f1f5f9)',
                      color: isSelected ? '#ffffff' : 'var(--text-main)',
                      border: isSelected ? '1px solid #1d4ed8' : '1px solid var(--border-color)'
                    }}
                    onClick={() => setShiftFilter(sh.id)}
                  >
                    <span>{sh.label}</span>
                    <span style={{
                      marginLeft: 6,
                      background: isSelected ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.08)',
                      padding: '1px 6px',
                      borderRadius: 10,
                      fontSize: 10
                    }}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Filter Bar (Status, Trigger, Search, Date) */}
            <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              {/* Search */}
              <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
                <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input
                  className="erp-input"
                  style={{ paddingLeft: 34, fontSize: 12, width: '100%' }}
                  placeholder="Cari nama tamu, no kamar, no reservasi, instruksi..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              {/* Status Filter */}
              <select
                className="erp-select"
                style={{ width: 170, fontSize: 12 }}
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="PENDING">Pending / Menunggu</option>
                <option value="IN_PROGRESS">In-Progress (Dikerjakan)</option>
                <option value="RESOLVED">Resolved / Selesai</option>
                <option value="DISMISSED">Dismissed / Arsip</option>
                <option value="ALL">Semua Status</option>
              </select>

              {/* Trigger Checkpoint Filter */}
              <select
                className="erp-select"
                style={{ width: 180, fontSize: 12 }}
                value={triggerFilter}
                onChange={e => setTriggerFilter(e.target.value)}
              >
                <option value="ALL">Semua Checkpoints</option>
                <option value="CHECK_OUT">Trigger Check-Out</option>
                <option value="CHECK_IN">Trigger Check-In</option>
                <option value="PAYMENT">Trigger Payment / Kasir</option>
                <option value="RESERVATION_EDIT">Trigger Edit Booking</option>
                <option value="ROOM_MOVE">Trigger Pindah Kamar</option>
              </select>

              {/* Date Filter */}
              <input
                type="date"
                className="erp-input"
                style={{ width: 145, fontSize: 12 }}
                value={dateFilter}
                onChange={e => setDateFilter(e.target.value)}
                title="Filter Tanggal Jatuh Tempo"
              />

              {dateFilter && (
                <button
                  type="button"
                  className="erp-btn"
                  style={{ padding: '6px 10px', fontSize: 11 }}
                  onClick={() => setDateFilter('')}
                  title="Reset Filter Tanggal"
                >
                  <X size={12} /> Hari Ini
                </button>
              )}
            </div>

            {/* Operational Table */}
            <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={15} color="#2563eb" />
                  <span>Daftar Tugas & Pengingat Operasional</span>
                  <span className="chip" style={{ fontSize: 11 }}>
                    {followUps.length} Tugas Ditemukan
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Prioritas otomatis: <b style={{ color: '#dc2626' }}>URGENT</b> &rarr; <b style={{ color: '#d97706' }}>HIGH</b> &rarr; <b>NORMAL</b>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table">
                  <thead>
                    <tr>
                      <th style={{ width: 110 }}>No. Follow Up</th>
                      <th style={{ width: 110 }}>Kamar / Res</th>
                      <th style={{ width: 160 }}>Nama Tamu</th>
                      <th style={{ width: 160 }}>Kategori & Warna</th>
                      <th style={{ width: 95 }}>Prioritas</th>
                      <th style={{ width: 120 }}>Guardrail</th>
                      <th style={{ width: 150 }}>Trigger Checkpoints</th>
                      <th style={{ width: 110 }}>Jatuh Tempo</th>
                      <th>Instruksi Staf</th>
                      <th style={{ width: 110 }}>Status</th>
                      <th style={{ width: 130, textAlign: 'center' }}>Aksi Operasional</th>
                    </tr>
                  </thead>
                  <tbody>
                    {followUps.length === 0 ? (
                      <tr>
                        <td colSpan={11} style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-sub)' }}>
                          <CheckCircle2 size={32} color="#10b981" style={{ margin: '0 auto 8px' }} />
                          <div style={{ fontWeight: 700, fontSize: 14 }}>Semua tugas bersih!</div>
                          <div style={{ fontSize: 12, marginTop: 4 }}>Tidak ada instruksi follow-up untuk kriteria filter ini.</div>
                        </td>
                      </tr>
                    ) : (
                      followUps.map(item => {
                        const isBlocking = item.is_blocking;
                        const isResolved = item.status === 'RESOLVED';
                        const isPending = item.status === 'PENDING' || item.status === 'IN_PROGRESS';

                        // Priority badge styles
                        const priorityColor = {
                          URGENT: { bg: '#fef2f2', text: '#dc2626', border: '#fecaca', label: 'URGENT' },
                          HIGH: { bg: '#fffbeb', text: '#d97706', border: '#fde68a', label: 'HIGH' },
                          NORMAL: { bg: '#eff6ff', text: '#2563eb', border: '#bfdbfe', label: 'NORMAL' },
                          LOW: { bg: '#f8fafc', text: '#64748b', border: '#e2e8f0', label: 'LOW' }
                        }[item.priority] || { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1', label: item.priority };

                        return (
                          <tr key={item.id} style={{ opacity: isResolved ? 0.75 : 1 }}>
                            {/* Follow Up No */}
                            <td>
                              <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 11.5, color: '#1d4ed8' }}>
                                {item.follow_up_no}
                              </span>
                            </td>

                            {/* Kamar & Reservasi */}
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                <span style={{
                                  display: 'inline-block',
                                  fontWeight: 800,
                                  fontSize: 12,
                                  color: 'var(--text-main)',
                                  background: 'var(--bg-sub, #f1f5f9)',
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  width: 'fit-content'
                                }}>
                                  Rm {item.room_number || '-'}
                                </span>
                                <span style={{ fontSize: 10.5, color: 'var(--text-sub)', fontFamily: 'monospace' }}>
                                  {item.reservation_id}
                                </span>
                              </div>
                            </td>

                            {/* Guest Name */}
                            <td>
                              <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--text-main)' }}>
                                {item.guest_name}
                              </div>
                              {item.folio_no && item.folio_no !== '-' && (
                                <div style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>
                                  Folio: {item.folio_no}
                                </div>
                              )}
                            </td>

                            {/* Category & Color */}
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span style={{
                                  width: 10,
                                  height: 10,
                                  borderRadius: '50%',
                                  background: item.color || '#3b82f6',
                                  display: 'inline-block',
                                  flexShrink: 0
                                }} />
                                <span style={{ fontWeight: 600, fontSize: 12 }}>
                                  {item.type}
                                </span>
                              </div>
                            </td>

                            {/* Priority */}
                            <td>
                              <span style={{
                                display: 'inline-block',
                                padding: '2px 8px',
                                borderRadius: 12,
                                fontSize: 10,
                                fontWeight: 800,
                                background: priorityColor.bg,
                                color: priorityColor.text,
                                border: `1px solid ${priorityColor.border}`
                              }}>
                                {priorityColor.label}
                              </span>
                            </td>

                            {/* Guardrail (Blocking vs Soft) */}
                            <td>
                              {isBlocking ? (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  fontSize: 10.5,
                                  fontWeight: 800,
                                  background: '#fee2e2',
                                  color: '#b91c1c',
                                  border: '1px solid #fca5a5'
                                }}>
                                  <Lock size={11} />
                                  <span>HARD BLOCK</span>
                                </span>
                              ) : (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  fontSize: 10.5,
                                  fontWeight: 600,
                                  background: '#eff6ff',
                                  color: '#1e40af',
                                  border: '1px solid #bfdbfe'
                                }}>
                                  <Bell size={11} />
                                  <span>Soft Reminder</span>
                                </span>
                              )}
                            </td>

                            {/* Trigger Events */}
                            <td>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                                {item.triggers && item.triggers.map((trig, idx) => (
                                  <span key={idx} style={{
                                    fontSize: 9.5,
                                    fontWeight: 700,
                                    background: 'var(--bg-sub, #f1f5f9)',
                                    color: 'var(--text-sub)',
                                    border: '1px solid var(--border-color)',
                                    padding: '1px 5px',
                                    borderRadius: 4
                                  }}>
                                    {trig}
                                  </span>
                                ))}
                              </div>
                            </td>

                            {/* Due Date & Shift */}
                            <td>
                              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                                {item.due_date}
                              </div>
                              <div style={{ fontSize: 10, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                                Shift: <b>{item.target_shift}</b>
                              </div>
                            </td>

                            {/* Instruction */}
                            <td>
                              <div style={{
                                fontSize: 12,
                                color: 'var(--text-main)',
                                maxWidth: 260,
                                lineHeight: 1.35
                              }}>
                                {item.instruction}
                              </div>
                              <div style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 3 }}>
                                Oleh: {item.created_by}
                              </div>
                            </td>

                            {/* Status */}
                            <td>
                              {isResolved ? (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: '#dcfce7',
                                  color: '#15803d'
                                }}>
                                  <CheckCircle2 size={12} /> Resolved
                                </span>
                              ) : item.status === 'IN_PROGRESS' ? (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: '#fef3c7',
                                  color: '#b45309'
                                }}>
                                  <Clock size={12} /> In-Progress
                                </span>
                              ) : item.status === 'DISMISSED' ? (
                                <span style={{
                                  display: 'inline-block',
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 600,
                                  background: '#f1f5f9',
                                  color: '#64748b'
                                }}>
                                  Dismissed
                                </span>
                              ) : (
                                <span style={{
                                  display: 'inline-block',
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background: '#fee2e2',
                                  color: '#b91c1c'
                                }}>
                                  Pending
                                </span>
                              )}
                            </td>

                            {/* Actions */}
                            <td style={{ textAlign: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                                {isPending && (
                                  <button
                                    type="button"
                                    className="erp-btn"
                                    style={{
                                      padding: '4px 8px',
                                      fontSize: 11,
                                      fontWeight: 800,
                                      background: '#10b981',
                                      color: '#ffffff',
                                      border: 'none',
                                      borderRadius: 4
                                    }}
                                    onClick={() => handleOpenResolve(item)}
                                    title="Selesaikan tugas ini untuk membuka blokir transaksi"
                                  >
                                    <Check size={12} /> Resolve
                                  </button>
                                )}

                                {isPending && item.status !== 'IN_PROGRESS' && (
                                  <button
                                    type="button"
                                    className="erp-btn"
                                    style={{ padding: '4px 6px', fontSize: 11 }}
                                    onClick={() => handleSetInProgress(item)}
                                    title="Tandai sedang dikerjakan"
                                  >
                                    <Clock size={12} />
                                  </button>
                                )}

                                {isPending && !isBlocking && (
                                  <button
                                    type="button"
                                    className="erp-btn"
                                    style={{ padding: '4px 6px', fontSize: 11, color: 'var(--text-sub)' }}
                                    onClick={() => handleDismiss(item)}
                                    title="Dismiss soft reminder"
                                  >
                                    <X size={12} />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ padding: '4px 6px', fontSize: 11 }}
                                  onClick={() => { setSelectedTask(item); setShowDetailModal(true); }}
                                  title="Lihat riwayat audit lengkap"
                                >
                                  <Eye size={12} />
                                </button>

                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ padding: '4px 6px', fontSize: 11, color: '#dc2626' }}
                                  onClick={() => handleDelete(item)}
                                  title="Hapus task"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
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
        )}

        {/* ── TAB 2: INTERCEPTOR SIMULATOR ── */}
        {activeTab === 'interceptor' && (
          <div style={{ maxWidth: 860, margin: '0 auto' }}>
            <div className="erp-card" style={{ padding: '20px 24px', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <Shield size={20} color="#2563eb" />
                <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                  Automated Event Interceptor & Action Guardrail Simulator
                </h3>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-sub)', lineHeight: 1.5, margin: 0 }}>
                Uji coba gerbang pengaman operasional PMS. Saat kasir/FO mengeksekusi aksi transaksi
                (misal Check-In, Check-Out, atau Settlement Folio), sistem memindai apakah terdapat follow-up wajib
                (<b>is_blocking = True</b>) yang masih belum diselesaikan.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 12, marginTop: 18, alignItems: 'flex-end' }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                    Nomor Reservasi Tamu:
                  </label>
                  <input
                    className="erp-input"
                    style={{ width: '100%', fontSize: 13, fontWeight: 700, textTransform: 'uppercase' }}
                    value={interceptorSim.reservation_id}
                    onChange={e => setInterceptorSim({ ...interceptorSim, reservation_id: e.target.value })}
                    placeholder="Contoh: RES-2026-909"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                    Aksi Transaksi yang Dieksekusi:
                  </label>
                  <select
                    className="erp-select"
                    style={{ width: '100%', fontSize: 13 }}
                    value={interceptorSim.event_type}
                    onChange={e => setInterceptorSim({ ...interceptorSim, event_type: e.target.value })}
                  >
                    <option value="CHECK_OUT">CHECK-OUT (Rilis Kunci & Folio)</option>
                    <option value="CHECK_IN">CHECK-IN (Registrasi Kamar)</option>
                    <option value="PAYMENT">PAYMENT (Posting Pembayaran)</option>
                    <option value="RESERVATION_EDIT">RESERVATION_EDIT (Ubah Booking)</option>
                    <option value="ROOM_MOVE">ROOM_MOVE (Mutasi Kamar)</option>
                  </select>
                </div>

                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  style={{ height: 38, padding: '0 20px', fontWeight: 800, background: '#2563eb', color: '#ffffff' }}
                  onClick={handleRunInterceptor}
                  disabled={simLoading}
                >
                  <Shield size={14} />
                  <span>{simLoading ? 'Mengevaluasi...' : 'Uji Gerbang Interceptor'}</span>
                </button>
              </div>

              {/* Quick Presets for Demo */}
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, color: 'var(--text-faint)', fontWeight: 600 }}>Contoh Data Uji Coba:</span>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ padding: '3px 8px', fontSize: 11 }}
                  onClick={() => setInterceptorSim({ reservation_id: 'RES-2026-909', event_type: 'CHECK_OUT' })}
                >
                  RES-2026-909 (Mr. Alexander Smith - Rm 305) &rarr; CHECK_OUT
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ padding: '3px 8px', fontSize: 11 }}
                  onClick={() => setInterceptorSim({ reservation_id: 'RES-2026-881', event_type: 'CHECK_IN' })}
                >
                  RES-2026-881 (Siti Rahmawati - Rm 204) &rarr; CHECK_IN
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ padding: '3px 8px', fontSize: 11 }}
                  onClick={() => setInterceptorSim({ reservation_id: 'RES-2026-754', event_type: 'CHECK_IN' })}
                >
                  RES-2026-754 (Michael Chen - Rm 412) &rarr; CHECK_IN
                </button>
              </div>
            </div>

            {/* Evaluation Result Banner */}
            {simResult && (
              <div style={{
                borderRadius: 10,
                border: simResult.blocked ? '2px solid #ef4444' : '2px solid #10b981',
                background: simResult.blocked ? '#fef2f2' : '#f0fdf4',
                padding: '20px 24px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.06)'
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                  <div style={{
                    width: 42,
                    height: 42,
                    borderRadius: '50%',
                    background: simResult.blocked ? '#dc2626' : '#16a34a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    flexShrink: 0
                  }}>
                    {simResult.blocked ? <Lock size={22} /> : <CheckCircle2 size={22} />}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <h4 style={{
                        fontSize: 16,
                        fontWeight: 900,
                        color: simResult.blocked ? '#991b1b' : '#14532d',
                        margin: 0
                      }}>
                        {simResult.blocked ? 'SISTEM MENOLAK AKSI OPERASIONAL' : 'TRANSAKSI DIIZINKAN (CLEAR)'}
                      </h4>
                      <span className="chip" style={{
                        background: simResult.blocked ? '#fee2e2' : '#dcfce7',
                        color: simResult.blocked ? '#b91c1c' : '#15803d',
                        fontWeight: 800,
                        fontSize: 11
                      }}>
                        {simResult.event_type}
                      </span>
                    </div>

                    <p style={{
                      fontSize: 13,
                      color: simResult.blocked ? '#7f1d1d' : '#166534',
                      marginTop: 6,
                      marginBottom: 14,
                      lineHeight: 1.4,
                      fontWeight: 600
                    }}>
                      {simResult.message}
                    </p>

                    {/* Pending Blocking Tasks List */}
                    {simResult.blocked && simResult.pending_tasks && simResult.pending_tasks.length > 0 && (
                      <div style={{ background: '#ffffff', borderRadius: 8, border: '1px solid #fecaca', padding: '12px 14px', marginBottom: 12 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 800, color: '#b91c1c', marginBottom: 8, textTransform: 'uppercase' }}>
                          Tugas Wajib yang Menahan Transaksi:
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {simResult.pending_tasks.map((task: any, idx: number) => (
                            <div key={idx} style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '8px 12px',
                              background: '#fef2f2',
                              borderRadius: 6,
                              borderLeft: '4px solid #ef4444'
                            }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontWeight: 800, fontSize: 12, color: '#991b1b' }}>
                                    [{task.type}]
                                  </span>
                                  <span style={{ fontWeight: 600, fontSize: 12, color: '#1e293b' }}>
                                    {task.instruction}
                                  </span>
                                </div>
                                <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 2 }}>
                                  Kamar: <b>{task.room_number}</b> &middot; Dibuat oleh: {task.created_by}
                                </div>
                              </div>

                              <button
                                type="button"
                                className="erp-btn"
                                style={{
                                  background: '#10b981',
                                  color: '#ffffff',
                                  fontWeight: 800,
                                  fontSize: 11,
                                  padding: '4px 10px',
                                  borderRadius: 4,
                                  border: 'none'
                                }}
                                onClick={() => {
                                  const fullItem = followUps.find(f => f.id === task.id);
                                  if (fullItem) handleOpenResolve(fullItem);
                                  else notify('Silakan buka tab Antrean Operasional untuk menyelesaikan tugas.', false);
                                }}
                              >
                                Selesaikan Sekarang &rarr;
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Soft Reminders List (if any) */}
                    {simResult.soft_reminders && simResult.soft_reminders.length > 0 && (
                      <div style={{ background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', padding: '10px 14px' }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                          Catatan Tambahan (Soft Reminder):
                        </div>
                        {simResult.soft_reminders.map((s: any, idx: number) => (
                          <div key={idx} style={{ fontSize: 11.5, color: '#334155', marginTop: 2 }}>
                            &bull; <b>{s.type}:</b> {s.instruction}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: MASTER KATALOG FOLLOW-UP TYPES ── */}
        {activeTab === 'types' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>
                  Master Katalog Tipe & Kategori Follow Up
                </h3>
                <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: '2px 0 0' }}>
                  Konfigurasi warna penanda visual, alias kode singkat, dan deskripsi SOP per kategori.
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleOpenNewType}
                  style={{ background: '#2563eb', color: '#ffffff', fontWeight: 700 }}
                >
                  <Plus size={14} /> Tambah Tipe Baru
                </button>
              </div>
            </div>

            <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>Warna</th>
                    <th style={{ width: 100 }}>Alias / Kode</th>
                    <th style={{ width: 220 }}>Nama Kategori</th>
                    <th>Deskripsi & SOP Petunjuk</th>
                    <th style={{ width: 110, textAlign: 'center' }}>Tugas Aktif</th>
                    <th style={{ width: 90 }}>Status</th>
                    <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {types.map(t => (
                    <tr key={t.id}>
                      <td>
                        <div style={{
                          width: 24,
                          height: 24,
                          borderRadius: 6,
                          background: t.hex_color || '#3b82f6',
                          border: '1px solid rgba(0,0,0,0.12)',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.06)'
                        }} />
                      </td>
                      <td>
                        <span style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: 12, color: '#1d4ed8' }}>
                          {t.alias || t.code}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                          {t.name}
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>
                          Code: {t.code}
                        </div>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                        {t.description || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{
                          background: (t.active_tasks_count || 0) > 0 ? '#fee2e2' : 'var(--bg-sub, #f1f5f9)',
                          color: (t.active_tasks_count || 0) > 0 ? '#b91c1c' : 'var(--text-sub)',
                          fontWeight: 700,
                          fontSize: 11,
                          padding: '2px 8px',
                          borderRadius: 10
                        }}>
                          {t.active_tasks_count || 0} Tugas
                        </span>
                      </td>
                      <td>
                        <span style={{
                          display: 'inline-block',
                          padding: '2px 7px',
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          background: t.is_active ? '#dcfce7' : '#f1f5f9',
                          color: t.is_active ? '#15803d' : '#64748b'
                        }}>
                          {t.is_active ? 'Aktif' : 'Non-Aktif'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ padding: '4px 6px' }}
                            onClick={() => handleOpenEditType(t)}
                            title="Edit Tipe"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ padding: '4px 6px', color: '#dc2626' }}
                            onClick={() => handleDeleteType(t)}
                            title="Hapus Tipe"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── TAB 4: DDL POSTGRESQL SCHEMA ── */}
        {activeTab === 'ddl' && (
          <div style={{ maxWidth: 960, margin: '0 auto' }}>
            <div className="erp-card" style={{ padding: '20px 24px', marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                    Skema Database PostgreSQL DDL
                  </h3>
                  <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: '2px 0 0' }}>
                    Struktur tabel master follow_up_types, operational_follow_ups, dan indexing performa antrean.
                  </p>
                </div>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={copyDDL}
                  style={{ background: '#2563eb', color: '#ffffff', fontWeight: 700 }}
                >
                  <Copy size={14} /> Salin SQL DDL
                </button>
              </div>

              <pre style={{
                background: '#0f172a',
                color: '#e2e8f0',
                padding: '16px 20px',
                borderRadius: 8,
                fontSize: 12,
                fontFamily: 'monospace',
                overflowX: 'auto',
                lineHeight: 1.5
              }}>
                {ddlSql}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* ── MODAL 1: BUAT FOLLOW UP BARU ── */}
      {showCreateModal && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 640, width: '95%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={16} color="#2563eb" />
                <span>Buat Pengingat & Follow-Up Operasional Baru</span>
              </div>
              <button 
                type="button"
                className="erp-btn" 
                style={{ width: 32, height: 32, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onClick={() => setShowCreateModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveFollowUp}>
              <div className="erp-modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nomor Reservasi Tamu *</label>
                    <input
                      className="erp-input"
                      style={{ fontWeight: 700, textTransform: 'uppercase' }}
                      value={createForm.reservation_id}
                      onChange={e => setCreateForm({ ...createForm, reservation_id: e.target.value })}
                      placeholder="Contoh: RES-2026-909"
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Nomor Kamar (Opsional)</label>
                    <input
                      className="erp-input"
                      value={createForm.room_number}
                      onChange={e => setCreateForm({ ...createForm, room_number: e.target.value })}
                      placeholder="Contoh: 305"
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Lengkap Tamu *</label>
                  <input
                    className="erp-input"
                    value={createForm.guest_name}
                    onChange={e => setCreateForm({ ...createForm, guest_name: e.target.value })}
                    placeholder="Contoh: Mr. Alexander Smith"
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Kategori / Tipe Follow Up *</label>
                    <select
                      className="erp-select"
                      value={createForm.follow_up_type_id}
                      onChange={e => setCreateForm({ ...createForm, follow_up_type_id: e.target.value })}
                    >
                      {types.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.alias || t.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Tingkat Prioritas</label>
                    <select
                      className="erp-select"
                      value={createForm.priority}
                      onChange={e => setCreateForm({ ...createForm, priority: e.target.value })}
                    >
                      <option value="LOW">LOW (Rendah)</option>
                      <option value="NORMAL">NORMAL (Standar)</option>
                      <option value="HIGH">HIGH (Tinggi)</option>
                      <option value="URGENT">URGENT (Kritis / Segera)</option>
                    </select>
                  </div>
                </div>

                {/* Hard Blocking Switch */}
                <div style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  border: createForm.is_blocking ? '1px solid #fecaca' : '1px solid #bfdbfe',
                  background: createForm.is_blocking ? '#fef2f2' : '#eff6ff',
                  marginBottom: 14
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {createForm.is_blocking ? <Lock size={18} color="#dc2626" /> : <Unlock size={18} color="#2563eb" />}
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 13, color: createForm.is_blocking ? '#991b1b' : '#1e40af' }}>
                          {createForm.is_blocking ? 'Hard Blocking (Wajib Selesai)' : 'Soft Reminder (Hanya Informasi)'}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                          {createForm.is_blocking 
                            ? 'Sistem akan menahan/mengunci transaksi tamu sampai tugas berstatus Resolved.'
                            : 'Staf front desk dapat melanjutkan transaksi dengan pop-up peringatan.'
                          }
                        </div>
                      </div>
                    </div>

                    <input
                      type="checkbox"
                      style={{ width: 18, height: 18, cursor: 'pointer' }}
                      checked={createForm.is_blocking}
                      onChange={e => setCreateForm({ ...createForm, is_blocking: e.target.checked })}
                    />
                  </div>
                </div>

                {/* Trigger Events Checkpoints */}
                <div className="erp-field">
                  <label className="erp-label">
                    Pemicu Gerbang Transaksi (Trigger Checkpoints) *
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8, marginTop: 4 }}>
                    {TRIGGER_EVENTS_LIST.map(trig => {
                      const isChecked = createForm.trigger_events.includes(trig.id);
                      return (
                        <label
                          key={trig.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '8px 10px',
                            borderRadius: 6,
                            border: isChecked ? '1px solid #2563eb' : '1px solid var(--border-color)',
                            background: isChecked ? '#eff6ff' : 'var(--bg-card)',
                            cursor: 'pointer',
                            fontSize: 12
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={e => {
                              if (e.target.checked) {
                                setCreateForm({ ...createForm, trigger_events: [...createForm.trigger_events, trig.id] });
                              } else {
                                setCreateForm({ ...createForm, trigger_events: createForm.trigger_events.filter(t => t !== trig.id) });
                              }
                            }}
                          />
                          <span style={{ fontWeight: isChecked ? 700 : 500 }}>{trig.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Target Shift Operasional</label>
                    <select
                      className="erp-select"
                      value={createForm.target_shift}
                      onChange={e => setCreateForm({ ...createForm, target_shift: e.target.value })}
                    >
                      <option value="ALL">Semua Shift</option>
                      <option value="MORNING">Pagi (Morning)</option>
                      <option value="EVENING">Siang/Sore (Evening)</option>
                      <option value="NIGHT">Malam (Night)</option>
                      <option value="NIGHT_AUDIT">Night Audit</option>
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Tanggal Jatuh Tempo</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={createForm.due_date}
                      onChange={e => setCreateForm({ ...createForm, due_date: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Instruksi Tindak Lanjut *</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    style={{ width: '100%', fontSize: 12.5 }}
                    placeholder="Tuliskan detail catatan tindakan yang wajib dilakukan staf..."
                    value={createForm.instruction}
                    onChange={e => setCreateForm({ ...createForm, instruction: e.target.value })}
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Staf Pencatat</label>
                  <input
                    className="erp-input"
                    value={createForm.created_by_staff}
                    onChange={e => setCreateForm({ ...createForm, created_by_staff: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setShowCreateModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ background: '#2563eb', color: '#ffffff', fontWeight: 700 }}>
                  Simpan ke Antrean
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 2: SELESAIKAN (RESOLVE) FOLLOW UP ── */}
      {showResolveModal && selectedTask && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 520, width: '95%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={18} color="#10b981" />
                <span>Selesaikan Follow-Up & Buka Kunci Transaksi</span>
              </div>
              <button 
                type="button"
                className="erp-btn" 
                style={{ width: 32, height: 32, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onClick={() => setShowResolveModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleConfirmResolve}>
              <div className="erp-modal-body">
                {/* Task Context Card */}
                <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 800, fontSize: 12, color: '#1d4ed8' }}>
                      {selectedTask.follow_up_no} &middot; Rm {selectedTask.room_number || '-'}
                    </span>
                    <span style={{ fontWeight: 700, fontSize: 11, color: '#dc2626' }}>
                      {selectedTask.priority}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)', marginTop: 4 }}>
                    {selectedTask.guest_name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 4, lineHeight: 1.4 }}>
                    "{selectedTask.instruction}"
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Staf Pelaksana / Kasir *</label>
                  <input
                    className="erp-input"
                    value={resolveForm.resolved_by_staff}
                    onChange={e => setResolveForm({ ...resolveForm, resolved_by_staff: e.target.value })}
                    placeholder="Contoh: Cashier_Siti"
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Catatan Tindakan Perbaikan (Resolution Remarks) *</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    style={{ width: '100%', fontSize: 12.5 }}
                    placeholder="Contoh: Slip CC telah ditandatangani dan diarsipkan ke amplop folio tamu."
                    value={resolveForm.resolution_remarks}
                    onChange={e => setResolveForm({ ...resolveForm, resolution_remarks: e.target.value })}
                    required
                  />
                </div>

                <div style={{ fontSize: 11.5, color: '#047857', background: '#ecfdf5', padding: '8px 12px', borderRadius: 6, fontWeight: 600 }}>
                  ✓ Menyelesaikan tugas ini akan otomatis menghapus status blocking pada saat proses Check-Out atau Payment.
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setShowResolveModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn" style={{ background: '#10b981', color: '#ffffff', fontWeight: 800 }}>
                  <Check size={14} /> Konfirmasi Selesai & Buka Kunci
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL 3: DETAIL RIWAYAT AUDIT ── */}
      {showDetailModal && selectedTask && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 540, width: '95%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Eye size={18} color="#2563eb" />
                <span>Detail & Audit Trail Follow Up</span>
              </div>
              <button 
                type="button"
                className="erp-btn" 
                style={{ width: 32, height: 32, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onClick={() => setShowDetailModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Nomor Record</div>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>{selectedTask.follow_up_no}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Nomor Reservasi</div>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>{selectedTask.reservation_id}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Nama Tamu</div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{selectedTask.guest_name}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Kamar / Folio</div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>Rm {selectedTask.room_number || '-'} &middot; {selectedTask.folio_no || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Kategori & Warna</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: selectedTask.color }} />
                    <span>{selectedTask.type}</span>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Tingkat Guardrail</div>
                  <div style={{ fontWeight: 800, fontSize: 12, color: selectedTask.is_blocking ? '#dc2626' : '#2563eb' }}>
                    {selectedTask.is_blocking ? 'HARD BLOCKING (Wajib)' : 'Soft Reminder'}
                  </div>
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 4 }}>Instruksi Tugas:</div>
                <div style={{ fontSize: 13, color: 'var(--text-main)', lineHeight: 1.4 }}>{selectedTask.instruction}</div>
              </div>

              {/* Audit Timeline */}
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--text-sub)', marginBottom: 8, textTransform: 'uppercase' }}>
                  Audit Trail Staf:
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-sub)' }}>Dibuat Oleh:</span>
                    <span style={{ fontWeight: 600 }}>{selectedTask.created_by} ({selectedTask.created_at ? selectedTask.created_at.slice(0, 16).replace('T', ' ') : '-'})</span>
                  </div>

                  {selectedTask.resolved_by && (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#15803d' }}>
                        <span>Diselesaikan Oleh:</span>
                        <span style={{ fontWeight: 700 }}>{selectedTask.resolved_by} ({selectedTask.resolved_at ? selectedTask.resolved_at.slice(0, 16).replace('T', ' ') : '-'})</span>
                      </div>
                      <div style={{ background: '#ecfdf5', padding: '8px 10px', borderRadius: 6, fontSize: 11.5, color: '#065f46' }}>
                        <b>Catatan Perbaikan:</b> {selectedTask.resolution_remarks}
                      </div>
                    </>
                  )}

                  {selectedTask.dismissed_by && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}>
                      <span>Diarsipkan Oleh:</span>
                      <span style={{ fontWeight: 600 }}>{selectedTask.dismissed_by}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="erp-btn" onClick={() => setShowDetailModal(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 4: TAMBAH / EDIT MASTER TYPE ── */}
      {showTypeModal && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 500, width: '95%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 15 }}>
                {isEditingType ? 'Edit Master Tipe Follow-Up' : 'Tambah Master Tipe Follow-Up Baru'}
              </div>
              <button 
                type="button"
                className="erp-btn" 
                style={{ width: 32, height: 32, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onClick={() => setShowTypeModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveType}>
              <div className="erp-modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div className="erp-field">
                    <label className="erp-label">Kode Singkat (Code) *</label>
                    <input
                      className="erp-input"
                      style={{ fontWeight: 700, textTransform: 'uppercase' }}
                      value={typeForm.code}
                      onChange={e => setTypeForm({ ...typeForm, code: e.target.value })}
                      placeholder="Misal: PAYMENT"
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Alias</label>
                    <input
                      className="erp-input"
                      style={{ fontWeight: 700, textTransform: 'uppercase' }}
                      value={typeForm.alias}
                      onChange={e => setTypeForm({ ...typeForm, alias: e.target.value })}
                      placeholder="Misal: PAY"
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Kategori *</label>
                  <input
                    className="erp-input"
                    value={typeForm.name}
                    onChange={e => setTypeForm({ ...typeForm, name: e.target.value })}
                    placeholder="Misal: Payment & Deposit"
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div className="erp-field">
                    <label className="erp-label">Warna Penanda (Hex)</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="color"
                        style={{ width: 36, height: 36, padding: 0, border: 'none', borderRadius: 4, cursor: 'pointer' }}
                        value={typeForm.hex_color}
                        onChange={e => setTypeForm({ ...typeForm, hex_color: e.target.value })}
                      />
                      <input
                        className="erp-input"
                        style={{ width: '100%', fontWeight: 700 }}
                        value={typeForm.hex_color}
                        onChange={e => setTypeForm({ ...typeForm, hex_color: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Urutan Sortir</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={typeForm.sort_order}
                      onChange={e => setTypeForm({ ...typeForm, sort_order: parseInt(e.target.value, 10) || 0 })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi & SOP</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={typeForm.description}
                    onChange={e => setTypeForm({ ...typeForm, description: e.target.value })}
                    placeholder="Instruksi SOP standar ketika kategori ini digunakan..."
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
                  <input
                    type="checkbox"
                    id="type_active"
                    style={{ width: 16, height: 16 }}
                    checked={typeForm.is_active}
                    onChange={e => setTypeForm({ ...typeForm, is_active: e.target.checked })}
                  />
                  <label htmlFor="type_active" style={{ fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                    Status Aktif (Ditampilkan di pilihan front desk)
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setShowTypeModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ background: '#2563eb', color: '#ffffff', fontWeight: 700 }}>
                  Simpan Tipe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
