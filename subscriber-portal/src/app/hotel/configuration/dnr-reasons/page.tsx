'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldAlert, AlertTriangle, CheckCircle, Plus, RefreshCw,
  Edit2, Trash2, X, Search, Play,
  UserX, ShieldCheck, FileText, Lock, Unlock,
  Sparkles, AlertCircle
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface DNRReasonItem {
  id: string;
  alias: string;
  code: string;
  name: string;
  title: string;
  severity_level: 'STRICT_BLOCK' | 'WARNING';
  severity: string;
  description: string;
  is_active: boolean;
  blacklisted_guests_count: number;
  created_at?: string;
  updated_at?: string;
}

interface GuestDNRRecordItem {
  id: string;
  record_id: string;
  guest_name: string;
  id_card_number: string;
  phone: string;
  email: string;
  reason_alias: string;
  reason_name: string;
  severity_level: string;
  incident_date: string;
  reported_by_staff: string;
  police_report_ref?: string;
  notes: string;
  is_cleared: boolean;
  cleared_by?: string;
  cleared_at?: string;
  cleared_reason?: string;
  created_at?: string;
}

interface EvaluationResult {
  status: 'APPROVED' | 'BLOCKED' | 'REQUIRES_OVERRIDE' | 'OVERRIDDEN_BY_MANAGER';
  can_proceed: boolean;
  severity?: string | null;
  reason_name?: string | null;
  alias?: string | null;
  incident_date?: string | null;
  notes?: string | null;
  police_report_ref?: string | null;
  match_criteria?: string[];
  matched_record?: any;
  override_details?: {
    manager_token: string;
    justification: string;
  };
  message: string;
}

export default function DNRManagementPage() {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'REASONS' | 'GUESTS' | 'INTERCEPTOR'>('REASONS');
  const [reasons, setReasons] = useState<DNRReasonItem[]>([]);
  const [guests, setGuests] = useState<GuestDNRRecordItem[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Filters
  const [searchReason, setSearchReason] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('ALL');
  const [searchGuest, setSearchGuest] = useState('');
  const [filterGuestStatus, setFilterGuestStatus] = useState('all');

  // Modal State: Master Reason Create / Edit
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [isEditingReason, setIsEditingReason] = useState(false);
  const [editingReasonId, setEditingReasonId] = useState<string | null>(null);
  const [reasonFormData, setReasonFormData] = useState({
    alias: '',
    name: '',
    severity_level: 'STRICT_BLOCK' as 'STRICT_BLOCK' | 'WARNING',
    description: '',
    is_active: true,
  });
  const [savingReason, setSavingReason] = useState(false);

  // Modal State: Blacklist Guest
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [guestFormData, setGuestFormData] = useState({
    guest_name: '',
    id_card_number: '',
    phone: '',
    email: '',
    reason_alias: 'SI',
    incident_date: new Date().toISOString().split('T')[0],
    reported_by_staff: '',
    police_report_ref: '',
    notes: '',
  });
  const [savingGuest, setSavingGuest] = useState(false);

  // Modal State: Clear Guest (Pemutihan)
  const [showClearModal, setShowClearModal] = useState(false);
  const [selectedGuestForClear, setSelectedGuestForClear] = useState<GuestDNRRecordItem | null>(null);
  const [clearReasonText, setClearReasonText] = useState('');
  const [clearingGuest, setClearingGuest] = useState(false);

  // Modal State: Detail Kronologi Tamu
  const [detailGuest, setDetailGuest] = useState<GuestDNRRecordItem | null>(null);

  // Simulator / Interceptor State
  const [simName, setSimName] = useState('');
  const [simIdCard, setSimIdCard] = useState('');
  const [simPhone, setSimPhone] = useState('');
  const [simEmail, setSimEmail] = useState('');
  const [simToken, setSimToken] = useState('');
  const [simJustification, setSimJustification] = useState('');
  const [simEvaluating, setSimEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<EvaluationResult | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const showNotification = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // Fetch Master Reasons & Stats
  const fetchReasons = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/dnr-reasons');
      if (res && res.data) {
        setReasons(res.data);
        setStats(res.stats);
      }
    } catch (err: any) {
      console.error('Error loading DNR reasons:', err);
    }
  }, []);

  // Fetch Blacklisted Guests
  const fetchGuests = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/dnr-reasons/guests/all');
      if (Array.isArray(res)) {
        setGuests(res);
      }
    } catch (err: any) {
      console.error('Error loading blacklisted guests:', err);
    }
  }, []);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchReasons(), fetchGuests()]);
    setLoading(false);
  }, [fetchReasons, fetchGuests]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Filtered Reasons
  const filteredReasons = useMemo(() => {
    return reasons.filter(r => {
      if (filterSeverity !== 'ALL' && r.severity_level !== filterSeverity) return false;
      if (searchReason.trim()) {
        const q = searchReason.toLowerCase();
        const mAlias = r.alias.toLowerCase().includes(q);
        const mName = r.name.toLowerCase().includes(q);
        const mDesc = (r.description || '').toLowerCase().includes(q);
        if (!mAlias && !mName && !mDesc) return false;
      }
      return true;
    });
  }, [reasons, filterSeverity, searchReason]);

  // Filtered Guests
  const filteredGuests = useMemo(() => {
    return guests.filter(g => {
      if (filterGuestStatus === 'active' && g.is_cleared) return false;
      if (filterGuestStatus === 'cleared' && !g.is_cleared) return false;
      if (searchGuest.trim()) {
        const q = searchGuest.toLowerCase();
        const mName = g.guest_name.toLowerCase().includes(q);
        const mId = g.id_card_number.toLowerCase().includes(q);
        const mPhone = (g.phone || '').toLowerCase().includes(q);
        const mAlias = g.reason_alias.toLowerCase().includes(q);
        const mNotes = (g.notes || '').toLowerCase().includes(q);
        if (!mName && !mId && !mPhone && !mAlias && !mNotes) return false;
      }
      return true;
    });
  }, [guests, filterGuestStatus, searchGuest]);

  // Open Create Reason Modal
  const handleOpenCreateReason = () => {
    setIsEditingReason(false);
    setEditingReasonId(null);
    setReasonFormData({
      alias: '',
      name: '',
      severity_level: 'STRICT_BLOCK',
      description: '',
      is_active: true,
    });
    setShowReasonModal(true);
  };

  // Open Edit Reason Modal
  const handleOpenEditReason = (item: DNRReasonItem) => {
    setIsEditingReason(true);
    setEditingReasonId(item.id);
    setReasonFormData({
      alias: item.alias,
      name: item.name,
      severity_level: item.severity_level,
      description: item.description || '',
      is_active: item.is_active,
    });
    setShowReasonModal(true);
  };

  // Save Reason
  const handleSaveReason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonFormData.alias.trim() || !reasonFormData.name.trim()) {
      showNotification('Alias dan Nama Alasan wajib diisi!', false);
      return;
    }

    setSavingReason(true);
    try {
      const payload = {
        ...reasonFormData,
        alias: reasonFormData.alias.trim().toUpperCase(),
        code: reasonFormData.alias.trim().toUpperCase(),
      };

      if (isEditingReason && editingReasonId) {
        await api.put(`/hotel-config/dnr-reasons/${editingReasonId}`, payload);
        showNotification(`Alasan DNR '${payload.name}' berhasil diperbarui!`);
      } else {
        await api.post('/hotel-config/dnr-reasons', payload);
        showNotification(`Alasan DNR baru '${payload.name}' berhasil ditambahkan!`);
      }
      setShowReasonModal(false);
      fetchReasons();
    } catch (err: any) {
      console.error('Error saving reason:', err);
      showNotification(err.response?.data?.detail || err.message || 'Gagal menyimpan data', false);
    } finally {
      setSavingReason(false);
    }
  };

  // Delete Reason
  const handleDeleteReason = async (id: string, name: string) => {
    if (!confirm(`Hapus alasan DNR '${name}'?`)) return;
    try {
      await api.delete(`/hotel-config/dnr-reasons/${id}`);
      showNotification(`Alasan '${name}' berhasil dihapus.`);
      fetchReasons();
    } catch (err: any) {
      showNotification(err.response?.data?.detail || err.message || 'Gagal menghapus alasan', false);
    }
  };

  // Save Blacklisted Guest
  const handleSaveGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestFormData.guest_name.trim() || !guestFormData.id_card_number.trim()) {
      showNotification('Nama Tamu dan Nomor KTP/Paspor wajib diisi!', false);
      return;
    }

    setSavingGuest(true);
    try {
      await api.post('/hotel-config/dnr-reasons/guests', guestFormData);
      showNotification(`Tamu '${guestFormData.guest_name}' berhasil ditambahkan ke daftar blacklist!`);
      setShowGuestModal(false);
      fetchAllData();
    } catch (err: any) {
      console.error('Error blacklisting guest:', err);
      showNotification(err.response?.data?.detail || err.message || 'Gagal menambahkan tamu ke blacklist', false);
    } finally {
      setSavingGuest(false);
    }
  };

  // Clear Guest (Pemutihan)
  const handleConfirmClearGuest = async () => {
    if (!selectedGuestForClear) return;
    if (!clearReasonText.trim()) {
      showNotification('Alasan pemutihan blacklist wajib dicatat!', false);
      return;
    }

    setClearingGuest(true);
    try {
      await api.put(`/hotel-config/dnr-reasons/guests/${selectedGuestForClear.id}/clear`, {
        cleared_by: 'Duty Manager on Duty',
        cleared_reason: clearReasonText.trim(),
      });
      showNotification(`Status blacklist tamu '${selectedGuestForClear.guest_name}' telah diputihkan.`);
      setShowClearModal(false);
      setSelectedGuestForClear(null);
      setClearReasonText('');
      fetchAllData();
    } catch (err: any) {
      showNotification(err.response?.data?.detail || err.message || 'Gagal memutihkan tamu', false);
    } finally {
      setClearingGuest(false);
    }
  };

  // Delete Guest Blacklist Record
  const handleDeleteGuest = async (id: string, name: string) => {
    if (!confirm(`Hapus catatan blacklist tamu '${name}' secara permanen?`)) return;
    try {
      await api.delete(`/hotel-config/dnr-reasons/guests/${id}`);
      showNotification(`Catatan blacklist '${name}' berhasil dihapus.`);
      fetchGuests();
      fetchReasons();
    } catch (err: any) {
      showNotification(err.response?.data?.detail || err.message || 'Gagal menghapus data', false);
    }
  };

  // Execute Evaluator Simulator
  const handleEvaluateGuest = async () => {
    if (!simName.trim() && !simIdCard.trim() && !simPhone.trim() && !simEmail.trim()) {
      showNotification('Masukkan minimal salah satu identitas tamu (Nama, KTP, atau No HP)!', false);
      return;
    }

    setSimEvaluating(true);
    setEvalResult(null);
    try {
      const res = await api.post('/hotel-config/dnr-reasons/evaluate', {
        guest_name: simName.trim(),
        id_card_number: simIdCard.trim() || null,
        phone: simPhone.trim() || null,
        email: simEmail.trim() || null,
        manager_auth_token: simToken.trim() || null,
        justification_notes: simJustification.trim() || null,
      });
      setEvalResult(res);
      showNotification('Evaluasi interceptor selesai.');
    } catch (err: any) {
      showNotification(err.response?.data?.detail || err.message || 'Gagal evaluasi tamu', false);
    } finally {
      setSimEvaluating(false);
    }
  };

  // Quick Preset for Simulator
  const setPreset = (type: 'CLEAN' | 'STRICT' | 'WARNING') => {
    setEvalResult(null);
    setSimToken('');
    setSimJustification('');
    if (type === 'CLEAN') {
      setSimName('Ahmad Fauzi');
      setSimIdCard('3201999999990001');
      setSimPhone('081211112222');
      setSimEmail('ahmad.fauzi@example.com');
    } else if (type === 'STRICT') {
      setSimName('John Doe');
      setSimIdCard('3201123456780001');
      setSimPhone('08123456789');
      setSimEmail('johndoe.guest@example.com');
    } else if (type === 'WARNING') {
      setSimName('Hendra Wijaya');
      setSimIdCard('3171098765430002');
      setSimPhone('08198765432');
      setSimEmail('hendra.w@example.com');
    }
  };

  // Seed Default
  const handleSeedDefault = async () => {
    if (!confirm('Muat dan tambahkan daftar alasan DNR baseline serta sampel rekam jejak tamu blacklist?')) return;
    setLoading(true);
    try {
      const res = await api.post('/hotel-config/dnr-reasons/seed-default', {});
      showNotification(res.message || 'Data baseline DNR berhasil disemai!');
      fetchAllData();
    } catch (err: any) {
      showNotification('Gagal menyemai data: ' + err.message, false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="erp-page" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <LoadingOverlay loading={loading} text="Memuat konfigurasi DNR & Blacklist..." />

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
            gap: 10,
            padding: '12px 18px',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            backgroundColor: toast.ok ? 'var(--brand)' : '#EF4444',
            color: '#FFFFFF',
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Pinned Topbar (Sticky Top Flush) */}
      <div
        className="erp-topbar"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          margin: 0,
          flexShrink: 0
        }}
      >
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#EF4444'
            }}>
              <ShieldAlert size={18} />
            </div>
            <span>DNR (Do Not Rent) &amp; Blacklist Management</span>
          </div>
          <div className="erp-topbar-sub">
            Security barrier, daftar hitam tamu bermasalah &amp; interceptor check-in
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchAllData}
            title="Refresh Data"
            aria-label="Refresh Data"
          >
            <RefreshCw size={15} />
          </button>
          <button
            type="button"
            className="erp-btn-icon"
            style={{ color: '#EF4444' }}
            onClick={() => {
              setActiveTab('INTERCEPTOR');
              setPreset('STRICT');
            }}
            title="Uji Interceptor Check-In"
            aria-label="Uji Interceptor Check-In"
          >
            <Play size={15} />
          </button>
          {reasons.length === 0 && (
            <button
              type="button"
              className="erp-btn-icon"
              onClick={handleSeedDefault}
              title="Seed Default Data"
              aria-label="Seed Default Data"
            >
              <Sparkles size={15} />
            </button>
          )}
          {activeTab === 'REASONS' ? (
            <button className="erp-btn erp-btn-primary" onClick={handleOpenCreateReason} title="Tambah Alasan DNR">
              <Plus size={14} /> Tambah Alasan DNR
            </button>
          ) : (
            <button
              className="erp-btn erp-btn-primary"
              style={{ backgroundColor: '#EF4444', borderColor: '#EF4444' }}
              onClick={() => {
                setGuestFormData({
                  guest_name: '',
                  id_card_number: '',
                  phone: '',
                  email: '',
                  reason_alias: reasons[0]?.alias || 'SI',
                  incident_date: new Date().toISOString().split('T')[0],
                  reported_by_staff: '',
                  police_report_ref: '',
                  notes: '',
                });
                setShowGuestModal(true);
              }}
              title="Blacklist Tamu Baru"
            >
              <UserX size={14} /> Blacklist Tamu Baru
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto' }}>
        {/* KPI Strip */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 14,
          marginBottom: 16
        }}>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Master Alasan DNR
              </span>
              <ShieldAlert size={16} color="var(--brand)" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              {stats?.total_reasons ?? reasons.length} Kategori
            </div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>
              Katalog Alasan Penolakan
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Strict Block (Tolak Total)
              </span>
              <Lock size={16} color="#EF4444" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#EF4444', marginTop: 4 }}>
              {stats?.strict_block_reasons ?? reasons.filter(r => r.severity_level === 'STRICT_BLOCK').length} Kategori
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Ditolak permanen tanpa opsi override
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Warning (Perlu Override)
              </span>
              <AlertTriangle size={16} color="#F59E0B" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#F59E0B', marginTop: 4 }}>
              {stats?.warning_reasons ?? reasons.filter(r => r.severity_level === 'WARNING').length} Kategori
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Dapat dibuka dengan izin Manager
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Tamu Blacklist Aktif
              </span>
              <UserX size={16} color="#DC2626" />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#DC2626', marginTop: 4 }}>
              {stats?.active_blacklist_count ?? guests.filter(g => !g.is_cleared).length} Orang
            </div>
            <div style={{ fontSize: 11, color: '#10B981', marginTop: 2, fontWeight: 600 }}>
              {stats?.cleared_blacklist_count ?? guests.filter(g => g.is_cleared).length} Tamu Telah Diputihkan
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
          <button
            className={`erp-btn ${activeTab === 'REASONS' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('REASONS')}
            style={{ fontSize: 12, padding: '6px 16px' }}
          >
            <ShieldAlert size={14} /> Master Alasan DNR ({reasons.length})
          </button>
          <button
            className={`erp-btn ${activeTab === 'GUESTS' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('GUESTS')}
            style={{ fontSize: 12, padding: '6px 16px' }}
          >
            <UserX size={14} /> Daftar Tamu Blacklist ({guests.length})
          </button>
          <button
            className={`erp-btn ${activeTab === 'INTERCEPTOR' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('INTERCEPTOR')}
            style={{ fontSize: 12, padding: '6px 16px', borderColor: '#EF4444' }}
          >
            <Play size={14} /> Pre-Booking &amp; Check-In Interceptor
          </button>
        </div>

        {/* TAB 1: MASTER REASONS */}
        {activeTab === 'REASONS' && (
          <div>
            <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input
                  className="erp-input"
                  style={{ paddingLeft: 36, fontSize: 12 }}
                  placeholder="Cari berdasarkan Alias (MB, MNP), Nama Alasan, atau Deskripsi..."
                  value={searchReason}
                  onChange={e => setSearchReason(e.target.value)}
                />
              </div>

              <select
                className="erp-select"
                style={{ width: 180, fontSize: 12 }}
                value={filterSeverity}
                onChange={e => setFilterSeverity(e.target.value)}
              >
                <option value="ALL">Semua Tingkat Bahaya</option>
                <option value="STRICT_BLOCK">STRICT_BLOCK (Tolak Total)</option>
                <option value="WARNING">WARNING (Bisa Override)</option>
              </select>
            </div>

            <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ minWidth: 260 }}>Alasan DNR &amp; SOP Tindak Lanjut</th>
                    <th style={{ width: 160 }}>Severity Level</th>
                    <th style={{ width: 140, textAlign: 'center' }}>Tamu Terkena</th>
                    <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                    <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReasons.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                        Tidak ada alasan DNR yang cocok.
                      </td>
                    </tr>
                  ) : (
                    filteredReasons.map(r => (
                      <tr key={r.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                              fontFamily: 'monospace',
                              backgroundColor: r.severity_level === 'STRICT_BLOCK' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                              color: r.severity_level === 'STRICT_BLOCK' ? '#EF4444' : '#F59E0B',
                              border: `1px solid ${r.severity_level === 'STRICT_BLOCK' ? 'rgba(239, 68, 68, 0.25)' : 'rgba(245, 158, 11, 0.25)'}`,
                              flexShrink: 0
                            }}>
                              {r.alias || r.code}
                            </span>
                            <span style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 13 }}>
                              {r.name || r.title}
                            </span>
                          </div>
                          {r.description && (
                            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4, lineHeight: 1.4 }}>
                              {r.description}
                            </div>
                          )}
                        </td>
                        <td>
                          {r.severity_level === 'STRICT_BLOCK' ? (
                            <span className="chip chip-danger" style={{ fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Lock size={10} /> STRICT_BLOCK
                            </span>
                          ) : (
                            <span className="chip chip-warning" style={{ fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <AlertTriangle size={10} /> WARNING
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: r.blacklisted_guests_count > 0 ? '#EF4444' : 'var(--text-sub)'
                          }}>
                            {r.blacklisted_guests_count} Tamu
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`chip ${r.is_active ? 'chip-success' : 'chip-danger'}`}>
                            {r.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              onClick={() => handleOpenEditReason(r)}
                              title="Edit Alasan"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              className="erp-btn-icon"
                              style={{ color: '#EF4444' }}
                              onClick={() => handleDeleteReason(r.id, r.name || r.title)}
                              title="Hapus Alasan"
                            >
                              <Trash2 size={13} />
                            </button>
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

        {/* TAB 2: BLACKLISTED GUESTS */}
        {activeTab === 'GUESTS' && (
          <div>
            <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input
                  className="erp-input"
                  style={{ paddingLeft: 36, fontSize: 12 }}
                  placeholder="Cari berdasarkan Nama Tamu, Nomor KTP, Telepon, atau Catatan Insiden..."
                  value={searchGuest}
                  onChange={e => setSearchGuest(e.target.value)}
                />
              </div>

              <select
                className="erp-select"
                style={{ width: 170, fontSize: 12 }}
                value={filterGuestStatus}
                onChange={e => setFilterGuestStatus(e.target.value)}
              >
                <option value="all">Semua Status</option>
                <option value="active">Hanya Aktif Diblokir</option>
                <option value="cleared">Telah Diputihkan</option>
              </select>
            </div>

            <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 120 }}>Record ID</th>
                    <th style={{ minWidth: 220 }}>Nama Tamu &amp; KTP/Paspor</th>
                    <th style={{ width: 150 }}>Kontak</th>
                    <th style={{ width: 160 }}>Alasan &amp; Severity</th>
                    <th style={{ width: 110 }}>Tgl Insiden</th>
                    <th style={{ width: 120 }}>Status</th>
                    <th style={{ width: 140, textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGuests.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                        Tidak ada catatan blacklist tamu yang cocok.
                      </td>
                    </tr>
                  ) : (
                    filteredGuests.map(g => (
                      <tr key={g.id} style={{ opacity: g.is_cleared ? 0.65 : 1 }}>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 11, color: 'var(--brand)' }}>
                            {g.record_id}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: 13 }}>
                            {g.guest_name}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', fontFamily: 'monospace' }}>
                            KTP: {g.id_card_number}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontSize: 11, color: 'var(--text-main)' }}>
                            {g.phone || '-'}
                          </div>
                          {g.email && (
                            <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>
                              {g.email}
                            </div>
                          )}
                        </td>
                        <td>
                          <span style={{
                            padding: '2px 6px',
                            borderRadius: 4,
                            fontSize: 10,
                            fontWeight: 700,
                            backgroundColor: g.severity_level === 'STRICT_BLOCK' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                            color: g.severity_level === 'STRICT_BLOCK' ? '#EF4444' : '#F59E0B',
                            border: `1px solid ${g.severity_level === 'STRICT_BLOCK' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)'}`,
                            marginRight: 6
                          }}>
                            {g.reason_alias}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                            {g.reason_name}
                          </span>
                        </td>
                        <td style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          {g.incident_date}
                        </td>
                        <td>
                          {g.is_cleared ? (
                            <span className="chip chip-success" style={{ fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <ShieldCheck size={10} /> Diputihkan
                            </span>
                          ) : (
                            <span className="chip chip-danger" style={{ fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Lock size={10} /> Aktif Diblokir
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ padding: '4px 8px', fontSize: 11 }}
                              onClick={() => setDetailGuest(g)}
                              title="Lihat Kronologi Insiden"
                            >
                              <FileText size={12} /> Detail
                            </button>

                            {!g.is_cleared && (
                              <button
                                type="button"
                                className="erp-btn"
                                style={{ padding: '4px 8px', fontSize: 11, color: '#10B981', borderColor: '#10B981' }}
                                onClick={() => {
                                  setSelectedGuestForClear(g);
                                  setClearReasonText('');
                                  setShowClearModal(true);
                                }}
                                title="Putihkan Status Blacklist Tamu"
                              >
                                <Unlock size={12} /> Putihkan
                              </button>
                            )}

                            <button
                              type="button"
                              className="erp-btn erp-btn-danger"
                              style={{ padding: '4px 8px', fontSize: 11 }}
                              onClick={() => handleDeleteGuest(g.id, g.guest_name)}
                              title="Hapus Catatan"
                            >
                              <Trash2 size={12} />
                            </button>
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

        {/* TAB 3: PRE-BOOKING & CHECK-IN INTERCEPTOR SIMULATOR */}
        {activeTab === 'INTERCEPTOR' && (
          <div>
            <div className="erp-card" style={{ padding: 18, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Play size={16} color="#EF4444" />
                    <span>Simulator Evaluasi Identitas Tamu (Check-In Guardrail Barrier)</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                    Uji coba deteksi otomatis sistem saat tamu baru mencoba membuat reservasi atau melakukan registrasi check-in di Front Desk.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ fontSize: 11 }}
                    onClick={() => setPreset('CLEAN')}
                  >
                    Uji Tamu Bersih
                  </button>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ fontSize: 11, color: '#EF4444', borderColor: '#EF4444' }}
                    onClick={() => setPreset('STRICT')}
                  >
                    Uji Strict Block (John Doe)
                  </button>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ fontSize: 11, color: '#F59E0B', borderColor: '#F59E0B' }}
                    onClick={() => setPreset('WARNING')}
                  >
                    Uji Warning (Hendra Wijaya)
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 14 }}>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Nama Lengkap Tamu *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: John Doe..."
                    value={simName}
                    onChange={e => setSimName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Nomor KTP / Paspor</label>
                  <input
                    className="erp-input"
                    placeholder="3201123456780001..."
                    value={simIdCard}
                    onChange={e => setSimIdCard(e.target.value)}
                  />
                </div>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Nomor Telepon / WhatsApp</label>
                  <input
                    className="erp-input"
                    placeholder="08123456789..."
                    value={simPhone}
                    onChange={e => setSimPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Alamat Email</label>
                  <input
                    className="erp-input"
                    placeholder="guest@example.com..."
                    value={simEmail}
                    onChange={e => setSimEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Manager Override Section */}
              <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 12, marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', marginBottom: 8 }}>
                  Manager Override Token (Khusus Kasus Severity: WARNING)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
                  <div>
                    <input
                      className="erp-input"
                      placeholder="Token Otorisasi Manajer (misal MGR-AUTH-01)..."
                      value={simToken}
                      onChange={e => setSimToken(e.target.value)}
                    />
                  </div>
                  <div>
                    <input
                      className="erp-input"
                      placeholder="Catatan Justifikasi / Alasan Izin Khusus dari Duty Manager..."
                      value={simJustification}
                      onChange={e => setSimJustification(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  style={{ backgroundColor: '#EF4444', borderColor: '#EF4444', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 18px' }}
                  onClick={handleEvaluateGuest}
                  disabled={simEvaluating}
                >
                  <Play size={14} />
                  {simEvaluating ? 'Memindai Database...' : 'Jalankan Evaluasi Interceptor'}
                </button>
              </div>
            </div>

            {/* Evaluation Result View */}
            {evalResult && (
              <div className="erp-card" style={{
                padding: 18,
                border: '2px solid',
                borderColor: evalResult.status === 'APPROVED' ? '#10B981' :
                             evalResult.status === 'BLOCKED' ? '#EF4444' :
                             evalResult.status === 'OVERRIDDEN_BY_MANAGER' ? '#3B82F6' : '#F59E0B',
                backgroundColor: 'var(--card-bg)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {evalResult.status === 'APPROVED' && <CheckCircle size={28} color="#10B981" />}
                    {evalResult.status === 'BLOCKED' && <ShieldAlert size={28} color="#EF4444" />}
                    {evalResult.status === 'REQUIRES_OVERRIDE' && <AlertTriangle size={28} color="#F59E0B" />}
                    {evalResult.status === 'OVERRIDDEN_BY_MANAGER' && <ShieldCheck size={28} color="#3B82F6" />}

                    <div>
                      <div style={{
                        fontSize: 16,
                        fontWeight: 800,
                        color: evalResult.status === 'APPROVED' ? '#10B981' :
                               evalResult.status === 'BLOCKED' ? '#EF4444' :
                               evalResult.status === 'OVERRIDDEN_BY_MANAGER' ? '#3B82F6' : '#F59E0B'
                      }}>
                        STATUS: {evalResult.status} ({evalResult.can_proceed ? 'DIIZINKAN PROSES' : 'DITOLAK / BLOKIR'})
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-main)', marginTop: 2, fontWeight: 600 }}>
                        {evalResult.message}
                      </div>
                    </div>
                  </div>

                  {evalResult.severity && (
                    <span className={`chip ${evalResult.severity === 'STRICT_BLOCK' ? 'chip-danger' : 'chip-warning'}`}>
                      {evalResult.severity}
                    </span>
                  )}
                </div>

                {evalResult.match_criteria && evalResult.match_criteria.length > 0 && (
                  <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', marginBottom: 6 }}>
                      Kriteria Kecocokan Identitas Tamu Terdeteksi:
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {evalResult.match_criteria.map((c, idx) => (
                        <span key={idx} style={{
                          fontSize: 11,
                          padding: '2px 8px',
                          borderRadius: 4,
                          backgroundColor: 'rgba(239, 68, 68, 0.1)',
                          color: '#EF4444',
                          fontWeight: 700,
                          border: '1px solid rgba(239, 68, 68, 0.2)'
                        }}>
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {evalResult.matched_record && (
                  <div style={{ marginTop: 12, backgroundColor: 'rgba(0,0,0,0.03)', borderRadius: 8, padding: 12, fontSize: 11, color: 'var(--text-sub)' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>
                      Rekam Jejak Blacklist Tercatat ({evalResult.matched_record.record_id}):
                    </div>
                    <div><strong>Nama:</strong> {evalResult.matched_record.guest_name} | <strong>KTP:</strong> {evalResult.matched_record.id_card_number} | <strong>Telepon:</strong> {evalResult.matched_record.phone}</div>
                    <div><strong>Alasan Insiden:</strong> {evalResult.reason_name} ({evalResult.alias}) pada {evalResult.incident_date}</div>
                    {evalResult.notes && <div><strong>Kronologi:</strong> {evalResult.notes}</div>}
                    {evalResult.police_report_ref && <div><strong>No. Laporan Polisi:</strong> {evalResult.police_report_ref}</div>}
                  </div>
                )}

                {evalResult.override_details && (
                  <div style={{ marginTop: 10, padding: 10, backgroundColor: 'rgba(59, 130, 246, 0.08)', borderRadius: 6, fontSize: 11, color: '#3B82F6' }}>
                    <strong>Audit Trail Override:</strong> Disetujui dengan Token <code>{evalResult.override_details.manager_token}</code> &middot; Catatan: {evalResult.override_details.justification}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sticky Footer Status Bar (Flush Bottom) */}
      <div
        className="erp-status-footer"
        style={{
          height: 38,
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          fontSize: 12,
          color: 'var(--text-sub)',
          flexShrink: 0,
          position: 'sticky',
          bottom: 0,
          margin: 0,
          zIndex: 20
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span>
            Total <strong>{reasons.length}</strong> Kategori Alasan DNR ({stats?.strict_block_reasons || reasons.filter(r => r.severity_level === 'STRICT_BLOCK').length} Strict Block &middot; {stats?.warning_reasons || reasons.filter(r => r.severity_level === 'WARNING').length} Warning)
          </span>
          <span style={{ color: 'var(--border)' }}>|</span>
          <span style={{ fontSize: 11 }}>
            Blacklist: <strong>{stats?.active_blacklist_count ?? guests.filter(g => !g.is_cleared).length}</strong> Aktif &middot; {stats?.cleared_blacklist_count ?? guests.filter(g => g.is_cleared).length} Telah Diputihkan
          </span>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
          Guardrail barrier aktif pada modul reservasi &amp; front desk check-in
        </div>
      </div>

      {/* MODAL 1: CREATE / EDIT MASTER REASON */}
      {mounted && showReasonModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
          }}
        >
          <div className="erp-modal" style={{ width: 560, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="erp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                  {isEditingReason ? 'Edit Alasan DNR' : 'Tambah Alasan DNR Baru'}
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: 11, color: 'var(--text-sub)' }}>
                  Katalog alasan penolakan sewa kamar dan penetapan tingkat keparahan (*severity*).
                </p>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                style={{ width: 32, height: 32, borderRadius: 8 }}
                onClick={() => setShowReasonModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveReason} style={{ padding: '16px 20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Alias / Kode *</label>
                  <input
                    className="erp-input"
                    placeholder="MB, MNP, SI..."
                    style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700 }}
                    value={reasonFormData.alias}
                    onChange={e => setReasonFormData({ ...reasonFormData, alias: e.target.value.toUpperCase() })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Nama Kategori Pelanggaran *</label>
                  <input
                    className="erp-input"
                    placeholder="Misal: Stole Inventory / Pencurian..."
                    value={reasonFormData.name}
                    onChange={e => setReasonFormData({ ...reasonFormData, name: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Tingkat Keparahan (Severity Level)</label>
                <select
                  className="erp-select"
                  value={reasonFormData.severity_level}
                  onChange={e => setReasonFormData({ ...reasonFormData, severity_level: e.target.value as any })}
                >
                  <option value="STRICT_BLOCK">STRICT_BLOCK - Ditolak permanen tanpa toleransi</option>
                  <option value="WARNING">WARNING - Dapat di-override dengan persetujuan Manager</option>
                </select>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>SOP &amp; Deskripsi Tindak Lanjut</label>
                <textarea
                  className="erp-input"
                  rows={3}
                  placeholder="Instruksi bagi staf front desk saat alasan ini diterapkan..."
                  value={reasonFormData.description}
                  onChange={e => setReasonFormData({ ...reasonFormData, description: e.target.value })}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={reasonFormData.is_active}
                    onChange={e => setReasonFormData({ ...reasonFormData, is_active: e.target.checked })}
                  />
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                    Alasan Aktif Digunakan
                  </span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowReasonModal(false)}
                  disabled={savingReason}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={savingReason}
                >
                  {savingReason ? 'Menyimpan...' : 'Simpan Alasan'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 2: BLACKLIST GUEST BARU */}
      {mounted && showGuestModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
          }}
        >
          <div className="erp-modal" style={{ width: 640, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="erp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#EF4444', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <UserX size={16} />
                  <span>Tambahkan Tamu ke Daftar Hitam (Blacklist)</span>
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: 11, color: 'var(--text-sub)' }}>
                  Mendaftarkan identitas tamu bermasalah ke sistem agar terdeteksi otomatis saat pembuatan reservasi / check-in.
                </p>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                style={{ width: 32, height: 32, borderRadius: 8 }}
                onClick={() => setShowGuestModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveGuest} style={{ padding: '16px 20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Nama Lengkap Tamu *</label>
                  <input
                    className="erp-input"
                    placeholder="Nama sesuai KTP/Paspor..."
                    value={guestFormData.guest_name}
                    onChange={e => setGuestFormData({ ...guestFormData, guest_name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Nomor KTP / Paspor *</label>
                  <input
                    className="erp-input"
                    placeholder="3201..."
                    value={guestFormData.id_card_number}
                    onChange={e => setGuestFormData({ ...guestFormData, id_card_number: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Nomor Telepon / WhatsApp</label>
                  <input
                    className="erp-input"
                    placeholder="081..."
                    value={guestFormData.phone}
                    onChange={e => setGuestFormData({ ...guestFormData, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Alamat Email</label>
                  <input
                    className="erp-input"
                    placeholder="guest@example.com..."
                    value={guestFormData.email}
                    onChange={e => setGuestFormData({ ...guestFormData, email: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Alasan Pelanggaran (DNR Reason) *</label>
                  <select
                    className="erp-select"
                    value={guestFormData.reason_alias}
                    onChange={e => setGuestFormData({ ...guestFormData, reason_alias: e.target.value })}
                  >
                    {reasons.filter(r => r.is_active).map(r => (
                      <option key={r.alias} value={r.alias}>
                        {r.alias} - {r.name} ({r.severity_level})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Tanggal Insiden</label>
                  <input
                    type="date"
                    className="erp-input"
                    value={guestFormData.incident_date}
                    onChange={e => setGuestFormData({ ...guestFormData, incident_date: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Staf / Pelapor</label>
                  <input
                    className="erp-input"
                    placeholder="Nama staf yang melaporkan insiden..."
                    value={guestFormData.reported_by_staff}
                    onChange={e => setGuestFormData({ ...guestFormData, reported_by_staff: e.target.value })}
                  />
                </div>
                <div>
                  <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>No. Laporan Polisi (Opsional)</label>
                  <input
                    className="erp-input"
                    placeholder="LP/B/..."
                    value={guestFormData.police_report_ref}
                    onChange={e => setGuestFormData({ ...guestFormData, police_report_ref: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Kronologi &amp; Catatan Insiden</label>
                <textarea
                  className="erp-input"
                  rows={3}
                  placeholder="Detail kejadian, nomor kamar, kerugian, atau barang yang dicuri/dirusak..."
                  value={guestFormData.notes}
                  onChange={e => setGuestFormData({ ...guestFormData, notes: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowGuestModal(false)}
                  disabled={savingGuest}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  style={{ backgroundColor: '#EF4444', borderColor: '#EF4444' }}
                  disabled={savingGuest}
                >
                  {savingGuest ? 'Mendaftarkan...' : 'Blacklist Tamu Ini'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 3: PUTIHKAN STATUS TAMU */}
      {mounted && showClearModal && selectedGuestForClear && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
          }}
        >
          <div className="erp-modal" style={{ width: 500, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="erp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#10B981', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Unlock size={16} />
                  <span>Pemutihan Status Blacklist Tamu</span>
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: 11, color: 'var(--text-sub)' }}>
                  Menghapus pembatasan sewa untuk tamu <strong>{selectedGuestForClear.guest_name}</strong>.
                </p>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                style={{ width: 32, height: 32, borderRadius: 8 }}
                onClick={() => setShowClearModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '16px 20px' }}>
              <div style={{ marginBottom: 14 }}>
                <label className="erp-label" style={{ fontSize: 11, fontWeight: 600 }}>Alasan Pemutihan / Catatan Penyelesaian *</label>
                <textarea
                  className="erp-input"
                  rows={3}
                  placeholder="Misal: Tamu telah mengganti seluruh kerugian TV dan meminta maaf resmi..."
                  value={clearReasonText}
                  onChange={e => setClearReasonText(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowClearModal(false)}
                  disabled={clearingGuest}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  style={{ backgroundColor: '#10B981', borderColor: '#10B981' }}
                  onClick={handleConfirmClearGuest}
                  disabled={clearingGuest}
                >
                  {clearingGuest ? 'Memproses...' : 'Konfirmasi Pemutihan'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 4: DETAIL KRONOLOGI TAMU */}
      {mounted && detailGuest && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
          }}
        >
          <div className="erp-modal" style={{ width: 560, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="erp-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                  Detail Rekam Jejak Blacklist ({detailGuest.record_id})
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: 11, color: 'var(--text-sub)' }}>
                  Informasi lengkap insiden dan status pembatasan sewa tamu.
                </p>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                style={{ width: 32, height: 32, borderRadius: 8 }}
                onClick={() => setDetailGuest(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '16px 20px', fontSize: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div><strong>Nama Tamu:</strong> {detailGuest.guest_name}</div>
                <div><strong>KTP / Paspor:</strong> {detailGuest.id_card_number}</div>
                <div><strong>Telepon:</strong> {detailGuest.phone || '-'}</div>
                <div><strong>Email:</strong> {detailGuest.email || '-'}</div>
                <div><strong>Alasan DNR:</strong> {detailGuest.reason_name} ({detailGuest.reason_alias})</div>
                <div><strong>Tanggal Insiden:</strong> {detailGuest.incident_date}</div>
                <div><strong>Pelapor:</strong> {detailGuest.reported_by_staff || '-'}</div>
                <div><strong>Ref Polisi:</strong> {detailGuest.police_report_ref || '-'}</div>
              </div>

              <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 12, marginBottom: 12 }}>
                <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: 4 }}>Kronologi Kejadian:</div>
                <div style={{ color: 'var(--text-sub)', lineHeight: 1.5 }}>
                  {detailGuest.notes || 'Tidak ada catatan rinci.'}
                </div>
              </div>

              {detailGuest.is_cleared && (
                <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: 8, padding: 12 }}>
                  <div style={{ fontWeight: 700, color: '#10B981', marginBottom: 2 }}>Telah Diputihkan:</div>
                  <div style={{ color: 'var(--text-sub)' }}>Oleh: {detailGuest.cleared_by} ({detailGuest.cleared_at})</div>
                  <div style={{ color: 'var(--text-sub)', marginTop: 2 }}>Alasan: {detailGuest.cleared_reason}</div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setDetailGuest(null)}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
