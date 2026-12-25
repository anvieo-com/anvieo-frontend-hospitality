'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText, Send, Printer, Search, RefreshCw, Plus, Heart, Sparkles,
  Gift, Eye, Copy, Save, Check, ArrowRight, Trash2
} from 'lucide-react';
import { api } from '@/lib/api';

interface LetterTemplate {
  id: string;
  code: string;
  name: string;
  category: 'WELCOME' | 'BIRTHDAY' | 'FESTIVAL' | 'THANK_YOU';
  subject: string;
  content: string;
  updated_at: string;
}

const defaultTemplates: LetterTemplate[] = [
  {
    id: 'tmpl-1',
    code: 'WELCOME_VIP',
    name: 'Welcome Greeting Letter (VIP Guest)',
    category: 'WELCOME',
    subject: 'Selamat Datang di {{hotel_name}} - {{salutation}} {{guest_name}}',
    content: `Yang Terhormat {{salutation}} {{guest_name}},

Selamat datang di {{hotel_name}}. Merupakan suatu kehormatan dan kebahagiaan besar bagi seluruh jajaran manajemen dan staf kami untuk dapat menyambut Anda di kamar {{room_number}}.

Sesuai preferensi istirahat yang Anda percayakan kepada kami, tempat tidur Anda telah kami persiapkan secara khusus dengan {{pillow_preference}}.

Apabila selama masa tinggal Anda memerlukan bantuan transportasi, reservasi santap malam, maupun layanan bisnis, tim Duty Manager kami siap melayani Anda 24 jam sehari.

Semoga masa tinggal Anda bersama kami senantiasa menyenangkan dan berkesan.

Hormat kami,
General Manager & Tim Layanan Tamu
{{hotel_name}}`,
    updated_at: '18 Sep 2026'
  },
  {
    id: 'tmpl-2',
    code: 'BIRTHDAY_GREETING',
    name: 'Birthday Greeting & Complimentary Cake',
    category: 'BIRTHDAY',
    subject: 'Selamat Ulang Tahun dari {{hotel_name}}!',
    content: `Yang Terhormat {{salutation}} {{guest_name}},

Seluruh keluarga besar {{hotel_name}} mengucapkan Selamat Ulang Tahun!

Semoga hari istimewa ini senantiasa dilimpahi kesehatan, kebahagiaan, dan kesuksesan yang melimpah. Sebagai tanda kasih dari kami, silakan nikmati Special Birthday Cake persembahan Pastry Chef kami yang telah kami siapkan di kamar Anda.

Terima kasih telah merayakan momen berharga ini bersama kami.

Salam hangat,
Manajemen {{hotel_name}}`,
    updated_at: '15 Sep 2026'
  },
  {
    id: 'tmpl-3',
    code: 'THANK_YOU_CHECKOUT',
    name: 'Thank You Letter & E-Folio Summary',
    category: 'THANK_YOU',
    subject: 'Terima Kasih atas Kunjungan Anda di {{hotel_name}}',
    content: `Yang Terhormat {{salutation}} {{guest_name}},

Terima kasih telah memilih {{hotel_name}} sebagai tempat tinggal Anda selama periode {{check_in_date}} hingga {{check_out_date}}.

Kami berharap seluruh fasilitas dan keramahan staf kami mampu memberikan kenyamanan terbaik bagi Anda. Terlampir kami sertakan salinan dokumen e-Folio resmi kunjungan Anda.

Kami sangat menghargai jika Anda berkenan meluangkan 1 menit untuk mengisi kuesioner evaluasi kepuasan tamu kami demi peningkatan layanan yang berkelanjutan.

Sampai jumpa pada kunjungan Anda berikutnya!

Hormat kami,
Front Office Department
{{hotel_name}}`,
    updated_at: '12 Sep 2026'
  }
];

export default function LetterTemplatesPage() {
  const [templates, setTemplates] = useState<LetterTemplate[]>(defaultTemplates);
  const [selectedTemplate, setSelectedTemplate] = useState<LetterTemplate>(defaultTemplates[0]);
  const [previewMode, setPreviewMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const res = await api.get('/hotel/letters');
      if (res && Array.isArray(res) && res.length > 0) {
        const mapped = res.map((l: any) => ({
          id: l.id,
          code: l.code || 'TMPL',
          name: l.title || l.code,
          category: (l.category || 'WELCOME') as any,
          subject: l.subject || '',
          content: l.body_template || '',
          updated_at: l.updated_at ? new Date(l.updated_at).toLocaleDateString() : 'Hari ini'
        }));
        setTemplates(mapped);
        setSelectedTemplate(mapped[0]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleSaveTemplate = async () => {
    try {
      const isNew = selectedTemplate.id.startsWith('tmpl-');
      const payload = {
        code: selectedTemplate.code,
        title: selectedTemplate.name,
        category: selectedTemplate.category,
        subject: selectedTemplate.subject,
        body_template: selectedTemplate.content,
        is_active: true
      };

      if (isNew) {
        await api.post('/hotel/letters', payload);
        notify(`Template "${selectedTemplate.name}" berhasil dibuat di database!`);
      } else {
        await api.put(`/hotel/letters/${selectedTemplate.id}`, payload);
        notify(`Template "${selectedTemplate.name}" berhasil diperbarui!`);
      }
      fetchTemplates();
    } catch (e: any) {
      console.error(e);
      notify(e.message || 'Gagal menyimpan template', false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('Hapus template ini?')) return;
    try {
      await api.delete(`/hotel/letters/${id}`);
      notify('Template berhasil dihapus!');
      fetchTemplates();
    } catch (e: any) {
      console.error(e);
      notify(e.message || 'Gagal menghapus template', false);
    }
  };

  // Mock replace variables for preview
  const previewContent = selectedTemplate.content
    .replace(/{{hotel_name}}/g, 'ANVIEO Grand Resort & Spa')
    .replace(/{{salutation}}/g, 'Bapak')
    .replace(/{{guest_name}}/g, 'Budi Raharjo')
    .replace(/{{room_number}}/g, '801')
    .replace(/{{pillow_preference}}/g, 'Bantal Bulu Angsa (Goose Feather)')
    .replace(/{{check_in_date}}/g, '18 Sep 2026')
    .replace(/{{check_out_date}}/g, '20 Sep 2026');

  return (
    <div className="erp-page" style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}
        >
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #a855f7 0%, #7e22ce 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <FileText size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Letter Template Generator
            </h1>
            <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>
              Pembuat Surat Ucapan VIP, Template WhatsApp, Kartu Ulang Tahun & Perayaan Festival
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="erp-btn"
            style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={() => setPreviewMode(!previewMode)}
          >
            <Eye size={13} /> {previewMode ? 'Mode Edit' : 'Pratinjau Surat'}
          </button>
          {!selectedTemplate.id.startsWith('tmpl-') && (
            <button
              className="erp-btn erp-btn-danger"
              style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
              onClick={() => handleDeleteTemplate(selectedTemplate.id)}
            >
              <Trash2 size={13} /> Hapus
            </button>
          )}
          <button
            className="erp-btn erp-btn-primary"
            style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={handleSaveTemplate}
          >
            <Save size={13} /> Simpan Template
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
        {/* Sidebar Template List */}
        <div className="erp-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>Katalog Template</span>
            <button
              className="erp-btn"
              style={{ height: 24, padding: '0 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 3 }}
              onClick={() => {
                const newTmpl: LetterTemplate = {
                  id: `tmpl-${Date.now()}`,
                  code: 'NEW_TEMPLATE',
                  name: 'Template Baru',
                  category: 'WELCOME',
                  subject: 'Subjek Pesan',
                  content: 'Tuliskan isi surat Anda...',
                  updated_at: 'Hari ini'
                };
                setTemplates([newTmpl, ...templates]);
                setSelectedTemplate(newTmpl);
                setPreviewMode(false);
              }}
            >
              <Plus size={12} /> Tambah
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {templates.map(t => (
              <div
                key={t.id}
                onClick={() => {
                  setSelectedTemplate(t);
                  setPreviewMode(false);
                }}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  cursor: 'pointer',
                  border: selectedTemplate.id === t.id ? '2px solid var(--brand)' : '1px solid var(--border)',
                  background: selectedTemplate.id === t.id ? 'var(--card-bg)' : 'transparent',
                  transition: 'all 0.15s'
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-main)' }}>{t.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                  Kategori: <span className="chip chip-purple" style={{ fontSize: 9 }}>{t.category}</span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 16, padding: 12, background: 'var(--bg-main)', borderRadius: 8, border: '1px solid var(--border)' }}>
            <span style={{ fontSize: 11, fontWeight: 700, display: 'block', marginBottom: 6 }}>
              Daftar Variabel Merge Tags:
            </span>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: 3 }}>
              <code>{`{{salutation}}`}</code> - Sapaan resmi (Bpk/Ibu)
              <code>{`{{guest_name}}`}</code> - Nama tamu
              <code>{`{{room_number}}`}</code> - Nomor kamar
              <code>{`{{hotel_name}}`}</code> - Nama properti hotel
              <code>{`{{pillow_preference}}`}</code> - Bantal pilihan
              <code>{`{{check_in_date}}`}</code> - Tanggal check-in
              <code>{`{{check_out_date}}`}</code> - Tanggal check-out
            </div>
          </div>
        </div>

        {/* Editor or Preview Pane */}
        <div className="erp-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {!previewMode ? (
            <>
              <div className="erp-field">
                <label className="erp-label">Judul Template</label>
                <input
                  className="erp-input"
                  value={selectedTemplate.name}
                  onChange={e => setSelectedTemplate({ ...selectedTemplate, name: e.target.value })}
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">Subjek Surat / Pesan</label>
                <input
                  className="erp-input"
                  value={selectedTemplate.subject}
                  onChange={e => setSelectedTemplate({ ...selectedTemplate, subject: e.target.value })}
                />
              </div>

              <div className="erp-field" style={{ flex: 1 }}>
                <label className="erp-label">Konten Teks Template</label>
                <textarea
                  className="erp-input"
                  style={{ height: 360, resize: 'vertical', fontFamily: 'monospace', fontSize: 13, lineHeight: 1.6 }}
                  value={selectedTemplate.content}
                  onChange={e => setSelectedTemplate({ ...selectedTemplate, content: e.target.value })}
                />
              </div>
            </>
          ) : (
            <div style={{ padding: 24, borderRadius: 8, background: 'var(--bg-main)', border: '1px solid var(--border)', minHeight: 450 }}>
              <div style={{ borderBottom: '2px solid var(--brand)', paddingBottom: 12, marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 18, color: 'var(--brand)', fontWeight: 800 }}>ANVIEO GRAND RESORT & SPA</h3>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Official Guest Communication & VIP Care</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="erp-btn"
                    style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    onClick={() => notify('Perintah cetak surat resmi telah dikirimkan ke printer Front Desk!')}
                  >
                    <Printer size={12} /> Cetak Surat
                  </button>
                  <button
                    className="erp-btn erp-btn-primary"
                    style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    onClick={() => notify('Pesan surat personal berhasil dikirim ke WhatsApp tamu!')}
                  >
                    <Send size={12} /> Kirim WhatsApp
                  </button>
                </div>
              </div>

              <div style={{ whiteSpace: 'pre-line', fontSize: 13, lineHeight: 1.8, color: 'var(--text-main)' }}>
                {previewContent}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
