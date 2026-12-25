'use client';

import React, { useState, useMemo } from 'react';
import {
  Mail, Send, Trash2, CheckCircle2, Clock, Plus, Search,
  Paperclip, Star, RefreshCw, Eye, ArrowLeft, X, Save,
  FileText, User, Sparkles, Filter, Reply, Printer, Tag, Edit2
} from 'lucide-react';

interface EmailMessage {
  id: string;
  sender: string;
  recipient: string;
  recipient_name: string;
  subject: string;
  body: string;
  date: string;
  time: string;
  folder: 'INBOX' | 'SENT' | 'TRASH';
  has_attachment: boolean;
  attachment_name?: string;
  is_read: boolean;
  is_starred: boolean;
  category: 'RESERVATION' | 'SPECIAL_REQUEST' | 'VIP_GREETING' | 'FEEDBACK';
}

export default function GrmMailboxPage() {
  const [folder, setFolder] = useState<'INBOX' | 'SENT' | 'TRASH'>('INBOX');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selectedMail, setSelectedMail] = useState<EmailMessage | null>(null);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isEditDraftOpen, setIsEditDraftOpen] = useState(false);
  const [editingMail, setEditingMail] = useState<EmailMessage | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [messages, setMessages] = useState<EmailMessage[]>([
    {
      id: 'm-1',
      sender: 'reservations@hotel.com',
      recipient: 'budi.raharjo@astra.co.id',
      recipient_name: 'Bpk. Budi Raharjo',
      subject: 'Konfirmasi Reservasi Executive Suite #RES-9812 - Grand Semanggi Hotel',
      body: `Yang Terhormat Bapak Budi Raharjo,\n\nTerima kasih telah mempercayakan akomodasi Anda di Grand Semanggi Hotel. Reservasi Anda untuk kamar Executive Suite (#801) periode 14 - 17 Oktober 2026 telah terkonfirmasi secara resmi.\n\nSesuai preferensi Anda yang tersimpan di sistem GRM, kami telah menyiapkan bantal bulu angsa (goose feather) dan sambutan VIP di kamar Anda.\n\nHormat Kami,\nTim Reservasi & GRM Hotel`,
      date: '2026-10-14',
      time: '09:30',
      folder: 'SENT',
      has_attachment: true,
      attachment_name: 'Confirmation_Letter_RES-9812.pdf',
      is_read: true,
      is_starred: true,
      category: 'RESERVATION'
    },
    {
      id: 'm-2',
      sender: 'hendro.k@astra.co.id',
      recipient: 'concierge@hotel.com',
      recipient_name: 'Hendro Kusumo',
      subject: 'Permintaan Penjemputan Bandara Soekarno-Hatta (Flight GA-402)',
      body: `Halo Concierge Team,\n\nMohon bantuannya untuk menyiapkan penjemputan mobil VIP pada tanggal 18 Oktober 2026 pukul 14:30 WIB dari Terminal 3 Bandara Soekarno Hatta.\n\nNomor penerbangan: Garuda Indonesia GA-402 dari Denpasar. Mohon konfirmasi sopir dan plat nomor.\n\nTerima kasih,\nHendro Kusumo`,
      date: '2026-10-16',
      time: '08:45',
      folder: 'INBOX',
      has_attachment: false,
      is_read: false,
      is_starred: false,
      category: 'SPECIAL_REQUEST'
    },
    {
      id: 'm-3',
      sender: 'grm@hotel.com',
      recipient: 'sarah.j@singnet.com.sg',
      recipient_name: 'Ms. Sarah Jenkins',
      subject: 'Ucapan Terima Kasih & Survei Kepuasan Menginap di Kamar 512',
      body: `Dear Ms. Sarah Jenkins,\n\nThank you for choosing Grand Semanggi Hotel during your stay in Jakarta. We sincerely hope you enjoyed your time with us. Could you please take 1 minute to share your feedback through our guest survey?\n\nWarm regards,\nGuest Relationship Manager`,
      date: '2026-10-15',
      time: '16:00',
      folder: 'SENT',
      has_attachment: false,
      is_read: true,
      is_starred: false,
      category: 'VIP_GREETING'
    },
    {
      id: 'm-4',
      sender: 'jessica.tan@gmail.com',
      recipient: 'grm@hotel.com',
      recipient_name: 'Ibu Jessica Tanujaya',
      subject: 'Pemesanan Kue Ulang Tahun & Dekorasi Bunga Kamar 804',
      body: `Selamat siang Ibu/Bapak GRM,\n\nSaya ingin memesan set cake cokelat ulang tahun dan rangkaian bunga mawar segar untuk kedatangan suami saya malam ini di kamar 804.\n\nMohon diinfokan total biayanya untuk diposting ke folio kamar saya.\n\nSalam,\nJessica Tanujaya`,
      date: '2026-10-16',
      time: '11:15',
      folder: 'INBOX',
      has_attachment: false,
      is_read: true,
      is_starred: true,
      category: 'SPECIAL_REQUEST'
    }
  ]);

  const [composeData, setComposeData] = useState({
    recipient: '',
    recipient_name: '',
    subject: '',
    body: '',
    attachment_name: '',
    category: 'RESERVATION' as const
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const filteredMessages = useMemo(() => {
    return messages.filter((m) => {
      const matchFolder = m.folder === folder;
      const matchCategory = filterCategory === 'ALL' || m.category === filterCategory;
      const matchSearch =
        search === '' ||
        m.recipient_name.toLowerCase().includes(search.toLowerCase()) ||
        m.subject.toLowerCase().includes(search.toLowerCase()) ||
        m.recipient.toLowerCase().includes(search.toLowerCase()) ||
        m.sender.toLowerCase().includes(search.toLowerCase());
      return matchFolder && matchCategory && matchSearch;
    });
  }, [messages, folder, filterCategory, search]);

  const unreadCount = useMemo(() => {
    return messages.filter(m => m.folder === 'INBOX' && !m.is_read).length;
  }, [messages]);

  // Actions
  const handleToggleStar = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMessages(prev =>
      prev.map(m => (m.id === id ? { ...m, is_starred: !m.is_starred } : m))
    );
  };

  const handleToggleRead = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMessages(prev =>
      prev.map(m => (m.id === id ? { ...m, is_read: !m.is_read } : m))
    );
  };

  const handleOpenDetail = (mail: EmailMessage) => {
    setSelectedMail(mail);
    if (!mail.is_read) {
      setMessages(prev =>
        prev.map(m => (m.id === mail.id ? { ...m, is_read: true } : m))
      );
    }
  };

  const handleMoveToTrash = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMessages(prev => prev.map(m => (m.id === id ? { ...m, folder: 'TRASH' } : m)));
    if (selectedMail?.id === id) setSelectedMail(null);
    notify('Pesan dipindahkan ke Kotak Sampah.');
  };

  const handlePermanentDelete = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm('Hapus pesan ini secara permanen dari sistem?')) return;
    setMessages(prev => prev.filter(m => m.id !== id));
    if (selectedMail?.id === id) setSelectedMail(null);
    notify('Pesan berhasil dihapus permanen.');
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeData.recipient || !composeData.subject) {
      notify('Penerima dan subjek email wajib diisi!', false);
      return;
    }

    const newMail: EmailMessage = {
      id: `m-${Date.now()}`,
      sender: 'grm@hotel.com',
      recipient: composeData.recipient,
      recipient_name: composeData.recipient_name || composeData.recipient,
      subject: composeData.subject,
      body: composeData.body,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().slice(0, 5),
      folder: 'SENT',
      has_attachment: !!composeData.attachment_name,
      attachment_name: composeData.attachment_name,
      is_read: true,
      is_starred: false,
      category: composeData.category
    };

    setMessages([newMail, ...messages]);
    setIsComposeOpen(false);
    notify('Email berhasil dikirim dan tersimpan di folder Terkirim!');
    setComposeData({
      recipient: '',
      recipient_name: '',
      subject: '',
      body: '',
      attachment_name: '',
      category: 'RESERVATION'
    });
  };

  const handleOpenEditDraft = (mail: EmailMessage, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingMail(mail);
    setIsEditDraftOpen(true);
  };

  const handleSaveEditDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMail) return;
    setMessages(prev => prev.map(m => (m.id === editingMail.id ? editingMail : m)));
    if (selectedMail?.id === editingMail.id) {
      setSelectedMail(editingMail);
    }
    setIsEditDraftOpen(false);
    notify('Perubahan pesan email berhasil disimpan!');
  };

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

      {/* Topbar Kompak */}
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Mail size={16} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Pusat Surat &amp; Komunikasi Tamu (GRM Mailbox)
            </h1>
            <p style={{ fontSize: 11, margin: 0, color: 'var(--text-muted)' }}>
              Integrasi Surat Konfirmasi, Permintaan Khusus, Greeting VIP &amp; Riwayat Email Tamu
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="erp-btn"
            style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
            onClick={() => {
              notify('Sinkronisasi email PMS selesai.');
            }}
          >
            <RefreshCw size={12} /> Sinkronisasi
          </button>
          <button
            className="erp-btn erp-btn-primary"
            style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
            onClick={() => setIsComposeOpen(true)}
          >
            <Plus size={13} /> Tulis Pesan (Compose)
          </button>
        </div>
      </div>

      {/* Main Mailbox Container */}
      <div className="erp-scroll" style={{ padding: '14px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          className="erp-card"
          style={{
            display: 'grid',
            gridTemplateColumns: '190px 1fr',
            minHeight: 'calc(100vh - 120px)',
            overflow: 'hidden',
            padding: 0
          }}
        >
          {/* Sidebar Folder Navigation */}
          <div
            style={{
              padding: '12px 10px',
              borderRight: '1px solid var(--border)',
              background: 'var(--surface-hover)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4
            }}
          >
            <button
              onClick={() => setIsComposeOpen(true)}
              className="erp-btn erp-btn-primary"
              style={{
                width: '100%',
                height: 30,
                fontSize: 11.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                marginBottom: 10,
                whiteSpace: 'nowrap'
              }}
            >
              <Plus size={13} /> Tulis Surat Baru
            </button>

            <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '4px 8px' }}>
              Folder Utama
            </span>

            {/* Folder Inbox */}
            <button
              onClick={() => {
                setFolder('INBOX');
                setSelectedMail(null);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                borderRadius: 6,
                border: 'none',
                background: folder === 'INBOX' ? 'var(--card-bg, #ffffff)' : 'transparent',
                color: folder === 'INBOX' ? 'var(--brand)' : 'var(--text-main)',
                fontWeight: folder === 'INBOX' ? 700 : 500,
                fontSize: 11.5,
                cursor: 'pointer',
                boxShadow: folder === 'INBOX' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                whiteSpace: 'nowrap'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Mail size={13} /> Kotak Masuk
              </div>
              {unreadCount > 0 && (
                <span style={{ padding: '1px 5px', borderRadius: 10, background: '#ef4444', color: '#fff', fontSize: 9.5, fontWeight: 800 }}>
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Folder Sent */}
            <button
              onClick={() => {
                setFolder('SENT');
                setSelectedMail(null);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                borderRadius: 6,
                border: 'none',
                background: folder === 'SENT' ? 'var(--card-bg, #ffffff)' : 'transparent',
                color: folder === 'SENT' ? 'var(--brand)' : 'var(--text-main)',
                fontWeight: folder === 'SENT' ? 700 : 500,
                fontSize: 11.5,
                cursor: 'pointer',
                boxShadow: folder === 'SENT' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                whiteSpace: 'nowrap'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Send size={13} /> Terkirim (Sent)
              </div>
              <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                {messages.filter(m => m.folder === 'SENT').length}
              </span>
            </button>

            {/* Folder Trash */}
            <button
              onClick={() => {
                setFolder('TRASH');
                setSelectedMail(null);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                borderRadius: 6,
                border: 'none',
                background: folder === 'TRASH' ? 'var(--card-bg, #ffffff)' : 'transparent',
                color: folder === 'TRASH' ? 'var(--brand)' : 'var(--text-main)',
                fontWeight: folder === 'TRASH' ? 700 : 500,
                fontSize: 11.5,
                cursor: 'pointer',
                boxShadow: folder === 'TRASH' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                whiteSpace: 'nowrap'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Trash2 size={13} /> Kotak Sampah
              </div>
              <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                {messages.filter(m => m.folder === 'TRASH').length}
              </span>
            </button>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '8px 4px' }} />

            <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '4px 8px' }}>
              Kategori Tamu
            </span>
            <button
              onClick={() => setFilterCategory('ALL')}
              style={{
                textAlign: 'left',
                padding: '5px 8px',
                borderRadius: 6,
                border: 'none',
                background: filterCategory === 'ALL' ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                color: filterCategory === 'ALL' ? 'var(--brand)' : 'var(--text-sub)',
                fontSize: 11,
                cursor: 'pointer',
                fontWeight: filterCategory === 'ALL' ? 700 : 500,
                whiteSpace: 'nowrap'
              }}
            >
              • Semua Kategori
            </button>
            <button
              onClick={() => setFilterCategory('RESERVATION')}
              style={{
                textAlign: 'left',
                padding: '5px 8px',
                borderRadius: 6,
                border: 'none',
                background: filterCategory === 'RESERVATION' ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                color: filterCategory === 'RESERVATION' ? 'var(--brand)' : 'var(--text-sub)',
                fontSize: 11,
                cursor: 'pointer',
                fontWeight: filterCategory === 'RESERVATION' ? 700 : 500,
                whiteSpace: 'nowrap'
              }}
            >
              • Konfirmasi Reservasi
            </button>
            <button
              onClick={() => setFilterCategory('SPECIAL_REQUEST')}
              style={{
                textAlign: 'left',
                padding: '5px 8px',
                borderRadius: 6,
                border: 'none',
                background: filterCategory === 'SPECIAL_REQUEST' ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                color: filterCategory === 'SPECIAL_REQUEST' ? 'var(--brand)' : 'var(--text-sub)',
                fontSize: 11,
                cursor: 'pointer',
                fontWeight: filterCategory === 'SPECIAL_REQUEST' ? 700 : 500,
                whiteSpace: 'nowrap'
              }}
            >
              • Permintaan Khusus
            </button>
            <button
              onClick={() => setFilterCategory('VIP_GREETING')}
              style={{
                textAlign: 'left',
                padding: '5px 8px',
                borderRadius: 6,
                border: 'none',
                background: filterCategory === 'VIP_GREETING' ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                color: filterCategory === 'VIP_GREETING' ? 'var(--brand)' : 'var(--text-sub)',
                fontSize: 11,
                cursor: 'pointer',
                fontWeight: filterCategory === 'VIP_GREETING' ? 700 : 500,
                whiteSpace: 'nowrap'
              }}
            >
              • Greeting &amp; Ucapan VIP
            </button>
          </div>

          {/* Right Panel: Message List or Message Detail */}
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {selectedMail ? (
              /* DETAIL PREVIEW EMAIL VIEW */
              <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12, height: '100%', overflowY: 'auto' }}>
                {/* Detail Action Toolbar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
                  <button
                    className="erp-btn"
                    onClick={() => setSelectedMail(null)}
                    style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                  >
                    <ArrowLeft size={13} /> Kembali ke Daftar
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      className="erp-btn"
                      onClick={() => handleToggleStar(selectedMail.id)}
                      style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                      title="Tandai Bintang"
                    >
                      <Star size={12} fill={selectedMail.is_starred ? '#f59e0b' : 'none'} color={selectedMail.is_starred ? '#f59e0b' : 'var(--text-muted)'} />
                      {selectedMail.is_starred ? 'Favorit' : 'Bintang'}
                    </button>
                    <button
                      className="erp-btn"
                      onClick={() => handleOpenEditDraft(selectedMail)}
                      style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                      title="Edit / Perbarui Data Surat"
                    >
                      <Save size={12} /> Ubah (Update)
                    </button>
                    <button
                      className="erp-btn"
                      onClick={() => {
                        window.print();
                      }}
                      style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                    >
                      <Printer size={12} /> Cetak
                    </button>
                    {folder !== 'TRASH' ? (
                      <button
                        className="erp-btn erp-btn-danger"
                        onClick={() => handleMoveToTrash(selectedMail.id)}
                        style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                      >
                        <Trash2 size={12} /> Hapus (Delete)
                      </button>
                    ) : (
                      <button
                        className="erp-btn erp-btn-danger"
                        onClick={() => handlePermanentDelete(selectedMail.id)}
                        style={{ height: 28, fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                      >
                        <Trash2 size={12} /> Hapus Permanen
                      </button>
                    )}
                  </div>
                </div>

                {/* Email Header Info */}
                <div>
                  <h2 style={{ fontSize: 14.5, fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-main)' }}>
                    {selectedMail.subject}
                  </h2>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8, fontSize: 11.5, color: 'var(--text-sub)' }}>
                    <div>
                      Dari: <strong style={{ color: 'var(--text-main)' }}>{selectedMail.sender}</strong> &rarr; Kepada:{' '}
                      <strong style={{ color: 'var(--text-main)' }}>{selectedMail.recipient_name}</strong> ({selectedMail.recipient})
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {selectedMail.date} &middot; {selectedMail.time} WIB
                    </div>
                  </div>
                </div>

                {selectedMail.has_attachment && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 10px',
                      borderRadius: 6,
                      background: 'rgba(99, 102, 241, 0.08)',
                      border: '1px solid rgba(99, 102, 241, 0.2)',
                      fontSize: 11,
                      fontWeight: 600,
                      width: 'fit-content'
                    }}
                  >
                    <Paperclip size={12} color="var(--brand)" />
                    <span>Lampiran:</span>
                    <strong style={{ color: 'var(--brand)' }}>{selectedMail.attachment_name}</strong>
                  </div>
                )}

                {/* Email Body */}
                <div
                  style={{
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border)',
                    padding: '14px 16px',
                    borderRadius: 8,
                    fontSize: 12,
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                    color: 'var(--text-main)',
                    flex: 1
                  }}
                >
                  {selectedMail.body}
                </div>
              </div>
            ) : (
              /* LIST EMAIL VIEW */
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                {/* Search & Filter Bar Kompak */}
                <div
                  style={{
                    padding: '8px 14px',
                    borderBottom: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ position: 'relative', width: 280 }}>
                    <Search size={12} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      className="erp-input"
                      placeholder="Cari pengirim, subjek, email..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      style={{ height: 26, paddingLeft: 27, fontSize: 11 }}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)' }}>
                    <span>Menampilkan <strong>{filteredMessages.length}</strong> pesan di folder {folder}</span>
                  </div>
                </div>

                {/* Email List Rows */}
                <div style={{ flex: 1, overflowY: 'auto' }}>
                  {filteredMessages.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)', fontSize: 12 }}>
                      Tidak ada pesan surat di folder ini.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      {filteredMessages.map((msg) => (
                        <div
                          key={msg.id}
                          onClick={() => handleOpenDetail(msg)}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '26px 170px 1fr 100px 110px',
                            alignItems: 'center',
                            gap: 10,
                            padding: '8px 14px',
                            borderBottom: '1px solid var(--border)',
                            background: msg.is_read ? 'transparent' : 'rgba(99, 102, 241, 0.04)',
                            cursor: 'pointer',
                            fontSize: 11.5,
                            transition: 'background 0.12s ease'
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-hover)')}
                          onMouseLeave={(e) => (e.currentTarget.style.background = msg.is_read ? 'transparent' : 'rgba(99, 102, 241, 0.04)')}
                        >
                          {/* Star Toggle */}
                          <div
                            onClick={(e) => handleToggleStar(msg.id, e)}
                            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            title="Tandai Bintang"
                          >
                            <Star size={13} fill={msg.is_starred ? '#f59e0b' : 'none'} color={msg.is_starred ? '#f59e0b' : 'var(--text-muted)'} />
                          </div>

                          {/* Recipient / Sender Name */}
                          <div style={{ fontWeight: msg.is_read ? 500 : 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {folder === 'SENT' ? `Kepada: ${msg.recipient_name}` : msg.recipient_name}
                          </div>

                          {/* Subject & Snippet */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            <span style={{ fontWeight: msg.is_read ? 500 : 700, color: 'var(--text-main)' }}>
                              {msg.subject}
                            </span>
                            <span style={{ color: 'var(--text-muted)', fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              - {msg.body.slice(0, 75)}...
                            </span>
                            {msg.has_attachment && (
                              <Paperclip size={11} color="var(--brand)" style={{ flexShrink: 0 }} />
                            )}
                          </div>

                          {/* Date & Time */}
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {msg.date}
                          </div>

                          {/* Compact Action Buttons */}
                          <div style={{ display: 'inline-flex', gap: 4, justifyContent: 'flex-end', whiteSpace: 'nowrap' }}>
                            <button
                              className="erp-btn"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenDetail(msg);
                              }}
                              title="Lihat / Baca Pesan"
                            >
                              <Eye size={12} />
                            </button>
                            <button
                              className="erp-btn"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={(e) => handleOpenEditDraft(msg, e)}
                              title="Ubah / Edit Pesan"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              className="erp-btn erp-btn-danger"
                              style={{ width: 26, height: 26, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              onClick={(e) => {
                                if (folder === 'TRASH') {
                                  handlePermanentDelete(msg.id, e);
                                } else {
                                  handleMoveToTrash(msg.id, e);
                                }
                              }}
                              title="Hapus Pesan"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL 1: TULIS PESAN / COMPOSE */}
      {isComposeOpen && (
        <div className="erp-overlay" onClick={() => setIsComposeOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Tulis Pesan Email / Surat Baru
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setIsComposeOpen(false)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleSendEmail}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Tamu / Penerima *</label>
                    <input
                      className="erp-input"
                      style={{ fontSize: 12, height: 28 }}
                      placeholder="Contoh: Bapak Budi Raharjo"
                      value={composeData.recipient_name}
                      onChange={e => setComposeData({ ...composeData, recipient_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Email Penerima *</label>
                    <input
                      type="email"
                      className="erp-input"
                      style={{ fontSize: 12, height: 28 }}
                      placeholder="budi@example.com"
                      value={composeData.recipient}
                      onChange={e => setComposeData({ ...composeData, recipient: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Subjek Surat / Email *</label>
                    <input
                      className="erp-input"
                      style={{ fontSize: 12, height: 28 }}
                      placeholder="Konfirmasi Reservasi / Sambutan Tamu"
                      value={composeData.subject}
                      onChange={e => setComposeData({ ...composeData, subject: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field" style={{ maxWidth: 160 }}>
                    <label className="erp-label">Kategori Surat</label>
                    <select
                      className="erp-select"
                      style={{ fontSize: 11.5, height: 28 }}
                      value={composeData.category}
                      onChange={e => setComposeData({ ...composeData, category: e.target.value as any })}
                    >
                      <option value="RESERVATION">Reservasi</option>
                      <option value="SPECIAL_REQUEST">Permintaan Khusus</option>
                      <option value="VIP_GREETING">Greeting VIP</option>
                      <option value="FEEDBACK">Survei &amp; Feedback</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Isi Surat / Pesan</label>
                  <textarea
                    className="erp-input"
                    rows={6}
                    style={{ fontSize: 12, lineHeight: 1.5, resize: 'vertical' }}
                    placeholder="Tuliskan pesan resmi untuk tamu hotel..."
                    value={composeData.body}
                    onChange={e => setComposeData({ ...composeData, body: e.target.value })}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Lampiran Dokumen (Opsional)</label>
                  <input
                    className="erp-input"
                    style={{ fontSize: 12, height: 28 }}
                    placeholder="Contoh: Confirmation_Letter_RES-9812.pdf"
                    value={composeData.attachment_name}
                    onChange={e => setComposeData({ ...composeData, attachment_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setIsComposeOpen(false)} style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                  <Send size={12} /> Kirim Surat Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: UPDATE / EDIT DRAFT SURAT */}
      {isEditDraftOpen && editingMail && (
        <div className="erp-overlay" onClick={() => setIsEditDraftOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Save size={15} color="var(--brand)" />
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Perbarui / Edit Data Surat (ID: {editingMail.id})
                </span>
              </div>
              <button className="erp-btn-ghost" onClick={() => setIsEditDraftOpen(false)} style={{ width: 24, height: 24, padding: 0 }}>
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleSaveEditDraft}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Tamu *</label>
                    <input
                      className="erp-input"
                      style={{ fontSize: 12, height: 28 }}
                      value={editingMail.recipient_name}
                      onChange={e => setEditingMail({ ...editingMail, recipient_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Alamat Email *</label>
                    <input
                      className="erp-input"
                      style={{ fontSize: 12, height: 28 }}
                      value={editingMail.recipient}
                      onChange={e => setEditingMail({ ...editingMail, recipient: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Subjek Surat *</label>
                  <input
                    className="erp-input"
                    style={{ fontSize: 12, height: 28 }}
                    value={editingMail.subject}
                    onChange={e => setEditingMail({ ...editingMail, subject: e.target.value })}
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Isi Surat</label>
                  <textarea
                    className="erp-input"
                    rows={6}
                    style={{ fontSize: 12, lineHeight: 1.5, resize: 'vertical' }}
                    value={editingMail.body}
                    onChange={e => setEditingMail({ ...editingMail, body: e.target.value })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setIsEditDraftOpen(false)} style={{ height: 28, fontSize: 11.5, whiteSpace: 'nowrap' }}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ height: 28, fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                  <Save size={12} /> Simpan Perubahan (Update)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
