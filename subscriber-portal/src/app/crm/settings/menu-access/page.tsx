'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { ListTree, Eye, Lock, Unlock } from 'lucide-react';
import { CRM_MENUS, CrmMenuItem } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';

interface Role {
  id: string;
  name: string;
  is_system: boolean;
}

interface MenuAccessRow {
  menu_code: string;
  is_visible: boolean;
  is_accessible: boolean;
}

export default function CrmMenuAccessPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [menus, setMenus] = useState<Record<string, MenuAccessRow>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/access/roles');
      const list: Role[] = res.data || [];
      setRoles(list);
      if (list.length && !selectedRole) setSelectedRole(list[0].id);
    } catch (e: any) { notify(e?.message || 'Gagal memuat roles', false); }
    finally { setLoading(false); }
  }, []);

  const fetchMenus = useCallback(async (roleId: string) => {
    if (!roleId) return;
    try {
      const res = await api.get(`/crm/access/roles/${roleId}`);
      const mm: Record<string, MenuAccessRow> = {};
      for (const m of res.data?.menus || []) mm[m.menu_code] = m;
      setMenus(mm);
      setDirty(false);
    } catch (e: any) { notify(e?.message || 'Gagal memuat menu access', false); }
  }, []);

  useEffect(() => { fetchRoles(); }, [fetchRoles]);
  useEffect(() => { fetchMenus(selectedRole); }, [selectedRole, fetchMenus]);

  const setMenu = (code: string, patch: Partial<MenuAccessRow>) => {
    setMenus((prev) => {
      const base: MenuAccessRow = prev[code] || { menu_code: code, is_visible: false, is_accessible: false };
      return { ...prev, [code]: { ...base, ...patch } };
    });
    setDirty(true);
  };

  const checked = (code: string, field: 'is_visible' | 'is_accessible') => !!menus[code]?.[field];

  const handleSave = async () => {
    if (!selectedRole) return;
    setSaving(true);
    try {
      // simpan semua menu (explicit false agar uncheck terkirim)
      const allCodes: string[] = [];
      const walk = (nodes: CrmMenuItem[]) => {
        for (const n of nodes) {
          allCodes.push(n.code);
          if (n.children) walk(n.children);
        }
      };
      walk(CRM_MENUS);
      const payload = allCodes.map((code) => ({
        menu_code: code,
        is_visible: checked(code, 'is_visible'),
        is_accessible: checked(code, 'is_accessible'),
      }));
      await api.put(`/crm/access/roles/${selectedRole}/menus`, { menus: payload });
      notify('Menu access disimpan');
      setDirty(false);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); }
    finally { setSaving(false); }
  };

  // bulk helpers
  const setAll = (visible: boolean) => {
    const walk = (nodes: CrmMenuItem[]) => {
      for (const n of nodes) {
        setMenu(n.code, { is_visible: visible, is_accessible: visible });
        if (n.children) walk(n.children);
      }
    };
    walk(CRM_MENUS);
  };

  const visibleCount = useMemo(
    () => CRM_MENUS.filter((m) => checked(m.code, 'is_visible')).length,
    [menus]
  );

  const roleName = roles.find((r) => r.id === selectedRole)?.name || '';

  const renderTree = (nodes: CrmMenuItem[], depth: number) => (
    <>
      {nodes.map((node) => {
        const visible = checked(node.code, 'is_visible');
        const accessible = checked(node.code, 'is_accessible');
        return (
          <React.Fragment key={node.code}>
            <tr>
              <td style={{ paddingLeft: 16 + depth * 28, fontWeight: depth === 0 ? 600 : 400 }}>
                {depth > 0 && <span style={{ color: 'var(--text-muted)', marginRight: 6 }}>└</span>}
                {node.title}
                <span style={{ color: 'var(--text-muted)', fontSize: 10, marginLeft: 8 }}>{node.code}</span>
              </td>
              <td style={{ textAlign: 'center' }}>
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => {
                    const v = e.target.checked;
                    setMenu(node.code, { is_visible: v, is_accessible: v ? accessible : false });
                    // cascade ke children
                    if (node.children) {
                      for (const c of node.children) {
                        setMenu(c.code, { is_visible: v, is_accessible: v ? checked(c.code, 'is_accessible') : false });
                      }
                    }
                  }}
                  style={{ width: 15, height: 15, cursor: 'pointer', accentColor: 'var(--brand)' }}
                />
              </td>
              <td style={{ textAlign: 'center' }}>
                <input
                  type="checkbox"
                  checked={accessible}
                  disabled={!visible}
                  onChange={(e) => setMenu(node.code, { is_accessible: e.target.checked })}
                  style={{ width: 15, height: 15, cursor: visible ? 'pointer' : 'not-allowed', opacity: visible ? 1 : 0.4, accentColor: 'var(--brand)' }}
                />
              </td>
            </tr>
            {node.children && visible && renderTree(node.children, depth + 1)}
          </React.Fragment>
        );
      })}
    </>
  );

  if (loading) {
    return <div className="erp-page"><LoadingOverlay /></div>;
  }

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ListTree size={20} style={{ color: 'var(--brand)' }} />
          <div>
            <div className="erp-topbar-title">CRM Menu Access</div>
            <div className="erp-topbar-sub">Kontrol visibilitas &amp; akses menu sidebar per role</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            className="erp-select"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            style={{ width: 200 }}
          >
            {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <button
            className="erp-btn erp-btn-primary"
            onClick={handleSave}
            disabled={saving || !dirty || !selectedRole}
            style={{ opacity: !dirty ? 0.5 : 1 }}
          >
            {saving ? 'Menyimpan...' : dirty ? 'Simpan' : 'Tersimpan'}
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(260px, 1fr)', gap: 16, alignItems: 'start' }}>
          {/* Tree checklist */}
          <div className="erp-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Menu Tree — {roleName}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="erp-btn" style={{ fontSize: 11, padding: '4px 10px', height: 28 }} onClick={() => setAll(true)}>Check semua</button>
                <button className="erp-btn" style={{ fontSize: 11, padding: '4px 10px', height: 28 }} onClick={() => setAll(false)}>Uncheck semua</button>
              </div>
            </div>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>Menu</th>
                  <th style={{ width: 100, textAlign: 'center' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Eye size={12} /> Visible</span>
                  </th>
                  <th style={{ width: 120, textAlign: 'center' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Unlock size={12} /> Accessible</span>
                  </th>
                </tr>
              </thead>
              <tbody>{renderTree(CRM_MENUS, 0)}</tbody>
            </table>
            <div style={{ padding: '8px 16px 12px', fontSize: 11, color: 'var(--text-muted)' }}>
              {visibleCount} dari {CRM_MENUS.length} menu root visible. Uncheck Visible menyembunyikan sub-menu juga.
            </div>
          </div>

          {/* Sidebar preview */}
          <div className="erp-card" style={{ position: 'sticky', top: 0 }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Eye size={14} style={{ color: 'var(--brand)' }} /> Preview Sidebar — {roleName}
            </div>
            <div style={{ padding: 8, minHeight: 200 }}>
              {CRM_MENUS.filter((m) => checked(m.code, 'is_visible')).length === 0 && (
                <div style={{ padding: 24, textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
                  Tidak ada menu visible untuk role ini
                </div>
              )}
              {CRM_MENUS.filter((m) => checked(m.code, 'is_visible')).map((m) => {
                const accessible = checked(m.code, 'is_accessible');
                return (
                  <div key={m.code}>
                    <div style={{ padding: '7px 10px', borderRadius: 8, fontSize: 12.5, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 6, height: 6, borderRadius: 3, background: 'var(--brand)', flexShrink: 0 }} />
                      {m.title}
                      {!accessible && <Lock size={11} style={{ marginLeft: 'auto', color: '#dc2626' }} />}
                    </div>
                    {m.children && checked(m.code, 'is_accessible') && m.children.filter((c) => checked(c.code, 'is_visible')).map((c) => (
                      <div key={c.code} style={{ padding: '5px 10px 5px 30px', fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        {c.title}
                        {!checked(c.code, 'is_accessible') && <Lock size={10} style={{ marginLeft: 'auto', color: '#dc2626' }} />}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
            <div style={{ padding: '8px 16px 12px', fontSize: 11, color: 'var(--text-muted)', borderTop: '1px solid var(--border)', display: 'flex', gap: 12 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Lock size={10} color="#dc2626" /> visible tapi tidak accessible</span>
            </div>
          </div>
        </div>
      </div>
</div>
  );
}
