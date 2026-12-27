'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ClipboardList, Plus, RefreshCw, Search, CheckCircle, AlertCircle,
  Eye, CheckCheck, Check, Slash, ShieldAlert, Building2
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { supplyNotice } from '@/components/hotel/LaundrySupplies';
import HotelLaundryDrawer from '@/components/hotel/laundry/HotelLaundryDrawer';

interface HotelOrder {
  id: string;
  order_number: string;
  department: string;
  order_date: string;
  order_time: string;
  total_cost: number;
  status: 'RECEIVED' | 'READY' | 'VOID';
  notes?: string;
  created_by_user?: string;
  items: Array<{
    id: string;
    item_code: string;
    item_name: string;
    service_name: string;
    quantity: number;
    unit_cost: number;
    total_cost: number;
  }>;
}

function HotelLaundryListContent({ defaultCreateOpen }: { defaultCreateOpen?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // 95% Form Drawer State
  const [isFormDrawerOpen, setIsFormDrawerOpen] = useState(() => {
    return !!defaultCreateOpen || searchParams?.get('create') === '1' || searchParams?.get('create') === 'true';
  });

  const [orders, setOrders] = useState<HotelOrder[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  const [detailOrder, setDetailOrder] = useState<HotelOrder | null>(null);
  const [voidModalOrder, setVoidModalOrder] = useState<HotelOrder | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [processingVoid, setProcessingVoid] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), ok ? 4000 : 8000);
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/laundry/hotel-orders');
      setOrders(data || []);
    } catch (err: any) {
      console.error('Failed to load hotel orders:', err);
      notify(err?.message || 'Gagal memuat daftar pesanan internal.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const filtered = useMemo(() => {
    return orders.filter(o => {
      const mSearch = search === '' ||
        o.order_number.toLowerCase().includes(search.toLowerCase()) ||
        o.department.toLowerCase().includes(search.toLowerCase());
      const mStatus = statusFilter === '' || o.status === statusFilter;
      const mDept = deptFilter === '' || o.department === deptFilter;
      return mSearch && mStatus && mDept;
    });
  }, [orders, search, statusFilter, deptFilter]);

  // Receive All batch action
  const handleReceiveAll = async () => {
    try {
      const res = await api.post('/hotel/laundry/hotel-orders/batch-receive', {});
      notify((res?.message || 'Seluruh cucian internal berhasil ditandai SELESAI / SIAP DIAMBIL (Receive All).') + supplyNotice(res), !supplyNotice(res));
      fetchOrders();
    } catch (err: any) {
      notify(err?.message || 'Gagal memproses Receive All.', false);
    }
  };

  // Single receive
  const handleReceiveSingle = async (orderId: string) => {
    try {
      const res = await api.post(`/hotel/laundry/hotel-orders/${orderId}/receive`, {});
      notify((res?.message || 'Pesanan cucian ditandai SELESAI / SIAP DIAMBIL.') + supplyNotice(res), !supplyNotice(res));
      fetchOrders();
    } catch (err: any) {
      notify(err?.message || 'Gagal memproses penerimaan.', false);
    }
  };

  // Void execution
  const handleExecuteVoid = async () => {
    if (!voidModalOrder) return;
    if (voidReason.trim().length < 10) {
      notify('Alasan pembatalan (VOID) wajib minimal 10 karakter.', false);
      return;
    }
    setProcessingVoid(true);
    try {
      const res = await api.post(`/hotel/laundry/hotel-orders/${voidModalOrder.id}/void`, {
        void_reason: voidReason.trim()
      });
      notify(res?.message || 'Pesanan internal berhasil di-VOID.');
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
      <LoadingOverlay loading={loading} text="Memuat daftar Hotel Laundry..." />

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
            <ClipboardList size={18} color="var(--brand, #2563eb)" />
            <span>Daftar Hotel Laundry (Internal Property Orders)</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Laundry &middot; Monitoring Cucian Internal, Status Selesai &amp; Aksi Receive All
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchOrders} title="Refresh data">
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            className="erp-btn"
            style={{ borderColor: '#10b981', color: '#10b981', fontWeight: 600 }}
            onClick={handleReceiveAll}
            title="Tandai seluruh cucian internal yang belum selesai menjadi READY"
          >
            <CheckCheck size={14} /> Receive All
          </button>
          <button
            className="erp-btn erp-btn-primary"
            style={{ fontWeight: 700 }}
            onClick={() => setIsFormDrawerOpen(true)}
          >
            <Plus size={14} /> Buat Order Internal
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* Search & Filter */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari No. Order internal atau departemen..."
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
            <option value="">Semua Status</option>
            <option value="RECEIVED">Received (Sedang Cuci)</option>
            <option value="READY">Ready (Siap Diambil)</option>
            <option value="VOID">Void (Dibatalkan)</option>
          </select>
          <select
            className="erp-select"
            style={{ width: 180 }}
            value={deptFilter}
            onChange={e => setDeptFilter(e.target.value)}
          >
            <option value="">Semua Departemen</option>
            <option value="Housekeeping">Housekeeping</option>
            <option value="F&B Restaurant">F&B Restaurant</option>
            <option value="Front Office">Front Office</option>
            <option value="Engineering">Engineering</option>
          </select>
        </div>

        {/* Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Daftar Cucian Internal Properti ({filtered.length})</span>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Klik 'Receive' untuk menerima per order &middot; 'Receive All' untuk terima semua
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 170 }}>Dokumen &amp; Departemen</th>
                  <th style={{ minWidth: 200 }}>Waktu &amp; Rincian Cucian</th>
                  <th style={{ width: 150, textAlign: 'center' }}>Status &amp; Biaya Pokok</th>
                  <th style={{ width: 220, textAlign: 'center', whiteSpace: 'nowrap' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Tidak ada pesanan laundry internal yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map(order => (
                    <tr key={order.id} style={{ opacity: order.status === 'VOID' ? 0.6 : 1 }}>
                      <td>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)', fontSize: 12 }}>
                          {order.order_number}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <span className="chip" style={{ fontWeight: 700, background: 'var(--surface-hover)', fontSize: 10 }}>
                            {order.department}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          {order.order_date} {order.order_time?.slice(0, 5)}
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 12.5, marginTop: 2 }}>
                          {order.items.map(it => `${it.quantity}x ${it.item_name}`).join(', ')}
                        </div>
                        {order.notes && (
                          <div style={{ fontSize: 10.5, color: '#f59e0b', marginTop: 2 }}>{order.notes}</div>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div>
                          <span
                            className={`chip ${
                              order.status === 'READY'
                                ? 'chip-success'
                                : order.status === 'VOID'
                                ? 'chip-danger'
                                : 'chip-warning'
                            }`}
                          >
                            {order.status === 'READY' ? 'Siap Diambil' : order.status === 'RECEIVED' ? 'Sedang Cuci' : 'Void'}
                          </span>
                        </div>
                        <div style={{ fontWeight: 800, fontSize: 13, color: '#f59e0b', marginTop: 4 }}>
                          Rp {order.total_cost.toLocaleString('id-ID')}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 5, justifyContent: 'center', alignItems: 'center' }}>
                          {/* Detail button */}
                          <button
                            className="erp-btn erp-btn-secondary"
                            style={{ padding: '3px 8px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                            title="Lihat Detail Pesanan"
                            onClick={() => setDetailOrder(order)}
                          >
                            <Eye size={11} /> View
                          </button>

                          {/* Receive single button */}
                          {order.status === 'RECEIVED' && (
                            <button
                              className="erp-btn"
                              style={{ padding: '3px 8px', fontSize: 11, background: '#10b981', color: '#fff', border: 'none', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                              title="Tandai Selesai / Terima Cucian"
                              onClick={() => handleReceiveSingle(order.id)}
                            >
                              <Check size={11} /> Receive
                            </button>
                          )}

                          {/* Void button */}
                          {order.status !== 'VOID' && (
                            <button
                              className="erp-btn erp-btn-danger"
                              style={{ padding: '3px 8px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                              title="VOID Pesanan"
                              onClick={() => {
                                setVoidModalOrder(order);
                                setVoidReason('');
                              }}
                            >
                              <Slash size={11} /> Void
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
        </div>
      </div>

      {/* DETAIL DRAWER (RIGHT SLIDER) */}
      {detailOrder && (
        <div className="erp-drawer-overlay" onClick={() => setDetailOrder(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '600px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ fontSize: 16, fontWeight: 700 }}>Rincian Cucian Internal: {detailOrder.order_number}</div>
              <button className="erp-drawer-close" onClick={() => setDetailOrder(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 12, marginBottom: 14 }}>
                <div><strong>Departemen:</strong> {detailOrder.department}</div>
                <div><strong>Waktu:</strong> {detailOrder.order_date} {detailOrder.order_time}</div>
                <div><strong>Status:</strong> <span className="chip chip-info">{detailOrder.status}</span></div>
                <div><strong>Pembuat:</strong> {detailOrder.created_by_user || '-'}</div>
              </div>
              <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 8 }}>Item Cucian:</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {detailOrder.items.map((it, i) => (
                  <div key={i} style={{ padding: '8px 10px', borderRadius: 4, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                    <div>
                      <strong>{it.item_name}</strong> ({it.service_name})
                      <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{it.quantity} potong &times; Rp {it.unit_cost.toLocaleString('id-ID')}</div>
                    </div>
                    <span style={{ fontWeight: 700 }}>Rp {it.total_cost.toLocaleString('id-ID')}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 14, paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                <span>Total Biaya Pokok:</span>
                <span style={{ color: '#f59e0b' }}>Rp {detailOrder.total_cost.toLocaleString('id-ID')}</span>
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button type="button" className="erp-btn" onClick={() => setDetailOrder(null)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* VOID MODAL */}
      {voidModalOrder && (
        <div className="erp-overlay" onClick={() => setVoidModalOrder(null)}>
          <div className="erp-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ color: '#ef4444' }}>VOID Cucian Internal: {voidModalOrder.order_number}</div>
              <button className="erp-btn-icon" onClick={() => setVoidModalOrder(null)}>&times;</button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-field">
                <label className="erp-label">Alasan Pembatalan (Minimal 10 karakter) *</label>
                <textarea
                  className="erp-input"
                  style={{ height: 80, resize: 'vertical' }}
                  value={voidReason}
                  onChange={e => setVoidReason(e.target.value)}
                  placeholder="Masukkan alasan pembatalan cucian internal..."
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
                {processingVoid ? 'Memproses...' : 'Konfirmasi VOID'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 95% Slider Drawer for Hotel Laundry Intake Form */}
      <HotelLaundryDrawer
        isOpen={isFormDrawerOpen}
        onClose={() => setIsFormDrawerOpen(false)}
        onSuccess={fetchOrders}
      />
    </div>
  );
}

export default function HotelLaundryListPage({ defaultCreateOpen }: { defaultCreateOpen?: boolean }) {
  return (
    <Suspense fallback={<div className="erp-page"><LoadingOverlay loading={true} text="Memuat daftar pesanan internal..." /></div>}>
      <HotelLaundryListContent defaultCreateOpen={defaultCreateOpen} />
    </Suspense>
  );
}
