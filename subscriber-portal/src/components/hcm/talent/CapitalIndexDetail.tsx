'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import { api, apiErrorMessage } from '@/lib/api';
import { capitalPath, dateLabel, points, semesterLabel, type IndexDetail } from './capital-index';
import styles from './talent.module.css';

const appraisalPath = '/hcm/pengembangan/appraisal';
const skillPath = '/hcm/assessment/skills';

export default function CapitalIndexDetail({ employeeId, period }: { employeeId: string; period: string }) {
  const [detail, setDetail] = useState<IndexDetail | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const appraisalAccess = usePerm(appraisalPath).canRead;
  const skillAccess = usePerm(skillPath).canRead;

  useEffect(() => {
    const controller = new AbortController();
    setDetail(null);
    setError('');
    api.get<IndexDetail>(`${capitalPath}/employees/${encodeURIComponent(employeeId)}?period=${period}`, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setDetail(data); })
      .catch(e => { if (!controller.signal.aborted) setError(apiErrorMessage(e, 'Detail Capital Index belum dapat dimuat.')); });
    return () => controller.abort();
  }, [employeeId, period, reload]);

  return <div className="erp-page">
    <header className={`erp-topbar ${styles.topbar}`}>
      <div><h1 className="erp-topbar-title">Detail Capital Index</h1><div className="erp-topbar-sub">{semesterLabel(period)}</div></div>
      <Link href={`${capitalPath}?period=${period}`} className="erp-btn"><ArrowLeft size={15} /> Daftar Capital Index</Link>
    </header>
    <div className={`erp-scroll ${styles.scroll}`}>
      <div className={styles.content} style={{ position: 'relative', minHeight: 110 }}>
        <LoadingOverlay loading={!detail && !error} />
        {error && <div className={`erp-card ${styles.panel}`}><p className={styles.error} role="alert">{error}</p><div><button className="erp-btn" onClick={() => setReload(n => n + 1)}>Muat ulang</button></div></div>}
        {detail && <>
          <section className={styles.hero} aria-label="Ringkasan karyawan">
            <div>
              <h2>{detail.employee.name}</h2>
              <p>{[detail.employee.emp_number, detail.employee.branch_name].filter(Boolean).join(' · ') || 'Karyawan'}</p>
              <p>{dateLabel(detail.start_date)} – {dateLabel(detail.end_date)} · Data sampai {dateLabel(detail.as_of)}</p>
            </div>
            <div className={styles.highlight}>
              <span>Capital Index</span>
              <strong className={styles.heldScore}>{points(detail.capital_index)} <small>/ 100</small></strong>
              <span className={`${styles.status} ${detail.capital_index === null ? styles.missing : styles.complete}`}>
                {detail.capital_index === null ? 'Perlu dilengkapi' : 'Skor lengkap'}
              </span>
            </div>
          </section>
          <section className={`erp-card ${styles.panel}`}>
            <h2>Cara skor digabungkan</h2>
            <p className={styles.formula}>Kinerja × {detail.policy.performance_weight}% + Kompetensi × {detail.policy.competency_weight}% = Capital Index</p>
            {detail.capital_index === null ? <p className={styles.muted}>Lengkapi skor {[
              detail.performance === null ? 'kinerja' : '',
              detail.competency === null ? 'kompetensi' : '',
            ].filter(Boolean).join(' dan ')} untuk mendapatkan Capital Index.</p> :
              <p className={styles.muted}>({points(detail.performance)} × {detail.policy.performance_weight}%) + ({points(detail.competency)} × {detail.policy.competency_weight}%) = <strong>{points(detail.capital_index)} poin</strong>. Perhitungan memakai angka sumber sebelum pembulatan tampilan.</p>}
          </section>
          <div className={styles.breakdown}>
            <section className={`erp-card ${styles.panel}`}>
              <h2>Hasil kerja</h2>
              <strong className={styles.heldScore}>{points(detail.performance)} <small>/ 100</small></strong>
              {detail.appraisal ? <p>
                Penilaian final {dateLabel(detail.appraisal.assessment_date)}
                {detail.appraisal.grade && ` · Predikat ${detail.appraisal.grade}`}.
                {detail.performance === null && ` Nilai sumber ${points(detail.appraisal.raw_score)} belum memenuhi rentang 0–100.`}
              </p> : <p className={styles.muted}>Belum ada penilaian kerja final pada semester ini.</p>}
              {appraisalAccess && <div><Link className={styles.link} href={appraisalPath}>Buka Penilaian Kinerja</Link></div>}
            </section>
            <section className={`erp-card ${styles.panel}`}>
              <h2>Penguasaan keterampilan</h2>
              <strong className={styles.heldScore}>{points(detail.competency)} <small>/ 100</small></strong>
              <p>{detail.skills.length ? `${detail.skill_scored} dari ${detail.skills.length} skill memiliki target dan hasil asesmen yang bisa dihitung.` : 'Belum ada skill aktif yang ditetapkan untuk karyawan ini.'}</p>
              {skillAccess && <div><Link className={styles.link} href={skillPath}>Buka Asesmen Skill</Link></div>}
            </section>
          </div>
          <section className={`erp-card ${styles.panel}`}>
            <h2>Rincian setiap keterampilan</h2>
            <p className={styles.muted}>Poin per skill = level hasil asesmen ÷ level target × 100, dengan batas 100. Setiap skill berbobot sama. Hasil memakai asesmen terbaru sampai tanggal laporan, termasuk asesmen dari semester sebelumnya. Target mengikuti pengaturan skill saat ini sehingga perubahan target dapat mengubah skor semester lama.</p>
            <div className={styles.table}>
              <table className="erp-table">
                <thead><tr><th>Keterampilan</th><th>Level target</th><th>Level hasil</th><th>Tanggal asesmen</th><th>Poin pencapaian</th></tr></thead>
                <tbody>
                  {!detail.skills.length && <tr><td colSpan={5}>Belum ada keterampilan untuk ditampilkan.</td></tr>}
                  {detail.skills.map(skill => <tr key={skill.assignment_id}>
                    <td><strong>{skill.name}</strong><small className={styles.muted}>{skill.code}</small></td>
                    <td>{points(skill.target_level)}</td>
                    <td>{points(skill.assessed_level)}</td>
                    <td>{skill.assessment_date ? dateLabel(skill.assessment_date) : 'Belum dinilai'}</td>
                    <td>{skill.points === null ? !skill.target_level || skill.target_level < 0 ? 'Perlu target valid' : 'Perlu hasil asesmen valid' : points(skill.points)}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          </section>
        </>}
      </div>
    </div>
  </div>;
}
