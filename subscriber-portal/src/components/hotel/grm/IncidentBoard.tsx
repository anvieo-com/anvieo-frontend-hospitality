'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckSquare, Edit2, MessageSquare, Plus, Search, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { fmtDateTime } from '@/lib/styles';
import { Badge, EmptyRow, Field, GrmPage, Modal, Stats, useAsk, useToast } from './kit';
import {
  DEPARTMENTS, GUEST_RESPONSES, INCIDENT_STATUS, SEVERITIES, entries, isOpen, slaTone, type Incident,
} from './types';

const BLANK = { id: '', room_number: '', guest_name: '', guest_phone: '', department: 'FRONT_OFFICE', severity: 'MEDIUM', title: '', description: '' };
const REPLY = { status: 'RESOLVED', action_taken: '', compensation_offered: '', guest_response: 'SATISFIED' };

/** Daftar tiket insiden. Halaman Response memakai daftar yang sama, dimulai dari tiket yang belum selesai. */
export default function IncidentBoard({ responses = false }: { responses?: boolean }) {
  const { canCreate, canUpdate, canDelete } = usePerm(responses ? '/hotel/grm/responses' : '/hotel/grm/incidents');
  const [rows, setRows] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(responses ? 'ACTIVE' : '');
  const [department, setDepartment] = useState('');
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [target, setTarget] = useState<Incident | null>(null);
  const [reply, setReply] = useState(REPLY);
  const [toast, notify] = useToast();
  const [dialog, ask] = useAsk();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      setRows((await api.get<Incident[]>('/hotel/incidents')) || []);
      setNow(Date.now());
    } catch (e) {
      notify(apiErrorMessage(e, 'Daftar insiden belum bisa dimuat'), false);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { void fetchData(); }, [fetchData]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((i) =>
      (!status || (status === 'ACTIVE' ? isOpen(i) : i.status === status)) &&
      (!department || i.department === department) &&
      (!q || `${i.ticket_no} ${i.room_number} ${i.guest_name} ${i.title} ${i.description}`.toLowerCase().includes(q)));
  }, [rows, search, status, department]);

  const active = rows.filter(isOpen);
  const done = rows.filter((i) => !isOpen(i));
  const late = active.filter((i) => i.sla_deadline && new Date(i.sla_deadline).getTime() < now).length;
  const happy = done.filter((i) => i.guest_response === 'SATISFIED').length;

  const run = async (work: () => Promise<unknown>, success: string, failure: string) => {
    setBusy(true);
    try {
      await work();
      notify(success);
      setForm(null);
      setTarget(null);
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
    void run(
      () => (id ? api.put(`/hotel/incidents/${id}`, body) : api.post('/hotel/incidents', body)),
      id ? 'Tiket diperbarui.' : 'Tiket insiden dibuat.', 'Tiket belum tersimpan',
    );
  };

  const openReply = (i: Incident) => {
    setReply({
      status: 'RESOLVED', action_taken: i.action_taken, compensation_offered: i.compensation_offered,
      guest_response: i.guest_response === 'PENDING' ? 'SATISFIED' : i.guest_response,
    });
    setTarget(i);
  };

  const remove = async (i: Incident) => {
    if (!(await ask('Hapus tiket?', `Tiket ${i.ticket_no} (${i.title}) akan dihapus permanen.`))) return;
    void run(() => api.delete(`/hotel/incidents/${i.id}`), 'Tiket dihapus.', 'Tiket belum terhapus');
  };

  return (
    <GrmPage
      icon={responses ? MessageSquare : AlertTriangle}
      title={responses ? 'Respons Keluhan Tamu' : 'Insiden & Keluhan Tamu'}
      subtitle={responses ? 'Catat tindakan, kompensasi, dan tanggapan tamu untuk tiap tiket' : 'Tiket keluhan tamu beserta batas waktu penanganannya'}
      loading={loading}
      onRefresh={fetchData}
      actions={canCreate && !responses && (
        <button type="button" className="erp-btn erp-btn-primary" onClick={() => setForm(BLANK)}><Plus size={14} /> Tiket Baru</button>
      )}
    >
      {toast}{dialog}
      <Stats items={[
        { label: 'Belum selesai', value: active.length, color: '#d97706' },
        { label: 'Lewat batas waktu', value: late, color: '#dc2626' },
        { label: 'Selesai', value: done.length, color: '#059669' },
        { label: 'Tamu puas setelah ditangani', value: done.length ? `${Math.round((happy / done.length) * 100)}%` : '-', note: `${happy} dari ${done.length} tiket`, color: '#2563eb' },
      ]} />

      <div className="erp-card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', gap: 10, padding: 14, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-sub)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari tiket, kamar, tamu, atau keluhan" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="erp-select" style={{ width: 170 }} aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Semua status</option>
            <option value="ACTIVE">Belum selesai</option>
            {entries(INCIDENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="erp-select" style={{ width: 170 }} aria-label="Bagian" value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">Semua bagian</option>
            {entries(DEPARTMENTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="erp-table">
            <thead><tr><th>Tiket</th><th>Kamar & Tamu</th><th>Keluhan</th><th>Bagian</th><th>Status</th><th>Batas Waktu</th><th>Tindakan & Tanggapan</th><th>Aksi</th></tr></thead>
            <tbody>
              {shown.map((i) => {
                const sla = slaTone(i, now);
                return (
                  <tr key={i.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{i.ticket_no}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{i.created_at && fmtDateTime(i.created_at)}<br />{i.created_by}</div>
                    </td>
                    <td><b>{i.room_number}</b><div>{i.guest_name}</div><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{i.guest_phone}</div></td>
                    <td style={{ minWidth: 200 }}>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{SEVERITIES[i.severity] && <Badge tone={SEVERITIES[i.severity]} />}<b>{i.title}</b></div>
                      <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>{i.description}</div>
                    </td>
                    <td>{DEPARTMENTS[i.department] || i.department}</td>
                    <td>{INCIDENT_STATUS[i.status] ? <Badge tone={INCIDENT_STATUS[i.status]} /> : i.status}</td>
                    <td>{sla ? <Badge tone={sla} /> : '-'}</td>
                    <td style={{ minWidth: 180, fontSize: 12 }}>
                      {i.action_taken || '-'}
                      {i.compensation_offered && <div>Kompensasi: {i.compensation_offered}</div>}
                      {i.action_taken && GUEST_RESPONSES[i.guest_response] && <div style={{ marginTop: 4 }}><Badge tone={GUEST_RESPONSES[i.guest_response]} /></div>}
                      {i.resolved_by && <div style={{ color: 'var(--text-sub)' }}>{i.resolved_by}{i.resolved_at && `, ${fmtDateTime(i.resolved_at)}`}</div>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {canUpdate && isOpen(i) && <button type="button" className="erp-btn erp-btn-icon" title="Tanggapi" onClick={() => openReply(i)}><CheckSquare size={14} /></button>}
                        {canUpdate && isOpen(i) && !responses && (
                          <button type="button" className="erp-btn erp-btn-icon" title="Ubah" onClick={() => setForm({
                            id: i.id, room_number: i.room_number, guest_name: i.guest_name, guest_phone: i.guest_phone,
                            department: i.department, severity: i.severity, title: i.title, description: i.description,
                          })}><Edit2 size={14} /></button>
                        )}
                        {canDelete && i.status === 'OPEN' && !responses && <button type="button" className="erp-btn erp-btn-icon" title="Hapus" onClick={() => void remove(i)}><Trash2 size={14} color="#dc2626" /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && !shown.length && <EmptyRow span={8} text={rows.length ? 'Tidak ada tiket yang cocok dengan saringan.' : 'Belum ada tiket insiden.'} />}
            </tbody>
          </table>
        </div>
      </div>

      {form && (
        <Modal title={form.id ? 'Ubah Tiket' : 'Tiket Insiden Baru'} onClose={() => setForm(null)} onSubmit={save} busy={busy}>
          <div className="erp-form-row">
            <Field label="Nomor kamar *" width={140}><input className="erp-input" required disabled={!!form.id} value={form.room_number} onChange={(e) => setForm({ ...form, room_number: e.target.value })} /></Field>
            <Field label="Nama tamu"><input className="erp-input" disabled={!!form.id} placeholder="Kosongkan bila tamu sedang menginap di kamar ini" value={form.guest_name} onChange={(e) => setForm({ ...form, guest_name: e.target.value })} /></Field>
          </div>
          <div className="erp-form-row">
            <Field label="Bagian yang menangani *">
              <select className="erp-select" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                {entries(DEPARTMENTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field label="Tingkat *">
              <select className="erp-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                {entries(SEVERITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Keluhan *"><input className="erp-input" required minLength={3} maxLength={255} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Keterangan"><textarea className="erp-input" style={{ height: 80 }} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        </Modal>
      )}

      {target && (
        <Modal
          title={`Tanggapi ${target.ticket_no}`} busy={busy} onClose={() => setTarget(null)}
          onSubmit={() => void run(() => api.put(`/hotel/incidents/${target.id}/respond`, reply), 'Tindakan tersimpan.', 'Tindakan belum tersimpan')}
        >
          <div><b>Kamar {target.room_number}, {target.guest_name}</b><div>{target.title}</div></div>
          <Field label="Hasil *">
            <select className="erp-select" value={reply.status} onChange={(e) => setReply({ ...reply, status: e.target.value, guest_response: e.target.value === 'RESOLVED' ? 'SATISFIED' : 'PENDING' })}>
              <option value="RESOLVED">Selesai, tutup tiket</option>
              <option value="IN_PROGRESS">Masih ditangani</option>
            </select>
          </Field>
          <Field label="Tindakan yang dilakukan *"><textarea className="erp-input" style={{ height: 80 }} required minLength={3} value={reply.action_taken} onChange={(e) => setReply({ ...reply, action_taken: e.target.value })} /></Field>
          <Field label="Kompensasi (catatan saja, tidak mengubah folio)"><input className="erp-input" value={reply.compensation_offered} onChange={(e) => setReply({ ...reply, compensation_offered: e.target.value })} /></Field>
          <Field label="Tanggapan tamu *">
            <select className="erp-select" value={reply.guest_response} onChange={(e) => setReply({ ...reply, guest_response: e.target.value })}>
              {entries(GUEST_RESPONSES).filter(([k]) => reply.status !== 'RESOLVED' || k !== 'PENDING').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
        </Modal>
      )}
    </GrmPage>
  );
}
