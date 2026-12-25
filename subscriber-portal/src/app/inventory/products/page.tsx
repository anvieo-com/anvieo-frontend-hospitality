'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Package, Search, Plus, RefreshCw, Barcode, Tag, Layers,
  Box, Download, X, UploadCloud, FileText,
  ShieldCheck, Sliders, DollarSign, Image as ImageIcon,
  Check, Eye, AlertTriangle, Building2, ExternalLink,
  Bold, Italic, List, Trash2, Edit2, RotateCcw, CheckCircle2,
  AlertCircle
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
  const [seeding, setSeeding] = useState(false);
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
    tax_type: 'exclusive', // exclusive | inclusive
    product_type: 'single', // single | variable | combo
    purchase_price_exc_tax: 0,
    purchase_price_inc_tax: 0,
    margin_percent: 20,
    selling_price_exc_tax: 0,
    selling_price_inc_tax: 0,

    // Active Status
    is_active: true,

    // Variation settings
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
        api.get('/inventory/uoms'),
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
      margin_percent: margin,
      selling_price_exc_tax: sellExc,
      selling_price_inc_tax: sellInc,
    }));
  };

  // Image Upload Handler
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      notify('Ukuran gambar melebihi batas 5MB', false);
      return;
    }

    try {
      setUploadingImage(true);
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/inventory/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.url || res?.file_url;
      setFormData((prev) => ({ ...prev, image_url: url }));
      notify('Gambar produk berhasil diunggah');
    } catch (err: any) {
      notify(err?.message || 'Gagal mengunggah gambar', false);
    } finally {
      setUploadingImage(false);
    }
  };

  // Brochure Upload Handler
  const handleBrochureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      notify('Ukuran file brosur melebihi batas 5MB', false);
      return;
    }

    try {
      setUploadingBrochure(true);
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/inventory/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res?.url || res?.file_url;
      setFormData((prev) => ({ ...prev, brochure_url: url }));
      notify('Brosur produk berhasil diunggah');
    } catch (err: any) {
      notify(err?.message || 'Gagal mengunggah brosur', false);
    } finally {
      setUploadingBrochure(false);
    }
  };

  // Variation Template Selection Handler
  const handleSelectVariationTemplate = (templateId: string) => {
    const tpl = variationsList.find((v) => v.id === templateId);
    if (!tpl) {
      setFormData((prev) => ({
        ...prev,
        selected_variation_template_id: '',
        variations: [],
      }));
      return;
    }

    const rows: VariationRow[] = (tpl.values || []).map((val: string) => {
      const baseSku = formData.sku || 'SKU';
      const cleanVal = val.replace(/\s+/g, '').toUpperCase();
      return {
        variation_template_id: tpl.id,
        name: tpl.name,
        value_name: val,
        sub_sku: `${baseSku}-${cleanVal}`,
        barcode: '',
        purchase_price_exc_tax: formData.purchase_price_exc_tax,
        purchase_price_inc_tax: formData.purchase_price_inc_tax,
        margin_percent: formData.margin_percent,
        selling_price_exc_tax: formData.selling_price_exc_tax,
        selling_price_inc_tax: formData.selling_price_inc_tax,
        image_url: '',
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
      const row = { ...nextVars[index], [field]: val };

      if (field === 'purchase_price_exc_tax' || field === 'margin_percent') {
        const pur = field === 'purchase_price_exc_tax' ? parseFloat(val) || 0 : row.purchase_price_exc_tax;
        const mar = field === 'margin_percent' ? parseFloat(val) || 0 : row.margin_percent;
        const calc = handleCalcPricing(pur, mar, prev.tax_type);
        row.purchase_price_exc_tax = calc.purchase_price_exc_tax;
        row.purchase_price_inc_tax = calc.purchase_price_inc_tax;
        row.margin_percent = calc.margin_percent;
        row.selling_price_exc_tax = calc.selling_price_exc_tax;
        row.selling_price_inc_tax = calc.selling_price_inc_tax;
      } else if (field === 'selling_price_exc_tax') {
        const sellExc = parseFloat(val) || 0;
        const pur = row.purchase_price_exc_tax;
        let mar = 0;
        if (pur > 0) {
          mar = Math.round(((sellExc - pur) / pur) * 10000) / 100;
        }
        row.margin_percent = mar;
        row.selling_price_exc_tax = sellExc;
        row.selling_price_inc_tax =
          prev.tax_type === 'inclusive' ? sellExc : Math.round(sellExc * 1.11);
      }

      nextVars[index] = row;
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

  // Open Add Product Modal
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
      category_id: categories[0]?.id || '',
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
      margin_percent: 20,
      selling_price_exc_tax: 0,
      selling_price_inc_tax: 0,

      is_active: true,
      selected_variation_template_id: '',
      variations: [],
      group_prices: {},
    });
    setIsModalOpen(true);
  };

  // Open Edit Product Modal
  const handleOpenEdit = async (prod: any) => {
    try {
      setEditingProduct(prod);
      setActiveTab('general');

      const fullProd = await api.get(`/inventory/products/${prod.id}`).catch(() => prod);
      const data = fullProd || prod;

      const purExc = data.purchase_price_exc_tax || data.cost_price || 0;
      const mar = data.margin_percent || 20;
      const sellExc = data.selling_price_exc_tax || data.selling_price || 0;
      const calc = handleCalcPricing(purExc, mar, data.tax_type || 'exclusive');

      const parsedGroupPrices: Record<string, { price_exc_tax: number; price_inc_tax: number }> = {};
      if (Array.isArray(data.group_prices)) {
        data.group_prices.forEach((gp: any) => {
          parsedGroupPrices[gp.price_group_id] = {
            price_exc_tax: gp.price_exc_tax || gp.price || 0,
            price_inc_tax: gp.price_inc_tax || gp.price || 0,
          };
        });
      }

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

        manage_stock: data.manage_stock ?? true,
        alert_quantity: data.alert_quantity || data.min_stock || 5,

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
        purchase_price_exc_tax: purExc,
        purchase_price_inc_tax: calc.purchase_price_inc_tax,
        margin_percent: mar,
        selling_price_exc_tax: sellExc || calc.selling_price_exc_tax,
        selling_price_inc_tax: calc.selling_price_inc_tax,

        is_active: data.is_active ?? true,
        selected_variation_template_id: data.selected_variation_template_id || '',
        variations: (data.variations || []).map((v: any) => ({
          variation_template_id: v.variation_template_id,
          name: v.name || '',
          value_name: v.value_name || v.name || '',
          sub_sku: v.sub_sku || v.sku || '',
          barcode: v.barcode || '',
          purchase_price_exc_tax: v.purchase_price_exc_tax || v.cost_price || 0,
          purchase_price_inc_tax: v.purchase_price_inc_tax || 0,
          margin_percent: v.margin_percent || 0,
          selling_price_exc_tax: v.selling_price_exc_tax || v.selling_price || 0,
          selling_price_inc_tax: v.selling_price_inc_tax || 0,
          image_url: v.image_url || '',
        })),
        group_prices: parsedGroupPrices,
      });

      setIsModalOpen(true);
    } catch (e: any) {
      notify('Gagal memuat detail produk untuk diedit', false);
    }
  };

  // Open Detail / View Product Modal
  const handleOpenDetail = async (prod: any) => {
    try {
      const fullProd = await api.get(`/inventory/products/${prod.id}`).catch(() => prod);
      setViewProduct(fullProd || prod);
      setIsDetailOpen(true);
    } catch (e: any) {
      setViewProduct(prod);
      setIsDetailOpen(true);
    }
  };

  // Submit Handler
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

    try {
      setSubmitting(true);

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

        description: formData.description,
        image_url: formData.image_url,
        brochure_url: formData.brochure_url,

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
        group_prices: Object.entries(formData.group_prices).map(([groupId, p]) => ({
          price_group_id: groupId,
          price_exc_tax: p.price_exc_tax,
          price_inc_tax: p.price_inc_tax,
        })),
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

  // Seed Hospitality & Fast-Moving Products Handler
  const handleSeedProducts = async () => {
    setSeeding(true);
    try {
      const res: any = await api.post('/inventory/seed', {});
      notify(res?.message || 'Data seed produk hospitality & fast moving berhasil dimuat');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat data seed produk', false);
    } finally {
      setSeeding(false);
    }
  };

  // Delete Handler
  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Hapus permanen produk "${name}" dari katalog persediaan?`)) return;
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
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 20px',
            borderRadius: 8,
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            fontWeight: 600,
            fontSize: '13px',
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ══════════════ TOPBAR ══════════════ */}
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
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
              Katalog persediaan barang dagang, multi-gudang, matriks variasi, dan struktur harga jual
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={handleSeedProducts}
            className="erp-btn erp-btn-secondary"
            title="Muat Data Seed Produk Hotel, Restoran, Gym, Spa & Fast Moving"
            disabled={seeding || loading}
          >
            <Layers size={14} />
            <span>{seeding ? 'Memuat Seed...' : 'Seed Produk'}</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            className="erp-btn erp-btn-secondary"
            title="Muat Ulang Data"
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'erp-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="erp-btn erp-btn-primary"
          >
            <Plus size={15} />
            <span>Tambah Produk</span>
          </button>
        </div>
      </div>

      {/* ══════════════ MAIN CONTENT ══════════════ */}
      <div className="erp-scroll">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* KPI Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <div className="erp-card" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Total Produk Terdaftar
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)', marginTop: 4, fontFamily: 'var(--font-outfit)' }}>
                  {fmt(stats.total)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                  Katalog aktif dalam database
                </div>
              </div>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 8,
                  background: 'var(--brand-light)',
                  color: 'var(--brand)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Package size={22} />
              </div>
            </div>

            <div className="erp-card" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--warning)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Peringatan Stok Minimum
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--warning)', marginTop: 4, fontFamily: 'var(--font-outfit)' }}>
                  {fmt(stats.lowStock)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                  Kuantitas &le; batas alert
                </div>
              </div>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 8,
                  background: 'var(--warning-light)',
                  color: 'var(--warning)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={22} />
              </div>
            </div>

            <div className="erp-card" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Produk Multi-Variasi
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#7c3aed', marginTop: 4, fontFamily: 'var(--font-outfit)' }}>
                  {fmt(stats.variableCount)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                  Sub-SKU &amp; matriks atribut
                </div>
              </div>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 8,
                  background: '#f3e8ff',
                  color: '#7c3aed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Layers size={22} />
              </div>
            </div>

            <div className="erp-card" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--success)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Total Valuasi Nilai Stok
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--success)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                  {fmtRp(stats.totalValuation)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                  Berdasarkan harga pokok (HPP)
                </div>
              </div>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 8,
                  background: 'var(--success-light)',
                  color: 'var(--success)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <DollarSign size={22} />
              </div>
            </div>
          </div>

          {/* Filter Bar Card */}
          <div className="erp-card" style={{ padding: '12px 16px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
              {/* Search input */}
              <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
                <Search
                  size={14}
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-faint)',
                  }}
                />
                <input
                  type="text"
                  placeholder="Cari nama barang, kode SKU, atau barcode..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="erp-input"
                  style={{ paddingLeft: 32, fontSize: 12, height: 36 }}
                />
              </div>

              {/* Category Filter */}
              <div style={{ width: 180 }}>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="erp-select"
                  style={{ fontSize: 12, height: 36 }}
                >
                  <option value="">Semua Kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.parent_id ? `— ${c.name}` : c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Brand Filter */}
              <div style={{ width: 150 }}>
                <select
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  className="erp-select"
                  style={{ fontSize: 12, height: 36 }}
                >
                  <option value="">Semua Brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Product Type Filter */}
              <div style={{ width: 140 }}>
                <select
                  value={selectedProductType}
                  onChange={(e) => setSelectedProductType(e.target.value)}
                  className="erp-select"
                  style={{ fontSize: 12, height: 36 }}
                >
                  <option value="">Semua Tipe</option>
                  <option value="single">Single (Tunggal)</option>
                  <option value="variable">Variable</option>
                  <option value="combo">Combo Paket</option>
                </select>
              </div>

              {/* Stock Filter */}
              <div style={{ width: 170 }}>
                <select
                  value={selectedStockFilter}
                  onChange={(e) => setSelectedStockFilter(e.target.value)}
                  className="erp-select"
                  style={{ fontSize: 12, height: 36 }}
                >
                  <option value="">Semua Status Stok</option>
                  <option value="available">Stok Aman (&gt; Alert)</option>
                  <option value="low">Menipis (&le; Alert)</option>
                  <option value="out">Habis Kosong (0)</option>
                </select>
              </div>

              {/* Reset Filter Button */}
              {(search || selectedCategory || selectedBrand || selectedProductType || selectedStockFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedCategory('');
                    setSelectedBrand('');
                    setSelectedProductType('');
                    setSelectedStockFilter('');
                  }}
                  className="erp-btn erp-btn-secondary erp-btn-sm"
                  style={{ height: 36, display: 'flex', alignItems: 'center', gap: 6 }}
                  title="Reset Semua Filter"
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Master Product Data Table */}
          <div className="erp-card" style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: '28%' }}>Produk &amp; Spesifikasi</th>
                    <th style={{ width: '16%' }}>SKU / Barcode</th>
                    <th style={{ width: '14%' }}>Kategori / Brand</th>
                    <th style={{ width: '11%', textAlign: 'right' }}>Stok Gudang</th>
                    <th style={{ width: '11%', textAlign: 'right' }}>Harga Beli (HPP)</th>
                    <th style={{ width: '11%', textAlign: 'right' }}>Harga Jual</th>
                    <th style={{ width: '8%', textAlign: 'center' }}>Status</th>
                    <th style={{ width: '8%', textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '48px 16px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                          <Box size={36} style={{ color: 'var(--text-faint)' }} />
                          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                            Tidak ada produk yang sesuai dengan kriteria pencarian
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                            Silakan atur ulang kata kunci pencarian atau bersihkan filter di atas
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const stockQty = p.total_stock_on_hand || 0;
                      const alertQty = p.alert_quantity || p.min_stock || 0;
                      const isLow = stockQty <= alertQty && stockQty > 0;
                      const isOut = stockQty <= 0;

                      return (
                        <tr key={p.id}>
                          {/* 1. Product Info & Thumbnail */}
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              {p.image_url ? (
                                <img
                                  src={p.image_url}
                                  alt={p.name}
                                  style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: 6,
                                    objectFit: 'cover',
                                    border: '1px solid var(--border)',
                                    flexShrink: 0,
                                  }}
                                />
                              ) : (
                                <div
                                  style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: 6,
                                    background: 'var(--surface-hover)',
                                    border: '1px solid var(--border)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'var(--text-faint)',
                                    flexShrink: 0,
                                  }}
                                >
                                  <Box size={18} />
                                </div>
                              )}
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetail(p)}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    padding: 0,
                                    cursor: 'pointer',
                                    fontWeight: 700,
                                    fontSize: 13,
                                    color: 'var(--text-main)',
                                    textAlign: 'left',
                                    display: 'block',
                                    textOverflow: 'ellipsis',
                                    overflow: 'hidden',
                                    whiteSpace: 'nowrap',
                                    maxWidth: 280,
                                  }}
                                  className="hover:underline"
                                  title={p.name}
                                >
                                  {p.name}
                                </button>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                                  <span
                                    className={`chip ${
                                      p.product_type === 'variable'
                                        ? 'chip-purple'
                                        : p.product_type === 'combo'
                                        ? 'chip-warning'
                                        : 'chip-info'
                                    }`}
                                    style={{ textTransform: 'uppercase' }}
                                  >
                                    {p.product_type || 'single'}
                                  </span>
                                  {p.warranty_name && (
                                    <span style={{ fontSize: 10, color: 'var(--text-sub)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                      <ShieldCheck size={11} style={{ color: 'var(--brand)' }} />
                                      {p.warranty_name}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* 2. SKU / Barcode */}
                          <td>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                              {p.sku || '-'}
                            </div>
                            {p.barcode && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-faint)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                                <Barcode size={12} />
                                <span>{p.barcode}</span>
                              </div>
                            )}
                          </td>

                          {/* 3. Category / Brand */}
                          <td>
                            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                              {p.category_name || '-'}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                              {p.brand_name || '-'}
                            </div>
                          </td>

                          {/* 4. Stock */}
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <span
                                style={{
                                  fontSize: 12,
                                  fontWeight: 700,
                                  color: isOut ? 'var(--danger)' : isLow ? 'var(--warning)' : 'var(--text-main)',
                                }}
                              >
                                {fmt(stockQty)} {p.uom_code || ''}
                              </span>
                              {isLow && (
                                <span title="Stok di bawah batas minimum" style={{ display: 'inline-flex' }}>
                                  <AlertTriangle size={13} style={{ color: 'var(--warning)' }} />
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>
                              Min: {fmt(alertQty)}
                            </div>
                          </td>

                          {/* 5. Purchase Price (HPP) */}
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)', fontFamily: 'var(--font-mono)' }}>
                              {fmtRp(p.purchase_price_exc_tax || p.cost_price || 0)}
                            </div>
                            <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>
                              Inc: {fmtRp(p.purchase_price_inc_tax || 0)}
                            </div>
                          </td>

                          {/* 6. Selling Price & Margin */}
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--brand)', fontFamily: 'var(--font-mono)' }}>
                              {fmtRp(p.selling_price_exc_tax || p.selling_price || 0)}
                            </div>
                            <div style={{ marginTop: 2 }}>
                              <span className="chip chip-success" style={{ fontSize: 9, padding: '1px 5px' }}>
                                +{p.margin_percent || 0}%
                              </span>
                            </div>
                          </td>

                          {/* 7. Status */}
                          <td style={{ textAlign: 'center' }}>
                            <span className={`chip ${p.is_active ? 'chip-success' : 'chip-danger'}`}>
                              {p.is_active ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>

                          {/* 8. Action Buttons */}
                          <td style={{ textAlign: 'center' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <button
                                type="button"
                                onClick={() => handleOpenDetail(p)}
                                className="erp-btn-icon"
                                title="Lihat Rincian Produk"
                                style={{ color: 'var(--text-sub)' }}
                              >
                                <Eye size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(p)}
                                className="erp-btn-icon"
                                title="Edit Produk"
                                style={{ color: 'var(--brand)' }}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(p.id, p.name)}
                                className="erp-btn-icon"
                                title="Hapus Produk"
                                style={{ color: 'var(--danger)' }}
                              >
                                <Trash2 size={14} />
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

            {/* Table Footer with count */}
            <div className="erp-card-footer">
              <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                Menampilkan <strong>{filteredProducts.length}</strong> dari <strong>{products.length}</strong> total produk
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                ANVIEO Inventory &amp; Warehouse Core SAK
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          MODAL: TAMBAH / EDIT PRODUK (Tabbed Form)
      ══════════════════════════════════════════════════════════════ */}
      {isModalOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div
            className="erp-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 860, width: 'min(860px, 95vw)', maxHeight: '92vh' }}
          >
            {/* Header */}
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 6,
                    background: 'var(--brand-light)',
                    color: 'var(--brand)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Package size={18} />
                </div>
                <div>
                  <div className="erp-modal-title">
                    {editingProduct ? `Edit Produk: ${editingProduct.name}` : 'Tambah Produk Baru'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                    Lengkapi spesifikasi barang, satuan, penetapan margin, dan kontrol multi-gudang
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setIsModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {/* Tab Navigation */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface-hover)',
                padding: '0 16px',
                gap: 4,
                overflowX: 'auto',
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('general')}
                style={{
                  padding: '10px 14px',
                  fontSize: 12,
                  fontWeight: activeTab === 'general' ? 700 : 500,
                  color: activeTab === 'general' ? 'var(--brand)' : 'var(--text-sub)',
                  borderBottom: activeTab === 'general' ? '2px solid var(--brand)' : '2px solid transparent',
                  background: 'transparent',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Package size={14} />
                <span>Informasi Umum</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('pricing')}
                style={{
                  padding: '10px 14px',
                  fontSize: 12,
                  fontWeight: activeTab === 'pricing' ? 700 : 500,
                  color: activeTab === 'pricing' ? 'var(--brand)' : 'var(--text-sub)',
                  borderBottom: activeTab === 'pricing' ? '2px solid var(--brand)' : '2px solid transparent',
                  background: 'transparent',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <DollarSign size={14} />
                <span>Harga &amp; Pajak</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('stock')}
                style={{
                  padding: '10px 14px',
                  fontSize: 12,
                  fontWeight: activeTab === 'stock' ? 700 : 500,
                  color: activeTab === 'stock' ? 'var(--brand)' : 'var(--text-sub)',
                  borderBottom: activeTab === 'stock' ? '2px solid var(--brand)' : '2px solid transparent',
                  background: 'transparent',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Sliders size={14} />
                <span>Stok &amp; Parameter</span>
              </button>

              {formData.product_type === 'variable' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('variations')}
                  style={{
                    padding: '10px 14px',
                    fontSize: 12,
                    fontWeight: activeTab === 'variations' ? 700 : 500,
                    color: activeTab === 'variations' ? 'var(--brand)' : 'var(--text-sub)',
                    borderBottom: activeTab === 'variations' ? '2px solid var(--brand)' : '2px solid transparent',
                    background: 'transparent',
                    borderTop: 'none',
                    borderLeft: 'none',
                    borderRight: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Layers size={14} />
                  <span>Matriks Variasi ({formData.variations.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('media')}
                style={{
                  padding: '10px 14px',
                  fontSize: 12,
                  fontWeight: activeTab === 'media' ? 700 : 500,
                  color: activeTab === 'media' ? 'var(--brand)' : 'var(--text-sub)',
                  borderBottom: activeTab === 'media' ? '2px solid var(--brand)' : '2px solid transparent',
                  background: 'transparent',
                  borderTop: 'none',
                  borderLeft: 'none',
                  borderRight: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <ImageIcon size={14} />
                <span>Media &amp; Deskripsi</span>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="erp-modal-body" style={{ maxHeight: 'calc(92vh - 180px)', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* ── TAB 1: INFORMASI UMUM ── */}
                {activeTab === 'general' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="erp-form-row">
                      <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                        <label className="erp-label">Nama Lengkap Produk *</label>
                        <input
                          type="text"
                          required
                          placeholder="Contoh: Aqua Air Mineral 600ml"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="erp-input"
                          style={{ fontSize: 13 }}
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
                          className="erp-input font-mono"
                          style={{ fontSize: 12 }}
                        />
                      </div>
                    </div>

                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Simbologi Barcode</label>
                        <select
                          value={formData.barcode_type}
                          onChange={(e) => setFormData({ ...formData, barcode_type: e.target.value })}
                          className="erp-select font-mono"
                          style={{ fontSize: 12 }}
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
                        <label className="erp-label">Nomor Barcode / EAN Fisik</label>
                        <input
                          type="text"
                          placeholder="Scan atau ketik barcode..."
                          value={formData.barcode}
                          onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                          className="erp-input font-mono"
                          style={{ fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Satuan Unit (UoM) *</label>
                        <select
                          required
                          value={formData.uom_id}
                          onChange={(e) => setFormData({ ...formData, uom_id: e.target.value })}
                          className="erp-select"
                          style={{ fontSize: 12 }}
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
                          className="erp-select"
                          style={{ fontSize: 12 }}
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
                          className="erp-select"
                          style={{ fontSize: 12 }}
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
                          className="erp-select"
                          style={{ fontSize: 12, opacity: !formData.category_id ? 0.6 : 1 }}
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
                          className="erp-select"
                          style={{ fontSize: 12 }}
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
                    <div className="erp-field" style={{ paddingTop: 4 }}>
                      <label className="erp-label">Lokasi Gudang Penyimpanan:</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
                        {warehouses.map((wh) => {
                          const isSelected = formData.business_locations.includes(wh.id);
                          return (
                            <button
                              key={wh.id}
                              type="button"
                              onClick={() => handleToggleLocation(wh.id)}
                              className="erp-btn erp-btn-sm"
                              style={{
                                background: isSelected ? 'var(--brand)' : 'var(--surface)',
                                color: isSelected ? '#ffffff' : 'var(--text-sub)',
                                borderColor: isSelected ? 'var(--brand)' : 'var(--border)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                              }}
                            >
                              {isSelected ? <Check size={12} /> : <Building2 size={12} />}
                              <span>{wh.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 6 }}>
                      <input
                        type="checkbox"
                        id="prod_is_active_check"
                        checked={formData.is_active}
                        onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                        style={{ width: 16, height: 16, cursor: 'pointer' }}
                      />
                      <label
                        htmlFor="prod_is_active_check"
                        style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer' }}
                      >
                        Status Produk Aktif (Dapat Ditransaksikan di POS, Purchasing, &amp; Inventory)
                      </label>
                    </div>
                  </div>
                )}

                {/* ── TAB 2: HARGA & PAJAK ── */}
                {activeTab === 'pricing' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Tipe Produk *</label>
                        <select
                          value={formData.product_type}
                          onChange={(e) => {
                            const pType = e.target.value;
                            setFormData({ ...formData, product_type: pType });
                            if (pType === 'variable') {
                              notify('Tipe variable diaktifkan. Silakan isi matriks di tab "Matriks Variasi"');
                            }
                          }}
                          className="erp-select"
                          style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)' }}
                        >
                          <option value="single">Single (Produk Standar Tunggal)</option>
                          <option value="variable">Variable (Varian Rasa, Ukuran, Warna)</option>
                          <option value="combo">Combo Paket Bundling</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Pajak Pertambahan Nilai</label>
                        <select
                          value={formData.tax_id}
                          onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                          className="erp-select"
                          style={{ fontSize: 12 }}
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
                          className="erp-select"
                          style={{ fontSize: 12 }}
                        >
                          <option value="exclusive">Exclusive (Harga Belum Termasuk PPN)</option>
                          <option value="inclusive">Inclusive (Harga Sudah Termasuk PPN)</option>
                        </select>
                      </div>
                    </div>

                    {/* Pricing Calculation Card */}
                    <div className="erp-card" style={{ padding: 16 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>
                        Kalkulasi Harga Beli, Margin &amp; Harga Jual Standar
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                        <div className="erp-field">
                          <label className="erp-label">Harga Beli Standar (HPP Exc. Tax) *</label>
                          <div style={{ position: 'relative' }}>
                            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 12, fontWeight: 700, color: 'var(--text-faint)' }}>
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
                              className="erp-input font-mono"
                              style={{ paddingLeft: 34, fontSize: 13, fontWeight: 700 }}
                            />
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>
                            Inc. Tax: {fmtRp(formData.purchase_price_inc_tax)}
                          </div>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Margin Keuntungan (%)</label>
                          <div style={{ position: 'relative' }}>
                            <input
                              type="number"
                              step="0.5"
                              value={formData.margin_percent}
                              onChange={(e) =>
                                handleMarginChange(parseFloat(e.target.value) || 0)
                              }
                              className="erp-input font-mono"
                              style={{ fontSize: 13, fontWeight: 700, color: 'var(--success)', textAlign: 'center', paddingRight: 28 }}
                            />
                            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 12, fontWeight: 700, color: 'var(--text-faint)' }}>
                              %
                            </span>
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>
                            Persentase laba kotor terhadap modal HPP
                          </div>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Harga Jual Pokok (Exc. Tax) *</label>
                          <div style={{ position: 'relative' }}>
                            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 12, fontWeight: 700, color: 'var(--text-faint)' }}>
                              Rp
                            </span>
                            <input
                              type="number"
                              min="0"
                              value={formData.selling_price_exc_tax}
                              onChange={(e) =>
                                handleSellingPriceExcChange(parseFloat(e.target.value) || 0)
                              }
                              className="erp-input font-mono"
                              style={{ paddingLeft: 34, fontSize: 13, fontWeight: 800, color: 'var(--brand)' }}
                            />
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>
                            Inc. Tax: {fmtRp(formData.selling_price_inc_tax)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Selling Price Groups */}
                    {priceGroups.length > 0 && (
                      <div className="erp-card" style={{ padding: 16 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                          <Tag size={14} style={{ color: '#7c3aed' }} />
                          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            Harga Khusus Kelompok Pelanggan (Selling Price Groups)
                          </div>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 12 }}>
                          Atur harga jual khusus untuk kategori member, grosir/agen, atau korporasi
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                          {priceGroups.map((pg) => {
                            const currentVal = formData.group_prices[pg.id]?.price_exc_tax || 0;
                            return (
                              <div
                                key={pg.id}
                                style={{
                                  padding: 10,
                                  borderRadius: 6,
                                  border: '1px solid var(--border)',
                                  background: 'var(--surface-hover)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 6,
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>{pg.name}</span>
                                  <span className="chip chip-purple" style={{ fontSize: 9 }}>Group</span>
                                </div>
                                <div style={{ position: 'relative' }}>
                                  <span style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: 'var(--text-faint)' }}>
                                    Rp
                                  </span>
                                  <input
                                    type="number"
                                    placeholder={formData.selling_price_exc_tax ? `${formData.selling_price_exc_tax}` : '0'}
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
                                    className="erp-input font-mono"
                                    style={{ paddingLeft: 28, fontSize: 12, height: 32 }}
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
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="erp-card" style={{ padding: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase' }}>
                            Manajemen Kontrol Stok Persediaan
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                            Aktifkan pelacakan kuantitas stok otomatis saat terjadi transaksi pembelian &amp; penjualan
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={formData.manage_stock}
                          onChange={(e) =>
                            setFormData({ ...formData, manage_stock: e.target.checked })
                          }
                          style={{ width: 18, height: 18, cursor: 'pointer' }}
                        />
                      </div>

                      {formData.manage_stock && (
                        <div style={{ maxWidth: 280, marginTop: 14 }}>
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
                            className="erp-input font-mono"
                            style={{ fontSize: 13, fontWeight: 700 }}
                          />
                          <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 3 }}>
                            Sistem akan menandai indikator stok menipis jika stok &le; angka ini
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="erp-card" style={{ padding: 16 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', marginBottom: 12 }}>
                        Atribut Khusus &amp; Parameter Integrasi
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: 12,
                            borderRadius: 6,
                            border: '1px solid var(--border)',
                            background: 'var(--surface-hover)',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={formData.enable_sr_no}
                            onChange={(e) =>
                              setFormData({ ...formData, enable_sr_no: e.target.checked })
                            }
                            style={{ width: 16, height: 16 }}
                          />
                          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                            Lacak Serial Number / IMEI
                          </span>
                        </label>

                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: 12,
                            borderRadius: 6,
                            border: '1px solid var(--border)',
                            background: 'var(--surface-hover)',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={formData.not_for_selling}
                            onChange={(e) =>
                              setFormData({ ...formData, not_for_selling: e.target.checked })
                            }
                            style={{ width: 16, height: 16 }}
                          />
                          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                            Barang Non-Jual (Bahan Baku / Aset)
                          </span>
                        </label>

                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: 12,
                            borderRadius: 6,
                            border: '1px solid var(--border)',
                            background: 'var(--surface-hover)',
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={formData.disable_woocommerce_sync}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                disable_woocommerce_sync: e.target.checked,
                              })
                            }
                            style={{ width: 16, height: 16 }}
                          />
                          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                            Nonaktifkan Sinkronisasi Online
                          </span>
                        </label>
                      </div>

                      <div className="erp-form-row" style={{ marginTop: 14 }}>
                        <div className="erp-field">
                          <label className="erp-label">Berat Satuan (kg):</label>
                          <input
                            type="number"
                            step="0.01"
                            placeholder="0.00 kg"
                            value={formData.weight}
                            onChange={(e) =>
                              setFormData({ ...formData, weight: parseFloat(e.target.value) || 0 })
                            }
                            className="erp-input font-mono"
                            style={{ fontSize: 12 }}
                          />
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Waktu Layanan / Persiapan (Menit):</label>
                          <input
                            type="number"
                            min="0"
                            placeholder="Contoh: 15 menit"
                            value={formData.preparation_time}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                preparation_time: parseInt(e.target.value) || 0,
                              })
                            }
                            className="erp-input font-mono"
                            style={{ fontSize: 12 }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TAB 4: MATRIKS VARIASI ── */}
                {activeTab === 'variations' && formData.product_type === 'variable' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div className="erp-card" style={{ padding: 16 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase' }}>
                            Pilih Template Variasi Produk
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                            Pilih template atribut varian (Warna, Ukuran, Kapasitas) untuk otomatis menghasilkan sub-SKU
                          </div>
                        </div>

                        <select
                          value={formData.selected_variation_template_id}
                          onChange={(e) => handleSelectVariationTemplate(e.target.value)}
                          className="erp-select"
                          style={{ fontSize: 12, fontWeight: 700, color: '#7c3aed', maxWidth: 280 }}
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
                        <div
                          style={{
                            padding: '32px 16px',
                            textAlign: 'center',
                            fontSize: 12,
                            color: 'var(--text-faint)',
                            border: '1px dashed var(--border)',
                            borderRadius: 6,
                          }}
                        >
                          Pilih salah satu template variasi di atas untuk menyusun matriks harga dan sub-SKU produk.
                        </div>
                      ) : (
                        <div style={{ overflowX: 'auto', paddingTop: 8 }}>
                          <table className="erp-table text-xs">
                            <thead>
                              <tr>
                                <th>Varian</th>
                                <th>Sub-SKU</th>
                                <th>HPP (Exc)</th>
                                <th>Margin (%)</th>
                                <th>Harga Jual (Exc)</th>
                                <th>Barcode</th>
                              </tr>
                            </thead>
                            <tbody>
                              {formData.variations.map((row, idx) => (
                                <tr key={idx}>
                                  <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>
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
                                      className="erp-input font-mono"
                                      style={{ width: 130, height: 30, fontSize: 11 }}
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
                                      className="erp-input font-mono"
                                      style={{ width: 110, height: 30, fontSize: 11 }}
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
                                      className="erp-input font-mono"
                                      style={{ width: 70, height: 30, fontSize: 11, textAlign: 'center', color: 'var(--success)', fontWeight: 700 }}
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
                                      className="erp-input font-mono"
                                      style={{ width: 110, height: 30, fontSize: 11, fontWeight: 700, color: 'var(--brand)' }}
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
                                      className="erp-input font-mono"
                                      style={{ width: 120, height: 30, fontSize: 11 }}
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
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                      {/* Product Image */}
                      <div className="erp-card" style={{ padding: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <label className="erp-label">Foto Produk Utama</label>
                          <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Maks. 5MB (1:1)</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 4 }}>
                          {formData.image_url ? (
                            <div style={{ position: 'relative', width: 72, height: 72, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', flexShrink: 0 }}>
                              <img
                                src={formData.image_url}
                                alt="Preview"
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                              <button
                                type="button"
                                onClick={() => setFormData({ ...formData, image_url: '' })}
                                style={{
                                  position: 'absolute',
                                  top: 4,
                                  right: 4,
                                  width: 22,
                                  height: 22,
                                  borderRadius: 11,
                                  background: 'rgba(239, 68, 68, 0.9)',
                                  color: '#ffffff',
                                  border: 'none',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                }}
                                title="Hapus foto"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          ) : (
                            <label
                              style={{
                                width: 72,
                                height: 72,
                                borderRadius: 8,
                                border: '2px dashed var(--border)',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--text-faint)',
                                cursor: 'pointer',
                                flexShrink: 0,
                              }}
                            >
                              <ImageIcon size={20} />
                              <span style={{ fontSize: 9, marginTop: 4, fontWeight: 600 }}>Upload</span>
                              <input
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={handleImageUpload}
                                disabled={uploadingImage}
                              />
                            </label>
                          )}

                          <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                            {uploadingImage ? (
                              <span style={{ color: 'var(--brand)', fontWeight: 600 }}>
                                Mengunggah gambar produk...
                              </span>
                            ) : formData.image_url ? (
                              <div>
                                <span style={{ color: 'var(--success)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <CheckCircle2 size={13} /> Foto terunggah
                                </span>
                                <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2, wordBreak: 'break-all' }}>
                                  {formData.image_url.split('/').pop()}
                                </div>
                              </div>
                            ) : (
                              <span>Pilih gambar persegi berformat JPG, PNG, atau WEBP.</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Product Brochure */}
                      <div className="erp-card" style={{ padding: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <label className="erp-label">Dokumen &amp; Brosur Teknis</label>
                          <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>PDF/DOC (Maks. 5MB)</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingTop: 4 }}>
                          <label
                            className="erp-btn erp-btn-secondary erp-btn-sm"
                            style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                          >
                            <UploadCloud size={14} />
                            <span>{uploadingBrochure ? 'Mengunggah...' : 'Pilih File Dokumen'}</span>
                            <input
                              type="file"
                              accept=".pdf,.csv,.zip,.doc,.docx,.jpeg,.jpg,.png"
                              style={{ display: 'none' }}
                              onChange={handleBrochureUpload}
                              disabled={uploadingBrochure}
                            />
                          </label>

                          <div style={{ fontSize: 11, color: 'var(--text-sub)', flex: 1, overflow: 'hidden' }}>
                            {formData.brochure_url ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--success)' }}>
                                <FileText size={14} />
                                <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                  {formData.brochure_url.split('/').pop()}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setFormData({ ...formData, brochure_url: '' })}
                                  style={{ color: 'var(--danger)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-faint)' }}>Belum ada brosur terlampir</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Description Textarea */}
                    <div className="erp-card" style={{ padding: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <label className="erp-label">Deskripsi Lengkap Produk &amp; Catatan Teknis</label>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            onClick={() => handleInsertTag('**Teks Tebal**')}
                            className="erp-btn-icon"
                            style={{ width: 26, height: 26 }}
                            title="Tebal"
                          >
                            <Bold size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertTag('*Teks Miring*')}
                            className="erp-btn-icon"
                            style={{ width: 26, height: 26 }}
                            title="Miring"
                          >
                            <Italic size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertTag('\n- Poin spesifikasi')}
                            className="erp-btn-icon"
                            style={{ width: 26, height: 26 }}
                            title="Daftar Poin"
                          >
                            <List size={12} />
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={4}
                        placeholder="Tuliskan spesifikasi teknis, komposisi, atau panduan penanganan produk..."
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="erp-textarea"
                        style={{ fontSize: 12, lineHeight: 1.5 }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="erp-modal-footer">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="erp-btn erp-btn-secondary"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="erp-btn erp-btn-primary"
                >
                  {submitting ? 'Menyimpan...' : editingProduct ? 'Simpan Perubahan' : 'Tambah Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          MODAL: VIEW DETAIL PRODUK
      ══════════════════════════════════════════════════════════════ */}
      {isDetailOpen && viewProduct && (
        <div className="erp-modal-overlay" onClick={() => setIsDetailOpen(false)}>
          <div
            className="erp-modal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 700, width: 'min(700px, 95vw)', maxHeight: '90vh' }}
          >
            {/* Detail Header */}
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 6,
                    background: 'var(--brand-light)',
                    color: 'var(--brand)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Eye size={18} />
                </div>
                <div>
                  <div className="erp-modal-title">Rincian Master Produk</div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                    Spesifikasi katalog, posisi stok per gudang, dan struktur harga
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setIsDetailOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {/* Detail Body */}
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                {viewProduct.image_url ? (
                  <img
                    src={viewProduct.image_url}
                    alt={viewProduct.name}
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 8,
                      objectFit: 'cover',
                      border: '1px solid var(--border)',
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: 'var(--surface-hover)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-faint)',
                      flexShrink: 0,
                    }}
                  >
                    <Box size={32} />
                  </div>
                )}

                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)' }}>
                    {viewProduct.name}
                  </div>
                  <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-sub)', marginTop: 2 }}>
                    SKU: <strong>{viewProduct.sku || '-'}</strong>
                    {viewProduct.barcode && ` • Barcode: ${viewProduct.barcode} (${viewProduct.barcode_type || 'C128'})`}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 4 }}>
                    Kategori: <strong>{viewProduct.category_name || '-'}</strong> • Brand: <strong>{viewProduct.brand_name || '-'}</strong> • Satuan: <strong>{viewProduct.uom_code || '-'}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                    <span className="chip chip-info" style={{ textTransform: 'uppercase' }}>
                      {viewProduct.product_type || 'single'}
                    </span>
                    {viewProduct.warranty_name && (
                      <span className="chip chip-purple" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <ShieldCheck size={11} />
                        Garansi: {viewProduct.warranty_name}
                      </span>
                    )}
                    <span className={`chip ${viewProduct.is_active ? 'chip-success' : 'chip-danger'}`}>
                      {viewProduct.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Price Details */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 14,
                  padding: 14,
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-hover)',
                }}
              >
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)' }}>Harga Beli Standar (HPP)</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                    {fmtRp(viewProduct.purchase_price_exc_tax || viewProduct.cost_price || 0)}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>
                    Inc. Tax: {fmtRp(viewProduct.purchase_price_inc_tax || 0)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)' }}>Harga Jual Pokok</div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--brand)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                    {fmtRp(viewProduct.selling_price_exc_tax || viewProduct.selling_price || 0)}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--success)', fontWeight: 700, marginTop: 2 }}>
                    Margin Laba: +{viewProduct.margin_percent || 0}%
                  </div>
                </div>
              </div>

              {/* Stock by Warehouse */}
              {viewProduct.stock_breakdown && viewProduct.stock_breakdown.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Posisi Stok Fisik per Gudang
                  </div>
                  <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
                    <table className="erp-table" style={{ fontSize: 12 }}>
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
                            <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>{wh.warehouse_name}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700 }}>{fmt(wh.qty_on_hand)} Unit</td>
                            <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>{fmt(wh.qty_available)} Unit</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Description */}
              {viewProduct.description && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Deskripsi &amp; Spesifikasi Produk
                  </div>
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 6,
                      border: '1px solid var(--border)',
                      background: 'var(--surface-hover)',
                      fontSize: 12,
                      lineHeight: 1.6,
                      color: 'var(--text-main)',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {viewProduct.description}
                  </div>
                </div>
              )}

              {/* Brochure Link if available */}
              {viewProduct.brochure_url && (
                <div style={{ paddingTop: 4 }}>
                  <a
                    href={viewProduct.brochure_url}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--brand)',
                      textDecoration: 'none',
                    }}
                    className="hover:underline"
                  >
                    <FileText size={14} />
                    <span>Unduh Brosur &amp; Dokumen Lampiran</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </div>

            {/* Detail Footer */}
            <div className="erp-modal-footer">
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setIsDetailOpen(false)}
              >
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  const p = viewProduct;
                  setIsDetailOpen(false);
                  handleOpenEdit(p);
                }}
              >
                <Edit2 size={13} />
                <span>Edit Data Produk</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
