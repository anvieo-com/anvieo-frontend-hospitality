'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  RefreshCw, Plus, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Layers, Sparkles, Building2,
  ShieldCheck, ArrowUpDown, ChevronLeft, ChevronRight, CreditCard
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

// ── Interfaces ──────────────────────────────────────────────────
interface CityLedgerTypeItem {
  id: string;
  alias: string;
  name: string;
  description: string;
  is_active: boolean;
  accounts_count: number;
  created_at?: string;
  updated_at?: string;
}

const PAGE_SIZE = 15;

export default function RemergePayRecCityLedgerPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Data States
  const [types, setTypes] = useState<CityLedgerTypeItem[]>([]);
  const [totalAccountsCount, setTotalAccountsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortField, setSortField] = useState<'alias' | 'name' | 'accounts_count'>('alias');
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);

  // Modal State: Add / Edit Type
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [editingType, setEditingType] = useState<CityLedgerTypeItem | null>(null);
  const [typeForm, setTypeForm] = useState({
    alias: '',
    name: '',
    description: '',
    is_active: true
  });
  const [savingType, setSavingType] = useState(false);

  // Modal State: Delete Confirmation
  const [deleteTarget, setDeleteTarget] = useState<CityLedgerTypeItem | null>(null);
  const [deletingType, setDeletingType] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  // ── Fetch Functions ───────────────────────────────────────────
  const fetchTypes = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/city-ledger-types?limit=100');
      if (res && res.ok && Array.isArray(res.data)) {
        setTypes(res.data);
      } else if (Array.isArray(res)) {
        setTypes(res);
      }
    } catch (err: any) {
      console.error('Fetch City Ledger Types error:', err);
      notify(apiErrorMessage(err, 'Gagal memuat master City Ledger Types'), false);
    }
  }, []);

  const fetchAccountsCount = useCallback(async () => {
    try {
      const res = await api.get('/hotel-config/city-ledger-accounts?limit=100');
      const list = (res && res.ok && Array.isArray(res.data)) ? res.data : Array.isArray(res) ? res : [];
      setTotalAccountsCount(list.length);
    } catch {
      // Non-blocking
    }
  }, []);

  const reloadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchTypes(), fetchAccountsCount()]);
    setLoading(false);
  }, [fetchTypes, fetchAccountsCount]);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  // ── Baseline Seed Handler ──────────────────────────────────────
  const handleSeedBaseline = async () => {
    setLoading(true);
    try {
      const res = await api.post('/hotel-config/city-ledger-types/seed', {});
      notify(apiErrorMessage(res, 'Baseline City Ledger types berhasil diinisialisasi!'));
      await reloadAll();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menginisialisasi baseline'), false);
    } finally {
      setLoading(false);
    }
  };

  // ── Type Form Modal Handlers ──────────────────────────────────
  const handleOpenAddType = () => {
    setEditingType(null);
    setTypeForm({
      alias: '',
      name: '',
      description: '',
      is_active: true
    });
    setShowTypeModal(true);
  };

  const handleOpenEditType = (item: CityLedgerTypeItem) => {
    setEditingType(item);
    setTypeForm({
      alias: item.alias,
      name: item.name,
      description: item.description || '',
      is_active: item.is_active
    });
    setShowTypeModal(true);
  };

  const handleSaveType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typeForm.alias.trim() || !typeForm.name.trim()) {
      notify('Alias dan Nama Tipe wajib diisi!', false);
      return;
    }

    setSavingType(true);
    try {
      if (editingType) {
        await api.put(`/hotel-config/city-ledger-types/${editingType.id}`, typeForm);
        notify(`Tipe City Ledger "${typeForm.name}" berhasil diperbarui.`);
      } else {
        await api.post('/hotel-config/city-ledger-types', typeForm);
        notify(`Tipe City Ledger "${typeForm.name}" berhasil ditambahkan.`);
      }
      setShowTypeModal(false);
      await fetchTypes();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menyimpan tipe City Ledger'), false);
    } finally {
      setSavingType(false);
    }
  };

  // ── Delete Type Handler with Relation Check ───────────────────
  const handleDeleteType = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.accounts_count > 0) {
      notify(
        `Tipe "${deleteTarget.name}" tidak dapat dihapus karena masih terikat pada ${deleteTarget.accounts_count} akun City Ledger aktif. Silakan non-aktifkan tipe ini.`,
        false
      );
      setDeleteTarget(null);
      return;
    }

    setDeletingType(true);
    try {
      await api.delete(`/hotel-config/city-ledger-types/${deleteTarget.id}`);
      notify(`Tipe City Ledger "${deleteTarget.name}" (${deleteTarget.alias}) berhasil dihapus.`);
      setDeleteTarget(null);
      await fetchTypes();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menghapus tipe City Ledger'), false);
    } finally {
      setDeletingType(false);
    }
  };

  // ── Filtered & Sorted Types ───────────────────────────────────
  const filteredTypes = useMemo(() => {
    let result = [...types];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        t => t.name.toLowerCase().includes(q) || t.alias.toLowerCase().includes(q) || (t.description && t.description.toLowerCase().includes(q))
      );
    }

    if (statusFilter === 'ACTIVE') {
      result = result.filter(t => t.is_active);
    } else if (statusFilter === 'INACTIVE') {
      result = result.filter(t => !t.is_active);
    }

    result.sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });

    return result;
  }, [types, searchQuery, statusFilter, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredTypes.length / PAGE_SIZE));
  const paginatedTypes = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredTypes.slice(start, start + PAGE_SIZE);
  }, [filteredTypes, currentPage]);

  const handleToggleSort = (field: 'alias' | 'name' | 'accounts_count') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="erp-page" style={{ height: '100vh', maxHeight: '100vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <LoadingOverlay loading={loading} text="Memuat master City Ledger Types..." />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            borderRadius: 8,
            boxShadow: '0 4px 14px rgba(0,0,0,0.18)'
          }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span style={{ fontSize: 13, fontWeight: 500 }}>{toast.msg}</span>
        </div>
      )}

      {/* ── 1. Header (Sticky Top, Zero Margin) ─────────────────── */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          marginTop: 0,
          margin: 0,
          zIndex: 40,
          flexShrink: 0,
          background: 'var(--surface)'
        }}
      >
        <div className="erp-topbar" style={{ margin: 0, height: 60, borderBottom: '1px solid var(--border)', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building2 size={18} color="var(--brand)" />
              <span>City Ledger Types (Account Type)</span>
              <span className="chip chip-purple" style={{ fontSize: 10, padding: '2px 8px' }}>Direct Billing</span>
            </div>
            <div className="erp-topbar-sub" style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
              Master klasifikasi akun City Ledger &amp; Direct Billing (Corporate, Travel Agent, OTA).
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button className="erp-btn erp-btn-icon" onClick={reloadAll} title="Muat Ulang Data">
              <RefreshCw size={15} />
            </button>
            <button className="erp-btn erp-btn-icon" onClick={handleSeedBaseline} title="Inisialisasi Ulang Baseline Kategori City Ledger">
              <Sparkles size={15} />
            </button>
            <button className="erp-btn erp-btn-primary" onClick={handleOpenAddType}>
              <Plus size={14} /> Tambah City Ledger Type
            </button>
          </div>
        </div>
      </header>

      {/* ── 2. Content Area (Flex 1, Flush to Bottom, Zero Margin Top on Nav) ─────────────────────────── */}
      <div
        className="erp-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: '12px 20px 0'
        }}
      >
        {/* KPI Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 10, flexShrink: 0 }}>
          <div className="erp-card" style={{ padding: '10px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Total City Ledger Types
              </span>
              <Layers size={15} color="var(--brand)" />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)', marginTop: 2 }}>
              {types.length} Kategori
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>
              {types.filter(t => t.is_active).length} Aktif &middot; {types.filter(t => !t.is_active).length} Non-Aktif
            </div>
          </div>

          <div className="erp-card" style={{ padding: '10px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Akun Direct Billing Terhubung
              </span>
              <Building2 size={15} color="#10b981" />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main)', marginTop: 2 }}>
              {totalAccountsCount} Akun
            </div>
            <div style={{ fontSize: 10.5, color: '#10b981', marginTop: 2, fontWeight: 600 }}>
              Perusahaan, OTA &amp; Travel Agents
            </div>
          </div>

          <div className="erp-card" style={{ padding: '10px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Status Klasifikasi
              </span>
              <CreditCard size={15} color="#8b5cf6" />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#8b5cf6', marginTop: 2 }}>
              Active
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 2, fontWeight: 500 }}>
              Tersedia di Front Desk &amp; Kasir
            </div>
          </div>

          <div className="erp-card" style={{ padding: '10px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>
                Integrasi Keuangan
              </span>
              <ShieldCheck size={15} color="#f59e0b" />
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: '#f59e0b', marginTop: 2 }}>
              AR Linked
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 2, fontWeight: 500 }}>
              Otomasi Faktur Piutang
            </div>
          </div>
        </div>

        {/* Master City Ledger Types Content Container (Full Height, Flush) */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, gap: 10 }}>
          {/* Search and Filters Bar */}
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
            <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
              <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
              <input
                className="erp-input"
                style={{ paddingLeft: 30, height: 32, fontSize: 12 }}
                placeholder="Cari berdasarkan nama tipe (Corporate, Travel Agent) atau kode alias..."
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <select
              className="erp-select"
              style={{ width: 160, height: 32, fontSize: 12 }}
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">Semua Status</option>
              <option value="ACTIVE">Hanya Aktif</option>
              <option value="INACTIVE">Hanya Non-Aktif</option>
            </select>

            {(searchQuery || statusFilter !== 'ALL') && (
              <button
                className="erp-btn"
                style={{ height: 32, fontSize: 11, padding: '0 10px' }}
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                  setCurrentPage(1);
                }}
              >
                Reset Filter
              </button>
            )}
          </div>

          {/* Primary Table (Flex 1, Full Height, Zero Gap) */}
          <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, margin: 0, overflow: 'hidden' }}>
            <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', flexShrink: 0 }}>
              <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Layers size={14} />
                <span>Daftar Klasifikasi Tipe City Ledger ({filteredTypes.length})</span>
              </div>
              <span className="chip chip-info" style={{ fontSize: 10 }}>
                Master Direct Billing AR
              </span>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', overflowX: 'auto', minHeight: 0 }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 140, cursor: 'pointer', position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }} onClick={() => handleToggleSort('alias')}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>Kode Alias</span>
                        <ArrowUpDown size={12} style={{ opacity: sortField === 'alias' ? 1 : 0.4 }} />
                      </div>
                    </th>
                    <th style={{ minWidth: 240, cursor: 'pointer', position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }} onClick={() => handleToggleSort('name')}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>Nama Tipe City Ledger</span>
                        <ArrowUpDown size={12} style={{ opacity: sortField === 'name' ? 1 : 0.4 }} />
                      </div>
                    </th>
                    <th style={{ minWidth: 260, position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }}>Deskripsi / Peruntukan</th>
                    <th style={{ width: 120, textAlign: 'center', cursor: 'pointer', position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }} onClick={() => handleToggleSort('accounts_count')}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                        <span>Akun Terikat</span>
                        <ArrowUpDown size={12} style={{ opacity: sortField === 'accounts_count' ? 1 : 0.4 }} />
                      </div>
                    </th>
                    <th style={{ width: 100, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }}>Status</th>
                    <th style={{ width: 100, textAlign: 'center', position: 'sticky', top: 0, zIndex: 10, background: 'var(--surface)' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTypes.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                        <Building2 size={28} style={{ margin: '0 auto 8px', opacity: 0.3 }} />
                        <div>Belum ada data City Ledger Type yang sesuai.</div>
                        <button className="erp-btn" style={{ marginTop: 10, fontSize: 11 }} onClick={handleSeedBaseline}>
                          Inisialisasi Baseline Default Pabrik
                        </button>
                      </td>
                    </tr>
                  ) : (
                    paginatedTypes.map(item => {
                      const isSelected = selectedRowId === item.id;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedRowId(isSelected ? null : item.id)}
                          style={{
                            background: isSelected ? 'rgba(59, 130, 246, 0.08)' : undefined,
                            cursor: 'pointer'
                          }}
                        >
                          <td>
                            <span
                              style={{
                                fontFamily: 'monospace',
                                fontWeight: 800,
                                fontSize: 12,
                                padding: '2px 8px',
                                borderRadius: 4,
                                background: 'rgba(59, 130, 246, 0.1)',
                                color: 'var(--brand)',
                                border: '1px solid rgba(59, 130, 246, 0.25)'
                              }}
                            >
                              {item.alias}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 13 }}>
                              {item.name}
                            </div>
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                            {item.description || '-'}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span
                              className="chip"
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                background: item.accounts_count > 0 ? 'rgba(16, 185, 129, 0.1)' : 'var(--surface-hover)',
                                color: item.accounts_count > 0 ? '#10b981' : 'var(--text-faint)'
                              }}
                            >
                              {item.accounts_count} Akun
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span className={`chip ${item.is_active ? 'chip-success' : 'chip-warning'}`}>
                              {item.is_active ? 'Aktif' : 'Non-Aktif'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                            <div style={{ display: 'inline-flex', gap: 4 }}>
                              <button
                                className="erp-btn-icon"
                                title="Edit Tipe City Ledger"
                                onClick={() => handleOpenEditType(item)}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                className="erp-btn-icon"
                                title="Hapus Tipe City Ledger"
                                onClick={() => setDeleteTarget(item)}
                                style={{ color: '#ef4444' }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Card Footer & Pagination Sticky at Bottom */}
            <div className="erp-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', position: 'sticky', bottom: 0, zIndex: 10, background: 'var(--surface)', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
              <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                Menampilkan {(currentPage - 1) * PAGE_SIZE + 1} &ndash; {Math.min(currentPage * PAGE_SIZE, filteredTypes.length)} dari {filteredTypes.length} tipe terdaftar
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  className="erp-btn"
                  style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                >
                  <ChevronLeft size={13} /> Prev
                </button>
                <span style={{ fontSize: 11, padding: '0 4px', fontWeight: 600 }}>
                  {currentPage} / {totalPages}
                </span>
                <button
                  className="erp-btn"
                  style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(p => p + 1)}
                >
                  Next <ChevronRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Sticky Flush Bottom Navigation Bar (Zero Margin) ────────── */}
      <footer
        className="erp-footer"
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 40,
          margin: 0,
          marginBottom: 0,
          padding: '8px 20px',
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 11.5,
          color: 'var(--text-sub)',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span>
            Total: <strong style={{ color: 'var(--text-main)', fontWeight: 700 }}>{types.length}</strong> Tipe City Ledger ({types.filter(t => t.is_active).length} Aktif)
          </span>
          <span style={{ color: 'var(--border)' }}>&middot;</span>
          <span>
            <strong style={{ color: '#10b981', fontWeight: 700 }}>{totalAccountsCount}</strong> Akun Rekanan Terhubung
          </span>
          <span style={{ color: 'var(--border)' }}>&middot;</span>
          <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
            Manajemen Akun Lengkap di menu Accounts
          </span>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
          City Ledger Types &middot; Hotel Configuration
        </div>
      </footer>

      {/* ── MODAL: ADD / EDIT CITY LEDGER TYPE ──────────────────── */}
      {mounted && showTypeModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20
          }}
          onClick={() => setShowTypeModal(false)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 520,
              width: '100%',
              zIndex: 100000,
              position: 'relative',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div className="erp-modal-title" style={{ fontWeight: 700, fontSize: 14 }}>
                {editingType ? `Edit City Ledger Type: ${typeForm.name}` : '+ Tambah City Ledger Type Baru'}
              </div>
              <button
                className="erp-btn-icon"
                style={{ width: 28, height: 28 }}
                title="Tutup Formulir"
                onClick={() => setShowTypeModal(false)}
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveType} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="erp-modal-body" style={{ padding: 18, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Kode Alias (Short Code) *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: Corpo, Trave, OTA"
                      value={typeForm.alias}
                      onChange={e => setTypeForm({ ...typeForm, alias: e.target.value })}
                      required
                      style={{ fontFamily: 'monospace', fontWeight: 700 }}
                      maxLength={20}
                    />
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>Maksimal 20 karakter unik</span>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Nama Tipe City Ledger *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: Corporate Accounts, Travel Agents"
                      value={typeForm.name}
                      onChange={e => setTypeForm({ ...typeForm, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi &amp; Ketentuan Penagihan</label>
                  <textarea
                    className="erp-textarea"
                    rows={3}
                    placeholder="Jelaskan peruntukan kelompok akun ini (misal: Tagihan korporasi dengan invoice bulanan, reservasi OTA merchant model)..."
                    value={typeForm.description}
                    onChange={e => setTypeForm({ ...typeForm, description: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <input
                    type="checkbox"
                    id="type_is_active"
                    checked={typeForm.is_active}
                    onChange={e => setTypeForm({ ...typeForm, is_active: e.target.checked })}
                    style={{ cursor: 'pointer' }}
                  />
                  <label htmlFor="type_is_active" style={{ fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                    Status Aktif (Tersedia pada pilihan dropdown pembuatan akun dan modul keuangan)
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: '12px 18px', borderTop: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
                <button type="button" className="erp-btn" onClick={() => setShowTypeModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingType}>
                  {savingType ? 'Menyimpan...' : editingType ? 'Simpan Perubahan' : 'Buat Tipe City Ledger'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ── MODAL: DELETE CONFIRMATION ──────────────────────────── */}
      {mounted && deleteTarget && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            padding: 20
          }}
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="erp-modal"
            style={{
              maxWidth: 440,
              width: '100%',
              borderRadius: 12,
              overflow: 'hidden',
              background: 'var(--surface)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              padding: 20
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
                <Trash2 size={18} />
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>Hapus Tipe City Ledger?</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>Tindakan ini tidak dapat dibatalkan.</div>
              </div>
            </div>

            <div style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 16, lineHeight: 1.5 }}>
              Apakah Anda yakin ingin menghapus tipe <strong>&quot;{deleteTarget.name}&quot;</strong> (<code>{deleteTarget.alias}</code>)?
              {deleteTarget.accounts_count > 0 && (
                <div style={{ marginTop: 8, padding: 8, background: 'rgba(239, 68, 68, 0.08)', borderRadius: 6, color: '#dc2626', fontWeight: 600 }}>
                  Peringatan: Tipe ini memiliki {deleteTarget.accounts_count} akun terikat. Sistem akan menolak penghapusan untuk menjaga integritas transaksi.
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="erp-btn" onClick={() => setDeleteTarget(null)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                style={{ background: '#ef4444', borderColor: '#ef4444', color: '#fff' }}
                disabled={deletingType || deleteTarget.accounts_count > 0}
                onClick={handleDeleteType}
              >
                {deletingType ? 'Menghapus...' : 'Hapus Tipe'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
