'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { capitalPath, currentSemester, dateLabel, points, semesterLabel, type IndexReport, type Policy } from './capital-index';
import { TalentBack } from './TalentNavigation';
import styles from './talent.module.css';

type Branch = { id: string; name: string };

function WeightsForm({ period, policy, onSaved, onClose }: {
  period: string; policy: Policy; onSaved: () => void; onClose: () => void;
}) {
  const [weight, setWeight] = useState(String(policy.performance_weight));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.put(`${capitalPath}/policy/${period}`, { performance_weight: Number(weight), revision: policy.revision });
      onSaved();
    } catch (e) {
      setError(apiErrorMessage(e, 'Bobot belum dapat disimpan.'));
    } finally {
      setSaving(false);
    }
  }

  return <form className={`erp-card ${styles.panel}`} onSubmit={save}>
    <h2>Bobot {semesterLabel(period)}</h2>
    <p className={styles.muted}>Perubahan menghitung ulang indeks seluruh karyawan pada semester ini, termasuk saat Anda sedang menyaring satu cabang.</p>
    <div className={styles.breakdown}>
      <label className="erp-field"><span className="erp-label">Bobot kinerja (%)</span>
        <input className="erp-input" type="number" min={1} max={99} step={1} required value={weight} disabled={saving} onChange={e => setWeight(e.target.value)} />
      </label>
      <div className="erp-field"><span className="erp-label">Bobot kompetensi (%)</span>
        <strong>{Number(weight) >= 1 && Number(weight) <= 99 ? 100 - Number(weight) : '—'}</strong>
      </div>
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <div className={styles.toolbar}>
      <button type="button" className="erp-btn" disabled={saving} onClick={onClose}>Batal</button>
      <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan bobot'}</button>
    </div>
  </form>;
}

export default function CapitalIndexView({ initialPeriod }: { initialPeriod: string }) {
  const { canUpdate } = usePerm(capitalPath);
  const [period, setPeriod] = useState(initialPeriod);
  const [branch, setBranch] = useState('');
  const [search, setSearch] = useState('');
  const [coverage, setCoverage] = useState('all');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchError, setBranchError] = useState('');
  const [report, setReport] = useState<IndexReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get<Branch[]>(`${capitalPath}/branches`, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) { setBranches(data); setBranchError(''); } })
      .catch(e => { if (!controller.signal.aborted) setBranchError(apiErrorMessage(e, 'Daftar cabang belum dapat dimuat.')); });
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ period, coverage, page: String(page) });
    if (branch) query.set('branch_id', branch);
    if (search.trim()) query.set('search', search.trim());
    setLoading(true);
    setError('');
    setReport(null);
    const timer = setTimeout(async () => {
      try {
        const result = await api.get<IndexReport>(`${capitalPath}?${query}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (page > result.total_pages) setPage(result.total_pages);
        else setReport(result);
      } catch (e) {
        if (!controller.signal.aborted) setError(apiErrorMessage(e, 'Capital Index belum dapat dimuat.'));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 150);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [period, branch, search, coverage, page, reload]);

  const current = currentSemester();
  const year = Number(current.slice(0, 4));
  const semesters = Array.from({ length: 8 }, (_, i) => year - i)
    .flatMap(y => [`${y}-H2`, `${y}-H1`]).filter(value => value <= current || value === period);
  if (!semesters.includes(period)) semesters.unshift(period);
  const summary = report?.summary;

  return <div className="erp-page">
    <header className={`erp-topbar ${styles.topbar}`}>
      <div><h1 className="erp-topbar-title">Capital Index</h1><div className="erp-topbar-sub">Ringkasan kinerja dan kompetensi per karyawan</div></div>
      <TalentBack />
    </header>
    <div className={`erp-scroll ${styles.scroll}`}>
      <div className={styles.content}>
        <section className={`erp-card ${styles.panel}`} aria-label="Filter Capital Index">
          <div className={styles.toolbar}>
            <p className={styles.muted}>Pilih semester, lalu klik nama karyawan untuk melihat rincian skornya.</p>
            <button className="erp-btn erp-btn-icon" aria-label="Muat ulang Capital Index" disabled={loading} onClick={() => setReload(n => n + 1)}><RefreshCw size={15} /></button>
          </div>
          <div className={styles.filters}>
            <label className="erp-field"><span className="erp-label">Nama atau NIP</span>
              <input className="erp-input" placeholder="Cari karyawan" maxLength={100} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </label>
            <label className="erp-field"><span className="erp-label">Semester</span>
              <select className="erp-select" value={period} onChange={e => { setPeriod(e.target.value); setEditing(false); setNotice(''); setPage(1); }}>
                {semesters.map(value => <option key={value} value={value}>{semesterLabel(value)}</option>)}
              </select>
            </label>
            <label className="erp-field"><span className="erp-label">Cabang</span>
              <select className="erp-select" value={branch} onChange={e => { setBranch(e.target.value); setPage(1); }}>
                <option value="">Semua cabang dalam akses</option>
                {branches.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label className="erp-field"><span className="erp-label">Kelengkapan skor</span>
              <select className="erp-select" value={coverage} onChange={e => { setCoverage(e.target.value); setPage(1); }}>
                <option value="all">Semua karyawan</option>
                <option value="complete">Skor lengkap</option>
                <option value="incomplete">Perlu dilengkapi</option>
              </select>
            </label>
          </div>
          {branchError && <p className={styles.error} role="alert">{branchError}</p>}
        </section>
        <div style={{ position: 'relative', minHeight: loading ? 90 : undefined }}>
          <LoadingOverlay loading={loading} />
          {error && <p className={styles.error} role="alert">{error}</p>}
          {notice && <p role="status">{notice}</p>}
          {report && summary && <div className={styles.group}>
            <div className={styles.stats} aria-label="Ringkasan skor" aria-live="polite">
              <div className={`erp-card ${styles.panel}`}><span>Rata-rata Capital Index</span><strong className={styles.heldScore}>{points(summary.average)} <small>/ 100</small></strong><small className={styles.muted}>Dari karyawan dengan skor lengkap</small></div>
              <div className={`erp-card ${styles.panel}`}><span>Karyawan dengan skor lengkap</span><strong className={styles.heldScore}>{summary.complete} <small>/ {summary.people} karyawan</small></strong><small className={styles.muted}>{summary.people - summary.complete} perlu dilengkapi</small></div>
              <div className={`erp-card ${styles.panel}`}><span>Karyawan dengan skor kinerja</span><strong className={styles.heldScore}>{summary.with_performance}</strong><small className={styles.muted}>Memiliki penilaian kerja final pada semester ini</small></div>
              <div className={`erp-card ${styles.panel}`}><span>Karyawan dengan skor kompetensi</span><strong className={styles.heldScore}>{summary.with_competency}</strong><small className={styles.muted}>Seluruh target skill aktif telah dinilai</small></div>
            </div>
            <section className={`erp-card ${styles.panel}`}>
              <div className={styles.toolbar}>
                <strong>Kinerja {report.policy.performance_weight}% · Kompetensi {report.policy.competency_weight}%</strong>
                {canUpdate && report.policy.can_configure && !editing && <button className="erp-btn" onClick={() => setEditing(true)}><SlidersHorizontal size={15} /> Atur bobot</button>}
              </div>
              {report.as_of >= report.start_date && <p className={styles.muted}>Data sampai {dateLabel(report.as_of)}. Ringkasan mencakup semua status kelengkapan untuk nama dan cabang yang dipilih.</p>}
              <details>
                <summary className={styles.help}>Cara membaca skor</summary>
                <div className={styles.muted}>
                  <p>Skor kinerja berasal dari penilaian kerja final terbaru pada semester yang dipilih. Skor kompetensi adalah rata-rata pencapaian target tiap skill aktif, dengan batas 100 poin per skill.</p>
                  <p>Contoh dengan bobot semester ini, kinerja 85 dan kompetensi 75 menghasilkan {points((85 * report.policy.performance_weight + 75 * report.policy.competency_weight) / 100)} poin.</p>
                  <p>Indeks muncul setelah kedua skor tersedia. Gunakan hasilnya sebagai bahan diskusi pengembangan dan telaah bersama penilaian potensi di Matriks 9-Box.</p>
                </div>
              </details>
            </section>
            {editing && canUpdate && report.policy.can_configure && <WeightsForm key={period} period={period} policy={report.policy} onClose={() => setEditing(false)}
              onSaved={() => { setEditing(false); setNotice('Bobot tersimpan. Capital Index dihitung ulang.'); setReload(n => n + 1); }} />}
            <section className={`erp-card ${styles.table}`} aria-label="Daftar Capital Index">
              <table className="erp-table">
                <thead><tr><th>Karyawan</th><th>Cabang</th><th>Kinerja</th><th>Kompetensi</th><th>Capital Index</th></tr></thead>
                <tbody>
                  {!report.data.length && <tr><td colSpan={5}>{report.as_of < report.start_date ? 'Semester ini belum dimulai.' : 'Tidak ada karyawan yang sesuai dengan filter ini.'}</td></tr>}
                  {report.data.map(row => <tr key={row.id}>
                    <td>
                      <Link className={`${styles.link} ${styles.employeeLink}`} aria-label={`Detail ${row.name}`} href={`${capitalPath}/${row.id}?period=${period}`}>
                        {row.name}<ArrowRight size={13} aria-hidden="true" />
                      </Link>
                      {row.emp_number && <small className={styles.muted}>{row.emp_number}</small>}
                    </td>
                    <td>{row.branch_name || '—'}</td>
                    <td className={styles.number}>{points(row.performance)}{row.performance === null && <small className={styles.muted}>Perlu skor final</small>}</td>
                    <td className={styles.number}>{points(row.competency)}
                      <small className={styles.muted}>{row.skill_total ? `${row.skill_scored}/${row.skill_total} skill bisa dihitung` : 'Belum ada target skill'}</small>
                    </td>
                    <td>{row.capital_index === null ? <span className={`${styles.status} ${styles.missing}`}>Perlu dilengkapi</span> : <strong className={styles.number}>{points(row.capital_index)}</strong>}</td>
                  </tr>)}
                </tbody>
              </table>
            </section>
            {report.total_pages > 1 && <nav className={styles.pagination} aria-label="Halaman hasil">
              <button className="erp-btn erp-btn-icon" aria-label="Halaman sebelumnya" disabled={page <= 1} onClick={() => setPage(n => n - 1)}><ArrowLeft size={15} /></button>
              <span>Halaman {page} dari {report.total_pages} · {report.total} karyawan</span>
              <button className="erp-btn erp-btn-icon" aria-label="Halaman berikutnya" disabled={page >= report.total_pages} onClick={() => setPage(n => n + 1)}><ArrowRight size={15} /></button>
            </nav>}
          </div>}
        </div>
      </div>
    </div>
  </div>;
}
