'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Clock,
  XCircle,
  Eye,
  Filter,
  DollarSign,
  ChevronRight,
} from 'lucide-react';

const fmtIDR = (val?: number | string | null) => {
  if (val === null || val === undefined) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(val));
};

export default function QuotesListPage() {
  const router = useRouter();
  const { canCreate, canApprove } = useCrmPerm('quotations');

  const [loading, setLoading] = useState(true);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchQuotes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterStatus !== 'all') params.set('status', filterStatus);
      const res = await api.get(`/crm/quotes?${params}`);
      setQuotes(res?.data || res?.items || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat daftar penawaran', false);
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    fetchQuotes();
  }, [fetchQuotes]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#dcfce7', color: '#15803d', fontWeight: 600 }}>Disetujui</span>;
      case 'accepted':
        return <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#dbeafe', color: '#1d4ed8', fontWeight: 600 }}>Diterima Pelanggan</span>;
      case 'pending_approval':
        return <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#fef3c7', color: '#b45309', fontWeight: 600 }}>Menunggu Approval</span>;
      case 'sent':
        return <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#e0e7ff', color: '#4338ca', fontWeight: 600 }}>Terkirim</span>;
      case 'rejected':
        return <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#fee2e2', color: '#dc2626', fontWeight: 600 }}>Ditolak</span>;
      case 'expired':
        return <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#f1f5f9', color: '#64748b', fontWeight: 600 }}>Kadaluarsa</span>;
      default:
        return <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, background: '#f1f5f9', color: '#475569', fontWeight: 600 }}>Draft</span>;
    }
  };

  const filteredQuotes = quotes.filter((q) => {
    if (search) {
      const term = search.toLowerCase();
      const matchSub = q.subject?.toLowerCase().includes(term);
      const matchNum = String(q.quote_number).toLowerCase().includes(term);
      const matchCust = q.customer_name?.toLowerCase().includes(term);
      return matchSub || matchNum || matchCust;
    }
    return true;
  });

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Dokumen Penawaran..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Quotations & Approvals</div>
          <div className="erp-topbar-sub">
            Penyusunan penawaran harga kamar & banquet, kontrol margin diskon berjenjang, dan approval manajer
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {canCreate && (
            <Link
              href="/crm/quotes/new"
              className="erp-btn erp-btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} /> Buat Penawaran Baru
            </Link>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* Search & Filter */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              className="erp-input"
              placeholder="Cari nomor penawaran, perihal, pelanggan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 280 }}
            />
            <select
              className="erp-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">Semua Status</option>
              <option value="draft">Draft</option>
              <option value="pending_approval">Menunggu Approval</option>
              <option value="approved">Disetujui</option>
              <option value="sent">Terkirim</option>
              <option value="accepted">Diterima</option>
              <option value="rejected">Ditolak</option>
              <option value="expired">Kadaluarsa</option>
            </select>
          </div>
        </div>

        {/* Quotes Table */}
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>No. Penawaran</th>
                <th>Perihal / Acara</th>
                <th>Pelanggan / PIC</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Total Tagihan (Grand Total)</th>
                <th>Berlaku S/D</th>
                <th style={{ textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredQuotes.map((q) => (
                <tr key={q.id}>
                  <td style={{ fontWeight: 600 }}>
                    <Link href={`/crm/quotes/${q.id}`} style={{ color: 'var(--brand, #2563eb)' }}>
                      #{q.quote_number} {q.version ? `(v${q.version})` : ''}
                    </Link>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{q.subject}</div>
                  </td>
                  <td>{q.customer_name || q.billing_address?.name || '-'}</td>
                  <td>{getStatusBadge(q.status)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>
                    {fmtIDR(q.grand_total)}
                  </td>
                  <td>{q.expired_at ? new Date(q.expired_at).toLocaleDateString('id-ID') : '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <Link
                      href={`/crm/quotes/${q.id}`}
                      className="erp-btn erp-btn-ghost"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '4px 8px' }}
                    >
                      Buka <ChevronRight size={13} />
                    </Link>
                  </td>
                </tr>
              ))}
              {filteredQuotes.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                    Tidak ada dokumen penawaran yang sesuai filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
