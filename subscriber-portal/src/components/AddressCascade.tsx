'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { api } from '@/lib/api';
import { ChevronDown } from 'lucide-react';

interface GeoItem {
  id: string;
  code: string;
  name: string;
}

interface AddressCascadeProps {
  provinsi: string;
  kabKota: string;
  kecamatan: string;
  desa?: string;
  onProvinsiChange: (code: string, name: string) => void;
  onKabKotaChange: (code: string, name: string) => void;
  onKecamatanChange: (code: string, name: string) => void;
  onDesaChange?: (code: string, name: string) => void;
  showDesa?: boolean;
  compact?: boolean;
  splitKecamatan?: boolean;
}

const inpStyle: React.CSSProperties = {
  padding: '7px 10px',
  border: '1px solid #e2e8f0',
  borderRadius: 6,
  fontSize: 13,
  background: 'white',
  color: '#1e293b',
  outline: 'none',
  width: '100%',
  fontFamily: 'inherit',
  transition: 'border-color 0.2s',
};

const labelStyle: React.CSSProperties = {
  fontSize: 10,
  fontWeight: 700,
  color: '#64748b',
  textTransform: 'uppercase',
  letterSpacing: 0.04,
};

export function SearchDropdown({ value, options, onChange, placeholder, disabled, loading }: {
  value: string; options: GeoItem[]; onChange: (code: string, name: string) => void;
  placeholder: string; disabled?: boolean; loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const selected = options.find(o => o.code === value);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;
      setOpen(false);
      setSearch('');
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleOpen = () => {
    if (disabled) return;
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    }
    setOpen(!open);
  };

  const filtered = options.filter(o => o.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div ref={triggerRef} style={{ position: 'relative' }}>
      <div onClick={handleOpen} style={{
        ...inpStyle, cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        userSelect: 'none', opacity: disabled ? 0.5 : 1
      }}>
        <span style={{ color: selected ? '#1e293b' : '#94a3b8', fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {loading ? 'Memuat...' : selected ? selected.name : placeholder}
        </span>
        <ChevronDown size={14} color="#94a3b8" style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
      </div>
      {open && !disabled && createPortal(
        <div ref={dropdownRef} style={{ position: 'fixed', top: pos.top, left: pos.left, width: pos.width, zIndex: 99999, background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', overflow: 'hidden' }}>
          <div style={{ padding: '8px 10px', borderBottom: '1px solid #f1f5f9' }}>
            <input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari..." style={{ width: '100%', border: '1px solid #e2e8f0', borderRadius: 6, padding: '5px 8px', fontSize: 12, outline: 'none' }} />
          </div>
          <div style={{ maxHeight: 250, overflowY: 'auto' }}>
            {filtered.length === 0 && <div style={{ padding: '10px 12px', fontSize: 12, color: '#94a3b8', textAlign: 'center' }}>{loading ? 'Memuat...' : 'Tidak ada data'}</div>}
            {filtered.map(o => (
              <div key={o.code} onClick={() => { onChange(o.code, o.name); setOpen(false); setSearch(''); }}
                style={{ padding: '7px 12px', fontSize: 12, cursor: 'pointer', background: o.code === value ? '#eff6ff' : 'transparent', color: o.code === value ? '#2563eb' : '#1e293b', fontWeight: o.code === value ? 700 : 400 }}
                onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                onMouseLeave={e => (e.currentTarget.style.background = o.code === value ? '#eff6ff' : 'transparent')}>
                {o.name}
              </div>
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default function AddressCascade({
  provinsi, kabKota, kecamatan, desa,
  onProvinsiChange, onKabKotaChange, onKecamatanChange, onDesaChange,
  showDesa = false, compact = false, splitKecamatan = false
}: AddressCascadeProps) {
  const [provList, setProvList] = useState<GeoItem[]>([]);
  const [kabList, setKabList] = useState<GeoItem[]>([]);
  const [kecList, setKecList] = useState<GeoItem[]>([]);
  const [desaList, setDesaList] = useState<GeoItem[]>([]);
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  // Load provinces on mount
  useEffect(() => {
    const load = async () => {
      setLoading(prev => ({ ...prev, provinsi: true }));
      try {
        const res = await api.get('/hrm/geo/provinsi');
        setProvList((res || []).map((r: any) => ({ id: r.code, code: r.code, name: r.name })));
      } catch (e) {
        console.error('Failed to load provinsi:', e);
      } finally {
        setLoading(prev => ({ ...prev, provinsi: false }));
      }
    };
    load();
  }, []);

  // Load kabupaten whenever provinsi changes
  useEffect(() => {
    if (!provinsi) {
      setKabList([]);
      return;
    }
    const load = async () => {
      setLoading(prev => ({ ...prev, kabupaten: true }));
      try {
        const res = await api.get(`/hrm/geo/kabupaten-kota?province_code=${provinsi}`);
        setKabList((res || []).map((r: any) => ({ id: r.code, code: r.code, name: r.name })));
      } catch (e) {
        console.error('Failed to load kabupaten:', e);
      } finally {
        setLoading(prev => ({ ...prev, kabupaten: false }));
      }
    };
    load();
  }, [provinsi]);

  // Load kecamatan whenever kabKota changes
  useEffect(() => {
    if (!kabKota) {
      setKecList([]);
      return;
    }
    const load = async () => {
      setLoading(prev => ({ ...prev, kecamatan: true }));
      try {
        const res = await api.get(`/hrm/geo/kecamatan?kab_kota_code=${kabKota}`);
        setKecList((res || []).map((r: any) => ({ id: r.code, code: r.code, name: r.name })));
      } catch (e) {
        console.error('Failed to load kecamatan:', e);
      } finally {
        setLoading(prev => ({ ...prev, kecamatan: false }));
      }
    };
    load();
  }, [kabKota]);

  // Load desa whenever kecamatan changes
  useEffect(() => {
    if (!kecamatan || !showDesa) {
      setDesaList([]);
      return;
    }
    const load = async () => {
      setLoading(prev => ({ ...prev, desa: true }));
      try {
        const res = await api.get(`/hrm/geo/desa?kec_code=${kecamatan}`);
        setDesaList((res || []).map((r: any) => ({ id: r.code, code: r.code, name: r.name })));
      } catch (e) {
        console.error('Failed to load desa:', e);
      } finally {
        setLoading(prev => ({ ...prev, desa: false }));
      }
    };
    load();
  }, [kecamatan, showDesa]);

  const gridCols = showDesa ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)';

  if (splitKecamatan) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={labelStyle}>Provinsi</label>
            <SearchDropdown value={provinsi} options={provList} loading={loading.provinsi}
              placeholder="Pilih Provinsi..."
              onChange={(code, name) => {
                onProvinsiChange(code, name);
                onKabKotaChange('', '');
                onKecamatanChange('', '');
                if (onDesaChange) onDesaChange('', '');
              }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={labelStyle}>Kab / Kota</label>
            <SearchDropdown value={kabKota} options={kabList} loading={loading.kabupaten}
              placeholder="Pilih Kab/Kota..." disabled={!provinsi}
              onChange={(code, name) => {
                onKabKotaChange(code, name);
                onKecamatanChange('', '');
                if (onDesaChange) onDesaChange('', '');
              }} />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={labelStyle}>Kecamatan</label>
          <SearchDropdown value={kecamatan} options={kecList} loading={loading.kecamatan}
            placeholder="Pilih Kecamatan..." disabled={!kabKota}
            onChange={(code, name) => {
              onKecamatanChange(code, name);
              if (onDesaChange) onDesaChange('', '');
            }} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: compact ? gridCols : 'repeat(3, 1fr)', gap: 12 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <label style={labelStyle}>Provinsi</label>
        <SearchDropdown value={provinsi} options={provList} loading={loading.provinsi}
          placeholder="Pilih Provinsi..."
          onChange={(code, name) => {
            onProvinsiChange(code, name);
            onKabKotaChange('', '');
            onKecamatanChange('', '');
            if (onDesaChange) onDesaChange('', '');
          }} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <label style={labelStyle}>Kab / Kota</label>
        <SearchDropdown value={kabKota} options={kabList} loading={loading.kabupaten}
          placeholder="Pilih Kab/Kota..." disabled={!provinsi}
          onChange={(code, name) => {
            onKabKotaChange(code, name);
            onKecamatanChange('', '');
            if (onDesaChange) onDesaChange('', '');
          }} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <label style={labelStyle}>Kecamatan</label>
        <SearchDropdown value={kecamatan} options={kecList} loading={loading.kecamatan}
          placeholder="Pilih Kecamatan..." disabled={!kabKota}
          onChange={(code, name) => {
            onKecamatanChange(code, name);
            if (onDesaChange) onDesaChange('', '');
          }} />
      </div>

      {showDesa && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={labelStyle}>Desa / Kelurahan</label>
          <SearchDropdown value={desa || ''} options={desaList} loading={loading.desa}
            placeholder="Pilih Desa..." disabled={!kecamatan}
            onChange={(code, name) => { if (onDesaChange) onDesaChange(code, name); }} />
        </div>
      )}
    </div>
  );
}
