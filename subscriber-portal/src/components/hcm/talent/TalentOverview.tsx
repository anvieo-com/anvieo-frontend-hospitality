'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChartNoAxesCombined, ClipboardCheck, GitBranch, LayoutGrid, Users, UsersRound } from 'lucide-react';
import { usePermission } from '@/components/PermissionProvider';
import { api } from '@/lib/api';
import { capitalPath, currentSemester, points, semesterLabel, type IndexReport } from './capital-index';
import styles from './talent.module.css';

const sections = [
  {
    title: 'Tinjau talenta',
    items: [
      { path: 'pool', title: 'Talent Pool', description: 'Kelompokkan karyawan yang disiapkan untuk tanggung jawab berikutnya.', count: 'anggota aktif', status: 'active', icon: UsersRound },
      { path: 'nine-box', title: 'Matriks 9-Box', description: 'Bahas hasil kerja saat ini dan potensi untuk tanggung jawab yang lebih besar.', count: 'ulasan final', status: 'final', icon: LayoutGrid },
    ],
  },
  {
    title: 'Siapkan tindak lanjut',
    items: [
      { path: 'succession', title: 'Perencanaan Suksesi', description: 'Tentukan calon penerus dan pengganti darurat untuk jabatan penting.', count: 'kandidat aktif', status: 'active', icon: Users },
      { path: 'career-path', title: 'Jalur Karier', description: 'Lihat jabatan yang bisa dituju dan syarat untuk mencapainya.', count: 'jalur aktif', status: 'active', icon: GitBranch },
      { path: 'development-plan', title: 'Rencana Pengembangan Individu', description: 'Sepakati pelatihan, pendampingan, dan target untuk tiap karyawan.', count: 'rencana aktif', status: 'active', icon: ClipboardCheck },
    ],
  },
];

export default function TalentOverview() {
  const { hasPermission, loading } = usePermission();
  const [period] = useState(currentSemester);
  const canReadIndex = hasPermission(capitalPath, 'read');
  const [report, setReport] = useState<IndexReport | null>(null);
  const [indexStatus, setIndexStatus] = useState('Memuat ringkasan…');
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  const visible = useMemo(() => sections.map(section => ({
    ...section,
    items: section.items.filter(item => hasPermission(`/hcm/talent/${item.path}`, 'read')),
  })).filter(section => section.items.length), [hasPermission]);

  useEffect(() => {
    if (loading) return;
    const controller = new AbortController();
    if (canReadIndex) {
      api.get<IndexReport>(`${capitalPath}?period=${period}&limit=1`, { signal: controller.signal })
        .then(data => { if (!controller.signal.aborted) setReport(data); })
        .catch(() => { if (!controller.signal.aborted) setIndexStatus('Ringkasan skor belum dapat dimuat.'); });
    }
    for (const { items } of visible) {
      for (const item of items) {
        const query = new URLSearchParams({ limit: '1', status: item.status });
        if (item.path === 'nine-box') query.set('period', period);
        api.get<{ total: number }>(`/hcm/talent/${item.path}?${query}`, { signal: controller.signal })
          .then(data => {
            if (!controller.signal.aborted) setCounts(previous => ({ ...previous, [item.path]: data.total }));
          })
          .catch(() => {
            if (!controller.signal.aborted) setCounts(previous => ({ ...previous, [item.path]: null }));
          });
      }
    }
    return () => controller.abort();
  }, [canReadIndex, loading, period, visible]);

  return <div className="erp-page">
    <header className={`erp-topbar ${styles.topbar}`}>
      <div><h1 className="erp-topbar-title">Ringkasan Talenta</h1><div className="erp-topbar-sub">Human Capital / Talent Management</div></div>
    </header>
    <div className={`erp-scroll ${styles.scroll}`}>
      <div className={styles.content}>
        {canReadIndex && <section className={styles.hero} aria-labelledby="capital-overview">
          <div>
            <h2 id="capital-overview">Mulai dari Capital Index</h2>
            <p>Lihat ringkasan hasil kerja dan penguasaan keterampilan. Buka rincian karyawan untuk melihat asal skor dan penilaian yang masih perlu dilengkapi.</p>
            <Link href={capitalPath} className="erp-btn erp-btn-primary"><ChartNoAxesCombined size={16} /> Buka Capital Index <ArrowRight size={15} /></Link>
          </div>
          <div className={styles.highlight}>
            <span className={styles.muted}>Rata-rata · {semesterLabel(period)}</span>
            {report ? <>
              <strong className={styles.heldScore}>{points(report.summary.average)} <small>/ 100</small></strong>
              <span>{report.summary.complete} dari {report.summary.people} karyawan punya skor lengkap</span>
            </> : <p>{indexStatus}</p>}
          </div>
        </section>}
        {visible.map(section => <section className={styles.group} key={section.title}>
          <h2>{section.title}</h2>
          <div className={styles.cards}>
            {section.items.map(({ icon: Icon, ...item }) => <Link key={item.path} href={`/hcm/talent/${item.path}`} className={`erp-card ${styles.card}`}>
              <div className={styles.cardTitle}><strong>{item.title}</strong><Icon size={18} aria-hidden="true" /></div>
              <p className={styles.muted}>{item.description}</p>
              <div className={styles.cardFooter}>
                <span>{counts[item.path] === undefined ? 'Memuat jumlah…' : counts[item.path] === null ? 'Jumlah belum tersedia' : `${counts[item.path]} ${item.count}`}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </div>
            </Link>)}
          </div>
        </section>)}
        {!loading && !canReadIndex && !visible.length && <p className={styles.muted}>Belum ada menu Talent Management yang dapat dibuka dengan akses Anda.</p>}
      </div>
    </div>
  </div>;
}
