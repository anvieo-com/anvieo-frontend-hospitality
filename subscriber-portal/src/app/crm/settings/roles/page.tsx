'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useToast } from '@/components/ToastProvider';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import { Shield, ChevronDown, ChevronRight, Plus, Pencil, Trash2, Users, Settings2 } from 'lucide-react';
import { CRM_RESOURCES, CRM_ACTIONS } from '@/components/CrmPermissionGate';

interface Role {
  id: string;
  name: string;
  description: string | null;
  is_system: boolean;
  is_active: boolean;
  users_count: number;
}

interface PermCell {
  granted: boolean;
  scope?: 'own' | 'team' | 'all' | null;
  max_value?: number | null;
  max_discount?: number | null;
}

type Matrix = Record<string, PermCell>; // key: `${resource}:${action}`

const SCOPES: Array<'own' | 'team' | 'all'> = ['own', 'team', 'all'];

const cellKey = (r: string, a: string) => `${r}:${a}`;

export default function CrmRolesPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [matrix, setMatrix] = useState<Matrix>({});
  const [matrixLoading, setMatrixLoading] = useState(false);
  const [matrixSaving, setMatrixSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // form state
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/access/roles');
      setRoles(res.data || []);
    } catch (e: any) { notify(e?.message || 'Gagal memuat roles', false); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchRoles(); }, [fetchRoles]);

  const fetchMatrix = useCallback(async (roleId: string) => {
    setMatrixLoading(true);
    try {
      const res = await api.get(`/crm/access/roles/${roleId}`);
      const m: Matrix = {};
      for (const p of res.data?.permissions || []) {
        m[cellKey(p.resource, p.action)] = {
          granted: true,
          scope: p.constraints?.scope || null,
          max_value: p.constraints?.max_value ?? null,
          max_discount: p.constraints?.max_discount ?? null,
        };
      }
      setMatrix(m);
      setDirty(false);
    } catch (e: any) { notify(e?.message || 'Gagal memuat permission', false); }
    finally { setMatrixLoading(false); }
  }, []);

  const toggleExpand = (roleId: string) => {
    if (expanded === roleId) { setExpanded(null); return; }
    setExpanded(roleId);
    fetchMatrix(roleId);
  };

  const toggleCell = (r: string, a: string) => {
    setMatrix((prev) => {
      const k = cellKey(r, a);
      const cur = prev[k];
      const next = { ...prev };
      if (cur?.granted) delete next[k];
      else next[k] = { granted: true, scope: 'all' };
      return next;
    });
    setDirty(true);
  };

  const setCell = (r: string, a: string, patch: Partial<PermCell>) => {
    setMatrix((prev) => {
      const k = cellKey(r, a);
      const cur = prev[k] || { granted: true };
      return { ...prev, [k]: { ...cur, ...patch } };
    });
    setDirty(true);
  };

  const saveMatrix = async () => {
    if (!expanded) return;
    setMatrixSaving(true);
    try {
      const permissions = Object.entries(matrix).map(([key, cell]) => {
        const [resource, action] = key.split(':');
        const constraints: Record<string, any> = {};
        if (cell.scope) constraints.scope = cell.scope;
        if (cell.max_value != null) constraints.max_value = Number(cell.max_value);
        if (cell.max_discount != null) constraints.max_discount = Number(cell.max_discount);
        return { resource, action, constraints: Object.keys(constraints).length ? constraints : null };
      });
      await api.put(`/crm/access/roles/${expanded}/permissions`, { permissions });
      notify('Permission matrix disimpan');
      setDirty(false);
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan permission', false); }
    finally { setMatrixSaving(false); }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '' });
    setShowForm(true);
  };

  const openEdit = (role: Role) => {
    if (role.is_system) { notify('System role tidak dapat diubah', false); return; }
    setEditing(role);
    setForm({ name: role.name, description: role.description || '' });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { notify('Nama role wajib diisi', false); return; }
    setSaving(true);
    try {
      if (editing) await api.put(`/crm/access/roles/${editing.id}`, form);
      else await api.post('/crm/access/roles', form);
      notify(editing ? 'Role diperbarui' : 'Role dibuat');
      setShowForm(false);
      fetchRoles();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan role', false); }
    finally { setSaving(false); }
  };

  const handleDelete = (role: Role) => {
    if (role.is_system) { notify('System role tidak dapat dihapus', false); return; }
    setRoleToDelete(role);
  };

  const handleConfirmDelete = async () => {
    if (!roleToDelete) return;
    setDeleting(roleToDelete.id);
    try {
      await api.delete(`/crm/access/roles/${roleToDelete.id}`);
      notify('Role dihapus');
      if (expanded === roleToDelete.id) setExpanded(null);
      setRoleToDelete(null);
      fetchRoles();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus role', false); }
    finally { setDeleting(null); }
  };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Shield size={20} style={{ color: 'var(--brand)' }} />
          <div>
            <div className="erp-topbar-title">CRM Roles &amp; Permissions</div>
            <div className="erp-topbar-sub">Kelola access role dan permission matrix</div>
          </div>
        </div>
        <button className="erp-btn erp-btn-primary" onClick={openCreate}>
          <Plus size={14} /> Tambah Role
        </button>
      </div>

      <div className="erp-scroll">
        {loading ? <LoadingOverlay /> : (
          <div className="erp-card">
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 36 }}></th>
                  <th>Role Name</th>
                  <th>Description</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Users</th>
                  <th style={{ width: 90, textAlign: 'center' }}>System</th>
                  <th style={{ width: 110, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {roles.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    Belum ada role. Jalankan seed atau tambah role baru.
                  </td></tr>
                )}
                {roles.map((role) => (
                  <React.Fragment key={role.id}>
                    <tr>
                      <td>
                        <button className="erp-btn-icon" onClick={() => toggleExpand(role.id)} title="Expand permission matrix">
                          {expanded === role.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                      </td>
                      <td style={{ fontWeight: 600 }}>{role.name}</td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{role.description || '—'}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="chip chip-info" style={{ gap: 4 }}>
                          <Users size={11} /> {role.users_count ?? 0}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {role.is_system
                          ? <span className="chip chip-warning">System</span>
                          : <span className="chip">Custom</span>}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            className="erp-btn-icon"
                            title={role.is_system ? 'System role — tidak dapat diedit' : 'Edit role'}
                            style={{ opacity: role.is_system ? 0.4 : 1, cursor: role.is_system ? 'not-allowed' : 'pointer' }}
                            onClick={() => openEdit(role)}
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            className="erp-btn-icon"
                            title={role.is_system ? 'System role — tidak dapat dihapus' : 'Hapus role'}
                            style={{ opacity: role.is_system ? 0.4 : 1, cursor: role.is_system ? 'not-allowed' : 'pointer', color: '#dc2626' }}
                            onClick={() => handleDelete(role)}
                            disabled={deleting === role.id}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {expanded === role.id && (
                      <tr>
                        <td colSpan={6} style={{ padding: 0, background: 'var(--surface-2, rgba(0,0,0,0.02))' }}>
                          <div style={{ padding: 16 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
                                <Settings2 size={15} style={{ color: 'var(--brand)' }} />
                                Permission Matrix — {role.name}
                              </div>
                              <div style={{ display: 'flex', gap: 8 }}>
                                <button className="erp-btn" onClick={() => router.push(`/crm/settings/roles/${role.id}`)}>
                                  Detail &amp; Users
                                </button>
                                <button
                                  className="erp-btn erp-btn-primary"
                                  onClick={saveMatrix}
                                  disabled={matrixSaving || !dirty}
                                  style={{ opacity: !dirty ? 0.5 : 1 }}
                                >
                                  {matrixSaving ? 'Menyimpan...' : dirty ? 'Simpan Perubahan' : 'Tersimpan'}
                                </button>
                              </div>
                            </div>

                            {matrixLoading ? <LoadingOverlay /> : (
                              <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                                  <thead>
                                    <tr>
                                      <th style={{ textAlign: 'left', padding: '8px 10px', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid var(--border)' }}>
                                        Resource
                                      </th>
                                      {CRM_ACTIONS.map((a) => (
                                        <th key={a} style={{ padding: '8px 6px', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid var(--border)', textAlign: 'center' }}>
                                          {a}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {CRM_RESOURCES.map((r) => (
                                      <tr key={r}>
                                        <td style={{ padding: '6px 10px', fontWeight: 600, borderBottom: '1px solid var(--border)' }}>{r}</td>
                                        {CRM_ACTIONS.map((a) => {
                                          const cell = matrix[cellKey(r, a)];
                                          return (
                                            <td key={a} style={{ padding: '6px 4px', borderBottom: '1px solid var(--border)', textAlign: 'center', verticalAlign: 'top' }}>
                                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                                <input
                                                  type="checkbox"
                                                  checked={!!cell?.granted}
                                                  onChange={() => toggleCell(r, a)}
                                                  style={{ width: 15, height: 15, cursor: 'pointer', accentColor: 'var(--brand)' }}
                                                />
                                                {cell?.granted && (
                                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                                    <select
                                                      className="erp-select"
                                                      value={cell.scope || 'all'}
                                                      onChange={(e) => setCell(r, a, { scope: e.target.value as any })}
                                                      style={{ fontSize: 10, padding: '2px 4px', height: 22, width: 64 }}
                                                      title="Data scope"
                                                    >
                                                      {SCOPES.map((s) => <option key={s} value={s}>{s}</option>)}
                                                    </select>
                                                    {(a === 'approve' || a === 'manage') && (
                                                      <input
                                                        className="erp-input"
                                                        type="number"
                                                        placeholder="max_value"
                                                        value={cell.max_value ?? ''}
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
                                <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
                                  Scope: own = data sendiri, team = data tim, all = semua data. max_value hanya untuk action approve/manage (Rp).
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit drawer */}
      {showForm && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 480 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">{editing ? 'Edit Role' : 'Tambah Role'}</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}>×</button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-field">
                <label className="erp-label">Nama Role *</label>
                <input
                  className="erp-input"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="cth: Sales Manager"
                />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea
                  className="erp-textarea"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Deskripsi tanggung jawab role ini"
                />
              </div>
              {editing?.is_system && (
                <div className="chip chip-warning" style={{ marginTop: 12 }}>System role — hanya deskripsi yang dapat diubah</div>
              )}
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      <CrmConfirmModal
        isOpen={!!roleToDelete}
        onClose={() => setRoleToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Role"
        message={`Apakah Anda yakin ingin menghapus role "${roleToDelete?.name}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmText="Hapus Role"
        type="danger"
        loading={!!deleting}
      />
    </div>
  );
}
