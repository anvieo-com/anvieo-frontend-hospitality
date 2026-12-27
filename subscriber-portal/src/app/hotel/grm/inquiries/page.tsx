'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Edit2, HelpCircle, Plus, Search, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { fmtDate } from '@/lib/styles';
import { Badge, EmptyRow, Field, GrmPage, Modal, Stats, useAsk, useToast } from '@/components/hotel/grm/kit';
import { INQUIRY_MODES, INQUIRY_STATUS, INQUIRY_TYPES, entries, type Inquiry } from '@/components/hotel/grm/types';

const BLANK = {
  id: '', guest_name: '', phone: '', email: '', mode: 'WHATSAPP', inquiry_type: 'ROOM_STAY', requested_dates: '',
  estimated_pax: '', notes: '', status: 'NEW', assigned_to: '',
};

export default function InquiriesPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/grm/inquiries');
  const [rows, setRows] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [toast, notify] = useToast();
  const [dialog, ask] = useAsk();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      setRows((await api.get<Inquiry[]>('/hotel/grm/inquiries')) || []);
    } catch (e) {
      notify(apiErrorMessage(e, 'Daftar inquiry belum bisa dimuat'), false);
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

  const count = (s: string) => rows.filter((q) => q.status === s).length;
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => (!status || r.status === status) && (!type || r.inquiry_type === type) &&
      (!q || `${r.inquiry_no} ${r.guest_name} ${r.phone} ${r.email} ${r.notes} ${r.assigned_to}`.toLowerCase().includes(q)));
  }, [rows, search, status, type]);

  const save = () => {
    if (!form) return;
    const { id, estimated_pax, ...rest } = form;
    const body = { ...rest, estimated_pax: estimated_pax ? Number(estimated_pax) : null };
    void run(() => (id ? api.put(`/hotel/grm/inquiries/${id}`, body) : api.post('/hotel/grm/inquiries', body)), 'Inquiry tersimpan.', 'Inquiry belum tersimpan');
  };

  return (
    <GrmPage
      icon={HelpCircle} title="Inquiry & Calon Tamu" subtitle="Pertanyaan kamar, acara, dan menginap lama yang belum menjadi reservasi"
      loading={loading} onRefresh={fetchData}
      actions={canCreate && <button type="button" className="erp-btn erp-btn-primary" onClick={() => setForm(BLANK)}><Plus size={14} /> Inquiry Baru</button>}
    >
      {toast}{dialog}
      <Stats items={[
        { label: 'Baru', value: count('NEW'), color: '#2563eb' },
        { label: 'Ditindaklanjuti', value: count('FOLLOWING_UP'), color: '#d97706' },
        { label: 'Jadi reservasi', value: count('CONVERTED'), color: '#059669' },
        { label: 'Tingkat konversi', value: rows.length ? `${Math.round((count('CONVERTED') / rows.length) * 100)}%` : '-', note: `Dari ${rows.length} inquiry`, color: '#7c3aed' },
      ]} />
      <div className="erp-card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', gap: 10, padding: 14, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-sub)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nomor, nama, telepon, atau catatan" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="erp-select" style={{ width: 170 }} aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Semua status</option>{entries(INQUIRY_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="erp-select" style={{ width: 170 }} aria-label="Jenis" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Semua jenis</option>{entries(INQUIRY_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="erp-table">
            <thead><tr><th>Nomor</th><th>Calon Tamu</th><th>Kebutuhan</th><th>Tanggal Diminta</th><th>Catatan</th><th>Status</th><th>Petugas</th><th>Aksi</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.inquiry_no}</b><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{fmtDate(r.inquiry_date)}</div></td>
                  <td><b>{r.guest_name}</b><div style={{ fontSize: 12 }}>{r.phone}</div><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{r.email}</div></td>
                  <td>{INQUIRY_TYPES[r.inquiry_type] || r.inquiry_type}<div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{INQUIRY_MODES[r.mode] || r.mode}{r.estimated_pax && ` · ${r.estimated_pax} orang`}</div></td>
                  <td>{r.requested_dates || '-'}</td>
                  <td style={{ maxWidth: 260, fontSize: 12 }}>{r.notes || '-'}</td>
                  <td>{INQUIRY_STATUS[r.status] ? <Badge tone={INQUIRY_STATUS[r.status]} /> : r.status}</td>
                  <td>{r.assigned_to || r.created_by || '-'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {canUpdate && <button type="button" className="erp-btn erp-btn-icon" title="Ubah" onClick={() => setForm({
                        id: r.id, guest_name: r.guest_name, phone: r.phone, email: r.email, mode: r.mode, inquiry_type: r.inquiry_type,
                        requested_dates: r.requested_dates, estimated_pax: r.estimated_pax ? String(r.estimated_pax) : '', notes: r.notes, status: r.status, assigned_to: r.assigned_to,
                      })}><Edit2 size={14} /></button>}
                      {canDelete && <button type="button" className="erp-btn erp-btn-icon" title="Hapus" onClick={async () => {
                        if (await ask('Hapus inquiry?', `${r.inquiry_no} dari ${r.guest_name} akan dihapus permanen.`))
                          void run(() => api.delete(`/hotel/grm/inquiries/${r.id}`), 'Inquiry dihapus.', 'Inquiry belum terhapus');
                      }}><Trash2 size={14} color="#dc2626" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && !shown.length && <EmptyRow span={8} text={rows.length ? 'Tidak ada inquiry yang cocok dengan saringan.' : 'Belum ada inquiry.'} />}
            </tbody>
          </table>
        </div>
      </div>

      {form && (
        <Modal title={form.id ? 'Ubah Inquiry' : 'Inquiry Baru'} busy={busy} onClose={() => setForm(null)} onSubmit={save}>
          <div className="erp-form-row">
            <Field label="Nama *"><input className="erp-input" required value={form.guest_name} onChange={(e) => setForm({ ...form, guest_name: e.target.value })} /></Field>
            <Field label="Telepon *"><input className="erp-input" required minLength={5} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          </div>
          <div className="erp-form-row">
            <Field label="Email"><input className="erp-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Masuk lewat">
              <select className="erp-select" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>{entries(INQUIRY_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </Field>
          </div>
          <div className="erp-form-row">
            <Field label="Kebutuhan">
              <select className="erp-select" value={form.inquiry_type} onChange={(e) => setForm({ ...form, inquiry_type: e.target.value })}>{entries(INQUIRY_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </Field>
            <Field label="Status">
              <select className="erp-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{entries(INQUIRY_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </Field>
          </div>
          <div className="erp-form-row">
            <Field label="Tanggal yang diminta"><input className="erp-input" maxLength={100} placeholder="Contoh: 10-12 Januari" value={form.requested_dates} onChange={(e) => setForm({ ...form, requested_dates: e.target.value })} /></Field>
            <Field label="Perkiraan orang" width={150}><input className="erp-input" type="number" min={1} step={1} value={form.estimated_pax} onChange={(e) => setForm({ ...form, estimated_pax: e.target.value })} /></Field>
          </div>
          <Field label="Petugas yang menangani"><input className="erp-input" maxLength={150} value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} /></Field>
          <Field label="Catatan"><textarea className="erp-input" style={{ height: 80 }} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        </Modal>
      )}
    </GrmPage>
  );
}
