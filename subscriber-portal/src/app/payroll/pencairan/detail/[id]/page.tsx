'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, ArrowLeft, Banknote, FileText } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);
const fmtCurrency = (n: number) => `Rp ${fmt(n)}`;

const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
  draft: { bg: '#f1f5f9', text: '#475569', label: 'Draft' },
  generated: { bg: '#dbeafe', text: '#1d4ed8', label: 'Generated' },
  uploaded: { bg: '#fef3c7', text: '#92400e', label: 'Uploaded' },
  confirmed: { bg: '#e0e7ff', text: '#3730a3', label: 'Confirmed' },
  completed: { bg: '#dcfce7', text: '#166534', label: 'Completed' },
  success: { bg: '#dcfce7', text: '#166534', label: 'Success' },
  failed: { bg: '#fef2f2', text: '#991b1b', label: 'Failed' },
  pending: { bg: '#fef3c7', text: '#92400e', label: 'Pending' },
};

export default function DetailDisbursementPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiRequest(`/payroll/disbursements/${id}`);
      setData(res);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  if (loading) {
    return (
      <div className="erp-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={24} className="erp-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <Banknote size={48} style={{ color: '#94a3b8', marginBottom: 16 }} />
        <p style={{ fontSize: 14, color: '#64748b' }}>Data disbursement tidak ditemukan</p>
        <button className="erp-btn" style={{ marginTop: 12 }} onClick={() => router.back()}>Kembali</button>
      </div>
    );
  }

  const sc = statusConfig[data.status] || statusConfig.draft;
  const details = data.details || data.items || [];
  const bankSummary: Record<string, { count: number; total: number }> = {};
  details.forEach((d: any) => {
    const bank = d.bank || 'Unknown';
    if (!bankSummary[bank]) bankSummary[bank] = { count: 0, total: 0 };
    bankSummary[bank].count++;
    bankSummary[bank].total += d.amount || d.net_pay || 0;
  });

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.back()}><ArrowLeft size={16} /></button>
          <div>
            <div className="erp-topbar-title">Detail Disbursement</div>
            <div className="erp-topbar-sub">{data.periode || '-'} — {data.bank || '-'}</div>
          </div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Periode</div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{data.periode || '-'}</div>
          </div>
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Total Amount</div>
            <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace' }}>{fmtCurrency(data.total_amount)}</div>
          </div>
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Bank</div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{data.bank || '-'}</div>
          </div>
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Status</div>
            <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: sc.bg, color: sc.text }}>{sc.label}</span>
          </div>
        </div>

        {Object.keys(bankSummary).length > 0 && (
          <div className="erp-card" style={{ marginBottom: 24 }}>
            <div className="erp-card-header">
              <Banknote size={14} />
              <span style={{ fontWeight: 600, fontSize: 13 }}>Summary Per Bank</span>
            </div>
            <table className="erp-table erp-table-compact">
              <thead>
                <tr><th>Bank</th><th style={{ textAlign: 'center' }}>Jumlah Karyawan</th><th style={{ textAlign: 'right' }}>Total</th></tr>
              </thead>
              <tbody>
                {Object.entries(bankSummary).map(([bank, info]) => (
                  <tr key={bank}>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{bank}</td>
                    <td style={{ textAlign: 'center', fontFamily: 'monospace', fontSize: 12 }}>{info.count}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmtCurrency(info.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="erp-card">
          <div className="erp-card-header">
            <FileText size={14} />
            <span style={{ fontWeight: 600, fontSize: 13 }}>Detail Transfer ({details.length} karyawan)</span>
          </div>
          {details.length === 0 ? (
            <div className="erp-empty"><Banknote size={32} style={{ marginBottom: 8 }} /><p style={{ fontSize: 12, margin: 0 }}>Belum ada detail transfer</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Rekening</th>
                  <th>Bank</th>
                  <th style={{ textAlign: 'right' }}>Nominal</th>
                  <th style={{ textAlign: 'center' }}>Status Transfer</th>
                </tr>
              </thead>
              <tbody>
                {details.map((d: any, i: number) => {
                  const dsc = statusConfig[d.status] || statusConfig.pending;
                  return (
                    <tr key={d.id || i}>
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{d.employee_name || d.name || '-'}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{d.account_no || d.bank_account_no || '-'}</td>
                      <td style={{ fontSize: 12 }}>{d.bank || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmtCurrency(d.amount || d.net_pay)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ display: 'inline-block', padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: dsc.bg, color: dsc.text }}>{dsc.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
