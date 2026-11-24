'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Package, Search, Plus, Filter, Edit2, Trash2, CheckCircle2,
  AlertCircle, RefreshCw, Barcode, Tag, Layers, ArrowUpDown,
  Box, ShieldAlert, Download, X, Info, UploadCloud, FileText,
  Clock, ShieldCheck, Sliders, DollarSign, Image as ImageIcon,
  Check, ChevronDown, Eye, AlertTriangle, Building2, ExternalLink,
  Bold, Italic, List, Undo, HelpCircle
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmtRp = (n: number) => `Rp ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n || 0)}`;
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n || 0);

interface VariationRow {
  variation_template_id?: string;
  name: string;
  value_name: string;
  sub_sku: string;
  barcode: string;
  purchase_price_exc_tax: number;
  purchase_price_inc_tax: number;
  margin_percent: number;
  selling_price_exc_tax: number;
  selling_price_inc_tax: number;
  image_url: string;
}

type ModalTab = 'general' | 'pricing' | 'stock' | 'variations' | 'media';

export default function MasterProductPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [uoms, setUoms] = useState<any[]>([]);
  const [warranties, setWarranties] = useState<any[]>([]);
  const [priceGroups, setPriceGroups] = useState<any[]>([]);
  const [variationsList, setVariationsList] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedProductType, setSelectedProductType] = useState('');
  const [selectedStockFilter, setSelectedStockFilter] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ModalTab>('general');
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [viewProduct, setViewProduct] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingBrochure, setUploadingBrochure] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode_type: 'C128',
    barcode: '',
    uom_id: '',
    sub_unit_id: '',
    brand_id: '',
    category_id: '',
    sub_category_id: '',
    warranty_id: '',
    business_locations: [] as string[],

    // Manage Stock
    manage_stock: true,
    alert_quantity: 5,

    // Description & Media
    description: '',
    image_url: '',
    brochure_url: '',

    // Product flags
    enable_sr_no: false,
    not_for_selling: false,
    weight: 0,
    preparation_time: 0,
    disable_woocommerce_sync: false,

    // Tax & Pricing
    tax_id: '',
    tax_type: 'exclusive', // 'exclusive' | 'inclusive'
    product_type: 'single', // 'single' | 'variable' | 'combo'

    // Purchase & Selling Price (Single)
    purchase_price_exc_tax: 0,
    purchase_price_inc_tax: 0,
    margin_percent: 25,
    selling_price_exc_tax: 0,
    selling_price_inc_tax: 0,

    is_active: true,

    // Variable product state
    selected_variation_template_id: '',
    variations: [] as VariationRow[],

    // Selling price group overrides
    group_prices: {} as Record<string, { price_exc_tax: number; price_inc_tax: number }>,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, bRes, mRes, uRes, wRes, pgRes, vRes, whRes] = await Promise.all([
        api.get('/inventory/products'),
        api.get('/inventory/categories'),
        api.get('/inventory/brands'),
        api.get('/inventory/models'),
        api.get('/inventory/uom'),
        api.get('/inventory/warranties'),
        api.get('/inventory/selling-price-groups'),
        api.get('/inventory/variations'),
        api.get('/inventory/warehouses'),
      ]);

      setProducts(Array.isArray(pRes) ? pRes : pRes?.data || []);
      setCategories(Array.isArray(cRes) ? cRes : cRes?.data || []);
      setBrands(Array.isArray(bRes) ? bRes : bRes?.data || []);
      setModels(Array.isArray(mRes) ? mRes : mRes?.data || []);
      setUoms(Array.isArray(uRes) ? uRes : uRes?.data || []);
      setWarranties(Array.isArray(wRes) ? wRes : wRes?.data || []);
      setPriceGroups(Array.isArray(pgRes) ? pgRes : pgRes?.data || []);
      setVariationsList(Array.isArray(vRes) ? vRes : vRes?.data || []);
      setWarehouses(Array.isArray(whRes) ? whRes : whRes?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat data produk & master katalog', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Derived sub-categories filtered by selected category
  const subCategories = useMemo(() => {
    if (!formData.category_id) return [];
    return categories.filter((c) => c.parent_id === formData.category_id);
  }, [categories, formData.category_id]);

  // Root categories
  const rootCategories = useMemo(() => {
    return categories.filter((c) => !c.parent_id);
  }, [categories]);

  // Calculation helpers
  const handleCalcPricing = (purExc: number, margin: number, taxType: string) => {
    const taxRate = 0.11;
    const purInc = taxType === 'inclusive' ? purExc : Math.round(purExc * (1 + taxRate));
    const sellExc = Math.round(purExc * (1 + margin / 100));
    const sellInc = taxType === 'inclusive' ? sellExc : Math.round(sellExc * (1 + taxRate));

    return {
      purchase_price_exc_tax: purExc,
      purchase_price_inc_tax: purInc,
      margin_percent: margin,
      selling_price_exc_tax: sellExc,
      selling_price_inc_tax: sellInc,
    };
  };

  const handlePurchasePriceExcChange = (val: number) => {
    const calc = handleCalcPricing(val, formData.margin_percent, formData.tax_type);
    setFormData((prev) => ({ ...prev, ...calc }));
  };

  const handleMarginChange = (margin: number) => {
    const calc = handleCalcPricing(formData.purchase_price_exc_tax, margin, formData.tax_type);
    setFormData((prev) => ({ ...prev, ...calc }));
  };

  const handleSellingPriceExcChange = (sellExc: number) => {
    const purExc = formData.purchase_price_exc_tax;
    let margin = 0;
    if (purExc > 0) {
      margin = Math.round(((sellExc - purExc) / purExc) * 10000) / 100;
    }
    const taxRate = 0.11;
    const sellInc = formData.tax_type === 'inclusive' ? sellExc : Math.round(sellExc * (1 + taxRate));
    setFormData((prev) => ({
      ...prev,
      selling_price_exc_tax: sellExc,
      selling_price_inc_tax: sellInc,
      margin_percent: margin,
    }));
  };

  // Upload handler for Product Image
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      notify('Ukuran gambar melebihi batas 5MB', false);
      return;
    }

    setUploadingImage(true);
    try {
      const data = new FormData();
      data.append('file', file);
      const res = await api.upload('/inventory/products/upload-file', data);
      setFormData((prev) => ({ ...prev, image_url: res.url }));
      notify('Gambar produk berhasil diunggah');
    } catch (err: any) {
      notify(err?.message || 'Gagal mengunggah gambar', false);
    } finally {
      setUploadingImage(false);
    }
  };

  // Upload handler for Product Brochure
  const handleBrochureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      notify('Ukuran file brosur melebihi batas 5MB', false);
      return;
    }

    setUploadingBrochure(true);
    try {
      const data = new FormData();
      data.append('file', file);
      const res = await api.upload('/inventory/products/upload-file', data);
      setFormData((prev) => ({ ...prev, brochure_url: res.url }));
      notify('Brosur produk berhasil diunggah');
    } catch (err: any) {
      notify(err?.message || 'Gagal mengunggah brosur', false);
    } finally {
      setUploadingBrochure(false);
    }
  };

  // Generate variations rows when template selected
  const handleSelectVariationTemplate = (templateId: string) => {
    const tmpl = variationsList.find((v) => v.id === templateId);
    if (!tmpl) {
      setFormData((prev) => ({
        ...prev,
        selected_variation_template_id: '',
        variations: [],
      }));
      return;
    }

    const rows: VariationRow[] = (tmpl.values || []).map((val: string) => {
      const purExc = formData.purchase_price_exc_tax || 0;
      const margin = formData.margin_percent || 25;
      const sellExc = Math.round(purExc * (1 + margin / 100));
      const skuBase = formData.sku || 'PRD';
      return {
        variation_template_id: tmpl.id,
        name: `${tmpl.name}: ${val}`,
        value_name: val,
        sub_sku: `${skuBase}-${val.toUpperCase().replace(/\s+/g, '_')}`,
        barcode: '',
        purchase_price_exc_tax: purExc,
        purchase_price_inc_tax: formData.purchase_price_inc_tax || purExc,
        margin_percent: margin,
        selling_price_exc_tax: sellExc,
        selling_price_inc_tax: formData.selling_price_inc_tax || sellExc,
        image_url: formData.image_url || '',
      };
    });

    setFormData((prev) => ({
      ...prev,
      selected_variation_template_id: templateId,
      variations: rows,
    }));
  };

  const handleUpdateVariationRow = (index: number, field: keyof VariationRow, val: any) => {
    setFormData((prev) => {
      const nextVars = [...prev.variations];
      nextVars[index] = { ...nextVars[index], [field]: val };

      if (field === 'purchase_price_exc_tax' || field === 'margin_percent') {
        const purExc = Number(nextVars[index].purchase_price_exc_tax) || 0;
        const margin = Number(nextVars[index].margin_percent) || 0;
        const sellExc = Math.round(purExc * (1 + margin / 100));
        nextVars[index].purchase_price_inc_tax = purExc;
        nextVars[index].selling_price_exc_tax = sellExc;
        nextVars[index].selling_price_inc_tax = sellExc;
      }

      return { ...prev, variations: nextVars };
    });
  };

  const handleToggleLocation = (locId: string) => {
    setFormData((prev) => {
      const exists = prev.business_locations.includes(locId);
      const nextLocs = exists
        ? prev.business_locations.filter((id) => id !== locId)
        : [...prev.business_locations, locId];
      return { ...prev, business_locations: nextLocs };
    });
  };

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setActiveTab('general');
    setFormData({
      name: '',
      sku: '',
      barcode_type: 'C128',
      barcode: '',
      uom_id: uoms[0]?.id || '',
      sub_unit_id: '',
      brand_id: '',
      category_id: '',
      sub_category_id: '',
      warranty_id: '',
      business_locations: warehouses.map((w) => w.id),

      manage_stock: true,
      alert_quantity: 5,

      description: '',
      image_url: '',
      brochure_url: '',

      enable_sr_no: false,
      not_for_selling: false,
      weight: 0,
      preparation_time: 0,
      disable_woocommerce_sync: false,

      tax_id: '',
      tax_type: 'exclusive',
      product_type: 'single',

      purchase_price_exc_tax: 0,
      purchase_price_inc_tax: 0,
      margin_percent: 25,
      selling_price_exc_tax: 0,
      selling_price_inc_tax: 0,

      is_active: true,
      selected_variation_template_id: '',
      variations: [],
      group_prices: {},
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = async (p: any) => {
    setEditingProduct(p);
    setActiveTab('general');
    try {
      const res = await api.get(`/inventory/products/${p.id}`);
      const data = res.data || res;

      const groupPriceMap: Record<string, { price_exc_tax: number; price_inc_tax: number }> = {};
      (data.group_prices || []).forEach((gp: any) => {
        groupPriceMap[gp.price_group_id] = {
          price_exc_tax: gp.price_exc_tax,
          price_inc_tax: gp.price_inc_tax,
        };
      });

      setFormData({
        name: data.name || '',
        sku: data.sku || '',
        barcode_type: data.barcode_type || 'C128',
        barcode: data.barcode || '',
        uom_id: data.uom_id || '',
        sub_unit_id: data.sub_unit_id || '',
        brand_id: data.brand_id || '',
        category_id: data.category_id || '',
        sub_category_id: data.sub_category_id || '',
        warranty_id: data.warranty_id || '',
        business_locations: data.business_locations || [],

        manage_stock: data.manage_stock !== undefined ? data.manage_stock : true,
        alert_quantity: data.alert_quantity || 5,

        description: data.description || '',
        image_url: data.image_url || '',
        brochure_url: data.brochure_url || '',

        enable_sr_no: data.enable_sr_no || false,
        not_for_selling: data.not_for_selling || false,
        weight: data.weight || 0,
        preparation_time: data.preparation_time || 0,
        disable_woocommerce_sync: data.disable_woocommerce_sync || false,

        tax_id: data.tax_id || '',
        tax_type: data.tax_type || 'exclusive',
        product_type: data.product_type || 'single',

        purchase_price_exc_tax: data.purchase_price_exc_tax || data.cost_price || 0,
        purchase_price_inc_tax: data.purchase_price_inc_tax || 0,
        margin_percent: data.margin_percent || 0,
        selling_price_exc_tax: data.selling_price_exc_tax || data.selling_price || 0,
        selling_price_inc_tax: data.selling_price_inc_tax || 0,

        is_active: data.is_active !== undefined ? data.is_active : true,
        selected_variation_template_id: '',
        variations: data.variations || [],
        group_prices: groupPriceMap,
      });
      setIsModalOpen(true);
    } catch {
      notify('Gagal memuat detail produk untuk diedit', false);
    }
  };

  const handleOpenDetail = async (p: any) => {
    try {
      const res = await api.get(`/inventory/products/${p.id}`);
      setViewProduct(res.data || res);
      setIsDetailOpen(true);
    } catch {
      setViewProduct(p);
      setIsDetailOpen(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      notify('Nama produk wajib diisi', false);
      setActiveTab('general');
      return;
    }
    if (!formData.uom_id) {
      notify('Satuan unit wajib dipilih', false);
      setActiveTab('general');
      return;
    }

    setSubmitting(true);
    try {
      const groupPricesArray = Object.entries(formData.group_prices).map(
        ([groupId, val]) => ({
          price_group_id: groupId,
          price_exc_tax: val.price_exc_tax,
          price_inc_tax: val.price_inc_tax,
        })
      );

      const payload = {
        name: formData.name.trim(),
        sku: formData.sku.trim() || undefined,
        barcode_type: formData.barcode_type,
        barcode: formData.barcode.trim() || undefined,
        uom_id: formData.uom_id || undefined,
        sub_unit_id: formData.sub_unit_id || undefined,
        brand_id: formData.brand_id || undefined,
        category_id: formData.category_id || undefined,
        sub_category_id: formData.sub_category_id || undefined,
        warranty_id: formData.warranty_id || undefined,
        business_locations: formData.business_locations,

        manage_stock: formData.manage_stock,
        alert_quantity: formData.alert_quantity,
        min_stock: formData.alert_quantity,

        description: formData.description,
        image_url: formData.image_url || undefined,
        brochure_url: formData.brochure_url || undefined,

        enable_sr_no: formData.enable_sr_no,
        not_for_selling: formData.not_for_selling,
        weight: formData.weight,
        preparation_time: formData.preparation_time,
        disable_woocommerce_sync: formData.disable_woocommerce_sync,

        tax_id: formData.tax_id || undefined,
        tax_type: formData.tax_type,
        product_type: formData.product_type,

        purchase_price_exc_tax: formData.purchase_price_exc_tax,
        purchase_price_inc_tax: formData.purchase_price_inc_tax,
        margin_percent: formData.margin_percent,
        selling_price_exc_tax: formData.selling_price_exc_tax,
        selling_price_inc_tax: formData.selling_price_inc_tax,

        is_active: formData.is_active,
        variations: formData.product_type === 'variable' ? formData.variations : [],
        group_prices: groupPricesArray,
      };

      if (editingProduct) {
        await api.put(`/inventory/products/${editingProduct.id}`, payload);
        notify('Produk berhasil diperbarui');
      } else {
        await api.post('/inventory/products', payload);
        notify('Produk baru berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan produk', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus produk "${name}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      await api.delete(`/inventory/products/${id}`);
      notify('Produk berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus produk', false);
    }
  };

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        search === '' ||
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.sku?.toLowerCase().includes(search.toLowerCase()) ||
        p.barcode?.toLowerCase().includes(search.toLowerCase());

      const matchCat = !selectedCategory || p.category_id === selectedCategory;
      const matchBrand = !selectedBrand || p.brand_id === selectedBrand;
      const matchType = !selectedProductType || p.product_type === selectedProductType;

      let matchStock = true;
      const stock = p.total_stock_on_hand || 0;
      const alertQty = p.alert_quantity || p.min_stock || 0;
      if (selectedStockFilter === 'low') {
        matchStock = stock <= alertQty && stock > 0;
      } else if (selectedStockFilter === 'out') {
        matchStock = stock <= 0;
      } else if (selectedStockFilter === 'available') {
        matchStock = stock > alertQty;
      }

      return matchSearch && matchCat && matchBrand && matchType && matchStock;
    });
  }, [products, search, selectedCategory, selectedBrand, selectedProductType, selectedStockFilter]);

  // Statistics
  const stats = useMemo(() => {
    const total = products.length;
    const lowStock = products.filter(
      (p) => (p.total_stock_on_hand || 0) <= (p.alert_quantity || p.min_stock || 0)
    ).length;
    const variableCount = products.filter((p) => p.product_type === 'variable').length;
    const totalValuation = products.reduce((acc, p) => {
      return acc + (p.total_stock_on_hand || 0) * (p.purchase_price_exc_tax || p.cost_price || 0);
    }, 0);
    return { total, lowStock, variableCount, totalValuation };
  }, [products]);

  // Text formatting insertion helper for description
  const handleInsertTag = (prefix: string, suffix: string = '') => {
    setFormData((prev) => ({
      ...prev,
      description: `${prev.description}${prefix}${suffix}`,
    }));
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat katalog produk & persediaan..." />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 18px',
            borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow-md)',
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            fontWeight: 500,
            fontSize: '13px',
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div className="flex items-center gap-3">
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 'var(--radius)',
              background: 'var(--brand-light)',
              color: 'var(--brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Package size={20} />
          </div>
          <div>
            <div className="erp-topbar-title">Master Produk &amp; Katalog</div>
            <div className="erp-topbar-sub">
              Katalog persediaan, multi-gudang, matriks variasi, dan struktur harga jual
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="p-2 border rounded-md hover:bg-[var(--surface-hover)] text-[var(--text-sub)] transition-colors"
            title="Muat Ulang Data"
            style={{ borderColor: 'var(--border)' }}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-3.5 py-2 rounded-md font-medium text-xs text-white shadow-sm transition-all active:scale-95"
            style={{ background: 'var(--brand)' }}
          >
            <Plus size={15} />
            <span>Tambah Produk</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="erp-scroll space-y-4">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="erp-card p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-[var(--text-sub)] uppercase tracking-wider">
                Total Produk
              </div>
              <div className="text-2xl font-bold text-[var(--text-main)] mt-0.5">
                {fmt(stats.total)}
              </div>
              <div className="text-[11px] text-[var(--text-faint)] mt-0.5">
                Katalog aktif terdaftar
              </div>
            </div>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 'var(--radius)',
                background: '#eff6ff',
                color: '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Package size={20} />
            </div>
          </div>

          <div className="erp-card p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider">
                Alert Quantity
              </div>
              <div className="text-2xl font-bold text-amber-600 mt-0.5">
                {fmt(stats.lowStock)}
              </div>
              <div className="text-[11px] text-[var(--text-faint)] mt-0.5">
                Stok &le; batas minimum
              </div>
            </div>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 'var(--radius)',
                background: '#fffbeb',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AlertTriangle size={20} />
            </div>
          </div>

          <div className="erp-card p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wider">
                Produk Variasi
              </div>
              <div className="text-2xl font-bold text-indigo-600 mt-0.5">
                {fmt(stats.variableCount)}
              </div>
              <div className="text-[11px] text-[var(--text-faint)] mt-0.5">
                Multi-atribut &amp; sub-SKU
              </div>
            </div>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 'var(--radius)',
                background: '#eef2ff',
                color: '#4f46e5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Layers size={20} />
            </div>
          </div>

          <div className="erp-card p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">
                Total Valuasi Stok
              </div>
              <div className="text-xl font-bold text-emerald-600 mt-0.5">
                {fmtRp(stats.totalValuation)}
              </div>
              <div className="text-[11px] text-[var(--text-faint)] mt-0.5">
                Nilai aset persediaan
              </div>
            </div>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 'var(--radius)',
                background: '#ecfdf5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <DollarSign size={20} />
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="erp-card p-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[240px]">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]"
              />
              <input
                type="text"
                placeholder="Cari nama barang, kode SKU, atau nomor barcode..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="erp-input pl-8 text-xs"
              />
            </div>

            <div className="w-44">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="erp-select text-xs"
              >
                <option value="">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.parent_id ? `— ${c.name}` : c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-36">
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="erp-select text-xs"
              >
                <option value="">Semua Brand</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-36">
              <select
                value={selectedProductType}
                onChange={(e) => setSelectedProductType(e.target.value)}
                className="erp-select text-xs"
              >
                <option value="">Semua Tipe</option>
                <option value="single">Single</option>
                <option value="variable">Variable</option>
                <option value="combo">Combo</option>
              </select>
            </div>

            <div className="w-40">
              <select
                value={selectedStockFilter}
                onChange={(e) => setSelectedStockFilter(e.target.value)}
                className="erp-select text-xs"
              >
                <option value="">Semua Status Stok</option>
                <option value="available">Stok Tersedia (&gt; Alert)</option>
                <option value="low">Menipis (&le; Alert)</option>
                <option value="out">Habis (0)</option>
              </select>
            </div>

            {(search || selectedCategory || selectedBrand || selectedProductType || selectedStockFilter) && (
              <button
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('');
                  setSelectedBrand('');
                  setSelectedProductType('');
                  setSelectedStockFilter('');
                }}
                className="px-2.5 py-1.5 rounded text-xs text-[var(--text-sub)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                title="Reset Filter"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Data Table */}
        <div className="erp-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: '30%' }}>Produk &amp; Spesifikasi</th>
                  <th style={{ width: '15%' }}>SKU / Barcode</th>
                  <th style={{ width: '14%' }}>Kategori / Brand</th>
                  <th style={{ width: '11%' }}>Stok Gudang</th>
                  <th style={{ width: '11%' }}>Harga Beli (Exc)</th>
                  <th style={{ width: '11%' }}>Harga Jual</th>
                  <th style={{ width: '8%', textAlign: 'center' }}>Status</th>
                  <th style={{ width: '8%', textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-[var(--text-sub)]">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Box size={32} className="text-[var(--text-faint)]" />
                        <div className="text-sm font-semibold text-[var(--text-main)]">
                          Tidak ada produk yang sesuai kriteria pencarian
                        </div>
                        <div className="text-xs text-[var(--text-faint)]">
                          Coba atur ulang kata kunci atau filter kategori Anda
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                    const isLow =
                      (p.total_stock_on_hand || 0) <= (p.alert_quantity || p.min_stock || 0);
                    const isOut = (p.total_stock_on_hand || 0) <= 0;

                    return (
                      <tr key={p.id}>
                        {/* 1. Product Info */}
                        <td>
                          <div className="flex items-center gap-3">
                            {p.image_url ? (
                              <img
                                src={p.image_url}
                                alt={p.name}
                                className="w-9 h-9 rounded object-cover border shrink-0"
                                style={{ borderColor: 'var(--border)' }}
                              />
                            ) : (
                              <div
                                className="w-9 h-9 rounded flex items-center justify-center shrink-0 border"
                                style={{
                                  borderColor: 'var(--border)',
                                  background: 'var(--surface-hover)',
                                  color: 'var(--text-faint)',
                                }}
                              >
                                <Box size={16} />
                              </div>
                            )}
                            <div className="min-w-0">
                              <button
                                onClick={() => handleOpenDetail(p)}
                                className="font-semibold text-xs text-[var(--text-main)] hover:text-[var(--brand)] transition-colors text-left truncate block max-w-xs"
                                title={p.name}
                              >
                                {p.name}
                              </button>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span
                                  className="text-[10px] px-1.5 py-0.2 rounded font-mono uppercase"
                                  style={{
                                    background:
                                      p.product_type === 'variable'
                                        ? '#eef2ff'
                                        : p.product_type === 'combo'
                                        ? '#fef3c7'
                                        : '#f1f5f9',
                                    color:
                                      p.product_type === 'variable'
                                        ? '#4f46e5'
                                        : p.product_type === 'combo'
                                        ? '#b45309'
                                        : '#475569',
                                  }}
                                >
                                  {p.product_type || 'single'}
                                </span>
                                {p.warranty_name && (
                                  <span className="text-[10px] text-indigo-600 flex items-center gap-0.5">
                                    <ShieldCheck size={11} />
                                    {p.warranty_name}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 2. SKU / Barcode */}
                        <td>
                          <div className="font-mono text-xs font-semibold text-[var(--text-main)]">
                            {p.sku || '-'}
                          </div>
                          {p.barcode && (
                            <div className="flex items-center gap-1 text-[11px] text-[var(--text-faint)] font-mono mt-0.5">
                              <Barcode size={12} />
                              <span>{p.barcode}</span>
                            </div>
                          )}
                        </td>

                        {/* 3. Category / Brand */}
                        <td>
                          <div className="text-xs font-medium text-[var(--text-main)]">
                            {p.category_name || '-'}
                          </div>
                          <div className="text-[11px] text-[var(--text-faint)] mt-0.5">
                            {p.brand_name || '-'}
                          </div>
                        </td>

                        {/* 4. Stock */}
                        <td>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-semibold text-xs ${
                                isOut
                                  ? 'text-red-600'
                                  : isLow
                                  ? 'text-amber-600'
                                  : 'text-[var(--text-main)]'
                              }`}
                            >
                              {fmt(p.total_stock_on_hand || 0)} {p.uom_code || ''}
                            </span>
                            {isLow && (
                              <span title="Stok di bawah batas minimum" className="text-amber-500">
                                <AlertTriangle size={13} />
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-[var(--text-faint)] mt-0.5">
                            Min: {fmt(p.alert_quantity || p.min_stock || 0)}
                          </div>
                        </td>

                        {/* 5. Purchase Price */}
                        <td>
                          <div className="text-xs font-medium text-[var(--text-main)]">
                            {fmtRp(p.purchase_price_exc_tax || p.cost_price || 0)}
                          </div>
                          <div className="text-[10px] text-[var(--text-faint)] mt-0.5">
                            Inc: {fmtRp(p.purchase_price_inc_tax || 0)}
                          </div>
                        </td>

                        {/* 6. Selling Price & Margin */}
                        <td>
                          <div className="text-xs font-bold text-[var(--brand)]">
                            {fmtRp(p.selling_price_exc_tax || p.selling_price || 0)}
                          </div>
                          <div className="mt-0.5">
                            <span className="text-[10px] px-1.5 py-0.5 rounded font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              +{p.margin_percent || 0}%
                            </span>
                          </div>
                        </td>

                        {/* 7. Status */}
                        <td style={{ textAlign: 'center' }}>
                          <span
                            className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded-full ${
                              p.is_active
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                          >
                            {p.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>

                        {/* 8. Actions */}
                        <td style={{ textAlign: 'right' }}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenDetail(p)}
                              className="p-1.5 rounded hover:bg-[var(--surface-hover)] text-[var(--text-sub)] hover:text-[var(--brand)] transition-colors"
                              title="Lihat Detail Produk"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              onClick={() => handleOpenEdit(p)}
                              className="p-1.5 rounded hover:bg-[var(--surface-hover)] text-[var(--text-sub)] hover:text-blue-600 transition-colors"
                              title="Edit Data Produk"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              onClick={() => handleDelete(p.id, p.name)}
                              className="p-1.5 rounded hover:bg-red-50 text-[var(--text-sub)] hover:text-red-600 transition-colors"
                              title="Hapus Produk"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          MODAL: TAMBAH / EDIT PRODUK (Tabbed & Organized)
      ══════════════════════════════════════════════════════════════ */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="erp-card flex flex-col w-full max-w-4xl"
            style={{
              maxHeight: '92vh',
              boxShadow: 'var(--shadow-premium)',
            }}
          >
            {/* Modal Header */}
            <div className="erp-topbar" style={{ height: 56, padding: '0 20px' }}>
              <div className="flex items-center gap-2.5">
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 'var(--radius)',
                    background: 'var(--brand-light)',
                    color: 'var(--brand)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Package size={17} />
                </div>
                <div>
                  <div className="erp-topbar-title" style={{ fontSize: 14 }}>
                    {editingProduct ? `Edit Produk: ${editingProduct.name}` : 'Tambah Produk Baru'}
                  </div>
                  <div className="erp-topbar-sub">
                    Lengkapi informasi barang, multi-satuan, harga bertingkat, dan spesifikasi stok
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded text-[var(--text-faint)] hover:text-[var(--text-main)] hover:bg-[var(--surface-hover)] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Tabs Navigation */}
            <div
              className="flex items-center border-b px-5 bg-[var(--surface-hover)] text-xs"
              style={{ borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('general')}
                className={`py-2.5 px-3.5 font-medium border-b-2 transition-all flex items-center gap-1.5 ${
                  activeTab === 'general'
                    ? 'border-[var(--brand)] text-[var(--brand)] font-semibold'
                    : 'border-transparent text-[var(--text-sub)] hover:text-[var(--text-main)]'
                }`}
              >
                <Package size={14} />
                <span>Informasi Umum</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('pricing')}
                className={`py-2.5 px-3.5 font-medium border-b-2 transition-all flex items-center gap-1.5 ${
                  activeTab === 'pricing'
                    ? 'border-[var(--brand)] text-[var(--brand)] font-semibold'
                    : 'border-transparent text-[var(--text-sub)] hover:text-[var(--text-main)]'
                }`}
              >
                <DollarSign size={14} />
                <span>Harga &amp; Pajak</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('stock')}
                className={`py-2.5 px-3.5 font-medium border-b-2 transition-all flex items-center gap-1.5 ${
                  activeTab === 'stock'
                    ? 'border-[var(--brand)] text-[var(--brand)] font-semibold'
                    : 'border-transparent text-[var(--text-sub)] hover:text-[var(--text-main)]'
                }`}
              >
                <Sliders size={14} />
                <span>Stok &amp; Parameter</span>
              </button>

              {formData.product_type === 'variable' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('variations')}
                  className={`py-2.5 px-3.5 font-medium border-b-2 transition-all flex items-center gap-1.5 ${
                    activeTab === 'variations'
                      ? 'border-[var(--brand)] text-[var(--brand)] font-semibold'
                      : 'border-transparent text-[var(--text-sub)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <Layers size={14} />
                  <span>Matriks Variasi ({formData.variations.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('media')}
                className={`py-2.5 px-3.5 font-medium border-b-2 transition-all flex items-center gap-1.5 ${
                  activeTab === 'media'
                    ? 'border-[var(--brand)] text-[var(--brand)] font-semibold'
                    : 'border-transparent text-[var(--text-sub)] hover:text-[var(--text-main)]'
                }`}
              >
                <ImageIcon size={14} />
                <span>Media &amp; Deskripsi</span>
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                {/* ── TAB 1: INFORMASI UMUM ── */}
                {activeTab === 'general' && (
                  <div className="space-y-4">
                    <div className="erp-form-row">
                      <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                        <label className="erp-label">Nama Lengkap Produk *</label>
                        <input
                          type="text"
                          required
                          placeholder="Contoh: Aqua Air Mineral 600ml"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="erp-input text-xs"
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Kode SKU Barang</label>
                        <input
                          type="text"
                          placeholder="Auto jika dikosongkan"
                          value={formData.sku}
                          onChange={(e) =>
                            setFormData({ ...formData, sku: e.target.value.toUpperCase() })
                          }
                          className="erp-input font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Jenis Simbologi Barcode</label>
                        <select
                          value={formData.barcode_type}
                          onChange={(e) => setFormData({ ...formData, barcode_type: e.target.value })}
                          className="erp-select text-xs font-mono"
                        >
                          <option value="C128">Code 128 (C128)</option>
                          <option value="C39">Code 39 (C39)</option>
                          <option value="EAN13">EAN-13 (Ritel)</option>
                          <option value="EAN8">EAN-8</option>
                          <option value="UPCA">UPC-A</option>
                          <option value="UPCE">UPC-E</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Nomor Barcode / Scanner EAN</label>
                        <input
                          type="text"
                          placeholder="Scan barcode fisik produk..."
                          value={formData.barcode}
                          onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                          className="erp-input font-mono text-xs"
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Satuan Utama (UoM) *</label>
                        <select
                          required
                          value={formData.uom_id}
                          onChange={(e) => setFormData({ ...formData, uom_id: e.target.value })}
                          className="erp-select text-xs"
                        >
                          <option value="">Pilih Satuan...</option>
                          {uoms.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} ({u.code})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Merk / Brand</label>
                        <select
                          value={formData.brand_id}
                          onChange={(e) => setFormData({ ...formData, brand_id: e.target.value })}
                          className="erp-select text-xs"
                        >
                          <option value="">Tanpa Brand</option>
                          {brands.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Kategori Utama</label>
                        <select
                          value={formData.category_id}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              category_id: e.target.value,
                              sub_category_id: '',
                            })
                          }
                          className="erp-select text-xs"
                        >
                          <option value="">Pilih Kategori...</option>
                          {rootCategories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Sub-Kategori</label>
                        <select
                          value={formData.sub_category_id}
                          onChange={(e) =>
                            setFormData({ ...formData, sub_category_id: e.target.value })
                          }
                          disabled={!formData.category_id || subCategories.length === 0}
                          className="erp-select text-xs disabled:opacity-50"
                        >
                          <option value="">
                            {!formData.category_id
                              ? 'Pilih Kategori Dahulu'
                              : subCategories.length === 0
                              ? 'Tidak ada sub-kategori'
                              : 'Pilih Sub-Kategori...'}
                          </option>
                          {subCategories.map((sc) => (
                            <option key={sc.id} value={sc.id}>
                              {sc.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Jaminan / Garansi</label>
                        <select
                          value={formData.warranty_id}
                          onChange={(e) =>
                            setFormData({ ...formData, warranty_id: e.target.value })
                          }
                          className="erp-select text-xs"
                        >
                          <option value="">Tanpa Garansi</option>
                          {warranties.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.name} ({w.duration} {w.duration_type})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Business Locations / Gudang */}
                    <div className="erp-field pt-2">
                      <label className="erp-label">Lokasi Gudang Penyimpanan:</label>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {warehouses.map((wh) => {
                          const isSelected = formData.business_locations.includes(wh.id);
                          return (
                            <button
                              key={wh.id}
                              type="button"
                              onClick={() => handleToggleLocation(wh.id)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition-all ${
                                isSelected
                                  ? 'bg-[var(--brand)] text-white border-[var(--brand)]'
                                  : 'bg-[var(--surface)] text-[var(--text-sub)] border-[var(--border)] hover:bg-[var(--surface-hover)]'
                              }`}
                            >
                              {isSelected ? <Check size={13} /> : <Building2 size={13} />}
                              <span>{wh.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="checkbox"
                        id="prod_is_active_check"
                        checked={formData.is_active}
                        onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                        className="rounded border-[var(--border)] text-[var(--brand)] w-4 h-4 cursor-pointer"
                      />
                      <label
                        htmlFor="prod_is_active_check"
                        className="text-xs font-semibold text-[var(--text-main)] cursor-pointer"
                      >
                        Status Produk Aktif (Dapat Ditransaksikan di POS &amp; Inventory)
                      </label>
                    </div>
                  </div>
                )}

                {/* ── TAB 2: HARGA & PAJAK ── */}
                {activeTab === 'pricing' && (
                  <div className="space-y-4">
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Tipe Produk *</label>
                        <select
                          value={formData.product_type}
                          onChange={(e) => {
                            const pType = e.target.value;
                            setFormData({ ...formData, product_type: pType });
                            if (pType === 'variable') {
                              notify('Tipe variable diaktifkan. Silakan atur matriks di tab "Matriks Variasi"');
                            }
                          }}
                          className="erp-select text-xs font-semibold text-[var(--brand)]"
                        >
                          <option value="single">Single (Produk Tunggal Standar)</option>
                          <option value="variable">Variable (Punya Ukuran, Rasa, Warna)</option>
                          <option value="combo">Combo / Bundling Paket</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Tarif Pajak Berlaku</label>
                        <select
                          value={formData.tax_id}
                          onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                          className="erp-select text-xs"
                        >
                          <option value="">Tanpa Pajak (Non-BKP)</option>
                          <option value="ppn11">PPN 11% (Barang Kena Pajak)</option>
                          <option value="pb1_10">PB1 10% (Pajak Restoran/Hotel)</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Metode Pajak Harga Jual</label>
                        <select
                          value={formData.tax_type}
                          onChange={(e) => {
                            const newTaxType = e.target.value;
                            const calc = handleCalcPricing(
                              formData.purchase_price_exc_tax,
                              formData.margin_percent,
                              newTaxType
                            );
                            setFormData((prev) => ({ ...prev, tax_type: newTaxType, ...calc }));
                          }}
                          className="erp-select text-xs"
                        >
                          <option value="exclusive">Exclusive (Harga Jual Belum Termasuk Pajak)</option>
                          <option value="inclusive">Inclusive (Harga Jual Sudah Termasuk Pajak)</option>
                        </select>
                      </div>
                    </div>

                    {/* Single Pricing Breakdown Table */}
                    <div className="erp-card p-4 space-y-3">
                      <div className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                        Kalkulasi Harga Beli, Margin &amp; Harga Jual Standar
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <label className="erp-label">Harga Beli Standar (Exc. Tax) *</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[var(--text-faint)] font-bold">
                              Rp
                            </span>
                            <input
                              type="number"
                              min="0"
                              required
                              value={formData.purchase_price_exc_tax}
                              onChange={(e) =>
                                handlePurchasePriceExcChange(parseFloat(e.target.value) || 0)
                              }
                              className="erp-input pl-8 text-xs font-semibold"
                            />
                          </div>
                          <div className="text-[11px] text-[var(--text-faint)]">
                            Inc. Tax: {fmtRp(formData.purchase_price_inc_tax)}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="erp-label">Margin Keuntungan (%)</label>
                          <div className="relative">
                            <input
                              type="number"
                              step="0.5"
                              value={formData.margin_percent}
                              onChange={(e) =>
                                handleMarginChange(parseFloat(e.target.value) || 0)
                              }
                              className="erp-input text-center text-xs font-bold text-emerald-600 pr-7"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--text-faint)] font-bold">
                              %
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--text-faint)]">
                            Persentase laba kotor terhadap modal beli
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="erp-label">Harga Jual Pokok (Exc. Tax) *</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[var(--text-faint)] font-bold">
                              Rp
                            </span>
                            <input
                              type="number"
                              min="0"
                              value={formData.selling_price_exc_tax}
                              onChange={(e) =>
                                handleSellingPriceExcChange(parseFloat(e.target.value) || 0)
                              }
                              className="erp-input pl-8 text-xs font-bold text-[var(--brand)]"
                            />
                          </div>
                          <div className="text-[11px] text-[var(--text-faint)]">
                            Inc. Tax: {fmtRp(formData.selling_price_inc_tax)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Selling Price Groups */}
                    {priceGroups.length > 0 && (
                      <div className="erp-card p-4 space-y-3">
                        <div className="flex items-center gap-2">
                          <Tag size={15} className="text-indigo-600" />
                          <div className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                            Harga Khusus Selling Price Group (Wholesale, Member, Corporate)
                          </div>
                        </div>
                        <div className="text-[11px] text-[var(--text-faint)]">
                          Kosongkan jika harga mengikuti harga jual standar di atas
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
                          {priceGroups.map((pg) => {
                            const currentVal =
                              formData.group_prices[pg.id]?.price_exc_tax || 0;
                            return (
                              <div
                                key={pg.id}
                                className="p-3 rounded border bg-[var(--surface-hover)] space-y-1.5"
                                style={{ borderColor: 'var(--border)' }}
                              >
                                <div className="text-xs font-semibold text-[var(--text-main)] flex justify-between">
                                  <span>{pg.name}</span>
                                  <span className="text-[10px] text-indigo-600">Custom</span>
                                </div>
                                <div className="relative">
                                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-faint)]">
                                    Rp
                                  </span>
                                  <input
                                    type="number"
                                    placeholder={
                                      formData.selling_price_exc_tax
                                        ? `${formData.selling_price_exc_tax}`
                                        : '0'
                                    }
                                    value={currentVal || ''}
                                    onChange={(e) => {
                                      const val = parseFloat(e.target.value) || 0;
                                      setFormData((prev) => ({
                                        ...prev,
                                        group_prices: {
                                          ...prev.group_prices,
                                          [pg.id]: { price_exc_tax: val, price_inc_tax: val },
                                        },
                                      }));
                                    }}
                                    className="erp-input pl-8 text-xs"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ── TAB 3: STOK & PARAMETER ── */}
                {activeTab === 'stock' && (
                  <div className="space-y-4">
                    <div className="erp-card p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                            Manajemen Kontrol Stok Produk
                          </div>
                          <div className="text-[11px] text-[var(--text-faint)]">
                            Aktifkan pelacakan kuantitas stok masuk, keluar, dan opname
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={formData.manage_stock}
                          onChange={(e) =>
                            setFormData({ ...formData, manage_stock: e.target.checked })
                          }
                          className="rounded border-[var(--border)] text-[var(--brand)] w-5 h-5 cursor-pointer"
                        />
                      </div>

                      {formData.manage_stock && (
                        <div className="max-w-xs pt-2">
                          <label className="erp-label">
                            Batas Peringatan Stok Minimum (Alert Quantity):
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={formData.alert_quantity}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                alert_quantity: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="erp-input text-xs font-semibold"
                          />
                          <div className="text-[11px] text-[var(--text-faint)] mt-1">
                            Sistem akan menandai indikator stok menipis jika kuantitas &le; nilai ini
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="erp-card p-4 space-y-3">
                      <div className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                        Atribut Khusus &amp; Parameter Integrasi
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="flex items-center gap-2.5 p-3 rounded border bg-[var(--surface-hover)] cursor-pointer" style={{ borderColor: 'var(--border)' }}>
                          <input
                            type="checkbox"
                            checked={formData.enable_sr_no}
                            onChange={(e) =>
                              setFormData({ ...formData, enable_sr_no: e.target.checked })
                            }
                            className="rounded border-[var(--border)] text-[var(--brand)] w-4 h-4"
                          />
                          <span className="text-xs font-medium text-[var(--text-main)]">
                            Lacak Serial Number / IMEI
                          </span>
                        </label>

                        <label className="flex items-center gap-2.5 p-3 rounded border bg-[var(--surface-hover)] cursor-pointer" style={{ borderColor: 'var(--border)' }}>
                          <input
                            type="checkbox"
                            checked={formData.not_for_selling}
                            onChange={(e) =>
                              setFormData({ ...formData, not_for_selling: e.target.checked })
                            }
                            className="rounded border-[var(--border)] text-[var(--brand)] w-4 h-4"
                          />
                          <span className="text-xs font-medium text-[var(--text-main)]">
                            Barang Non-Jual (Bahan Baku / Aset)
                          </span>
                        </label>

                        <label className="flex items-center gap-2.5 p-3 rounded border bg-[var(--surface-hover)] cursor-pointer" style={{ borderColor: 'var(--border)' }}>
                          <input
                            type="checkbox"
                            checked={formData.disable_woocommerce_sync}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                disable_woocommerce_sync: e.target.checked,
                              })
                            }
                            className="rounded border-[var(--border)] text-[var(--brand)] w-4 h-4"
                          />
                          <span className="text-xs font-medium text-[var(--text-main)]">
                            Nonaktifkan Sinkronisasi Online
                          </span>
                        </label>
                      </div>

                      <div className="erp-form-row pt-2">
                        <div className="erp-field">
                          <label className="erp-label">Berat Barang (kg):</label>
                          <input
                            type="number"
                            step="0.01"
                            placeholder="0.00 kg"
                            value={formData.weight}
                            onChange={(e) =>
                              setFormData({ ...formData, weight: parseFloat(e.target.value) || 0 })
                            }
                            className="erp-input text-xs"
                          />
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">
                            Waktu Persiapan / Layanan (Menit):
                          </label>
                          <input
                            type="number"
                            min="0"
                            placeholder="Contoh: 15"
                            value={formData.preparation_time}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                preparation_time: parseInt(e.target.value) || 0,
                              })
                            }
                            className="erp-input text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TAB 4: MATRIKS VARIASI ── */}
                {activeTab === 'variations' && formData.product_type === 'variable' && (
                  <div className="space-y-4">
                    <div className="erp-card p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <div className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                            Pilih Template Variasi Produk
                          </div>
                          <div className="text-[11px] text-[var(--text-faint)]">
                            Pilih template atribut varian (Warna, Ukuran, Kapasitas) untuk membuat sub-item otomatis
                          </div>
                        </div>

                        <select
                          value={formData.selected_variation_template_id}
                          onChange={(e) => handleSelectVariationTemplate(e.target.value)}
                          className="erp-select text-xs font-semibold text-indigo-600 max-w-xs"
                        >
                          <option value="">Pilih Template Variasi...</option>
                          {variationsList.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} ({(v.values || []).join(', ')})
                            </option>
                          ))}
                        </select>
                      </div>

                      {formData.variations.length === 0 ? (
                        <div className="py-8 text-center text-xs text-[var(--text-faint)] border border-dashed rounded" style={{ borderColor: 'var(--border)' }}>
                          Pilih salah satu template variasi di atas untuk menghasilkan daftar varian produk.
                        </div>
                      ) : (
                        <div className="overflow-x-auto pt-2">
                          <table className="erp-table text-xs">
                            <thead>
                              <tr>
                                <th>Varian</th>
                                <th>Sub-SKU</th>
                                <th>Harga Beli (Exc)</th>
                                <th>Margin (%)</th>
                                <th>Harga Jual (Exc)</th>
                                <th>Barcode</th>
                              </tr>
                            </thead>
                            <tbody>
                              {formData.variations.map((row, idx) => (
                                <tr key={idx}>
                                  <td className="font-semibold text-[var(--text-main)]">
                                    {row.value_name}
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      value={row.sub_sku}
                                      onChange={(e) =>
                                        handleUpdateVariationRow(
                                          idx,
                                          'sub_sku',
                                          e.target.value.toUpperCase()
                                        )
                                      }
                                      className="erp-input font-mono text-xs w-32"
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="number"
                                      value={row.purchase_price_exc_tax}
                                      onChange={(e) =>
                                        handleUpdateVariationRow(
                                          idx,
                                          'purchase_price_exc_tax',
                                          parseFloat(e.target.value) || 0
                                        )
                                      }
                                      className="erp-input text-xs w-28"
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="number"
                                      value={row.margin_percent}
                                      onChange={(e) =>
                                        handleUpdateVariationRow(
                                          idx,
                                          'margin_percent',
                                          parseFloat(e.target.value) || 0
                                        )
                                      }
                                      className="erp-input text-xs text-center font-bold text-emerald-600 w-16"
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="number"
                                      value={row.selling_price_exc_tax}
                                      onChange={(e) =>
                                        handleUpdateVariationRow(
                                          idx,
                                          'selling_price_exc_tax',
                                          parseFloat(e.target.value) || 0
                                        )
                                      }
                                      className="erp-input text-xs font-bold text-[var(--brand)] w-28"
                                    />
                                  </td>
                                  <td>
                                    <input
                                      type="text"
                                      placeholder="Scan..."
                                      value={row.barcode}
                                      onChange={(e) =>
                                        handleUpdateVariationRow(idx, 'barcode', e.target.value)
                                      }
                                      className="erp-input font-mono text-xs w-28"
                                    />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ── TAB 5: MEDIA & DESKRIPSI ── */}
                {activeTab === 'media' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Product Image */}
                      <div className="erp-card p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="erp-label">Foto Produk Utama</label>
                          <span className="text-[10px] text-[var(--text-faint)]">Maks. 5MB (1:1)</span>
                        </div>

                        <div className="flex items-center gap-3 pt-1">
                          {formData.image_url ? (
                            <div className="relative group w-20 h-20 rounded border overflow-hidden shrink-0" style={{ borderColor: 'var(--border)' }}>
                              <img
                                src={formData.image_url}
                                alt="Preview"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => setFormData({ ...formData, image_url: '' })}
                                className="absolute inset-0 bg-red-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          ) : (
                            <label className="w-20 h-20 rounded border-2 border-dashed flex flex-col items-center justify-center text-[var(--text-faint)] hover:text-[var(--brand)] hover:border-[var(--brand)] cursor-pointer shrink-0 transition-colors" style={{ borderColor: 'var(--border)' }}>
                              <ImageIcon size={20} />
                              <span className="text-[10px] mt-1 font-medium">Unggah</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleImageUpload}
                                disabled={uploadingImage}
                              />
                            </label>
                          )}

                          <div className="text-xs text-[var(--text-sub)]">
                            {uploadingImage ? (
                              <span className="text-[var(--brand)] font-medium">
                                Mengunggah gambar produk...
                              </span>
                            ) : formData.image_url ? (
                              <div className="space-y-1">
                                <span className="text-emerald-600 font-medium flex items-center gap-1 text-xs">
                                  <CheckCircle2 size={14} /> Foto terunggah
                                </span>
                                <p className="text-[11px] text-[var(--text-faint)] truncate max-w-xs">
                                  {formData.image_url}
                                </p>
                              </div>
                            ) : (
                              <span>Pilih gambar persegi berformat JPG, PNG, atau WEBP.</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Product Brochure */}
                      <div className="erp-card p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="erp-label">Dokumen &amp; Brosur Teknis</label>
                          <span className="text-[10px] text-[var(--text-faint)]">PDF/DOC/ZIP</span>
                        </div>

                        <div className="flex items-center gap-3 pt-1">
                          <label className="flex items-center gap-2 px-3 py-2 rounded border bg-[var(--surface-hover)] text-xs font-medium cursor-pointer hover:bg-[var(--surface)] transition-colors" style={{ borderColor: 'var(--border)' }}>
                            <UploadCloud size={15} />
                            <span>{uploadingBrochure ? 'Mengunggah...' : 'Pilih File Dokumen'}</span>
                            <input
                              type="file"
                              accept=".pdf,.csv,.zip,.doc,.docx,.jpeg,.jpg,.png"
                              className="hidden"
                              onChange={handleBrochureUpload}
                              disabled={uploadingBrochure}
                            />
                          </label>

                          <div className="text-xs text-[var(--text-sub)] truncate flex-1">
                            {formData.brochure_url ? (
                              <div className="flex items-center gap-1.5 text-emerald-600">
                                <FileText size={15} />
                                <span className="truncate max-w-[150px]">
                                  {formData.brochure_url.split('/').pop()}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setFormData({ ...formData, brochure_url: '' })}
                                  className="text-red-500 hover:text-red-700 ml-1"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[var(--text-faint)]">Belum ada dokumen</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Clean Description Editor with real format buttons */}
                    <div className="erp-card p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="erp-label">Deskripsi Lengkap Produk &amp; Spesifikasi</label>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleInsertTag('**Teks Tebal**')}
                            className="p-1 rounded hover:bg-[var(--surface-hover)] text-[var(--text-sub)]"
                            title="Tebal"
                          >
                            <Bold size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertTag('*Teks Miring*')}
                            className="p-1 rounded hover:bg-[var(--surface-hover)] text-[var(--text-sub)]"
                            title="Miring"
                          >
                            <Italic size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertTag('\n- Poin spesifikasi 1\n- Poin spesifikasi 2')}
                            className="p-1 rounded hover:bg-[var(--surface-hover)] text-[var(--text-sub)]"
                            title="Daftar Poin"
                          >
                            <List size={13} />
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={5}
                        placeholder="Tuliskan spesifikasi teknis, komposisi, atau catatan penanganan produk..."
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="erp-textarea text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer Buttons */}
              <div
                className="flex items-center justify-between px-5 py-3 border-t bg-[var(--surface-hover)]"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="text-[11px] text-[var(--text-faint)]">
                  * Menandakan kolom wajib diisi
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded text-xs font-semibold text-[var(--text-sub)] hover:bg-[var(--surface)] border transition-colors"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded text-xs font-semibold text-white transition-all shadow-sm active:scale-95 disabled:opacity-50"
                    style={{ background: 'var(--brand)' }}
                  >
                    {submitting ? 'Menyimpan Data...' : editingProduct ? 'Simpan Perubahan' : 'Simpan Produk'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          MODAL: VIEW DETAIL PRODUK
      ══════════════════════════════════════════════════════════════ */}
      {isDetailOpen && viewProduct && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="erp-card flex flex-col w-full max-w-2xl"
            style={{
              maxHeight: '90vh',
              boxShadow: 'var(--shadow-premium)',
            }}
          >
            {/* Detail Header */}
            <div className="erp-topbar" style={{ height: 56, padding: '0 20px' }}>
              <div className="flex items-center gap-2.5">
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 'var(--radius)',
                    background: 'var(--brand-light)',
                    color: 'var(--brand)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Eye size={17} />
                </div>
                <div>
                  <div className="erp-topbar-title" style={{ fontSize: 14 }}>
                    Rincian Master Produk
                  </div>
                  <div className="erp-topbar-sub">Spesifikasi, riwayat stok, dan struktur harga</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="p-1 rounded text-[var(--text-faint)] hover:text-[var(--text-main)] hover:bg-[var(--surface-hover)]"
              >
                <X size={18} />
              </button>
            </div>

            {/* Detail Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="flex items-start gap-4">
                {viewProduct.image_url ? (
                  <img
                    src={viewProduct.image_url}
                    alt={viewProduct.name}
                    className="w-20 h-20 rounded border object-cover shrink-0"
                    style={{ borderColor: 'var(--border)' }}
                  />
                ) : (
                  <div
                    className="w-20 h-20 rounded border flex items-center justify-center shrink-0"
                    style={{
                      borderColor: 'var(--border)',
                      background: 'var(--surface-hover)',
                      color: 'var(--text-faint)',
                    }}
                  >
                    <Box size={28} />
                  </div>
                )}

                <div className="flex-1 space-y-1">
                  <div className="text-base font-bold text-[var(--text-main)]">
                    {viewProduct.name}
                  </div>
                  <div className="text-xs font-mono text-[var(--text-sub)]">
                    SKU:{' '}
                    <span className="font-semibold text-[var(--text-main)]">{viewProduct.sku}</span>
                    {viewProduct.barcode &&
                      ` • Barcode: ${viewProduct.barcode} (${viewProduct.barcode_type || 'C128'})`}
                  </div>
                  <div className="text-xs text-[var(--text-sub)]">
                    Kategori: {viewProduct.category_name || '-'} • Brand:{' '}
                    {viewProduct.brand_name || '-'} • Satuan: {viewProduct.uom_code || '-'}
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700">
                      Tipe: {viewProduct.product_type || 'single'}
                    </span>
                    {viewProduct.warranty_name && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-700 flex items-center gap-0.5">
                        <ShieldCheck size={11} />
                        Garansi: {viewProduct.warranty_name}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        viewProduct.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {viewProduct.is_active ? 'Status: Aktif' : 'Status: Nonaktif'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Price Details */}
              <div
                className="grid grid-cols-2 gap-3 p-3.5 rounded border bg-[var(--surface-hover)]"
                style={{ borderColor: 'var(--border)' }}
              >
                <div>
                  <div className="text-[11px] text-[var(--text-faint)] font-medium">
                    Harga Beli Standar
                  </div>
                  <div className="text-sm font-bold text-[var(--text-main)] mt-0.5">
                    {fmtRp(viewProduct.purchase_price_exc_tax || viewProduct.cost_price || 0)}
                  </div>
                  <div className="text-[10px] text-[var(--text-faint)]">
                    Inc. Tax: {fmtRp(viewProduct.purchase_price_inc_tax || 0)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-faint)] font-medium">
                    Harga Jual Standar
                  </div>
                  <div className="text-sm font-bold text-[var(--brand)] mt-0.5">
                    {fmtRp(viewProduct.selling_price_exc_tax || viewProduct.selling_price || 0)}
                  </div>
                  <div className="text-[10px] text-emerald-600 font-semibold">
                    Margin: +{viewProduct.margin_percent || 0}%
                  </div>
                </div>
              </div>

              {/* Stock by Warehouse */}
              {viewProduct.stock_breakdown && viewProduct.stock_breakdown.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[var(--text-main)] uppercase tracking-wider">
                    Posisi Stok Fisik per Gudang
                  </div>
                  <div className="border rounded overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                    <table className="erp-table text-xs">
                      <thead>
                        <tr>
                          <th>Nama Gudang</th>
                          <th style={{ textAlign: 'right' }}>Stok Fisik</th>
                          <th style={{ textAlign: 'right' }}>Tersedia Dijual</th>
                        </tr>
                      </thead>
                      <tbody>
                        {viewProduct.stock_breakdown.map((wh: any, i: number) => (
                          <tr key={i}>
                            <td className="font-medium text-[var(--text-main)]">
                              {wh.warehouse_name}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 'bold' }}>
                              {fmt(wh.qty_on_hand)} Unit
                            </td>
                            <td style={{ textAlign: 'right', color: 'var(--brand)' }}>
                              {fmt(wh.qty_available)} Unit
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Description */}
              {viewProduct.description && (
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[var(--text-main)] uppercase tracking-wider">
                    Deskripsi / Catatan Produk
                  </div>
                  <div
                    className="p-3 rounded border bg-[var(--surface-hover)] whitespace-pre-wrap leading-relaxed text-[var(--text-main)]"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    {viewProduct.description}
                  </div>
                </div>
              )}

              {/* Brochure Link if available */}
              {viewProduct.brochure_url && (
                <div className="pt-1">
                  <a
                    href={viewProduct.brochure_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--brand)] hover:underline"
                  >
                    <FileText size={14} />
                    <span>Unduh Brosur &amp; Dokumen Lampiran</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </div>

            {/* Detail Footer */}
            <div
              className="flex justify-end p-3 border-t bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => setIsDetailOpen(false)}
                className="px-4 py-1.5 rounded text-xs font-semibold text-[var(--text-sub)] hover:bg-[var(--surface)] border transition-colors"
                style={{ borderColor: 'var(--border)' }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
