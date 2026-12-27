'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, Search, Star, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { fmtDateTime } from '@/lib/styles';
import { Badge, EmptyRow, Field, GrmPage, Modal, Stats, useAsk, useToast } from '@/components/hotel/grm/kit';
import type { Feedback } from '@/components/hotel/grm/types';

const RATINGS = [
  ['rating_reception', 'Front desk'], ['rating_cleanliness', 'Kebersihan'], ['rating_fnb', 'Restoran'], ['rating_facilities', 'Fasilitas'],
] as const;
const SOURCES = ['FrontDesk Form', 'WhatsApp', 'Email'];
const BLANK = {
  guest_name: '', room_number: '', nps_score: 8, rating_reception: 4, rating_cleanliness: 4, rating_fnb: 4,
  rating_facilities: 4, comment: '', source: SOURCES[0],
};

const scoreTone = (n: number): [string, string, string] =>
  n >= 9 ? [`${n} / 10`, '#d1fae5', '#059669'] : n >= 7 ? [`${n} / 10`, '#fef3c7', '#d97706'] : [`${n} / 10`, '#fee2e2', '#dc2626'];

export default function FeedbacksPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/grm/feedbacks');
  const [rows, setRows] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [toast, notify] = useToast();
  const [dialog, ask] = useAsk();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      setRows((await api.get<Feedback[]>('/hotel/feedbacks')) || []);
    } catch (e) {
      notify(apiErrorMessage(e, 'Kuesioner belum bisa dimuat'), false);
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

  const pending = rows.filter((f) => f.follow_up_needed && !f.follow_up_resolved);
  const promoters = rows.filter((f) => f.nps_score >= 9).length;
  const detractors = rows.filter((f) => f.nps_score <= 6).length;
  const share = (n: number) => (rows.length ? `${Math.round((n / rows.length) * 100)}% dari ${rows.length} kuesioner` : 'Belum ada kuesioner');
  const nps = rows.length ? Math.round(((promoters - detractors) / rows.length) * 100) : null;

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((f) =>
      (!filter || (filter === 'pending' ? f.follow_up_needed && !f.follow_up_resolved : filter === 'promoter' ? f.nps_score >= 9 : f.nps_score <= 6)) &&
      (!q || `${f.guest_name} ${f.room_number} ${f.comment}`.toLowerCase().includes(q)));
  }, [rows, search, filter]);

  const remove = async (f: Feedback) => {
    if (await ask('Hapus kuesioner?', `Kuesioner dari ${f.guest_name} akan dihapus permanen dan nilai NPS ikut berubah.`))
      void run(() => api.delete(`/hotel/feedbacks/${f.id}`), 'Kuesioner dihapus.', 'Kuesioner belum terhapus');
  };

  return (
    <GrmPage
      icon={Star} title="Kuesioner Kepuasan Tamu" subtitle="Net Promoter Score, nilai tiap layanan, dan tindak lanjut tamu yang kecewa"
      loading={loading} onRefresh={fetchData}
      actions={canCreate && <button type="button" className="erp-btn erp-btn-primary" onClick={() => setForm(BLANK)}><Plus size={14} /> Isi Kuesioner</button>}
    >
      {toast}{dialog}
      <Stats items={[
        { label: 'Net Promoter Score', value: nps === null ? '-' : nps > 0 ? `+${nps}` : nps, note: 'Skala -100 sampai +100', color: '#2563eb' },
        { label: 'Promotor (9-10)', value: promoters, note: share(promoters), color: '#059669' },
        { label: 'Detraktor (0-6)', value: detractors, note: share(detractors), color: '#dc2626' },
        { label: 'Perlu ditindaklanjuti', value: pending.length, note: 'Skor 6 ke bawah, atau ada nilai layanan 1-2', color: '#d97706' },
      ]} />
      <div className="erp-card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', gap: 10, padding: 14, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-sub)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari tamu, kamar, atau komentar" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="erp-select" style={{ width: 210 }} aria-label="Saringan" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Semua kuesioner</option>
            <option value="pending">Perlu ditindaklanjuti</option>
            <option value="promoter">Promotor (9-10)</option>
            <option value="detractor">Detraktor (0-6)</option>
          </select>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="erp-table">
            <thead><tr><th>NPS</th><th>Tamu</th>{RATINGS.map(([k, label]) => <th key={k}>{label}</th>)}<th>Komentar</th><th>Saluran</th><th>Tindak Lanjut</th><th>Aksi</th></tr></thead>
            <tbody>
              {shown.map((f) => (
                <tr key={f.id}>
                  <td><Badge tone={scoreTone(f.nps_score)} /></td>
                  <td><b>{f.guest_name}</b><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{f.room_number && `Kamar ${f.room_number} · `}{f.created_at && fmtDateTime(f.created_at)}</div></td>
                  {RATINGS.map(([k]) => <td key={k}><span style={{ color: '#d97706', fontWeight: 600 }}>{f[k]} / 5</span></td>)}
                  <td style={{ maxWidth: 300, fontSize: 12 }}>{f.comment || '-'}</td>
                  <td>{f.source}</td>
                  <td>{!f.follow_up_needed ? '-' : <Badge tone={f.follow_up_resolved ? ['Sudah dihubungi', '#d1fae5', '#059669'] : ['Belum', '#fee2e2', '#dc2626']} />}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {canUpdate && f.follow_up_needed && !f.follow_up_resolved && (
                        <button type="button" className="erp-btn erp-btn-icon" title="Tandai sudah dihubungi" onClick={() => void run(() => api.put(`/hotel/feedbacks/${f.id}/follow-up`, {}), 'Ditandai sudah dihubungi.', 'Belum tersimpan')}><CheckCircle2 size={14} /></button>
                      )}
                      {canDelete && <button type="button" className="erp-btn erp-btn-icon" title="Hapus" onClick={() => void remove(f)}><Trash2 size={14} color="#dc2626" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && !shown.length && <EmptyRow span={10} text={rows.length ? 'Tidak ada kuesioner yang cocok dengan saringan.' : 'Belum ada kuesioner tamu.'} />}
            </tbody>
          </table>
        </div>
      </div>

      {form && (
        <Modal title="Isi Kuesioner Tamu" busy={busy} onClose={() => setForm(null)} onSubmit={() => void run(() => api.post('/hotel/feedbacks', form), 'Kuesioner tersimpan.', 'Kuesioner belum tersimpan')}>
          <div className="erp-form-row">
            <Field label="Nama tamu *"><input className="erp-input" required value={form.guest_name} onChange={(e) => setForm({ ...form, guest_name: e.target.value })} /></Field>
            <Field label="Nomor kamar" width={130}><input className="erp-input" value={form.room_number} onChange={(e) => setForm({ ...form, room_number: e.target.value })} /></Field>
          </div>
          <Field label={`Kesediaan merekomendasikan hotel: ${form.nps_score} dari 10`}>
            <input type="range" min={0} max={10} value={form.nps_score} onChange={(e) => setForm({ ...form, nps_score: Number(e.target.value) })} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {RATINGS.map(([k, label]) => (
              <Field key={k} label={`${label} (1-5)`}>
                <select className="erp-select" value={form[k]} onChange={(e) => setForm({ ...form, [k]: Number(e.target.value) })}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </Field>
            ))}
          </div>
          <Field label="Saluran">
            <select className="erp-select" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select>
          </Field>
          <Field label="Komentar tamu"><textarea className="erp-input" style={{ height: 70 }} value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} /></Field>
        </Modal>
      )}
    </GrmPage>
  );
}
