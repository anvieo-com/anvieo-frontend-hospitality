'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  FileText, Plus, RefreshCw, Search, CheckCircle, AlertCircle,
  CreditCard, Printer, Eye, X, Slash, ShieldAlert,
  Send, User, BedDouble, ArrowRight, DollarSign, Clock, Layers
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { hotelContactLine, hotelTitle, useHotelIdentity } from '@/lib/hotelIdentity';
import { journalNotice } from '@/lib/journalNotice';
import LoadingOverlay from '@/components/LoadingOverlay';
import { supplyNotice } from '@/components/hotel/LaundrySupplies';
import GuestLaundryDrawer from '@/components/hotel/laundry/GuestLaundryDrawer';

interface GuestOrderItem {
  id: string;
  item_code: string;
  item_name: string;
  service_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  fabric?: string;
  pattern?: string;
  color?: string;
  special_instructions?: string;
}

interface GuestOrder {
  id: string;
  order_number: string;
  order_type: string;
  reservation_id?: string;
  room_number: string;
  guest_name: string;
  guest_contact?: string;
  order_date: string;
  order_time: string;
  tier_name: string;
  packaging_name: string;
  subtotal: number;
  surcharge_percent: number;
  surcharge_amount: number;
  tax_pb1_amount: number;
  grand_total: number;
  status: 'RECEIVED' | 'IN_PROCESS' | 'READY' | 'DELIVERED' | 'VOID';
  payment_status: 'UNPAID' | 'POSTED_TO_ROOM' | 'PAID_DIRECT' | 'CITY_LEDGER';
  payment_method?: string;
  posted_folio_id?: string;
  void_reason?: string;
  notes?: string;
  created_by_user?: string;
  delivered_at?: string;
  delivered_by?: string;
  created_at: string;
  items: GuestOrderItem[];
}

function GuestLaundryListContent({ defaultCreateOpen }: { defaultCreateOpen?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Form Drawer State
  const [isFormDrawerOpen, setIsFormDrawerOpen] = useState(() => {
    return !!defaultCreateOpen || searchParams?.get('create') === '1' || searchParams?.get('create') === 'true';
  });

  const [orders, setOrders] = useState<GuestOrder[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');

  // Modals & Drawers
  const [detailOrder, setDetailOrder] = useState<GuestOrder | null>(null);
  const hotel = useHotelIdentity();
  const [billModalOrder, setBillModalOrder] = useState<GuestOrder | null>(null);
  const [paymentModalOrder, setPaymentModalOrder] = useState<GuestOrder | null>(null);
  const [voidModalOrder, setVoidModalOrder] = useState<GuestOrder | null>(null);

  // Payment Form States
  const [paymentType, setPaymentType] = useState<'POST_TO_ROOM' | 'DIRECT' | 'CITY_LEDGER'>('POST_TO_ROOM');
  const [directMethod, setDirectMethod] = useState('Cash');
  const [processingPayment, setProcessingPayment] = useState(false);

  // Void Form State
  const [voidReason, setVoidReason] = useState('');
  const [processingVoid, setProcessingVoid] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), ok ? 4000 : 8000);
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/laundry/guest-orders');
      setOrders(data || []);
    } catch (err: any) {
      console.error('Failed to load guest orders:', err);
      notify(err?.message || 'Gagal memuat daftar pesanan laundry tamu.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchSearch = search === '' ||
        o.order_number.toLowerCase().includes(search.toLowerCase()) ||
        o.guest_name.toLowerCase().includes(search.toLowerCase()) ||
        (o.room_number && o.room_number.includes(search));
      const matchStatus = statusFilter === '' || o.status === statusFilter;
      const matchPayment = paymentFilter === '' || o.payment_status === paymentFilter;
      return matchSearch && matchStatus && matchPayment;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  // Handle Mark Delivered
  const handleDeliver = async (orderId: string) => {
    try {
      const res = await api.post(`/hotel/laundry/guest-orders/${orderId}/deliver`, {});
      notify(('Pesanan berhasil ditandai telah diantar ke kamar tamu.') + supplyNotice(res), !supplyNotice(res));
      fetchOrders();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengubah status pengantaran.', false);
    }
  };

  // Handle Mark Ready
  const handleMarkReady = async (orderId: string) => {
    try {
      const res = await api.post(`/hotel/laundry/guest-orders/${orderId}/ready`, {});
      notify(('Pesanan ditandai SELESAI (Siap Diantar).') + supplyNotice(res), !supplyNotice(res));
      fetchOrders();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengubah status.', false);
    }
  };

  // Execute Payment
  const handleExecutePayment = async () => {
    if (!paymentModalOrder) return;
    setProcessingPayment(true);
    try {
      if (paymentType === 'POST_TO_ROOM') {
        const res = await api.post(`/hotel/laundry/guest-orders/${paymentModalOrder.id}/post-to-room`, {});
        notify(res?.message || 'Tagihan laundry berhasil diposting ke Folio kamar!');
      } else if (paymentType === 'DIRECT') {
        const res = await api.post(`/hotel/laundry/guest-orders/${paymentModalOrder.id}/direct-payment`, {
          payment_method: directMethod,
          amount_paid: paymentModalOrder.grand_total
        });
        notify((res?.message || 'Pembayaran langsung berhasil dicatat!') + journalNotice(res), !res?.journal_pending);
      } else if (paymentType === 'CITY_LEDGER') {
        const res = await api.post(`/hotel/laundry/guest-orders/${paymentModalOrder.id}/city-ledger`, {});
        notify((res?.message || 'Tagihan laundry dibebankan ke City Ledger!') + journalNotice(res), !res?.journal_pending);
      }
      setPaymentModalOrder(null);
      fetchOrders();
    } catch (err: any) {
      console.error('Payment error:', err);
      notify(apiErrorMessage(err, 'Gagal memproses pembayaran.'), false);
    } finally {
      setProcessingPayment(false);
    }
  };

  // Execute Void
  const handleExecuteVoid = async () => {
    if (!voidModalOrder) return;
    if (voidReason.trim().length < 10) {
      notify('Alasan pembatalan (VOID) wajib minimal 10 karakter.', false);
      return;
    }
    setProcessingVoid(true);
    try {
      const res = await api.post(`/hotel/laundry/guest-orders/${voidModalOrder.id}/void`, {
        void_reason: voidReason.trim()
      });
      notify(res?.message || 'Pesanan laundry berhasil dibatalkan (VOID).');
      setVoidModalOrder(null);
      setVoidReason('');
      fetchOrders();
    } catch (err: any) {
      notify(err?.message || 'Gagal membatalkan pesanan.', false);
    } finally {
      setProcessingVoid(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat daftar Guest Laundry..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 8,
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            fontWeight: 600,
            fontSize: 13,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="var(--brand, #2563eb)" />
            <span>Daftar Pesanan Guest Laundry (Order List)</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Laundry &middot; Monitoring Status Pencucian, Nota Tagihan &amp; Kasir Folio Kamar
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchOrders} title="Refresh data">
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            className="erp-btn erp-btn-primary"
            style={{ fontWeight: 700 }}
            onClick={() => setIsFormDrawerOpen(true)}
          >
            <Plus size={14} /> Buat Pesanan Baru
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="erp-scroll">
        {/* KPI Mini Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '12px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Total Pesanan Tamu</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>{orders.length}</div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>Cucian Tamu Terdaftar</div>
          </div>
          <div className="erp-card" style={{ padding: '12px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Siap Diantar (Ready)</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#f59e0b', marginTop: 4 }}>
              {orders.filter(o => o.status === 'READY').length}
            </div>
            <div style={{ fontSize: 11, color: '#f59e0b', marginTop: 2, fontWeight: 600 }}>Menunggu Antaran Valet</div>
          </div>
          <div className="erp-card" style={{ padding: '12px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Sudah Terantar (Delivered)</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
              {orders.filter(o => o.status === 'DELIVERED').length}
            </div>
            <div style={{ fontSize: 11, color: '#10b981', marginTop: 2, fontWeight: 600 }}>Telah Diterima Tamu</div>
          </div>
          <div className="erp-card" style={{ padding: '12px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Terposting ke Folio</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#8b5cf6', marginTop: 4 }}>
              {orders.filter(o => o.payment_status === 'POSTED_TO_ROOM').length}
            </div>
            <div style={{ fontSize: 11, color: '#8b5cf6', marginTop: 2, fontWeight: 600 }}>Masuk Billing Kamar</div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari No. Order, Kamar, atau Nama Tamu..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-select"
            style={{ width: 170 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">Semua Status Cucian</option>
            <option value="RECEIVED">Received (Diterima)</option>
            <option value="IN_PROCESS">In Process (Dicuci)</option>
            <option value="READY">Ready (Siap Antar)</option>
            <option value="DELIVERED">Delivered (Terantar)</option>
            <option value="VOID">Void (Dibatalkan)</option>
          </select>
          <select
            className="erp-select"
            style={{ width: 180 }}
            value={paymentFilter}
            onChange={e => setPaymentFilter(e.target.value)}
          >
            <option value="">Semua Pembayaran</option>
            <option value="UNPAID">Belum Dibayar (Unpaid)</option>
            <option value="POSTED_TO_ROOM">Post to Room Folio</option>
            <option value="PAID_DIRECT">Direct Payment (Lunas)</option>
            <option value="CITY_LEDGER">City Ledger</option>
          </select>
        </div>

        {/* Orders Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={14} color="var(--brand, #2563eb)" />
              <span style={{ fontWeight: 700, fontSize: 13 }}>Daftar Transaksi Laundry Tamu ({filteredOrders.length})</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Klik "Bill Options" untuk cetak nota &middot; "Payments" untuk posting kasir
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 135, whiteSpace: 'nowrap' }}>No. Order &amp; Waktu</th>
                  <th style={{ minWidth: 180, whiteSpace: 'nowrap' }}>Kamar &amp; Tamu</th>
                  <th style={{ width: 140, whiteSpace: 'nowrap' }}>Layanan &amp; Status</th>
                  <th style={{ width: 150, textAlign: 'right', whiteSpace: 'nowrap' }}>Tagihan &amp; Pembayaran</th>
                  <th style={{ minWidth: 250, textAlign: 'right', whiteSpace: 'nowrap' }}>Aksi &amp; Kasir</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Tidak ada pesanan laundry tamu yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map(order => (
                    <tr key={order.id} style={{ opacity: order.status === 'VOID' ? 0.6 : 1 }}>
                      {/* Kolom 1: No Order & Waktu */}
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                        {order.order_number}
                        <div style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 400 }}>
                          {order.order_date} {order.order_time?.slice(0, 5)}
                        </div>
                      </td>

                      {/* Kolom 2: Kamar & Tamu (Merged) */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="chip" style={{ fontWeight: 800, background: 'var(--surface-hover)' }}>
                            Kamar {order.room_number || '-'}
                          </span>
                          <span style={{ fontWeight: 600, fontSize: 12.5 }}>{order.guest_name}</span>
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 2 }}>
                          {order.items.length} potong pakaian &middot; {order.packaging_name}
                        </div>
                      </td>

                      {/* Kolom 3: Layanan & Status (Merged) */}
                      <td>
                        <div style={{ fontSize: 11, fontWeight: 600 }}>
                          {order.tier_name}
                          {order.surcharge_percent > 0 && (
                            <span style={{ color: '#f59e0b', marginLeft: 4 }}>
                              (+{order.surcharge_percent}%)
                            </span>
                          )}
                        </div>
                        <span
                          className={`chip ${
                            order.status === 'DELIVERED'
                              ? 'chip-success'
                              : order.status === 'READY'
                              ? 'chip-warning'
                              : order.status === 'VOID'
                              ? 'chip-danger'
                              : 'chip-info'
                          }`}
                          style={{ fontSize: 9.5, marginTop: 2 }}
                        >
                          {order.status}
                        </span>
                      </td>

                      {/* Kolom 4: Tagihan & Pembayaran (Merged) */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--text-main)' }}>
                          Rp {order.grand_total.toLocaleString('id-ID')}
                        </div>
                        <span
                          className={`chip ${
                            order.payment_status === 'POSTED_TO_ROOM'
                              ? 'chip-purple'
                              : order.payment_status === 'PAID_DIRECT'
                              ? 'chip-success'
                              : order.payment_status === 'CITY_LEDGER'
                              ? 'chip-info'
                              : 'chip-warning'
                          }`}
                          style={{ fontSize: 9.5, marginTop: 2 }}
                        >
                          {order.payment_status === 'POSTED_TO_ROOM'
                            ? 'Post to Room'
                            : order.payment_status === 'PAID_DIRECT'
                            ? 'Lunas'
                            : order.payment_status === 'CITY_LEDGER'
                            ? 'City Ledger'
                            : 'Unpaid'}
                        </span>
                      </td>

                      {/* Kolom 5: Aksi & Kasir (Nowrap, Lengkap) */}
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                          {/* Detail Button */}
                          <button
                            className="erp-btn"
                            style={{ height: 25, padding: '0 6px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
                            title="Lihat Detail Item"
                            onClick={() => setDetailOrder(order)}
                          >
                            <Eye size={11} /> View
                          </button>

                          {/* Bill Options Button */}
                          <button
                            className="erp-btn"
                            style={{ height: 25, padding: '0 6px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}
                            title="Pratinjau & Cetak Nota Laundry"
                            onClick={() => setBillModalOrder(order)}
                          >
                            <Printer size={11} /> Bill
                          </button>

                          {/* Payments Button */}
                          {order.status !== 'VOID' && order.payment_status === 'UNPAID' && (
                            <button
                              className="erp-btn"
                              style={{ height: 25, padding: '0 6px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 3, borderColor: '#10b981', color: '#10b981', whiteSpace: 'nowrap' }}
                              title="Pilihan Pembayaran Kasir / Folio"
                              onClick={() => {
                                setPaymentModalOrder(order);
                                setPaymentType('POST_TO_ROOM');
                              }}
                            >
                              <CreditCard size={11} /> Pay
                            </button>
                          )}

                          {/* Deliver Button */}
                          {order.status === 'READY' && (
                            <button
                              className="erp-btn"
                              style={{ height: 25, padding: '0 6px', fontSize: 10.5, background: '#10b981', color: '#fff', border: 'none', whiteSpace: 'nowrap' }}
                              title="Tandai Sudah Diantar ke Kamar"
                              onClick={() => handleDeliver(order.id)}
                            >
                              Antar
                            </button>
                          )}

                          {/* Mark Ready Button */}
                          {order.status === 'IN_PROCESS' && (
                            <button
                              className="erp-btn"
                              style={{ height: 25, padding: '0 6px', fontSize: 10.5, background: '#f59e0b', color: '#fff', border: 'none', whiteSpace: 'nowrap' }}
                              title="Tandai Selesai Cuci (Siap Antar)"
                              onClick={() => handleMarkReady(order.id)}
                            >
                              Siap
                            </button>
                          )}

                          {/* Void Button */}
                          {order.status !== 'VOID' && (
                            <button
                              className="erp-btn-icon"
                              style={{ width: 26, height: 26, color: '#ef4444' }}
                              title="Batalkan Pesanan (VOID)"
                              onClick={() => {
                                setVoidModalOrder(order);
                                setVoidReason('');
                              }}
                            >
                              <Slash size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="erp-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
              Menampilkan {filteredOrders.length} dari {orders.length} pesanan
            </span>
          </div>
        </div>
      </div>

      {/* DRAWER 1: BILL OPTIONS / LAUNDRY RECEIPT PREVIEW (RIGHT SLIDER) */}
      {billModalOrder && (
        <div className="erp-drawer-overlay" onClick={() => setBillModalOrder(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" onClick={e => e.stopPropagation()} style={{ width: '680px', maxWidth: '95vw' }}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Printer size={16} color="var(--brand)" />
                <span style={{ fontSize: 16, fontWeight: 700 }}>Nota Laundry (Guest Laundry Bill)</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setBillModalOrder(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" data-paper data-keep-color style={{ background: '#fff', color: '#0f172a', padding: 24, overflowY: 'auto' }}>
              {/* Hotel Header */}
              <div style={{ textAlign: 'center', borderBottom: '2px solid #0f172a', paddingBottom: 12, marginBottom: 16 }}>
                <div style={{ fontSize: 16, fontWeight: 900, textTransform: 'uppercase' }}>{hotelTitle(hotel)}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{[hotel.address, hotelContactLine(hotel)].filter(Boolean).join(' · ')}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>GUEST LAUNDRY SERVICE &amp; DRY CLEANING RECEIPT</div>
                <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4, letterSpacing: 1 }}>{billModalOrder.order_number}</div>
              </div>

              {/* Guest & Room metadata */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12, marginBottom: 14 }}>
                <div><strong>Kamar:</strong> {billModalOrder.room_number || '-'}</div>
                <div><strong>Tanggal:</strong> {billModalOrder.order_date} {billModalOrder.order_time}</div>
                <div><strong>Nama Tamu:</strong> {billModalOrder.guest_name}</div>
                <div><strong>Kemasan:</strong> {billModalOrder.packaging_name}</div>
                <div><strong>Kecepatan:</strong> {billModalOrder.tier_name} (+{billModalOrder.surcharge_percent}%)</div>
                <div><strong>Status Bayar:</strong> {billModalOrder.payment_status}</div>
              </div>

              {/* Table of items */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5, marginBottom: 16 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #0f172a', textAlign: 'left' }}>
                    <th style={{ padding: '6px 0' }}>Deskripsi Pakaian &amp; Jasa</th>
                    <th style={{ width: 40, textAlign: 'center' }}>Qty</th>
                    <th style={{ width: 80, textAlign: 'right' }}>Tarif</th>
                    <th style={{ width: 90, textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {billModalOrder.items.map((it, i) => (
                    <tr key={i} style={{ borderBottom: '1px dashed #e2e8f0' }}>
                      <td style={{ padding: '6px 0' }}>
                        <strong>{it.item_name}</strong> ({it.service_name})
                        <div style={{ fontSize: 10, color: '#64748b' }}>
                          Tag: {it.fabric} &middot; {it.pattern} &middot; {it.color}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>{it.quantity}</td>
                      <td style={{ textAlign: 'right' }}>Rp {it.unit_price.toLocaleString('id-ID')}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>Rp {it.total_price.toLocaleString('id-ID')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, borderTop: '1px solid #0f172a', paddingTop: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>Rp {billModalOrder.subtotal.toLocaleString('id-ID')}</span>
                </div>
                {billModalOrder.surcharge_amount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Surcharge Kecepatan ({billModalOrder.surcharge_percent}%):</span>
                    <span>Rp {billModalOrder.surcharge_amount.toLocaleString('id-ID')}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Pajak PB1 (10%):</span>
                  <span>Rp {billModalOrder.tax_pb1_amount.toLocaleString('id-ID')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 14, borderTop: '1px solid #0f172a', paddingTop: 6, marginTop: 4 }}>
                  <span>GRAND TOTAL:</span>
                  <span>Rp {billModalOrder.grand_total.toLocaleString('id-ID')}</span>
                </div>
              </div>

              <div style={{ marginTop: 24, textAlign: 'center', fontSize: 10, color: '#64748b', fontStyle: 'italic' }}>
                Terima kasih atas kepercayaan Anda menggunakan layanan laundry hotel kami.<br />
                Pakaian yang rusak atau keluhan harap dilaporkan dalam waktu 1x24 jam setelah pengantaran.
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button type="button" className="erp-btn" onClick={() => setBillModalOrder(null)}>Tutup</button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  window.print();
                }}
              >
                <Printer size={14} /> Cetak Bukti Nota
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER 2: PAYMENTS (POST TO ROOM, DIRECT, CITY LEDGER) (RIGHT SLIDER) */}
      {paymentModalOrder && (
        <div className="erp-drawer-overlay" onClick={() => setPaymentModalOrder(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '560px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CreditCard size={16} color="var(--brand)" />
                <span style={{ fontSize: 16, fontWeight: 700 }}>Pembayaran Tagihan Laundry: {paymentModalOrder.order_number}</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setPaymentModalOrder(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: '20px' }}>
              {/* Info order */}
              <div style={{ padding: '12px 14px', borderRadius: 6, background: 'var(--surface-hover)', marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span>Tamu Kamar {paymentModalOrder.room_number}:</span>
                  <strong>{paymentModalOrder.guest_name}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800, marginTop: 6, color: 'var(--brand)' }}>
                  <span>Nominal Tagihan:</span>
                  <span>Rp {paymentModalOrder.grand_total.toLocaleString('id-ID')}</span>
                </div>
              </div>

              {/* Tabs options */}
              <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
                <button
                  type="button"
                  className={`erp-btn ${paymentType === 'POST_TO_ROOM' ? 'erp-btn-primary' : ''}`}
                  style={{ flex: 1, fontSize: 11 }}
                  onClick={() => setPaymentType('POST_TO_ROOM')}
                >
                  <BedDouble size={13} /> Post to Room Folio
                </button>
                <button
                  type="button"
                  className={`erp-btn ${paymentType === 'DIRECT' ? 'erp-btn-primary' : ''}`}
                  style={{ flex: 1, fontSize: 11 }}
                  onClick={() => setPaymentType('DIRECT')}
                >
                  <DollarSign size={13} /> Direct Payment
                </button>
                <button
                  type="button"
                  className={`erp-btn ${paymentType === 'CITY_LEDGER' ? 'erp-btn-primary' : ''}`}
                  style={{ flex: 1, fontSize: 11 }}
                  onClick={() => setPaymentType('CITY_LEDGER')}
                >
                  City Ledger
                </button>
              </div>

              {paymentType === 'POST_TO_ROOM' && (
                <div style={{ fontSize: 12, lineHeight: '1.6', color: 'var(--text-sub)' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <CheckCircle size={16} color="#10b981" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      Tagihan laundry senilai <strong>Rp {paymentModalOrder.grand_total.toLocaleString('id-ID')}</strong> akan langsung diposting ke Folio kamar <strong>{paymentModalOrder.room_number}</strong>.
                      Tamu dapat melunasi seluruh tagihan sekaligus saat proses check-out di Front Desk.
                    </div>
                  </div>
                </div>
              )}

              {paymentType === 'DIRECT' && (
                <div className="erp-field">
                  <label className="erp-label">Metode Pembayaran Langsung</label>
                  <select
                    className="erp-select"
                    value={directMethod}
                    onChange={e => setDirectMethod(e.target.value)}
                  >
                    <option value="Cash">Tunai (Cash)</option>
                    <option value="EDC Debit">Kartu Debit (EDC)</option>
                    <option value="EDC Kredit">Kartu Kredit (EDC)</option>
                    <option value="QRIS">QRIS Dinamis</option>
                    <option value="Bank Transfer">Transfer Bank</option>
                  </select>
                </div>
              )}

              {paymentType === 'CITY_LEDGER' && (
                <div style={{ fontSize: 12, lineHeight: '1.6', color: 'var(--text-sub)' }}>
                  Tagihan laundry akan dialihkan ke akun piutang piutang korporat / travel agent (City Ledger).
                </div>
              )}
            </div>
            <div className="erp-drawer-footer">
              <button type="button" className="erp-btn" onClick={() => setPaymentModalOrder(null)}>Batal</button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                disabled={processingPayment}
                onClick={handleExecutePayment}
              >
                {processingPayment ? 'Memproses...' : 'Konfirmasi Pembayaran'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: VOID ORDER */}
      {voidModalOrder && (
        <div className="erp-overlay" onClick={() => setVoidModalOrder(null)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ef4444' }}>
                <ShieldAlert size={16} />
                <span>Batalkan Pesanan (VOID Order): {voidModalOrder.order_number}</span>
              </div>
              <button className="erp-btn-icon" onClick={() => setVoidModalOrder(null)}>&times;</button>
            </div>
            <div className="erp-modal-body">
              <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 12 }}>
                Sesuai aturan <strong>BR-LND-003</strong>, pembatalan pesanan laundry wajib menyertakan alasan minimal 10 karakter.
                Jika tagihan sudah terposting ke Folio kamar, sistem otomatis membuat transaksi pembalik.
              </p>
              <div className="erp-field">
                <label className="erp-label">Alasan Pembatalan (Minimal 10 karakter) *</label>
                <textarea
                  className="erp-input"
                  style={{ height: 80, resize: 'vertical' }}
                  value={voidReason}
                  onChange={e => setVoidReason(e.target.value)}
                  placeholder="Contoh: Tamu membatalkan cucian sebelum proses pencucian dimulai."
                />
                <span style={{ fontSize: 10, color: voidReason.length < 10 ? '#ef4444' : '#10b981' }}>
                  {voidReason.length}/10 karakter
                </span>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setVoidModalOrder(null)}>Batal</button>
              <button
                type="button"
                className="erp-btn"
                style={{ background: '#ef4444', color: '#fff', border: 'none' }}
                disabled={processingVoid || voidReason.trim().length < 10}
                onClick={handleExecuteVoid}
              >
                {processingVoid ? 'Membatalkan...' : 'Konfirmasi VOID'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER 3: ORDER DETAILS (RIGHT SLIDER) */}
      {detailOrder && (
        <div className="erp-drawer-overlay" onClick={() => setDetailOrder(null)} style={{ zIndex: 9999 }}>
          <div
            className="erp-drawer"
            style={{ width: '680px', maxWidth: '95vw' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                Rincian Order: {detailOrder.order_number}
              </div>
              <button className="erp-drawer-close" onClick={() => setDetailOrder(null)} title="Tutup Slider">&times;</button>
            </div>

            <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12, marginBottom: 16 }}>
                <div><strong>Kamar:</strong> {detailOrder.room_number || '-'}</div>
                <div><strong>Nama Tamu:</strong> {detailOrder.guest_name}</div>
                <div><strong>Waktu Order:</strong> {detailOrder.order_date} {detailOrder.order_time}</div>
                <div><strong>Kecepatan:</strong> {detailOrder.tier_name} (+{detailOrder.surcharge_percent}%)</div>
                <div><strong>Kemasan:</strong> {detailOrder.packaging_name}</div>
                <div><strong>Status Cuci:</strong> <span className="chip chip-info">{detailOrder.status}</span></div>
                <div><strong>Status Bayar:</strong> <span className="chip chip-purple">{detailOrder.payment_status}</span></div>
                <div><strong>Metode:</strong> {detailOrder.payment_method || '-'}</div>
              </div>

              {detailOrder.notes && (
                <div style={{ padding: 10, borderRadius: 6, background: 'var(--surface-hover)', fontSize: 11.5, marginBottom: 14 }}>
                  <strong>Catatan Khusus:</strong> {detailOrder.notes}
                </div>
              )}

              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 8 }}>
                Daftar Pakaian ({detailOrder.items.length} item):
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {detailOrder.items.map((it, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: '10px 12px',
                      background: 'var(--surface)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: 12 }}>{it.item_name}</span>
                      <span style={{ fontWeight: 800, color: 'var(--brand)' }}>
                        Rp {it.total_price.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                      {it.quantity} pcs &times; Rp {it.unit_price.toLocaleString('id-ID')} ({it.service_name})
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4, fontSize: 10.5, color: 'var(--text-faint)' }}>
                      <span>Kain: <strong>{it.fabric || '-'}</strong></span>
                      <span>Motif: <strong>{it.pattern || '-'}</strong></span>
                      <span>Warna: <strong>{it.color || '-'}</strong></span>
                    </div>
                    {it.special_instructions && (
                      <div style={{ fontSize: 10, color: '#f59e0b', marginTop: 4 }}>
                        Kondisi Awal: {it.special_instructions}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1px solid var(--border)', marginTop: 16, paddingTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 900 }}>
                <span>Grand Total:</span>
                <span style={{ color: 'var(--brand)' }}>Rp {detailOrder.grand_total.toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="erp-drawer-footer">
              <button type="button" className="erp-btn" onClick={() => setDetailOrder(null)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* 95% Slider Drawer for Guest Laundry Intake Form */}
      <GuestLaundryDrawer
        isOpen={isFormDrawerOpen}
        onClose={() => setIsFormDrawerOpen(false)}
        onSuccess={fetchOrders}
      />
    </div>
  );
}

export default function GuestLaundryListPage({ defaultCreateOpen }: { defaultCreateOpen?: boolean }) {
  return (
    <Suspense fallback={<div className="erp-page"><LoadingOverlay loading={true} text="Memuat daftar pesanan..." /></div>}>
      <GuestLaundryListContent defaultCreateOpen={defaultCreateOpen} />
    </Suspense>
  );
}
