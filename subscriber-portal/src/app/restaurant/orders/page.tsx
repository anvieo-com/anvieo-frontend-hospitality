'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  ShoppingBag, Search, Filter, RefreshCw, Eye, Printer, X,
  CheckCircle2, Clock, AlertTriangle, ChevronRight, DollarSign,
  Utensils, User, Calendar, FileText, Ban, ArrowUpRight,
  Truck, Store, ChefHat, Check, RotateCcw, LayoutGrid, List,
  SlidersHorizontal, Receipt
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface OrderItem {
  id: string;
  order_number: string;
  table_number?: string;
  order_type: 'dine_in' | 'takeaway' | 'delivery' | 'pickup' | 'drive_thru' | 'pre_order' | 'catering';
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'served' | 'completed' | 'cancelled' | 'voided';
  payment_status: 'unpaid' | 'paid' | 'partially_paid' | 'refunded';
  guest_name?: string;
  guest_count: number;
  subtotal: number;
  discount_amount: number;
  service_charge: number;
  tax_amount: number;
  grand_total: number;
  created_at: string;
  time: string;
  created_by_name?: string;
  items_summary?: string;
  notes?: string;
  car_plate?: string;
  car_description?: string;
  scheduled_at?: string;
}

const MOCK_ORDERS: OrderItem[] = [
  {
    id: 'ao-1',
    order_number: '#412',
    order_type: 'takeaway',
    status: 'confirmed',
    payment_status: 'paid',
    guest_name: 'Hettie Wyman',
    guest_count: 2,
    subtotal: 68.870,
    discount_amount: 0,
    service_charge: 0,
    tax_amount: 10.330,
    grand_total: 79.200,
    time: '04:36 PM',
    created_at: new Date(Date.now() - 15 * 60000).toISOString(),
    created_by_name: 'Cashier 1',
    items_summary: '2 Items: Fried Cauliflower,Harissa Beef'
  },
  {
    id: 'ao-2',
    order_number: '#413',
    order_type: 'delivery',
    status: 'confirmed',
    payment_status: 'paid',
    guest_name: 'Hettie Wyman',
    guest_count: 2,
    subtotal: 68.870,
    discount_amount: 0,
    service_charge: 0,
    tax_amount: 10.330,
    grand_total: 79.200,
    time: '04:20 PM',
    created_at: new Date(Date.now() - 30 * 60000).toISOString(),
    created_by_name: 'Cashier 1',
    items_summary: '2 Items: Spicy Lentil Soup,Grilled Chicken Burger'
  },
  {
    id: 'ao-3',
    order_number: '#409',
    order_type: 'pickup',
    status: 'preparing',
    payment_status: 'paid',
    guest_name: 'Sarah Jenkins',
    guest_count: 1,
    subtotal: 53.757,
    discount_amount: 0,
    service_charge: 0,
    tax_amount: 8.064,
    grand_total: 61.821,
    time: '03:45 PM',
    created_at: new Date(Date.now() - 65 * 60000).toISOString(),
    created_by_name: 'Cashier 2',
    items_summary: '2x Spicy Lentil Soup, 2x Chicken Burger'
  },
  {
    id: 'ao-4',
    order_number: '#410',
    order_type: 'drive_thru',
    status: 'confirmed',
    payment_status: 'paid',
    guest_name: 'Ahmad Fadhil',
    guest_count: 1,
    subtotal: 46.969,
    discount_amount: 0,
    service_charge: 0,
    tax_amount: 7.045,
    grand_total: 54.014,
    time: '03:10 PM',
    created_at: new Date(Date.now() - 100 * 60000).toISOString(),
    created_by_name: 'Cashier 1',
    items_summary: '1x Vanilla Caramel Cake',
    car_plate: 'B 1234 XYZ',
    car_description: 'Toyota Fortuner Putih',
    notes: 'Krim jangan terlalu manis'
  },
  {
    id: 'ao-5',
    order_number: '#411',
    order_type: 'pre_order',
    status: 'confirmed',
    payment_status: 'paid',
    guest_name: 'Budi Santoso',
    guest_count: 2,
    subtotal: 78.290,
    discount_amount: 0,
    service_charge: 0,
    tax_amount: 11.744,
    grand_total: 90.034,
    time: '02:30 PM',
    created_at: new Date(Date.now() - 140 * 60000).toISOString(),
    created_by_name: 'Cashier 2',
    items_summary: '1x Strawberry Sundae, 1x Vanilla Cupcakes',
    scheduled_at: '2026-11-25 01:19 AM',
    notes: 'Mohon siapkan lilin ulang tahun'
  },
  {
    id: 'ao-6',
    order_number: '#408',
    order_type: 'catering',
    status: 'ready',
    payment_status: 'paid',
    guest_name: 'PT Mitra Sukses (Catering)',
    guest_count: 15,
    subtotal: 461.869,
    discount_amount: 0,
    service_charge: 0,
    tax_amount: 69.280,
    grand_total: 531.149,
    time: '01:15 PM',
    created_at: new Date(Date.now() - 215 * 60000).toISOString(),
    created_by_name: 'Manager Resto',
    items_summary: '7 Items: Strawberry Scoop, Vanilla Berries Cake, Vanilla Caramel Cake',
    scheduled_at: '2026-11-25 10:00 AM',
    notes: 'Pengiriman ke Gedung Graha lantai 5'
  },
  {
    id: 'ao-7',
    order_number: '#407',
    table_number: 'T-04',
    order_type: 'dine_in',
    status: 'preparing',
    payment_status: 'unpaid',
    guest_name: 'Bpk. Hendra Wijaya',
    guest_count: 3,
    subtotal: 40.843,
    discount_amount: 0,
    service_charge: 0,
    tax_amount: 6.126,
    grand_total: 46.969,
    time: '12:45 PM',
    created_at: new Date(Date.now() - 245 * 60000).toISOString(),
    created_by_name: 'Dewi Ayu (Waiter)',
    items_summary: '1x Vanilla Caramel Cake, 2x Es Teh Manis'
  }
];

export default function RestaurantOrdersPage() {
  const [orders, setOrders] = useState<OrderItem[]>(MOCK_ORDERS);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [ordersSubTab, setOrdersSubTab] = useState<'active' | 'upcoming'>('active');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedOrder, setSelectedOrder] = useState<OrderItem | null>(null);
  const [currency, setCurrency] = useState<string>('JOD');
  const [printModalOrder, setPrintModalOrder] = useState<OrderItem | null>(null);

  // Sync Currency from organization profile
  useEffect(() => {
    api.get('/organization/profile')
      .then((res: any) => {
        if (res?.currency) {
          setCurrency(res.currency);
        }
      })
      .catch(() => {});
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/restaurant/orders?limit=100');
      if (res && Array.isArray(res.data) && res.data.length > 0) {
        setOrders(res.data);
      } else if (Array.isArray(res) && res.length > 0) {
        setOrders(res);
      }
    } catch {
      // Keep mock orders on error
    } finally {
      setLoading(false);
    }
  }, []);

  const formatPrice = useCallback((val?: number | null) => {
    if (val === undefined || val === null || isNaN(val)) return '-';
    if (currency === 'IDR' || currency === 'Rp') {
      return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
    }
    if (currency === 'USD') {
      return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `${currency} ${val.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`;
  }, [currency]);

  const filteredOrders = useMemo(() => {
    return orders.filter(item => {
      // Subtab filter: upcoming is pre_order / catering with future schedule
      if (ordersSubTab === 'upcoming') {
        if (item.order_type !== 'pre_order' && item.order_type !== 'catering') return false;
      }
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (typeFilter !== 'all' && item.order_type !== typeFilter) return false;
      if (!search.trim()) return true;

      const q = search.toLowerCase();
      return (
        item.order_number.toLowerCase().includes(q) ||
        (item.table_number && item.table_number.toLowerCase().includes(q)) ||
        (item.guest_name && item.guest_name.toLowerCase().includes(q)) ||
        (item.created_by_name && item.created_by_name.toLowerCase().includes(q)) ||
        (item.items_summary && item.items_summary.toLowerCase().includes(q))
      );
    });
  }, [orders, ordersSubTab, statusFilter, typeFilter, search]);

  const handleAdvanceStatus = (orderId: string, currentStatus: string) => {
    const nextStatusMap: Record<string, 'pending' | 'confirmed' | 'preparing' | 'ready' | 'served' | 'completed'> = {
      pending: 'confirmed',
      confirmed: 'preparing',
      preparing: 'ready',
      ready: 'completed'
    };
    const nextStatus = nextStatusMap[currentStatus] || 'completed';
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
  };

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

  const getOrderTypeLabel = (type: string) => {
    switch (type) {
      case 'delivery': return 'Delivery';
      case 'pickup': return 'Pick-up';
      case 'drive_thru': return 'Drive-Thru';
      case 'pre_order': return 'Pre-Order';
      case 'catering': return 'Catering';
      case 'dine_in': return 'Dine-In';
      default: return 'Takeaway';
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
            <h1 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Daftar Pesanan Resto (Active &amp; Upcoming Orders)</h1>
            <p style={{ fontSize: 11.5, color: 'var(--text-sub, #64748b)', margin: '2px 0 0 0' }}>
              Pusat kendali siklus transaksi pesanan restoran (Takeaway, Delivery, Drive-Thru, Pre-Order, Catering &amp; Dine-In)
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
            onClick={() => setOrdersSubTab('active')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 16px',
              borderRadius: '8px 8px 0 0',
              border: 'none',
              borderBottom: ordersSubTab === 'active' ? '3px solid #ea580c' : '3px solid transparent',
              background: ordersSubTab === 'active' ? 'rgba(234, 88, 12, 0.08)' : 'transparent',
              color: ordersSubTab === 'active' ? '#ea580c' : 'var(--text-sub, #64748b)',
              fontWeight: 800,
              fontSize: 13,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <FileText size={15} color={ordersSubTab === 'active' ? '#ea580c' : '#64748b'} />
            <span>Active Orders</span>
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
            <span>Upcoming Orders</span>
          </button>
        </div>

        {/* Search & Order Type Filters */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 10 }}>
          <div style={{ position: 'relative', width: 260 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Search by order number.."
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

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '0 12px',
            height: 34,
            borderRadius: 8,
            border: '1px solid #fed7aa',
            background: '#fff7ed',
            color: '#ea580c',
            fontSize: 12,
            fontWeight: 700
          }}>
            <SlidersHorizontal size={13} />
            <span>Filters</span>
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
          { id: 'confirmed', label: 'Confirmed' },
          { id: 'preparing', label: 'Preparing' },
          { id: 'ready', label: 'Ready' },
          { id: 'completed', label: 'Completed' }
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
              Tidak Ada Pesanan Ditemukan
            </h3>
            <p style={{ fontSize: 12, margin: 0 }}>
              Coba ganti filter tipe pesanan atau kata kunci pencarian.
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
                        {getOrderTypeLabel(ord.order_type)}
                      </span>
                    </div>

                    {/* Details Block (3 clean rows) */}
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {/* Row 1: Time on left, Price on right */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                        <span style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 500 }}>{ord.time}</span>
                        <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main, #1e293b)' }}>
                          {formatPrice(ord.grand_total)}
                        </span>
                      </div>

                      {/* Row 2: Title on left, Status Badges on right */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%' }}>
                        <span style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: 'var(--text-main, #1e293b)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {ord.order_number} - {ord.guest_name}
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
                            <Check size={11} strokeWidth={3} /> Confirmed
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
                            {ord.payment_status === 'paid' ? 'Paid' : 'Unpaid'}
                          </span>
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
                        {ord.items_summary}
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
                        onClick={() => setSelectedOrder(ord)}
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
                        onClick={() => alert(`Pengembalian / Undo pesanan ${ord.order_number}`)}
                        title="Undo Pesanan"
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
                        <RotateCcw size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setPrintModalOrder(ord)}
                        title="Print Struk / KDS Slip"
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

                    <button
                      type="button"
                      onClick={() => handleAdvanceStatus(ord.id, ord.status)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        height: 32,
                        padding: '0 14px',
                        borderRadius: 8,
                        border: '1px solid #e9d5ff',
                        backgroundColor: '#f3e8ff',
                        color: '#9333ea',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      <ChefHat size={14} />
                      <span>{ord.status === 'preparing' ? 'Mark Ready' : ord.status === 'ready' ? 'Complete' : 'Prepare'}</span>
                    </button>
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
                  <tr key={ord.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedOrder(ord)}>
                    <td>
                      <div style={{ fontWeight: 800, color: '#ea580c' }}>{ord.order_number}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-faint, #94a3b8)', marginTop: 2 }}>
                        {ord.time}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="chip" style={{ fontSize: 10, textTransform: 'capitalize' }}>
                          {getOrderTypeLabel(ord.order_type)}
                        </span>
                        {ord.table_number && (
                          <span style={{ fontWeight: 700, fontSize: 11 }}>{ord.table_number}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{ord.guest_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub, #64748b)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 360 }}>
                        {ord.items_summary}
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
                        {ord.status}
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
                        {ord.payment_status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 800 }}>
                      {formatPrice(ord.grand_total)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', gap: 4 }}>
                        <button
                          type="button"
                          className="erp-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedOrder(ord);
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
                            setPrintModalOrder(ord);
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

      {/* ── ORDER DETAIL DRAWER / MODAL ── */}
      {selectedOrder && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.4)',
          zIndex: 9999,
          display: 'flex',
          justifyContent: 'flex-end'
        }} onClick={() => setSelectedOrder(null)}>
          <div style={{
            width: '100%',
            maxWidth: 480,
            background: 'var(--surface, #ffffff)',
            height: '100%',
            padding: 24,
            boxShadow: '-4px 0 20px rgba(0,0,0,0.15)',
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border, #e2e8f0)', paddingBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>Detail Pesanan</h2>
                <div style={{ fontSize: 13, color: '#ea580c', fontWeight: 800, marginTop: 2 }}>
                  {selectedOrder.order_number} &bull; {getOrderTypeLabel(selectedOrder.order_type)}
                </div>
              </div>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setSelectedOrder(null)}
                style={{ padding: 6, height: 28, width: 28 }}
              >
                <X size={14} />
              </button>
            </div>

            <div style={{ padding: '16px 0', display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub, #64748b)' }}>Tipe Pesanan:</span>
                <span style={{ fontWeight: 700 }}>{getOrderTypeLabel(selectedOrder.order_type)} {selectedOrder.table_number ? `(${selectedOrder.table_number})` : ''}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub, #64748b)' }}>Pelanggan:</span>
                <span style={{ fontWeight: 700 }}>{selectedOrder.guest_name || 'Walk-In'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub, #64748b)' }}>Waktu Order:</span>
                <span>{selectedOrder.time}</span>
              </div>

              {selectedOrder.car_plate && (
                <div style={{ display: 'flex', justifyContent: 'space-between', background: '#fff7ed', padding: '6px 10px', borderRadius: 6 }}>
                  <span style={{ color: '#ea580c', fontWeight: 700 }}>Plat Nomor Mobil:</span>
                  <span style={{ fontWeight: 800 }}>{selectedOrder.car_plate} ({selectedOrder.car_description})</span>
                </div>
              )}

              {selectedOrder.scheduled_at && (
                <div style={{ display: 'flex', justifyContent: 'space-between', background: '#eff6ff', padding: '6px 10px', borderRadius: 6 }}>
                  <span style={{ color: '#2563eb', fontWeight: 700 }}>Jadwal Pengambilan:</span>
                  <span style={{ fontWeight: 800 }}>{selectedOrder.scheduled_at}</span>
                </div>
              )}

              {selectedOrder.notes && (
                <div style={{ background: 'var(--bg, #f8fafc)', padding: 10, borderRadius: 6 }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-sub, #64748b)', marginBottom: 2 }}>Catatan Khusus:</div>
                  <div>{selectedOrder.notes}</div>
                </div>
              )}

              <div style={{ borderTop: '1px dashed var(--border, #e2e8f0)', paddingTop: 14, marginTop: 4 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Item Menu Terpesan:</div>
                <div style={{ background: 'var(--bg, #f8fafc)', padding: 12, borderRadius: 8, lineHeight: 1.6, fontWeight: 600 }}>
                  {selectedOrder.items_summary}
                </div>
              </div>

              {/* Price Breakdown: Subtotal, VAT 15%, Grand Total */}
              <div style={{ borderTop: '1px dashed var(--border, #e2e8f0)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-sub, #64748b)' }}>Subtotal:</span>
                  <span style={{ fontWeight: 600 }}>{formatPrice(selectedOrder.subtotal)}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    <span style={{ fontWeight: 600 }}>VAT 15%</span>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>Global tax · Added to price · 15%</div>
                  </div>
                  <span style={{ fontWeight: 600 }}>{formatPrice(selectedOrder.tax_amount)}</span>
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 16,
                  fontWeight: 900,
                  color: '#ea580c',
                  borderTop: '1px solid var(--border, #e2e8f0)',
                  paddingTop: 10,
                  marginTop: 4
                }}>
                  <span>Total Tagihan:</span>
                  <span>{formatPrice(selectedOrder.grand_total)}</span>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 'auto', paddingTop: 20, display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  setPrintModalOrder(selectedOrder);
                }}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, height: 38 }}
              >
                <Printer size={14} />
                <span>Print Struk</span>
              </button>

              <Link
                href="/restaurant/pos"
                className="erp-btn erp-btn-primary"
                style={{
                  flex: 1.2,
                  textAlign: 'center',
                  textDecoration: 'none',
                  height: 38,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#ea580c',
                  borderColor: '#ea580c',
                  color: '#fff',
                  fontWeight: 700
                }}
              >
                Buka di POS
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ── PRINT MODAL SIMULATION ── */}
      {printModalOrder && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }} onClick={() => setPrintModalOrder(null)}>
          <div style={{
            background: '#ffffff',
            color: '#1e293b',
            padding: 24,
            borderRadius: 12,
            maxWidth: 380,
            width: '90%',
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ textAlign: 'center', borderBottom: '1px dashed #cbd5e1', paddingBottom: 12, marginBottom: 12 }}>
              <Receipt size={28} style={{ margin: '0 auto 6px auto', color: '#ea580c' }} />
              <h3 style={{ fontSize: 15, fontWeight: 900, margin: 0 }}>STRUK KASIR / KITCHEN SLIP</h3>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                {printModalOrder.order_number} &bull; {getOrderTypeLabel(printModalOrder.order_type)}
              </div>
            </div>

            <div style={{ fontSize: 12, lineHeight: 1.6, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Pelanggan:</span>
                <span style={{ fontWeight: 700 }}>{printModalOrder.guest_name}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Waktu:</span>
                <span>{printModalOrder.time}</span>
              </div>
              <div style={{ borderTop: '1px dashed #e2e8f0', margin: '8px 0', paddingTop: 8 }}>
                <span style={{ fontWeight: 700 }}>Item Pesanan:</span>
                <div style={{ color: '#475569', fontSize: 11.5, marginTop: 4 }}>
                  {printModalOrder.items_summary}
                </div>
              </div>
              <div style={{ borderTop: '1px dashed #e2e8f0', margin: '8px 0', paddingTop: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>{formatPrice(printModalOrder.subtotal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>VAT 15%:</span>
                  <span>{formatPrice(printModalOrder.tax_amount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 14, color: '#ea580c', marginTop: 4 }}>
                  <span>Total ({currency}):</span>
                  <span>{formatPrice(printModalOrder.grand_total)}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="erp-btn"
                style={{ flex: 1 }}
                onClick={() => setPrintModalOrder(null)}
              >
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                style={{ flex: 1, background: '#ea580c', borderColor: '#ea580c', color: '#fff', fontWeight: 700 }}
                onClick={() => {
                  window.print();
                  setPrintModalOrder(null);
                }}
              >
                Cetak Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
