'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import LoadingOverlay from '@/components/LoadingOverlay';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  GitCommit, Plus, Search, RefreshCw, Trash2, Edit3, ChevronRight,
  TrendingUp, CheckCircle2, XCircle, KanbanSquare, BarChart3, Layers, ArrowUp, ArrowDown
} from 'lucide-react';

interface PipelineStage {
  id: string;
  name: string;
  sequence: number;
  probability: number;
  color?: string | null;
  is_won: boolean;
  is_lost: boolean;
  is_active: boolean;
  created_at?: string | null;
}

const PRESET_COLORS = [
  '#3b82f6', '#0ea5e9', '#06b6d4', '#10b981', '#059669',
  '#f59e0b', '#d97706', '#ec4899', '#8b5cf6', '#6366f1',
  '#64748b', '#ef4444', '#dc2626'
];

export default function PipelineStagesPage() {
  const { can } = useCrmPerm('settings');
  const canCreate = can('create');
  const canUpdate = can('update');
  const canDelete = can('delete');

  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  // Drawer Form state
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingStage, setEditingStage] = useState<PipelineStage | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    sequence: 1,
    probability: 20,
    color: '#3b82f6',
    is_won: false,
    is_lost: false,
    is_active: true,
  });

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<PipelineStage | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/masters/pipeline-stages?all=true');
      const data: PipelineStage[] = res.data || [];
      // Sort by sequence asc
      data.sort((a, b) => (Number(a.sequence) || 0) - (Number(b.sequence) || 0));
      setStages(data);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat pipeline stages', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredStages = useMemo(() => {
    if (!search.trim()) return stages;
    const q = search.toLowerCase();
    return stages.filter(s => s.name.toLowerCase().includes(q));
  }, [stages, search]);

  const openCreateDrawer = () => {
    setEditingStage(null);
    const maxSeq = stages.reduce((max, s) => Math.max(max, Number(s.sequence) || 0), 0);
    setFormData({
      name: '',
      sequence: maxSeq + 1,
      probability: 50,
      color: PRESET_COLORS[stages.length % PRESET_COLORS.length] || '#3b82f6',
      is_won: false,
      is_lost: false,
      is_active: true,
    });
    setShowDrawer(true);
  };

  const openEditDrawer = (stage: PipelineStage) => {
    setEditingStage(stage);
    setFormData({
      name: stage.name || '',
      sequence: Number(stage.sequence) || 1,
      probability: Number(stage.probability) || 0,
      color: stage.color || '#3b82f6',
      is_won: Boolean(stage.is_won),
      is_lost: Boolean(stage.is_lost),
      is_active: stage.is_active !== false,
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return notify('Nama stage wajib diisi', false);
    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        sequence: Number(formData.sequence) || 1,
        probability: Math.min(100, Math.max(0, Number(formData.probability) || 0)),
        color: formData.color || '#3b82f6',
        is_won: formData.is_won,
        is_lost: formData.is_lost,
        is_active: formData.is_active,
      };

      if (editingStage) {
        await api.put(`/crm/masters/pipeline-stages/${editingStage.id}`, payload);
        notify('Pipeline stage berhasil diperbarui');
      } else {
        await api.post('/crm/masters/pipeline-stages', payload);
        notify('Pipeline stage baru berhasil ditambahkan');
      }
      setShowDrawer(false);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menyimpan stage', false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/crm/masters/pipeline-stages/${deleteTarget.id}`);
      notify('Pipeline stage berhasil dihapus');
      setDeleteTarget(null);
      fetchData();
    } catch (e: any) {
      notify(e?.message || 'Gagal menghapus stage. Mungkin stage masih digunakan oleh data deal.', false);
    } finally {
      setDeleteLoading(false);
    }
  };

  // Metrics
  const totalStages = stages.length;
  const avgProb = totalStages ? Math.round(stages.reduce((acc, s) => acc + (Number(s.probability) || 0), 0) / totalStages) : 0;
  const wonStage = stages.find(s => s.is_won);
  const lostStage = stages.find(s => s.is_lost);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading || saving} text={saving ? 'Menyimpan...' : 'Memuat data stage...'} />

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Pipeline Stages</div>
          <div className="erp-topbar-sub">Kelola tahapan sales pipeline, probabilitas closing, dan indikator warna Kanban</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link href="/crm/opportunities/pipeline" className="erp-btn">
            <KanbanSquare size={14} /> Lihat Kanban
          </Link>
          <Link href="/crm/reports/pipeline-analysis" className="erp-btn">
            <BarChart3 size={14} /> Analisis Pipeline
          </Link>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={openCreateDrawer}>
              <Plus size={14} /> Tambah Stage
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* SUMMARY CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#dbeafe', color: '#1d4ed8', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <Layers size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TOTAL STAGES</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{totalStages}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#ede9fe', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <TrendingUp size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>RATA-RATA PROBABILITAS</div>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{avgProb}%</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#d1fae5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TAHAP MENANG (WON)</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#059669' }}>{wonStage ? wonStage.name : 'Belum diatur'}</div>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="dark-keep-bg">
              <XCircle size={20} />
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>TAHAP KALAH (LOST)</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#dc2626' }}>{lostStage ? lostStage.name : 'Belum diatur'}</div>
            </div>
          </div>
        </div>

        {/* FUNNEL PROGRESSION BAR PREVIEW */}
        {stages.length > 0 && (
          <div className="erp-card" style={{ padding: 18, marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 10, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Alur Pipeline Penjualan (Visual Progression)
            </div>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
              {stages.map((st, idx) => (
                <div
                  key={st.id}
                  style={{
                    flex: 1,
                    minWidth: 140,
                    padding: '10px 12px',
                    borderRadius: 8,
                    borderTop: `4px solid ${st.color || '#3b82f6'}`,
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border)',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: st.color || '#3b82f6' }}>#{st.sequence}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '1px 6px', borderRadius: 4, background: `${st.color || '#3b82f6'}22`, color: st.color || '#3b82f6' }}>
                      {st.probability}%
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {st.name}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 4 }}>
                    {st.is_won ? '🏆 Deal Won' : st.is_lost ? '❌ Deal Lost' : '🔄 Open Stage'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SEARCH & ACTION BAR */}
        <div className="erp-card" style={{ padding: 12, marginBottom: 16, display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8, flex: 1, minWidth: 260, maxWidth: 400 }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-sub)' }} />
              <input
                className="erp-input"
                placeholder="Cari nama stage..."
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
                <th style={{ width: 80, textAlign: 'center' }}>Urutan</th>
                <th>Nama Stage</th>
                <th style={{ width: 140, textAlign: 'center' }}>Probabilitas</th>
                <th style={{ width: 140 }}>Warna Badge</th>
                <th style={{ width: 150 }}>Tipe Tahap</th>
                <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                <th style={{ width: 110, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredStages.length === 0 && !loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-sub)' }}>
                    <Layers size={32} style={{ margin: '0 auto 8px', display: 'block', opacity: 0.4 }} />
                    Tidak ada pipeline stage yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredStages.map((st) => {
                  const color = st.color || '#3b82f6';
                  return (
                    <tr key={st.id}>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ fontWeight: 800, fontSize: 13, color: 'var(--text-sub)' }}>
                          #{st.sequence}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ width: 12, height: 12, borderRadius: '50%', background: color, display: 'inline-block' }} />
                          <span style={{ fontWeight: 700, fontSize: 13 }}>{st.name}</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <div style={{ width: 45, height: 6, borderRadius: 3, background: '#e2e8f0', overflow: 'hidden' }}>
                            <div style={{ width: `${st.probability}%`, height: '100%', background: color }} />
                          </div>
                          <span style={{ fontWeight: 700, fontSize: 12 }}>{st.probability}%</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px 8px', borderRadius: 6, background: `${color}1a`, color, fontSize: 11, fontWeight: 700 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
                          {color.toUpperCase()}
                        </div>
                      </td>
                      <td>
                        {st.is_won ? (
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#d1fae5', color: '#059669' }} className="dark-keep-bg">
                            🏆 Closed Won
                          </span>
                        ) : st.is_lost ? (
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#fee2e2', color: '#dc2626' }} className="dark-keep-bg">
                            ❌ Closed Lost
                          </span>
                        ) : (
                          <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#dbeafe', color: '#1d4ed8' }} className="dark-keep-bg">
                            🔄 Open Pipeline
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {st.is_active !== false ? (
                          <span style={{ color: '#059669', fontSize: 11, fontWeight: 700 }}>Aktif</span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: 11 }}>Non-aktif</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          {canUpdate && (
                            <button
                              className="erp-btn-icon"
                              title="Edit Stage"
                              onClick={() => openEditDrawer(st)}
                            >
                              <Edit3 size={14} style={{ color: '#2563eb' }} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              className="erp-btn-icon"
                              title="Hapus Stage"
                              onClick={() => setDeleteTarget(st)}
                            >
                              <Trash2 size={14} style={{ color: '#dc2626' }} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE / EDIT DRAWER */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={() => !saving && setShowDrawer(false)}>
          <div className="erp-drawer" style={{ width: 480 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div className="erp-drawer-title">
                {editingStage ? 'Edit Pipeline Stage' : 'Tambah Pipeline Stage Baru'}
              </div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)} disabled={saving}>×</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nama Tahap / Stage *</label>
                    <input
                      className="erp-input"
                      placeholder="cth. Proposal Sent, Negotiation, Closed Won..."
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field">
                      <label className="erp-label">Urutan (Sequence) *</label>
                      <input
                        type="number"
                        className="erp-input"
                        min={1}
                        max={99}
                        value={formData.sequence}
                        onChange={e => setFormData({ ...formData, sequence: Number(e.target.value) })}
                        required
                      />
                    </div>
                    <div className="erp-field">
                      <label className="erp-label">Probabilitas Closing ({formData.probability}%)</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={formData.probability}
                        onChange={e => setFormData({ ...formData, probability: Number(e.target.value) })}
                        style={{ marginTop: 8 }}
                      />
                    </div>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Pilihan Warna Badge & Kanban</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                      {PRESET_COLORS.map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setFormData({ ...formData, color: c })}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            background: c,
                            border: formData.color === c ? '3px solid var(--text-main)' : '2px solid transparent',
                            cursor: 'pointer',
                            outline: 'none'
                          }}
                        />
                      ))}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <input
                        type="color"
                        value={formData.color}
                        onChange={e => setFormData({ ...formData, color: e.target.value })}
                        style={{ width: 36, height: 32, border: 'none', background: 'transparent', cursor: 'pointer' }}
                      />
                      <input
                        className="erp-input"
                        placeholder="#3b82f6"
                        value={formData.color}
                        onChange={e => setFormData({ ...formData, color: e.target.value })}
                        style={{ width: 120, textTransform: 'uppercase' }}
                      />
                    </div>
                  </div>

                  <div style={{ padding: 12, background: 'var(--surface-hover)', borderRadius: 8, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={formData.is_won}
                        onChange={e => setFormData({ ...formData, is_won: e.target.checked, is_lost: e.target.checked ? false : formData.is_lost, probability: e.target.checked ? 100 : formData.probability })}
                        style={{ accentColor: '#10b981' }}
                      />
                      <span>Tandai sebagai Tahap Menang (Closed Won)</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={formData.is_lost}
                        onChange={e => setFormData({ ...formData, is_lost: e.target.checked, is_won: e.target.checked ? false : formData.is_won, probability: e.target.checked ? 0 : formData.probability })}
                        style={{ accentColor: '#ef4444' }}
                      />
                      <span>Tandai sebagai Tahap Kalah (Closed Lost)</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                        style={{ accentColor: '#3b82f6' }}
                      />
                      <span>Status Aktif</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)} disabled={saving}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : editingStage ? 'Simpan Perubahan' : 'Tambah Stage'}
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
        title="Hapus Pipeline Stage"
        message={
          deleteTarget ? (
            <span>
              Apakah Anda yakin ingin menghapus stage <strong>{deleteTarget.name}</strong> (Urutan #{deleteTarget.sequence})?
              Data deal/opportunity yang berada di stage ini mungkin perlu dipindahkan terlebih dahulu.
            </span>
          ) : ''
        }
        confirmText="Hapus Stage"
        type="danger"
        loading={deleteLoading}
      />
    </div>
  );
}
