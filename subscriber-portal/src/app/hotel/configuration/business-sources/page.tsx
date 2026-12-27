'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2, Search, RotateCcw, Plus, Edit2, Trash2, CheckCircle2,
  AlertCircle, Check, X, ChevronRight, Globe, Percent, Phone, Mail,
  MapPin, DollarSign, FileText, User, Shield, Info, ExternalLink,
  Layers, Palette, Tag, Briefcase, Calendar, CreditCard, ChevronDown
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { apiErrorMessage } from '@/lib/api';

interface BusinessSourceItem {
  id: string;
  tenant_id?: string;
  code: string;
  name: string;
  company_name?: string | null;
  alias?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  contact_person?: string | null;
  address?: string | null;
  city?: string | null;
  postal_code?: string | null;
  state?: string | null;
  country?: string | null;
  phone?: string | null;
  fax?: string | null;
  email?: string | null;
  website?: string | null;
  description?: string | null;
  iata_no?: string | null;
  reg_no?: string | null;
  reg_no_1?: string | null;
  reg_no_2?: string | null;
  market_place?: string | null;
  source_type?: string | null;
  is_charter?: boolean;
  charter_color?: string | null;
  hotel_representative?: string | null;
  commission_plan?: string | null;
  commission_value?: number | string | null;
  commission_terms?: number | null;
  commission_percent?: number | string | null;
  define_special_room_rates?: boolean;
  define_special_season?: boolean;
  create_account?: boolean;
  is_active?: boolean;
}

const MARKET_PLACE_OPTIONS = [
  'Walk In',
  'Travel Agent',
  'Taxi',
  'OTA (Online Travel Agent)',
  'Corporate',
  'Direct',
  'Government',
  'Wholesaler',
  'Event Organizer',
  'Airline Crew'
];

const HOTEL_REPRESENTATIVES = [
  'Front Desk Manager',
  'Director of Sales',
  'Sales & Marketing Manager',
  'Reservation Supervisor',
  'Guest Relations Manager',
  'General Manager',
  'Account Executive'
];

const COMMISSION_PLANS = [
  {
    value: '% of all Nights',
    label: '% of all Nights',
    desc: 'Commission % of room rate based on the full stay of guest.'
  },
  {
    value: '% of First Night',
    label: '% of First Night',
    desc: 'Commission % of room rate based on the first night stay of guest.'
  },
  {
    value: 'Fixed Amount Per Night',
    label: 'Fixed Amount Per Night',
    desc: 'Fixed amount commission based on the whole stay of guest.'
  },
  {
    value: 'Fixed Amount Per Stay',
    label: 'Fixed Amount Per Stay',
    desc: 'Fixed amount commission based on the first night information of guest.'
  }
];

const COUNTRY_OPTIONS = [
  'Indonesia',
  'United States',
  'Singapore',
  'Malaysia',
  'Australia',
  'United Kingdom',
  'Japan',
  'South Korea',
  'China',
  'Germany',
  'France',
  'India',
  'Thailand',
  'Netherlands'
];

const INITIAL_FORM: Partial<BusinessSourceItem> = {
  alias: '',
  company_name: '',
  first_name: '',
  last_name: '',
  address: '',
  city: '',
  postal_code: '',
  state: '',
  country: 'Indonesia',
  phone: '',
  fax: '',
  email: '',
  website: '',
  description: '',
  iata_no: '',
  reg_no: '',
  reg_no_1: '',
  reg_no_2: '',
  market_place: 'Walk In',
  is_charter: false,
  charter_color: '#3b82f6',
  hotel_representative: '',
  commission_plan: '',
  commission_value: 0,
  commission_terms: 0,
  define_special_room_rates: false,
  define_special_season: false,
  create_account: false,
  is_active: true
};

export default function BusinessSourcesPage() {
  const router = useRouter();

  // Search & Filter State
  const [filterCompanyName, setFilterCompanyName] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [filterPhone, setFilterPhone] = useState('');
  const [filterMarketPlace, setFilterMarketPlace] = useState('all');
  const [filterHotelRep, setFilterHotelRep] = useState('all');
  const [showInactive, setShowInactive] = useState(false);

  // Data State
  const [sources, setSources] = useState<BusinessSourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [groupByMarket, setGroupByMarket] = useState(true);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const toggleGroupCollapse = (groupName: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupName)) next.delete(groupName);
      else next.add(groupName);
      return next;
    });
  };

  // Drawer / Modal Form State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BusinessSourceItem | null>(null);
  const [formData, setFormData] = useState<Partial<BusinessSourceItem>>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  // Delete Dialog State
  const [deleteTarget, setDeleteTarget] = useState<BusinessSourceItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Feedback Notification Toast
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({
    show: false,
    message: '',
    type: 'success'
  });

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4000);
  };

  // Fetch Sources from API
  const fetchSources = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterCompanyName.trim()) params.append('search', filterCompanyName.trim());
      if (filterCity.trim()) params.append('city', filterCity.trim());
      if (filterPhone.trim()) params.append('phone', filterPhone.trim());
      if (filterMarketPlace !== 'all') params.append('market_place', filterMarketPlace);
      if (filterHotelRep !== 'all' && filterHotelRep !== 'Select') params.append('hotel_rep', filterHotelRep);
      if (showInactive) params.append('show_inactive', 'true');

      const url = `/hotel-config/sources${params.toString() ? `?${params.toString()}` : ''}`;
      const res = await api.get(url);
      if (Array.isArray(res)) {
        setSources(res);
      } else if (res && Array.isArray(res.data)) {
        setSources(res.data);
      } else {
        setSources([]);
      }
    } catch (err: any) {
      console.error('Failed to fetch business sources:', err);
      showToast(apiErrorMessage(err, 'Failed to load business sources'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filterCompanyName, filterCity, filterPhone, filterMarketPlace, filterHotelRep, showInactive]);

  const [dynamicMarketPlaces, setDynamicMarketPlaces] = useState<string[]>(MARKET_PLACE_OPTIONS);

  useEffect(() => {
    async function loadMarketCodes() {
      try {
        const res = await api.get('/market-code-types/lookup');
        if (res && (res.data || Array.isArray(res))) {
          const list = res.data || res;
          const names = list.map((x: any) => x.name);
          const combined = Array.from(new Set([...names, ...MARKET_PLACE_OPTIONS]));
          setDynamicMarketPlaces(combined);
        }
      } catch {}
    }
    loadMarketCodes();
  }, []);

  useEffect(() => {
    fetchSources();
  }, [fetchSources]);

  // Handle Search Filter submission
  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    fetchSources();
  };

  // Reset Search Filters
  const handleResetFilters = () => {
    setFilterCompanyName('');
    setFilterCity('');
    setFilterPhone('');
    setFilterMarketPlace('all');
    setFilterHotelRep('all');
    setShowInactive(false);
  };

  // Open Drawer for Add New
  const handleAddNew = () => {
    setEditingItem(null);
    setFormData({ ...INITIAL_FORM });
    setIsDrawerOpen(true);
  };

  // Open Drawer for Edit
  const handleEdit = (item: BusinessSourceItem) => {
    setEditingItem(item);
    setFormData({
      alias: item.alias || '',
      company_name: item.company_name || item.name || '',
      first_name: item.first_name || '',
      last_name: item.last_name || '',
      address: item.address || '',
      city: item.city || '',
      postal_code: item.postal_code || '',
      state: item.state || '',
      country: item.country || 'Indonesia',
      phone: item.phone || '',
      fax: item.fax || '',
      email: item.email || '',
      website: item.website || '',
      description: item.description || '',
      iata_no: item.iata_no || '',
      reg_no: item.reg_no || '',
      reg_no_1: item.reg_no_1 || '',
      reg_no_2: item.reg_no_2 || '',
      market_place: item.market_place || 'Walk In',
      is_charter: !!item.is_charter,
      charter_color: item.charter_color || '#3b82f6',
      hotel_representative: item.hotel_representative || '',
      commission_plan: item.commission_plan || '',
      commission_value: item.commission_value !== undefined && item.commission_value !== null ? Number(item.commission_value) : 0,
      commission_terms: item.commission_terms || 0,
      define_special_room_rates: !!item.define_special_room_rates,
      define_special_season: !!item.define_special_season,
      create_account: !!item.create_account,
      is_active: item.is_active !== false
    });
    setIsDrawerOpen(true);
  };

  // Save / Update Business Source
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.company_name?.trim()) {
      showToast('Company Name is required', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        company_name: formData.company_name.trim(),
        name: formData.company_name.trim(),
        alias: formData.alias?.trim() || null,
        first_name: formData.first_name?.trim() || null,
        last_name: formData.last_name?.trim() || null,
        contact_person: [formData.last_name?.trim(), formData.first_name?.trim()].filter(Boolean).join(' ') || null,
        commission_value: Number(formData.commission_value) || 0,
        commission_terms: Number(formData.commission_terms) || 0
      };

      if (editingItem) {
        await api.put(`/hotel-config/sources/${editingItem.id}`, payload);
        showToast('Business Source updated successfully', 'success');
      } else {
        await api.post('/hotel-config/sources', payload);
        showToast('Business Source created successfully', 'success');
      }

      setIsDrawerOpen(false);
      fetchSources();
    } catch (err: any) {
      console.error('Save error:', err);
      showToast(apiErrorMessage(err, 'Failed to save business source'), 'error');
    } finally {
      setSaving(false);
    }
  };

  // Delete Business Source
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/hotel-config/sources/${deleteTarget.id}`);
      showToast('Business Source deleted successfully', 'success');
      setDeleteTarget(null);
      fetchSources();
    } catch (err: any) {
      console.error('Delete error:', err);
      showToast(apiErrorMessage(err, 'Failed to delete business source'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  // Selection toggles
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(sources.map(s => s.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleToggleRow = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Grouped sources by Market Place
  const groupedSources = useMemo(() => {
    const map = new Map<string, BusinessSourceItem[]>();
    sources.forEach(item => {
      const group = item.market_place?.trim() || 'Lainnya / Unassigned';
      if (!map.has(group)) map.set(group, []);
      map.get(group)!.push(item);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [sources]);

  // Selected commission plan descriptor
  const activePlanMeta = useMemo(() => {
    return COMMISSION_PLANS.find(p => p.value === formData.commission_plan);
  }, [formData.commission_plan]);

  // Compact 6-column row renderer
  const renderSourceRow = (item: BusinessSourceItem) => {
    const isSelected = selectedIds.has(item.id);
    const companyName = item.company_name || item.name;
    const contactName = item.contact_person || [item.last_name, item.first_name].filter(Boolean).join(' ') || '-';

    let formattedCommission = '-';
    if (item.commission_plan) {
      const val = Number(item.commission_value) || 0;
      if (item.commission_plan.includes('%')) {
        formattedCommission = `${val.toFixed(2)}%`;
      } else if (item.commission_plan.toLowerCase().includes('fixed')) {
        formattedCommission = `Rp ${val.toLocaleString('id-ID')}`;
      } else {
        formattedCommission = val.toFixed(2);
      }
    }

    return (
      <tr
        key={item.id}
        onClick={() => handleToggleRow(item.id)}
        onDoubleClick={() => handleEdit(item)}
        style={{
          cursor: 'pointer',
          background: isSelected ? 'rgba(37, 99, 235, 0.12)' : 'transparent',
          borderBottom: '1px solid var(--border)',
          transition: 'background 0.12s'
        }}
        onMouseEnter={e => {
          if (!isSelected) e.currentTarget.style.background = 'var(--surface-hover)';
        }}
        onMouseLeave={e => {
          if (!isSelected) e.currentTarget.style.background = 'transparent';
        }}
      >
        {/* Checkbox */}
        <td
          style={{ textAlign: 'center', padding: '8px 8px' }}
          onClick={e => { e.stopPropagation(); handleToggleRow(item.id); }}
        >
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => handleToggleRow(item.id)}
            style={{ cursor: 'pointer', accentColor: 'var(--brand)' }}
          />
        </td>

        {/* 1. Sumber Bisnis & Market (Compact 2-tier info) */}
        <td style={{ padding: '8px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {item.is_charter && (
              <span
                title="Charter Partner"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: item.charter_color || '#3b82f6',
                  display: 'inline-block',
                  flexShrink: 0
                }}
              />
            )}
            <span style={{ fontWeight: 700, fontSize: 13, color: isSelected ? 'var(--brand)' : 'var(--text-main)' }}>
              {companyName}
            </span>
            {item.create_account && (
              <span
                title="City Ledger Account Active"
                className="chip chip-info"
                style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 4, fontWeight: 700 }}
              >
                City Ledger
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
            <span style={{
              padding: '1px 5px',
              borderRadius: 4,
              background: 'var(--surface-hover)',
              border: '1px solid var(--border)',
              fontSize: 10.5,
              fontFamily: 'monospace',
              fontWeight: 700,
              color: 'var(--text-sub)'
            }}>
              {item.alias || item.code || '-'}
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              {item.market_place || 'Walk In'}
            </span>
            {item.hotel_representative && (
              <span style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>
                &bull; Rep: {item.hotel_representative}
              </span>
            )}
          </div>
        </td>

        {/* 2. Kontak & Lokasi (Compact 2-tier info) */}
        <td style={{ padding: '8px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600, color: 'var(--text-main)', fontSize: 12 }}>
              <User size={11} style={{ color: 'var(--text-faint)' }} />
              {contactName}
            </span>
            {item.city && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11.5, color: 'var(--text-sub)' }}>
                <MapPin size={11} style={{ color: 'var(--text-faint)' }} />
                {item.city}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 3, flexWrap: 'wrap' }}>
            {item.phone && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-sub)' }}>
                <Phone size={10} style={{ color: 'var(--text-faint)' }} />
                {item.phone}
              </span>
            )}
            {item.email && (
              <span title={item.email} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-sub)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <Mail size={10} style={{ color: 'var(--text-faint)' }} />
                {item.email}
              </span>
            )}
            {!item.phone && !item.email && (
              <span style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>
                Belum ada kontak langsung
              </span>
            )}
          </div>
        </td>

        {/* 3. Skema Komisi (Compact 2-tier info) */}
        <td style={{ padding: '8px 12px' }}>
          {item.commission_plan ? (
            <>
              <div>
                <span
                  className="chip"
                  style={{
                    background: 'rgba(59, 130, 246, 0.08)',
                    color: 'var(--brand)',
                    borderColor: 'rgba(59, 130, 246, 0.25)',
                    fontWeight: 600,
                    fontSize: 11,
                    padding: '1px 7px',
                    borderRadius: 4
                  }}
                >
                  {item.commission_plan}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, fontSize: 11 }}>
                <span style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-main)' }}>
                  {formattedCommission}
                </span>
                {Boolean(item.commission_terms) && (
                  <span style={{ color: 'var(--text-faint)', fontSize: 10.5 }}>
                    &bull; {item.commission_terms} hari
                  </span>
                )}
              </div>
            </>
          ) : (
            <span style={{ color: 'var(--text-faint)', fontSize: 11.5 }}>-</span>
          )}
        </td>

        {/* 4. Status */}
        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
          {item.is_active !== false ? (
            <span className="chip chip-success" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4 }}>Aktif</span>
          ) : (
            <span className="chip chip-secondary" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4 }}>Nonaktif</span>
          )}
        </td>

        {/* 5. Aksi */}
        <td
          style={{ padding: '8px 12px', textAlign: 'center' }}
          onClick={e => e.stopPropagation()}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className="erp-btn-icon"
              onClick={() => handleEdit(item)}
              title="Edit Business Source"
              style={{ width: 28, height: 28, borderRadius: 6, color: 'var(--brand)', border: '1px solid var(--border)' }}
            >
              <Edit2 size={13} />
            </button>
            <button
              type="button"
              className="erp-btn-icon"
              onClick={() => setDeleteTarget(item)}
              title="Delete Business Source"
              style={{ width: 28, height: 28, borderRadius: 6, color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.25)' }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="erp-page" style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--bg)', overflow: 'hidden' }}>
      
      {/* ── TOAST NOTIFICATION ── */}
      {toast.show && (
        <div
          className={`erp-toast ${toast.type === 'success' ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 8,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            background: toast.type === 'success' ? 'var(--surface, #ffffff)' : '#fef2f2',
            color: toast.type === 'success' ? 'var(--text-main, #0f172a)' : '#b91c1c',
            border: toast.type === 'success' ? '1px solid var(--border, #e2e8f0)' : '1px solid #fecaca',
            fontSize: 13,
            fontWeight: 500
          }}
        >
          {toast.type === 'success' ? <CheckCircle2 size={16} color="var(--brand, #2563eb)" /> : <AlertCircle size={16} color="#ef4444" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ── TOPBAR (Sticky at top, 64px) ── */}
      <header className="erp-topbar" style={{
        padding: '12px 20px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 30,
        flexShrink: 0
      }}>
        {/* Left: Icon + Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 8,
            background: 'rgba(59, 130, 246, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--brand)',
            flexShrink: 0
          }}>
            <Building2 size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>Master Data &middot; Business Sources</span>
              <span className="chip chip-info" style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 5 }}>
                Market Codes
              </span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 1 }}>
              Sumber bisnis tamu, perusahaan B2B &amp; skema komisi
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <a
            href="/hotel/configuration/marketplace"
            className="erp-btn"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 12px', fontSize: 12 }}
            title="Kelola Master Tipe Market Codes / Marketplace"
          >
            <Globe size={13} color="#2563eb" />
            <span>Market Codes Types</span>
          </a>

          {/* Tambah Business Source */}
          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={handleAddNew}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', fontSize: 12.5, fontWeight: 600 }}
            title="Tambah Business Source Baru"
          >
            <Plus size={14} />
            <span>Tambah Source</span>
          </button>

          {/* Refresh Button - ICON ONLY */}
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchSources}
            title="Muat Ulang Data (Refresh)"
            style={{ width: 34, height: 34, borderRadius: 6, border: '1px solid var(--border)', color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <RotateCcw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      {/* ── MAIN CONTENT AREA (Flush Zero Gap PMS Standard) ── */}
      <main style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        
        {/* ── A. AREA SEARCH & FILTER CRITERIA (Flush Toolbar) ── */}
        <div style={{
          padding: '10px 16px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          flexShrink: 0
        }}>
          {/* Dropdown Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {/* Market Place */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                Market Place:
              </label>
              <select
                className="erp-select"
                value={filterMarketPlace}
                onChange={e => setFilterMarketPlace(e.target.value)}
                style={{ height: 32, minWidth: 145, fontSize: 12 }}
              >
                <option value="all">Semua Market Place</option>
                {dynamicMarketPlaces.map(mp => (
                  <option key={mp} value={mp}>{mp}</option>
                ))}
              </select>
            </div>

            {/* Hotel Representative */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                Representative:
              </label>
              <select
                className="erp-select"
                value={filterHotelRep}
                onChange={e => setFilterHotelRep(e.target.value)}
                style={{ height: 32, minWidth: 140, fontSize: 12 }}
              >
                <option value="all">Semua Rep</option>
                {HOTEL_REPRESENTATIVES.map(rep => (
                  <option key={rep} value={rep}>{rep}</option>
                ))}
              </select>
            </div>

            {/* City */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                Kota:
              </label>
              <input
                type="text"
                className="erp-input"
                placeholder="Kota..."
                value={filterCity}
                onChange={e => setFilterCity(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSearch(); }}
                style={{ height: 34, width: 110, fontSize: 12, padding: '0 10px', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Text Search & Quick Toggles */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* Search Input (Company / Alias) - generous vertical breathing room, not cramped at bottom */}
            <div style={{ position: 'relative', width: 230, display: 'flex', alignItems: 'center' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
              <input
                type="text"
                className="erp-input"
                placeholder="Cari Company / Alias..."
                value={filterCompanyName}
                onChange={e => setFilterCompanyName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSearch(); }}
                style={{
                  height: 34,
                  width: '100%',
                  padding: '6px 12px 6px 32px',
                  fontSize: 12.5,
                  lineHeight: 'normal',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Toggle Nonaktif */}
            <label style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text-main)',
              cursor: 'pointer',
              userSelect: 'none',
              padding: '0 10px',
              height: 34,
              borderRadius: 6,
              background: showInactive ? 'rgba(37, 99, 235, 0.08)' : 'transparent',
              border: showInactive ? '1px solid var(--brand)' : '1px solid var(--border)'
            }}>
              <input
                type="checkbox"
                checked={showInactive}
                onChange={e => setShowInactive(e.target.checked)}
                style={{ width: 14, height: 14, accentColor: 'var(--brand)', cursor: 'pointer' }}
              />
              <span>Tampilkan Nonaktif</span>
            </label>

            {/* Toggle Grouping Market Place */}
            <button
              type="button"
              className="erp-btn"
              onClick={() => setGroupByMarket(prev => !prev)}
              title={groupByMarket ? 'Tampilkan List Rata (Tanpa Grup)' : 'Kelompokkan Berdasarkan Market Place'}
              style={{
                height: 34,
                padding: '0 10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                background: groupByMarket ? 'rgba(37, 99, 235, 0.08)' : 'transparent',
                borderColor: groupByMarket ? 'var(--brand)' : 'var(--border)',
                color: groupByMarket ? 'var(--brand)' : 'var(--text-main)'
              }}
            >
              <Layers size={13} />
              <span>Grup Market</span>
            </button>

            {/* Cari */}
            <button
              type="button"
              className="erp-btn"
              onClick={() => handleSearch()}
              title="Terapkan Filter"
              style={{ height: 34, padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}
            >
              <Search size={13} style={{ color: 'var(--brand)' }} />
              <span>Cari</span>
            </button>
          </div>
        </div>

        {/* ── B. DATA TABLE GRID (Flush Zero-Gap, Sticky Thead, Compact Grouped Columns) ── */}
        <div className="erp-table-scroll" style={{ flex: 1, minHeight: 0, overflow: 'auto', background: 'var(--surface)' }}>
          <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: 'var(--surface-hover)', position: 'sticky', top: 0, zIndex: 20, borderBottom: '1px solid var(--border)' }}>
                <th style={{ width: 38, textAlign: 'center', padding: '10px 8px' }}>
                  <input
                    type="checkbox"
                    checked={sources.length > 0 && selectedIds.size === sources.length}
                    onChange={e => handleSelectAll(e.target.checked)}
                    style={{ cursor: 'pointer', accentColor: 'var(--brand)' }}
                  />
                </th>
                <th style={{ minWidth: 260, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub)' }}>
                  Sumber Bisnis &amp; Market
                </th>
                <th style={{ minWidth: 220, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub)' }}>
                  Kontak &amp; Lokasi
                </th>
                <th style={{ minWidth: 160, textAlign: 'left', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub)' }}>
                  Skema Komisi
                </th>
                <th style={{ width: 90, textAlign: 'center', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub)' }}>
                  Status
                </th>
                <th style={{ width: 80, textAlign: 'center', padding: '10px 12px', fontWeight: 700, color: 'var(--text-sub)' }}>
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 50, color: 'var(--text-sub)' }}>
                    <RotateCcw size={22} className="animate-spin" style={{ margin: '0 auto 10px', display: 'block', color: 'var(--brand)' }} />
                    <span>Memuat master data business sources...</span>
                  </td>
                </tr>
              ) : sources.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 60, color: 'var(--text-sub)' }}>
                    <Building2 size={38} style={{ margin: '0 auto 12px', opacity: 0.35, display: 'block' }} />
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4, color: 'var(--text-main)' }}>
                      Tidak Ada Data Business Source
                    </div>
                    <div style={{ fontSize: 12, marginBottom: 16 }}>
                      {filterCompanyName || filterCity || filterMarketPlace !== 'all' || filterHotelRep !== 'all'
                        ? 'Tidak ada sumber bisnis yang sesuai dengan kriteria filter yang dipilih.'
                        : 'Belum ada data business source yang tersimpan dalam sistem.'}
                    </div>
                    <button
                      type="button"
                      className="erp-btn erp-btn-primary"
                      onClick={handleAddNew}
                      style={{ fontSize: 12, height: 34, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      <Plus size={13} />
                      <span>Tambah Business Source Baru</span>
                    </button>
                  </td>
                </tr>
              ) : groupByMarket ? (
                groupedSources.map(([groupName, groupItems]) => {
                  const isCollapsed = collapsedGroups.has(groupName);
                  return (
                    <React.Fragment key={`group-${groupName}`}>
                      {/* Group Header Row */}
                      <tr
                        onClick={() => toggleGroupCollapse(groupName)}
                        style={{
                          background: 'var(--surface-hover)',
                          borderTop: '1px solid var(--border)',
                          borderBottom: '1px solid var(--border)',
                          cursor: 'pointer',
                          userSelect: 'none'
                        }}
                      >
                        <td colSpan={6} style={{ padding: '7px 12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {isCollapsed ? (
                                <ChevronRight size={14} style={{ color: 'var(--brand)' }} />
                              ) : (
                                <ChevronDown size={14} style={{ color: 'var(--brand)' }} />
                              )}
                              <Briefcase size={14} style={{ color: 'var(--brand)', opacity: 0.8 }} />
                              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>
                                {groupName}
                              </span>
                              <span
                                className="chip"
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 600,
                                  padding: '1px 8px',
                                  borderRadius: 10,
                                  background: 'rgba(37, 99, 235, 0.1)',
                                  color: 'var(--brand)',
                                  border: '1px solid rgba(37, 99, 235, 0.2)'
                                }}
                              >
                                {groupItems.length} source
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, color: 'var(--text-sub)' }}>
                              <span>Aktif: <strong style={{ color: '#10b981' }}>{groupItems.filter(i => i.is_active !== false).length}</strong></span>
                              <span>&bull;</span>
                              <span>Nonaktif: <strong style={{ color: 'var(--text-faint)' }}>{groupItems.filter(i => i.is_active === false).length}</strong></span>
                            </div>
                          </div>
                        </td>
                      </tr>

                      {/* Group Items */}
                      {!isCollapsed && groupItems.map(item => renderSourceRow(item))}
                    </React.Fragment>
                  );
                })
              ) : (
                sources.map(item => renderSourceRow(item))
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* ── DETAIL DRAWER / SLIDER MODAL (FORM) ── */}
      {isDrawerOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          justifyContent: 'flex-end',
          animation: 'fadeIn 0.15s ease'
        }}>
          <div
            className="erp-drawer"
            style={{
              width: '100%',
              maxWidth: 860,
              background: 'var(--surface)',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-10px 0 30px -5px rgba(0, 0, 0, 0.3)',
              position: 'relative',
              zIndex: 10000,
              overflow: 'hidden'
            }}
          >
            {/* Drawer Header */}
            <div style={{
              padding: '10px 18px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--surface-hover)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={18} style={{ color: 'var(--brand)' }} />
                <div>
                  <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                    {editingItem ? `Edit: ${formData.company_name || editingItem.name}` : 'New Business Source'}
                  </h2>
                  <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    Commercial profile, market placement, and commission schemes
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <label style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  userSelect: 'none'
                }}>
                  <input
                    type="checkbox"
                    checked={!!formData.is_active}
                    onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                    style={{
                      width: 15,
                      height: 15,
                      accentColor: 'var(--brand)',
                      cursor: 'pointer'
                    }}
                  />
                  <span>Active</span>
                </label>

                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-sub)',
                    padding: 4
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Drawer Body Form */}
            <form
              id="business-source-form"
              onSubmit={handleSave}
              style={{
                flex: 1,
                overflowY: 'auto',
                minHeight: 0,
                padding: '10px 18px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}
            >
              {/* 2-COLUMN MAIN CONTENT GRID MATCHING LEGACY FORM */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
                gap: 14
              }}>

                {/* ── LEFT COLUMN ── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                  {/* Section 1: Company Information */}
                  <div style={{
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: 10,
                    background: 'var(--surface)'
                  }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--brand)',
                      borderBottom: '1px solid var(--border)',
                      paddingBottom: 4,
                      marginBottom: 8,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      <Briefcase size={13} /> Company Information
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 10px' }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Alias
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="e.g. TA, BKG"
                          value={formData.alias || ''}
                          onChange={e => setFormData({ ...formData, alias: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Company Name <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input
                          type="text"
                          required
                          className="erp-input"
                          placeholder="e.g. Trip Advisor, Booking.com"
                          value={formData.company_name || ''}
                          onChange={e => setFormData({ ...formData, company_name: e.target.value })}
                          style={{ height: 28, fontSize: 12, fontWeight: 600 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          First Name
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Contact person first name"
                          value={formData.first_name || ''}
                          onChange={e => setFormData({ ...formData, first_name: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Last Name
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Contact person last name"
                          value={formData.last_name || ''}
                          onChange={e => setFormData({ ...formData, last_name: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Address Information */}
                  <div style={{
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: 10,
                    background: 'var(--surface)'
                  }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--brand)',
                      borderBottom: '1px solid var(--border)',
                      paddingBottom: 4,
                      marginBottom: 8,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      <MapPin size={13} /> Address Information
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 10px' }}>
                      <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Address
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Street address..."
                          value={formData.address || ''}
                          onChange={e => setFormData({ ...formData, address: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          City
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="City"
                          value={formData.city || ''}
                          onChange={e => setFormData({ ...formData, city: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Postal Code
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Postal code"
                          value={formData.postal_code || ''}
                          onChange={e => setFormData({ ...formData, postal_code: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          State / Province
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Province / State"
                          value={formData.state || ''}
                          onChange={e => setFormData({ ...formData, state: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Country
                        </label>
                        <select
                          className="erp-select"
                          value={formData.country || 'Indonesia'}
                          onChange={e => setFormData({ ...formData, country: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        >
                          {COUNTRY_OPTIONS.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Contact Information */}
                  <div style={{
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: 10,
                    background: 'var(--surface)'
                  }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--brand)',
                      borderBottom: '1px solid var(--border)',
                      paddingBottom: 4,
                      marginBottom: 8,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      <Phone size={13} /> Contact Information
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 10px' }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Phone
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="+62 812-3456-7890"
                          value={formData.phone || ''}
                          onChange={e => setFormData({ ...formData, phone: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Fax
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Fax number"
                          value={formData.fax || ''}
                          onChange={e => setFormData({ ...formData, fax: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Email
                        </label>
                        <input
                          type="email"
                          className="erp-input"
                          placeholder="contact@company.com"
                          value={formData.email || ''}
                          onChange={e => setFormData({ ...formData, email: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Website
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="https://company.com"
                          value={formData.website || ''}
                          onChange={e => setFormData({ ...formData, website: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>
                    </div>
                  </div>

                </div>

                {/* ── RIGHT COLUMN ── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                  {/* Section 4: Other Information */}
                  <div style={{
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: 10,
                    background: 'var(--surface)'
                  }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--brand)',
                      borderBottom: '1px solid var(--border)',
                      paddingBottom: 4,
                      marginBottom: 8,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      <Info size={13} /> Other Information
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 10px' }}>
                      <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Description
                        </label>
                        <textarea
                          className="erp-input"
                          placeholder="Special notes or channel agreements..."
                          rows={2}
                          value={formData.description || ''}
                          onChange={e => setFormData({ ...formData, description: e.target.value })}
                          style={{ fontSize: 12, resize: 'vertical', height: 44 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          IATA No.
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="IATA registration"
                          value={formData.iata_no || ''}
                          onChange={e => setFormData({ ...formData, iata_no: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Reg. No.
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Tax / Business Reg No."
                          value={formData.reg_no || ''}
                          onChange={e => setFormData({ ...formData, reg_no: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Reg. No. 1
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Secondary identification"
                          value={formData.reg_no_1 || ''}
                          onChange={e => setFormData({ ...formData, reg_no_1: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Reg. No. 2
                        </label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Alternative legal registry"
                          value={formData.reg_no_2 || ''}
                          onChange={e => setFormData({ ...formData, reg_no_2: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>Market Place</span>
                          <a
                            href="/hotel/configuration/marketplace"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ fontSize: 10, color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}
                          >
                            Kelola Master Tipe &rarr;
                          </a>
                        </label>
                        <select
                          className="erp-select"
                          value={formData.market_place || 'Walk In'}
                          onChange={e => setFormData({ ...formData, market_place: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        >
                          {dynamicMarketPlaces.map(mp => (
                            <option key={mp} value={mp}>{mp}</option>
                          ))}
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Charter Partner
                        </label>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          height: 28,
                          background: 'var(--surface-hover)',
                          border: '1px solid var(--border)',
                          borderRadius: 6,
                          padding: '0 8px'
                        }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={!!formData.is_charter}
                              onChange={e => setFormData({ ...formData, is_charter: e.target.checked })}
                              style={{ width: 14, height: 14, accentColor: 'var(--brand)' }}
                            />
                            <span style={{ fontWeight: 600 }}>Charter</span>
                          </label>
                          {formData.is_charter && (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <span style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>Warna:</span>
                              <input
                                type="color"
                                value={formData.charter_color || '#3b82f6'}
                                onChange={e => setFormData({ ...formData, charter_color: e.target.value })}
                                style={{ width: 22, height: 20, border: 'none', cursor: 'pointer', background: 'none' }}
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Hotel Representative
                        </label>
                        <select
                          className="erp-select"
                          value={formData.hotel_representative || ''}
                          onChange={e => setFormData({ ...formData, hotel_representative: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        >
                          <option value="">Select Representative</option>
                          {HOTEL_REPRESENTATIVES.map(rep => (
                            <option key={rep} value={rep}>{rep}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Section 5: Commission Plan Information */}
                  <div style={{
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    padding: 10,
                    background: 'var(--surface)'
                  }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--brand)',
                      borderBottom: '1px solid var(--border)',
                      paddingBottom: 4,
                      marginBottom: 8,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      <Percent size={13} /> Commission Plan Information
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 10px' }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Plan
                        </label>
                        <select
                          className="erp-select"
                          value={formData.commission_plan || ''}
                          onChange={e => setFormData({ ...formData, commission_plan: e.target.value })}
                          style={{ height: 28, fontSize: 12, fontWeight: 600 }}
                        >
                          <option value="">-- No Commission --</option>
                          {COMMISSION_PLANS.map(p => (
                            <option key={p.value} value={p.value}>{p.label}</option>
                          ))}
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Value {formData.commission_plan?.includes('%') ? '(%)' : '(Amount)'}
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <input
                            type="number"
                            step="any"
                            className="erp-input"
                            placeholder="0.00"
                            value={formData.commission_value !== undefined && formData.commission_value !== null ? formData.commission_value : ''}
                            onChange={e => setFormData({ ...formData, commission_value: e.target.value === '' ? 0 : Number(e.target.value) })}
                            style={{ height: 28, fontSize: 12, fontWeight: 700 }}
                          />
                          <span style={{ fontSize: 11.5, color: 'var(--text-sub)', minWidth: 28 }}>
                            {formData.commission_plan?.includes('%') ? '%' : 'IDR'}
                          </span>
                        </div>
                      </div>

                      <div className="erp-field" style={{ gridColumn: 'span 2' }}>
                        <label className="erp-label" style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 2 }}>
                          Terms (Days)
                        </label>
                        <input
                          type="number"
                          className="erp-input"
                          placeholder="0"
                          value={formData.commission_terms !== undefined && formData.commission_terms !== null ? formData.commission_terms : ''}
                          onChange={e => setFormData({ ...formData, commission_terms: e.target.value === '' ? 0 : Number(e.target.value) })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>
                    </div>

                    {/* Explanatory banner for commission plan */}
                    {activePlanMeta && (
                      <div style={{
                        marginTop: 8,
                        padding: '6px 8px',
                        borderRadius: 4,
                        background: 'rgba(37, 99, 235, 0.12)',
                        borderLeft: '3px solid var(--brand)',
                        fontSize: 11,
                        color: 'var(--text-main)'
                      }}>
                        <strong>Plan behavior:</strong> {activePlanMeta.desc}
                      </div>
                    )}
                  </div>

                </div>

              </div>

              {/* ── SECTION 6: OTHER OPTIONS (FULL WIDTH) ── */}
              <div style={{
                border: '1px solid var(--border)',
                borderRadius: 6,
padding: 10,
                    background: 'var(--surface)'
                  }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--brand)',
                      borderBottom: '1px solid var(--border)',
                      paddingBottom: 4,
                      marginBottom: 8,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      <Tag size={13} /> Other Option
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>

                      {/* Define Special Room Rates */}
                      <label style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 7,
                        cursor: 'pointer',
                        userSelect: 'none'
                      }}>
                        <input
                          type="checkbox"
                          checked={!!formData.define_special_room_rates}
                          onChange={e => setFormData({ ...formData, define_special_room_rates: e.target.checked })}
                          style={{
                            width: 16,
                            height: 16,
                            accentColor: 'var(--brand)',
                            marginTop: 2,
                            cursor: 'pointer'
                          }}
                        />
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                            Define special Room rates
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 1 }}>
                            Allow setting up special rates for this source in Room Rates screen.
                          </div>
                        </div>
                      </label>

                      {/* Define Special Season */}
                      <label style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 7,
                        cursor: 'pointer',
                        userSelect: 'none'
                      }}>
                        <input
                          type="checkbox"
                          checked={!!formData.define_special_season}
                          onChange={e => setFormData({ ...formData, define_special_season: e.target.checked })}
                          style={{
                            width: 16,
                            height: 16,
                            accentColor: 'var(--brand)',
                            marginTop: 2,
                            cursor: 'pointer'
                          }}
                        />
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                            Define special Season
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 1 }}>
                            Define customized seasonal tariffs applied specifically for this Business Source.
                          </div>
                        </div>
                      </label>

                      {/* Create an Account */}
                      <label style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 7,
                        cursor: 'pointer',
                        userSelect: 'none'
                      }}>
                        <input
                          type="checkbox"
                          checked={!!formData.create_account}
                          onChange={e => setFormData({ ...formData, create_account: e.target.checked })}
                          style={{
                            width: 16,
                            height: 16,
                            accentColor: 'var(--brand)',
                            marginTop: 2,
                            cursor: 'pointer'
                          }}
                        />
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                            Create an Account
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 1 }}>
                            Enables credit sales in City Ledger, automatically creating a receivable account.
                          </div>
                        </div>
                      </label>

                    </div>
                  </div>

            </form>

            {/* Drawer Footer Toolbar */}
            <div style={{
              padding: '10px 18px',
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 10
            }}>
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setIsDrawerOpen(false)}
                disabled={saving}
                style={{ height: 34, padding: '0 16px', fontSize: 12.5 }}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="business-source-form"
                disabled={saving}
                className="erp-btn erp-btn-primary"
                style={{
                  height: 34,
                  padding: '0 20px',
                  fontSize: 12.5,
                  background: 'var(--brand)',
                  color: '#ffffff',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                {saving && <RotateCcw size={14} className="animate-spin" />}
                {editingItem ? 'Update Business Source' : 'Save Business Source'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRMATION MODAL ── */}
      {deleteTarget && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div
            className="erp-modal"
            style={{
              width: '100%',
              maxWidth: 440,
              borderRadius: 8,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              padding: 20,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ef4444'
              }}>
                <Trash2 size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                  Delete Business Source?
                </h3>
                <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                  This action cannot be undone.
                </span>
              </div>
            </div>

            <p style={{ fontSize: 12.5, color: 'var(--text-main)', margin: '12px 0 20px 0', lineHeight: 1.5 }}>
              Are you sure you want to remove <strong>{deleteTarget.company_name || deleteTarget.name}</strong>? Tariffs or bookings attached to this business source may be affected.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                style={{ height: 34, padding: '0 16px', fontSize: 12.5 }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                style={{
                  height: 34,
                  padding: '0 18px',
                  fontSize: 12.5,
                  background: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 600,
                  borderRadius: 6,
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                {deleting && <RotateCcw size={14} className="animate-spin" />}
                Delete Source
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
