'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  CheckCircle2, XCircle, Eye, Clock, AlertTriangle, RefreshCw, ChevronLeft, ChevronRight, ArrowLeft,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

interface Quotation {
  id: string;
  quotation_number: string;
  status: string;
  total_amount: number;
  valid_until?: string;
  created_at?: string;
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  sent: { bg: '#dbeafe', color: '#2563eb', label: 'Terkirim' },
  accepted: { bg: '#d1fae5', color: '#059669', label: 'Diterima' },
  rejected: { bg: '#fee2e2', color: '#dc2626', label: 'Ditolak' },
};

function Chip({ status }: { status: string }) {
  const s = STATUS_BADGES[status] || { bg: '#f1f5f9', color: '#475569', label: status };
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>{s.label}</span>;
}

export default function ApprovalQueuePage() {
  const { canApprove, canRead } = usePerm('/crm/quotations');

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [processing, setProcessing] = useState<string | null>(null);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      params.set('status', 'sent');
      const res = await api.get(`/crm/quotations?${params.toString()}`);
      setQuotations(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat antrian approval', false); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAction = async (id: string, url: string, payload?: any) => {
    if (!canApprove) { notify('Anda tidak memiliki izin approve', false); return; }
    setProcessing(id);
    try {
      await api.post(url, payload || {});
      notify('Aksi berhasil');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal melakukan aksi', false); }
    finally { setProcessing(null); }
  };

  if (!canRead && loading) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat antrian approval..." /></div>;
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || !!processing} text={processing ? 'Memproses...' : 'Memuat antrian...'} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/quotations" className="erp-btn-icon" style={{ textDecoration: 'none' }}><ArrowLeft size={15} /></Link>
          <div>
            <div className="erp-topbar-title">Approval Queue</div>
            <div className="erp-topbar-sub">Quotation menunggu persetujuan</div>
          </div>
        </div>
        <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /> Refresh</button>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nomor</th>
                <th>Total</th>
                <th>Berlaku S/D</th>
                <th>Dibuat</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {quotations.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <CheckCircle2 size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
                    Tidak ada quotation yang menunggu approval
                  </td>
                </tr>
              )}
              {quotations.map((q) => (
                <tr key={q.id}>
                  <td>
                    <Link href={`/crm/quotations/${q.id}`} style={{ fontWeight: 700, color: '#2563eb', textDecoration: 'none' }}>
                      {q.quotation_number}
                    </Link>
                  </td>
                  <td style={{ fontWeight: 700 }}>{formatIDR(Number(q.total_amount || 0))}</td>
                  <td>{fmtDate(q.valid_until)}</td>
                  <td>{fmtDate(q.created_at)}</td>
                  <td style={{ textAlign: 'right', display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    <Link href={`/crm/quotations/${q.id}`} className="erp-btn-icon" title="Detail"><Eye size={14} /></Link>
                    <button
                      className="erp-btn-icon"
                      onClick={() => handleAction(q.id, `/crm/quotations/${q.id}/accept`)}
                      disabled={processing === q.id}
                      title="Terima"
                    >
                      <CheckCircle2 size={14} style={{ color: '#059669' }} />
                    </button>
                    <button
                      className="erp-btn-icon"
                      onClick={() => handleAction(q.id, `/crm/quotations/${q.id}/reject`, { reason: 'Ditolak dari approval queue' })}
                      disabled={processing === q.id}
                      title="Tolak"
                    >
                      <XCircle size={14} style={{ color: '#dc2626' }} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>
            Menampilkan {quotations.length} dari {fmt(total)} quotation
          </span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} /></button>
            <span style={{ fontSize: 12, fontWeight: 600 }}>{page} / {totalPages}</span>
            <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={14} /></button>
          </div>
        </div>
      </div>
</div>
  );
}
