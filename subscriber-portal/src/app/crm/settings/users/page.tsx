'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useToast } from '@/components/ToastProvider';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import { UserCog, Search, UserPlus, Layers, X } from 'lucide-react';

interface UserRole {
  id: string;
  name: string;
}

interface AccessUser {
  id: string;
  full_name: string;
  email: string;
  roles: UserRole[];
  teams: string[];
}

interface Role {
  id: string;
  name: string;
  is_system: boolean;
  is_active?: boolean;
}

export default function CrmUserRolesPage() {
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [users, setUsers] = useState<AccessUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // assign drawer
  const [showAssign, setShowAssign] = useState(false);
  const [assignForm, setAssignForm] = useState<{ user_ids: string[]; role_id: string; team_id: string }>({ user_ids: [], role_id: '', team_id: '' });
  const [assigning, setAssigning] = useState(false);

  // revoke
  const [revoking, setRevoking] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<{ user: AccessUser; role: UserRole } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, rRes] = await Promise.all([
        api.get(`/crm/access/users?search=${encodeURIComponent(search)}`),
        api.get('/crm/access/roles'),
      ]);
      setUsers(uRes.data || []);
      setRoles((rRes.data || []).filter((r: Role) => r.is_active !== false));
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => fetchData(), search ? 350 : 0);
    return () => clearTimeout(t);
  }, [fetchData, search]);

  const selectedUsers = useMemo(
    () => users.filter((u) => assignForm.user_ids.includes(u.id)),
    [users, assignForm.user_ids]
  );

  const selectedRole = roles.find((r) => r.id === assignForm.role_id);
  // team selector hanya relevan bila role punya permission ber-scope team (disederhanakan: selalu tersedia, opsional)
  const needTeam = true;

  const toggleUser = (userId: string) => {
    setAssignForm((f) => ({
      ...f,
      user_ids: f.user_ids.includes(userId) ? f.user_ids.filter((x) => x !== userId) : [...f.user_ids, userId],
    }));
  };

  const openAssign = (userId?: string) => {
    setAssignForm({ user_ids: userId ? [userId] : [], role_id: '', team_id: '' });
    setShowAssign(true);
  };

  const handleAssign = async () => {
    if (!assignForm.user_ids.length) { notify('Pilih minimal 1 user', false); return; }
    if (!assignForm.role_id) { notify('Pilih role', false); return; }
    setAssigning(true);
    try {
      await api.post('/crm/access/assign', {
        user_ids: assignForm.user_ids,
        role_id: assignForm.role_id,
        team_id: assignForm.team_id || null,
      });
      notify(`Role diberikan ke ${assignForm.user_ids.length} user`);
      setShowAssign(false);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal assign role', false); }
    finally { setAssigning(false); }
  };

  const handleRevoke = (u: AccessUser, role: UserRole) => {
    setRevokeTarget({ user: u, role });
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    const { user: u, role } = revokeTarget;
    setRevoking(`${u.id}:${role.id}`);
    try {
      await api.delete(`/crm/access/users/${u.id}/roles/${role.id}`);
      notify('Role dicabut');
      setRevokeTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal mencabut role', false); }
    finally { setRevoking(null); }
  };

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <UserCog size={20} style={{ color: 'var(--brand)' }} />
          <div>
            <div className="erp-topbar-title">User Role Assignment</div>
            <div className="erp-topbar-sub">Berikan role CRM ke user, individual atau bulk</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-muted)' }} />
            <input
              className="erp-input"
              placeholder="Cari nama / email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 30, width: 220 }}
            />
          </div>
          <button className="erp-btn erp-btn-primary" onClick={() => openAssign()}>
            <UserPlus size={14} /> Assign Role
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {loading ? <LoadingOverlay /> : (
          <div className="erp-card">
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>User</th>
                  <th style={{ textAlign: 'left' }}>Email</th>
                  <th style={{ textAlign: 'left' }}>Roles</th>
                  <th style={{ textAlign: 'left' }}>Teams</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>Tidak ada user</td></tr>
                )}
                {users.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.full_name}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {(u.roles || []).length === 0 && (
                          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>
                        )}
                        {(u.roles || []).map((r) => (
                          <span key={r.id} className="chip chip-info" style={{ gap: 4 }}>
                            {r.name}
                            <button
                              onClick={() => handleRevoke(u, r)}
                              disabled={revoking === `${u.id}:${r.id}`}
                              style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, display: 'inline-flex', color: 'inherit' }}
                              title="Cabut role"
                            >
                              <X size={10} />
                            </button>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {(u.teams || []).length === 0 && (
                          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>
                        )}
                        {(u.teams || []).map((t) => (
                          <span key={t} className="chip">{t}</span>
                        ))}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="erp-btn" onClick={() => openAssign(u.id)}>
                        <UserPlus size={12} /> Assign
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Assign drawer (single + bulk) */}
      {showAssign && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowAssign(false)}>
          <div className="erp-drawer" style={{ width: 520 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">
                {assignForm.user_ids.length > 1 ? `Bulk Assign — ${assignForm.user_ids.length} user` : 'Assign Role'}
              </span>
              <button className="erp-btn-icon" onClick={() => setShowAssign(false)}>×</button>
            </div>
            <div className="erp-drawer-body">
              {/* User selection */}
              <div className="erp-field">
                <label className="erp-label">Users * {assignForm.user_ids.length > 0 && `(${assignForm.user_ids.length} dipilih)`}</label>
                <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
                  {users.map((u) => (
                    <label
                      key={u.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
                        cursor: 'pointer', borderBottom: '1px solid var(--border)',
                        background: assignForm.user_ids.includes(u.id) ? 'var(--brand-light, rgba(0,0,0,0.03))' : 'transparent',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={assignForm.user_ids.includes(u.id)}
                        onChange={() => toggleUser(u.id)}
                        style={{ width: 15, height: 15, accentColor: 'var(--brand)' }}
                      />
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 600 }}>{u.full_name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{u.email}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Role selection */}
              <div className="erp-field" style={{ marginTop: 14 }}>
                <label className="erp-label">Role *</label>
                <select
                  className="erp-select"
                  value={assignForm.role_id}
                  onChange={(e) => setAssignForm((f) => ({ ...f, role_id: e.target.value }))}
                >
                  <option value="">— Pilih role —</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
                {selectedRole?.name === 'Sales Rep' && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    Sales Rep ber-scope own — tim tidak wajib.
                  </div>
                )}
              </div>

              {/* Team selection (untuk scope team) */}
              {needTeam && (
                <div className="erp-field" style={{ marginTop: 14 }}>
                  <label className="erp-label">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Layers size={11} /> Team (opsional — untuk permission scope team)
                    </span>
                  </label>
                  <select
                    className="erp-select"
                    value={assignForm.team_id}
                    onChange={(e) => setAssignForm((f) => ({ ...f, team_id: e.target.value }))}
                  >
                    <option value="">— Tanpa tim —</option>
                    {/* Opsi tim di-populate dari API teams; backend mengembalikan daftar tim tenant */}
                  </select>
                </div>
              )}

              {selectedUsers.length > 0 && (
                <div style={{ marginTop: 14, padding: '10px 12px', borderRadius: 8, background: 'var(--brand-light, rgba(0,0,0,0.03))', fontSize: 12 }}>
                  <strong>{selectedUsers.length} user</strong> akan mendapat role <strong>{selectedRole?.name || '—'}</strong>
                </div>
              )}
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowAssign(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleAssign} disabled={assigning}>
                {assigning ? 'Menyimpan...' : 'Assign Role'}
              </button>
            </div>
          </div>
        </div>
      )}

      <CrmConfirmModal
        isOpen={!!revokeTarget}
        onClose={() => setRevokeTarget(null)}
        onConfirm={handleConfirmRevoke}
        title="Cabut Role User"
        message={`Cabut role "${revokeTarget?.role.name}" dari ${revokeTarget?.user.full_name}?`}
        confirmText="Cabut Role"
        type="danger"
        loading={!!revoking}
      />
    </div>
  );
}
