'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Search, X, Mail, Key, Map, ChevronDown, ChevronRight, 
  ChevronLeft, Phone, Building2, MapPin, Layers, Home, 
  ChevronsDown, ChevronsUp, Check, Camera, Crown, Shield
} from 'lucide-react';
import { createPortal } from 'react-dom';
import { resolveProfileAvatar } from '@/lib/localAssets';
import { resolveWilayah, resolveCabang, STANDARD_PROVINCES, getHospitalityIcon } from '@/lib/branchHierarchy';

/* ── SEARCHABLE SELECT ── */
function SearchableSelect({ 
  options, value, onChange, placeholder, disabled = false,
  labelKey = 'name', valueKey = 'code', allowClear = false
}: { 
  options: any[], value: string, onChange: (val: string) => void, 
  placeholder: string, disabled?: boolean, labelKey?: string, valueKey?: string, allowClear?: boolean
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = React.useRef<HTMLDivElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number; placement: 'bottom' | 'top' } | null>(null);

  const filtered = options.filter(opt => opt[labelKey]?.toLowerCase().includes(search.toLowerCase()));
  const selected = options.find(opt => opt[valueKey] === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedInAnchor = containerRef.current && containerRef.current.contains(target);
      const clickedInDropdown = dropdownRef.current && dropdownRef.current.contains(target);
      if (!clickedInAnchor && !clickedInDropdown) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const syncDropdownPosition = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const estimatedHeight = 260;
    const shouldFlip = rect.bottom + estimatedHeight > window.innerHeight && rect.top > estimatedHeight;
    setDropdownPos({
      top: shouldFlip ? Math.max(8, rect.top - 4) : rect.bottom + 4,
      left: rect.left, width: rect.width,
      placement: shouldFlip ? 'top' : 'bottom'
    });
  };

  useEffect(() => {
    if (!open) return;
    syncDropdownPosition();
    const onResize = () => syncDropdownPosition();
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onResize, true);
    return () => { window.removeEventListener('resize', onResize); window.removeEventListener('scroll', onResize, true); };
  }, [open]);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <div 
        className={`erp-input ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', width: '100%' }}
        onClick={() => { if (!disabled) { setOpen(!open); setTimeout(() => syncDropdownPosition(), 0); } }}
      >
        <span style={{ fontSize: 12, color: selected ? 'var(--text-main)' : 'var(--text-faint)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {selected ? selected[labelKey] : placeholder}
        </span>
        <ChevronDown size={14} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
      </div>
      {open && dropdownPos && typeof document !== 'undefined' && createPortal(
        <div ref={dropdownRef} className="erp-select2-dropdown" style={{
          left: dropdownPos.left, width: dropdownPos.width,
          top: dropdownPos.placement === 'bottom' ? dropdownPos.top : undefined,
          bottom: dropdownPos.placement === 'top' ? (window.innerHeight - dropdownPos.top) + 4 : undefined,
          maxHeight: 260
        }}>
          <div className="erp-select2-search">
            <div style={{ position: 'relative' }}>
              <Search size={12} style={{ position: 'absolute', left: 8, top: 10, color: 'var(--text-faint)' }} />
              <input autoFocus className="erp-input" style={{ height: 32, paddingLeft: 28, fontSize: 12 }} placeholder="Cari..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="erp-select2-list">
            {allowClear && value && (
              <div className="erp-select2-clear" onClick={() => { onChange(''); setOpen(false); setSearch(''); }}>
                <span>— Kosongkan Pilihan —</span>
              </div>
            )}
            {filtered.length === 0 ? (
              <div className="erp-select2-empty">Tidak ada data.</div>
            ) : filtered.map(opt => {
              const isSelected = value === opt[valueKey];
              return (
                <div key={opt[valueKey]} className={`erp-select2-option ${isSelected ? 'erp-select2-option-selected' : ''}`}
                  onClick={() => { onChange(opt[valueKey]); setOpen(false); setSearch(''); }}>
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
export interface UserFormData {
  full_name: string; email: string; phone: string; password: string;
  group_ids: string[];
  id_provinsi: string; id_kab_kota: string; id_kecamatan: string; id_desa: string;
  branch_id: string;
  accessible_branches: string[];
  avatar_url: string;
}

export interface UserFormDrawerProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: UserFormData) => Promise<void>;
  editing?: any | null;
  groups: { id: string; name: string }[];
  branches: any[];
  provinces: any[];
  saving: boolean;
  /** Pre-fill branch_id when opened from a specific branch */
  presetBranchId?: string;
  /** Pre-fill accessible_branches */
  presetAccessible?: string[];
  /** Title override */
  title?: string;
  /** API getter for geo cascade */
  onGeoFetch?: (url: string) => Promise<any[]>;
}

const emptyForm: UserFormData = {
  full_name: '', email: '', phone: '', password: '',
  group_ids: [],
  id_provinsi: '', id_kab_kota: '', id_kecamatan: '', id_desa: '',
  branch_id: '',
  accessible_branches: [],
  avatar_url: ''
};

export default function UserFormDrawer({
  open, onClose, onSubmit, editing, groups, branches, 
  provinces, saving,
  presetBranchId, presetAccessible, title, onGeoFetch
}: UserFormDrawerProps) {
  const [form, setForm] = useState<UserFormData>(emptyForm);
  const [branchSearch, setBranchSearch] = useState('');
  const [expandedTree, setExpandedTree] = useState<Record<string, boolean>>({});
  const [kabupatens, setKabupatens] = useState<any[]>([]);
  const [kecamatans, setKecamatans] = useState<any[]>([]);
  const [desas, setDesas] = useState<any[]>([]);

  // Initialize form when drawer opens
  useEffect(() => {
    if (!open) return;
    if (editing) {
      const branchInfo = branches.find(b => b.id === editing.branch_id);
      setForm({
        full_name: editing.full_name || '', email: editing.email || '', phone: editing.phone || '', password: '',
        group_ids: (editing.group_ids || (editing.group_id ? [editing.group_id] : [])).map(String),
        id_provinsi: editing.id_prov || branchInfo?.id_prov || '',
        id_kab_kota: editing.id_kab_kota || branchInfo?.id_kab_kota || '',
        id_kecamatan: editing.id_kec || branchInfo?.id_kec || '',
        id_desa: editing.id_desa || branchInfo?.id_desa || '',
        branch_id: editing.branch_id ? String(editing.branch_id) : '',
        accessible_branches: (editing.accessible_branches || []).map(String),
        avatar_url: resolveProfileAvatar(editing.avatar_url)
      });
    } else {
      setForm({
        ...emptyForm,
        branch_id: presetBranchId || '',
        accessible_branches: presetAccessible || (presetBranchId ? [presetBranchId] : [])
      });
    }
    setBranchSearch('');
    setExpandedTree({});
  }, [open, editing, presetBranchId]);

  // Geo cascading
  useEffect(() => {
    if (!form.id_provinsi || !onGeoFetch) { setKabupatens([]); return; }
    onGeoFetch(`/hrm/geo/kabupaten-kota?province_code=${form.id_provinsi}`).then(setKabupatens).catch(() => setKabupatens([]));
  }, [form.id_provinsi]);

  useEffect(() => {
    if (!form.id_kab_kota || !onGeoFetch) { setKecamatans([]); return; }
    onGeoFetch(`/hrm/geo/kecamatan?kab_kota_code=${form.id_kab_kota}`).then(setKecamatans).catch(() => setKecamatans([]));
  }, [form.id_kab_kota]);

  useEffect(() => {
    if (!form.id_kecamatan || !onGeoFetch) { setDesas([]); return; }
    onGeoFetch(`/hrm/geo/desa?kec_code=${form.id_kecamatan}`).then(setDesas).catch(() => setDesas([]));
  }, [form.id_kecamatan]);

  // Build tree hierarchy
  const searchedBranches = useMemo(() => {
    if (!branchSearch) return branches;
    const q = branchSearch.toLowerCase();
    return branches.filter(b => 
      b.name.toLowerCase().includes(q) || (b.code && b.code.toLowerCase().includes(q)) ||
      (b.jenis_bisnis && b.jenis_bisnis.toLowerCase().includes(q)) ||
      (b.province_name && b.province_name.toLowerCase().includes(q))
    );
  }, [branches, branchSearch]);

  const treeBranchData = useMemo(() => {
    const byJenis: Record<
      string,
      {
        kanwil: Record<
          string,
          {
            key: string;
            name: string;
            kancab: Record<
              string,
              {
                key: string;
                name: string;
                branches: any[];
              }
            >;
          }
        >;
      }
    > = {};

    for (const b of searchedBranches) {
      const jenis = b.jenis_bisnis || 'Lainnya';
      if (!byJenis[jenis]) byJenis[jenis] = { kanwil: {} };

      const wil = resolveWilayah(b, provinces);
      const cab = resolveCabang(b, kabupatens);

      if (!byJenis[jenis].kanwil[wil.key]) {
        byJenis[jenis].kanwil[wil.key] = { key: wil.key, name: wil.name, kancab: {} };
      }
      if (!byJenis[jenis].kanwil[wil.key].kancab[cab.key]) {
        byJenis[jenis].kanwil[wil.key].kancab[cab.key] = { key: cab.key, name: cab.name, branches: [] };
      }
      byJenis[jenis].kanwil[wil.key].kancab[cab.key].branches.push(b);
    }
    return byJenis;
  }, [searchedBranches, provinces, kabupatens]);

  // Auto-expand on search or small branch list
  useEffect(() => {
    if (!open) return;
    if (branchSearch || searchedBranches.length <= 15) {
      const allKeys: Record<string, boolean> = {};
      Object.keys(treeBranchData).forEach(jenis => {
        allKeys[`jenis_${jenis}`] = true;
        Object.keys(treeBranchData[jenis].kanwil).forEach(kw => {
          allKeys[`kw_${jenis}_${kw}`] = true;
          Object.keys(treeBranchData[jenis].kanwil[kw].kancab).forEach(cab => {
            allKeys[`cab_${jenis}_${kw}_${cab}`] = true;
          });
        });
      });
      setExpandedTree(allKeys);
    }
  }, [open, branchSearch, treeBranchData, searchedBranches.length]);

  const toggleTreeExpand = (key: string) => setExpandedTree(prev => ({ ...prev, [key]: !prev[key] }));
  const expandAllTree = () => {
    const allKeys: Record<string, boolean> = {};
    Object.keys(treeBranchData).forEach(jenis => {
      allKeys[`jenis_${jenis}`] = true;
      Object.keys(treeBranchData[jenis].kanwil).forEach(kw => {
        allKeys[`kw_${jenis}_${kw}`] = true;
        Object.keys(treeBranchData[jenis].kanwil[kw].kancab).forEach(cab => { allKeys[`cab_${jenis}_${kw}_${cab}`] = true; });
      });
    });
    setExpandedTree(allKeys);
  };
  const collapseAllTree = () => setExpandedTree({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const allAccessible = [...new Set([
      ...form.accessible_branches.filter(id => id && id.length > 0),
      ...(form.branch_id ? [form.branch_id] : [])
    ])];
    await onSubmit({ ...form, accessible_branches: allAccessible });
  };

  if (!open) return null;

  const drawerTitle = title || (editing ? 'Sunting Akses User' : 'Daftarkan User Baru');

  return (
    <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="erp-drawer">
        <div className="erp-drawer-header">
          <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>{drawerTitle}</span>
          <button className="erp-btn erp-btn-icon" onClick={onClose}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
          <div className="erp-drawer-body" style={{ display: 'flex', gap: 16, overflow: 'hidden' }}>
            {/* LEFT: Form fields */}
            <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
              <div className="erp-form" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Lengkap</label>
                    <input className="erp-input" required placeholder="Contoh: Budi Santoso"
                      value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
                  </div>
                  {editing?.is_primary_contact && (
                    <div className="erp-field">
                      <label className="erp-label">Foto Profil</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 56, height: 56, borderRadius: '50%', overflow: 'hidden',
                          border: '2px solid var(--border)', background: 'var(--surface-hover)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                        }}>
                          {resolveProfileAvatar(form.avatar_url) ? (
                            <img src={resolveProfileAvatar(form.avatar_url)} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <Camera size={20} color="var(--text-faint)" />
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                          <input className="erp-input" placeholder="URL foto profil"
                            value={form.avatar_url} onChange={e => setForm({ ...form, avatar_url: e.target.value })}
                            style={{ fontSize: 11 }} />
                          <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Masukkan URL gambar foto profil</span>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="erp-field">
                    <label className="erp-label">Alamat Email Bisnis (Username)</label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-faint)' }} />
                      <input className="erp-input" style={{ paddingLeft: 32 }} required type="email"
                        disabled={!!editing} placeholder="nama@perusahaan.com"
                        value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                    </div>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">No. HP (Opsional, untuk login)</label>
                    <div style={{ position: 'relative' }}>
                      <Phone size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-faint)' }} />
                      <input className="erp-input" style={{ paddingLeft: 32 }} type="tel" placeholder="08xxxxxxxxxx (Kosongkan jika tidak ada)"
                        autoComplete="new-password"
                        value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                    </div>
                    <span style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>No. HP harus unik jika digunakan untuk login alternatif. Kosongkan jika tidak ada.</span>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">{editing ? 'Password Baru' : 'Password Akses'}</label>
                    <div style={{ position: 'relative' }}>
                      <Key size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-faint)' }} />
                      <input className="erp-input" style={{ paddingLeft: 32 }} type="password"
                        autoComplete="new-password"
                        required={!editing}
                        placeholder={editing ? 'Kosongkan jika tidak ingin mengubah password' : 'Min. 8 karakter'}
                        value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
                    </div>
                  </div>
                </div>

                {editing?.is_primary_contact ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <hr style={{ border: 'none', borderTop: '1px solid var(--border)' }} />
                    <div className="erp-field">
                      <label className="erp-label">Peran & Hak Akses</label>
                      <div style={{
                        background: 'linear-gradient(135deg, rgba(30, 58, 138, 0.05) 0%, rgba(59, 130, 246, 0.08) 100%)',
                        border: '1px solid #bfdbfe',
                        borderRadius: 8,
                        padding: '12px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10
                      }}>
                        <Crown size={22} color="#1d4ed8" />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#1e3a8a' }}>Super Administrator (Admin Utama)</div>
                          <div style={{ fontSize: 11, color: '#3b82f6' }}>Memiliki hak akses penuh ke seluruh modul, konfigurasi organisasi, dan seluruh cabang.</div>
                        </div>
                      </div>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Building2 size={14} /> Cabang Penempatan Utama
                      </label>
                      <SearchableSelect
                        placeholder="Pilih Cabang Utama"
                        options={branches}
                        value={form.branch_id}
                        onChange={val => {
                          const selectedB = branches.find(b => String(b.id) === String(val));
                          setForm({
                            ...form,
                            branch_id: val,
                            id_provinsi: selectedB?.id_prov || form.id_provinsi,
                            id_kab_kota: selectedB?.id_kab_kota || form.id_kab_kota
                          });
                        }}
                        labelKey="name"
                        valueKey="id"
                        allowClear
                      />
                      <span style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>
                        Pilih cabang atau unit properti yang menjadi domisili/penempatan operasional utama.
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <label className="erp-label" style={{ marginBottom: -4, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Map size={14} /> Wilayah Penempatan
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="erp-field">
                          <label className="erp-label">Provinsi</label>
                          <SearchableSelect placeholder="Pilih Provinsi" options={provinces} value={form.id_provinsi}
                            onChange={val => setForm({ ...form, id_provinsi: val, id_kab_kota: '', id_kecamatan: '', id_desa: '' })} valueKey="code" />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Kabupaten / Kota</label>
                          <SearchableSelect placeholder="Pilih Kab/Kota" options={kabupatens} value={form.id_kab_kota}
                            disabled={!form.id_provinsi}
                            onChange={val => setForm({ ...form, id_kab_kota: val, id_kecamatan: '', id_desa: '' })} valueKey="code" />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <hr style={{ border: 'none', borderTop: '1px solid var(--border)' }} />
                    <div className="erp-field">
                      <label className="erp-label" style={{ marginBottom: 8 }}>Master Group & Hak Akses:</label>
                      <div style={{
                        display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                        gap: 8, background: 'var(--surface-hover)', padding: 12, borderRadius: 8,
                        border: '1px solid var(--border)', maxHeight: 140, overflowY: 'auto'
                      }}>
                        {groups.map(g => {
                          const isChecked = form.group_ids.includes(String(g.id));
                          return (
                            <label key={g.id} style={{
                              display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer',
                              padding: '6px 8px', borderRadius: 6, background: isChecked ? 'white' : 'transparent',
                              border: isChecked ? '1px solid var(--brand)' : '1px solid transparent',
                              color: isChecked ? 'var(--brand)' : 'var(--text-main)',
                              fontWeight: isChecked ? '700' : '500'
                            }}>
                              <input type="checkbox" checked={isChecked}
                                onChange={() => {
                                  const next = isChecked ? form.group_ids.filter(id => id !== String(g.id)) : [...form.group_ids, String(g.id)];
                                  setForm({ ...form, group_ids: next });
                                }}
                                style={{ accentColor: 'var(--brand)' }} />
                              <span>{g.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <label className="erp-label" style={{ marginBottom: -4, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Map size={14} /> Filter Wilayah Penempatan
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="erp-field">
                          <label className="erp-label">Provinsi</label>
                          <SearchableSelect placeholder="Pilih Provinsi" options={provinces} value={form.id_provinsi}
                            onChange={val => setForm({ ...form, id_provinsi: val, id_kab_kota: '', id_kecamatan: '', id_desa: '' })} valueKey="code" />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Kabupaten / Kota</label>
                          <SearchableSelect placeholder="Pilih Kab/Kota" options={kabupatens} value={form.id_kab_kota}
                            disabled={!form.id_provinsi}
                            onChange={val => setForm({ ...form, id_kab_kota: val, id_kecamatan: '', id_desa: '' })} valueKey="code" />
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="erp-field">
                          <label className="erp-label">Kecamatan</label>
                          <SearchableSelect placeholder="Pilih Kecamatan" options={kecamatans} value={form.id_kecamatan}
                            disabled={!form.id_kab_kota}
                            onChange={val => setForm({ ...form, id_kecamatan: val, id_desa: '' })} valueKey="code" />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Desa</label>
                          <SearchableSelect placeholder="Pilih Desa" options={desas} value={form.id_desa}
                            disabled={!form.id_kecamatan}
                            onChange={val => setForm({ ...form, id_desa: val })} valueKey="code" />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* RIGHT: Branch access panel */}
            {editing?.is_primary_contact ? (
              <div style={{ width: '42%', minWidth: 380, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Crown size={14} color="#f59e0b" /> Akses Cabang & Properti
                  </span>
                </div>
                <div style={{ flex: 1, overflowY: 'auto', background: 'var(--surface-hover)', padding: 14, borderRadius: 8, border: '1px solid var(--border)', marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Check size={14} color="#16a34a" /> Akses Global Terbuka
                    </span>
                    <span style={{ fontSize: 11, color: '#15803d' }}>
                      Sebagai Admin Utama, akun ini secara otomatis memiliki izin akses penuh ke seluruh cabang, gudang, dan outlet di workspace ini.
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#334155' }}>Daftar Cabang Aktif ({branches.length}):</span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {branches.map(b => {
                        const bId = String(b.id);
                        const isDefault = String(form.branch_id) === bId;
                        const wil = resolveWilayah(b, provinces);
                        return (
                          <div 
                            key={bId}
                            onClick={() => setForm({ 
                              ...form, 
                              branch_id: isDefault ? '' : bId,
                              id_provinsi: form.id_provinsi || b.id_prov || '',
                              id_kab_kota: form.id_kab_kota || b.id_kab_kota || ''
                            })}
                            style={{
                              padding: '8px 12px',
                              borderRadius: 6,
                              border: isDefault ? '1.5px solid #3b82f6' : '1px solid #e2e8f0',
                              background: isDefault ? '#eff6ff' : 'white',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              transition: 'all 0.15s'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                              {getHospitalityIcon(b.hospitality_type, b.jenis_bisnis, 16)}
                              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                <span style={{ fontSize: 12, fontWeight: isDefault ? 700 : 600, color: isDefault ? '#1d4ed8' : '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {b.name}
                                </span>
                                <span style={{ fontSize: 10, color: '#64748b' }}>
                                  {wil.name} {b.jenis_bisnis ? `• ${b.jenis_bisnis}` : ''}
                                </span>
                              </div>
                            </div>
                            {isDefault ? (
                              <span style={{ fontSize: 9, fontWeight: 800, color: '#1d4ed8', background: '#dbeafe', padding: '2px 8px', borderRadius: 4, border: '1px solid #bfdbfe', flexShrink: 0 }}>
                                UTAMA
                              </span>
                            ) : (
                              <span style={{ fontSize: 10, color: '#94a3b8', flexShrink: 0 }}>
                                Pilih Utama
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ width: '42%', minWidth: 380, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>Pilih Wilayah Akses</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button type="button" onClick={expandAllTree} title="Expand Semua" style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 2, display: 'flex', alignItems: 'center', color: 'var(--text-faint)' }}>
                      <ChevronsDown size={14} />
                    </button>
                    <button type="button" onClick={collapseAllTree} title="Collapse Semua" style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 2, display: 'flex', alignItems: 'center', color: 'var(--text-faint)' }}>
                      <ChevronsUp size={14} />
                    </button>
                  </div>
                </div>
                <div style={{ flex: 1, overflowY: 'auto', background: 'var(--surface-hover)', padding: 12, borderRadius: 8, border: '1px solid var(--border)', marginTop: 12 }}>
                  {/* Search & Actions */}
                  <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6, border: '1px solid var(--border)', borderRadius: 6, padding: '4px 8px', background: 'white' }}>
                      <Search size={12} color="#94a3b8" />
                      <input type="text" placeholder="Cari jenis bisnis, wilayah, cabang, unit..."
                        value={branchSearch} onChange={e => setBranchSearch(e.target.value)}
                        style={{ flex: 1, border: 'none', outline: 'none', fontSize: 11, background: 'transparent' }} />
                      {branchSearch && <X size={10} color="#94a3b8" style={{ cursor: 'pointer' }} onClick={() => setBranchSearch('')} />}
                    </div>
                    <button type="button" onClick={() => {
                      const allIds = searchedBranches.map(b => String(b.id));
                      const merged = [...new Set([...form.accessible_branches, ...allIds])];
                      setForm(prev => ({
                        ...prev,
                        accessible_branches: merged,
                        branch_id: prev.branch_id || (allIds.length > 0 ? allIds[0] : '')
                      }));
                    }} style={{ padding: '4px 8px', border: '1px solid #10b981', borderRadius: 6, fontSize: 10, fontWeight: 600, background: '#ecfdf5', color: '#059669', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      Pilih Semua
                    </button>
                    <button type="button" onClick={() => setForm(prev => ({ ...prev, accessible_branches: [], branch_id: '' }))}
                      style={{ padding: '4px 8px', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 10, fontWeight: 600, background: 'white', color: '#64748b', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      Batal Semua
                    </button>
                  </div>

                  {/* Selected count & default */}
                  {form.accessible_branches.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, fontSize: 10 }}>
                      <span style={{ color: '#10b981', fontWeight: 600 }}>{form.accessible_branches.length} cabang dipilih</span>
                      {form.branch_id && (() => {
                        const def = branches.find(b => String(b.id) === String(form.branch_id));
                        return def ? <span style={{ color: '#1d4ed8', fontWeight: 600 }}>| Utama: <b>{def.name}</b></span> : null;
                      })()}
                    </div>
                  )}

                  {/* Tree */}
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {Object.entries(treeBranchData).length === 0 ? (
                      <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 11 }}>Tidak ada cabang ditemukan.</div>
                    ) : Object.entries(treeBranchData).map(([jenis, data]) => {
                      const jenisKey = `jenis_${jenis}`;
                      const isJenisExpanded = expandedTree[jenisKey] ?? true;
                      const jenisColor = '#6366f1';
                      const jenisSelectedCount = Object.values(data.kanwil).reduce((acc, kw) => {
                        return acc + Object.values(kw.kancab).reduce((acc2, cab) => {
                          return acc2 + cab.branches.filter((b: any) => form.accessible_branches.includes(String(b.id))).length;
                        }, 0);
                      }, 0);
                      const jenisTotalCount = Object.values(data.kanwil).reduce((acc, kw) => {
                        return acc + Object.values(kw.kancab).reduce((acc2, cab) => acc2 + cab.branches.length, 0);
                      }, 0);
                      return (
                        <div key={jenis}>
                          <div onClick={() => toggleTreeExpand(jenisKey)} style={{ padding: '6px 8px', cursor: 'pointer', background: isJenisExpanded ? '#f0f4ff' : '#f8fafc', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 5, borderRadius: 4, marginBottom: 1 }}>
                            <span style={{ width: 14, height: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)', flexShrink: 0 }}>{isJenisExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</span>
                            <Building2 size={12} color={jenisColor} />
                            <span style={{ fontWeight: 700, fontSize: 11, color: jenisColor, flex: 1 }}>{jenis}</span>
                            {jenisSelectedCount > 0 && (
                              <span style={{ fontSize: 9, fontWeight: 700, color: '#166534', background: '#dcfce7', padding: '1px 6px', borderRadius: 10, border: '1px solid #86efac', flexShrink: 0 }}>{jenisSelectedCount}/{jenisTotalCount}</span>
                            )}
                          </div>
                          {isJenisExpanded && Object.entries(data.kanwil).map(([kwKey, kwData]) => {
                            const kanwilKey = `kw_${jenis}_${kwKey}`;
                            const isKwExpanded = expandedTree[kanwilKey] ?? true;
                            const kwName = kwData.name || `Wilayah ${kwKey}`;
                            const kwSelectedCount = Object.values(kwData.kancab).reduce((acc, cab) => {
                              return acc + cab.branches.filter((b: any) => form.accessible_branches.includes(String(b.id))).length;
                            }, 0);
                            const kwTotalCount = Object.values(kwData.kancab).reduce((acc, cab) => acc + cab.branches.length, 0);
                            return (
                              <div key={kanwilKey}>
                                <div onClick={() => toggleTreeExpand(kanwilKey)} style={{ padding: '5px 8px 5px 20px', cursor: 'pointer', background: isKwExpanded ? '#f8fafc' : 'transparent', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 5 }}>
                                  <span style={{ width: 14, height: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)', flexShrink: 0 }}>{isKwExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</span>
                                  <MapPin size={11} color="#3b82f6" />
                                  <span style={{ fontWeight: 600, fontSize: 11, color: 'var(--text-main)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{kwName}</span>
                                  {kwSelectedCount > 0 && (
                                    <span style={{ fontSize: 9, fontWeight: 700, color: '#166534', background: '#dcfce7', padding: '1px 6px', borderRadius: 10, border: '1px solid #86efac', flexShrink: 0 }}>{kwSelectedCount}/{kwTotalCount}</span>
                                  )}
                                </div>
                                {isKwExpanded && Object.entries(kwData.kancab).map(([cabKey, cabData]) => {
                                  const cabNodeKey = `cab_${jenis}_${kwKey}_${cabKey}`;
                                  const isCabExpanded = expandedTree[cabNodeKey] ?? true;
                                  const cabName = cabData.name || `Cabang ${cabKey}`;
                                  const branchList = cabData.branches;
                                  const cabSelectedCount = branchList.filter((b: any) => form.accessible_branches.includes(String(b.id))).length;
                                  return (
                                    <div key={cabNodeKey}>
                                      <div onClick={() => toggleTreeExpand(cabNodeKey)} style={{ padding: '4px 8px 4px 36px', cursor: 'pointer', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 5, background: isCabExpanded ? '#fafbfc' : 'transparent' }}>
                                        <span style={{ width: 14, height: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)', flexShrink: 0 }}>{isCabExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</span>
                                        <Layers size={10} color="#8b5cf6" />
                                        <span style={{ fontWeight: 600, fontSize: 10.5, color: 'var(--text-main)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cabName}</span>
                                        {cabSelectedCount > 0 && (
                                          <span style={{ fontSize: 9, fontWeight: 700, color: '#166534', background: '#dcfce7', padding: '1px 6px', borderRadius: 10, border: '1px solid #86efac', flexShrink: 0, marginRight: 4 }}>{cabSelectedCount}/{branchList.length}</span>
                                        )}
                                        {branchList.length > 0 && <span style={{ fontSize: 9, color: 'var(--text-faint)' }}>{branchList.length}</span>}
                                      </div>
                                      {isCabExpanded && branchList.map((b: any) => {
                                        const bId = String(b.id);
                                        const isChecked = form.accessible_branches.includes(bId);
                                        const isDefault = form.branch_id === bId;
                                        return (
                                          <div key={bId} style={{ padding: '5px 8px 5px 56px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 6, background: isDefault ? '#eff6ff' : isChecked ? '#f0fdf4' : 'transparent', borderLeft: isDefault ? '3px solid #3b82f6' : isChecked ? '3px solid #10b981' : '3px solid transparent', transition: 'all 0.15s' }}>
                                            <input type="checkbox" checked={isChecked} onChange={(e) => {
                                              e.stopPropagation();
                                              if (isChecked) {
                                                const next = form.accessible_branches.filter(id => id !== bId);
                                                setForm({ ...form, accessible_branches: next, branch_id: isDefault ? '' : form.branch_id });
                                              } else {
                                                setForm({ 
                                                  ...form, 
                                                  accessible_branches: [...form.accessible_branches, bId],
                                                  branch_id: form.branch_id ? form.branch_id : bId,
                                                  id_provinsi: form.id_provinsi || b.id_prov || '',
                                                  id_kab_kota: form.id_kab_kota || b.id_kab_kota || ''
                                                });
                                              }
                                            }} style={{ accentColor: '#10b981', width: 13, height: 13, flexShrink: 0, cursor: 'pointer' }} />
                                            {getHospitalityIcon(b.hospitality_type, b.jenis_bisnis, 11)}
                                            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                                              <span style={{ fontWeight: isDefault ? 800 : isChecked ? 700 : 500, fontSize: 11, color: isDefault ? '#1d4ed8' : isChecked ? '#166534' : 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.name}</span>
                                              {b.address && <span style={{ fontSize: 9, color: 'var(--text-faint)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.address}</span>}
                                            </div>
                                            {b.code && <span style={{ fontSize: 9, color: 'var(--text-faint)', fontFamily: 'monospace', opacity: 0.6, flexShrink: 0 }}>{b.code}</span>}
                                            <span onClick={(e) => {
                                              e.stopPropagation();
                                              if (!isChecked) {
                                                setForm({
                                                  ...form,
                                                  accessible_branches: [...form.accessible_branches, bId],
                                                  branch_id: bId,
                                                  id_provinsi: form.id_provinsi || b.id_prov || '',
                                                  id_kab_kota: form.id_kab_kota || b.id_kab_kota || ''
                                                });
                                                return;
                                              }
                                              setForm({ 
                                                ...form, 
                                                branch_id: isDefault ? '' : bId,
                                                id_provinsi: form.id_provinsi || b.id_prov || '',
                                                id_kab_kota: form.id_kab_kota || b.id_kab_kota || ''
                                              });
                                            }}
                                              title={isDefault ? 'Batal jadi cabang utama' : 'Jadikan penempatan utama'}
                                              style={{ width: 14, height: 14, borderRadius: '50%', flexShrink: 0, border: isDefault ? '4px solid #3b82f6' : isChecked ? '2px solid #94a3b8' : '2px solid #cbd5e1', background: isDefault ? '#3b82f6' : 'white', cursor: 'pointer', transition: 'all 0.15s', boxShadow: isDefault ? '0 0 0 2px rgba(59,130,246,0.2)' : 'none' }} />
                                            {isDefault && <span style={{ fontSize: 8, fontWeight: 700, color: '#1d4ed8', background: '#dbeafe', padding: '1px 4px', borderRadius: 3, border: '1px solid #bfdbfe', flexShrink: 0 }}>UTAMA</span>}
                                          </div>
                                        );
                                      })}
                                      {isCabExpanded && branchList.length === 0 && (
                                        <div style={{ padding: '4px 8px 4px 56px', fontSize: 10, color: 'var(--text-faint)', fontStyle: 'italic', borderBottom: '1px solid var(--border)' }}>Belum ada cabang</div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="erp-drawer-footer">
            <button type="button" className="erp-btn" onClick={onClose}>Batal</button>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={saving} style={{ minWidth: 140 }}>
              {saving ? 'Menyimpan...' : (editing ? 'Simpan' : 'Daftar User')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
