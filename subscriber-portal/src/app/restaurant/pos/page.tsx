'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, Banknote, Calendar, CalendarClock, Check, CheckCircle2, ChefHat,
  ChevronDown, ChevronLeft, ChevronUp, ClipboardList, Clock, Eye, FileText, Flame, Grid, Landmark, LayoutGrid, List,
  MapPin, Minus, Monitor, Moon, Package, Pencil, Plus, Printer, RotateCcw, Search, ShoppingBag, SlidersHorizontal,
  Store, Sun, Table, Tag, Ticket, Trash2, Truck, User, UserCheck, Users, Utensils, Wallet, X,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { dataApi as api } from '@/lib/dataApi';
import { apiErrorMessage } from '@/lib/api';
import { cookieHelper } from '@/lib/cookieHelper';
import type { BranchLike } from '@/lib/branchHierarchy';
import {
  formatRupiah, formatServerTime, itemsSummary, JournalPosting, KITCHEN_LABELS, ORDER_TYPE_LABELS, OrderType, PAYMENT_STATUS_LABELS,
  PB1_PERCENT, pendingJournals, previewTotals, printOrder, RestaurantOrder, SERVICE_PERCENT,
} from '@/lib/restaurant';
import JournalNotice from './JournalNotice';
import OrderDetailModal from './OrderDetailModal';
import PaymentModal, { PaymentInput } from './PaymentModal';
import PosSelect2 from './PosSelect2';
import ProductModal, { CartLine, OptionGroup, PosProduct } from './ProductModal';
import ProductThumb, { CategoryIcon } from './ProductThumb';
import ShiftModal, { PosRegister, PosSession } from './ShiftModal';
import './pos.css';

type PosOrderType = Extract<OrderType, 'dine_in' | 'takeaway' | 'pickup' | 'drive_thru' | 'pre_order' | 'catering'>;

interface TenantInfo {
  name: string;
  logo_url?: string;
  logo_base64?: string;
}

interface UserInfo {
  allowed_branches?: BranchLike[];
  active_branch_id?: string;
}

interface Category {
  id: string;
  name: string;
}

interface PosTable {
  id: string;
  table_number: string;
  capacity: number;
  status: string;
  floor_name: string | null;
  zone_name: string | null;
}

const ORDER_TABS: { id: PosOrderType; icon: typeof Store }[] = [
  { id: 'dine_in', icon: Utensils }, { id: 'takeaway', icon: ShoppingBag }, { id: 'pickup', icon: Package },
  { id: 'drive_thru', icon: Store }, { id: 'pre_order', icon: CalendarClock }, { id: 'catering', icon: Users },
];

const TABLE_STATUS: Record<string, { label: string; className: string }> = {
  available: { label: 'Kosong', className: 'erp-pos-table-status-available' },
  occupied: { label: 'Terisi', className: 'erp-pos-table-status-occupied' },
  billed: { label: 'Tagihan', className: 'erp-pos-table-status-occupied' },
  reserved: { label: 'Dipesan', className: 'erp-pos-table-status-reserved' },
  cleaning: { label: 'Dibersihkan', className: 'erp-pos-table-status-cleaning' },
  out_of_order: { label: 'Rusak', className: 'erp-pos-table-status-merged' },
};

/** `purpose` menentukan akun lawan jurnalnya; tanpa itu kasnya masuk akun yang menunggu klasifikasi. */
const CASH_REASONS = [
  { id: 'Pay-Out', icon: ArrowUpDown }, { id: 'Tip-Out', icon: UserCheck }, { id: 'Refund', icon: RotateCcw },
  { id: 'Cash Drop', icon: Landmark }, { id: 'Correction', icon: Pencil },
];

const EMPTY_DETAILS = { pax: 1, notes: '', carPlate: '', carDescription: '', scheduledAt: '' };
const EMPTY_CASH = { direction: 'out' as 'in' | 'out', reason: 'Pay-Out', amount: '', reference: '', notes: '' };
const FIELD_LABEL: React.CSSProperties = { fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' };
const PAYMENT_HOLD = 'Menunggu pembayaran';
const REFRESH_MS = 15000;

const lineUnitPrice = (line: CartLine) => line.product.base_price + line.modifiers.reduce((sum, m) => sum + m.price, 0);

export default function PosTerminalPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [isClosing, setIsClosing] = useState(false);

  // Identitas usaha dan cabang
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [user, setUser] = useState<UserInfo>({});
  const [branches, setBranches] = useState<BranchLike[]>([]);
  const [branchId, setBranchId] = useState('');

  // Data dari server
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<PosProduct[]>([]);
  const [optionGroups, setOptionGroups] = useState<OptionGroup[]>([]);
  const [registers, setRegisters] = useState<PosRegister[]>([]);
  const [session, setSession] = useState<PosSession | null>(null);
  const [tables, setTables] = useState<PosTable[]>([]);
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [refreshError, setRefreshError] = useState('');

  // Order yang sedang disusun
  const [cart, setCart] = useState<CartLine[]>([]);
  const [orderType, setOrderType] = useState<PosOrderType>('takeaway');
  const [tableId, setTableId] = useState('');
  const [customer, setCustomer] = useState({ name: '', phone: '' });
  const [details, setDetails] = useState(EMPTY_DETAILS);
  const [discount, setDiscount] = useState({ percent: 0, reason: '' });
  const draft = useRef({ body: '', key: '' });

  // Tampilan
  const [registerId, setRegisterId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [taxExpanded, setTaxExpanded] = useState(true);
  const [rightTab, setRightTab] = useState<'tables' | 'orders' | 'cash'>('tables');
  const [zone, setZone] = useState('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [tableView, setTableView] = useState<'grid' | 'list'>('grid');
  const [ordersTab, setOrdersTab] = useState<'active' | 'upcoming'>('active');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('all');
  const [cash, setCash] = useState(EMPTY_CASH);
  const [cashPostings, setCashPostings] = useState<JournalPosting[]>([]);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Dialog
  const [productDialog, setProductDialog] = useState<{ product: PosProduct; index?: number } | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [discountDraft, setDiscountDraft] = useState({ percent: '', reason: '' });
  const [shiftOpen, setShiftOpen] = useState(false);
  const [tableDialogId, setTableDialogId] = useState('');
  const [orderDialogId, setOrderDialogId] = useState('');
  const [payment, setPayment] = useState<{ order: RestaurantOrder | null } | null>(null);
  const [receipt, setReceipt] = useState<{ order: RestaurantOrder; invoiceNumber: string } | null>(null);

  const showToast = (message: string) => {
    setError('');
    setToast(message);
    setTimeout(() => setToast(current => (current === message ? '' : current)), 3500);
  };

  useEffect(() => {
    const applyUser = (next: UserInfo) => {
      setUser(next);
      if (next.allowed_branches?.length) setBranches(next.allowed_branches);
      setBranchId(prev => prev || cookieHelper.get('active_branch_id') || next.active_branch_id || next.allowed_branches?.[0]?.id || '');
    };
    try {
      const cachedTenant = localStorage.getItem('anvieo_cached_tenant');
      if (cachedTenant) setTenant(JSON.parse(cachedTenant));
      const cachedUser = cookieHelper.get('user');
      if (cachedUser) applyUser(JSON.parse(cachedUser));
    } catch { /* cache rusak: tunggu jawaban server */ }
    api.get('/workspace/config').then(config => {
      if (config?.tenant) setTenant(config.tenant);
      if (config?.user) applyUser(config.user);
    }).catch(e => setError(apiErrorMessage(e, 'Gagal memuat data cabang.')));
  }, []);

  const loadMaster = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [cats, prods, options, regs, current] = await Promise.all([
        api.get('/restaurant/categories'), api.get('/restaurant/products'), api.get('/restaurant/options'),
        api.get('/restaurant/registers'), api.get('/restaurant/sessions/current'),
      ]);
      setCategories(cats.data);
      setProducts(prods.data);
      setOptionGroups(options.data);
      setRegisters(regs.data);
      setSession(current.data);
      if (current.data) setRegisterId(current.data.register_id);
    } catch (e) {
      setLoadError(apiErrorMessage(e, 'Menu dan mesin kasir gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [active, allTables] = await Promise.all([
        api.get('/restaurant/orders?active=true&limit=200'), api.get('/restaurant/tables'),
      ]);
      setOrders(active.data);
      setTables(allTables.data);
      setRefreshError('');
    } catch (e) {
      setRefreshError(apiErrorMessage(e, 'Daftar meja dan order gagal diperbarui.'));
    }
  }, []);

  const refreshShift = useCallback(async () => {
    try {
      const [current, regs] = await Promise.all([api.get('/restaurant/sessions/current'), api.get('/restaurant/registers')]);
      setSession(current.data);
      setRegisters(regs.data);
    } catch (e) {
      setRefreshError(apiErrorMessage(e, 'Status shift gagal diperbarui.'));
    }
  }, []);

  useEffect(() => { void loadMaster(); }, [loadMaster]);
  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  // Mesin kasir milik cabang yang tidak dikenal tetap ditampilkan supaya tidak hilang diam-diam.
  const branchRegisters = useMemo(() => registers.filter(r =>
    !r.branch_id || r.branch_id === branchId || !branches.some(b => String(b.id) === r.branch_id)), [registers, branches, branchId]);
  const activeRegisterId = branchRegisters.some(r => r.id === registerId) || session
    ? registerId
    : (branchRegisters.find(r => !r.open_session) || branchRegisters[0])?.id || '';

  const branch = branches.find(b => String(b.id) === branchId);
  const outlet = { name: tenant?.name || '', branch: branch?.name };

  const categoryName = useCallback((id: string | null) => categories.find(c => c.id === id)?.name, [categories]);
  const filteredProducts = products.filter(p =>
    (categoryId === 'all' || p.category_id === categoryId) && p.name.toLowerCase().includes(searchQuery.trim().toLowerCase()));

  const table = tables.find(t => t.id === tableId);
  const zones = [...new Set(tables.map(t => t.zone_name || t.floor_name).filter(Boolean))] as string[];
  const filteredTables = tables.filter(t =>
    (zone === 'all' || (t.zone_name || t.floor_name) === zone) && (!onlyAvailable || t.status === 'available'));
  const tableOrders = (id: string) => orders.filter(o => o.table_id === id);

  const isUpcoming = (order: RestaurantOrder) =>
    Boolean(order.metadata_json?.scheduled_at && new Date(order.metadata_json.scheduled_at) > new Date());
  const filteredOrders = orders.filter(order => {
    if (isUpcoming(order) !== (ordersTab === 'upcoming')) return false;
    if (orderFilter === 'unpaid' && order.payment_status === 'paid') return false;
    if (orderFilter === 'hold' && order.kitchen_status !== 'hold') return false;
    if (orderFilter === 'journal' && pendingJournals(order.postings).length === 0) return false;
    const query = orderSearch.trim().toLowerCase();
    return !query || [order.order_number, order.customer_name, order.table_number, itemsSummary(order)]
      .some(text => text?.toLowerCase().includes(query));
  });
  const unpaidCount = orders.filter(o => o.payment_status !== 'paid').length;

  const totals = useMemo(() => previewTotals(
    cart.reduce((sum, line) => sum + lineUnitPrice(line) * line.quantity, 0), discount.percent), [cart, discount.percent]);

  // Layar pelanggan di tab lain
  useEffect(() => {
    const payload = {
      cart: cart.map(line => ({
        product_id: line.product.id,
        name: line.product.name,
        image_url: line.product.image_url || undefined,
        quantity: line.quantity,
        unit_price: lineUnitPrice(line),
        total: lineUnitPrice(line) * line.quantity,
        selected_modifiers: line.modifiers.map(m => m.value),
      })),
      orderType,
      subtotal: totals.subtotal,
      discountAmount: totals.discount,
      appliedDiscount: discount.percent
        ? { id: 'manual', name: `${discount.percent}%`, type: 'percent', value: discount.percent, label: discount.reason }
        : null,
      pb1Tax: totals.service + totals.tax,
      grandTotal: totals.total,
      selectedCustomer: customer.name,
      tenant,
      branch: branch?.name,
      currency: 'IDR',
      timestamp: Date.now(),
    };
    try {
      localStorage.setItem('pos_customer_display_payload', JSON.stringify(payload));
      const channel = new BroadcastChannel('pos_customer_display');
      channel.postMessage(payload);
      channel.close();
    } catch { /* layar pelanggan opsional */ }
  }, [cart, orderType, totals, discount, customer.name, tenant, branch]);

  // ── Menyusun order ──────────────────────────────────────────
  const saveLine = (choice: Pick<CartLine, 'modifiers' | 'note'>) => {
    if (!productDialog) return;
    const { product, index } = productDialog;
    const same = (line: CartLine) => line.product.id === product.id && line.note === choice.note
      && JSON.stringify(line.modifiers) === JSON.stringify(choice.modifiers);
    setCart(prev => {
      if (index !== undefined) return prev.map((line, i) => (i === index ? { ...line, ...choice } : line));
      return prev.some(same)
        ? prev.map(line => (same(line) ? { ...line, quantity: line.quantity + 1 } : line))
        : [...prev, { product, quantity: 1, ...choice }];
    });
    setProductDialog(null);
  };

  const changeQuantity = (index: number, delta: number) => setCart(prev => prev
    .map((line, i) => (i === index ? { ...line, quantity: line.quantity + delta } : line))
    .filter(line => line.quantity > 0));

  const selectOrderType = (type: PosOrderType) => {
    setOrderType(type);
    if (type === 'dine_in') {
      if (!tableId) setRightTab('tables');
      return;
    }
    setTableId('');
    if (type === 'drive_thru' || type === 'pre_order' || type === 'catering') setDetailsOpen(true);
  };

  const resetDraft = () => {
    setCart([]);
    setTableId('');
    setOrderType('takeaway');
    setCustomer({ name: '', phone: '' });
    setDetails(EMPTY_DETAILS);
    setDiscount({ percent: 0, reason: '' });
    draft.current = { body: '', key: '' };
  };

  const draftProblem = cart.length === 0 ? 'Pilih menu dulu.'
    : orderType === 'dine_in' && !tableId ? 'Pilih meja untuk order Dine-In.'
    : (orderType === 'pre_order' || orderType === 'catering') && !details.scheduledAt ? 'Isi jadwal di Order Details.'
    : '';

  /** Simpan order ke server. Pengiriman ulang isi yang sama memakai kunci yang sama, jadi tidak dobel. */
  const createOrder = async (holdReason?: string): Promise<RestaurantOrder> => {
    const payload = {
      branch_id: session?.branch_id ? undefined : branchId || undefined,
      session_id: session?.id,
      table_id: tableId || undefined,
      order_type: orderType,
      pax: details.pax,
      customer_name: customer.name.trim() || undefined,
      customer_phone: customer.phone.trim() || undefined,
      notes: details.notes.trim() || undefined,
      discount_percentage: discount.percent,
      discount_reason: discount.percent ? discount.reason : undefined,
      hold_reason: holdReason,
      scheduled_at: details.scheduledAt || undefined,
      car_plate: orderType === 'drive_thru' ? details.carPlate.trim() || undefined : undefined,
      car_description: orderType === 'drive_thru' ? details.carDescription.trim() || undefined : undefined,
      items: cart.map(line => ({
        product_id: line.product.id,
        quantity: line.quantity,
        special_notes: line.note || undefined,
        modifiers: line.modifiers.map(m => ({ option_group_name: m.group, option_value_name: m.value })),
      })),
    };
    const body = JSON.stringify(payload);
    if (draft.current.body !== body) {
      draft.current = { body, key: `pos-${Date.now()}-${Math.random().toString(36).slice(2, 12)}` };
    }
    const res = await api.post('/restaurant/orders', { ...payload, idempotency_key: draft.current.key });
    resetDraft();
    return res.data;
  };

  /** Jalankan satu aksi ke server; penolakan server tampil di baris peringatan. */
  const run = async (fallback: string, action: () => Promise<string>) => {
    setBusy(true);
    setError('');
    try {
      showToast(await action());
    } catch (e) {
      setError(apiErrorMessage(e, fallback));
    } finally {
      setBusy(false);
      void refresh();
    }
  };

  const submitOrder = (holdReason?: string) => {
    if (draftProblem) return setError(draftProblem);
    void run('Order gagal disimpan.', async () => {
      const order = await createOrder(holdReason);
      setRightTab('orders');
      return holdReason ? `${order.order_number} ditahan.` : `${order.order_number} dikirim ke dapur.`;
    });
  };

  // ── Pembayaran ──────────────────────────────────────────────
  const openPayment = (order: RestaurantOrder | null) => {
    if (!order && draftProblem) return setError(draftProblem);
    setError('');
    setOrderDialogId('');
    setTableDialogId('');
    if (!session) {
      setShiftOpen(true);
      return setError('Buka shift kasir dulu sebelum menerima pembayaran.');
    }
    setPayment({ order });
  };

  const pay = async (payments: PaymentInput[]) => {
    try {
      let order = payment?.order || null;
      if (!order) {
        const expected = totals.total;
        order = await createOrder(PAYMENT_HOLD);
        setPayment({ order });
        if (order.total_amount !== expected) {
          throw new Error(`Total menurut server ${formatRupiah(order.total_amount)}, bukan ${formatRupiah(expected)}. Periksa nominalnya, lalu bayar lagi.`);
        }
      }
      const res = await api.post(`/restaurant/orders/${order.id}/pay`, { payments });
      setPayment(null);
      setReceipt({ order: res.order, invoiceNumber: res.data.invoice_number });
      void refreshShift();
    } finally {
      void refresh();
    }
  };

  // ── Order dan meja yang sudah tersimpan ─────────────────────
  const sendHeld = (order: RestaurantOrder) => run('Order gagal dikirim ke dapur.', async () => {
    await api.post(`/restaurant/orders/${order.id}/recall`, {});
    return `${order.order_number} dikirim ke dapur.`;
  });

  const cancelOrder = (order: RestaurantOrder) => {
    if (!window.confirm(`Batalkan order ${order.order_number}?`)) return;
    void run('Order gagal dibatalkan.', async () => {
      await api.post(`/restaurant/orders/${order.id}/cancel`, {});
      setOrderDialogId('');
      return `${order.order_number} dibatalkan.`;
    });
  };

  const setTableStatus = (target: PosTable, status: string) => run('Status meja gagal diubah.', async () => {
    await api.patch(`/restaurant/tables/${target.id}/status`, { status });
    return `${target.table_number}: ${TABLE_STATUS[status].label}.`;
  });

  const chooseTable = (target: PosTable) => {
    setTableId(target.id);
    setOrderType('dine_in');
    setTableDialogId('');
  };

  // ── Kas laci ────────────────────────────────────────────────
  const saveCash = () => {
    if (!session) {
      setShiftOpen(true);
      return setError('Buka shift kasir dulu sebelum mencatat kas.');
    }
    if (!(Number(cash.amount) > 0)) return setError('Isi nominal kas.');
    void run('Kas gagal disimpan.', async () => {
      const res = await api.post(`/restaurant/sessions/${session.id}/cash-movements`, {
        movement_type: cash.direction === 'in' ? 'cash_in' : 'cash_out',
        amount: Number(cash.amount),
        reason: cash.reason,
        purpose: cash.reason === 'Cash Drop' ? 'transfer' : cash.reason === 'Pay-Out' && cash.direction === 'out' ? 'expense' : undefined,
        notes: [cash.reference.trim() && `Ref: ${cash.reference.trim()}`, cash.notes.trim()].filter(Boolean).join(' · ') || undefined,
      });
      setCashPostings(res.postings);
      setCash({ ...EMPTY_CASH, direction: cash.direction, reason: cash.reason });
      await refreshShift();
      return `Kas ${cash.direction === 'in' ? 'masuk' : 'keluar'} ${formatRupiah(res.data.amount)} tersimpan.`;
    });
  };

  const tableDialog = tables.find(t => t.id === tableDialogId);
  const orderDialog = orders.find(o => o.id === orderDialogId);
  const message = loadError || error || refreshError;

  return (
    <div data-keep-color className={`erp-restaurant-pos ${isClosing ? 'erp-pos-slider-closing' : ''}`}>
      <header className="erp-pos-top-nav">
        <div className="erp-pos-top-left">
          <button
            type="button"
            onClick={() => { setIsClosing(true); setTimeout(() => router.push('/restaurant'), 280); }}
            className="erp-pos-back-btn-icon-only"
            title="Kembali ke Dashboard Resto"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>

          <div className="erp-pos-header-dropdown-group">
            <PosSelect2
              value={branchId}
              onChange={id => { setBranchId(id); cookieHelper.set('active_branch_id', id, 7); }}
              options={branches.map(b => ({ value: String(b.id), label: b.name || String(b.id), icon: <Store size={14} className="erp-pos-text-accent" /> }))}
              placeholder="Cabang..."
              searchPlaceholder="Cari cabang..."
              minWidth={160}
              disabled={Boolean(session)}
            />
            <PosSelect2
              value={activeRegisterId}
              onChange={setRegisterId}
              options={(session ? registers : branchRegisters).map(r => ({ value: r.id, label: r.name, icon: <Monitor size={14} className="erp-pos-text-accent" /> }))}
              placeholder="Mesin kasir..."
              searchPlaceholder="Cari mesin kasir..."
              minWidth={180}
              disabled={Boolean(session)}
            />
            <button
              type="button"
              onClick={() => setShiftOpen(true)}
              disabled={loading || Boolean(loadError)}
              className={`erp-pos-filter-btn-pill erp-pos-shift-btn ${session ? 'erp-pos-text-success' : 'erp-pos-text-danger'}`}
              title={session ? `Shift ${session.session_number}` : 'Shift belum dibuka'}
            >
              <Clock size={13} />
              <span>{session ? 'Tutup Shift' : 'Buka Shift'}</span>
            </button>
          </div>
        </div>

        <div className="erp-pos-top-right">
          {toast && <div className="erp-pos-toast-success" role="status"><CheckCircle2 size={13} />{toast}</div>}
          <div className="erp-pos-cart-counter-pill">
            <span>
              <ShoppingBag size={13} style={{ display: 'inline', marginRight: 4, verticalAlign: '-2px' }} />
              {cart.reduce((sum, line) => sum + line.quantity, 0)} Items
            </span>
          </div>
          <button type="button" onClick={toggleTheme} className="erp-pos-theme-toggle-btn" title={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}>
            {theme === 'dark' ? <Sun size={17} color="#fbbf24" /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {message && (
        <div role="alert" className="erp-pos-error-banner erp-pos-text-danger">
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1 }}>{message}</span>
          {(loadError || (!error && refreshError)) && (
            <button type="button" onClick={() => { void loadMaster(); void refresh(); }} className="erp-pos-filter-btn-pill">Coba lagi</button>
          )}
          {!loadError && error && (
            <button type="button" onClick={() => setError('')} className="erp-pos-modal-close-btn" title="Tutup pesan"><X size={15} /></button>
          )}
        </div>
      )}

      <div className="erp-pos-content-main-three-cols" style={message ? { height: 'auto', minHeight: 0 } : undefined}>
        {/* KOLOM 1: MENU */}
        <section className="erp-pos-col-left">
          <div className="erp-pos-menu-search-box">
            <Search size={16} className="erp-pos-text-muted" />
            <input type="text" placeholder="Cari menu..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="erp-pos-menu-search-input" />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} title="Hapus pencarian" style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}><X size={14} /></button>
            )}
          </div>

          <div className="erp-pos-category-scroll">
            {[{ id: 'all', name: 'Semua' }, ...categories].map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={`erp-pos-category-card-btn ${categoryId === cat.id ? 'erp-pos-category-card-btn-active' : ''}`}
              >
                <CategoryIcon name={cat.id === 'all' ? undefined : cat.name} />
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          <div className="erp-pos-product-grid">
            {filteredProducts.length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
                {loading ? 'Memuat menu...' : loadError ? 'Menu tidak bisa dimuat.' : products.length ? 'Menu tidak ditemukan.' : 'Belum ada menu di master produk restoran.'}
              </div>
            )}
            {filteredProducts.map(product => (
              <button
                key={product.id}
                type="button"
                className="erp-pos-product-card"
                disabled={!product.is_available}
                onClick={() => setProductDialog({ product })}
                style={{ textAlign: 'left', font: 'inherit', opacity: product.is_available ? 1 : 0.5 }}
              >
                <span className="erp-pos-card-top-row">
                  <span className="erp-pos-card-img-thumb">
                    <ProductThumb src={product.image_url} name={product.name} category={categoryName(product.category_id)} className="erp-pos-card-img-photo" size={20} />
                  </span>
                </span>
                <span className="erp-pos-product-title">{product.name}</span>
                <span className="erp-pos-card-bottom-row">
                  <span className="erp-pos-price-col"><span className="erp-pos-current-price">{formatRupiah(product.base_price)}</span></span>
                  {product.is_available
                    ? <span className="erp-pos-add-btn-circle"><Plus size={16} strokeWidth={3} /></span>
                    : <span style={{ fontSize: 11, fontWeight: 700 }}>Habis</span>}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* KOLOM 2: KERANJANG */}
        <section className="erp-pos-col-center">
          <div className="erp-pos-center-order-type-tabs">
            {ORDER_TABS.map(({ id, icon: Icon }) => (
              <button key={id} type="button" onClick={() => selectOrderType(id)} className={`erp-pos-center-type-tab-btn ${orderType === id ? 'erp-pos-center-type-tab-btn-active' : ''}`}>
                <Icon size={14} />
                <span>{id === 'dine_in' && table ? `Meja ${table.table_number}` : ORDER_TYPE_LABELS[id]}</span>
              </button>
            ))}
          </div>

          <div className="erp-pos-customer-select-container">
            <div className="erp-pos-customer-select-row" style={{ cursor: 'default' }}>
              <div className="erp-pos-customer-select-left" style={{ width: '100%' }}>
                <div className="erp-pos-customer-avatar-circle" style={{ flexShrink: 0 }}><User size={18} /></div>
                <label className="erp-pos-customer-select-info" style={{ flex: 1.3, minWidth: 0 }}>
                  <span className="erp-pos-customer-label">Pelanggan</span>
                  <input type="text" placeholder="Nama (opsional)" value={customer.name} onChange={e => setCustomer(prev => ({ ...prev, name: e.target.value }))} className="erp-pos-customer-name" />
                </label>
                <label className="erp-pos-customer-select-info" style={{ flex: 1, minWidth: 0 }}>
                  <span className="erp-pos-customer-label">No. HP</span>
                  <input type="tel" placeholder="Opsional" value={customer.phone} onChange={e => setCustomer(prev => ({ ...prev, phone: e.target.value }))} className="erp-pos-customer-name" />
                </label>
              </div>
            </div>
          </div>

          <div className="erp-pos-center-cart-list">
            {cart.length === 0 ? (
              <div className="erp-pos-empty-cart-container">
                <div className="erp-pos-empty-bowl-icon"><Utensils size={26} /></div>
                <h4 className="erp-pos-empty-cart-title">Belum ada pesanan</h4>
                <p className="erp-pos-empty-cart-sub">Pilih menu di sebelah kiri.</p>
              </div>
            ) : cart.map((line, index) => (
              <div key={index} className="erp-pos-cart-card-item">
                <div className="erp-pos-cart-product-thumb-wrap">
                  <ProductThumb src={line.product.image_url} name={line.product.name} category={categoryName(line.product.category_id)} size={24} />
                </div>
                <div className="erp-pos-cart-card-center">
                  <h4 className="erp-pos-cart-card-name">{line.product.name}</h4>
                  <button type="button" className="erp-pos-btn-edit-options" onClick={() => setProductDialog({ product: line.product, index })}>
                    <SlidersHorizontal size={12} className="erp-pos-text-accent" />
                    <span>Ubah pilihan</span>
                  </button>
                  {(line.modifiers.length > 0 || line.note) && (
                    <div className="erp-pos-cart-item-modifiers">{[...line.modifiers.map(m => m.value), line.note].filter(Boolean).join(' · ')}</div>
                  )}
                  <div className="erp-pos-cart-card-price-unit">{formatRupiah(lineUnitPrice(line))} × {line.quantity}</div>
                </div>
                <div className="erp-pos-cart-card-right">
                  <div className="erp-pos-cart-card-total">{formatRupiah(lineUnitPrice(line) * line.quantity)}</div>
                  <div className="erp-pos-cart-card-actions-row">
                    <div className="erp-pos-cart-stepper-pill">
                      <button type="button" onClick={() => changeQuantity(index, -1)} className="erp-pos-cart-stepper-btn" title="Kurangi"><Minus size={13} strokeWidth={2.5} /></button>
                      <span className="erp-pos-cart-stepper-value">{line.quantity}</span>
                      <button type="button" onClick={() => changeQuantity(index, 1)} className="erp-pos-cart-stepper-btn-plus" title="Tambah"><Plus size={13} strokeWidth={2.5} /></button>
                    </div>
                    <button type="button" onClick={() => changeQuantity(index, -line.quantity)} className="erp-pos-cart-trash-btn" title="Hapus menu"><Trash2 size={16} strokeWidth={1.8} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="erp-pos-center-sticky-bottom-area">
            <div className="erp-pos-center-middle-action-row">
              <button type="button" className="erp-pos-btn-order-details" onClick={() => setDetailsOpen(true)}>
                <LayoutGrid size={15} />
                <span>Order Details</span>
              </button>
              <button
                type="button"
                className={`erp-pos-btn-discount-voucher ${discount.percent ? 'erp-pos-btn-discount-voucher-active' : ''}`}
                onClick={() => {
                  setDiscountDraft({ percent: discount.percent ? String(discount.percent) : '', reason: discount.reason });
                  setDiscountOpen(true);
                }}
              >
                <Ticket size={15} />
                <span>{discount.percent ? `Diskon ${discount.percent}%` : 'Diskon'}</span>
              </button>
            </div>

            <div className="erp-pos-center-summary-box">
              <div className="erp-pos-center-subtotal-row" onClick={() => setTaxExpanded(v => !v)} title="Tampilkan atau sembunyikan rincian">
                <span><FileText size={15} className="erp-pos-text-muted" /> Subtotal</span>
                <span>
                  {formatRupiah(totals.subtotal)}
                  {taxExpanded ? <ChevronUp size={15} className="erp-pos-text-muted" /> : <ChevronDown size={15} className="erp-pos-text-muted" />}
                </span>
              </div>
              {totals.discount > 0 && (
                <div className="erp-pos-summary-discount-row">
                  <div className="erp-pos-summary-discount-left">
                    <Tag size={14} className="erp-pos-text-accent" />
                    <span>Diskon {discount.percent}% ({discount.reason})</span>
                    <button type="button" onClick={() => setDiscount({ percent: 0, reason: '' })} className="erp-pos-btn-remove-discount-summary" title="Hapus diskon"><X size={12} /></button>
                  </div>
                  <div className="erp-pos-summary-discount-amount">-{formatRupiah(totals.discount)}</div>
                </div>
              )}
              {taxExpanded && (
                <>
                  <div className="erp-pos-summary-tax-row">
                    <div className="erp-pos-tax-title">Service {SERVICE_PERCENT}%</div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{formatRupiah(totals.service)}</div>
                  </div>
                  <div className="erp-pos-summary-tax-row">
                    <div className="erp-pos-tax-title">PB1 {PB1_PERCENT}%</div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{formatRupiah(totals.tax)}</div>
                  </div>
                </>
              )}
              <hr className="erp-pos-summary-dotted-line" />
              <div className="erp-pos-center-total-row">
                <span className="erp-pos-center-total-text">Total</span>
                <span className="erp-pos-center-total-amount">{formatRupiah(totals.total)}</span>
              </div>
            </div>

            <div className="erp-pos-center-bottom-action-grid">
              <div className="erp-pos-cancel-hold-col">
                <button type="button" onClick={resetDraft} className="erp-pos-btn-cancel-order" title="Kosongkan pesanan yang sedang disusun">
                  <Trash2 size={14} strokeWidth={1.8} />
                  <span>Kosongkan</span>
                </button>
                <button type="button" disabled={busy} onClick={() => submitOrder('Ditahan kasir')} className="erp-pos-btn-hold-order" title="Simpan order tanpa mengirim ke dapur">
                  <Clock size={14} strokeWidth={1.8} />
                  <span>Hold Order</span>
                </button>
              </div>
              <button type="button" disabled={busy} onClick={() => submitOrder()} className="erp-pos-btn-send-to-kitchen" title="Kirim ke dapur, bayar nanti">
                <div className="erp-pos-chef-hat-badge"><ChefHat size={18} className="erp-pos-text-accent" strokeWidth={1.8} /></div>
                <span>Send to Kitchen</span>
              </button>
              <button type="button" disabled={busy || cart.length === 0} onClick={() => openPayment(null)} className="erp-pos-btn-pay-and-fire" title="Terima pembayaran, lalu kirim ke dapur">
                <div className="erp-pos-flame-badge"><Flame size={20} color="#ffffff" fill="rgba(255,255,255,0.2)" strokeWidth={2} /></div>
                <span>Pay & Fire</span>
              </button>
            </div>
          </div>
        </section>

        {/* KOLOM 3: MEJA, ORDER, KAS */}
        <section className="erp-pos-col-right">
          <div className="erp-pos-right-tabs-row">
            {([['tables', 'Tables', Table], ['orders', `Orders${orders.length ? ` (${orders.length})` : ''}`, ClipboardList], ['cash', 'Cash Movement', Wallet]] as const).map(([id, label, Icon]) => (
              <button key={id} type="button" onClick={() => setRightTab(id)} className={`erp-pos-right-tab-btn ${rightTab === id ? 'erp-pos-right-tab-btn-active' : ''}`}>
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="erp-pos-right-scrollable-content">
            {rightTab === 'tables' && (
              <>
                <div className="erp-pos-tables-toolbar">
                  <PosSelect2
                    value={zone}
                    onChange={setZone}
                    options={[{ value: 'all', label: 'Semua zona' }, ...zones.map(name => ({ value: name, label: name }))]}
                    icon={<MapPin size={13} className="erp-pos-text-accent" />}
                    placeholder="Zona..."
                    searchPlaceholder="Cari zona..."
                    minWidth={135}
                  />
                  <button type="button" aria-pressed={onlyAvailable} className="erp-pos-filter-btn-pill" onClick={() => setOnlyAvailable(v => !v)}>
                    <SlidersHorizontal size={13} />
                    <span>Kosong saja</span>
                  </button>
                  <div className="erp-pos-layout-toggle-pill">
                    <button type="button" onClick={() => setTableView('grid')} className={`erp-pos-layout-toggle-btn ${tableView === 'grid' ? 'erp-pos-layout-toggle-btn-active' : ''}`} title="Kotak"><Grid size={13} /></button>
                    <button type="button" onClick={() => setTableView('list')} className={`erp-pos-layout-toggle-btn ${tableView === 'list' ? 'erp-pos-layout-toggle-btn-active' : ''}`} title="Daftar"><List size={13} /></button>
                  </div>
                </div>

                <div className="erp-pos-tables-main-area">
                  {filteredTables.length === 0 ? (
                    <div className="erp-pos-table-empty-area">
                      <div className="erp-pos-table-alert-circle-icon"><AlertCircle size={28} strokeWidth={2} /></div>
                      <h4 className="erp-pos-table-empty-title">{refreshError ? 'Meja tidak bisa dimuat' : 'Tidak ada meja'}</h4>
                      <p className="erp-pos-table-empty-sub">{tables.length ? 'Tidak ada meja yang cocok dengan filter.' : 'Belum ada meja yang terdaftar.'}</p>
                    </div>
                  ) : (
                    <div className={tableView === 'grid' ? 'erp-pos-tables-grid-display' : 'erp-pos-orders-cards-list'}>
                      {filteredTables.map(tbl => (
                        <div
                          key={tbl.id}
                          role="button"
                          tabIndex={0}
                          className={`erp-pos-table-mini-card ${TABLE_STATUS[tbl.status]?.className || ''}`}
                          data-selected={tbl.id === tableId || undefined}
                          onClick={() => setTableDialogId(tbl.id)}
                          onKeyDown={e => { if (e.key === 'Enter') setTableDialogId(tbl.id); }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 900, fontSize: 15 }}>{tbl.table_number}</span>
                            <span style={{ fontSize: 10, fontWeight: 800 }}>{TABLE_STATUS[tbl.status]?.label || tbl.status}</span>
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                            <div>{tbl.zone_name || tbl.floor_name || '-'}</div>
                            <div>{tbl.capacity} Pax</div>
                            {tableOrders(tbl.id).map(o => (
                              <div key={o.id} className="erp-pos-text-accent" style={{ fontWeight: 700 }}>{formatRupiah(o.total_amount)} · {PAYMENT_STATUS_LABELS[o.payment_status]}</div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {rightTab === 'orders' && (
              <>
                <div className="erp-pos-orders-sub-tabs-row">
                  {([['active', 'Order Aktif', FileText], ['upcoming', 'Terjadwal', Calendar]] as const).map(([id, label, Icon]) => (
                    <button key={id} type="button" onClick={() => setOrdersTab(id)} className={`erp-pos-orders-sub-tab-btn ${ordersTab === id ? 'erp-pos-orders-sub-tab-btn-active' : ''}`}>
                      <Icon size={15} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                <div className="erp-pos-orders-search-filter-row">
                  <div className="erp-pos-orders-search-input-wrap">
                    <Search size={14} className="erp-pos-text-muted" />
                    <input type="text" placeholder="Cari nomor, nama, meja..." value={orderSearch} onChange={e => setOrderSearch(e.target.value)} className="erp-pos-orders-search-input" />
                  </div>
                  <PosSelect2
                    value={orderFilter}
                    onChange={setOrderFilter}
                    options={[
                      { value: 'all', label: 'Semua' }, { value: 'unpaid', label: 'Belum lunas' },
                      { value: 'hold', label: 'Ditahan' }, { value: 'journal', label: 'Jurnal tertunda' },
                    ]}
                    icon={<SlidersHorizontal size={13} />}
                    placeholder="Filter"
                    searchPlaceholder="Cari filter..."
                    minWidth={120}
                  />
                </div>

                <div className="erp-pos-orders-cards-list">
                  {filteredOrders.length === 0 && (
                    <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
                      {refreshError ? 'Order tidak bisa dimuat.' : 'Tidak ada order di daftar ini.'}
                    </div>
                  )}
                  {filteredOrders.map(order => {
                    const TypeIcon = order.order_type === 'delivery' ? Truck : order.order_type === 'dine_in' ? Utensils : ShoppingBag;
                    return (
                      <div key={order.id} className="erp-pos-order-card-item">
                        <div className="erp-pos-order-card-top-row">
                          <div className="erp-pos-order-type-badge-box">
                            <div className={`erp-pos-order-type-icon-wrap ${order.order_type === 'dine_in' ? 'erp-pos-order-type-dine-in' : 'erp-pos-order-type-takeaway'}`}><TypeIcon size={20} /></div>
                            <span className="erp-pos-order-type-label">{order.table_number || ORDER_TYPE_LABELS[order.order_type]}</span>
                          </div>
                          <div className="erp-pos-order-card-details-block">
                            <div className="erp-pos-order-card-row-one">
                              <span className="erp-pos-order-card-time">
                                {ordersTab === 'upcoming'
                                  ? new Date(order.metadata_json!.scheduled_at!).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
                                  : formatServerTime(order.created_at)}
                              </span>
                              <span className="erp-pos-order-card-price">{formatRupiah(order.total_amount)}</span>
                            </div>
                            <div className="erp-pos-order-card-row-two" style={{ flexWrap: 'wrap' }}>
                              <span className="erp-pos-order-card-title">{order.order_number} - {order.customer_name}</span>
                              <div className="erp-pos-order-card-badges">
                                {order.kitchen_status && <span className="erp-pos-badge-confirmed">{KITCHEN_LABELS[order.kitchen_status]}</span>}
                                <span className={order.payment_status === 'paid' ? 'erp-pos-badge-paid' : 'erp-pos-badge-unpaid'}>{PAYMENT_STATUS_LABELS[order.payment_status]}</span>
                                {pendingJournals(order.postings).length > 0 && (
                                  <span className="erp-pos-badge-unpaid" title={pendingJournals(order.postings).map(p => p.error).join(' ')}>Jurnal tertunda</span>
                                )}
                              </div>
                            </div>
                            <div className="erp-pos-order-card-items">{itemsSummary(order)}</div>
                          </div>
                        </div>
                        <hr className="erp-pos-order-card-divider" />
                        <div className="erp-pos-order-card-actions-row">
                          <div className="erp-pos-order-card-left-actions">
                            <button type="button" className="erp-pos-order-square-btn" title="Rincian order" onClick={() => setOrderDialogId(order.id)}><Eye size={14} /></button>
                            <button type="button" className="erp-pos-order-print-btn" onClick={() => printOrder(order, outlet)}><Printer size={13} /><span>Cetak</span></button>
                            {order.kitchen_status === 'hold' && (
                              <button type="button" disabled={busy} className="erp-pos-order-print-btn" onClick={() => sendHeld(order)}><ChefHat size={13} /><span>Ke dapur</span></button>
                            )}
                          </div>
                          {order.payment_status !== 'paid' && (
                            <button type="button" className="erp-pos-order-prepare-btn" onClick={() => openPayment(order)}><Banknote size={14} /><span>Bayar</span></button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {rightTab === 'cash' && (
              <div className="erp-pos-cash-form-card">
                {session ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, fontSize: 12 }}>
                    <div><div style={FIELD_LABEL}>Modal awal shift</div><strong>{formatRupiah(session.opening_cash)}</strong></div>
                    <div><div style={FIELD_LABEL}>Kas masuk</div><strong>{formatRupiah(session.total_cash_in)}</strong></div>
                    <div><div style={FIELD_LABEL}>Kas keluar</div><strong>{formatRupiah(session.total_cash_out)}</strong></div>
                  </div>
                ) : <div className="erp-pos-text-warning" style={{ fontSize: 12.5, fontWeight: 600 }}>Shift belum dibuka.</div>}
                <JournalNotice postings={cashPostings} />

                <div className="erp-pos-cash-form-row">
                  <span className="erp-pos-cash-form-label">Arah</span>
                  <div className="erp-pos-cash-direction-toggle">
                    <button type="button" onClick={() => setCash(prev => ({ ...prev, direction: 'in' }))} className={`erp-pos-cash-dir-btn ${cash.direction === 'in' ? 'erp-pos-cash-dir-btn-active' : ''}`}><ArrowUp size={13} /><span>Masuk</span></button>
                    <button type="button" onClick={() => setCash(prev => ({ ...prev, direction: 'out' }))} className={`erp-pos-cash-dir-btn ${cash.direction === 'out' ? 'erp-pos-cash-dir-btn-active' : ''}`}><ArrowDown size={13} /><span>Keluar</span></button>
                  </div>
                </div>

                <div className="erp-pos-cash-form-row">
                  <span className="erp-pos-cash-form-label">Alasan</span>
                  <div className="erp-pos-cash-reasons-grid">
                    {CASH_REASONS.map(({ id, icon: Icon }) => (
                      <button key={id} type="button" onClick={() => setCash(prev => ({ ...prev, reason: id }))} className={`erp-pos-cash-reason-chip ${cash.reason === id ? 'erp-pos-cash-reason-chip-active' : ''}`}>
                        <Icon size={12} />
                        <span>{id}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className="erp-pos-cash-form-row">
                  <span className="erp-pos-cash-form-label">Nominal</span>
                  <div className="erp-pos-cash-amount-input-wrap">
                    <input type="number" min={0} placeholder="0" value={cash.amount} onChange={e => setCash(prev => ({ ...prev, amount: e.target.value }))} className="erp-pos-cash-amount-input" />
                    <span className="erp-pos-cash-amount-suffix">Rp</span>
                  </div>
                </label>
                <label className="erp-pos-cash-form-row">
                  <span className="erp-pos-cash-form-label">Referensi</span>
                  <input type="text" value={cash.reference} onChange={e => setCash(prev => ({ ...prev, reference: e.target.value }))} className="erp-pos-cash-text-input" />
                </label>
                <label className="erp-pos-cash-form-row">
                  <span className="erp-pos-cash-form-label">Catatan</span>
                  <textarea rows={3} value={cash.notes} onChange={e => setCash(prev => ({ ...prev, notes: e.target.value }))} className="erp-pos-cash-textarea" />
                </label>
                <hr className="erp-pos-cash-form-divider" />
                <div className="erp-pos-cash-form-actions-row">
                  <button type="button" onClick={() => setCash(EMPTY_CASH)} className="erp-pos-cash-cancel-btn">Batal</button>
                  <button type="button" disabled={busy} onClick={saveCash} className="erp-pos-cash-submit-btn"><Check size={14} strokeWidth={2.5} /><span>Simpan</span></button>
                </div>
              </div>
            )}
          </div>

          <div className="erp-pos-tables-bottom-cards-grid">
            <button type="button" className="erp-pos-bottom-action-card erp-pos-card-table-details" onClick={() => (tableId ? setTableDialogId(tableId) : setRightTab('tables'))}>
              <ClipboardList size={18} strokeWidth={1.8} />
              <span>{table ? `Meja ${table.table_number}` : 'Pilih Meja'}</span>
            </button>
            <button type="button" disabled={loading || Boolean(loadError)} className="erp-pos-bottom-action-card erp-pos-card-assign-waiter" onClick={() => setShiftOpen(true)}>
              <Clock size={18} strokeWidth={1.8} />
              <span>{session ? 'Tutup Shift' : 'Buka Shift'}</span>
            </button>
            <button type="button" className="erp-pos-bottom-action-card erp-pos-card-cash-movement" onClick={() => setRightTab('cash')}>
              <Wallet size={18} strokeWidth={1.8} />
              <span>Cash Movement</span>
            </button>
            <button type="button" className="erp-pos-bottom-action-card erp-pos-card-customer-viewer" onClick={() => window.open('/restaurant/customer-display', '_blank')}>
              <Monitor size={18} strokeWidth={1.8} />
              <span>Customer Viewer</span>
            </button>
          </div>
        </section>
      </div>

      {/* DIALOG */}
      {tableDialog && (
        <div className="erp-pos-modal-backdrop">
          <div className="erp-pos-modal-dialog" role="dialog" aria-label={`Meja ${tableDialog.table_number}`} style={{ width: 460, height: 'auto' }}>
            <div className="erp-pos-modal-header">
              <h3 className="erp-pos-modal-title"><Table size={18} className="erp-pos-text-accent" /> {tableDialog.table_number} — {TABLE_STATUS[tableDialog.status]?.label || tableDialog.status}</h3>
              <button type="button" onClick={() => setTableDialogId('')} className="erp-pos-modal-close-btn" title="Tutup"><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto' }}>
              <div className="erp-pos-table-detail-grid">
                <div><span style={FIELD_LABEL}>Lantai</span><div style={{ fontWeight: 700 }}>{tableDialog.floor_name || '-'}</div></div>
                <div><span style={FIELD_LABEL}>Zona</span><div style={{ fontWeight: 700 }}>{tableDialog.zone_name || '-'}</div></div>
                <div><span style={FIELD_LABEL}>Kapasitas</span><div style={{ fontWeight: 700 }}>{tableDialog.capacity} Pax</div></div>
              </div>
              {tableOrders(tableDialog.id).length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 12 }}>Tidak ada order aktif di meja ini.</div>
              )}
              {tableOrders(tableDialog.id).map(order => (
                <button
                  key={order.id}
                  type="button"
                  className="erp-pos-table-detail-order-box"
                  style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
                  onClick={() => { setTableDialogId(''); setOrderDialogId(order.id); }}
                >
                  <div>
                    <div style={{ fontWeight: 800 }}>{order.order_number}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{itemsSummary(order)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="erp-pos-text-accent" style={{ fontWeight: 800 }}>{formatRupiah(order.total_amount)}</div>
                    <span style={{ fontSize: 10, fontWeight: 700 }}>{PAYMENT_STATUS_LABELS[order.payment_status]}</span>
                  </div>
                </button>
              ))}
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {['occupied', 'billed'].includes(tableDialog.status) && (
                  <button type="button" disabled={busy} className="erp-pos-order-print-btn" onClick={() => setTableStatus(tableDialog, 'cleaning')}>Tamu pulang, bersihkan</button>
                )}
                {['cleaning', 'reserved', 'out_of_order'].includes(tableDialog.status) && (
                  <button type="button" disabled={busy} className="erp-pos-order-print-btn" onClick={() => setTableStatus(tableDialog, 'available')}>Siap dipakai</button>
                )}
                {tableDialog.status !== 'out_of_order' && (
                  <button type="button" className="erp-pos-order-prepare-btn" onClick={() => chooseTable(tableDialog)}><Plus size={14} /> Order untuk meja ini</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {productDialog && (
        <ProductModal
          product={productDialog.product}
          category={categoryName(productDialog.product.category_id)}
          groups={optionGroups.filter(group => group.product_ids.includes(productDialog.product.id))}
          initial={productDialog.index === undefined ? undefined : cart[productDialog.index]}
          onConfirm={saveLine}
          onClose={() => setProductDialog(null)}
        />
      )}

      {detailsOpen && (
        <div className="erp-pos-modal-backdrop">
          <div className="erp-pos-order-details-dialog" role="dialog" aria-label="Rincian pesanan">
            <div className="erp-pos-modal-header">
              <h3 className="erp-pos-modal-title"><LayoutGrid size={18} className="erp-pos-text-accent" /> Order Details — {ORDER_TYPE_LABELS[orderType]}</h3>
              <button type="button" onClick={() => setDetailsOpen(false)} className="erp-pos-modal-close-btn" title="Tutup"><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {orderType === 'drive_thru' && (
                <>
                  <label><span style={FIELD_LABEL}>Plat nomor</span><input type="text" value={details.carPlate} onChange={e => setDetails(prev => ({ ...prev, carPlate: e.target.value }))} className="erp-pos-dialog-input-field" /></label>
                  <label><span style={FIELD_LABEL}>Ciri kendaraan</span><input type="text" value={details.carDescription} onChange={e => setDetails(prev => ({ ...prev, carDescription: e.target.value }))} className="erp-pos-dialog-input-field" /></label>
                </>
              )}
              {['pickup', 'pre_order', 'catering'].includes(orderType) && (
                <label><span style={FIELD_LABEL}>Jadwal{orderType === 'pickup' ? ' (opsional)' : ''}</span><input type="datetime-local" value={details.scheduledAt} onChange={e => setDetails(prev => ({ ...prev, scheduledAt: e.target.value }))} className="erp-pos-dialog-input-field" /></label>
              )}
              <label><span style={FIELD_LABEL}>Jumlah tamu</span><input type="number" min={1} value={details.pax} onChange={e => setDetails(prev => ({ ...prev, pax: Math.max(1, Math.floor(Number(e.target.value)) || 1) }))} className="erp-pos-dialog-input-field" /></label>
              <label><span style={FIELD_LABEL}>Catatan order</span><textarea rows={3} value={details.notes} onChange={e => setDetails(prev => ({ ...prev, notes: e.target.value }))} className="erp-pos-dialog-textarea-field" /></label>
              <button type="button" onClick={() => setDetailsOpen(false)} className="erp-pos-btn-apply-discount">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {discountOpen && (
        <div className="erp-pos-modal-backdrop">
          <div className="erp-pos-order-details-dialog" role="dialog" aria-label="Diskon" style={{ width: 400 }}>
            <div className="erp-pos-modal-header">
              <h3 className="erp-pos-modal-title"><Ticket size={18} className="erp-pos-text-accent" /> Diskon</h3>
              <button type="button" onClick={() => setDiscountOpen(false)} className="erp-pos-modal-close-btn" title="Tutup"><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label><span style={FIELD_LABEL}>Persen dari subtotal</span><input type="number" min={0} max={100} value={discountDraft.percent} onChange={e => setDiscountDraft(prev => ({ ...prev, percent: e.target.value }))} className="erp-pos-dialog-input-field" autoFocus /></label>
              <label><span style={FIELD_LABEL}>Alasan</span><input type="text" placeholder="Mis. promo tamu hotel" value={discountDraft.reason} onChange={e => setDiscountDraft(prev => ({ ...prev, reason: e.target.value }))} className="erp-pos-dialog-input-field" /></label>
              <button
                type="button"
                disabled={!(Number(discountDraft.percent) > 0 && Number(discountDraft.percent) <= 100 && discountDraft.reason.trim())}
                onClick={() => { setDiscount({ percent: Number(discountDraft.percent), reason: discountDraft.reason.trim() }); setDiscountOpen(false); }}
                className="erp-pos-btn-apply-discount"
                style={{ opacity: Number(discountDraft.percent) > 0 && discountDraft.reason.trim() ? 1 : 0.5 }}
              >
                Pakai diskon
              </button>
            </div>
          </div>
        </div>
      )}

      {orderDialog && (
        <OrderDetailModal
          order={orderDialog}
          busy={busy}
          onPay={() => openPayment(orderDialog)}
          onSend={() => sendHeld(orderDialog)}
          onCancel={() => cancelOrder(orderDialog)}
          onPrint={() => printOrder(orderDialog, outlet)}
          onClose={() => setOrderDialogId('')}
        />
      )}

      {payment && (
        <PaymentModal
          title={payment.order ? `Bayar ${payment.order.order_number}` : 'Pembayaran'}
          due={payment.order ? payment.order.total_amount - payment.order.paid_amount : totals.total}
          onPay={pay}
          onClose={() => setPayment(null)}
        />
      )}

      {receipt && (
        <OrderDetailModal
          order={receipt.order}
          invoiceNumber={receipt.invoiceNumber}
          onPrint={() => printOrder(receipt.order, outlet, receipt.invoiceNumber)}
          onClose={() => setReceipt(null)}
        />
      )}

      {shiftOpen && (
        <ShiftModal
          session={session}
          registers={branchRegisters.some(r => r.id === activeRegisterId) ? branchRegisters : registers}
          registerId={activeRegisterId}
          branchId={branchId}
          unpaidCount={unpaidCount}
          onRegisterChange={setRegisterId}
          onChanged={next => {
            setSession(next);
            if (next) setRegisterId(next.register_id);
            setError('');
            void refreshShift();
          }}
          onClose={() => setShiftOpen(false)}
        />
      )}
    </div>
  );
}
