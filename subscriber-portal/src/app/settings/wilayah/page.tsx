'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus, Save, Trash2, Loader2, Search,
  CheckCircle, AlertCircle, Map as MapIcon, ChevronRight, ChevronDown,
  Home, Building2, MapPin, Info, Layers, X,
  Table2, TreePine, Globe, ArrowUpDown, ArrowUp, ArrowDown
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import LoadingOverlay from "@/components/LoadingOverlay";
import { usePerm } from '@/components/PermissionGate';

interface GeoItem {
  code: string;
  name: string;
  province_code?: string;
  kab_kota_code?: string;
  kec_code?: string;
  kode_pos?: string;
}

type Level = 'provinsi' | 'kabupaten' | 'kecamatan' | 'desa';

interface WilayahSummary {
  id_prov: string;
  nama: string;
  kab: number;
  kota: number;
  kec: number;
  kel: number;
  desa: number;
  luas: number;
  penduduk: number;
  pulau: number;
}

export default function WilayahHierarkiPage() {
  const { canCreate, canUpdate, canDelete, canPrint } = usePerm('/settings/wilayah');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'summary' | 'hierarchy'>('summary');

  // Summary
  const [summaryData, setSummaryData] = useState<WilayahSummary[]>([]);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [sortCol, setSortCol] = useState<keyof WilayahSummary>('id_prov');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Hierarchy
  const [provinces, setProvinces] = useState<GeoItem[]>([]);
  const [kabKotas, setKabKotas] = useState<Record<string, GeoItem[]>>({});
  const [kecamatans, setKecamatans] = useState<Record<string, GeoItem[]>>({});
  const [desas, setDesas] = useState<Record<string, GeoItem[]>>({});
  const [activeItem, setActiveItem] = useState<GeoItem | null>(null);
  const [activeLevel, setActiveLevel] = useState<Level>('provinsi');
  const [activeParent, setActiveParent] = useState<GeoItem | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [search, setSearch] = useState('');
  const [searchResultCodes, setSearchResultCodes] = useState<{
    provinsi: GeoItem[]; kabupaten: GeoItem[]; kecamatan: GeoItem[]; desa: GeoItem[];
  } | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loadingNodes, setLoadingNodes] = useState<Record<string, boolean>>({});
  const [formData, setFormData] = useState<Partial<GeoItem>>({ code: '', name: '', kode_pos: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const getEndpoint = (lvl: Level) => {
    switch (lvl) {
      case 'provinsi': return '/hrm/geo/provinsi';
      case 'kabupaten': return '/hrm/geo/kabupaten-kota';
      case 'kecamatan': return '/hrm/geo/kecamatan';
      case 'desa': return '/hrm/geo/desa';
    }
  };

  const getLevelLabel = (lvl: Level) => {
    switch (lvl) {
      case 'provinsi': return 'Provinsi';
      case 'kabupaten': return 'Kabupaten/Kota';
      case 'kecamatan': return 'Kecamatan';
      case 'desa': return 'Desa/Kelurahan';
    }
  };

  const getParentKey = (lvl: Level) => {
    switch (lvl) {
      case 'kabupaten': return 'province_code';
      case 'kecamatan': return 'kab_kota_code';
      case 'desa': return 'kec_code';
      default: return '';
    }
  };

  const fmt = (n: number) => n.toLocaleString('id-ID');
  const fmtArea = (n: number) => n.toLocaleString('id-ID', { minimumFractionDigits: 3, maximumFractionDigits: 3 });

  // ── SUMMARY ──
  const fetchSummary = async () => {
    setSummaryLoading(true);
    try {
      const data = await api.get('/hrm/geo/summary');
      setSummaryData(data);
    } catch (err: any) {
      triggerToast(err.message || "Gagal mengambil data ringkasan", "error");
    } finally {
      setSummaryLoading(false);
    }
  };

  const sortedSummary = useMemo(() => {
    const data = [...summaryData];
    data.sort((a, b) => {
      const va = a[sortCol]; const vb = b[sortCol];
      if (typeof va === 'string' && typeof vb === 'string') return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      return sortDir === 'asc' ? (va as number) - (vb as number) : (vb as number) - (va as number);
    });
    return data;
  }, [summaryData, sortCol, sortDir]);

  const totals = useMemo(() => {
    return summaryData.reduce((acc, r) => ({
      kab: acc.kab + r.kab, kota: acc.kota + r.kota, kec: acc.kec + r.kec,
      kel: acc.kel + r.kel, desa: acc.desa + r.desa, luas: acc.luas + r.luas,
      penduduk: acc.penduduk + r.penduduk, pulau: acc.pulau + r.pulau,
    }), { kab: 0, kota: 0, kec: 0, kel: 0, desa: 0, luas: 0, penduduk: 0, pulau: 0 });
  }, [summaryData]);

  const handleSort = (col: keyof WilayahSummary) => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(col); setSortDir('asc'); }
  };

  // ── HIERARCHY ──
  const fetchProvinces = async () => {
    try {
      const data = await api.get('/hrm/geo/provinsi');
      setProvinces(data);
      if (data.length > 0 && !activeItem && activeTab === 'hierarchy') {
        setActiveItem(data[0]);
        setActiveLevel('provinsi');
      }
    } catch (err: any) {
      triggerToast(err.message || "Gagal mengambil data provinsi", "error");
    }
  };

  const fetchChildren = async (lvl: Level, parentCode: string) => {
    if (loadingNodes[parentCode]) return;
    setLoadingNodes(prev => ({ ...prev, [parentCode]: true }));
    try {
      const key = getParentKey(lvl);
      const data = await api.get(`${getEndpoint(lvl)}?${key}=${parentCode}`);
      if (lvl === 'kabupaten') setKabKotas(prev => ({ ...prev, [parentCode]: data }));
      else if (lvl === 'kecamatan') setKecamatans(prev => ({ ...prev, [parentCode]: data }));
      else if (lvl === 'desa') setDesas(prev => ({ ...prev, [parentCode]: data }));
      return data;
    } catch (err: any) {
      triggerToast(`Gagal mengambil data ${getLevelLabel(lvl)}`, "error");
    } finally {
      setLoadingNodes(prev => ({ ...prev, [parentCode]: false }));
    }
  };

  const toggleExpand = async (item: GeoItem, currentLvl: Level) => {
    const code = item.code;
    const isExpanded = !!expanded[code];
    if (!isExpanded) {
      const nextLvl: Record<Level, Level | null> = { 'provinsi': 'kabupaten', 'kabupaten': 'kecamatan', 'kecamatan': 'desa', 'desa': null };
      const targetLvl = nextLvl[currentLvl];
      if (targetLvl) {
        const alreadyLoaded = (targetLvl === 'kabupaten' && kabKotas[code]) || (targetLvl === 'kecamatan' && kecamatans[code]) || (targetLvl === 'desa' && desas[code]);
        if (!alreadyLoaded) await fetchChildren(targetLvl, code);
      }
    }
    setExpanded(prev => ({ ...prev, [code]: !isExpanded }));
  };

  const handleSelectItem = (item: GeoItem, lvl: Level, parent: GeoItem | null) => {
    setActiveItem(item); setActiveLevel(lvl); setActiveParent(parent); setIsAdding(false);
  };

  const handleAddAtLevel = (e: React.MouseEvent | null, lvl: Level, parent: GeoItem | null) => {
    e?.stopPropagation(); setIsAdding(true); setActiveItem(null); setActiveLevel(lvl); setActiveParent(parent);
    setFormData({ code: '', name: '', kode_pos: '' });
  };

  const handleAddCurrentLevel = () => {
    if (!activeItem && !activeParent) { handleAddAtLevel(null, 'provinsi', null); return; }
    if (isAdding) return;
    handleAddAtLevel(null, activeLevel, activeParent);
  };

  const handleDelete = async () => {
    if (!activeItem) return;
    if (!confirm(`Hapus ${getLevelLabel(activeLevel)} "${activeItem.name}"?`)) return;
    try {
      await api.delete(`${getEndpoint(activeLevel)}/${activeItem.code}`);
      if (activeLevel === 'provinsi') setProvinces(prev => prev.filter(p => p.code !== activeItem.code));
      else if (activeParent) {
        if (activeLevel === 'kabupaten') setKabKotas(prev => ({ ...prev, [activeParent.code]: (prev[activeParent.code] || []).filter(i => i.code !== activeItem.code) }));
        else if (activeLevel === 'kecamatan') setKecamatans(prev => ({ ...prev, [activeParent.code]: (prev[activeParent.code] || []).filter(i => i.code !== activeItem.code) }));
        else if (activeLevel === 'desa') setDesas(prev => ({ ...prev, [activeParent.code]: (prev[activeParent.code] || []).filter(i => i.code !== activeItem.code) }));
      }
      setActiveItem(null); triggerToast("Data berhasil dihapus");
    } catch (err: any) { triggerToast(err.message || "Gagal menghapus data", "error"); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim() || !formData.code?.trim()) { triggerToast("Nama dan Kode wajib diisi!", "error"); return; }
    setSaving(true);
    try {
      const payload = { ...formData };
      if (isAdding && activeParent) { const key = getParentKey(activeLevel); (payload as any)[key] = activeParent.code; }
      const res = await api.post(getEndpoint(activeLevel), payload);
      if (isAdding) {
        if (activeLevel === 'provinsi') setProvinces(prev => [...prev, res]);
        else if (activeLevel === 'kabupaten' && activeParent) setKabKotas(prev => ({ ...prev, [activeParent.code]: [...(prev[activeParent.code] || []), res] }));
        else if (activeLevel === 'kecamatan' && activeParent) setKecamatans(prev => ({ ...prev, [activeParent.code]: [...(prev[activeParent.code] || []), res] }));
        else if (activeLevel === 'desa' && activeParent) setDesas(prev => ({ ...prev, [activeParent.code]: [...(prev[activeParent.code] || []), res] }));
        setActiveItem(res); setIsAdding(false);
      } else {
        if (activeLevel === 'provinsi') setProvinces(prev => prev.map(p => p.code === res.code ? res : p));
        else if (activeLevel === 'kabupaten' && activeParent) setKabKotas(prev => ({ ...prev, [activeParent.code]: (prev[activeParent.code] || []).map(i => i.code === res.code ? res : i) }));
        else if (activeLevel === 'kecamatan' && activeParent) setKecamatans(prev => ({ ...prev, [activeParent.code]: (prev[activeParent.code] || []).map(i => i.code === res.code ? res : i) }));
        else if (activeLevel === 'desa' && activeParent) setDesas(prev => ({ ...prev, [activeParent.code]: (prev[activeParent.code] || []).map(i => i.code === res.code ? res : i) }));
        setActiveItem(res);
      }
      triggerToast("Data berhasil disimpan!");
    } catch (err: any) { triggerToast(err.message || "Gagal menyimpan data", "error"); } finally { setSaving(false); }
  };

  // ── EFFECTS ──
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await Promise.all([fetchSummary(), fetchProvinces()]);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    if (activeTab === 'hierarchy' && provinces.length > 0 && !activeItem) {
      setActiveItem(provinces[0]);
      setActiveLevel('provinsi');
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeItem && !isAdding) setFormData(activeItem);
  }, [activeItem, isAdding]);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (search && search.length >= 2) {
        try {
          const res = await api.get(`/hrm/geo/search?q=${search}`);
          setSearchResultCodes(res);

          // Add kabupaten results to tree state
          if (res.kabupaten?.length > 0) {
            setKabKotas(prev => {
              const n = { ...prev };
              res.kabupaten.forEach((k: any) => {
                if (!n[k.province_code]) n[k.province_code] = [];
                if (!n[k.province_code].find((i: any) => i.code === k.code)) {
                  n[k.province_code] = [...n[k.province_code], k];
                }
              });
              return n;
            });
          }

          // Add kecamatan results to tree state
          if (res.kecamatan?.length > 0) {
            setKecamatans(prev => {
              const n = { ...prev };
              res.kecamatan.forEach((k: any) => {
                if (!n[k.kab_kota_code]) n[k.kab_kota_code] = [];
                if (!n[k.kab_kota_code].find((i: any) => i.code === k.code)) {
                  n[k.kab_kota_code] = [...n[k.kab_kota_code], k];
                }
              });
              return n;
            });
            // Fetch parent kabupaten if missing
            const parentKabCodes = [...new Set(res.kecamatan.map((k: any) => k.kab_kota_code))] as string[];
            const provCodes = [...new Set(parentKabCodes.map(c => c?.substring(0, 2)))] as string[];
            for (const provCode of provCodes) {
              const existingKab = kabKotas[provCode] || [];
              const missingKab = parentKabCodes.filter(c => c?.substring(0, 2) === provCode && !existingKab.some((k: GeoItem) => k.code === c));
              if (missingKab.length > 0) {
                try {
                  const kabData = await api.get(`/hrm/geo/kabupaten-kota?province_code=${provCode}`);
                  setKabKotas(prev => ({ ...prev, [provCode]: kabData }));
                } catch { }
              }
            }
          }

          // Add desa results to tree state
          if (res.desa?.length > 0) {
            setDesas(prev => {
              const n = { ...prev };
              res.desa.forEach((d: any) => {
                if (!n[d.kec_code]) n[d.kec_code] = [];
                if (!n[d.kec_code].find((i: any) => i.code === d.code)) {
                  n[d.kec_code] = [...n[d.kec_code], d];
                }
              });
              return n;
            });
            // Fetch parent kecamatan if missing
            const parentKecCodes = [...new Set(res.desa.map((d: any) => d.kec_code))] as string[];
            const kabCodes = [...new Set(parentKecCodes.map(c => c?.substring(0, 5)))] as string[];
            for (const kabCode of kabCodes) {
              const existingKec = kecamatans[kabCode] || [];
              const missingKec = parentKecCodes.filter(c => c?.substring(0, 5) === kabCode && !existingKec.some((k: GeoItem) => k.code === c));
              if (missingKec.length > 0) {
                try {
                  const kecData = await api.get(`/hrm/geo/kecamatan?kab_kota_code=${kabCode}`);
                  setKecamatans(prev => ({ ...prev, [kabCode]: kecData }));
                } catch { }
              }
            }
          }

          // Auto-expand parents that have matching children
          const ex: Record<string, boolean> = {};
          if (res.kabupaten) res.kabupaten.forEach((k: any) => { ex[k.province_code] = true; });
          if (res.kecamatan) res.kecamatan.forEach((k: any) => { ex[k.kab_kota_code] = true; });
          if (res.desa) res.desa.forEach((d: any) => { ex[d.kec_code] = true; });
          // Also expand grandparent provinces
          if (res.kecamatan) {
            res.kecamatan.forEach((k: any) => { ex[k.kab_kota_code?.substring(0, 2)] = true; });
          }
          if (res.desa) {
            res.desa.forEach((d: any) => {
              ex[d.kec_code?.substring(0, 5)] = true;
              ex[d.kec_code?.substring(0, 2)] = true;
            });
          }
          setExpanded(prev => ({ ...prev, ...ex }));
        } catch { }
      } else {
        setSearchResultCodes(null);
      }
    }, 500);
    return () => clearTimeout(t);
  }, [search]);

  // ── RENDER HELPERS ──
  const getLevelIcon = (lvl: Level, size = 16) => {
    switch (lvl) { case 'provinsi': return <MapPin size={size} />; case 'kabupaten': return <Building2 size={size} />; case 'kecamatan': return <MapIcon size={size} />; case 'desa': return <Home size={size} />; }
  };

  const checkMatch = (item: GeoItem) => { if (!search) return true; const t = search.toLowerCase(); return item.name?.toLowerCase().includes(t) || item.code?.toLowerCase().includes(t); };

  const hasMatchingChild = (item: GeoItem, lvl: Level): boolean => {
    if (!search) return true;
    const term = search.toLowerCase();
    if (item.name?.toLowerCase().includes(term) || item.code?.toLowerCase().includes(term)) return true;
    if (searchResultCodes) {
      // Use code prefix matching: province "32" matches kecamatan "32.01.05" etc.
      const prefix = item.code + ".";
      const kabMatch = searchResultCodes.kabupaten?.some(k => k.province_code === item.code || k.code?.startsWith(prefix));
      const kecMatch = searchResultCodes.kecamatan?.some(k => k.kab_kota_code?.startsWith(prefix) || k.kab_kota_code === item.code);
      const desaMatch = searchResultCodes.desa?.some(d => d.kec_code?.startsWith(prefix) || d.kec_code === item.code);
      return !!(kabMatch || kecMatch || desaMatch);
    }
    let ch: GeoItem[] = [];
    if (lvl === 'provinsi') ch = kabKotas[item.code] || [];
    else if (lvl === 'kabupaten') ch = kecamatans[item.code] || [];
    else if (lvl === 'kecamatan') ch = desas[item.code] || [];
    const nl: Record<Level, Level | null> = { 'provinsi': 'kabupaten', 'kabupaten': 'kecamatan', 'kecamatan': 'desa', 'desa': null };
    return ch.some(c => c.name?.toLowerCase().includes(term) || c.code?.toLowerCase().includes(term) || (nl[lvl] ? hasMatchingChild(c, nl[lvl]!) : false));
  };

  const SortIcon = ({ col }: { col: keyof WilayahSummary }) => { if (sortCol !== col) return <ArrowUpDown size={11} style={{ opacity: 0.3 }} />; return sortDir === 'asc' ? <ArrowUp size={11} /> : <ArrowDown size={11} />; };

  const renderTreeItem = (item: GeoItem, lvl: Level, parent: GeoItem | null, depth = 0) => {
    const isMatched = checkMatch(item); const hasMatchBelow = hasMatchingChild(item, lvl);
    if (search && !isMatched && !hasMatchBelow) return null;
    const isExpanded = search ? (hasMatchBelow || !!expanded[item.code]) : !!expanded[item.code];
    const isLoading = !!loadingNodes[item.code];
    const isActive = activeItem?.code === item.code && activeLevel === lvl;
    let children: GeoItem[] = []; if (lvl === 'provinsi') children = kabKotas[item.code] || []; else if (lvl === 'kabupaten') children = kecamatans[item.code] || []; else if (lvl === 'kecamatan') children = desas[item.code] || [];
    const nextLvl: Record<Level, Level | null> = { 'provinsi': 'kabupaten', 'kabupaten': 'kecamatan', 'kecamatan': 'desa', 'desa': null };
    const targetLvl = nextLvl[lvl];
    const st = (() => {
      switch (lvl) {
        case 'provinsi': return { bg: 'var(--surface-hover)', fs: 12, fw: 700, fc: 'var(--text-main)', p: '10px 16px', ic: <MapPin size={14} style={{ color: 'var(--brand)' }} /> };
        case 'kabupaten': return { bg: 'var(--surface)', fs: 11, fw: 600, fc: 'var(--text-sub)', p: '8px 16px 8px 32px', ic: <Layers size={12} /> };
        case 'kecamatan': return { bg: 'var(--surface)', fs: 10, fw: 700, fc: 'var(--text-faint)', p: '6px 16px 6px 48px', ic: <MapIcon size={10} /> };
        case 'desa': return { bg: 'var(--surface)', fs: 12, fw: 600, fc: 'var(--text-main)', p: '10px 16px 10px 64px', ic: <Home size={10} /> };
      }
    })();
    return (
      <div key={item.code}>
        <div onClick={() => handleSelectItem(item, lvl, parent)} style={{ padding: st.p, borderBottom: '1px solid var(--border)', cursor: 'pointer', background: isActive ? 'var(--brand-light)' : st.bg, borderLeft: isActive ? '3px solid var(--brand)' : '3px solid transparent', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s' }}>
          {targetLvl ? <div onClick={e => { e.stopPropagation(); toggleExpand(item, lvl); }} style={{ display: 'flex', alignItems: 'center', color: 'var(--text-sub)', width: 14 }}>{isLoading ? <Loader2 size={12} className="erp-spin" /> : isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</div> : <div style={{ width: 14 }} />}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
            {st.ic}
            <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <div style={{ fontWeight: st.fw, fontSize: st.fs, color: isActive ? 'var(--brand)' : st.fc, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textTransform: lvl === 'kecamatan' ? 'uppercase' : 'none' }}>{item.name}</div>
              <div style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'monospace', opacity: 0.7 }}>{item.code}</div>
            </div>
          </div>
        </div>
        {isExpanded && targetLvl && (
          <div>
            {children.map(c => renderTreeItem(c, targetLvl, item, depth + 1))}
            {!search && !isLoading && canCreate && (
              <div onClick={e => handleAddAtLevel(e, targetLvl, item)} style={{ padding: lvl === 'provinsi' ? '6px 16px 6px 48px' : lvl === 'kabupaten' ? '6px 16px 6px 64px' : '6px 16px 6px 80px', fontSize: 11, color: 'var(--brand)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                <Plus size={12} /> Tambah {getLevelLabel(targetLvl)}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // ── MAIN RENDER ──
  return (
    <div className="erp-page relative">
      <LoadingOverlay loading={loading} text="Memuat data wilayah..." />

      {/* ── TOAST ── */}
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px', borderRadius: 12, backgroundColor: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: toast.type === 'success' ? '1px solid #bbf7d0' : '1px solid #fecaca', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
          {toast.type === 'success' ? <CheckCircle size={18} color="#16a34a" /> : <AlertCircle size={18} color="#dc2626" />}
          <span style={{ fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>{toast.message}</span>
          <button onClick={() => setToast(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-faint)' }}><X size={14} /></button>
        </div>
      )}

      {/* ── STICKY TOPBAR ── */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Master Wilayah Indonesia</div>
          <div className="erp-topbar-sub">
            {activeTab === 'summary'
              ? `${summaryData.length} provinsi terdaftar`
              : `${provinces.length} provinsi · ${Object.values(kabKotas).flat().length} kab/kota · ${Object.values(kecamatans).flat().length} kecamatan`
            }
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* Tab switcher */}
          <div style={{ display: 'flex', gap: 2, background: 'var(--bg)', borderRadius: 8, padding: 3, border: '1px solid var(--border)' }}>
            <button onClick={() => setActiveTab('summary')} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, background: activeTab === 'summary' ? 'white' : 'transparent', color: activeTab === 'summary' ? 'var(--brand)' : 'var(--text-sub)', boxShadow: activeTab === 'summary' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none', transition: 'all 0.15s' }}>
              <Table2 size={14} /> Ringkasan
            </button>
            <button onClick={() => setActiveTab('hierarchy')} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, background: activeTab === 'hierarchy' ? 'white' : 'transparent', color: activeTab === 'hierarchy' ? 'var(--brand)' : 'var(--text-sub)', boxShadow: activeTab === 'hierarchy' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none', transition: 'all 0.15s' }}>
              <TreePine size={14} /> Hirarki
            </button>
          </div>
          {canCreate && activeTab === 'hierarchy' && (
            <button className="erp-btn erp-btn-primary" onClick={handleAddCurrentLevel}>
              <Plus size={14} /> Tambah
            </button>
          )}
        </div>
      </div>

      {/* ════════════════════════════════════════════════ */}
      {/* ── BODY: SUMMARY or HIERARCHY ── */}
      {/* ════════════════════════════════════════════════ */}
      {activeTab === 'summary' ? (
        /* ── SUMMARY SCROLL ── */
        <div className="erp-scroll">
          {/* Stats cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 20 }}>
            {[
              { label: 'Provinsi', value: summaryData.length, icon: <Globe size={20} />, color: '#3b82f6' },
              { label: 'Kab / Kota', value: totals.kab + totals.kota, icon: <Building2 size={20} />, color: '#8b5cf6' },
              { label: 'Kecamatan', value: totals.kec, icon: <MapIcon size={20} />, color: '#f59e0b' },
              { label: 'Desa / Kel', value: totals.kel + totals.desa, icon: <Home size={20} />, color: '#10b981' },
              { label: 'Pulau', value: totals.pulau, icon: <MapPin size={20} />, color: '#06b6d4' },
            ].map(s => (
              <div key={s.label} className="erp-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: `${s.color}12`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color }}>{s.icon}</div>
                <div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>{fmt(s.value)}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 600, marginTop: 2 }}>{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary table */}
          <div className="erp-card">
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="erp-card-label"><MapPin size={14} /> Data Wilayah per Provinsi</span>
              {summaryLoading && <Loader2 size={16} className="erp-spin" />}
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('id_prov')} style={{ cursor: 'pointer', width: 70 }}><div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>Kode <SortIcon col="id_prov" /></div></th>
                    <th onClick={() => handleSort('nama')} style={{ cursor: 'pointer', minWidth: 200 }}><div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>Provinsi <SortIcon col="nama" /></div></th>
                    <th onClick={() => handleSort('kab')} style={{ cursor: 'pointer', textAlign: 'right' }}><div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>Kab <SortIcon col="kab" /></div></th>
                    <th onClick={() => handleSort('kota')} style={{ cursor: 'pointer', textAlign: 'right' }}><div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>Kota <SortIcon col="kota" /></div></th>
                    <th onClick={() => handleSort('kec')} style={{ cursor: 'pointer', textAlign: 'right' }}><div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>Kec <SortIcon col="kec" /></div></th>
                    <th onClick={() => handleSort('kel')} style={{ cursor: 'pointer', textAlign: 'right' }}><div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>Kel <SortIcon col="kel" /></div></th>
                    <th onClick={() => handleSort('desa')} style={{ cursor: 'pointer', textAlign: 'right' }}><div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>Desa <SortIcon col="desa" /></div></th>
                    <th onClick={() => handleSort('luas')} style={{ cursor: 'pointer', textAlign: 'right' }}><div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>Luas (km²) <SortIcon col="luas" /></div></th>
                    <th onClick={() => handleSort('penduduk')} style={{ cursor: 'pointer', textAlign: 'right' }}><div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>Penduduk <SortIcon col="penduduk" /></div></th>
                    <th onClick={() => handleSort('pulau')} style={{ cursor: 'pointer', textAlign: 'right' }}><div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>Pulau <SortIcon col="pulau" /></div></th>
                  </tr>
                </thead>
                <tbody>
                  {sortedSummary.length === 0 && !summaryLoading ? (
                    <tr><td colSpan={10} style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}><Globe size={40} style={{ opacity: 0.1, marginBottom: 12 }} /><p>Tidak ada data.</p></td></tr>
                  ) : sortedSummary.map((row) => (
                    <tr key={row.id_prov}>
                      <td><code style={{ fontSize: 12, color: 'var(--text-sub)' }}>{row.id_prov}</code></td>
                      <td><div style={{ fontWeight: 700, fontSize: 13 }}>{row.nama}</div></td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{row.kab || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{row.kota || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.kec)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{row.kel || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.desa)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmtArea(row.luas)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(row.penduduk)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{row.pulau || '-'}</td>
                    </tr>
                  ))}
                </tbody>
                {sortedSummary.length > 0 && (
                  <tfoot>
                    <tr style={{ background: '#f1f5f9' }}>
                      <td colSpan={2} style={{ padding: '12px 16px', fontSize: 13, fontWeight: 800 }}>TOTAL INDONESIA</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, padding: '12px 16px', fontWeight: 800 }}>{fmt(totals.kab)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, padding: '12px 16px', fontWeight: 800 }}>{fmt(totals.kota)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, padding: '12px 16px', fontWeight: 800 }}>{fmt(totals.kec)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, padding: '12px 16px', fontWeight: 800 }}>{fmt(totals.kel)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, padding: '12px 16px', fontWeight: 800 }}>{fmt(totals.desa)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, padding: '12px 16px', fontWeight: 800 }}>{fmtArea(totals.luas)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, padding: '12px 16px', fontWeight: 800 }}>{fmt(totals.penduduk)}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, padding: '12px 16px', fontWeight: 800 }}>{fmt(totals.pulau)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* ── HIERARCHY: SIDEBAR + CONTENT ── */
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* ── SIDEBAR ── */}
          <div style={{ width: 320, borderRight: '1px solid var(--border)', background: 'white', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
            <div style={{ padding: '16px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-faint)' }} />
                <input className="erp-input" style={{ paddingLeft: 32, width: '100%' }} placeholder="Cari wilayah..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {provinces.length === 0 && loading ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-faint)' }}>
                  <Loader2 size={24} className="erp-spin" style={{ margin: '0 auto 12px' }} />
                  <p style={{ fontSize: 13 }}>Memuat provinsi...</p>
                </div>
              ) : provinces.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-faint)' }}>
                  <MapIcon size={48} style={{ opacity: 0.1, marginBottom: 16, margin: '0 auto' }} />
                  <p style={{ fontSize: 13 }}>Tidak ada data ditemukan</p>
                </div>
              ) : (
                provinces.map(p => renderTreeItem(p, 'provinsi', null))
              )}
            </div>
          </div>

          {/* ── MAIN CONTENT ── */}
          <div className="erp-scroll" style={{ background: 'var(--bg)', padding: '24px', flex: 1 }}>
            {(activeItem || isAdding) ? (
              <div style={{ maxWidth: 800, margin: '0 auto' }}>
                {/* Inline header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 12, background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', color: 'var(--brand)' }}>{getLevelIcon(activeLevel, 24)}</div>
                    <div>
                      <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>{isAdding ? `Tambah ${getLevelLabel(activeLevel)} Baru` : activeItem?.name}</h1>
                      <p style={{ fontSize: 12, color: 'var(--text-sub)', margin: '4px 0 0' }}>{isAdding ? `Masukkan informasi ${getLevelLabel(activeLevel).toLowerCase()} baru` : `KODE: ${activeItem?.code}`}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {canDelete && !isAdding && <button className="erp-btn erp-btn-danger" onClick={handleDelete}><Trash2 size={14} /> Hapus</button>}
                    <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>{saving ? <Loader2 className="erp-spin" size={14} /> : <Save size={14} />} Simpan</button>
                  </div>
                </div>

                {/* Card */}
                <div className="erp-card">
                  <div className="erp-card-header"><span className="erp-card-label"><Layers size={14} /> Informasi {getLevelLabel(activeLevel)}</span></div>
                  <div style={{ padding: 20 }}>
                    {activeParent && (
                      <div style={{ marginBottom: 20, padding: '12px 16px', background: 'var(--bg)', borderRadius: 8, border: '1px dashed var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
                        <Info size={16} color="var(--brand)" />
                        <span style={{ fontSize: 13, color: 'var(--text-sub)' }}>Berada di bawah: <strong>{activeParent.name}</strong> ({activeParent.code})</span>
                      </div>
                    )}
                    <div className="erp-form-row">
                      <div className="erp-field">
                        <label className="erp-label">Kode <span style={{ color: 'var(--danger)' }}>*</span></label>
                        <input className="erp-input" value={formData.code || ''} onChange={e => setFormData({ ...formData, code: e.target.value })} placeholder="Contoh: 31" disabled={!isAdding} required />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Nama <span style={{ color: 'var(--danger)' }}>*</span></label>
                        <input className="erp-input" value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder={`Contoh: ${activeLevel === 'provinsi' ? 'DKI JAKARTA' : 'KOTA JAKARTA PUSAT'}`} required />
                      </div>
                    </div>
                    {activeLevel === 'desa' && (
                      <div className="erp-field" style={{ marginTop: 16 }}>
                        <label className="erp-label">Kode Pos</label>
                        <input className="erp-input" value={formData.kode_pos || ''} onChange={e => setFormData({ ...formData, kode_pos: e.target.value })} placeholder="Contoh: 10110" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="erp-empty" style={{ height: '100%' }}>
                <MapIcon size={64} style={{ opacity: 0.05, marginBottom: 12 }} />
                <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-sub)' }}>Pilih Wilayah</span>
                <p style={{ margin: 0, fontSize: 13 }}>Gunakan sidebar untuk navigasi hirarki dan pilih wilayah untuk mengelola detail</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
