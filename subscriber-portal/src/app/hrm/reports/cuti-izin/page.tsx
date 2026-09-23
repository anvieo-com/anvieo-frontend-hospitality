'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, Umbrella, Download, RefreshCw } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function ReportCutiIzinPage() {
  const { canPrint } = usePerm('/hrm/reports/cuti-izin');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState('');

  const today = new Date();
  const ninetyDaysAgo = new Date(today);
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const [fromDate, setFromDate] = useState(ninetyDaysAgo.toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(today.toISOString().split('T')[0]);

  const [orgHierarchy, setOrgHierarchy] = useState<any>(null);
  const [filterOrg, setFilterOrg] = useState('');
  const [filterWilayah, setFilterWilayah] = useState('');
  const [filterCabang, setFilterCabang] = useState('');

  const fetchOrgHierarchy = useCallback(async () => {
    try {
      const data = await apiRequest('/hrm/karyawan/org-hierarchy');
      setOrgHierarchy(data);
    } catch {}
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (fromDate) params.set('from_date', fromDate);
      if (toDate) params.set('to_date', toDate);
      if (filterOrg) params.set('id_organisasi', filterOrg);
      if (filterWilayah) params.set('id_wilayah', filterWilayah);
      if (filterCabang) params.set('id_cabang', filterCabang);
      const qs = params.toString();
      const data = await apiRequest(`/hrm/reports/cuti-izin${qs ? '?' + qs : ''}`);
      setData(data || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, filterOrg, filterWilayah, filterCabang]);

  useEffect(() => { fetchOrgHierarchy(); }, [fetchOrgHierarchy]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = data.filter((item: any) => {
    if (typeFilter && item.type !== typeFilter) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (item.employee_name || '').toLowerCase().includes(q) ||
      (item.leave_type || '').toLowerCase().includes(q) ||
      (item.permission_type || '').toLowerCase().includes(q) ||
      (item.reason || '').toLowerCase().includes(q)
    );
  });

  const handleExport = () => {
    if (!filtered.length) return;
    const headers = ['No', 'Tipe', 'Nama Karyawan', 'Jenis', 'Tanggal', 'Total Hari', 'Alasan', 'Status'];
    const rows = filtered.map((e: any, i: number) => [
      i + 1, e.type === 'cuti' ? 'Cuti' : 'Izin', e.employee_name || '',
      e.type === 'cuti' ? (e.leave_type || '') : (e.permission_type || ''),
      e.type === 'cuti' ? `${e.start_date || ''} s/d ${e.end_date || ''}` : (e.date || ''),
      e.type === 'cuti' ? (e.total_days || '') : '-',
      e.reason || '', e.status || ''
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'laporan_cuti_izin.csv'; a.click();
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
          <div className="erp-topbar-title">Laporan Cuti & Izin</div>
          <div className="erp-topbar-sub">Rekap cuti dan izin karyawan</div>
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
        <select className="erp-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ width: 140 }}>
          <option value="">Semua Tipe</option>
          <option value="cuti">Cuti</option>
          <option value="izin">Izin</option>
        </select>
        <select className="erp-select" value={filterOrg} onChange={e => { setFilterOrg(e.target.value); setFilterWilayah(''); setFilterCabang(''); }}
          style={{ width: 180 }}>
          <option value="">Semua Organisasi</option>
          {(orgHierarchy?.jenis_bisnis || []).map((o: any, i: number) => (
            <option key={`org-${o.id}-${i}`} value={o.id}>{o.name}</option>
          ))}
        </select>
        <select className="erp-select" value={filterWilayah} onChange={e => { setFilterWilayah(e.target.value); setFilterCabang(''); }}
          style={{ width: 180 }}>
          <option value="">Semua Kanwil</option>
          {(orgHierarchy?.kanwil || []).filter((w: any) => !filterOrg || String(w.parent_id) === filterOrg).map((w: any, i: number) => (
            <option key={`wil-${w.id}-${i}`} value={w.id}>{w.name}</option>
          ))}
        </select>
        <select className="erp-select" value={filterCabang} onChange={e => setFilterCabang(e.target.value)}
          style={{ width: 180 }}>
          <option value="">Semua Cabang</option>
          {(orgHierarchy?.kancab || []).filter((c: any) => !filterWilayah || String(c.parent_id) === filterWilayah).map((c: any, i: number) => (
            <option key={`cab-${c.id}-${i}`} value={c.id}>{c.name}</option>
          ))}
        </select>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} data</span>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '12px 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none' }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : error ? (
            <div className="erp-empty"><Umbrella size={32} style={{ marginBottom: 8, color: '#ef4444' }} /><p style={{ fontWeight: 600, margin: '0 0 4px', color: '#ef4444' }}>Gagal Memuat</p><p style={{ fontSize: 12, margin: 0 }}>{error}</p></div>
          ) : filtered.length === 0 ? (
            <div className="erp-empty"><Umbrella size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Tidak ditemukan data cuti/izin pada periode ini.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th style={{ width: 80 }}>Tipe</th>
                  <th style={{ minWidth: 180 }}>Nama Karyawan</th>
                  <th>Jenis</th>
                  <th>Tanggal</th>
                  <th style={{ textAlign: 'center' }}>Hari</th>
                  <th>Alasan</th>
                  <th style={{ width: 100 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e: any, idx: number) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td>
                      <span style={{
                        padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                        background: e.type === 'cuti' ? '#eff6ff' : '#fefce8',
                        color: e.type === 'cuti' ? '#2563eb' : '#a16207',
                      }}>
                        {e.type === 'cuti' ? 'Cuti' : 'Izin'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{e.employee_name || '—'}</td>
                    <td>{e.type === 'cuti' ? (e.leave_type || '—') : (e.permission_type || '—')}</td>
                    <td>{e.type === 'cuti' ? `${e.start_date || ''} s/d ${e.end_date || ''}` : (e.date || '—')}</td>
                    <td style={{ textAlign: 'center' }}>{e.type === 'cuti' ? (e.total_days || '—') : '-'}</td>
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
