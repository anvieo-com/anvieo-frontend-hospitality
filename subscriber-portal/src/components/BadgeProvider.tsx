'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { usePermission } from '@/components/PermissionProvider';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper } from '@/lib/cookieHelper';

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

interface BadgeCounts {
  leave: number;
  permission: number;
  dinas: number;
  overtime: number;
  claim: number;
  approval: number;
  location: number;
  hk_dirty_rooms: number;
  hk_pending_schedules: number;
  eng_work_orders: number;
  hotel_unassigned: number;
  hotel_pending_checkin: number;
  hotel_dirty_rooms: number;
  hotel_reminders: number;
  hotel_banquet: number;
  hotel_room_issues: number;
}

interface BadgeContextType {
  getBadgeCount: (item: any) => number | undefined;
  getBadgeMeta: (item: any) => BadgeMeta | undefined;
  getBadgeColor: (item: any) => string | undefined;
  menuBadgeItems: MenuBadgeItem[];
  totalBadgeCount: number;
  badgeCounts: BadgeCounts;
  refreshBadges: () => Promise<void>;
}

const BadgeContext = createContext<BadgeContextType | undefined>(undefined);

const BADGE_CONFIGS: { path: string; key: keyof BadgeCounts; title: string; icon: string; color: string }[] = [
  // ── Hotel Front Office & Operations ──
  { path: '/hotel/stay-view', key: 'hotel_unassigned', title: 'Stay View (Reservasi Belum Assign)', icon: 'BedDouble', color: '#ef4444' },
  { path: '/hotel/maintenance/room-status', key: 'hotel_room_issues', title: 'Status Kamar OOO / OOS / Rusak', icon: 'Wrench', color: '#dc2626' },
  // ── Hotel Housekeeping ──
  { path: '/hotel/housekeeping/rooms', key: 'hotel_dirty_rooms', title: 'Kamar Kotor Butuh Dibersihkan (HK)', icon: 'Sparkles', color: '#f97316' },
  { path: '/hotel/housekeeping/schedules', key: 'hk_pending_schedules', title: 'Jadwal Pembersihan Menunggu (HK)', icon: 'Calendar', color: '#3b82f6' },
  // ── Hotel Tools, GRM & Utilities ──
  { path: '/hotel/tools/reminders', key: 'hotel_reminders', title: 'Reminder & Pesan Staf', icon: 'Bell', color: '#8b5cf6' },
  { path: '/hotel/grm/follow-up', key: 'hotel_reminders', title: 'Guest Follow-Up Aktif', icon: 'Heart', color: '#8b5cf6' },
  // ── Hotel Banquet & Events ──
  { path: '/hotel/banquet/bookings', key: 'hotel_banquet', title: 'Acara Banquet Hari Ini', icon: 'Building2', color: '#06b6d4' },
  // ── Hotel Maintenance / Engineering ──
  { path: '/hotel/maintenance/work-orders', key: 'eng_work_orders', title: 'Work Order Maintenance', icon: 'Wrench', color: '#ef4444' },
  // ── HRM Module Requests ──
  { path: '/hrm/requests/approval', key: 'approval', title: 'Persetujuan Pengajuan', icon: 'ShieldCheck', color: '#dc2626' },
  { path: '/hrm/requests/leave', key: 'leave', title: 'Request Cuti', icon: 'Calendar', color: '#16a34a' },
  { path: '/hrm/requests/permission', key: 'permission', title: 'Request Izin', icon: 'FileText', color: '#ea580c' },
  { path: '/hrm/requests/dinas', key: 'dinas', title: 'Request Dinas', icon: 'Briefcase', color: '#2563eb' },
  { path: '/hrm/requests/overtime', key: 'overtime', title: 'Request Lembur', icon: 'Clock', color: '#9333ea' },
  { path: '/hrm/requests/claim', key: 'claim', title: 'Klaim & Reimbursement', icon: 'CreditCard', color: '#0891b2' },
  { path: '/hrm/absensi/titik-absensi', key: 'location', title: 'Request Titik Absensi', icon: 'Map', color: '#22c55e' },
];

export function BadgeProvider({ children }: { children: ReactNode }) {
  const [counts, setCounts] = useState<BadgeCounts>({
    leave: 0,
    permission: 0,
    dinas: 0,
    overtime: 0,
    claim: 0,
    approval: 0,
    location: 0,
    hk_dirty_rooms: 0,
    hk_pending_schedules: 0,
    eng_work_orders: 0,
    hotel_unassigned: 0,
    hotel_pending_checkin: 0,
    hotel_dirty_rooms: 0,
    hotel_reminders: 0,
    hotel_banquet: 0,
    hotel_room_issues: 0,
  });

  const pathname = usePathname();
  const { isAdmin, permissions } = usePermission();

  const refreshBadges = useCallback(async () => {
    if (!cookieHelper.get('auth_token')) return;

    try {
      const isPending = (status?: string) => {
        if (!status) return false;
        const s = status.toLowerCase();
        return s === 'pending' || s === 'menunggu';
      };

      const [
        leavesRes,
        permissionsRes,
        dinasRes,
        overtimesRes,
        claimsRes,
        approvalRes,
        locationRes,
        hkCountsRes,
        engWoRes,
        hotelAlertsRes,
      ] = await Promise.allSettled([
        api.get('/hrm/leaves').catch(() => []),
        api.get('/hrm/permissions').catch(() => []),
        api.get('/hrm/dinas?limit=9999').catch(() => []),
        api.get('/hrm/overtimes').catch(() => []),
        api.get('/hrm/claims').catch(() => []),
        api.get('/hrm/approvals/pending-count').catch(() => ({ count: 0 })),
        api.get('/hrm/attendance-location-requests').catch(() => []),
        api.get('/hotel/housekeeping/pending-counts').catch(() => ({ dirty_rooms_count: 0, pending_schedules_count: 0 })),
        api.get('/hotel/engineering/work-orders?status=SUBMITTED').catch(() => []),
        api.get('/hotel/stay-audit-logs?limit=5').catch(() => null),
      ]);

      const getList = (res: PromiseSettledResult<any>) => {
        if (res.status !== 'fulfilled' || !res.value) return [];
        const val = res.value;
        if (Array.isArray(val)) return val;
        if (Array.isArray(val.items)) return val.items;
        return [];
      };

      const leaves = getList(leavesRes);
      const permissions = getList(permissionsRes);
      const dinas = getList(dinasRes);
      const overtimes = getList(overtimesRes);
      const claims = getList(claimsRes);
      const locations = getList(locationRes);

      const pendingLeave = leaves.filter((r: any) => isPending(r.status)).length;
      const pendingPerm = permissions.filter((r: any) => isPending(r.status)).length;
      const pendingDinas = dinas.filter((r: any) => isPending(r.status)).length;
      const pendingOt = overtimes.filter((r: any) => isPending(r.status)).length;
      const pendingClaim = claims.filter((r: any) => isPending(r.status)).length;
      const pendingLoc = locations.filter((r: any) => isPending(r.status)).length;

      let pendingAppr = 0;
      if (approvalRes.status === 'fulfilled' && approvalRes.value) {
        if (typeof approvalRes.value.count === 'number') {
          pendingAppr = approvalRes.value.count;
        } else if (typeof approvalRes.value === 'number') {
          pendingAppr = approvalRes.value;
        }
      }
      // If approval endpoint is 0 or unconfigured, fallback to sum of all individual pending requests
      if (pendingAppr === 0) {
        pendingAppr = pendingLeave + pendingPerm + pendingDinas + pendingOt + pendingClaim;
      }

      let pendingHkDirty = 0;
      let pendingHkSched = 0;
      if (hkCountsRes.status === 'fulfilled' && hkCountsRes.value) {
        pendingHkDirty = Number(hkCountsRes.value.dirty_rooms_count) || 0;
        pendingHkSched = Number(hkCountsRes.value.pending_schedules_count) || 0;
      }

      let pendingEngWo = 0;
      if (engWoRes.status === 'fulfilled' && engWoRes.value) {
        const wos = Array.isArray(engWoRes.value) ? engWoRes.value : (engWoRes.value.items || []);
        pendingEngWo = wos.length;
      }

      // Hotel Operational Alerts Summary
      let hotelUnassigned = 0;
      let hotelPendingCheckin = 0;
      let hotelDirtyRooms = pendingHkDirty;
      let hotelReminders = 0;
      let hotelBanquet = 0;
      let hotelRoomIssues = 0;

      if (hotelAlertsRes.status === 'fulfilled' && hotelAlertsRes.value?.summary) {
        const s = hotelAlertsRes.value.summary;
        hotelUnassigned = Number(s.unassigned_count) || 0;
        hotelPendingCheckin = Number(s.pending_checkin_count) || 0;
        hotelDirtyRooms = Number(s.dirty_rooms_count) || pendingHkDirty;
        hotelReminders = Number(s.reminders_count) || 0;
        hotelBanquet = Number(s.banquet_count) || 0;
        hotelRoomIssues = Number(s.room_status_issues_count) || 0;
        if (s.work_orders_count !== undefined && Number(s.work_orders_count) > 0) {
          pendingEngWo = Number(s.work_orders_count);
        }
      }

      setCounts({
        leave: pendingLeave,
        permission: pendingPerm,
        dinas: pendingDinas,
        overtime: pendingOt,
        claim: pendingClaim,
        approval: pendingAppr,
        location: pendingLoc,
        hk_dirty_rooms: pendingHkDirty,
        hk_pending_schedules: pendingHkSched,
        eng_work_orders: pendingEngWo,
        hotel_unassigned: hotelUnassigned,
        hotel_pending_checkin: hotelPendingCheckin,
        hotel_dirty_rooms: hotelDirtyRooms,
        hotel_reminders: hotelReminders,
        hotel_banquet: hotelBanquet,
        hotel_room_issues: hotelRoomIssues,
      });
    } catch {}
  }, []);

  useEffect(() => {
    refreshBadges();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshBadges();
      }
    }, 45000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refreshBadges();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [pathname, refreshBadges]);

  const getBadgeMeta = useCallback((item: any): BadgeMeta | undefined => {
    if (!item?.href) return undefined;
    const cleanHref = String(item.href).split('?')[0];
    const cfg = BADGE_CONFIGS.find(c => c.path === item.href || c.path === cleanHref);
    if (cfg && counts[cfg.key] > 0) {
      return {
        count: counts[cfg.key],
        key: String(cfg.key),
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

  // Unique menuBadgeItems for Bell Notification Center dropdown (no duplicated categories)
  const seenKeys = new Set<string>();
  const isSuperAdmin = isAdmin || (typeof window !== 'undefined' && (window as any).__erp_is_admin);

  const menuBadgeItems: MenuBadgeItem[] = BADGE_CONFIGS
    .filter(cfg => {
      if (counts[cfg.key] <= 0) return false;
      if (seenKeys.has(cfg.key)) return false;

      // Filter by role permissions if user is not super admin
      if (!isSuperAdmin && permissions && permissions.length > 0) {
        if (cfg.path.startsWith('/hotel')) {
          const hasHotel = permissions.some(p => {
            const code = (p.menu_code || p.route || '').toLowerCase();
            const isVis = p.is_visible || p.actions?.read || p.actions?.create;
            return isVis && (code === 'hotel' || code === 'front-desk' || code.startsWith('/hotel'));
          });
          if (!hasHotel) return false;
        }
        if (cfg.path.startsWith('/hrm')) {
          const hasHrm = permissions.some(p => {
            const code = (p.menu_code || p.route || '').toLowerCase();
            const isVis = p.is_visible || p.actions?.read || p.actions?.create;
            return isVis && (code === 'hrm' || code.startsWith('/hrm'));
          });
          if (!hasHrm) return false;
        }
      }

      seenKeys.add(cfg.key);
      return true;
    })
    .map(cfg => ({
      path: cfg.path,
      title: cfg.title,
      icon: cfg.icon,
      color: '#ef4444',
      count: counts[cfg.key],
    }));

  const totalBadgeCount = menuBadgeItems.reduce((sum, item) => sum + item.count, 0);

  return (
    <BadgeContext.Provider value={{ getBadgeCount, getBadgeMeta, getBadgeColor, menuBadgeItems, totalBadgeCount, badgeCounts: counts, refreshBadges }}>
      {children}
    </BadgeContext.Provider>
  );
}

export const useBadge = () => {
  const context = useContext(BadgeContext);
  if (!context) throw new Error('useBadge must be used within a BadgeProvider');
  return context;
};
