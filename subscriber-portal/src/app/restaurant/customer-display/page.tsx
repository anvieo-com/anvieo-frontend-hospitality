'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  ShoppingBag, FileText, PieChart, SlidersHorizontal, Clock, WifiOff
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper } from '@/lib/cookieHelper';
import { resolveWilayah, resolveCabang, BranchLike } from '@/lib/branchHierarchy';
import styles from './customer-display.module.css';

interface TenantInfo {
  name: string;
  logo_url?: string;
  logo_base64?: string;
}

interface UserInfo {
  allowed_branches?: BranchLike[];
  active_branch_id?: string;
}

interface ModifierItem {
  label?: string;
  value: string;
}

interface CartDisplayItem {
  product_id: string;
  name: string;
  unit_price: number;
  original_price?: number;
  quantity: number;
  total: number;
  selected_modifiers?: (string | ModifierItem)[];
  modifiers?: (string | ModifierItem)[];
  image_url?: string;
  notes?: string;
}

interface AppliedDiscountInfo {
  id: string;
  name: string;
  type: 'percent' | 'fixed';
  value: number;
  label: string;
}

interface PosPayload {
  cart: CartDisplayItem[];
  orderType: 'takeaway' | 'pickup' | 'drive_thru' | 'pre_order' | 'catering';
  subtotal: number;
  discountAmount?: number;
  appliedDiscount?: AppliedDiscountInfo | null;
  pb1Tax: number;
  grandTotal: number;
  selectedCustomer?: string;
  currency?: string;
  timestamp?: number;
}

const DEFAULT_INITIAL_PAYLOAD: PosPayload = {
  cart: [
    {
      product_id: 'p-1',
      name: 'Strawberry Scoop',
      unit_price: 61.821,
      quantity: 1,
      total: 61.821,
      image_url: '/images/dishes/strawberry-scoop.jpg'
    },
    {
      product_id: 'p-2',
      name: 'Strawberry Scoop',
      unit_price: 61.821,
      quantity: 2,
      total: 123.642,
      image_url: '/images/dishes/strawberry-scoop.jpg',
      modifiers: [
        { label: 'Sugar Level', value: 'No sugar' }
      ]
    },
    {
      product_id: 'p-3',
      name: 'Vanilla Berries Cake',
      unit_price: 91.234,
      quantity: 2,
      total: 182.468,
      image_url: '/images/dishes/vanilla-berries-cake.jpg',
      modifiers: [
        { label: 'Sauce', value: 'Ketchup' },
        { label: 'Cheese Type', value: 'Cheddar (+JOD 0.700)' },
        { label: 'Bread Type', value: 'Whole Wheat (+JOD 0.500)' }
      ]
    },
    {
      product_id: 'p-4',
      name: 'Vanilla Caramel Cake',
      unit_price: 46.969,
      quantity: 2,
      total: 93.938,
      image_url: '/images/dishes/vanilla-caramel-cake.jpg'
    }
  ],
  orderType: 'catering',
  subtotal: 461.869,
  discountAmount: 0,
  appliedDiscount: null,
  pb1Tax: 69.280,
  grandTotal: 531.149,
  selectedCustomer: 'Hettie Wyman (0793699773)',
  currency: 'JOD'
};

function parseModifier(mod: any): { label?: string; value: string } {
  if (!mod) return { value: '' };
  if (typeof mod === 'object' && mod !== null) {
    return { label: mod.label, value: mod.value || mod.name || '' };
  }
  const str = String(mod);
  if (str.includes(':')) {
    const parts = str.split(':');
    return { label: parts[0].trim(), value: parts.slice(1).join(':').trim() };
  }
  return { value: str };
}

export default function CustomerDisplayPage() {
  const { theme } = useTheme();
  const [data, setData] = useState<PosPayload>(DEFAULT_INITIAL_PAYLOAD);
  const [currency, setCurrency] = useState<string>('JOD');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [lastUpdateTime, setLastUpdateTime] = useState<string>('08:20:39 AM');
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [user, setUser] = useState<UserInfo>({});
  const [mounted, setMounted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  // Network online/offline listener & URL ?offline=true detection
  useEffect(() => {
    const handleOnline = () => setIsConnected(true);
    const handleOffline = () => setIsConnected(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('offline') === 'true') {
        setIsConnected(false);
      } else if (!navigator.onLine) {
        setIsConnected(false);
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Live clock: Tanggal, jam, menit, dan detik berjalan
  useEffect(() => {
    setCurrentTime(new Date());
    const clockTimer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  const formatDate = (d: Date | null) => {
    if (!d) return '';
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const dayName = days[d.getDay()];
    const day = d.getDate();
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    return `${dayName}, ${day} ${month} ${year}`;
  };

  const formatTime = (d: Date | null) => {
    if (!d) return '--:--:--';
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const hh = pad(d.getHours());
    const mm = pad(d.getMinutes());
    const ss = pad(d.getSeconds());
    return `${hh}:${mm}:${ss}`;
  };

  // Sync workspace tenant & active branch identical to Main Header in AppShell
  useEffect(() => {
    try {
      const cachedTenant = localStorage.getItem('anvieo_cached_tenant');
      if (cachedTenant) setTenant(JSON.parse(cachedTenant));
    } catch {}
    try {
      const cachedUser = cookieHelper.get('user');
      if (cachedUser) setUser(JSON.parse(cachedUser));
    } catch {}
    setMounted(true);

    api.get('/workspace/config')
      .then((config: any) => {
        if (config?.tenant) {
          setTenant(config.tenant);
          try {
            localStorage.setItem('anvieo_cached_tenant', JSON.stringify(config.tenant));
          } catch {}
        }
        if (config?.user) {
          setUser(config.user);
          cookieHelper.set('user', JSON.stringify(config.user), 7);
        }
      })
      .catch(() => {});

    api.get('/organization/profile')
      .then((res: any) => {
        if (res?.currency) {
          setCurrency(res.currency);
        }
        if (res?.name && !tenant?.name) {
          setTenant(prev => ({ ...(prev || { name: '' }), name: res.name, logo_url: res.logo_url || prev?.logo_url }));
        }
      })
      .catch(() => {});
  }, []);

  const activeBranch = user.allowed_branches?.find(b => b.id === user.active_branch_id) || user.allowed_branches?.[0];
  const activeWilayah = activeBranch ? resolveWilayah(activeBranch as any).name : '';
  const activeCabang = activeBranch ? resolveCabang(activeBranch as any).name : '';

  const formatPrice = useCallback((val?: number | null) => {
    if (val === undefined || val === null || isNaN(val)) return '-';
    if (currency === 'JOD') {
      return `JOD ${val.toFixed(3)}`;
    }
    if (currency === 'IDR' || currency === 'Rp') {
      return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
    }
    if (currency === 'USD') {
      return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    if (Number.isInteger(val)) {
      return `${currency} ${val.toLocaleString('id-ID')}`;
    }
    return `${currency} ${val.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}`;
  }, [currency]);

  // Sync cross-tab from POS terminal
  useEffect(() => {
    const applyPosData = (raw: any) => {
      if (!raw || !raw.cart) return;
      setData({
        cart: raw.cart || [],
        orderType: raw.orderType || 'catering',
        subtotal: typeof raw.subtotal === 'number' ? raw.subtotal : 0,
        discountAmount: raw.discountAmount || 0,
        appliedDiscount: raw.appliedDiscount || null,
        pb1Tax: typeof raw.pb1Tax === 'number' ? raw.pb1Tax : 0,
        grandTotal: typeof raw.grandTotal === 'number' ? raw.grandTotal : 0,
        selectedCustomer: raw.selectedCustomer || '',
        currency: raw.currency || currency
      });
      if (raw.currency) {
        setCurrency(raw.currency);
      }
      setIsConnected(true);
      const now = new Date();
      setLastUpdateTime(now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    };

    // 1. Initial load from localStorage
    try {
      const stored = localStorage.getItem('pos_customer_display_payload');
      if (stored) {
        applyPosData(JSON.parse(stored));
      }
    } catch {
      // Fallback to default
    }

    // 2. Storage event listener (fires when POS updates localStorage in another tab)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'pos_customer_display_payload' && e.newValue) {
        try {
          applyPosData(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);

    // 3. BroadcastChannel listener (instant real-time cross-tab message)
    let bc: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      bc = new BroadcastChannel('pos_customer_display');
      bc.onmessage = (event) => {
        if (event.data) {
          applyPosData(event.data);
        }
      };
    }

    // Fullscreen change listener
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (bc) bc.close();
    };
  }, [currency]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleTryAgain = () => {
    setIsRetrying(true);
    setTimeout(() => {
      setIsRetrying(false);
      try {
        const stored = localStorage.getItem('pos_customer_display_payload');
        if (stored) {
          const raw = JSON.parse(stored);
          if (raw && raw.cart) {
            setData({
              cart: raw.cart || [],
              orderType: raw.orderType || 'catering',
              subtotal: typeof raw.subtotal === 'number' ? raw.subtotal : 0,
              discountAmount: raw.discountAmount || 0,
              appliedDiscount: raw.appliedDiscount || null,
              pb1Tax: typeof raw.pb1Tax === 'number' ? raw.pb1Tax : 0,
              grandTotal: typeof raw.grandTotal === 'number' ? raw.grandTotal : 0,
              selectedCustomer: raw.selectedCustomer || '',
              currency: raw.currency || currency
            });
            setIsConnected(true);
            return;
          }
        }
      } catch {}
      setLastUpdateTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    }, 700);
  };

  const toggleConnectionState = () => {
    setIsConnected(prev => !prev);
  };

  const getOrderTypeLabel = (type: string) => {
    switch (type) {
      case 'catering': return 'Catering';
      case 'drive_thru': return 'Drive-Thru';
      case 'pre_order': return 'Pre-Order';
      case 'pickup': return 'Pick-up';
      default: return 'Takeaway';
    }
  };

  const totalItemsCount = data.cart.reduce((sum, it) => sum + (it.quantity || 1), 0);

  return (
    <div data-theme={theme} className={`${styles.container} ${theme === 'dark' ? 'dark' : ''}`}>
      {!isConnected ? (
        <>
          {/* ─────────────────────────────────────────────────────────── */}
          {/* OFFLINE / RECONNECTING VIEW (Screenshot Image #1)           */}
          {/* ─────────────────────────────────────────────────────────── */}
          {/* Top Yellow Warning Banner */}
          <div className={styles.offlineBanner}>
            <div className={styles.offlineBannerLeft}>
              <div className={styles.offlineBannerTitle}>
                Connection interrupted. Waiting for the latest order.
              </div>
              <div className={styles.offlineBannerSub}>
                Last confirmed update: {lastUpdateTime}
              </div>
            </div>

            <div className={styles.offlineBannerRight}>
              <button
                type="button"
                className={styles.btnTryAgain}
                onClick={handleTryAgain}
              >
                {isRetrying ? 'Checking...' : 'Try again'}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className={styles.btnFullscreen}
                title={isFullscreen ? 'Keluar Layar Penuh' : 'Mode Layar Penuh (Fullscreen)'}
                aria-label="Fullscreen"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                </svg>
              </button>
            </div>
          </div>

          {/* Main Center Area: Split Card (WifiOff Reconnecting on Left, Illustration on Right) */}
          <div className={styles.offlineMainContent}>
            <div className={styles.offlineCard}>
              {/* Left Column: WifiOff Icon + Reconnecting + Subtitle */}
              <div className={styles.offlineLeftCol}>
                <div className={styles.reconnectIconWrap}>
                  <WifiOff size={34} strokeWidth={2.4} color="#ea580c" />
                </div>
                <h2 className={styles.reconnectTitle}>Reconnecting</h2>
                <p className={styles.reconnectSubtitle}>
                  Connection interrupted. Waiting for the latest order.
                </p>
              </div>

              {/* Right Column: Receipt & Shopping Bag Vector Illustration */}
              <div className={styles.offlineRightCol}>
                <svg width="290" height="200" viewBox="0 0 290 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* Soft Background Peach/Cream Blobs */}
                  <circle cx="190" cy="110" r="70" fill="#fed7aa" fillOpacity="0.45" />
                  <circle cx="125" cy="132" r="40" fill="#fed7aa" fillOpacity="0.35" />

                  {/* Receipt Paper Outline with Zig-Zag Bottom */}
                  <path
                    d="M135 45 H208 Q216 45 216 53 V158 L206 150 L194 158 L182 150 L170 158 L158 150 L146 158 L136 150 L126 158 V53 Q126 45 135 45 Z"
                    fill="#ffffff"
                    stroke="#ea580c"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Receipt Horizontal Bars (Line Items) */}
                  <line x1="144" y1="72" x2="198" y2="72" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
                  <line x1="144" y1="94" x2="184" y2="94" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
                  <line x1="144" y1="116" x2="170" y2="116" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />

                  {/* Front Shopping Bag with Handle */}
                  <path
                    d="M196 124 L189 165 Q188 171 194 171 H229 Q235 171 234 165 L227 124 Q226 119 221 119 H202 Q197 119 196 124 Z"
                    fill="#ffffff"
                    stroke="#ea580c"
                    strokeWidth="3.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M204 119 V109 Q204 100 211.5 100 Q219 100 219 109 V119"
                    fill="none"
                    stroke="#ea580c"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            {/* Hint Below Card: Follow your items and prices here */}
            <div className={styles.offlineBottomHint}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                <path d="M8 7h8M8 12h8M8 17h4" />
              </svg>
              <span>Follow your items and prices here</span>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* ─────────────────────────────────────────────────────────── */}
          {/* TOP HEADER: Org Logo + Name + Cabang (Matches Main Header)  */}
          {/* ─────────────────────────────────────────────────────────── */}
          <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.brandingWrap}>
            {/* Organization / Brand Logo */}
            {tenant?.logo_base64 ? (
              <img src={tenant.logo_base64} alt="Logo" className={styles.tenantLogo} />
            ) : tenant?.logo_url ? (
              <img src={tenant.logo_url} alt="Logo" className={styles.tenantLogo} />
            ) : (
              <img 
                src={theme === 'dark' ? '/anvieo-dark.png' : '/anvieo-light.png'} 
                alt="Logo" 
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/anvieo.png'; }}
                className={styles.tenantLogo} 
              />
            )}

            {/* Organization Name + Wilayah • Cabang */}
            <div className={styles.tenantBranding}>
              <span className={styles.tenantName} suppressHydrationWarning>
                {mounted ? (tenant?.name || 'Grand Anvieo') : 'Grand Anvieo'}
              </span>
              <div className={styles.brandSubRow}>
                <span className={styles.brandSubText} style={{ fontWeight: 700 }} suppressHydrationWarning>
                  {mounted ? (activeWilayah || 'Wilayah Utama') : 'Wilayah Utama'}
                </span>
                {mounted && activeCabang ? (
                  <>
                    <span className={styles.brandSubDot}>•</span>
                    <span className={styles.brandSubText} style={{ fontWeight: 500 }} suppressHydrationWarning>
                      {activeCabang}
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <div className={styles.brandDivider} />

          <span className={styles.pageTitle}>Customer display</span>
        </div>

        <div className={styles.headerRight}>
          {/* Live Date & Time: Tanggal, Jam, Menit, Detik berjalan */}
          <div className={styles.liveClockWrap} suppressHydrationWarning>
            <Clock size={14} className={styles.liveClockIcon} />
            <span className={styles.liveClockDate}>
              {mounted && currentTime ? formatDate(currentTime) : ''}
            </span>
            <span className={styles.liveClockTime}>
              {mounted && currentTime ? formatTime(currentTime) : '--:--:--'}
            </span>
          </div>

          <div 
            className={styles.statusWrap}
            onClick={toggleConnectionState}
            title="Klik untuk mengubah simulasi status Online / Offline"
            style={{ cursor: 'pointer' }}
          >
            <span className={isConnected ? styles.statusDotGreen : styles.statusDotRed} />
            <span className={styles.statusText}>{isConnected ? 'Connected' : 'Offline'}</span>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className={styles.btnFullscreen}
            title={isFullscreen ? 'Keluar Layar Penuh' : 'Mode Layar Penuh (Fullscreen)'}
            aria-label="Fullscreen"
          >
            {/* Minimalist Brackets Frame Icon matching Screenshot */}
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
            </svg>
          </button>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────── */}
      {/* MAIN VIEW: 2 COLUMNS (Your Order & Order Summary)           */}
      {/* ─────────────────────────────────────────────────────────── */}
      <main className={styles.mainContent}>
        {/* Left Card: Your Order */}
        <section className={styles.orderCard}>
          <div className={styles.orderCardHeader}>
            <div>
              <h1 className={styles.orderTitle}>Your order</h1>
              <div className={styles.orderSubtitle}>
                {totalItemsCount} item{totalItemsCount === 1 ? '' : 's'}
              </div>
            </div>

            <div className={styles.orderTypeBadge}>
              <ShoppingBag size={15} color="#ea580c" />
              <span>{getOrderTypeLabel(data.orderType)}</span>
            </div>
          </div>

          {/* Cart Item Rows */}
          {data.cart.length === 0 ? (
            <div className={styles.emptyStateWrap}>
              <div className={styles.emptyStateIconCircle}>
                <ShoppingBag size={28} />
              </div>
              <div className={styles.emptyStateTitle}>Pesanan Anda Sedang Diproses</div>
              <div className={styles.emptyStateText}>
                Menu makanan dan minuman yang dipilih oleh kasir akan otomatis tampil di layar ini.
              </div>
            </div>
          ) : (
            <div className={styles.itemList}>
              {data.cart.map((item, idx) => {
                const modList = (item.modifiers || item.selected_modifiers || []).map(parseModifier);

                return (
                  <div key={`${item.product_id}-${idx}`} className={styles.itemRow}>
                    {/* Item Main Row: Image + Name/Qty + Total Price */}
                    <div className={styles.itemMainRow}>
                      <div className={styles.itemLeft}>
                        <img 
                          src={item.image_url || '/images/dishes/vanilla-caramel-cake.jpg'} 
                          alt={item.name} 
                          className={styles.itemThumb}
                        />

                        <div className={styles.itemDetails}>
                          <h3 className={styles.itemName}>{item.name}</h3>
                          <div className={styles.itemQtyPrice}>
                            {item.quantity} × {formatPrice(item.unit_price)}
                          </div>
                        </div>
                      </div>

                      <div className={styles.itemTotal}>
                        {formatPrice(item.total)}
                      </div>
                    </div>

                    {/* Modifiers Box (Matching Image #1) */}
                    {modList.length > 0 && (
                      <div className={styles.itemModifiersBox}>
                        {modList.map((mod, mIdx) => (
                          <div key={mIdx} className={styles.modifierRow}>
                            <div className={styles.modifierLeft}>
                              <SlidersHorizontal size={14} className={styles.modifierIcon} />
                              {mod.label && <span className={styles.modifierLabel}>{mod.label}</span>}
                            </div>
                            <div className={styles.modifierValue}>{mod.value}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Card: Order Summary */}
        <section className={styles.summaryCard}>
          <div>
            <div className={styles.summaryHeader}>
              {/* Orange Receipt Icon */}
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.summaryHeaderIcon}>
                <path d="M4 3V21L7 19.5L10 21L13 19.5L16 21L19 19.5L20 20V3H4Z" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8 7H16M8 11H16M8 15H13" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <h2 className={styles.summaryTitle}>Order Summary</h2>
            </div>

            <div className={styles.summaryBody}>
              {/* Subtotal */}
              <div className={styles.summaryRow}>
                <div className={styles.summaryLabelGroup}>
                  <FileText size={16} className={styles.summaryIconSubtle} />
                  <span>Subtotal</span>
                </div>
                <div className={styles.summaryValue}>
                  {formatPrice(data.subtotal)}
                </div>
              </div>

              {/* Applied Discount (if active) */}
              {data.appliedDiscount && data.discountAmount ? (
                <div className={styles.summaryRow}>
                  <div className={styles.summaryLabelGroup} style={{ color: '#ea580c' }}>
                    <FileText size={16} color="#ea580c" />
                    <span>Diskon ({data.appliedDiscount.name})</span>
                  </div>
                  <div className={styles.summaryDiscountValue}>
                    -{formatPrice(data.discountAmount)}
                  </div>
                </div>
              ) : null}

              {/* VAT / PB1 Tax */}
              <div className={styles.summaryRow}>
                <div className={styles.summaryLabelGroup}>
                  <PieChart size={16} className={styles.summaryIconSubtle} />
                  <div>
                    <div className={styles.taxTitle}>VAT 15%</div>
                    <div className={styles.summarySubLabel}>Global tax · Added to price · 15%</div>
                  </div>
                </div>
                <div className={styles.summaryValue}>
                  {formatPrice(data.pb1Tax)}
                </div>
              </div>

              {/* Divider under tax breakdown */}
              <div className={styles.summaryDivider} />
            </div>
          </div>

          {/* Bottom Total Banner (Order total in light peach container) */}
          <div className={styles.totalBanner}>
            <span className={styles.totalLabel}>Order total</span>
            <span className={styles.totalAmount}>{formatPrice(data.grandTotal)}</span>
          </div>
        </section>
      </main>
    </>
  )}

      {/* ─────────────────────────────────────────────────────────── */}
      {/* FOOTER SLOGANS                                              */}
      {/* ─────────────────────────────────────────────────────────── */}
      <footer className={styles.footer}>
        <div className={styles.footerSlogan}>
          <span className={styles.footerAccentDash} />
          <span>Good food brings people together</span>
        </div>

        <div className={styles.footerSlogan}>
          <span className={styles.footerAccentDash} />
          <span>Thank you for choosing {tenant?.name || 'Forkiva'}</span>
        </div>
      </footer>
    </div>
  );
}
