'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, Users, Download, RefreshCw } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function ReportKaryawanPage() {
  const { canPrint } = usePerm('/hrm/reports/karyawan');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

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
      if (filterOrg) params.set('id_organisasi', filterOrg);
      if (filterWilayah) params.set('id_wilayah', filterWilayah);
      if (filterCabang) params.set('id_cabang', filterCabang);
      const qs = params.toString();
      const data = await apiRequest(`/hrm/reports/karyawan${qs ? '?' + qs : ''}`);
      setData(data || []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, [filterOrg, filterWilayah, filterCabang]);

  useEffect(() => { fetchOrgHierarchy(); }, [fetchOrgHierarchy]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = data.filter((item: any) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (item.name || '').toLowerCase().includes(q) ||
      (item.emp_number || '').toLowerCase().includes(q) ||
      (item.email || '').toLowerCase().includes(q) ||
      (item.mobile || '').toLowerCase().includes(q)
    );
  });

  const handleExport = () => {
    if (!filtered.length) return;
    const headers = ['No', 'NIK', 'Nama', 'Email', 'No HP', 'Gender', 'Tanggal Lahir', 'Tanggal Masuk'];
    const rows = filtered.map((e: any, i: number) => [
      i + 1, e.emp_number || '', e.name || '', e.email || '', e.mobile || '',
      e.gender || '', e.birthday || '', e.joined_date || ''
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'laporan_karyawan.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Laporan Karyawan</div>
          <div className="erp-topbar-sub">Daftar seluruh karyawan aktif</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..."
              style={{ paddingLeft: 32, width: 220 }} />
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
        <select className="erp-select" value={filterOrg} onChange={e => { setFilterOrg(e.target.value); setFilterWilayah(''); setFilterCabang(''); }}
          style={{ width: 180 }}>
          <option value="">Semua Organisasi</option>
          {(orgHierarchy?.jenis_bisnis || []).map((o: any, i: number) => (
            <option key={`org-${o.id}-${i}`} value={o.id}>{o.name}</option>
          ))}
        </select>
        <select className="erp-select" value={filterWilayah} onChange={e => { setFilterWilayah(e.target.value); setFilterCabang(''); }}
          style={{ width: 180 }}>
          <option value="">Semua Wilayah</option>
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} karyawan</span>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '12px 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none' }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : error ? (
            <div className="erp-empty"><Users size={32} style={{ marginBottom: 8, color: '#ef4444' }} /><p style={{ fontWeight: 600, margin: '0 0 4px', color: '#ef4444' }}>Gagal Memuat</p><p style={{ fontSize: 12, margin: 0 }}>{error}</p></div>
          ) : filtered.length === 0 ? (
            <div className="erp-empty"><Users size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Tidak ditemukan karyawan sesuai filter.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>NIK</th>
                  <th style={{ minWidth: 180 }}>Nama</th>
                  <th>Email</th>
                  <th>No HP</th>
                  <th>Gender</th>
                  <th>Tgl Lahir</th>
                  <th>Tgl Masuk</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e: any, idx: number) => (
                  <tr key={e.id}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{e.emp_number || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{e.name || '—'}</td>
                    <td>{e.email || '—'}</td>
                    <td>{e.mobile || '—'}</td>
                    <td>{e.gender || '—'}</td>
                    <td>{e.birthday || '—'}</td>
                    <td>{e.joined_date || '—'}</td>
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
