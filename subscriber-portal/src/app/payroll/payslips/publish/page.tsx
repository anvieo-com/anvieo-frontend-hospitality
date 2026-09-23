'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, Send, CheckSquare, Square, FileText, CheckCircle } from 'lucide-react';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function PublishPayslipsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/payroll/payslips';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint).catch(() => []);
      const all = Array.isArray(data) ? data : data?.items || [];
      setItems(all.filter((i: any) => i.status === 'generated' || i.status === 'draft'));
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === items.length) setSelected(new Set());
    else setSelected(new Set(items.map((i: any) => i.id)));
  };

  const handlePublish = async (ids: string[]) => {
    if (ids.length === 0) { setToast({ message: 'Pilih payslip terlebih dahulu', type: 'error' }); return; }
    setPublishing(true);
    try {
      await apiRequest('/payroll/payslips/publish', { method: 'POST', body: JSON.stringify({ ids }) });
      setToast({ message: `${ids.length} payslip berhasil dipublish! Notifikasi terkirim ke karyawan.`, type: 'success' });
      setSelected(new Set());
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal publish', type: 'error' });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Publish Payslips</div>
          <div className="erp-topbar-sub">Kirim slip gaji ke karyawan ({items.length} belum dipublish)</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={() => handlePublish(items.map(i => i.id))} disabled={publishing || items.length === 0}>
            <Send size={14} /> Publish All
          </button>
          <button className="erp-btn erp-btn-primary" onClick={() => handlePublish(Array.from(selected))} disabled={publishing || selected.size === 0}>
            <Send size={14} /> Publish Selected ({selected.size})
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : items.length === 0 ? (
            <div className="erp-empty"><CheckCircle size={32} style={{ marginBottom: 8, color: '#22c55e' }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Semua Payslip Sudah Dipublish</p><p style={{ fontSize: 12, margin: 0 }}>Tidak ada payslip yang menunggu publish.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 40, textAlign: 'center' }}>
                    <button className="erp-btn-icon" onClick={toggleSelectAll} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                      {selected.size === items.length && items.length > 0 ? <CheckSquare size={14} color="#3b82f6" /> : <Square size={14} color="#94a3b8" />}
                    </button>
                  </th>
                  <th>Periode</th>
                  <th>Nama</th>
                  <th>Departemen</th>
                  <th style={{ textAlign: 'right' }}>Net Pay</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item: any) => (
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
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>Rp {fmt(item.net_pay || item.net_salary)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: '#dbeafe', color: '#1d4ed8' }}>
                        {item.status === 'draft' ? 'Draft' : 'Generated'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{items.length} payslip menunggu publish</span>
      </div>

      {publishing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)', zIndex: 99998, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 32, textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.15)' }}>
            <Loader2 size={32} className="erp-spin" style={{ color: '#3b82f6' }} />
            <p style={{ margin: '12px 0 0', fontWeight: 600, fontSize: 14 }}>Publishing payslips...</p>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#64748b' }}>Mengirim notifikasi ke karyawan</p>
          </div>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
