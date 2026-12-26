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
import { resolveWilayah, resolveCabang, BranchLike } from '@/lib/branchHierarchy';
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
import styles from './pos.module.css';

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
  available: { label: 'Kosong', className: styles.tableStatusAvailable },
  occupied: { label: 'Terisi', className: styles.tableStatusOccupied },
  billed: { label: 'Tagihan', className: styles.tableStatusOccupied },
  reserved: { label: 'Dipesan', className: styles.tableStatusReserved },
  cleaning: { label: 'Dibersihkan', className: styles.tableStatusCleaning },
  out_of_order: { label: 'Rusak', className: styles.tableStatusMerged },
};

/** `purpose` menentukan akun lawan jurnalnya; tanpa itu kasnya masuk akun yang menunggu klasifikasi. */
const CASH_REASONS = [
  { id: 'Pay-Out', icon: ArrowUpDown }, { id: 'Tip-Out', icon: UserCheck }, { id: 'Refund', icon: RotateCcw },
  { id: 'Cash Drop', icon: Landmark }, { id: 'Correction', icon: Pencil },
];

const EMPTY_DETAILS = { pax: 1, notes: '', carPlate: '', carDescription: '', scheduledAt: '' };
const EMPTY_CASH = { direction: 'out' as 'in' | 'out', reason: 'Pay-Out', amount: '', reference: '', notes: '' };
const FIELD_LABEL: React.CSSProperties = { fontSize: 11, fontWeight: 700, color: '#64748b' };
const PLAIN_INPUT: React.CSSProperties = { border: 'none', outline: 'none', background: 'transparent', width: '100%', minWidth: 0, color: 'inherit' };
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
  const wilayah = branch ? resolveWilayah(branch).name : '';
  const cabang = branch ? resolveCabang(branch).name : '';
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
      branch_id: session ? undefined : branchId || undefined,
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
    <div data-theme={theme} className={`${styles.sliderOverlay} ${theme === 'dark' ? 'dark' : ''} ${isClosing ? styles.sliderClosing : ''}`}>
      <header className={styles.topNav}>
        <div className={styles.topLeft}>
          <button
            type="button"
            onClick={() => { setIsClosing(true); setTimeout(() => router.push('/restaurant'), 280); }}
            className={styles.backBtnIconOnly}
            title="Kembali ke Dashboard Resto"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>

          <div className={styles.brandingWrap}>
            <img
              src={tenant?.logo_base64 || tenant?.logo_url || (theme === 'dark' ? '/anvieo-dark.png' : '/anvieo-light.png')}
              alt="Logo"
              onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = '/anvieo.png'; }}
              className={styles.tenantLogo}
            />
            <div className={styles.tenantBranding}>
              <span className={styles.tenantName}>{tenant?.name}</span>
              <div className={styles.brandSubRow}>
                <span className={styles.brandSubText}>{[wilayah, cabang].filter(Boolean).join(' • ')}</span>
              </div>
            </div>
          </div>

          <div className={styles.brandDivider} />

          <div className={styles.headerDropdownGroup}>
            <PosSelect2
              value={branchId}
              onChange={id => { setBranchId(id); cookieHelper.set('active_branch_id', id, 7); }}
              options={branches.map(b => ({ value: String(b.id), label: b.name || String(b.id), icon: <Store size={14} color="#ea580c" /> }))}
              placeholder="Cabang..."
              searchPlaceholder="Cari cabang..."
              minWidth={160}
              disabled={Boolean(session)}
            />
            <PosSelect2
              value={activeRegisterId}
              onChange={setRegisterId}
              options={(session ? registers : branchRegisters).map(r => ({ value: r.id, label: r.name, icon: <Monitor size={14} color="#ea580c" /> }))}
              placeholder="Mesin kasir..."
              searchPlaceholder="Cari mesin kasir..."
              minWidth={180}
              disabled={Boolean(session)}
            />
            <button
              type="button"
              onClick={() => setShiftOpen(true)}
              disabled={loading || Boolean(loadError)}
              className={styles.filterBtnPill}
              style={{ color: session ? '#15803d' : '#dc2626', whiteSpace: 'nowrap' }}
              title={session ? `Shift ${session.session_number}` : 'Shift belum dibuka'}
            >
              <Clock size={13} />
              <span>{session ? 'Tutup Shift' : 'Buka Shift'}</span>
            </button>
          </div>
        </div>

        <div className={styles.topRight}>
          {toast && <div className={styles.toastSuccess} role="status" style={{ position: 'fixed', top: 58, left: '50%', transform: 'translateX(-50%)', zIndex: 5, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}><CheckCircle2 size={13} />{toast}</div>}
          <div className={styles.cartCounterPill}>
            <span>
              <ShoppingBag size={13} style={{ display: 'inline', marginRight: 4, verticalAlign: '-2px' }} />
              {cart.reduce((sum, line) => sum + line.quantity, 0)} Items
            </span>
          </div>
          <button type="button" onClick={toggleTheme} className={styles.themeToggleBtn} title={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}>
            {theme === 'dark' ? <Sun size={17} color="#fbbf24" /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {message && (
        <div role="alert" data-keep-color style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', background: '#fef2f2', color: '#b91c1c', borderBottom: '1px solid #fecaca', fontSize: 13, fontWeight: 600 }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1 }}>{message}</span>
          {(loadError || (!error && refreshError)) && (
            <button type="button" onClick={() => { void loadMaster(); void refresh(); }} className={styles.filterBtnPill}>Coba lagi</button>
          )}
          {!loadError && error && (
            <button type="button" onClick={() => setError('')} className={styles.modalCloseBtn} title="Tutup pesan"><X size={15} /></button>
          )}
        </div>
      )}

      <div className={styles.contentMainThreeCols} style={message ? { height: 'auto', minHeight: 0 } : undefined}>
        {/* KOLOM 1: MENU */}
        <section className={styles.colLeft}>
          <div className={styles.menuSearchBox}>
            <Search size={16} color="#94a3b8" />
            <input type="text" placeholder="Cari menu..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className={styles.menuSearchInput} />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} title="Hapus pencarian" style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><X size={14} /></button>
            )}
          </div>

          <div className={styles.categoryScroll}>
            {[{ id: 'all', name: 'Semua' }, ...categories].map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                data-keep-color className={`${styles.categoryCardBtn} ${categoryId === cat.id ? styles.categoryCardBtnActive : ''}`}
              >
                <CategoryIcon name={cat.id === 'all' ? undefined : cat.name} />
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          <div className={styles.productGrid}>
            {filteredProducts.length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                {loading ? 'Memuat menu...' : loadError ? 'Menu tidak bisa dimuat.' : products.length ? 'Menu tidak ditemukan.' : 'Belum ada menu di master produk restoran.'}
              </div>
            )}
            {filteredProducts.map(product => (
              <button
                key={product.id}
                type="button"
                className={styles.productCard}
                disabled={!product.is_available}
                onClick={() => setProductDialog({ product })}
                style={{ textAlign: 'left', font: 'inherit', opacity: product.is_available ? 1 : 0.5 }}
              >
                <span className={styles.cardTopRow}>
                  <span className={styles.cardImgThumb}>
                    <ProductThumb src={product.image_url} name={product.name} category={categoryName(product.category_id)} className={styles.cardImgPhoto} size={20} />
                  </span>
                </span>
                <span className={styles.productTitle}>{product.name}</span>
                <span className={styles.cardBottomRow}>
                  <span className={styles.priceCol}><span className={styles.currentPrice}>{formatRupiah(product.base_price)}</span></span>
                  {product.is_available
                    ? <span className={styles.addBtnCircle}><Plus size={16} strokeWidth={3} /></span>
                    : <span style={{ fontSize: 11, fontWeight: 700 }}>Habis</span>}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* KOLOM 2: KERANJANG */}
        <section className={styles.colCenter}>
          <div className={styles.centerOrderTypeTabs} style={{ flexWrap: 'wrap' }}>
            {ORDER_TABS.map(({ id, icon: Icon }) => (
              <button key={id} type="button" onClick={() => selectOrderType(id)} data-keep-color className={`${styles.centerTypeTabBtn} ${orderType === id ? styles.centerTypeTabBtnActive : ''}`}>
                <Icon size={14} />
                <span>{id === 'dine_in' && table ? `Meja ${table.table_number}` : ORDER_TYPE_LABELS[id]}</span>
              </button>
            ))}
          </div>

          <div className={styles.customerSelectContainer}>
            <div className={styles.customerSelectRow} style={{ cursor: 'default' }}>
              <div className={styles.customerSelectLeft} style={{ width: '100%' }}>
                <div className={styles.customerAvatarCircle} style={{ flexShrink: 0 }}><User size={18} /></div>
                <label className={styles.customerSelectInfo} style={{ flex: 1.3, minWidth: 0 }}>
                  <span className={styles.customerLabel}>Pelanggan</span>
                  <input type="text" placeholder="Nama (opsional)" value={customer.name} onChange={e => setCustomer(prev => ({ ...prev, name: e.target.value }))} className={styles.customerName} style={PLAIN_INPUT} />
                </label>
                <label className={styles.customerSelectInfo} style={{ flex: 1, minWidth: 0 }}>
                  <span className={styles.customerLabel}>No. HP</span>
                  <input type="tel" placeholder="Opsional" value={customer.phone} onChange={e => setCustomer(prev => ({ ...prev, phone: e.target.value }))} className={styles.customerName} style={PLAIN_INPUT} />
                </label>
              </div>
            </div>
          </div>

          <div className={styles.centerCartList}>
            {cart.length === 0 ? (
              <div className={styles.emptyCartContainer}>
                <div className={styles.emptyBowlIcon}><Utensils size={26} /></div>
                <h4 className={styles.emptyCartTitle}>Belum ada pesanan</h4>
                <p className={styles.emptyCartSub}>Pilih menu di sebelah kiri.</p>
              </div>
            ) : cart.map((line, index) => (
              <div key={index} className={styles.cartCardItem}>
                <div className={styles.cartProductThumbWrap}>
                  <ProductThumb src={line.product.image_url} name={line.product.name} category={categoryName(line.product.category_id)} size={24} />
                </div>
                <div className={styles.cartCardCenter}>
                  <h4 className={styles.cartCardName}>{line.product.name}</h4>
                  <button type="button" className={styles.btnEditOptions} onClick={() => setProductDialog({ product: line.product, index })}>
                    <SlidersHorizontal size={12} color="#ea580c" />
                    <span>Ubah pilihan</span>
                  </button>
                  {(line.modifiers.length > 0 || line.note) && (
                    <div className={styles.cartItemModifiers}>{[...line.modifiers.map(m => m.value), line.note].filter(Boolean).join(' · ')}</div>
                  )}
                  <div className={styles.cartCardPriceUnit}>{formatRupiah(lineUnitPrice(line))} × {line.quantity}</div>
                </div>
                <div className={styles.cartCardRight}>
                  <div className={styles.cartCardTotal}>{formatRupiah(lineUnitPrice(line) * line.quantity)}</div>
                  <div className={styles.cartCardActionsRow}>
                    <div className={styles.cartStepperPill}>
                      <button type="button" onClick={() => changeQuantity(index, -1)} className={styles.cartStepperBtn} title="Kurangi"><Minus size={13} strokeWidth={2.5} /></button>
                      <span className={styles.cartStepperValue}>{line.quantity}</span>
                      <button type="button" onClick={() => changeQuantity(index, 1)} className={styles.cartStepperBtnPlus} title="Tambah"><Plus size={13} strokeWidth={2.5} /></button>
                    </div>
                    <button type="button" onClick={() => changeQuantity(index, -line.quantity)} className={styles.cartTrashBtn} title="Hapus menu"><Trash2 size={16} strokeWidth={1.8} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className={styles.centerStickyBottomArea}>
            <div className={styles.centerMiddleActionRow}>
              <button type="button" className={styles.btnOrderDetails} onClick={() => setDetailsOpen(true)}>
                <LayoutGrid size={15} />
                <span>Order Details</span>
              </button>
              <button
                type="button"
                data-keep-color className={`${styles.btnDiscountVoucher} ${discount.percent ? styles.btnDiscountVoucherActive : ''}`}
                onClick={() => {
                  setDiscountDraft({ percent: discount.percent ? String(discount.percent) : '', reason: discount.reason });
                  setDiscountOpen(true);
                }}
              >
                <Ticket size={15} />
                <span>{discount.percent ? `Diskon ${discount.percent}%` : 'Diskon'}</span>
              </button>
            </div>

            <div className={styles.centerSummaryBox}>
              <div className={styles.centerSubtotalRow} onClick={() => setTaxExpanded(v => !v)} title="Tampilkan atau sembunyikan rincian">
                <span><FileText size={15} color="#64748b" /> Subtotal</span>
                <span>
                  {formatRupiah(totals.subtotal)}
                  {taxExpanded ? <ChevronUp size={15} color="#64748b" /> : <ChevronDown size={15} color="#64748b" />}
                </span>
              </div>
              {totals.discount > 0 && (
                <div className={styles.summaryDiscountRow}>
                  <div className={styles.summaryDiscountLeft}>
                    <Tag size={14} color="#ea580c" />
                    <span>Diskon {discount.percent}% ({discount.reason})</span>
                    <button type="button" onClick={() => setDiscount({ percent: 0, reason: '' })} className={styles.btnRemoveDiscountSummary} title="Hapus diskon"><X size={12} /></button>
                  </div>
                  <div className={styles.summaryDiscountAmount}>-{formatRupiah(totals.discount)}</div>
                </div>
              )}
              {taxExpanded && (
                <>
                  <div className={styles.summaryTaxRow}>
                    <div className={styles.taxTitle}>Service {SERVICE_PERCENT}%</div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{formatRupiah(totals.service)}</div>
                  </div>
                  <div className={styles.summaryTaxRow}>
                    <div className={styles.taxTitle}>PB1 {PB1_PERCENT}%</div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{formatRupiah(totals.tax)}</div>
                  </div>
                </>
              )}
              <hr className={styles.summaryDottedLine} />
              <div className={styles.centerTotalRow}>
                <span className={styles.centerTotalText}>Total</span>
                <span className={styles.centerTotalAmount}>{formatRupiah(totals.total)}</span>
              </div>
            </div>

            <div className={styles.centerBottomActionGrid}>
              <div className={styles.cancelHoldCol}>
                <button type="button" onClick={resetDraft} className={styles.btnCancelOrder} title="Kosongkan pesanan yang sedang disusun">
                  <Trash2 size={14} strokeWidth={1.8} />
                  <span>Kosongkan</span>
                </button>
                <button type="button" disabled={busy} onClick={() => submitOrder('Ditahan kasir')} className={styles.btnHoldOrder} title="Simpan order tanpa mengirim ke dapur">
                  <Clock size={14} strokeWidth={1.8} />
                  <span>Hold Order</span>
                </button>
              </div>
              <button type="button" disabled={busy} onClick={() => submitOrder()} className={styles.btnSendToKitchen} title="Kirim ke dapur, bayar nanti">
                <div className={styles.chefHatBadge}><ChefHat size={18} color="#f97316" strokeWidth={1.8} /></div>
                <span>Send to Kitchen</span>
              </button>
              <button type="button" disabled={busy || cart.length === 0} onClick={() => openPayment(null)} className={styles.btnPayAndFire} title="Terima pembayaran, lalu kirim ke dapur">
                <div className={styles.flameBadge}><Flame size={20} color="#ffffff" fill="rgba(255,255,255,0.2)" strokeWidth={2} /></div>
                <span>Pay & Fire</span>
              </button>
            </div>
          </div>
        </section>

        {/* KOLOM 3: MEJA, ORDER, KAS */}
        <section className={styles.colRight}>
          <div className={styles.rightTabsRow}>
            {([['tables', 'Tables', Table], ['orders', `Orders${orders.length ? ` (${orders.length})` : ''}`, ClipboardList], ['cash', 'Cash Movement', Wallet]] as const).map(([id, label, Icon]) => (
              <button key={id} type="button" onClick={() => setRightTab(id)} data-keep-color className={`${styles.rightTabBtn} ${rightTab === id ? styles.rightTabBtnActive : ''}`}>
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className={styles.rightScrollableContent}>
            {rightTab === 'tables' && (
              <>
                <div className={styles.tablesToolbar}>
                  <PosSelect2
                    value={zone}
                    onChange={setZone}
                    options={[{ value: 'all', label: 'Semua zona' }, ...zones.map(name => ({ value: name, label: name }))]}
                    icon={<MapPin size={13} color="#ea580c" />}
                    placeholder="Zona..."
                    searchPlaceholder="Cari zona..."
                    minWidth={135}
                  />
                  <button type="button" aria-pressed={onlyAvailable} className={styles.filterBtnPill} onClick={() => setOnlyAvailable(v => !v)} style={onlyAvailable ? { color: '#ea580c', borderColor: '#ea580c' } : undefined}>
                    <SlidersHorizontal size={13} />
                    <span>Kosong saja</span>
                  </button>
                  <div className={styles.layoutTogglePill}>
                    <button type="button" onClick={() => setTableView('grid')} data-keep-color className={`${styles.layoutToggleBtn} ${tableView === 'grid' ? styles.layoutToggleBtnActive : ''}`} title="Kotak"><Grid size={13} /></button>
                    <button type="button" onClick={() => setTableView('list')} data-keep-color className={`${styles.layoutToggleBtn} ${tableView === 'list' ? styles.layoutToggleBtnActive : ''}`} title="Daftar"><List size={13} /></button>
                  </div>
                </div>

                <div className={styles.tablesMainArea}>
                  {filteredTables.length === 0 ? (
                    <div className={styles.tableEmptyArea}>
                      <div className={styles.tableAlertCircleIcon}><AlertCircle size={28} strokeWidth={2} /></div>
                      <h4 className={styles.tableEmptyTitle}>{refreshError ? 'Meja tidak bisa dimuat' : 'Tidak ada meja'}</h4>
                      <p className={styles.tableEmptySub}>{tables.length ? 'Tidak ada meja yang cocok dengan filter.' : 'Belum ada meja yang terdaftar.'}</p>
                    </div>
                  ) : (
                    <div className={tableView === 'grid' ? styles.tablesGridDisplay : styles.ordersCardsList}>
                      {filteredTables.map(tbl => (
                        <div
                          key={tbl.id}
                          role="button"
                          tabIndex={0}
                          className={`${styles.tableMiniCard} ${TABLE_STATUS[tbl.status]?.className || ''}`}
                          style={tbl.id === tableId ? { outline: '2px solid #ea580c' } : undefined}
                          onClick={() => setTableDialogId(tbl.id)}
                          onKeyDown={e => { if (e.key === 'Enter') setTableDialogId(tbl.id); }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 900, fontSize: 15 }}>{tbl.table_number}</span>
                            <span style={{ fontSize: 10, fontWeight: 800 }}>{TABLE_STATUS[tbl.status]?.label || tbl.status}</span>
                          </div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>
                            <div>{tbl.zone_name || tbl.floor_name || '-'}</div>
                            <div>{tbl.capacity} Pax</div>
                            {tableOrders(tbl.id).map(o => (
                              <div key={o.id} style={{ fontWeight: 700, color: '#ea580c' }}>{formatRupiah(o.total_amount)} · {PAYMENT_STATUS_LABELS[o.payment_status]}</div>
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
                <div className={styles.ordersSubTabsRow}>
                  {([['active', 'Order Aktif', FileText], ['upcoming', 'Terjadwal', Calendar]] as const).map(([id, label, Icon]) => (
                    <button key={id} type="button" onClick={() => setOrdersTab(id)} data-keep-color className={`${styles.ordersSubTabBtn} ${ordersTab === id ? styles.ordersSubTabBtnActive : ''}`}>
                      <Icon size={15} color={ordersTab === id ? '#ea580c' : '#64748b'} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                <div className={styles.ordersSearchFilterRow}>
                  <div className={styles.ordersSearchInputWrap}>
                    <Search size={14} color="#94a3b8" />
                    <input type="text" placeholder="Cari nomor, nama, meja..." value={orderSearch} onChange={e => setOrderSearch(e.target.value)} className={styles.ordersSearchInput} />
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

                <div className={styles.ordersCardsList}>
                  {filteredOrders.length === 0 && (
                    <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
                      {refreshError ? 'Order tidak bisa dimuat.' : 'Tidak ada order di daftar ini.'}
                    </div>
                  )}
                  {filteredOrders.map(order => {
                    const TypeIcon = order.order_type === 'delivery' ? Truck : order.order_type === 'dine_in' ? Utensils : ShoppingBag;
                    return (
                      <div key={order.id} className={styles.orderCardItem}>
                        <div className={styles.orderCardTopRow}>
                          <div className={styles.orderTypeBadgeBox}>
                            <div className={`${styles.orderTypeIconWrap} ${order.order_type === 'dine_in' ? styles.orderTypeDineIn : styles.orderTypeTakeaway}`}><TypeIcon size={20} /></div>
                            <span className={styles.orderTypeLabel}>{order.table_number || ORDER_TYPE_LABELS[order.order_type]}</span>
                          </div>
                          <div className={styles.orderCardDetailsBlock}>
                            <div className={styles.orderCardRowOne}>
                              <span className={styles.orderCardTime}>
                                {ordersTab === 'upcoming'
                                  ? new Date(order.metadata_json!.scheduled_at!).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
                                  : formatServerTime(order.created_at)}
                              </span>
                              <span className={styles.orderCardPrice}>{formatRupiah(order.total_amount)}</span>
                            </div>
                            <div className={styles.orderCardRowTwo} style={{ flexWrap: 'wrap' }}>
                              <span className={styles.orderCardTitle}>{order.order_number} - {order.customer_name}</span>
                              <div className={styles.orderCardBadges}>
                                {order.kitchen_status && <span className={styles.badgeConfirmed}>{KITCHEN_LABELS[order.kitchen_status]}</span>}
                                <span className={order.payment_status === 'paid' ? styles.badgePaid : styles.badgeUnpaid}>{PAYMENT_STATUS_LABELS[order.payment_status]}</span>
                                {pendingJournals(order.postings).length > 0 && (
                                  <span className={styles.badgeUnpaid} title={pendingJournals(order.postings).map(p => p.error).join(' ')}>Jurnal tertunda</span>
                                )}
                              </div>
                            </div>
                            <div className={styles.orderCardItems}>{itemsSummary(order)}</div>
                          </div>
                        </div>
                        <hr className={styles.orderCardDivider} />
                        <div className={styles.orderCardActionsRow}>
                          <div className={styles.orderCardLeftActions}>
                            <button type="button" className={styles.orderSquareBtn} title="Rincian order" onClick={() => setOrderDialogId(order.id)}><Eye size={14} /></button>
                            <button type="button" className={styles.orderPrintBtn} onClick={() => printOrder(order, outlet)}><Printer size={13} /><span>Cetak</span></button>
                            {order.kitchen_status === 'hold' && (
                              <button type="button" disabled={busy} className={styles.orderPrintBtn} onClick={() => sendHeld(order)}><ChefHat size={13} /><span>Ke dapur</span></button>
                            )}
                          </div>
                          {order.payment_status !== 'paid' && (
                            <button type="button" className={styles.orderPrepareBtn} onClick={() => openPayment(order)}><Banknote size={14} /><span>Bayar</span></button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {rightTab === 'cash' && (
              <div className={styles.cashFormCard}>
                {session ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, fontSize: 12 }}>
                    <div><div style={FIELD_LABEL}>Modal awal shift</div><strong>{formatRupiah(session.opening_cash)}</strong></div>
                    <div><div style={FIELD_LABEL}>Kas masuk</div><strong>{formatRupiah(session.total_cash_in)}</strong></div>
                    <div><div style={FIELD_LABEL}>Kas keluar</div><strong>{formatRupiah(session.total_cash_out)}</strong></div>
                  </div>
                ) : <div style={{ fontSize: 12.5, color: '#b45309', fontWeight: 600 }}>Shift belum dibuka.</div>}
                <JournalNotice postings={cashPostings} />

                <div className={styles.cashFormRow}>
                  <span className={styles.cashFormLabel}>Arah</span>
                  <div className={styles.cashDirectionToggle}>
                    <button type="button" onClick={() => setCash(prev => ({ ...prev, direction: 'in' }))} data-keep-color className={`${styles.cashDirBtn} ${cash.direction === 'in' ? styles.cashDirBtnActive : ''}`}><ArrowUp size={13} /><span>Masuk</span></button>
                    <button type="button" onClick={() => setCash(prev => ({ ...prev, direction: 'out' }))} data-keep-color className={`${styles.cashDirBtn} ${cash.direction === 'out' ? styles.cashDirBtnActive : ''}`}><ArrowDown size={13} /><span>Keluar</span></button>
                  </div>
                </div>

                <div className={styles.cashFormRow}>
                  <span className={styles.cashFormLabel}>Alasan</span>
                  <div className={styles.cashReasonsGrid}>
                    {CASH_REASONS.map(({ id, icon: Icon }) => (
                      <button key={id} type="button" onClick={() => setCash(prev => ({ ...prev, reason: id }))} data-keep-color className={`${styles.cashReasonChip} ${cash.reason === id ? styles.cashReasonChipActive : ''}`}>
                        <Icon size={12} />
                        <span>{id}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <label className={styles.cashFormRow}>
                  <span className={styles.cashFormLabel}>Nominal</span>
                  <div className={styles.cashAmountInputWrap}>
                    <input type="number" min={0} placeholder="0" value={cash.amount} onChange={e => setCash(prev => ({ ...prev, amount: e.target.value }))} className={styles.cashAmountInput} />
                    <span className={styles.cashAmountSuffix}>Rp</span>
                  </div>
                </label>
                <label className={styles.cashFormRow}>
                  <span className={styles.cashFormLabel}>Referensi</span>
                  <input type="text" value={cash.reference} onChange={e => setCash(prev => ({ ...prev, reference: e.target.value }))} className={styles.cashTextInput} />
                </label>
                <label className={styles.cashFormRow}>
                  <span className={styles.cashFormLabel}>Catatan</span>
                  <textarea rows={3} value={cash.notes} onChange={e => setCash(prev => ({ ...prev, notes: e.target.value }))} className={styles.cashTextarea} />
                </label>
                <hr className={styles.cashFormDivider} />
                <div className={styles.cashFormActionsRow}>
                  <button type="button" onClick={() => setCash(EMPTY_CASH)} className={styles.cashCancelBtn}>Batal</button>
                  <button type="button" disabled={busy} onClick={saveCash} className={styles.cashSubmitBtn}><Check size={14} strokeWidth={2.5} /><span>Simpan</span></button>
                </div>
              </div>
            )}
          </div>

          <div className={styles.tablesBottomCardsGrid}>
            <button type="button" className={`${styles.bottomActionCard} ${styles.cardTableDetails}`} onClick={() => (tableId ? setTableDialogId(tableId) : setRightTab('tables'))}>
              <ClipboardList size={18} strokeWidth={1.8} />
              <span>{table ? `Meja ${table.table_number}` : 'Pilih Meja'}</span>
            </button>
            <button type="button" disabled={loading || Boolean(loadError)} className={`${styles.bottomActionCard} ${styles.cardAssignWaiter}`} onClick={() => setShiftOpen(true)}>
              <Clock size={18} strokeWidth={1.8} />
              <span>{session ? 'Tutup Shift' : 'Buka Shift'}</span>
            </button>
            <button type="button" className={`${styles.bottomActionCard} ${styles.cardCashMovement}`} onClick={() => setRightTab('cash')}>
              <Wallet size={18} strokeWidth={1.8} />
              <span>Cash Movement</span>
            </button>
            <button type="button" className={`${styles.bottomActionCard} ${styles.cardCustomerViewer}`} onClick={() => window.open('/restaurant/customer-display', '_blank')}>
              <Monitor size={18} strokeWidth={1.8} />
              <span>Customer Viewer</span>
            </button>
          </div>
        </section>
      </div>

      {/* DIALOG */}
      {tableDialog && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalDialog} role="dialog" aria-label={`Meja ${tableDialog.table_number}`} style={{ width: 460, height: 'auto' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}><Table size={18} color="#ea580c" /> {tableDialog.table_number} — {TABLE_STATUS[tableDialog.status]?.label || tableDialog.status}</h3>
              <button type="button" onClick={() => setTableDialogId('')} className={styles.modalCloseBtn} title="Tutup"><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto' }}>
              <div className={styles.tableDetailGrid}>
                <div><span style={FIELD_LABEL}>Lantai</span><div style={{ fontWeight: 700 }}>{tableDialog.floor_name || '-'}</div></div>
                <div><span style={FIELD_LABEL}>Zona</span><div style={{ fontWeight: 700 }}>{tableDialog.zone_name || '-'}</div></div>
                <div><span style={FIELD_LABEL}>Kapasitas</span><div style={{ fontWeight: 700 }}>{tableDialog.capacity} Pax</div></div>
              </div>
              {tableOrders(tableDialog.id).length === 0 && (
                <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>Tidak ada order aktif di meja ini.</div>
              )}
              {tableOrders(tableDialog.id).map(order => (
                <button
                  key={order.id}
                  type="button"
                  className={styles.tableDetailOrderBox}
                  style={{ textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
                  onClick={() => { setTableDialogId(''); setOrderDialogId(order.id); }}
                >
                  <div>
                    <div style={{ fontWeight: 800 }}>{order.order_number}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{itemsSummary(order)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, color: '#f97316' }}>{formatRupiah(order.total_amount)}</div>
                    <span style={{ fontSize: 10, fontWeight: 700 }}>{PAYMENT_STATUS_LABELS[order.payment_status]}</span>
                  </div>
                </button>
              ))}
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {['occupied', 'billed'].includes(tableDialog.status) && (
                  <button type="button" disabled={busy} className={styles.orderPrintBtn} onClick={() => setTableStatus(tableDialog, 'cleaning')}>Tamu pulang, bersihkan</button>
                )}
                {['cleaning', 'reserved', 'out_of_order'].includes(tableDialog.status) && (
                  <button type="button" disabled={busy} className={styles.orderPrintBtn} onClick={() => setTableStatus(tableDialog, 'available')}>Siap dipakai</button>
                )}
                {tableDialog.status !== 'out_of_order' && (
                  <button type="button" className={styles.orderPrepareBtn} onClick={() => chooseTable(tableDialog)}><Plus size={14} /> Order untuk meja ini</button>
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
        <div className={styles.modalBackdrop}>
          <div className={styles.orderDetailsDialog} role="dialog" aria-label="Rincian pesanan">
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}><LayoutGrid size={18} color="#ea580c" /> Order Details — {ORDER_TYPE_LABELS[orderType]}</h3>
              <button type="button" onClick={() => setDetailsOpen(false)} className={styles.modalCloseBtn} title="Tutup"><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {orderType === 'drive_thru' && (
                <>
                  <label><span style={FIELD_LABEL}>Plat nomor</span><input type="text" value={details.carPlate} onChange={e => setDetails(prev => ({ ...prev, carPlate: e.target.value }))} className={styles.dialogInputField} /></label>
                  <label><span style={FIELD_LABEL}>Ciri kendaraan</span><input type="text" value={details.carDescription} onChange={e => setDetails(prev => ({ ...prev, carDescription: e.target.value }))} className={styles.dialogInputField} /></label>
                </>
              )}
              {['pickup', 'pre_order', 'catering'].includes(orderType) && (
                <label><span style={FIELD_LABEL}>Jadwal{orderType === 'pickup' ? ' (opsional)' : ''}</span><input type="datetime-local" value={details.scheduledAt} onChange={e => setDetails(prev => ({ ...prev, scheduledAt: e.target.value }))} className={styles.dialogInputField} /></label>
              )}
              <label><span style={FIELD_LABEL}>Jumlah tamu</span><input type="number" min={1} value={details.pax} onChange={e => setDetails(prev => ({ ...prev, pax: Math.max(1, Math.floor(Number(e.target.value)) || 1) }))} className={styles.dialogInputField} /></label>
              <label><span style={FIELD_LABEL}>Catatan order</span><textarea rows={3} value={details.notes} onChange={e => setDetails(prev => ({ ...prev, notes: e.target.value }))} className={styles.dialogTextareaField} /></label>
              <button type="button" onClick={() => setDetailsOpen(false)} className={styles.btnApplyDiscount} style={{ background: '#ea580c' }}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {discountOpen && (
        <div className={styles.modalBackdrop}>
          <div className={styles.orderDetailsDialog} role="dialog" aria-label="Diskon" style={{ width: 400 }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}><Ticket size={18} color="#ea580c" /> Diskon</h3>
              <button type="button" onClick={() => setDiscountOpen(false)} className={styles.modalCloseBtn} title="Tutup"><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label><span style={FIELD_LABEL}>Persen dari subtotal</span><input type="number" min={0} max={100} value={discountDraft.percent} onChange={e => setDiscountDraft(prev => ({ ...prev, percent: e.target.value }))} className={styles.dialogInputField} autoFocus /></label>
              <label><span style={FIELD_LABEL}>Alasan</span><input type="text" placeholder="Mis. promo tamu hotel" value={discountDraft.reason} onChange={e => setDiscountDraft(prev => ({ ...prev, reason: e.target.value }))} className={styles.dialogInputField} /></label>
              <button
                type="button"
                disabled={!(Number(discountDraft.percent) > 0 && Number(discountDraft.percent) <= 100 && discountDraft.reason.trim())}
                onClick={() => { setDiscount({ percent: Number(discountDraft.percent), reason: discountDraft.reason.trim() }); setDiscountOpen(false); }}
                className={styles.btnApplyDiscount}
                style={{ background: '#ea580c', opacity: Number(discountDraft.percent) > 0 && discountDraft.reason.trim() ? 1 : 0.5 }}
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
