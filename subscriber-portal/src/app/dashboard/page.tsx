'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { cookieHelper } from '@/lib/cookieHelper';
import { dataApi as api } from '@/lib/dataApi';
import { usePermission } from '@/components/PermissionProvider';
import {
  Briefcase, Clock, Users, Wallet, FileText, Package, LayoutGrid, ArrowRight,
  ChevronLeft, ChevronRight, Megaphone, Cake, Activity, RefreshCw,
  Building2, Calendar, Handshake, TrendingUp, Warehouse, Award,
  DollarSign, Box, CheckSquare, Search, Sparkles, Filter, Layers, CheckCircle, AlertCircle
} from 'lucide-react';

interface DashboardItem {
  id: string;
  title: string;
  desc: string;
  iconName: string;
  color: string;
  bg: string;
  href: string;
  permRoute: string;
  category: string;
  moduleName: string;
  moduleId: string;
}

interface TimelineItem {
  id: string;
  timestamp: string;
  action: string;
  description: string;
  entity_type: string;
  user_email: string;
  module_id: string;
  module_name: string;
  menu_name: string;
  menu_path: string;
  record_label: string;
  status: string;
  changed_fields: string[];
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  publish_date: string | null;
  expiry_date: string | null;
}

interface Birthday {
  id: string;
  name: string;
  emp_number: string;
  birthday: string;
  age: number;
  days_until: number;
  foto: string | null;
}

interface FeedData {
  timeline: TimelineItem[];
  has_more: boolean;
  total: number;
  announcements: Announcement[];
  birthdays: Birthday[];
}

// Master metadata catalog for rich, professional presentation across all ANVIEO modules
const MASTER_DASHBOARD_CATALOG: DashboardItem[] = [
  // 1. HOTEL & HOSPITALITY
  {
    id: 'hotel-matrix',
    title: 'Occupancy & Room Matrix',
    desc: 'Tingkat hunian kamar, status kebersihan, kamar terisi & matriks reservasi harian',
    iconName: 'Building2',
    color: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.12)',
    href: '/hotel/dashboard',
    permRoute: '/hotel/dashboard',
    category: 'Hospitality & Hotel',
    moduleName: 'Front Desk',
    moduleId: 'hotel',
  },
  {
    id: 'hotel-stay-view',
    title: 'Stay View',
    desc: 'Kalender alokasi kamar interaktif, visualisasi reservasi, check-in & perpanjangan tinggal',
    iconName: 'Calendar',
    color: '#0ea5e9',
    bg: 'rgba(14, 165, 233, 0.12)',
    href: '/hotel/stay-view',
    permRoute: '/hotel/stay-view',
    category: 'Hospitality & Hotel',
    moduleName: 'Front Desk',
    moduleId: 'hotel',
  },

  // 2. CRM & SALES
  {
    id: 'crm-main',
    title: 'Dashboard Utama CRM',
    desc: 'Ringkasan performa deals, nilai pipeline rupiah, aktivitas penjualan & lead konversi',
    iconName: 'Handshake',
    color: '#f97316',
    bg: 'rgba(249, 115, 22, 0.12)',
    href: '/crm/dashboard',
    permRoute: '/crm/dashboard',
    category: 'Sales & CRM',
    moduleName: 'CRM',
    moduleId: 'crm',
  },
  {
    id: 'crm-pipeline',
    title: 'Pipeline Dashboard',
    desc: 'Visualisasi corong penjualan (funnel), tahapan negosiasi prospek & estimasi closing',
    iconName: 'TrendingUp',
    color: '#ea580c',
    bg: 'rgba(234, 88, 12, 0.12)',
    href: '/crm/dashboard/pipeline',
    permRoute: '/crm/dashboard/pipeline',
    category: 'Sales & CRM',
    moduleName: 'CRM',
    moduleId: 'crm',
  },
  {
    id: 'crm-team',
    title: 'Team Dashboard',
    desc: 'Monitoring target kuota penjualan tiap sales representative & pencapaian tim',
    iconName: 'Users',
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.12)',
    href: '/crm/dashboard/team',
    permRoute: '/crm/dashboard/team',
    category: 'Sales & CRM',
    moduleName: 'CRM',
    moduleId: 'crm',
  },
  {
    id: 'crm-workspace',
    title: 'Workspace Sales Saya',
    desc: 'Tugas harian personal, follow-up klien aktif, penawaran harga & jadwal pertemuan',
    iconName: 'Briefcase',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
    href: '/crm/dashboard/my-workspace',
    permRoute: '/crm/dashboard/my-workspace',
    category: 'Sales & CRM',
    moduleName: 'CRM',
    moduleId: 'crm',
  },

  // 3. INVENTORY & WAREHOUSE
  {
    id: 'inventory-main',
    title: 'Dashboard Inventory',
    desc: 'Valuasi total persediaan barang, perputaran stok (turnover) & notifikasi stok minimum',
    iconName: 'Package',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
    href: '/inventory/dashboard',
    permRoute: '/inventory/dashboard',
    category: 'Inventory & Logistik',
    moduleName: 'Inventory',
    moduleId: 'inventory',
  },
  {
    id: 'inventory-warehouse',
    title: 'Dashboard Gudang',
    desc: 'Tingkat utilisasi kapasitas bin & rak gudang, lalu lintas penerimaan serta transfer barang',
    iconName: 'Warehouse',
    color: '#059669',
    bg: 'rgba(5, 150, 105, 0.12)',
    href: '/inventory/warehouse-dashboard',
    permRoute: '/inventory/warehouse-dashboard',
    category: 'Inventory & Logistik',
    moduleName: 'Inventory',
    moduleId: 'inventory',
  },

  // 4. FINANCE & ACCOUNTING
  {
    id: 'finance-main',
    title: 'Dashboard Keuangan',
    desc: 'Ringkasan laba rugi komprehensif, arus kas operasional, saldo piutang & hutang jatuh tempo',
    iconName: 'Wallet',
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.12)',
    href: '/finance/dashboard',
    permRoute: '/finance/dashboard',
    category: 'Keuangan & Pajak',
    moduleName: 'Akuntansi',
    moduleId: 'finance',
  },
  {
    id: 'finance-tax',
    title: 'Dashboard Pajak',
    desc: 'Monitoring faktur PPN Masukan/Keluaran, bukti potong PPh pasal & jadwal kepatuhan SPT',
    iconName: 'FileText',
    color: '#6366f1',
    bg: 'rgba(99, 102, 241, 0.12)',
    href: '/finance/tax/dashboard',
    permRoute: '/finance/tax/dashboard',
    category: 'Keuangan & Pajak',
    moduleName: 'Pajak',
    moduleId: 'finance',
  },

  // 5. HUMAN RESOURCE & TALENT
  {
    id: 'hrm-main',
    title: 'Dashboard HRM',
    desc: 'Distribusi karyawan, saldo kuota cuti bersama/tahunan, pelanggaran & sebaran cabang',
    iconName: 'Users',
    color: '#3b82f6',
    bg: 'rgba(59, 130, 246, 0.12)',
    href: '/hrm/dashboard',
    permRoute: '/hrm/dashboard',
    category: 'Human Resource',
    moduleName: 'HRM',
    moduleId: 'hrm',
  },
  {
    id: 'hrm-absensi',
    title: 'Dashboard Kehadiran',
    desc: 'Presensi harian langsung (real-time), rasio keterlambatan, absensi GPS & jam lembur',
    iconName: 'Clock',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
    href: '/hrm/absensi/dashboard',
    permRoute: '/hrm/absensi/dashboard',
    category: 'Human Resource',
    moduleName: 'Kehadiran',
    moduleId: 'hrm',
  },
  {
    id: 'hcm-main',
    title: 'Dashboard HCM Talent',
    desc: 'Talent analytics 9-box matrix, kesenjangan kompetensi pegawai & evaluasi karir berkala',
    iconName: 'Award',
    color: '#14b8a6',
    bg: 'rgba(20, 184, 166, 0.12)',
    href: '/hcm/dashboard',
    permRoute: '/hcm/dashboard',
    category: 'Human Resource',
    moduleName: 'HCM',
    moduleId: 'hcm',
  },
  {
    id: 'payroll-main',
    title: 'Dashboard Payroll',
    desc: 'Akumulasi beban gaji bulanan perusahaan, rincian slip upah, tunjangan & iuran BPJS',
    iconName: 'DollarSign',
    color: '#ec4899',
    bg: 'rgba(236, 72, 153, 0.12)',
    href: '/payroll/dashboard',
    permRoute: '/payroll/dashboard',
    category: 'Human Resource',
    moduleName: 'Payroll',
    moduleId: 'payroll',
  },

  // 6. ASSET & PROJECT
  {
    id: 'fixed-asset-main',
    title: 'Dashboard Aset Tetap',
    desc: 'Nilai perolehan aktiva tetap, akumulasi depresiasi berjalan & status kondisi fisik aset',
    iconName: 'Box',
    color: '#e11d48',
    bg: 'rgba(225, 29, 72, 0.12)',
    href: '/fixed-asset/dashboard',
    permRoute: '/fixed-asset/dashboard',
    category: 'Aset & Proyek',
    moduleName: 'Fixed Asset',
    moduleId: 'fixed_asset',
  },
  {
    id: 'project-main',
    title: 'Dashboard Proyek',
    desc: 'Kemajuan milestone proyek, efisiensi realisasi budget vs actual & status tagihan termin',
    iconName: 'CheckSquare',
    color: '#0284c7',
    bg: 'rgba(2, 132, 199, 0.12)',
    href: '/project/dashboard',
    permRoute: '/project/dashboard',
    category: 'Aset & Proyek',
    moduleName: 'Project',
    moduleId: 'project',
  },
];

const renderLucideIcon = (iconName: string, color: string) => {
  const size = 20;
  switch (iconName) {
    case 'Building2': return <Building2 size={size} color={color} />;
    case 'Calendar': return <Calendar size={size} color={color} />;
    case 'Handshake': return <Handshake size={size} color={color} />;
    case 'TrendingUp': return <TrendingUp size={size} color={color} />;
    case 'Users': return <Users size={size} color={color} />;
    case 'Briefcase': return <Briefcase size={size} color={color} />;
    case 'Package': return <Package size={size} color={color} />;
    case 'Warehouse': return <Warehouse size={size} color={color} />;
    case 'Wallet': return <Wallet size={size} color={color} />;
    case 'FileText': return <FileText size={size} color={color} />;
    case 'Clock': return <Clock size={size} color={color} />;
    case 'Award': return <Award size={size} color={color} />;
    case 'DollarSign': return <DollarSign size={size} color={color} />;
    case 'Box': return <Box size={size} color={color} />;
    case 'CheckSquare': return <CheckSquare size={size} color={color} />;
    default: return <LayoutGrid size={size} color={color} />;
  }
};

const actionColor = (action: string) => {
  if (action.includes('create')) return '#22c55e';
  if (action.includes('update')) return '#3b82f6';
  if (action.includes('delete')) return '#ef4444';
  if (action.includes('login')) return '#8b5cf6';
  if (action.includes('approve')) return '#10b981';
  return '#94a3b8';
};

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Baru saja';
  if (mins < 60) return `${mins}m lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}j lalu`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}h lalu`;
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
};

// Helper to recursively harvest dashboards from menu tree
function extractDashboardsFromMenuTree(
  menuList: any[],
  parentModule = '',
  moduleId = ''
): Array<{ title: string; href: string; moduleName: string; moduleId: string }> {
  const list: Array<{ title: string; href: string; moduleName: string; moduleId: string }> = [];

  for (const item of menuList) {
    const curModuleId = item._module_id || moduleId || '';
    const curModuleName = parentModule || item.title || '';
    const subItems = item.subItems || [];

    // Group titled "Dashboard"
    if (item.title && item.title.trim().toLowerCase() === 'dashboard') {
      for (const sub of subItems) {
        if (sub.href && sub.href !== '/dashboard') {
          list.push({
            title: sub.title,
            href: sub.href,
            moduleName: parentModule || 'Modul',
            moduleId: curModuleId,
          });
        } else if (sub.subItems) {
          for (const deep of sub.subItems) {
            if (deep.href && deep.href !== '/dashboard') {
              list.push({
                title: deep.title,
                href: deep.href,
                moduleName: parentModule || 'Modul',
                moduleId: curModuleId,
              });
            }
          }
        }
      }
    } else {
      // Leaf that represents a dashboard
      if (item.href && item.href !== '/dashboard') {
        const isDash = item.href.toLowerCase().includes('dashboard') || (item.title && item.title.toLowerCase().includes('dashboard'));
        if (isDash) {
          list.push({
            title: item.title,
            href: item.href,
            moduleName: parentModule || 'Modul',
            moduleId: curModuleId,
          });
        }
      }

      if (subItems.length > 0) {
        list.push(...extractDashboardsFromMenuTree(subItems, curModuleName, curModuleId));
      }
    }
  }

  return list;
}

export default function DashboardPage() {
  const router = useRouter();
  const { hasPermission, loading: permLoading } = usePermission();

  const [userName, setUserName] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [activeModuleIds, setActiveModuleIds] = useState<string[]>([]);
  const [configMenu, setConfigMenu] = useState<any[]>([]);
  const [isPrimaryContact, setIsPrimaryContact] = useState(false);
  const [isUserAdmin, setIsUserAdmin] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);

  // Search and Category Tabs
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Feed states
  const [feed, setFeed] = useState<FeedData | null>(null);
  const [feedPage, setFeedPage] = useState(1);
  const [feedLoading, setFeedLoading] = useState(true);

  // 1. Fetch workspace configuration
  const fetchConfig = useCallback(async () => {
    setConfigLoading(true);
    try {
      const cached = cookieHelper.get('user');
      if (cached) {
        try { setUserName(JSON.parse(cached).full_name || 'User'); } catch {}
      }
      const c = await api.get('/workspace/config');
      setUserName(c.user?.full_name || 'User');
      setTenantName(c.tenant?.name || '');
      setIsPrimaryContact(Boolean(c.user?.is_primary_contact));
      setIsUserAdmin(Boolean(c.user?.is_admin || c.user?.is_super_admin || (window as any).__erp_is_admin));
      setConfigMenu(Array.isArray(c.menu) ? c.menu : []);

      const activeMods = c.tenant?.active_modules || (c.modules ? c.modules.map((m: any) => m.id) : []);
      setActiveModuleIds(Array.isArray(activeMods) ? activeMods : []);
    } catch (e) {
      console.error('Failed to load workspace config', e);
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  // 2. Fetch Activity Feed
  const fetchFeed = useCallback(async (page: number) => {
    setFeedLoading(true);
    try {
      const res = await api.get(`/workspace/dashboard-feed?page=${page}&page_size=15`);
      setFeed(res);
    } catch {} finally {
      setFeedLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed(feedPage);
  }, [feedPage, fetchFeed]);

  // 3. Compute available dashboards based on active modules and permissions
  const availableDashboards = useMemo(() => {
    const adminActive = isUserAdmin || isPrimaryContact || (typeof window !== 'undefined' && Boolean((window as any).__erp_is_admin));

    // Harvest all route paths present in the user's filtered menu
    const menuRoutes = new Set<string>();
    const collectRoutes = (items: any[]) => {
      for (const it of items) {
        if (it.href) menuRoutes.add(it.href);
        if (it.subItems) collectRoutes(it.subItems);
      }
    };
    collectRoutes(configMenu);

    // Harvest dashboards discovered dynamically in the menu tree
    const dynamicItems = extractDashboardsFromMenuTree(configMenu);
    const dynamicMap = new Map<string, { title: string; href: string; moduleName: string; moduleId: string }>();
    dynamicItems.forEach(d => {
      if (!dynamicMap.has(d.href)) dynamicMap.set(d.href, d);
    });

    const results: DashboardItem[] = [];
    const addedHrefs = new Set<string>();

    // A. Check Master Catalog items first
    for (const item of MASTER_DASHBOARD_CATALOG) {
      // 1. Is module active for this tenant?
      const isModuleActive = activeModuleIds.length === 0 || activeModuleIds.includes(item.moduleId);
      if (!isModuleActive) continue;

      // 2. Does user have access to this dashboard?
      const hasAccess =
        adminActive ||
        menuRoutes.has(item.href) ||
        hasPermission(item.permRoute, 'read');

      if (hasAccess) {
        results.push(item);
        addedHrefs.add(item.href);
      }
    }

    // B. Check any extra dynamic dashboards from menu not in master catalog
    for (const [href, dyn] of dynamicMap.entries()) {
      if (addedHrefs.has(href)) continue;

      const isModuleActive = !dyn.moduleId || activeModuleIds.length === 0 || activeModuleIds.includes(dyn.moduleId);
      if (!isModuleActive) continue;

      const hasAccess = adminActive || menuRoutes.has(href) || hasPermission(href, 'read');
      if (hasAccess) {
        results.push({
          id: `dyn-${href.replace(/[^a-zA-Z0-9]/g, '-')}`,
          title: dyn.title,
          desc: `Dashboard operasional terpadu untuk modul ${dyn.moduleName}`,
          iconName: 'LayoutGrid',
          color: 'var(--brand, #2563eb)',
          bg: 'rgba(37, 99, 235, 0.12)',
          href: dyn.href,
          permRoute: dyn.href,
          category: dyn.moduleName || 'Lainnya',
          moduleName: dyn.moduleName || 'Modul',
          moduleId: dyn.moduleId || 'other',
        });
        addedHrefs.add(href);
      }
    }

    return results;
  }, [activeModuleIds, configMenu, isUserAdmin, isPrimaryContact, hasPermission]);

  // Categories list with counts
  const categories = useMemo(() => {
    const cats = new Set<string>();
    availableDashboards.forEach(d => {
      if (d.category) cats.add(d.category);
    });
    return Array.from(cats);
  }, [availableDashboards]);

  // Filtered dashboards by search and active category tab
  const filteredDashboards = useMemo(() => {
    return availableDashboards.filter(d => {
      const matchCat = selectedCategory === 'all' || d.category === selectedCategory;
      if (!matchCat) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        d.title.toLowerCase().includes(q) ||
        d.desc.toLowerCase().includes(q) ||
        d.moduleName.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q)
      );
    });
  }, [availableDashboards, selectedCategory, searchQuery]);

  const hour = new Date().getHours();
  const greeting = hour < 11 ? 'Selamat Pagi' : hour < 15 ? 'Selamat Siang' : hour < 18 ? 'Selamat Sore' : 'Selamat Malam';
  const currentDateStr = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="erp-page">
      {/* 1. TOPBAR */}
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: 'var(--brand)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <LayoutGrid size={20} />
          </div>
          <div>
            <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>{greeting}, {userName}</span>
            </div>
            <div className="erp-topbar-sub">
              {tenantName ? `${tenantName} · ` : ''}Portal Dashboard Multi-Modul · {currentDateStr}
            </div>
          </div>
        </div>

        {/* Topbar Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Quick search */}
          <div style={{ position: 'relative', width: 220 }}>
            <Search
              size={13}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-faint)'
              }}
            />
            <input
              className="erp-input"
              style={{ paddingLeft: 30, height: 32, fontSize: 12 }}
              placeholder="Cari dashboard..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-faint)',
                  fontSize: 12,
                  cursor: 'pointer'
                }}
              >
                &times;
              </button>
            )}
          </div>

          <button
            className="erp-btn"
            style={{ height: 32, padding: '0 12px', fontSize: 12 }}
            onClick={() => {
              fetchConfig();
              fetchFeed(feedPage);
            }}
            title="Muat Ulang Data"
          >
            <RefreshCw size={13} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 2. SCROLLABLE TWO-COLUMN BODY */}
      <div className="erp-scroll">
        <div style={{
          display: 'flex',
          gap: 20,
          alignItems: 'flex-start',
          flexWrap: 'wrap'
        }}>

          {/* ════════ LEFT COLUMN: MULTI-MODULE DASHBOARDS ════════ */}
          <div style={{ flex: '1 1 620px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
            
            {/* KPI Header & Category Filter Tabs */}
            <div className="erp-card" style={{ padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={14} color="var(--brand)" />
                    <span>Dashboard Operasional Modul Aktif</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                    Akses cepat ke seluruh modul yang aktif dan berizin untuk akun Anda ({availableDashboards.length} dashboard tersedia)
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="chip chip-info" style={{ fontSize: 11, fontWeight: 700 }}>
                    {filteredDashboards.length} Terpilih
                  </span>
                </div>
              </div>

              {/* Category Pills */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  onClick={() => setSelectedCategory('all')}
                  className="erp-btn"
                  style={{
                    height: 28,
                    padding: '0 12px',
                    fontSize: 11,
                    fontWeight: selectedCategory === 'all' ? 700 : 500,
                    background: selectedCategory === 'all' ? 'var(--brand)' : 'var(--surface)',
                    color: selectedCategory === 'all' ? '#ffffff' : 'var(--text-main)',
                    borderColor: selectedCategory === 'all' ? 'var(--brand)' : 'var(--border)'
                  }}
                >
                  Semua ({availableDashboards.length})
                </button>

                {categories.map(cat => {
                  const count = availableDashboards.filter(d => d.category === cat).length;
                  const isSelected = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className="erp-btn"
                      style={{
                        height: 28,
                        padding: '0 12px',
                        fontSize: 11,
                        fontWeight: isSelected ? 700 : 500,
                        background: isSelected ? 'var(--brand)' : 'var(--surface)',
                        color: isSelected ? '#ffffff' : 'var(--text-main)',
                        borderColor: isSelected ? 'var(--brand)' : 'var(--border)'
                      }}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dashboard Cards Grid */}
            {configLoading || permLoading ? (
              <div className="erp-card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-sub)', fontSize: 12 }}>
                <RefreshCw size={18} className="animate-spin" style={{ margin: '0 auto 8px', display: 'block' }} />
                <span>Memuat dashboard modul aktif...</span>
              </div>
            ) : filteredDashboards.length === 0 ? (
              <div className="erp-card" style={{ padding: 48, textAlign: 'center' }}>
                <LayoutGrid size={32} color="var(--text-faint)" style={{ margin: '0 auto 10px', display: 'block' }} />
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                  Tidak ada dashboard ditemukan
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                  {searchQuery ? `Tidak ada dashboard yang cocok dengan kata kunci "${searchQuery}".` : 'Belum ada modul aktif atau izin baca yang diberikan.'}
                </div>
                {searchQuery && (
                  <button
                    className="erp-btn"
                    style={{ height: 28, marginTop: 12, padding: '0 12px', fontSize: 11 }}
                    onClick={() => setSearchQuery('')}
                  >
                    Reset Pencarian
                  </button>
                )}
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: 12
              }}>
                {filteredDashboards.map(d => (
                  <div
                    key={d.id}
                    onClick={() => router.push(d.href)}
                    className="erp-card"
                    style={{
                      padding: '14px 16px',
                      cursor: 'pointer',
                      transition: 'all 0.18s ease-in-out',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.08)';
                      e.currentTarget.style.borderColor = d.color;
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.boxShadow = 'none';
                      e.currentTarget.style.borderColor = 'var(--border)';
                    }}
                  >
                    {/* Top Row: Icon + Category Badge */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <div style={{
                        width: 38,
                        height: 38,
                        borderRadius: 10,
                        background: d.bg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {renderLucideIcon(d.iconName, d.color)}
                      </div>

                      <span style={{
                        fontSize: 10,
                        fontWeight: 700,
                        color: d.color,
                        background: d.bg,
                        padding: '2px 8px',
                        borderRadius: 6,
                        letterSpacing: 0.3
                      }}>
                        {d.moduleName}
                      </span>
                    </div>

                    {/* Middle: Title & Description */}
                    <div style={{ marginBottom: 12 }}>
                      <div style={{
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: 'var(--text-main)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}>
                        <span>{d.title}</span>
                      </div>
                      <div style={{
                        fontSize: 11.5,
                        color: 'var(--text-sub)',
                        marginTop: 4,
                        lineHeight: 1.45,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}>
                        {d.desc}
                      </div>
                    </div>

                    {/* Bottom: Action link indicator */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 8,
                      borderTop: '1px solid var(--border)',
                      fontSize: 11,
                      fontWeight: 600,
                      color: d.color
                    }}>
                      <span>Buka Dashboard</span>
                      <ArrowRight size={13} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Upcoming Birthdays Section (if available) */}
            {feed && feed.birthdays.length > 0 && (
              <div className="erp-card" style={{ padding: '14px 16px', marginTop: 4 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                  <Cake size={14} color="#ec4899" />
                  <span>Ulang Tahun Pegawai Mendatang</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 8 }}>
                  {feed.birthdays.slice(0, 4).map(b => (
                    <div
                      key={b.id}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 8,
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10
                      }}
                    >
                      <div style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        background: 'rgba(236, 72, 153, 0.12)',
                        color: '#ec4899',
                        fontWeight: 700,
                        fontSize: 12,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}>
                        {b.name ? b.name.charAt(0) : 'U'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {b.name}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                          {b.age} tahun &middot; {b.days_until === 0 ? 'Hari ini!' : `${b.days_until} hari lagi`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ════════ RIGHT COLUMN: PENGUMUMAN & AUDIT TIMELINE ════════ */}
          <div style={{ flex: '1 1 360px', minWidth: 320, display: 'flex', flexDirection: 'column', gap: 14 }}>
            
            {/* Announcements Card */}
            {feed && feed.announcements.length > 0 && (
              <div className="erp-card" style={{ overflow: 'hidden' }}>
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                    <Megaphone size={14} color="#f59e0b" />
                    <span>Pengumuman</span>
                  </div>
                  <span className="chip chip-warning" style={{ fontSize: 10 }}>
                    {feed.announcements.length}
                  </span>
                </div>
                <div style={{ maxHeight: 220, overflowY: 'auto' }}>
                  {feed.announcements.map((a, idx) => (
                    <div
                      key={a.id}
                      style={{
                        padding: '10px 16px',
                        borderBottom: idx < feed.announcements.length - 1 ? '1px solid var(--border)' : 'none'
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>{a.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 3, lineHeight: 1.45 }}>{a.content}</div>
                      {a.publish_date && (
                        <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 4 }}>
                          {new Date(a.publish_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Audit Activity Timeline Card */}
            <div className="erp-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                  <Activity size={14} color="var(--brand)" />
                  <span>Aktivitas Terbaru</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {feed && (
                    <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                      {feed.total} catatan
                    </span>
                  )}
                  <button
                    className="erp-btn-icon"
                    onClick={() => fetchFeed(feedPage)}
                    title="Refresh Aktivitas"
                    style={{ width: 26, height: 26 }}
                  >
                    <RefreshCw size={12} />
                  </button>
                </div>
              </div>

              {/* Timeline Items */}
              <div style={{ padding: '16px 18px', maxHeight: 420, overflowY: 'auto' }}>
                {feedLoading ? (
                  <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-sub)', fontSize: 12 }}>
                    <RefreshCw size={14} className="animate-spin" style={{ margin: '0 auto 6px', display: 'block' }} />
                    <span>Memuat aktivitas audit...</span>
                  </div>
                ) : !feed || feed.timeline.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-sub)', fontSize: 12 }}>
                    Belum ada riwayat aktivitas tercatat
                  </div>
                ) : (
                  <div style={{ position: 'relative', paddingLeft: 22 }}>
                    {/* Vertical dashed line */}
                    <div style={{
                      position: 'absolute',
                      left: 7,
                      top: 4,
                      bottom: 4,
                      width: 0,
                      borderLeft: '2px dashed var(--border)'
                    }} />

                    {feed.timeline.map((item, idx) => {
                      const col = actionColor(item.action);
                      const actionLabel =
                        item.action === 'create' ? 'Menambah' :
                        item.action === 'update' ? 'Mengubah' :
                        item.action === 'delete' ? 'Menghapus' :
                        item.action === 'approve' ? 'Menyetujui' :
                        item.action === 'reject' ? 'Menolak' :
                        item.action === 'login' ? 'Login' : item.action;

                      return (
                        <div key={item.id} style={{ position: 'relative', marginBottom: idx < feed.timeline.length - 1 ? 14 : 4 }}>
                          {/* Dot on line */}
                          <div style={{
                            position: 'absolute',
                            left: -22,
                            top: 2,
                            width: 14,
                            height: 14,
                            borderRadius: '50%',
                            background: 'var(--surface)',
                            border: `2px solid ${col}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 1
                          }}>
                            <div style={{ width: 6, height: 6, borderRadius: '50%', background: col }} />
                          </div>

                          {/* Content */}
                          <div>
                            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-main)', lineHeight: 1.4 }}>
                              {item.description || `${actionLabel} ${item.menu_name || item.entity_type}`}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap' }}>
                              {item.timestamp && (
                                <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>
                                  {new Date(item.timestamp).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </span>
                              )}
                              <span style={{ fontSize: 10, color: col }}>&middot; {item.timestamp ? timeAgo(item.timestamp) : ''}</span>
                              {(item.module_name || item.module_id) && (
                                <span style={{
                                  fontSize: 9.5,
                                  fontWeight: 700,
                                  color: col,
                                  background: col + '18',
                                  padding: '1px 6px',
                                  borderRadius: 4
                                }}>
                                  {item.module_name || item.module_id}
                                </span>
                              )}
                              {item.user_email && (
                                <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>
                                  oleh {item.user_email.split('@')[0]}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Timeline Pagination Footer */}
              <div className="erp-card-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button
                  disabled={feedPage <= 1}
                  onClick={() => setFeedPage(p => Math.max(1, p - 1))}
                  className="erp-btn"
                  style={{ height: 26, padding: '0 8px', fontSize: 10.5 }}
                >
                  <ChevronLeft size={11} /> Prev
                </button>
                <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                  Halaman {feedPage}
                </span>
                <button
                  disabled={!feed?.has_more}
                  onClick={() => setFeedPage(p => p + 1)}
                  className="erp-btn"
                  style={{ height: 26, padding: '0 8px', fontSize: 10.5 }}
                >
                  Next <ChevronRight size={11} />
                </button>
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}
