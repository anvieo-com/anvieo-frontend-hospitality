'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, List, Printer, Gift } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function THRReportPage() {
  const { canPrint } = usePerm('/payroll/laporan/thr');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterYear, setFilterYear] = useState(String(new Date().getFullYear()));
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/thr-config').catch(() => []);
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data THR', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const years = [...new Set(items.map((i: any) => {
    const y = i.year || i.tahun || '';
    return String(y);
  }).filter(Boolean))].sort().reverse();
  if (!years.includes(String(new Date().getFullYear()))) years.unshift(String(new Date().getFullYear()));

  const filtered = items.filter((item: any) => {
    const itemYear = String(item.year || item.tahun || '');
    if (filterYear && itemYear && itemYear !== filterYear) return false;
    if (search) {
      const s = search.toLowerCase();
      return (item.employee_name || item.name || '').toLowerCase().includes(s) || (item.nip || '').toLowerCase().includes(s);
    }
    return true;
  });

  const totalThr = filtered.reduce((s: number, i: any) => s + Number(i.thr_amount || i.amount || 0), 0);
  const totalBasic = filtered.reduce((s: number, i: any) => s + Number(i.basic_salary || i.gaji_pokok || 0), 0);

  const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
    pending: { bg: '#fffbeb', text: '#92400e', label: 'Pending' },
    approved: { bg: '#dcfce7', text: '#166534', label: 'Approved' },
    paid: { bg: '#dbeafe', text: '#1d4ed8', label: 'Paid' },
    rejected: { bg: '#fef2f2', text: '#991b1b', label: 'Rejected' },
  };

  const handlePrint = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<html><head><title>Laporan THR ${filterYear}</title><style>body{font-family:Arial,sans-serif;padding:24px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ddd;padding:6px 10px;font-size:12px}th{background:#f5f5f5}.right{text-align:right}.bold{font-weight:700}</style></head><body>`);
    w.document.write(`<h2 style="margin:0">Laporan THR ${filterYear}</h2><p>Dicetak: ${new Date().toLocaleDateString('id-ID')}</p>`);
    w.document.write('<table><thead><tr><th>Nama</th><th>Masa Kerja</th><th class="right">Gaji Pokok</th><th class="right">THR</th><th>Status</th></tr></thead><tbody>');
    filtered.forEach((r: any) => {
      const sc = statusConfig[r.status] || statusConfig.pending;
      w.document.write(`<tr><td>${r.employee_name || r.name || '-'}</td><td>${r.tenure || r.masa_kerja || '-'}</td><td class="right">${fmt(r.basic_salary || r.gaji_pokok || 0)}</td><td class="right bold">${fmt(r.thr_amount || r.amount || 0)}</td><td>${sc.label}</td></tr>`);
    });
    w.document.write(`<tr style="background:#f0fdf4;font-weight:700"><td colspan="2">TOTAL (${filtered.length} karyawan)</td><td class="right">${fmt(totalBasic)}</td><td class="right">${fmt(totalThr)}</td><td></td></tr>`);
    w.document.write('</tbody></table></body></html>');
    w.document.close();
    w.print();
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Laporan THR</div>
          <div className="erp-topbar-sub">Laporan Tunjangan Hari Raya per tahun</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari karyawan..." style={{ paddingLeft: 32, width: 180 }} />
          </div>
          <select className="erp-select" value={filterYear} onChange={e => setFilterYear(e.target.value)} style={{ width: 120 }}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          {canPrint && <button className="erp-btn" onClick={handlePrint}><Printer size={14} /> Print</button>}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed', flexShrink: 0 }}>
              <Gift size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 2 }}>Total THR</div>
              <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace' }}>Rp {fmt(totalThr)}</div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', flexShrink: 0 }}>
              <List size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 2 }}>Jumlah Karyawan</div>
              <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace' }}>{filtered.length}</div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a', flexShrink: 0 }}>
              <Gift size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 2 }}>Rata-rata THR</div>
              <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace' }}>Rp {fmt(filtered.length > 0 ? totalThr / filtered.length : 0)}</div>
            </div>
          </div>
        </div>

        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data THR..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><Gift size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Data THR</p><p style={{ fontSize: 12, margin: 0 }}>Konfigurasi THR terlebih dahulu.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>NIP</th>
                  <th>Masa Kerja</th>
                  <th style={{ textAlign: 'right' }}>Gaji Pokok</th>
                  <th style={{ textAlign: 'right' }}>THR</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => {
                  const sc = statusConfig[item.status] || statusConfig.pending;
                  return (
                    <tr key={idx}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{item.employee_name || item.name || '-'}</td>
                      <td style={{ fontSize: 12, fontFamily: 'monospace' }}>{item.nip || '-'}</td>
                      <td style={{ fontSize: 12 }}>{item.tenure || item.masa_kerja || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.basic_salary || item.gaji_pokok || 0)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>Rp {fmt(item.thr_amount || item.amount || 0)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: sc.bg, color: sc.text }}>{sc.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ fontWeight: 700, background: '#f0fdf4' }}>
                  <td colSpan={3}>TOTAL ({filtered.length} karyawan)</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalBasic)}</td>
                  <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>Rp {fmt(totalThr)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} karyawan</span>
        <span style={{ fontSize: 12, fontWeight: 700 }}>Total THR: Rp {fmt(totalThr)}</span>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
