'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Mail,
  Inbox,
  Send,
  FileText,
  Trash2,
  Plus,
  RefreshCw,
  Settings,
  Paperclip,
  CheckCircle2,
  Clock,
  ChevronRight,
} from 'lucide-react';

export default function CrmMailClientPage() {
  const { can, canCreate } = useCrmPerm('mail');

  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<any[]>([]);
  const [folder, setFolder] = useState<'inbox' | 'sent' | 'draft' | 'trash'>('inbox');
  const [selectedMessage, setSelectedMessage] = useState<any | null>(null);

  // Account Setup Modal
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountData, setAccountData] = useState({
    email_address: '',
    sender_name: '',
    imap_host: 'imap.mail.com',
    imap_port: 993,
    imap_ssl: true,
    smtp_host: 'smtp.mail.com',
    smtp_port: 465,
    smtp_ssl: true,
    password: '',
  });

  // Compose Modal
  const [showCompose, setShowCompose] = useState(false);
  const [composeData, setComposeData] = useState({
    to: '',
    subject: '',
    body: '',
  });
  const [sending, setSending] = useState(false);

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/mail/messages?folder=${folder}`);
      const list = res?.data || res?.items || res || [];
      setMessages(list);
      if (list.length > 0 && !selectedMessage) {
        setSelectedMessage(list[0]);
      }
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat pesan email', false);
    } finally {
      setLoading(false);
    }
  }, [folder, selectedMessage]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post('/crm/mail/send', composeData);
      notify('Email berhasil dikirim');
      setShowCompose(false);
      setComposeData({ to: '', subject: '', body: '' });
      fetchMessages();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengirim email', false);
    } finally {
      setSending(false);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/crm/mail/account', accountData);
      notify('Konfigurasi akun email 1:1 berhasil disimpan');
      setShowAccountModal(false);
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan konfigurasi email', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Menghubungkan ke Kotak Surat..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">CRM Mail Client</div>
          <div className="erp-topbar-sub">
            Email terintegrasi 1:1 per sales rep (IMAP/SMTP terisolasi), riwayat interaksi prospek otomatis
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="erp-btn"
            onClick={() => setShowAccountModal(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Settings size={14} /> Pengaturan Akun
          </button>
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={() => setShowCompose(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Send size={14} /> Tulis Email Baru
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '220px 320px 1fr',
            gap: 16,
            height: 'calc(100vh - 180px)',
            minHeight: 480,
          }}
        >
          {/* Folders List */}
          <div className="erp-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-faint)', textTransform: 'uppercase', marginBottom: 6 }}>
              Folder Email
            </div>
            <button
              type="button"
              onClick={() => { setFolder('inbox'); setSelectedMessage(null); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 6,
                border: 'none',
                background: folder === 'inbox' ? 'var(--brand-light, #eff6ff)' : 'transparent',
                color: folder === 'inbox' ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                fontWeight: folder === 'inbox' ? 600 : 400,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Inbox size={15} /> Kotak Masuk
            </button>
            <button
              type="button"
              onClick={() => { setFolder('sent'); setSelectedMessage(null); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 6,
                border: 'none',
                background: folder === 'sent' ? 'var(--brand-light, #eff6ff)' : 'transparent',
                color: folder === 'sent' ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                fontWeight: folder === 'sent' ? 600 : 400,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Send size={15} /> Terkirim
            </button>
            <button
              type="button"
              onClick={() => { setFolder('draft'); setSelectedMessage(null); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 6,
                border: 'none',
                background: folder === 'draft' ? 'var(--brand-light, #eff6ff)' : 'transparent',
                color: folder === 'draft' ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                fontWeight: folder === 'draft' ? 600 : 400,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <FileText size={15} /> Draf
            </button>
            <button
              type="button"
              onClick={() => { setFolder('trash'); setSelectedMessage(null); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 6,
                border: 'none',
                background: folder === 'trash' ? 'var(--brand-light, #eff6ff)' : 'transparent',
                color: folder === 'trash' ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                fontWeight: folder === 'trash' ? 600 : 400,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Trash2 size={15} /> Sampah
            </button>
          </div>

          {/* Messages Column */}
          <div className="erp-card" style={{ padding: 12, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'capitalize' }}>{folder} ({messages.length})</span>
              <button type="button" className="erp-btn-icon" onClick={fetchMessages} title="Refresh">
                <RefreshCw size={12} />
              </button>
            </div>

            {messages.map((m) => (
              <div
                key={m.id}
                onClick={() => setSelectedMessage(m)}
                style={{
                  padding: 10,
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: selectedMessage?.id === m.id ? 'var(--brand-light)' : 'var(--surface)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {m.subject || '(Tanpa Judul)'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>{m.from_address || m.to_address}</div>
                <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 4 }}>
                  {m.created_at ? new Date(m.created_at).toLocaleDateString('id-ID') : '-'}
                </div>
              </div>
            ))}

            {messages.length === 0 && !loading && (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-faint)', fontSize: 12 }}>
                Folder {folder} kosong.
              </div>
            )}
          </div>

          {/* Message Reader Pane */}
          <div className="erp-card" style={{ padding: 16, overflowY: 'auto' }}>
            {selectedMessage ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-main)' }}>
                    {selectedMessage.subject || '(Tanpa Judul)'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 4 }}>
                    Dari: <strong>{selectedMessage.from_address}</strong> &bull; Kepada: <strong>{selectedMessage.to_address}</strong>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                    Waktu: {selectedMessage.created_at ? new Date(selectedMessage.created_at).toLocaleString('id-ID') : '-'}
                  </div>
                </div>

                <div
                  style={{
                    paddingTop: 16,
                    borderTop: '1px solid var(--border)',
                    fontSize: 13,
                    color: 'var(--text-main)',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {selectedMessage.body || selectedMessage.text_body || 'Tidak ada teks isi pesan.'}
                </div>
              </div>
            ) : (
              <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-faint)', fontSize: 13 }}>
                Pilih pesan dari daftar untuk membaca isi surat.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Account Settings Modal */}
      {showAccountModal && (
        <div className="erp-overlay" onClick={() => setShowAccountModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Konfigurasi Akun Email Saya</div>
              <button className="erp-btn-icon" onClick={() => setShowAccountModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSaveAccount}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Alamat Email *</label>
                  <input
                    type="email"
                    className="erp-input"
                    placeholder="sales.rep@hotel.com"
                    value={accountData.email_address}
                    onChange={(e) => setAccountData({ ...accountData, email_address: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Nama Pengirim (Sender Name) *</label>
                  <input
                    className="erp-input"
                    placeholder="Rina Sales ANVIEO"
                    value={accountData.sender_name}
                    onChange={(e) => setAccountData({ ...accountData, sender_name: e.target.value })}
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
                  <div>
                    <label className="erp-label">IMAP Host</label>
                    <input
                      className="erp-input"
                      value={accountData.imap_host}
                      onChange={(e) => setAccountData({ ...accountData, imap_host: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="erp-label">Port</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={accountData.imap_port}
                      onChange={(e) => setAccountData({ ...accountData, imap_port: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
                  <div>
                    <label className="erp-label">SMTP Host</label>
                    <input
                      className="erp-input"
                      value={accountData.smtp_host}
                      onChange={(e) => setAccountData({ ...accountData, smtp_host: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="erp-label">Port</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={accountData.smtp_port}
                      onChange={(e) => setAccountData({ ...accountData, smtp_port: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div>
                  <label className="erp-label">Kata Sandi / App Password *</label>
                  <input
                    type="password"
                    className="erp-input"
                    value={accountData.password}
                    onChange={(e) => setAccountData({ ...accountData, password: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowAccountModal(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary">Simpan Akun</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Compose Modal */}
      {showCompose && (
        <div className="erp-overlay" onClick={() => !sending && setShowCompose(false)}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Tulis Email Penawaran / Follow-up</div>
              <button className="erp-btn-icon" onClick={() => setShowCompose(false)} disabled={sending}>&times;</button>
            </div>
            <form onSubmit={handleSendMessage}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Penerima (To) *</label>
                  <input
                    type="email"
                    className="erp-input"
                    placeholder="client@corporate.com"
                    value={composeData.to}
                    onChange={(e) => setComposeData({ ...composeData, to: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Subjek Email *</label>
                  <input
                    className="erp-input"
                    placeholder="Penawaran Paket Banquet Gala Dinner 2026"
                    value={composeData.subject}
                    onChange={(e) => setComposeData({ ...composeData, subject: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Isi Pesan</label>
                  <textarea
                    className="erp-input"
                    rows={6}
                    placeholder="Yth. Bapak/Ibu..."
                    value={composeData.body}
                    onChange={(e) => setComposeData({ ...composeData, body: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowCompose(false)} disabled={sending}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={sending}>
                  {sending ? 'Mengirim...' : 'Kirim Sekarang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
