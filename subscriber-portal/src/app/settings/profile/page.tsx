'use client';

import React, { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { 
  Building2, 
  Phone, 
  Settings, 
  Save, 
  Loader2, 
  AlertCircle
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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [profile, setProfile] = useState<any>({});
  const [logoBase64, setLogoBase64] = useState<string>('');
  const [logoChanged, setLogoChanged] = useState(false);
  const [logoFileName, setLogoFileName] = useState<string>('');
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let mounted = true;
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

  return (
    <div className="erp-page relative">
      <LoadingOverlay loading={loading} text="Memuat profil..." />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Organisation Profile</div>
          <div className="erp-topbar-sub">Detail identitas dan konfigurasi perusahaan</div>
        </div>
        <button
          className="erp-btn erp-btn-primary"
          onClick={save}
          disabled={saving}
          type="button"
        >
          {saving ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />}
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>

      <div className="erp-scroll">
        <form onSubmit={save} style={{ maxWidth: 900, margin: '0 auto' }}>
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
      </div>
    </div>
  );
}
