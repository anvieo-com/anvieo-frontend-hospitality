'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit2, Eye, Mail, Plus, RotateCcw, Search, Send, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { fmtDateTime } from '@/lib/styles';
import { Badge, EmptyRow, Field, GrmPage, Modal, useAsk, useToast } from '@/components/hotel/grm/kit';
import { entries } from '@/components/hotel/grm/types';

interface MailRow {
  id: string; recipient_name: string; recipient_email: string; category: string; subject: string; body: string;
  status: string; is_trashed: boolean; created_by: string; sent_by: string; sent_at: string | null; updated_at: string | null;
}

const CATEGORIES: Record<string, string> = {
  RESERVATION: 'Reservasi', SPECIAL_REQUEST: 'Permintaan khusus', VIP_GREETING: 'Sambutan VIP', FEEDBACK: 'Umpan balik',
};
const FOLDERS: [string, string, (m: MailRow) => boolean][] = [
  ['draft', 'Draf', (m) => !m.is_trashed && m.status !== 'SENT'],
  ['sent', 'Terkirim', (m) => !m.is_trashed && m.status === 'SENT'],
  ['trash', 'Sampah', (m) => m.is_trashed],
];
const BLANK = { id: '', recipient_name: '', recipient_email: '', category: 'RESERVATION', subject: '', body: '' };

export default function MailboxPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/grm/mailbox');
  const [rows, setRows] = useState<MailRow[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [folder, setFolder] = useState('draft');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [viewing, setViewing] = useState<MailRow | null>(null);
  const [toast, notify] = useToast();
  const [dialog, ask] = useAsk();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ configured: boolean; data: MailRow[] }>('/hotel/grm/mails');
      setRows(res?.data || []);
      setConfigured(!!res?.configured);
    } catch (e) {
      notify(apiErrorMessage(e, 'Email tamu belum bisa dimuat'), false);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { void fetchData(); }, [fetchData]);

  const run = async (work: () => Promise<unknown>, success: string, failure: string) => {
    setBusy(true);
    try {
      await work();
      notify(success);
      setForm(null);
      await fetchData();
    } catch (e) {
      notify(apiErrorMessage(e, failure), false);
    } finally {
      setBusy(false);
    }
  };

  const inFolder = FOLDERS.find(([key]) => key === folder)![2];
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((m) => inFolder(m) && (!q || `${m.recipient_name} ${m.recipient_email} ${m.subject} ${m.body}`.toLowerCase().includes(q)));
  }, [rows, inFolder, search]);

  const save = () => {
    if (!form) return;
    const { id, ...body } = form;
    void run(() => (id ? api.put(`/hotel/grm/mails/${id}`, body) : api.post('/hotel/grm/mails', body)), 'Draf tersimpan.', 'Draf belum tersimpan');
  };

  const send = async (m: MailRow) => {
    if (await ask('Kirim email?', `Email "${m.subject}" akan dikirim ke ${m.recipient_email}.`, 'Ya, Kirim'))
      void run(() => api.post(`/hotel/grm/mails/${m.id}/send`, {}), 'Email terkirim.', 'Email belum terkirim');
  };

  return (
    <GrmPage
      icon={Mail} title="Email ke Tamu" subtitle="Tulis draf, kirim, dan simpan bukti email ke tamu"
      loading={loading} onRefresh={fetchData}
      actions={canCreate && <button type="button" className="erp-btn erp-btn-primary" onClick={() => setForm(BLANK)}><Plus size={14} /> Tulis Email</button>}
    >
      {toast}{dialog}
      {!loading && !configured && (
        <div className="erp-card" style={{ padding: 14, borderLeft: '4px solid #d97706', fontSize: 13 }}>
          Server email belum disetel, jadi email belum bisa dikirim dari sini. Draf tetap tersimpan, dan tombol &quot;Buka di aplikasi email&quot; bisa dipakai sementara. Halaman ini tidak menerima balasan tamu.
        </div>
      )}
      <div className="erp-card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', gap: 10, padding: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          {FOLDERS.map(([key, label, match]) => (
            <button key={key} type="button" className={`erp-btn ${folder === key ? 'erp-btn-primary' : ''}`} onClick={() => setFolder(key)}>{label} ({rows.filter(match).length})</button>
          ))}
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-sub)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari penerima atau judul" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="erp-table">
            <thead><tr><th>Penerima</th><th>Judul</th><th>Jenis</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              {shown.map((m) => {
                const sent = m.status === 'SENT';
                return (
                  <tr key={m.id}>
                    <td><b>{m.recipient_name}</b><div style={{ fontSize: 12, color: 'var(--text-sub)' }}>{m.recipient_email}</div></td>
                    <td style={{ maxWidth: 360 }}>{m.subject}</td>
                    <td>{CATEGORIES[m.category] || m.category}</td>
                    <td>
                      <Badge tone={sent ? ['Terkirim', '#d1fae5', '#059669'] : ['Draf', '#f3f4f6', '#4b5563']} />
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{sent ? `${m.sent_by}, ${m.sent_at ? fmtDateTime(m.sent_at) : ''}` : `${m.created_by}, ${m.updated_at ? fmtDateTime(m.updated_at) : ''}`}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="erp-btn erp-btn-icon" title="Baca" onClick={() => setViewing(m)}><Eye size={14} /></button>
                        {!m.is_trashed && !sent && canUpdate && (
                          <>
                            <button type="button" className="erp-btn erp-btn-icon" title="Ubah" onClick={() => setForm({ id: m.id, recipient_name: m.recipient_name, recipient_email: m.recipient_email, category: m.category, subject: m.subject, body: m.body })}><Edit2 size={14} /></button>
                            {configured
                              ? <button type="button" className="erp-btn erp-btn-icon" title="Kirim" disabled={busy} onClick={() => void send(m)}><Send size={14} color="#2563eb" /></button>
                              : <a className="erp-btn erp-btn-icon" title="Buka di aplikasi email" href={`mailto:${m.recipient_email}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`}><Send size={14} /></a>}
                          </>
                        )}
                        {canUpdate && (m.is_trashed
                          ? <button type="button" className="erp-btn erp-btn-icon" title="Pulihkan" onClick={() => void run(() => api.post(`/hotel/grm/mails/${m.id}/trash?restore=true`, {}), 'Email dipulihkan.', 'Belum dipulihkan')}><RotateCcw size={14} /></button>
                          : <button type="button" className="erp-btn erp-btn-icon" title="Pindah ke Sampah" onClick={() => void run(() => api.post(`/hotel/grm/mails/${m.id}/trash`, {}), 'Dipindah ke Sampah.', 'Belum dipindah')}><Trash2 size={14} /></button>)}
                        {canDelete && m.is_trashed && !sent && (
                          <button type="button" className="erp-btn erp-btn-icon" title="Hapus permanen" onClick={async () => {
                            if (await ask('Hapus draf?', `Draf "${m.subject}" akan dihapus permanen.`))
                              void run(() => api.delete(`/hotel/grm/mails/${m.id}`), 'Draf dihapus.', 'Draf belum terhapus');
                          }}><Trash2 size={14} color="#dc2626" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && !shown.length && <EmptyRow span={5} text="Tidak ada email di kotak ini." />}
            </tbody>
          </table>
        </div>
      </div>

      {viewing && (
        <Modal title={viewing.subject} onClose={() => setViewing(null)}>
          <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Kepada {viewing.recipient_name} ({viewing.recipient_email})</div>
          <div style={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>{viewing.body}</div>
        </Modal>
      )}
      {form && (
        <Modal title={form.id ? 'Ubah Draf' : 'Tulis Email'} submitLabel="Simpan Draf" width={640} busy={busy} onClose={() => setForm(null)} onSubmit={save}>
          <div className="erp-form-row">
            <Field label="Nama penerima *"><input className="erp-input" required value={form.recipient_name} onChange={(e) => setForm({ ...form, recipient_name: e.target.value })} /></Field>
            <Field label="Email penerima *"><input className="erp-input" type="email" required value={form.recipient_email} onChange={(e) => setForm({ ...form, recipient_email: e.target.value })} /></Field>
          </div>
          <Field label="Jenis"><select className="erp-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Judul *"><input className="erp-input" required maxLength={255} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></Field>
          <Field label="Isi *"><textarea className="erp-input" style={{ height: 220, lineHeight: 1.6 }} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
        </Modal>
      )}
    </GrmPage>
  );
}
