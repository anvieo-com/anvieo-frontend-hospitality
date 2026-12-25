'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { api } from '@/lib/api';
import { useLayout } from '@/components/LayoutProvider';
import LoadingOverlay from "@/components/LoadingOverlay";
import { Save, List as ListIcon, RefreshCw, ChevronRight, ChevronDown, GripVertical, ChevronsDown, ChevronsUp } from 'lucide-react';

interface MenuItem {
  title: string;
  icon?: string;
  href?: string;
  subItems?: MenuItem[];
}

interface MenuNode extends MenuItem {
  id: string;
  children: MenuNode[];
  depth: number;
}

export default function MenuPositionPage() {
  const { showToast } = useLayout();
  const [menuData, setMenuData] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  
  // Drag state
  const [draggedItem, setDraggedItem] = useState<{ path: number[] } | null>(null);
  const [dropTarget, setDropTarget] = useState<{ path: number[]; position: 'before' | 'after' | 'inside' } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/workspace/config');
      if (res.menu) {
        setMenuData(res.menu);
        // Expand all nodes by default - collect all nodeIds
        const allIds = new Set<string>();
        const collectIds = (items: MenuItem[], parentPath: number[]) => {
          items.forEach((item, idx) => {
            const currentPath = [...parentPath, idx];
            const nodeId = `node.${currentPath.join('.')}`;
            allIds.add(nodeId);
            if (item.subItems?.length) {
              collectIds(item.subItems, currentPath);
            }
          });
        };
        collectIds(res.menu, []);
        setExpandedNodes(allIds);
      }
    } catch (e: any) {
      showToast(e.message || "Gagal memuat konfigurasi menu", 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExpandAll = () => {
    const allIds = new Set<string>();
    const collectIds = (items: MenuItem[], parentPath: number[]) => {
      items.forEach((item, idx) => {
        const currentPath = [...parentPath, idx];
        const nodeId = `node.${currentPath.join('.')}`;
        allIds.add(nodeId);
        if (item.subItems?.length) {
          collectIds(item.subItems, currentPath);
        }
      });
    };
    collectIds(menuData, []);
    setExpandedNodes(allIds);
  };

  const handleCollapseAll = () => {
    setExpandedNodes(new Set());
  };

  // Get item at path
  const getItemAtPath = (path: number[]): MenuItem | null => {
    let current: any = menuData;
    for (let i = 0; i < path.length; i++) {
      if (!current[path[i]]) return null;
      if (i === path.length - 1) return current[path[i]];
      current = current[path[i]].subItems || [];
    }
    return null;
  };

  // Get parent array at path
  const getParentArray = (path: number[]): MenuItem[] => {
    if (path.length === 1) return menuData;
    let current: any = menuData;
    for (let i = 0; i < path.length - 1; i++) {
      if (!current[path[i]]) return [];
      current = current[path[i]].subItems || [];
    }
    return current;
  };

  // Move item
  const moveItem = (fromPath: number[], toPath: number[], position: 'before' | 'after' | 'inside') => {
    setMenuData(prev => {
      const newData = JSON.parse(JSON.stringify(prev));
      
      // Get source item
      let sourceParent = newData;
      for (let i = 0; i < fromPath.length - 1; i++) {
        sourceParent = sourceParent[fromPath[i]].subItems;
      }
      const sourceIdx = fromPath[fromPath.length - 1];
      const [removed] = sourceParent.splice(sourceIdx, 1);
      
      // Calculate target path after removal
      let targetPath = [...toPath];
      
      // Adjust target index if source was before target in same parent
      if (fromPath.length === toPath.length) {
        const sameParent = fromPath.slice(0, -1).every((v, i) => v === toPath[i]);
        if (sameParent && sourceIdx < toPath[toPath.length - 1]) {
          targetPath[targetPath.length - 1]--;
        }
      }
      
      // Insert at target
      if (position === 'inside') {
        let targetNode = newData;
        for (let i = 0; i < targetPath.length; i++) {
          if (!targetNode[targetPath[i]].subItems) {
            targetNode[targetPath[i]].subItems = [];
          }
          if (i === targetPath.length - 1) {
            targetNode[targetPath[i]].subItems.push(removed);
          } else {
            targetNode = targetNode[targetPath[i]].subItems;
          }
        }
      } else {
        let targetParent = newData;
        for (let i = 0; i < targetPath.length - 1; i++) {
          targetParent = targetParent[targetPath[i]].subItems;
        }
        const targetIdx = targetPath[targetPath.length - 1];
        const insertIdx = position === 'before' ? targetIdx : targetIdx + 1;
        targetParent.splice(insertIdx, 0, removed);
      }
      
      return newData;
    });
  };

  const handleDragStart = (e: React.DragEvent, path: number[]) => {
    setDraggedItem({ path });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify(path));
  };

  const handleDragOver = (e: React.DragEvent, path: number[]) => {
    e.preventDefault();
    if (!draggedItem) return;
    
    // Prevent dropping on self
    if (JSON.stringify(draggedItem.path) === JSON.stringify(path)) return;
    
    // Prevent dropping on descendant
    const isDescendant = path.length > draggedItem.path.length && 
      draggedItem.path.every((v, i) => v === path[i]);
    if (isDescendant) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const height = rect.height;
    
    let position: 'before' | 'after' | 'inside';
    if (y < height * 0.25) {
      position = 'before';
    } else if (y > height * 0.75) {
      position = 'after';
    } else {
      position = 'inside';
    }
    
    setDropTarget({ path, position });
  };

  const handleDragEnd = () => {
    if (draggedItem && dropTarget) {
      moveItem(draggedItem.path, dropTarget.path, dropTarget.position);
    }
    setDraggedItem(null);
    setDropTarget(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const moduleOrder = menuData
        .map((item: any) => item._module_id)
        .filter(Boolean);
      
      // Build clean menu config (strip internal fields, keep structure)
      const cleanMenu = (items: any[]): any[] => items.map(item => {
        const clean: any = { title: item.title };
        if (item.icon) clean.icon = item.icon;
        if (item.href) clean.href = item.href;
        if (item._module_id) clean._module_id = item._module_id;
        if (item.subItems?.length) clean.subItems = cleanMenu(item.subItems);
        return clean;
      });
      
      await api.post('/workspace/menu-order', { 
        module_order: moduleOrder,
        menu_config: cleanMenu(menuData)
      });
      showToast('Posisi menu berhasil disimpan! Harap refresh halaman untuk melihat perubahan.', 'success');
      setTimeout(() => window.location.reload(), 1500);
    } catch (e: any) {
      showToast(e.message || "Gagal menyimpan posisi menu", 'error');
    } finally {
      setSaving(false);
    }
  };

  const renderMenuItem = (item: MenuItem, path: number[], depth: number = 0): React.ReactNode => {
    const nodeId = `node.${path.join('.')}`;
    const isExpanded = expandedNodes.has(nodeId);
    const hasChildren = item.subItems && item.subItems.length > 0;
    const isDragging = draggedItem && JSON.stringify(draggedItem.path) === JSON.stringify(path);
    const isDropTarget = dropTarget && JSON.stringify(dropTarget.path) === JSON.stringify(path);
    
    return (
      <div key={nodeId}>
        <div
          draggable
          onDragStart={(e) => handleDragStart(e, path)}
          onDragOver={(e) => handleDragOver(e, path)}
          onDragEnd={handleDragEnd}
          onClick={() => hasChildren && toggleExpand(nodeId)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 12px',
            paddingLeft: 12 + depth * 24,
            background: isDragging ? '#e2e8f0' : isDropTarget ? '#eff6ff' : 'transparent',
            border: isDropTarget 
              ? dropTarget.position === 'before' 
                ? '2px solid #3b82f6' 
                : dropTarget.position === 'after'
                  ? '2px solid #3b82f6'
                  : '2px dashed #3b82f6'
              : '2px solid transparent',
            borderRadius: 6,
            cursor: 'grab',
            transition: 'all 0.15s',
            opacity: isDragging ? 0.5 : 1,
            marginBottom: 2
          }}
        >
          <GripVertical size={14} color="#94a3b8" style={{ flexShrink: 0 }} />
          
          {hasChildren ? (
            <span style={{ display: 'flex', alignItems: 'center', color: '#64748b' }}>
              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </span>
          ) : (
            <span style={{ width: 14 }} />
          )}
          
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ 
              fontWeight: depth === 0 ? 700 : 500, 
              fontSize: depth === 0 ? 13 : 12,
              color: depth === 0 ? '#0f172a' : '#475569'
            }}>
              {item.title}
            </span>
            {item.href && (
              <span style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>
                {item.href}
              </span>
            )}
          </div>
          
          {hasChildren && (
            <span style={{ fontSize: 10, color: '#94a3b8', background: '#f1f5f9', padding: '1px 6px', borderRadius: 4 }}>
              {item.subItems!.length}
            </span>
          )}
        </div>
        
        {hasChildren && isExpanded && (
          <div>
            {item.subItems!.map((child, idx) => 
              renderMenuItem(child, [...path, idx], depth + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  // Count total items
  const totalItems = useMemo(() => {
    let count = 0;
    const countItems = (items: MenuItem[]) => {
      items.forEach(item => {
        count++;
        if (item.subItems?.length) countItems(item.subItems);
      });
    };
    countItems(menuData);
    return count;
  }, [menuData]);

  return (
    <div className="erp-page relative">
      <LoadingOverlay loading={loading} text="Memuat konfigurasi menu..." />
      
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Pengaturan Posisi Menu</div>
          <div className="erp-topbar-sub">Tarik dan lepas (drag & drop) untuk mengatur urutan menu dan submenu di sidebar.</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="erp-btn" onClick={loadData} disabled={loading || saving}>
            <RefreshCw size={14} /> Reset
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={loading || saving}>
            <Save size={14} /> Simpan Posisi
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 800 }}>
          <div className="erp-card">
            <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ListIcon size={16} />
                <span style={{ fontWeight: 600 }}>Struktur Menu</span>
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 11, color: 'var(--text-sub, #64748b)' }}>
                  {totalItems} menu items
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    className="erp-btn-icon erp-btn-icon-sm"
                    onClick={handleExpandAll}
                    title="Buka Semua Hirarki"
                    aria-label="Buka Semua Hirarki"
                  >
                    <ChevronsDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="erp-btn-icon erp-btn-icon-sm"
                    onClick={handleCollapseAll}
                    title="Tutup Semua Hirarki"
                    aria-label="Tutup Semua Hirarki"
                  >
                    <ChevronsUp size={14} />
                  </button>
                </div>
              </div>
            </div>
            
            <div style={{ padding: '12px' }}>
              {menuData.length === 0 && !loading ? (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-faint)' }}>
                  Tidak ada menu yang ditemukan.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {menuData.map((item, index) => renderMenuItem(item, [index], 0))}
                </div>
              )}
            </div>
            
            <div className="erp-card-footer" style={{ 
              padding: '12px 16px', 
              borderTop: '1px solid var(--border)', 
              fontSize: 11, 
              color: 'var(--text-sub)', 
              background: 'var(--surface-hover)',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              position: 'relative'
            }}>
              <span>• Tarik item ke atas/bawah untuk mengubah posisi</span>
              <span>• Tarik item ke tengah item lain untuk menjadikannya submenu</span>
              <span>• Klik pada menu yang memiliki submenu untuk expand/collapse</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
