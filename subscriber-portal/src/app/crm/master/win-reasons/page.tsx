'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  Trophy, ThumbsDown, Plus, Search, RefreshCw, Trash2, Edit3,
  KanbanSquare, BarChart3, CheckCircle2, XCircle
} from 'lucide-react';

interface ReasonItem {
  id: string;
  name: string;
  description?: string | null;
  created_at?: string | null;
}

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

export default function WinLostReasonsPage() {
  const { can } = useCrmPerm('settings');
  const canCreate = can('create');
  const canUpdate = can('update');
  const canDelete = can('delete');

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [activeTab, setActiveTab] = useState<'win' | 'lost'>('win');
  const [winReasons, setWinReasons] = useState<ReasonItem[]>([]);
  const [lostReasons, setLostReasons] = useState<ReasonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Drawer Form state
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingItem, setEditingItem] = useState<ReasonItem | null>(null);
  const [targetType, setTargetType] = useState<'win' | 'lost'>('win');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<ReasonItem | null>(null);
  const [deleteType, setDeleteType] = useState<'win' | 'lost'>('win');
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [wRes, lRes] = await Promise.all([
        api.get('/crm/masters/win-reasons').catch(() => ({ data: [] })),
        api.get('/crm/masters/lost-reasons').catch(() => ({ data: [] })),
      ]);
      setWinReasons(wRes.data || []);
      setLostReasons(lRes.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat alasan menang/kalah', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const currentList = activeTab === 'win' ? winReasons : lostReasons;

  const filteredItems = useMemo(() => {
    if (!search.trim()) return currentList;
    const q = search.toLowerCase();
    return currentList.filter(
      i => i.name.toLowerCase().includes(q) || (i.description && i.description.toLowerCase().includes(q))
    );
  }, [currentList, search]);

  const openCreateDrawer = (type: 'win' | 'lost') => {
    setEditingItem(null);
    setTargetType(type);
    setFormData({
      name: '',
      description: '',
    });
    setShowDrawer(true);
  };

  const openEditDrawer = (item: ReasonItem, type: 'win' | 'lost') => {
    setEditingItem(item);
    setTargetType(type);
    setFormData({
      name: item.name || '',
      description: item.description || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama alasan wajib diisi', false);
    setSaving(true);
    try {
      const slug = targetType === 'win' ? 'win-reasons' : 'lost-reasons';
      const label = targetType === 'win' ? 'Alasan Menang' : 'Alasan Kalah';
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
      };

      if (editingItem) {
        await api.put(`/crm/masters/${slug}/${editingItem.id}`, payload);
        notify(`${label} berhasil diperbarui`);
      } else {
        await api.post(`/crm/masters/${slug}`, payload);
        notify(`${label} baru berhasil ditambahkan`);
      }
      setShowDrawer(false);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menyimpan data alasan', false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const slug = deleteType === 'win' ? 'win-reasons' : 'lost-reasons';
      await api.delete(`/crm/masters/${slug}/${deleteTarget.id}`);
      notify('Alasan berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus data', false);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat data...'} />

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Alasan Menang / Kalah</div>
          <div className="erp-topbar-sub">Kelola daftar alasan penutupan deal (Won & Lost) untuk analisis peluang & pipeline</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link href="/crm/opportunities/pipeline" className="erp-btn">
            <KanbanSquare size={14} /> Pipeline
          </Link>
          <Link href="/crm/reports/pipeline-analysis" className="erp-btn">
            <BarChart3 size={14} /> Analisis Pipeline
          </Link>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => openCreateDrawer(activeTab)}>
              <Plus size={14} /> Tambah {activeTab === 'win' ? 'Alasan Menang' : 'Alasan Kalah'}
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY METRICS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', border: activeTab === 'win' ? '2px solid #059669' : '1px solid var(--border)' }} onClick={() => setActiveTab('win')}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <Trophy size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>ALASAN MENANG (WON)</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#059669' }}>{winReasons.length}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', border: activeTab === 'lost' ? '2px solid #dc2626' : '1px solid var(--border)' }} onClick={() => setActiveTab('lost')}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <ThumbsDown size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>ALASAN KALAH (LOST)</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#dc2626' }}>{lostReasons.length}</div>
            </div>
          </div>
        </div>

        {/* TABS SWITCHER */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
          <button
            className={`erp-btn ${activeTab === 'win' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('win')}
            style={activeTab === 'win' ? { background: '#059669' } : {}}
          >
            <Trophy size={14} /> Alasan Menang ({winReasons.length})
          </button>
          <button
            className={`erp-btn ${activeTab === 'lost' ? 'erp-btn-primary' : ''}`}
            onClick={() => setActiveTab('lost')}
            style={activeTab === 'lost' ? { background: '#dc2626' } : {}}
          >
            <ThumbsDown size={14} /> Alasan Kalah ({lostReasons.length})
          </button>
        </div>

        {/* SEARCH BAR */}
        <div className="erp-card" style={{ padding: 12, marginBottom: 16, display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8, flex: 1, minWidth: 260, maxWidth: 400 }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-sub)' }} />
              <input
                className="erp-input"
                placeholder={`Cari alasan ${activeTab === 'win' ? 'menang' : 'kalah'}...`}
                style={{ paddingLeft: 32 }}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            {search && (
              <button className="erp-btn" onClick={() => setSearch('')}>Reset</button>
            )}
          </div>
          <button className="erp-btn" onClick={fetchData} title="Refresh Data">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {/* DATA TABLE */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 60, textAlign: 'center' }}>No</th>
                <th>Nama Alasan / Faktor Kunci</th>
                <th>Deskripsi</th>
                <th style={{ width: 140 }}>Dibuat</th>
                <th style={{ width: 110, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 && !loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                    {activeTab === 'win' ? <Trophy size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} /> : <ThumbsDown size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />}
                    Tidak ada data alasan {activeTab === 'win' ? 'menang' : 'kalah'}.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => (
                  <tr key={item.id}>
                    <td style={{ textAlign: 'center', color: 'var(--text-sub)', fontSize: 12 }}>{idx + 1}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {activeTab === 'win' ? (
                          <CheckCircle2 size={15} style={{ color: '#059669' }} />
                        ) : (
                          <XCircle size={15} style={{ color: '#dc2626' }} />
                        )}
                        <span style={{ fontWeight: 700, fontSize: 13 }}>{item.name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-sub)', fontSize: 12 }}>{item.description || '-'}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>{fmtDate(item.created_at)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 4 }}>
                        {canUpdate && (
                          <button
                            className="erp-btn-icon"
                            title="Edit Alasan"
                            onClick={() => openEditDrawer(item, activeTab)}
                          >
                            <Edit3 size={14} style={{ color: '#2563eb' }} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            className="erp-btn-icon"
                            title="Hapus Alasan"
                            onClick={() => {
                              setDeleteTarget(item);
                              setDeleteType(activeTab);
                            }}
                          >
                            <Trash2 size={14} style={{ color: '#dc2626' }} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE / EDIT DRAWER */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={() => !saving && setShowDrawer(false)}>
          <div className="erp-drawer" style={{ width: 440 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div className="erp-drawer-title">
                {editingItem ? `Edit Alasan ${targetType === 'win' ? 'Menang' : 'Kalah'}` : `Tambah Alasan ${targetType === 'win' ? 'Menang' : 'Kalah'} Baru`}
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)} disabled={saving}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {!editingItem && (
                    <div className="erp-field">
                      <label className="erp-label">Kategori Alasan *</label>
                      <select
                        className="erp-select"
                        value={targetType}
                        onChange={e => setTargetType(e.target.value as 'win' | 'lost')}
                      >
                        <option value="win">🏆 Alasan Menang (Closed Won)</option>
                        <option value="lost">❌ Alasan Kalah (Closed Lost)</option>
                      </select>
                    </div>
                  )}

                  <div className="erp-field">
                    <label className="erp-label">Nama Alasan / Faktor Kunci *</label>
                    <input
                      className="erp-input"
                      placeholder={targetType === 'win' ? 'cth. Harga Kompetitif, Fitur Produk Unggul, Layanan Support Cepat' : 'cth. Kalah Harga/Budget, Fitur Kurang Lengkap, Kompetitor Menang'}
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Deskripsi / Penjelasan</label>
                    <textarea
                      className="erp-textarea"
                      placeholder="Penjelasan detail faktor kemenangan atau kekalahan deal..."
                      rows={3}
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)} disabled={saving}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Tambah Alasan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      <CrmConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Hapus Alasan ${deleteType === 'win' ? 'Menang' : 'Kalah'}`}
        message={
          deleteTarget ? (
            <span>
              Apakah Anda yakin ingin menghapus alasan <strong>{deleteTarget.name}</strong>? Data riwayat deal won/lost sebelumnya tetap tercatat.
            </span>
          ) : ''
        }
        confirmText="Hapus"
        type="danger"
        loading={deleteLoading}
      />
    </div>
  );
}
