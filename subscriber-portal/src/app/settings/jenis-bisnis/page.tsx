'use client';

import React, { useState, useEffect } from 'react';
import {
  Plus, Save, Trash2, Loader2, Search,
  CheckCircle, AlertCircle, Briefcase, X,
  Building2, MapPin, Home, Star, Users, Layers,
  Utensils, Coffee, Palmtree, BedDouble, Sparkles
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import LoadingOverlay from "@/components/LoadingOverlay";
import { usePerm } from '@/components/PermissionGate';

interface JenisBisnis {
  id: string;
  code: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

const DEFAULT_JENIS_BISNIS: JenisBisnis[] = [
  {
    id: 'jb-001',
    code: 'HOTEL',
    name: 'Hotel',
    description: 'City Hotel, Boutique Hotel, Business Hotel, dan Budget Hotel untuk akomodasi komersial.',
    color: '#3b82f6',
    icon: 'Building2',
    sort_order: 1,
    is_active: true,
  },
  {
    id: 'jb-002',
    code: 'RESORT',
    name: 'Resort & Spa',
    description: 'Luxury Tropical Resort, Beachfront Sanctuary, dan Wellness Spa Resort dengan fasilitas rekreasi lengkap.',
    color: '#0ea5e9',
    icon: 'Star',
    sort_order: 2,
    is_active: true,
  },
  {
    id: 'jb-003',
    code: 'VILLA',
    name: 'Villa & Residence',
    description: 'Private Pool Villa, Luxury Villa Complex, dan Hillside Retreat dengan privasi eksklusif.',
    color: '#10b981',
    icon: 'Home',
    sort_order: 3,
    is_active: true,
  },
  {
    id: 'jb-004',
    code: 'RESTO',
    name: 'Restoran, Cafe & Bar',
    description: 'Fine Dining, All-Day Dining Outlet, Beach Club, Cafe, Bistro, dan Sky Lounge.',
    color: '#f59e0b',
    icon: 'Utensils',
    sort_order: 4,
    is_active: true,
  },
  {
    id: 'jb-005',
    code: 'APART',
    name: 'Apartemen & Condotel',
    description: 'Serviced Apartment, Condominium Hotel, dan Extended Stay Residence dengan dapur & fasilitas mandiri.',
    color: '#8b5cf6',
    icon: 'Layers',
    sort_order: 5,
    is_active: true,
  },
  {
    id: 'jb-006',
    code: 'HOSTEL',
    name: 'Hostel & Guest House',
    description: 'Backpacker Hostel, Shared Pod / Boutique Dormitory, dan Bed & Breakfast (B&B) ramah kantong.',
    color: '#ec4899',
    icon: 'Users',
    sort_order: 6,
    is_active: true,
  },
  {
    id: 'jb-007',
    code: 'GLAMP',
    name: 'Glamping & Eco Lodge',
    description: 'Glamorous Camping, Safari Tent, Geodesic Dome, dan Eco Tourism Camp di alam terbuka.',
    color: '#14b8a6',
    icon: 'Palmtree',
    sort_order: 7,
    is_active: true,
  },
  {
    id: 'jb-008',
    code: 'MICE',
    name: 'Convention & Event Hall',
    description: 'Grand Ballroom, Meeting Room Center, Wedding Venue, dan Exhibition Hall.',
    color: '#6366f1',
    icon: 'Briefcase',
    sort_order: 8,
    is_active: true,
  },
];

const ICON_OPTIONS = [
  { value: 'Building2', label: 'Hotel / Building', icon: Building2 },
  { value: 'Star', label: 'Resort / Star', icon: Star },
  { value: 'Home', label: 'Villa / Home', icon: Home },
  { value: 'Utensils', label: 'Resto / Dining', icon: Utensils },
  { value: 'Layers', label: 'Apartemen / Condotel', icon: Layers },
  { value: 'Users', label: 'Hostel / Komunitas', icon: Users },
  { value: 'Palmtree', label: 'Glamping / Eco Resort', icon: Palmtree },
  { value: 'Coffee', label: 'Cafe & Lounge', icon: Coffee },
  { value: 'BedDouble', label: 'Kamar & Akomodasi', icon: BedDouble },
  { value: 'Briefcase', label: 'MICE / Convention Hall', icon: Briefcase },
  { value: 'Sparkles', label: 'Luxury & Spa', icon: Sparkles },
  { value: 'MapPin', label: 'Destinasi / Lokasi', icon: MapPin },
];

const COLOR_PRESETS = [
  '#3b82f6', '#0ea5e9', '#06b6d4', '#14b8a6', '#10b981',
  '#22c55e', '#84cc16', '#eab308', '#f59e0b', '#f97316',
  '#ef4444', '#dc2626', '#ec4899', '#d946ef', '#a855f7',
  '#8b5cf6', '#6366f1', '#64748b', '#1e293b',
];

const getIconComponent = (iconName: string) => {
  const found = ICON_OPTIONS.find(i => i.value === iconName);
  return found ? found.icon : Building2;
};

export default function JenisBisnisPage() {
  const { canCreate, canUpdate, canDelete, canPrint } = usePerm('/settings/jenis-bisnis');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<JenisBisnis[]>([]);
  const [activeItem, setActiveItem] = useState<JenisBisnis | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [search, setSearch] = useState('');
  const [formData, setFormData] = useState<Partial<JenisBisnis>>({
    code: '', name: '', description: '', color: '#3b82f6', icon: 'Building2', sort_order: 0, is_active: true
  });

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const triggerToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await api.get('/workspace/settings/jenis-bisnis');
      if (Array.isArray(data) && data.length > 0) {
        setItems(data);
        if (!activeItem) setActiveItem(data[0]);
      } else {
        setItems(DEFAULT_JENIS_BISNIS);
        if (!activeItem) setActiveItem(DEFAULT_JENIS_BISNIS[0]);
      }
    } catch {
      setItems(DEFAULT_JENIS_BISNIS);
      if (!activeItem) setActiveItem(DEFAULT_JENIS_BISNIS[0]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    if (activeItem && !isAdding) {
      setFormData(activeItem);
    }
  }, [activeItem, isAdding]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code?.trim()) {
      triggerToast("Kode wajib diisi!", "error");
      return;
    }
    if (!formData.name?.trim()) {
      triggerToast("Nama wajib diisi!", "error");
      return;
    }
    setSaving(true);
    try {
      if (isAdding) {
        const res = await api.post('/workspace/settings/jenis-bisnis', formData);
        const newItem = res.id ? res : { ...formData, id: `jb-${Date.now()}`, created_at: new Date().toISOString() };
        setItems([...items, newItem]);
        setActiveItem(newItem);
        setIsAdding(false);
      } else if (activeItem) {
        const res = await api.put(`/workspace/settings/jenis-bisnis/${activeItem.id}`, formData);
        const updated = res.id ? res : { ...activeItem, ...formData };
        setItems(items.map(i => i.id === updated.id ? updated : i));
        setActiveItem(updated);
      }
      triggerToast("Data berhasil disimpan!", "success");
    } catch (err: any) {
      triggerToast(err.message || "Gagal menyimpan data", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeItem) return;
    try {
      await api.delete(`/workspace/settings/jenis-bisnis/${activeItem.id}`);
    } catch {}

    const remaining = items.filter(i => i.id !== activeItem.id);
    setItems(remaining);
    setActiveItem(remaining.length > 0 ? remaining[0] : null);
    triggerToast("Data berhasil dihapus", "success");
  };

  const handleToggleActive = async (item: JenisBisnis) => {
    const updated = { ...item, is_active: !item.is_active };
    try {
      await api.put(`/workspace/settings/jenis-bisnis/${item.id}`, { is_active: updated.is_active });
    } catch {}
    setItems(items.map(i => i.id === item.id ? updated : i));
    if (activeItem?.id === item.id) setActiveItem(updated);
  };

  const filtered = items.filter(i =>
    i.name.toLowerCase().includes(search.toLowerCase()) ||
    i.code.toLowerCase().includes(search.toLowerCase()) ||
    i.description?.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => a.sort_order - b.sort_order);

  const IconComp = formData.icon ? getIconComponent(formData.icon) : Building2;

  return (
    <div className="erp-page relative" style={{ flexDirection: 'row' }}>
      <LoadingOverlay loading={loading} text="Memuat data jenis bisnis..." />

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '14px 20px', borderRadius: 12,
          backgroundColor: toast.type === 'success' ? '#f0fdf4' : '#fef2f2',
          border: toast.type === 'success' ? '1px solid #bbf7d0' : '1px solid #fecaca',
          boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'
        }}>
          {toast.type === 'success' ? <CheckCircle size={18} color="#16a34a" /> : <AlertCircle size={18} color="#dc2626" />}
          <span style={{ fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>{toast.message}</span>
          <button onClick={() => setToast(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-faint)' }}><X size={14} /></button>
        </div>
      )}

      {/* ── SIDEBAR ── */}
      <div style={{ width: 320, borderRight: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Daftar Jenis Bisnis</h2>
            {canCreate && <button
              className="erp-btn erp-btn-primary"
              style={{ width: 32, padding: 0 }}
              onClick={() => {
                setIsAdding(true);
                setActiveItem(null);
                setFormData({
                  code: '', name: '', description: '',
                  color: '#3b82f6', icon: 'Building2',
                  sort_order: items.length + 1, is_active: true
                });
              }}
            >
              <Plus size={16} />
            </button>}
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 32, width: '100%' }}
              placeholder="Cari jenis bisnis hospitality..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filtered.map(item => {
            const ItemIcon = getIconComponent(item.icon);
            return (
              <div
                key={item.id}
                onClick={() => { setActiveItem(item); setIsAdding(false); }}
                style={{
                  padding: '10px 16px',
                  borderBottom: '1px solid var(--border)',
                  cursor: 'pointer',
                  background: activeItem?.id === item.id ? 'var(--brand-light)' : 'transparent',
                  borderLeft: activeItem?.id === item.id ? '3px solid var(--brand)' : '3px solid transparent',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  opacity: item.is_active ? 1 : 0.5,
                }}
              >
                <div style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: `${item.color}15`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <ItemIcon size={16} color={item.color} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontWeight: 600, fontSize: 13,
                    color: activeItem?.id === item.id ? 'var(--brand)' : 'var(--text-main)',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                  }}>
                    {item.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', fontFamily: 'monospace' }}>
                    {item.code}
                  </div>
                </div>
                <div
                  onClick={(e) => { e.stopPropagation(); handleToggleActive(item); }}
                  style={{
                    width: 10, height: 10, borderRadius: '50%',
                    background: item.is_active ? '#22c55e' : '#d1d5db',
                    flexShrink: 0, cursor: 'pointer',
                    border: `2px solid ${item.is_active ? '#bbf7d0' : '#e5e7eb'}`,
                  }}
                  title={item.is_active ? 'Aktif' : 'Nonaktif'}
                />
              </div>
            );
          })}
          {filtered.length === 0 && !loading && (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-faint)' }}>
              <Briefcase size={48} style={{ opacity: 0.1, marginBottom: 12, margin: '0 auto' }} />
              <p style={{ fontSize: 13 }}>Tidak ada data ditemukan</p>
            </div>
          )}
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="erp-scroll" style={{ background: 'var(--bg)', padding: '24px' }}>
        {(activeItem || isAdding) ? (
          <div style={{ maxWidth: 800, margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{isAdding ? 'Tambah Jenis Bisnis Hospitality' : activeItem?.name}</h1>
                <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: '4px 0 0' }}>
                  {isAdding ? 'Masukkan klasifikasi jenis bisnis hospitality baru' : `KODE: ${activeItem?.code}`}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                {canDelete && !isAdding && (
                  <button className="erp-btn erp-btn-danger" onClick={handleDelete}>
                    <Trash2 size={14} /> Hapus
                  </button>
                )}
                <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                  {saving ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />}
                  Simpan
                </button>
              </div>
            </div>

            <div className="erp-card">
              <div className="erp-card-header">
                <span className="erp-card-label"><Briefcase size={14} /> Informasi Jenis Bisnis Hospitality</span>
              </div>
              <div style={{ padding: 20 }}>
                {/* Preview */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 16,
                  marginBottom: 24, padding: '16px 20px',
                  background: `${formData.color || '#3b82f6'}08`,
                  borderRadius: 12, border: `1px solid ${formData.color || '#3b82f6'}20`,
                }}>
                  <div style={{
                    width: 56, height: 56, borderRadius: 14,
                    background: `${formData.color || '#3b82f6'}15`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: `2px solid ${formData.color || '#3b82f6'}30`,
                  }}>
                    <IconComp size={28} color={formData.color || '#3b82f6'} />
                  </div>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: formData.color || '#3b82f6' }}>
                      {formData.name || 'Nama Jenis'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>
                      Kode: <code style={{ background: 'var(--surface-hover)', padding: '2px 6px', borderRadius: 4, fontFamily: 'monospace', fontSize: 11 }}>{formData.code || 'XXXX'}</code>
                      {' '}&middot;{' '}
                      Urutan: {formData.sort_order || 0}
                      {' '}&middot;{' '}
                      Status: {formData.is_active ? '✅ Aktif' : '⬜ Nonaktif'}
                    </div>
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Kode <span style={{ color: 'var(--danger)' }}>*</span></label>
                    <input
                      className="erp-input"
                      value={formData.code || ''}
                      onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      placeholder="Contoh: HOTEL, RESORT, VILLA, RESTO"
                      maxLength={20}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nama <span style={{ color: 'var(--danger)' }}>*</span></label>
                    <input
                      className="erp-input"
                      value={formData.name || ''}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Contoh: Hotel, Resort & Spa, Villa & Residence"
                    />
                  </div>
                </div>

                <div className="erp-field" style={{ marginTop: 16 }}>
                  <label className="erp-label">Deskripsi</label>
                  <textarea
                    className="erp-input"
                    style={{ height: 'auto', paddingTop: 8 }}
                    rows={3}
                    value={formData.description || ''}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Deskripsi singkat jenis bisnis ini..."
                  />
                </div>

                <div className="erp-form-row" style={{ marginTop: 16 }}>
                  <div className="erp-field">
                    <label className="erp-label">Urutan Tampil</label>
                    <input
                      className="erp-input"
                      type="number"
                      min={0}
                      value={formData.sort_order ?? 0}
                      onChange={e => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="erp-field" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'flex-end' }}>
                    <input
                      type="checkbox"
                      id="is_active"
                      checked={formData.is_active ?? true}
                      onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                    />
                    <label htmlFor="is_active" className="erp-label" style={{ marginBottom: 0 }}>Status Aktif</label>
                  </div>
                </div>

                {/* Color Picker */}
                <div className="erp-field" style={{ marginTop: 16 }}>
                  <label className="erp-label">Warna</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {COLOR_PRESETS.map(c => (
                        <div
                          key={c}
                          onClick={() => setFormData({ ...formData, color: c })}
                          style={{
                            width: 28, height: 28, borderRadius: 8,
                            background: c, cursor: 'pointer',
                            border: formData.color === c ? `3px solid ${c}` : '2px solid transparent',
                            outline: formData.color === c ? `2px solid white` : 'none',
                            outlineOffset: -1,
                            boxShadow: formData.color === c ? `0 0 0 2px ${c}` : 'none',
                            transition: 'all 0.15s',
                          }}
                        />
                      ))}
                    </div>
                    <input
                      type="color"
                      value={formData.color || '#3b82f6'}
                      onChange={e => setFormData({ ...formData, color: e.target.value })}
                      style={{ width: 34, height: 34, padding: 0, border: '1px solid var(--border)', borderRadius: 6, cursor: 'pointer' }}
                    />
                  </div>
                </div>

                {/* Icon Picker */}
                <div className="erp-field" style={{ marginTop: 16 }}>
                  <label className="erp-label">Ikon</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {ICON_OPTIONS.map(opt => {
                      const Ic = opt.icon;
                      const isSelected = formData.icon === opt.value;
                      return (
                        <div
                          key={opt.value}
                          onClick={() => setFormData({ ...formData, icon: opt.value })}
                          style={{
                            width: 44, height: 44, borderRadius: 10,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', transition: 'all 0.15s',
                            background: isSelected ? `${formData.color || '#3b82f6'}15` : '#f8fafc',
                            border: isSelected ? `2px solid ${formData.color || '#3b82f6'}` : '2px solid var(--border)',
                            color: isSelected ? (formData.color || '#3b82f6') : 'var(--text-faint)',
                          }}
                          title={opt.label}
                        >
                          <Ic size={20} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Usage Info */}
            {!isAdding && activeItem && (
              <div className="erp-card" style={{ marginTop: 20 }}>
                <div className="erp-card-header">
                  <span className="erp-card-label"><Layers size={14} /> Penggunaan di Sistem</span>
                </div>
                <div style={{ padding: 20 }}>
                  <div style={{
                    display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16,
                  }}>
                    <div style={{ padding: '14px 18px', background: 'var(--bg)', borderRadius: 10, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)' }}>--</div>
                      <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 4 }}>Cabang Terdaftar</div>
                    </div>
                    <div style={{ padding: '14px 18px', background: 'var(--bg)', borderRadius: 10, border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 22, fontWeight: 800, color: activeItem.is_active ? '#22c55e' : '#ef4444' }}>
                        {activeItem.is_active ? 'Aktif' : 'Nonaktif'}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 4 }}>Status</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="erp-empty" style={{ height: '100%' }}>
            <Briefcase size={64} style={{ opacity: 0.05, marginBottom: 12 }} />
            <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-sub)' }}>Pilih Jenis Bisnis</span>
            <p style={{ margin: 0, fontSize: 13 }}>Gunakan navigasi di sebelah kiri untuk memilih atau menambah jenis bisnis.</p>
          </div>
        )}
      </div>
    </div>
  );
}
