'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Package, Plus, Edit2, Trash2, RefreshCw, Search,
  CheckCircle, AlertCircle, X, Check, Layers, Save,
  Eye, Send, ArrowUpRight, DollarSign, Sparkles, Tag,
  FileText, ShieldCheck, CheckSquare, Square, Info
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Interfaces ───────────────────────────────────────────────
export interface ExtraChargeCatalogItem {
  id: string;
  code: string;
  alias: string;
  name: string;
  category: string;
  price: number;
  taxable: boolean;
  charge_type: string;
  is_active: boolean;
}

export interface BundledItemSnapshot {
  extra_charge_id: string;
  alias: string;
  code: string;
  name: string;
  category: string;
  price: number;
  taxable: boolean;
  charge_type: string;
  qty: number;
}

export interface PackageItem {
  id: string;
  tenant_id: string;
  alias: string;
  code: string;
  name: string;
  description: string;
  total_package_price: number;
  estimated_subtotal: number;
  estimated_tax: number;
  estimated_grand_total: number;
  items_count: number;
  items: BundledItemSnapshot[];
  inclusions: string[];
  valid_from?: string | null;
  valid_until?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PackagePreviewData {
  package_alias: string;
  package_name: string;
  description: string;
  items: Array<{
    alias: string;
    name: string;
    category: string;
    taxable: boolean;
    base_rate: number;
    total_tax: number;
    item_total: number;
  }>;
  items_count: number;
  subtotal: number;
  total_tax: number;
  grand_total: number;
}

export interface FolioPostReport {
  folio_id: string;
  package_alias: string;
  package_name: string;
  posting_date: string;
  items_posted_count: number;
  total_posted_amount: number;
  posted_by?: string;
  notes?: string;
  details: Array<{
    voucher_no: string;
    alias: string;
    name: string;
    category: string;
    qty: number;
    base_rate: number;
    tax_amount: number;
    grand_total: number;
    status: string;
  }>;
}

export default function PackagesPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/configuration/packages');

  // ── State ──────────────────────────────────────────────────
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [catalogCharges, setCatalogCharges] = useState<ExtraChargeCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Modal: Create / Edit Package
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    alias: '',
    name: '',
    description: '',
    selected_ec_ids: [] as string[],
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  // Filter for bundled extra charges inside slider
  const [bundledSearch, setBundledSearch] = useState('');
  const [bundledCategoryFilter, setBundledCategoryFilter] = useState('all');

  // Modal: Preview Breakdown
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewData, setPreviewData] = useState<PackagePreviewData | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Drawer: Folio Posting Simulator
  const [isPostingDrawerOpen, setIsPostingDrawerOpen] = useState(false);
  const [postingPackage, setPostingPackage] = useState<PackageItem | null>(null);
  const [folioIdInput, setFolioIdInput] = useState('FOLIO-2026-0089');
  const [postingDateInput, setPostingDateInput] = useState(new Date().toISOString().split('T')[0]);
  const [postingNotesInput, setPostingNotesInput] = useState('Posting paket bundling layanan tamu');
  const [postingExecuting, setPostingExecuting] = useState(false);
  const [postingReport, setPostingReport] = useState<FolioPostReport | null>(null);

  // Toast
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch Master Data ───────────────────────────────────────
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [pkgsData, catalogData] = await Promise.all([
        api.get<PackageItem[]>('/hotel-config/packages'),
        api.get<ExtraChargeCatalogItem[]>('/hotel-config/packages/catalog/extra-charges'),
      ]);
      setPackages(Array.isArray(pkgsData) ? pkgsData : []);
      setCatalogCharges(Array.isArray(catalogData) ? catalogData : []);
    } catch (err: any) {
      console.error('Failed to load packages:', err);
      notify('Gagal memuat paket layanan: ' + (err.message || 'Error'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // ── Filter Data Table ───────────────────────────────────────
  const filteredPackages = useMemo(() => {
    return packages.filter((p) => {
      if (statusFilter === 'active' && !p.is_active) return false;
      if (statusFilter === 'inactive' && p.is_active) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        p.code.toLowerCase().includes(q) ||
        p.alias.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.items && p.items.some(it => it.name.toLowerCase().includes(q) || it.alias.toLowerCase().includes(q)))
      );
    });
  }, [packages, search, statusFilter]);

  // ── Form Calculation Helpers ───────────────────────────────
  const selectedChargesDetails = useMemo(() => {
    return catalogCharges.filter(c => form.selected_ec_ids.includes(c.id));
  }, [catalogCharges, form.selected_ec_ids]);

  const bundledCategories = useMemo(() => {
    const cats = new Set<string>();
    catalogCharges.forEach((c) => {
      if (c.category) cats.add(c.category);
    });
    return Array.from(cats).sort();
  }, [catalogCharges]);

  const filteredCatalogCharges = useMemo(() => {
    return catalogCharges.filter((charge) => {
      const matchCat =
        bundledCategoryFilter === 'all' ||
        charge.category?.toLowerCase() === bundledCategoryFilter.toLowerCase();
      if (!matchCat) return false;
      if (!bundledSearch.trim()) return true;
      const q = bundledSearch.toLowerCase();
      return (
        charge.name?.toLowerCase().includes(q) ||
        charge.code?.toLowerCase().includes(q) ||
        charge.alias?.toLowerCase().includes(q) ||
        charge.category?.toLowerCase().includes(q)
      );
    });
  }, [catalogCharges, bundledSearch, bundledCategoryFilter]);

  const formEstimatedTotals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    selectedChargesDetails.forEach((c) => {
      subtotal += c.price;
      if (c.taxable) {
        tax += c.price * 0.10;
      }
    });
    return {
      subtotal,
      tax,
      grandTotal: subtotal + tax,
    };
  }, [selectedChargesDetails]);

  // ── Modal Handlers ─────────────────────────────────────────
  const handleOpenCreate = () => {
    setEditingId(null);
    setForm({
      alias: '',
      name: '',
      description: '',
      selected_ec_ids: [],
      is_active: true,
    });
    setBundledSearch('');
    setBundledCategoryFilter('all');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (pkg: PackageItem) => {
    setEditingId(pkg.id);
    const linkedIds = pkg.items ? pkg.items.map(it => it.extra_charge_id) : [];
    setForm({
      alias: pkg.alias || pkg.code,
      name: pkg.name,
      description: pkg.description || '',
      selected_ec_ids: linkedIds,
      is_active: pkg.is_active,
    });
    setBundledSearch('');
    setBundledCategoryFilter('all');
    setIsModalOpen(true);
  };

  const handleToggleExtraCharge = (chargeId: string) => {
    setForm(prev => {
      const exists = prev.selected_ec_ids.includes(chargeId);
      if (exists) {
        return {
          ...prev,
          selected_ec_ids: prev.selected_ec_ids.filter(id => id !== chargeId)
        };
      } else {
        return {
          ...prev,
          selected_ec_ids: [...prev.selected_ec_ids, chargeId]
        };
      }
    });
  };

  const handleSelectAllCharges = () => {
    const targetCharges = filteredCatalogCharges;
    if (targetCharges.length === 0) return;
    const allFilteredSelected = targetCharges.every(c => form.selected_ec_ids.includes(c.id));
    if (allFilteredSelected) {
      const targetIds = new Set(targetCharges.map(c => c.id));
      setForm(prev => ({
        ...prev,
        selected_ec_ids: prev.selected_ec_ids.filter(id => !targetIds.has(id))
      }));
    } else {
      const newIds = new Set([...form.selected_ec_ids, ...targetCharges.map(c => c.id)]);
      setForm(prev => ({
        ...prev,
        selected_ec_ids: Array.from(newIds)
      }));
    }
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.alias.trim()) {
      notify('Alias / Kode singkatan paket wajib diisi.', false);
      return;
    }
    if (!form.name.trim()) {
      notify('Nama paket layanan wajib diisi.', false);
      return;
    }
    if (form.selected_ec_ids.length === 0) {
      notify('Pilih minimal 1 item extra charge untuk dibundel ke dalam paket.', false);
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await api.put(`/hotel-config/packages/${editingId}`, {
          alias: form.alias.trim(),
          name: form.name.trim(),
          description: form.description.trim(),
          extra_charge_ids: form.selected_ec_ids,
          is_active: form.is_active,
        });
        notify(`Paket '${form.name}' berhasil diperbarui.`);
      } else {
        await api.post('/hotel-config/packages', {
          alias: form.alias.trim(),
          name: form.name.trim(),
          description: form.description.trim(),
          extra_charge_ids: form.selected_ec_ids,
          is_active: form.is_active,
        });
        notify(`Paket baru '${form.name}' (${form.alias.trim()}) berhasil dibuat.`);
      }
      setIsModalOpen(false);
      fetchAllData();
    } catch (err: any) {
      notify('Gagal menyimpan paket: ' + (err.message || 'Error'), false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePackage = async (pkg: PackageItem) => {
    if (!confirm(`Hapus paket '${pkg.name}' (${pkg.alias})?`)) return;
    try {
      await api.delete(`/hotel-config/packages/${pkg.id}`);
      notify(`Paket '${pkg.name}' berhasil dihapus.`);
      fetchAllData();
    } catch (err: any) {
      notify('Gagal menghapus paket: ' + (err.message || 'Error'), false);
    }
  };

  // ── Preview Modal Handler ──────────────────────────────────
  const handleOpenPreview = async (pkg: PackageItem) => {
    setPreviewLoading(true);
    setPreviewModalOpen(true);
    try {
      const data = await api.post<PackagePreviewData>(`/hotel-config/packages/${pkg.id}/preview`, {});
      setPreviewData(data);
    } catch (err: any) {
      console.error('Failed to preview package:', err);
      notify('Gagal kalkulasi rincian paket: ' + (err.message || 'Error'), false);
      setPreviewModalOpen(false);
    } finally {
      setPreviewLoading(false);
    }
  };

  // ── Folio Posting Simulator Handler ────────────────────────
  const handleOpenPostingDrawer = (pkg: PackageItem) => {
    setPostingPackage(pkg);
    setPostingReport(null);
    setFolioIdInput('FOLIO-2026-0089');
    setPostingDateInput(new Date().toISOString().split('T')[0]);
    setPostingNotesInput(`Posting paket ${pkg.name} (${pkg.alias})`);
    setIsPostingDrawerOpen(true);
  };

  const handleExecuteFolioPosting = async () => {
    if (!postingPackage) return;
    if (!folioIdInput.trim()) {
      notify('Masukkan ID / Nomor Folio Tamu.', false);
      return;
    }

    setPostingExecuting(true);
    try {
      const res = await api.post<FolioPostReport>(`/hotel-config/packages/${postingPackage.id}/post-folio`, {
        folio_id: folioIdInput.trim(),
        posting_date: postingDateInput,
        notes: postingNotesInput,
      });
      setPostingReport(res);
      notify(`Berhasil memposting ${res.items_posted_count} layanan secara atomik ke ${res.folio_id}!`);
    } catch (err: any) {
      notify('Gagal posting ke folio: ' + (err.message || 'Error'), false);
    } finally {
      setPostingExecuting(false);
    }
  };

  return (
    <div className="erp-page">
      {/* 1. Loading & Toast Overlays */}
      <LoadingOverlay loading={loading} text="Memuat modul Paket Extra Charges..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 99999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 2. Pinned Top Bar (Sticky Zero Gap Header) */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Package size={18} color="var(--brand)" />
            <span>Packages &amp; Extra Charges Bundling Engine</span>
          </div>
          <div className="erp-topbar-sub">
            Paket layanan bundling, multi-item selection &amp; atomic folio posting
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchAllData}
            title="Muat Ulang Data (Refresh)"
            aria-label="Muat Ulang Data"
          >
            <RefreshCw size={15} />
          </button>
          {packages.length > 0 && (
            <button
              type="button"
              className="erp-btn-icon"
              onClick={() => handleOpenPostingDrawer(packages[0])}
              style={{ color: 'var(--brand)' }}
              title="Simulator Posting Folio"
              aria-label="Simulator Posting Folio"
            >
              <Send size={15} />
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={handleOpenCreate}
              title="Tambah Paket Baru"
            >
              <Plus size={14} /> Tambah Paket Baru
            </button>
          )}
        </div>
      </div>

      {/* 3. KPI Stat Cards (Persimpel & Rapi) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 12,
          padding: '10px 16px',
          background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0
        }}
      >
        {/* Card 1: Total Paket */}
        <div
          className="erp-card"
          style={{
            padding: '10px 14px',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Paket Bundling
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)', marginTop: 2 }}>
              {packages.length} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>Paket</span>
            </div>
          </div>
          <span
            className="chip chip-success"
            style={{ fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <CheckCircle size={11} /> {packages.filter(p => p.is_active).length} Aktif
          </span>
        </div>

        {/* Card 2: Extra Charges Tersedia */}
        <div
          className="erp-card"
          style={{
            padding: '10px 14px',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Katalog Extra Charges
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#6366F1', marginTop: 2 }}>
              {catalogCharges.length} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-sub)' }}>Layanan</span>
            </div>
          </div>
          <span className="chip" style={{ fontSize: 10, fontWeight: 600, background: 'rgba(99, 102, 241, 0.1)', color: '#6366F1' }}>
            Siap Dibundel
          </span>
        </div>

        {/* Card 3: Integrasi Posting Folio */}
        <div
          className="erp-card"
          style={{
            padding: '10px 14px',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Mekanisme Posting
            </div>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>
              Atomic Multi-Item
            </div>
          </div>
          <span className="chip chip-info" style={{ fontSize: 10, fontWeight: 600 }}>
            Voucher Individual
          </span>
        </div>
      </div>

      {/* 4. Filter & Search Bar (Flush Zero Gap) */}
      <div
        style={{
          padding: '8px 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          flexShrink: 0
        }}
      >
        <div style={{ flex: 1, position: 'relative', minWidth: 260, maxWidth: 420 }}>
          <Search
            size={14}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-faint)'
            }}
          />
          <input
            className="erp-input"
            style={{ paddingLeft: 34, fontSize: 12, height: 32 }}
            placeholder="Cari alias (CP, HM), nama paket, atau layanan ekstra..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <select
            className="erp-select"
            style={{ width: 180, fontSize: 12, height: 32 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
          >
            <option value="all">Semua Status ({packages.length})</option>
            <option value="active">Hanya Aktif ({packages.filter(p => p.is_active).length})</option>
            <option value="inactive">Hanya Non-Aktif ({packages.filter(p => !p.is_active).length})</option>
          </select>
        </div>
      </div>

      {/* 5. Primary Table (Zero Gap Card with Sticky Header & Anti-Gepeng) */}
      <div
        className="erp-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          margin: 0,
          borderRadius: 0,
          borderLeft: 'none',
          borderRight: 'none',
          borderTop: 'none',
          borderBottom: 'none',
          flex: 1,
          minHeight: 0
        }}
      >
        <div style={{ overflowX: 'auto', overflowY: 'auto', flex: 1, margin: 0, padding: 0 }}>
          <table className="erp-table" style={{ width: '100%', margin: 0, borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)' }}>
              <tr>
                <th style={{ minWidth: 260, position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)', marginTop: 0 }}>
                  Paket Layanan &amp; Keterangan
                </th>
                <th style={{ minWidth: 220, position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)', marginTop: 0 }}>
                  Layanan yang Dibundel (Extra Charges)
                </th>
                <th style={{ width: 110, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)', marginTop: 0 }}>
                  Jumlah Item
                </th>
                <th style={{ width: 170, textAlign: 'right', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)', marginTop: 0 }}>
                  Estimasi Tarif
                </th>
                <th style={{ width: 100, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)', marginTop: 0 }}>
                  Status
                </th>
                <th style={{ width: 130, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)', borderBottom: '2px solid var(--border)', marginTop: 0 }}>
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredPackages.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                    Belum ada paket layanan terdaftar yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredPackages.map((pkg) => (
                  <tr key={pkg.id}>
                    {/* 1. Consolidated: Alias + Nama Paket + Keterangan / Deskripsi */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: pkg.description ? 4 : 0 }}>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontWeight: 800,
                            fontSize: 12,
                            color: 'var(--brand)',
                            background: 'var(--surface-hover)',
                            padding: '2px 7px',
                            borderRadius: 4,
                            border: '1px solid var(--border)',
                            flexShrink: 0
                          }}
                        >
                          {pkg.alias || pkg.code}
                        </span>
                        <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                          {pkg.name}
                        </span>
                      </div>
                      {pkg.description ? (
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                          {pkg.description}
                        </div>
                      ) : (
                        <div style={{ fontSize: 11, color: 'var(--text-faint)', fontStyle: 'italic' }}>
                          Tidak ada deskripsi tambahan
                        </div>
                      )}
                    </td>

                    {/* 2. Layanan Bundling */}
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {pkg.items && pkg.items.length > 0 ? (
                          pkg.items.map((it, idx) => (
                            <span
                              key={idx}
                              style={{
                                fontSize: 10,
                                fontWeight: 600,
                                padding: '2px 6px',
                                borderRadius: 4,
                                background: 'var(--surface-hover)',
                                border: '1px solid var(--border)',
                                color: 'var(--text-main)'
                              }}
                              title={`${it.name} - Rp ${it.price.toLocaleString('id-ID')}`}
                            >
                              {it.alias || it.code}
                            </span>
                          ))
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Tidak ada item</span>
                        )}
                      </div>
                    </td>

                    {/* 3. Jumlah Item */}
                    <td style={{ textAlign: 'center' }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 12,
                          background: 'rgba(59, 130, 246, 0.08)',
                          color: 'var(--brand)',
                          border: '1px solid rgba(59, 130, 246, 0.2)'
                        }}
                      >
                        {pkg.items_count} Item
                      </span>
                    </td>

                    {/* 4. Estimasi Tarif */}
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 800, color: 'var(--text-main)', fontSize: 13 }}>
                        Rp {pkg.estimated_grand_total.toLocaleString('id-ID')}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                        Dasar: Rp {pkg.estimated_subtotal.toLocaleString('id-ID')} + PB1
                      </div>
                    </td>

                    {/* 5. Status */}
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${pkg.is_active ? 'chip-success' : 'chip-warning'}`} style={{ fontSize: 11 }}>
                        {pkg.is_active ? 'Aktif' : 'Non-Aktif'}
                      </span>
                    </td>

                    {/* 6. Aksi */}
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        {/* Preview Breakdown */}
                        <button
                          type="button"
                          className="erp-btn-icon"
                          title="Rincian Tarif & Pajak"
                          onClick={() => handleOpenPreview(pkg)}
                        >
                          <Eye size={13} />
                        </button>

                        {/* Posting to Folio */}
                        <button
                          type="button"
                          className="erp-btn-icon"
                          title="Posting ke Folio Tamu"
                          onClick={() => handleOpenPostingDrawer(pkg)}
                          style={{ color: 'var(--brand)' }}
                        >
                          <Send size={13} />
                        </button>

                        {/* Edit */}
                        {canUpdate && (
                          <button
                            type="button"
                            className="erp-btn-icon"
                            title="Edit Paket"
                            onClick={() => handleOpenEdit(pkg)}
                          >
                            <Edit2 size={13} />
                          </button>
                        )}

                        {/* Delete */}
                        {canDelete && (
                          <button
                            type="button"
                            className="erp-btn-icon"
                            title="Hapus Paket"
                            onClick={() => handleDeletePackage(pkg)}
                            style={{ color: '#ef4444' }}
                          >
                            <Trash2 size={13} />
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

      {/* 6. Sticky Bottom Status Bar (Zero Bottom Margin Flush) */}
      <footer
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 10,
          margin: 0,
          marginBottom: 0,
          marginTop: 0,
          padding: '10px 16px',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
          color: 'var(--text-sub)',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
            Total: {filteredPackages.length} Paket Layanan
          </span>
          <span style={{ color: 'var(--border)' }}>&middot;</span>
          <span style={{ color: '#10B981', fontWeight: 600 }}>
            {packages.filter(p => p.is_active).length} Aktif
          </span>
          <span style={{ color: 'var(--border)' }}>&middot;</span>
          <span style={{ color: 'var(--text-faint)' }}>
            {catalogCharges.length} Extra Charges di Katalog
          </span>
        </div>
      </footer>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 4. DRAWER: Tambah / Edit Paket Bundling                   */}
      {/* ══════════════════════════════════════════════════════════ */}
      {mounted && isModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-drawer-overlay"
          onClick={() => setIsModalOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 99999
          }}
        >
          <div
            className="erp-drawer"
            style={{
              width: '100%',
              maxWidth: 840,
              minWidth: 360,
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              boxShadow: '-10px 0 30px -5px rgba(0, 0, 0, 0.3)',
              position: 'relative',
              zIndex: 100000,
              borderRadius: 0,
              overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header (Pinned Top) */}
            <div
              className="erp-drawer-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 24px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Package size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                  {editingId ? 'Edit Paket Layanan' : 'Tambah Paket Bundling'}
                </span>
              </div>
              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => setIsModalOpen(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={handleSavePackage}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                overflow: 'hidden',
                minHeight: 0
              }}
            >
              {/* Drawer Scrollable Body (2-Column Grid) */}
              <div
                className="erp-drawer-body"
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '18px 24px',
                  display: 'grid',
                  gridTemplateColumns: 'minmax(280px, 320px) 1fr',
                  gap: 20,
                  alignItems: 'start'
                }}
              >
                {/* ── KOLOM KIRI: Identitas, Metadata & Live Summary ── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Alias */}
                  <div className="erp-field">
                    <label className="erp-label">Alias / Kode Paket *</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: CP, HM, WG"
                      maxLength={20}
                      value={form.alias}
                      onChange={e => setForm({ ...form, alias: e.target.value })}
                      required
                    />
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                      Singkatan unik paket (misal: <strong>CP</strong>).
                    </span>
                  </div>

                  {/* Nama Paket */}
                  <div className="erp-field">
                    <label className="erp-label">Nama Paket *</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: Corporate Package"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>

                  {/* Deskripsi */}
                  <div className="erp-field">
                    <label className="erp-label">Keterangan / Deskripsi Peruntukan</label>
                    <textarea
                      className="erp-textarea"
                      rows={3}
                      placeholder="Misal: Paket fasilitas lengkap untuk tamu korporat (laundry, internet, allowance)..."
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                    />
                  </div>

                  {/* Status Aktif */}
                  <div>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={form.is_active}
                        onChange={e => setForm({ ...form, is_active: e.target.checked })}
                      />
                      <span style={{ fontWeight: 500 }}>Aktifkan untuk Front Desk & Reservasi</span>
                    </label>
                  </div>

                  {/* Running Live Total Preview Card */}
                  <div
                    style={{
                      marginTop: 4,
                      padding: '12px 14px',
                      background: 'var(--surface-hover)',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                        Ringkasan Kalkulasi
                      </span>
                      <span className="chip chip-info" style={{ fontSize: 10, fontWeight: 700 }}>
                        {form.selected_ec_ids.length} Layanan
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-sub)' }}>
                      <span>Tarif Dasar:</span>
                      <strong style={{ fontFamily: 'monospace', color: 'var(--text-main)' }}>
                        Rp {formEstimatedTotals.subtotal.toLocaleString('id-ID')}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-sub)' }}>
                      <span>Pajak PB1 (10%):</span>
                      <strong style={{ fontFamily: 'monospace', color: '#ef4444' }}>
                        Rp {formEstimatedTotals.tax.toLocaleString('id-ID')}
                      </strong>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: 8,
                        borderTop: '1px solid var(--border)',
                        fontWeight: 800
                      }}
                    >
                      <span style={{ fontSize: 12 }}>Total Paket:</span>
                      <span style={{ fontSize: 16, color: 'var(--brand)', fontFamily: 'monospace' }}>
                        Rp {formEstimatedTotals.grandTotal.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ── KOLOM KANAN: Pilih Item Layanan yang Dibundel * ── */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    height: '100%',
                    minHeight: 0
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--border)'
                    }}
                  >
                    <div>
                      <div className="erp-label" style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 12 }}>
                        Pilih Item Layanan yang Dibundel *
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                        Centang layanan ekstra yang diikutsertakan ke dalam paket.
                      </div>
                    </div>
                    <button
                      type="button"
                      className="erp-btn"
                      style={{ height: 26, padding: '0 10px', fontSize: 11 }}
                      onClick={handleSelectAllCharges}
                    >
                      {filteredCatalogCharges.length > 0 && filteredCatalogCharges.every(c => form.selected_ec_ids.includes(c.id))
                        ? 'Batal Semua'
                        : 'Pilih Semua'}
                    </button>
                  </div>

                  {/* Filter & Pencarian Layanan yang Dibundel */}
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                      <Search
                        size={13}
                        style={{
                          position: 'absolute',
                          left: 9,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--text-sub)',
                          pointerEvents: 'none',
                        }}
                      />
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Cari item (nama, kode, kategori)..."
                        value={bundledSearch}
                        onChange={(e) => setBundledSearch(e.target.value)}
                        style={{ paddingLeft: 28, paddingRight: bundledSearch ? 26 : 8, height: 30, fontSize: 12, width: '100%' }}
                      />
                      {bundledSearch && (
                        <button
                          type="button"
                          onClick={() => setBundledSearch('')}
                          style={{
                            position: 'absolute',
                            right: 6,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--text-sub)',
                            padding: 2,
                            display: 'flex',
                          }}
                          title="Hapus pencarian"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>

                    {bundledCategories.length > 1 && (
                      <select
                        className="erp-select"
                        value={bundledCategoryFilter}
                        onChange={(e) => setBundledCategoryFilter(e.target.value)}
                        style={{ width: 'auto', minWidth: 120, maxWidth: 150, height: 30, fontSize: 11 }}
                      >
                        <option value="all">Semua Kategori</option>
                        {bundledCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Filter summary info */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: 'var(--text-sub)', padding: '0 2px' }}>
                    <span>
                      Menampilkan <strong>{filteredCatalogCharges.length}</strong> dari <strong>{catalogCharges.length}</strong> layanan
                      {form.selected_ec_ids.length > 0 && (
                        <> &middot; <strong style={{ color: 'var(--brand)' }}>{form.selected_ec_ids.length}</strong> dipilih</>
                      )}
                    </span>
                    {(bundledSearch || bundledCategoryFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => { setBundledSearch(''); setBundledCategoryFilter('all'); }}
                        style={{ background: 'none', border: 'none', color: 'var(--brand)', cursor: 'pointer', fontSize: 11, fontWeight: 600, padding: 0 }}
                      >
                        Reset Filter
                      </button>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      maxHeight: 'calc(100vh - 280px)',
                      overflowY: 'auto',
                      paddingRight: 4
                    }}
                  >
                    {filteredCatalogCharges.length === 0 ? (
                      <div
                        style={{
                          padding: '24px 16px',
                          textAlign: 'center',
                          color: 'var(--text-sub)',
                          fontSize: 12,
                          background: 'var(--surface-hover)',
                          borderRadius: 8,
                          border: '1px dashed var(--border)',
                        }}
                      >
                        Tidak ada layanan extra charge yang sesuai dengan filter pencarian.
                      </div>
                    ) : (
                      filteredCatalogCharges.map((charge) => {
                        const isSelected = form.selected_ec_ids.includes(charge.id);
                        return (
                          <div
                            key={charge.id}
                            onClick={() => handleToggleExtraCharge(charge.id)}
                            style={{
                              padding: '10px 12px',
                              borderRadius: 6,
                              border: `1.5px solid ${isSelected ? 'var(--brand)' : 'var(--border)'}`,
                              background: isSelected ? 'var(--surface-hover)' : 'var(--surface)',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <div>
                              {isSelected ? (
                                <CheckSquare size={16} color="var(--brand)" />
                              ) : (
                                <Square size={16} color="var(--text-faint)" />
                              )}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                                  <span
                                    style={{
                                      fontFamily: 'monospace',
                                      fontSize: 10,
                                      fontWeight: 800,
                                      color: isSelected ? 'var(--brand)' : 'var(--text-sub)',
                                      background: 'var(--surface)',
                                      padding: '1px 5px',
                                      borderRadius: 3,
                                      border: '1px solid var(--border)',
                                      flexShrink: 0
                                    }}
                                  >
                                    {charge.code}
                                  </span>
                                  <span
                                    style={{
                                      fontSize: 12,
                                      fontWeight: 700,
                                      color: 'var(--text-main)',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis'
                                    }}
                                  >
                                    {charge.name}
                                  </span>
                                </div>
                                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', fontFamily: 'monospace', flexShrink: 0 }}>
                                  Rp {charge.price.toLocaleString('id-ID')}
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                                <span style={{ fontSize: 10, textTransform: 'uppercase', color: 'var(--text-sub)', fontWeight: 600 }}>
                                  {charge.category}
                                </span>
                                {charge.taxable && (
                                  <span style={{ color: '#ef4444', fontSize: 10, fontWeight: 600 }}>
                                    &middot; PB1 10%
                                  </span>
                                )}
                                {charge.charge_type && (
                                  <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>
                                    &middot; {charge.charge_type.replace('_', ' ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Drawer Footer (Sticky Bottom) */}
              <div
                className="erp-drawer-footer"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 24px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)',
                  flexShrink: 0
                }}
              >
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  <strong style={{ color: 'var(--text-main)' }}>{form.selected_ec_ids.length}</strong> layanan dipilih
                  {form.selected_ec_ids.length > 0 && (
                    <span> &middot; Estimasi: <strong style={{ color: 'var(--brand)', fontFamily: 'monospace' }}>Rp {formEstimatedTotals.grandTotal.toLocaleString('id-ID')}</strong></span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button type="button" className="erp-btn" onClick={() => setIsModalOpen(false)}>
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                    <Save size={14} /> {submitting ? 'Menyimpan...' : (editingId ? 'Perbarui Paket' : 'Simpan Paket Baru')}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 5. DRAWER: Detail & Preview Rincian Biaya Paket           */}
      {/* ══════════════════════════════════════════════════════════ */}
      {mounted && previewModalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-drawer-overlay"
          onClick={() => setPreviewModalOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 99999
          }}
        >
          <div
            className="erp-drawer"
            style={{
              width: '100%',
              maxWidth: 620,
              minWidth: 340,
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              boxShadow: '-10px 0 30px -5px rgba(0, 0, 0, 0.3)',
              position: 'relative',
              zIndex: 100000,
              borderRadius: 0,
              overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div
              className="erp-drawer-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Eye size={18} color="var(--brand)" />
                <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                  Rincian Biaya Paket: {previewData?.package_name} ({previewData?.package_alias})
                </span>
              </div>
              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => setPreviewModalOpen(false)}
                title="Tutup Rincian"
              >
                <X size={16} />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="erp-drawer-body" style={{ flex: 1, overflowY: 'auto', padding: '18px 20px' }}>
              {previewLoading ? (
                <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-sub)' }}>
                  Menghitung rincian tarif...
                </div>
              ) : previewData ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                    Keterangan: {previewData.description || 'Paket layanan bundling terpadu hotel.'}
                  </div>

                  <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                    <table className="erp-table" style={{ margin: 0 }}>
                      <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--card-bg, #fff)' }}>
                        <tr>
                          <th style={{ width: 75 }}>Kode</th>
                          <th>Nama Layanan</th>
                          <th style={{ width: 90, textAlign: 'center' }}>Kategori</th>
                          <th style={{ textAlign: 'right', width: 110 }}>Tarif Dasar</th>
                          <th style={{ textAlign: 'right', width: 90 }}>Pajak (10%)</th>
                          <th style={{ textAlign: 'right', width: 110 }}>Total Item</th>
                        </tr>
                      </thead>
                      <tbody>
                        {previewData.items.map((it, idx) => (
                          <tr key={idx}>
                            <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                              {it.alias}
                            </td>
                            <td style={{ fontWeight: 600, fontSize: 12 }}>{it.name}</td>
                            <td style={{ textAlign: 'center', textTransform: 'uppercase', fontSize: 10 }}>
                              <span className="chip" style={{ fontSize: 10 }}>{it.category}</span>
                            </td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 11 }}>
                              Rp {it.base_rate.toLocaleString('id-ID')}
                            </td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace', color: '#ef4444', fontSize: 11 }}>
                              Rp {it.total_tax.toLocaleString('id-ID')}
                            </td>
                            <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, fontSize: 12 }}>
                              Rp {it.item_total.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary Box */}
                  <div
                    style={{
                      padding: '14px 18px',
                      background: 'var(--surface-hover)',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span style={{ color: 'var(--text-sub)' }}>Subtotal Tarif Dasar ({previewData.items_count} layanan):</span>
                      <strong style={{ fontFamily: 'monospace' }}>Rp {previewData.subtotal.toLocaleString('id-ID')}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span style={{ color: 'var(--text-sub)' }}>Total Pajak PB1 (10%):</span>
                      <strong style={{ fontFamily: 'monospace', color: '#ef4444' }}>Rp {previewData.total_tax.toLocaleString('id-ID')}</strong>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 15,
                        fontWeight: 800,
                        paddingTop: 8,
                        borderTop: '1px solid var(--border)',
                        color: 'var(--text-main)'
                      }}
                    >
                      <span>Grand Total Paket:</span>
                      <span style={{ color: 'var(--brand)', fontFamily: 'monospace' }}>
                        Rp {previewData.grand_total.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Drawer Footer */}
            <div
              className="erp-drawer-footer"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                padding: '14px 20px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0
              }}
            >
              <button type="button" className="erp-btn" onClick={() => setPreviewModalOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 6. DRAWER: Simulator Posting Folio (Atomic Multi-Item)    */}
      {/* ══════════════════════════════════════════════════════════ */}
      {mounted && isPostingDrawerOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-drawer-overlay"
          onClick={() => setIsPostingDrawerOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 99999
          }}
        >
          <div
            className="erp-drawer"
            style={{
              width: '100%',
              maxWidth: 540,
              minWidth: 340,
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              boxShadow: '-10px 0 30px -5px rgba(0, 0, 0, 0.3)',
              position: 'relative',
              zIndex: 100000,
              borderRadius: 0,
              overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Send size={16} color="var(--brand)" />
                <span>Simulator Eksekusi Posting Folio: {postingPackage?.name} ({postingPackage?.alias})</span>
              </div>
              <button
                className="erp-drawer-close"
                onClick={() => setIsPostingDrawerOpen(false)}
                title="Tutup Simulator"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  padding: '12px 16px',
                  background: 'var(--surface-hover)',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  fontSize: 12
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                  Prinsip Atomic Multi-Item Folio Posting
                </div>
                <div style={{ color: 'var(--text-sub)', marginTop: 2 }}>
                  Memposting paket ini akan otomatis mengeksekusi <strong>{postingPackage?.items_count || 0} transaksi individual</strong> ke folio tamu lengkap dengan nomor voucher dan perhitungan pajak per layanan dalam satu transaksi aman (*all-or-nothing*).
                </div>
              </div>

              {/* Form Input Posting */}
              <div className="erp-field">
                <label className="erp-label">Pilih / Ganti Paket Layanan</label>
                <select
                  className="erp-select"
                  value={postingPackage?.id || ''}
                  onChange={e => {
                    const found = packages.find(p => p.id === e.target.value);
                    if (found) {
                      setPostingPackage(found);
                      setPostingReport(null);
                    }
                  }}
                >
                  {packages.map(p => (
                    <option key={p.id} value={p.id}>
                      [{p.alias}] {p.name} - Rp {p.estimated_grand_total.toLocaleString('id-ID')} ({p.items_count} item)
                    </option>
                  ))}
                </select>
              </div>

              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Nomor Folio Tamu *</label>
                  <input
                    className="erp-input"
                    value={folioIdInput}
                    onChange={e => setFolioIdInput(e.target.value)}
                    placeholder="Misal: FOLIO-2026-0089"
                    required
                  />
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    {['FOLIO-2026-0089', 'FOLIO-2026-0102', 'FOLIO-VILLA-04'].map(sample => (
                      <button
                        type="button"
                        key={sample}
                        className="erp-btn"
                        style={{ height: 22, padding: '0 6px', fontSize: 10 }}
                        onClick={() => setFolioIdInput(sample)}
                      >
                        {sample}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tanggal Posting Folio *</label>
                  <input
                    className="erp-input"
                    type="date"
                    value={postingDateInput}
                    onChange={e => setPostingDateInput(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="erp-field">
                <label className="erp-label">Catatan Transaksi Folio</label>
                <input
                  className="erp-input"
                  value={postingNotesInput}
                  onChange={e => setPostingNotesInput(e.target.value)}
                  placeholder="Misal: Permintaan paket saat check-in"
                />
              </div>

              <button
                type="button"
                className="erp-btn erp-btn-primary"
                style={{ height: 38, fontWeight: 700, marginTop: 4 }}
                onClick={handleExecuteFolioPosting}
                disabled={postingExecuting}
              >
                {postingExecuting ? 'Mengeksekusi Posting Massal...' : `Eksekusi Posting ${postingPackage?.items_count || 0} Layanan ke Folio`}
              </button>

              {/* Posting Report Result */}
              {postingReport && (
                <div
                  style={{
                    padding: '16px',
                    background: 'var(--surface-hover)',
                    borderRadius: 8,
                    border: '2px solid #10b981',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle size={16} color="#10b981" />
                      <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-main)' }}>
                        Posting Berhasil Didekomposisi ({postingReport.items_posted_count} Item)
                      </span>
                    </div>
                    <span className="chip chip-success" style={{ fontSize: 10 }}>
                      ATOMIC COMMITTED
                    </span>
                  </div>

                  <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                    Folio: <strong>{postingReport.folio_id}</strong> &middot; Paket: <strong>{postingReport.package_name}</strong> &middot; Tanggal: <strong>{postingReport.posting_date}</strong>
                  </div>

                  <table className="erp-table" style={{ fontSize: 11 }}>
                    <thead>
                      <tr>
                        <th>No. Voucher</th>
                        <th>Layanan</th>
                        <th style={{ textAlign: 'right' }}>Tarif</th>
                        <th style={{ textAlign: 'right' }}>Pajak</th>
                        <th style={{ textAlign: 'right' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {postingReport.details.map((d, i) => (
                        <tr key={i}>
                          <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                            {d.voucher_no}
                          </td>
                          <td>{d.name}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                            Rp {d.base_rate.toLocaleString('id-ID')}
                          </td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', color: '#ef4444' }}>
                            Rp {d.tax_amount.toLocaleString('id-ID')}
                          </td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>
                            Rp {d.grand_total.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 8,
                      borderTop: '1px solid var(--border)',
                      fontWeight: 800,
                      fontSize: 14
                    }}
                  >
                    <span>Total Transaksi yang Masuk ke Folio:</span>
                    <span style={{ color: '#10b981', fontFamily: 'monospace', fontSize: 16 }}>
                      Rp {postingReport.total_posted_amount.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div
              className="erp-drawer-footer"
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                padding: '14px 20px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0
              }}
            >
              <button type="button" className="erp-btn" onClick={() => setIsPostingDrawerOpen(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
