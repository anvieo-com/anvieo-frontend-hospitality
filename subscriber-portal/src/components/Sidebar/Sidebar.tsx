'use client';

import React, { useState, useEffect, useMemo, useCallback, Suspense } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  Home, Clock, Search, User, UserPlus, Award, BarChart2, Briefcase, ShieldCheck, ShoppingBag, Package, Truck, FileText, LayoutGrid, Video, Activity, FolderClosed, FolderOpen, Warehouse,
  Users, Wallet, Settings, ChevronDown, ChevronRight, MessageSquare, Wrench, Bell, X, Box, Building2, Calendar, Database, Globe, Heart, Layers, Map, Monitor, PieChart, Shield, Star, Zap,
  ShoppingCart, Target, Handshake, Megaphone, Ticket, RotateCcw, CreditCard, PiggyBank, FileQuestion, HelpCircle, Puzzle, History,
  LogIn, LogOut, BedDouble, AlertTriangle, Moon
} from 'lucide-react';
import styles from './Sidebar.module.css';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper } from '@/lib/cookieHelper';
import { useLayout } from '@/components/LayoutProvider';
import { usePermission } from '@/components/PermissionProvider';
import { useBadge } from '@/components/BadgeProvider';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useTheme } from '@/components/ThemeProvider';

// Badge counts cache
const badgeCounts: Record<string, number> = {};

// Icon colors for dark mode — each icon gets a distinct color
const darkIconColors: Record<string, string> = {
  Home: '#60a5fa', Package: '#fb923c', Truck: '#22d3ee', Users: '#34d399',
  Wallet: '#a78bfa', BarChart2: '#f472b6', Settings: '#94a3b8', LayoutGrid: '#60a5fa',
  FileText: '#2dd4bf', Video: '#f87171', Activity: '#a3e635', Clock: '#fb7185',
  FolderClosed: '#fbbf24', FolderOpen: '#fbbf24', MessageSquare: '#a78bfa',
  Tool: '#fb923c', ShoppingBag: '#f472b6', Warehouse: '#fb923c', Box: '#818cf8',
  Building2: '#38bdf8', Calendar: '#a78bfa', Database: '#2dd4bf', Globe: '#60a5fa',
  Heart: '#f87171', Layers: '#a78bfa', Map: '#4ade80', Monitor: '#94a3b8',
  PieChart: '#fbbf24', Shield: '#34d399', Star: '#facc15', Zap: '#fbbf24',
  Award: '#fbbf24', Briefcase: '#818cf8', ShieldCheck: '#34d399', UserPlus: '#60a5fa',
  Bell: '#fbbf24', Wrench: '#fb923c', ShoppingCart: '#4ade80', Target: '#f87171',
  Handshake: '#a78bfa', Megaphone: '#f472b6', Ticket: '#fbbf24', CreditCard: '#34d399',
  HelpCircle: '#38bdf8', User: '#a78bfa', History: '#fb7185', Receipt: '#2dd4bf',
  Lock: '#94a3b8', ClipboardCheck: '#2dd4bf',
  LogIn: '#10b981', LogOut: '#f43f5e', BedDouble: '#6366f1', AlertTriangle: '#f59e0b', Moon: '#818cf8'
};

const IconMap: Record<string, React.ReactNode> = {
  Home:        <Home size={15} />,
  Package:     <Package size={15} />,
  Truck:       <Truck size={15} />,
  Users:       <Users size={15} />,
  Wallet:      <Wallet size={15} />,
  BarChart2:   <BarChart2 size={15} />,
  Settings:    <Settings size={15} />,
  LayoutGrid:  <LayoutGrid size={15} />,
  FileText:    <FileText size={15} />,
  Video:       <Video size={15} />,
  Activity:    <Activity size={15} />,
  Clock:       <Clock size={15} />,
  FolderClosed:<FolderClosed size={15} />,
  FolderOpen:  <FolderOpen size={15} />,
  MessageSquare: <MessageSquare size={15} />,
  Tool:        <Wrench size={15} />,
  ShoppingBag: <ShoppingBag size={15} />,
  Warehouse:   <Warehouse size={15} />,
  Box:         <Box size={15} />,
  Building2:   <Building2 size={15} />,
  Calendar:    <Calendar size={15} />,
  Database:    <Database size={15} />,
  Globe:       <Globe size={15} />,
  Heart:       <Heart size={15} />,
  Layers:      <Layers size={15} />,
  Map:         <Map size={15} />,
  Monitor:     <Monitor size={15} />,
  PieChart:    <PieChart size={15} />,
  Shield:      <Shield size={15} />,
  Star:        <Star size={15} />,
  Zap:         <Zap size={15} />,
  Award:       <Award size={15} />,
  Briefcase:   <Briefcase size={15} />,
  ShieldCheck: <ShieldCheck size={15} />,
  UserPlus:    <UserPlus size={15} />,
  Bell:        <Bell size={15} />,
  Wrench:      <Wrench size={15} />,
  ShoppingCart: <ShoppingCart size={15} />,
  Target:      <Target size={15} />,
  Handshake:   <Handshake size={15} />,
  Megaphone:   <Megaphone size={15} />,
  Ticket:      <Ticket size={15} />,
  CreditCard:  <CreditCard size={15} />,
  HelpCircle:  <HelpCircle size={15} />,
  User:        <User size={15} />,
  History:     <History size={15} />,
  Receipt:     <FileText size={15} />,
  Lock:        <Settings size={15} />,
  ClipboardCheck: <FileText size={15} />,
  LogIn:       <LogIn size={15} />,
  LogOut:      <LogOut size={15} />,
  BedDouble:   <BedDouble size={15} />,
  AlertTriangle: <AlertTriangle size={15} />,
  Moon:        <Moon size={15} />,
};

const isUrlActive = (itemUrl?: string, currentFullUrl?: string, currentPathname?: string) => {
  if (!itemUrl || !currentFullUrl) return false;
  if (itemUrl.includes('?')) {
    return itemUrl === currentFullUrl;
  }
  return (currentPathname || currentFullUrl.split('?')[0]) === itemUrl;
};

const hasActiveDescendant = (item: any, currentFullUrl: string, currentPathname: string): boolean => {
  if (!item) return false;
  if (isUrlActive(item.href, currentFullUrl, currentPathname)) return true;
  if (!item.subItems || item.subItems.length === 0) return false;
  return item.subItems.some((sub: any) => 
    isUrlActive(sub.href, currentFullUrl, currentPathname) || hasActiveDescendant(sub, currentFullUrl, currentPathname)
  );
};

// Check if user has permission for any sub-item in a menu tree
const hasAnyPermission = (item: any, hasPermission: (path: string) => boolean): boolean => {
  // If item has href, check permission for that path
  if (item.href) {
    return hasPermission(item.href);
  }
  
  // If item has subItems, check recursively
  if (item.subItems && item.subItems.length > 0) {
    return item.subItems.some((sub: any) => hasAnyPermission(sub, hasPermission));
  }
  
  // If no href and no subItems (divider/header), show it
  return true;
};

// Filter menu tree based on permissions
const filterMenuByPermissions = (items: any[], hasPermission: (path: string) => boolean): any[] => {
  return items.reduce((acc: any[], item: any) => {
    // Public items bypass permission checks
    if (item.isPublic) {
      acc.push(item);
      return acc;
    }
    // If has subItems, filter recursively
    if (item.subItems && item.subItems.length > 0) {
      const filteredSubs = filterMenuByPermissions(item.subItems, hasPermission);
      // Only include parent if it has visible children
      if (filteredSubs.length > 0) {
        acc.push({ ...item, subItems: filteredSubs });
      }
    } else if (item.href) {
      // Leaf item - check permission
      if (hasPermission(item.href)) {
        acc.push(item);
      }
    } else {
      // No href, no subItems (divider/header) - include it
      acc.push(item);
    }
    return acc;
  }, []);
};

const NavItem = ({ 
  item, 
  level = 0, 
  badgeCount, 
  getBadgeCount,
  currentFullUrl,
  currentPathname
}: { 
  item: any, 
  level?: number, 
  badgeCount?: number, 
  getBadgeCount?: (item: any) => number | undefined,
  currentFullUrl: string,
  currentPathname: string
}) => {
  const { sidebarCollapsed } = useLayout();
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  
  const hasSubItems = item.subItems && item.subItems.length > 0;
  const isActive = isUrlActive(item.href, currentFullUrl, currentPathname);

  // Calculate effective badge: direct match + recursive sum from all descendants
  const effectiveBadge = useMemo(() => {
    if (badgeCount && badgeCount > 0) return badgeCount;
    if (!hasSubItems || !getBadgeCount) return badgeCount;
    let total = 0;
    const countBadges = (items: any[]) => {
      items.forEach(sub => {
        const c = getBadgeCount(sub);
        if (c) total += c;
        if (sub.subItems) countBadges(sub.subItems);
      });
    };
    countBadges(item.subItems);
    return total > 0 ? total : badgeCount;
  }, [badgeCount, item, hasSubItems, getBadgeCount]);

  const [isOpen, setIsOpen] = useState(() => {
    return hasActiveDescendant(item, currentFullUrl, currentPathname);
  });

  useEffect(() => {
    if (hasSubItems && currentPathname) {
      const isChildActive = hasActiveDescendant(item, currentFullUrl, currentPathname);
      if (isChildActive || isActive) {
        setIsOpen(true);
      } else if (level === 0) {
        setIsOpen(false);
      }
    }
  }, [currentPathname, currentFullUrl, item.href, hasSubItems, level, isActive]);

  useEffect(() => {
    if (item.isOpen !== undefined) {
      setIsOpen(item.isOpen);
    }
  }, [item.isOpen]);

  const handleClick = (e: React.MouseEvent) => {
    if (hasSubItems) {
      e.preventDefault();
      setIsOpen(!isOpen);
    }
  };

  // Handle section headers (non-clickable dividers with labels)
  if (item.isHeader) {
    return (
      <div style={{
        padding: '8px 16px 4px',
        marginLeft: level > 0 ? `${level * 12}px` : '0',
        fontSize: 10,
        fontWeight: 700,
        color: '#94a3b8',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        borderTop: level > 0 ? '1px solid #e2e8f0' : 'none',
        marginTop: level > 0 ? 4 : 0,
      }}>
        {item.title.replace(/[─]+/g, '').trim()}
      </div>
    );
  }

  // Level 0 module header (e.g., "Akuntansi", "Payroll", "Human Resource")
  const isModuleHeader = level === 0 && hasSubItems;

  // Level 1 group header (e.g., "Dashboard", "Transaksi", "Master Data", "Laporan")
  const isGroupHeader = level === 1 && hasSubItems && ['Dashboard', 'Transaksi', 'Master Data', 'Laporan'].includes(item.title);

  const groupIcons: Record<string, React.ReactNode> = {
    'Dashboard': <LayoutGrid size={13} />,
    'Transaksi': <Activity size={13} />,
    'Master Data': <Database size={13} />,
    'Laporan': <BarChart2 size={13} />,
  };

  // Sub-group icons by title — each gets a unique icon
  const subGroupIcons: Record<string, React.ReactNode> = {
    'Jurnal & Kas':        <Wallet size={14} />,
    'Piutang & Hutang':    <CreditCard size={14} />,
    'Saldo Awal':          <Layers size={14} />,
    'Akuntansi':           <FileText size={14} />,
    'Bank':                <Building2 size={14} />,
    'Periode':             <Calendar size={14} />,
    'Persetujuan':         <ShieldCheck size={14} />,
    'Nomor Dokumen':       <FileText size={14} />,
    'Keuangan':            <PieChart size={14} />,
    'Analisis':            <BarChart2 size={14} />,
    'Receivable & Payable':<CreditCard size={14} />,
    'Pajak':               <FileText size={14} />,
    'Audit':               <Shield size={14} />,
    'PPN':                 <FileText size={14} />,
    'PPh':                 <FileText size={14} />,
    'Pelaporan':           <BarChart2 size={14} />,
    'Karyawan':            <Users size={14} />,
    'Kehadiran':           <Clock size={14} />,
    'Pengajuan':           <FileText size={14} />,
    'Pelengkap':           <Box size={14} />,
    'Cuti & Absensi':      <Calendar size={14} />,
    'Keuangan Karyawan':   <Wallet size={14} />,
    'Cuti & Lembur':       <Clock size={14} />,
    'Proses Payroll':      <Activity size={14} />,
    'THR & Pesangon':      <Award size={14} />,
    'Variable Pay':        <Zap size={14} />,
    'Slip Gaji':           <FileText size={14} />,
    'Pencairan':           <CreditCard size={14} />,
    'Approval':            <ShieldCheck size={14} />,
    'Komponen & Grade':    <Layers size={14} />,
    'Struktur Gaji':       <Wallet size={14} />,
    'Pajak & BPJS':        <FileText size={14} />,
    'Tunjangan & Potongan':<Award size={14} />,
    'Bank & Format':       <Building2 size={14} />,
    'Payroll':             <CreditCard size={14} />,
    'THR & Transfer':      <Activity size={14} />,
    'Persediaan':          <Package size={14} />,
    'Proyek':              <Briefcase size={14} />,
    'Timesheet':           <Clock size={14} />,
    'Billing':             <CreditCard size={14} />,
    'Profitabilitas':      <PieChart size={14} />,
    // CRM Sub-groups
    'Leads':               <Users size={14} />,
    'Kontak & Perusahaan': <Building2 size={14} />,
    'Opportunities':       <Target size={14} />,
    'Aktivitas Sales':     <Clock size={14} />,
    'Quotations':          <FileText size={14} />,
    'Campaigns':           <Megaphone size={14} />,
    'Customer Support':    <Ticket size={14} />,
    'Budget Sales':        <Wallet size={14} />,
    'Organisasi Sales':    <Users size={14} />,
    'Konfigurasi CRM':     <Wrench size={14} />,
    'Pengaturan & Akses':  <ShieldCheck size={14} />,
    'Analisis Penjualan':  <BarChart2 size={14} />,
    'Laporan Pelanggan & Lead': <PieChart size={14} />,
    'Laporan Aktivitas & Quotation': <FileText size={14} />,
    'Laporan Marketing & Kampanye': <Megaphone size={14} />,
    'Laporan Target & Budget': <Wallet size={14} />,
    'Laporan Support Desk':<Ticket size={14} />,
  };

  // Resolve icon for any sub-group item
  const getSubGroupIcon = (title: string): React.ReactNode => {
    if (subGroupIcons[title]) return subGroupIcons[title];
    // Fallback: pick a unique icon based on title hash
    const fallbacks = [<FolderClosed key="f1" size={14} />, <Box key="f2" size={14} />, <Layers key="f3" size={14} />, <FileText key="f4" size={14} />];
    let hash = 0;
    for (let i = 0; i < title.length; i++) hash = ((hash << 5) - hash + title.charCodeAt(i)) | 0;
    return fallbacks[Math.abs(hash) % fallbacks.length];
  };

  const navItemClass = `${styles.navItem} ${isActive ? styles.active : ''} ${level > 0 ? styles.subItem : ''}`;
  const navItemStyle: React.CSSProperties = { paddingLeft: `${16 + (level * 12)}px` };

  // Module header style
  if (isModuleHeader) {
    navItemStyle.fontWeight = 700;
    navItemStyle.fontSize = 13;
    navItemStyle.color = isDark ? '#f1f5f9' : '#0f172a';
    navItemStyle.marginTop = 4;
    navItemStyle.marginBottom = 2;
  }

  // Group header style
  if (isGroupHeader) {
    navItemStyle.fontWeight = 600;
    navItemStyle.fontSize = 11.5;
    navItemStyle.color = isDark ? '#e2e8f0' : '#334155';
    navItemStyle.marginTop = 2;
    navItemStyle.marginBottom = 1;
  }

  // Resolve icon color based on theme
  const iconColor = (iconName?: string) => {
    if (isActive) return isDark ? '#60a5fa' : '#2563eb';
    if (isDark && iconName && darkIconColors[iconName]) return darkIconColors[iconName];
    return '#94a3b8';
  };

  const content = (
    <>
      <div className={styles.navItemLeft} style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start', padding: sidebarCollapsed ? '0' : '' }}>
        {/* Module header: icon from manifest. Group: unique icon. Sub-group: unique icon. Leaf: bullet dot */}
        {isModuleHeader ? (
          <span className={styles.icon} style={{ margin: sidebarCollapsed ? '0' : '', color: iconColor(item.icon) }}>
            {item.icon ? (IconMap[item.icon] || <Box size={15} />) : <Box size={15} />}
          </span>
        ) : isGroupHeader ? (
          <span className={styles.icon} style={{ margin: sidebarCollapsed ? '0' : '', color: isActive ? (isDark ? '#60a5fa' : '#2563eb') : (isDark ? '#94a3b8' : '#94a3b8') }}>{groupIcons[item.title]}</span>
        ) : !isModuleHeader && hasSubItems ? (
          <span className={styles.icon} style={{ margin: sidebarCollapsed ? '0' : '', color: isActive ? (isDark ? '#60a5fa' : '#2563eb') : (isDark ? '#94a3b8' : '#94a3b8') }}>
            {getSubGroupIcon(item.title)}
          </span>
        ) : !isModuleHeader && !hasSubItems && level > 0 && !sidebarCollapsed ? (
          <span className={styles.bullet} />
        ) : null}
        {!sidebarCollapsed && (
          <span className={styles.title} style={isModuleHeader ? { fontWeight: 700, color: isDark ? '#f1f5f9' : '#0f172a', fontSize: 13 } : isGroupHeader ? { fontWeight: 600, color: isDark ? '#e2e8f0' : '#334155', fontSize: 11.5 } : undefined}>
            {item.title}
          </span>
        )}
      </div>
      
      {!sidebarCollapsed && effectiveBadge && effectiveBadge > 0 && (
        <span style={{
          background: level === 0 ? '#ef4444' : '#94a3b8',
          color: 'white',
          fontSize: 10,
          fontWeight: 700,
          padding: '1px 6px',
          borderRadius: 10,
          minWidth: 18,
          textAlign: 'center',
          lineHeight: '16px'
        }}>
          {effectiveBadge > 99 ? '99+' : effectiveBadge}
        </span>
      )}
      
      {hasSubItems && !sidebarCollapsed && (
        <span className={styles.chevron}>
          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </span>
      )}
    </>
  );

  return (
    <div className={styles.navItemWrapper}>
      {item.dividerBefore && <div className={styles.divider} />}
      
      {!hasSubItems && item.href ? (
        item.targetBlank ? (
          <a 
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className={navItemClass}
            style={navItemStyle}
          >
            {content}
          </a>
        ) : (
          <Link 
            href={item.href}
            className={navItemClass}
            style={navItemStyle}
            scroll={false}
            onClick={() => {
              if (item.href && item.href.includes('/hotel/stay-view')) {
                window.dispatchEvent(new CustomEvent('collapse-sidebar'));
              }
              if (item.href && item.href.includes('/hotel/configuration/options')) {
                const tabMatch = item.href.match(/tab=([^&]+)/);
                const tab = tabMatch ? tabMatch[1] : 'general';
                window.dispatchEvent(new CustomEvent('hotel:options:tabchange', { detail: tab }));
              }
            }}
          >
            {content}
          </Link>
        )
      ) : (
        <div 
          className={navItemClass}
          onClick={handleClick}
          style={navItemStyle}
        >
          {content}
        </div>
      )}

      {hasSubItems && isOpen && !sidebarCollapsed && (
        <div className={styles.subItemsContainer}>
          {item.subItems.map((sub: any, idx: number) => {
            const subBadge = getBadgeCount ? getBadgeCount(sub) : undefined;
            return (
              <NavItem 
                key={idx} 
                item={sub} 
                level={level + 1} 
                badgeCount={subBadge} 
                getBadgeCount={getBadgeCount} 
                currentFullUrl={currentFullUrl}
                currentPathname={currentPathname}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

const NavItemWithBadge = ({ 
  item, 
  level = 0, 
  getBadgeCount,
  currentFullUrl,
  currentPathname
}: { 
  item: any, 
  level?: number, 
  getBadgeCount: (item: any) => number | undefined,
  currentFullUrl: string,
  currentPathname: string
}) => {
  const badgeCount = getBadgeCount(item);
  const hasSubItems = item.subItems && item.subItems.length > 0;
  
  // Calculate total badge count from sub-items
  const totalBadgeCount = useMemo(() => {
    if (badgeCount) return badgeCount;
    if (!hasSubItems) return undefined;
    
    let total = 0;
    const countBadges = (items: any[]) => {
      items.forEach(sub => {
        const count = getBadgeCount(sub);
        if (count) total += count;
        if (sub.subItems) countBadges(sub.subItems);
      });
    };
    countBadges(item.subItems);
    return total > 0 ? total : undefined;
  }, [item, badgeCount, hasSubItems, getBadgeCount]);

  return (
    <NavItem 
      item={item} 
      level={level} 
      badgeCount={totalBadgeCount} 
      getBadgeCount={getBadgeCount} 
      currentFullUrl={currentFullUrl}
      currentPathname={currentPathname}
    />
  );
};

function SearchParamSidebarWatcher({ onChange }: { onChange: (fullUrl: string, tab: string) => void }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  useEffect(() => {
    const tab = searchParams.get('tab') || (pathname === '/hotel/configuration/options' ? 'general' : '');
    const search = searchParams.toString();
    const full = search ? `${pathname}?${search}` : pathname;
    onChange(full, tab);
  }, [searchParams, pathname, onChange]);
  return null;
}

function SidebarContent() {
  const { sidebarCollapsed } = useLayout();
  const pathname = usePathname();
  const [currentFullUrl, setCurrentFullUrl] = useState<string>(pathname);
  const [activeTabOverride, setActiveTabOverride] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState<boolean>(false);

  const handleSidebarScroll = useCallback((e: React.UIEvent<HTMLElement>) => {
    setIsScrolled(e.currentTarget.scrollTop > 2);
  }, []);

  const handleSearchChange = useCallback((fullUrl: string, tab: string) => {
    setCurrentFullUrl(fullUrl);
    if (tab) setActiveTabOverride(tab);
  }, []);

  useEffect(() => {
    const handleTabChange = (e: any) => {
      if (e.detail) {
        setActiveTabOverride(e.detail);
        if (pathname === '/hotel/configuration/options') {
          setCurrentFullUrl(`/hotel/configuration/options?tab=${e.detail}`);
        }
      }
    };
    window.addEventListener('hotel:options:tabchange', handleTabChange);
    return () => window.removeEventListener('hotel:options:tabchange', handleTabChange);
  }, [pathname]);

  useEffect(() => {
    setActiveTabOverride(null);
    setCurrentFullUrl(pathname);
  }, [pathname]);
  const { permissions, hasPermission, loading: permLoading } = usePermission();
  const [menuData, setMenuData] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPrimaryContact, setIsPrimaryContact] = useState(false);
  const { getBadgeCount } = useBadge();

  // WebSocket for real-time badge updates
  const [tenantId, setTenantId] = useState<string | null>(null);
  const { connected, on } = useWebSocket(tenantId);

  // Get tenant ID
  useEffect(() => {
    const fetchUser = async () => {
      if (!cookieHelper.get('auth_token')) return;
      try {
        const res = await api.get('/auth/me');
        if (res.tenant_id) setTenantId(res.tenant_id);
      } catch {}
    };
    fetchUser();
  }, []);

  // Listen for real-time updates
  useEffect(() => {
    if (!on) return;
    // Service module removed - no real-time listeners needed
    return () => {};
  }, [on]);

  useEffect(() => {
    const fetchMenu = async () => {
      if (!cookieHelper.get('auth_token')) {
        setIsLoading(false);
        return;
      }
      try {
        const data = await api.get('/workspace/config');
        setMenuData(data.menu || []);
        setIsPrimaryContact(data.user?.is_primary_contact || false);
      } catch (err: any) {
        if (!err?.message?.includes("Unauthorized") && !err?.message?.includes("Could not validate credentials")) {
          console.error("Failed to load menu", err);
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchMenu();
  }, []);

  // Filter menu based on permissions
  const permissionFilteredMenu = useMemo(() => {
    if (permLoading) return [];
    // Admin & Primary Contact sees all menus
    if ((window as any).__erp_is_admin || isPrimaryContact) return menuData;
    if (!permissions || permissions.length === 0) return menuData;
    // Filter menu items based on permission visibility
    return filterMenuByPermissions(menuData, (path: string) => {
      const menu = permissions.find(p => p.route === path);
      return menu?.is_visible || false;
    });
  }, [menuData, permissions, hasPermission, permLoading, isPrimaryContact]);

  // Filter by search
  const filteredMenu = useMemo(() => {
    if (!filter) return permissionFilteredMenu;
    
    const filterItems = (items: any[]): any[] => {
      return items.reduce((acc: any[], item: any) => {
        const matches = item.title.toLowerCase().includes(filter.toLowerCase());
        const filteredSubs = item.subItems ? filterItems(item.subItems) : [];
        
        if (matches || filteredSubs.length > 0) {
          acc.push({
            ...item,
            subItems: filteredSubs,
            isOpen: true 
          });
        }
        return acc;
      }, []);
    };
    
    return filterItems(permissionFilteredMenu);
  }, [permissionFilteredMenu, filter]);

  return (
    <aside
      className={`${styles.sidebar} ${isScrolled ? styles.scrolled : ''}`}
      onScroll={handleSidebarScroll}
    >
      <Suspense fallback={null}>
        <SearchParamSidebarWatcher onChange={handleSearchChange} />
      </Suspense>
      {!sidebarCollapsed && (
        <div className={styles.searchSection}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <div className={styles.sidebarSearch} style={{ flex: 1 }}>
              <Search size={14} className={styles.searchIcon} />
              <input 
                type="text" 
                placeholder="Filter menu..." 
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              {filter && (
                <button
                  onClick={() => setFilter('')}
                  style={{
                    position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', padding: 2,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#94a3b8', borderRadius: 4
                  }}
                  onMouseEnter={e => { e.currentTarget.style.color = '#475569'; }}
                  onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; }}
                  title="Hapus filter"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <nav className={styles.nav}>
        {isLoading || permLoading ? (
          <div className={styles.loading}>Memuat menu...</div>
        ) : filteredMenu.length > 0 ? (
          filteredMenu.map((item, index) => (
            <NavItemWithBadge 
              key={index} 
              item={item} 
              getBadgeCount={getBadgeCount} 
              currentFullUrl={currentFullUrl}
              currentPathname={pathname}
            />
          ))
        ) : (
          <div className={styles.noResults}>Menu tidak ditemukan</div>
        )}
      </nav>

      <div className={styles.sidebarFooter}>
        {isPrimaryContact && (
          <Link
            href="/marketplace"
            className={pathname === '/marketplace' ? `${styles.navItem} ${styles.active}` : styles.navItem}
            style={{ paddingLeft: '16px' }}
          >
            <div className={styles.navItemLeft} style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start', padding: sidebarCollapsed ? '0' : '' }}>
              <span className={styles.icon} style={{ margin: sidebarCollapsed ? '0' : '' }}>
                <Puzzle size={18} color="#8b5cf6" />
              </span>
              {!sidebarCollapsed && <span className={styles.title}>Marketplace</span>}
            </div>
          </Link>
        )}
        <Link
          href="/help"
          className={pathname === '/help' ? `${styles.navItem} ${styles.active}` : styles.navItem}
          style={{ paddingLeft: '16px' }}
        >
          <div className={styles.navItemLeft} style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start', padding: sidebarCollapsed ? '0' : '' }}>
            <span className={styles.icon} style={{ margin: sidebarCollapsed ? '0' : '' }}>
              <HelpCircle size={18} color="#0ea5e9" />
            </span>
            {!sidebarCollapsed && <span className={styles.title}>Bantuan</span>}
          </div>
        </Link>
      </div>
    </aside>
  );
}

export default function Sidebar() {
  return <SidebarContent />;
}
