'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import {
  ExperienceError, ExperiencePage, Panel, PublishedAction, actionStatus, experience, formatDate,
  type Action, type Survey,
} from '@/components/hcm/experience/shared';

const endpoint = `${experience}/manage`;
const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

type Score = { topic: string; label: string; score: number };
type ManagedSurvey = Survey & {
  status: 'open' | 'reported' | 'below_threshold';
  response_count: number | null;
  revision: number;
  scores: Score[];
  action: Action | null;
};
type Report = { data: ManagedSurvey[]; has_next: boolean; today: string; minimum_responses: number };

function LaunchForm({ today, onCancel, onSaved }: { today: string; onCancel: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api.post(endpoint, values);
      onSaved();
    } catch (e) {
      setError(apiErrorMessage(e, 'Survei belum dapat dibuka.'));
    } finally {
      setSaving(false);
    }
  }

  return <Panel title="Buka survei baru">
    <p>Survei langsung tersedia bagi karyawan aktif yang memiliki akses. Lima pertanyaan membahas jadwal, beban kerja, peralatan, dukungan atasan, dan kesempatan berkembang.</p>
    <form onSubmit={save} style={{ display: 'grid', gap: 12 }}>
      <div className="erp-form-row">
        <label className="erp-field"><span className="erp-label">Judul survei</span>
          <input className="erp-input" name="title" placeholder="Contoh: Pengalaman kerja bulan ini" minLength={3} maxLength={120} required disabled={saving} />
        </label>
        <label className="erp-field"><span className="erp-label">Batas pengisian</span>
          <input className="erp-input" type="date" name="ends_on" min={today} required disabled={saving} />
        </label>
      </div>
      <ExperienceError message={error} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="erp-btn" onClick={onCancel} disabled={saving}>Batal</button>
        <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>{saving ? 'Membuka…' : 'Buka survei untuk karyawan'}</button>
      </div>
    </form>
  </Panel>;
}

function ActionForm({ survey, today, onCancel, onSaved }: {
  survey: ManagedSurvey; today: string; onCancel: () => void; onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api.put(`${endpoint}/${survey.id}/action`, { ...values, revision: survey.revision });
      onSaved();
    } catch (e) {
      setError(apiErrorMessage(e, 'Tindak lanjut belum dapat diterbitkan.'));
    } finally {
      setSaving(false);
    }
  }

  return <form onSubmit={save} style={{ display: 'grid', gap: 12 }}>
    <p>Isi langkah perbaikan yang dapat dibaca karyawan di Suara Karyawan.</p>
    <div className="erp-form-row">
      <label className="erp-field"><span className="erp-label">Topik</span>
        <select className="erp-select" name="topic" defaultValue={survey.action?.topic} required disabled={saving}>
          {survey.scores.map(score => <option key={score.topic} value={score.topic}>{score.label}</option>)}
        </select>
      </label>
      <label className="erp-field"><span className="erp-label">Target selesai</span>
        <input className="erp-input" type="date" name="due" min={survey.opens_on} defaultValue={survey.action?.due ?? today} required disabled={saving} />
      </label>
      <label className="erp-field"><span className="erp-label">Status tindak lanjut</span>
        <select className="erp-select" name="status" defaultValue={survey.action?.status ?? 'planned'} required disabled={saving}>
          {Object.entries(actionStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>
    <label className="erp-field"><span className="erp-label">Langkah perbaikan</span>
      <textarea className="erp-input" name="text" defaultValue={survey.action?.text} rows={3} minLength={5} maxLength={1000}
        placeholder="Contoh: Jadwal shift akan dibagikan setiap Jumat untuk minggu berikutnya." required disabled={saving} />
    </label>
    <ExperienceError message={error} />
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <button type="button" className="erp-btn" onClick={onCancel} disabled={saving}>Batal</button>
      <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>{saving ? 'Menerbitkan…' : 'Terbitkan tindak lanjut'}</button>
    </div>
  </form>;
}

export default function Page() {
  const { canCreate, canUpdate } = usePerm(endpoint);
  const [page, setPage] = useState(1);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [editing, setEditing] = useState('');
  const [closing, setClosing] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const result = await api.get<Report>(`${endpoint}?page=${page}`, { signal });
      if (!signal?.aborted) setReport(result);
    } catch (e) {
      if (!signal?.aborted) setError(apiErrorMessage(e, 'Daftar survei belum dapat dimuat.'));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  async function closeSurvey(survey: ManagedSurvey) {
    setSaving(true);
    setError('');
    try {
      await api.put(`${endpoint}/${survey.id}/close`, { revision: survey.revision });
      setClosing('');
      setNotice('Survei ditutup.');
      await fetchData();
    } catch (e) {
      setError(apiErrorMessage(e, 'Survei belum dapat ditutup.'));
    } finally {
      setSaving(false);
    }
  }

  return <ExperiencePage area="manage" toolbar={report && canCreate && !opening &&
    <button className="erp-btn erp-btn-primary" disabled={loading} onClick={() => setOpening(true)}><Plus size={15} /> Buka survei</button>}>
    <LoadingOverlay loading={loading} />
    <ExperienceError message={error} />
    {notice && <p role="status">{notice}</p>}
    {report && <>
      <p style={{ color: 'var(--text-muted)' }}>Ringkasan nilai skala 1–5 tersedia setelah survei ditutup dengan minimal {report.minimum_responses} jawaban. Semua hasil digabung di tingkat organisasi.</p>
      {opening && <LaunchForm today={report.today} onCancel={() => setOpening(false)} onSaved={() => {
        setOpening(false); setNotice('Survei tersedia untuk karyawan.');
        if (page === 1) void fetchData(); else setPage(1);
      }} />}
      {!report.data.length && <Panel title="Survei pengalaman kerja"><p>Belum ada survei.</p></Panel>}
      {report.data.map(survey => <Panel title={survey.title} key={survey.id}>
        {survey.status === 'open' && <>
          <p>Sedang dibuka · sampai {formatDate(survey.ends_on)}</p>
          {canUpdate && (closing === survey.id
            ? <div style={{ display: 'grid', gap: 8 }}>
                <p>Setelah ditutup, karyawan tidak bisa mengirim jawaban lagi.</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button className="erp-btn" disabled={saving} onClick={() => setClosing('')}>Batal</button>
                  <button className="erp-btn erp-btn-primary" disabled={saving} onClick={() => void closeSurvey(survey)}>Konfirmasi tutup</button>
                </div>
              </div>
            : <div><button className="erp-btn" onClick={() => setClosing(survey.id)}>Tutup survei</button></div>)}
        </>}
        {survey.status === 'below_threshold' && <p>Survei selesai. Jumlah jawaban belum cukup untuk menampilkan hasil.</p>}
        {survey.status === 'reported' && <>
          <p>{survey.response_count} jawaban · Ringkasan per topik</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 154px), 1fr))', gap: 8 }}>
            {survey.scores.map(score => <div className="erp-card" key={score.topic} style={{ padding: 12, display: 'grid', gap: 6 }}>
              <span>{score.label}</span>
              <strong style={{ fontSize: '1.2rem' }}>{number.format(score.score)} / 5</strong>
              <progress value={score.score} max={5} aria-label={score.label} style={{ width: '100%', accentColor: 'var(--brand)' }} />
            </div>)}
          </div>
          {editing === survey.id && canUpdate ? <ActionForm key={survey.revision} survey={survey} today={report.today}
            onCancel={() => setEditing('')} onSaved={() => { setEditing(''); setNotice('Tindak lanjut telah diterbitkan.'); void fetchData(); }} /> :
            <>
              {survey.action && <PublishedAction action={survey.action} />}
              {canUpdate && <div><button className="erp-btn" onClick={() => setEditing(survey.id)}>{survey.action ? 'Perbarui tindak lanjut' : 'Tulis tindak lanjut'}</button></div>}
            </>}
        </>}
      </Panel>)}
      {(page > 1 || report.has_next) && <nav aria-label="Halaman survei" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8 }}>
        <button className="erp-btn erp-btn-icon" disabled={page <= 1 || loading} aria-label="Halaman sebelumnya" onClick={() => setPage(n => n - 1)}><ArrowLeft size={15} /></button>
        <span>Halaman {page}</span>
        <button className="erp-btn erp-btn-icon" disabled={!report.has_next || loading} aria-label="Halaman berikutnya" onClick={() => setPage(n => n + 1)}><ArrowRight size={15} /></button>
      </nav>}
    </>}
  </ExperiencePage>;
}
