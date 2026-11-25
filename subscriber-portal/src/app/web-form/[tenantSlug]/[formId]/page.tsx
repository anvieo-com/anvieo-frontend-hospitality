'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { CheckCircle2, ShieldCheck, Send, AlertCircle } from 'lucide-react';

export default function PublicWebFormPage({
  params,
}: {
  params: Promise<{ tenantSlug: string; formId: string }>;
}) {
  const unwrappedParams = React.use(params);
  const { tenantSlug, formId } = unwrappedParams;

  const [loading, setLoading] = useState(true);
  const [formMeta, setFormMeta] = useState<any>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    name: '',
    email: '',
    phone: '',
    organization_name: '',
    expected_pax: '50',
    description: '',
    consent_pdp: false,
    _hp_trap: '', // Honeypot anti-spam
  });

  useEffect(() => {
    async function loadMeta() {
      setLoading(true);
      try {
        const res = await api.get(`/crm/public/web-forms/${tenantSlug}/${formId}`);
        setFormMeta(res?.data || res || {});
      } catch (err: any) {
        setError('Formulir tidak ditemukan atau sudah tidak aktif.');
      } finally {
        setLoading(false);
      }
    }
    loadMeta();
  }, [tenantSlug, formId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.consent_pdp) {
      alert('Persetujuan pemrosesan data pribadi (UU PDP) wajib dicentang.');
      return;
    }
    // Check honeypot
    if (formData._hp_trap) {
      // Silently pretend success to bots
      setSubmitted(true);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await api.post(`/crm/public/web-forms/${tenantSlug}/${formId}/submit`, {
        title: formData.title || `Inquiry Acara: ${formData.organization_name || formData.name}`,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        organization_name: formData.organization_name,
        expected_pax: Number(formData.expected_pax) || 50,
        description: formData.description,
        consent_pdp: formData.consent_pdp,
        _hp_trap: formData._hp_trap,
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.message || 'Gagal mengirimkan formulir. Silakan coba kembali.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ fontSize: 14, color: '#64748b' }}>Memuat formulir...</div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: 20 }}>
        <div
          style={{
            maxWidth: 500,
            width: '100%',
            background: '#ffffff',
            borderRadius: 8,
            padding: 32,
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
            textAlign: 'center',
          }}
        >
          <CheckCircle2 size={48} style={{ color: '#16a34a', margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
            Pengajuan Berhasil Dikirim
          </h2>
          <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.6 }}>
            {formMeta?.success_message || 'Terima kasih atas ketertarikan Anda. Tim representatif sales kami akan segera menghubungi Anda dalam kurun waktu 1x24 jam kerja.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '40px 20px', display: 'flex', justifyContent: 'center' }}>
      <div
        style={{
          maxWidth: 580,
          width: '100%',
          background: '#ffffff',
          borderRadius: 8,
          border: '1px solid #e2e8f0',
          padding: 32,
          boxShadow: '0 4px 16px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ marginBottom: 24, textAlign: 'center' }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>
            {formMeta?.title || 'Formulir Reservasi & Penawaran Acara'}
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>
            {formMeta?.description || 'Silakan lengkapi formulir di bawah ini untuk konsultasi paket banquet, MICE, atau pemesanan kamar rombongan.'}
          </p>
        </div>

        {error && (
          <div style={{ padding: 12, borderRadius: 6, background: '#fee2e2', color: '#dc2626', fontSize: 13, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Honeypot trap hidden field */}
          <div style={{ display: 'none' }}>
            <label htmlFor="_hp_trap">Jangan isi ini jika Anda manusia</label>
            <input
              id="_hp_trap"
              name="_hp_trap"
              tabIndex={-1}
              autoComplete="off"
              value={formData._hp_trap}
              onChange={(e) => setFormData({ ...formData, _hp_trap: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#0f172a', marginBottom: 4 }}>
              Nama Lengkap Pemohon / PIC *
            </label>
            <input
              className="erp-input"
              style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              placeholder="Contoh: Rian Pratama"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#0f172a', marginBottom: 4 }}>
                Alamat Email *
              </label>
              <input
                type="email"
                className="erp-input"
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                placeholder="rian@company.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#0f172a', marginBottom: 4 }}>
                Nomor Telepon / WhatsApp *
              </label>
              <input
                className="erp-input"
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                placeholder="08123456789"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#0f172a', marginBottom: 4 }}>
                Perusahaan / Instansi (Opsional)
              </label>
              <input
                className="erp-input"
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                placeholder="PT Inovasi Mandiri"
                value={formData.organization_name}
                onChange={(e) => setFormData({ ...formData, organization_name: e.target.value })}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#0f172a', marginBottom: 4 }}>
                Estimasi Tamu (Pax)
              </label>
              <input
                type="number"
                className="erp-input"
                style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid #cbd5e1' }}
                value={formData.expected_pax}
                onChange={(e) => setFormData({ ...formData, expected_pax: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#0f172a', marginBottom: 4 }}>
              Rencana Tanggal & Kebutuhan Acara
            </label>
            <textarea
              className="erp-input"
              rows={3}
              style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid #cbd5e1' }}
              placeholder="Contoh: Rencana acara seminar tanggal 15 Desember 2026, butuh proyektor dan coffee break 2x..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          {/* UU PDP Consent Mandatory Checkbox */}
          <div
            style={{
              padding: 12,
              borderRadius: 6,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
            }}
          >
            <input
              type="checkbox"
              id="consent_pdp"
              checked={formData.consent_pdp}
              onChange={(e) => setFormData({ ...formData, consent_pdp: e.target.checked })}
              style={{ marginTop: 2, accentColor: '#2563eb', cursor: 'pointer' }}
              required
            />
            <label htmlFor="consent_pdp" style={{ fontSize: 11, color: '#475569', lineHeight: 1.5, cursor: 'pointer' }}>
              <strong>Persetujuan Pemrosesan Data Pribadi (UU PDP No. 27/2022):</strong> Saya dengan sadar menyetujui
              bahwa data pribadi yang saya masukkan diproses oleh pihak hotel untuk keperluan komunikasi penawaran,
              reservasi, dan layanan pelanggan resmi.
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: '10px 16px',
              borderRadius: 6,
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              fontWeight: 600,
              fontSize: 14,
              cursor: submitting ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              marginTop: 4,
            }}
          >
            <Send size={15} />
            {submitting ? 'Mengirimkan Formulir...' : 'Kirim Permintaan Penawaran'}
          </button>
        </form>
      </div>
    </div>
  );
}
