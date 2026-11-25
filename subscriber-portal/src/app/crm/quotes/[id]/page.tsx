'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  FileText,
  Printer,
  Download,
  ShieldAlert,
  Percent,
  DollarSign,
  AlertCircle,
  History,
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

export default function QuoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = React.use(params);
  const quoteId = unwrappedParams.id;
  const router = useRouter();

  const { can, canApprove, hasCode } = useCrmPerm('quotations');
  const canViewCost = hasCode('crm.products.view_cost');

  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState<any>(null);
  const [approving, setApproving] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchQuoteDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/quotes/${quoteId}`);
      setQuote(res?.data || res || {});
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat rincian penawaran', false);
    } finally {
      setLoading(false);
    }
  }, [quoteId]);

  useEffect(() => {
    fetchQuoteDetail();
  }, [fetchQuoteDetail]);

  const handleApprove = async () => {
    if (!confirm('Apakah Anda yakin menyetujui dokumen penawaran ini?')) return;
    setApproving(true);
    try {
      await api.post(`/crm/quotes/${quoteId}/approve`, {});
      notify('Penawaran berhasil disetujui (Approved)');
      fetchQuoteDetail();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyetujui penawaran', false);
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      alert('Alasan penolakan harus diisi.');
      return;
    }
    setApproving(true);
    try {
      await api.post(`/crm/quotes/${quoteId}/reject`, { reason: rejectReason });
      notify('Penawaran telah ditolak');
      setRejectModal(false);
      fetchQuoteDetail();
    } catch (err: any) {
      notify(err?.message || 'Gagal menolak penawaran', false);
    } finally {
      setApproving(false);
    }
  };

  const items = quote?.items || [];
  const totalCost = Number(quote?.total_cost || 0);
  const subTotal = Number(quote?.sub_total || 0);
  const profitMargin = subTotal > 0 ? ((subTotal - totalCost) / subTotal) * 100 : 0;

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
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/quotes" className="erp-btn-icon" aria-label="Kembali ke Daftar">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="erp-topbar-title">Penawaran #{quote?.quote_number}</span>
              {quote?.version && (
                <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 4, background: 'var(--brand-light)', color: 'var(--brand)', fontWeight: 600 }}>
                  Versi {quote?.version}
                </span>
              )}
              <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: '#f1f5f9', color: '#475569', fontWeight: 600, textTransform: 'capitalize' }}>
                {quote?.status || 'Draft'}
              </span>
            </div>
            <div className="erp-topbar-sub">{quote?.subject || 'Rincian Penawaran'}</div>
          </div>
        </div>

        {/* Action Bar */}
        <div style={{ display: 'flex', gap: 8 }}>
          {quote?.status === 'pending_approval' && canApprove && (
            <>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleApprove}
                disabled={approving}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <CheckCircle2 size={14} /> Setujui Penawaran
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-danger"
                onClick={() => setRejectModal(true)}
                disabled={approving}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <XCircle size={14} /> Tolak
              </button>
            </>
          )}

          <a
            href={`/api/v1/crm/quotes/${quoteId}/pdf`}
            target="_blank"
            rel="noreferrer"
            className="erp-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Printer size={14} /> Cetak PDF
          </a>
        </div>
      </div>

      <div className="erp-scroll">
        {/* Margin & COGS Badge Gated by Sensitive Permission crm.products.view_cost */}
        {canViewCost && (
          <div
            style={{
              padding: 12,
              borderRadius: 6,
              background: profitMargin >= 30 ? '#dcfce7' : profitMargin >= 15 ? '#fef3c7' : '#fee2e2',
              border: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Percent size={18} style={{ color: profitMargin >= 30 ? '#15803d' : '#b45309' }} />
              <div>
                <span style={{ fontSize: 13, fontWeight: 700, color: profitMargin >= 30 ? '#15803d' : '#b45309' }}>
                  Analisis Margin Keuntungan Penjualan
                </span>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Total Estimasi COGS (HPP): <strong>{fmtIDR(totalCost)}</strong> &bull; Gross Profit:{' '}
                  <strong>{fmtIDR(subTotal - totalCost)}</strong>
                </div>
              </div>
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: profitMargin >= 30 ? '#15803d' : '#b45309' }}>
              {profitMargin.toFixed(1)}% Margin
            </div>
          </div>
        )}

        {/* Itemized Products Table */}
        <div className="erp-card" style={{ padding: 16, marginBottom: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-main)', marginBottom: 12 }}>
            Rincian Item Produk & Paket Hospitality
          </div>

          <table className="erp-table">
            <thead>
              <tr>
                <th>Deskripsi Produk / Layanan</th>
                <th style={{ textAlign: 'center' }}>Qty</th>
                <th style={{ textAlign: 'right' }}>Harga Satuan</th>
                <th style={{ textAlign: 'right' }}>Diskon Item</th>
                {canViewCost && <th style={{ textAlign: 'right' }}>HPP / COGS</th>}
                <th style={{ textAlign: 'right' }}>Sub Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it: any, idx: number) => (
                <tr key={it.id || idx}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{it.name}</div>
                    {it.description && (
                      <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{it.description}</div>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>{it.quantity}</td>
                  <td style={{ textAlign: 'right' }}>{fmtIDR(it.price)}</td>
                  <td style={{ textAlign: 'right' }}>{fmtIDR(it.discount_amount || 0)}</td>
                  {canViewCost && <td style={{ textAlign: 'right', color: 'var(--text-faint)' }}>{fmtIDR(it.cost_price || 0)}</td>}
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmtIDR(it.total)}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={canViewCost ? 6 : 5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                    Belum ada item produk dalam dokumen penawaran ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Canonical Math Breakdown Card */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-main)', marginBottom: 8 }}>
              Syarat & Ketentuan Penawaran
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-sub)', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
              {quote?.terms_and_conditions ||
                '1. Penawaran harga berlaku selama 14 hari kerja.\n2. Pembayaran DP minimal 20% saat konfirmasi pemesanan.\n3. Pelunasan selambat-lambatnya H-3 sebelum tanggal pelaksanaan event.'}
            </div>
          </div>

          {/* Mathematical Summary Card */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-main)', marginBottom: 12 }}>
              Ringkasan Kalkulasi Keuangan
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Subtotal Produk:</span>
                <span style={{ fontWeight: 600 }}>{fmtIDR(quote?.sub_total)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Diskon Global:</span>
                <span style={{ color: '#dc2626' }}>- {fmtIDR(quote?.discount_amount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Service Charge (10%):</span>
                <span>{fmtIDR(quote?.service_charge_amount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Pajak Resto PB1 (11%):</span>
                <span>{fmtIDR(quote?.tax_amount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Penyesuaian (Adjustment):</span>
                <span>{fmtIDR(quote?.adjustment_amount || 0)}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  paddingTop: 10,
                  marginTop: 6,
                  borderTop: '2px solid var(--border)',
                  fontSize: 16,
                  fontWeight: 800,
                  color: '#16a34a',
                }}
              >
                <span>Grand Total:</span>
                <span>{fmtIDR(quote?.grand_total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      {rejectModal && (
        <div className="erp-overlay" onClick={() => !approving && setRejectModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Tolak Pengajuan Penawaran</div>
              <button className="erp-btn-icon" onClick={() => setRejectModal(false)} disabled={approving}>
                &times;
              </button>
            </div>
            <div className="erp-modal-body">
              <label className="erp-label">Alasan Penolakan / Permintaan Revisi *</label>
              <textarea
                className="erp-input"
                rows={4}
                placeholder="Contoh: Diskon melebihi plafon regulasi Q4, mohon sesuaikan kembali..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                required
              />
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setRejectModal(false)} disabled={approving}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-danger" onClick={handleReject} disabled={approving}>
                {approving ? 'Memproses...' : 'Konfirmasi Tolak'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
