'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useToast } from '@/components/ToastProvider';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import { ArrowLeft, Shield, Users, Menu as MenuIcon, Settings2, Trash2 } from 'lucide-react';
import { CRM_RESOURCES, CRM_ACTIONS, CRM_MENUS, CrmMenuItem } from '@/components/CrmPermissionGate';

interface Role {
  id: string;
  name: string;
  description: string | null;
  is_system: boolean;
  is_active: boolean;
  users_count: number;
}

interface PermRow {
  resource: string;
  action: string;
  constraints: Record<string, any> | null;
}

interface MenuAccessRow {
  menu_code: string;
  is_visible: boolean;
  is_accessible: boolean;
}

interface RoleUser {
  id: string;
  full_name: string;
  email: string;
  team_id?: string | null;
}

type Matrix = Record<string, { scope?: string | null; max_value?: number | null; max_discount?: number | null }>;

const cellKey = (r: string, a: string) => `${r}:${a}`;
const SCOPES = ['own', 'team', 'all'];

export default function CrmRoleDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'matrix' | 'users' | 'menus'>('matrix');

  // matrix
  const [matrix, setMatrix] = useState<Matrix>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // users tab
  const [users, setUsers] = useState<RoleUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userToRevoke, setUserToRevoke] = useState<RoleUser | null>(null);

  // menu tab
  const [menus, setMenus] = useState<Record<string, MenuAccessRow>>({});
  const [menuDirty, setMenuDirty] = useState(false);
  const [menuSaving, setMenuSaving] = useState(false);
  const [previewRole, setPreviewRole] = useState<string>('');

  const fetchRole = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get(`/crm/access/roles/${id}`);
      setRole(res.data?.role || null);
      const m: Matrix = {};
      for (const p of (res.data?.permissions || []) as PermRow[]) {
        m[cellKey(p.resource, p.action)] = {
          scope: p.constraints?.scope || null,
          max_value: p.constraints?.max_value ?? null,
          max_discount: p.constraints?.max_discount ?? null,
        };
      }
      setMatrix(m);
      setDirty(false);
      const mm: Record<string, MenuAccessRow> = {};
      for (const menu of (res.data?.menus || []) as MenuAccessRow[]) {
        mm[menu.menu_code] = menu;
      }
      setMenus(mm);
      setMenuDirty(false);
    } catch (e: any) { notify(e?.message || 'Gagal memuat role', false); }
    finally { setLoading(false); }
  }, [id]);

  const fetchUsers = useCallback(async () => {
    if (!id) return;
    setUsersLoading(true);
    try {
      const res = await api.get(`/crm/access/roles/${id}/users`);
      setUsers(res.data || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat users', false); }
    finally { setUsersLoading(false); }
  }, [id]);

  useEffect(() => { fetchRole(); }, [fetchRole]);
  useEffect(() => { if (tab === 'users') fetchUsers(); }, [tab, fetchUsers]);

  const saveMatrix = async () => {
    setSaving(true);
    try {
      const permissions = Object.entries(matrix).map(([key, c]) => {
        const [resource, action] = key.split(':');
        const constraints: Record<string, any> = {};
        if (c.scope) constraints.scope = c.scope;
        if (c.max_value != null) constraints.max_value = Number(c.max_value);
        if (c.max_discount != null) constraints.max_discount = Number(c.max_discount);
        return { resource, action, constraints: Object.keys(constraints).length ? constraints : null };
      });
      await api.put(`/crm/access/roles/${id}/permissions`, { permissions });
      notify('Permission matrix disimpan');
      setDirty(false);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); }
    finally { setSaving(false); }
  };

  const saveMenus = async () => {
    setMenuSaving(true);
    try {
      const list = Object.values(menus).map((m) => ({
        menu_code: m.menu_code,
        is_visible: !!m.is_visible,
        is_accessible: !!m.is_accessible,
      }));
      await api.put(`/crm/access/roles/${id}/menus`, { menus: list });
      notify('Menu access disimpan');
      setMenuDirty(false);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan menu access', false); }
    finally { setMenuSaving(false); }
  };

  const handleConfirmRevoke = async () => {
    if (!userToRevoke) return;
    try {
      await api.delete(`/crm/access/users/${userToRevoke.id}/roles/${id}`);
      notify('Role dicabut dari user');
      setUserToRevoke(null);
      fetchUsers();
    } catch (e: any) { notify(e?.message || 'Gagal mencabut role', false); }
  };

  const revokeUser = (u: RoleUser) => {
    setUserToRevoke(u);
  };

  const setMenu = (code: string, patch: Partial<MenuAccessRow>) => {
    setMenus((prev) => {
      const base: MenuAccessRow = prev[code] || { menu_code: code, is_visible: false, is_accessible: false };
      return { ...prev, [code]: { ...base, ...patch } };
    });
    setMenuDirty(true);
  };

  const menuChecked = (code: string, field: 'is_visible' | 'is_accessible') =>
    !!menus[code]?.[field];

  const setCell = (r: string, a: string, patch: Partial<Matrix[string]> | null) => {
    setMatrix((prev) => {
      const next = { ...prev };
      if (patch === null) delete next[cellKey(r, a)];
      else next[cellKey(r, a)] = { ...next[cellKey(r, a)], ...patch };
      return next;
    });
    setDirty(true);
  };

  const renderMenuTree = (nodes: CrmMenuItem[], depth: number) => (
    <>
      {nodes.map((node) => {
        const visible = menuChecked(node.code, 'is_visible');
        const accessible = menuChecked(node.code, 'is_accessible');
        return (
          <React.Fragment key={node.code}>
            <tr>
              <td style={{ paddingLeft: 16 + depth * 24, fontWeight: depth === 0 ? 600 : 400, fontSize: 13 }}>
                {depth > 0 && <span style={{ color: 'var(--text-muted)', marginRight: 6 }}>└</span>}
                {node.title}
                <span style={{ color: 'var(--text-muted)', fontSize: 10, marginLeft: 8 }}>{node.code}</span>
              </td>
              <td style={{ textAlign: 'center' }}>
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setMenu(node.code, { is_visible: e.target.checked, is_accessible: e.target.checked ? accessible : false })}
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
            {node.children && visible && renderMenuTree(node.children, depth + 1)}
          </React.Fragment>
        );
      })}
    </>
  );

  if (loading) {
    return <div className="erp-page"><LoadingOverlay /></div>;
  }

  if (!role) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <p style={{ marginBottom: 12 }}>Role tidak ditemukan</p>
            <button className="erp-btn" onClick={() => router.push('/crm/settings/roles')}>Kembali</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="erp-btn-icon" onClick={() => router.push('/crm/settings/roles')}>
            <ArrowLeft size={15} />
          </button>
          <Shield size={20} style={{ color: 'var(--brand)' }} />
          <div>
            <div className="erp-topbar-title">{role.name}</div>
            <div className="erp-topbar-sub">{role.description || 'Role CRM'}</div>
          </div>
          {role.is_system && <span className="chip chip-warning">System</span>}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, padding: '12px 24px 0', borderBottom: '1px solid var(--border)' }}>
        {([
          { key: 'matrix', label: 'Permission Matrix', icon: <Settings2 size={14} /> },
          { key: 'users', label: `Users (${role.users_count ?? users.length})`, icon: <Users size={14} /> },
          { key: 'menus', label: 'Menu Access', icon: <MenuIcon size={14} /> },
        ] as const).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', fontSize: 12.5, fontWeight: 600,
              background: 'transparent', border: 'none', cursor: 'pointer',
              borderBottom: tab === t.key ? '2px solid var(--brand)' : '2px solid transparent',
              color: tab === t.key ? 'var(--brand)' : 'var(--text-muted)',
              marginBottom: -1,
            }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div className="erp-scroll">
        {/* ── PERMISSION MATRIX ── */}
        {tab === 'matrix' && (
          <div className="erp-card">
            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 12, gap: 8 }}>
              <button
                className="erp-btn erp-btn-primary"
                onClick={saveMatrix}
                disabled={saving || !dirty || role.is_system}
                style={{ opacity: !dirty || role.is_system ? 0.5 : 1 }}
                title={role.is_system ? 'System role — permission terkunci' : undefined}
              >
                {saving ? 'Menyimpan...' : dirty ? 'Simpan Perubahan' : 'Tersimpan'}
              </button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Resource</th>
                    {CRM_ACTIONS.map((a) => <th key={a} style={{ textAlign: 'center' }}>{a}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {CRM_RESOURCES.map((r) => (
                    <tr key={r}>
                      <td style={{ fontWeight: 600 }}>{r}</td>
                      {CRM_ACTIONS.map((a) => {
                        const cell = matrix[cellKey(r, a)];
                        const granted = !!cell;
                        return (
                          <td key={a} style={{ textAlign: 'center', verticalAlign: 'top' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                              <input
                                type="checkbox"
                                checked={granted}
                                disabled={role.is_system}
                                onChange={() => setCell(r, a, granted ? null : { scope: 'all' })}
                                style={{ width: 15, height: 15, cursor: role.is_system ? 'not-allowed' : 'pointer', accentColor: 'var(--brand)' }}
                              />
                              {granted && !role.is_system && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                  <select
                                    className="erp-select"
                                    value={cell?.scope || 'all'}
                                    onChange={(e) => setCell(r, a, { scope: e.target.value })}
                                    style={{ fontSize: 10, padding: '2px 4px', height: 22, width: 64 }}
                                  >
                                    {SCOPES.map((s) => <option key={s} value={s}>{s}</option>)}
                                  </select>
                                  {(a === 'approve' || a === 'manage') && (
                                    <input
                                      className="erp-input"
                                      type="number"
                                      placeholder="max_value"
                                      value={cell?.max_value ?? ''}
                                      onChange={(e) => setCell(r, a, { max_value: e.target.value === '' ? null : Number(e.target.value) })}
                                      style={{ fontSize: 10, padding: '2px 4px', height: 22, width: 64 }}
                                      title="Max value (Rp)"
                                    />
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── USERS TAB ── */}
        {tab === 'users' && (
          <div className="erp-card">
            {usersLoading ? <LoadingOverlay /> : (
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Nama</th>
                    <th style={{ textAlign: 'left' }}>Email</th>
                    <th style={{ textAlign: 'left' }}>Team</th>
                    <th style={{ width: 80, textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 && (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                      Belum ada user dengan role ini. Assign via halaman User Role Assignment.
                    </td></tr>
                  )}
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.full_name}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                      <td>{u.team_id ? <span className="chip chip-info">Team</span> : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="erp-btn-icon"
                          title="Cabut role"
                          style={{ color: '#dc2626' }}
                          onClick={() => revokeUser(u)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ── MENU ACCESS TAB ── */}
        {tab === 'menus' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(260px, 1fr)', gap: 16, alignItems: 'start' }}>
            <div className="erp-card">
              <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 12, gap: 8 }}>
                <button
                  className="erp-btn erp-btn-primary"
                  onClick={saveMenus}
                  disabled={menuSaving || !menuDirty}
                  style={{ opacity: !menuDirty ? 0.5 : 1 }}
                >
                  {menuSaving ? 'Menyimpan...' : menuDirty ? 'Simpan Menu Access' : 'Tersimpan'}
                </button>
              </div>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Menu</th>
                    <th style={{ width: 90, textAlign: 'center' }}>Visible</th>
                    <th style={{ width: 110, textAlign: 'center' }}>Accessible</th>
                  </tr>
                </thead>
                <tbody>
                  {renderMenuTree(CRM_MENUS, 0)}
                </tbody>
              </table>
              <div style={{ padding: '8px 16px 12px', fontSize: 11, color: 'var(--text-muted)' }}>
                Visible = tampil di sidebar. Accessible = route dapat dibuka. Uncheck visible otomatis menyembunyikan sub-menu.
              </div>
            </div>

            {/* Sidebar preview */}
            <div className="erp-card" style={{ position: 'sticky', top: 0 }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', fontSize: 12, fontWeight: 700 }}>
                Preview Sidebar — {role.name}
              </div>
              <div style={{ padding: 8 }}>
                {CRM_MENUS.filter((m) => menuChecked(m.code, 'is_visible')).length === 0 && (
                  <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
                    Tidak ada menu visible
                  </div>
                )}
                {CRM_MENUS.filter((m) => menuChecked(m.code, 'is_visible')).map((m) => (
                  <div key={m.code} style={{ padding: '7px 10px', borderRadius: 8, fontSize: 12.5, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 6, height: 6, borderRadius: 3, background: 'var(--brand)', flexShrink: 0 }} />
                    {m.title}
                    {!menuChecked(m.code, 'is_accessible') && (
                      <span className="chip chip-danger" style={{ fontSize: 9, marginLeft: 'auto' }}>locked</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <CrmConfirmModal
        isOpen={!!userToRevoke}
        onClose={() => setUserToRevoke(null)}
        onConfirm={handleConfirmRevoke}
        title="Cabut Role"
        message={`Cabut role "${role?.name}" dari ${userToRevoke?.full_name}?`}
        confirmText="Cabut Role"
        type="danger"
      />
    </div>
  );
}
