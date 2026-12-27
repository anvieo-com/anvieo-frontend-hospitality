'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { ExperienceError, ExperiencePage, Panel, employeeLinkMessage, experience, formatDate } from '@/components/hcm/experience/shared';

const endpoint = `${experience}/growth`;
const methods: Record<string, string> = {
  training: 'Pelatihan', mentoring: 'Pendampingan', assignment: 'Penugasan', self_study: 'Belajar mandiri',
};
const skillStatus = { needs_review: 'Perlu dilengkapi', below_target: 'Perlu dikembangkan', met: 'Target tercapai' };
type GrowthData = {
  employee: { name: string } | null;
  positions: string[];
  paths: { id: string; from_title: string; target_title: string; movement: string; minimum_months: number; criteria: string }[];
  skills: {
    assignment_id: string; name: string; target_level: number | null; assessed_level: number | null;
    assessment_date: string | null; status: keyof typeof skillStatus;
  }[];
  plans: {
    id: string; title: string; objective: string; target_date: string; status: string;
    activities: { title: string; status: string; method: string; due_date: string; success_metric: string }[];
  }[];
};

export default function Page() {
  const [data, setData] = useState<GrowthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const result = await api.get<GrowthData>(endpoint, { signal });
      if (!signal?.aborted) setData(result);
    } catch (e) {
      if (!signal?.aborted) setError(apiErrorMessage(e, 'Data karier belum dapat dimuat.'));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  return <ExperiencePage area="growth" toolbar={<button className="erp-btn" disabled={loading} onClick={() => void fetchData()}>Muat ulang</button>}>
    <LoadingOverlay loading={loading} />
    <ExperienceError message={error} />
    {data && !data.employee && <Panel title="Hubungkan profil karyawan"><p>{employeeLinkMessage}</p></Panel>}
    {data?.employee && <>
      <Panel title={data.employee.name}>
        <p>{data.positions.length ? `Jabatan saat ini · ${data.positions.join(', ')}` : 'Jabatan belum tercatat di Bagan Organisasi.'}</p>
      </Panel>
      <Panel title="Jabatan yang bisa dituju">
        {data.paths.length ? <p style={{ color: 'var(--text-muted)' }}>Gunakan persyaratan ini untuk membahas arah karier dengan atasan.</p>
          : <p>Belum ada jalur karier aktif untuk jabatan Anda.</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 245px), 1fr))', gap: 10 }}>
          {data.paths.map(path => <article className="erp-card" key={path.id} style={{ padding: 12, display: 'grid', gap: 5 }}>
            <strong>{path.target_title}</strong>
            <small style={{ color: 'var(--text-muted)' }}>{path.movement === 'promotion' ? 'Promosi' : 'Rotasi setara'} dari {path.from_title}</small>
            {path.minimum_months > 0 && <p>Pengalaman minimum {path.minimum_months} bulan</p>}
            <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{path.criteria}</p>
          </article>)}
        </div>
      </Panel>
      <Panel title="Keterampilan Saya">
        <p style={{ color: 'var(--text-muted)' }}>Bandingkan asesmen terbaru dengan target keterampilan yang sudah ditetapkan untuk Anda.</p>
        {!data.skills.length && <p>Belum ada keterampilan yang ditetapkan.</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: 10 }}>
          {data.skills.map(skill => <article className="erp-card" key={skill.assignment_id} style={{ padding: 12, display: 'grid', gap: 5 }}>
            <strong>{skill.name}</strong>
            <span>{skillStatus[skill.status]}</span>
            <small style={{ color: 'var(--text-muted)' }}>
              {skill.assessed_level === null ? 'Belum ada asesmen' : `Level hasil ${skill.assessed_level}`}
              {skill.target_level && skill.target_level > 0 ? ` · Target ${skill.target_level}` : ' · Target perlu ditetapkan'}
            </small>
            {skill.assessment_date && <small style={{ color: 'var(--text-muted)' }}>Asesmen {formatDate(skill.assessment_date)}</small>}
          </article>)}
        </div>
      </Panel>
      <Panel title="Rencana Pengembangan Saya">
        {!data.plans.length && <p>Belum ada rencana yang sedang berjalan atau selesai.</p>}
        {data.plans.map(plan => {
          const done = plan.activities.filter(activity => activity.status === 'completed').length;
          return <details className="erp-card" key={plan.id} style={{ padding: 12 }}>
            <summary style={{ cursor: 'pointer' }}><strong>{plan.title}</strong> · {done}/{plan.activities.length} aktivitas selesai</summary>
            <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
              <p>{plan.objective}</p>
              <p>Target rencana {formatDate(plan.target_date)} · {plan.status === 'completed' ? 'Selesai' : 'Berjalan'}</p>
              {plan.activities.map((activity, index) => <div key={`${activity.title}-${index}`} style={{ paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                <strong>{activity.title}</strong>
                <p>{methods[activity.method] || activity.method} · {formatDate(activity.due_date)} · {
                  activity.status === 'completed' ? 'Selesai' : activity.status === 'in_progress' ? 'Sedang dikerjakan' : 'Belum mulai'
                }</p>
                <small>Ukuran keberhasilan {activity.success_metric}</small>
              </div>)}
            </div>
          </details>;
        })}
      </Panel>
    </>}
  </ExperiencePage>;
}
