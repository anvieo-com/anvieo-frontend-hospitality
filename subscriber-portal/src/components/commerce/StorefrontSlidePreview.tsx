'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Eye, Globe, Ship, ShoppingCart, Search, Package, CheckCircle2, 
  ArrowRight, Award, Plus, Minus, Smartphone, Tablet, Monitor, 
  ExternalLink, Sparkles, Check, ChevronDown, Layers
} from 'lucide-react';
import { api } from '@/lib/api';

interface StorefrontSlidePreviewProps {
  isOpen: boolean;
  onClose: () => void;
  initialTemplateCode?: string;
  storeData?: any;
  onTemplateApplied?: (newCode: string) => void;
}

const TEMPLATE_STYLES: Record<string, {
  name: string;
  badge: string;
  headerBg: string;
  heroBg: string;
  accentColor: string;
  cardBorder: string;
  isDark: boolean;
}> = {
  'basic-store': {
    name: 'Clean Minimal Store',
    badge: 'Universal Retail',
    headerBg: '#ffffff',
    heroBg: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
    accentColor: '#2563eb',
    cardBorder: '#e2e8f0',
    isDark: false,
  },
  'export-import-b2b': {
    name: 'Global Trade & Export Gateway',
    badge: 'Export-Import B2B',
    headerBg: '#0f172a',
    heroBg: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0369a1 100%)',
    accentColor: '#0ea5e9',
    cardBorder: '#334155',
    isDark: true,
  },
  'domestic-retail-modern': {
    name: 'Modern D2C & Retail Express',
    badge: 'Fast Retail',
    headerBg: '#ffffff',
    heroBg: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 50%, #fecdd3 100%)',
    accentColor: '#e11d48',
    cardBorder: '#fecdd3',
    isDark: false,
  },
  'industrial-machinery': {
    name: 'Industrial Equipment & Machinery',
    badge: 'Heavy Industrial',
    headerBg: '#090d16',
    heroBg: 'linear-gradient(135deg, #090d16 0%, #1a2234 100%)',
    accentColor: '#ea580c',
    cardBorder: '#1e293b',
    isDark: true,
  },
  'fmcg-agriculture-fresh': {
    name: 'Agro Commodities & Fresh Produce',
    badge: 'Agriculture & FMCG',
    headerBg: '#ffffff',
    heroBg: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
    accentColor: '#16a34a',
    cardBorder: '#bbf7d0',
    isDark: false,
  },
  'luxury-boutique': {
    name: 'Artisanal Luxury & Heritage Showcase',
    badge: 'High-End Luxury',
    headerBg: '#050505',
    heroBg: 'radial-gradient(ellipse at top, #18181b 0%, #050505 100%)',
    accentColor: '#d97706',
    cardBorder: '#27272a',
    isDark: true,
  },
};

export default function StorefrontSlidePreview({
  isOpen,
  onClose,
  initialTemplateCode,
  storeData,
  onTemplateApplied,
}: StorefrontSlidePreviewProps) {
  const [activeTemplateCode, setActiveTemplateCode] = useState<string>('export-import-b2b');
  const [deviceView, setDeviceView] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [applying, setApplying] = useState(false);

  // Cart & Checkout state in preview
  const [cart, setCart] = useState<Array<{ product: any; quantity: number }>>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<any | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<any | null>(null);

  // RFQ Form in preview
  const [orderType, setOrderType] = useState<'domestic_retail' | 'export_b2b' | 'rfq_inquiry'>('export_b2b');
  const [customerName, setCustomerName] = useState('International Buyer');
  const [customerEmail, setCustomerEmail] = useState('buyer@globaltrade.com');
  const [customerCompany, setCustomerCompany] = useState('EuroAsia Import Corp');
  const [destinationCountry, setDestinationCountry] = useState('Germany');
  const [destinationPort, setDestinationPort] = useState('Port of Hamburg');
  const [incoterm, setIncoterm] = useState('CIF');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (initialTemplateCode) {
        setActiveTemplateCode(initialTemplateCode);
      } else if (storeData?.template_code) {
        setActiveTemplateCode(storeData.template_code);
      }
    }
  }, [isOpen, initialTemplateCode, storeData]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

const DEFAULT_DEMO_PRODUCTS = [
  {
    id: 'demo-1',
    name: 'Sumatra Mandheling Arabica Green Coffee Beans G1',
    sku: 'EXP-COF-001',
    hs_code: '0901.11.10',
    description: 'Specialty grade single origin green coffee beans, triple picked, moisture 12%, max defect 3%. Export packaging 60kg jute bag with GrainPro liner.',
    price: 135000,
    export_price_usd: 8.50,
    currency: 'USD',
    moq: 500,
    incoterm: 'FOB',
    origin_country: 'Indonesia',
    image_url: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=800&auto=format&fit=crop&q=80',
    stock_status: 'in_stock',
    unit: 'kg',
    rating: 4.9,
    reviews_count: 28,
  },
  {
    id: 'demo-2',
    name: 'Premium Virgin Coconut Oil (VCO) Cold Pressed Food Grade',
    sku: 'EXP-VCO-002',
    hs_code: '1513.19.90',
    description: '100% pure organic virgin coconut oil cold pressed, unrefined, USDA & EU Organic certified. Available in 200L steel drums or 1000L IBC totes.',
    price: 55000,
    export_price_usd: 3.45,
    currency: 'USD',
    moq: 1000,
    incoterm: 'CIF',
    origin_country: 'Indonesia',
    image_url: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=800&auto=format&fit=crop&q=80',
    stock_status: 'in_stock',
    unit: 'liter',
    rating: 4.8,
    reviews_count: 42,
  },
  {
    id: 'demo-3',
    name: 'Teak Wood Minimalist Dining Table 8-Seater (SVLK Certified)',
    sku: 'EXP-FURN-003',
    hs_code: '9403.60.90',
    description: 'Solid plantation Indonesian teak wood kiln dried 10-12% moisture. Handcrafted natural matte PU finish. SVLK / FLEGT licensed for European & US export.',
    price: 8500000,
    export_price_usd: 540.00,
    currency: 'USD',
    moq: 10,
    incoterm: 'FOB',
    origin_country: 'Indonesia',
    image_url: 'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?w=800&auto=format&fit=crop&q=80',
    stock_status: 'in_stock',
    unit: 'pcs',
    rating: 5.0,
    reviews_count: 15,
  },
  {
    id: 'demo-4',
    name: 'Coconut Shell Charcoal Briquettes for Shisha & BBQ',
    sku: 'EXP-BRQ-004',
    hs_code: '4402.90.10',
    description: 'High calorie 7200 kcal/kg coconut charcoal briquettes, cube 25x25x25mm, burning time 2.5 hours, white ash < 2.5%, odorless and smokeless.',
    price: 22000,
    export_price_usd: 1.35,
    currency: 'USD',
    moq: 2000,
    incoterm: 'FOB',
    origin_country: 'Indonesia',
    image_url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&auto=format&fit=crop&q=80',
    stock_status: 'in_stock',
    unit: 'kg',
    rating: 4.7,
    reviews_count: 56,
  },
  {
    id: 'demo-5',
    name: 'Organic Whole Dried Cloves Lalpari Handpicked Grade A',
    sku: 'EXP-SPICE-005',
    hs_code: '0907.10.00',
    description: 'Indonesian Maluku handpicked whole dried cloves Lalpari grade, eugenol content >18%, moisture <11%, headless <2%. 50kg PP bags.',
    price: 145000,
    export_price_usd: 9.20,
    currency: 'USD',
    moq: 500,
    incoterm: 'CIF',
    origin_country: 'Indonesia',
    image_url: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800&auto=format&fit=crop&q=80',
    stock_status: 'in_stock',
    unit: 'kg',
    rating: 4.9,
    reviews_count: 31,
  },
  {
    id: 'demo-6',
    name: 'Handwoven Natural Rattan Dining Chair with Iron Legs',
    sku: 'EXP-RAT-006',
    hs_code: '9401.52.00',
    description: 'Eco-friendly natural Kalimantan peel rattan handwoven onto black powder-coated steel frame. Stackable design for container loading efficiency.',
    price: 1200000,
    export_price_usd: 78.00,
    currency: 'USD',
    moq: 50,
    incoterm: 'FOB',
    origin_country: 'Indonesia',
    image_url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&auto=format&fit=crop&q=80',
    stock_status: 'in_stock',
    unit: 'pcs',
    rating: 4.8,
    reviews_count: 19,
  },
];

  // Load products & categories from portal API
  useEffect(() => {
    if (!isOpen) return;
    async function loadCatalog() {
      setLoading(true);
      try {
        const [prodRes, catRes] = await Promise.all([
          api.get('/commerce/products').catch(() => []),
          api.get('/commerce/categories').catch(() => []),
        ]);
        const fetchedProds = Array.isArray(prodRes) && prodRes.length > 0 ? prodRes : DEFAULT_DEMO_PRODUCTS;
        setProducts(fetchedProds);
        setCategories(Array.isArray(catRes) ? catRes : []);
      } catch {
        setProducts(DEFAULT_DEMO_PRODUCTS);
      } finally {
        setLoading(false);
      }
    }
    loadCatalog();
  }, [isOpen]);

  const tplStyle = TEMPLATE_STYLES[activeTemplateCode] || TEMPLATE_STYLES['basic-store'];

  // Handle 1-click apply template
  const handleApplyTemplate = async () => {
    setApplying(true);
    try {
      await api.post('/commerce/store/choose-template', {
        template_code: activeTemplateCode,
        apply_default_theme: true,
      });
      if (onTemplateApplied) {
        onTemplateApplied(activeTemplateCode);
      }
      alert(`Sukses! Template '${tplStyle.name}' berhasil diterapkan ke web storefront Anda.`);
    } catch (err: any) {
      alert(`Gagal menerapkan template: ${err?.message || 'Error'}`);
    } finally {
      setApplying(false);
    }
  };

  const formatPrice = (usd: number, idr?: number) => {
    if (selectedCurrency === 'IDR') {
      const val = idr || usd * 16000;
      return `Rp ${new Intl.NumberFormat('id-ID').format(val)}`;
    }
    if (selectedCurrency === 'EUR') {
      return `€ ${new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2 }).format(usd * 0.92)}`;
    }
    if (selectedCurrency === 'CNY') {
      return `¥ ${new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2 }).format(usd * 7.25)}`;
    }
    return `$ ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2 }).format(usd)}`;
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = activeCategory === 'all' || p.category_id === activeCategory;
      const matchesSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase()) || (p.hs_code && p.hs_code.includes(searchQuery));
      return matchesCat && matchesSearch;
    });
  }, [products, activeCategory, searchQuery]);

  const addToCart = (product: any) => {
    const qty = product.moq || 1;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) => item.product.id === product.id ? { ...item, quantity: item.quantity + qty } : item);
      }
      return [...prev, { product, quantity: qty }];
    });
    setIsCartOpen(true);
  };

  const cartSubtotalUsd = useMemo(() => {
    return cart.reduce((sum, item) => {
      const price = Number(item.product.export_price_usd) || (Number(item.product.price) / 16000) || 0;
      return sum + price * item.quantity;
    }, 0);
  }, [cart]);

  if (!isOpen) return null;

  return (
    <>
      <style>{`
        @keyframes slideInFromRight95 {
          0% {
            transform: translateX(100%);
            opacity: 0.5;
          }
          100% {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes fadeInBackdrop95 {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
      `}</style>
      <div style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        backgroundColor: 'rgba(2, 6, 23, 0.65)',
        backdropFilter: 'blur(8px)',
        animation: 'fadeInBackdrop95 0.25s ease-out forwards',
        overflow: 'hidden',
      }}>
        {/* Backdrop click area (covers the whole screen and 5% left margin) */}
        <div 
          style={{ position: 'absolute', inset: 0, cursor: 'pointer' }}
          onClick={onClose}
          title="Klik di luar untuk menutup preview"
        />

        {/* 95% SLIDER DRAWER FROM RIGHT */}
        <div style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          width: '95vw',
          maxWidth: '95vw',
          height: '100vh',
          backgroundColor: '#0f172a',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-16px 0 50px rgba(0, 0, 0, 0.75)',
          borderLeft: '1px solid #334155',
          overflow: 'hidden',
          animation: 'slideInFromRight95 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          zIndex: 10,
        }}>
        {/* TOP CONTROL BAR (PREVIEW HEADER) */}
        <div style={{
          backgroundColor: '#090d16',
          borderBottom: '1px solid #1e293b',
          padding: '10px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
          color: '#ffffff',
          zIndex: 60,
        }}>
          {/* Left: Template Switcher Tabs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{
                background: '#2563eb',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 800,
                padding: '3px 8px',
                borderRadius: '6px',
              }}>
                LIVE PREVIEW (95%)
              </span>
              <span style={{ fontSize: '13px', fontWeight: 700 }}>
                {storeData?.store_name || 'My Web Storefront'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '4px', overflowX: 'auto' }}>
              {Object.entries(TEMPLATE_STYLES).map(([code, def]) => {
                const isActive = activeTemplateCode === code;
                return (
                  <button
                    key={code}
                    onClick={() => setActiveTemplateCode(code)}
                    style={{
                      background: isActive ? def.accentColor : '#1e293b',
                      color: '#ffffff',
                      border: 'none',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: isActive ? 700 : 500,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.15s',
                    }}
                  >
                    {def.name.split(' ')[0]} ({def.badge})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center: Device Viewport Switcher */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: '#1e293b',
            borderRadius: '8px',
            padding: '2px',
            gap: '2px',
          }}>
            <button
              onClick={() => setDeviceView('desktop')}
              style={{
                background: deviceView === 'desktop' ? '#2563eb' : 'transparent',
                color: '#ffffff',
                border: 'none',
                padding: '6px 10px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                fontWeight: 600,
              }}
              title="Tampilan Layar Desktop (100%)"
            >
              <Monitor size={14} />
              <span>Desktop</span>
            </button>

            <button
              onClick={() => setDeviceView('tablet')}
              style={{
                background: deviceView === 'tablet' ? '#2563eb' : 'transparent',
                color: '#ffffff',
                border: 'none',
                padding: '6px 10px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                fontWeight: 600,
              }}
              title="Tampilan Layar Tablet (768px)"
            >
              <Tablet size={14} />
              <span>Tablet</span>
            </button>

            <button
              onClick={() => setDeviceView('mobile')}
              style={{
                background: deviceView === 'mobile' ? '#2563eb' : 'transparent',
                color: '#ffffff',
                border: 'none',
                padding: '6px 10px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                fontWeight: 600,
              }}
              title="Tampilan Layar Ponsel (390px)"
            >
              <Smartphone size={14} />
              <span>Mobile</span>
            </button>
          </div>

          {/* Right: Currency & Apply Action & Close Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              disabled={applying || storeData?.template_code === activeTemplateCode}
              onClick={handleApplyTemplate}
              style={{
                background: storeData?.template_code === activeTemplateCode ? '#1e293b' : '#10b981',
                color: storeData?.template_code === activeTemplateCode ? '#94a3b8' : '#ffffff',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: storeData?.template_code === activeTemplateCode ? 'default' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {storeData?.template_code === activeTemplateCode ? (
                <>
                  <Check size={14} color="#10b981" />
                  <span>Template Aktif Anda</span>
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  <span>{applying ? 'Menerapkan...' : 'Terapkan Template Ini'}</span>
                </>
              )}
            </button>

            <button
              onClick={onClose}
              style={{
                background: '#1e293b',
                color: '#ffffff',
                border: 'none',
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
              title="Tutup Preview (ESC)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* DEVICE VIEWPORT WRAPPER */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          backgroundColor: '#020617',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          padding: deviceView === 'desktop' ? '0' : '24px 0',
        }}>
          <div style={{
            width: deviceView === 'desktop' ? '100%' : deviceView === 'tablet' ? '768px' : '390px',
            minHeight: '100%',
            backgroundColor: tplStyle.isDark ? '#090d16' : '#ffffff',
            color: tplStyle.isDark ? '#f1f5f9' : '#0f172a',
            boxShadow: deviceView === 'desktop' ? 'none' : '0 20px 60px rgba(0,0,0,0.6)',
            borderRadius: deviceView === 'desktop' ? '0' : '24px',
            overflow: 'hidden',
            border: deviceView === 'desktop' ? 'none' : '6px solid #1e293b',
            display: 'flex',
            flexDirection: 'column',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}>
            {/* 1. STOREFRONT ANNOUNCEMENT */}
            <div style={{
              background: tplStyle.accentColor,
              color: '#ffffff',
              textAlign: 'center',
              padding: '6px 16px',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.3px',
            }}>
              {storeData?.theme_config?.announcement || '🚢 Global Export & Domestic Trade Hub • Incoterms FOB & CIF Available • Container RFQs Open'}
            </div>

            {/* 2. STOREFRONT NAVBAR */}
            <header style={{
              backgroundColor: tplStyle.headerBg,
              borderBottom: `1px solid ${tplStyle.cardBorder}`,
              position: 'sticky',
              top: 0,
              zIndex: 40,
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}>
              <div style={{
                maxWidth: '1240px',
                margin: '0 auto',
                padding: '12px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    background: tplStyle.accentColor,
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900,
                    fontSize: '16px',
                  }}>
                    {storeData?.store_name ? storeData.store_name[0] : 'A'}
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '16px', letterSpacing: '-0.3px' }}>
                      {storeData?.store_name || 'Anvieo Global Commerce'}
                    </div>
                    <div style={{ fontSize: '10px', opacity: 0.7 }}>
                      {storeData?.store_tagline || tplStyle.name}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600 }}>
                    <Globe size={13} style={{ opacity: 0.7 }} />
                    <select
                      value={selectedCurrency}
                      onChange={(e) => setSelectedCurrency(e.target.value)}
                      style={{
                        background: tplStyle.isDark ? '#1e293b' : '#ffffff',
                        color: 'inherit',
                        border: `1px solid ${tplStyle.cardBorder}`,
                        padding: '4px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <option value="USD">USD ($)</option>
                      <option value="IDR">IDR (Rp)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="CNY">CNY (¥)</option>
                    </select>
                  </div>

                  <button
                    onClick={() => setIsCartOpen(true)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: tplStyle.accentColor,
                      color: '#ffffff',
                      border: 'none',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <ShoppingCart size={14} />
                    <span>Cart / RFQ</span>
                    {cart.length > 0 && (
                      <span style={{
                        background: '#ffffff',
                        color: '#0f172a',
                        borderRadius: '999px',
                        padding: '0 6px',
                        fontSize: '10px',
                        fontWeight: 800,
                      }}>
                        {cart.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </header>

            {/* 3. HERO SECTION */}
            <section style={{
              background: tplStyle.heroBg,
              padding: deviceView === 'mobile' ? '30px 16px' : '50px 24px',
              color: tplStyle.isDark ? '#ffffff' : '#0f172a',
              borderBottom: `1px solid ${tplStyle.cardBorder}`,
            }}>
              <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  background: 'rgba(255, 255, 255, 0.15)',
                  backdropFilter: 'blur(8px)',
                  fontSize: '11px',
                  fontWeight: 700,
                  marginBottom: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                }}>
                  <Ship size={13} />
                  <span>{tplStyle.badge} Architecture</span>
                </div>

                <h1 style={{
                  fontSize: deviceView === 'mobile' ? '24px' : '34px',
                  fontWeight: 900,
                  lineHeight: 1.2,
                  marginBottom: '12px',
                  letterSpacing: '-0.5px',
                  maxWidth: '700px',
                }}>
                  Verified Sourcing, Export Commodities & Domestic Supply
                </h1>

                <p style={{
                  fontSize: deviceView === 'mobile' ? '12px' : '14px',
                  opacity: 0.85,
                  lineHeight: 1.6,
                  marginBottom: '22px',
                  maxWidth: '560px',
                }}>
                  Terhubung langsung dengan produsen dan eksportir resmi Indonesia. Dilengkapi penanganan kepabeanan (HS Code), penerimaan Incoterms (FOB/CIF), dan inspeksi kualitas.
                </p>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <a
                    href="#catalog-preview"
                    style={{
                      backgroundColor: tplStyle.accentColor,
                      color: '#ffffff',
                      padding: '10px 20px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '13px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span>Lihat Produk</span>
                    <ArrowRight size={14} />
                  </a>

                  <button
                    onClick={() => {
                      setOrderType('rfq_inquiry');
                      setIsCheckoutOpen(true);
                    }}
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.12)',
                      color: 'inherit',
                      border: '1px solid rgba(255,255,255,0.25)',
                      padding: '10px 20px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '13px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    <Award size={14} />
                    <span>Minta RFQ Ekspor</span>
                  </button>
                </div>
              </div>
            </section>

            {/* 4. CATALOG PREVIEW */}
            <main id="catalog-preview" style={{ maxWidth: '1240px', margin: '0 auto', padding: '30px 18px', flex: 1, width: '100%' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
                flexWrap: 'wrap',
                gap: '10px',
              }}>
                <div>
                  <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0 }}>Katalog Produk Pilihan</h2>
                  <p style={{ fontSize: '12px', opacity: 0.7, margin: '2px 0 0' }}>
                    Data realtime dari tabel <code>commerce_products</code> skema tenant Anda
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '6px', overflowX: 'auto' }}>
                  <button
                    onClick={() => setActiveCategory('all')}
                    style={{
                      background: activeCategory === 'all' ? tplStyle.accentColor : (tplStyle.isDark ? '#1e293b' : '#f1f5f9'),
                      color: activeCategory === 'all' ? '#ffffff' : 'inherit',
                      border: 'none',
                      padding: '6px 14px',
                      borderRadius: '999px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Semua ({products.length})
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setActiveCategory(c.id)}
                      style={{
                        background: activeCategory === c.id ? tplStyle.accentColor : (tplStyle.isDark ? '#1e293b' : '#f1f5f9'),
                        color: activeCategory === c.id ? '#ffffff' : 'inherit',
                        border: 'none',
                        padding: '6px 14px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: deviceView === 'mobile' ? '1fr' : 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: '20px',
              }}>
                {filteredProducts.map((p) => {
                  const exportUsd = Number(p.export_price_usd) || (Number(p.price) / 16000) || 0;
                  const displayPrice = formatPrice(exportUsd, Number(p.price));

                  return (
                    <div
                      key={p.id}
                      style={{
                        backgroundColor: tplStyle.isDark ? '#111827' : '#ffffff',
                        border: `1px solid ${tplStyle.cardBorder}`,
                        borderRadius: '14px',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                      }}
                    >
                      <div style={{ height: '170px', position: 'relative', overflow: 'hidden', background: '#000' }}>
                        <img
                          src={p.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80'}
                          alt={p.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        {p.hs_code && (
                          <div style={{
                            position: 'absolute',
                            top: '8px',
                            left: '8px',
                            background: 'rgba(15, 23, 42, 0.85)',
                            color: '#38bdf8',
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: '4px',
                          }}>
                            HS: {p.hs_code}
                          </div>
                        )}
                        {p.moq && (
                          <div style={{
                            position: 'absolute',
                            top: '8px',
                            right: '8px',
                            background: tplStyle.accentColor,
                            color: '#ffffff',
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: '4px',
                          }}>
                            MOQ: {p.moq}
                          </div>
                        )}
                      </div>

                      <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <div style={{ fontSize: '10px', color: tplStyle.accentColor, fontWeight: 700, textTransform: 'uppercase', marginBottom: '2px' }}>
                          {p.category_name || 'Export Commodity'}
                        </div>

                        <h3 style={{ fontSize: '14px', fontWeight: 800, lineHeight: 1.35, marginBottom: '6px' }}>
                          {p.name}
                        </h3>

                        <p style={{ fontSize: '11px', opacity: 0.7, marginBottom: '12px', flex: 1, lineHeight: 1.4 }}>
                          {p.short_description || 'Standard certified export product.'}
                        </p>

                        <div style={{ borderTop: `1px solid ${tplStyle.cardBorder}`, paddingTop: '10px', marginBottom: '12px' }}>
                          <div style={{ fontSize: '10px', opacity: 0.6 }}>Harga Estimasi (FOB):</div>
                          <div style={{ fontSize: '16px', fontWeight: 900, color: tplStyle.accentColor }}>
                            {displayPrice}
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                          <button
                            onClick={() => setQuickViewProduct(p)}
                            style={{
                              background: 'transparent',
                              color: 'inherit',
                              border: `1px solid ${tplStyle.cardBorder}`,
                              padding: '6px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px',
                            }}
                          >
                            <Eye size={12} />
                            <span>Detail</span>
                          </button>

                          <button
                            onClick={() => addToCart(p)}
                            style={{
                              background: tplStyle.accentColor,
                              color: '#ffffff',
                              border: 'none',
                              padding: '6px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px',
                            }}
                          >
                            <Plus size={12} />
                            <span>Tambah</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </main>

            {/* 5. FOOTER */}
            <footer style={{
              backgroundColor: tplStyle.headerBg,
              borderTop: `1px solid ${tplStyle.cardBorder}`,
              padding: '30px 20px',
              fontSize: '12px',
              opacity: 0.8,
              textAlign: 'center',
            }}>
              <div>© {new Date().getFullYear()} {storeData?.store_name || 'ANVIEO Storefront'}. Powered by ANVIEO ERP SaaS.</div>
              <div style={{ fontSize: '11px', opacity: 0.6, marginTop: '4px' }}>
                Mode Preview Interaktif Slider 95% • Terhubung ke schema tenant
              </div>
            </footer>
          </div>
        </div>

        {/* 6. QUICK VIEW MODAL IN PREVIEW */}
        {quickViewProduct && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            zIndex: 999999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}>
            <div style={{
              background: tplStyle.isDark ? '#0f172a' : '#ffffff',
              color: 'inherit',
              maxWidth: '540px',
              width: '100%',
              borderRadius: '16px',
              padding: '24px',
              position: 'relative',
              border: `1px solid ${tplStyle.cardBorder}`,
            }}>
              <button
                onClick={() => setQuickViewProduct(null)}
                style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>

              <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '4px' }}>{quickViewProduct.name}</h3>
              <div style={{ fontSize: '11px', opacity: 0.6, marginBottom: '14px' }}>
                SKU: {quickViewProduct.sku} • HS Code: {quickViewProduct.hs_code || '-'}
              </div>

              <img
                src={quickViewProduct.images?.[0] || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80'}
                alt={quickViewProduct.name}
                style={{ width: '100%', height: '200px', objectFit: 'cover', borderRadius: '8px', marginBottom: '14px' }}
              />

              <p style={{ fontSize: '13px', lineHeight: 1.5, marginBottom: '16px' }}>
                {quickViewProduct.description || quickViewProduct.short_description}
              </p>

              <button
                onClick={() => {
                  addToCart(quickViewProduct);
                  setQuickViewProduct(null);
                }}
                style={{
                  width: '100%',
                  background: tplStyle.accentColor,
                  color: '#ffffff',
                  border: 'none',
                  padding: '10px',
                  borderRadius: '8px',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Tambahkan ke Keranjang
              </button>
            </div>
          </div>
        )}

        {/* 7. CART / RFQ DRAWER IN PREVIEW */}
        {isCartOpen && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            zIndex: 999999,
            display: 'flex',
            justifyContent: 'flex-end',
          }}>
            <div style={{
              width: '100%',
              maxWidth: '380px',
              background: tplStyle.isDark ? '#0f172a' : '#ffffff',
              color: 'inherit',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              padding: '20px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div style={{ fontWeight: 800, fontSize: '16px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShoppingCart size={18} />
                  <span>Cart ({cart.length})</span>
                </div>
                <button onClick={() => setIsCartOpen(false)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>
                  <X size={18} />
                </button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {cart.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', opacity: 0.5 }}>Keranjang belanja kosong.</div>
                ) : (
                  cart.map((item) => (
                    <div key={item.product.id} style={{ padding: '10px', borderRadius: '8px', border: `1px solid ${tplStyle.cardBorder}`, display: 'flex', gap: '10px' }}>
                      <img src={item.product.images?.[0]} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '4px' }} alt="" />
                      <div style={{ flex: 1, fontSize: '12px' }}>
                        <div style={{ fontWeight: 700 }}>{item.product.name}</div>
                        <div style={{ opacity: 0.6 }}>Qty: {item.quantity} unit</div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {cart.length > 0 && (
                <div style={{ borderTop: `1px solid ${tplStyle.cardBorder}`, paddingTop: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '14px', fontWeight: 800 }}>
                    <span>Estimasi Total:</span>
                    <span style={{ color: tplStyle.accentColor }}>{formatPrice(cartSubtotalUsd)}</span>
                  </div>
                  <button
                    onClick={() => {
                      setIsCartOpen(false);
                      setIsCheckoutOpen(true);
                    }}
                    style={{
                      width: '100%',
                      background: tplStyle.accentColor,
                      color: '#ffffff',
                      border: 'none',
                      padding: '12px',
                      borderRadius: '8px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Lanjut ke Formulir RFQ / Order
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 8. RFQ CHECKOUT MODAL IN PREVIEW */}
        {isCheckoutOpen && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            zIndex: 999999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}>
            <div style={{
              background: tplStyle.isDark ? '#0f172a' : '#ffffff',
              color: 'inherit',
              maxWidth: '500px',
              width: '100%',
              borderRadius: '16px',
              padding: '24px',
              position: 'relative',
              border: `1px solid ${tplStyle.cardBorder}`,
            }}>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>

              <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '4px' }}>
                Simulasi Checkout / RFQ Ekspor
              </h3>
              <p style={{ fontSize: '12px', opacity: 0.7, marginBottom: '16px' }}>
                Dalam mode preview ini, Anda dapat menguji alur pengiriman formulir pesanan pembeli
              </p>

              <div style={{ display: 'grid', gap: '10px', fontSize: '12px' }}>
                <div>
                  <label style={{ fontWeight: 600 }}>Nama Buyer:</label>
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${tplStyle.cardBorder}`, background: 'transparent', color: 'inherit', marginTop: '2px' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <div>
                    <label style={{ fontWeight: 600 }}>Perusahaan:</label>
                    <input
                      value={customerCompany}
                      onChange={(e) => setCustomerCompany(e.target.value)}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${tplStyle.cardBorder}`, background: 'transparent', color: 'inherit', marginTop: '2px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontWeight: 600 }}>Incoterm Pilihan:</label>
                    <select
                      value={incoterm}
                      onChange={(e) => setIncoterm(e.target.value)}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', border: `1px solid ${tplStyle.cardBorder}`, background: 'transparent', color: 'inherit', marginTop: '2px' }}
                    >
                      <option value="FOB">FOB</option>
                      <option value="CIF">CIF</option>
                      <option value="EXW">EXW</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setIsCheckoutOpen(false);
                    setOrderSuccess({ order_number: `SIM-ORD-${Date.now().toString().slice(-4)}` });
                  }}
                  style={{
                    marginTop: '8px',
                    background: tplStyle.accentColor,
                    color: '#ffffff',
                    border: 'none',
                    padding: '10px',
                    borderRadius: '8px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Kirim Simulasi RFQ
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 9. SUCCESS SIMULATION */}
        {orderSuccess && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            zIndex: 999999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}>
            <div style={{
              background: tplStyle.isDark ? '#0f172a' : '#ffffff',
              color: 'inherit',
              maxWidth: '400px',
              width: '100%',
              borderRadius: '16px',
              padding: '24px',
              textAlign: 'center',
              border: `1px solid ${tplStyle.cardBorder}`,
            }}>
              <CheckCircle2 size={44} color="#10b981" style={{ margin: '0 auto 12px' }} />
              <h4 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>Simulasi Berhasil!</h4>
              <p style={{ fontSize: '12px', opacity: 0.7, marginBottom: '16px' }}>
                Alur pengiriman RFQ bekerja optimal pada template {tplStyle.name}.
              </p>
              <button
                onClick={() => setOrderSuccess(null)}
                style={{
                  background: tplStyle.accentColor,
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 18px',
                  borderRadius: '6px',
                  fontWeight: 700,
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                Tutup Simulasi
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
