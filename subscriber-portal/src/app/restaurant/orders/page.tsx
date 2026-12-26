'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  ShoppingBag, Search, RefreshCw, Eye, Printer, AlertCircle, Utensils, User, Calendar, FileText,
  Truck, Store, ChefHat, Banknote, LayoutGrid, List
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { apiErrorMessage } from '@/lib/api';
import {
  formatRupiah, formatServerTime, itemsSummary, KITCHEN_LABELS, ORDER_TYPE_LABELS, PAYMENT_STATUS_LABELS, pendingJournals, printOrder, RestaurantOrder,
} from '@/lib/restaurant';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';
import OrderDetailModal from '../pos/OrderDetailModal';

const ORDER_LIMIT = 100;

const statusLabel = (order: RestaurantOrder) =>
  order.order_status === 'cancelled' ? 'Dibatalkan' : order.kitchen_status ? KITCHEN_LABELS[order.kitchen_status] : '-';

export default function RestaurantOrdersPage() {
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [outletName, setOutletName] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [ordersSubTab, setOrdersSubTab] = useState<'all' | 'upcoming'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedId, setSelectedId] = useState('');
  const selectedOrder = orders.find(order => order.id === selectedId);

  useEffect(() => {
    try {
      const tenant = localStorage.getItem('anvieo_cached_tenant');
      if (tenant) setOutletName(JSON.parse(tenant).name || '');
    } catch { /* nama usaha hanya untuk kop struk */ }
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/restaurant/orders?limit=${ORDER_LIMIT}`);
      setOrders(res.data);
      setError('');
    } catch (e) {
      setError(apiErrorMessage(e, 'Daftar order gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchOrders(); }, [fetchOrders]);

  const act = async (order: RestaurantOrder, action: 'recall' | 'cancel', fallback: string) => {
    setBusy(true);
    try {
      await api.post(`/restaurant/orders/${order.id}/${action}`, {});
      await fetchOrders();
    } catch (e) {
      setSelectedId('');
      setError(apiErrorMessage(e, fallback));
    } finally {
      setBusy(false);
    }
  };

  const print = (order: RestaurantOrder) => printOrder(order, { name: outletName });

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter(order => {
      if (ordersSubTab === 'upcoming' && !(order.metadata_json?.scheduled_at && new Date(order.metadata_json.scheduled_at) > new Date())) return false;
      if (statusFilter === 'journal' ? pendingJournals(order.postings).length === 0
        : statusFilter === 'cancelled' ? order.order_status !== 'cancelled'
        : statusFilter !== 'all' && order.kitchen_status !== statusFilter) return false;
      if (typeFilter !== 'all' && order.order_type !== typeFilter) return false;
      return !query || [order.order_number, order.table_number, order.customer_name, order.cashier_name, itemsSummary(order)]
        .some(text => text?.toLowerCase().includes(query));
    });
  }, [orders, ordersSubTab, statusFilter, typeFilter, search]);

  const getOrderTypeIcon = (type: string) => {
    switch (type) {
      case 'delivery': return <Truck size={20} />;
      case 'drive_thru': return <Store size={20} />;
      case 'pre_order': return <Calendar size={20} />;
      case 'catering': return <User size={20} />;
      case 'dine_in': return <Utensils size={20} />;
      default: return <ShoppingBag size={20} />;
    }
  };

  const getOrderTypeStyle = (type: string) => {
    switch (type) {
      case 'delivery':
        return { bg: '#ecfdf5', color: '#10b981', border: '#d1fae5' };
      case 'drive_thru':
        return { bg: '#fff7ed', color: '#ea580c', border: '#ffedd5' };
      case 'pre_order':
        return { bg: '#eff6ff', color: '#3b82f6', border: '#dbeafe' };
      case 'catering':
        return { bg: '#fdf4ff', color: '#c026d3', border: '#fae8ff' };
      case 'dine_in':
        return { bg: '#f0fdf4', color: '#16a34a', border: '#dcfce7' };
      default: // takeaway
        return { bg: '#fffbeb', color: '#f59e0b', border: '#fef3c7' };
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg, #f8fafc)', color: 'var(--text-main, #0f172a)' }}>
      {/* Resto Global Sub-Module Navigation */}
      <RestaurantNavTabs />

      {/* ── HEADER ── */}
      <header style={{
        background: 'var(--surface, #ffffff)',
        padding: '14px 24px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #ea580c, #f97316)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(234, 88, 12, 0.25)'
          }}>
            <ShoppingBag size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Daftar Pesanan Resto</h1>
            <p style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', margin: '2px 0 0 0' }}>
              {ORDER_LIMIT} order terakhir
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* View Mode Toggle: Cards vs Table */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: 3,
            background: 'var(--bg, #f1f5f9)',
            borderRadius: 8,
            border: '1px solid var(--border, #e2e8f0)'
          }}>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                fontSize: 11.5,
                fontWeight: 700,
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                background: viewMode === 'cards' ? '#ea580c' : 'transparent',
                color: viewMode === 'cards' ? '#ffffff' : 'var(--text-sub, #64748b)',
                transition: 'all 0.15s ease'
              }}
            >
              <LayoutGrid size={13} />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                fontSize: 11.5,
                fontWeight: 700,
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                background: viewMode === 'table' ? '#ea580c' : 'transparent',
                color: viewMode === 'table' ? '#ffffff' : 'var(--text-sub, #64748b)',
                transition: 'all 0.15s ease'
              }}
            >
              <List size={13} />
              <span>Table</span>
            </button>
          </div>

          <button
            type="button"
            className="erp-btn"
            onClick={fetchOrders}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, height: 34 }}
          >
            <RefreshCw size={13} className={loading ? 'erp-spin' : ''} />
            <span>Segarkan</span>
          </button>

          <Link
            href="/restaurant/pos"
            className="erp-btn erp-btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              height: 34,
              textDecoration: 'none',
              background: '#ea580c',
              borderColor: '#ea580c',
              color: '#fff',
              fontWeight: 700
            }}
          >
            <Utensils size={14} />
            <span>Buka POS Terminal</span>
          </Link>
        </div>
      </header>

      {/* ── SUBTABS ROW (Active Orders vs Upcoming Orders) ── */}
      <div style={{
        background: 'var(--surface, #ffffff)',
        padding: '12px 24px 0 24px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => setOrdersSubTab('all')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              borderRadius: '8px 8px 0 0',
              border: 'none',
              borderBottom: ordersSubTab === 'all' ? '3px solid #ea580c' : '3px solid transparent',
              background: ordersSubTab === 'all' ? 'rgba(234, 88, 12, 0.08)' : 'transparent',
              color: ordersSubTab === 'all' ? '#ea580c' : 'var(--text-sub, #64748b)',
              fontWeight: 800,
              fontSize: 13,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <FileText size={15} color={ordersSubTab === 'all' ? '#ea580c' : '#64748b'} />
            <span>Semua Order</span>
          </button>

          <button
            type="button"
            onClick={() => setOrdersSubTab('upcoming')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              borderRadius: '8px 8px 0 0',
              border: 'none',
              borderBottom: ordersSubTab === 'upcoming' ? '3px solid #ea580c' : '3px solid transparent',
              background: ordersSubTab === 'upcoming' ? 'rgba(234, 88, 12, 0.08)' : 'transparent',
              color: ordersSubTab === 'upcoming' ? '#ea580c' : 'var(--text-sub, #64748b)',
              fontWeight: 800,
              fontSize: 13,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Calendar size={15} color={ordersSubTab === 'upcoming' ? '#ea580c' : '#64748b'} />
            <span>Terjadwal</span>
          </button>
        </div>

        {/* Search & Order Type Filters */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 10 }}>
          <div style={{ position: 'relative', width: 260 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Cari nomor, nama, meja, kasir..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%',
                height: 34,
                paddingLeft: 32,
                paddingRight: 10,
                fontSize: 12,
                borderRadius: 8,
                border: '1px solid var(--border, #e2e8f0)',
                background: 'var(--bg, #f8fafc)',
                color: 'var(--text-main, #0f172a)',
                outline: 'none'
              }}
            />
          </div>

        </div>
      </div>

      {/* ── STATUS & TYPE FILTER CHIPS ── */}
      <div style={{
        background: 'var(--surface, #ffffff)',
        padding: '10px 24px',
        borderBottom: '1px solid var(--border, #e2e8f0)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        flexWrap: 'wrap'
      }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub, #64748b)', marginRight: 4 }}>
          Tipe Pesanan:
        </span>
        {[
          { id: 'all', label: 'Semua Tipe' },
          { id: 'takeaway', label: 'Takeaway' },
          { id: 'pickup', label: 'Pick-up' },
          { id: 'delivery', label: 'Delivery' },
          { id: 'drive_thru', label: 'Drive-Thru' },
          { id: 'pre_order', label: 'Pre-Order' },
          { id: 'catering', label: 'Catering' },
          { id: 'dine_in', label: 'Dine-In' }
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTypeFilter(tab.id)}
            style={{
              border: 'none',
              background: typeFilter === tab.id ? '#ea580c' : 'var(--bg, #f1f5f9)',
              color: typeFilter === tab.id ? '#ffffff' : 'var(--text-sub, #64748b)',
              padding: '4px 10px',
              borderRadius: 6,
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            {tab.label}
          </button>
        ))}

        <div style={{ width: 1, height: 18, background: 'var(--border, #e2e8f0)', margin: '0 4px' }} />

        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub, #64748b)', marginRight: 4 }}>
          Status:
        </span>
        {[
          { id: 'all', label: 'Semua' },
          ...Object.entries(KITCHEN_LABELS).map(([id, label]) => ({ id, label })),
          { id: 'cancelled', label: 'Dibatalkan' },
          { id: 'journal', label: 'Jurnal tertunda' }
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            style={{
              border: 'none',
              background: statusFilter === tab.id ? '#3b82f6' : 'var(--bg, #f1f5f9)',
              color: statusFilter === tab.id ? '#ffffff' : 'var(--text-sub, #64748b)',
              padding: '4px 10px',
              borderRadius: 6,
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── MAIN CONTENT (CARDS GRID OR TABLE) ── */}
      <div style={{ padding: '20px 24px' }}>
        {error && (
          <div role="alert" data-keep-color style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', marginBottom: 16, borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', fontSize: 13, fontWeight: 600 }}>
            <AlertCircle size={16} />
            <span style={{ flex: 1 }}>{error}</span>
            <button type="button" className="erp-btn" onClick={fetchOrders}>Coba lagi</button>
          </div>
        )}
        {filteredOrders.length === 0 ? (
          <div style={{
            background: 'var(--surface, #ffffff)',
            borderRadius: 12,
            padding: '60px 20px',
            textAlign: 'center',
            border: '1px solid var(--border, #e2e8f0)',
            color: '#94a3b8'
          }}>
            <ShoppingBag size={36} style={{ margin: '0 auto 12px auto', color: '#cbd5e1' }} />
            <h3 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-main, #0f172a)' }}>
              {loading ? 'Memuat order...' : error ? 'Order tidak bisa dimuat' : 'Tidak Ada Pesanan Ditemukan'}
            </h3>
            <p style={{ fontSize: 12, margin: 0 }}>
              {!loading && !error && (orders.length ? 'Coba ganti filter atau kata kunci pencarian.' : 'Belum ada order restoran.')}
            </p>
          </div>
        ) : viewMode === 'cards' ? (
          /* CARDS GRID: 3-column responsive grid matching exact screenshot card design */
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
            gap: 16
          }}>
            {filteredOrders.map(ord => {
              const typeStyle = getOrderTypeStyle(ord.order_type);

              return (
                <div
                  key={ord.id}
                  style={{
                    background: 'var(--surface, #ffffff)',
                    border: '1px solid var(--border, #e2e8f0)',
                    borderRadius: 12,
                    padding: '14px 16px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {/* Top Row: Type Box + Details (Time/Price, Title/Badges, Items) */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    {/* Order Type Badge Box */}
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      minWidth: 54,
                      paddingTop: 2
                    }}>
                      <div style={{
                        width: 44,
                        height: 44,
                        borderRadius: 10,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: typeStyle.bg,
                        color: typeStyle.color,
                        border: `1px solid ${typeStyle.border}`
                      }}>
                        {getOrderTypeIcon(ord.order_type)}
                      </div>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-sub, #475569)' }}>
                        {ORDER_TYPE_LABELS[ord.order_type]}
                      </span>
                    </div>

                    {/* Details Block (3 clean rows) */}
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {/* Row 1: Time on left, Price on right */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                        <span style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 500 }}>{formatServerTime(ord.created_at)}</span>
                        <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main, #1e293b)' }}>
                          {formatRupiah(ord.total_amount)}
                        </span>
                      </div>

                      {/* Row 2: Title on left, Status Badges on right */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, flexWrap: 'wrap', width: '100%' }}>
                        <span style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: 'var(--text-main, #1e293b)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {ord.order_number} - {ord.customer_name}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            padding: '2px 7px',
                            borderRadius: 5,
                            backgroundColor: '#eff6ff',
                            border: '1px solid #bfdbfe',
                            color: '#2563eb',
                            fontSize: 10.5,
                            fontWeight: 700
                          }}>
                            {statusLabel(ord)}
                          </span>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '2px 7px',
                            borderRadius: 5,
                            backgroundColor: ord.payment_status === 'paid' ? '#ecfdf5' : '#fef2f2',
                            border: `1px solid ${ord.payment_status === 'paid' ? '#a7f3d0' : '#fecaca'}`,
                            color: ord.payment_status === 'paid' ? '#059669' : '#dc2626',
                            fontSize: 10.5,
                            fontWeight: 700
                          }}>
                            {PAYMENT_STATUS_LABELS[ord.payment_status]}
                          </span>
                          {pendingJournals(ord.postings).length > 0 && (
                            <span title={pendingJournals(ord.postings).map(p => p.error).join(' ')} style={{ padding: '2px 7px', borderRadius: 5, background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', fontSize: 10.5, fontWeight: 700 }}>
                              Jurnal tertunda
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Row 3: Items summary */}
                      <div style={{
                        fontSize: 11.5,
                        color: 'var(--text-sub, #64748b)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {itemsSummary(ord)}
                      </div>
                    </div>
                  </div>

                  {/* Dotted separator line */}
                  <div style={{
                    borderTop: '1px dotted var(--border, #cbd5e1)',
                    margin: '12px 0 10px 0'
                  }} />

                  {/* Actions Row: Eye, Undo, Print, Prepare */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(ord.id)}
                        title="Detail Pesanan"
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          border: '1px solid var(--border, #e2e8f0)',
                          backgroundColor: 'var(--bg, #f1f5f9)',
                          color: 'var(--text-sub, #64748b)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer'
                        }}
                      >
                        <Eye size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => print(ord)}
                        title="Cetak tagihan atau struk"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          height: 32,
                          padding: '0 11px',
                          borderRadius: 8,
                          border: '1px solid var(--border, #e2e8f0)',
                          backgroundColor: 'var(--bg, #f1f5f9)',
                          color: 'var(--text-main, #475569)',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <Printer size={13} />
                        <span>Print</span>
                      </button>
                    </div>

                    {ord.kitchen_status === 'hold' ? (
                      <button type="button" disabled={busy} onClick={() => act(ord, 'recall', 'Order gagal dikirim ke dapur.')} data-keep-color style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 32, padding: '0 14px', borderRadius: 8, border: '1px solid #e9d5ff', backgroundColor: '#f3e8ff', color: '#9333ea', fontSize: 12, fontWeight: 700, cursor: 'pointer', textDecoration: 'none' }}>
                        <ChefHat size={14} />
                        <span>Kirim ke dapur</span>
                      </button>
                    ) : ord.payment_status !== 'paid' && ord.order_status !== 'cancelled' && (
                      <Link href="/restaurant/pos" data-keep-color style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 32, padding: '0 14px', borderRadius: 8, border: '1px solid #e9d5ff', backgroundColor: '#f3e8ff', color: '#9333ea', fontSize: 12, fontWeight: 700, cursor: 'pointer', textDecoration: 'none' }}>
                        <Banknote size={14} />
                        <span>Bayar di POS</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* TABLE VIEW: Standard Data Table */
          <div className="erp-card" style={{ overflow: 'hidden', background: 'var(--surface, #ffffff)', borderRadius: 12 }}>
            <table className="erp-table" style={{ width: '100%', fontSize: 12 }}>
              <thead>
                <tr>
                  <th style={{ width: 150 }}>Nomor Pesanan</th>
                  <th style={{ width: 130 }}>Tipe &amp; Meja</th>
                  <th>Rincian Tamu &amp; Menu</th>
                  <th style={{ width: 130 }}>Status</th>
                  <th style={{ width: 120 }}>Pembayaran</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Total Tagihan</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map(ord => (
                  <tr key={ord.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedId(ord.id)}>
                    <td>
                      <div style={{ fontWeight: 800, color: '#ea580c' }}>{ord.order_number}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-faint, #94a3b8)', marginTop: 2 }}>
                        {formatServerTime(ord.created_at)}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="chip" style={{ fontSize: 10, textTransform: 'capitalize' }}>
                          {ORDER_TYPE_LABELS[ord.order_type]}
                        </span>
                        {ord.table_number && (
                          <span style={{ fontWeight: 700, fontSize: 11 }}>{ord.table_number}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{ord.customer_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub, #64748b)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 360 }}>
                        {itemsSummary(ord)}
                      </div>
                    </td>
                    <td>
                      <span style={{
                        display: 'inline-block',
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 4,
                        textTransform: 'uppercase',
                        background: '#eff6ff',
                        color: '#2563eb'
                      }}>
                        {statusLabel(ord)}
                      </span>
                    </td>
                    <td>
                      <span style={{
                        display: 'inline-block',
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 4,
                        textTransform: 'uppercase',
                        background: ord.payment_status === 'paid' ? '#ecfdf5' : '#fef2f2',
                        color: ord.payment_status === 'paid' ? '#059669' : '#dc2626'
                      }}>
                        {PAYMENT_STATUS_LABELS[ord.payment_status]}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 800 }}>
                      {formatRupiah(ord.total_amount)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', gap: 4 }}>
                        <button
                          type="button"
                          className="erp-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(ord.id);
                          }}
                          style={{ padding: '3px 8px', height: 26, fontSize: 11 }}
                        >
                          <Eye size={12} />
                        </button>
                        <button
                          type="button"
                          className="erp-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            print(ord);
                          }}
                          style={{ padding: '3px 8px', height: 26, fontSize: 11 }}
                        >
                          <Printer size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          busy={busy}
          onSend={() => act(selectedOrder, 'recall', 'Order gagal dikirim ke dapur.')}
          onCancel={() => { if (window.confirm(`Batalkan order ${selectedOrder.order_number}?`)) void act(selectedOrder, 'cancel', 'Order gagal dibatalkan.'); }}
          onPrint={() => print(selectedOrder)}
          onClose={() => setSelectedId('')}
        />
      )}
    </div>
  );
}
