'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Smartphone, Search, X, Edit3, Trash2,
  ChevronLeft, ChevronRight, ChevronDown, ChevronRight as ChevronR,
  CheckCircle, AlertCircle, Unlock, Power, PowerOff, Key, Shield,
  Building2, MapPin, Layers, Home, Filter, SlidersHorizontal,
  ChevronsDown, ChevronsUp, RotateCcw
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import LoadingOverlay from "@/components/LoadingOverlay";
import { usePerm } from '@/components/PermissionGate';
import AccessDrawer from './AccessDrawer';

/* ── TYPES ── */
interface MobileLogin {
  id: number; tenant_id: string; nik: string; phone: string | null;
  device_id: string | null; os_name: string | null; os_version: string | null;
  app_version: string | null; last_login_at: string | null;
  login_fail: number; locked_until: string | null; status: number;
  fcm_token: string | null; created_at: string | null; updated_at: string | null;
  employee_name?: string; employee_branch?: string;
  group_name: string | null; extra_branch_count: number;
}

interface Branch {
  id: string; name: string; code: string; jenis_bisnis: string;
  id_prov: string; id_kab_kota: string; id_kec: string; id_desa: string;
  is_active: boolean;
}

interface Employee {
  id: string; emp_number: string; name: string; active: boolean;
  id_cabang: number; id_gudang: number;
}

interface QuickFilter {
  label: string;
  status?: number;
  hasFailures?: boolean;
  isLocked?: boolean;
  isNew?: boolean;
}

const STATUS_MAP: Record<number, { label: string; color: string; bg: string }> = {
  1: { label: 'Aktif', color: '#16a34a', bg: '#f0fdf4' },
  0: { label: 'Nonaktif', color: '#dc2626', bg: '#fef2f2' },
};

const QUICK_FILTERS: QuickFilter[] = [
  { label: 'Semua' },
  { label: 'Aktif', status: 1 },
  { label: 'Nonaktif', status: 0 },
  { label: 'Gagal Login', hasFailures: true },
  { label: 'Terkunci', isLocked: true },
  { label: 'Belum Pernah Login', isNew: true },
];

const JENIS_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  'UJAS':        { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  'UB INDUSTRI': { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  'PT KBM PUSAT':{ bg: '#fefce8', color: '#ca8a04', border: '#fef08a' },
};

export default function MobileLoginsPage() {
  const { canUpdate, canDelete } = usePerm('/hrm/mobile-logins');
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<MobileLogin[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<MobileLogin | null>(null);
  const [saving, setSaving] = useState(false);
  const [showResetPw, setShowResetPw] = useState<MobileLogin | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [accessOf, setAccessOf] = useState<MobileLogin | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [showConfirmDelete, setShowConfirmDelete] = useState<MobileLogin | null>(null);
  const [form, setForm] = useState({ nik: '', phone: '', password: '' });

  // ── FILTER STATE ──
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [quickFilter, setQuickFilter] = useState<QuickFilter>(QUICK_FILTERS[0]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── LOAD DATA ──
  const load = async () => {
    try {
      const [logins, brs, empsRes] = await Promise.all([
        api.get('/hrm/mobile-logins'),
        api.get('/organization/branches').catch(() => []),
        api.get('/hrm/karyawan/personal-data?limit=9999').catch(() => []),
      ]);
      setItems(logins || []);
      setBranches(brs || []);
      const empList = Array.isArray(empsRes) ? empsRes : (empsRes?.items || []);
      setEmployees(empList);
    } catch (e: any) {
      showToast(e.message || 'Gagal memuat data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // ── NIK → EMPLOYEE MAP ──
  const nikToEmployee = useMemo(() => {
    const map: Record<string, Employee> = {};
    for (const emp of employees) {
      if (emp.emp_number) map[emp.emp_number] = emp;
    }
    return map;
  }, [employees]);

  // ── BRANCH TREE ──
  const filteredBranches = useMemo(() => {
    if (!sidebarSearch) return branches;
    const q = sidebarSearch.toLowerCase();
    return branches.filter(b =>
      b.name.toLowerCase().includes(q) ||
      (b.code && b.code.toLowerCase().includes(q)) ||
      (b.jenis_bisnis && b.jenis_bisnis.toLowerCase().includes(q))
    );
  }, [branches, sidebarSearch]);

  const treeData = useMemo(() => {
    const byJenis: Record<string, {
      kanwil: Record<string, {
        branch: Branch | null; name: string;
        kancab: Record<string, { branch: Branch | null; name: string; gudang: Branch[] }>
      }>
    }> = {};

    for (const b of filteredBranches) {
      const jenis = b.jenis_bisnis || 'Lainnya';
      if (!byJenis[jenis]) byJenis[jenis] = { kanwil: {} };

      const hasProv = b.id_prov && String(b.id_prov).trim() !== '';
      const hasKab = b.id_kab_kota && String(b.id_kab_kota).trim() !== '';
      const hasKec = b.id_kec && String(b.id_kec).trim() !== '';

      if (!hasProv) {
        const key = `_s_${b.id}`;
        if (!byJenis[jenis].kanwil[key]) byJenis[jenis].kanwil[key] = { branch: b, name: b.name, kancab: {} };
        else if (!byJenis[jenis].kanwil[key].branch) { byJenis[jenis].kanwil[key].branch = b; byJenis[jenis].kanwil[key].name = b.name; }
      } else if (!hasKab && !hasKec) {
        const provKey = String(b.id_prov);
        if (!byJenis[jenis].kanwil[provKey]) byJenis[jenis].kanwil[provKey] = { branch: b, name: b.name, kancab: {} };
        else if (!byJenis[jenis].kanwil[provKey].branch || b.name.toLowerCase().includes('kanwil')) {
          byJenis[jenis].kanwil[provKey].branch = b;
          byJenis[jenis].kanwil[provKey].name = b.name;
        }
      } else if (hasKab && !hasKec) {
        const provKey = String(b.id_prov);
        const kabKey = String(b.id_kab_kota);
        if (!byJenis[jenis].kanwil[provKey]) byJenis[jenis].kanwil[provKey] = { branch: null, name: '', kancab: {} };
        if (!byJenis[jenis].kanwil[provKey].kancab[kabKey]) byJenis[jenis].kanwil[provKey].kancab[kabKey] = { branch: b, name: b.name, gudang: [] };
        else if (!byJenis[jenis].kanwil[provKey].kancab[kabKey].branch) {
          byJenis[jenis].kanwil[provKey].kancab[kabKey].branch = b;
          byJenis[jenis].kanwil[provKey].kancab[kabKey].name = b.name;
        }
      } else {
        const provKey = String(b.id_prov);
        const kabKey = String(b.id_kab_kota);
        if (!byJenis[jenis].kanwil[provKey]) byJenis[jenis].kanwil[provKey] = { branch: null, name: '', kancab: {} };
        if (!byJenis[jenis].kanwil[provKey].kancab[kabKey]) byJenis[jenis].kanwil[provKey].kancab[kabKey] = { branch: null, name: '', gudang: [] };
        byJenis[jenis].kanwil[provKey].kancab[kabKey].gudang.push(b);
      }
    }
    return byJenis;
  }, [filteredBranches]);

  const toggle = (key: string) => setExpanded(p => ({ ...p, [key]: !p[key] }));

  // Auto-expand on sidebar search
  useEffect(() => {
    if (!sidebarSearch) return;
    const n: Record<string, boolean> = {};
    Object.keys(treeData).forEach(j => {
      n[`j_${j}`] = true;
      Object.keys(treeData[j].kanwil).forEach(k => {
        n[`k_${j}_${k}`] = true;
        Object.keys(treeData[j].kanwil[k].kancab).forEach(c => { n[`c_${j}_${k}_${c}`] = true; });
      });
    });
    setExpanded(p => ({ ...p, ...n }));
  }, [sidebarSearch, treeData]);

  // ── FILTER LOGIC ──
  // Get NIKs that belong to selected branch (including child branches)
  const selectedNiks = useMemo(() => {
    if (!selectedBranchId) return null; // null = no branch filter

    // Find the selected branch and all its children
    const selectedBranch = branches.find(b => b.id === selectedBranchId);
    if (!selectedBranch) return null;

    const branchIds = new Set<string>();
    branchIds.add(selectedBranchId);

    // If it's a kanwil/kancab, include all child branches
    if (!selectedBranch.id_kec) {
      for (const b of branches) {
        if (selectedBranch.id_prov && b.id_prov === selectedBranch.id_prov) {
          if (!selectedBranch.id_kab_kota || b.id_kab_kota === selectedBranch.id_kab_kota) {
            branchIds.add(b.id);
          }
        }
      }
    }

    // Find employees in those branches
    const niks = new Set<string>();
    for (const emp of employees) {
      if (emp.id_cabang && branchIds.has(String(emp.id_cabang)) && emp.emp_number) {
        niks.add(emp.emp_number);
      }
    }
    return niks;
  }, [selectedBranchId, branches, employees]);

  const filtered = useMemo(() => {
    let result = items;

    // Branch filter
    if (selectedNiks !== null) {
      result = result.filter(i => selectedNiks.has(i.nik));
    }

    // Quick filter
    if (quickFilter.status !== undefined) {
      result = result.filter(i => i.status === quickFilter.status);
    }
    if (quickFilter.hasFailures) {
      result = result.filter(i => i.login_fail > 0);
    }
    if (quickFilter.isLocked) {
      result = result.filter(i => i.locked_until && new Date(i.locked_until) > new Date());
    }
    if (quickFilter.isNew) {
      result = result.filter(i => !i.last_login_at);
    }

    // Search
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(i =>
        i.nik.toLowerCase().includes(q) ||
        (i.phone && i.phone.includes(q)) ||
        (i.device_id && i.device_id.toLowerCase().includes(q)) ||
        (nikToEmployee[i.nik]?.name || '').toLowerCase().includes(q)
      );
    }

    return result;
  }, [items, selectedNiks, quickFilter, search, nikToEmployee]);

  // ── QUICK FILTER COUNTS ──
  const baseFiltered = useMemo(() => {
    let r = items;
    if (selectedNiks !== null) r = r.filter(i => selectedNiks.has(i.nik));
    if (search) {
      const q = search.toLowerCase();
      r = r.filter(i =>
        i.nik.toLowerCase().includes(q) ||
        (i.phone && i.phone.includes(q)) ||
        (i.device_id && i.device_id.toLowerCase().includes(q)) ||
        (nikToEmployee[i.nik]?.name || '').toLowerCase().includes(q)
      );
    }
    return r;
  }, [items, selectedNiks, search, nikToEmployee]);

  const quickFilterCounts = useMemo(() => {
    return QUICK_FILTERS.map(f => {
      if (!f.label || f.label === 'Semua') return baseFiltered.length;
      if (f.status !== undefined) return baseFiltered.filter(i => i.status === f.status).length;
      if (f.hasFailures) return baseFiltered.filter(i => i.login_fail > 0).length;
      if (f.isLocked) return baseFiltered.filter(i => i.locked_until && new Date(i.locked_until) > new Date()).length;
      if (f.isNew) return baseFiltered.filter(i => !i.last_login_at).length;
      return 0;
    });
  }, [baseFiltered]);

  // ── PAGINATION ──
  const totalPages = Math.ceil(filtered.length / perPage);
  const paged = filtered.slice((page - 1) * perPage, page * perPage);
  useEffect(() => { setPage(1); }, [search, perPage, quickFilter, selectedBranchId]);

  // ── HANDLERS ──
  const openEdit = (item: MobileLogin) => {
    setEditing(item);
    setForm({ nik: item.nik, phone: item.phone || '', password: '' });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.put(`/hrm/mobile-logins/${editing.id}`, { nik: form.nik, phone: form.phone || null });
      showToast('Data berhasil diperbarui');
      setShowForm(false);
      load();
    } catch (e: any) {
      showToast(e.message || 'Gagal menyimpan', 'error');
    } finally { setSaving(false); }
  };

  const handleDelete = async (item: MobileLogin) => {
    try {
      await api.delete(`/hrm/mobile-logins/${item.id}`);
      showToast('Berhasil dihapus');
      setShowConfirmDelete(null);
      load();
    } catch (e: any) { showToast(e.message, 'error'); }
  };

  const handleToggleStatus = async (item: MobileLogin) => {
    try {
      await api.put(`/hrm/mobile-logins/${item.id}/toggle-status`);
      showToast(`Status ${item.status === 1 ? 'dinonaktifkan' : 'diaktifkan'}`);
      load();
    } catch (e: any) { showToast(e.message, 'error'); }
  };

  const handleUnlock = async (item: MobileLogin) => {
    try {
      await api.put(`/hrm/mobile-logins/${item.id}/unlock`);
      showToast(`Kunci akun ${item.nik} dibuka. Karyawan bisa langsung login lagi.`);
      load();
    } catch (e: any) { showToast(e.message, 'error'); }
  };

  const handleResetAttempts = async (item: MobileLogin) => {
    try {
      await api.put(`/hrm/mobile-logins/${item.id}/reset-attempts`);
      showToast(`Login attempt NIK ${item.nik} berhasil di-reset`);
      load();
    } catch (e: any) { showToast(e.message, 'error'); }
  };

  const handleResetPassword = async () => {
    if (!showResetPw || !newPassword || newPassword.length < 6) { showToast('Password minimal 6 karakter', 'error'); return; }
    try {
      await api.put(`/hrm/mobile-logins/${showResetPw.id}/reset-password`, { new_password: newPassword });
      showToast('Password berhasil di-reset');
      setShowResetPw(null); setNewPassword('');
      load();
    } catch (e: any) { showToast(e.message, 'error'); }
  };

  const formatDate = (d: string | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const branchMap = useMemo(() => {
    const map: Record<string, Branch> = {};
    for (const b of branches) map[b.id] = b;
    return map;
  }, [branches]);

  const getEmpBranchPath = (emp: Employee | undefined): string => {
    if (!emp?.id_cabang) return '';
    const cab = branchMap[String(emp.id_cabang)];
    if (!cab) return '';
    const parts: string[] = [];
    if (cab.jenis_bisnis) parts.push(cab.jenis_bisnis);
    if (cab.id_prov) {
      const parent = branches.find(b => b.id_prov === cab.id_prov && !b.id_kab_kota && b.jenis_bisnis === cab.jenis_bisnis);
      if (parent) parts.push(parent.name);
    }
    parts.push(cab.name);
    return parts.join(' / ');
  };

  // Count mobile logins per branch (propagate to child branches)
  const branchLoginCount = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of items) {
      const emp = nikToEmployee[item.nik];
      if (!emp?.id_cabang) continue;
      const bid = String(emp.id_cabang);
      counts[bid] = (counts[bid] || 0) + 1;
      const parentBranch = branchMap[bid];
      if (parentBranch) {
        for (const b of branches) {
          if (String(b.id) === bid) continue;
          if (parentBranch.id_prov && b.id_prov === parentBranch.id_prov &&
              parentBranch.id_kab_kota && b.id_kab_kota === parentBranch.id_kab_kota &&
              b.id_kec) {
            counts[b.id] = (counts[b.id] || 0) + 1;
          }
        }
      }
    }
    return counts;
  }, [items, nikToEmployee, branchMap, branches]);

  const getBranchIdsForTree = (jenis: string, kwKey?: string, cabKey?: string): Set<string> => {
    const ids = new Set<string>();
    for (const b of branches) {
      if (b.jenis_bisnis !== jenis) continue;
      if (kwKey && b.id_prov !== kwKey && !b.id_prov?.startsWith('_s_')) continue;
      if (cabKey && b.id_kab_kota !== cabKey) continue;
      ids.add(b.id);
    }
    return ids;
  };

  const treeCount = useMemo(() => {
    const jenisCount: Record<string, number> = {};
    const kwCount: Record<string, number> = {};
    const cabCount: Record<string, number> = {};
    for (const item of items) {
      const emp = nikToEmployee[item.nik];
      if (!emp?.id_cabang) continue;
      const cab = branchMap[String(emp.id_cabang)];
      if (!cab) continue;
      const jenis = cab.jenis_bisnis || 'Lainnya';
      jenisCount[jenis] = (jenisCount[jenis] || 0) + 1;
      if (cab.id_prov) {
        const kwKey = cab.id_prov;
        kwCount[`${jenis}_${kwKey}`] = (kwCount[`${jenis}_${kwKey}`] || 0) + 1;
        if (cab.id_kab_kota) {
          cabCount[`${jenis}_${kwKey}_${cab.id_kab_kota}`] = (cabCount[`${jenis}_${kwKey}_${cab.id_kab_kota}`] || 0) + 1;
        }
      }
    }
    return { jenisCount, kwCount, cabCount };
  }, [items, nikToEmployee, branchMap, branches]);

  // Get selected branch name
  const selectedBranchName = useMemo(() => {
    if (!selectedBranchId) return null;
    return branches.find(b => b.id === selectedBranchId)?.name || null;
  }, [selectedBranchId, branches]);

  const CntBadge = ({ n }: { n: number }) => n > 0 ? (
    <span style={{ fontSize: 9, fontWeight: 700, background: '#dcfce7', color: '#16a34a', padding: '1px 5px', borderRadius: 3, minWidth: 18, textAlign: 'center' }}>{n}</span>
  ) : null;

  return (
    <div className="erp-page relative" style={{ flexDirection: 'row' }}>
      <LoadingOverlay loading={loading} text="Memuat data login mobile..." />

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px', borderRadius: 12, backgroundColor: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: toast.type === 'success' ? '1px solid #bbf7d0' : '1px solid #fecaca', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
          {toast.type === 'success' ? <CheckCircle size={18} color="#16a34a" /> : <AlertCircle size={18} color="#dc2626" />}
          <span style={{ fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>{toast.msg}</span>
          <button onClick={() => setToast(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-faint)' }}><X size={14} /></button>
        </div>
      )}

      {/* ── LEFT SIDEBAR ── */}
      <div style={{
        width: sidebarCollapsed ? 42 : 300,
        borderRight: '1px solid var(--border)',
        background: 'white',
        display: 'flex', flexDirection: 'column',
        transition: 'width 0.2s',
        overflow: 'hidden', flexShrink: 0,
      }}>
        {sidebarCollapsed ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '12px 0', gap: 12 }}>
            <button onClick={() => setSidebarCollapsed(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-faint)', padding: 6 }} title="Buka filter">
              <SlidersHorizontal size={16} />
            </button>
            <div style={{ width: 20, height: 1, background: 'var(--border)' }} />
            <button onClick={() => { setSelectedBranchId(null); setQuickFilter(QUICK_FILTERS[0]); }} style={{ border: 'none', background: selectedBranchId ? '#eff6ff' : 'transparent', cursor: 'pointer', color: selectedBranchId ? '#3b82f6' : 'var(--text-faint)', padding: 6, borderRadius: 6 }} title="Reset filter">
              <RotateCcw size={14} />
            </button>
          </div>
        ) : (
          <>
            {/* Sidebar Header */}
            <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Filter size={14} /> Filter
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {selectedBranchId && (
                    <button onClick={() => { setSelectedBranchId(null); }} style={{ border: 'none', background: '#fef2f2', cursor: 'pointer', color: '#dc2626', padding: '2px 6px', borderRadius: 4, fontSize: 10, fontWeight: 600 }}>
                      Reset
                    </button>
                  )}
                  <button onClick={() => setSidebarCollapsed(true)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-faint)', padding: 2 }} title="Tutup filter">
                    <X size={14} />
                  </button>
                </div>
              </div>

              {/* Quick Search */}
              <div style={{ position: 'relative', marginBottom: 10 }}>
                <Search size={12} style={{ position: 'absolute', left: 8, top: 8, color: 'var(--text-faint)' }} />
                <input className="erp-input" style={{ paddingLeft: 28, width: '100%', height: 30, fontSize: 11 }} placeholder="Cari cabang / wilayah..." value={sidebarSearch} onChange={e => setSidebarSearch(e.target.value)} />
              </div>

              {/* Active filter indicator */}
              {selectedBranchId && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 6, marginBottom: 8 }}>
                  <Building2 size={11} color="#3b82f6" />
                  <span style={{ fontSize: 10, fontWeight: 600, color: '#1d4ed8', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{selectedBranchName}</span>
                  <button onClick={() => setSelectedBranchId(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#3b82f6', padding: 0, lineHeight: 1 }}><X size={10} /></button>
                </div>
              )}
            </div>

            {/* Quick Filters */}
            <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--border)', background: '#fafbfc' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-faint)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Quick Filter</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {QUICK_FILTERS.map((f, i) => {
                  const isActive = quickFilter.label === f.label;
                  const count = quickFilterCounts[i];
                  return (
                    <button key={f.label} onClick={() => setQuickFilter(f)} style={{
                      padding: '3px 8px', borderRadius: 4, fontSize: 10, fontWeight: isActive ? 700 : 500, cursor: 'pointer',
                      border: isActive ? '1px solid #3b82f6' : '1px solid #e2e8f0',
                      background: isActive ? '#eff6ff' : 'white',
                      color: isActive ? '#1d4ed8' : '#64748b',
                    }}>
                      {f.label} <span style={{ fontWeight: 600, opacity: 0.7 }}>{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Branch Tree */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
              <div style={{ padding: '6px 14px 4px', fontSize: 10, fontWeight: 700, color: 'var(--text-faint)', textTransform: 'uppercase', letterSpacing: 0.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Cabang / Wilayah</span>
                <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                  {!selectedBranchId && <CntBadge n={items.length} />}
                  <button onClick={() => {
                    const n: Record<string, boolean> = {};
                    Object.keys(treeData).forEach(j => { n[`j_${j}`] = true; Object.keys(treeData[j].kanwil).forEach(k => { n[`k_${j}_${k}`] = true; Object.keys(treeData[j].kanwil[k].kancab).forEach(c => { n[`c_${j}_${k}_${c}`] = true; }); }); });
                    setExpanded(n);
                  }} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-faint)', padding: 1 }}><ChevronsDown size={12} /></button>
                  <button onClick={() => setExpanded({})} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-faint)', padding: 1 }}><ChevronsUp size={12} /></button>
                </div>
              </div>

              {Object.entries(treeData).length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-faint)', fontSize: 11 }}>Tidak ada cabang</div>
              ) : (
                <>
                  <div onClick={() => setSelectedBranchId(null)} style={{
                    padding: '5px 14px', cursor: 'pointer', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 5,
                    background: !selectedBranchId ? '#eff6ff' : 'transparent',
                    borderLeft: !selectedBranchId ? '3px solid #3b82f6' : '3px solid transparent',
                  }}>
                    <Smartphone size={10} color={!selectedBranchId ? '#3b82f6' : '#94a3b8'} />
                    <span style={{ fontWeight: !selectedBranchId ? 700 : 500, fontSize: 10, color: !selectedBranchId ? '#1d4ed8' : 'var(--text-main)', flex: 1 }}>Semua Login Mobile</span>
                    <CntBadge n={items.length} />
                  </div>
                  {Object.entries(treeData).map(([jenis, data]) => {
                const jKey = `j_${jenis}`;
                const isJExp = !!expanded[jKey];
                const jColor = JENIS_COLORS[jenis]?.color || '#6366f1';

                return (
                  <div key={jenis}>
                    <div onClick={() => toggle(jKey)} style={{ padding: '5px 14px', cursor: 'pointer', background: isJExp ? '#f8fafc' : 'transparent', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 12, height: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)', flexShrink: 0 }}>{isJExp ? <ChevronDown size={10} /> : <ChevronR size={10} />}</span>
                      <Building2 size={11} color={jColor} />
                      <span style={{ fontWeight: 700, fontSize: 10, color: jColor, flex: 1 }}>{jenis}</span>
                      <CntBadge n={treeCount.jenisCount[jenis] || 0} />
                    </div>

                    {isJExp && Object.entries(data.kanwil)
                      .sort(([, a], [, b]) => {
                        const aHas = a.branch ? 0 : 1;
                        const bHas = b.branch ? 0 : 1;
                        return aHas - bHas || (a.name || '').localeCompare(b.name || '');
                      })
                      .map(([kwKey, kwData]) => {
                      const kKey = `k_${jenis}_${kwKey}`;
                      const isKExp = !!expanded[kKey];
                      const kwName = kwData.name || `Wilayah ${kwKey}`;

                      return (
                        <div key={kKey}>
                          <div onClick={() => toggle(kKey)} style={{ padding: '4px 14px 4px 26px', cursor: 'pointer', background: isKExp ? '#fafbfc' : 'transparent', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 5 }}>
                            <span style={{ width: 12, height: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)', flexShrink: 0 }}>{isKExp ? <ChevronDown size={10} /> : <ChevronR size={10} />}</span>
                            <MapPin size={10} color="#3b82f6" />
                            <span style={{ fontWeight: 600, fontSize: 10, color: 'var(--text-main)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{kwName}</span>
                            <CntBadge n={treeCount.kwCount[`${jenis}_${kwKey}`] || 0} />
                          </div>

                          {isKExp && Object.entries(kwData.kancab)
                            .sort(([, a], [, b]) => {
                              const aHas = a.branch ? 0 : 1;
                              const bHas = b.branch ? 0 : 1;
                              return aHas - bHas || (a.name || '').localeCompare(b.name || '');
                            })
                            .map(([cabKey, cabData]) => {
                            const cKey = `c_${jenis}_${kwKey}_${cabKey}`;
                            const isCExp = !!expanded[cKey];
                            const cabName = cabData.name || `Cabang ${cabKey}`;

                            return (
                              <div key={cKey}>
                                <div onClick={() => toggle(cKey)} style={{ padding: '3px 14px 3px 40px', cursor: 'pointer', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 5, background: isCExp ? '#fcfcfd' : 'transparent' }}>
                                  <span style={{ width: 12, height: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-faint)', flexShrink: 0 }}>{isCExp ? <ChevronDown size={10} /> : <ChevronR size={10} />}</span>
                                  <Layers size={9} color="#8b5cf6" />
                                  <span style={{ fontWeight: 600, fontSize: 10, color: 'var(--text-main)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cabName}</span>
                                  <CntBadge n={treeCount.cabCount[`${jenis}_${kwKey}_${cabKey}`] || 0} />
                                </div>

                                {isCExp && cabData.gudang
                                  .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                                  .map((g: Branch) => {
                                  const isSel = selectedBranchId === g.id;
                                  const cnt = branchLoginCount[g.id] || 0;
                                  return (
                                    <div key={g.id} onClick={() => setSelectedBranchId(isSel ? null : g.id)} style={{
                                      padding: '3px 14px 3px 56px', cursor: 'pointer', borderBottom: '1px solid var(--border)',
                                      display: 'flex', alignItems: 'center', gap: 5,
                                      background: isSel ? '#eff6ff' : 'transparent',
                                      borderLeft: isSel ? '3px solid #3b82f6' : '3px solid transparent',
                                    }}>
                                      <Home size={9} color={isSel ? '#3b82f6' : '#94a3b8'} />
                                      <span style={{ fontWeight: isSel ? 700 : 500, fontSize: 10, color: isSel ? '#1d4ed8' : 'var(--text-main)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{g.name}</span>
                                      <CntBadge n={cnt} />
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
                );
              })}
                </>
              )}
            </div>

            {/* Sidebar Footer Stats */}
            <div style={{ padding: '8px 14px', borderTop: '1px solid var(--border)', background: '#fafbfc', fontSize: 10, color: 'var(--text-faint)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Total Karyawan:</span><span style={{ fontWeight: 700 }}>{employees.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Sudah Aktivasi:</span><span style={{ fontWeight: 700, color: '#16a34a' }}>{items.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Belum Aktivasi:</span><span style={{ fontWeight: 700, color: '#dc2626' }}>{Math.max(0, employees.length - items.length)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, paddingTop: 4, borderTop: '1px solid var(--border)' }}>
                <span>Aktivasi:</span>
                <span style={{ fontWeight: 700, color: employees.length > 0 && (items.length / employees.length) >= 0.5 ? '#16a34a' : '#dc2626' }}>
                  {employees.length > 0 ? Math.round((items.length / employees.length) * 100) : 0}%
                </span>
              </div>
              {selectedBranchId && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                  <span>Filter:</span><span style={{ fontWeight: 700, color: '#3b82f6' }}>{filtered.length}</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* ── MAIN CONTENT ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Topbar */}
        <div className="erp-topbar">
          <div>
            <div className="erp-topbar-title">Login Mobile Karyawan</div>
            <div className="erp-topbar-sub">{filtered.length} akun {selectedBranchId ? `di ${selectedBranchName}` : 'terdaftar'}</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, color: 'var(--text-faint)' }} />
              <input className="erp-input" style={{ paddingLeft: 32, width: 260 }} value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari NIK, nama, HP, device..." />
            </div>
            <button className="erp-btn erp-btn-icon" title="Refresh" onClick={() => { setLoading(true); load(); }}>
              <RotateCcw size={16} />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="erp-scroll" style={{ flex: 1 }}>
          <div className="erp-card">
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>No</th>
                  <th>NIK / Nama</th>
                  <th>No. HP</th>
                  <th>Role & Wilayah</th>
                  <th>Device / OS</th>
                  <th>App Ver</th>
                  <th>Login Terakhir</th>
                  <th>Gagal</th>
                  <th>Status</th>
                  <th style={{ width: 180, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                        <Smartphone size={40} style={{ opacity: 0.1, marginBottom: 12 }} />
                        <p>Tidak ada data login mobile.</p>
                      </div>
                    </td>
                  </tr>
                ) : paged.map((item, idx) => {
                  const st = STATUS_MAP[item.status] || STATUS_MAP[1];
                  const lockedMinutes = item.locked_until ? Math.ceil((new Date(item.locked_until).getTime() - Date.now()) / 60000) : 0;
                  const isLocked = lockedMinutes > 0;
                  const emp = nikToEmployee[item.nik];
                  return (
                    <tr key={item.id}>
                      <td style={{ textAlign: 'center', color: 'var(--text-faint)', fontSize: 11 }}>{(page - 1) * perPage + idx + 1}</td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          <span style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 12 }}>{item.nik}</span>
                          {emp && <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>{emp.name}</span>}
                          {emp && (() => {
                            const path = getEmpBranchPath(emp);
                            return path ? <span style={{ fontSize: 9, color: '#8b5cf6', fontWeight: 500 }}>{path}</span> : null;
                          })()}
                          {isLocked && (
                            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: 'var(--danger)' }}
                                title="Terlalu banyak salah password. Terbuka sendiri setelah waktunya habis.">
                                <Shield size={12} /> Terkunci {lockedMinutes} menit lagi
                              </span>
                              {canUpdate && <button className="erp-btn erp-btn-sm erp-btn-primary" style={{ whiteSpace: 'nowrap' }} onClick={() => handleUnlock(item)}><Unlock size={13} /> Buka kunci</button>}
                            </div>
                          )}
                        </div>
                      </td>
                      <td><span style={{ fontSize: 12 }}>{item.phone || '-'}</span></td>
                      <td>
                        <button className="erp-btn erp-btn-sm" title={canUpdate ? 'Atur role dan wilayah' : 'Lihat role dan wilayah'} aria-label={`Role dan wilayah ${item.nik}`}
                          style={{ height: 'auto', minHeight: 32, whiteSpace: 'normal', textAlign: 'left' }} onClick={() => setAccessOf(item)}>
                          <MapPin size={13} style={{ flexShrink: 0 }} />
                          <span>
                            {item.group_name || 'Tanpa role'}
                            {item.extra_branch_count > 0 && <span style={{ display: 'block', fontSize: 11, color: 'var(--text-sub)' }}>+{item.extra_branch_count} cabang tambahan</span>}
                          </span>
                        </button>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          <span style={{ fontSize: 11, fontWeight: 600 }}>{item.os_name || '-'}</span>
                          <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>{item.os_version || ''} {item.device_id ? `• ${item.device_id.substring(0, 12)}...` : ''}</span>
                        </div>
                      </td>
                      <td><span style={{ fontSize: 11, fontFamily: 'monospace' }}>{item.app_version || '-'}</span></td>
                      <td><span style={{ fontSize: 11 }}>{formatDate(item.last_login_at)}</span></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          {item.login_fail > 0 && <span style={{ fontSize: 11, fontWeight: 700, color: item.login_fail >= 5 ? '#dc2626' : '#f59e0b' }}>{item.login_fail}x</span>}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: st.bg, color: st.color, border: `1px solid ${st.color}20` }}>
                          {st.label}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                          {canUpdate && <button className="erp-btn erp-btn-icon" title="Edit" onClick={() => openEdit(item)}><Edit3 size={13} /></button>}
                          {canUpdate && <button className="erp-btn erp-btn-icon" title="Reset Password" onClick={() => { setShowResetPw(item); setNewPassword(''); }}><Key size={13} /></button>}
                          {canUpdate && item.login_fail > 0 && <button className="erp-btn erp-btn-icon" title={`Reset Login Attempt (${item.login_fail}x gagal)`} style={{ color: '#8b5cf6' }} onClick={() => handleResetAttempts(item)}><RotateCcw size={13} /></button>}
                          {canUpdate && <button className="erp-btn erp-btn-icon" title={item.status === 1 ? 'Nonaktifkan' : 'Aktifkan'} style={{ color: item.status === 1 ? '#dc2626' : '#16a34a' }} onClick={() => handleToggleStatus(item)}>
                            {item.status === 1 ? <PowerOff size={13} /> : <Power size={13} />}
                          </button>}
                          {canDelete && <button className="erp-btn erp-btn-icon" title="Hapus" style={{ color: 'var(--danger)' }} onClick={() => setShowConfirmDelete(item)}><Trash2 size={13} /></button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination */}
            {filtered.length > 0 && (
              <div style={{ position: 'sticky', bottom: 0, background: 'white', borderTop: '1px solid #e2e8f0', padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 12, color: '#64748b' }}>
                    {(page - 1) * perPage + 1}-{Math.min(page * perPage, filtered.length)} dari {filtered.length}
                  </span>
                  <select value={perPage} onChange={e => setPerPage(Number(e.target.value))} style={{ padding: '4px 8px', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 12, background: 'white' }}>
                    <option value={20}>20</option><option value={50}>50</option><option value={100}>100</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: '6px 10px', border: '1px solid #e2e8f0', borderRadius: 6, background: page === 1 ? '#f8fafc' : 'white', color: page === 1 ? '#cbd5e1' : '#334155', cursor: page === 1 ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 600 }}>
                    <ChevronLeft size={14} />
                  </button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pNum: number;
                    if (totalPages <= 5) pNum = i + 1;
                    else if (page <= 3) pNum = i + 1;
                    else if (page >= totalPages - 2) pNum = totalPages - 4 + i;
                    else pNum = page - 2 + i;
                    return (
                      <button key={pNum} onClick={() => setPage(pNum)} style={{ width: 32, height: 32, border: page === pNum ? '1px solid #3b82f6' : '1px solid #e2e8f0', borderRadius: 6, background: page === pNum ? '#3b82f6' : 'white', color: page === pNum ? 'white' : '#334155', cursor: 'pointer', fontSize: 12, fontWeight: page === pNum ? 700 : 500 }}>
                        {pNum}
                      </button>
                    );
                  })}
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ padding: '6px 10px', border: '1px solid #e2e8f0', borderRadius: 6, background: page === totalPages ? '#f8fafc' : 'white', color: page === totalPages ? '#cbd5e1' : '#334155', cursor: page === totalPages ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 600 }}>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="erp-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-modal" style={{ maxWidth: 460 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">Edit Login Mobile</span>
              <button className="erp-btn erp-btn-icon" onClick={() => setShowForm(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="erp-field">
                  <label className="erp-label">NIK Karyawan *</label>
                  <input className="erp-input" required placeholder="NIK karyawan" value={form.nik} onChange={e => setForm({ ...form, nik: e.target.value })} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">No. HP</label>
                  <input className="erp-input" placeholder="08xxxxxxxxxx" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
                {editing && (
                  <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)', fontSize: 12, color: 'var(--text-sub)' }}>
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>Info Device Terakhir:</div>
                    <div>OS: {editing.os_name || '-'} {editing.os_version || ''}</div>
                    <div>App: {editing.app_version || '-'}</div>
                    <div>Login: {formatDate(editing.last_login_at)}</div>
                  </div>
                )}
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving} style={{ minWidth: 120 }}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {accessOf && (
        <AccessDrawer key={accessOf.id} loginId={accessOf.id} nik={accessOf.nik} canUpdate={canUpdate} onClose={() => setAccessOf(null)}
          onSaved={(name) => { setAccessOf(null); showToast(`Role dan wilayah ${name} disimpan. Berlaku saat aplikasinya memuat data lagi.`); load(); }} />
      )}

      {/* Reset Password Modal */}
      {showResetPw && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowResetPw(null)}>
          <div style={{ background: 'white', borderRadius: 12, padding: 24, width: 380, margin: 'auto' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Reset Password</h3>
            <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 16 }}>NIK: <b>{showResetPw.nik}</b></p>
            <div className="erp-field" style={{ marginBottom: 16 }}>
              <label className="erp-label">Password Baru</label>
              <input className="erp-input" type="password" placeholder="Min. 6 karakter" value={newPassword} onChange={e => setNewPassword(e.target.value)} autoFocus />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="erp-btn" onClick={() => setShowResetPw(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleResetPassword}>Reset Password</button>
            </div>
          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      {showConfirmDelete && (
        <div className="erp-overlay" onClick={e => e.target === e.currentTarget && setShowConfirmDelete(null)}>
          <div style={{ background: 'white', borderRadius: 12, padding: 24, width: 380, margin: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Trash2 size={18} color="#dc2626" />
              </div>
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0 }}>Hapus Akun Mobile</h3>
                <p style={{ fontSize: 11, color: 'var(--text-sub)', margin: 0 }}>NIK: <b>{showConfirmDelete.nik}</b> {nikToEmployee[showConfirmDelete.nik] ? `— ${nikToEmployee[showConfirmDelete.nik].name}` : ''}</p>
              </div>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 16 }}>Akun mobile ini akan dihapus permanen. Lanjutkan?</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="erp-btn" onClick={() => setShowConfirmDelete(null)}>Batal</button>
              <button className="erp-btn" style={{ background: '#dc2626', color: 'white', border: 'none' }} onClick={() => handleDelete(showConfirmDelete)}>Hapus</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
