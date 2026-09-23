'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Search, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

export default function ApprovalReimbursementPage() {
  const { canUpdate } = usePerm('/payroll/persetujuan/reimbursement');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/reimbursement?status=pending').catch(() => []);
      setItems(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    try {
      await apiRequest(`/payroll/reimbursement/${id}/approve`, { method: 'POST' });
      setToast({ message: 'Reimbursement berhasil di-approve', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal approve', type: 'error' });
    } finally { setActionLoading(null); }
  };

  const handleReject = async () => {
    if (!rejectModal) return;
    setActionLoading(rejectModal);
    try {
      await apiRequest(`/payroll/reimbursement/${rejectModal}/reject?reason=${encodeURIComponent(rejectReason)}`, { method: 'POST' });
      setToast({ message: 'Reimbursement ditolak', type: 'success' });
      setRejectModal(null);
      setRejectReason('');
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal reject', type: 'error' });
    } finally { setActionLoading(null); }
  };

  const filtered = items.filter((item: any) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (item.employee_name || item.name || '').toLowerCase().includes(s)
      || (item.category || item.kategori || '').toLowerCase().includes(s)
      || (item.submitted_by || '').toLowerCase().includes(s);
  });

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Approval Reimbursement</div>
          <div className="erp-topbar-sub">Review dan approve reimbursement karyawan</div>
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
            <div className="erp-empty"><CheckCircle size={32} style={{ color: '#16a34a', marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Reimbursement Pending</p><p style={{ fontSize: 12, margin: 0 }}>Semua reimbursement sudah diproses.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Kategori</th>
                  <th style={{ textAlign: 'right' }}>Nominal</th>
                  <th style={{ textAlign: 'center' }}>Bukti</th>
                  <th>Submitted By</th>
                  <th style={{ textAlign: 'right', width: 160 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any) => {
                  const isLoading = actionLoading === String(item.id);
                  return (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{item.employee_name || item.name || '-'}</td>
                      <td style={{ fontSize: 12 }}>{item.category || item.kategori || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>Rp {fmt(item.amount || item.nominal)}</td>
                      <td style={{ textAlign: 'center' }}>
                        {(item.receipt_url || item.attachment || item.bukti) ? (
                          <a href={item.receipt_url || item.attachment || item.bukti} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: '#2563eb', textDecoration: 'underline' }}>Lihat</a>
                        ) : (
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>-</span>
                        )}
                      </td>
                      <td style={{ fontSize: 12 }}>{item.submitted_by || '-'}</td>
                      <td style={{ textAlign: 'right' }}>
                        {canUpdate && (
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button className="erp-btn" style={{ padding: '4px 12px', fontSize: 11, background: '#16a34a', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                              onClick={() => handleApprove(String(item.id))} disabled={isLoading}>
                              {isLoading ? <Loader2 size={12} className="erp-spin" /> : <CheckCircle size={12} />} Approve
                            </button>
                            <button className="erp-btn" style={{ padding: '4px 12px', fontSize: 11, background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                              onClick={() => setRejectModal(String(item.id))}>
                              <XCircle size={12} /> Reject
                            </button>
                          </div>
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

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0 }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} reimbursement menunggu approval</span>
      </div>

      {rejectModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 99998, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: 400, maxWidth: '90vw' }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>Tolak Reimbursement</div>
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
