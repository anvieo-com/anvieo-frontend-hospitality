'use client';
import PlacementFilter from '@/components/PlacementFilter';
import { addPlacementParams, NO_PLACEMENT } from '@/lib/placement';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, Timer, Download, RefreshCw } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function ReportLemburPage() {
  const { canPrint } = usePerm('/hrm/reports/lembur');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const [fromDate, setFromDate] = useState(thirtyDaysAgo.toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(today.toISOString().split('T')[0]);

  const [place, setPlace] = useState(NO_PLACEMENT);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (fromDate) params.set('from_date', fromDate);
      if (toDate) params.set('to_date', toDate);
      addPlacementParams(params, place);
      const qs = params.toString();
      const data = await apiRequest(`/hrm/reports/lembur${qs ? '?' + qs : ''}`);
      setData(data || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, place]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = data.filter((item: any) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (item.employee_name || '').toLowerCase().includes(q) ||
      (item.reason || '').toLowerCase().includes(q)
    );
  });

  const handleExport = () => {
    if (!filtered.length) return;
    const headers = ['No', 'Nama Karyawan', 'Tanggal', 'Jam Mulai', 'Jam Selesai', 'Alasan', 'Status'];
    const rows = filtered.map((e: any, i: number) => [
      i + 1, e.employee_name || '', e.date || '', e.start_time || '',
      e.end_time || '', e.reason || '', e.status || ''
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'laporan_lembur.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const statusColor = (s: string) => {
    if (!s) return undefined;
    const sl = s.toLowerCase();
    if (sl === 'approved' || sl === 'disetujui') return '#16a34a';
    if (sl === 'rejected' || sl === 'ditolak') return '#ef4444';
    return '#f59e0b';
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Laporan Lembur</div>
          <div className="erp-topbar-sub">Daftar lembur karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari..."
              style={{ paddingLeft: 32, width: 200 }} />
          </div>
          <button className="erp-btn" onClick={fetchData} title="Refresh"><RefreshCw size={14} /></button>
          {canPrint && (
            <button className="erp-btn erp-btn-primary" onClick={handleExport} disabled={!filtered.length}>
              <Download size={14} /> Export CSV
            </button>
          )}
        </div>
      </div>

      <div style={{ flexShrink: 0, padding: '0 24px', paddingTop: 12, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ fontSize: 12, color: '#64748b' }}>Dari:</label>
        <input className="erp-input" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} style={{ width: 150 }} />
        <label style={{ fontSize: 12, color: '#64748b' }}>Sampai:</label>
        <input className="erp-input" type="date" value={toDate} onChange={e => setToDate(e.target.value)} style={{ width: 150 }} />
        <PlacementFilter value={place} onChange={setPlace} />
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} data lembur</span>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '12px 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none' }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : error ? (
            <div className="erp-empty"><Timer size={32} style={{ marginBottom: 8, color: '#ef4444' }} /><p style={{ fontWeight: 600, margin: '0 0 4px', color: '#ef4444' }}>Gagal Memuat</p><p style={{ fontSize: 12, margin: 0 }}>{error}</p></div>
          ) : filtered.length === 0 ? (
            <div className="erp-empty"><Timer size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Tidak ditemukan data lembur pada periode ini.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th style={{ minWidth: 180 }}>Nama Karyawan</th>
                  <th>Tanggal</th>
                  <th>Jam Mulai</th>
                  <th>Jam Selesai</th>
                  <th>Alasan</th>
                  <th style={{ width: 100 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e: any, idx: number) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{e.employee_name || '—'}</td>
                    <td>{e.date || '—'}</td>
                    <td>{e.start_time || '—'}</td>
                    <td>{e.end_time || '—'}</td>
                    <td>{e.reason || '—'}</td>
                    <td style={{ fontWeight: 600, color: statusColor(e.status) }}>{e.status || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
