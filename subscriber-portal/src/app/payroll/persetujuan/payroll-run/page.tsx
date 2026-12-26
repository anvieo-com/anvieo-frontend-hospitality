'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { Search, Loader2, List, CheckCircle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: '#f1f5f9', text: '#475569', label: 'Draft' },
  calculated: { bg: '#dbeafe', text: '#1d4ed8', label: 'Calculated' },
  approved: { bg: '#dcfce7', text: '#166534', label: 'Approved' },
  disbursed: { bg: '#f3e8ff', text: '#7c3aed', label: 'Dicairkan' },
  rejected: { bg: '#fef2f2', text: '#991b1b', label: 'Ditolak' },
};

export default function ApprovalPayrollRunPage() {
  const { canUpdate } = usePerm('/payroll/persetujuan/payroll-run');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, any[]>>({});
  const [detailLoading, setDetailLoading] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/run').catch(() => []);
      const allRuns = Array.isArray(data) ? data : [];
      setItems(allRuns.filter((r: any) => r.status === 'calculated'));
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat data'), type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const toggleExpand = async (id: string) => {
    if (expandedRow === id) { setExpandedRow(null); return; }
    setExpandedRow(id);
    if (!details[id]) {
      setDetailLoading(id);
      try {
        const det = await apiRequest(`/payroll/run/${id}/details`).catch(() => []);
        setDetails(prev => ({ ...prev, [id]: Array.isArray(det) ? det : [] }));
      } catch { setDetails(prev => ({ ...prev, [id]: [] })); }
      finally { setDetailLoading(null); }
    }
  };

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    try {
      const res = await apiRequest(`/payroll/run/${id}/approve`, { method: 'POST' });
      setToast({ message: `Payroll disetujui dan dijurnal (${res.journal_number})`, type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal approve'), type: 'error' });
    } finally { setActionLoading(null); }
  };

  const handleReject = async () => {
    if (!rejectModal) return;
    setActionLoading(rejectModal);
    try {
      await apiRequest(`/payroll/run/${rejectModal}/reject?reason=${encodeURIComponent(rejectReason)}`, { method: 'POST' });
      setToast({ message: 'Payroll run ditolak', type: 'success' });
      setRejectModal(null);
      setRejectReason('');
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal reject'), type: 'error' });
    } finally { setActionLoading(null); }
  };

  const filtered = items.filter((item: any) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (item.periode || item.period_name || '').toLowerCase().includes(s) || (item.status || '').toLowerCase().includes(s);
  });

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Approval Payroll Run</div>
          <div className="erp-topbar-sub">Review dan approve payroll run yang sudah dihitung</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
              <LoadingOverlay loading text="Memuat data..." />
            ) : filtered.length === 0 ? (
            <div className="erp-empty"><CheckCircle size={32} style={{ color: '#16a34a', marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Approval Pending</p><p style={{ fontSize: 12, margin: 0 }}>Semua payroll run sudah diproses.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 40 }}></th>
                  <th>Periode</th>
                  <th>Run Date</th>
                  <th style={{ textAlign: 'center' }}>Karyawan</th>
                  <th style={{ textAlign: 'right' }}>Total Bruto</th>
                  <th style={{ textAlign: 'right' }}>Total Net</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'right', width: 160 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any) => {
                  const sc = statusConfig[item.status] || statusConfig.draft;
                  const isExpanded = expandedRow === String(item.id);
                  const isLoading = actionLoading === String(item.id);
                  return (
                    <>
                      <tr key={item.id} onClick={() => toggleExpand(String(item.id))} style={{ cursor: 'pointer' }}>
                        <td style={{ textAlign: 'center', fontSize: 10, color: '#94a3b8' }}>{isExpanded ? '▼' : '▶'}</td>
                        <td style={{ fontWeight: 600, fontSize: 12 }}>{item.period_name || item.periode || '-'}</td>
                        <td style={{ fontSize: 12 }}>{item.run_date || '-'}</td>
                        <td style={{ textAlign: 'center', fontFamily: 'monospace', fontSize: 12 }}>{item.total_employees || item.employee_count || 0}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(item.total_gross || item.total_bruto)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>Rp {fmt(item.total_net)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: sc.bg, color: sc.text }}>{sc.label}</span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {canUpdate && (
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                              <button className="erp-btn" style={{ padding: '4px 12px', fontSize: 11, background: '#16a34a', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                                onClick={e => { e.stopPropagation(); handleApprove(String(item.id)); }} disabled={isLoading}>
                                {isLoading ? <Loader2 size={12} className="erp-spin" /> : <CheckCircle size={12} />} Approve
                              </button>
                              <button className="erp-btn" style={{ padding: '4px 12px', fontSize: 11, background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                                onClick={e => { e.stopPropagation(); setRejectModal(String(item.id)); }}>
                                <XCircle size={12} /> Reject
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={`${item.id}-detail`}>
                          <td colSpan={8} style={{ padding: 0, background: '#f8fafc' }}>
                            {detailLoading === String(item.id) ? (
                              <div style={{ padding: 16, textAlign: 'center' }}><Loader2 size={18} className="erp-spin" /></div>
                            ) : (details[String(item.id)] || []).length === 0 ? (
                              <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: '#94a3b8' }}>Tidak ada detail</div>
                            ) : (
                              <table className="erp-table erp-table-compact" style={{ margin: 0 }}>
                                <thead><tr><th>Nama</th><th style={{ textAlign: 'right' }}>Bruto</th><th style={{ textAlign: 'right' }}>PPh21</th><th style={{ textAlign: 'right' }}>BPJS</th><th style={{ textAlign: 'right' }}>Pinjaman</th><th style={{ textAlign: 'right' }}>Absensi</th><th style={{ textAlign: 'right' }}>Net Pay</th></tr></thead>
                                <tbody>
                                  {(details[String(item.id)] || []).map((d: any) => (
                                    <tr key={d.id}>
                                      <td style={{ fontWeight: 600, fontSize: 12 }}>{d.employee_name || d.name || '-'}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.gross_salary || d.total_gross)}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.pph21)}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.total_bpjs || d.bpjs_employee)}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.loan_deduction)}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(d.absence_deduction)}</td>
                                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmt(d.net_salary || d.net_pay)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0 }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} payroll run menunggu approval</span>
      </div>

      {/* Reject Modal */}
      {rejectModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 99998, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: 400, maxWidth: '90vw' }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>Tolak Payroll Run</div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: '#64748b', marginBottom: 6, display: 'block' }}>Alasan Penolakan</label>
              <textarea className="erp-input" value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={3} style={{ width: '100%', resize: 'vertical' }} placeholder="Masukkan alasan penolakan..." />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => { setRejectModal(null); setRejectReason(''); }} style={{ padding: '8px 16px', fontSize: 12, border: '1px solid #e2e8f0', borderRadius: 8, background: '#fff', cursor: 'pointer' }}>Batal</button>
              <button onClick={handleReject} disabled={!rejectReason.trim() || actionLoading === rejectModal} style={{ padding: '8px 16px', fontSize: 12, background: '#dc2626', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                {actionLoading === rejectModal ? <Loader2 size={14} className="erp-spin" /> : <XCircle size={14} />} Tolak
              </button>
            </div>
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
