'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  ShoppingBag, Search, Filter, CheckCircle2, AlertCircle, 
  X, Eye, Ship, DollarSign, Clock, Truck, FileText
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function CommerceOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Detail Modal
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterType !== 'all') params.append('order_type', filterType);
      if (filterStatus) params.append('status_filter', filterStatus);

      const res = await api.get(`/commerce/orders?${params.toString()}`);
      setOrders(Array.isArray(res) ? res : []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat daftar pesanan', false);
    } finally {
      setLoading(false);
    }
  }, [filterType, filterStatus]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openDetailModal = (o: any) => {
    setSelectedOrder(o);
    setNewStatus(o.status || 'pending');
    setTrackingNumber(o.tracking_number || '');
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder) return;
    setUpdatingStatus(true);
    try {
      await api.put(`/commerce/orders/${selectedOrder.id}/status`, {
        status: newStatus,
        tracking_number: trackingNumber,
      });
      notify('Status pesanan berhasil diperbarui!');
      setSelectedOrder(null);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal memperbarui status', false);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusBadge = (st: string) => {
    const map: Record<string, { bg: string; color: string; label: string }> = {
      pending: { bg: '#fef3c7', color: '#d97706', label: 'Menunggu Review' },
      rfq_submitted: { bg: '#e0f2fe', color: '#0284c7', label: 'RFQ Masuk' },
      quoted: { bg: '#f3e8ff', color: '#7e22ce', label: 'Kuotasi Dikirim' },
      confirmed: { bg: '#dcfce7', color: '#16a34a', label: 'Terkonfirmasi' },
      processing: { bg: '#e0e7ff', color: '#4338ca', label: 'Sedang Diproses' },
      shipped: { bg: '#ccfbf1', color: '#0f766e', label: 'Dalam Pengiriman' },
      completed: { bg: '#dcfce7', color: '#15803d', label: 'Selesai' },
      cancelled: { bg: '#fee2e2', color: '#b91c1c', label: 'Dibatalkan' },
    };
    const b = map[st] || { bg: '#f1f5f9', color: '#64748b', label: st };
    return (
      <span style={{
        background: b.bg,
        color: b.color,
        padding: '3px 10px',
        borderRadius: '999px',
        fontSize: '11px',
        fontWeight: 700,
      }}>
        {b.label}
      </span>
    );
  };

  return (
    <div className="erp-page" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <LoadingOverlay loading={loading} text="Memuat Pesanan..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 18px',
            borderRadius: '8px',
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            fontWeight: 600,
            fontSize: '13px',
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px', width: '100%' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          {/* TOPBAR */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)' }}>
            Pesanan & RFQ Inquiries
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-faint, #64748b)', margin: '4px 0 0' }}>
            Pantau dan tindak lanjuti permintaan penawaran harga ekspor dan transaksi retail dari storefront Anda
          </p>
        </div>
      </div>

      {/* TABS & FILTERS */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setFilterType('all')}
            style={{
              padding: '8px 16px',
              borderRadius: '999px',
              border: 'none',
              background: filterType === 'all' ? '#2563eb' : '#f1f5f9',
              color: filterType === 'all' ? '#ffffff' : '#334155',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Semua ({orders.length})
          </button>
          <button
            onClick={() => setFilterType('rfq_inquiry')}
            style={{
              padding: '8px 16px',
              borderRadius: '999px',
              border: 'none',
              background: filterType === 'rfq_inquiry' ? '#2563eb' : '#f1f5f9',
              color: filterType === 'rfq_inquiry' ? '#ffffff' : '#334155',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            🚢 RFQ Ekspor B2B
          </button>
          <button
            onClick={() => setFilterType('domestic_retail')}
            style={{
              padding: '8px 16px',
              borderRadius: '999px',
              border: 'none',
              background: filterType === 'domestic_retail' ? '#2563eb' : '#f1f5f9',
              color: filterType === 'domestic_retail' ? '#ffffff' : '#334155',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            🛍️ Domestik Retail
          </button>
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          <option value="">Semua Status</option>
          <option value="rfq_submitted">RFQ Masuk</option>
          <option value="pending">Menunggu Review</option>
          <option value="quoted">Kuotasi Dikirim</option>
          <option value="confirmed">Terkonfirmasi</option>
          <option value="processing">Sedang Diproses</option>
          <option value="shipped">Dalam Pengiriman</option>
          <option value="completed">Selesai</option>
        </select>
      </div>

      {/* TABLE */}
      <div style={{
        background: 'var(--bg-card, #ffffff)',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: '14px',
        overflow: 'hidden',
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>NO. PESANAN</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>TIPE & INCOTERM</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>BUYER / PERUSAHAAN</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>DESTINASI / PORT</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>NILAI ORDER</th>
              <th style={{ padding: '14px 16px', fontWeight: 700 }}>STATUS</th>
              <th style={{ padding: '14px 16px', fontWeight: 700, textAlign: 'right' }}>AKSI</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                  Belum ada pesanan atau inquiry RFQ yang masuk.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 800, color: '#0f172a' }}>{o.order_number}</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                      {new Date(o.created_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                    </div>
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 700 }}>
                      {o.order_type === 'rfq_inquiry' ? '🚢 RFQ Ekspor' : '🛍️ Domestik Retail'}
                    </div>
                    {o.incoterm && (
                      <span style={{ fontSize: '11px', color: '#2563eb', fontWeight: 700 }}>
                        Incoterm: {o.incoterm}
                      </span>
                    )}
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{o.customer_name}</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                      {o.customer_company ? `${o.customer_company} • ` : ''}{o.customer_email}
                    </div>
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 600 }}>{o.destination_country || 'Indonesia'}</div>
                    {o.destination_port && (
                      <div style={{ fontSize: '11px', color: '#64748b' }}>Port: {o.destination_port}</div>
                    )}
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 800, color: '#0f172a' }}>
                      {o.currency === 'USD'
                        ? `$${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2 }).format(o.total_amount)}`
                        : `Rp ${new Intl.NumberFormat('id-ID').format(o.total_amount)}`}
                    </div>
                  </td>

                  <td style={{ padding: '14px 16px' }}>
                    {getStatusBadge(o.status)}
                  </td>

                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    <button
                      onClick={() => openDetailModal(o)}
                      style={{
                        background: '#f1f5f9',
                        border: 'none',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Eye size={14} />
                      <span>Detail</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ORDER DETAIL & STATUS UPDATE MODAL */}
      {selectedOrder && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.6)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        }}>
          <div style={{
            background: '#ffffff',
            maxWidth: '640px',
            width: '100%',
            borderRadius: '16px',
            padding: '24px',
            position: 'relative',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            <button
              onClick={() => setSelectedOrder(null)}
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ fontSize: '18px', fontWeight: 800 }}>
                Detail Pesanan #{selectedOrder.order_number}
              </span>
              {getStatusBadge(selectedOrder.status)}
            </div>

            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '16px' }}>
              Masuk pada: {new Date(selectedOrder.created_at).toLocaleString('id-ID')}
            </p>

            <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '16px', marginBottom: '18px', fontSize: '13px' }}>
              <div style={{ fontWeight: 700, marginBottom: '6px' }}>Informasi Buyer:</div>
              <div>Nama: <strong>{selectedOrder.customer_name}</strong></div>
              <div>Perusahaan: <strong>{selectedOrder.customer_company || '-'}</strong></div>
              <div>Email: {selectedOrder.customer_email} • Telp: {selectedOrder.customer_phone || '-'}</div>
              <div>Negara Tujuan: {selectedOrder.destination_country} • Port: {selectedOrder.destination_port || '-'}</div>
              <div>Incoterm Disepakati: <strong>{selectedOrder.incoterm || 'DOMESTIC'}</strong></div>
              {selectedOrder.notes && (
                <div style={{ marginTop: '6px', color: '#b45309', background: '#fef3c7', padding: '6px 10px', borderRadius: '6px' }}>
                  Catatan Buyer: "{selectedOrder.notes}"
                </div>
              )}
            </div>

            <div style={{ marginBottom: '18px' }}>
              <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '8px' }}>Item yang Dipesan / Diminta Penawaran:</div>
              <div style={{ display: 'grid', gap: '8px' }}>
                {(selectedOrder.items || []).map((item: any, i: number) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#f1f5f9', borderRadius: '8px', fontSize: '12px' }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{item.product_name}</div>
                      <div style={{ color: '#64748b' }}>Qty: {item.quantity} unit {item.hs_code ? `• HS Code: ${item.hs_code}` : ''}</div>
                    </div>
                    <div style={{ fontWeight: 800, color: '#0f172a' }}>
                      ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2 }).format(item.total_price)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* STATUS UPDATE ACTION */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
              <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '8px' }}>Tindak Lanjut & Update Status:</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#64748b' }}>Status Baru:</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', marginTop: '4px' }}
                  >
                    <option value="pending">Menunggu Review</option>
                    <option value="rfq_submitted">RFQ Masuk</option>
                    <option value="quoted">Kuotasi Penawaran Terkirim</option>
                    <option value="confirmed">Pesanan Terkonfirmasi / DP Masuk</option>
                    <option value="processing">Sedang Diproduksi / Dikemas</option>
                    <option value="shipped">Telah Dimuat ke Kapal / Kontainer</option>
                    <option value="completed">Transaksi Selesai</option>
                    <option value="cancelled">Dibatalkan</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#64748b' }}>No. Resi / Bill of Lading (B/L):</label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Contoh: BL-SITC-992019"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', marginTop: '4px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer' }}
                >
                  Tutup
                </button>
                <button
                  disabled={updatingStatus}
                  onClick={handleUpdateStatus}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: updatingStatus ? 'not-allowed' : 'pointer',
                  }}
                >
                  {updatingStatus ? 'Memperbarui...' : 'Simpan Status'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
