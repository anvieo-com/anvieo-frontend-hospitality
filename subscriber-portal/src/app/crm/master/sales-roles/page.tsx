'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Shield, Search, Plus, RefreshCw, Trash2, ChevronLeft, ChevronRight, Edit3,
  BarChart3, Layers, Check, X, Users,
} from 'lucide-react';
import { useToast } from '@/components/ToastProvider';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');

interface SalesRole {
  id: string;
  name: string;
  level: number;
  description?: string;
  permissions: string[];
  users_count?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

interface SalesAction {
  action: string;
  label: string;
}

const SALES_PERMISSIONS: SalesAction[] = [
  { action: 'manage_teams', label: 'Kelola Tim' },
  { action: 'create_opportunity', label: 'Buat Opportunity' },
  { action: 'approve_discount', label: 'Approve Discount' },
  { action: 'view_all_pipeline', label: 'Lihat Semua Pipeline' },
  { action: 'assign_lead', label: 'Assign Lead' },
  { action: 'create_quotation', label: 'Buat Quotation' },
  { action: 'approve_quotation', label: 'Approve Quotation' },
  { action: 'manage_targets', label: 'Kelola Target' },
  { action: 'view_reports', label: 'Lihat Laporan' },
  { action: 'manage_activities', label: 'Kelola Aktivitas' },
];

const ROLE_LEVEL_LABELS: Record<number, string> = {
  1: 'Entry',
  2: 'Rep',
  3: 'Senior',
  4: 'Lead',
  5: 'Manager',
  6: 'Director',
};

export default function SalesRolesPage() {
  const [roles, setRoles] = useState<SalesRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<SalesRole | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SalesRole | null>(null);
  const [form, setForm] = useState({ name: '', level: 1, description: '', permissions: [] as string[] });
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');
const { canCreate, canDelete, canUpdate, canRead, loading: permLoading } = useCrmPerm('settings');

  const fetchData = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      const res = await api.get(`/crm/masters/sales-roles?${params.toString()}`);
      const data = Array.isArray(res.data) ? res.data : [];
      setRoles(data);
      setTotal(res.total || data.length);
      setTotalPages(res.total_pages || 1);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data sales role', false); }
    finally { setLoading(false); }
  }, [page, search, canRead]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', level: 1, description: '', permissions: [] });
    setShowForm(true);
  };

  const openEdit = (role: SalesRole) => {
    setEditing(role);
    setForm({ name: role.name, level: role.level, description: role.description || '', permissions: role.permissions || [] });
    setShowForm(true);
  };

  const togglePermission = (action: string) => {
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(action)
        ? f.permissions.filter((p) => p !== action)
        : [...f.permissions, action],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { notify('Nama role wajib diisi', false); return; }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/crm/masters/sales-roles/${editing.id}`, {
          name: form.name.trim(),
          level: Number(form.level),
          description: form.description.trim() || null,
          permissions: form.permissions,
        });
        notify('Sales role berhasil diperbarui');
      } else {
        await api.post('/crm/masters/sales-roles', {
          name: form.name.trim(),
          level: Number(form.level),
          description: form.description.trim() || null,
          permissions: form.permissions,
        });
        notify('Sales role berhasil dibuat');
      }
      setShowForm(false);
      setEditing(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan sales role', false); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/crm/masters/sales-roles/${deleteTarget.id}`);
      notify('Sales role berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal menghapus sales role', false); }
  };

  if (permLoading || (loading && roles.length === 0)) {
    return <div className="erp-page"><LoadingOverlay loading text="Memuat sales role..." /></div>;
  }

  if (!canRead) {
    return (
      <div className="erp-page">
        <div className="erp-scroll" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="erp-card" style={{ padding: 32, textAlign: 'center' }}>Anda tidak memiliki izin melihat sales role.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat...'} />
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Sales Role</div>
          <div className="erp-topbar-sub">Matriks peran &amp; izin penjualan</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/crm/master/sales-targets/reports" className="erp-btn">
            <BarChart3 size={15} /> Laporan
          </Link>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreate}>
              <Plus size={15} /> Role Baru
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total Role', value: fmt(total), icon: Shield, color: '#2563eb' },
            { label: 'User Terhubung', value: fmt(roles.reduce((s, r) => s + Number(r.users_count || 0), 0)), icon: Users, color: '#059669' },
            { label: 'Level Tertinggi', value: fmt(Math.max(...roles.map((r) => r.level), 0)), icon: Layers, color: '#7c3aed' },
            { label: 'Permission Aktif', value: fmt([...new Set(roles.flatMap((r) => r.permissions || []))].length), icon: Check, color: '#d97706' },
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 42, height: 42, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `${card.color}1a` }}>
                  <Icon size={20} style={{ color: card.color }} />
                </div>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{card.label}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-main)' }}>{card.value}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* FILTER BAR */}
        <div className="erp-card" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flex: 1, minWidth: 220 }}>
            <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
              <input
                className="erp-input"
                placeholder="Cari nama role..."
                style={{ paddingLeft: 32 }}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <button type="submit" className="erp-btn">Cari</button>
          </form>
          <button className="erp-btn-icon" onClick={fetchData} title="Refresh"><RefreshCw size={14} /></button>
        </div>

        {/* ROLE MATRIX */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table" style={{ minWidth: 900 }}>
            <thead>
              <tr>
                <th>Nama Role</th>
                <th>Level</th>
                <th>Kode Akses</th>
                <th style={{ textAlign: 'center' }}>User</th>
                <th>Dibuat</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {roles.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <Shield size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.5 }} />
                    Belum ada data sales role
                  </td>
                </tr>
              )}
              {roles.map((r) => {
                const levelLabel = ROLE_LEVEL_LABELS[r.level] || `Level ${r.level}`;
                return (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>{r.name}</td>
                    <td>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#ede9fe', color: '#7c3aed' }} className="dark-keep-bg">
                        {levelLabel}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 300 }}>
                        {(r.permissions || []).slice(0, 4).map((p, i) => (
                          <span key={i} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: 'var(--border, #e2e8f0)', color: '#94a3b8' }}>{p}</span>
                        ))}
                        {(r.permissions || []).length > 4 && (
                          <span style={{ fontSize: 10, color: '#94a3b8' }}>+{r.permissions.length - 4} lagi</span>
                        )}
                        {(r.permissions || []).length === 0 && (
                          <span style={{ fontSize: 10, color: '#94a3b8' }}>(tanpa izin)</span>
                        )}
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>{fmt(r.users_count || 0)}</td>
                    <td style={{ fontSize: 12 }}>{fmtDate(r.created_at)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        {canUpdate && (
                          <button className="erp-btn-icon" onClick={() => openEdit(r)} title="Edit">
                            <Edit3 size={14} style={{ color: '#2563eb' }} />
                          </button>
                        )}
                        {canDelete && (
                          <button className="erp-btn-icon" onClick={() => setDeleteTarget(r)} title="Hapus">
                            <Trash2 size={14} style={{ color: '#dc2626' }} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* PAGINATION */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>Halaman {page} dari {totalPages}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} /></button>
                <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={14} /></button>
              </div>
            </div>
          )}
        </div>

        {/* PERMISSION MATRIX DETAIL */}
        <div className="erp-card" style={{ padding: 20, marginTop: 16 }}>
          <div className="erp-card-label" style={{ marginBottom: 16 }}>
            <Layers size={15} style={{ color: '#7c3aed' }} />
            <span>Matriks Izin (Role × Aksi)</span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table" style={{ minWidth: 800 }}>
              <thead>
                <tr>
                  <th>Nama Role</th>
                  {SALES_PERMISSIONS.map((p) => (
                    <th key={p.action} style={{ textAlign: 'center', fontSize: 9, minWidth: 120 }}>{p.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roles.map((r) => {
                  const rolePerms = r.permissions || [];
                  return (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>{r.name}</td>
                      {SALES_PERMISSIONS.map((p) => {
                        const granted = rolePerms.includes(p.action);
                        return (
                          <td key={p.action} style={{ textAlign: 'center' }}>
                            {granted ? (
                              <Check size={14} style={{ color: '#059669' }} />
                            ) : (
                              <X size={14} style={{ color: '#dc2626' }} />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
                {roles.length === 0 && (
                  <tr><td colSpan={1 + SALES_PERMISSIONS.length} style={{ textAlign: 'center', padding: 32, color: '#94a3b8' }}>Belum ada role untuk ditampilkan di matrix</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* CREATE/EDIT DRAWER */}
      {showForm && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 640 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">{editing ? 'Edit Sales Role' : 'Role Baru'}</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}>×</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="erp-drawer-body">
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Role *</label>
                    <input className="erp-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="cth. Sales Manager" />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Level</label>
                    <select className="erp-select" value={form.level} onChange={(e) => setForm((f) => ({ ...f, level: Number(e.target.value) }))}>
                      <option value={1}>1 — Entry</option>
                      <option value={2}>2 — Rep</option>
                      <option value={3}>3 — Senior</option>
                      <option value={4}>4 — Lead</option>
                      <option value={5}>5 — Manager</option>
                      <option value={6}>6 — Director</option>
                    </select>
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
                    <label className="erp-label">Deskripsi</label>
                    <textarea className="erp-textarea" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Deskripsi peran ini..." rows={2} />
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
                    <label className="erp-label">Izin Akses</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                      {SALES_PERMISSIONS.map((p) => {
                        const granted = form.permissions.includes(p.action);
                        return (
                          <label key={p.action} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 6, background: granted ? '#2563eb1a' : 'var(--border, #e2e8f0)', cursor: 'pointer', fontSize: 12 }}>
                            <input
                              type="checkbox"
                              checked={granted}
                              onChange={() => togglePermission(p.action)}
                              style={{ accentColor: '#2563eb' }}
                            />
                            {p.label}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : editing ? 'Perbarui' : 'Simpan Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleteTarget && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && setDeleteTarget(null)}>
          <div className="erp-modal" style={{ width: 380, padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Hapus Sales Role</h3>
            <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>
              Yakin ingin menghapus role <strong>{deleteTarget.name}</strong>? Role yang sudah digunakan tidak akan dapat dihapus.
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="erp-btn" onClick={() => setDeleteTarget(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleDelete} style={{ background: '#dc2626' }}>Hapus</button>
            </div>
          </div>
        </div>
      )}
</div>
  );
}
