'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock, CheckCheck, Send, RefreshCw, Search, CheckCircle,
  AlertCircle, BedDouble, User, Tag, ArrowRight, ShieldAlert,
  Inbox, Truck, Eye, X, Trash2
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { supplyNotice } from '@/components/hotel/LaundrySupplies';

interface UndeliveredOrder {
  id: string;
  order_number: string;
  room_number: string;
  guest_name: string;
  order_date: string;
  order_time: string;
  tier_name: string;
  packaging_name: string;
  grand_total: number;
  status: 'RECEIVED' | 'IN_PROCESS' | 'READY';
  payment_status: string;
  items: Array<{
    item_name: string;
    service_name: string;
    quantity: number;
    fabric?: string;
    pattern?: string;
    color?: string;
  }>;
}

export default function UndeliveredGuestItemListPage() {
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const [orders, setOrders] = useState<UndeliveredOrder[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // View modal & Void modal
  const [viewOrder, setViewOrder] = useState<UndeliveredOrder | null>(null);
  const [voidModalOrder, setVoidModalOrder] = useState<UndeliveredOrder | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voiding, setVoiding] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), ok ? 4000 : 8000);
  };

  const fetchUndelivered = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/laundry/undelivered');
      setOrders(data || []);
    } catch (err: any) {
      console.error('Failed to load undelivered orders:', err);
      notify(err?.message || 'Gagal memuat daftar pakaian belum terantar.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUndelivered();
  }, []);

  const readyOrders = useMemo(() => orders.filter(o => o.status === 'READY'), [orders]);
  const inProcessOrders = useMemo(() => orders.filter(o => o.status !== 'READY'), [orders]);

  const filtered = useMemo(() => {
    return orders.filter(o => {
      const mSearch = search === '' ||
        o.order_number.toLowerCase().includes(search.toLowerCase()) ||
        o.guest_name.toLowerCase().includes(search.toLowerCase()) ||
        (o.room_number && o.room_number.includes(search));
      const mStatus = filterStatus === '' || o.status === filterStatus;
      return mSearch && mStatus;
    });
  }, [orders, search, filterStatus]);

  // Batch Deliver All
  const handleDeliverAll = async () => {
    if (readyOrders.length === 0) {
      notify('Tidak ada pakaian yang berstatus READY untuk diantar.', false);
      return;
    }
    try {
      const res = await api.post('/hotel/laundry/guest-orders/batch-deliver', {});
      notify(res?.message || 'Semua cucian siap antar berhasil ditandai TELAH DIANTAR (Deliver All)!');
      fetchUndelivered();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengeksekusi Deliver All.', false);
    }
  };

  // Batch Receive All (Move in_process / received to ready)
  const handleReceiveAll = async () => {
    try {
      const res = await api.post('/hotel/laundry/guest-orders/batch-receive', {});
      notify((res?.message || 'Seluruh cucian dari mesin laundry berhasil diterima di pos valet (Receive All)!') + supplyNotice(res), !supplyNotice(res));
      fetchUndelivered();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengeksekusi Receive All.', false);
    }
  };

  // Single deliver
  const handleDeliverSingle = async (orderId: string, room: string) => {
    try {
      const res = await api.post(`/hotel/laundry/guest-orders/${orderId}/deliver`, {});
      notify((`Pesanan berhasil ditandai telah diantar ke Kamar ${room}.`) + supplyNotice(res), !supplyNotice(res));
      fetchUndelivered();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengupdate pengantaran.', false);
    }
  };

  // Single ready / receive to valet
  const handleReadySingle = async (orderId: string) => {
    try {
      const res = await api.post(`/hotel/laundry/guest-orders/${orderId}/ready`, {});
      notify(('Pesanan ditandai SELESAI (Siap Diantar ke Kamar).') + supplyNotice(res), !supplyNotice(res));
      fetchUndelivered();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengupdate status.', false);
    }
  };

  // Void / Cancel Order
  const handleExecuteVoid = async () => {
    if (!voidModalOrder) return;
    setVoiding(true);
    try {
      await api.post(`/hotel/laundry/guest-orders/${voidModalOrder.id}/void`, {
        void_reason: voidReason.trim() || 'Dibatalkan dari antrean pengantaran'
      });
      notify('Pesanan laundry berhasil dibatalkan (VOID).');
      setVoidModalOrder(null);
      setVoidReason('');
      fetchUndelivered();
    } catch (err: any) {
      notify(err?.message || 'Gagal membatalkan pesanan.', false);
    } finally {
      setVoiding(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat daftar pakaian belum terantar..." />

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
            <Clock size={18} color="#f59e0b" />
            <span>Undelivered Guest Item List (Kontrol Antaran Valet)</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Laundry &middot; Pengawasan Pakaian Tamu Selesai Cuci &amp; Aksi Batch Deliver All
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchUndelivered} title="Refresh data">
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            className="erp-btn"
            style={{ borderColor: '#3b82f6', color: '#3b82f6', fontWeight: 600 }}
            onClick={handleReceiveAll}
            title="Terima seluruh pakaian dari mesin ke pos valet"
          >
            <Inbox size={14} /> Receive All
          </button>
          <button
            className="erp-btn"
            style={{ background: '#10b981', color: '#fff', border: 'none', fontWeight: 700 }}
            onClick={handleDeliverAll}
            title="Antar seluruh pakaian berstatus READY ke kamar tamu"
          >
            <Truck size={14} /> Deliver All ({readyOrders.length})
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* KPI Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '14px 16px', borderLeft: '4px solid #f59e0b' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Siap Diantar (Ready to Deliver)
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#f59e0b', marginTop: 4 }}>
              {readyOrders.length} Kamar
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Pakaian bersih siap diantar oleh valet
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px', borderLeft: '4px solid #3b82f6' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Sedang Dicuci / Diproses (In Process)
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#3b82f6', marginTop: 4 }}>
              {inProcessOrders.length} Kamar
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Dalam proses cuci, setrika, atau packing
            </div>
          </div>

          <div className="erp-card" style={{ padding: '14px 16px', borderLeft: '4px solid #8b5cf6' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
              Total Potong Pakaian Belum Terantar
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#8b5cf6', marginTop: 4 }}>
              {orders.reduce((acc, o) => acc + o.items.reduce((s, it) => s + it.quantity, 0), 0)} Pcs
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Total helai pakaian tamu dalam pengawasan
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari kamar, nama tamu, atau nomor order..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-select"
            style={{ width: 180 }}
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
          >
            <option value="">Semua Status Antrean</option>
            <option value="READY">Ready (Siap Diantar)</option>
            <option value="IN_PROCESS">In Process (Sedang Cuci)</option>
            <option value="RECEIVED">Received (Baru Masuk)</option>
          </select>
        </div>

        {/* Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Antrean Pengantaran Pakaian Tamu ({filtered.length})</span>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Tombol 'Deliver' untuk mengantar satu persatu &middot; 'Deliver All' untuk sekaligus
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ minWidth: 160 }}>Kamar &amp; Tamu</th>
                  <th style={{ width: 170 }}>No. Order &amp; Kemasan</th>
                  <th>Rincian Pakaian &amp; Tagging</th>
                  <th style={{ width: 150, textAlign: 'center' }}>Status &amp; Tagihan</th>
                  <th style={{ width: 220, textAlign: 'center', whiteSpace: 'nowrap' }}>Aksi Valet</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Semua pakaian tamu telah berhasil diantar ke kamar (Nol Antrean).
                    </td>
                  </tr>
                ) : (
                  filtered.map(order => (
                    <tr key={order.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                          <span className="chip" style={{ fontWeight: 800, background: 'var(--surface-hover)' }}>
                            Kamar {order.room_number || '-'}
                          </span>
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 12.5 }}>{order.guest_name}</div>
                        <div style={{ fontSize: 10, color: '#f59e0b', fontWeight: 600, marginTop: 1 }}>
                          Layanan: {order.tier_name}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)', fontSize: 12 }}>
                          {order.order_number}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 400, marginTop: 1 }}>
                          {order.order_date} {order.order_time?.slice(0, 5)}
                        </div>
                        <div style={{ marginTop: 3 }}>
                          <span className="chip chip-info" style={{ fontSize: 10, padding: '1px 6px' }}>
                            {order.packaging_name}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: 11.5, fontWeight: 500 }}>
                          {order.items.map((it, idx) => (
                            <span key={idx}>
                              {it.quantity}x {it.item_name} ({it.service_name})
                              {idx < order.items.length - 1 ? ', ' : ''}
                            </span>
                          ))}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                          {order.items.map(it => `${it.fabric || 'Katun'} ${it.color || 'Putih'}`).join(' &middot; ')}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div>
                          <span
                            className={`chip ${
                              order.status === 'READY'
                                ? 'chip-warning'
                                : 'chip-info'
                            }`}
                          >
                            {order.status === 'READY' ? 'Siap Diantar' : 'Sedang Cuci'}
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 12, marginTop: 4 }}>
                          Rp {order.grand_total.toLocaleString('id-ID')}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 5, justifyContent: 'center', alignItems: 'center' }}>
                          <button
                            className="erp-btn erp-btn-secondary"
                            style={{ padding: '3px 7px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                            onClick={() => setViewOrder(order)}
                            title="Lihat Detail Pesanan"
                          >
                            <Eye size={11} /> View
                          </button>
                          {order.status === 'READY' ? (
                            <button
                              className="erp-btn"
                              style={{ padding: '3px 8px', fontSize: 11, background: '#10b981', color: '#fff', border: 'none', fontWeight: 600, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                              onClick={() => handleDeliverSingle(order.id, order.room_number)}
                              title="Tandai Sudah Diantar"
                            >
                              <Send size={11} /> Deliver
                            </button>
                          ) : (
                            <button
                              className="erp-btn"
                              style={{ padding: '3px 8px', fontSize: 11, borderColor: '#f59e0b', color: '#f59e0b', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                              onClick={() => handleReadySingle(order.id)}
                              title="Terima di Valet (Siap Diantar)"
                            >
                              <CheckCheck size={11} /> Receive
                            </button>
                          )}
                          <button
                            className="erp-btn erp-btn-danger"
                            style={{ padding: '3px 7px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                            onClick={() => {
                              setVoidModalOrder(order);
                              setVoidReason('');
                            }}
                            title="Batalkan Pesanan (Void)"
                          >
                            <Trash2 size={11} /> Void
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* VIEW ORDER DRAWER (RIGHT SLIDER) */}
      {viewOrder && (
        <div className="erp-drawer-overlay" onClick={() => setViewOrder(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '600px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 16, fontWeight: 700 }}>
                <Eye size={16} style={{ color: 'var(--brand)' }} />
                <span>Rincian Pengantaran: {viewOrder.order_number}</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setViewOrder(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Tamu &amp; Kamar</div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    Kamar {viewOrder.room_number} &middot; {viewOrder.guest_name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                    Waktu Pesan: {viewOrder.order_date} {viewOrder.order_time}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className={`chip ${viewOrder.status === 'READY' ? 'chip-warning' : 'chip-info'}`}>
                    {viewOrder.status === 'READY' ? 'Siap Diantar' : 'Sedang Dicuci'}
                  </span>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4 }}>
                    Kemasan: <strong>{viewOrder.packaging_name}</strong>
                  </div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 6 }}>
                  Rincian Item Pakaian ({viewOrder.items.length})
                </div>
                <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                  <table className="erp-table" style={{ fontSize: 11.5 }}>
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Layanan</th>
                        <th style={{ textAlign: 'center' }}>Qty</th>
                        <th>Ciri-ciri / Tagging</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewOrder.items.map((it, idx) => (
                        <tr key={idx}>
                          <td style={{ fontWeight: 600 }}>{it.item_name}</td>
                          <td>{it.service_name}</td>
                          <td style={{ textAlign: 'center', fontWeight: 700 }}>{it.quantity}</td>
                          <td style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                            {it.fabric || 'Katun'} &middot; {it.color || 'Putih'} {it.pattern ? `(${it.pattern})` : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-card-subtle, rgba(0,0,0,0.02))', padding: '10px 14px', borderRadius: 6 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Tingkat Layanan (Tier)</div>
                  <div style={{ fontWeight: 600, fontSize: 12, color: '#f59e0b' }}>{viewOrder.tier_name}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Tagihan</div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--brand)' }}>
                    Rp {viewOrder.grand_total.toLocaleString('id-ID')}
                  </div>
                </div>
              </div>
            </div>
            <div className="erp-drawer-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
              {viewOrder.status === 'READY' ? (
                <button
                  type="button"
                  className="erp-btn"
                  style={{ background: '#10b981', color: '#fff', border: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  onClick={() => {
                    const ord = viewOrder;
                    setViewOrder(null);
                    handleDeliverSingle(ord.id, ord.room_number);
                  }}
                >
                  <Send size={13} /> Deliver ke Kamar
                </button>
              ) : (
                <button
                  type="button"
                  className="erp-btn"
                  style={{ borderColor: '#f59e0b', color: '#f59e0b', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  onClick={() => {
                    const ord = viewOrder;
                    setViewOrder(null);
                    handleReadySingle(ord.id);
                  }}
                >
                  <CheckCheck size={13} /> Receive di Valet
                </button>
              )}
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setViewOrder(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VOID CONFIRMATION MODAL */}
      {voidModalOrder && (
        <div className="erp-overlay" onClick={() => setVoidModalOrder(null)}>
          <div className="erp-modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#ef4444' }}>
                <AlertCircle size={15} />
                <span>Batalkan Pesanan (Void)</span>
              </div>
              <button className="erp-btn-icon" onClick={() => setVoidModalOrder(null)}>&times;</button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Apakah Anda yakin ingin membatalkan (VOID) pesanan laundry <strong>{voidModalOrder.order_number}</strong> (Kamar {voidModalOrder.room_number})?
              </p>
              <div className="erp-field">
                <label className="erp-label">Alasan Pembatalan *</label>
                <textarea
                  className="erp-input"
                  style={{ minHeight: 70, resize: 'vertical' }}
                  placeholder="Contoh: Tamu checkout lebih awal, order dibatalkan..."
                  value={voidReason}
                  onChange={e => setVoidReason(e.target.value)}
                />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setVoidModalOrder(null)}>Batal</button>
              <button
                type="button"
                className="erp-btn erp-btn-danger"
                disabled={voiding}
                onClick={handleExecuteVoid}
              >
                {voiding ? 'Membatalkan...' : 'Ya, Batalkan Pesanan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
