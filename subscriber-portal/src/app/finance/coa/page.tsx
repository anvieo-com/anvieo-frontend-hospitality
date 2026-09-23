'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import ReactDOM from 'react-dom';
import {
  Plus, Search, Edit, Trash2, Save, X, ChevronRight, ChevronDown,
  BookOpen, Loader2, CheckCircle, AlertCircle, Layers,
  FolderPlus, Hash, Type
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface COA {
  id: string; code: string; name: string; account_type: string; account_sub_type: string;
  parent_id: string | null; is_header: boolean; is_active: boolean; is_system: boolean;
  is_auto_generated: boolean; normal_balance: string; level: number; sort_order: number;
  is_postable: boolean; is_cash_bank: boolean; is_tax_account: boolean; is_reconcilable: boolean;
  branch_id: string | null; mitra_id: string | null; entity_type: string | null; entity_name: string | null;
  child_count?: number; transaction_count?: number; children?: COA[];
}

const TYPE_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  asset: { bg: '#eff6ff', color: '#2563eb', label: 'Aset' },
  liability: { bg: '#fef2f2', color: '#dc2626', label: 'Kewajiban' },
  equity: { bg: '#f5f3ff', color: '#7c3aed', label: 'Ekuitas' },
  revenue: { bg: '#f0fdf4', color: '#16a34a', label: 'Pendapatan' },
  expense: { bg: '#fffbeb', color: '#d97706', label: 'Beban' },
  cogs: { bg: '#fdf2f8', color: '#db2777', label: 'HPP' },
};

const emptyForm = {
  code: '', name: '', account_type: 'asset', parent_id: '', is_header: false,
  is_active: true, is_postable: false, is_cash_bank: false, is_tax_account: false,
  is_reconcilable: false, normal_balance: 'debit', description: '', level: 1,
};

export default function COAPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/finance/coa');
  const [items, setItems] = useState<COA[]>([]);
  const [tree, setTree] = useState<COA[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [parentSearch, setParentSearch] = useState('');
  const [showParentDropdown, setShowParentDropdown] = useState(false);
  const parentDropdownRef = useRef<HTMLDivElement>(null);
  const parentTriggerRef = useRef<HTMLDivElement>(null);
  const [parentDropdownCoords, setParentDropdownCoords] = useState({ top: 0, left: 0, width: 0 });
  const [codeLoading, setCodeLoading] = useState(false);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterType) params.set('account_type', filterType);
      if (search) params.set('search', search);
      const query = params.toString() ? `?${params}` : '';
      const res = await api.get(`/finance/coa${query}`);
      const data = res.success ? (res.data || []) : [];
      setItems(data);
      setTree(buildTree(data));
    } catch {} finally { setLoading(false); }
  }, [filterType, search]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (parentDropdownRef.current && !parentDropdownRef.current.contains(e.target as Node)) {
        setShowParentDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (showParentDropdown && parentTriggerRef.current) {
      const rect = parentTriggerRef.current.getBoundingClientRect();
      setParentDropdownCoords({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
      });
    }
  }, [showParentDropdown]);

  const buildTree = (list: COA[]): COA[] => {
    const map: Record<string, COA> = {};
    const roots: COA[] = [];
    list.forEach(item => { map[item.id] = { ...item, children: [] }; });
    list.forEach(item => {
      if (item.parent_id && map[item.parent_id]) {
        map[item.parent_id].children!.push(map[item.id]);
      } else {
        roots.push(map[item.id]);
      }
    });
    return roots;
  };

  const flattenForParentSelect = (nodes: COA[], depth = 0): { id: string; code: string; name: string; level: number; indent: string }[] => {
    const result: { id: string; code: string; name: string; level: number; indent: string }[] = [];
    for (const node of nodes) {
      result.push({ id: node.id, code: node.code, name: node.name, level: depth, indent: '\u00A0\u00A0'.repeat(depth) });
      if (node.children && node.children.length > 0) {
        result.push(...flattenForParentSelect(node.children, depth + 1));
      }
    }
    return result;
  };

  const flatParents = flattenForParentSelect(tree);
  const filteredParents = flatParents.filter(p =>
    p.code.toLowerCase().includes(parentSearch.toLowerCase()) ||
    p.name.toLowerCase().includes(parentSearch.toLowerCase())
  );

  const toggleExpand = (id: string) => {
    const next = new Set(expanded);
    next.has(id) ? next.delete(id) : next.add(id);
    setExpanded(next);
  };

  const expandAll = () => {
    const allIds = new Set<string>();
    const collect = (nodes: COA[]) => { nodes.forEach(n => { allIds.add(n.id); if (n.children) collect(n.children); }); };
    collect(tree);
    setExpanded(allIds);
  };

  const collapseAll = () => setExpanded(new Set());

  const fetchNextCode = async (parentId: string | null) => {
    setCodeLoading(true);
    try {
      const params = parentId ? `?parent_id=${parentId}` : '';
      const res = await api.get(`/finance/coa/next-code${params}`);
      if (res.success && res.data) {
        setForm((prev: any) => ({
          ...prev,
          code: res.data.next_code,
          level: res.data.level,
          account_type: res.data.account_type || prev.account_type,
          normal_balance: res.data.normal_balance || prev.normal_balance,
          is_header: res.data.level < 4,
          is_postable: res.data.level >= 4,
        }));
      }
    } catch {} finally { setCodeLoading(false); }
  };

  const openCreateModal = (parentId: string | null = null) => {
    setEditId(null);
    setForm({ ...emptyForm, parent_id: parentId || '', is_header: !parentId, is_postable: !!parentId });
    setParentSearch('');
    setShowModal(true);
    fetchNextCode(parentId);
  };

  const openEditModal = (item: COA) => {
    setEditId(item.id);
    setForm({
      code: item.code, name: item.name, account_type: item.account_type,
      parent_id: item.parent_id || '', is_header: item.is_header, is_active: item.is_active,
      is_postable: item.is_postable, is_cash_bank: item.is_cash_bank,
      is_tax_account: item.is_tax_account, is_reconcilable: item.is_reconcilable,
      normal_balance: item.normal_balance || 'debit', description: '', level: item.level,
    });
    setParentSearch('');
    setShowModal(true);
  };

  const handleParentChange = (parentId: string) => {
    setForm((prev: any) => ({ ...prev, parent_id: parentId }));
    setShowParentDropdown(false);
    setParentSearch('');
    fetchNextCode(parentId || null);
  };

  const handleSave = async () => {
    if (!form.code || !form.name) { notify('Kode dan Nama wajib diisi', false); return; }
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.parent_id) delete payload.parent_id;
      delete payload.level;
      if (editId) await api.put(`/finance/coa/${editId}`, payload);
      else await api.post('/finance/coa', payload);
      setShowModal(false); setEditId(null); setForm({ ...emptyForm }); fetchData();
      notify(editId ? 'Berhasil diupdate' : 'Berhasil ditambahkan');
    } catch (e: any) { notify(e?.message || 'Gagal', false); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus akun "${name}"?\n\nAkun yang memiliki transaksi atau sub-akun tidak dapat dihapus.`)) return;
    try {
      await api.delete(`/finance/coa/${id}`);
      fetchData();
      notify('Berhasil dihapus');
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus — akun mungkin masih memiliki transaksi atau sub-akun', false);
    }
  };

  const handleSeed = async () => {
    try {
      const res = await api.post('/finance/coa/seed');
      notify(res.message || 'Seed berhasil');
      fetchData();
    } catch (e: any) { notify(e?.message || 'Gagal seed', false); }
  };

  const selectedParent = form.parent_id ? flatParents.find(p => p.id === form.parent_id) : null;

  const renderTreeItem = (item: COA, depth = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expanded.has(item.id);
    const tc = TYPE_COLORS[item.account_type] || TYPE_COLORS.asset;
    const hasTxn = (item.transaction_count || 0) > 0;
    const hasChild = (item.child_count || 0) > 0;
    const canDeleteThis = canDelete && !hasTxn && !hasChild;

    return (
      <React.Fragment key={item.id}>
        <tr style={{ background: depth === 0 ? '#f8fafc' : 'white' }}>
          <td style={{ padding: '6px 10px', paddingLeft: 16 + depth * 28 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {hasChildren ? (
                <button onClick={() => toggleExpand(item.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                  {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </button>
              ) : <div style={{ width: 18 }} />}
              <span style={{ fontFamily: 'monospace', fontWeight: item.is_header ? 800 : 600, fontSize: 12, color: '#2563eb' }}>{item.code}</span>
            </div>
          </td>
          <td style={{ padding: '6px 10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: item.is_header ? 700 : 500, fontSize: 12 }}>{item.name}</span>
              {item.is_header && <span style={{ fontSize: 9, background: '#e0e7ff', color: '#4338ca', padding: '1px 5px', borderRadius: 3, fontWeight: 600 }}>HDR</span>}
              {item.is_postable && <span style={{ fontSize: 9, background: '#dbeafe', color: '#2563eb', padding: '1px 5px', borderRadius: 3, fontWeight: 600 }}>POST</span>}
              {hasTxn && <span style={{ fontSize: 9, background: '#fef3c7', color: '#d97706', padding: '1px 5px', borderRadius: 3, fontWeight: 600 }}>{item.transaction_count} txn</span>}
            </div>
          </td>
          <td style={{ padding: '6px 10px', textAlign: 'center' }}>
            <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: tc.bg, color: tc.color }}>{tc.label}</span>
          </td>
          <td style={{ padding: '6px 10px', textAlign: 'center', fontSize: 11 }}>{item.level || '-'}</td>
          <td style={{ padding: '6px 10px', textAlign: 'center', fontSize: 11, fontFamily: 'monospace' }}>{item.normal_balance === 'debit' ? 'Dr' : item.normal_balance === 'credit' ? 'Cr' : '-'}</td>
          <td style={{ padding: '6px 10px', textAlign: 'center' }}>
            <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: item.is_active ? '#dcfce7' : '#fee2e2', color: item.is_active ? '#16a34a' : '#dc2626' }}>{item.is_active ? 'Aktif' : 'Non'}</span>
          </td>
          <td style={{ padding: '6px 10px', textAlign: 'center' }}>
            <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
              {canUpdate && (
                <button className="erp-btn-icon" title="Edit" onClick={() => openEditModal(item)}>
                  <Edit size={12} />
                </button>
              )}
              {canDeleteThis && (
                <button className="erp-btn-icon" title="Hapus" onClick={() => handleDelete(item.id, item.name)}>
                  <Trash2 size={12} color="var(--danger)" />
                </button>
              )}
              {canDelete && hasTxn && (
                <button className="erp-btn-icon" title={`Tidak bisa hapus: ${item.transaction_count} transaksi di jurnal`} style={{ opacity: 0.3, cursor: 'not-allowed' }}>
                  <Trash2 size={12} color="var(--text-faint)" />
                </button>
              )}
            </div>
          </td>
        </tr>

        {isExpanded && hasChildren && item.children!.map(child => renderTreeItem(child, depth + 1))}

        {canCreate && (
          <tr>
            <td colSpan={7} style={{ padding: '2px 10px', paddingLeft: 16 + (depth + 1) * 28, background: isExpanded ? '#fafbfc' : 'transparent' }}>
              <button
                onClick={() => openCreateModal(item.id)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  background: 'none', border: '1px dashed #cbd5e1', borderRadius: 6,
                  padding: '3px 10px', fontSize: 11, color: '#94a3b8', cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#2563eb'; e.currentTarget.style.color = '#2563eb'; e.currentTarget.style.background = '#eff6ff'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'none'; }}
              >
                <FolderPlus size={11} /> Tambah sub
              </button>
            </td>
          </tr>
        )}
      </React.Fragment>
    );
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat COA..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Chart of Accounts (COA)</div>
          <div className="erp-topbar-sub">Daftar akun keuangan</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {items.length === 0 && canCreate && (
            <button className="erp-btn" onClick={handleSeed} style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' }}>
              <Layers size={14} /> Seed Default COA
            </button>
          )}
          <button className="erp-btn" onClick={expandAll} style={{ fontSize: 11 }}>Expand All</button>
          <button className="erp-btn" onClick={collapseAll} style={{ fontSize: 11 }}>Collapse</button>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => openCreateModal(null)}>
              <Plus size={14} /> Tambah Akun Utama
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
            <input className="erp-input" style={{ paddingLeft: 30, fontSize: 12 }} placeholder="Cari kode/nama akun..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="erp-select" style={{ width: 160 }} value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="">Semua Tipe</option>
            {Object.entries(TYPE_COLORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 130 }}>Kode</th>
                <th>Nama Akun</th>
                <th style={{ textAlign: 'center', width: 100 }}>Tipe</th>
                <th style={{ textAlign: 'center', width: 50 }}>Lvl</th>
                <th style={{ textAlign: 'center', width: 60 }}>Normal</th>
                <th style={{ textAlign: 'center', width: 70 }}>Status</th>
                <th style={{ textAlign: 'center', width: 80 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <BookOpen size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada akun. Klik &quot;Seed Default COA&quot; untuk membuat akun default.</p>
                </td></tr>
              ) : tree.map(item => renderTreeItem(item))}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>
            Total: {items.length} akun
          </div>
        </div>
      </div>

      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">
                {editId ? 'Edit Akun' : form.parent_id ? 'Tambah Sub-Akun' : 'Tambah Akun Utama'}
              </span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">
                    <Hash size={11} style={{ display: 'inline', marginRight: 4 }} />
                    Kode Akun * {codeLoading && <Loader2 size={10} className="erp-spin" style={{ marginLeft: 4 }} />}
                  </label>
                  <input
                    className="erp-input"
                    value={form.code}
                    onChange={e => setForm({ ...form, code: e.target.value })}
                    placeholder="1000"
                    style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 14 }}
                  />
                  <span style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2 }}>
                    Auto-generated, bisa diedit. Format: 1000, 1100, 1101, dst.
                  </span>
                </div>
                <div className="erp-field">
                  <label className="erp-label"><Type size={11} style={{ display: 'inline', marginRight: 4 }} /> Nama Akun *</label>
                  <input className="erp-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Kas Utama" />
                </div>
              </div>

              <div className="erp-field" style={{ marginTop: 12, position: 'relative' }} ref={parentDropdownRef}>
                <label className="erp-label">Akun Induk</label>
                <div
                  ref={parentTriggerRef}
                  className="erp-input"
                  style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                  onClick={() => setShowParentDropdown(!showParentDropdown)}
                >
                  {selectedParent ? (
                    <span><span style={{ fontFamily: 'monospace', color: '#2563eb', marginRight: 6 }}>{selectedParent.code}</span>{selectedParent.name}</span>
                  ) : <span style={{ color: 'var(--text-faint)' }}>-- Tidak Ada (Level Atas) --</span>}
                  <ChevronDown size={14} />
                </div>

                {showParentDropdown && typeof document !== 'undefined' && ReactDOM.createPortal(
                  <>
                    <div
                      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10049 }}
                      onClick={() => setShowParentDropdown(false)}
                    />
                    <div
                      style={{
                        position: 'fixed',
                        top: parentDropdownCoords.top,
                        left: parentDropdownCoords.left,
                        width: parentDropdownCoords.width,
                        zIndex: 10050,
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                        display: 'flex',
                        flexDirection: 'column',
                        maxHeight: 320,
                        overflow: 'hidden',
                      }}
                    >
                      <div style={{ padding: '6px 8px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Search size={12} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
                        <input
                          autoFocus
                          placeholder="Cari kode/nama..."
                          value={parentSearch}
                          onChange={e => setParentSearch(e.target.value)}
                          style={{
                            border: 'none', outline: 'none', background: 'transparent',
                            fontSize: 11, flex: 1, color: 'var(--text-main)',
                          }}
                        />
                      </div>
                      <div style={{ overflowY: 'auto', flex: 1 }}>
                        <div
                          style={{ padding: '6px 12px', fontSize: 12, cursor: 'pointer', color: 'var(--text-sub)', borderBottom: '1px solid var(--border)' }}
                          onClick={() => handleParentChange('')}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          -- Tidak Ada (Level Atas) --
                        </div>
                        {filteredParents.length === 0 ? (
                          <div style={{ padding: 12, textAlign: 'center', fontSize: 12, color: 'var(--text-faint)' }}>Tidak ditemukan</div>
                        ) : filteredParents.map(p => (
                          <div
                            key={p.id}
                            style={{
                              padding: '6px 12px',
                              fontSize: 12,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              background: form.parent_id === p.id ? 'var(--brand-light)' : 'transparent',
                              color: form.parent_id === p.id ? 'var(--brand)' : 'var(--text-main)',
                            }}
                            onClick={() => handleParentChange(p.id)}
                            onMouseEnter={e => { if (form.parent_id !== p.id) e.currentTarget.style.background = 'var(--surface-hover)'; }}
                            onMouseLeave={e => { if (form.parent_id !== p.id) e.currentTarget.style.background = 'transparent'; }}
                          >
                            <span style={{ fontFamily: 'monospace', color: '#2563eb', marginRight: 8, fontSize: 11 }}>{p.code}</span>
                            <span>{p.indent}{p.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>,
                  document.body
                )}
              </div>

              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Tipe *</label>
                  <select className="erp-select" value={form.account_type} onChange={e => setForm({ ...form, account_type: e.target.value })}>
                    {Object.entries(TYPE_COLORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Normal Balance</label>
                  <select className="erp-select" value={form.normal_balance} onChange={e => setForm({ ...form, normal_balance: e.target.value })}>
                    <option value="debit">Debit</option><option value="credit">Credit</option>
                  </select>
                </div>
              </div>

              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 14, padding: '12px 16px', background: '#f8fafc', borderRadius: 8, border: '1px solid var(--border)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_header} onChange={e => setForm({ ...form, is_header: e.target.checked, is_postable: !e.target.checked })} />
                  <strong>Header</strong> <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>(Punya Sub-Akun)</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_postable} onChange={e => setForm({ ...form, is_postable: e.target.checked, is_header: !e.target.checked })} />
                  <strong>Postable</strong> <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>(Bisa ditransaksi)</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_cash_bank} onChange={e => setForm({ ...form, is_cash_bank: e.target.checked })} />
                  Kas/Bank
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_tax_account} onChange={e => setForm({ ...form, is_tax_account: e.target.checked })} />
                  Akun Pajak
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_reconcilable} onChange={e => setForm({ ...form, is_reconcilable: e.target.checked })} />
                  Rekonsiliasi
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Aktif
                </label>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
