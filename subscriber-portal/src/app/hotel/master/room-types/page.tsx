'use client';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  BedDouble, Plus, Search, Edit2, Trash2, X, Save, RefreshCw,
  Layers, Users, CheckCircle, AlertCircle, ChevronDown, Download,
  Printer, Palette, Sliders, CalendarCheck,
  TrendingDown, Globe, MoreHorizontal, ShieldCheck, Tag, DollarSign
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';

const StepperInput = ({
  value, onChange, min = 0, max = 9999, step = 1, disabled = false
}: {
  value: number; onChange: (val: number) => void;
  min?: number; max?: number; step?: number; disabled?: boolean;
}) => {
  const v = Number(value) || 0;
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden', height: 32, background: 'var(--surface)', width: '100%' }}>
      <button type="button" disabled={disabled || v <= min}
        onClick={() => onChange(Math.max(min, v - step))}
        style={{ width: 30, height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-hover)', border: 'none', borderRight: '1px solid var(--border)', cursor: disabled || v <= min ? 'not-allowed' : 'pointer', color: 'var(--text-main)', fontSize: 15, fontWeight: 700, opacity: disabled || v <= min ? 0.4 : 1 }}
      >&minus;</button>
      <input type="number" value={v}
        onChange={e => { const n = parseInt(e.target.value, 10); onChange(isNaN(n) ? min : Math.max(min, Math.min(max, n))); }}
        disabled={disabled}
        style={{ flex: 1, textAlign: 'center', border: 'none', background: 'transparent', color: 'var(--text-main)', fontSize: 12.5, fontWeight: 700, minWidth: 32, outline: 'none' }}
      />
      <button type="button" disabled={disabled || v >= max}
        onClick={() => onChange(Math.min(max, v + step))}
        style={{ width: 30, height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-hover)', border: 'none', borderLeft: '1px solid var(--border)', cursor: disabled || v >= max ? 'not-allowed' : 'pointer', color: 'var(--text-main)', fontSize: 15, fontWeight: 700, opacity: disabled || v >= max ? 0.4 : 1 }}
      >&#43;</button>
    </div>
  );
};

const DrawerSection = ({ icon, label, color = 'var(--brand)', children }: { icon: React.ReactNode; label: string; color?: string; children: React.ReactNode }) => (
  <div style={{
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    padding: '12px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
  }}>
    <div style={{
      fontSize: 11,
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      color,
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      borderBottom: '1px solid var(--border)',
      paddingBottom: 6
    }}>
      {icon}<span>{label}</span>
    </div>
    {children}
  </div>
);

const initialForm = {
  alias: '', code: '', name: '', description: '',
  sort_key: 1,
  base_rate: 500000, adult_rate: 0, child_rate: 0, extra_bed_price: 150000,
  overbooking_pct: 0,
  base_capacity_adults: 2, base_capacity_children: 1,
  max_capacity_adults: 2, max_capacity_children: 1, max_capacity: 3,
  back_color: '#2563eb', fore_color: '#ffffff',
  inventory_less_than: 3, inventory_greater_than: 10,
  web_deduct_inventory: 0, web_deduct_is_pct: false,
  room_size_sqm: 28, bed_type: 'King Bed',
  is_active: true
};

export default function MasterRoomTypesPage() {
  const router = useRouter();
  const [roomTypes, setRoomTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchRoomType, setSearchRoomType] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const optionsRef = useRef<HTMLDivElement>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ ...initialForm });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchRoomTypes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/hotel/room-types');
      const list = Array.isArray(res) ? res : [];
      setRoomTypes(list);
      if (list.length > 0) {
        setSelectedId(prev => (list.some((r: any) => r.id === prev) ? prev : list[0].id));
      } else { setSelectedId(null); }
    } catch (e: any) {
      notify(apiErrorMessage(e, 'Gagal memuat data tipe kamar'), false);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchRoomTypes(); }, [fetchRoomTypes]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (optionsRef.current && !optionsRef.current.contains(e.target as Node)) setIsOptionsOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const filtered = useMemo(() => {
    return roomTypes.filter(rt => {
      if (!showInactive && !rt.is_active) return false;
      if (searchRoomType.trim()) {
        const q = searchRoomType.toLowerCase();
        return (rt.alias || rt.code || '').toLowerCase().includes(q)
          || (rt.name || '').toLowerCase().includes(q)
          || (rt.description || '').toLowerCase().includes(q);
      }
      return true;
    }).sort((a, b) => (a.sort_key ?? 1) - (b.sort_key ?? 1));
  }, [roomTypes, showInactive, searchRoomType]);

  const selectedItem = useMemo(() => roomTypes.find(rt => rt.id === selectedId) || null, [roomTypes, selectedId]);

  const handleOpenNew = () => {
    setEditId(null);
    setForm({ ...initialForm, sort_key: roomTypes.length + 1 });
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      alias: item.alias || item.code || '', code: item.code || item.alias || '',
      name: item.name || '', description: item.description || '',
      sort_key: item.sort_key ?? 1,
      base_rate: Number(item.base_rate) || 0,
      adult_rate: Number(item.adult_rate) || 0,
      child_rate: Number(item.child_rate) || 0,
      extra_bed_price: Number(item.extra_bed_price) || 150000,
      overbooking_pct: Number(item.overbooking_pct) || 0,
      base_capacity_adults: item.base_capacity_adults ?? 2,
      base_capacity_children: item.base_capacity_children ?? 1,
      max_capacity_adults: item.max_capacity_adults ?? item.base_capacity_adults ?? 2,
      max_capacity_children: item.max_capacity_children ?? item.base_capacity_children ?? 1,
      max_capacity: item.max_capacity ?? 3,
      back_color: item.back_color || '#2563eb', fore_color: item.fore_color || '#ffffff',
      inventory_less_than: item.inventory_less_than ?? 3,
      inventory_greater_than: item.inventory_greater_than ?? 10,
      web_deduct_inventory: Number(item.web_deduct_inventory) || 0,
      web_deduct_is_pct: item.web_deduct_is_pct ?? false,
      room_size_sqm: item.room_size_sqm ?? 28, bed_type: item.bed_type || 'King Bed',
      is_active: item.is_active ?? true
    });
    setIsDrawerOpen(true);
  };

  const handleDelete = async (item: any) => {
    if (!confirm(`Hapus tipe kamar "${item.name}" (${item.alias || item.code})?`)) return;
    try {
      await api.delete(`/hotel/room-types/${item.id}`);
      notify('Tipe kamar berhasil dihapus');
      fetchRoomTypes();
    } catch (e: any) { notify(apiErrorMessage(e, 'Gagal menghapus tipe kamar'), false); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const aliasValue = (form.alias || form.code || '').trim().toUpperCase();
    if (!aliasValue) { notify('Alias wajib diisi', false); return; }
    if (!form.name.trim()) { notify('Nama wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload = {
        ...form, alias: aliasValue, code: aliasValue,
        sort_key: Number(form.sort_key) || 1,
        base_rate: Number(form.base_rate) || 0,
        adult_rate: Number(form.adult_rate) || 0,
        child_rate: Number(form.child_rate) || 0,
        overbooking_pct: Number(form.overbooking_pct) || 0,
        base_capacity_adults: Number(form.base_capacity_adults) || 2,
        base_capacity_children: Number(form.base_capacity_children) || 1,
        max_capacity_adults: Number(form.max_capacity_adults) || 2,
        max_capacity_children: Number(form.max_capacity_children) || 1,
        max_capacity: Math.max(Number(form.max_capacity) || 3, Number(form.max_capacity_adults) + Number(form.max_capacity_children)),
        inventory_less_than: Number(form.inventory_less_than) || 0,
        inventory_greater_than: Number(form.inventory_greater_than) || 0,
        web_deduct_inventory: Number(form.web_deduct_inventory) || 0,
        web_deduct_is_pct: Boolean(form.web_deduct_is_pct)
      };
      if (editId) {
        await api.put(`/hotel/room-types/${editId}`, payload);
        notify('Tipe kamar berhasil diperbarui');
      } else {
        await api.post('/hotel/room-types', payload);
        notify('Tipe kamar baru berhasil ditambahkan');
      }
      setIsDrawerOpen(false);
      fetchRoomTypes();
    } catch (err: any) { notify(apiErrorMessage(err, 'Gagal menyimpan tipe kamar'), false); }
    finally { setSaving(false); }
  };

  const handleExportCSV = () => {
    if (filtered.length === 0) { notify('Tidak ada data untuk diekspor', false); return; }
    const headers = ['Alias','Name','Base Adult','Base Child','Max Adult','Max Child','Description','Sort Key','Rate','Status'];
    const rows = filtered.map(rt => [
      `"${rt.alias || rt.code}"`, `"${rt.name}"`,
      rt.base_capacity_adults, rt.base_capacity_children,
      rt.max_capacity_adults ?? rt.base_capacity_adults,
      rt.max_capacity_children ?? rt.base_capacity_children,
      `"${(rt.description || '').replace(/"/g, '""')}"`,
      rt.sort_key ?? 1, rt.base_rate, rt.is_active ? 'Active' : 'Inactive'
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const a = document.createElement('a');
    a.setAttribute('href', encodeURI(csv));
    a.setAttribute('download', `Room_Types_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setIsOptionsOpen(false);
    notify('Data berhasil diekspor ke CSV');
  };

  const handleToggleActiveSelected = async () => {
    if (!selectedItem) return;
    try {
      await api.put(`/hotel/room-types/${selectedItem.id}`, { is_active: !selectedItem.is_active });
      notify(`Status "${selectedItem.name}" diubah ke ${!selectedItem.is_active ? 'Aktif' : 'Nonaktif'}`);
      fetchRoomTypes();
    } catch (e: any) { notify(apiErrorMessage(e, 'Gagal memperbarui status'), false); }
    setIsOptionsOpen(false);
  };

  return (
    <div className="erp-page">
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}>
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* TOPBAR */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BedDouble size={20} color="var(--brand)" />
            <span>Room Types</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel Master Data &middot; PMS Room Type Catalog &middot; {filtered.length} record
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ position: 'relative' }} ref={optionsRef}>
            <button type="button" className="erp-btn" onClick={() => setIsOptionsOpen(p => !p)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <MoreHorizontal size={14} /><span>Opsi Tambahan</span><ChevronDown size={13} />
            </button>
            {isOptionsOpen && (
              <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 6, width: 200, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.18)', zIndex: 1000, overflow: 'hidden', padding: '4px 0' }}>
                <button type="button" onClick={handleExportCSV} style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', fontSize: 12.5, color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left' }} onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')} onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                  <Download size={14} color="var(--brand)" /><span>Export ke CSV</span>
                </button>
                <button type="button" onClick={() => { window.print(); setIsOptionsOpen(false); }} style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', fontSize: 12.5, color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left' }} onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')} onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                  <Printer size={14} color="var(--text-sub)" /><span>Cetak Daftar</span>
                </button>
                {selectedItem && (
                  <button type="button" onClick={handleToggleActiveSelected} style={{ width: '100%', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', borderTop: '1px solid var(--border)', fontSize: 12.5, color: selectedItem.is_active ? '#ef4444' : '#16a34a', cursor: 'pointer', textAlign: 'left' }} onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-hover)')} onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                    <ShieldCheck size={14} /><span>Set {selectedItem.is_active ? 'Nonaktif' : 'Aktif'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <button className="erp-btn erp-btn-primary" onClick={handleOpenNew} title="Tambah Tipe Kamar Baru">
            <Plus size={14} /><span>Tambah Tipe Kamar</span>
          </button>

          <button type="button" className="erp-btn-icon" onClick={fetchRoomTypes} title="Muat Ulang Data (Refresh)">
            <RefreshCw size={15} className={loading ? 'erp-spin' : ''} />
          </button>
        </div>
      </div>

      {/* SCROLL BODY */}
      <div className="erp-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* SEARCH */}
        <div className="erp-card" style={{ padding: '14px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 260 }}>
              <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>Room Type:</label>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                <input className="erp-input" style={{ paddingLeft: 32, fontSize: 13, height: 36 }}
                  placeholder="Filter berdasarkan alias atau nama..."
                  value={searchRoomType} onChange={e => setSearchRoomType(e.target.value)} />
              </div>
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer', userSelect: 'none', padding: '6px 12px', borderRadius: 6, background: showInactive ? 'var(--brand-light)' : 'var(--surface-hover)', border: showInactive ? '1px solid var(--brand)' : '1px solid var(--border)' }}>
              <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} style={{ width: 15, height: 15, accentColor: 'var(--brand)', cursor: 'pointer' }} />
              <span>Tampilkan Nonaktif</span>
            </label>
            <button type="button" className="erp-btn" style={{ height: 36, padding: '0 14px' }}>
              <Search size={15} color="var(--brand)" /><span>Cari</span>
            </button>
          </div>
        </div>

        {/* TABLE */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 400 }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={14} color="var(--brand)" />
              <span>Daftar Room Types ({filtered.length})</span>
            </div>
            {selectedItem && (
              <div style={{ fontSize: 11.5, color: 'var(--brand)', fontWeight: 600 }}>
                Terpilih: <strong style={{ fontFamily: 'monospace' }}>{selectedItem.alias || selectedItem.code}</strong> - {selectedItem.name}
              </div>
            )}
          </div>

          <div style={{ overflowX: 'auto', flex: 1 }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th rowSpan={2} style={{ width: 90, verticalAlign: 'middle' }}>Alias</th>
                  <th rowSpan={2} style={{ minWidth: 175, verticalAlign: 'middle' }}>Name</th>
                  <th colSpan={2} style={{ textAlign: 'center', background: 'rgba(37,99,235,0.07)', borderBottom: '1px solid var(--border)', color: '#2563eb' }}>Base</th>
                  <th colSpan={2} style={{ textAlign: 'center', background: 'rgba(139,92,246,0.07)', borderBottom: '1px solid var(--border)', color: '#8b5cf6' }}>Max</th>
                  <th rowSpan={2} style={{ minWidth: 190, verticalAlign: 'middle' }}>Description</th>
                  <th rowSpan={2} style={{ width: 65, textAlign: 'center', verticalAlign: 'middle' }}>Sort</th>
                  <th rowSpan={2} style={{ width: 80, textAlign: 'center', verticalAlign: 'middle' }}>Actions</th>
                </tr>
                <tr>
                  <th style={{ width: 68, textAlign: 'center', fontSize: 11, fontWeight: 700, background: 'rgba(37,99,235,0.05)', color: '#2563eb' }}>Adult</th>
                  <th style={{ width: 68, textAlign: 'center', fontSize: 11, fontWeight: 700, background: 'rgba(37,99,235,0.05)', color: '#2563eb' }}>Child</th>
                  <th style={{ width: 68, textAlign: 'center', fontSize: 11, fontWeight: 700, background: 'rgba(139,92,246,0.05)', color: '#8b5cf6' }}>Adult</th>
                  <th style={{ width: 68, textAlign: 'center', fontSize: 11, fontWeight: 700, background: 'rgba(139,92,246,0.05)', color: '#8b5cf6' }}>Child</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                    <RefreshCw size={20} className="erp-spin" style={{ margin: '0 auto 8px', display: 'block', color: 'var(--brand)' }} />
                    Memuat data room types...
                  </td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                    {showInactive ? 'Tidak ada tipe kamar yang sesuai pencarian.' : 'Tidak ada room type aktif. Centang "Show Inactive" untuk melihat semua.'}
                  </td></tr>
                ) : filtered.map(rt => {
                  const isSel = selectedId === rt.id;
                  const isInact = !rt.is_active;
                  return (
                    <tr key={rt.id} onClick={() => setSelectedId(rt.id)}
                      style={{ cursor: 'pointer', background: isSel ? 'var(--brand-light)' : undefined, borderLeft: isSel ? '3px solid var(--brand)' : '3px solid transparent', opacity: isInact ? 0.6 : 1 }}>
                      <td>
                        <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 11.5, fontWeight: 800, fontFamily: 'monospace', backgroundColor: rt.back_color || '#2563eb', color: rt.fore_color || '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.12)' }}>
                          {rt.alias || rt.code}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: isSel ? 700 : 600, color: isSel ? 'var(--brand)' : 'var(--text-main)', fontSize: 13 }}>{rt.name}</span>
                          {isInact && <span className="chip chip-danger" style={{ fontSize: 9.5, padding: '1px 5px' }}>Inactive</span>}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 700, fontSize: 13, color: '#2563eb', background: 'rgba(37,99,235,0.025)' }}>{rt.base_capacity_adults ?? 2}</td>
                      <td style={{ textAlign: 'center', fontWeight: 600, fontSize: 13, color: '#2563eb', background: 'rgba(37,99,235,0.025)' }}>{rt.base_capacity_children ?? 1}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700, fontSize: 13, color: '#8b5cf6', background: 'rgba(139,92,246,0.025)' }}>{rt.max_capacity_adults ?? rt.base_capacity_adults ?? 2}</td>
                      <td style={{ textAlign: 'center', fontWeight: 600, fontSize: 13, color: '#8b5cf6', background: 'rgba(139,92,246,0.025)' }}>{rt.max_capacity_children ?? rt.base_capacity_children ?? 1}</td>
                      <td>
                        <div style={{ fontSize: 12, color: 'var(--text-sub)', maxWidth: 260, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {rt.description || '-'}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-faint)' }}>{rt.sort_key ?? 1}</td>
                      <td style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <button type="button" title="Edit" onClick={() => handleOpenEdit(rt)}
                            style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)', borderRadius: 5, background: 'var(--surface)', cursor: 'pointer', color: 'var(--brand)' }}
                            onMouseEnter={e => (e.currentTarget.style.background = 'var(--brand-light)')} onMouseLeave={e => (e.currentTarget.style.background = 'var(--surface)')}>
                            <Edit2 size={12} />
                          </button>
                          <button type="button" title="Hapus" onClick={() => handleDelete(rt)}
                            style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 5, background: 'var(--surface)', cursor: 'pointer', color: '#ef4444' }}
                            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.08)')} onMouseLeave={e => (e.currentTarget.style.background = 'var(--surface)')}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', fontSize: 11.5, color: 'var(--text-faint)' }}>
            Menampilkan {filtered.length}{!showInactive ? ' aktif' : ''} dari {roomTypes.length} tipe kamar &middot; Klik baris untuk memilih
          </div>
        </div>
      </div>

      {/* RIGHT DRAWER (90% WIDTH - SYMMETRICAL 3-COLUMN DASHBOARD) */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)}>
          <div className="erp-drawer erp-drawer-90" onClick={e => e.stopPropagation()}>
            {/* Drawer Header */}
            <div className="erp-drawer-header" style={{ padding: '14px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(37,99,235,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--brand)' }}>
                  <BedDouble size={20} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-main)' }}>
                    {editId ? `Edit Tipe Kamar: ${form.name || form.alias}` : 'Tambah Tipe Kamar Baru'}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                    Konfigurasi parameter spesifikasi, kapasitas hunian, tarif dasar &amp; kontrol inventori master PMS
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <label style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  userSelect: 'none',
                  padding: '5px 12px',
                  borderRadius: 6,
                  background: !form.is_active ? 'rgba(239,68,68,0.1)' : 'var(--surface-hover)',
                  border: !form.is_active ? '1px solid #ef4444' : '1px solid var(--border)',
                  color: !form.is_active ? '#ef4444' : 'var(--text-main)'
                }}>
                  <input
                    type="checkbox"
                    checked={!form.is_active}
                    onChange={e => setForm({ ...form, is_active: !e.target.checked })}
                    style={{ width: 14, height: 14, accentColor: '#ef4444', cursor: 'pointer' }}
                  />
                  <span>Set Inactive (Nonaktif)</span>
                </label>
                <button
                  type="button"
                  className="erp-modal-close"
                  onClick={() => setIsDrawerOpen(false)}
                  title="Tutup Formulir"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Form Body - 2 Column Dashboard Layout (Sisa di Bawah) */}
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="erp-drawer-body" style={{
                flex: 1,
                overflowY: 'auto',
                padding: '16px 24px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 16,
                alignItems: 'start'
              }}>
                {/* ── BARIS 1 / KOLOM 1: IDENTITAS & SPESIFIKASI KAMAR ── */}
                <DrawerSection icon={<Tag size={14} />} label="1. Identitas &amp; Spesifikasi Kamar">
                  {/* Alias & Sort Key */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 10 }}>
                    <div className="erp-field">
                      <label className="erp-label">Alias (Kode Singkat) *</label>
                      <input
                        className="erp-input"
                        placeholder="Contoh: KS, DLX, STD"
                        value={form.alias}
                        onChange={e => setForm({ ...form, alias: e.target.value.toUpperCase(), code: e.target.value.toUpperCase() })}
                        style={{ fontFamily: 'monospace', fontWeight: 800, height: 34, fontSize: 13, textTransform: 'uppercase' }}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Sort Key</label>
                      <StepperInput value={form.sort_key} onChange={val => setForm({ ...form, sort_key: val })} min={1} max={999} />
                    </div>
                  </div>

                  {/* Nama Lengkap */}
                  <div className="erp-field">
                    <label className="erp-label">Nama Lengkap Tipe Kamar *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: King Suite Ocean View"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      style={{ height: 34, fontSize: 13, fontWeight: 600 }}
                      required
                    />
                  </div>

                  {/* Bed Setup & Luas Kamar */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 10 }}>
                    <div className="erp-field">
                      <label className="erp-label">Tipe Tempat Tidur (Bed Setup)</label>
                      <select
                        className="erp-select"
                        value={form.bed_type || 'King Bed'}
                        onChange={e => setForm({ ...form, bed_type: e.target.value })}
                        style={{ height: 34, fontSize: 12.5 }}
                      >
                        <option value="King Bed">King Bed (200 x 200)</option>
                        <option value="Queen Bed">Queen Bed (160 x 200)</option>
                        <option value="Twin Single Bed">Twin Single (2x 100x200)</option>
                        <option value="Double Bed">Double Bed (140 x 200)</option>
                        <option value="Super King Bed">Super King (200 x 220)</option>
                        <option value="Bunk Bed">Bunk Bed (Tingkat/Dorm)</option>
                        <option value="Single Bed">Single Bed (100 x 200)</option>
                      </select>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Luas Kamar (m²)</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input
                          type="number"
                          min="1"
                          className="erp-input"
                          value={form.room_size_sqm || 28}
                          onChange={e => setForm({ ...form, room_size_sqm: Math.max(1, Number(e.target.value) || 0) })}
                          style={{ height: 34, fontSize: 13 }}
                        />
                        <span style={{ padding: '0 8px', height: 34, display: 'flex', alignItems: 'center', borderRadius: 6, background: 'var(--surface-hover)', border: '1px solid var(--border)', fontWeight: 700, fontSize: 12, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>m²</span>
                      </div>
                    </div>
                  </div>

                  {/* Deskripsi Fasilitas */}
                  <div className="erp-field">
                    <label className="erp-label">Deskripsi Fasilitas &amp; Room Overview</label>
                    <textarea
                      className="erp-input"
                      rows={3}
                      style={{ height: 'auto', paddingTop: 8, paddingBottom: 8, fontSize: 12, resize: 'none' }}
                      placeholder="Deskripsi fasilitas kamar (misal: Balkon pemandangan laut, smart TV 55 inch, bathtub marmer, minibar)..."
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </DrawerSection>

                {/* ── BARIS 1 / KOLOM 2: TARIF DASAR & KONTROL INVENTORI ── */}
                <DrawerSection icon={<DollarSign size={14} />} label="2. Tarif Dasar &amp; Kontrol Inventori" color="#10b981">
                  {/* Base Rate & Extra Bed */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 10 }}>
                    <div className="erp-field">
                      <label className="erp-label">Base Rate / Malam *</label>
                      <input
                        type="number"
                        min="0"
                        className="erp-input"
                        value={form.base_rate}
                        onChange={e => setForm({ ...form, base_rate: Math.max(0, Number(e.target.value) || 0) })}
                        style={{ height: 34, fontSize: 13 }}
                        required
                      />
                      <span style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 700 }}>
                        Rp {new Intl.NumberFormat('id-ID').format(form.base_rate || 0)}
                      </span>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Harga Extra Bed</label>
                      <input
                        type="number"
                        min="0"
                        className="erp-input"
                        value={form.extra_bed_price}
                        onChange={e => setForm({ ...form, extra_bed_price: Math.max(0, Number(e.target.value) || 0) })}
                        style={{ height: 34, fontSize: 13 }}
                      />
                      <span style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 600 }}>
                        Rp {new Intl.NumberFormat('id-ID').format(form.extra_bed_price || 0)}
                      </span>
                    </div>
                  </div>

                  {/* Adult & Child Extra Rate */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="erp-field">
                      <label className="erp-label">Adult Extra (+/org)</label>
                      <input
                        type="number"
                        min="0"
                        className="erp-input"
                        value={form.adult_rate}
                        onChange={e => setForm({ ...form, adult_rate: Math.max(0, Number(e.target.value) || 0) })}
                        style={{ height: 34, fontSize: 12.5 }}
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Child Extra (+/anak)</label>
                      <input
                        type="number"
                        min="0"
                        className="erp-input"
                        value={form.child_rate}
                        onChange={e => setForm({ ...form, child_rate: Math.max(0, Number(e.target.value) || 0) })}
                        style={{ height: 34, fontSize: 12.5 }}
                      />
                    </div>
                  </div>

                  {/* Overbooking & Low Inventory Alert */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 10 }}>
                    <div className="erp-field">
                      <label className="erp-label">Toleransi Overbooking</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="100"
                          className="erp-input"
                          value={form.overbooking_pct}
                          onChange={e => setForm({ ...form, overbooking_pct: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                          style={{ height: 34, fontSize: 13 }}
                        />
                        <span style={{ padding: '0 8px', height: 34, display: 'flex', alignItems: 'center', borderRadius: 6, background: 'var(--surface-hover)', border: '1px solid var(--border)', fontWeight: 700, fontSize: 12, color: 'var(--text-sub)' }}>%</span>
                      </div>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Low Inv. Alert (&lt;)</label>
                      <StepperInput value={form.inventory_less_than} onChange={val => setForm({ ...form, inventory_less_than: val })} min={0} max={999} />
                    </div>
                  </div>

                  {/* OTA Deduct */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'flex-end' }}>
                    <div className="erp-field">
                      <label className="erp-label">Upload Deduct Web OTA</label>
                      <input
                        type="number"
                        min="0"
                        className="erp-input"
                        value={form.web_deduct_inventory}
                        onChange={e => setForm({ ...form, web_deduct_inventory: Math.max(0, Number(e.target.value) || 0) })}
                        style={{ height: 34, fontSize: 12.5 }}
                      />
                    </div>
                    <label style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      userSelect: 'none',
                      padding: '0 10px',
                      height: 34,
                      borderRadius: 6,
                      border: '1px solid var(--border)',
                      background: form.web_deduct_is_pct ? 'var(--brand-light)' : 'var(--surface-hover)',
                      whiteSpace: 'nowrap'
                    }}>
                      <input
                        type="checkbox"
                        checked={form.web_deduct_is_pct}
                        onChange={e => setForm({ ...form, web_deduct_is_pct: e.target.checked })}
                        style={{ width: 14, height: 14, accentColor: 'var(--brand)', cursor: 'pointer' }}
                      />
                      <span>Deduct (%)</span>
                    </label>
                  </div>
                </DrawerSection>

                {/* ── BARIS 2 / KOLOM 1 (SISA DI BAWAH): KAPASITAS HUNIAN (PAX) ── */}
                <DrawerSection icon={<Users size={14} />} label="3. Kapasitas Hunian (Pax)" color="#8b5cf6">
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="erp-field">
                      <label className="erp-label" style={{ color: '#2563eb' }}>Base Dewasa (Adult)</label>
                      <StepperInput value={form.base_capacity_adults} onChange={val => setForm({ ...form, base_capacity_adults: val })} min={1} max={20} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ color: '#2563eb' }}>Base Anak (Child)</label>
                      <StepperInput value={form.base_capacity_children} onChange={val => setForm({ ...form, base_capacity_children: val })} min={0} max={20} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ color: '#8b5cf6' }}>Max Dewasa (Adult)</label>
                      <StepperInput value={form.max_capacity_adults} onChange={val => setForm({ ...form, max_capacity_adults: val })} min={1} max={30} />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label" style={{ color: '#8b5cf6' }}>Max Anak (Child)</label>
                      <StepperInput value={form.max_capacity_children} onChange={val => setForm({ ...form, max_capacity_children: val })} min={0} max={30} />
                    </div>
                  </div>

                  {/* Kapasitas Summary Badge */}
                  <div style={{
                    fontSize: 11.5,
                    padding: '7px 12px',
                    background: 'var(--surface-hover)',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 2
                  }}>
                    <span>Standar: <strong style={{ color: '#2563eb' }}>{Number(form.base_capacity_adults) + Number(form.base_capacity_children)} pax</strong></span>
                    <span>Maksimum: <strong style={{ color: '#8b5cf6' }}>{Number(form.max_capacity_adults) + Number(form.max_capacity_children)} pax</strong></span>
                  </div>
                </DrawerSection>

                {/* ── BARIS 2 / KOLOM 2 (SISA DI BAWAH): TAMPILAN KALENDER TAPE CHART ── */}
                <DrawerSection icon={<Palette size={14} />} label="4. Tampilan Tape Chart (Warna &amp; Live Preview)" color="#ec4899">
                  {/* Warna Tape Chart Front Desk */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="erp-field">
                      <label className="erp-label">Warna Latar (Back)</label>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input
                          type="color"
                          value={form.back_color}
                          onChange={e => setForm({ ...form, back_color: e.target.value })}
                          style={{ width: 34, height: 34, padding: 0, border: '1px solid var(--border)', borderRadius: 6, cursor: 'pointer', flexShrink: 0 }}
                        />
                        <input
                          type="text"
                          value={form.back_color}
                          onChange={e => setForm({ ...form, back_color: e.target.value })}
                          className="erp-input"
                          style={{ fontFamily: 'monospace', flex: 1, height: 34, fontSize: 12 }}
                        />
                      </div>
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Warna Teks (Fore)</label>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input
                          type="color"
                          value={form.fore_color}
                          onChange={e => setForm({ ...form, fore_color: e.target.value })}
                          style={{ width: 34, height: 34, padding: 0, border: '1px solid var(--border)', borderRadius: 6, cursor: 'pointer', flexShrink: 0 }}
                        />
                        <input
                          type="text"
                          value={form.fore_color}
                          onChange={e => setForm({ ...form, fore_color: e.target.value })}
                          className="erp-input"
                          style={{ fontFamily: 'monospace', flex: 1, height: 34, fontSize: 12 }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Live Badge Preview Tape Chart */}
                  <div className="erp-field" style={{ marginTop: 2 }}>
                    <label className="erp-label">Live Preview Badge Tape Chart Front Desk</label>
                    <div style={{
                      height: 34,
                      borderRadius: 6,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: form.back_color,
                      color: form.fore_color,
                      fontWeight: 800,
                      fontSize: 12,
                      letterSpacing: 0.5,
                      boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                      border: '1px solid rgba(0,0,0,0.1)',
                      padding: '0 12px',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis'
                    }}>
                      {form.alias ? `${form.alias} — ${form.name || 'Room Type'}` : 'Preview Tape Chart'}
                    </div>
                  </div>
                </DrawerSection>
              </div>

              {/* Drawer Footer - Info Pojok Kiri, Tombol Pojok Kanan */}
              <div className="erp-drawer-footer" style={{
                padding: '12px 24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16
              }}>
                <div style={{
                  fontSize: 12,
                  color: 'var(--text-faint)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  flex: 1,
                  minWidth: 0
                }}>
                  <ShieldCheck size={15} color="var(--brand)" style={{ flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    Parameter Tipe Kamar tersinkronisasi otomatis ke Front Desk Tape Chart &amp; Room Availability.
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 10, flexShrink: 0, marginLeft: 'auto' }}>
                  <button type="button" className="erp-btn" onClick={() => setIsDrawerOpen(false)} style={{ height: 36, padding: '0 18px', fontSize: 13 }}>Batal</button>
                  <button type="submit" className="erp-btn erp-btn-primary" disabled={saving} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 36, padding: '0 20px', fontWeight: 600, fontSize: 13 }}>
                    <Save size={15} /><span>{saving ? 'Menyimpan...' : (editId ? 'Perbarui Tipe Kamar' : 'Simpan Tipe Kamar')}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
