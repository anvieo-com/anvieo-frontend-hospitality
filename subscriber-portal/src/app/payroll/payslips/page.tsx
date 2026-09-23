'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, FileText, Download, Send, Eye, CheckSquare, Square } from 'lucide-react';
import { useRouter } from 'next/navigation';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);
const fmtCurrency = (n: number) => `Rp ${fmt(n)}`;

const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
  generated: { bg: '#dbeafe', text: '#1d4ed8', label: 'Generated' },
  published: { bg: '#dcfce7', text: '#166534', label: 'Published' },
  draft: { bg: '#f1f5f9', text: '#475569', label: 'Draft' },
};

export default function DaftarSlipGajiPage() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterPeriode, setFilterPeriode] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/payroll/payslips';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint).catch(() => []);
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const periodes = [...new Set(items.map((i: any) => i.periode).filter(Boolean))];
  const departments = [...new Set(items.map((i: any) => i.department).filter(Boolean))];

  const filtered = items.filter((item: any) => {
    if (filterPeriode && item.periode !== filterPeriode) return false;
    if (filterDept && item.department !== filterDept) return false;
    if (filterStatus && item.status !== filterStatus) return false;
    if (search) {
      const s = search.toLowerCase();
      return (item.employee_name || '').toLowerCase().includes(s) || (item.nik || '').toLowerCase().includes(s);
    }
    return true;
  });

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((i: any) => i.id)));
    }
  };

  const handleBulkPublish = async () => {
    if (selected.size === 0) { setToast({ message: 'Pilih payslip terlebih dahulu', type: 'error' }); return; }
    try {
      await apiRequest('/payroll/payslips/publish', { method: 'POST', body: JSON.stringify({ ids: Array.from(selected) }) });
      setToast({ message: `${selected.size} payslip berhasil dipublish!`, type: 'success' });
      setSelected(new Set());
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal publish', type: 'error' });
    }
  };

  const handleBulkDownload = async () => {
    if (selected.size === 0) { setToast({ message: 'Pilih payslip terlebih dahulu', type: 'error' }); return; }
    try {
      const res = await apiRequest('/payroll/payslips/bulk-download', { method: 'POST', body: JSON.stringify({ ids: Array.from(selected), format: 'pdf' }) });
      if (res?.url) window.open(res.url, '_blank');
      setToast({ message: 'Download dimulai...', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal download', type: 'error' });
    }
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Daftar Slip Gaji</div>
          <div className="erp-topbar-sub">Kelola dan distribusikan slip gaji karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama/NIK..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
          <select className="erp-select" value={filterPeriode} onChange={e => setFilterPeriode(e.target.value)} style={{ width: 150 }}>
            <option value="">Semua Periode</option>
            {periodes.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select className="erp-select" value={filterDept} onChange={e => setFilterDept(e.target.value)} style={{ width: 150 }}>
            <option value="">Semua Dept</option>
            {departments.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select className="erp-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 140 }}>
            <option value="">Semua Status</option>
            {Object.entries(statusConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      </div>

      {selected.size > 0 && (
        <div style={{ flexShrink: 0, padding: '8px 24px', background: '#eff6ff', borderBottom: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#1d4ed8' }}>{selected.size} dipilih</span>
          <button className="erp-btn erp-btn-primary" style={{ fontSize: 11, padding: '4px 12px' }} onClick={handleBulkPublish}>
            <Send size={12} /> Publish
          </button>
          <button className="erp-btn" style={{ fontSize: 11, padding: '4px 12px' }} onClick={handleBulkDownload}>
            <Download size={12} /> Download
          </button>
        </div>
      )}

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><FileText size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Belum Ada Slip Gaji</p><p style={{ fontSize: 12, margin: 0 }}>Generate payslip dari menu Generate Payslips.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 40, textAlign: 'center' }}>
                    <button className="erp-btn-icon" onClick={toggleSelectAll} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                      {selected.size === filtered.length && filtered.length > 0 ? <CheckSquare size={14} color="#3b82f6" /> : <Square size={14} color="#94a3b8" />}
                    </button>
                  </th>
                  <th>Periode</th>
                  <th>Nama</th>
                  <th>Departemen</th>
                  <th style={{ textAlign: 'right' }}>Bruto</th>
                  <th style={{ textAlign: 'right' }}>Potongan</th>
                  <th style={{ textAlign: 'right' }}>Net Pay</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ width: 80, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any) => {
                  const sc = statusConfig[item.status] || statusConfig.draft;
                  return (
                    <tr key={item.id}>
                      <td style={{ textAlign: 'center' }}>
                        <button className="erp-btn-icon" onClick={() => toggleSelect(item.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                          {selected.has(item.id) ? <CheckSquare size={14} color="#3b82f6" /> : <Square size={14} color="#94a3b8" />}
                        </button>
                      </td>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{item.periode || '-'}</td>
                      <td style={{ fontSize: 12 }}>
                        <div style={{ fontWeight: 600 }}>{item.employee_name || '-'}</div>
                        <div style={{ fontSize: 10, color: '#94a3b8' }}>{item.nik || ''}</div>
                      </td>
                      <td style={{ fontSize: 12 }}>{item.department || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmtCurrency(item.bruto || item.gross_salary)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmtCurrency(item.deductions || item.total_deduction)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmtCurrency(item.net_pay || item.net_salary)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: sc.bg, color: sc.text }}>{sc.label}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="erp-btn-icon" onClick={() => router.push(`/payroll/payslips/${item.id}`)} title="Lihat Detail">
                          <Eye size={13} color="#3b82f6" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} slip gaji</span>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
