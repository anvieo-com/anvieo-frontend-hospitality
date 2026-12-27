'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, LayoutGrid, Plus, RefreshCw, Search } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Area, TalentRow, areas, labels } from './config';
import TalentEditor from './TalentEditor';
import { TalentBack } from './TalentNavigation';
import styles from './talent.module.css';

type ListResult = { data: TalentRow[]; total: number; total_pages: number; cells?: Record<string, number> };
const axis = ['Rendah', 'Sedang', 'Tinggi'];
const currentPeriod = () => {
  const now = new Date();
  return `${now.getFullYear()}-H${now.getMonth() < 6 ? 1 : 2}`;
};
const badge = (status: string) => ['active', 'final', 'completed'].includes(status) ? 'erp-badge-success' :
  ['archived', 'cancelled'].includes(status) ? 'erp-badge-default' : 'erp-badge-warning';

function displayValue(row: TalentRow, key: string) {
  const value = row[key];
  if (value === null || value === undefined || value === '') return '—';
  if (key === 'progress') return <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
    <progress max={100} value={Number(value)} aria-label="Kemajuan rencana" style={{ width: 86, accentColor: 'var(--brand)' }} />
    <span>{String(value)}%</span>
  </div>;
  if (key === 'review_date' || key === 'target_date') {
    return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(String(value)));
  }
  return labels[String(value)] || String(value);
}

export default function TalentWorkspace({ area }: { area: Area }) {
  const config = areas[area];
  const endpoint = `/hcm/talent/${area}`;
  const permission = usePerm(endpoint);
  const [result, setResult] = useState<ListResult>({ data: [], total: 0, total_pages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [period, setPeriod] = useState(currentPeriod);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<{ row: TalentRow | null } | null>(null);
  const [decision, setDecision] = useState<TalentRow | null>(null);
  const [finalizing, setFinalizing] = useState(false);
  const [canManageCareer, setCanManageCareer] = useState(area !== 'career-path');

  const fetchAccess = useCallback(async () => {
    if (area !== 'career-path') return;
    try {
      const options = await api.get<{ can_manage_career: boolean }>(`${endpoint}/options`);
      setCanManageCareer(options.can_manage_career);
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal memuat izin jalur karier.'));
    }
  }, [area, endpoint]);
  useEffect(() => { void fetchAccess(); }, [fetchAccess]);

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    const query = new URLSearchParams({ page: String(page), limit: area === 'nine-box' ? '100' : '24' });
    if (search.trim()) query.set('search', search.trim());
    if (status) query.set('status', status);
    if (area === 'nine-box') query.set('period', period);
    try {
      const data = await api.get<ListResult>(`${endpoint}?${query}`, { signal });
      if (!signal?.aborted) setResult(data);
    } catch (e) {
      if (!signal?.aborted) setError(apiErrorMessage(e, 'Gagal memuat data Talent Management.'));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [area, endpoint, page, period, search, status]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => void fetchData(controller.signal), 140);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [fetchData]);

  const finalize = async () => {
    if (!decision) return;
    setFinalizing(true);
    setError('');
    try {
      await api.post(`${endpoint}/${decision.id}/finalize`, { revision: decision.revision });
      setDecision(null);
      setNotice('Review dikunci sebagai hasil final.');
      await fetchData();
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal memfinalisasi review.'));
    } finally {
      setFinalizing(false);
    }
  };
  const board = area === 'nine-box';
  const editable = canManageCareer && (decision ? false : editor?.row ? permission.canUpdate : permission.canCreate);
  const years = Array.from({ length: 8 }, (_, index) => new Date().getFullYear() + 1 - index);
  const renderReview = (row: TalentRow) => <div key={row.id} className="erp-card" style={{ padding: 8, display: 'grid', gap: 7 }}>
    <button type="button" className="erp-btn" style={{ justifyContent: 'flex-start' }} onClick={() => setEditor({ row })}>{row.employee_name || 'Karyawan'}</button>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <span className={`erp-badge ${badge(row.status)}`}>{labels[row.status]}</span>
      {permission.canApprove && row.status === 'draft' && <button className="erp-btn" onClick={() => setDecision(row)}>Finalisasi</button>}
    </div>
  </div>;

  return <div className="erp-page">
    <div className={`erp-topbar ${styles.topbar}`}>
      <div>
        <h1 className="erp-topbar-title">{config.title}</h1>
        <div className="erp-topbar-sub">{config.description}</div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <TalentBack />
        <button className="erp-btn erp-btn-icon" aria-label="Muat ulang" disabled={loading} onClick={() => void fetchData()}><RefreshCw size={16} /></button>
        {permission.canCreate && canManageCareer && <button className="erp-btn erp-btn-primary" onClick={() => setEditor({ row: null })}><Plus size={16} />Tambah {config.singular}</button>}
      </div>
    </div>
    <div className="erp-scroll" style={{ padding: '16px 24px', position: 'relative' }}>
      <LoadingOverlay loading={loading}/>
      {error && !decision && <p role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <div className="erp-form-row" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12, marginBottom: 14 }}>
        <label className="erp-field"><span className="erp-label">Cari</span>
          <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}><Search size={15}/>
            <input className="erp-input" value={search} placeholder={area === 'career-path' ? 'Cari jabatan' : 'Cari karyawan atau data'}
              onChange={e => { setSearch(e.target.value); setPage(1); }} /></div></label>
        {board && <label className="erp-field"><span className="erp-label">Semester</span>
          <select className="erp-select" aria-label="Semester" value={period} onChange={e => { setPeriod(e.target.value); setPage(1); }}>
            {years.flatMap(year => [2, 1].map(half => <option key={`${year}-H${half}`} value={`${year}-H${half}`}>{year} · Semester {half}</option>))}
          </select></label>}
        <label className="erp-field"><span className="erp-label">Status</span>
          <select className="erp-select" aria-label="Status" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Semua status</option>
            {config.statuses.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select></label>
        <span style={{ padding: '8px 0' }}>{result.total} {config.singular}</span>
      </div>
      {board ? <section aria-label="Matriks kinerja dan potensi" className="erp-card" style={{ padding: 12, overflowX: 'auto' }}>
        <p style={{ margin: '4px 8px 12px', color: 'var(--text-muted)' }}>Kolom menunjukkan hasil kerja saat ini. Baris menunjukkan potensi untuk mengambil tanggung jawab lebih besar. Pilih tingkat rendah, sedang, atau tinggi berdasarkan ulasan tim.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(108px, .65fr) repeat(3, minmax(130px, 1fr))', gap: 8 }}>
          <strong style={{ padding: 8 }}><LayoutGrid size={16} /> Potensi / Kinerja</strong>
          {axis.map(value => <strong key={value} style={{ padding: 8 }}>Kinerja {value.toLowerCase()}</strong>)}
          {[3, 2, 1].map(potential => <div key={potential} style={{ display: 'contents' }}>
            <strong style={{ padding: 8 }}>Potensi {axis[potential - 1].toLowerCase()}</strong>
            {[1, 2, 3].map(performance => {
              const records = result.data.filter(item => item.performance === performance && item.potential === potential);
              return <div key={performance} className="erp-card" style={{ padding: 10, minHeight: 100, background: 'var(--bg)' }}>
                <div style={{ marginBottom: 8 }}><span className="erp-badge erp-badge-default">{result.cells?.[`${performance}-${potential}`] || 0} review</span></div>
                <div style={{ display: 'grid', gap: 7 }}>{records.map(renderReview)}</div>
              </div>;
            })}
          </div>)}
        </div>
        {!loading && !result.total && <p style={{ padding: '12px 8px 0' }}>{config.empty}</p>}
      </section> : <div className="erp-card" style={{ overflowX: 'auto' }}>
        <table className="erp-table">
          <thead><tr>{config.columns.map(column => <th key={column.key}>{column.label}</th>)}<th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {!loading && !result.data.length && <tr><td colSpan={config.columns.length + 2}>{config.empty}</td></tr>}
            {result.data.map(row => <tr key={row.id}>
              {config.columns.map(column => <td key={column.key}>
                {displayValue(row, column.key)}
                {column.key === 'priority' && row.emergency_backup && <div><span className="erp-badge erp-badge-warning">Pengganti darurat</span></div>}
              </td>)}
              <td><span className={`erp-badge ${badge(row.status)}`}>{labels[row.status] || row.status}</span></td>
              <td><button className="erp-btn" onClick={() => setEditor({ row })}>{permission.canUpdate && canManageCareer && !['completed', 'cancelled'].includes(row.status) ? 'Buka' : 'Detail'}</button></td>
            </tr>)}
          </tbody>
        </table>
      </div>}
      {result.total_pages > 1 && <div className="erp-form-row" style={{ alignItems: 'center', marginTop: 12 }}>
        <button className="erp-btn" aria-label="Halaman sebelumnya" disabled={loading || page <= 1} onClick={() => setPage(p => p - 1)}><ArrowLeft size={14}/></button>
        <span>Halaman {page} / {result.total_pages}</span>
        <button className="erp-btn" aria-label="Halaman berikutnya" disabled={loading || page >= result.total_pages} onClick={() => setPage(p => p + 1)}><ArrowRight size={14}/></button>
      </div>}
    </div>
    {editor && <TalentEditor area={area} endpoint={endpoint} row={editor.row} editable={editable} period={period}
      onClose={() => setEditor(null)} onSaved={() => { setEditor(null); setNotice('Data tersimpan.'); void fetchData(); }} />}
    {decision && <div className="erp-drawer-overlay">
      <section className="erp-drawer erp-drawer-40" role="dialog" aria-modal="true" aria-label="Finalisasi 9-box">
        <div className="erp-drawer-header"><strong>Finalisasi review</strong></div>
        <div className="erp-drawer-body">
          <p>Kunci hasil untuk <strong>{decision.employee_name}</strong> pada semester {decision.period}?</p>
          {error && <p role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
        </div>
        <div className="erp-drawer-footer">
          <button className="erp-btn" disabled={finalizing} onClick={() => setDecision(null)}>Batal</button>
          <button className="erp-btn erp-btn-primary" disabled={finalizing} onClick={() => void finalize()}>Finalisasi</button>
        </div>
      </section>
    </div>}
  </div>;
}
