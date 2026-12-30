'use client';

import React, { createContext, useContext, useCallback, ReactNode } from 'react';
import { useNotifications } from '@/hooks/useNotifications';

export interface MenuBadgeItem {
  path: string;
  title: string;
  icon: string;
  color: string;
  count: number;
}

export interface BadgeMeta {
  count: number;
  key: string;
  color: string;
}

interface BadgeContextType {
  getBadgeCount: (item: any) => number | undefined;
  getBadgeMeta: (item: any) => BadgeMeta | undefined;
  getBadgeColor: (item: any) => string | undefined;
  menuBadgeItems: MenuBadgeItem[];
  totalBadgeCount: number;
  badgeCounts: Record<string, number>;
  refreshBadges: () => Promise<void>;
}

const BadgeContext = createContext<BadgeContextType | undefined>(undefined);

// Angkanya dihitung server untuk semua menu sekaligus (BADGES di api/v1/menu_badges.py, dengan path yang sama).
const BADGE_CONFIGS: { path: string; title: string; icon: string; color: string }[] = [
  // ── Hotel Front Office & Operations ──
  { path: '/hotel/stay-view', title: 'Stay View (Reservasi Belum Assign)', icon: 'BedDouble', color: '#ef4444' },
  { path: '/hotel/maintenance/room-status', title: 'Status Kamar OOO / OOS / Rusak', icon: 'Wrench', color: '#dc2626' },
  // ── Hotel Housekeeping ──
  { path: '/hotel/housekeeping/rooms', title: 'Kamar Kotor Butuh Dibersihkan (HK)', icon: 'Sparkles', color: '#f97316' },
  { path: '/hotel/housekeeping/schedules', title: 'Jadwal Pembersihan Menunggu (HK)', icon: 'Calendar', color: '#3b82f6' },
  // ── Hotel Tools, GRM & Utilities ──
  { path: '/hotel/tools/reminders', title: 'Reminder & Pesan Staf', icon: 'Bell', color: '#8b5cf6' },
  { path: '/hotel/grm/follow-up', title: 'Guest Follow-Up Aktif', icon: 'Heart', color: '#8b5cf6' },
  // ── Hotel Banquet & Events ──
  { path: '/hotel/banquet/bookings', title: 'Acara Banquet Hari Ini', icon: 'Building2', color: '#06b6d4' },
  // ── Hotel Maintenance / Engineering ──
  { path: '/hotel/maintenance/work-orders', title: 'Work Order Maintenance', icon: 'Wrench', color: '#ef4444' },
  // ── HRM Module Requests ──
  { path: '/hrm/requests/approval', title: 'Persetujuan Pengajuan', icon: 'ShieldCheck', color: '#dc2626' },
  { path: '/hrm/requests/leave', title: 'Request Cuti', icon: 'Calendar', color: '#16a34a' },
  { path: '/hrm/requests/permission', title: 'Request Izin', icon: 'FileText', color: '#ea580c' },
  { path: '/hrm/requests/dinas', title: 'Request Dinas', icon: 'Briefcase', color: '#2563eb' },
  { path: '/hrm/requests/overtime', title: 'Request Lembur', icon: 'Clock', color: '#9333ea' },
  { path: '/hrm/requests/claim', title: 'Klaim & Reimbursement', icon: 'CreditCard', color: '#0891b2' },
  { path: '/hrm/absensi/titik-absensi', title: 'Request Titik Absensi', icon: 'Map', color: '#ef4444' },
];

export function BadgeProvider({ children }: { children: ReactNode }) {
  const { menuBadges: counts, refreshMenuBadges } = useNotifications();

  const getBadgeMeta = useCallback((item: any): BadgeMeta | undefined => {
    if (!item?.href) return undefined;
    const cleanHref = String(item.href).split('?')[0];
    const cfg = BADGE_CONFIGS.find(c => c.path === item.href || c.path === cleanHref);
    if (cfg && counts[cfg.path] > 0) {
      return {
        count: counts[cfg.path],
        key: cfg.path,
        color: cfg.color,
      };
    }
    return undefined;
  }, [counts]);

  const getBadgeCount = useCallback((item: any): number | undefined => {
    return getBadgeMeta(item)?.count;
  }, [getBadgeMeta]);

  const getBadgeColor = useCallback((item: any): string | undefined => {
    return getBadgeMeta(item)?.color;
  }, [getBadgeMeta]);

  // Isi lonceng. Menu yang tidak boleh dibuka pengguna sudah disaring server.
  const menuBadgeItems: MenuBadgeItem[] = BADGE_CONFIGS
    .filter(cfg => counts[cfg.path] > 0)
    .map(cfg => ({
      path: cfg.path,
      title: cfg.title,
      icon: cfg.icon,
      color: '#ef4444',
      count: counts[cfg.path],
    }));

  const totalBadgeCount = menuBadgeItems.reduce((sum, item) => sum + item.count, 0);

  return (
    <BadgeContext.Provider value={{ getBadgeCount, getBadgeMeta, getBadgeColor, menuBadgeItems, totalBadgeCount, badgeCounts: counts, refreshBadges: refreshMenuBadges }}>
      {children}
    </BadgeContext.Provider>
  );
}

export const useBadge = () => {
  const context = useContext(BadgeContext);
  if (!context) throw new Error('useBadge must be used within a BadgeProvider');
  return context;
};
