'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ClipboardCheck, CheckCircle, XCircle, AlertTriangle, Play, Lock, Unlock, Loader2, ArrowLeft, FileText } from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useParams } from 'next/navigation';

const STATUS_ICON: Record<string, React.ReactNode> = {
  pass: <CheckCircle size={18} color="#059669" />,
  fail: <XCircle size={18} color="#dc2626" />,
  warning: <AlertTriangle size={18} color="#d97706" />,
};

const STATUS_BG: Record<string, string> = {
  pass: '#d1fae5',
  fail: '#fee2e2',
  warning: '#fef3c7',
};

export default function ClosingChecklistPage() {
  const params = useParams();
  const periodId = params.period_id as string;
  const { canCreate, canApprove } = usePerm('/finance/closing');

  const [checklist, setChecklist] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchChecklist = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/finance/closing/checklist/${periodId}`);
      setChecklist(res.data || res);
    } catch (e: any) { notify(e?.message || 'Gagal memuat checklist', false); }
    finally { setLoading(false); }
  }, [periodId]);

  useEffect(() => { fetchChecklist(); }, [fetchChecklist]);

  const handleRunEntries = async () => {
    setActionLoading('entries');
    try {
      const res = await api.post(`/finance/closing/run-entries/${periodId}`);
      notify(`Auto entries selesai: ${res.data?.entries_created || 0} jurnal dibuat`);
      fetchChecklist();
    } catch (e: any) { notify(e?.message || 'Gagal menjalankan auto entries', false); }
    finally { setActionLoading(''); }
  };

  const handleValidate = async () => {
    setActionLoading('validate');
    try {
      await api.post(`/finance/closing/validate/${periodId}`);
      notify('Validasi berhasil! Semua checklist pass.');
      fetchChecklist();
    } catch (e: any) { notify(e?.detail?.message || e?.message || 'Validasi gagal', false); }
    finally { setActionLoading(''); }
  };

  const handleClose = async () => {
    if (!confirm('Tutup periode ini? Transaksi tidak bisa diubah setelah periode ditutup.')) return;
    setActionLoading('close');
    try {
      await api.post(`/finance/closing/close/${periodId}`);
      notify('Periode berhasil ditutup');
      fetchChecklist();
    } catch (e: any) { notify(e?.detail?.message || e?.message || 'Gagal menutup periode', false); }
    finally { setActionLoading(''); }
  };

  const handleReopen = async () => {
    if (!confirm('Buka kembali periode ini? Hanya untuk koreksi.')) return;
    setActionLoading('reopen');
    try {
      await api.post(`/finance/closing/reopen/${periodId}`);
      notify('Periode berhasil dibuka kembali');
      fetchChecklist();
    } catch (e: any) { notify(e?.detail?.message || e?.message || 'Gagal membuka periode', false); }
    finally { setActionLoading(''); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat checklist closing..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.msg}</div>}

      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => window.location.href = '/finance/closing'}><ArrowLeft size={16} /></button>
          <div>
            <div className="erp-topbar-title">Checklist Closing — {checklist?.period || '...'}</div>
            <div className="erp-topbar-sub">Validasi sebelum menutup periode</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && <button className="erp-btn" onClick={handleRunEntries} disabled={actionLoading === 'entries'}>{actionLoading === 'entries' ? <Loader2 size={14} className="erp-spin" /> : <Play size={14} />} Run Auto Entries</button>}
          <button className="erp-btn" onClick={handleValidate} disabled={actionLoading === 'validate'}>{actionLoading === 'validate' ? <Loader2 size={14} className="erp-spin" /> : <ClipboardCheck size={14} />} Validate</button>
          {canApprove && checklist?.can_close && <button className="erp-btn erp-btn-primary" onClick={handleClose} disabled={actionLoading === 'close'}>{actionLoading === 'close' ? <Loader2 size={14} className="erp-spin" /> : <Lock size={14} />} Close Period</button>}
          {canApprove && <button className="erp-btn" onClick={handleReopen} disabled={actionLoading === 'reopen'}>{actionLoading === 'reopen' ? <Loader2 size={14} className="erp-spin" /> : <Unlock size={14} />} Reopen</button>}
          <button className="erp-btn" onClick={() => window.location.href = `/finance/closing/${periodId}/reports`}><FileText size={14} /> Reports</button>
        </div>
      </div>

      <div className="erp-scroll">
        {checklist && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
              <div className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#059669' }}>{checklist.passed}</div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Passed</div>
              </div>
              <div className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#dc2626' }}>{checklist.failed}</div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Failed</div>
              </div>
              <div className="erp-card" style={{ padding: 16, textAlign: 'center' }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: checklist.can_close ? '#059669' : '#dc2626' }}>{checklist.can_close ? 'SIAP' : 'BELUM'}</div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Status Closing</div>
              </div>
            </div>

            <div className="erp-card">
              <table className="erp-table">
                <thead>
                  <tr><th style={{ width: 40 }}>#</th><th>Item Checklist</th><th style={{ width: 80 }}>Status</th><th>Detail</th></tr>
                </thead>
                <tbody>
                  {(checklist.checks || []).map((check: any) => (
                    <tr key={check.id} style={{ background: STATUS_BG[check.status] || 'transparent' }}>
                      <td style={{ fontWeight: 600, textAlign: 'center' }}>{check.id}</td>
                      <td style={{ fontWeight: 500 }}>{check.item}</td>
                      <td style={{ textAlign: 'center' }}>{STATUS_ICON[check.status]}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-faint)' }}>{check.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
