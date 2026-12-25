'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { cookieHelper } from '@/lib/cookieHelper';
import { dataApi as api } from '@/lib/dataApi';
import { usePermission } from '@/components/PermissionProvider';
import {
  Briefcase, Clock, Users, Wallet, FileText, Package, LayoutGrid, ArrowRight,
  Megaphone, Cake, RefreshCw, Building2, Calendar, Handshake, TrendingUp, Warehouse, Award,
  DollarSign, Box, CheckSquare, Search, Sparkles, Filter, Layers, CheckCircle, AlertCircle,
  Settings, Flame, Check, Plus, Trash2, ArrowUpRight, BedDouble, LogIn, LogOut, Wrench,
  Moon, Shirt, HelpCircle, ShieldCheck, Ticket, CreditCard, ShoppingCart, ShoppingBag,
  PieChart, Monitor, Map, Database, Globe, Heart, Star, Zap, UserPlus, BarChart2, X, Shield
} from 'lucide-react';
import scStyles from './dashboard-shortcuts.module.css';
import { ALL_HOTEL_REPORTS, ReportDefinition } from '@/lib/hotelReportCatalog';

export interface ShortcutItem {
  id: string;
  title: string;
  href: string;
  iconName: string;
  moduleId: string;
  moduleName: string;
  color: string;
  bg: string;
  count?: number;
}

export interface ModuleMenuGroup {
  moduleId: string;
  moduleName: string;
  color: string;
  iconName: string;
  items: ShortcutItem[];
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
  announcements: Announcement[];
  birthdays: Birthday[];
}

// Module base color resolver
const getModuleColor = (modId: string, modName: string = ''): string => {
  const m = `${modId} ${modName}`.toLowerCase();
  if (m.includes('hotel') || m.includes('front') || m.includes('room') || m.includes('stay') || m.includes('kamar')) return '#0284c7';
  if (m.includes('crm') || m.includes('sales') || m.includes('deal') || m.includes('pipeline')) return '#f97316';
  if (m.includes('finance') || m.includes('keuangan') || m.includes('kas') || m.includes('tax') || m.includes('pajak') || m.includes('jurnal') || m.includes('accounting')) return '#10b981';
  if (m.includes('hrm') || m.includes('hcm') || m.includes('sdm') || m.includes('pegawai') || m.includes('absensi') || m.includes('payroll')) return '#8b5cf6';
  if (m.includes('inventory') || m.includes('inventori') || m.includes('gudang') || m.includes('warehouse')) return '#3b82f6';
  if (m.includes('asset') || m.includes('aset')) return '#eab308';
  if (m.includes('banquet') || m.includes('resto') || m.includes('f&b')) return '#ec4899';
  if (m.includes('housekeeping')) return '#14b8a6';
  if (m.includes('dms') || m.includes('dokumen')) return '#06b6d4';
  if (m.includes('setting') || m.includes('pengaturan') || m.includes('konfigurasi') || m.includes('master')) return '#64748b';
  return '#6366f1';
};

// Vibrant, appealing color generator for shortcut icons
const getItemVibrantColor = (title: string, iconName: string, moduleName: string): { color: string; bg: string } => {
  const t = title.toLowerCase();

  // Hotel & Front Desk
  if (t.includes('check-in') || t.includes('tamu tiba')) return { color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' }; // Emerald
  if (t.includes('check-out')) return { color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.12)' }; // Rose
  if (t.includes('stay view') || iconName === 'Calendar') return { color: '#6366f1', bg: 'rgba(99, 102, 241, 0.12)' }; // Indigo
  if (t.includes('matrix') || t.includes('kamar') || iconName === 'BedDouble') return { color: '#0284c7', bg: 'rgba(2, 132, 199, 0.12)' }; // Sky
  if (t.includes('housekeeping') || t.includes('kebersihan')) return { color: '#0d9488', bg: 'rgba(13, 148, 136, 0.12)' }; // Teal
  if (t.includes('folio') || t.includes('tagihan')) return { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' }; // Amber
  if (t.includes('laundry') || t.includes('cucian')) return { color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.12)' }; // Cyan
  if (t.includes('minibar')) return { color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' }; // Purple
  if (t.includes('banquet') || t.includes('restoran')) return { color: '#ec4899', bg: 'rgba(236, 72, 153, 0.12)' }; // Pink
  if (t.includes('maintenance') || t.includes('pemeliharaan')) return { color: '#eab308', bg: 'rgba(234, 179, 8, 0.12)' }; // Yellow

  // CRM & Sales
  if (t.includes('pipeline') || t.includes('corong')) return { color: '#ea580c', bg: 'rgba(234, 88, 12, 0.12)' }; // Orange Red
  if (t.includes('deal') || t.includes('penjualan')) return { color: '#f97316', bg: 'rgba(249, 115, 22, 0.12)' }; // Orange
  if (t.includes('lead') || t.includes('prospek')) return { color: '#fb923c', bg: 'rgba(251, 146, 60, 0.12)' }; // Coral
  if (t.includes('pelanggan') || t.includes('kontak') || t.includes('tamu')) return { color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' }; // Violet

  // Finance & Accounting
  if (t.includes('kas') || t.includes('bank') || t.includes('bayar')) return { color: '#059669', bg: 'rgba(5, 150, 105, 0.12)' }; // Emerald
  if (t.includes('jurnal') || t.includes('ledger') || t.includes('buku')) return { color: '#0891b2', bg: 'rgba(8, 145, 178, 0.12)' }; // Cyan Teal
  if (t.includes('pajak') || t.includes('tax')) return { color: '#16a34a', bg: 'rgba(22, 163, 74, 0.12)' }; // Green
  if (t.includes('hutang') || t.includes('piutang')) return { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.12)' }; // Red

  // HR / HCM
  if (t.includes('pegawai') || t.includes('karyawan') || iconName === 'UserPlus') return { color: '#a855f7', bg: 'rgba(168, 85, 247, 0.12)' }; // Purple
  if (t.includes('absensi') || t.includes('kehadiran') || iconName === 'Clock') return { color: '#d97706', bg: 'rgba(217, 119, 6, 0.12)' }; // Amber
  if (t.includes('payroll') || t.includes('gaji')) return { color: '#059669', bg: 'rgba(5, 150, 105, 0.12)' }; // Emerald

  // Inventory & Warehouse
  if (t.includes('gudang') || t.includes('warehouse') || iconName === 'Warehouse') return { color: '#2563eb', bg: 'rgba(37, 99, 235, 0.12)' }; // Blue
  if (t.includes('stok') || t.includes('barang') || iconName === 'Package') return { color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' }; // Light Blue
  if (t.includes('aset') || iconName === 'Box') return { color: '#ca8a04', bg: 'rgba(202, 138, 4, 0.12)' }; // Gold

  // Deterministic palette based on title hash for maximum color diversity
  const PALETTE = [
    { color: '#0284c7', bg: 'rgba(2, 132, 199, 0.12)' },
    { color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' },
    { color: '#f97316', bg: 'rgba(249, 115, 22, 0.12)' },
    { color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)' },
    { color: '#ec4899', bg: 'rgba(236, 72, 153, 0.12)' },
    { color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.12)' },
    { color: '#6366f1', bg: 'rgba(99, 102, 241, 0.12)' },
    { color: '#14b8a6', bg: 'rgba(20, 184, 166, 0.12)' },
    { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' },
    { color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' },
  ];
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = (hash << 5) - hash + title.charCodeAt(i);
  return PALETTE[Math.abs(hash) % PALETTE.length];
};

// Icon renderer
const renderMenuIcon = (iconName: string, color: string, size = 22) => {
  const s = size;
  const c = color;
  switch (iconName) {
    case 'Building2': return <Building2 size={s} color={c} />;
    case 'Calendar': return <Calendar size={s} color={c} />;
    case 'BedDouble': return <BedDouble size={s} color={c} />;
    case 'Handshake': return <Handshake size={s} color={c} />;
    case 'TrendingUp': return <TrendingUp size={s} color={c} />;
    case 'Users': return <Users size={s} color={c} />;
    case 'Wallet': return <Wallet size={s} color={c} />;
    case 'Briefcase': return <Briefcase size={s} color={c} />;
    case 'Clock': return <Clock size={s} color={c} />;
    case 'FileText': return <FileText size={s} color={c} />;
    case 'Package': return <Package size={s} color={c} />;
    case 'Warehouse': return <Warehouse size={s} color={c} />;
    case 'Box': return <Box size={s} color={c} />;
    case 'ShoppingBag': return <ShoppingBag size={s} color={c} />;
    case 'ShoppingCart': return <ShoppingCart size={s} color={c} />;
    case 'Shield': return <Shield size={s} color={c} />;
    case 'Award': return <Award size={s} color={c} />;
    case 'Sparkles': return <Sparkles size={s} color={c} />;
    case 'Settings': return <Settings size={s} color={c} />;
    case 'CheckSquare': return <CheckSquare size={s} color={c} />;
    case 'Layers': return <Layers size={s} color={c} />;
    case 'Map': return <Map size={s} color={c} />;
    case 'Monitor': return <Monitor size={s} color={c} />;
    case 'Database': return <Database size={s} color={c} />;
    case 'Globe': return <Globe size={s} color={c} />;
    case 'Heart': return <Heart size={s} color={c} />;
    case 'Star': return <Star size={s} color={c} />;
    case 'Zap': return <Zap size={s} color={c} />;
    case 'Ticket': return <Ticket size={s} color={c} />;
    case 'CreditCard': return <CreditCard size={s} color={c} />;
    case 'HelpCircle': return <HelpCircle size={s} color={c} />;
    case 'UserPlus': return <UserPlus size={s} color={c} />;
    case 'LogIn': return <LogIn size={s} color={c} />;
    case 'LogOut': return <LogOut size={s} color={c} />;
    case 'Moon': return <Moon size={s} color={c} />;
    case 'Shirt': return <Shirt size={s} color={c} />;
    case 'Flame': return <Flame size={s} color={c} />;
    case 'DollarSign': return <DollarSign size={s} color={c} />;
    case 'BarChart2': return <BarChart2 size={s} color={c} />;
    case 'Wrench': return <Wrench size={s} color={c} />;
    case 'Search': return <Search size={s} color={c} />;
    case 'LayoutGrid':
    default:
      return <LayoutGrid size={s} color={c} />;
  }
};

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

  // 60% Shortcut Config Drawer States
  const [showShortcutDrawer, setShowShortcutDrawer] = useState(false);
  const [selectedHrefs, setSelectedHrefs] = useState<string[]>([]);
  const [tempSelectedHrefs, setTempSelectedHrefs] = useState<string[]>([]);
  const [shortcutDrawerSearch, setShortcutDrawerSearch] = useState('');
  const [hasInitializedShortcuts, setHasInitializedShortcuts] = useState(false);

  // Frequency Tracking State
  const [frequencyMap, setFrequencyMap] = useState<Record<string, number>>({});

  // Feed states (Announcements & Birthdays)
  const [feed, setFeed] = useState<FeedData | null>(null);

  // Bookmarked Front Desk Reports
  const [bookmarkedReportIds, setBookmarkedReportIds] = useState<string[]>([]);

  const loadBookmarks = useCallback(() => {
    try {
      const stored = localStorage.getItem('anvieo_hotel_favorite_reports');
      if (stored) {
        setBookmarkedReportIds(JSON.parse(stored));
      } else {
        const defaults = ['6', '5', '3', '4', '20', '29'];
        setBookmarkedReportIds(defaults);
      }
    } catch {
      setBookmarkedReportIds(['6', '5', '3', '4', '20', '29']);
    }
  }, []);

  useEffect(() => {
    loadBookmarks();

    const handleStorageChange = (e?: StorageEvent | Event) => {
      if (e && 'key' in e && e.key && e.key !== 'anvieo_hotel_favorite_reports') {
        return;
      }
      loadBookmarks();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('favorite_reports_changed', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('favorite_reports_changed', handleStorageChange);
    };
  }, [loadBookmarks]);

  const bookmarkedReports = useMemo(() => {
    return bookmarkedReportIds
      .map(id => ALL_HOTEL_REPORTS.find(r => r.id === id || r.code === id))
      .filter(Boolean) as ReportDefinition[];
  }, [bookmarkedReportIds]);

  const handleToggleBookmark = (reportId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const updated = bookmarkedReportIds.filter(id => id !== reportId);
    setBookmarkedReportIds(updated);
    try {
      localStorage.setItem('anvieo_hotel_favorite_reports', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('favorite_reports_changed', { detail: updated }));
    } catch {}
  };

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

  // 2. Fetch Announcements & Birthdays
  const fetchFeed = useCallback(async () => {
    try {
      const res = await api.get('/workspace/dashboard-feed?page=1&page_size=10');
      setFeed(res);
    } catch {}
  }, []);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  // 3. Extract all accessible menus grouped by module
  const { allModuleGroups, allFlatMenus } = useMemo(() => {
    const adminActive = isUserAdmin || isPrimaryContact || (typeof window !== 'undefined' && Boolean((window as any).__erp_is_admin));
    const menuRoutes = new Set<string>();

    const harvestRoutes = (items: any[]) => {
      for (const it of items) {
        if (it.href) menuRoutes.add(it.href);
        if (it.subItems) harvestRoutes(it.subItems);
      }
    };
    harvestRoutes(configMenu);

    const groups: ModuleMenuGroup[] = [];
    const flatList: ShortcutItem[] = [];
    const seenHrefs = new Set<string>();

    for (const rootItem of configMenu) {
      const rawModuleId = rootItem._module_id || rootItem.id || rootItem.title?.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'modul';
      const moduleName = rootItem.title || 'Modul';
      const moduleColor = getModuleColor(rawModuleId, moduleName);
      const moduleIcon = rootItem.icon || 'LayoutGrid';

      const groupItems: ShortcutItem[] = [];

      const collectLeaves = (items: any[]) => {
        for (const item of items) {
          if (item.href && item.href !== '/dashboard' && !seenHrefs.has(item.href)) {
            const hasAccess = adminActive || menuRoutes.has(item.href) || hasPermission(item.href, 'read');
            if (hasAccess) {
              seenHrefs.add(item.href);
              const vibrant = getItemVibrantColor(item.title || item.name || '', item.icon || moduleIcon, moduleName);
              const scItem: ShortcutItem = {
                id: `${rawModuleId}-${item.href}`,
                title: item.title || item.name || 'Menu',
                href: item.href,
                iconName: item.icon || moduleIcon || 'LayoutGrid',
                moduleId: rawModuleId,
                moduleName: moduleName,
                color: vibrant.color,
                bg: vibrant.bg,
              };
              groupItems.push(scItem);
              flatList.push(scItem);
            }
          }
          if (item.subItems && Array.isArray(item.subItems)) {
            collectLeaves(item.subItems);
          }
        }
      };

      if (rootItem.subItems && Array.isArray(rootItem.subItems)) {
        collectLeaves(rootItem.subItems);
      } else if (rootItem.href && rootItem.href !== '/dashboard') {
        const hasAccess = adminActive || menuRoutes.has(rootItem.href) || hasPermission(rootItem.href, 'read');
        if (hasAccess && !seenHrefs.has(rootItem.href)) {
          seenHrefs.add(rootItem.href);
          const vibrant = getItemVibrantColor(rootItem.title || rootItem.name || '', rootItem.icon || moduleIcon, moduleName);
          const scItem: ShortcutItem = {
            id: `${rawModuleId}-${rootItem.href}`,
            title: rootItem.title || rootItem.name || 'Menu',
            href: rootItem.href,
            iconName: rootItem.icon || 'LayoutGrid',
            moduleId: rawModuleId,
            moduleName: moduleName,
            color: vibrant.color,
            bg: vibrant.bg,
          };
          groupItems.push(scItem);
          flatList.push(scItem);
        }
      }

      if (groupItems.length > 0) {
        groups.push({
          moduleId: rawModuleId,
          moduleName: moduleName,
          color: moduleColor,
          iconName: moduleIcon,
          items: groupItems,
        });
      }
    }

    return { allModuleGroups: groups, allFlatMenus: flatList };
  }, [configMenu, isUserAdmin, isPrimaryContact, hasPermission]);

  // Keys for localStorage (tenant & user isolated)
  const storagePrefix = useMemo(() => {
    const u = userName ? userName.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'user';
    const t = tenantName ? tenantName.toLowerCase().replace(/[^a-z0-9]/g, '_') : 'tenant';
    return `anvieo_${t}_${u}`;
  }, [tenantName, userName]);

  // Initialize selected shortcuts & frequency from localStorage
  useEffect(() => {
    if (typeof window === 'undefined' || allFlatMenus.length === 0 || hasInitializedShortcuts) return;

    const shortcutsKey = `${storagePrefix}_shortcuts`;
    const freqKey = `${storagePrefix}_frequency`;

    try {
      const rawShortcuts = localStorage.getItem(shortcutsKey);
      if (rawShortcuts) {
        const parsed = JSON.parse(rawShortcuts);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSelectedHrefs(parsed);
        } else {
          // Default selection if empty array saved
          setSelectedHrefs(allFlatMenus.slice(0, 10).map(m => m.href));
        }
      } else {
        // Smart starter shortcuts (first 10 across modules)
        const defaults = allFlatMenus.slice(0, 10).map(m => m.href);
        setSelectedHrefs(defaults);
        localStorage.setItem(shortcutsKey, JSON.stringify(defaults));
      }
    } catch {}

    try {
      const rawFreq = localStorage.getItem(freqKey);
      if (rawFreq) {
        setFrequencyMap(JSON.parse(rawFreq));
      }
    } catch {}

    setHasInitializedShortcuts(true);
  }, [allFlatMenus, storagePrefix, hasInitializedShortcuts]);

  // Handle click on shortcut item (updates frequency & navigates)
  const handleShortcutClick = (item: ShortcutItem) => {
    try {
      const freqKey = `${storagePrefix}_frequency`;
      const currentCount = frequencyMap[item.href] || 0;
      const updatedMap = { ...frequencyMap, [item.href]: currentCount + 1 };
      setFrequencyMap(updatedMap);
      localStorage.setItem(freqKey, JSON.stringify(updatedMap));
    } catch {}
    router.push(item.href);
  };

  // Open 60% Shortcut Config Drawer
  const openShortcutDrawer = () => {
    setTempSelectedHrefs([...selectedHrefs]);
    setShortcutDrawerSearch('');
    setShowShortcutDrawer(true);
  };

  // Toggle single item in drawer
  const toggleTempHref = (href: string) => {
    setTempSelectedHrefs(prev => {
      if (prev.includes(href)) return prev.filter(h => h !== href);
      return [...prev, href];
    });
  };

  // Toggle all items in a module
  const toggleModuleHrefs = (group: ModuleMenuGroup) => {
    const groupHrefs = group.items.map(it => it.href);
    const allSelected = groupHrefs.every(h => tempSelectedHrefs.includes(h));
    if (allSelected) {
      setTempSelectedHrefs(prev => prev.filter(h => !groupHrefs.includes(h)));
    } else {
      setTempSelectedHrefs(prev => Array.from(new Set([...prev, ...groupHrefs])));
    }
  };

  // Save shortcuts from drawer to localStorage
  const saveShortcuts = () => {
    setSelectedHrefs(tempSelectedHrefs);
    try {
      const shortcutsKey = `${storagePrefix}_shortcuts`;
      localStorage.setItem(shortcutsKey, JSON.stringify(tempSelectedHrefs));
    } catch {}
    setShowShortcutDrawer(false);
  };

  // Menu yang Sering Dibuka: MAKSIMAL 5 MENU, DIURUTKAN DARI YANG PALING SERING DI BUKA
  const frequentlyOpenedMenus = useMemo(() => {
    if (allFlatMenus.length === 0) return [];

    const mapped = allFlatMenus.map(item => ({
      ...item,
      count: frequencyMap[item.href] || 0
    }));

    // Filter items that have at least 1 visit, sorted descending
    const visited = mapped
      .filter(item => item.count > 0)
      .sort((a, b) => b.count - a.count);

    if (visited.length >= 5) {
      return visited.slice(0, 5);
    }

    // Fill remaining up to 5 from selected shortcuts
    const visitedHrefs = new Set(visited.map(v => v.href));
    const padShortcuts = mapped
      .filter(item => !visitedHrefs.has(item.href) && selectedHrefs.includes(item.href))
      .slice(0, 5 - visited.length);

    const merged = [...visited, ...padShortcuts];
    if (merged.length < 5) {
      const mergedHrefs = new Set(merged.map(m => m.href));
      const more = mapped.filter(item => !mergedHrefs.has(item.href)).slice(0, 5 - merged.length);
      return [...merged, ...more].slice(0, 5);
    }

    return merged.slice(0, 5);
  }, [allFlatMenus, frequencyMap, selectedHrefs]);

  // Grouped shortcuts per module:
  // "menu tampilkan per modul dan menu yang di buat shortcut nya,
  // jika di modul itu tidak ada menu yang di buat shortcut nya maka modul tidak perlu muncul"
  const selectedModuleGroups = useMemo(() => {
    const selectedSet = new Set(selectedHrefs);

    return allModuleGroups
      .map(group => {
        const activeItems = group.items.filter(item => selectedSet.has(item.href));
        return {
          ...group,
          items: activeItems
        };
      })
      .filter(group => group.items.length > 0);
  }, [allModuleGroups, selectedHrefs]);

  // Total count of active selected shortcuts
  const totalSelectedCount = useMemo(() => {
    return selectedModuleGroups.reduce((acc, g) => acc + g.items.length, 0);
  }, [selectedModuleGroups]);

  const displayedModuleGroups = selectedModuleGroups;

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
        <div>
          <div className="erp-topbar-title">
            <span>{greeting}, {userName}</span>
          </div>
          <div className="erp-topbar-sub">
            {tenantName ? `${tenantName} · ` : ''}Portal Dashboard Multi-Modul · {currentDateStr}
          </div>
        </div>

        {/* Topbar Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Refresh Button (Icon Only) */}
          <button
            type="button"
            className="erp-btn"
            style={{
              width: 32,
              height: 32,
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 6
            }}
            onClick={() => {
              fetchConfig();
              fetchFeed();
            }}
            title="Muat Ulang Data"
          >
            <RefreshCw size={14} />
          </button>

          {/* Settings button */}
          <button
            type="button"
            className="erp-btn"
            style={{
              height: 32,
              padding: '0 12px',
              fontSize: 12,
              background: 'var(--surface-hover)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6
            }}
            onClick={openShortcutDrawer}
            title="Pilih dan Atur Tombol Shortcut Menu"
          >
            <Settings size={14} />
            <span>Atur Shortcut</span>
          </button>
        </div>
      </div>

      {/* 2. SPLIT INDEPENDENT SCROLLING COLUMNS */}
      <div className={scStyles.dashboardBody}>
        {/* ════════ LEFT COLUMN: SHORTCUTS BY MODULE (SCROLLS INDEPENDENTLY) ════════ */}
        <div className={scStyles.leftScrollColumn}>
            
            {/* ── A. MENU YANG SERING DIBUKA (MAKSIMAL 5 MENU - ICON ATAS, NAMA BAWAH) ── */}
            {frequentlyOpenedMenus.length > 0 && (
              <div className={scStyles.frequentCard}>
                <div className={scStyles.frequentHeader}>
                  <div className={scStyles.frequentTitle}>
                    <Flame size={16} color="#f97316" />
                    <span>Menu yang Sering Dibuka</span>
                  </div>
                  <span className="chip" style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                    Top 5 Sering Dikunjungi
                  </span>
                </div>

                <div className={scStyles.frequentGrid}>
                  {frequentlyOpenedMenus.map((item) => (
                    <div
                      key={`freq-${item.id}`}
                      className={scStyles.frequentTile}
                      onClick={() => handleShortcutClick(item)}
                      title={item.title}
                    >
                      <div
                        className={scStyles.frequentIconBox}
                        style={{ background: item.bg, color: item.color }}
                      >
                        {renderMenuIcon(item.iconName, item.color, 22)}
                      </div>
                      <div className={scStyles.frequentName}>
                        {item.title}
                      </div>
                      <div className={scStyles.frequentCount}>
                        {item.count && item.count > 0 ? `${item.count}x dibuka` : item.moduleName}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── B. TOMBOL SHORTCUT PER MODUL (GROUP TANPA ICON, ICON BERWARNA, NAMA DI BAWAH) ── */}
            {configLoading || permLoading ? (
              <div className="erp-card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-sub)', fontSize: 12 }}>
                <RefreshCw size={18} className="animate-spin" style={{ margin: '0 auto 8px', display: 'block' }} />
                <span>Memuat shortcut dashboard...</span>
              </div>
            ) : displayedModuleGroups.length === 0 ? (
              <div className="erp-card" style={{ padding: 40, textAlign: 'center', border: '1px dashed var(--border)' }}>
                <LayoutGrid size={32} color="var(--text-faint)" style={{ margin: '0 auto 10px', display: 'block' }} />
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                  {totalSelectedCount === 0 ? 'Belum Ada Shortcut Dipilih' : 'Tidak Ada Shortcut'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                  {totalSelectedCount === 0
                    ? 'Pilih menu yang sering Anda gunakan untuk dimunculkan per modul di dashboard.'
                    : 'Belum ada menu shortcut yang dipilih.'}
                </div>
                {totalSelectedCount === 0 && (
                  <button
                    className="erp-btn erp-btn-primary"
                    style={{ height: 32, marginTop: 14, padding: '0 16px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={openShortcutDrawer}
                  >
                    <span>Pilih Menu Shortcut Sekarang</span>
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {displayedModuleGroups.map(group => (
                  <div key={group.moduleId} className="erp-card" style={{ padding: '14px 16px' }}>
                    {/* Header Modul (TANPA ICON GROUP) */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 14,
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--border)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                          {group.moduleName}
                        </span>
                        <span
                          className="chip"
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            color: group.color,
                            background: `${group.color}15`
                          }}
                        >
                          {group.items.length} shortcut
                        </span>
                      </div>
                    </div>

                    {/* Tombol Shortcut (Vertical: Icon Berwarna di Atas, Nama di Bawah) */}
                    <div className={scStyles.shortcutGrid}>
                      {group.items.map(item => (
                        <div
                          key={item.id}
                          onClick={() => handleShortcutClick(item)}
                          className={scStyles.shortcutCard}
                          title={item.title}
                        >
                          <div
                            className={scStyles.shortcutIconBox}
                            style={{ background: item.bg, color: item.color }}
                          >
                            {renderMenuIcon(item.iconName, item.color, 22)}
                          </div>

                          <div className={scStyles.shortcutTitle}>
                            {item.title}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Upcoming Birthdays Section (if available) */}
            {feed && feed.birthdays && feed.birthdays.length > 0 && (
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

        {/* ════════ RIGHT COLUMN: BOOKMARKED FRONT DESK REPORTS & ANNOUNCEMENTS (SCROLLS INDEPENDENTLY) ════════ */}
        <div className={scStyles.rightScrollColumn}>
          {/* ── A. BOOKMARK LAPORAN FRONT DESK ── */}
          <div className={scStyles.bookmarkCard}>
            <div className={scStyles.bookmarkHeader}>
              <div className={scStyles.bookmarkTitleWrap}>
                <span className={scStyles.bookmarkTitle}>Bookmark Laporan Front Desk</span>
                <span className={scStyles.bookmarkCountBadge}>{bookmarkedReports.length}</span>
              </div>
            </div>

            {bookmarkedReports.length === 0 ? (
              <div className={scStyles.bookmarkEmptyState}>
                <div className={scStyles.bookmarkEmptyTitle}>Belum Ada Bookmark Laporan</div>
                <div className={scStyles.bookmarkEmptyDesc}>
                  Beri tanda bintang (⭐) pada laporan di menu Front Desk untuk menampilkan tautan langsung di kolom ini.
                </div>
              </div>
            ) : (
              <div className={scStyles.bookmarkList}>
                {bookmarkedReports.map(rep => {
                  const targetHref = `/hotel/reports?category=${rep.categoryId}&report=${rep.code}`;
                  return (
                    <Link
                      key={`bookmark-${rep.id}`}
                      href={targetHref}
                      className={scStyles.bookmarkItem}
                      title={`Buka laporan: ${rep.name}`}
                    >
                      <div className={scStyles.bookmarkItemLeft}>
                        <FileText size={16} className={scStyles.bookmarkFlatIcon} />
                        <div className={scStyles.bookmarkItemContent}>
                          <span className={scStyles.bookmarkItemName}>{rep.name}</span>
                          <div className={scStyles.bookmarkItemMeta}>
                            <span className={scStyles.bookmarkCategoryChip}>{rep.categoryName}</span>
                          </div>
                        </div>
                      </div>
                      <div className={scStyles.bookmarkItemActions}>
                        <button
                          type="button"
                          className={scStyles.bookmarkStarAction}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleToggleBookmark(rep.id, e);
                          }}
                          title="Hapus bookmark"
                        >
                          <Star size={15} fill="#f59e0b" color="#f59e0b" />
                        </button>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── B. PENGUMUMAN (Feed Announcements) ── */}
          {feed && feed.announcements && feed.announcements.length > 0 && (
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
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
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
        </div>
      </div>

      {/* ── 3. 60% RIGHT SLIDER DRAWER: SHORTCUT MENU SELECTION ── */}
      {showShortcutDrawer && (
        <>
          <div className={scStyles.drawerBackdrop} onClick={() => setShowShortcutDrawer(false)} />
          <div className={scStyles.drawer}>
            {/* Drawer Header */}
            <div className={scStyles.drawerHeader}>
              <div className={scStyles.drawerTitleWrap}>
                <div className={scStyles.drawerTitle}>
                  <Settings size={18} color="var(--brand)" />
                  <span>Pengaturan Tombol Shortcut Dashboard</span>
                </div>
                <div className={scStyles.drawerSub}>
                  Pilih menu-menu dari modul yang memiliki izin akses untuk dijadikan tombol shortcut.
                </div>
              </div>

              <button
                type="button"
                className={scStyles.closeBtn}
                onClick={() => setShowShortcutDrawer(false)}
                title="Tutup Form Slider"
              >
                <X size={15} />
              </button>
            </div>

            {/* Search & Bulk Action Bar */}
            <div className={scStyles.drawerFilterBar}>
              <div className={scStyles.searchWrap}>
                <Search size={14} className={scStyles.searchIcon} />
                <input
                  type="text"
                  className={scStyles.searchInput}
                  placeholder="Cari nama menu atau nama modul..."
                  value={shortcutDrawerSearch}
                  onChange={e => setShortcutDrawerSearch(e.target.value)}
                />
                {shortcutDrawerSearch && (
                  <button
                    type="button"
                    className={scStyles.clearSearchBtn}
                    onClick={() => setShortcutDrawerSearch('')}
                  >
                    &times;
                  </button>
                )}
              </div>

              <div className={scStyles.drawerQuickActions}>
                <button
                  type="button"
                  className={scStyles.quickActionBtn}
                  onClick={() => setTempSelectedHrefs(allFlatMenus.map(m => m.href))}
                >
                  Pilih Semua
                </button>
                <button
                  type="button"
                  className={scStyles.quickActionBtn}
                  onClick={() => setTempSelectedHrefs([])}
                >
                  Kosongkan
                </button>
                <button
                  type="button"
                  className={scStyles.quickActionBtn}
                  onClick={() => setTempSelectedHrefs(allFlatMenus.slice(0, 10).map(m => m.href))}
                >
                  Reset Default
                </button>
              </div>
            </div>

            {/* Scrollable Module-Grouped Menus */}
            <div className={scStyles.drawerBody}>
              {allModuleGroups
                .map(group => {
                  const filteredItems = group.items.filter(it => {
                    if (!shortcutDrawerSearch.trim()) return true;
                    const q = shortcutDrawerSearch.toLowerCase();
                    return it.title.toLowerCase().includes(q) || it.moduleName.toLowerCase().includes(q) || it.href.toLowerCase().includes(q);
                  });
                  return { ...group, items: filteredItems };
                })
                .filter(group => group.items.length > 0)
                .map(group => {
                  const groupHrefs = group.items.map(it => it.href);
                  const selectedInGroup = groupHrefs.filter(h => tempSelectedHrefs.includes(h)).length;
                  const isAllSelected = selectedInGroup === groupHrefs.length && groupHrefs.length > 0;

                  return (
                    <div key={group.moduleId} className={scStyles.moduleGroup}>
                      <div className={scStyles.moduleGroupHeader}>
                        <div className={scStyles.moduleGroupTitle}>
                          <div
                            className={scStyles.moduleIconBox}
                            style={{ background: `${group.color}20`, color: group.color }}
                          >
                            {renderMenuIcon(group.iconName, group.color, 14)}
                          </div>
                          <span>{group.moduleName}</span>
                          <span className="chip" style={{ fontSize: 10 }}>
                            {selectedInGroup} / {group.items.length} dipilih
                          </span>
                        </div>

                        <button
                          type="button"
                          className={scStyles.quickActionBtn}
                          onClick={() => toggleModuleHrefs(group)}
                          style={{ fontSize: 10.5, padding: '3px 8px' }}
                        >
                          {isAllSelected ? 'Batal Pilih Modul' : 'Pilih Semua Modul Ini'}
                        </button>
                      </div>

                      <div className={scStyles.menuSelectGrid}>
                        {group.items.map(item => {
                          const isSelected = tempSelectedHrefs.includes(item.href);
                          return (
                            <div
                              key={item.id}
                              className={`${scStyles.menuSelectItem} ${isSelected ? scStyles.menuSelectItemActive : ''}`}
                              onClick={() => toggleTempHref(item.href)}
                              title={item.title}
                            >
                              <div className={scStyles.checkboxCustom}>
                                {isSelected && <Check size={12} strokeWidth={3} />}
                              </div>

                              <div
                                style={{
                                  width: 32,
                                  height: 32,
                                  borderRadius: 8,
                                  background: item.bg,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}
                              >
                                {renderMenuIcon(item.iconName, item.color, 16)}
                              </div>

                              <div className={scStyles.menuItemInfo}>
                                <div className={scStyles.menuItemTitle}>{item.title}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Sticky Drawer Footer */}
            <div className={scStyles.drawerFooter}>
              <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                <strong>{tempSelectedHrefs.length}</strong> menu terpilih sebagai shortcut
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className={scStyles.cancelBtn}
                  onClick={() => setShowShortcutDrawer(false)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className={scStyles.saveBtn}
                  onClick={saveShortcuts}
                >
                  <Check size={14} />
                  <span>Simpan Shortcut</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
