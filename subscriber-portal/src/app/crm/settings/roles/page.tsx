'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Lock, Shield, Check, RefreshCw } from 'lucide-react';

export default function RolesSettingsPage() {
  const { canManage } = useCrmPerm('settings');

  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<any[]>([]);
  const [selectedRole, setSelectedRole] = useState<any | null>(null);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, pRes] = await Promise.all([
        api.get('/crm/settings/roles'),
        api.get('/crm/settings/permissions'),
      ]);
      const rList = rRes?.data || rRes || [];
      const pList = pRes?.data || pRes || [];
      setRoles(rList);
      setPermissions(pList);
      if (rList.length > 0 && !selectedRole) {
        setSelectedRole(rList[0]);
      }
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat peran & izin', false);
    } finally {
      setLoading(false);
    }
  }, [selectedRole]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Matriks RBAC..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Roles & Permissions (RBAC)</div>
          <div className="erp-topbar-sub">
            Matriks hak akses peran CRM dengan pembatasan scope baris data (`own`, `team`, `all`)
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16 }}>
          {/* Roles List */}
          <div className="erp-card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-faint)', textTransform: 'uppercase', marginBottom: 6 }}>
              Daftar Peran CRM
            </div>
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRole(r)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 12px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: selectedRole?.id === r.id ? 'var(--brand-light, #eff6ff)' : 'var(--surface)',
                  color: selectedRole?.id === r.id ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                  fontWeight: selectedRole?.id === r.id ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Shield size={14} />
                <span>{r.name}</span>
              </button>
            ))}
          </div>

          {/* Permissions Matrix */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                Izin Akses: {selectedRole?.name}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>
                {selectedRole?.description || 'Peran operasional standar CRM ANVIEO'}
              </div>
            </div>

            <table className="erp-table">
              <thead>
                <tr>
                  <th>Modul / Kode Izin</th>
                  <th>Nama Izin</th>
                  <th style={{ textAlign: 'center' }}>Status Hak Akses</th>
                  <th style={{ textAlign: 'center' }}>Scope Batasan</th>
                </tr>
              </thead>
              <tbody>
                {permissions.map((p) => {
                  const rolePerm = selectedRole?.permissions?.find(
                    (rp: any) => rp.permission_id === p.id || rp.code === p.code
                  );
                  const isGranted = !!rolePerm || selectedRole?.name === 'CRM Admin';
                  const scope = rolePerm?.constraints?.scope || (selectedRole?.name === 'CRM Admin' ? 'all' : '-');

                  return (
                    <tr key={p.id || p.code}>
                      <td><code>{p.code}</code></td>
                      <td style={{ fontWeight: 600 }}>{p.name}</td>
                      <td style={{ textAlign: 'center' }}>
                        {isGranted ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#16a34a', fontSize: 12, fontWeight: 600 }}>
                            <Check size={14} /> Diberikan
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-faint)', fontSize: 12 }}>Dilarang</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <code style={{ fontSize: 11, background: 'var(--surface-hover)', padding: '2px 6px', borderRadius: 4 }}>
                          {scope}
                        </code>
                      </td>
                    </tr>
                  );
                })}
                {permissions.length === 0 && !loading && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                      Memuat matriks izin RBAC...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
