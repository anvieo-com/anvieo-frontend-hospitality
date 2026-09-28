'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper } from '@/lib/cookieHelper';

interface MenuPermission {
  menu_id: number;
  menu_code: string;
  menu_name: string;
  route: string | null;
  icon: string | null;
  parent_id: number | null;
  depth: number;
  sort_order: number;
  is_visible: boolean;
  actions: {
    create: boolean;
    read: boolean;
    update: boolean;
    delete: boolean;
    approve: boolean;
    export: boolean;
    print: boolean;
    rollback: boolean;
    void: boolean;
  };
  data_scope_override: string | null;
  field_permissions: Record<string, { read: boolean; update: boolean }> | null;
  filter_conditions: Record<string, any> | null;
  children?: MenuPermission[];
}

interface PermissionContextType {
  permissions: MenuPermission[];
  menuTree: MenuPermission[];
  dataScope: string;
  loading: boolean;
  isAdmin: boolean;
  hasPermission: (menuCode: string, action: string) => boolean;
  isMenuVisible: (menuCode: string) => boolean;
  getMenuActions: (menuCode: string) => Record<string, boolean> | null;
  getFieldPermission: (menuCode: string, field: string) => { read: boolean; update: boolean } | null;
  refreshPermissions: () => Promise<void>;
}

const PermissionContext = createContext<PermissionContextType | null>(null);

export function PermissionProvider({ children }: { children: React.ReactNode }) {
  const [permissions, setPermissions] = useState<MenuPermission[]>([]);
  const [menuTree, setMenuTree] = useState<MenuPermission[]>([]);
  const [dataScope, setDataScope] = useState<string>('own');
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const fetchPermissions = useCallback(async () => {
    const token = cookieHelper.get('auth_token');
    if (!token) {
      setIsAdmin(false);
      setPermissions([]);
      setMenuTree([]);
      setLoading(false);
      (window as any).__erp_is_admin = false;
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
      }
      return;
    }

    try {
      setLoading(true);
      const data = await api.get('/workspace/my-permissions');
      
      if (data.is_admin) {
        setIsAdmin(true);
        (window as any).__erp_is_admin = true;
        // Admin sees all menus, but still load permissions for action restrictions
        const permMap = data.permissions || {};
        const permsArray = Object.entries(permMap).map(([route, perms]: [string, any], idx) => ({
          menu_id: idx + 1,
          menu_code: route,
          menu_name: route,
          route: route,
          icon: null,
          parent_id: null,
          depth: 0,
          sort_order: idx,
          is_visible: true, // Admin sees all menus
          actions: {
            create: perms.can_create ?? true,
            read: perms.can_read ?? true,
            update: perms.can_update ?? true,
            delete: perms.can_delete ?? true,
            approve: perms.can_approve ?? true,
            export: perms.can_export ?? true,
            print: perms.can_print ?? true,
            rollback: perms.can_rollback ?? true,
            void: perms.can_void ?? true,
          },
          data_scope_override: null,
          field_permissions: null,
          filter_conditions: null,
        }));
        setPermissions(permsArray);
        setMenuTree([]);
        setDataScope('all');
      } else {
        setIsAdmin(false);
        (window as any).__erp_is_admin = false;
        const permMap = data.permissions || {};
        // Convert object map to array format for Sidebar
        const permsArray = Object.entries(permMap).map(([route, perms]: [string, any], idx) => ({
          menu_id: idx + 1,
          menu_code: route,
          menu_name: route,
          route: route,
          icon: null,
          parent_id: null,
          depth: 0,
          sort_order: idx,
          is_visible: perms.can_read || false,
          actions: {
            create: perms.can_create || false,
            read: perms.can_read || false,
            update: perms.can_update || false,
            delete: perms.can_delete || false,
            approve: perms.can_approve || false,
            export: perms.can_export || false,
            print: perms.can_print || false,
            rollback: perms.can_rollback || false,
            void: perms.can_void || false,
          },
          data_scope_override: null,
          field_permissions: null,
          filter_conditions: null,
        }));
        setPermissions(permsArray);
        setMenuTree([]);
        setDataScope(data.data_scope || 'own');
      }
    } catch (err) {
      console.error('Failed to load permissions:', err);
      setIsAdmin(false);
      setPermissions([]);
      setMenuTree([]);
      (window as any).__erp_is_admin = false;
      cookieHelper.remove('auth_token');
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Load permissions on mount and when auth changes
  useEffect(() => {
    fetchPermissions();

    // Listen for auth changes (login/logout)
    const handleAuthChange = () => {
      setTimeout(() => fetchPermissions(), 100);
    };
    window.addEventListener('auth-changed', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);

    return () => {
      window.removeEventListener('auth-changed', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, [fetchPermissions]);

  const hasPermission = useCallback((menuCode: string, action: string): boolean => {
    // Admin has all permissions
    if (isAdmin || (window as any).__erp_is_admin) return true;
    const menu = permissions.find(m => m.menu_code === menuCode);
    if (!menu || !menu.is_visible) return false;
    return menu.actions?.[action as keyof typeof menu.actions] || false;
  }, [permissions, isAdmin]);

  const isMenuVisible = useCallback((menuCode: string): boolean => {
    // Admin sees all menus
    if (isAdmin || (window as any).__erp_is_admin) return true;
    const menu = permissions.find(m => m.menu_code === menuCode);
    return menu?.is_visible || false;
  }, [permissions, isAdmin]);

  const getMenuActions = useCallback((menuCode: string): Record<string, boolean> | null => {
    const menu = permissions.find(m => m.menu_code === menuCode);
    return menu?.actions || null;
  }, [permissions]);

  const getFieldPermission = useCallback((menuCode: string, field: string) => {
    const menu = permissions.find(m => m.menu_code === menuCode);
    return menu?.field_permissions?.[field] || null;
  }, [permissions]);

  return (
    <PermissionContext.Provider value={{
      permissions, menuTree, dataScope, loading, isAdmin,
      hasPermission, isMenuVisible, getMenuActions, getFieldPermission,
      refreshPermissions: fetchPermissions,
    }}>
      {children}
    </PermissionContext.Provider>
  );
}

export function usePermission() {
  const context = useContext(PermissionContext);
  if (!context) throw new Error('usePermission must be used within PermissionProvider');
  return context;
}
