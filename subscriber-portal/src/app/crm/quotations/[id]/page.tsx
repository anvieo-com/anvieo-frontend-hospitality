'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useToast } from '@/components/ToastProvider';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  ArrowLeft, FileText, Send, CheckCircle2, XCircle, Printer, Eye,
  Pencil, Trash2, AlertCircle, Download, ExternalLink,
} from 'lucide-react';

const formatIDR = (num: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

interface QuotationDetail {
  id: string;
  quotation_number: string;
  status: string;
  opportunity_id?: string;
  contact_id?: string;
  company_id?: string;
  valid_until?: string;
  terms_conditions?: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  approved_by?: string;
  order_id?: string;
  created_at?: string;
  updated_at?: string;
  lines: {
    id: string;
    product_name: string;
    description?: string;
    quantity: number;
    unit_price: number;
    discount_percent: number;
    line_total: number;
  }[];
}

const STATUS_BADGES: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  sent: { bg: '#dbeafe', color: '#2563eb', label: 'Terkirim' },
  accepted: { bg: '#d1fae5', color: '#059669', label: 'Diterima' },
  rejected: { bg: '#fee2e2', color: '#dc2626', label: 'Ditolak' },
  expired: { bg: '#fef3c7', color: '#d97706', label: 'Kedaluwarsa' },
  cancelled: { bg: '#f1f5f9', color: '#64748b', label: 'Dibatalkan' },
};

function Chip({ status }: { status: string }) {
  const s = STATUS_BADGES[status] || { bg: '#f1f5f9', color: '#475569', label: status };
  return <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: s.bg, color: s.color }}>{s.label}</span>;
}

export default function QuotationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { canUpdate, canDelete, canRead } = usePerm('/crm/quotations');
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [quotation, setQuotation] = useState<QuotationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showSend, setShowSend] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [note, setNote] = useState('');
  const [channel, setChannel] = useState('email');
  const [recipient, setRecipient] = useState('');

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/crm/quotations/${id}`);
      setQuotation(res.data || res);
    } catch (e: any) { setError(e?.message || 'Gagal memuat quotation'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const action = async (url: string, payload?: any) => {
    setSaving(true);
    try {
      await api.post(url, payload || {});
      notify('Aksi berhasil dilakukan');
      fetchDetail();
      setShowSend(false);
      setShowReject(false);
      setNote('');
      setRecipient('');
    } catch (e: any) { notify(e?.message || 'Gagal melakukan aksi', false); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/crm/quotations/${id}`);
      notify('Quotation berhasil dihapus');
      setShowDeleteConfirm(false);
      router.push('/crm/quotations');
    } catch (e: any) { notify(e?.message || 'Gagal menghapus quotation', false); }
    finally { setDeleting(false); }
  };

  if (loading && !quotation) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat quotation..." /></div>;
  }

  if (error || !quotation) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center', maxWidth: 420 }}>
            <AlertCircle size={40} style={{ color: '#dc2626', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{error || 'Quotation tidak ditemukan'}</h3>
            <Link href="/crm/quotations" className="erp-btn erp-btn-primary" style={{ display: 'inline-flex', textDecoration: 'none' }}>
              Kembali ke Daftar
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isDraft = quotation.status === 'draft';
  const isSent = quotation.status === 'sent';
  const canAct = isSent || isDraft;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Memproses...' : 'Memuat...'} />
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/quotations')}><ArrowLeft size={15} /></button>
          <div>
            <div className="erp-topbar-title">{quotation.quotation_number}</div>
            <div className="erp-topbar-sub"><Chip status={quotation.status} /></div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {canUpdate && isDraft && (
            <Link href={`/crm/quotations/${quotation.id}`} className="erp-btn" onClick={(e) => { e.preventDefault(); router.push(`/crm/quotations/${quotation.id}`); }}>
              <Pencil size={14} /> Edit
            </Link>
          )}
          {canAct && (
            <button className="erp-btn" onClick={() => setShowSend(true)}><Send size={14} /> Kirim</button>
          )}
          {canAct && (
            <button className="erp-btn erp-btn-primary" onClick={() => action(`/crm/quotations/${quotation.id}/approve`)}>
              <CheckCircle2 size={14} /> Approve
            </button>
          )}
          {isSent && (
            <button className="erp-btn" onClick={() => action(`/crm/quotations/${quotation.id}/accept`)}>
              <CheckCircle2 size={14} style={{ color: '#059669' }} /> Accept
            </button>
          )}
          {isSent && (
            <button className="erp-btn" onClick={() => setShowReject(true)}>
              <XCircle size={14} style={{ color: '#dc2626' }} /> Reject
            </button>
          )}
          <Link href={`/crm/quotations/${quotation.id}/pdf`} target="_blank" className="erp-btn">
            <Download size={14} /> PDF
          </Link>
          {canDelete && (
            <button className="erp-btn" onClick={() => setShowDeleteConfirm(true)}>
              <Trash2 size={14} style={{ color: '#dc2626' }} /> Hapus
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, alignItems: 'start' }}>
          {/* PREVIEW */}
          <div className="erp-card" style={{ padding: 28 }}>
            <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 16, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)' }}>QUOTATION</div>
                <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>{quotation.quotation_number}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>Tanggal</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>{fmtDate(quotation.created_at)}</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20, fontSize: 12 }}>
              <div>
                <div style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, marginBottom: 6 }}>Kepada</div>
                <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>Pelanggan</div>
                {quotation.contact_id && <div style={{ color: '#94a3b8' }}>Contact: {quotation.contact_id}</div>}
                {quotation.company_id && <div style={{ color: '#94a3b8' }}>Company: {quotation.company_id}</div>}
                {quotation.opportunity_id && <div style={{ color: '#94a3b8' }}>Opportunity: {quotation.opportunity_id}</div>}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, marginBottom: 6 }}>Berlaku S/D</div>
                <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{fmtDate(quotation.valid_until)}</div>
              </div>
            </div>

            <table className="erp-table" style={{ marginBottom: 20 }}>
              <thead>
                <tr>
                  <th>Item</th>
                  <th style={{ textAlign: 'right' }}>Qty</th>
                  <th style={{ textAlign: 'right' }}>Harga</th>
                  <th style={{ textAlign: 'right' }}>Disc %</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {(quotation.lines || []).map((line, i) => (
                  <tr key={line.id || i}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{line.product_name}</div>
                      {line.description && <div style={{ fontSize: 11, color: '#94a3b8' }}>{line.description}</div>}
                    </td>
                    <td style={{ textAlign: 'right' }}>{line.quantity}</td>
                    <td style={{ textAlign: 'right' }}>{formatIDR(Number(line.unit_price || 0))}</td>
                    <td style={{ textAlign: 'right' }}>{line.discount_percent}%</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatIDR(Number(line.line_total || 0))}</td>
                  </tr>
                ))}
                {(!quotation.lines || quotation.lines.length === 0) && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 24, color: '#94a3b8' }}>Belum ada item</td></tr>
                )}
              </tbody>
            </table>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <div style={{ width: 260 }}>
                {[
                  { label: 'Subtotal', value: formatIDR(Number(quotation.subtotal || 0)) },
                  { label: 'Diskon', value: formatIDR(Number(quotation.discount_amount || 0)) },
                  { label: 'Pajak', value: formatIDR(Number(quotation.tax_amount || 0)) },
                ].map((row, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                    <span style={{ color: '#94a3b8' }}>{row.label}</span>
                    <span style={{ fontWeight: 600 }}>{row.value}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', fontSize: 16 }}>
                  <span style={{ fontWeight: 800 }}>Total</span>
                  <span style={{ fontWeight: 800, color: '#059669' }}>{formatIDR(Number(quotation.total_amount || 0))}</span>
                </div>
              </div>
            </div>

            {quotation.terms_conditions && (
              <div style={{ marginTop: 20, padding: 14, borderRadius: 8, background: 'var(--bg-page, #f8fafc)', fontSize: 12, color: 'var(--text-main)', whiteSpace: 'pre-wrap' }}>
                <div style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, marginBottom: 6 }}>Syarat & Ketentuan</div>
                {quotation.terms_conditions}
              </div>
            )}
          </div>

          {/* SIDEBAR */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="erp-card" style={{ padding: 20 }}>
              <div className="erp-card-label" style={{ marginBottom: 14 }}>
                <Eye size={15} style={{ color: '#2563eb' }} />
                <span>Status & Info</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
                {[
                  { label: 'Status', value: <Chip status={quotation.status} /> },
                  { label: 'Nomor', value: quotation.quotation_number },
                  { label: 'Dibuat', value: fmtDate(quotation.created_at) },
                  { label: 'Diperbarui', value: fmtDate(quotation.updated_at) },
                  { label: 'Berlaku S/D', value: fmtDate(quotation.valid_until) },
                  { label: 'Order ID', value: quotation.order_id ? <Link href="/order" style={{ color: '#2563eb', textDecoration: 'none' }}>{quotation.order_id}</Link> : '-' },
                ].map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700, fontSize: 10 }}>{item.label}</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)', textAlign: 'right' }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="erp-card" style={{ padding: 20 }}>
              <div className="erp-card-label" style={{ marginBottom: 14 }}>
                <ExternalLink size={15} style={{ color: '#7c3aed' }} />
                <span>Tautan Cepat</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {quotation.opportunity_id && (
                  <Link href={`/crm/opportunities/${quotation.opportunity_id}`} className="erp-btn" style={{ justifyContent: 'flex-start', textDecoration: 'none' }}>
                    Lihat Opportunity
                  </Link>
                )}
                {quotation.contact_id && (
                  <Link href={`/crm/contacts/${quotation.contact_id}`} className="erp-btn" style={{ justifyContent: 'flex-start', textDecoration: 'none' }}>
                    Lihat Contact
                  </Link>
                )}
                {quotation.company_id && (
                  <Link href={`/crm/companies/${quotation.company_id}`} className="erp-btn" style={{ justifyContent: 'flex-start', textDecoration: 'none' }}>
                    Lihat Company
                  </Link>
                )}
                <Link href={`/crm/quotations/${quotation.id}/pdf`} target="_blank" className="erp-btn erp-btn-primary" style={{ justifyContent: 'center', textDecoration: 'none' }}>
                  <Download size={14} /> Unduh PDF
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SEND DRAWER */}
      {showSend && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowSend(false)}>
          <div className="erp-drawer" style={{ width: 480 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">Kirim Quotation</span>
              <button className="erp-btn-icon" onClick={() => setShowSend(false)}>×</button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Channel</label>
                  <select className="erp-select" value={channel} onChange={(e) => setChannel(e.target.value)}>
                    <option value="email">Email</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="print">Print</option>
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Email Penerima</label>
                  <input className="erp-input" value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="email@pelanggan.com" />
                </div>
              </div>
              <div className="erp-field">
                <label className="erp-label">Pesan</label>
                <textarea className="erp-textarea" value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Pesan singkat..." />
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowSend(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" disabled={saving} onClick={() => action(`/crm/quotations/${id}/send`, { channel, recipient_email: recipient, message: note })}>
                {saving ? 'Mengirim...' : 'Kirim'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT DRAWER */}
      {showReject && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowReject(false)}>
          <div className="erp-drawer" style={{ width: 420 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">Tolak Quotation</span>
              <button className="erp-btn-icon" onClick={() => setShowReject(false)}>×</button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-field">
                <label className="erp-label">Alasan Penolakan</label>
                <textarea className="erp-textarea" value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Alasan..." />
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowReject(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" disabled={saving} onClick={() => action(`/crm/quotations/${id}/reject`, { reason: note })} style={{ background: '#dc2626' }}>
                {saving ? 'Menyimpan...' : 'Tolak'}
              </button>
            </div>
          </div>
        </div>
      )}

      <CrmConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Hapus Quotation"
        message={`Apakah Anda yakin ingin menghapus quotation "${quotation?.quotation_number}"? Data yang dihapus tidak dapat dikembalikan.`}
        confirmText="Hapus Quotation"
        type="danger"
        loading={deleting}
      />
    </div>
  );
}
