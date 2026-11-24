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
  Lock,
  Unlock,
  Coins,
  BookOpen,
  Receipt,
  Percent,
  Sliders,
  Check,
  Building,
  Store,
  Briefcase
} from 'lucide-react';
import LoadingOverlay from "@/components/LoadingOverlay";

/* ── SECTION BLOCK ──────────────────────────────────── */
function Section({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <div className="erp-card" style={{ marginBottom: 16 }}>
      <div className="erp-card-header">
        <span className="erp-card-label">
          <Icon size={14} />
          {title}
        </span>
      </div>
      <div style={{ padding: '16px 20px' }}>
        {children}
      </div>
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

  const handleApplyTemplate = async (templateKey: string) => {
    const templateName = templateKey === 'hospitality_hotel' 
      ? 'Hospitality (Hotel, Villa & Restoran)' 
      : templateKey === 'retail_pos' 
      ? 'Retail & Minimarket' 
      : 'Usaha Jasa & Umum';
    if (!confirm(`Terapkan template sektor "${templateName}" dan sinkronkan Bagan Akun SAK?`)) return;
    setSyncingCoa(true);
    try {
      setCoaTemplate(templateKey);
      await api.post('/organization/accounting-config/initialize-coa', { template: templateKey });
      alert(`Bagan Akun Standar SAK berhasil disesuaikan dengan template ${templateName}!`);
      await loadAccountingConfig();
    } catch (err: any) {
      alert("Gagal menerapkan template: " + (err.message || err));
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
      <div className="erp-field" style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <label className="erp-label" style={{ fontWeight: 600, color: 'var(--text-main)', margin: 0 }}>
            {label}
          </label>
          <span style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--text-faint)' }}>{moduleKey}</span>
        </div>
        <select
          className="erp-select"
          value={currentVal}
          onChange={e => setDefaultAccountsForm(prev => ({ ...prev, [moduleKey]: e.target.value }))}
          style={{ fontSize: 12 }}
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
        <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 3 }}>
          {description}
          {currentAccount && (
            <span style={{ marginLeft: 6, color: 'var(--brand)', fontWeight: 600 }}>
              • Terhubung: {currentAccount.account_code} - {currentAccount.account_name}
            </span>
          )}
        </div>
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
            <div className="erp-card" style={{ marginTop: 16, padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <ShieldCheck size={16} style={{ color: '#16a34a' }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>Status Finansial</span>
              </div>
              <p style={{ fontSize: 11, color: 'var(--text-sub)', margin: 0, lineHeight: 1.4 }}>
                Konfigurasi di tab ini mengatur pemetaan akun transaksi otomatis hotel, kasir POS, perpajakan DJP Coretax, dan periode pembukuan aktif.
              </p>
              <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--text-faint)' }}>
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
                <Section icon={Building2} title="Identitas Perusahaan">
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Nama Display Organisasi</label>
                      <input
                        className="erp-input"
                        value={profile.name ?? ''}
                        onChange={e => set('name', e.target.value)}
                        placeholder="cth: PT Maju Jaya"
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Nama Legal Perusahaan</label>
                      <input
                        className="erp-input"
                        value={profile.legal_name ?? ''}
                        onChange={e => set('legal_name', e.target.value)}
                        placeholder="Nama resmi di akta..."
                      />
                    </div>
                  </div>
                  
                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">NPWP / Tax ID</label>
                      <input
                        className="erp-input"
                        value={profile.tax_id ?? ''}
                        onChange={e => set('tax_id', e.target.value)}
                        placeholder="00.000.000.0-000.000"
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Nama Penandatangan Pajak</label>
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
                      <label className="erp-label">NPWP Penandatangan</label>
                      <input
                        className="erp-input"
                        value={profile.tax_signer_npwp ?? ''}
                        onChange={e => set('tax_signer_npwp', e.target.value)}
                        placeholder="NPWP Pribadi Penandatangan"
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Klasifikasi Lapangan Usaha (KLU)</label>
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
                      <label className="erp-label">Kode KPP</label>
                      <input
                        className="erp-input"
                        value={profile.tax_kpp ?? ''}
                        onChange={e => set('tax_kpp', e.target.value)}
                        placeholder="Kantor Pelayanan Pajak"
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Tenant Slug</label>
                      <input
                        className="erp-input"
                        value={profile.slug ?? ''}
                        disabled
                        style={{ background: '#f1f5f9', color: 'var(--text-faint)', cursor: 'not-allowed' }}
                      />
                    </div>
                  </div>
                </Section>

                <Section icon={Building2} title="Logo Perusahaan">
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
                        <div style={{ fontSize: 12, color: 'var(--text-faint)', padding: 12, textAlign: 'center', lineHeight: 1.4 }}>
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
                        <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-main)' }}>Upload Logo</div>
                        <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                          Disimpan sebagai base64 (bytea) dan dipakai sebagai logo PXL.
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
                          style={{ height: 34 }}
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
                          style={{ height: 34 }}
                        >
                          Hapus
                        </button>
                        <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>
                          {logoFileName ? logoFileName : (logoBase64 ? 'Logo tersimpan' : 'Belum memilih file')}
                        </div>
                      </div>
                    </div>
                  </div>
                </Section>

                <Section icon={Building2} title="Data Asuransi / BPJS">
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">NPP BPJS Ketenagakerjaan</label>
                      <input
                        className="erp-input"
                        value={profile.npp_bpjs_tk ?? ''}
                        onChange={e => set('npp_bpjs_tk', e.target.value)}
                        placeholder="Nomor Pokok Perusahaan Jamsostek"
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Kode Entitas BPJS Kesehatan</label>
                      <input
                        className="erp-input"
                        value={profile.kode_bpjs_kes ?? ''}
                        onChange={e => set('kode_bpjs_kes', e.target.value)}
                        placeholder="Kode Entitas"
                      />
                    </div>
                  </div>
                </Section>

                <Section icon={Phone} title="Kontak & Alamat">
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Email Publik</label>
                      <input
                        className="erp-input"
                        type="email"
                        value={profile.email_public ?? ''}
                        onChange={e => set('email_public', e.target.value)}
                        placeholder="info@perusahaan.com"
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Nomor Telepon</label>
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
                      <label className="erp-label">Website</label>
                      <input
                        className="erp-input"
                        value={profile.website ?? ''}
                        onChange={e => set('website', e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Alamat Kantor Pusat</label>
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

                <Section icon={Settings} title="Konfigurasi Sistem">
                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Timezone</label>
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
                      <label className="erp-label">Mata Uang Default</label>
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
              <form onSubmit={handleSaveAccountingConfig} style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
                
                {/* Readiness Banner */}
                <div
                  className="erp-card"
                  style={{
                    padding: '20px 24px',
                    background: 'linear-gradient(135deg, rgba(37,99,235,0.06) 0%, rgba(16,185,129,0.06) 100%)',
                    border: '1px solid rgba(37,99,235,0.2)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                    <div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <span className={`chip ${accountingConfig?.is_onboarded ? 'chip-success' : 'chip-warning'}`} style={{ fontWeight: 700 }}>
                          {accountingConfig?.is_onboarded ? <CheckCircle2 size={12} style={{ marginRight: 4 }} /> : <AlertCircle size={12} style={{ marginRight: 4 }} />}
                          {accountingConfig?.is_onboarded ? 'Onboarding Selesai & Aktif' : 'Perlu Setup Onboarding'}
                        </span>
                        <span className="chip chip-info">SAK Indonesia / Double-Entry</span>
                      </div>
                      <h2 style={{ fontSize: 18, fontWeight: 800, margin: '4px 0', color: 'var(--text-main)' }}>
                        Konfigurasi Onboarding Akuntansi, Perpajakan & Periode Fiskal
                      </h2>
                      <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: 0 }}>
                        Atur template bagan akun (COA), regulasi perpajakan Indonesia (PPN 11%, PB1 10%, DJP Coretax), kebijakan tutup buku, dan pemetaan akun otomatis ke operasional kasir & reservasi.
                      </p>
                    </div>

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
                        type="submit"
                        className="erp-btn erp-btn-primary"
                        disabled={savingAcc || syncingCoa}
                        style={{ height: 34, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        {savingAcc ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />}
                        <span>{savingAcc ? 'Menyimpan...' : 'Simpan Konfigurasi'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Feedback Toast Banner */}
                  {accSaveSuccess && (
                    <div style={{
                      marginTop: 14,
                      padding: '10px 14px',
                      background: 'rgba(22, 163, 74, 0.12)',
                      border: '1px solid rgba(22, 163, 74, 0.3)',
                      borderRadius: 6,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      color: '#15803d',
                      fontSize: 12,
                      fontWeight: 600
                    }}>
                      <CheckCircle2 size={16} />
                      <span>{accSaveSuccess}</span>
                    </div>
                  )}

                  {/* Summary Metric Counters */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginTop: 16 }}>
                    <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', textTransform: 'uppercase', fontWeight: 600 }}>Total Akun COA</div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--brand)', marginTop: 4 }}>
                        {accountingConfig?.coa_count ?? 68} Akun
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>Terpasang & Siap Jurnal</div>
                    </div>

                    <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', textTransform: 'uppercase', fontWeight: 600 }}>Periode Fiskal</div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: '#16a34a', marginTop: 4 }}>
                        {accountingConfig?.fiscal_periods?.length ?? 12} Bulan
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>Tahun Buku {new Date().getFullYear()}</div>
                    </div>

                    <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', textTransform: 'uppercase', fontWeight: 600 }}>Pajak & Regulasi</div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: '#0284c7', marginTop: 4 }}>
                        {taxForm.is_pkp ? 'PKP (PPN 11%)' : 'Non-PKP'}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>PB1 Resto/Hotel: {taxForm.pb1_rate}%</div>
                    </div>

                    <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', textTransform: 'uppercase', fontWeight: 600 }}>Valuasi Persediaan</div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: '#d97706', marginTop: 4 }}>
                        {fiscalForm.inventory_valuation_method}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>Metode Pembukuan HPP</div>
                    </div>
                  </div>
                </div>

                {/* Section 1: Template Bagan Akun (COA) */}
                <Section icon={Sliders} title="Template Bagan Akun (COA) & Industri Bisnis">
                  <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 14 }}>
                    Pilih profil industri yang sesuai untuk organisasi Anda. Template ini menyediakan akun standar yang disesuaikan untuk proses bisnis operasional:
                  </p>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginBottom: 8 }}>
                    {[
                      {
                        key: 'hospitality_hotel',
                        icon: Building,
                        title: 'Hospitality (Hotel & Resto)',
                        badge: 'Rekomendasi',
                        desc: 'Dilengkapi akun Pendapatan Kamar (4-11000), Restoran F&B (4-12000), dan Pajak Daerah PB1 10% (2-15040).'
                      },
                      {
                        key: 'retail_pos',
                        icon: Store,
                        title: 'Retail & Minimarket',
                        badge: 'POS & Toko',
                        desc: 'Dioptimalkan untuk Kasir Point-of-Sale, Persediaan Stok Barang Dagang (1-13000), HPP, dan PPN Keluaran 11%.'
                      },
                      {
                        key: 'general_services',
                        icon: Briefcase,
                        title: 'Usaha Jasa & Umum',
                        badge: 'SAK Standar',
                        desc: 'Bagan akun standar SAK EMKM/ETAP untuk perusahaan jasa profesional, kantor, dan perdagangan umum.'
                      }
                    ].map(tmpl => {
                      const isSelected = coaTemplate === tmpl.key;
                      const IconComp = tmpl.icon;
                      return (
                        <div
                          key={tmpl.key}
                          onClick={() => setCoaTemplate(tmpl.key)}
                          style={{
                            border: isSelected ? '2px solid var(--brand)' : '1px solid var(--border)',
                            background: isSelected ? 'rgba(37,99,235,0.04)' : 'var(--surface)',
                            borderRadius: 8,
                            padding: '14px 16px',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between'
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <div style={{
                                  width: 30,
                                  height: 30,
                                  borderRadius: 6,
                                  background: isSelected ? 'var(--brand)' : 'rgba(0,0,0,0.05)',
                                  color: isSelected ? '#fff' : 'var(--text-sub)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}>
                                  <IconComp size={16} />
                                </div>
                                <div>
                                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>{tmpl.title}</div>
                                  <span className={`chip ${isSelected ? 'chip-success' : 'chip-info'}`} style={{ fontSize: 10, padding: '1px 6px' }}>
                                    {tmpl.badge}
                                  </span>
                                </div>
                              </div>
                              <input
                                type="radio"
                                name="coaTemplateRadio"
                                checked={isSelected}
                                onChange={() => setCoaTemplate(tmpl.key)}
                                style={{ cursor: 'pointer', marginTop: 4 }}
                              />
                            </div>
                            <p style={{ fontSize: 11, color: 'var(--text-sub)', margin: 0, lineHeight: 1.4 }}>
                              {tmpl.desc}
                            </p>
                          </div>
                          
                          <div style={{ marginTop: 12, paddingTop: 8, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              className="erp-btn erp-btn-secondary"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleApplyTemplate(tmpl.key);
                              }}
                              disabled={syncingCoa}
                              style={{ fontSize: 11, padding: '4px 8px', height: 26 }}
                            >
                              <RefreshCw size={11} className={syncingCoa && coaTemplate === tmpl.key ? 'erp-spin' : ''} style={{ marginRight: 4 }} />
                              Terapkan Template Ini
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Section>

                {/* Section 2: Konfigurasi Pajak & Regulasi Indonesia (DJP Coretax) */}
                <Section icon={Receipt} title="Konfigurasi Pajak & Regulasi Indonesia (Coretax DJP)">
                  <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 14 }}>
                    Parameter perpajakan untuk penerbitan faktur pajak, potongan PPh, perhitungan PB1 Resto/Hotel, dan pelaporan Surat Pemberitahuan (SPT):
                  </p>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">NPWP Entitas Perusahaan (16 Digit)</label>
                      <input
                        className="erp-input"
                        value={taxForm.tax_id}
                        onChange={e => setTaxForm(prev => ({ ...prev, tax_id: e.target.value }))}
                        placeholder="cth: 01.234.567.8-901.000 atau 16 digit"
                      />
                      <span className="erp-hint">Nomor Pokok Wajib Pajak 16 digit format terbaru DJP Coretax.</span>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Status Pengusaha Kena Pajak (PKP)</label>
                      <select
                        className="erp-select"
                        value={taxForm.is_pkp ? 'true' : 'false'}
                        onChange={e => setTaxForm(prev => ({ ...prev, is_pkp: e.target.value === 'true' }))}
                      >
                        <option value="true">Ya — Pengusaha Kena Pajak (Wajib PPN & e-Faktur)</option>
                        <option value="false">Tidak — Non-PKP (Bebas PPN / Omzet Di Bawah 4.8 Miliar)</option>
                      </select>
                      <span className="erp-hint">Menentukan apakah tagihan POS dan Folio dikenakan PPN Keluaran.</span>
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Tarif PPN Standar (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        className="erp-input"
                        value={taxForm.default_tax_rate}
                        onChange={e => setTaxForm(prev => ({ ...prev, default_tax_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="11"
                      />
                      <span className="erp-hint">Tarif PPN umum undang-undang HPP (default 11%).</span>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Tarif Pajak Barang & Jasa Tertentu / PB1 Resto & Hotel (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        className="erp-input"
                        value={taxForm.pb1_rate}
                        onChange={e => setTaxForm(prev => ({ ...prev, pb1_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="10"
                      />
                      <span className="erp-hint">Pajak daerah PB1 restoran, cafe, dan akomodasi hotel (default 10%).</span>
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Tarif PPh Final UMKM PP 55 (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        className="erp-input"
                        value={taxForm.pph_final_rate}
                        onChange={e => setTaxForm(prev => ({ ...prev, pph_final_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="0.5"
                      />
                      <span className="erp-hint">Tarif PPh Final omzet bruto UMKM sesuai PP 55/2022 (default 0.5%).</span>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Tarif PPh 23 Potongan Jasa (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        className="erp-input"
                        value={taxForm.pph23_rate}
                        onChange={e => setTaxForm(prev => ({ ...prev, pph23_rate: parseFloat(e.target.value) || 0 }))}
                        placeholder="2.0"
                      />
                      <span className="erp-hint">Potongan PPh Pasal 23 untuk transaksi jasa rekanan (default 2%).</span>
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Nama Pejabat Penandatangan Faktur Pajak</label>
                      <input
                        className="erp-input"
                        value={taxForm.tax_signer_name}
                        onChange={e => setTaxForm(prev => ({ ...prev, tax_signer_name: e.target.value }))}
                        placeholder="Nama resmi Direktur / Kuasa Pajak"
                      />
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">NPWP Penandatangan Faktur (16 Digit)</label>
                      <input
                        className="erp-input"
                        value={taxForm.tax_signer_npwp}
                        onChange={e => setTaxForm(prev => ({ ...prev, tax_signer_npwp: e.target.value }))}
                        placeholder="16 digit NPWP pribadi penandatangan"
                      />
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Klasifikasi Lapangan Usaha (KLU Pajak)</label>
                      <input
                        className="erp-input"
                        value={taxForm.tax_klu}
                        onChange={e => setTaxForm(prev => ({ ...prev, tax_klu: e.target.value }))}
                        placeholder="cth: 55110 (Perhotelan) / 56101 (Restoran)"
                      />
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Kantor Pelayanan Pajak (KPP Terdaftar)</label>
                      <input
                        className="erp-input"
                        value={taxForm.tax_kpp}
                        onChange={e => setTaxForm(prev => ({ ...prev, tax_kpp: e.target.value }))}
                        placeholder="cth: KPP Pratama Balikpapan Timur"
                      />
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Integrasi e-Faktur & Validasi Coretax DJP</label>
                      <select
                        className="erp-select"
                        value={taxForm.enable_efaktur ? 'true' : 'false'}
                        onChange={e => setTaxForm(prev => ({ ...prev, enable_efaktur: e.target.value === 'true' }))}
                      >
                        <option value="true">Aktif — Otomatisasi Format e-Faktur Coretax XML/CSV & Validasi NPWP</option>
                        <option value="false">Nonaktif — Pembukuan Internal Tanpa Ekspor e-Faktur</option>
                      </select>
                    </div>
                  </div>
                </Section>

                {/* Section 3: Periode Fiskal & Valuasi Persediaan */}
                <Section icon={Calendar} title="Periode Fiskal & Kebijakan Valuasi Pembukuan">
                  <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 14 }}>
                    Tentukan bulan awal tahun buku, metode pembebanan harga pokok persediaan (HPP), dan tanggal proteksi pembukuan:
                  </p>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Bulan Awal Tahun Buku (Fiscal Start Month)</label>
                      <select
                        className="erp-select"
                        value={fiscalForm.fiscal_year_start_month}
                        onChange={e => setFiscalForm(prev => ({ ...prev, fiscal_year_start_month: parseInt(e.target.value) || 1 }))}
                      >
                        <option value={1}>Januari (Standar Kalender Pajak Indonesia)</option>
                        <option value={4}>April</option>
                        <option value={7}>Juli</option>
                        <option value={10}>Oktober</option>
                      </select>
                      <span className="erp-hint">Siklus 12 periode bulanan dihitung mulai bulan ini.</span>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Metode Valuasi Persediaan (Inventory Valuation)</label>
                      <select
                        className="erp-select"
                        value={fiscalForm.inventory_valuation_method}
                        onChange={e => setFiscalForm(prev => ({ ...prev, inventory_valuation_method: e.target.value }))}
                      >
                        <option value="FIFO">FIFO (First-In, First-Out) — Real-time FIFO Ledger SAK</option>
                        <option value="AVCO">AVCO (Moving Weighted Average) — Biaya Rata-Rata Bergerak</option>
                      </select>
                      <span className="erp-hint">Menentukan dasar perhitungan HPP pada transaksi kasir POS & gudang.</span>
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Mata Uang Pembukuan Utama</label>
                      <select
                        className="erp-select"
                        value={fiscalForm.currency}
                        onChange={e => setFiscalForm(prev => ({ ...prev, currency: e.target.value }))}
                      >
                        <option value="IDR">IDR — Rupiah Indonesia (Rp)</option>
                        <option value="USD">USD — United States Dollar ($)</option>
                        <option value="SGD">SGD — Singapore Dollar (S$)</option>
                      </select>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Kebijakan Pembulatan Kas POS & Folio</label>
                      <select
                        className="erp-select"
                        value={fiscalForm.cash_rounding}
                        onChange={e => setFiscalForm(prev => ({ ...prev, cash_rounding: parseInt(e.target.value) || 0 }))}
                      >
                        <option value={0}>Tanpa Pembulatan (Persis Sesuai Nilai Transaksi)</option>
                        <option value={50}>Dibulatkan ke Rp 50 Terdekat</option>
                        <option value={100}>Dibulatkan ke Rp 100 Terdekat (Standar Kasir)</option>
                        <option value={500}>Dibulatkan ke Rp 500 Terdekat</option>
                        <option value={1000}>Dibulatkan ke Rp 1.000 Terdekat</option>
                      </select>
                      <span className="erp-hint">Selisih pembulatan kas akan otomatis dicatat ke akun pembulatan kasir.</span>
                    </div>
                  </div>

                  <div className="erp-form-row" style={{ marginTop: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label">Tanggal Kunci Pembukuan (Cut-Off / Lock Date)</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={fiscalForm.lock_date || ''}
                        onChange={e => setFiscalForm(prev => ({ ...prev, lock_date: e.target.value }))}
                      />
                      <span className="erp-hint">Transaksi pada atau sebelum tanggal ini dikunci (Anti-Backdating Guard). Kosongkan jika belum dikunci.</span>
                    </div>
                  </div>
                </Section>

                {/* Section 4: Pemetaan Akun Utama Terhubung (Default Linked Accounts) */}
                <Section icon={Layers} title="Pemetaan Akun Utama Terhubung (Default Linked Accounts)">
                  <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 16 }}>
                    Petakan akun buku besar (COA) berikut ke mesin penjurnalan otomatis ANVIEO saat transaksi kasir, reservasi hotel, pengadaan, dan persediaan berlangsung:
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                    {/* Grup A: Kas & Bank */}
                    <div style={{ background: 'var(--bg)', padding: '14px 16px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--brand)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Coins size={15} />
                        <span>A. Kas & Bank Operasional</span>
                      </div>
                      {renderAccountSelect('CASH_DEFAULT', 'Kas Kasir POS & Kas Kecil', 'Menampung penerimaan uang tunai kasir & petty cash.', 'ASSET')}
                      {renderAccountSelect('BANK_DEFAULT', 'Rekening Bank Operasional', 'Menampung mutasi transfer bank, EDC, QRIS, & payroll.', 'ASSET')}
                    </div>

                    {/* Grup B: Piutang & Hutang */}
                    <div style={{ background: 'var(--bg)', padding: '14px 16px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--brand)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <BookOpen size={15} />
                        <span>B. Piutang & Hutang Usaha</span>
                      </div>
                      {renderAccountSelect('AR_DEFAULT', 'Piutang Usaha (Guest / City Ledger)', 'Piutang tamu hotel, instansi korporasi, dan invoice kredit.', 'ASSET')}
                      {renderAccountSelect('AP_DEFAULT', 'Hutang Usaha Supplier (AP)', 'Kewajiban pembayaran invoice pembelian barang/jasa supplier.', 'LIABILITY')}
                      {renderAccountSelect('UNBILLED_AP', 'Hutang Belum Ditagih (Unbilled AP)', 'Akun perantara penerimaan barang PO sebelum tagihan datang.', 'LIABILITY')}
                    </div>

                    {/* Grup C: Pajak & Retribusi */}
                    <div style={{ background: 'var(--bg)', padding: '14px 16px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--brand)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Percent size={15} />
                        <span>C. Pajak Pertambahan Nilai & Pajak Daerah</span>
                      </div>
                      {renderAccountSelect('VAT_OUT', 'Hutang PPN Keluaran (VAT Out 11%)', 'PPN dipungut dari tamu / pembeli pada invoice penjualan.', 'LIABILITY')}
                      {renderAccountSelect('VAT_IN', 'Piutang PPN Masukan (VAT In)', 'PPN dibayar kepada supplier atas pembelian barang kena pajak.', 'ASSET')}
                      {renderAccountSelect('PB1_OUT', 'Hutang Pajak Daerah PB1 Resto-Hotel (10%)', 'Pajak restoran, makanan & kamar disetor ke Bapenda Daerah.', 'LIABILITY')}
                    </div>

                    {/* Grup D: Pendapatan & HPP */}
                    <div style={{ background: 'var(--bg)', padding: '14px 16px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--brand)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Receipt size={15} />
                        <span>D. Pendapatan, HPP & Persediaan</span>
                      </div>
                      {renderAccountSelect('ROOM_REVENUE', 'Pendapatan Sewa Kamar Hotel', 'Kredit otomatis saat room charge malam di-post ke folio.', 'REVENUE')}
                      {renderAccountSelect('FB_REVENUE', 'Pendapatan Restoran & F&B POS', 'Kredit otomatis transaksi kasir cafe/resto & minibar.', 'REVENUE')}
                      {renderAccountSelect('SALES_REVENUE', 'Pendapatan Penjualan Retail POS', 'Penjualan barang dagang toko/minimarket & merchandise.', 'REVENUE')}
                      {renderAccountSelect('COGS_DEFAULT', 'Beban Pokok Penjualan (HPP)', 'Debit otomatis pengurangan stok barang saat penjualan terjadi.', 'COGS')}
                      {renderAccountSelect('INVENTORY_DEFAULT', 'Persediaan Barang Dagang (Stock)', 'Nilai saldo aset persediaan barang di gudang utama.', 'ASSET')}
                    </div>

                    {/* Grup E: Ekuitas */}
                    <div style={{ background: 'var(--bg)', padding: '14px 16px', borderRadius: 8, border: '1px solid var(--border)', gridColumn: '1 / -1' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--brand)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <ShieldCheck size={15} />
                        <span>E. Ekuitas & Saldo Awal</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14 }}>
                        {renderAccountSelect('RETAINED_EARNINGS', 'Laba Ditahan (Retained Earnings)', 'Akun akumulasi laba/rugi bersih dari penutupan buku tahunan.', 'EQUITY')}
                        {renderAccountSelect('OPENING_BALANCE_EQUITY', 'Saldo Awal Neraca (Opening Balance Equity)', 'Penyeimbang neraca saldo awal saat migrasi cut-off data awal.', 'EQUITY')}
                      </div>
                    </div>
                  </div>
                </Section>

                {/* Save Bar */}
                <div
                  className="erp-card"
                  style={{
                    padding: '16px 20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                    Pastikan seluruh pemetaan akun dan tarif pajak telah sesuai dengan kebijakan entitas sebelum menyimpan.
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <button
                      type="button"
                      className="erp-btn erp-btn-secondary"
                      onClick={handleSyncCoa}
                      disabled={syncingCoa || savingAcc}
                      style={{ height: 36 }}
                    >
                      <RefreshCw size={14} className={syncingCoa ? 'erp-spin' : ''} style={{ marginRight: 6 }} />
                      Sinkronkan Ulang COA
                    </button>
                    <button
                      type="submit"
                      className="erp-btn erp-btn-primary"
                      disabled={savingAcc || syncingCoa}
                      style={{ height: 36, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      {savingAcc ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />}
                      <span>{savingAcc ? 'Menyimpan...' : 'Simpan Konfigurasi Akuntansi & Pajak'}</span>
                    </button>
                  </div>
                </div>

                {/* Section: Fiscal Periods Reference */}
                <Section icon={Calendar} title={`Daftar Periode Fiskal Bulanan (Tahun Buku ${new Date().getFullYear()})`}>
                  <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 14 }}>
                    Periode pembukuan berjalan. Transaksi pada periode yang terkunci akan otomatis ditolak oleh sistem keamanan (Anti-Backdating Guard).
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                    {accountingConfig?.fiscal_periods?.map((fp: any) => (
                      <div
                        key={fp.id}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          background: 'var(--surface)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                            {fp.period_name}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                            {fp.start_date} s/d {fp.end_date}
                          </div>
                        </div>
                        <span
                          className={`chip ${fp.is_locked ? 'chip-danger' : 'chip-success'}`}
                          style={{ fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          {fp.is_locked ? <Lock size={10} /> : <Unlock size={10} />}
                          <span>{fp.is_locked ? 'Terkunci' : 'Terbuka'}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </Section>

                {/* Section: Enterprise Policies */}
                <Section icon={BookOpen} title="Kebijakan Jurnal Otomatis Lintas Modul">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                    <div style={{ padding: '12px 14px', background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)', marginBottom: 4 }}>
                        🏨 Hotel & Front Desk
                      </div>
                      <p style={{ fontSize: 11, color: 'var(--text-sub)', margin: 0, lineHeight: 1.4 }}>
                        Setiap transaksi check-in, deposit tamu, room charge, dan pelunasan folio otomatis menghasilkan jurnal memorial ke pendapatan sewa kamar hotel dan kas/bank.
                      </p>
                    </div>

                    <div style={{ padding: '12px 14px', background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)', marginBottom: 4 }}>
                        🛒 POS Retail & Restoran
                      </div>
                      <p style={{ fontSize: 11, color: 'var(--text-sub)', margin: 0, lineHeight: 1.4 }}>
                        Penjualan kasir POS langsung mendebit kas/QRIS/EDC, mengkredit pendapatan penjualan, memungut PB1/PPN, dan membukukan HPP serta pengurangan stok persediaan otomatis.
                      </p>
                    </div>

                    <div style={{ padding: '12px 14px', background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)', marginBottom: 4 }}>
                        💼 Payroll & PPh 21
                      </div>
                      <p style={{ fontSize: 11, color: 'var(--text-sub)', margin: 0, lineHeight: 1.4 }}>
                        Proses penggajian bulanan menghitung potongan PPh 21 tarif efektif rata-rata (TER PP 58) dan langsung memposting jurnal beban gaji ke buku besar.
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
