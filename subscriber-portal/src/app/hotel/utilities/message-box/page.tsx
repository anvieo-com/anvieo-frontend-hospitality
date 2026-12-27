'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail, Send, Inbox, Trash2, Plus, RefreshCw,
  Search, Eye, Clock, Check, AlertCircle, X,
  User, CheckCircle, Reply, Archive, Star,
  AlertTriangle, Filter
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import ToolsUtilitiesNavTabs from '@/components/hotel/ToolsUtilitiesNavTabs';

interface UserMessage {
  id: string;
  sender_id?: string;
  sender_name: string;
  recipient_names?: string;
  subject: string;
  body: string;
  priority: string;
  is_read: boolean;
  created_at?: string;
}

const EVERYONE = { id: 'all', name: 'Semua staf' };

export default function MessageBoxPage() {
  const { canCreate, canDelete } = usePerm('/hotel/utilities/message-box');
  const [staff, setStaff] = useState<{ id: string; name: string }[]>([]);
  const [staffSearch, setStaffSearch] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [folder, setFolder] = useState<'inbox' | 'sent' | 'trash'>('inbox');
  const [messages, setMessages] = useState<UserMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedMessage, setSelectedMessage] = useState<UserMessage | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Compose Drawer State
  const [showCompose, setShowCompose] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [composeForm, setComposeForm] = useState({
    recipient_ids: [] as string[],
    subject: '',
    body: '',
    priority: 'Normal'
  });

  // Reading Modal State
  const [readModalOpen, setReadModalOpen] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('folder', folder);
      if (search) params.append('search', search);

      const res = await api.get<{ data: UserMessage[]; unread: number }>(`/hotel/utilities/messages?${params.toString()}`);
      setMessages(res.data);
      setUnreadCount(res.unread);
    } catch (err) {
      notify(apiErrorMessage(err, 'Kotak pesan gagal dimuat.'), false);
    } finally {
      setLoading(false);
    }
  }, [folder, search]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    api.get<{ id: string; name: string }[]>('/hotel/utilities/staff')
      .then(setStaff)
      .catch(err => notify(apiErrorMessage(err, 'Daftar penerima gagal dimuat.'), false));
  }, []);

  const handleOpenCompose = () => {
    setComposeForm({
      recipient_ids: [],
      subject: '',
      body: '',
      priority: 'Normal'
    });
    setShowCompose(true);
  };

  const handleSelectMessage = async (msg: UserMessage) => {
    setSelectedMessage(msg);
    setReadModalOpen(true);
    try {
      await api.get(`/hotel/utilities/messages/${msg.id}`);
      // Mark local as read
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, is_read: true } : m));
      if (!msg.is_read && folder === 'inbox') setUnreadCount(n => Math.max(0, n - 1));
    } catch (err) {
      notify(apiErrorMessage(err, 'Pesan gagal ditandai sudah dibaca.'), false);
    }
  };

  // "Semua staf" dan pilihan per orang saling meniadakan
  const toggleRecipient = (uid: string) => {
    setComposeForm(prev => {
      const others = prev.recipient_ids.filter(id => id !== uid && id !== EVERYONE.id);
      if (prev.recipient_ids.includes(uid)) return { ...prev, recipient_ids: others };
      return { ...prev, recipient_ids: uid === EVERYONE.id ? [EVERYONE.id] : [...others, uid] };
    });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeForm.subject.trim() || !composeForm.body.trim()) {
      notify('Subjek dan isi pesan wajib diisi', false);
      return;
    }
    if (composeForm.recipient_ids.length === 0) {
      notify('Pilih minimal satu penerima pesan', false);
      return;
    }

    setIsSending(true);
    try {
      await api.post('/hotel/utilities/messages', {
        recipient_ids: composeForm.recipient_ids,
        subject: composeForm.subject.trim(),
        body: composeForm.body.trim(),
        priority: composeForm.priority
      });
      notify('Pesan berhasil dikirim ke penerima');
      setShowCompose(false);
      if (folder === 'sent') fetchMessages();
    } catch (err) {
      notify(apiErrorMessage(err, 'Pesan gagal dikirim.'), false);
    } finally {
      setIsSending(false);
    }
  };

  const handleTrashMessage = async (id: string) => {
    try {
      await api.post(`/hotel/utilities/messages/${id}/trash`, {});
      notify('Pesan dipindahkan ke Trash');
      setReadModalOpen(false);
      fetchMessages();
    } catch (err) {
      notify(apiErrorMessage(err, 'Pesan gagal dibuang.'), false);
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await api.post(`/hotel/utilities/messages/${id}/trash?restore=true`, {});
      notify('Pesan dikembalikan');
      setReadModalOpen(false);
      fetchMessages();
    } catch (err) {
      notify(apiErrorMessage(err, 'Pesan gagal dikembalikan.'), false);
    }
  };

  const handleDeletePermanent = async (id: string) => {
    if (!confirm('Hapus pesan ini secara permanen?')) return;
    try {
      await api.delete(`/hotel/utilities/messages/${id}`);
      notify('Pesan dihapus permanen');
      setReadModalOpen(false);
      fetchMessages();
    } catch (err) {
      notify(apiErrorMessage(err, 'Pesan gagal dihapus.'), false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat kotak pesan..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Mail size={18} color="var(--brand)" />
            <span>Message Box</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Utilities &middot; Pesan antar pengguna portal: memo serah terima shift, instruksi, dan informasi
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchMessages} title="Refresh pesan">
            <RefreshCw size={14} /> Refresh
          </button>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={handleOpenCompose}>
            <Plus size={14} /> Tulis Pesan Baru (Write Message)
          </button>}
        </div>
      </div>

      {/* Main Body */}
      <div className="erp-scroll">
        <ToolsUtilitiesNavTabs counts={{ messages: unreadCount }} />

        {/* Layout Split: Left Folder Nav & Table */}
        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 16, height: 'calc(100vh - 190px)', minHeight: 520 }}>
          
          {/* Left: Folder Nav */}
          <div className="erp-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {canCreate && <button
              className="erp-btn erp-btn-primary"
              style={{ width: '100%', marginBottom: 12, height: 36, justifyContent: 'center' }}
              onClick={handleOpenCompose}
            >
              <Plus size={14} /> Tulis Pesan
            </button>}

            <button
              className={`erp-btn ${folder === 'inbox' ? 'erp-btn-primary' : ''}`}
              style={{ width: '100%', justifyContent: 'space-between', height: 36 }}
              onClick={() => setFolder('inbox')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Inbox size={15} />
                <span>Inbox (Masuk)</span>
              </div>
              {unreadCount > 0 && (
                <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 10, background: '#ef4444', color: '#fff' }}>
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              className={`erp-btn ${folder === 'sent' ? 'erp-btn-primary' : ''}`}
              style={{ width: '100%', justifyContent: 'flex-start', height: 36, gap: 8 }}
              onClick={() => setFolder('sent')}
            >
              <Send size={15} />
              <span>Sent (Terkirim)</span>
            </button>

            <button
              className={`erp-btn ${folder === 'trash' ? 'erp-btn-primary' : ''}`}
              style={{ width: '100%', justifyContent: 'flex-start', height: 36, gap: 8, color: folder === 'trash' ? '#fff' : '#ef4444' }}
              onClick={() => setFolder('trash')}
            >
              <Trash2 size={15} />
              <span>Trash (Sampah)</span>
            </button>

            <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border)', paddingTop: 10, fontSize: 11, color: 'var(--text-sub)' }}>
              Membuang pesan hanya mengosongkan kotak Anda sendiri.
            </div>
          </div>

          {/* Right: Message List Table */}
          <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            
            {/* Header & Filter */}
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input
                  className="erp-input"
                  style={{ paddingLeft: 30, fontSize: 12, height: 32 }}
                  placeholder="Cari subjek pesan, pengirim, kata kunci..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Messages Table */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 40 }}></th>
                    <th style={{ width: 180 }}>{folder === 'sent' ? 'Kepada (Penerima)' : 'Pengirim'}</th>
                    <th>Subjek & Cuplikan Pesan</th>
                    <th style={{ width: 100, textAlign: 'center' }}>Prioritas</th>
                    <th style={{ width: 150 }}>Waktu Terkirim</th>
                    <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {messages.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 50, color: 'var(--text-faint)' }}>
                        Tidak ada pesan di folder {folder}.
                      </td>
                    </tr>
                  ) : (
                    messages.map(m => (
                      <tr
                        key={m.id}
                        style={{
                          fontWeight: !m.is_read && folder === 'inbox' ? 700 : 400,
                          background: !m.is_read && folder === 'inbox' ? 'rgba(37, 99, 235, 0.04)' : undefined,
                          cursor: 'pointer'
                        }}
                        onClick={() => handleSelectMessage(m)}
                      >
                        <td style={{ textAlign: 'center' }}>
                          {!m.is_read && folder === 'inbox' ? (
                            <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--brand)', margin: '0 auto' }} />
                          ) : null}
                        </td>
                        <td>
                          <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                            {folder === 'sent' ? m.recipient_names : m.sender_name}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontSize: 13, color: 'var(--text-main)' }}>{m.subject}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 450 }}>
                            {m.body}
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`chip ${m.priority === 'Urgent' ? 'chip-danger' : m.priority === 'Notice' ? 'chip-warning' : 'chip-info'}`}>
                            {m.priority}
                          </span>
                        </td>
                        <td style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          {m.created_at ? new Date(m.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-'}
                        </td>
                        <td style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                            <button
                              className="erp-btn-icon"
                              title="Baca Pesan (Read)"
                              onClick={() => handleSelectMessage(m)}
                            >
                              <Eye size={13} color="var(--brand)" />
                            </button>
                            {folder !== 'trash' ? (
                              <button
                                className="erp-btn-icon"
                                title="Pindahkan ke Trash"
                                onClick={() => handleTrashMessage(m.id)}
                              >
                                <Trash2 size={13} color="#ef4444" />
                              </button>
                            ) : (
                              <>
                                <button className="erp-btn-icon" title="Kembalikan" onClick={() => handleRestore(m.id)}>
                                  <Reply size={13} color="var(--brand)" />
                                </button>
                                {canDelete && (
                                  <button className="erp-btn-icon" title="Hapus Permanen" onClick={() => handleDeletePermanent(m.id)}>
                                    <Trash2 size={13} color="#ef4444" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="erp-card-footer">
              <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Total: {messages.length} pesan di folder {folder}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Drawer: Write Message (Compose) */}
      {showCompose && (
        <div className="erp-drawer-overlay" onClick={() => setShowCompose(false)}>
          <div
            className="erp-drawer"
            style={{ maxWidth: 540 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Send size={16} color="var(--brand)" />
                <span className="erp-drawer-title">Tulis Pesan Baru (Write Message)</span>
              </div>
              <button
                className="erp-drawer-close"
                onClick={() => setShowCompose(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSendMessage} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                {/* Recipients Multi-select */}
                <div className="erp-field" style={{ marginBottom: 14 }}>
                  <label className="erp-label">Penerima *</label>
                  {staff.length > 8 && <input className="erp-input" placeholder="Cari nama..." value={staffSearch} onChange={e => setStaffSearch(e.target.value)} />}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 6, marginTop: 4, maxHeight: 260, overflowY: 'auto' }}>
                    {[EVERYONE, ...staff].filter(p => composeForm.recipient_ids.includes(p.id) || p.name.toLowerCase().includes(staffSearch.trim().toLowerCase())).map((person) => {
                      const checked = composeForm.recipient_ids.includes(person.id);
                      return (
                        <label
                          key={person.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '6px 10px',
                            borderRadius: 6,
                            background: checked ? 'rgba(37, 99, 235, 0.08)' : 'var(--surface)',
                            border: `1px solid ${checked ? 'var(--brand)' : 'var(--border)'}`,
                            cursor: 'pointer',
                            fontSize: 11
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRecipient(person.id)}
                          />
                          <span style={{ fontWeight: checked ? 700 : 500 }}>{person.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="erp-form-row" style={{ marginBottom: 12 }}>
                  <div className="erp-field" style={{ flex: 3 }}>
                    <label className="erp-label">Subjek Pesan *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: Memo Serah Terima Kas Laci Shift Siang"
                      value={composeForm.subject}
                      onChange={e => setComposeForm({ ...composeForm, subject: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Prioritas</label>
                    <select
                      className="erp-select"
                      value={composeForm.priority}
                      onChange={e => setComposeForm({ ...composeForm, priority: e.target.value })}
                    >
                      <option value="Normal">Normal</option>
                      <option value="Urgent">Urgent</option>
                      <option value="Notice">Notice</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Isi Pesan (Message Body) *</label>
                  <textarea
                    className="erp-textarea"
                    rows={8}
                    placeholder="Tuliskan isi pesan atau arahan yang ingin disampaikan..."
                    value={composeForm.body}
                    onChange={e => setComposeForm({ ...composeForm, body: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowCompose(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={isSending}
                >
                  <Send size={14} /> {isSending ? 'Mengirim...' : 'Kirim Pesan (Send)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reading Modal: Read Message */}
      {readModalOpen && selectedMessage && (
        <div className="erp-overlay" onClick={() => setReadModalOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 600 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail size={16} color="var(--brand)" />
                <span className="erp-modal-title">Baca Pesan (Read Message)</span>
              </div>
              <button className="erp-modal-close" onClick={() => setReadModalOpen(false)} title="Tutup Modal">
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ padding: 20 }}>
              <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 12, marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span style={{ fontWeight: 800, fontSize: 16, color: 'var(--text-main)' }}>
                    {selectedMessage.subject}
                  </span>
                  <span className={`chip ${selectedMessage.priority === 'Urgent' ? 'chip-danger' : selectedMessage.priority === 'Notice' ? 'chip-warning' : 'chip-info'}`}>
                    {selectedMessage.priority}
                  </span>
                </div>

                <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-sub)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div>
                    <strong style={{ color: 'var(--text-main)' }}>Pengirim:</strong> {selectedMessage.sender_name}
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-main)' }}>Penerima:</strong> {selectedMessage.recipient_names}
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-main)' }}>Waktu:</strong> {selectedMessage.created_at ? new Date(selectedMessage.created_at).toLocaleString('id-ID') : '-'}
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: 16,
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: 'var(--text-main)',
                  whiteSpace: 'pre-wrap'
                }}
              >
                {selectedMessage.body}
              </div>
            </div>

            <div className="erp-modal-footer">
              {folder === 'trash' ? (
                <button type="button" className="erp-btn" onClick={() => handleRestore(selectedMessage.id)}>
                  <Reply size={13} /> Kembalikan
                </button>
              ) : (
                <button type="button" className="erp-btn" style={{ color: '#ef4444' }} onClick={() => handleTrashMessage(selectedMessage.id)}>
                  <Trash2 size={13} /> Pindahkan ke Trash
                </button>
              )}
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => setReadModalOpen(false)}
              >
                Tutup Pesan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
