'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';

type Event = {
  id: string; timestamp: string; user: string | null; action: string; detail: string;
  changes: Record<string, { old: unknown; new: unknown }> | null;
  state: Record<string, unknown> | null;
};
const label: Record<string, string> = {
  basic_salary: 'Gaji pokok', approval_status: 'Persetujuan', effective_date: 'Tanggal efektif',
  bank_code: 'Bank', bank_account_no: 'Nomor rekening', bank_account_name: 'Nama rekening',
  ptkp_status: 'PTKP', tax_method: 'Metode pajak', status: 'Status', batch_id: 'Batch', baru_berhasil: 'Transfer berhasil',
};
const display = (value: unknown) => value === null || value === undefined ? '—' : String(value);
export default function PayrollAudit({ slug, title }: { slug: string; title: string }) {
  const path = `/payroll/audit/${slug}`;
  const { canPrint } = usePerm(path);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try { setEvents(await apiRequest<Event[]>(path)); }
    catch (e) { setError(apiErrorMessage(e, 'Gagal memuat riwayat payroll.')); }
    finally { setLoading(false); }
  }, [path]);
  useEffect(() => { void load(); }, [load]);
  const filtered = events.filter(event => {
    const day = event.timestamp.slice(0, 10);
    return (!start || day >= start) && (!end || day <= end) &&
      [event.user, event.action, event.detail].some(value => (value || '').toLowerCase().includes(search.toLowerCase()));
  });
  return <div className="erp-page">
    <LoadingOverlay loading={loading} />
    <div className="erp-topbar">
      <div className="erp-topbar-title">{title}</div>
      {canPrint && <button className="erp-btn" onClick={() => window.print()}>Cetak</button>}
    </div>
    <div className="erp-scroll">
      <div className="erp-form-row">
        <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} aria-label="Cari log" placeholder="Cari pengguna atau aksi" />
        <input className="erp-input" type="date" aria-label="Tanggal awal" value={start} onChange={e => setStart(e.target.value)} />
        <input className="erp-input" type="date" aria-label="Tanggal akhir" value={end} onChange={e => setEnd(e.target.value)} />
        <button className="erp-btn" onClick={() => void load()}>Muat ulang</button>
      </div>
      {error && <p role="alert" style={{color: 'var(--danger)'}}>{error}</p>}
      <div className="erp-card"><table className="erp-table">
        <thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Data</th><th>Rincian</th></tr></thead>
        <tbody>
          {!loading && !filtered.length && <tr><td colSpan={5}>Belum ada peristiwa tercatat untuk filter ini.</td></tr>}
          {filtered.map(event => <tr key={event.id}>
            <td>{new Date(event.timestamp).toLocaleString('id-ID')}</td>
            <td>{event.user || '—'}</td><td>{event.action}</td><td>{event.detail}</td>
            <td>
              {event.changes ? Object.entries(event.changes).map(([field, value]) => <div key={field}>{label[field] || field} · {display(value.old)} → {display(value.new)}</div>)
                : Object.entries(event.state || {}).filter(([field]) => field in label).map(([field,value]) => <div key={field}>{label[field]} · {display(value)}</div>)}
            </td>
          </tr>)}
        </tbody>
      </table></div>
    </div>
  </div>;
}
