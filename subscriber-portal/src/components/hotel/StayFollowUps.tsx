'use client';

/**
 * Follow-up, panggilan bangun, dan pesan untuk satu tamu, dipakai wizard check-in.
 *
 * Semuanya tersimpan di server. Untuk tamu yang reservasinya belum dibuat, catatan ditahan dulu
 * lalu dikirim lewat `flush` begitu reservasinya tersimpan.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlarmClock, CalendarClock, Check, MessageCircle, Plus, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { fmtDate, fmtDateTime } from '@/lib/styles';
import { Badge, useAsk, type Tone } from '@/components/hotel/grm/kit';

export const MESSAGE_TYPE = 'Pesan Tamu / FO Message';

const EVENTS = [
  { value: 'CHECK_IN', label: 'Saat check-in' },
  { value: 'CHECK_OUT', label: 'Saat check-out' },
  { value: 'PAYMENT', label: 'Saat pembayaran' },
  { value: 'RESERVATION_EDIT', label: 'Saat reservasi diubah' },
  { value: 'ROOM_MOVE', label: 'Saat pindah kamar' },
];
const eventLabel = (value: string) => EVENTS.find((e) => e.value === value)?.label || value;

const STATUS: Record<string, Tone> = {
  DRAFT: ['Belum disimpan', 'rgba(100,116,139,0.15)', '#64748b'],
  PENDING: ['Menunggu', 'rgba(245,158,11,0.15)', '#d97706'],
  DONE: ['Selesai', 'rgba(16,185,129,0.15)', '#059669'],
  VOID: ['Dibatalkan', 'rgba(239,68,68,0.12)', '#dc2626'],
};

export interface StayNote {
  id: string;
  kind: 'follow_up' | 'message' | 'wake_up';
  type: string;
  note: string;
  events: string[];
  by: string;
  blocking: boolean;
  status: 'PENDING' | 'DONE' | 'VOID';
  /** Belum terkirim: reservasinya belum dibuat */
  draft: boolean;
  /** Tanggal pelaksanaan (ISO) */
  date: string;
  time: string;
  createdAt?: string | null;
}

type Draft = StayNote & { url: string; body: Record<string, unknown> };

interface Options {
  open: boolean;
  reservationId: string | null;
  roomNumber: string;
  guestName: string;
  today: string;
  notify: (msg: string, ok?: boolean) => void;
}

const doneStatus = (raw: string): StayNote['status'] =>
  ['RESOLVED', 'ANSWERED', 'NO_ANSWER'].includes(raw) ? 'DONE' : ['PENDING', 'IN_PROGRESS', 'SCHEDULED', 'SNOOZED'].includes(raw) ? 'PENDING' : 'VOID';

const fromFollowUp = (f: any): StayNote => ({
  id: f.id,
  kind: f.type === MESSAGE_TYPE || /pesan|titipan/i.test(f.type) ? 'message' : 'follow_up',
  type: f.type,
  note: f.instruction,
  events: f.triggers || [],
  by: f.created_by,
  blocking: f.is_blocking,
  status: doneStatus(f.status),
  draft: false,
  date: f.due_date || '',
  time: '',
  createdAt: f.created_at,
});

const fromWakeUp = (w: any): StayNote => ({
  id: w.id,
  kind: 'wake_up',
  type: 'Wake-Up Call',
  note: w.notes || `Bangunkan ${w.guest_name || 'tamu'}`,
  events: [],
  by: w.created_by || '',
  blocking: false,
  status: doneStatus(w.status),
  draft: false,
  date: String(w.call_date).slice(0, 10),
  time: String(w.call_time).slice(0, 5),
});

export function useStayNotes({ open, reservationId, roomNumber, guestName, today, notify }: Options) {
  const [saved, setSaved] = useState<{ scope: string; notes: StayNote[] }>({ scope: "", notes: [] });
  const scope = reservationId ? JSON.stringify([reservationId, roomNumber]) : "";
  const requestVersion = useRef(0);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const report = useRef(notify);
  useEffect(() => {
    report.current = notify;
  });

  const load = useCallback(async () => {
    const request = ++requestVersion.current;
    if (!open || !reservationId) {
      setSaved({ scope: "", notes: [] });
      return;
    }
    try {
      // Pesan dari Stay View untuk kamar tanpa reservasi terpilih memakai acuan ROOM-<nomor>
      const [own, room, calls] = await Promise.all([
        api.get<any[]>(`/hotel/follow-ups?status=ALL&reservation_id=${reservationId}`),
        roomNumber ? api.get<any[]>(`/hotel/follow-ups?status=ALL&reservation_id=${encodeURIComponent(`ROOM-${roomNumber}`)}`) : [],
        roomNumber ? api.get<any[]>(`/hotel/utilities/wake-up-calls?room_number=${encodeURIComponent(roomNumber)}`) : [],
      ]);
      if (request !== requestVersion.current) return;
      setSaved({ scope, notes: [
        ...calls.filter((w) => w.room_number === roomNumber && (!w.reservation_id || w.reservation_id === reservationId) && ['SCHEDULED', 'IN_PROGRESS', 'SNOOZED'].includes(w.status)).map(fromWakeUp),
        ...[...own, ...room.filter(f => ['PENDING', 'IN_PROGRESS'].includes(f.status))].map(fromFollowUp),
      ] });
    } catch (e) {
      if (request !== requestVersion.current) return;
      setSaved({ scope, notes: [] });
      report.current(apiErrorMessage(e, 'Follow-up tamu belum bisa dimuat.'), false);
    }
  }, [open, reservationId, roomNumber, scope]);

  useEffect(() => { setDrafts([]); }, [open, reservationId]);
  useEffect(() => {
    if (!open) {
      setSaved({ scope: '', notes: [] });
      return;
    }
    void load();
    if (!reservationId) return;
    const refresh = () => { void load(); };
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    window.addEventListener('hotel_guest_message_changed', refresh);
    window.addEventListener('hotel_stay_notes_changed', refresh);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      ++requestVersion.current;
      window.removeEventListener('hotel_guest_message_changed', refresh);
      window.removeEventListener('hotel_stay_notes_changed', refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [open, reservationId, load]);

  const changed = () => window.dispatchEvent(new CustomEvent('hotel_guest_message_changed'));

  /** Simpan ke server, atau tahan sampai reservasinya dibuat. Mengembalikan true bila diterima. */
  const add = async (kind: StayNote['kind'], body: Record<string, any>): Promise<boolean> => {
    const url = kind === 'wake_up' ? '/hotel/utilities/wake-up-calls' : '/hotel/follow-ups';
    if (!reservationId) {
      setDrafts((prev) => [...prev, {
        id: `draft-${Date.now()}`, kind, url, body, draft: true, status: 'PENDING', by: '',
        type: kind === 'wake_up' ? 'Wake-Up Call' : body.type_name,
        note: kind === 'wake_up' ? body.notes : body.instruction,
        events: body.trigger_events || [], blocking: Boolean(body.is_blocking),
        date: body.call_date || body.due_date || today, time: body.call_time || '',
      }]);
      return true;
    }
    try {
      await api.post(url, { ...body, room_number: roomNumber, guest_name: guestName, ...(kind === 'wake_up' ? {} : { reservation_id: reservationId }) });
      await load();
      changed();
      return true;
    } catch (e) {
      report.current(apiErrorMessage(e, 'Catatan gagal disimpan.'), false);
      return false;
    }
  };

  /** Kirim catatan yang tertahan. Mengembalikan pesan kegagalan, atau teks kosong. */
  const flush = async (newReservationId: string, room: string, guest: string): Promise<string> => {
    const failed: string[] = [];
    for (const { kind, url, body, type } of drafts) {
      if (kind === 'wake_up' && !room) {
        failed.push(`${type}: kamar belum ditentukan`);
        continue;
      }
      try {
        await api.post(url, { ...body, room_number: room, guest_name: guest, ...(kind === 'wake_up' ? {} : { reservation_id: newReservationId }) });
      } catch (e) {
        failed.push(`${type}: ${apiErrorMessage(e, 'gagal disimpan')}`);
      }
    }
    setDrafts([]);
    if (drafts.length > failed.length) changed();
    return failed.join('; ');
  };

  const finish = async (item: StayNote, how: 'resolve' | 'dismiss', reason: string) => {
    if (item.draft) {
      setDrafts((prev) => prev.filter((d) => d.id !== item.id));
      return;
    }
    try {
      if (item.kind === 'wake_up') {
        await api.post(`/hotel/utilities/wake-up-calls/${item.id}/status`, { status: how === 'resolve' ? 'ANSWERED' : 'CANCELED', notes: reason });
      } else {
        await api.put(`/hotel/follow-ups/${item.id}/${how}`, how === 'resolve' ? { resolution_remarks: reason } : { dismiss_reason: reason });
      }
      await load();
      changed();
    } catch (e) {
      report.current(apiErrorMessage(e, 'Perubahan gagal disimpan.'), false);
    }
  };

  const notes = useMemo<StayNote[]>(() => open ? [...drafts, ...(saved.scope === scope ? saved.notes : [])] : [], [open, drafts, saved, scope]);
  return { notes, add, flush, finish };
}

export type StayNotes = ReturnType<typeof useStayNotes>;

interface PanelProps {
  notes: StayNotes;
  today: string;
  title: string;
  /** Lapisan di atas jendela pemanggil */
  zIndex?: number;
  onClose: () => void;
}

export function FollowUpDrawer({ notes, today, title, zIndex = 10450, onClose }: PanelProps) {
  const empty = { type_name: '', instruction: '', event: 'CHECK_OUT', due_date: today, target_shift: 'ALL', is_blocking: false };
  const [form, setForm] = useState(empty);
  const [types, setTypes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState<{ item: StayNote; how: 'resolve' | 'dismiss'; reason: string } | null>(null);
  const items = notes.notes.filter((n) => n.kind !== 'message');

  useEffect(() => {
    api.get<{ name: string; is_active?: boolean }[]>('/hotel/follow-ups/types')
      .then((rows) => setTypes(rows.filter((t) => t.is_active !== false).map((t) => t.name)))
      .catch(() => setTypes([]));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const { event, ...rest } = form;
    const ok = await notes.add('follow_up', { ...rest, instruction: form.instruction.trim(), trigger_events: [event], priority: form.is_blocking ? 'HIGH' : 'NORMAL' });
    setBusy(false);
    if (ok) setForm({ ...empty, type_name: form.type_name });
  };

  const confirmClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!closing || busy) return;
    setBusy(true);
    await notes.finish(closing.item, closing.how, closing.reason.trim());
    setBusy(false);
    setClosing(null);
  };

  return (
    <div className="erp-drawer-overlay" style={{ zIndex }} onClick={onClose}>
      <div className="erp-drawer erp-drawer-60" style={{ zIndex: zIndex + 1 }} onClick={(e) => e.stopPropagation()}>
        <div className="erp-drawer-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 700 }}>
              <CalendarClock size={18} color="#d97706" /> Follow-Up Tamu
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>{title}</div>
          </div>
          <button type="button" className="erp-drawer-close" onClick={onClose} title="Tutup"><X size={18} /></button>
        </div>

        <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {items.length === 0 && (
              <div style={{ padding: 24, textAlign: 'center', fontSize: 12, color: 'var(--text-sub)', border: '1px dashed var(--border)', borderRadius: 8 }}>
                Belum ada follow-up atau panggilan bangun untuk tamu ini.
              </div>
            )}
            {items.map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 14px', borderRadius: 8, border: item.status === 'PENDING' && item.date && item.date <= today ? '1.5px solid #f59e0b' : '1px solid var(--border)' }}>
                <div style={{ minWidth: 0, fontSize: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontWeight: 700 }}>
                    {item.kind === 'wake_up' && <AlarmClock size={13} color="#d97706" />}
                    {item.type}
                    <Badge tone={STATUS[item.draft ? 'DRAFT' : item.status]} />
                    {item.blocking && item.status === 'PENDING' && <Badge tone={['Menahan transaksi', 'rgba(239,68,68,0.12)', '#dc2626']} />}
                  </div>
                  <div style={{ marginTop: 3 }}>{item.note}</div>
                  <div style={{ marginTop: 3, fontSize: 11, color: 'var(--text-sub)' }}>
                    {[item.date && fmtDate(`${item.date}T00:00:00`), item.time, item.events.map(eventLabel).join(', '), item.by].filter(Boolean).join(' · ')}
                  </div>
                </div>
                {item.status === 'PENDING' && (
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                    {!item.draft && (
                      <button type="button" className="erp-btn" style={{ height: 28, fontSize: 11, color: '#059669' }} onClick={() => setClosing({ item, how: 'resolve', reason: '' })}>
                        <Check size={12} /> Selesai
                      </button>
                    )}
                    {/* Yang menahan transaksi wajib diselesaikan, tidak bisa sekadar dibatalkan */}
                    {(item.draft || !item.blocking) && (
                      <button
                        type="button" className="erp-btn" style={{ height: 28, fontSize: 11, color: '#dc2626' }}
                        onClick={() => (item.draft ? void notes.finish(item, 'dismiss', '') : setClosing({ item, how: 'dismiss', reason: '' }))}
                      >
                        <X size={12} /> Batalkan
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {closing && (
            <form onSubmit={confirmClose} className="erp-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="erp-field">
                <label className="erp-label">{closing.how === 'resolve' ? 'Hasil tindakan' : 'Alasan dibatalkan'}: {closing.item.type} *</label>
                <input className="erp-input" autoFocus required value={closing.reason} onChange={(e) => setClosing({ ...closing, reason: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="erp-btn" onClick={() => setClosing(null)}>Kembali</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={busy || !closing.reason.trim()}>Simpan</button>
              </div>
            </form>
          )}

          <form onSubmit={submit} className="erp-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>Tambah Follow-Up</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Jenis *</label>
                <input className="erp-input" list="stay-follow-up-types" required value={form.type_name} onChange={(e) => setForm({ ...form, type_name: e.target.value })} placeholder="Pilih atau ketik" />
                <datalist id="stay-follow-up-types">{types.map((t) => <option key={t} value={t} />)}</datalist>
              </div>
              <div className="erp-field">
                <label className="erp-label">Diingatkan *</label>
                <select className="erp-select" value={form.event} onChange={(e) => setForm({ ...form, event: e.target.value })}>
                  {EVENTS.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Tanggal</label>
                <input type="date" className="erp-input" min={today} value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} required />
              </div>
              <div className="erp-field">
                <label className="erp-label">Shift</label>
                <select className="erp-select" value={form.target_shift} onChange={(e) => setForm({ ...form, target_shift: e.target.value })}>
                  <option value="ALL">Semua shift</option>
                  <option value="MORNING">Pagi</option>
                  <option value="EVENING">Sore</option>
                  <option value="NIGHT">Malam</option>
                </select>
              </div>
            </div>
            <div className="erp-field">
              <label className="erp-label">Instruksi *</label>
              <textarea className="erp-input" rows={2} required value={form.instruction} onChange={(e) => setForm({ ...form, instruction: e.target.value })} />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.is_blocking} onChange={(e) => setForm({ ...form, is_blocking: e.target.checked })} />
              Tahan prosesnya sampai follow-up ini diselesaikan
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="erp-btn erp-btn-primary" disabled={busy || !form.instruction.trim()}><Plus size={14} /> Tambah</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export function GuestMessageModal({ notes, today, title, zIndex = 10300, onClose }: PanelProps) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialog, ask] = useAsk();
  const messages = notes.notes.filter((n) => n.kind === 'message');

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    const ok = await notes.add('message', { type_name: MESSAGE_TYPE, instruction: text.trim(), trigger_events: ['CHECK_OUT'], due_date: today });
    setBusy(false);
    if (ok) setText('');
  };

  const remove = async (item: StayNote) => {
    if (!item.draft && !(await ask('Pesan sudah disampaikan?', item.note, 'Ya, Sudah'))) return;
    await notes.finish(item, 'resolve', 'Pesan sudah disampaikan');
  };

  return (
    <div className="erp-overlay" style={{ zIndex }} onClick={onClose}>
      {dialog}
      <div className="erp-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
        <div className="erp-modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 700 }}><MessageCircle size={18} color="#2563eb" /> Pesan Tamu</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>{title}</div>
          </div>
          <button type="button" className="erp-modal-close" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: '60vh', overflowY: 'auto' }}>
          {messages.length === 0 && <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--text-sub)' }}>Belum ada pesan untuk tamu ini.</div>}
          {messages.map((m) => (
            <div key={m.id} style={{ padding: '10px 14px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>{[m.by, m.createdAt && fmtDateTime(m.createdAt)].filter(Boolean).join(' · ')}</span>
                <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <Badge tone={STATUS[m.draft ? 'DRAFT' : m.status]} />
                  {m.status === 'PENDING' && (
                    <button type="button" className="erp-btn" style={{ height: 24, fontSize: 10.5 }} onClick={() => void remove(m)}>{m.draft ? 'Hapus' : 'Sudah disampaikan'}</button>
                  )}
                </span>
              </div>
              <div style={{ marginTop: 4 }}>{m.note}</div>
            </div>
          ))}
          <form onSubmit={send} style={{ display: 'flex', gap: 8 }}>
            <input className="erp-input" style={{ flex: 1 }} placeholder="Tulis pesan..." value={text} onChange={(e) => setText(e.target.value)} />
            <button type="submit" className="erp-btn erp-btn-primary" disabled={busy || !text.trim()}>Simpan</button>
          </form>
        </div>
      </div>
    </div>
  );
}
