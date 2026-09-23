'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, Search, RefreshCw, ArrowLeft, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);
const fmtCurrency = (n: number) => `Rp ${fmt(n)}`;

const statusConfig: Record<string, { bg: string; text: string; label: string; icon: any }> = {
  success: { bg: '#dcfce7', text: '#166534', label: 'Success', icon: CheckCircle },
  failed: { bg: '#fef2f2', text: '#991b1b', label: 'Failed', icon: XCircle },
  pending: { bg: '#fef3c7', text: '#92400e', label: 'Pending', icon: Clock },
};

export default function StatusTransferPage() {
  const router = useRouter();
  const params = useParams();
  const disbursementId = params?.id as string;
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [retrying, setRetrying] = useState<string | null>(null);
  const [disbursements, setDisbursements] = useState<any[]>([]);
  const [selectedDisb, setSelectedDisb] = useState(disbursementId || '');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchDisbursements = useCallback(async () => {
    try {
      const data = await apiRequest('/payroll/disbursements').catch(() => []);
      const all = Array.isArray(data) ? data : data?.items || [];
      setDisbursements(all);
    } catch {}
  }, []);

  const fetchData = useCallback(async () => {
    if (!selectedDisb) { setItems([]); setLoading(false); return; }
    setLoading(true);
    try {
      const data = await apiRequest(`/payroll/disbursements/${selectedDisb}/transfer-status`).catch(() => []);
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [selectedDisb]);

  useEffect(() => { fetchDisbursements(); }, [fetchDisbursements]);
  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleRetry = async (id: string) => {
    setRetrying(id);
    try {
      await apiRequest(`/payroll/disbursements/${selectedDisb}/transfer-status/${id}/retry`, { method: 'POST' });
      setToast({ message: 'Transfer berhasil di-retry!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal retry transfer', type: 'error' });
    } finally {
      setRetrying(null);
    }
  };

  const filtered = items.filter((item: any) => {
    if (filterStatus && item.status !== filterStatus) return false;
    if (search) {
      const s = search.toLowerCase();
      return (item.employee_name || '').toLowerCase().includes(s) || (item.account_no || '').toLowerCase().includes(s) || (item.reference || '').toLowerCase().includes(s);
    }
    return true;
  });

  const successCount = items.filter(i => i.status === 'success').length;
  const failedCount = items.filter(i => i.status === 'failed').length;
  const pendingCount = items.filter(i => i.status === 'pending').length;

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Status Transfer</div>
          <div className="erp-topbar-sub">Monitor status transfer pencairan gaji</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={selectedDisb} onChange={e => setSelectedDisb(e.target.value)} style={{ width: 200 }}>
            <option value="">-- Pilih Disbursement --</option>
            {disbursements.map((d: any) => <option key={d.id} value={d.id}>{d.periode} — {d.bank}</option>)}
          </select>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama/rekening/ref..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
          <select className="erp-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 130 }}>
            <option value="">Semua Status</option>
            {Object.entries(statusConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      </div>

      {selectedDisb && (
        <div style={{ flexShrink: 0, padding: '8px 24px', display: 'flex', gap: 16, borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle size={12} color="#16a34a" />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#166534' }}>{successCount} Success</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <XCircle size={12} color="#ef4444" />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#991b1b' }}>{failedCount} Failed</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={12} color="#f59e0b" />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#92400e' }}>{pendingCount} Pending</span>
          </div>
        </div>
      )}

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {!selectedDisb ? (
            <div className="erp-empty"><Clock size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Pilih Disbursement</p><p style={{ fontSize: 12, margin: 0 }}>Pilih disbursement untuk melihat status transfer.</p></div>
          ) : loading ? (
            <div className="erp-empty"><Loader2 size={24} className="erp-spin" /><p style={{ margin: '8px 0 0', fontSize: 13 }}>Memuat data...</p></div>
          ) : filtered.length === 0 ? (
            <div className="erp-empty"><Clock size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Belum ada data transfer untuk disbursement ini.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Rekening</th>
                  <th style={{ textAlign: 'right' }}>Nominal</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th>Reference</th>
                  <th>Transfer Date</th>
                  <th style={{ width: 80, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any) => {
                  const sc = statusConfig[item.status] || statusConfig.pending;
                  const StatusIcon = sc.icon;
                  return (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{item.employee_name || item.name || '-'}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.account_no || item.bank_account_no || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmtCurrency(item.amount || item.net_pay)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: sc.bg, color: sc.text }}>
                          <StatusIcon size={10} /> {sc.label}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: '#64748b' }}>{item.reference || '-'}</td>
                      <td style={{ fontSize: 12 }}>{item.transfer_date || '-'}</td>
                      <td style={{ textAlign: 'right' }}>
                        {item.status === 'failed' && (
                          <button className="erp-btn-icon" onClick={() => handleRetry(item.id)} disabled={retrying === item.id} title="Retry Transfer">
                            {retrying === item.id ? <Loader2 size={13} className="erp-spin" /> : <RefreshCw size={13} color="#f59e0b" />}
                          </button>
                        )}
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
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} transfer</span>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
