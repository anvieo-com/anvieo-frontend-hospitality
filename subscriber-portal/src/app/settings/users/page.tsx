'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  Users, UserPlus, Search, Edit3, Trash2, Shield, 
  Building2, Crown, X, ChevronRight, ChevronLeft, Phone,
  ChevronDown, Check, Mail, Key, Map, MapPin, ShieldOff
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { apiErrorMessage } from '@/lib/api';
import { useLayout } from '@/components/LayoutProvider';
import LoadingOverlay from "@/components/LoadingOverlay";
import UserFormDrawer from '@/components/UserFormDrawer';
import { usePerm } from '@/components/PermissionGate';
import { resolveWilayah, resolveCabang, STANDARD_PROVINCES } from '@/lib/branchHierarchy';

/* ── SCOPE CONFIG ── */
const SCOPES: Record<string, { label: string; badge: string }> = {
  global:   { label: 'Head Office', badge: 'erp-badge erp-badge-blue'   },
  regional: { label: 'Regional',    badge: 'erp-badge erp-badge-yellow' },
  branch:   { label: 'Branch',      badge: 'erp-badge erp-badge-green'  },
};

/* ── AVATAR HELPERS ── */
const AVATAR_COLORS = [
  ['#dbeafe','#1d4ed8'], ['#ede9fe','#6d28d9'], ['#fce7f3','#be185d'],
  ['#dcfce7','#15803d'], ['#ffedd5','#c2410c'], ['#fef9c3','#a16207'],
];
function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const [bg, fg] = AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
  return (
    <div style={{ 
      width: size, height: size, borderRadius: '50%', background: bg, color: fg, 
      display: 'flex', alignItems: 'center', justifyContent: 'center', 
      fontWeight: 700, fontSize: size * 0.4, flexShrink: 0,
      border: '2px solid white', boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
    }}>
      {(name || '?')[0].toUpperCase()}
    </div>
  );
}

/* ── SEARCHABLE SELECT ── */
function SearchableSelect({ 
  options, 
  value, 
  onChange, 
  placeholder, 
  disabled = false,
  labelKey = 'name',
  valueKey = 'code',
  allowClear = false
}: { 
  options: any[], 
  value: string, 
  onChange: (val: string) => void, 
  placeholder: string,
  disabled?: boolean,
  labelKey?: string,
  valueKey?: string,
  allowClear?: boolean
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number; placement: 'bottom' | 'top' } | null>(null);

  const filtered = options.filter(opt => 
    opt[labelKey]?.toLowerCase().includes(search.toLowerCase())
  );

  const selected = options.find(opt => opt[valueKey] === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedInAnchor = containerRef.current && containerRef.current.contains(target);
      const clickedInDropdown = dropdownRef.current && dropdownRef.current.contains(target);
      if (!clickedInAnchor && !clickedInDropdown) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const syncDropdownPosition = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const estimatedHeight = 260;
    const shouldFlip = rect.bottom + estimatedHeight > window.innerHeight && rect.top > estimatedHeight;
    const top = shouldFlip ? Math.max(8, rect.top - 4) : rect.bottom + 4;
    setDropdownPos({
      top,
      left: rect.left,
      width: rect.width,
      placement: shouldFlip ? 'top' : 'bottom'
    });
  };

  useEffect(() => {
    if (!open) return;
    syncDropdownPosition();
    const onResize = () => syncDropdownPosition();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onResize, true);
    };
  }, [open]);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <div 
        className={`erp-input ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', width: '100%' }}
        onClick={() => {
          if (disabled) return;
          const next = !open;
          setOpen(next);
          if (next) {
            setTimeout(() => syncDropdownPosition(), 0);
          }
        }}
      >
        <span style={{ 
          fontSize: 13, 
          color: selected ? 'var(--text-main)' : 'var(--text-faint)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}>
          {selected ? selected[labelKey] : placeholder}
        </span>
        <ChevronDown size={14} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
      </div>

      {open && dropdownPos && typeof document !== 'undefined' && createPortal(
        <div
          ref={dropdownRef}
          className="erp-select2-dropdown"
          style={{
            left: dropdownPos.left,
            width: dropdownPos.width,
            top: dropdownPos.placement === 'bottom' ? dropdownPos.top : undefined,
            bottom: dropdownPos.placement === 'top' ? (window.innerHeight - dropdownPos.top) + 4 : undefined,
            maxHeight: 260
          }}
        >
          <div className="erp-select2-search">
            <div style={{ position: 'relative' }}>
              <Search size={12} style={{ position: 'absolute', left: 8, top: 10, color: 'var(--text-faint)' }} />
              <input
                autoFocus
                className="erp-input"
                style={{ height: 32, paddingLeft: 28, fontSize: 12 }}
                placeholder="Cari..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="erp-select2-list">
            {allowClear && value && (
              <div
                className="erp-select2-clear"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                  setSearch('');
                }}
              >
                <span>— Kosongkan Pilihan —</span>
              </div>
            )}
            {filtered.length === 0 ? (
              <div className="erp-select2-empty">
                Tidak ada data.
              </div>
            ) : filtered.map(opt => {
              const isSelected = value === opt[valueKey];
              return (
                <div
                  key={opt[valueKey]}
                  className={`erp-select2-option ${isSelected ? 'erp-select2-option-selected' : ''}`}
                  onClick={() => {
                    onChange(opt[valueKey]);
                    setOpen(false);
                    setSearch('');
                  }}
                >
                  <span>{opt[labelKey]}</span>
                  {isSelected && <Check size={14} />}
                </div>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

/* ── TYPES ── */
interface UserItem {
  id: string; full_name: string; email: string; phone?: string; status: string; is_primary_contact: boolean;
  group?: { id: string; name: string; access_scope?: string }; group_id?: string;
  groups?: { id: string; name: string; access_scope?: string }[]; group_ids?: string[];
  branch?: { id: string; name: string; jenis_bisnis?: string; id_prov?: string; id_kab_kota?: string }; branch_id?: string;
  wilayah?: { id: string; name: string }; wilayah_id?: string;
  id_prov?: string | null; id_kab_kota?: string | null; id_kec?: string | null; id_desa?: string | null;
  accessible_branches?: string[];
}
interface MasterGroup { id: string; name: string; access_scope?: string; }

export default function UserAccessPage() {
  const { showToast, confirm } = useLayout();
  const { canCreate, canUpdate, canDelete, canPrint } = usePerm('/settings/users');
  const [users, setUsers]       = useState<UserItem[]>([]);
  const [groups, setGroups]     = useState<MasterGroup[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  // Master Geo Data
  const [provinces, setProvinces]   = useState<any[]>([]);
  const [kabupatens, setKabupatens] = useState<any[]>([]);
  const [kecamatans, setKecamatans] = useState<any[]>([]);
  const [desas, setDesas]           = useState<any[]>([]);
  
  const [branches, setBranches]   = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [showDrawer, setShowDrawer] = useState(false);
  const [saving, setSaving]       = useState(false);
  const [editing, setEditing]     = useState<UserItem | null>(null);
  const [filter, setFilter]       = useState('');
  const [filterBranch, setFilterBranch] = useState('');
  const [filterRole, setFilterRole] = useState('');
  
  // Pagination
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);

  const load = async () => {
    try {
      const me = await api.get('/auth/me');
      setCurrentUser(me);
      
      const [data, g, b, p] = await Promise.all([
        api.get(`/users/tenant/${me.tenant_id}`),
        api.get('/workspace/groups'),
        api.get('/organization/branches'),
        api.get('/hrm/geo/provinsi'),
      ]);
      setUsers(data); setGroups(g); setBranches(b); setProvinces(p);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditing(null);
    setShowDrawer(true);
  };

  const openEdit = (u: UserItem) => {
    setEditing(u);
    setShowDrawer(true);
  };

  const handleDrawerSubmit = async (data: any) => {
    setSaving(true);
    try {
      const tid = currentUser?.tenant_id;
      if (!tid) throw new Error("Informasi tenant tidak ditemukan. Silakan refresh halaman.");

      const targetGroupIds = (editing?.is_primary_contact && (!data.group_ids || data.group_ids.length === 0))
        ? (editing.group_ids || (editing.group_id ? [editing.group_id] : []))
        : (data.group_ids || []).filter((id: string) => id && id.length > 0);

      const payload = {
        full_name: data.full_name,
        email: data.email,
        phone: (data.phone && String(data.phone).trim().length > 0) ? String(data.phone).trim() : null,
        group_ids: targetGroupIds,
        branch_id: data.branch_id || null,
        accessible_branches: data.accessible_branches.filter((id: string) => id && id.length > 0),
        id_prov: data.id_provinsi || null,
        id_kab_kota: data.id_kab_kota || null,
        id_kec: data.id_kecamatan || null,
        id_desa: data.id_desa || null,
        ...(data.avatar_url !== undefined ? { avatar_url: data.avatar_url || null } : {}),
        ...(data.password ? { password: data.password } : {})
      };

      if (editing) {
        await api.put(`/users/${editing.id}`, payload);
        showToast('Profil pengguna berhasil diperbarui', 'success');
      } else {
        await api.post('/users', { ...payload, tenant_id: tid, status: 'active' });
        showToast('User baru berhasil ditambahkan', 'success');
      }
      setShowDrawer(false); load();
    } catch (e: any) { 
      console.error("Submit Error:", e);
      showToast(e.message || "Gagal menyimpan data", 'error'); 
    } finally { setSaving(false); }
  };

  const resetTwoFactor = (id: string, name: string) => {
    confirm({
      title: 'Matikan Verifikasi Dua Langkah',
      message: `${name} akan bisa masuk hanya dengan password sampai mengaktifkannya lagi. Pastikan permintaan ini benar dari yang bersangkutan.`,
      onConfirm: async () => {
        try {
          await api.delete(`/users/${id}/two-factor`);
          showToast('Verifikasi dua langkah dimatikan', 'success');
        } catch (e) {
          showToast(apiErrorMessage(e, 'Verifikasi dua langkah gagal dimatikan'), 'error');
        }
      }
    });
  };

  const remove = (id: string) => {
    confirm({
      title: 'Hapus User',
      message: 'Apakah Anda yakin ingin menghapus user ini?',
      onConfirm: async () => {
        try {
          await api.delete(`/users/${id}`);
          showToast('User berhasil dihapus', 'success');
          load();
        } catch (e: any) {
          showToast(e.message, 'error');
        }
      }
    });
  };

  const team = users.filter(u => !u.is_primary_contact && (
    u.full_name.toLowerCase().includes(filter.toLowerCase()) || 
    u.email.toLowerCase().includes(filter.toLowerCase()) ||
    (u.phone && u.phone.includes(filter))
  ) && (
    !filterBranch || String(u.branch_id) === String(filterBranch) || (u.accessible_branches && u.accessible_branches.some((b: any) => String(b) === String(filterBranch)))
  ) && (
    !filterRole || 
    (u.groups && u.groups.some((g: any) => String(g.id) === String(filterRole))) || 
    String(u.group_id) === String(filterRole) ||
    (u.group_ids && u.group_ids.some((id: any) => String(id) === String(filterRole)))
  ));
  const primary = users.find(u => u.is_primary_contact);
  
  // Pagination logic
  const totalPages = Math.ceil(team.length / perPage);
  const paginatedTeam = team.slice((page - 1) * perPage, page * perPage);
  
  // Reset page when filter changes
  useEffect(() => { setPage(1); }, [filter, filterBranch, filterRole, perPage]);

  return (
    <div className="erp-page relative">
      <LoadingOverlay loading={loading} text="Sinkronisasi data user..." />
      {/* ── TOPBAR ── */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Manajemen User Akses</div>
          <div className="erp-topbar-sub">{users.length} pengguna terdaftar di workspace ini</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div className="erp-search" style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, color: 'var(--text-faint)' }} />
            <input 
              className="erp-input" 
              style={{ paddingLeft: 32, width: 220 }}
              value={filter} 
              onChange={e => setFilter(e.target.value)} 
              placeholder="Cari nama, email, atau no HP..." 
            />
          </div>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={openAdd}>
            <UserPlus size={16} /> Tambah User
          </button>}
        </div>
      </div>

      {/* ── MAIN LAYOUT WITH SIDEBAR ── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* ── SIDEBAR FILTER ── */}
        <div style={{ width: 220, borderRight: '1px solid #e2e8f0', background: '#f8fafc', padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 14, flexShrink: 0, overflowY: 'auto' }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 5 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            Refine Search
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Cabang</label>
            <SearchableSelect
              options={branches}
              value={filterBranch}
              onChange={setFilterBranch}
              placeholder="Semua Cabang"
              labelKey="name"
              valueKey="id"
              allowClear
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Role</label>
            <SearchableSelect
              options={groups}
              value={filterRole}
              onChange={setFilterRole}
              placeholder="Semua Role"
              labelKey="name"
              valueKey="id"
              allowClear
            />
          </div>

          {(filterBranch || filterRole) && (
            <button onClick={() => { setFilterBranch(''); setFilterRole(''); }}
              style={{ background: 'white', border: '1px solid #cbd5e1', padding: '5px 8px', borderRadius: 6, fontWeight: 600, fontSize: 11, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <X size={11} /> Reset Filter
            </button>
          )}
        </div>

        {/* ── SCROLL CONTENT ── */}
        <div className="erp-scroll" style={{ flex: 1 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: '100%', paddingBottom: 20 }}>
          
          {/* ── PRIMARY ADMIN HERO ── */}
          {primary && (() => {
            const primaryGroup = primary.group || (primary.groups && primary.groups[0]) || groups.find(g => String(g.id) === String(primary.group_id)) || { name: 'Super Administrator' };
            const primaryBranch = primary.branch || branches.find(b => String(b.id) === String(primary.branch_id));
            const primaryWilayah = primaryBranch ? resolveWilayah(primaryBranch, provinces) : (primary.id_prov ? { key: primary.id_prov, name: `Wilayah ${STANDARD_PROVINCES[primary.id_prov] || primary.id_prov}` } : null);
            return (
              <div className="erp-card" style={{ 
                background: 'linear-gradient(135deg, #003B73 0%, #1565C0 100%)', 
                color: 'white', border: 'none', padding: '24px' 
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    <Avatar name={primary.full_name} size={56} />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                        <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{primary.full_name}</h2>
                        <span style={{ 
                          background: 'rgba(255,255,255,0.2)', 
                          color: 'white', 
                          fontSize: 10, 
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          border: '1px solid rgba(255,255,255,0.3)'
                        }}>
                          <Crown size={10} /> ADMIN UTAMA
                        </span>
                        <span style={{ 
                          background: 'rgba(16, 185, 129, 0.25)', 
                          color: '#a7f3d0', 
                          fontSize: 10, 
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          border: '1px solid rgba(167, 243, 208, 0.4)'
                        }}>
                          <Shield size={10} /> {primaryGroup.name}
                        </span>
                      </div>
                      <p style={{ fontSize: 13, opacity: 0.85, margin: 0 }}>{primary.email}</p>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, fontSize: 12, opacity: 0.95, flexWrap: 'wrap' }}>
                        {primaryWilayah && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(255,255,255,0.15)', padding: '2px 8px', borderRadius: 4 }}>
                            <MapPin size={11} /> {primaryWilayah.name}
                          </span>
                        )}
                        {primaryBranch ? (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(255,255,255,0.15)', padding: '2px 8px', borderRadius: 4 }}>
                            <Building2 size={11} /> Cabang Utama: <b>{primaryBranch.name}</b>
                          </span>
                        ) : (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4, opacity: 0.85 }}>
                            <Building2 size={11} /> Akses Seluruh Cabang
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {canUpdate && <button className="erp-btn" style={{ background: 'rgba(255,255,255,0.15)', color: 'white', border: '1px solid rgba(255,255,255,0.3)' }} onClick={() => openEdit(primary)}>
                    <Edit3 size={14} /> Edit Profil Utama
                  </button>}
                </div>
              </div>
            );
          })()}

          {/* ── USERS TABLE ── */}
          <div className="erp-card">
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="erp-card-label"><Users size={14} /> Anggota Tim</span>
              <span className="erp-badge erp-badge-gray" style={{ borderRadius: '4px' }}>{team.length} Anggota</span>
            </div>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Pengguna</th>
                  <th>No. HP</th>
                  <th style={{ minWidth: 220 }}>Cakupan Wilayah</th>
                  <th>Role & Otoritas</th>
                  <th>Status</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginatedTeam.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '60px', color: 'var(--text-faint)' }}>
                      <Users size={40} style={{ opacity: 0.1, marginBottom: 12 }} />
                      <p>Tidak ada anggota tim yang ditemukan.</p>
                    </td>
                  </tr>
                                ) : paginatedTeam.map(u => {
                  const resolvedGroups = (() => {
                    if (u.groups && u.groups.length > 0) return u.groups;
                    if (u.group) return [u.group];
                    if (u.group_ids && u.group_ids.length > 0) {
                      const matched = groups.filter(g => u.group_ids!.some((id: any) => String(id) === String(g.id)));
                      if (matched.length > 0) return matched;
                    }
                    if (u.group_id) {
                      const matched = groups.find(g => String(g.id) === String(u.group_id));
                      if (matched) return [matched];
                    }
                    return [];
                  })();

                  const userBranch = u.branch || branches.find(b => String(b.id) === String(u.branch_id));
                  const wilayahInfo = userBranch 
                    ? resolveWilayah(userBranch, provinces)
                    : (u.id_prov ? { key: u.id_prov, name: `Wilayah ${STANDARD_PROVINCES[u.id_prov] || u.id_prov}` } : null);

                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <Avatar name={u.full_name} />
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{u.full_name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                          {u.phone ? (
                            <>
                              <Phone size={12} color="var(--text-sub)" />
                              <span>{u.phone}</span>
                            </>
                          ) : (
                            <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>-</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {/* Wilayah Badge */}
                          {wilayahInfo ? (
                            <div>
                              <span style={{ 
                                fontSize: 10, 
                                fontWeight: 700, 
                                color: '#0369a1', 
                                background: '#e0f2fe', 
                                padding: '2px 7px', 
                                borderRadius: 4, 
                                display: 'inline-flex', 
                                alignItems: 'center', 
                                gap: 3,
                                border: '1px solid #bae6fd'
                              }}>
                                <MapPin size={10} color="#0284c7" />
                                {wilayahInfo.name}
                              </span>
                            </div>
                          ) : (
                            <span style={{ fontSize: 10, color: 'var(--text-faint)', fontStyle: 'italic' }}>Wilayah belum diatur</span>
                          )}

                          {/* Cabang Utama */}
                          {u.is_primary_contact ? (
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Crown size={10} /> Semua Cabang (Admin)
                            </span>
                          ) : (
                            <>
                              {userBranch?.name ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                  <span style={{ fontSize: 10, color: 'var(--text-faint)', fontWeight: 600 }}>Cabang Utama</span>
                                  <span style={{ fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-main)' }}>
                                    <Building2 size={11} color="var(--brand)" /> {userBranch.name}
                                  </span>
                                  {userBranch.jenis_bisnis && (
                                    <span className="erp-badge erp-badge-blue" style={{ fontSize: 9, width: 'fit-content', padding: '1px 5px' }}>
                                      {userBranch.jenis_bisnis}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Belum ditugaskan cabang</span>
                              )}
                              {(() => {
                                if (!u.accessible_branches || u.accessible_branches.length === 0) return null;
                                const accessBranches = u.accessible_branches
                                  .filter((bid: string) => String(bid) !== String(u.branch_id))
                                  .map((bid: string) => branches.find(b => String(b.id) === String(bid)))
                                  .filter(Boolean);
                                if (accessBranches.length === 0) return null;
                                const MAX_SHOW = 3;
                                const shown = accessBranches.slice(0, MAX_SHOW);
                                const remaining = accessBranches.length - shown.length;
                                return (
                                  <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 1 }}>
                                    <span style={{ fontSize: 10, color: 'var(--text-faint)', fontWeight: 600 }}>Akses Tambahan</span>
                                    {shown.map((b: any) => (
                                      <span key={b.id} style={{ fontSize: 11, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-sub)' }}>
                                        <Building2 size={10} color="#94a3b8" /> {b.name}
                                      </span>
                                    ))}
                                    {remaining > 0 && (
                                      <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--brand)' }}>+{remaining} cabang lainnya</span>
                                    )}
                                  </div>
                                );
                               })()}
                            </>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {resolvedGroups.length === 0 ? (
                            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Tidak ada group</span>
                          ) : resolvedGroups.map(g => {
                            const sc = SCOPES[g.access_scope || 'branch'] || SCOPES.branch;
                            return (
                              <div key={g.id} style={{ display: 'flex', flexDirection: 'column', gap: 2, background: 'var(--surface-hover)', padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)' }}>
                                <span style={{ fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <Shield size={10} color="var(--brand)" /> {g.name}
                                </span>
                                <span className={sc.badge} style={{ width: 'fit-content', fontSize: 8, padding: '1px 4px' }}>{sc.label}</span>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                      <td>
                        <span className={u.status === 'active' ? 'erp-badge erp-badge-green' : 'erp-badge erp-badge-red'}>
                          {u.status === 'active' ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          {canUpdate && <button className="erp-btn erp-btn-icon" onClick={() => openEdit(u)} title="Edit"><Edit3 size={14} /></button>}
                          {canUpdate && <button className="erp-btn erp-btn-icon" onClick={() => resetTwoFactor(u.id, u.full_name)} title="Matikan verifikasi dua langkah" aria-label={`Matikan verifikasi dua langkah ${u.full_name}`}><ShieldOff size={14} /></button>}
                          {canDelete && <button className="erp-btn erp-btn-icon" style={{ color: 'var(--danger)' }} onClick={() => remove(u.id)} title="Hapus"><Trash2 size={14} /></button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {/* ── PAGINATION FOOTER ── */}
            {team.length > 0 && (
              <div style={{
                position: 'sticky',
                bottom: 0,
                background: 'white',
                borderTop: '1px solid #e2e8f0',
                padding: '10px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                zIndex: 10,
                boxShadow: '0 -2px 8px rgba(0,0,0,0.04)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 12, color: '#64748b' }}>
                    Menampilkan {((page - 1) * perPage) + 1}-{Math.min(page * perPage, team.length)} dari {team.length} user
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 11, color: '#94a3b8' }}>Per halaman:</span>
                    <select
                      value={perPage}
                      onChange={e => setPerPage(Number(e.target.value))}
                      style={{
                        padding: '4px 8px',
                        border: '1px solid #e2e8f0',
                        borderRadius: 6,
                        fontSize: 12,
                        background: 'white',
                        color: '#334155',
                        cursor: 'pointer',
                        outline: 'none'
                      }}
                    >
                      <option value={15}>15</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </div>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    style={{
                      padding: '6px 10px',
                      border: '1px solid #e2e8f0',
                      borderRadius: 6,
                      background: page === 1 ? '#f8fafc' : 'white',
                      color: page === 1 ? '#cbd5e1' : '#334155',
                      cursor: page === 1 ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>
                  
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        style={{
                          width: 32,
                          height: 32,
                          border: page === pageNum ? '1px solid #3b82f6' : '1px solid #e2e8f0',
                          borderRadius: 6,
                          background: page === pageNum ? '#3b82f6' : 'white',
                          color: page === pageNum ? 'white' : '#334155',
                          cursor: 'pointer',
                          fontSize: 12,
                          fontWeight: page === pageNum ? 700 : 500,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    style={{
                      padding: '6px 10px',
                      border: '1px solid #e2e8f0',
                      borderRadius: 6,
                      background: page === totalPages ? '#f8fafc' : 'white',
                      color: page === totalPages ? '#cbd5e1' : '#334155',
                      cursor: page === totalPages ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      </div>

      {/* ── DRAWER ── */}
      <UserFormDrawer
        open={showDrawer}
        onClose={() => setShowDrawer(false)}
        onSubmit={handleDrawerSubmit}
        editing={editing}
        groups={groups}
        branches={branches}
        provinces={provinces}
        saving={saving}
        onGeoFetch={(url) => api.get(url)}
      />
    </div>
  );
}
