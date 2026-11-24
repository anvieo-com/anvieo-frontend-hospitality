'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Barcode, Search, Plus, Minus, Trash2, Clock, ShoppingCart, 
  Store, CheckCircle2, AlertTriangle, RefreshCw, X, ArrowLeft, 
  Sun, Moon, Layers, Banknote, Tag, Filter, User, ChevronDown, 
  Check, ArrowRight, DollarSign, ShieldAlert 
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper } from '@/lib/cookieHelper';
import { useTheme } from '@/components/ThemeProvider';
import styles from './pos.module.css';

import CashRegisterModal, { ActiveRegister } from './components/CashRegisterModal';
import PaymentModal, { CartItem } from './components/PaymentModal';
import HoldOrdersModal from './components/HoldOrdersModal';
import ThermalReceiptModal from './components/ThermalReceiptModal';

interface ProductItem {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  description?: string;
  category_id?: string;
  selling_price: number;
  qty_on_hand: number;
  qty_available: number;
  manage_stock: boolean;
  image_url?: string;
}

interface CategoryItem {
  id: string;
  name: string;
}

interface WarehouseItem {
  id: string;
  warehouse_name: string;
  code?: string;
}

export default function POSMinimarketPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  // Reference for Barcode Scanner Input Auto-Focus
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Active User & Cashier info
  const [cashierName, setCashierName] = useState<string>('Kasir');

  // Warehouses & Active Store
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('');

  // Active Cash Register / Shift
  const [activeRegister, setActiveRegister] = useState<ActiveRegister | null>(null);
  const [isRegisterLoading, setIsRegisterLoading] = useState<boolean>(true);

  // Categories & Products Catalog
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [isProductsLoading, setIsProductsLoading] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [barcodeInput, setBarcodeInput] = useState<string>('');

  // Cart State
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState<string>('Walk-in Guest');
  const [orderDiscount, setOrderDiscount] = useState<number>(0);
  const [taxEnabled, setTaxEnabled] = useState<boolean>(false); // PPN 11%

  // Held Drafts count
  const [heldOrdersCount, setHeldOrdersCount] = useState<number>(0);

  // Toast / Alert banner
  const [alertMessage, setAlertMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Modals state
  const [showShiftModal, setShowShiftModal] = useState<boolean>(false);
  const [showPaymentModal, setShowPaymentModal] = useState<boolean>(false);
  const [showHoldModal, setShowHoldModal] = useState<boolean>(false);
  const [showReceiptModal, setShowReceiptModal] = useState<boolean>(false);
  const [lastCompletedSale, setLastCompletedSale] = useState<any>(null);

  const formatRupiah = (val: number) => `Rp ${Number(val || 0).toLocaleString('id-ID')}`;

  // Helper to show temporary notification
  const notify = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setAlertMessage({ text, type });
    setTimeout(() => setAlertMessage(null), 3500);
  };

  // 1. Initial Load: user, warehouses, shift, categories
  useEffect(() => {
    try {
      const userStr = cookieHelper.get('user');
      if (userStr) {
        const u = JSON.parse(userStr);
        setCashierName(u.name || u.full_name || u.email || 'Kasir');
      }
    } catch {
      // ignore
    }

    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      // 1. Fetch Warehouses
      const whRes = await api.get('/inventory/warehouses');
      const whList = Array.isArray(whRes) ? whRes : whRes?.data || [];
      setWarehouses(whList);

      const defaultWh = whList[0]?.id || '';
      setSelectedWarehouseId(defaultWh);

      // 2. Fetch Categories
      try {
        const catRes = await api.get('/inventory/categories');
        const catList = Array.isArray(catRes) ? catRes : catRes?.data || [];
        setCategories(catList);
      } catch (cErr) {
        console.warn('Failed to fetch categories:', cErr);
      }

      // 3. Fetch Active Shift
      await refreshActiveRegister();

      // 4. Fetch Products for default warehouse
      if (defaultWh) {
        fetchProducts(defaultWh);
        fetchHeldDraftsCount(defaultWh);
      }
    } catch (err: any) {
      console.error('Error loading initial POS data:', err);
      notify('Gagal memuat data master POS', 'error');
    }
  };

  // Refresh active register
  const refreshActiveRegister = async () => {
    setIsRegisterLoading(true);
    try {
      const res = await api.get('/pos/registers/current');
      const regData = res?.data || (res && res.id ? res : null);
      if (regData && regData.status === 'open') {
        setActiveRegister(regData);
      } else {
        setActiveRegister(null);
      }
    } catch (err) {
      console.warn('Unable to check active register:', err);
      setActiveRegister(null);
    } finally {
      setIsRegisterLoading(false);
    }
  };

  // Fetch held drafts count
  const fetchHeldDraftsCount = async (whId: string) => {
    try {
      const endpoint = whId ? `/pos/drafts?warehouse_id=${whId}` : '/pos/drafts';
      const res = await api.get(endpoint);
      const list = res?.data || (Array.isArray(res) ? res : []);
      setHeldOrdersCount(list.length);
    } catch {
      // ignore
    }
  };

  // Fetch Sellable Products
  const fetchProducts = useCallback(async (warehouseId: string, search?: string, catId?: string) => {
    setIsProductsLoading(true);
    try {
      const params = new URLSearchParams();
      if (warehouseId) params.set('warehouse_id', warehouseId);
      if (search && search.trim()) params.set('search_term', search.trim());
      if (catId && catId !== 'all') params.set('category_id', catId);
      params.set('limit', '100');

      const res = await api.get(`/pos/products?${params.toString()}`);
      const list = res?.data || (Array.isArray(res) ? res : []);
      setProducts(list);
    } catch (err) {
      console.error('Failed to query products:', err);
      notify('Gagal memuat katalog produk', 'error');
    } finally {
      setIsProductsLoading(false);
    }
  }, []);

  // On Warehouse change
  const handleWarehouseChange = (whId: string) => {
    setSelectedWarehouseId(whId);
    fetchProducts(whId, searchTerm, selectedCategoryId);
    fetchHeldDraftsCount(whId);
    barcodeInputRef.current?.focus();
  };

  // On Category change
  const handleCategorySelect = (catId: string) => {
    setSelectedCategoryId(catId);
    fetchProducts(selectedWarehouseId, searchTerm, catId);
    barcodeInputRef.current?.focus();
  };

  // On Search input
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value;
    setSearchTerm(term);
    fetchProducts(selectedWarehouseId, term, selectedCategoryId);
  };

  // 2. Barcode Scanner Handling
  const handleBarcodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const code = barcodeInput.trim();
      if (!code) return;

      // Find product matching barcode or SKU
      const matched = products.find(
        (p) =>
          (p.barcode && p.barcode.toLowerCase() === code.toLowerCase()) ||
          (p.sku && p.sku.toLowerCase() === code.toLowerCase())
      );

      if (matched) {
        addToCart(matched);
        setBarcodeInput('');
        notify(`Ditambahkan: ${matched.name}`, 'success');
      } else {
        // Query backend dynamically if not in currently loaded 100 products
        lookupAndAddByBarcode(code);
      }
    }
  };

  // Lookup product dynamically from backend by barcode/sku
  const lookupAndAddByBarcode = async (code: string) => {
    try {
      const params = new URLSearchParams();
      if (selectedWarehouseId) params.set('warehouse_id', selectedWarehouseId);
      params.set('search_term', code.trim());
      params.set('limit', '1');
      const res = await api.get(`/pos/products?${params.toString()}`);
      const list = res?.data || (Array.isArray(res) ? res : []);
      if (list && list.length > 0) {
        addToCart(list[0]);
        setBarcodeInput('');
        notify(`Ditambahkan: ${list[0].name}`, 'success');
      } else {
        notify(`Produk dengan Barcode/SKU "${code}" tidak ditemukan`, 'error');
      }
    } catch {
      notify(`Gagal mencari barcode "${code}"`, 'error');
    } finally {
      barcodeInputRef.current?.focus();
    }
  };

  // 3. Cart Management
  const addToCart = (product: ProductItem) => {
    const qtyAvail = Number(product.qty_available ?? product.qty_on_hand ?? 0);
    if (product.manage_stock && qtyAvail <= 0) {
      notify(`Produk "${product.name}" sedang habis stok`, 'error');
      return;
    }

    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.product_id === product.id);
      if (existingIndex >= 0) {
        const copy = [...prev];
        const existing = copy[existingIndex];
        const newQty = existing.quantity + 1;
        copy[existingIndex] = {
          ...existing,
          quantity: newQty,
          subtotal: newQty * existing.unit_price - (existing.discount || 0),
        };
        return copy;
      } else {
        const price = Number(product.selling_price || 0);
        const newItem: CartItem = {
          product_id: product.id,
          sku: product.sku || product.barcode || 'PROD',
          name: product.name,
          quantity: 1,
          unit_price: price,
          discount: 0,
          tax: 0,
          subtotal: price,
        };
        return [...prev, newItem];
      }
    });

    barcodeInputRef.current?.focus();
  };

  const updateItemQuantity = (index: number, newQty: number) => {
    if (newQty <= 0) {
      removeItem(index);
      return;
    }
    setCartItems((prev) => {
      const copy = [...prev];
      const item = copy[index];
      copy[index] = {
        ...item,
        quantity: newQty,
        subtotal: newQty * item.unit_price - (item.discount || 0),
      };
      return copy;
    });
  };

  const removeItem = (index: number) => {
    setCartItems((prev) => prev.filter((_, i) => i !== index));
    barcodeInputRef.current?.focus();
  };

  const clearCart = () => {
    if (cartItems.length === 0) return;
    if (window.confirm('Kosongkan semua item di keranjang?')) {
      setCartItems([]);
      setOrderDiscount(0);
      barcodeInputRef.current?.focus();
    }
  };

  // 4. Cart Calculations
  const subtotal = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + item.subtotal, 0);
  }, [cartItems]);

  const taxAmount = useMemo(() => {
    if (!taxEnabled) return 0;
    // PPN 11% after discount
    const net = Math.max(0, subtotal - orderDiscount);
    return Math.round(net * 0.11);
  }, [subtotal, orderDiscount, taxEnabled]);

  const grandTotal = useMemo(() => {
    const net = Math.max(0, subtotal - orderDiscount);
    return net + taxAmount;
  }, [subtotal, orderDiscount, taxAmount]);

  // 5. Hold Cart / Recall Drafts
  const handleHoldCart = async () => {
    if (cartItems.length === 0) {
      notify('Keranjang belanja masih kosong', 'error');
      return;
    }

    const draftName = window.prompt('Masukkan nama / keterangan antrian pelanggan:', customerName || 'Pelanggan #1');
    if (!draftName) return;

    try {
      await api.post('/pos/drafts', {
        draft_name: draftName,
        customer_name: customerName,
        warehouse_id: selectedWarehouseId || null,
        cash_register_id: activeRegister?.id || null,
        subtotal: subtotal,
        items: cartItems.map((item) => ({
          product_id: item.product_id,
          variant_id: item.variant_id || null,
          product_code: item.sku,
          product_name: item.name,
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount: item.discount || 0,
          tax: item.tax || 0,
          subtotal: item.subtotal,
        })),
      });

      setCartItems([]);
      setOrderDiscount(0);
      notify(`Pesanan "${draftName}" berhasil ditahan`, 'success');
      fetchHeldDraftsCount(selectedWarehouseId);
    } catch (err: any) {
      notify(err.message || 'Gagal menahan pesanan', 'error');
    }
  };

  const handleRecallOrder = (draftData: any) => {
    if (draftData && Array.isArray(draftData.items)) {
      const recalledItems: CartItem[] = draftData.items.map((i: any) => ({
        product_id: i.product_id,
        variant_id: i.variant_id,
        sku: i.product_code || 'PROD',
        name: i.product_name,
        quantity: Number(i.quantity || 1),
        unit_price: Number(i.unit_price || 0),
        discount: Number(i.discount || 0),
        tax: Number(i.tax || 0),
        subtotal: Number(i.subtotal || 0),
      }));

      setCartItems(recalledItems);
      setCustomerName(draftData.customer_name || 'Walk-in Guest');
      notify(`Pesanan "${draftData.draft_name || 'Antrian'}" dimuat ke keranjang`, 'success');
      fetchHeldDraftsCount(selectedWarehouseId);
    }
  };

  // 6. Global Keyboard Shortcuts: F2 (Scanner), F4 (Hold), F8 (Held List), F9 (Shift), F12 (Pay), Esc (Close modal)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape key always closes any active modal
      if (e.key === 'Escape') {
        setShowShiftModal(false);
        setShowPaymentModal(false);
        setShowHoldModal(false);
        setShowReceiptModal(false);
        return;
      }

      // If any modal is currently open, ignore all F-key triggers
      const isAnyModalOpen = showShiftModal || showPaymentModal || showHoldModal || showReceiptModal;
      if (isAnyModalOpen) {
        return;
      }

      if (e.key === 'F2') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        handleHoldCart();
      } else if (e.key === 'F8') {
        e.preventDefault();
        setShowHoldModal(true);
      } else if (e.key === 'F9') {
        e.preventDefault();
        setShowShiftModal(true);
      } else if (e.key === 'F12') {
        e.preventDefault();
        if (cartItems.length > 0) {
          setShowPaymentModal(true);
        } else {
          notify('Keranjang belanja kosong', 'error');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    cartItems, customerName, subtotal, selectedWarehouseId, activeRegister,
    showShiftModal, showPaymentModal, showHoldModal, showReceiptModal
  ]);

  // On Successful Checkout
  const handleCheckoutSuccess = (saleData: any) => {
    setLastCompletedSale(saleData);
    setCartItems([]);
    setOrderDiscount(0);
    setShowReceiptModal(true);
    refreshActiveRegister();
    notify('Pembayaran berhasil diproses!', 'success');
  };

  // Active warehouse name
  const activeWarehouseObj = warehouses.find((w) => w.id === selectedWarehouseId);

  return (
    <div className={styles.posContainer}>
      {/* ─────────────────────────────────────────────────────────────
         TOP SYSTEM NAVBAR
         ───────────────────────────────────────────────────────────── */}
      <header className={styles.topNav}>
        {/* Left: Back button & Brand */}
        <div className={styles.navLeft}>
          <button 
            type="button" 
            className={styles.btnSecondary} 
            onClick={() => router.push('/dashboard')}
            title="Kembali ke Dashboard Portal"
          >
            <ArrowLeft size={16} />
            <span>Portal</span>
          </button>

          <div className={styles.brandBadge}>
            <Store size={18} />
            <span>POS MINIMARKET</span>
          </div>

          {/* Warehouse / Outlet Selector */}
          <div className={styles.warehouseSelector}>
            <Store size={14} className="text-slate-500" />
            <select
              value={selectedWarehouseId}
              onChange={(e) => handleWarehouseChange(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: '13px',
                fontWeight: 600,
                color: 'inherit',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.warehouse_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Center: Shift status badge */}
        <div className={styles.navCenter} style={{ justifyContent: 'center' }}>
          <button
            type="button"
            className={`${styles.shiftStatusBadge} ${activeRegister ? styles.shiftOpen : styles.shiftClosed}`}
            onClick={() => setShowShiftModal(true)}
            title="Klik untuk membuka/menutup shift kasir atau mencatat arus kas (F9)"
          >
            {activeRegister ? (
              <>
                <CheckCircle2 size={14} />
                <span>Shift Buka &bull; {cashierName} (F9)</span>
              </>
            ) : (
              <>
                <ShieldAlert size={14} />
                <span>Shift Tutup &bull; Klik Buka Kasir (F9)</span>
              </>
            )}
          </button>
        </div>

        {/* Right: Quick actions, Theme, User */}
        <div className={styles.navRight}>
          {/* Held Orders button */}
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => setShowHoldModal(true)}
            title="Lihat antrian pesanan ditahan (F8)"
          >
            <Layers size={16} />
            <span>Antrian (F8)</span>
            {heldOrdersCount > 0 && (
              <span className={styles.cartBadge} style={{ backgroundColor: '#d97706' }}>
                {heldOrdersCount}
              </span>
            )}
          </button>

          {/* Shift Management button */}
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => setShowShiftModal(true)}
            title="Buka / Tutup Kasir / Arus Kas"
          >
            <Banknote size={16} />
            <span>Kasir</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            className={styles.navIconButton}
            onClick={toggleTheme}
            aria-label="Ganti mode gelap/terang"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      {/* Alert / Notification banner */}
      {alertMessage && (
        <div
          style={{
            position: 'absolute',
            top: '64px',
            right: '20px',
            zIndex: 100,
            padding: '10px 16px',
            borderRadius: '8px',
            backgroundColor:
              alertMessage.type === 'success'
                ? '#064e3b'
                : alertMessage.type === 'error'
                ? '#7f1d1d'
                : '#1e293b',
            color: '#ffffff',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {alertMessage.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-400" />
          ) : (
            <AlertTriangle size={16} className="text-rose-400" />
          )}
          <span>{alertMessage.text}</span>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
         MAIN SPLIT VIEW
         ───────────────────────────────────────────────────────────── */}
      <main className={styles.mainLayout}>
        {/* LEFT COLUMN: CATALOG & BARCODE SCANNER */}
        <section className={styles.catalogColumn}>
          {/* Header: Barcode scanner & search */}
          <div className={styles.catalogHeader}>
            <div className={styles.searchBarWrapper}>
              {/* Barcode Quick Scanner Box */}
              <div className={styles.barcodeScanBox}>
                <Barcode size={20} className="text-emerald-600" />
                <input
                  ref={barcodeInputRef}
                  type="text"
                  className={styles.barcodeInput}
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={handleBarcodeKeyDown}
                  placeholder="Scan Barcode / Ketik SKU lalu tekan ENTER... (F2)"
                  autoFocus
                />
              </div>

              {/* Text Search Filter */}
              <div className={styles.searchFilterBox}>
                <Search size={16} className="text-slate-400" />
                <input
                  type="text"
                  className={styles.searchInput}
                  value={searchTerm}
                  onChange={handleSearchChange}
                  placeholder="Cari nama barang..."
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      fetchProducts(selectedWarehouseId, '', selectedCategoryId);
                    }}
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8' }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className={styles.categoryPills}>
              <button
                type="button"
                className={`${styles.categoryPill} ${selectedCategoryId === 'all' ? styles.categoryPillActive : ''}`}
                onClick={() => handleCategorySelect('all')}
              >
                Semua Kategori
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`${styles.categoryPill} ${selectedCategoryId === c.id ? styles.categoryPillActive : ''}`}
                  onClick={() => handleCategorySelect(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Product Cards Grid Area */}
          <div className={styles.catalogGridArea}>
            {isProductsLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '300px', color: '#64748b', gap: '8px' }}>
                <RefreshCw size={28} className="animate-spin text-emerald-600" />
                <span style={{ fontSize: '13px' }}>Memuat katalog produk...</span>
              </div>
            ) : products.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '300px', color: '#94a3b8', gap: '10px' }}>
                <Store size={40} strokeWidth={1.5} />
                <div style={{ textAlign: 'center' }}>
                  <p style={{ margin: 0, fontWeight: 600, color: '#475569', fontSize: '14px' }}>
                    Tidak Ada Produk Ditemukan
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: '12px' }}>
                    Pastikan produk telah didaftarkan di master barang dan dialokasikan ke gudang toko ini.
                  </p>
                </div>
              </div>
            ) : (
              <div className={styles.productGrid}>
                {products.map((p) => {
                  const qtyAvail = Number(p.qty_available ?? p.qty_on_hand ?? 0);
                  const isOutOfStock = p.manage_stock && qtyAvail <= 0;
                  const isLowStock = p.manage_stock && qtyAvail > 0 && qtyAvail <= 10;

                  return (
                    <div
                      key={p.id}
                      className={`${styles.productCard} ${isOutOfStock ? styles.productCardOutOfStock : ''}`}
                      onClick={() => {
                        if (isOutOfStock) {
                          notify(`Produk "${p.name}" sedang habis stok`, 'error');
                          return;
                        }
                        addToCart(p);
                      }}
                      title={isOutOfStock ? 'Stok habis' : `Klik untuk menambahkan ${p.name} ke keranjang`}
                    >
                      <div>
                        <div className={styles.productSku}>{p.sku || p.barcode || 'NO-SKU'}</div>
                        <div className={styles.productName}>{p.name}</div>
                      </div>

                      <div className={styles.cardBottom}>
                        <div className={styles.productPrice}>{formatRupiah(p.selling_price)}</div>
                        {p.manage_stock && (
                          <div
                            className={`${styles.stockBadge} ${
                              isOutOfStock ? styles.stockOut : isLowStock ? styles.stockLow : styles.stockOk
                            }`}
                          >
                            {isOutOfStock ? 'Habis' : `Stok: ${qtyAvail}`}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: CART & CHECKOUT PANEL */}
        <aside className={styles.cartColumn}>
          {/* Cart Header */}
          <div className={styles.cartHeader}>
            <div className={styles.cartTitle}>
              <ShoppingCart size={18} className="text-emerald-600" />
              <span>Keranjang Belanja</span>
              <span className={styles.cartBadge}>{cartItems.length}</span>
            </div>

            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#94a3b8',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
                title="Kosongkan keranjang"
              >
                <Trash2 size={14} />
                <span>Kosongkan</span>
              </button>
            )}
          </div>

          {/* Customer Input Tag */}
          <div className={styles.customerTag}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={14} />
              <span>Pelanggan:</span>
            </div>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nama pelanggan..."
              style={{
                border: 'none',
                background: 'transparent',
                textAlign: 'right',
                fontWeight: 600,
                color: 'inherit',
                outline: 'none',
                fontSize: '12px',
              }}
            />
          </div>

          {/* Cart Items Scroll List */}
          <div className={styles.cartItemsList}>
            {cartItems.length === 0 ? (
              <div className={styles.cartEmpty}>
                <ShoppingCart size={40} strokeWidth={1.5} />
                <p style={{ margin: 0, fontWeight: 600, fontSize: '13px' }}>Keranjang Kosong</p>
                <p style={{ margin: 0, fontSize: '12px' }}>
                  Scan barcode atau klik produk di katalog untuk menambahkan ke transaksi.
                </p>
              </div>
            ) : (
              cartItems.map((item, idx) => (
                <div key={idx} className={styles.cartItemRow}>
                  <div className={styles.cartItemTop}>
                    <div>
                      <div className={styles.cartItemTitle}>{item.name}</div>
                      <div className={styles.cartItemSku}>{item.sku}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      style={{ border: 'none', background: 'transparent', color: '#94a3b8', cursor: 'pointer', padding: '2px' }}
                      title="Hapus baris"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className={styles.cartItemBottom}>
                    <div className={styles.stepperGroup}>
                      <button
                        type="button"
                        className={styles.stepperBtn}
                        onClick={() => updateItemQuantity(idx, item.quantity - 1)}
                        aria-label="Kurangi kuantitas"
                      >
                        <Minus size={12} />
                      </button>
                      <input
                        type="number"
                        min="1"
                        className={styles.stepperInput}
                        value={item.quantity}
                        onChange={(e) => updateItemQuantity(idx, Math.max(1, Number(e.target.value)))}
                      />
                      <button
                        type="button"
                        className={styles.stepperBtn}
                        onClick={() => updateItemQuantity(idx, item.quantity + 1)}
                        aria-label="Tambah kuantitas"
                      >
                        <Plus size={12} />
                      </button>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div className={styles.cartItemLineTotal}>{formatRupiah(item.subtotal)}</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        @{formatRupiah(item.unit_price)}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Footer & Checkout */}
          <div className={styles.cartFooter}>
            {/* Subtotal */}
            <div className={styles.summaryRow}>
              <span>Subtotal:</span>
              <span className={styles.summaryRowValue}>{formatRupiah(subtotal)}</span>
            </div>

            {/* Discount */}
            <div className={styles.summaryRow}>
              <span>Diskon Belanja:</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={orderDiscount || ''}
                  onChange={(e) => setOrderDiscount(Math.max(0, Number(e.target.value)))}
                  placeholder="0"
                  style={{
                    width: '70px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                    textAlign: 'right',
                  }}
                />
              </div>
            </div>

            {/* PPN 11% Toggle */}
            <div className={styles.summaryRow}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={taxEnabled}
                  onChange={(e) => setTaxEnabled(e.target.checked)}
                />
                <span>PPN (11%):</span>
              </label>
              <span className={styles.summaryRowValue}>{formatRupiah(taxAmount)}</span>
            </div>

            {/* Grand Total */}
            <div className={styles.grandTotalRow}>
              <span className={styles.grandTotalLabel}>TOTAL BAYAR:</span>
              <span className={styles.grandTotalAmount}>{formatRupiah(grandTotal)}</span>
            </div>

            {/* Action buttons: Hold Cart & Pay */}
            <div className={styles.cartActionButtons}>
              <button
                type="button"
                className={styles.btnHoldCart}
                onClick={handleHoldCart}
                disabled={cartItems.length === 0}
                title="Tahan transaksi saat ini (F4)"
              >
                <Clock size={16} />
                <span>Tahan (F4)</span>
              </button>

              <button
                type="button"
                className={styles.btnHoldCart}
                onClick={() => setShowHoldModal(true)}
                title="Buka antrian pesanan ditahan (F8)"
              >
                <Layers size={16} />
                <span>Antrian ({heldOrdersCount})</span>
              </button>
            </div>

            {/* Pay Button */}
            <button
              type="button"
              className={styles.btnPayCheckout}
              disabled={cartItems.length === 0}
              onClick={() => setShowPaymentModal(true)}
              title="Selesaikan transaksi kasir (F12 / Spasi)"
            >
              <Banknote size={20} />
              <span>BAYAR &bull; {formatRupiah(grandTotal)} (F12)</span>
            </button>
          </div>
        </aside>
      </main>

      {/* ─────────────────────────────────────────────────────────────
         MODALS
         ───────────────────────────────────────────────────────────── */}
      {/* 1. Cash Register Shift Modal */}
      <CashRegisterModal
        isOpen={showShiftModal}
        onClose={() => setShowShiftModal(false)}
        activeRegister={activeRegister}
        activeWarehouseId={selectedWarehouseId}
        warehouseName={activeWarehouseObj?.warehouse_name || 'Toko Minimarket'}
        onRegisterUpdated={refreshActiveRegister}
      />

      {/* 2. Payment Modal */}
      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        warehouseId={selectedWarehouseId}
        cashRegisterId={activeRegister?.id}
        cartItems={cartItems}
        subtotal={subtotal}
        discountAmount={orderDiscount}
        taxAmount={taxAmount}
        grandTotal={grandTotal}
        customerName={customerName}
        onSuccess={handleCheckoutSuccess}
      />

      {/* 3. Hold Orders Modal */}
      <HoldOrdersModal
        isOpen={showHoldModal}
        onClose={() => setShowHoldModal(false)}
        warehouseId={selectedWarehouseId}
        onRecallOrder={handleRecallOrder}
        onDraftsUpdated={() => fetchHeldDraftsCount(selectedWarehouseId)}
      />

      {/* 4. Thermal Receipt Modal */}
      <ThermalReceiptModal
        isOpen={showReceiptModal}
        onClose={() => setShowReceiptModal(false)}
        saleData={lastCompletedSale}
        onNewTransaction={() => {
          setShowReceiptModal(false);
          setLastCompletedSale(null);
          barcodeInputRef.current?.focus();
        }}
      />
    </div>
  );
}
