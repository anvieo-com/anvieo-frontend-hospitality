'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper } from '@/lib/cookieHelper';

export interface MenuBadgeItem {
  path: string;
  title: string;
  icon: string;
  color: string;
  count: number;
}

interface BadgeCounts {
  leave: number;
  permission: number;
  dinas: number;
  overtime: number;
  claim: number;
  approval: number;
  location: number;
}

interface BadgeContextType {
  getBadgeCount: (item: any) => number | undefined;
  menuBadgeItems: MenuBadgeItem[];
  totalBadgeCount: number;
  badgeCounts: BadgeCounts;
  refreshBadges: () => Promise<void>;
}

const BadgeContext = createContext<BadgeContextType | undefined>(undefined);

const BADGE_CONFIGS: { path: string; key: keyof BadgeCounts; title: string; icon: string; color: string }[] = [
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
  });

  const pathname = usePathname();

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
      ] = await Promise.allSettled([
        api.get('/hrm/leaves').catch(() => []),
        api.get('/hrm/permissions').catch(() => []),
        api.get('/hrm/dinas?limit=9999').catch(() => []),
        api.get('/hrm/overtimes').catch(() => []),
        api.get('/hrm/claims').catch(() => []),
        api.get('/hrm/approvals/pending-count').catch(() => ({ count: 0 })),
        api.get('/hrm/attendance-location-requests').catch(() => []),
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

      setCounts({
        leave: pendingLeave,
        permission: pendingPerm,
        dinas: pendingDinas,
        overtime: pendingOt,
        claim: pendingClaim,
        approval: pendingAppr,
        location: pendingLoc,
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

  const getBadgeCount = useCallback((item: any): number | undefined => {
    if (!item.href) return undefined;
    const cfg = BADGE_CONFIGS.find(c => c.path === item.href);
    if (cfg && counts[cfg.key] > 0) {
      return counts[cfg.key];
    }
    return undefined;
  }, [counts]);

  const menuBadgeItems: MenuBadgeItem[] = BADGE_CONFIGS
    .filter(cfg => counts[cfg.key] > 0)
    .map(cfg => ({
      path: cfg.path,
      title: cfg.title,
      icon: cfg.icon,
      color: cfg.color,
      count: counts[cfg.key],
    }));

  const totalBadgeCount = menuBadgeItems.reduce((sum, item) => sum + item.count, 0);

  return (
    <BadgeContext.Provider value={{ getBadgeCount, menuBadgeItems, totalBadgeCount, badgeCounts: counts, refreshBadges }}>
      {children}
    </BadgeContext.Provider>
  );
}

export const useBadge = () => {
  const context = useContext(BadgeContext);
  if (!context) throw new Error('useBadge must be used within a BadgeProvider');
  return context;
};
