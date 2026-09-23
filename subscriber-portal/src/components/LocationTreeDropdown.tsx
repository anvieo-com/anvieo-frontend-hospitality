'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { ChevronDown, ChevronRight, Search, X, MapPin, Building2, Layers, Loader2 } from 'lucide-react';
import { 
  BranchLike, 
  resolveWilayah, 
  resolveCabang, 
  JENIS_COLORS, 
  getHospitalityIcon,
  STANDARD_PROVINCES 
} from '@/lib/branchHierarchy';

// Re-export for backwards compatibility
export { resolveWilayah, resolveCabang, STANDARD_PROVINCES };
export type { BranchLike };

export type BranchNode = BranchLike;

interface LocationTreeDropdownProps {
  branches: BranchLike[];
  value?: string;
  onChange: (branchId: string | null, branch: BranchLike | null) => void;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  dropUp?: boolean;
  compact?: boolean;
  style?: React.CSSProperties;
}

interface CabangNode {
  key: string;
  name: string;
  branches: BranchLike[];
}

interface WilayahNode {
  key: string;
  name: string;
  cabang: Record<string, CabangNode>;
  totalBranches: number;
}

interface JenisNode {
  name: string;
  color: string;
  wilayah: Record<string, WilayahNode>;
  totalBranches: number;
}

export default function LocationTreeDropdown({
  branches,
  value,
  onChange,
  placeholder = 'Pilih Lokasi...',
  disabled = false,
  loading = false,
  dropUp = false,
  compact = false,
  style,
}: LocationTreeDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredBranches = useMemo(() => {
    if (!search) return branches;
    const q = search.toLowerCase();
    return branches.filter(b =>
      (b.name && b.name.toLowerCase().includes(q)) ||
      (b.code && b.code.toLowerCase().includes(q)) ||
      (b.jenis_bisnis && b.jenis_bisnis.toLowerCase().includes(q)) ||
      (b.address && b.address.toLowerCase().includes(q)) ||
      (b.province_name && b.province_name.toLowerCase().includes(q))
    );
  }, [branches, search]);

  const treeData = useMemo(() => {
    const jenisMap: Record<string, JenisNode> = {};

    for (const b of filteredBranches) {
      const rawJenis = (b.jenis_bisnis || 'Hotel & Resort').trim();
      const jenisColor = JENIS_COLORS[rawJenis]?.color || '#3b82f6';

      if (!jenisMap[rawJenis]) {
        jenisMap[rawJenis] = { name: rawJenis, color: jenisColor, wilayah: {}, totalBranches: 0 };
      }
      const wil = resolveWilayah(b);
      if (!jenisMap[rawJenis].wilayah[wil.key]) {
        jenisMap[rawJenis].wilayah[wil.key] = { key: wil.key, name: wil.name, cabang: {}, totalBranches: 0 };
      }
      const cab = resolveCabang(b);
      if (!jenisMap[rawJenis].wilayah[wil.key].cabang[cab.key]) {
        jenisMap[rawJenis].wilayah[wil.key].cabang[cab.key] = { key: cab.key, name: cab.name, branches: [] };
      }
      jenisMap[rawJenis].wilayah[wil.key].cabang[cab.key].branches.push(b);
      jenisMap[rawJenis].wilayah[wil.key].totalBranches++;
      jenisMap[rawJenis].totalBranches++;
    }

    return Object.values(jenisMap).sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredBranches]);

  // Auto-expand on search or open
  useEffect(() => {
    if (!search && !isOpen) return;
    const newExpanded: Record<string, boolean> = {};
    for (const jb of treeData) {
      newExpanded[`jenis_${jb.name}`] = true;
      for (const [wKey, wNode] of Object.entries(jb.wilayah)) {
        newExpanded[`wil_${jb.name}_${wKey}`] = true;
        for (const cKey of Object.keys(wNode.cabang)) {
          newExpanded[`cab_${jb.name}_${wKey}_${cKey}`] = true;
        }
      }
    }
    setExpanded(prev => ({ ...prev, ...newExpanded }));
  }, [search, isOpen, treeData]);

  const selectedBranch = useMemo(() => branches.find(b => b.id === value) || null, [branches, value]);

  const toggleExpand = (key: string) => setExpanded(prev => ({ ...prev, [key]: !prev[key] }));

  // Build hierarchy breadcrumb: Jenis Bisnis -> Wilayah -> Cabang -> Bisnis
  const getBreadcrumb = useCallback((target: BranchLike): string[] => {
    const parts: string[] = [];
    if (target.jenis_bisnis) parts.push(target.jenis_bisnis);
    const wil = resolveWilayah(target);
    parts.push(wil.name);
    const cab = resolveCabang(target);
    parts.push(cab.name);
    parts.push(target.name);
    return parts;
  }, []);

  const handleSelect = (b: BranchLike) => {
    onChange(b.id, b);
    setIsOpen(false);
    setSearch('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null, null);
  };

  return (
    <div ref={containerRef} style={{ position: 'relative', ...style }}>
      {/* Trigger */}
      <div
        onClick={() => !disabled && !loading && setIsOpen(!isOpen)}
        style={{
          display: 'flex', alignItems: 'center', gap: compact ? 6 : 8,
          padding: compact ? '2px 8px' : '7px 10px',
          borderRadius: compact ? 6 : 8,
          minHeight: compact ? 26 : 36,
          cursor: disabled || loading ? 'not-allowed' : 'pointer',
          transition: 'border-color 0.15s',
          border: `1px solid ${isOpen ? 'var(--brand)' : 'var(--border)'}`,
          background: disabled ? 'var(--surface-hover)' : 'var(--surface)',
          boxShadow: isOpen ? '0 0 0 2px var(--brand-light)' : 'none',
        }}
      >
        {/* Loader or Icon */}
        {loading ? (
          <Loader2 size={compact ? 12 : 14} color="var(--text-faint)" className="erp-spin" style={{ flexShrink: 0 }} />
        ) : selectedBranch ? (
          getHospitalityIcon(selectedBranch.hospitality_type, selectedBranch.jenis_bisnis, compact ? 12 : 14)
        ) : (
          <Building2 size={compact ? 12 : 14} color="var(--text-faint)" style={{ flexShrink: 0 }} />
        )}

        {/* Value display */}
        <div style={{ flex: 1, overflow: 'hidden' }}>
          {loading ? (
            <span style={{ fontSize: compact ? 11 : 12, color: 'var(--text-faint)' }}>Memuat lokasi...</span>
          ) : selectedBranch ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, overflow: 'hidden' }}>
              {getBreadcrumb(selectedBranch).map((part, i, arr) => (
                <React.Fragment key={i}>
                  <span style={{
                    fontSize: compact ? 11 : 12,
                    fontWeight: i === arr.length - 1 ? 700 : 500,
                    color: i === arr.length - 1 ? 'var(--text-main)' : 'var(--text-sub)',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>{part}</span>
                  {i < arr.length - 1 && (
                    <ChevronRight size={compact ? 8 : 10} color="var(--text-faint)" style={{ flexShrink: 0 }} />
                  )}
                </React.Fragment>
              ))}
              {selectedBranch.code && (
                <span style={{
                  fontSize: compact ? 8.5 : 9, color: 'var(--text-faint)', fontFamily: 'monospace',
                  background: 'var(--surface-hover)', padding: compact ? '0px 4px' : '1px 5px', borderRadius: 4,
                  border: '1px solid var(--border)', flexShrink: 0, marginLeft: 2,
                }}>{selectedBranch.code}</span>
              )}
            </div>
          ) : (
            <span style={{ fontSize: compact ? 11 : 12, color: 'var(--text-faint)' }}>{placeholder}</span>
          )}
        </div>

        {/* Clear + Chevron */}
        {selectedBranch && !disabled && !loading && (
          <X size={compact ? 12 : 14} color="var(--text-faint)" style={{ cursor: 'pointer', flexShrink: 0 }} onClick={handleClear} />
        )}
        <ChevronDown size={compact ? 12 : 14} color="var(--text-faint)" style={{ flexShrink: 0, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
      </div>

      {/* Dropdown */}
      {isOpen && !loading && (
        <div style={{
          position: 'absolute',
          ...(dropUp ? {
            bottom: '100%',
            marginBottom: 6,
            boxShadow: '0 -10px 25px -5px rgba(0,0,0,0.18), 0 -4px 10px rgba(0,0,0,0.1)',
          } : {
            top: '100%',
            marginTop: 4,
            boxShadow: 'var(--shadow-md)',
          }),
          left: 0, right: 0,
          zIndex: 99999, maxHeight: 420,
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
          borderRadius: 10,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
        }}>
          {/* Search */}
          <div style={{ padding: '10px 10px 8px', borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, borderRadius: 6, padding: '5px 8px', border: '1px solid var(--border)', background: 'var(--surface-hover)' }}>
              <Search size={12} color="var(--text-faint)" />
              <input
                type="text" placeholder="Cari lokasi, wilayah, cabang..." value={search}
                onChange={e => setSearch(e.target.value)} autoFocus
                style={{ flex: 1, border: 'none', outline: 'none', fontSize: 12, background: 'transparent', color: 'var(--text-main)' }}
              />
              {search && <X size={10} color="var(--text-faint)" style={{ cursor: 'pointer' }} onClick={() => setSearch('')} />}
            </div>
          </div>

          {/* Tree */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {treeData.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)', fontSize: 12 }}>
                {search ? 'Tidak ada lokasi ditemukan' : 'Tidak ada data lokasi'}
              </div>
            ) : treeData.map(jbNode => {
              const jenisKey = `jenis_${jbNode.name}`;
              const isJenisExpanded = expanded[jenisKey] ?? true;
              const jbColor = jbNode.color || 'var(--brand)';
              const JbIcon = getHospitalityIcon(undefined, jbNode.name, 13);

              return (
                <div key={jbNode.name}>
                  {/* Tingkat 1: Jenis Bisnis */}
                  <div onClick={() => toggleExpand(jenisKey)} style={{
                    padding: '7px 12px', borderBottom: '1px solid var(--border)', cursor: 'pointer',
                    background: JENIS_COLORS[jbNode.name]?.bg || `${jbColor}12`, display: 'flex', alignItems: 'center', gap: 6,
                  }}>
                    <span style={{ width: 16, height: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)', flexShrink: 0 }}>
                      {isJenisExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </span>
                    <span style={{ color: jbColor, display: 'inline-flex', alignItems: 'center' }}>
                      {JbIcon}
                    </span>
                    <span style={{ fontWeight: 800, fontSize: 12, color: jbColor, flex: 1 }}>{jbNode.name}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', background: 'var(--surface)', padding: '1px 6px', borderRadius: 4, border: '1px solid var(--border)', fontWeight: 600 }}>
                      {jbNode.totalBranches} unit
                    </span>
                  </div>

                  {isJenisExpanded && (
                    <>
                      {/* Tingkat 2: Wilayah */}
                      {Object.values(jbNode.wilayah).map((wNode) => {
                        const wilKey = `wil_${jbNode.name}_${wNode.key}`;
                        const isWilExpanded = expanded[wilKey] ?? true;

                        return (
                          <div key={wilKey}>
                            <div 
                              onClick={() => toggleExpand(wilKey)} 
                              style={{
                                padding: '6px 12px 6px 22px', borderBottom: '1px solid var(--border)', cursor: 'pointer',
                                background: 'var(--surface-hover)',
                                display: 'flex', alignItems: 'center', gap: 6,
                              }}
                            >
                              <span style={{ width: 14, height: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)', flexShrink: 0 }}>
                                {isWilExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                              </span>
                              <MapPin size={12} color="var(--brand)" style={{ flexShrink: 0 }} />
                              <span style={{ fontWeight: 700, fontSize: 11.5, color: 'var(--text-main)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {wNode.name}
                              </span>
                              <span style={{ fontSize: 9.5, color: 'var(--text-faint)', background: 'var(--surface)', padding: '1px 5px', borderRadius: 4, border: '1px solid var(--border)' }}>
                                {wNode.totalBranches}
                              </span>
                            </div>

                            {/* Tingkat 3: Cabang */}
                            {isWilExpanded && Object.values(wNode.cabang).map(cNode => {
                              const cabKey = `cab_${jbNode.name}_${wNode.key}_${cNode.key}`;
                              const isCabExpanded = expanded[cabKey] ?? true;

                              return (
                                <div key={cabKey}>
                                  <div
                                    onClick={() => toggleExpand(cabKey)}
                                    style={{
                                      padding: '5px 12px 5px 34px', borderBottom: '1px solid var(--border)', cursor: 'pointer',
                                      background: 'var(--surface)',
                                      display: 'flex', alignItems: 'center', gap: 6,
                                    }}
                                  >
                                    <span style={{ width: 12, height: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)', flexShrink: 0 }}>
                                      {isCabExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                                    </span>
                                    <Building2 size={11} style={{ color: '#0ea5e9', flexShrink: 0 }} />
                                    <span style={{ fontWeight: 600, fontSize: 11, color: 'var(--text-main)', flex: 1 }}>{cNode.name}</span>
                                    <span style={{ fontSize: 9, color: 'var(--text-faint)', background: 'var(--surface-hover)', padding: '1px 4px', borderRadius: 3, border: '1px solid var(--border)' }}>
                                      {cNode.branches.length}
                                    </span>
                                  </div>

                                  {/* Tingkat 4: Bisnis / Unit Properti */}
                                  {isCabExpanded && cNode.branches.map(b => {
                                    const isSelected = value === b.id;
                                    const BranchIcon = getHospitalityIcon(b.hospitality_type, b.jenis_bisnis, 12);

                                    return (
                                      <div 
                                        key={b.id} 
                                        onClick={() => handleSelect(b)} 
                                        style={{
                                          padding: '6px 12px 6px 48px', borderBottom: '1px solid var(--border)', cursor: 'pointer',
                                          background: isSelected ? 'var(--brand-light)' : 'transparent',
                                          borderLeft: isSelected ? '3px solid var(--brand)' : '3px solid transparent',
                                          display: 'flex', alignItems: 'flex-start', gap: 6,
                                        }}
                                      >
                                        <span style={{ marginTop: 2, flexShrink: 0, color: isSelected ? 'var(--brand)' : 'var(--text-sub)' }}>
                                          {BranchIcon}
                                        </span>
                                        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                                          <span style={{ fontWeight: 600, fontSize: 11, color: isSelected ? 'var(--brand)' : 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.3 }}>
                                            {b.name}
                                          </span>
                                          {b.code && (
                                            <span style={{ fontSize: 9, color: 'var(--text-faint)', fontFamily: 'monospace', opacity: 0.8, marginTop: 1, lineHeight: 1 }}>
                                              {b.code}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div style={{ padding: '6px 10px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>{filteredBranches.length} lokasi</span>
          </div>
        </div>
      )}
    </div>
  );
}
