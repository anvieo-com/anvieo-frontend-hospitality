'use client';

/**
 * CRM Access Management — Reusable permission gate & hooks.
 *
 * Resource/action-based RBAC aligned strictly with `modules/crm/manifest.json`.
 *
 * Usage:
 *   <PermissionGate resource="leads" action="create">
 *     <button className="erp-btn erp-btn-primary">Add Lead</button>
 *   </PermissionGate>
 *
 * Hooks:
 *   const { can, scope, maxValue, maxDiscount, hasCode } = useCrmPerm('leads');
 *   can('create')        -> boolean
 *   scope('read')        -> 'own' | 'team' | 'all' | null
 *   maxValue('approve')  -> number | null   (from constraints.max_value)
 *   hasCode('crm.reports.export') -> boolean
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
let rawCodes: Set<string> = new Set();
let isAdmin = false;
let pending: Promise<void> | null = null;
const listeners = new Set<() => void>();

async function loadCrmPerms(): Promise<void> {
  try {
    const res = await api.get('/crm/access/my-permissions');
    isAdmin = !!(res?.is_admin ?? res?.data?.is_admin);
    const perms = (res?.permissions ?? res?.data?.permissions) || {};
    cache = perms;
    rawCodes = new Set();

    if (isAdmin) {
      rawCodes.add('*');
    }

    // Build raw codes index
    Object.keys(perms).forEach((resource) => {
      Object.keys(perms[resource] || {}).forEach((action) => {
        if (perms[resource][action]?.granted) {
          rawCodes.add(`crm.${resource}.${action}`);
          if (resource === 'crm' && action === 'view') {
            rawCodes.add('crm.view');
          }
        }
      });
    });
  } catch {
    isAdmin = false;
    cache = {};
    rawCodes = new Set();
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
  rawCodes = new Set();
  isAdmin = false;
  ensureLoaded();
  return pending || Promise.resolve();
}

function useCrmPermStore(): { perms: CrmPermMap | null; codes: Set<string>; admin: boolean } {
  const [, force] = useReducer((x: number) => x + 1, 0);

  useEffect(() => {
    ensureLoaded();
    const l = () => force();
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  return { perms: cache, codes: rawCodes, admin: isAdmin };
}

// ─────────────────────────────────────────────────────────────
// Hooks
// ─────────────────────────────────────────────────────────────

export function useCrmPerm(resource: string) {
  const { perms, codes, admin } = useCrmPermStore();

  const entry = useCallback(
    (action: string): CrmPermEntry | null => {
      if (admin) return { granted: true, constraints: { scope: 'all' } };
      const e = perms?.[resource]?.[action];
      return e && e.granted ? e : null;
    },
    [perms, admin, resource]
  );

  const can = useCallback((action: string): boolean => {
    if (admin) return true;
    return !!entry(action);
  }, [admin, entry]);

  const hasCode = useCallback((code: string): boolean => {
    if (admin) return true;
    return codes.has(code);
  }, [admin, codes]);

  const scope = useCallback(
    (action: string): CrmScope | null => {
      if (admin) return 'all';
      const s = entry(action)?.constraints?.scope;
      return s === 'own' || s === 'team' || s === 'all' ? s : null;
    },
    [admin, entry]
  );

  const constraint = useCallback(
    (key: string, action?: string): any => {
      if (admin) return null;
      const e = action ? entry(action) : null;
      return e?.constraints?.[key] ?? null;
    },
    [admin, entry]
  );

  const maxValue = useCallback(
    (action: string): number | null => {
      const v = constraint('max_value', action);
      return typeof v === 'number' ? v : null;
    },
    [constraint]
  );

  const maxDiscount = useCallback(
    (action: string): number | null => {
      const v = constraint('max_discount_percent', action) ?? constraint('max_discount', action);
      return typeof v === 'number' ? v : null;
    },
    [constraint]
  );

  return {
    can,
    hasCode,
    canCreate: can('create'),
    canRead: can('read'),
    canUpdate: can('update'),
    canDelete: can('delete'),
    canExport: can('export') || hasCode('crm.reports.export'),
    canApprove: can('approve'),
    canAssign: can('assign') || can('manage'),
    canManage: can('manage'),
    canConvert: can('convert'),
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
// Canonical Manifest Catalog
// ─────────────────────────────────────────────────────────────

export const CRM_RESOURCES = [
  'targets',
  'leads',
  'persons',
  'organizations',
  'products',
  'quotations',
  'activities',
  'documents',
  'mail',
  'marketing',
  'web_forms',
  'reports',
  'audit',
  'settings',
] as const;

export const CRM_ACTIONS = [
  'view',
  'read',
  'create',
  'update',
  'delete',
  'manage',
  'convert',
  'approve',
  'anonymize',
  'view_cost',
  'send',
  'export',
] as const;
