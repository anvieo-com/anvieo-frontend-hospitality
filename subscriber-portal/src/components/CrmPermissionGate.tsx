'use client';

/**
 * CRM Access Management — reusable permission gate.
 *
 * Resource/action-based RBAC (crm_roles / crm_permissions), separate from the
 * menu-based PermissionGate in PermissionGate.tsx.
 *
 * Usage:
 *   <PermissionGate resource="leads" action="create">
 *     <Button>Add Lead</Button>
 *   </PermissionGate>
 *
 * Hooks:
 *   const { can, scope, maxValue } = useCrmPerm('leads');
 *   can('create')        -> boolean
 *   scope('read')        -> 'own' | 'team' | 'all' | null
 *   maxValue('approve')  -> number | null   (from constraints.max_value)
 */

import React, { useCallback, useEffect, useReducer } from 'react';
import { api } from '@/lib/api';

export type CrmScope = 'own' | 'team' | 'all';

export interface CrmPermEntry {
  granted: boolean;
  constraints?: Record<string, any> | null;
}

export type CrmPermMap = Record<string, Record<string, CrmPermEntry>>;

// ─────────────────────────────────────────────────────────────
// Module-level store (shared across all consumers, fetched once)
// ─────────────────────────────────────────────────────────────

let cache: CrmPermMap | null = null;
let isAdmin = false;
let pending: Promise<void> | null = null;
const listeners = new Set<() => void>();

async function loadCrmPerms(): Promise<void> {
  try {
    const res = await api.get('/crm/access/my-permissions');
    isAdmin = !!(res?.is_admin ?? res?.data?.is_admin);
    cache = (res?.permissions ?? res?.data?.permissions) || {};
  } catch {
    // Endpoint unavailable / unauthorized — deny by default (fail closed).
    isAdmin = false;
    cache = {};
  }
}

function ensureLoaded(): void {
  if (!cache && !pending) {
    pending = loadCrmPerms()
      .then(() => {
        listeners.forEach((l) => l());
      })
      .finally(() => {
        pending = null;
      });
  }
}

export function refreshCrmPerms(): Promise<void> {
  cache = null;
  isAdmin = false;
  ensureLoaded();
  return pending || Promise.resolve();
}

function useCrmPermStore(): { perms: CrmPermMap | null; admin: boolean } {
  const [, force] = useReducer((x: number) => x + 1, 0);

  useEffect(() => {
    ensureLoaded();
    const l = () => force();
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  return { perms: cache, admin: isAdmin };
}

// ─────────────────────────────────────────────────────────────
// Hooks
// ─────────────────────────────────────────────────────────────

export function useCrmPerm(resource: string) {
  const { perms, admin } = useCrmPermStore();

  const entry = useCallback(
    (action: string): CrmPermEntry | null => {
      if (admin) return { granted: true, constraints: { scope: 'all' } };
      const e = perms?.[resource]?.[action];
      return e && e.granted ? e : null;
    },
    [perms, admin, resource]
  );

  const can = useCallback((action: string): boolean => !!entry(action), [entry]);

  const scope = useCallback(
    (action: string): CrmScope | null => {
      const s = entry(action)?.constraints?.scope;
      return s === 'own' || s === 'team' || s === 'all' ? s : null;
    },
    [entry]
  );

  const constraint = useCallback(
    (key: string, action?: string): any => {
      const e = action ? entry(action) : null;
      return e?.constraints?.[key] ?? null;
    },
    [entry]
  );

  const maxValue = useCallback((action: string): number | null => constraint('max_value', action), [constraint]);
  const maxDiscount = useCallback((action: string): number | null => constraint('max_discount', action), [constraint]);

  return {
    can,
    canCreate: can('create'),
    canRead: can('read'),
    canUpdate: can('update'),
    canDelete: can('delete'),
    canExport: can('export'),
    canApprove: can('approve'),
    canAssign: can('assign'),
    canManage: can('manage'),
    scope,
    maxValue,
    maxDiscount,
    constraint,
    loading: !perms,
    isAdmin: admin,
  };
}

// ─────────────────────────────────────────────────────────────
// Gate component
// ─────────────────────────────────────────────────────────────

interface PermissionGateProps {
  resource: string;
  action: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function PermissionGate({ resource, action, children, fallback = null }: PermissionGateProps) {
  const { can, loading } = useCrmPerm(resource);
  if (loading) return <>{fallback}</>;
  if (!can(action)) return <>{fallback}</>;
  return <>{children}</>;
}

// ─────────────────────────────────────────────────────────────
// Shared catalog (mirrors modules/crm seed ALL_PERMISSIONS)
// ─────────────────────────────────────────────────────────────

export const CRM_RESOURCES = [
  'leads', 'contacts', 'companies', 'opportunities', 'quotations',
  'campaigns', 'tickets', 'reports', 'targets', 'budgets', 'teams', 'settings',
] as const;

export const CRM_ACTIONS = [
  'create', 'read', 'update', 'delete', 'export', 'approve', 'assign', 'manage',
] as const;

export interface CrmMenuItem {
  code: string;
  title: string;
  children?: CrmMenuItem[];
}

export const CRM_MENUS: CrmMenuItem[] = [
  { code: 'crm.dashboard', title: 'Dashboard' },
  { code: 'crm.leads', title: 'Leads' },
  { code: 'crm.contacts', title: 'Contacts' },
  { code: 'crm.companies', title: 'Companies' },
  { code: 'crm.opportunities', title: 'Opportunities' },
  { code: 'crm.quotations', title: 'Quotations' },
  { code: 'crm.campaigns', title: 'Campaigns' },
  { code: 'crm.tickets', title: 'Tickets' },
  { code: 'crm.targets', title: 'Targets' },
  { code: 'crm.budgets', title: 'Budgets' },
  { code: 'crm.teams', title: 'Teams' },
  { code: 'crm.reports', title: 'Reports' },
  { code: 'crm.settings', title: 'Settings', children: [
    { code: 'crm.settings.roles', title: 'Roles & Permissions' },
    { code: 'crm.settings.users', title: 'User Role Assignment' },
    { code: 'crm.settings.menu-access', title: 'Menu Access' },
  ]},
];
