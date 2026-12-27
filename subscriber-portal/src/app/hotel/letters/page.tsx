'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, Edit2, FileText, Plus, Printer, Send, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { fmtDate } from '@/lib/styles';
import { hotelContactLine, hotelTitle, useHotelIdentity } from '@/lib/hotelIdentity';
import { Badge, Field, GrmPage, Modal, useAsk, useToast, type Tone } from '@/components/hotel/grm/kit';
import { entries } from '@/components/hotel/grm/types';

interface Letter { id: string; code: string; name: string; category: string; subject: string; content: string }
interface Stay { id: string; guest_name: string; phone: string; room_number: string; check_in_date: string; check_out_date: string }

const CATEGORIES: Record<string, Tone> = {
  WELCOME: ['Sambutan', '#dbeafe', '#2563eb'],
  BIRTHDAY: ['Ulang tahun', '#fce7f3', '#db2777'],
  FESTIVAL: ['Hari raya', '#fef3c7', '#d97706'],
  THANK_YOU: ['Terima kasih', '#d1fae5', '#059669'],
};
const TAGS: Record<string, string> = {
  salutation: 'Sapaan', guest_name: 'Nama tamu', room_number: 'Nomor kamar', hotel_name: 'Nama hotel',
  check_in_date: 'Tanggal check-in', check_out_date: 'Tanggal check-out',
};
const BLANK = { id: '', code: '', name: '', category: 'WELCOME', subject: '', content: '' };

const waNumber = (phone: string) => phone.replace(/\D/g, '').replace(/^0/, '62');

export default function LettersPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/grm/letters');
  const hotel = useHotelIdentity();
  const [letters, setLetters] = useState<Letter[]>([]);
  const [stays, setStays] = useState<Stay[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [stayId, setStayId] = useState('');
  const [salutation, setSalutation] = useState('Bapak/Ibu');
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, notify] = useToast();
  const [dialog, ask] = useAsk();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [list, guests] = await Promise.all([
        api.get<Letter[]>('/hotel/letters'),
        api.get<{ data: Stay[] }>('/hotel/grm/guest-history?limit=100&arrivals=true'),
      ]);
      setLetters(list || []);
      setStays(guests?.data || []);
    } catch (e) {
      notify(apiErrorMessage(e, 'Template surat belum bisa dimuat'), false);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { void fetchData(); }, [fetchData]);

  const letter = letters.find((l) => l.id === selectedId) || letters[0];
  const stay = stays.find((s) => s.id === stayId);
  const fill = useMemo(() => {
    const values: Record<string, string | undefined> = {
      salutation, hotel_name: hotel.name, guest_name: stay?.guest_name, room_number: stay?.room_number,
      check_in_date: stay && fmtDate(stay.check_in_date), check_out_date: stay && fmtDate(stay.check_out_date),
    };
    return (text: string) => text.replace(/{{\s*(\w+)\s*}}/g, (tag, key) => values[key] || tag);
  }, [salutation, hotel.name, stay]);
  const subject = fill(letter?.subject || '');
  const content = fill(letter?.content || '');
  const missing = [...new Set(`${subject} ${content}`.match(/{{\s*\w+\s*}}/g) || [])];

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

  const save = () => {
    if (!form) return;
    const { id, ...body } = form;
    void run(async () => {
      const saved = await (id ? api.put<Letter>(`/hotel/letters/${id}`, body) : api.post<Letter>('/hotel/letters', body));
      setSelectedId(saved.id);
    }, 'Template tersimpan.', 'Template belum tersimpan');
  };

  const print = () => {
    const win = window.open('', '_blank', 'width=800,height=900');
    if (!win) return notify('Izinkan pop-up di browser untuk mencetak surat.', false);
    const add = (tag: string, text: string, css: string) => {
      const el = win.document.createElement(tag);
      el.textContent = text;
      el.style.cssText = css;
      win.document.body.appendChild(el);
    };
    win.document.title = subject || letter.name;
    win.document.body.style.cssText = 'font-family:Georgia,serif;margin:48px;color:#111';
    add('h2', hotelTitle(hotel), 'margin:0');
    add('div', [hotel.address, hotelContactLine(hotel)].filter(Boolean).join(' · '), 'font-size:12px;border-bottom:1px solid #111;padding-bottom:10px;margin-bottom:24px');
    add('div', content, 'white-space:pre-line;line-height:1.7;font-size:14px');
    win.focus();
    win.print();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      notify('Isi surat disalin.');
    } catch {
      notify('Browser menolak menyalin. Blok teksnya lalu salin manual.', false);
    }
  };

  return (
    <GrmPage
      icon={FileText} title="Template Surat Tamu" subtitle="Surat sambutan, ulang tahun, hari raya, dan ucapan terima kasih"
      loading={loading} onRefresh={fetchData}
      actions={canCreate && <button type="button" className="erp-btn erp-btn-primary" onClick={() => setForm(BLANK)}><Plus size={14} /> Template Baru</button>}
    >
      {toast}{dialog}
      {!loading && !letters.length ? (
        <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: 'var(--text-sub)' }}>Belum ada template surat.</div>
      ) : letter && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 300px) 1fr', gap: 16, alignItems: 'start' }}>
          <div className="erp-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {letters.map((l) => (
              <button
                key={l.id} type="button" onClick={() => setSelectedId(l.id)}
                style={{ textAlign: 'left', padding: 12, borderRadius: 8, cursor: 'pointer', background: 'transparent', border: l.id === letter.id ? '2px solid var(--brand)' : '1px solid var(--border)' }}
              >
                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-main)' }}>{l.name}</div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4, fontSize: 11, color: 'var(--text-sub)' }}>{CATEGORIES[l.category] && <Badge tone={CATEGORIES[l.category]} />}{l.code}</div>
              </button>
            ))}
          </div>
          <div className="erp-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="erp-form-row">
              <Field label="Tamu">
                <select className="erp-select" value={stayId} onChange={(e) => setStayId(e.target.value)}>
                  <option value="">Pilih tamu untuk mengisi surat</option>
                  {stays.map((s) => <option key={s.id} value={s.id}>{[s.room_number && `Kamar ${s.room_number}`, s.guest_name, fmtDate(s.check_in_date)].filter(Boolean).join(' · ')}</option>)}
                </select>
              </Field>
              <Field label="Sapaan" width={170}><input className="erp-input" value={salutation} onChange={(e) => setSalutation(e.target.value)} /></Field>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="erp-btn" onClick={print}><Printer size={14} /> Cetak</button>
              <button type="button" className="erp-btn" onClick={() => void copy()}><Copy size={14} /> Salin</button>
              {stay?.phone && (
                <a className="erp-btn" href={`https://wa.me/${waNumber(stay.phone)}?text=${encodeURIComponent(content)}`} target="_blank" rel="noreferrer"><Send size={14} /> Buka di WhatsApp</a>
              )}
              {canUpdate && <button type="button" className="erp-btn" onClick={() => setForm({ id: letter.id, code: letter.code, name: letter.name, category: letter.category, subject: letter.subject, content: letter.content })}><Edit2 size={14} /> Ubah</button>}
              {canDelete && (
                <button type="button" className="erp-btn" onClick={async () => {
                  if (await ask('Hapus template?', `Template "${letter.name}" akan dihapus permanen.`))
                    void run(() => api.delete(`/hotel/letters/${letter.id}`), 'Template dihapus.', 'Template belum terhapus');
                }}><Trash2 size={14} color="#dc2626" /> Hapus</button>
              )}
            </div>
            {missing.length > 0 && <div style={{ fontSize: 12, color: '#d97706' }}>Belum terisi: {missing.join(', ')}</div>}
            <div style={{ padding: 20, border: '1px solid var(--border)', borderRadius: 8 }}>
              <div style={{ fontWeight: 700, marginBottom: 12 }}>{subject}</div>
              <div style={{ whiteSpace: 'pre-line', fontSize: 13, lineHeight: 1.8 }}>{content}</div>
            </div>
          </div>
        </div>
      )}

      {form && (
        <Modal title={form.id ? 'Ubah Template' : 'Template Baru'} width={680} busy={busy} onClose={() => setForm(null)} onSubmit={save}>
          <div className="erp-form-row">
            <Field label="Kode *" width={180}><input className="erp-input" required minLength={2} maxLength={50} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></Field>
            <Field label="Nama template *"><input className="erp-input" required minLength={2} maxLength={150} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Jenis" width={160}>
              <select className="erp-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </Field>
          </div>
          <Field label="Judul"><input className="erp-input" maxLength={255} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></Field>
          <Field label="Isi surat *"><textarea className="erp-input" style={{ height: 260, lineHeight: 1.6 }} required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Field>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', fontSize: 12 }}>
            Sisipkan:
            {Object.entries(TAGS).map(([tag, label]) => <button key={tag} type="button" className="erp-btn" style={{ fontSize: 11 }} onClick={() => setForm({ ...form, content: `${form.content}{{${tag}}}` })}>{label}</button>)}
          </div>
        </Modal>
      )}
    </GrmPage>
  );
}
