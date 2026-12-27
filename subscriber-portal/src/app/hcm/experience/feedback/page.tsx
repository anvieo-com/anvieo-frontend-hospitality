'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import {
  ExperienceError, ExperiencePage, Panel, PublishedAction, employeeLinkMessage, experience, formatDate,
  type Action, type Survey,
} from '@/components/hcm/experience/shared';

const endpoint = `${experience}/feedback`;
const options = ['Sangat tidak setuju', 'Tidak setuju', 'Netral', 'Setuju', 'Sangat setuju'];
type ActiveSurvey = Survey & { submitted: boolean; questions: { topic: string; label: string; prompt: string }[] };
type FeedbackData = { linked: boolean; survey: ActiveSurvey | null; updates: (Survey & { action: Action })[] };

function SurveyForm({ survey, onSaved }: { survey: ActiveSurvey; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const input = new FormData(event.currentTarget);
    try {
      await api.post(`${endpoint}/${survey.id}/respond`, Object.fromEntries(survey.questions.map(q => [q.topic, Number(input.get(q.topic))])));
      onSaved();
    } catch (e) {
      setError(apiErrorMessage(e, 'Jawaban belum terkirim. Muat ulang jika survei baru saja ditutup.'));
    } finally {
      setSaving(false);
    }
  }

  return <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
    <p style={{ color: 'var(--text-muted)' }}>Jawab berdasarkan pengalaman kerja Anda belakangan ini. Pilih 1 untuk sangat tidak setuju dan 5 untuk sangat setuju.</p>
    {survey.questions.map(q => <fieldset key={q.topic} disabled={saving} className="erp-card" style={{ padding: 12, minWidth: 0 }}>
      <legend style={{ paddingInline: 5, fontWeight: 700 }}>{q.label}</legend>
      <p style={{ marginBottom: 8 }}>{q.prompt}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', maxWidth: 350, gap: 6 }}>
        {options.map((label, i) => <label className="erp-btn" key={label} title={label} style={{ cursor: 'pointer', justifyContent: 'center', paddingInline: 0 }}>
          <input name={q.topic} type="radio" required value={i + 1} aria-label={`${q.label} · ${i + 1} ${label}`} />
          {i + 1}
        </label>)}
      </div>
    </fieldset>)}
    <ExperienceError message={error} />
    <div><button type="submit" className="erp-btn erp-btn-primary" disabled={saving}><Send size={15} />
      {saving ? 'Mengirim…' : 'Kirim jawaban'}
    </button></div>
  </form>;
}

export default function Page() {
  const { canCreate } = usePerm(endpoint);
  const [data, setData] = useState<FeedbackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const result = await api.get<FeedbackData>(endpoint, { signal });
      if (!signal?.aborted) setData(result);
    } catch (e) {
      if (!signal?.aborted) setError(apiErrorMessage(e, 'Survei belum dapat dimuat.'));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  return <ExperiencePage area="feedback" toolbar={<button className="erp-btn" disabled={loading} onClick={() => void fetchData()}>Muat ulang</button>}>
    <LoadingOverlay loading={loading} />
    <ExperienceError message={error} />
    {data && !data.linked && <Panel title="Hubungkan profil karyawan"><p>{employeeLinkMessage}</p></Panel>}
    {data?.linked && <>
      <Panel title={data.survey?.title || 'Survei saat ini'}>
        {data.survey ? <>
          <p>Isi sampai {formatDate(data.survey.ends_on)}.</p>
          <p style={{ color: 'var(--text-muted)' }}>Sistem menyimpan tanda bahwa Anda sudah mengisi dan menambahkan nilai ke total kelompok. HR melihat hasil gabungan setelah survei ditutup dan jumlah jawaban mencukupi.</p>
          {data.survey.submitted
            ? <p role="status" style={{ fontWeight: 700 }}>Terima kasih. Jawaban Anda sudah diterima.</p>
            : canCreate ? <SurveyForm key={data.survey.id} survey={data.survey} onSaved={() => {
              setData(current => current?.survey ? { ...current, survey: { ...current.survey, submitted: true } } : current);
            }} /> : <p>Akun Anda memerlukan izin mengisi survei.</p>}
        </> : <p>Belum ada survei yang terbuka.</p>}
      </Panel>
      <Panel title="Tindak lanjut dari HR">
        {!data.updates.length && <p>Belum ada tindak lanjut yang diumumkan.</p>}
        {data.updates.map(update => <article className="erp-card" key={update.id} style={{ padding: 12 }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: 5 }}>{update.title}</p>
          <PublishedAction action={update.action} />
        </article>)}
      </Panel>
    </>}
  </ExperiencePage>;
}
