'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Shield, CheckCircle, AlertCircle, AlertTriangle, X, Check,
  Save, Plus, Edit2, Trash2, RefreshCw, Search, ArrowUp, ArrowDown,
  FileText, UserCheck, Calendar, Globe, Clock, Play, Eye, RotateCcw,
  Minus, Sparkles, HelpCircle, ArrowUpDown, ChevronRight, Lock
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Types & Interfaces ──────────────────────────────────────────
export interface IdentityTypeItem {
  id: string;
  tenant_id?: string;
  alias: string;
  name: string;
  description?: string | null;
  sort_key: number;
  is_active: boolean;
  validation_regex?: string | null;
  requires_expiry_date: boolean;
  code?: string | null;
  is_mandatory?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface VerificationResult {
  success: boolean;
  valid: boolean;
  warning?: string | null;
  error?: string | null;
  doc_alias?: string;
  doc_number?: string;
  dnr_match?: {
    is_matched: boolean;
    matched_by?: string;
    record_id?: string;
    guest_name?: string;
    severity?: string;
    reason?: string;
    reason_alias?: string;
    incident_date?: string;
    remarks?: string;
    match_warning?: string;
  } | null;
  evaluated_at?: string;
}

// ── Regex Presets for Quick Selection ────────────────────────────
const REGEX_PRESETS = [
  {
    label: 'KTP Indonesia (16 Digit)',
    aliasHint: 'STATE',
    regex: '^\\d{16}$',
    desc: 'Format numerik 16 digit sesuai standar Dukcapil',
    sample: '3201123456789012'
  },
  {
    label: 'Paspor Internasional (6-12 Karakter Alfanumerik)',
    aliasHint: 'PASS',
    regex: '^[A-Z0-9]{6,12}$',
    desc: 'Standar ICAO huruf besar dan angka tanpa spasi',
    sample: 'A12345678'
  },
  {
    label: 'SIM Indonesia (12-16 Digit)',
    aliasHint: 'LIC',
    regex: '^\\d{12,16}$',
    desc: 'Format Surat Izin Mengemudi Kepolisian RI',
    sample: '901234567890'
  },
  {
    label: 'KITAS / Resident Permit (10-15 Karakter)',
    aliasHint: 'SI',
    regex: '^[A-Z0-9]{10,15}$',
    desc: 'Format Izin Tinggal Terbatas WNA',
    sample: '2C11AB123456'
  },
];

// ── Numeric Stepper Input Component ──────────────────────────────
const StepperInput = ({
  value,
  onChange,
  min = 1,
  max = 999,
  step = 1,
  disabled = false,
}: {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}) => {
  const v = Number(value) || min;
  return (
    <div className="erp-stepper" style={{ opacity: disabled ? 0.6 : 1, display: 'inline-flex', alignItems: 'center' }}>
      <button
        type="button"
        className="erp-stepper-btn erp-stepper-btn-dec"
        disabled={disabled || v <= min}
        onClick={() => onChange(Math.max(min, v - step))}
        title="Kurangi nilai"
      >
        <Minus size={13} strokeWidth={2.5} />
      </button>
      <input
        type="number"
        className="erp-stepper-input"
        value={isNaN(v) ? min : v}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          onChange(isNaN(n) ? min : Math.max(min, Math.min(max, n)));
        }}
        disabled={disabled}
      />
      <button
        type="button"
        className="erp-stepper-btn erp-stepper-btn-inc"
        disabled={disabled || v >= max}
        onClick={() => onChange(Math.min(max, v + step))}
        title="Tambah nilai"
      >
        <Plus size={13} strokeWidth={2.5} />
      </button>
    </div>
  );
};

export default function IdentityTypesPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/configuration/identity-types');

  // ── States ───────────────────────────────────────────────────────
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const [identityTypes, setIdentityTypes] = useState<IdentityTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'expiry_mandatory' | 'with_regex'>('all');

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formAlias, setFormAlias] = useState('');
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSortKey, setFormSortKey] = useState<number>(1);
  const [formRegex, setFormRegex] = useState('');
  const [formRequiresExpiry, setFormRequiresExpiry] = useState(false);
  const [formIsActive, setFormIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [regexTestInput, setRegexTestInput] = useState('');

  // Reorder Modal State
  const [isReorderModalOpen, setIsReorderModalOpen] = useState(false);
  const [reorderedList, setReorderedList] = useState<IdentityTypeItem[]>([]);
  const [savingReorder, setSavingReorder] = useState(false);

  // Receptionist Verification Simulator Drawer State
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [simDocAlias, setSimDocAlias] = useState('PASS');
  const [simDocNumber, setSimDocNumber] = useState('A12345678');
  const [simGuestName, setSimGuestName] = useState('John Doe');
  const [simExpiryDate, setSimExpiryDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 2);
    return d.toISOString().split('T')[0];
  });
  const [simDepartureDate, setSimDepartureDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [simIssuingCountry, setSimIssuingCountry] = useState('ID');
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);

  // Toast State
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch Master Data ──────────────────────────────────────────
  const fetchIdentityTypes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<IdentityTypeItem[]>('/hotel-config/identity-types');
      const items = Array.isArray(data) ? data : [];
      setIdentityTypes(items);
      if (items.length > 0 && !simDocAlias) {
        setSimDocAlias(items[0].alias);
      }
    } catch (err: any) {
      console.error('Failed to load identity types:', err);
      notify('Gagal memuat tipe identitas: ' + (err?.message || 'Koneksi error'), false);
    } finally {
      setLoading(false);
    }
  }, [simDocAlias]);

  useEffect(() => {
    fetchIdentityTypes();
  }, [fetchIdentityTypes]);

  // ── Filtered & Processed Items ─────────────────────────────────
  const filteredList = useMemo(() => {
    return identityTypes.filter((item) => {
      // Tab/Filter mode
      if (filterMode === 'active' && !item.is_active) return false;
      if (filterMode === 'expiry_mandatory' && !item.requires_expiry_date) return false;
      if (filterMode === 'with_regex' && !item.validation_regex) return false;

      // Text search
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.alias.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (item.validation_regex && item.validation_regex.toLowerCase().includes(q))
      );
    });
  }, [identityTypes, filterMode, search]);

  // ── Statistics ─────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = identityTypes.length;
    const active = identityTypes.filter((x) => x.is_active).length;
    const withRegex = identityTypes.filter((x) => x.validation_regex && x.validation_regex.trim()).length;
    const expiryRequired = identityTypes.filter((x) => x.requires_expiry_date).length;
    return { total, active, withRegex, expiryRequired };
  }, [identityTypes]);

  // ── Modal Add / Edit Handlers ──────────────────────────────────
  const handleOpenAddModal = () => {
    setEditingId(null);
    setFormAlias('');
    setFormName('');
    setFormDescription('');
    setFormSortKey(identityTypes.length + 1);
    setFormRegex('');
    setFormRequiresExpiry(false);
    setFormIsActive(true);
    setRegexTestInput('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: IdentityTypeItem) => {
    setEditingId(item.id);
    setFormAlias(item.alias);
    setFormName(item.name);
    setFormDescription(item.description || '');
    setFormSortKey(item.sort_key || 1);
    setFormRegex(item.validation_regex || '');
    setFormRequiresExpiry(Boolean(item.requires_expiry_date));
    setFormIsActive(Boolean(item.is_active));
    setRegexTestInput('');
    setIsModalOpen(true);
  };

  const handleApplyPreset = (preset: (typeof REGEX_PRESETS)[0]) => {
    setFormRegex(preset.regex);
    if (!formAlias && preset.aliasHint) {
      setFormAlias(preset.aliasHint);
    }
    if (!formName && preset.label) {
      setFormName(preset.label.split(' (')[0]);
    }
    setRegexTestInput(preset.sample);
  };

  // Real-time regex test calculation in modal
  const regexEvaluation = useMemo(() => {
    if (!formRegex.trim() || !regexTestInput.trim()) return null;
    try {
      const reg = new RegExp(formRegex);
      const isMatch = reg.test(regexTestInput.trim());
      return {
        isValidSyntax: true,
        isMatch,
        message: isMatch
          ? 'Pola Cocok (Valid): Nomor memenuhi aturan ekspresi reguler.'
          : 'Pola Tidak Cocok: Nomor tidak memenuhi aturan ekspresi reguler.',
      };
    } catch (e: any) {
      return {
        isValidSyntax: false,
        isMatch: false,
        message: 'Sintaks Regex Tidak Valid: ' + e.message,
      };
    }
  }, [formRegex, regexTestInput]);

  const handleSaveDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAlias.trim()) {
      notify('Kode alias dokumen wajib diisi (misal PASS, STATE, LIC)!', false);
      return;
    }
    if (!formName.trim()) {
      notify('Nama resmi dokumen identitas wajib diisi!', false);
      return;
    }

    // Validate regex syntax if provided
    if (formRegex.trim()) {
      try {
        new RegExp(formRegex.trim());
      } catch (err: any) {
        notify('Format regular expression (Regex) tidak valid: ' + err.message, false);
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        alias: formAlias.trim().toUpperCase(),
        name: formName.trim(),
        description: formDescription.trim() || null,
        sort_key: formSortKey,
        validation_regex: formRegex.trim() || null,
        requires_expiry_date: formRequiresExpiry,
        is_active: formIsActive,
      };

      if (editingId) {
        await api.put(`/hotel-config/identity-types/${editingId}`, payload);
        notify(`Tipe identitas "${formName}" berhasil diperbarui.`);
      } else {
        await api.post('/hotel-config/identity-types', payload);
        notify(`Tipe identitas "${formName}" berhasil ditambahkan.`);
      }

      setIsModalOpen(false);
      fetchIdentityTypes();
    } catch (err: any) {
      notify('Gagal menyimpan: ' + (err?.message || 'Kesalahan sistem'), false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: IdentityTypeItem) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus tipe dokumen identitas "${item.name}" (${item.alias})?`)) {
      return;
    }

    try {
      await api.delete(`/hotel-config/identity-types/${item.id}`);
      notify(`Tipe identitas "${item.name}" berhasil dihapus.`);
      fetchIdentityTypes();
    } catch (err: any) {
      notify('Gagal menghapus: ' + (err?.message || 'Error'), false);
    }
  };

  // ── Reorder Priority Modal Handlers ────────────────────────────
  const handleOpenReorderModal = () => {
    setReorderedList([...identityTypes].sort((a, b) => (a.sort_key || 0) - (b.sort_key || 0)));
    setIsReorderModalOpen(true);
  };

  const handleMoveOrder = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= reorderedList.length) return;

    const updated = [...reorderedList];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setReorderedList(updated);
  };

  const handleSaveReorder = async () => {
    setSavingReorder(true);
    try {
      const orderedIds = reorderedList.map((item) => item.id);
      await api.post('/hotel-config/identity-types/reorder', { ordered_ids: orderedIds });
      notify('Urutan prioritas dropdown dokumen berhasil disimpan!');
      setIsReorderModalOpen(false);
      fetchIdentityTypes();
    } catch (err: any) {
      notify('Gagal menyimpan urutan: ' + (err?.message || 'Error'), false);
    } finally {
      setSavingReorder(false);
    }
  };

  // ── Front Desk Verification & DNR Simulator ────────────────────
  const handleOpenSimulator = (doc?: IdentityTypeItem) => {
    if (doc) {
      setSimDocAlias(doc.alias);
      if (doc.alias === 'STATE') {
        setSimDocNumber('3201123456789012');
      } else if (doc.alias === 'PASS') {
        setSimDocNumber('A12345678');
      } else if (doc.alias === 'LIC') {
        setSimDocNumber('901234567890');
      }
    }
    setVerificationResult(null);
    setIsSimulatorOpen(true);
  };

  const handleQuickPresetTest = (presetKey: 'ktp_valid' | 'ktp_invalid' | 'passport_warning' | 'dnr_match') => {
    const today = new Date();
    if (presetKey === 'ktp_valid') {
      setSimDocAlias('STATE');
      setSimDocNumber('3201123456789012');
      setSimGuestName('Rendy Aria Windana');
      setSimIssuingCountry('ID');
      setSimDepartureDate(new Date(today.getTime() + 3 * 86400000).toISOString().split('T')[0]);
    } else if (presetKey === 'ktp_invalid') {
      setSimDocAlias('STATE');
      setSimDocNumber('32011234'); // Less than 16 digits
      setSimGuestName('Budi Santoso');
      setSimIssuingCountry('ID');
    } else if (presetKey === 'passport_warning') {
      setSimDocAlias('PASS');
      setSimDocNumber('A98765432');
      setSimGuestName('Marcus Rashford');
      setSimIssuingCountry('GB');
      // Expiry is in 2 days, but departure is in 4 days -> Expiry Warning!
      setSimExpiryDate(new Date(today.getTime() + 2 * 86400000).toISOString().split('T')[0]);
      setSimDepartureDate(new Date(today.getTime() + 4 * 86400000).toISOString().split('T')[0]);
    } else if (presetKey === 'dnr_match') {
      // Test match against blacklist guest (e.g. 3171012345670001 or John BadGuy)
      setSimDocAlias('STATE');
      setSimDocNumber('3171012345670001');
      setSimGuestName('Budi Santoso (Blacklist Test)');
      setSimIssuingCountry('ID');
    }
  };

  const handleRunVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simDocNumber.trim()) {
      notify('Nomor identitas wajib diisi untuk verifikasi!', false);
      return;
    }

    setVerifying(true);
    setVerificationResult(null);

    try {
      const payload = {
        identity_alias: simDocAlias,
        identity_number: simDocNumber.trim(),
        expiry_date: simExpiryDate || null,
        departure_date: simDepartureDate || null,
        guest_name: simGuestName.trim() || null,
        issuing_country: simIssuingCountry || 'ID',
      };

      const res = await api.post<VerificationResult>('/hotel-config/identity-types/validate-guest', payload);
      setVerificationResult(res);

      if (res.valid && !res.warning && !res.dnr_match?.is_matched) {
        notify('Dokumen valid & bersih dari catatan DNR!');
      } else if (res.dnr_match?.is_matched) {
        notify('PERINGATAN: Tamu terdeteksi dalam catatan blacklist DNR!', false);
      } else if (res.warning) {
        notify(res.warning, false);
      } else if (!res.valid) {
        notify(res.error || 'Verifikasi dokumen gagal!', false);
      }
    } catch (err: any) {
      notify('Gagal verifikasi: ' + (err?.message || 'Error server'), false);
    } finally {
      setVerifying(false);
    }
  };

  const activeSelectedConfig = useMemo(() => {
    return identityTypes.find((i) => i.alias.toUpperCase() === simDocAlias.toUpperCase());
  }, [identityTypes, simDocAlias]);

  return (
    <div className="erp-page">
      {/* 1. Loading & Toast Overlays */}
      <LoadingOverlay loading={loading} text="Memuat konfigurasi Identity Types & Compliance Engine..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 99999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 2. Pinned Top Bar (64px height) */}
      <div className="erp-topbar" style={{ marginTop: 0 }}>
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="var(--brand)" />
            <span>Identity Types & Compliance Engine</span>
          </div>
          <div className="erp-topbar-sub">
            Dokumen Identitas Tamu · Regex · Masa Berlaku · DNR
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button className="erp-btn-icon" onClick={fetchIdentityTypes} title="Muat Ulang Data">
            <RefreshCw size={15} />
          </button>
          <button
            className="erp-btn-icon"
            onClick={handleOpenReorderModal}
            title="Atur Urutan Prioritas Dokumen"
          >
            <ArrowUpDown size={15} />
          </button>
          <button
            className="erp-btn-icon"
            onClick={() => handleOpenSimulator()}
            style={{ color: 'var(--brand)', borderColor: 'var(--brand)' }}
            title="Simulator Verifikasi Front Desk"
          >
            <UserCheck size={15} />
          </button>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={handleOpenAddModal}>
              <Plus size={14} /> Tambah Tipe Identitas
            </button>
          )}
        </div>
      </div>

      {/* 3. Scrollable Content Area */}
      <main className="erp-scroll">
        {/* A. KPI Stat Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: 14,
            marginBottom: 16,
          }}
        >
          {/* Card 1: Total Dokumen */}
          <div className="erp-card" style={{ padding: '14px 18px', borderLeft: '4px solid var(--brand)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Total Dokumen Resmi
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 6 }}>
              {stats.total} Tipe
            </div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 4, fontWeight: 600 }}>
              {stats.active} Aktif &middot; {stats.total - stats.active} Nonaktif
            </div>
          </div>

          {/* Card 2: Format Regex Enforced */}
          <div className="erp-card" style={{ padding: '14px 18px', borderLeft: '4px solid #10b981' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Validasi Format Regex
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#10b981', marginTop: 6 }}>
              {stats.withRegex} Terproteksi
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Format otomatis KTP (16 digit), Paspor, SIM
            </div>
          </div>

          {/* Card 3: Expiry Date Guardrail */}
          <div className="erp-card" style={{ padding: '14px 18px', borderLeft: '4px solid #f59e0b' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Wajib Masa Berlaku
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#f59e0b', marginTop: 6 }}>
              {stats.expiryRequired} Dokumen
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Pencegahan check-in kartu kedaluwarsa
            </div>
          </div>

          {/* Card 4: DNR Linkage */}
          <div className="erp-card" style={{ padding: '14px 18px', borderLeft: '4px solid #ef4444' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Integrasi DNR Blacklist
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#ef4444', marginTop: 6 }}>
              Aktif Otomatis
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
              Pemindaian silang seketika nomor KTP/Paspor
            </div>
          </div>
        </div>

        {/* B. Filter & Search Toolbar */}
        <div
          className="erp-card"
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          {/* Filter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              className={`chip ${filterMode === 'all' ? 'active' : ''}`}
              style={{
                cursor: 'pointer',
                background: filterMode === 'all' ? 'var(--brand)' : 'transparent',
                color: filterMode === 'all' ? '#fff' : 'var(--text-main)',
                border: '1px solid var(--border)',
                padding: '6px 12px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
              }}
              onClick={() => setFilterMode('all')}
            >
              Semua Dokumen ({stats.total})
            </button>
            <button
              className={`chip ${filterMode === 'active' ? 'active' : ''}`}
              style={{
                cursor: 'pointer',
                background: filterMode === 'active' ? 'var(--brand)' : 'transparent',
                color: filterMode === 'active' ? '#fff' : 'var(--text-main)',
                border: '1px solid var(--border)',
                padding: '6px 12px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
              }}
              onClick={() => setFilterMode('active')}
            >
              Hanya Aktif ({stats.active})
            </button>
            <button
              className={`chip ${filterMode === 'expiry_mandatory' ? 'active' : ''}`}
              style={{
                cursor: 'pointer',
                background: filterMode === 'expiry_mandatory' ? 'var(--brand)' : 'transparent',
                color: filterMode === 'expiry_mandatory' ? '#fff' : 'var(--text-main)',
                border: '1px solid var(--border)',
                padding: '6px 12px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
              }}
              onClick={() => setFilterMode('expiry_mandatory')}
            >
              Wajib Masa Berlaku ({stats.expiryRequired})
            </button>
            <button
              className={`chip ${filterMode === 'with_regex' ? 'active' : ''}`}
              style={{
                cursor: 'pointer',
                background: filterMode === 'with_regex' ? 'var(--brand)' : 'transparent',
                color: filterMode === 'with_regex' ? '#fff' : 'var(--text-main)',
                border: '1px solid var(--border)',
                padding: '6px 12px',
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
              }}
              onClick={() => setFilterMode('with_regex')}
            >
              Validasi Regex ({stats.withRegex})
            </button>
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', width: 280 }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-sub)' }}
            />
            <input
              type="text"
              className="erp-input"
              placeholder="Cari alias, nama, regex..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 30, width: '100%', height: 34, fontSize: 13 }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-sub)',
                }}
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* C. Master Table – sticky header/footer, merged Alias+Name, fit-width */}
        <div
          className="erp-card"
          style={{
            padding: 0,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            minHeight: 0,
            border: '1px solid var(--border)',
            borderRadius: 8,
          }}
        >
          {/* Table title bar */}
          <div
            style={{
              padding: '10px 16px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--surface)',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={15} color="var(--brand)" />
              <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                Daftar Tipe Identitas ({filteredList.length})
              </span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Total: <strong>{identityTypes.length}</strong> jenis terdaftar
            </span>
          </div>

          {/* Scrollable table body */}
          <div style={{ overflowX: 'auto', overflowY: 'auto', flex: 1, position: 'relative' }}>
            <table
              className="erp-table"
              style={{ margin: 0, width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}
            >
              <thead
                style={{
                  position: 'sticky',
                  top: 0,
                  zIndex: 10,
                  background: 'var(--card-bg, #fff)',
                }}
              >
                <tr>
                  <th style={{ width: 52, textAlign: 'center' }}>#</th>
                  <th style={{ minWidth: 220 }}>Alias &amp; Nama Identitas</th>
                  <th style={{ minWidth: 180 }}>Deskripsi / Penerbit</th>
                  <th style={{ minWidth: 150 }}>Regex Format</th>
                  <th style={{ minWidth: 120 }}>Masa Berlaku</th>
                  <th style={{ width: 88, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 110, textAlign: 'center', whiteSpace: 'nowrap' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-sub)' }}>
                      <FileText size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                      <div style={{ fontSize: 14, fontWeight: 600 }}>Tidak ada data tipe identitas yang cocok.</div>
                      <div style={{ fontSize: 12, marginTop: 4 }}>
                        {search ? 'Coba ubah kata kunci pencarian.' : 'Silakan tambahkan jenis identitas baru.'}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredList.map((item) => (
                    <tr key={item.id}>
                      {/* 1. Sort Key */}
                      <td style={{ textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            background: 'var(--surface-hover)',
                            border: '1px solid var(--border)',
                            color: 'var(--text-main)',
                            fontWeight: 700,
                            fontSize: 12,
                            padding: '1px 7px',
                            borderRadius: 6,
                          }}
                        >
                          #{item.sort_key}
                        </span>
                      </td>

                      {/* Alias & Nama */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 800,
                              fontSize: 11,
                              padding: '2px 7px',
                              background: 'rgba(59, 130, 246, 0.1)',
                              color: '#2563eb',
                              borderRadius: 4,
                              border: '1px solid rgba(59, 130, 246, 0.25)',
                              flexShrink: 0,
                              letterSpacing: 0.4,
                            }}
                          >
                            {item.alias}
                          </span>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>{item.name}</div>
                            {item.code && item.code !== item.alias && (
                              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Kode: {item.code}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 3. Description */}
                      <td>
                        <div style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                          {item.description || <span style={{ fontStyle: 'italic', opacity: 0.6 }}>—</span>}
                        </div>
                      </td>

                      {/* 4. Validation Regex */}
                      <td>
                        {item.validation_regex ? (
                          <div
                            style={{
                              fontFamily: 'monospace',
                              fontSize: 11,
                              background: 'var(--surface-hover)',
                              padding: '3px 6px',
                              borderRadius: 4,
                              border: '1px solid var(--border)',
                              color: 'var(--text-main)',
                              maxWidth: 170,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                            title={item.validation_regex}
                          >
                            {item.validation_regex}
                          </div>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--text-sub)', fontStyle: 'italic' }}>
                            Fleksibel
                          </span>
                        )}
                      </td>

                      {/* 5. Requires Expiry */}
                      <td>
                        {item.requires_expiry_date ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 11,
                              fontWeight: 600,
                              color: '#b45309',
                              background: 'rgba(245, 158, 11, 0.12)',
                              padding: '2px 8px',
                              borderRadius: 12,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <Clock size={11} /> Wajib Expire
                          </span>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                            Seumur Hidup
                          </span>
                        )}
                      </td>

                      {/* 6. Status */}
                      <td style={{ textAlign: 'center' }}>
                        <span
                          style={{
                            fontSize: 11,
                            padding: '2px 8px',
                            borderRadius: 12,
                            fontWeight: 700,
                            background: item.is_active ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.12)',
                            color: item.is_active ? '#059669' : '#dc2626',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>

                      {/* 7. Actions */}
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button
                            className="erp-btn"
                            style={{ padding: '3px 7px', height: 26 }}
                            onClick={() => handleOpenSimulator(item)}
                            title="Simulasi verifikasi dokumen &amp; DNR"
                          >
                            <Play size={11} color="var(--brand)" />
                          </button>
                          {canUpdate && (
                            <button
                              className="erp-btn"
                              style={{ padding: '3px 7px', height: 26 }}
                              onClick={() => handleOpenEditModal(item)}
                              title="Edit Tipe Identitas"
                            >
                              <Edit2 size={11} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              className="erp-btn"
                              style={{ padding: '3px 7px', height: 26, color: '#ef4444' }}
                              onClick={() => handleDelete(item)}
                              title="Hapus Tipe Identitas"
                            >
                              <Trash2 size={11} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Sticky footer */}
          <div
            style={{
              padding: '9px 16px',
              borderTop: '1px solid var(--border)',
              backgroundColor: 'var(--surface-hover)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11,
              color: 'var(--text-sub)',
              flexShrink: 0,
            }}
          >
            <div>
              Menampilkan <strong>{filteredList.length}</strong> dari total <strong>{identityTypes.length}</strong> jenis identitas.
            </div>
            <div style={{ display: 'flex', gap: 14 }}>
              <span>Aktif: <strong>{stats.active}</strong></span>
              <span>Regex: <strong>{stats.withRegex}</strong></span>
              <span>Expiry Wajib: <strong>{stats.expiryRequired}</strong></span>
            </div>
          </div>
        </div>
      </main>

      {/* ── Sticky Footer ───────────────────────────────────────── */}
      <footer className="erp-footer" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>
            Dokumen: <strong style={{ color: 'var(--text-main)' }}>{stats.total}</strong>
            &nbsp;·&nbsp;Aktif: <strong style={{ color: '#10b981' }}>{stats.active}</strong>
            &nbsp;·&nbsp;Wajib Expire: <strong style={{ color: '#f59e0b' }}>{stats.expiryRequired}</strong>
            &nbsp;·&nbsp;Tervalidasi Regex: <strong style={{ color: '#6366f1' }}>{stats.withRegex}</strong>
          </span>
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Identity Types &amp; Compliance Engine</span>
      </footer>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 4. MODAL: ADD / EDIT IDENTITY TYPE                          */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {mounted && isModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20,
          }}
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 640,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={18} color="var(--brand)" />
                <span className="erp-modal-title" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                  {editingId ? 'Edit Tipe Dokumen Identitas' : 'Tambah Tipe Dokumen Identitas'}
                </span>
              </div>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsModalOpen(false)}
                style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={15} />
              </button>
            </div>

            <form
              onSubmit={handleSaveDocument}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              <div
                className="erp-modal-body"
                style={{
                  padding: '20px',
                  overflowY: 'auto',
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                {/* Row 1: Alias & Name */}
                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                      Kode Alias <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="PASS, STATE, LIC"
                      maxLength={10}
                      value={formAlias}
                      onChange={(e) => setFormAlias(e.target.value.toUpperCase())}
                      required
                      style={{ textTransform: 'uppercase', fontFamily: 'monospace', fontWeight: 700 }}
                    />
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>Maks. 10 karakter unik</span>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                      Nama Resmi Dokumen <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Contoh: Passport, National ID (KTP)"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Row 2: Sort Key & Requires Expiry */}
                <div
                  className="erp-form-row"
                  style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}
                >
                  <div className="erp-field">
                    <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                      Prioritas Dropdown (Sort Key)
                    </label>
                    <div style={{ marginTop: 2 }}>
                      <StepperInput value={formSortKey} onChange={setFormSortKey} min={1} max={99} />
                    </div>
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                      Nilai lebih kecil tampil di urutan atas dropdown check-in
                    </span>
                  </div>

                  <div className="erp-field" style={{ justifyContent: 'center' }}>
                    <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                      Masa Berlaku Dokumen
                    </label>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginTop: 6,
                        cursor: 'pointer',
                        fontSize: 13,
                        color: 'var(--text-main)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={formRequiresExpiry}
                        onChange={(e) => setFormRequiresExpiry(e.target.checked)}
                        style={{ width: 16, height: 16, cursor: 'pointer' }}
                      />
                      <span>Wajib Tanggal Kedaluwarsa (Expiry Date)</span>
                    </label>
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                      Peringatan otomatis jika kedaluwarsa sebelum check-out
                    </span>
                  </div>
                </div>

                {/* Row 3: Description */}
                <div className="erp-field">
                  <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                    Deskripsi & Otoritas Penerbit Resmi
                  </label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Penjelasan instansi resmi atau aturan penerbitan dokumen..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    style={{ resize: 'vertical', fontSize: 13 }}
                  />
                </div>

                {/* Row 4: Validation Regex & Quick Presets */}
                <div
                  style={{
                    padding: 12,
                    background: 'var(--surface-hover)',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label className="erp-label" style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                      Pola Ekspresi Reguler (Regex Validation)
                    </label>
                    <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Opsional (Kosongkan bila bebas)</span>
                  </div>

                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Contoh: ^\d{16}$ atau ^[A-Z0-9]{6,12}$"
                    value={formRegex}
                    onChange={(e) => setFormRegex(e.target.value)}
                    style={{ fontFamily: 'monospace', fontSize: 13, marginTop: 6 }}
                  />

                  {/* Preset Buttons */}
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 4 }}>
                      Pilih Template Cepat:
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {REGEX_PRESETS.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="erp-btn"
                          style={{ fontSize: 11, padding: '3px 8px' }}
                          onClick={() => handleApplyPreset(preset)}
                        >
                          <Sparkles size={10} color="var(--brand)" /> {preset.label}
                        </button>
                      ))}
                      {formRegex && (
                        <button
                          type="button"
                          className="erp-btn"
                          style={{ fontSize: 11, padding: '3px 8px', color: '#ef4444' }}
                          onClick={() => setFormRegex('')}
                        >
                          <X size={10} /> Hapus Pola
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Interactive Regex Test in Modal */}
                  {formRegex && (
                    <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px dashed var(--border)' }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 4 }}>
                        Uji Pola Regex Sekarang:
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Ketik nomor contoh untuk menguji..."
                          value={regexTestInput}
                          onChange={(e) => setRegexTestInput(e.target.value)}
                          style={{ fontSize: 12, height: 30, flex: 1, fontFamily: 'monospace' }}
                        />
                        {regexEvaluation && (
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: 4,
                              whiteSpace: 'nowrap',
                              background: regexEvaluation.isMatch
                                ? 'rgba(16, 185, 129, 0.15)'
                                : 'rgba(239, 68, 68, 0.15)',
                              color: regexEvaluation.isMatch ? '#059669' : '#dc2626',
                            }}
                          >
                            {regexEvaluation.isMatch ? '✓ Format Cocok' : '✗ Format Salah'}
                          </span>
                        )}
                      </div>
                      {regexEvaluation && (
                        <div
                          style={{
                            fontSize: 11,
                            marginTop: 4,
                            color: regexEvaluation.isMatch ? '#059669' : '#dc2626',
                          }}
                        >
                          {regexEvaluation.message}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Status Toggle */}
                <div>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      fontSize: 13,
                      color: 'var(--text-main)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                      style={{ width: 16, height: 16, cursor: 'pointer' }}
                    />
                    <span style={{ fontWeight: 600 }}>Tipe Dokumen Aktif (Tampil di Formulir Check-in Tamu)</span>
                  </label>
                </div>
              </div>

              {/* Modal Buttons */}
              <div
                className="erp-modal-footer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 8,
                  padding: '14px 20px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <button type="button" className="erp-btn" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                  <Save size={14} /> {submitting ? 'Menyimpan...' : 'Simpan Konfigurasi'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 5. MODAL: REORDER PRIORITAS DROPDOWN                        */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {mounted && isReorderModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20,
          }}
          onClick={() => setIsReorderModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 520,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="erp-modal-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ArrowUpDown size={18} color="var(--brand)" />
                <span className="erp-modal-title" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                  Atur Urutan Prioritas Dokumen
                </span>
              </div>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsReorderModalOpen(false)}
                style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={15} />
              </button>
            </div>

            <div
              className="erp-modal-body"
              style={{
                padding: '20px',
                overflowY: 'auto',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: 0 }}>
                Gunakan tombol panah ke atas/bawah untuk menyesuaikan urutan tampilan dokumen identitas pada pilihan dropdown
                front desk.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 360, overflowY: 'auto' }}>
                {reorderedList.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: 6,
                      background: 'var(--surface-hover)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 11,
                          fontWeight: 700,
                          color: 'var(--text-main)',
                        }}
                      >
                        {idx + 1}
                      </span>
                      <div>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            fontSize: 11,
                            color: '#2563eb',
                            marginRight: 6,
                          }}
                        >
                          [{item.alias}]
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)' }}>{item.name}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="erp-btn"
                        disabled={idx === 0}
                        onClick={() => handleMoveOrder(idx, 'up')}
                        style={{ padding: '4px 6px' }}
                        title="Geser ke atas"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        className="erp-btn"
                        disabled={idx === reorderedList.length - 1}
                        onClick={() => handleMoveOrder(idx, 'down')}
                        style={{ padding: '4px 6px' }}
                        title="Geser ke bawah"
                      >
                        <ArrowDown size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="erp-modal-footer"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '14px 20px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <button type="button" className="erp-btn" onClick={() => setIsReorderModalOpen(false)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleSaveReorder}
                disabled={savingReorder}
              >
                <Save size={14} /> {savingReorder ? 'Menyimpan...' : 'Simpan Urutan'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 6. DRAWER: RECEPTIONIST VERIFICATION & DNR SIMULATOR        */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {mounted && isSimulatorOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-drawer-overlay"
          onClick={() => setIsSimulatorOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 99999,
          }}
        >
          <div
            className="erp-drawer"
            style={{
              width: '100%',
              maxWidth: 540,
              minWidth: 340,
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              boxShadow: '-10px 0 30px -5px rgba(0, 0, 0, 0.3)',
              position: 'relative',
              zIndex: 100000,
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div
              className="erp-drawer-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserCheck size={20} color="var(--brand)" />
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                    Simulator Verifikasi Front Desk
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    Pemeriksaan Regex, Masa Berlaku & Pindai DNR Seketika
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsSimulatorOpen(false)}
                style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={15} />
              </button>
            </div>

            <div
              className="erp-drawer-body"
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
            {/* Quick Test Scenarios */}
            <div
              style={{
                marginTop: 14,
                padding: 10,
                background: 'var(--surface-hover)',
                borderRadius: 8,
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 6 }}>
                Skenario Uji Cepat Front Desk:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ fontSize: 11, justifyContent: 'flex-start', padding: '5px 8px' }}
                  onClick={() => handleQuickPresetTest('ktp_valid')}
                >
                  🟢 KTP 16 Digit Valid
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ fontSize: 11, justifyContent: 'flex-start', padding: '5px 8px' }}
                  onClick={() => handleQuickPresetTest('ktp_invalid')}
                >
                  🔴 KTP Kurang Digit
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ fontSize: 11, justifyContent: 'flex-start', padding: '5px 8px' }}
                  onClick={() => handleQuickPresetTest('passport_warning')}
                >
                  🟡 Paspor Expire Sebelum Out
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ fontSize: 11, justifyContent: 'flex-start', padding: '5px 8px', color: '#ef4444' }}
                  onClick={() => handleQuickPresetTest('dnr_match')}
                >
                  🚨 Blacklist DNR Match
                </button>
              </div>
            </div>

            {/* Simulator Form */}
            <form onSubmit={handleRunVerification} style={{ marginTop: 14 }}>
              {/* Tipe Dokumen Dropdown */}
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                  Pilih Jenis Dokumen Identitas
                </label>
                <select
                  className="erp-select"
                  value={simDocAlias}
                  onChange={(e) => setSimDocAlias(e.target.value)}
                  style={{ fontWeight: 600 }}
                >
                  {identityTypes
                    .filter((t) => t.is_active)
                    .map((t) => (
                      <option key={t.id} value={t.alias}>
                        [{t.alias}] {t.name}
                        {t.requires_expiry_date ? ' (Wajib Expire)' : ''}
                      </option>
                    ))}
                </select>
                {activeSelectedConfig?.validation_regex && (
                  <span style={{ fontSize: 10, color: '#10b981', marginTop: 2, fontFamily: 'monospace' }}>
                    Pola: {activeSelectedConfig.validation_regex}
                  </span>
                )}
              </div>

              {/* Nomor Dokumen */}
              <div className="erp-field" style={{ marginTop: 10 }}>
                <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                  Nomor Identitas Tamu <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Masukkan nomor kartu identitas..."
                  value={simDocNumber}
                  onChange={(e) => setSimDocNumber(e.target.value)}
                  required
                  style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 14 }}
                />
              </div>

              {/* Nama Tamu */}
              <div className="erp-field" style={{ marginTop: 10 }}>
                <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                  Nama Lengkap Tamu (Untuk Pencocokan DNR)
                </label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Nama tamu sesuai reservasi..."
                  value={simGuestName}
                  onChange={(e) => setSimGuestName(e.target.value)}
                />
              </div>

              {/* Expiry & Departure Dates */}
              <div
                className="erp-form-row"
                style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}
              >
                <div className="erp-field">
                  <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                    Masa Berlaku Dokumen
                  </label>
                  <input
                    type="date"
                    className="erp-input"
                    value={simExpiryDate}
                    onChange={(e) => setSimExpiryDate(e.target.value)}
                  />
                  <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                    {activeSelectedConfig?.requires_expiry_date ? 'Wajib diisi untuk dokumen ini' : 'Opsional'}
                  </span>
                </div>

                <div className="erp-field">
                  <label className="erp-label" style={{ fontSize: 12, fontWeight: 600 }}>
                    Jadwal Check-Out
                  </label>
                  <input
                    type="date"
                    className="erp-input"
                    value={simDepartureDate}
                    onChange={(e) => setSimDepartureDate(e.target.value)}
                  />
                  <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>Mencegah izin tinggal habis</span>
                </div>
              </div>

              {/* Submit Verification Button */}
              <button
                type="submit"
                className="erp-btn erp-btn-primary"
                style={{ width: '100%', marginTop: 14, height: 38, justifyContent: 'center' }}
                disabled={verifying}
              >
                <UserCheck size={16} /> {verifying ? 'Memindai & Memvalidasi...' : 'Verifikasi Dokumen & Pindai DNR'}
              </button>
            </form>

            {/* Verification Results Panel */}
            {verificationResult && (
              <div style={{ marginTop: 18, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                  Hasil Evaluasi Dokumen Tamu
                </div>

                {/* 1. Format & Regex Result */}
                <div
                  style={{
                    marginTop: 8,
                    padding: 10,
                    borderRadius: 8,
                    border: '1px solid',
                    background: verificationResult.valid ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                    borderColor: verificationResult.valid ? '#10b981' : '#ef4444',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {verificationResult.valid ? (
                      <CheckCircle size={16} color="#10b981" />
                    ) : (
                      <AlertCircle size={16} color="#ef4444" />
                    )}
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: verificationResult.valid ? '#059669' : '#dc2626',
                      }}
                    >
                      {verificationResult.valid ? 'Format Dokumen Valid' : 'Format Dokumen Gagal'}
                    </span>
                  </div>
                  {verificationResult.error && (
                    <div style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>{verificationResult.error}</div>
                  )}
                  {verificationResult.doc_number && (
                    <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4, fontFamily: 'monospace' }}>
                      Nomor Terbaca: {verificationResult.doc_number} ({verificationResult.doc_alias})
                    </div>
                  )}
                </div>

                {/* 2. Expiry Guardrail Warning */}
                {verificationResult.warning && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: 10,
                      borderRadius: 8,
                      border: '1px solid #f59e0b',
                      background: 'rgba(245, 158, 11, 0.08)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <AlertTriangle size={16} color="#d97706" />
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#b45309' }}>
                        Peringatan Masa Berlaku (Expiry Guardrail)
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#b45309', marginTop: 4 }}>{verificationResult.warning}</div>
                  </div>
                )}

                {/* 3. DNR Blacklist Cross-Scan Linkage */}
                <div
                  style={{
                    marginTop: 8,
                    padding: 10,
                    borderRadius: 8,
                    border: '1px solid',
                    background: verificationResult.dnr_match?.is_matched
                      ? 'rgba(239, 68, 68, 0.12)'
                      : 'rgba(16, 185, 129, 0.08)',
                    borderColor: verificationResult.dnr_match?.is_matched ? '#ef4444' : '#10b981',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {verificationResult.dnr_match?.is_matched ? (
                      <AlertTriangle size={16} color="#ef4444" />
                    ) : (
                      <Shield size={16} color="#10b981" />
                    )}
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: verificationResult.dnr_match?.is_matched ? '#dc2626' : '#059669',
                      }}
                    >
                      {verificationResult.dnr_match?.is_matched
                        ? 'PERINGATAN DNR: Terdeteksi Pada Catatan Blacklist Hotel!'
                        : 'Hasil Pemindaian DNR: Bersih (Cleared)'}
                    </span>
                  </div>

                  {verificationResult.dnr_match?.is_matched ? (
                    <div style={{ marginTop: 6, fontSize: 12, color: '#991b1b' }}>
                      <div>
                        <strong>Tingkat Keparahan:</strong>{' '}
                        <span
                          style={{
                            padding: '2px 6px',
                            background: '#ef4444',
                            color: '#fff',
                            borderRadius: 4,
                            fontWeight: 700,
                            fontSize: 10,
                          }}
                        >
                          {verificationResult.dnr_match.severity || 'BLACKLIST'}
                        </span>
                      </div>
                      <div style={{ marginTop: 4 }}>
                        <strong>Alasan DNR:</strong> {verificationResult.dnr_match.reason_alias || verificationResult.dnr_match.reason}
                      </div>
                      {verificationResult.dnr_match.record_id && (
                        <div style={{ marginTop: 2 }}>
                          <strong>No. Rekam Jejak:</strong> {verificationResult.dnr_match.record_id}
                        </div>
                      )}
                      {verificationResult.dnr_match.remarks && (
                        <div style={{ marginTop: 2, fontStyle: 'italic' }}>
                          Catatan: &ldquo;{verificationResult.dnr_match.remarks}&rdquo;
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: 11, color: '#059669', marginTop: 4 }}>
                      Nomor identitas dan nama tidak cocok dengan rekam jejak tamu bermasalah (Do Not Rent). Tamu aman untuk proses check-in.
                    </div>
                  )}
                </div>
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
