'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Search, ChevronDown, ChevronRight, HelpCircle, X } from 'lucide-react';
import styles from './Sidebar.module.css';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper } from '@/lib/cookieHelper';
import { useLayout } from '@/components/LayoutProvider';
import { usePermission } from '@/components/PermissionProvider';
import { useBadge, BadgeMeta } from '@/components/BadgeProvider';
import { useTheme } from '@/components/ThemeProvider';
import { MenuIcon, menuIconDarkColor } from '@/lib/menuIcons';

// Badge counts cache
const badgeCounts: Record<string, number> = {};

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
    // If has subItems, filter recursively first
    if (item.subItems && item.subItems.length > 0) {
      const filteredSubs = filterMenuByPermissions(item.subItems, hasPermission);
      // Only include parent if it has visible children
      if (filteredSubs.length > 0) {
        acc.push({ ...item, subItems: filteredSubs });
      }
      return acc;
    }
    // Public items bypass permission checks
    if (item.isPublic) {
      acc.push(item);
      return acc;
    }
    if (item.href) {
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
  getBadgeMeta,
  getBadgeColor,
  currentFullUrl,
  currentPathname
}: { 
  item: any, 
  level?: number, 
  badgeCount?: number, 
  getBadgeCount?: (item: any) => number | undefined,
  getBadgeMeta?: (item: any) => BadgeMeta | undefined,
  getBadgeColor?: (item: any) => string | undefined,
  currentFullUrl: string,
  currentPathname: string
}) => {
  const { sidebarCollapsed } = useLayout();
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  
  const hasSubItems = item.subItems && item.subItems.length > 0;
  const isParent = Boolean(hasSubItems || level === 0);
  const isActive = isUrlActive(item.href, currentFullUrl, currentPathname);

  // Calculate effective badge & color: direct match + recursive sum from all descendants (with key deduplication)
  const { effectiveBadge, effectiveColor } = useMemo(() => {
    // If it's a leaf item (no subItems)
    if (!hasSubItems) {
      const meta = getBadgeMeta ? getBadgeMeta(item) : undefined;
      const count = badgeCount || (meta?.count);
      return {
        effectiveBadge: count && count > 0 ? count : undefined,
        effectiveColor: meta?.color || '#ef4444'
      };
    }

    if (!getBadgeCount && !getBadgeMeta) {
      return { effectiveBadge: badgeCount, effectiveColor: '#ef4444' };
    }

    let total = 0;
    let highestColor = '#3b82f6';
    const countedKeys = new Set<string>();

    const countBadges = (items: any[]) => {
      items.forEach(sub => {
        const meta = getBadgeMeta ? getBadgeMeta(sub) : undefined;
        if (meta && meta.count > 0) {
          if (!countedKeys.has(meta.key)) {
            countedKeys.add(meta.key);
            total += meta.count;
            if (meta.color === '#ef4444' || meta.color === '#dc2626') {
              highestColor = '#ef4444';
            } else if (highestColor !== '#ef4444' && (meta.color === '#f97316' || meta.color === '#f59e0b')) {
              highestColor = meta.color;
            }
          }
        } else if (getBadgeCount) {
          const count = getBadgeCount(sub);
          if (count) total += count;
        }
        if (sub.subItems) countBadges(sub.subItems);
      });
    };

    countBadges(item.subItems);

    const resultCount = total > 0 ? total : badgeCount;
    return {
      effectiveBadge: resultCount && resultCount > 0 ? resultCount : undefined,
      effectiveColor: isParent ? '#ef4444' : highestColor
    };
  }, [badgeCount, item, hasSubItems, isParent, getBadgeCount, getBadgeMeta, level]);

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

  // Level 1 group header (e.g., "Dashboard", "Transaksi", "Master Data", "Laporan", "Front Office", "Back Office", "Tools & Utility", "Maintenance", "Banquet", "Minibar", "Housekeeping")
  const isGroupHeader = level === 1 && hasSubItems && [
    'Dashboard', 'Transaksi', 'Master Data', 'Laporan',
    'Front Office', 'Back Office', 'Tools & Utility', 'Tools & Utilities', 'Guest Relationship Management (GRM)', 'Guest Relationship Management', 'GRM', 'Laundry', 'Maintenance', 'Housekeeping', 'Banquet & Events', 'Banquet', 'Minibar'
  ].includes(item.title);

  const navItemClass = `${styles.navItem} ${isActive ? styles.active : ''} ${level > 0 ? styles.subItem : ''} ${isModuleHeader ? styles.moduleHeader : ''} ${isGroupHeader ? styles.groupHeader : ''}`;
  const navItemStyle: React.CSSProperties = { paddingLeft: `${16 + (level * 12)}px` };

  // Module header style
  if (isModuleHeader) {
    navItemStyle.fontWeight = 700;
    navItemStyle.fontSize = 13;
    navItemStyle.marginTop = 4;
    navItemStyle.marginBottom = 2;
  }

  // Group header style
  if (isGroupHeader) {
    navItemStyle.fontWeight = 600;
    navItemStyle.fontSize = 11.5;
    navItemStyle.marginTop = 2;
    navItemStyle.marginBottom = 1;
  }

  // Hanya ikon modul yang berwarna di tema gelap; menu di bawahnya memanggil tanpa nama ikon supaya tetap abu-abu.
  const iconColor = (iconName?: string) => {
    if (isActive) return isDark ? '#60a5fa' : '#2563eb';
    return (isDark && menuIconDarkColor(iconName)) || (isDark ? '#94a3b8' : '#0f172a');
  };

  // The tooltip uses the same label as the permission-filtered module menu.
  const moduleTooltipProps = level === 0 ? {
    'data-module-tooltip': item.title,
    'aria-label': item.title,
  } : {};

  const content = (
    <>
      <div className={styles.navItemLeft} style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start', padding: sidebarCollapsed ? '0' : '' }}>
        {/* Modul, menu utama, dan kelompok memakai ikon dari manifest; hanya halaman di dalamnya yang memakai titik. */}
        {level === 0 ? (
          <span className={styles.icon} style={{ margin: sidebarCollapsed ? '0' : '', color: iconColor(item.icon), position: 'relative' }}>
            <MenuIcon name={item.icon} />
            {sidebarCollapsed && effectiveBadge && effectiveBadge > 0 && (
              <span 
                className={`${styles.badge} ${styles.parentBadge}`}
                data-keep-color="true"
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  minWidth: 14,
                  height: 14,
                  borderRadius: 7,
                  background: '#ef4444',
                  color: '#ffffff',
                  fontSize: 8.5,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 2px',
                  border: isDark ? '1.5px solid #0a0a0a' : '1.5px solid #ffffff'
                }}
              >
                {effectiveBadge > 9 ? '9+' : effectiveBadge}
              </span>
            )}
          </span>
        ) : level === 1 || hasSubItems ? (
          <span className={styles.icon} style={{ color: iconColor() }}>
            <MenuIcon name={item.icon} size={14} />
          </span>
        ) : !sidebarCollapsed ? (
          <span className={styles.bullet} />
        ) : null}
        {!sidebarCollapsed && (
          <span className={styles.title}>
            {item.title}
          </span>
        )}
      </div>
      
      {!sidebarCollapsed && effectiveBadge && effectiveBadge > 0 && (
        <span 
          className={`${styles.badge} ${isParent ? styles.parentBadge : ''}`}
          data-keep-color="true"
          title={`${effectiveBadge} transaksi / perhatian`}
          style={{
            background: isParent ? '#ef4444' : (effectiveColor || (isDark ? '#334155' : '#f1f5f9')),
            color: isParent ? '#ffffff' : (effectiveColor ? '#ffffff' : (isDark ? '#cbd5e1' : '#475569')),
            border: isParent || effectiveColor ? 'none' : (isDark ? '1px solid #475569' : '1px solid #cbd5e1'),
            fontSize: 10,
            fontWeight: 700,
            padding: '1px 6px',
            borderRadius: 10,
            minWidth: 18,
            textAlign: 'center',
            lineHeight: '16px',
            boxShadow: isParent ? '0 1px 3px rgba(239, 68, 68, 0.4)' : 'none',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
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
            data-keep-color="true"
            {...moduleTooltipProps}
          >
            {content}
          </a>
        ) : (
          <Link 
            href={item.href}
            className={navItemClass}
            style={navItemStyle}
            data-keep-color="true"
            {...moduleTooltipProps}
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
          {...moduleTooltipProps}
          role={isModuleHeader ? 'button' : undefined}
          tabIndex={isModuleHeader ? 0 : undefined}
          aria-expanded={isModuleHeader ? isOpen && !sidebarCollapsed : undefined}
          onKeyDown={isModuleHeader ? (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsOpen(open => !open);
            }
          } : undefined}
          style={navItemStyle}
          data-keep-color="true"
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
                getBadgeMeta={getBadgeMeta}
                getBadgeColor={getBadgeColor}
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
  getBadgeMeta,
  getBadgeColor,
  currentFullUrl,
  currentPathname
}: { 
  item: any, 
  level?: number, 
  getBadgeCount: (item: any) => number | undefined,
  getBadgeMeta?: (item: any) => BadgeMeta | undefined,
  getBadgeColor?: (item: any) => string | undefined,
  currentFullUrl: string,
  currentPathname: string
}) => {
  const badgeCount = getBadgeCount(item);
  const hasSubItems = item.subItems && item.subItems.length > 0;
  
  // Calculate total badge count from sub-items with key deduplication
  const totalBadgeCount = useMemo(() => {
    if (badgeCount) return badgeCount;
    if (!hasSubItems) return undefined;
    
    let total = 0;
    const countedKeys = new Set<string>();
    const countBadges = (items: any[]) => {
      items.forEach(sub => {
        const meta = getBadgeMeta ? getBadgeMeta(sub) : undefined;
        if (meta && meta.count > 0) {
          if (!countedKeys.has(meta.key)) {
            countedKeys.add(meta.key);
            total += meta.count;
          }
        } else if (getBadgeCount) {
          const count = getBadgeCount(sub);
          if (count) total += count;
        }
        if (sub.subItems) countBadges(sub.subItems);
      });
    };
    countBadges(item.subItems);
    return total > 0 ? total : undefined;
  }, [item, badgeCount, hasSubItems, getBadgeCount, getBadgeMeta]);

  return (
    <NavItem 
      item={item} 
      level={level} 
      badgeCount={totalBadgeCount} 
      getBadgeCount={getBadgeCount} 
      getBadgeMeta={getBadgeMeta}
      getBadgeColor={getBadgeColor}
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
  const searchParams = useSearchParams();
  const fullPath = useMemo(() => {
    const q = searchParams ? searchParams.toString() : '';
    return q ? `${pathname}?${q}` : pathname;
  }, [pathname, searchParams]);
  const [currentFullUrl, setCurrentFullUrl] = useState<string>(fullPath);
  const [activeTabOverride, setActiveTabOverride] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  const [moduleTooltip, setModuleTooltip] = useState<{ name: string; left: number; top: number } | null>(null);

  const getModuleAnchor = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLElement>('[data-module-tooltip]') : null;

  const showModuleTooltip = (anchor: HTMLElement | null) => {
    const name = anchor?.dataset.moduleTooltip;
    if (!anchor || !name) return;
    const rect = anchor.getBoundingClientRect();
    setModuleTooltip({
      name,
      left: Math.max(8, Math.min(rect.right + 8, window.innerWidth - 260)),
      top: Math.max(24, Math.min(rect.top + rect.height / 2, window.innerHeight - 24)),
    });
  };

  useEffect(() => {
    setModuleTooltip(null);
    const hideTooltip = () => setModuleTooltip(null);
    window.addEventListener('resize', hideTooltip);
    return () => window.removeEventListener('resize', hideTooltip);
  }, [pathname, sidebarCollapsed]);

  const handleSidebarScroll = useCallback((e: React.UIEvent<HTMLElement>) => {
    setIsScrolled(e.currentTarget.scrollTop > 2);
    setModuleTooltip(null);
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
    setCurrentFullUrl(fullPath);
  }, [fullPath]);
  const { permissions, hasPermission, loading: permLoading } = usePermission();
  const [menuData, setMenuData] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPrimaryContact, setIsPrimaryContact] = useState(false);
  const { getBadgeCount, getBadgeMeta, getBadgeColor } = useBadge();
  const hasFetchedMenuRef = useRef(false);
  const isFetchingMenuRef = useRef(false);

  const fetchMenu = useCallback(async () => {
    if (isFetchingMenuRef.current) return;
    const token = cookieHelper.get('auth_token');
    if (!token) {
      setIsLoading(false);
      hasFetchedMenuRef.current = true;
      return;
    }
    try {
      isFetchingMenuRef.current = true;
      setIsLoading(true);
      const data = await api.get('/workspace/config');
      hasFetchedMenuRef.current = true;
      setMenuData(data.menu || []);
      setIsPrimaryContact(data.user?.is_primary_contact || false);
    } catch (err: any) {
      if (!err?.message?.includes("Unauthorized") && !err?.message?.includes("Could not validate credentials")) {
        console.error("Failed to load menu", err);
      }
    } finally {
      isFetchingMenuRef.current = false;
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMenu();

    const handleAuthChange = () => {
      hasFetchedMenuRef.current = false;
      fetchMenu();
    };
    window.addEventListener('auth-changed', handleAuthChange);
    return () => {
      window.removeEventListener('auth-changed', handleAuthChange);
    };
  }, [fetchMenu]);

  // Ensure menu is fetched if user enters workspace with token and menu hasn't been fetched yet
  useEffect(() => {
    const isPublic = pathname?.startsWith('/login') || pathname?.startsWith('/register') || pathname?.startsWith('/forgot-password');
    if (pathname && !isPublic && !hasFetchedMenuRef.current && cookieHelper.get('auth_token')) {
      fetchMenu();
    }
  }, [pathname, fetchMenu]);

  // Filter menu based on permissions
  const permissionFilteredMenu = useMemo(() => {
    if (permLoading) return [];
    // Admin & Primary Contact sees all menus
    if ((window as any).__erp_is_admin || isPrimaryContact) return menuData;
    if (!permissions || permissions.length === 0) return [];
    // Filter menu items based on permission visibility (strict deny by default)
    return filterMenuByPermissions(menuData, (path: string) => {
      const cleanPath = path.split('?')[0];
      const menu = permissions.find(p => p.route === path) ||
                   permissions.find(p => p.menu_code === path) ||
                   permissions.find(p => p.route && p.route.split('?')[0] === cleanPath) ||
                   permissions.find(p => p.menu_code && p.menu_code.split('?')[0] === cleanPath);
      if (menu) return Boolean(menu.is_visible);
      return hasPermission(path, 'read');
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
      onMouseOver={(e) => {
        const anchor = getModuleAnchor(e.target);
        if (anchor && anchor !== getModuleAnchor(e.relatedTarget)) showModuleTooltip(anchor);
      }}
      onMouseOut={(e) => {
        const anchor = getModuleAnchor(e.target);
        if (anchor && anchor !== getModuleAnchor(e.relatedTarget)) setModuleTooltip(null);
      }}
      onFocus={(e) => showModuleTooltip(getModuleAnchor(e.target))}
      onBlur={() => setModuleTooltip(null)}
      onClickCapture={() => setModuleTooltip(null)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setModuleTooltip(null);
      }}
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
              getBadgeMeta={getBadgeMeta}
              getBadgeColor={getBadgeColor}
              currentFullUrl={currentFullUrl}
              currentPathname={pathname}
            />
          ))
        ) : (
          <div className={filter ? styles.noResults : styles.loading}>
            {filter ? 'Menu tidak ditemukan' : 'Memuat menu...'}
          </div>
        )}
      </nav>

      <div className={styles.sidebarFooter}>
        <Link
          href="/help"
          className={pathname === '/help' ? `${styles.navItem} ${styles.active}` : styles.navItem}
          style={{ paddingLeft: '16px' }}
          data-keep-color="true"
          data-module-tooltip="Bantuan"
          aria-label="Bantuan"
        >
          <div className={styles.navItemLeft} style={{ justifyContent: sidebarCollapsed ? 'center' : 'flex-start', padding: sidebarCollapsed ? '0' : '' }}>
            <span className={styles.icon} style={{ margin: sidebarCollapsed ? '0' : '' }}>
              <HelpCircle size={18} color="#0ea5e9" />
            </span>
            {!sidebarCollapsed && <span className={styles.title}>Bantuan</span>}
          </div>
        </Link>
      </div>
      {moduleTooltip && createPortal(
        <div
          className={styles.moduleTooltip}
          role="tooltip"
          data-keep-color="true"
          style={{ left: moduleTooltip.left, top: moduleTooltip.top }}
        >
          {moduleTooltip.name}
        </div>,
        document.body
      )}
    </aside>
  );
}

export default function Sidebar() {
  return (
    <Suspense fallback={null}>
      <SidebarContent />
    </Suspense>
  );
}
