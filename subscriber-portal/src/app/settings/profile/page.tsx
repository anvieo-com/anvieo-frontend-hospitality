'use client';

import React, { useState, useEffect, useRef } from 'react';
import { api, apiErrorMessage } from '@/lib/api';
import { loadHotelIdentity } from '@/lib/hotelIdentity';
import { Building2, Phone, Settings, Save, Loader2 } from 'lucide-react';
import LoadingOverlay from '@/components/LoadingOverlay';
import AccountingSetup from './AccountingSetup';

function Section({
  icon: Icon, title, description, children, collapsible = false,
}: {
  icon: typeof Building2;
  title: string;
  description?: string;
  children: React.ReactNode;
  collapsible?: boolean;
}) {
  const heading = <span className="erp-card-label inline-flex!"><Icon size={14} />{title}</span>;
  const body = <div className="px-4! pb-4! pt-2!">{description && <p className="erp-topbar-sub mb-3!">{description}</p>}{children}</div>;

  return collapsible ? (
    <details className="erp-card mb-3!">
      <summary className="cursor-pointer px-4! py-3!">{heading}</summary>
      {body}
    </details>
  ) : (
    <section className="erp-card mb-3!">
      <h2 className="px-4! py-3!">{heading}</h2>
      {body}
    </section>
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
  const [activeTab, setActiveTab] = useState<'profile' | 'accounting' | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [profile, setProfile] = useState<any>({});
  const [logoBase64, setLogoBase64] = useState<string>('');
  const [logoChanged, setLogoChanged] = useState(false);
  const [logoFileName, setLogoFileName] = useState<string>('');
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const [notice, setNotice] = useState('');

  function changeTab(tab: 'profile' | 'accounting') {
    const url = new URL(window.location.href);
    if (tab === 'accounting') url.searchParams.set('tab', tab);
    else url.searchParams.delete('tab');
    window.history.replaceState(null, '', url);
    setActiveTab(tab);
  }

  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    setActiveTab(tab === 'accounting' ? 'accounting' : 'profile');
  }, []);

  useEffect(() => {
    if (activeTab !== 'profile') return;
    let mounted = true;
    setError(null);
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
        if (mounted) setError(apiErrorMessage(err, 'Gagal memuat profil organisasi.'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [activeTab]);

  const set = (field: string, value: string) =>
    setProfile((p: any) => ({ ...p, [field]: value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice('');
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
      // Dokumen cetak hotel langsung memakai logo baru
      if (logoChanged) loadHotelIdentity().catch(() => undefined);
      setNotice('Profil berhasil diperbarui.');
    } catch (err) {
      setError(apiErrorMessage(err, 'Profil gagal disimpan.'));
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

  return (
    <div className="erp-page">
      <LoadingOverlay loading={!activeTab || (activeTab === 'profile' && loading)} text="Memuat profil…" />
      <header className="erp-topbar">
        <div><h1 className="erp-topbar-title">Profil Organisasi</h1></div>
        {activeTab === 'profile' && (
          <button className="erp-btn erp-btn-primary" form="organization-profile" type="submit" disabled={saving || loading}>
            {saving ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />}
            {saving ? 'Menyimpan…' : 'Simpan profil'}
          </button>
        )}
      </header>
      <div className="erp-scroll">
        <nav aria-label="Pengaturan organisasi" className="mb-4! flex flex-wrap gap-2 border-b border-[var(--border)] pb-3!">
          <button type="button" onClick={() => changeTab('profile')} aria-pressed={activeTab === 'profile'} className={`erp-btn ${activeTab === 'profile' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}>
            Profil perusahaan
          </button>
          <button type="button" onClick={() => changeTab('accounting')} aria-pressed={activeTab === 'accounting'} className={`erp-btn ${activeTab === 'accounting' ? 'erp-btn-primary' : 'erp-btn-secondary'}`}>
            Akuntansi
          </button>
        </nav>
        {activeTab === 'accounting' && <AccountingSetup />}
        {activeTab === 'profile' && (
          <form id="organization-profile" onSubmit={save} style={{ maxWidth: 1050 }}>
            {error && <p className="mb-3! text-[var(--danger)]" role="alert">{error}</p>}
            {notice && <p className="mb-3! text-[var(--success)]" role="status">{notice}</p>}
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

            <Section icon={Building2} title="Logo Perusahaan" collapsible description="Logo resmi untuk header cetak invoice, folio tamu, dan struk POS.">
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

            <Section icon={Building2} title="Data Asuransi / BPJS" collapsible description="Integrasi nomor kepesertaan jaminan sosial ketenagakerjaan dan kesehatan.">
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

            <Section icon={Settings} title="Konfigurasi Sistem" collapsible description="Zona waktu acuan transaksi dan mata uang dasar sistem.">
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
        )}
      </div>
    </div>
  );
}
