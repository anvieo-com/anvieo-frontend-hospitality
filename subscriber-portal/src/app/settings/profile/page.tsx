'use client';

import React, { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { 
  Building2, 
  Phone, 
  Settings, 
  Save, 
  Loader2, 
  AlertCircle,
  FileSpreadsheet,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Coins,
  BookOpen,
  Receipt,
  Percent,
  Check
} from 'lucide-react';
import LoadingOverlay from "@/components/LoadingOverlay";

/* ── SECTION BLOCK ──────────────────────────────────── */
function Section({ 
  icon: Icon, 
  title, 
  description, 
  children 
}: { 
  icon: any; 
  title: string; 
  description?: string; 
  children: React.ReactNode 
}) {
  return (
    <div className="erp-card" style={{ marginBottom: 16 }}>
      <div className="erp-card-header" style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '10px 16px' }}>
        <span className="erp-card-label">
          <Icon size={14} />
          {title}
        </span>
        {description && (
          <span style={{ fontSize: 11, color: 'var(--text-faint)', fontWeight: 400, marginTop: 1, textTransform: 'none', letterSpacing: 'normal' }}>
            {description}
          </span>
        )}
      </div>
      <div style={{ padding: '16px 20px' }}>
        {children}
      </div>
    </div>
  );
}

/* ── HINT TOOLTIP ──────────────────────────────────── */
function HintTooltip({ text }: { text?: string }) {
  const [open, setOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  if (!text) return null;

  return (
    <div ref={popRef} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(prev => !prev);
        }}
        title="Klik untuk melihat keterangan"
        aria-label="Keterangan bantuan"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: open ? 'var(--brand, #2563eb)' : 'rgba(100, 116, 139, 0.15)',
          color: open ? '#ffffff' : 'var(--text-sub, #64748b)',
          border: 'none',
          cursor: 'pointer',
          padding: 0,
          fontSize: 9.5,
          fontWeight: 700,
          lineHeight: 1,
          transition: 'all 0.15s ease',
          flexShrink: 0
        }}
      >
        ?
      </button>
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            zIndex: 9999,
            minWidth: 190,
            maxWidth: 270,
            background: '#0f172a',
            color: '#f8fafc',
            padding: '7px 10px',
            borderRadius: 6,
            fontSize: 11,
            lineHeight: 1.35,
            boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
            border: '1px solid #334155',
            pointerEvents: 'auto',
            whiteSpace: 'normal',
            textAlign: 'left'
          }}
        >
          {text}
        </div>
      )}
    </div>
  );
}

/* ── COMPONENT ──────────────────────────────────────── */
export default function OrganizationProfilePage() {
  const [activeTab, setActiveTab] = useState<'profile' | 'accounting'>('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [profile, setProfile] = useState<any>({});
  const [logoBase64, setLogoBase64] = useState<string>('');
  const [logoChanged, setLogoChanged] = useState(false);
  const [logoFileName, setLogoFileName] = useState<string>('');
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  // Accounting Config & Onboarding State
  const [accountingConfig, setAccountingConfig] = useState<any>(null);
  const [loadingAcc, setLoadingAcc] = useState(false);
  const [syncingCoa, setSyncingCoa] = useState(false);
  const [savingAcc, setSavingAcc] = useState(false);
  const [accSaveSuccess, setAccSaveSuccess] = useState<string | null>(null);

  const [coaTemplate, setCoaTemplate] = useState<string>('hospitality_hotel');
  const [taxForm, setTaxForm] = useState({
    tax_id: '',
    is_pkp: true,
    default_tax_rate: 11.0,
    pb1_rate: 10.0,
    pph_final_rate: 0.5,
    pph23_rate: 2.0,
    tax_signer_name: '',
    tax_signer_npwp: '',
    tax_klu: '',
    tax_kpp: '',
    enable_efaktur: true,
  });

  const [fiscalForm, setFiscalForm] = useState({
    fiscal_year_start_month: 1,
    inventory_valuation_method: 'FIFO',
    currency: 'IDR',
    cash_rounding: 100,
    lock_date: '',
  });

  const [defaultAccountsForm, setDefaultAccountsForm] = useState<Record<string, string>>({
    CASH_DEFAULT: '',
    BANK_DEFAULT: '',
    AR_DEFAULT: '',
    AP_DEFAULT: '',
    UNBILLED_AP: '',
    GOODS_IN_TRANSIT: '',
    INVENTORY_DEFAULT: '',
    RETAINED_EARNINGS: '',
    CURRENT_EARNINGS: '',
    OPENING_BALANCE_EQUITY: '',
    SALES_REVENUE: '',
    ROOM_REVENUE: '',
    FB_REVENUE: '',
    COGS_DEFAULT: '',
    VAT_IN: '',
    VAT_OUT: '',
    PB1_OUT: '',
  });

  useEffect(() => {
    // Check URL query param for default tab
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'accounting') {
        setActiveTab('accounting');
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api.get('/organization/profile')
      .then(data => {
        if (mounted) {
          setProfile(data ?? {});
          setLogoBase64(data?.logo_base64 ?? '');
          setLogoChanged(false);
          setLogoFileName('');
        }
      })
      .catch(err => {
        if (mounted) setError(err.message || 'Gagal memuat profil organisasi');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (activeTab === 'accounting' && !accountingConfig) {
      loadAccountingConfig();
    }
  }, [activeTab]);

  const loadAccountingConfig = async () => {
    setLoadingAcc(true);
    try {
      const data = await api.get('/organization/accounting-config');
      setAccountingConfig(data);
      if (data?.accounting_config) {
        const ac = data.accounting_config;
        if (ac.coa_template) setCoaTemplate(ac.coa_template);
        if (ac.tax_config) {
          setTaxForm({
            tax_id: ac.tax_config.tax_id || '',
            is_pkp: ac.tax_config.is_pkp !== undefined ? Boolean(ac.tax_config.is_pkp) : true,
            default_tax_rate: Number(ac.tax_config.default_tax_rate ?? 11),
            pb1_rate: Number(ac.tax_config.pb1_rate ?? 10),
            pph_final_rate: Number(ac.tax_config.pph_final_rate ?? 0.5),
            pph23_rate: Number(ac.tax_config.pph23_rate ?? 2.0),
            tax_signer_name: ac.tax_config.tax_signer_name || '',
            tax_signer_npwp: ac.tax_config.tax_signer_npwp || '',
            tax_klu: ac.tax_config.tax_klu || '',
            tax_kpp: ac.tax_config.tax_kpp || '',
            enable_efaktur: ac.tax_config.enable_efaktur !== undefined ? Boolean(ac.tax_config.enable_efaktur) : true,
          });
        }
        if (ac.fiscal_config) {
          setFiscalForm({
            fiscal_year_start_month: Number(ac.fiscal_config.fiscal_year_start_month ?? 1),
            inventory_valuation_method: ac.fiscal_config.inventory_valuation_method || 'FIFO',
            currency: ac.fiscal_config.currency || 'IDR',
            cash_rounding: Number(ac.fiscal_config.cash_rounding ?? 100),
            lock_date: ac.fiscal_config.lock_date || '',
          });
        }
        if (ac.default_accounts) {
          setDefaultAccountsForm(prev => ({ ...prev, ...ac.default_accounts }));
        }
      }
    } catch (err: any) {
      console.error("Gagal memuat konfigurasi akuntansi:", err);
    } finally {
      setLoadingAcc(false);
    }
  };

  const handleSyncCoa = async () => {
    if (!confirm("Sinkronkan ulang Bagan Akun Standar SAK dan Periode Fiskal untuk organisasi ini?")) return;
    setSyncingCoa(true);
    try {
      await api.post('/organization/accounting-config/initialize-coa', { template: coaTemplate });
      alert("Bagan Akun Standar SAK dan Periode Fiskal berhasil disinkronkan!");
      await loadAccountingConfig();
    } catch (err: any) {
      alert("Gagal sinkronisasi: " + (err.message || err));
    } finally {
      setSyncingCoa(false);
    }
  };

  const handleSaveAccountingConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingAcc(true);
    setAccSaveSuccess(null);
    try {
      const payload = {
        coa_template: coaTemplate,
        tax_config: taxForm,
        fiscal_config: fiscalForm,
        default_accounts: defaultAccountsForm,
        reinitialize_coa: false
      };
      await api.put('/organization/accounting-config', payload);
      setAccSaveSuccess("Konfigurasi onboarding akuntansi, pajak, dan periode fiskal berhasil disimpan.");
      await loadAccountingConfig();
      setTimeout(() => setAccSaveSuccess(null), 5000);
    } catch (err: any) {
      alert("Gagal menyimpan konfigurasi akuntansi: " + (err.message || err));
    } finally {
      setSavingAcc(false);
    }
  };

  const set = (field: string, value: string) =>
    setProfile((p: any) => ({ ...p, [field]: value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: any = {
        name:         profile.name         ?? null,
        legal_name:   profile.legal_name   ?? null,
        address:      profile.address      ?? null,
        phone:        profile.phone        ?? null,
        email_public: profile.email_public ?? null,
        website:      profile.website      ?? null,
        tax_id:       profile.tax_id       ?? null,
        tax_signer_name: profile.tax_signer_name ?? null,
        tax_signer_npwp: profile.tax_signer_npwp ?? null,
        tax_klu:      profile.tax_klu      ?? null,
        tax_kpp:      profile.tax_kpp      ?? null,
        npp_bpjs_tk:  profile.npp_bpjs_tk  ?? null,
        kode_bpjs_kes: profile.kode_bpjs_kes ?? null,
        timezone:     profile.timezone     ?? null,
        currency:     profile.currency     ?? null,
      };
      if (logoChanged) payload.logo_base64 = logoBase64 ? logoBase64 : null;

      const updated = await api.put('/organization/profile', payload);
      setProfile(updated);
      setLogoBase64(updated?.logo_base64 ?? logoBase64 ?? '');
      setLogoChanged(false);
      alert('Profil berhasil diperbarui');
    } catch (err: any) {
      alert(err.message || 'Gagal menyimpan');
    } finally {
      setSaving(false);
    }
  };

  const onPickLogo = (file: File | null) => {
    if (!file) return;
    setLogoFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setLogoBase64(result);
      setLogoChanged(true);
    };
    reader.readAsDataURL(file);
  };

  const renderAccountSelect = (
    moduleKey: string,
    label: string,
    description: string,
    filterClassification?: string
  ) => {
    const accounts = accountingConfig?.accounts_list || [];
    const currentVal = defaultAccountsForm[moduleKey] || '';
    const currentAccount = accounts.find((a: any) => a.id === currentVal || a.account_code === currentVal);

    return (
      <div className="erp-field" style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <label className="erp-label" style={{ fontWeight: 600, color: 'var(--text-main)', margin: 0 }}>
              {label}
            </label>
            <HintTooltip text={description} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {currentAccount && (
              <span style={{ fontSize: 10, color: '#16a34a', fontWeight: 600 }}>
                ✓ {currentAccount.account_code}
              </span>
            )}
            <span style={{ fontSize: 10.5, fontFamily: 'monospace', color: 'var(--text-faint)' }}>{moduleKey}</span>
          </div>
        </div>
        <select
          className="erp-select"
          value={currentVal}
          onChange={e => setDefaultAccountsForm(prev => ({ ...prev, [moduleKey]: e.target.value }))}
          style={{ fontSize: 12, height: 32 }}
        >
          <option value="">-- Pilih Akun COA --</option>
          {accounts
            .filter((acc: any) => !filterClassification || acc.classification === filterClassification)
            .map((acc: any) => (
              <option key={acc.id} value={acc.id}>
                {acc.account_code} - {acc.account_name} ({acc.classification})
              </option>
            ))}
        </select>
      </div>
    );
  };

  return (
    <div className="erp-page relative">
      <LoadingOverlay loading={loading || loadingAcc} text={loadingAcc ? "Memuat konfigurasi akuntansi..." : "Memuat profil..."} />
      
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Profil Organisasi & Konfigurasi</div>
          <div className="erp-topbar-sub">Identitas Organisasi, Legalitas Perusahaan, & Konfigurasi Akuntansi Terpadu</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {activeTab === 'profile' ? (
            <button
              className="erp-btn erp-btn-primary"
              onClick={save}
              disabled={saving}
              type="button"
            >
              {saving ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />}
              {saving ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={handleSyncCoa}
                disabled={syncingCoa || savingAcc}
                style={{ height: 34, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <RefreshCw size={14} className={syncingCoa ? 'erp-spin' : ''} />
                <span>{syncingCoa ? 'Menyinkronkan...' : 'Sinkronkan COA'}</span>
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => handleSaveAccountingConfig()}
                disabled={savingAcc || syncingCoa}
                style={{ height: 34, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {savingAcc ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />}
                <span>{savingAcc ? 'Menyimpan...' : 'Simpan Konfigurasi Akuntansi'}</span>
              </button>
              <a
                href="/finance/dashboard"
                className="erp-btn erp-btn-secondary"
                style={{ height: 34, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <span>Modul Akuntansi</span>
                <ArrowRight size={14} />
              </a>
            </div>
          )}
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', gap: 24, width: '100%', alignItems: 'flex-start' }}>
          
          {/* Left Navigation Menu */}
          <div style={{ width: 260, flexShrink: 0 }}>
            <div className="erp-card" style={{ padding: '8px 6px' }}>
              <div style={{ padding: '8px 12px 10px', fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Navigasi Pengaturan
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 14px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: activeTab === 'profile' ? 700 : 500,
                  background: activeTab === 'profile' ? 'var(--brand-light, rgba(37,99,235,0.08))' : 'transparent',
                  color: activeTab === 'profile' ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease'
                }}
              >
                <Building2 size={16} />
                <span>Identitas & Legalitas</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('accounting')}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 14px',
                  borderRadius: 8,
                  fontSize: 13,
                  marginTop: 4,
                  fontWeight: activeTab === 'accounting' ? 700 : 500,
                  background: activeTab === 'accounting' ? 'var(--brand-light, rgba(37,99,235,0.08))' : 'transparent',
                  color: activeTab === 'accounting' ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease'
                }}
              >
                <FileSpreadsheet size={16} />
                <span>Onboarding & Akuntansi</span>
              </button>
            </div>

            {/* Quick Status Card */}
            <div className="erp-card" style={{ marginTop: 16, padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <ShieldCheck size={15} style={{ color: '#16a34a' }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>Status Finansial</span>
              </div>
              <p style={{ fontSize: 11, color: 'var(--text-faint)', margin: 0, lineHeight: 1.35 }}>
                Pemetaan akun transaksi hotel, kasir POS, perpajakan DJP Coretax, dan periode buku aktif.
              </p>
              <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--text-faint)' }}>
                Template: <strong style={{ color: 'var(--text-main)' }}>
                  {coaTemplate === 'hospitality_hotel' ? 'Hospitality' : coaTemplate === 'retail_pos' ? 'Retail POS' : 'Umum/Jasa'}
                </strong>
              </div>
            </div>
          </div>

          {/* Right Content Area */}
          <div style={{ flex: 1, minWidth: 0, width: '100%' }}>
            {activeTab === 'profile' ? (
              <form onSubmit={save} style={{ width: '100%' }}>
                <Section icon={Building2} title="Identitas Perusahaan" description="Identitas nama resmi, legalitas hukum, dan nomor pokok wajib pajak.">
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Nama Display Organisasi</label>
                        <HintTooltip text="Nama dagang yang ditampilkan pada antarmuka sistem & dashboard." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.name ?? ''}
                        onChange={e => set('name', e.target.value)}
                        placeholder="cth: Hotel Grand Prima"
                      />
                    </div>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Nama Legal Perusahaan</label>
                        <HintTooltip text="Nama resmi badan usaha yang tercantum di akta notaris & dokumen legal." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.legal_name ?? ''}
                        onChange={e => set('legal_name', e.target.value)}
                        placeholder="cth: PT Hotel Prima Internasional"
                      />
                    </div>
                  </div>
                  
                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>NPWP / Tax ID</label>
                        <HintTooltip text="Nomor Pokok Wajib Pajak badan usaha (15 atau 16 digit)." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.tax_id ?? ''}
                        onChange={e => set('tax_id', e.target.value)}
                        placeholder="00.000.000.0-000.000"
                      />
                    </div>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Nama Penandatangan Pajak</label>
                        <HintTooltip text="Nama pejabat berwenang penandatangan faktur & bukti potong pajak." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.tax_signer_name ?? ''}
                        onChange={e => set('tax_signer_name', e.target.value)}
                        placeholder="Nama Direktur / Kuasa"
                      />
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>NPWP Penandatangan</label>
                        <HintTooltip text="NPWP 16 digit pribadi milik pejabat penandatangan faktur." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.tax_signer_npwp ?? ''}
                        onChange={e => set('tax_signer_npwp', e.target.value)}
                        placeholder="NPWP Pribadi Penandatangan"
                      />
                    </div>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Klasifikasi Lapangan Usaha (KLU)</label>
                        <HintTooltip text="Kode Klasifikasi Lapangan Usaha BPS/DJP (cth: 55110)." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.tax_klu ?? ''}
                        onChange={e => set('tax_klu', e.target.value)}
                        placeholder="Kode KLU"
                      />
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Kode KPP</label>
                        <HintTooltip text="Kantor Pelayanan Pajak tempat entitas terdaftar resmi." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.tax_kpp ?? ''}
                        onChange={e => set('tax_kpp', e.target.value)}
                        placeholder="Kantor Pelayanan Pajak"
                      />
                    </div>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Tenant Slug</label>
                        <HintTooltip text="Pengenal unik organisasi di sistem (tidak dapat diubah)." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.slug ?? ''}
                        disabled
                        style={{ background: '#f1f5f9', color: 'var(--text-faint)', cursor: 'not-allowed' }}
                      />
                    </div>
                  </div>
                </Section>

                <Section icon={Building2} title="Logo Perusahaan" description="Logo resmi untuk header cetak invoice, folio tamu, dan struk POS.">
                  <div style={{ display: 'flex', gap: 16, alignItems: 'stretch' }}>
                    <div style={{
                      width: 120,
                      height: 120,
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                      background: 'white',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {logoBase64 ? (
                        <img
                          src={logoBase64}
                          alt="Logo Perusahaan"
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <div style={{ fontSize: 11, color: 'var(--text-faint)', padding: 12, textAlign: 'center', lineHeight: 1.4 }}>
                          Belum ada logo
                        </div>
                      )}
                    </div>

                    <div style={{
                      flex: 1,
                      border: '1px dashed var(--border)',
                      background: 'var(--bg)',
                      borderRadius: 12,
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10
                    }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>Upload Logo</div>
                        <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                          Format gambar JPG/PNG, ukuran proporsional (disarankan maks. 2MB).
                        </div>
                      </div>

                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={e => onPickLogo(e.target.files?.[0] || null)}
                      />

                      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="erp-btn erp-btn-primary"
                          onClick={() => logoInputRef.current?.click()}
                          style={{ height: 32, fontSize: 12 }}
                        >
                          Pilih File
                        </button>
                        <button
                          type="button"
                          className="erp-btn erp-btn-ghost"
                          disabled={!logoBase64}
                          onClick={() => {
                            setLogoBase64('');
                            setLogoChanged(true);
                            setLogoFileName('');
                          }}
                          style={{ height: 32, fontSize: 12 }}
                        >
                          Hapus
                        </button>
                        <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                          {logoFileName ? logoFileName : (logoBase64 ? '✓ Logo tersimpan' : 'Belum memilih file')}
                        </div>
                      </div>
                    </div>
                  </div>
                </Section>

                <Section icon={Building2} title="Data Asuransi / BPJS" description="Integrasi nomor kepesertaan jaminan sosial ketenagakerjaan dan kesehatan.">
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>NPP BPJS Ketenagakerjaan</label>
                        <HintTooltip text="Nomor Pokok Perusahaan untuk pelaporan BPJS Ketenagakerjaan." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.npp_bpjs_tk ?? ''}
                        onChange={e => set('npp_bpjs_tk', e.target.value)}
                        placeholder="Nomor Pokok Perusahaan Jamsostek"
                      />
                    </div>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Kode Entitas BPJS Kesehatan</label>
                        <HintTooltip text="Kode badan usaha terdaftar di BPJS Kesehatan." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.kode_bpjs_kes ?? ''}
                        onChange={e => set('kode_bpjs_kes', e.target.value)}
                        placeholder="Kode Entitas"
                      />
                    </div>
                  </div>
                </Section>

                <Section icon={Phone} title="Kontak & Alamat" description="Informasi kontak publik dan alamat kantor pusat organisasi.">
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Email Publik</label>
                        <HintTooltip text="Email resmi untuk komunikasi publik & invoice pelanggan." />
                      </div>
                      <input
                        className="erp-input"
                        type="email"
                        value={profile.email_public ?? ''}
                        onChange={e => set('email_public', e.target.value)}
                        placeholder="info@perusahaan.com"
                      />
                    </div>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Nomor Telepon</label>
                        <HintTooltip text="Nomor telepon kantor pusat atau front desk utama." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.phone ?? ''}
                        onChange={e => set('phone', e.target.value)}
                        placeholder="+62 21..."
                      />
                    </div>
                  </div>
                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Website</label>
                        <HintTooltip text="Alamat website resmi portal perusahaan." />
                      </div>
                      <input
                        className="erp-input"
                        value={profile.website ?? ''}
                        onChange={e => set('website', e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Alamat Kantor Pusat</label>
                        <HintTooltip text="Alamat domisili lengkap untuk header dokumen faktur." />
                      </div>
                      <textarea
                        className="erp-textarea"
                        rows={2}
                        value={profile.address ?? ''}
                        onChange={e => set('address', e.target.value)}
                        placeholder="Alamat lengkap..."
                      />
                    </div>
                  </div>
                </Section>

                <Section icon={Settings} title="Konfigurasi Sistem" description="Zona waktu acuan transaksi dan mata uang dasar sistem.">
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Timezone</label>
                        <HintTooltip text="Acuan waktu pencatatan transaksi, log audit & laporan." />
                      </div>
                      <select
                        className="erp-select"
                        value={profile.timezone ?? 'Asia/Jakarta'}
                        onChange={e => set('timezone', e.target.value)}
                      >
                        <option value="Asia/Jakarta">WIB — Asia/Jakarta (UTC+7)</option>
                        <option value="Asia/Makassar">WITA — Asia/Makassar (UTC+8)</option>
                        <option value="Asia/Jayapura">WIT — Asia/Jayapura (UTC+9)</option>
                      </select>
                    </div>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Mata Uang Default</label>
                        <HintTooltip text="Mata uang dasar operasional sistem dan laporan keuangan." />
                      </div>
                      <select
                        className="erp-select"
                        value={profile.currency ?? 'IDR'}
                        onChange={e => set('currency', e.target.value)}
                      >
                        <option value="IDR">Rupiah (IDR)</option>
                        <option value="USD">US Dollar (USD)</option>
                        <option value="SGD">Singapore Dollar (SGD)</option>
                      </select>
                    </div>
                  </div>
                </Section>
              </form>
            ) : (
              /* Accounting & Fiscal Settings & Onboarding Form */
              <form onSubmit={handleSaveAccountingConfig} style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%' }}>
                
                {/* Readiness Banner */}
                <div
                  className="erp-card"
                  style={{
                    padding: '16px 20px',
                    background: 'linear-gradient(135deg, rgba(37,99,235,0.05) 0%, rgba(16,185,129,0.05) 100%)',
                    border: '1px solid rgba(37,99,235,0.2)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <span className={`chip ${accountingConfig?.is_onboarded ? 'chip-success' : 'chip-warning'}`} style={{ fontWeight: 700, fontSize: 11 }}>
                          {accountingConfig?.is_onboarded ? <CheckCircle2 size={12} style={{ marginRight: 4 }} /> : <AlertCircle size={12} style={{ marginRight: 4 }} />}
                          {accountingConfig?.is_onboarded ? 'Onboarding Selesai' : 'Perlu Setup Onboarding'}
                        </span>
                        <span className="chip chip-info" style={{ fontSize: 11 }}>SAK Indonesia</span>
                      </div>
                      <h2 style={{ fontSize: 16, fontWeight: 800, margin: '2px 0 4px', color: 'var(--text-main)' }}>
                        Konfigurasi Onboarding Akuntansi & Fiskal
                      </h2>
                      <p style={{ fontSize: 11, color: 'var(--text-faint)', margin: 0, lineHeight: 1.35 }}>
                        Template bagan akun (COA), tarif pajak (PPN & PB1), periode buku, dan akun otomatis operasional.
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button
                        type="button"
                        className="erp-btn erp-btn-secondary"
                        onClick={handleSyncCoa}
                        disabled={syncingCoa || savingAcc}
                        style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        <RefreshCw size={13} className={syncingCoa ? 'erp-spin' : ''} />
                        <span>{syncingCoa ? 'Menyinkronkan...' : 'Sinkronkan COA'}</span>
                      </button>
                      <button
                        type="submit"
                        className="erp-btn erp-btn-primary"
                        disabled={savingAcc || syncingCoa}
                        style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        {savingAcc ? <Loader2 className="erp-spin" size={13} /> : <Save size={13} />}
                        <span>{savingAcc ? 'Menyimpan...' : 'Simpan Konfigurasi'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Feedback Toast Banner */}
                  {accSaveSuccess && (
                    <div style={{
                      marginTop: 12,
                      padding: '8px 12px',
                      background: 'rgba(22, 163, 74, 0.12)',
                      border: '1px solid rgba(22, 163, 74, 0.3)',
                      borderRadius: 6,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      color: '#15803d',
                      fontSize: 11.5,
                      fontWeight: 600
                    }}>
                      <CheckCircle2 size={15} />
                      <span>{accSaveSuccess}</span>
                    </div>
                  )}

                  {/* Summary Metric Counters */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 14 }}>
                    <div style={{ background: 'var(--surface)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 10.5, color: 'var(--text-sub)', textTransform: 'uppercase', fontWeight: 600 }}>Total Akun COA</div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--brand)', marginTop: 2 }}>
                        {accountingConfig?.coa_count ?? 68} Akun
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 1 }}>Terpasang & Siap Jurnal</div>
                    </div>

                    <div style={{ background: 'var(--surface)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 10.5, color: 'var(--text-sub)', textTransform: 'uppercase', fontWeight: 600 }}>Periode Fiskal</div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: '#16a34a', marginTop: 2 }}>
                        {accountingConfig?.fiscal_periods?.length ?? 12} Bulan
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 1 }}>Tahun Buku {new Date().getFullYear()}</div>
                    </div>

                    <div style={{ background: 'var(--surface)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 10.5, color: 'var(--text-sub)', textTransform: 'uppercase', fontWeight: 600 }}>Pajak & Regulasi</div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: '#0284c7', marginTop: 2 }}>
                        {taxForm.is_pkp ? 'PKP (11%)' : 'Non-PKP'}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 1 }}>PB1 Resto/Hotel: {taxForm.pb1_rate}%</div>
                    </div>

                    <div style={{ background: 'var(--surface)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 10.5, color: 'var(--text-sub)', textTransform: 'uppercase', fontWeight: 600 }}>Valuasi Persediaan</div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: '#d97706', marginTop: 2 }}>
                        {fiscalForm.inventory_valuation_method}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-faint)', marginTop: 1 }}>Metode HPP Stok</div>
                    </div>
                  </div>
                </div>

                {/* Section 1: Konfigurasi Pajak & Regulasi Indonesia (DJP Coretax) */}
                <Section 
                  icon={Receipt} 
                  title="Pengaturan Pajak (PPN, PB1 & Coretax DJP)"
                  description="Pengaturan tarif pajak penjualan, bukti potong PPh, dan identitas wajib pajak untuk faktur."
                >
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>NPWP Perusahaan (16 Digit)</label>
                        <HintTooltip text="Format 16 digit sesuai standar DJP Coretax." />
                      </div>
                      <input
                        className="erp-input"
                        value={taxForm.tax_id}
                        onChange={e => setTaxForm(prev => ({ ...prev, tax_id: e.target.value }))}
                        placeholder="01.234.567.8-901.000 atau 16 digit"
                      />
                    </div>

                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Status PKP (Pengusaha Kena Pajak)</label>
                        <HintTooltip text="Menentukan pengenaan PPN 11% pada invoice dan folio transaksi." />
                      </div>
                      <select
                        className="erp-select"
                        value={taxForm.is_pkp ? 'true' : 'false'}
                        onChange={e => setTaxForm(prev => ({ ...prev, is_pkp: e.target.value === 'true' }))}
                      >
                        <option value="true">PKP — Wajib PPN 11% & e-Faktur</option>
                        <option value="false">Non-PKP — Bebas PPN (Omzet &lt; 4.8 Miliar)</option>
                      </select>
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Tarif PPN Standar (%)</label>
                        <HintTooltip text="Tarif PPN umum undang-undang HPP (default 11%)." />
                      </div>
                      <input
                        type="number"
                        step="0.1"
                        className="erp-input"
                        value={taxForm.default_tax_rate}
                        onChange={e => setTaxForm(prev => ({ ...prev, default_tax_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="11"
                      />
                    </div>

                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Tarif PB1 Resto & Hotel (%)</label>
                        <HintTooltip text="Pajak daerah restoran, cafe, dan akomodasi kamar hotel (default 10%)." />
                      </div>
                      <input
                        type="number"
                        step="0.1"
                        className="erp-input"
                        value={taxForm.pb1_rate}
                        onChange={e => setTaxForm(prev => ({ ...prev, pb1_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="10"
                      />
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Tarif PPh Final UMKM (%)</label>
                        <HintTooltip text="Tarif PPh Final omzet bruto PP 55 (default 0.5%)." />
                      </div>
                      <input
                        type="number"
                        step="0.1"
                        className="erp-input"
                        value={taxForm.pph_final_rate}
                        onChange={e => setTaxForm(prev => ({ ...prev, pph_final_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="0.5"
                      />
                    </div>

                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Tarif PPh 23 Jasa (%)</label>
                        <HintTooltip text="Potongan PPh 23 untuk transaksi jasa rekanan/vendor (default 2%)." />
                      </div>
                      <input
                        type="number"
                        step="0.1"
                        className="erp-input"
                        value={taxForm.pph23_rate}
                        onChange={e => setTaxForm(prev => ({ ...prev, pph23_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="2.0"
                      />
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Nama Penandatangan Faktur</label>
                        <HintTooltip text="Nama resmi pejabat yang tercantum di faktur pajak." />
                      </div>
                      <input
                        className="erp-input"
                        value={taxForm.tax_signer_name}
                        onChange={e => setTaxForm(prev => ({ ...prev, tax_signer_name: e.target.value }))}
                        placeholder="Nama Direktur / Kuasa Pajak"
                      />
                    </div>

                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>NPWP Penandatangan (16 Digit)</label>
                        <HintTooltip text="NPWP pribadi milik pejabat penandatangan faktur." />
                      </div>
                      <input
                        className="erp-input"
                        value={taxForm.tax_signer_npwp}
                        onChange={e => setTaxForm(prev => ({ ...prev, tax_signer_npwp: e.target.value }))}
                        placeholder="16 digit NPWP pribadi"
                      />
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Klasifikasi Lapangan Usaha (KLU)</label>
                        <HintTooltip text="Kode klasifikasi usaha resmi DJP/BPS." />
                      </div>
                      <input
                        className="erp-input"
                        value={taxForm.tax_klu}
                        onChange={e => setTaxForm(prev => ({ ...prev, tax_klu: e.target.value }))}
                        placeholder="cth: 55110 (Hotel) / 56101 (Restoran)"
                      />
                    </div>

                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Kantor Pelayanan Pajak (KPP)</label>
                        <HintTooltip text="KPP tempat NPWP perusahaan terdaftar." />
                      </div>
                      <input
                        className="erp-input"
                        value={taxForm.tax_kpp}
                        onChange={e => setTaxForm(prev => ({ ...prev, tax_kpp: e.target.value }))}
                        placeholder="cth: KPP Pratama Jakarta Pusat"
                      />
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Integrasi e-Faktur Coretax</label>
                        <HintTooltip text="Otomatisasi format ekspor ke aplikasi e-Faktur DJP Coretax." />
                      </div>
                      <select
                        className="erp-select"
                        value={taxForm.enable_efaktur ? 'true' : 'false'}
                        onChange={e => setTaxForm(prev => ({ ...prev, enable_efaktur: e.target.value === 'true' }))}
                      >
                        <option value="true">Aktif — Format Ekspor XML/CSV & Validasi NPWP Coretax</option>
                        <option value="false">Nonaktif — Pembukuan Internal Tanpa Ekspor e-Faktur</option>
                      </select>
                    </div>
                  </div>
                </Section>

                {/* Section 3: Periode Fiskal & Valuasi Persediaan */}
                <Section 
                  icon={Calendar} 
                  title="Periode Fiskal & Valuasi Persediaan"
                  description="Atur bulan awal buku, metode perhitungan HPP stok, dan proteksi tanggal tutup buku."
                >
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Bulan Awal Tahun Buku</label>
                        <HintTooltip text="Awal siklus 12 bulan pembukuan buku besar (default Januari)." />
                      </div>
                      <select
                        className="erp-select"
                        value={fiscalForm.fiscal_year_start_month}
                        onChange={e => setFiscalForm(prev => ({ ...prev, fiscal_year_start_month: parseInt(e.target.value) || 1 }))}
                      >
                        <option value={1}>Januari (Standar Indonesia)</option>
                        <option value={4}>April</option>
                        <option value={7}>Juli</option>
                        <option value={10}>Oktober</option>
                      </select>
                    </div>

                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Metode Valuasi Persediaan</label>
                        <HintTooltip text="Dasar perhitungan HPP stok barang dan bahan baku gudang/POS." />
                      </div>
                      <select
                        className="erp-select"
                        value={fiscalForm.inventory_valuation_method}
                        onChange={e => setFiscalForm(prev => ({ ...prev, inventory_valuation_method: e.target.value }))}
                      >
                        <option value="FIFO">FIFO (First-In, First-Out) — Standar SAK</option>
                        <option value="AVCO">AVCO (Biaya Rata-Rata Bergerak)</option>
                      </select>
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Mata Uang Pembukuan</label>
                        <HintTooltip text="Mata uang dasar pencatatan buku besar dan neraca saldo." />
                      </div>
                      <select
                        className="erp-select"
                        value={fiscalForm.currency}
                        onChange={e => setFiscalForm(prev => ({ ...prev, currency: e.target.value }))}
                      >
                        <option value="IDR">IDR — Rupiah Indonesia (Rp)</option>
                        <option value="USD">USD — US Dollar ($)</option>
                        <option value="SGD">SGD — Singapore Dollar (S$)</option>
                      </select>
                    </div>

                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Pembulatan Kasir POS & Folio</label>
                        <HintTooltip text="Selisih pembulatan kasir dicatat ke akun pembulatan kas." />
                      </div>
                      <select
                        className="erp-select"
                        value={fiscalForm.cash_rounding}
                        onChange={e => setFiscalForm(prev => ({ ...prev, cash_rounding: parseInt(e.target.value) || 0 }))}
                      >
                        <option value={0}>Tanpa Pembulatan (Persis Transaksi)</option>
                        <option value={50}>Bulatkan ke Rp 50 Terdekat</option>
                        <option value={100}>Bulatkan ke Rp 100 Terdekat (Standar)</option>
                        <option value={500}>Bulatkan ke Rp 500 Terdekat</option>
                        <option value={1000}>Bulatkan ke Rp 1.000 Terdekat</option>
                      </select>
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <label className="erp-label" style={{ margin: 0 }}>Kunci Transaksi Sebelum Tanggal (Lock Date)</label>
                        <HintTooltip text="Anti-backdating: transaksi pada atau sebelum tanggal ini terkunci dari perubahan." />
                      </div>
                      <input
                        type="date"
                        className="erp-input"
                        value={fiscalForm.lock_date || ''}
                        onChange={e => setFiscalForm(prev => ({ ...prev, lock_date: e.target.value }))}
                      />
                    </div>
                  </div>
                </Section>

                {/* Section 4: Pemetaan Akun Utama Terhubung (Default Linked Accounts) */}
                <Section 
                  icon={Layers} 
                  title="Pemetaan Akun Transaksi Otomatis (Default Linked Accounts)"
                  description="Hubungkan akun COA ke mesin penjurnalan otomatis transaksi kasir, reservasi hotel, dan persediaan."
                >
                  <div className="erp-two-col-grid">
                    {/* Grup A: Kas & Bank */}
                    <div style={{ background: 'var(--bg)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--brand)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Coins size={14} />
                        <span>A. Kas & Bank Operasional</span>
                      </div>
                      {renderAccountSelect('CASH_DEFAULT', 'Kas Kasir POS & Kas Kecil', 'Kas fisik & petty cash kasir', 'ASSET')}
                      {renderAccountSelect('BANK_DEFAULT', 'Rekening Bank Operasional', 'Rekening transfer bank, EDC & QRIS', 'ASSET')}
                    </div>

                    {/* Grup B: Piutang & Hutang */}
                    <div style={{ background: 'var(--bg)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--brand)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <BookOpen size={14} />
                        <span>B. Piutang & Hutang Usaha</span>
                      </div>
                      {renderAccountSelect('AR_DEFAULT', 'Piutang Usaha (Guest Ledger)', 'Piutang tamu & invoice tagihan', 'ASSET')}
                      {renderAccountSelect('AP_DEFAULT', 'Hutang Usaha Supplier (AP)', 'Kewajiban tagihan supplier', 'LIABILITY')}
                      {renderAccountSelect('UNBILLED_AP', 'Hutang Belum Ditagih (Unbilled)', 'Penerimaan PO sebelum invoice', 'LIABILITY')}
                    </div>

                    {/* Grup C: Pajak & Retribusi */}
                    <div style={{ background: 'var(--bg)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--brand)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Percent size={14} />
                        <span>C. PPN & Pajak Daerah PB1</span>
                      </div>
                      {renderAccountSelect('VAT_OUT', 'Hutang PPN Keluaran (11%)', 'PPN dipungut dari tamu/pembeli', 'LIABILITY')}
                      {renderAccountSelect('VAT_IN', 'Piutang PPN Masukan', 'PPN dibayar atas pembelian vendor', 'ASSET')}
                      {renderAccountSelect('PB1_OUT', 'Hutang Pajak Daerah PB1 (10%)', 'Pajak daerah resto & kamar hotel', 'LIABILITY')}
                    </div>

                    {/* Grup D: Pendapatan & HPP */}
                    <div style={{ background: 'var(--bg)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--brand)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Receipt size={14} />
                        <span>D. Pendapatan, HPP & Persediaan</span>
                      </div>
                      {renderAccountSelect('ROOM_REVENUE', 'Pendapatan Sewa Kamar Hotel', 'Kredit otomatis room charge kamar', 'REVENUE')}
                      {renderAccountSelect('FB_REVENUE', 'Pendapatan Restoran & F&B POS', 'Kredit otomatis transaksi F&B', 'REVENUE')}
                      {renderAccountSelect('SALES_REVENUE', 'Pendapatan Penjualan Retail POS', 'Penjualan retail/barang toko', 'REVENUE')}
                      {renderAccountSelect('COGS_DEFAULT', 'Beban Pokok Penjualan (HPP)', 'Debit otomatis pengurangan stok', 'COGS')}
                      {renderAccountSelect('INVENTORY_DEFAULT', 'Persediaan Barang Dagang (Stock)', 'Saldo persediaan barang gudang', 'ASSET')}
                    </div>

                    {/* Grup E: Ekuitas */}
                    <div style={{ background: 'var(--bg)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)', gridColumn: '1 / -1' }}>
                      <div style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--brand)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <ShieldCheck size={14} />
                        <span>E. Ekuitas & Saldo Awal</span>
                      </div>
                      <div className="erp-two-col-grid" style={{ gap: 12 }}>
                        {renderAccountSelect('RETAINED_EARNINGS', 'Laba Ditahan (Retained Earnings)', 'Akumulasi laba/rugi tutup buku tahunan', 'EQUITY')}
                        {renderAccountSelect('OPENING_BALANCE_EQUITY', 'Saldo Awal Neraca (Opening Equity)', 'Penyeimbang neraca saldo awal migrasi', 'EQUITY')}
                      </div>
                    </div>
                  </div>
                </Section>

                {/* Save Bar */}
                <div
                  className="erp-card"
                  style={{
                    padding: '12px 18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                    Pengaturan akun dan pajak akan langsung diterapkan ke transaksi baru.
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      type="button"
                      className="erp-btn erp-btn-secondary"
                      onClick={handleSyncCoa}
                      disabled={syncingCoa || savingAcc}
                      style={{ height: 32, fontSize: 12 }}
                    >
                      <RefreshCw size={13} className={syncingCoa ? 'erp-spin' : ''} style={{ marginRight: 6 }} />
                      Sinkronkan Ulang COA
                    </button>
                    <button
                      type="submit"
                      className="erp-btn erp-btn-primary"
                      disabled={savingAcc || syncingCoa}
                      style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      {savingAcc ? <Loader2 className="erp-spin" size={13} /> : <Save size={13} />}
                      <span>{savingAcc ? 'Menyimpan...' : 'Simpan Konfigurasi Akuntansi'}</span>
                    </button>
                  </div>
                </div>

                {/* Section: Enterprise Policies */}
                <Section 
                  icon={BookOpen} 
                  title="Ringkasan Kebijakan Penjurnalan Otomatis"
                  description="Alur otomatisasi posting transaksi operasional ke buku besar."
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ padding: '10px 14px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-main)', marginBottom: 2 }}>
                        Hotel & Front Desk
                      </div>
                      <p style={{ fontSize: 11, color: 'var(--text-faint)', margin: 0, lineHeight: 1.35 }}>
                        Check-in, room charge malam, deposit tamu, dan folio kasir otomatis membukukan pendapatan kamar serta kas/piutang.
                      </p>
                    </div>

                    <div style={{ padding: '10px 14px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-main)', marginBottom: 2 }}>
                        POS Retail & Restoran
                      </div>
                      <p style={{ fontSize: 11, color: 'var(--text-faint)', margin: 0, lineHeight: 1.35 }}>
                        Penjualan kasir langsung membukukan kas/EDC/QRIS, memungut PB1/PPN, dan memotong HPP stok persediaan otomatis.
                      </p>
                    </div>

                    <div style={{ padding: '10px 14px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-main)', marginBottom: 2 }}>
                        Payroll & PPh 21
                      </div>
                      <p style={{ fontSize: 11, color: 'var(--text-faint)', margin: 0, lineHeight: 1.35 }}>
                        Penggajian bulanan otomatis membukukan beban gaji, potongan BPJS, dan PPh 21 TER ke buku besar.
                      </p>
                    </div>
                  </div>
                </Section>

              </form>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
