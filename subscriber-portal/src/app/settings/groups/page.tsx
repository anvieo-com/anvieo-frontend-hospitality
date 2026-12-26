'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Shield, Plus, Save, Loader2, Check, X, 
  ChevronRight, Search, Info, Pencil,
  Lock, Globe, MapPin, Building2, Trash2, CheckSquare, Square,
  Bot, Sparkles, HelpCircle
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { useLayout } from '@/components/LayoutProvider';
import LoadingOverlay from "@/components/LoadingOverlay";
import { usePerm } from '@/components/PermissionGate';

/* ── SCOPE CONFIG ── */
const SCOPES: Record<string, { label: string; badge: string; icon: any }> = {
  global:   { label: 'HO & Semua Cabang', badge: 'erp-badge-blue',   icon: Globe },
  regional: { label: 'Regional',          badge: 'erp-badge-yellow', icon: MapPin },
  branch:   { label: 'Terbatas Cabang',   badge: 'erp-badge-green',  icon: Building2 },
};

const GROUP_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  ho:       { label: 'Head Office',  color: '#1e40af' },
  kanwil:   { label: 'Kanwil',       color: '#7c3aed' },
  cabang:   { label: 'Cabang',       color: '#047857' },
  custom:   { label: 'Custom',       color: '#64748b' },
};

const PERM_COLS = [
  { key: 'can_read',     label: 'Read',     color: '#10b981' },
  { key: 'can_create',   label: 'Create',   color: '#3b82f6' },
  { key: 'can_update',   label: 'Update',   color: '#f59e0b' },
  { key: 'can_delete',   label: 'Delete',   color: '#ef4444' },
  { key: 'can_print',    label: 'Print',    color: '#6366f1' },
  { key: 'can_void',     label: 'Void',     color: '#b91c1c' },
];

interface MasterGroup { 
  id: string; 
  name: string; 
  slug: string; 
  description: string; 
  access_scope: string; 
  accessible_branches?: string[];
  is_system?: boolean;
  group_type?: string;
  sort_order?: number;
  jenis_bisnis?: string;
  is_active?: boolean;
  user_count?: number;
}
interface Permission  { module_id: string; can_read: boolean; can_create: boolean; can_update: boolean; can_delete: boolean; can_print: boolean; can_void?: boolean; }
interface MenuNode {
  key: string;
  title: string;
  href?: string;
  breadcrumb: string;
  moduleKey: string;
  children: MenuNode[];
}

export default function MasterGroupsPage() {
  const { showToast, confirm } = useLayout();
  const { canCreate, canUpdate, canDelete, canPrint } = usePerm('/settings/groups');
  const [groups, setGroups]           = useState<MasterGroup[]>([]);
  const [active, setActive]           = useState<MasterGroup | null>(null);
  const [perms, setPerms]             = useState<Permission[]>([]);
  const [branches, setBranches]       = useState<any[]>([]);
  const [menuItems, setMenuItems]     = useState<Record<string, { title: string; breadcrumb: string }>>({});
  const [menuTree, setMenuTree]       = useState<MenuNode[]>([]);
  const [modulesMap, setModulesMap]   = useState<Record<string, string>>({});
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [menuFilter, setMenuFilter]   = useState<string>('');
  const [openModules, setOpenModules] = useState<Record<string, boolean>>({});
  const [openNodes, setOpenNodes]     = useState<Record<string, boolean>>({});
  const [loading, setLoading]         = useState(true);
  const [loadingP, setLoadingP]       = useState(false);
  const [saving, setSaving]           = useState(false);
  const [showModal, setShowModal]     = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm]       = useState({ name: '', description: '', access_scope: 'global', group_type: 'custom', jenis_bisnis: 'Restoran, Cafe & Bar', is_active: true });
  const [seeding, setSeeding]         = useState(false);
  const [groupFilterCategory, setGroupFilterCategory] = useState<'all' | 'system' | 'custom'>('all');
  const [filter, setFilter]           = useState('');
  const [form, setForm]               = useState({ name: '', description: '', access_scope: 'global', group_type: 'custom', jenis_bisnis: 'Restoran, Cafe & Bar', is_active: true });
  const [showDescTooltip, setShowDescTooltip] = useState(false);
  const descTooltipRef                = useRef<HTMLDivElement>(null);

  const loadGroups = async () => {
    try {
      const data = await api.get('/workspace/groups');
      setGroups(data);
      if (data.length > 0 && !active) setActive(data[0]);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const loadPerms = async (gid: string) => {
    setLoadingP(true);
    try { 
      const data: Permission[] = await api.get(`/workspace/groups/${gid}/permissions`);
      const list = Array.isArray(data) ? [...data] : [];
      if (!list.some(p => p.module_id === '/features/garda-ai')) {
        list.push({
          module_id: '/features/garda-ai',
          can_read: false,
          can_create: false,
          can_update: false,
          can_delete: false,
          can_print: false
        });
      }
      setPerms(list); 
    }
    catch (e) { console.error(e); } finally { setLoadingP(false); }
  };

  const loadBranches = async () => {
    try {
      const data = await api.get('/organization/branches');
      setBranches(data || []);
    } catch (e) {
      console.error('Failed to load branches:', e);
    }
  };

  const loadMenu = async () => {
    try {
      const cfg = await api.get('/workspace/config');
      const menu = (cfg && cfg.menu) ? cfg.menu : [];
      const map: Record<string, { title: string; breadcrumb: string }> = {};
      const mm: Record<string, string> = {};
      const mods = (cfg && cfg.modules) ? cfg.modules : [];
      if (Array.isArray(mods)) {
        mods.forEach((m: any) => {
          const id = m?.id ? String(m.id) : '';
          if (!id) return;
          const name = m?.name ? String(m.name) : id.toUpperCase();
          mm[id] = name;
        });
      }
      mm['settings'] = mm['settings'] || 'Settings';

      const getModuleKey = (href: string) => {
        if (!href || !href.startsWith('/')) return 'lainnya';
        if (href.startsWith('/settings')) return 'settings';
        const seg = href.split('/').filter(Boolean)[0];
        return seg || 'lainnya';
      };

      const walk = (items: any[], parents: string[]) => {
        (items || []).forEach((it: any) => {
          const title = it?.title ? String(it.title) : '';
          const nextParents = title ? [...parents, title] : parents;
          const href = it?.href ? String(it.href) : '';
          if (href && href.startsWith('/')) {
            map[href] = { title: title || href, breadcrumb: parents.join(' / ') };
          }
          const sub = it?.subItems;
          if (Array.isArray(sub) && sub.length) {
            walk(sub, nextParents);
          }
        });
      };

      const buildNodes = (items: any[], parents: string[], parentModuleKey: string | undefined, path: string): MenuNode[] => {
        const out: MenuNode[] = [];
        (items || []).forEach((it: any, idx: number) => {
          const title = it?.title ? String(it.title) : '';
          const href = it?.href ? String(it.href) : '';
          const nextParents = title ? [...parents, title] : parents;
          const nextPath = `${path}.${idx}`;
          const currentModule = it?._module_id 
            || ((title === 'Settings' || href.startsWith('/settings')) ? 'settings' : undefined) 
            || parentModuleKey;
          const children = Array.isArray(it?.subItems) 
            ? buildNodes(it.subItems, nextParents, currentModule, nextPath) 
            : [];
          const moduleKey = currentModule 
            || (href && href.startsWith('/') ? getModuleKey(href) : (children[0]?.moduleKey || 'lainnya'));
          const key = `node:${nextPath}`;
          const node: MenuNode = {
            key,
            title: title || (href || 'Untitled'),
            href: (href && href.startsWith('/')) ? href : undefined,
            breadcrumb: parents.join(' / '),
            moduleKey,
            children
          };

          if (node.href === '/dashboard') return;
          if (!node.href && node.children.length === 0) return;
          out.push(node);
        });
        return out;
      };

      walk(menu, []);
      setMenuItems(map);
      setMenuTree(buildNodes(menu, [], undefined, 'root'));
      setModulesMap(mm);
    } catch (e) {
      console.error(e);
    }
  };

  const seedDefaultGroups = async () => {
    confirm({
      title: 'Generate Hak Akses Default',
      message: 'Ini akan membuat atau memperbarui 12 grup default modul (Finance, CRM, Inventory, HR/HCM, Payroll, Fixed Asset, DMS, Project, Branch Manager, Kasir, Auditor, Super Admin) dengan hak akses standar. Lanjutkan?',
      onConfirm: async () => {
        setSeeding(true);
        try {
          const res = await api.post('/workspace/groups/seed');
          showToast(res.message || 'Group default berhasil di-seed', 'success');
          await loadGroups();
        } catch (e: any) {
          showToast(e.message || 'Gagal seed group', 'error');
        } finally {
          setSeeding(false);
        }
      }
    });
  };

  useEffect(() => { 
    loadGroups(); 
    loadBranches();
    loadMenu();
  }, []);
  useEffect(() => { if (active) loadPerms(active.id); }, [active]);
  useEffect(() => {
    if (active) {
      setEditForm({
        name: active.name || '',
        description: active.description || '',
        access_scope: active.access_scope || 'global',
        group_type: active.group_type || 'custom',
        jenis_bisnis: active.jenis_bisnis || 'Restoran, Cafe & Bar',
        is_active: active.is_active !== false,
      });
    }
  }, [active?.id]);
  useEffect(() => {
    setModuleFilter('all');
    setMenuFilter('');
    setOpenModules({});
    setOpenNodes({});
    setShowDescTooltip(false);
  }, [active?.id]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (descTooltipRef.current && !descTooltipRef.current.contains(e.target as Node)) {
        setShowDescTooltip(false);
      }
    };
    if (showDescTooltip) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDescTooltip]);

  const createGroup = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    try {
      const ng = await api.post('/workspace/groups', form);
      setGroups([...groups, ng]); setActive(ng); setShowModal(false);
      setForm({ name: '', description: '', access_scope: 'global', group_type: 'custom', jenis_bisnis: 'Restoran, Cafe & Bar', is_active: true });
      showToast('Master group baru berhasil dibuat', 'success');
    } catch (e: any) { showToast(e.message, 'error'); } finally { setSaving(false); }
  };

  const toggle = (mid: string, field: string) => {
    setPerms(prev => {
      const exists = prev.some(p => p.module_id === mid);
      if (!exists) {
        return [...prev, {
          module_id: mid,
          can_read: field === 'can_read',
          can_create: field === 'can_create',
          can_update: field === 'can_update',
          can_delete: field === 'can_delete',
          can_print: field === 'can_print',
          can_void: field === 'can_void',
        }];
      }
      return prev.map(p => p.module_id === mid ? { ...p, [field]: !p[field as keyof Permission] } : p);
    });
  };

  // Toggle all permissions for a single row
  const toggleRowAll = (mid: string, value: boolean) => {
    setPerms(prev => prev.map(p => {
      if (p.module_id !== mid) return p;
      const updated = { ...p };
      PERM_COLS.forEach(c => { (updated as any)[c.key] = value; });
      return updated;
    }));
  };

  // Check if all permissions in a row are enabled
  const isRowAllSelected = (p: Permission) => {
    return PERM_COLS.every(c => p[c.key as keyof Permission]);
  };

  // Toggle all permissions for a specific module
  const toggleModuleAll = (moduleItems: MenuNode[], value: boolean) => {
    const moduleIds = new Set<string>();
    const collectIds = (nodes: MenuNode[]) => {
      nodes.forEach(n => {
        if (n.href && permById.has(n.href)) moduleIds.add(n.href);
        if (n.children?.length) collectIds(n.children);
      });
    };
    collectIds(moduleItems);
    
    setPerms(prev => prev.map(p => {
      if (!moduleIds.has(p.module_id)) return p;
      const updated = { ...p };
      PERM_COLS.forEach(c => { (updated as any)[c.key] = value; });
      return updated;
    }));
  };

  // Toggle all permissions for all visible items
  const toggleAllVisible = (value: boolean) => {
    const visibleIds = new Set(filteredGroupedTrees.flatMap(g => {
      const ids: string[] = [];
      const walk = (nodes: MenuNode[]) => {
        nodes.forEach(n => {
          if (n.href && permById.has(n.href)) ids.push(n.href);
          if (n.children?.length) walk(n.children);
        });
      };
      walk(g.items);
      return ids;
    }));
    
    setPerms(prev => prev.map(p => {
      if (!visibleIds.has(p.module_id)) return p;
      const updated = { ...p };
      PERM_COLS.forEach(c => { (updated as any)[c.key] = value; });
      return updated;
    }));
  };

  const save = async () => {
    if (!active) return; setSaving(true);
    try { 
      // 1. Save general settings & branch access checklist
      const updatedGroup = await api.put(`/workspace/groups/${active.id}`, {
          name: active.name,
          description: active.description,
          access_scope: active.access_scope,
          accessible_branches: active.accessible_branches || []
      });
      
      // Update in local groups state array
      setGroups(prev => prev.map(g => g.id === active.id ? updatedGroup : g));
      
      // 2. Save module matrix permissions
      await api.put(`/workspace/groups/${active.id}/permissions`, { permissions: perms }); 
      
      showToast(`Hak akses dan cabang untuk ${active.name} berhasil diperbarui`, 'success');
    }
    catch (e: any) { showToast(e.message, 'error'); } finally { setSaving(false); }
  };

  const removeGroup = async () => {
    if (!active) return;
    
    // Check if group has activity / users
    if (active.user_count && active.user_count > 0) {
      showToast(
        `Grup "${active.name}" sudah memiliki ${active.user_count} pengguna aktif. Grup yang sudah ada aktifitas tidak dapat dihapus, silakan gunakan tombol Nonaktifkan (Disable).`,
        'error'
      );
      return;
    }

    confirm({
      title: `Hapus Role/Group`,
      message: `Hapus group "${active.name}"? Group ini belum memiliki aktifitas pengguna sehingga aman untuk dihapus permanen.`,
      onConfirm: async () => {
        try {
          await api.delete(`/workspace/groups/${active.id}`);
          setGroups(prev => {
            const next = prev.filter(g => g.id !== active.id);
            setActive(next.length > 0 ? next[0] : null);
            return next;
          });
          setPerms([]);
          showToast('Group berhasil dihapus', 'success');
        } catch (e: any) {
          showToast(e.message || 'Gagal menghapus group', 'error');
        }
      }
    });
  };

  const toggleGroupActive = async () => {
    if (!active) return;
    const newStatus = active.is_active === false;
    setSaving(true);
    try {
      const updated = await api.put(`/workspace/groups/${active.id}`, {
        name: active.name,
        description: active.description,
        access_scope: active.access_scope,
        group_type: active.group_type,
        jenis_bisnis: active.jenis_bisnis,
        is_active: newStatus,
        accessible_branches: active.accessible_branches || [],
      });
      setGroups(prev => prev.map(g => g.id === active.id ? updated : g));
      setActive(updated);
      showToast(newStatus ? `Grup "${active.name}" telah diaktifkan kembali` : `Grup "${active.name}" telah dinonaktifkan (disabled)`, 'success');
    } catch (e: any) {
      showToast(e.message || 'Gagal mengubah status aktif group', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveEditGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setSaving(true);
    try {
      const updatedGroup = await api.put(`/workspace/groups/${active.id}`, {
        name: editForm.name,
        description: editForm.description,
        access_scope: editForm.access_scope,
        group_type: editForm.group_type,
        jenis_bisnis: editForm.jenis_bisnis,
        is_active: editForm.is_active,
        accessible_branches: active.accessible_branches || [],
      });
      setGroups(prev => prev.map(g => g.id === active.id ? updatedGroup : g));
      setActive(updatedGroup);
      setShowEditModal(false);
      showToast('Group berhasil diperbarui', 'success');
    } catch (err: any) {
      showToast(err.message || 'Gagal memperbarui group', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredGroups = useMemo(() => {
    return groups.filter(g => {
      const q = filter.trim().toLowerCase();
      const matchesSearch = !q || g.name.toLowerCase().includes(q) || (g.description || '').toLowerCase().includes(q);
      if (!matchesSearch) return false;
      if (groupFilterCategory === 'system') return !!g.is_system;
      if (groupFilterCategory === 'custom') return !g.is_system;
      return true;
    });
  }, [groups, filter, groupFilterCategory]);

  const defaultCount = useMemo(() => groups.filter(g => g.is_system).length, [groups]);
  const customCount = useMemo(() => groups.filter(g => !g.is_system).length, [groups]);

  const visiblePerms = useMemo(() => {
    return perms.filter(p => p.module_id !== 'auth' && p.module_id !== 'workspace' && p.module_id !== '/features/garda-ai');
  }, [perms]);
  const permById = useMemo(() => {
    const m = new Map<string, Permission>();
    visiblePerms.forEach(p => m.set(p.module_id, p));
    return m;
  }, [visiblePerms]);
  const moduleGroups = useMemo(() => {
    const getModuleKey = (href: string) => {
      if (!href || !href.startsWith('/')) return 'lainnya';
      if (href.startsWith('/settings')) return 'settings';
      const seg = href.split('/').filter(Boolean)[0];
      return seg || 'lainnya';
    };

    const collectKeys = (nodes: MenuNode[], acc: Set<string>) => {
      nodes.forEach(n => {
        if (n.moduleKey) acc.add(n.moduleKey);
        else if (n.href) acc.add(getModuleKey(n.href));
        if (n.children?.length) collectKeys(n.children, acc);
      });
    };

    const keys = new Set<string>();
    collectKeys(menuTree, keys);
    visiblePerms.forEach(p => keys.add(getModuleKey(p.module_id)));

    const ordered: string[] = [];
    Object.keys(modulesMap || {}).forEach(k => {
      if (k !== 'settings' && keys.has(k)) ordered.push(k);
    });
    if (keys.has('settings')) ordered.push('settings');
    Array.from(keys).forEach(k => {
      if (!ordered.includes(k)) ordered.push(k);
    });

    const getName = (k: string) => modulesMap?.[k] || (k === 'lainnya' ? 'Lainnya' : k.toUpperCase());
    return ordered.map(k => ({ module_id: k, module_name: getName(k) }));
  }, [menuTree, visiblePerms, modulesMap]);
  const groupedTrees = useMemo(() => {
    const filterTreeByModule = (nodes: MenuNode[], moduleKey: string): MenuNode[] => {
      const out: MenuNode[] = [];
      nodes.forEach(n => {
        const childFiltered = n.children?.length ? filterTreeByModule(n.children, moduleKey) : [];
        const keepSelf = n.moduleKey === moduleKey;
        if (keepSelf || childFiltered.length) {
          out.push({ ...n, children: childFiltered });
        }
      });
      return out;
    };

    return moduleGroups.map(g => {
      let items = filterTreeByModule(menuTree, g.module_id);
      if (items.length === 1 && !items[0].href && items[0].children?.length) {
        const t = (items[0].title || '').trim().toLowerCase();
        const mn = (g.module_name || '').trim().toLowerCase();
        const mid = (g.module_id || '').trim().toLowerCase();
        if (t === mn || t === mid) {
          items = items[0].children;
        }
      }
      return { ...g, items };
    }).filter(g => g.items.length > 0);
  }, [menuTree, moduleGroups, permById]);
  const filteredGroupedTrees = useMemo(() => {
    const base = moduleFilter === 'all' ? groupedTrees : groupedTrees.filter(g => g.module_id === moduleFilter);
    const q = (menuFilter || '').trim().toLowerCase();
    if (!q) return base;

    const filterTreeByQuery = (nodes: MenuNode[]): MenuNode[] => {
      const out: MenuNode[] = [];
      nodes.forEach(n => {
        const childFiltered = n.children?.length ? filterTreeByQuery(n.children) : [];
        const href = n.href || '';
        const mi = href ? menuItems[href] : undefined;
        const hay = [
          n.title,
          n.breadcrumb,
          href,
          mi?.title || '',
          mi?.breadcrumb || ''
        ].join(' ').toLowerCase();
        const keepSelf = hay.includes(q);
        if (keepSelf || childFiltered.length) {
          out.push({ ...n, children: childFiltered });
        }
      });
      return out;
    };

    return base
      .map(g => ({ ...g, items: filterTreeByQuery(g.items) }))
      .filter(g => g.items.length > 0);
  }, [groupedTrees, moduleFilter, menuFilter, menuItems]);
  const moduleOptions = useMemo(() => {
    return [{ value: 'all', label: 'Semua Modul' }, ...moduleGroups.map(g => ({ value: g.module_id, label: g.module_name }))];
  }, [moduleGroups]);

  const renderRows = (nodes: MenuNode[], depth: number, seenPerms: Set<string>, moduleKey?: string): React.ReactNode[] => {
    const rows: React.ReactNode[] = [];
    nodes.forEach(n => {
      const hasChildren = Array.isArray(n.children) && n.children.length > 0;
      const isOpen = openNodes[n.key] ?? true;
      const indent = 10 + depth * 18;
      const rowKey = moduleKey ? `${moduleKey}__${n.key}` : n.key;

      if (n.href && permById.has(n.href)) {
        if (seenPerms.has(n.href)) {
          if (hasChildren && isOpen) {
            rows.push(...renderRows(n.children, depth + 1, seenPerms, moduleKey));
          }
          return;
        }
        seenPerms.add(n.href);
        const p = permById.get(n.href)!;
        rows.push(
          <tr key={rowKey}>
            <td>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: indent }}>
                {hasChildren ? (
                  <button
                    onClick={() => setOpenNodes(prev => ({ ...prev, [n.key]: !(prev[n.key] ?? true) }))}
                    style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                    aria-label={isOpen ? 'Tutup' : 'Buka'}
                  >
                    <ChevronRight size={14} style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }} />
                  </button>
                ) : (
                  <span style={{ width: 14 }} />
                )}
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{menuItems[p.module_id]?.title || n.title || p.module_id}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{menuItems[p.module_id]?.breadcrumb || n.breadcrumb || p.module_id}</div>
                </div>
                <button
                  onClick={() => toggleRowAll(p.module_id, !isRowAllSelected(p))}
                  style={{
                    fontSize: 9, padding: '2px 6px', borderRadius: 4, border: '1px solid #e2e8f0',
                    background: isRowAllSelected(p) ? '#f0fdf4' : 'white',
                    color: isRowAllSelected(p) ? '#16a34a' : '#64748b',
                    cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap'
                  }}
                  title={isRowAllSelected(p) ? 'Uncheck semua' : 'Check semua'}
                >
                  {isRowAllSelected(p) ? 'ALL' : 'ALL'}
                </button>
              </div>
            </td>
            {PERM_COLS.map(c => {
              const on = p[c.key as keyof Permission] as boolean;
              return (
                <td key={c.key} style={{ textAlign: 'center' }}>
                  <button
                    onClick={() => toggle(p.module_id, c.key)}
                    style={{
                      width: 24, height: 24, borderRadius: 6, border: 'none',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: on ? c.color : 'var(--surface-hover)',
                      color: on ? 'white' : 'var(--text-faint)',
                      cursor: 'pointer', transition: 'all 0.2s', margin: '0 auto'
                    }}
                  >
                    {on ? <Check size={14} strokeWidth={3} /> : <X size={12} />}
                  </button>
                </td>
              );
            })}
          </tr>
        );
      } else if (!n.href) {
        rows.push(
          <tr key={rowKey}>
            <td colSpan={PERM_COLS.length + 1} style={{ padding: 0 }}>
              <div
                onClick={() => hasChildren && setOpenNodes(prev => ({ ...prev, [n.key]: !(prev[n.key] ?? true) }))}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: hasChildren ? 'pointer' : 'default',
                  padding: '10px 12px',
                  paddingLeft: indent,
                  background: '#f8fafc',
                  borderTop: '1px solid var(--border)',
                  borderBottom: '1px solid var(--border)'
                }}
              >
                {hasChildren ? (
                  <ChevronRight size={14} style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }} />
                ) : (
                  <span style={{ width: 14 }} />
                )}
                <div style={{ fontWeight: 900, fontSize: 12, letterSpacing: 0.2, color: 'var(--text-sub)' }}>
                  {n.title}
                </div>
              </div>
            </td>
          </tr>
        );
      }

      if (hasChildren && isOpen) {
        rows.push(...renderRows(n.children, depth + 1, seenPerms, moduleKey));
      }
    });
    return rows;
  };
  const countPermNodes = (nodes: MenuNode[]): number => {
    let c = 0;
    const seen = new Set<string>();
    const walk = (arr: MenuNode[]) => {
      arr.forEach(n => {
        if (n.href && permById.has(n.href) && !seen.has(n.href)) {
          seen.add(n.href);
          c += 1;
        }
        if (n.children?.length) walk(n.children);
      });
    };
    walk(nodes);
    return c;
  };

  return (
    <div className="erp-page relative" style={{ flexDirection: 'row' }}>
      <LoadingOverlay loading={loading} text="Memuat otoritas group..." />
      
      {/* ── LEFT SIDEBAR: GROUPS ── */}
      <div style={{ width: 340, borderRight: '1px solid var(--border)', background: 'white', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h2 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>Master Groups</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="erp-btn" onClick={seedDefaultGroups} disabled={seeding} title="Buat/Reset 12 group default modul ANVIEO ERP" style={{ fontSize: 11, padding: '4px 10px', border: '1px solid var(--brand)', color: 'var(--brand)', background: '#eff6ff' }}>
                {seeding ? <Loader2 className="erp-spin" size={12} /> : <Shield size={12} />} Default
              </button>
              {canCreate && (
                <button className="erp-btn erp-btn-primary" style={{ width: 32, padding: 0 }} onClick={() => setShowModal(true)} title="Tambah Custom Group Baru">
                  <Plus size={16} />
                </button>
              )}
            </div>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 10 }}>
            Kelola hak akses default modul & custom group.
          </div>

          {/* Category Tabs: Semua, Default, Custom */}
          <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 3, borderRadius: 8, marginBottom: 10 }}>
            <button
              onClick={() => setGroupFilterCategory('all')}
              style={{
                flex: 1, padding: '4px 8px', fontSize: 11, fontWeight: 600, border: 'none', borderRadius: 6,
                background: groupFilterCategory === 'all' ? 'white' : 'transparent',
                color: groupFilterCategory === 'all' ? 'var(--brand)' : 'var(--text-sub)',
                boxShadow: groupFilterCategory === 'all' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                cursor: 'pointer', transition: 'all 0.15s'
              }}
            >
              Semua ({groups.length})
            </button>
            <button
              onClick={() => setGroupFilterCategory('system')}
              style={{
                flex: 1, padding: '4px 8px', fontSize: 11, fontWeight: 600, border: 'none', borderRadius: 6,
                background: groupFilterCategory === 'system' ? 'white' : 'transparent',
                color: groupFilterCategory === 'system' ? '#1e40af' : 'var(--text-sub)',
                boxShadow: groupFilterCategory === 'system' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                cursor: 'pointer', transition: 'all 0.15s'
              }}
            >
              Default ({defaultCount})
            </button>
            <button
              onClick={() => setGroupFilterCategory('custom')}
              style={{
                flex: 1, padding: '4px 8px', fontSize: 11, fontWeight: 600, border: 'none', borderRadius: 6,
                background: groupFilterCategory === 'custom' ? 'white' : 'transparent',
                color: groupFilterCategory === 'custom' ? 'var(--brand)' : 'var(--text-sub)',
                boxShadow: groupFilterCategory === 'custom' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                cursor: 'pointer', transition: 'all 0.15s'
              }}
            >
              Custom ({customCount})
            </button>
          </div>

          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32, width: '100%' }} placeholder="Cari group..." value={filter} onChange={e => setFilter(e.target.value)} />
          </div>
        </div>

        <div className="erp-scroll" style={{ padding: 0 }}>
          {filteredGroups.length === 0 && !loading ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-faint)' }}>
              <Shield size={32} style={{ opacity: 0.2, marginBottom: 8 }} />
              <div style={{ fontSize: 12 }}>Tidak ada group ditemukan.</div>
              <div style={{ fontSize: 11, marginTop: 4 }}>Klik <strong>Default</strong> untuk membuat group bawaan sistem.</div>
            </div>
          ) : filteredGroups.map(g => {
                const sc = SCOPES[g.access_scope] || SCOPES.branch;
                const ScIcon = sc.icon;
                return (
                  <div 
                    key={g.id}
                    onClick={() => setActive(g)}
                    style={{
                      padding: '12px 20px', borderBottom: '1px solid var(--border)', cursor: 'pointer',
                      background: active?.id === g.id ? 'var(--brand-light)' : 'transparent',
                      borderLeft: active?.id === g.id ? '4px solid var(--brand)' : '4px solid transparent',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontWeight: 700, fontSize: 13, color: g.is_active === false ? '#94a3b8' : (active?.id === g.id ? 'var(--brand)' : 'var(--text-main)'), lineHeight: 1.35 }}>
                        {g.name}
                      </span>
                      <ChevronRight size={14} color="var(--text-faint)" style={{ flexShrink: 0 }} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                      {g.is_active === false && (
                        <span style={{ fontSize: 9, padding: '1.5px 6px', borderRadius: 4, background: '#fee2e2', color: '#dc2626', fontWeight: 700, letterSpacing: 0.3 }}>
                          NON-AKTIF
                        </span>
                      )}
                      {g.jenis_bisnis && (
                        <span style={{ fontSize: 9, padding: '1.5px 6px', borderRadius: 4, background: '#fef3c7', color: '#b45309', fontWeight: 700, letterSpacing: 0.3 }}>
                          {g.jenis_bisnis}
                        </span>
                      )}
                      {g.is_system ? (
                        <span style={{ fontSize: 9, padding: '1.5px 6px', borderRadius: 4, background: '#dbeafe', color: '#1e40af', fontWeight: 700, letterSpacing: 0.3, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Lock size={9} /> Default
                        </span>
                      ) : (
                        <span style={{ fontSize: 9, padding: '1.5px 6px', borderRadius: 4, background: '#f1f5f9', color: '#64748b', fontWeight: 700, letterSpacing: 0.3 }}>
                          Custom
                        </span>
                      )}
                      {g.group_type && GROUP_TYPE_LABELS[g.group_type] && (
                        <span style={{ fontSize: 9, padding: '1.5px 6px', borderRadius: 4, background: `${GROUP_TYPE_LABELS[g.group_type].color}15`, color: GROUP_TYPE_LABELS[g.group_type].color, fontWeight: 700, letterSpacing: 0.3 }}>
                          {GROUP_TYPE_LABELS[g.group_type].label}
                        </span>
                      )}
                      <span className={`erp-badge ${sc.badge}`} style={{ fontSize: 9, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <ScIcon size={10} /> {sc.label.toUpperCase()}
                      </span>
                      {g.user_count !== undefined && (
                        <span style={{ fontSize: 9, padding: '1.5px 6px', borderRadius: 4, background: '#f8fafc', border: '1px solid #e2e8f0', color: '#64748b', fontWeight: 600 }}>
                          {g.user_count} user
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
        </div>
      </div>

      {/* ── RIGHT CONTENT: PERMISSIONS ── */}
      <div className="erp-scroll" style={{ background: 'var(--bg)', padding: 0 }}>
        {active ? (
          <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Sticky Top Header */}
            <div
              style={{
                position: 'sticky',
                top: 0,
                zIndex: 40,
                background: 'var(--bg)',
                borderBottom: '1px solid var(--border)',
                padding: '16px 24px',
                backdropFilter: 'blur(8px)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)'
              }}
            >
              <div style={{ maxWidth: 1000, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'nowrap' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0, maxWidth: '55%' }}>
                  {/* Baris 1: Judul Utama + Ikon Keterangan Tooltip di samping kanan judul */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }} ref={descTooltipRef}>
                    <h1 
                      style={{ 
                        fontSize: 18, 
                        fontWeight: 800, 
                        margin: 0, 
                        color: 'var(--text-main)',
                        whiteSpace: 'nowrap', 
                        overflow: 'hidden', 
                        textOverflow: 'ellipsis' 
                      }}
                      title={`Hak Akses: ${active.name}`}
                    >
                      Hak Akses: {active.name}
                    </h1>

                    {active.description && (
                      <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => setShowDescTooltip(prev => !prev)}
                          style={{
                            background: showDescTooltip ? '#dbeafe' : 'transparent',
                            border: 'none',
                            borderRadius: '50%',
                            padding: 4,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: showDescTooltip ? '#1e40af' : '#2563eb',
                            transition: 'all 0.15s'
                          }}
                          title={showDescTooltip ? "Tutup keterangan" : "Klik untuk melihat keterangan info peran"}
                          aria-label="Keterangan Role"
                        >
                          <HelpCircle size={16} />
                        </button>

                        {/* Floating Tooltip Bubble */}
                        {showDescTooltip && (
                          <div
                            style={{
                              position: 'absolute',
                              top: 'calc(100% + 8px)',
                              left: 0,
                              zIndex: 100,
                              width: 320,
                              maxWidth: '85vw',
                              background: '#1e293b',
                              color: '#f8fafc',
                              padding: '12px 14px',
                              borderRadius: 8,
                              fontSize: 12,
                              lineHeight: 1.5,
                              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2)',
                              border: '1px solid #334155',
                              animation: 'fadeIn 0.15s ease-out'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                              <span style={{ fontWeight: 700, fontSize: 11, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                Keterangan Peran / Group
                              </span>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setShowDescTooltip(false); }}
                                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, lineHeight: 1 }}
                              >
                                <X size={12} />
                              </button>
                            </div>
                            <div style={{ color: '#e2e8f0', wordBreak: 'break-word' }}>
                              {active.description}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Baris 2: Badge dipindahkan di bawah judul */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {active.jenis_bisnis && (
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: '#fef3c7', color: '#b45309', fontWeight: 700 }}>
                        {active.jenis_bisnis}
                      </span>
                    )}
                    {active.is_active === false ? (
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: '#fee2e2', color: '#dc2626', fontWeight: 700 }}>
                        Non-Aktif (Disabled)
                      </span>
                    ) : (
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: '#dcfce7', color: '#15803d', fontWeight: 600 }}>
                        Aktif
                      </span>
                    )}
                    {active.is_system ? (
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: '#dbeafe', color: '#1e40af', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Lock size={10} /> Default Sistem
                      </span>
                    ) : (
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: '#f1f5f9', color: '#475569', fontWeight: 600 }}>
                        Custom Group
                      </span>
                    )}
                    {active.group_type && GROUP_TYPE_LABELS[active.group_type] && (
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: `${GROUP_TYPE_LABELS[active.group_type].color}15`, color: GROUP_TYPE_LABELS[active.group_type].color, fontWeight: 600 }}>
                        {GROUP_TYPE_LABELS[active.group_type].label}
                      </span>
                    )}
                    {active.access_scope && SCOPES[active.access_scope] && (
                      <span className={`erp-badge ${SCOPES[active.access_scope].badge}`} style={{ fontSize: 9, padding: '2px 6px' }}>
                        {SCOPES[active.access_scope].label}
                      </span>
                    )}
                    {active.user_count !== undefined && (
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: '#f8fafc', border: '1px solid #e2e8f0', color: '#475569', fontWeight: 600 }}>
                        {active.user_count} Pengguna
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
                  {canUpdate && (
                    <button className="erp-btn" onClick={() => setShowEditModal(true)} disabled={saving || loadingP} style={{ border: '1px solid var(--border)', whiteSpace: 'nowrap' }}>
                      <Pencil size={14} /> Edit Group
                    </button>
                  )}
                  {canUpdate && (
                    <button 
                      className="erp-btn" 
                      onClick={toggleGroupActive} 
                      disabled={saving || loadingP} 
                      style={{ 
                        border: '1px solid var(--border)', 
                        color: active.is_active === false ? '#059669' : '#d97706',
                        background: active.is_active === false ? 'rgba(16, 185, 129, 0.08)' : 'rgba(217, 119, 6, 0.08)',
                        whiteSpace: 'nowrap'
                      }}
                      title={active.is_active === false ? "Aktifkan kembali grup ini" : "Nonaktifkan grup (status disabled)"}
                    >
                      {active.is_active === false ? 'Aktifkan Group' : 'Disable (Nonaktifkan)'}
                    </button>
                  )}
                  {canDelete && (
                    <button 
                      className="erp-btn" 
                      onClick={removeGroup} 
                      disabled={saving || loadingP} 
                      style={{ 
                        border: '1px solid var(--border)', 
                        color: (active.user_count && active.user_count > 0) ? '#94a3b8' : 'var(--danger)',
                        cursor: (active.user_count && active.user_count > 0) ? 'not-allowed' : 'pointer',
                        whiteSpace: 'nowrap' 
                      }}
                      title={(active.user_count && active.user_count > 0) ? `Grup memiliki ${active.user_count} user aktif, tidak dapat dihapus. Silakan gunakan tombol Disable.` : 'Hapus group (belum ada aktifitas pengguna)'}
                    >
                      <Trash2 size={14} /> Hapus
                    </button>
                  )}
                  <button className="erp-btn erp-btn-primary" onClick={save} disabled={saving || loadingP} style={{ whiteSpace: 'nowrap' }}>
                    {saving ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />} Simpan Izin
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Content */}
            <div style={{ maxWidth: 1000, margin: '0 auto', padding: '24px', width: '100%' }}>
              <div className="erp-card">
              <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="erp-card-label"><Shield size={14} /> Matriks Izin Modul</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <select
                    className="erp-input"
                    value={moduleFilter}
                    onChange={e => setModuleFilter(e.target.value)}
                    style={{ height: 34, padding: '0 10px', fontSize: 12, minWidth: 190 }}
                    aria-label="Filter modul"
                  >
                    {moduleOptions.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <div style={{ position: 'relative' }}>
                    <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-faint)' }} />
                    <input
                      className="erp-input"
                      value={menuFilter}
                      onChange={e => setMenuFilter(e.target.value)}
                      placeholder="Cari menu/form..."
                      style={{ height: 34, paddingLeft: 32, paddingRight: 10, fontSize: 12, width: 260 }}
                      aria-label="Cari menu"
                    />
                  </div>
                </div>
              </div>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: '40%' }}>Menu / Form</th>
                    {PERM_COLS.map(c => <th key={c.key} style={{ textAlign: 'center' }}>{c.label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {loadingP ? (
                    <tr><td colSpan={PERM_COLS.length + 1} style={{ textAlign: 'center', padding: 60 }}><Loader2 className="erp-spin" /></td></tr>
                  ) : filteredGroupedTrees.flatMap(g => {
                    const isOpen = openModules[g.module_id] ?? true;
                    const total = countPermNodes(g.items);
                    return [
                      <tr key={`__mod__${g.module_id}`}>
                        <td colSpan={PERM_COLS.length + 1} style={{ padding: 0 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10,
                              padding: '12px 12px',
                              background: '#0f172a',
                              color: 'white',
                              cursor: 'pointer'
                            }}
                          >
                            <div 
                              style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}
                              onClick={() => setOpenModules(prev => ({ ...prev, [g.module_id]: !(prev[g.module_id] ?? true) }))}
                            >
                              <ChevronRight size={16} style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }} />
                              <div style={{ fontWeight: 900, fontSize: 12, letterSpacing: 0.3 }}>
                                {g.module_name}
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <button
                                onClick={(e) => { e.stopPropagation(); toggleModuleAll(g.items, true); }}
                                style={{
                                  fontSize: 9, padding: '2px 8px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.3)',
                                  background: 'rgba(255,255,255,0.1)', color: 'white', cursor: 'pointer', fontWeight: 600
                                }}
                                title="Check semua di modul ini"
                              >
                                ALL
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); toggleModuleAll(g.items, false); }}
                                style={{
                                  fontSize: 9, padding: '2px 8px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.3)',
                                  background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', fontWeight: 600
                                }}
                                title="Uncheck semua di modul ini"
                              >
                                NONE
                              </button>
                              <span style={{ fontSize: 11, opacity: 0.85 }}>
                                {total} menu
                              </span>
                            </div>
                          </div>
                        </td>
                      </tr>,
                      ...(isOpen ? renderRows(g.items, 0, new Set<string>(), g.module_id) : [])
                    ];
                  })}
                </tbody>
              </table>
            </div>

            {/* ── HAK AKSES FITUR: CHATBOT GARDA AI ── */}
            <div className="erp-card" style={{ marginTop: 20 }}>
              <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Bot size={16} style={{ color: '#6366f1' }} />
                  Hak Akses Fitur: Chatbot Garda AI (Header & Slider)
                </span>
                <span style={{ 
                  fontSize: 10, 
                  fontWeight: 700, 
                  padding: '3px 10px', 
                  borderRadius: 12,
                  background: perms.find(p => p.module_id === '/features/garda-ai')?.can_read ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                  color: perms.find(p => p.module_id === '/features/garda-ai')?.can_read ? '#10b981' : '#ef4444',
                  border: `1px solid ${perms.find(p => p.module_id === '/features/garda-ai')?.can_read ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
                }}>
                  {perms.find(p => p.module_id === '/features/garda-ai')?.can_read ? 'AKSES AKTIF' : 'TERKUNCI (DEFAULT)'}
                </span>
              </div>
              <div style={{ padding: 20 }}>
                <label 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 14, 
                    cursor: 'pointer',
                    padding: '16px',
                    borderRadius: 10,
                    background: perms.find(p => p.module_id === '/features/garda-ai')?.can_read ? 'rgba(99, 102, 241, 0.06)' : 'var(--surface-hover)',
                    border: perms.find(p => p.module_id === '/features/garda-ai')?.can_read ? '1px solid rgba(99, 102, 241, 0.35)' : '1px solid var(--border)',
                    transition: 'all 0.2s'
                  }}
                >
                  <input 
                    type="checkbox" 
                    checked={Boolean(perms.find(p => p.module_id === '/features/garda-ai')?.can_read)}
                    onChange={() => toggle('/features/garda-ai', 'can_read')}
                    style={{ 
                      cursor: 'pointer',
                      accentColor: '#6366f1',
                      width: 18,
                      height: 18,
                      flexShrink: 0
                    }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: perms.find(p => p.module_id === '/features/garda-ai')?.can_read ? '#4338ca' : 'var(--text-main)' }}>
                        Izinkan Penggunaan Chatbot Garda AI (Animasi Bola Header & Chat Slider)
                      </span>
                      <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: '#e0e7ff', color: '#4338ca', fontWeight: 600 }}>
                        Default: Terkunci
                      </span>
                    </div>
                    <span style={{ fontSize: 11, color: perms.find(p => p.module_id === '/features/garda-ai')?.can_read ? '#4f46e5' : 'var(--text-faint)', lineHeight: 1.4 }}>
                      Jika dicentang, pengguna dalam role/group ini diizinkan untuk melihat animasi bola Garda AI di header navigasi dan membuka panel slider Chatbot Garda AI. Jika tidak dicentang (default), animasi header dan slider obrolan AI akan disembunyikan dan endpoint ditolak.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* ── CAKUPAN AKSES DATA (REVISION) ── */}
            <div className="erp-card" style={{ marginTop: 20 }}>
              <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="erp-card-label">
                  <Shield size={14} style={{ marginRight: 6 }} />
                  Cakupan Akses Data (Global Scope)
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Otoritas Visibilitas Data</span>
              </div>
              <div style={{ padding: 20 }}>
                <label 
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 12, 
                    cursor: 'pointer',
                    padding: '16px',
                    borderRadius: 10,
                    background: active.access_scope === 'global' ? '#f0f7ff' : 'var(--surface-hover)',
                    border: active.access_scope === 'global' ? '1px solid #bfdbfe' : '1px solid var(--border)',
                    transition: 'all 0.2s'
                  }}
                >
                  <input 
                    type="checkbox" 
                    checked={active.access_scope === 'global'}
                    onChange={e => {
                      const isChecked = e.target.checked;
                      setActive(prev => prev ? { ...prev, access_scope: isChecked ? 'global' : 'branch' } : null);
                    }}
                    style={{ 
                      cursor: 'pointer',
                      accentColor: 'var(--brand)',
                      width: 18,
                      height: 18
                    }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: active.access_scope === 'global' ? '#1e40af' : 'var(--text-main)' }}>
                      Dapat Melihat / Mengakses Seluruh Data Cabang (HO & Semua Cabang)
                    </span>
                    <span style={{ fontSize: 11, color: active.access_scope === 'global' ? '#2563eb' : 'var(--text-faint)' }}>
                      Aktifkan centang ini jika grup ini diizinkan untuk melihat data seluruh cabang tanpa batasan wilayah cabang penempatan masing-masing.
                    </span>
                  </div>
                </label>
              </div>
            </div>
            
            <div id="role-detail-info" style={{ marginTop: 20, padding: 16, background: '#eff6ff', borderRadius: 8, border: '1px solid #bfdbfe', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {active.description && (
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <HelpCircle size={18} color="#2563eb" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: 12, color: '#1e40af', lineHeight: 1.5 }}>
                    <strong>Deskripsi Lengkap Peran ({active.name}):</strong> {active.description}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <Info size={18} color="#2563eb" style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: 12, color: '#1e40af', lineHeight: 1.5 }}>
                  <strong>Informasi Scope:</strong> User dalam group ini memiliki cakupan akses <strong>{SCOPES[active.access_scope]?.label || SCOPES.branch.label}</strong>. 
                  Hal ini berarti mereka {active.access_scope === 'global' ? 'dapat mengakses seluruh data di semua cabang.' : 'hanya dapat mengakses data di cabang tempat mereka ditugaskan.'}
                </div>
              </div>
            </div>
            </div>
          </div>
        ) : (
          <div className="erp-empty" style={{ height: '100%', padding: '40px' }}>
            <Lock size={64} style={{ opacity: 0.1, marginBottom: 12 }} />
            <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-sub)' }}>Pilih Group Otoritas</span>
            <p style={{ margin: 0, fontSize: 13 }}>Silakan pilih salah satu group dari daftar di sebelah kiri untuk mengatur izin.</p>
          </div>
        )}
      </div>

      {/* CREATE MODAL */}
      {showModal && (
        <div className="erp-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 450 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Tambah Master Group Baru</span>
              <button className="erp-btn erp-btn-icon" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={createGroup}>
              <div className="erp-modal-body">
                <div className="erp-form">
                  <div className="erp-field">
                    <label className="erp-label">Nama Group Otoritas</label>
                    <input className="erp-input" required placeholder="Contoh: Manager Operasional" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Jenis Bisnis / Unit Usaha</label>
                    <select className="erp-select" value={form.jenis_bisnis} onChange={e => setForm({ ...form, jenis_bisnis: e.target.value })}>
                      <option value="Restoran, Cafe & Bar">Restoran, Cafe & Bar (F&B)</option>
                      <option value="Hotel">Hotel</option>
                      <option value="Resort & Spa">Resort & Spa</option>
                      <option value="Villa & Residence">Villa & Residence</option>
                      <option value="Semua Unit Bisnis">Semua Unit Bisnis (Holding / Global)</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Tipe Group</label>
                    <select className="erp-select" value={form.group_type} onChange={e => setForm({ ...form, group_type: e.target.value })}>
                      <option value="ho">Head Office (HO)</option>
                      <option value="kanwil">Kanwil / Regional</option>
                      <option value="cabang">Cabang</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label" style={{ marginBottom: 8, display: 'block' }}>Cakupan Akses Data</label>
                    <label 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: 10, 
                        cursor: 'pointer',
                        padding: '12px',
                        borderRadius: 8,
                        background: form.access_scope === 'global' ? '#f0f7ff' : 'var(--surface-hover)',
                        border: form.access_scope === 'global' ? '1px solid #bfdbfe' : '1px solid var(--border)',
                        transition: 'all 0.2s'
                      }}
                    >
                      <input 
                        type="checkbox" 
                        checked={form.access_scope === 'global'}
                        onChange={e => {
                          setForm({ ...form, access_scope: e.target.checked ? 'global' : 'branch' });
                        }}
                        style={{ 
                          cursor: 'pointer',
                          accentColor: 'var(--brand)',
                          width: 16,
                          height: 16
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: form.access_scope === 'global' ? '#1e40af' : 'var(--text-main)' }}>
                          Dapat Melihat / Mengakses Seluruh Data Cabang (HO & Semua Cabang)
                        </span>
                        <span style={{ fontSize: 10, color: form.access_scope === 'global' ? '#2563eb' : 'var(--text-faint)' }}>
                          Bila dinonaktifkan, akses dibatasi pada cabang penugasan user.
                        </span>
                      </div>
                    </label>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Deskripsi Peran</label>
                    <textarea className="erp-textarea" rows={3} placeholder="Jelaskan peran dan tanggung jawab group ini..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? <Loader2 className="erp-spin" size={14} /> : <Plus size={14} />} Buat Master Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {showEditModal && active && (
        <div className="erp-overlay" onClick={e => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 450 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="erp-modal-title">Edit Group: {active.name}</span>
                {active.is_system && (
                  <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: '#dbeafe', color: '#1e40af', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Lock size={10} /> Default
                  </span>
                )}
              </div>
              <button className="erp-btn erp-btn-icon" onClick={() => setShowEditModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={saveEditGroup}>
              <div className="erp-modal-body">
                {active.is_system && (
                  <div style={{ padding: '10px 14px', background: '#eff6ff', borderRadius: 8, border: '1px solid #bfdbfe', marginBottom: 16, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <Lock size={16} color="#1e40af" style={{ flexShrink: 0, marginTop: 2 }} />
                    <div style={{ fontSize: 11, color: '#1e40af', lineHeight: 1.4 }}>
                      <strong>Grup Default Sistem:</strong> Nama dan tipe grup dikunci agar tetap standar. Anda tetap dapat menyesuaikan deskripsi peran, cakupan data, dan mengatur hak akses (roles) modul di tabel matriks.
                    </div>
                  </div>
                )}
                <div className="erp-form">
                  <div className="erp-field">
                    <label className="erp-label">Nama Group</label>
                    <input 
                      className="erp-input" 
                      required 
                      placeholder="Nama group" 
                      value={editForm.name} 
                      onChange={e => setEditForm({ ...editForm, name: e.target.value })} 
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Jenis Bisnis / Unit Usaha</label>
                    <select 
                      className="erp-select" 
                      value={editForm.jenis_bisnis} 
                      onChange={e => setEditForm({ ...editForm, jenis_bisnis: e.target.value })}
                    >
                      <option value="Restoran, Cafe & Bar">Restoran, Cafe & Bar (F&B)</option>
                      <option value="Hotel">Hotel</option>
                      <option value="Resort & Spa">Resort & Spa</option>
                      <option value="Villa & Residence">Villa & Residence</option>
                      <option value="Semua Unit Bisnis">Semua Unit Bisnis (Holding / Global)</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Status Aktif Grup</label>
                    <label 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: 10, 
                        cursor: 'pointer',
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: editForm.is_active ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                        border: editForm.is_active ? '1px solid #a7f3d0' : '1px solid #fecaca'
                      }}
                    >
                      <input 
                        type="checkbox" 
                        checked={editForm.is_active} 
                        onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })}
                        style={{ width: 16, height: 16, accentColor: 'var(--brand)', cursor: 'pointer' }}
                      />
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: editForm.is_active ? '#065f46' : '#991b1b' }}>
                          {editForm.is_active ? 'Grup Aktif' : 'Grup Dinonaktifkan (Disabled)'}
                        </div>
                        <div style={{ fontSize: 10, color: editForm.is_active ? '#047857' : '#b91c1c' }}>
                          {editForm.is_active ? 'Dapat dipilih dan digunakan oleh user' : 'Grup tidak dapat dipilih untuk penugasan user baru'}
                        </div>
                      </div>
                    </label>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Tipe Group</label>
                    <select 
                      className="erp-select" 
                      value={editForm.group_type} 
                      onChange={e => setEditForm({ ...editForm, group_type: e.target.value })}
                    >
                      <option value="ho">Head Office (HO)</option>
                      <option value="kanwil">Kanwil / Regional</option>
                      <option value="cabang">Cabang</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label" style={{ marginBottom: 8, display: 'block' }}>Cakupan Akses Data</label>
                    <label 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: 10, 
                        cursor: 'pointer',
                        padding: '12px',
                        borderRadius: 8,
                        background: editForm.access_scope === 'global' ? '#f0f7ff' : 'var(--surface-hover)',
                        border: editForm.access_scope === 'global' ? '1px solid #bfdbfe' : '1px solid var(--border)',
                        transition: 'all 0.2s'
                      }}
                    >
                      <input 
                        type="checkbox" 
                        checked={editForm.access_scope === 'global'}
                        onChange={e => {
                          setEditForm({ ...editForm, access_scope: e.target.checked ? 'global' : 'branch' });
                        }}
                        style={{ 
                          cursor: 'pointer',
                          accentColor: 'var(--brand)',
                          width: 16,
                          height: 16
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: editForm.access_scope === 'global' ? '#1e40af' : 'var(--text-main)' }}>
                          Dapat Melihat / Mengakses Seluruh Data Cabang (HO & Semua Cabang)
                        </span>
                        <span style={{ fontSize: 10, color: editForm.access_scope === 'global' ? '#2563eb' : 'var(--text-faint)' }}>
                          Bila dinonaktifkan, akses dibatasi pada cabang penugasan user.
                        </span>
                      </div>
                    </label>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Deskripsi</label>
                    <textarea className="erp-textarea" rows={3} placeholder="Jelaskan peran dan tanggung jawab group ini..." value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowEditModal(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />} Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
