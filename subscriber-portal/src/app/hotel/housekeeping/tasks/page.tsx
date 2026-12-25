'use client';

import React, { useState, useEffect } from 'react';
import {
  ClipboardList, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Edit, Trash2, X, Check, Clock, DollarSign
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface TaskItem {
  id: string;
  alias: string;
  task_code: string;
  task_name: string;
  task_type: string;
  estimated_minutes: number;
  cost: number;
  description?: string;
  is_active: boolean;
}

export default function HousekeepingTasksPage() {
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Modal Dialog matching Image 4
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    alias: '',
    task_code: '',
    task_name: '',
    task_type: 'BEDROOM',
    estimated_minutes: 30,
    cost: 0,
    description: '',
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/housekeeping/tasks');
      setTasks(data || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat master tugas', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingId(null);
    setFormData({
      alias: '',
      task_code: '',
      task_name: '',
      task_type: 'BEDROOM',
      estimated_minutes: 30,
      cost: 0,
      description: '',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (t: TaskItem) => {
    setModalMode('edit');
    setEditingId(t.id);
    setFormData({
      alias: t.alias || t.task_code,
      task_code: t.task_code,
      task_name: t.task_name,
      task_type: t.task_type || 'BEDROOM',
      estimated_minutes: t.estimated_minutes || 30,
      cost: Number(t.cost || 0),
      description: t.description || '',
      is_active: t.is_active !== false,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.task_name) {
      notify('Nama tugas wajib diisi', false);
      return;
    }

    const payload = {
      ...formData,
      task_code: formData.task_code || formData.alias || formData.task_name.slice(0, 5).toUpperCase(),
    };

    try {
      if (modalMode === 'create') {
        await api.post('/hotel/housekeeping/tasks', payload);
        notify('Master tugas baru berhasil ditambahkan!');
      } else if (editingId) {
        await api.put(`/hotel/housekeeping/tasks/${editingId}`, payload);
        notify('Perubahan tugas berhasil disimpan!');
      }
      setIsModalOpen(false);
      loadTasks();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan tugas', false);
    }
  };

  const handleDelete = async (t: TaskItem) => {
    if (!window.confirm(`Hapus master tugas "${t.task_name}" (${t.alias})?`)) return;
    try {
      await api.delete(`/hotel/housekeeping/tasks/${t.id}`);
      notify(`Tugas ${t.task_name} berhasil dihapus!`);
      loadTasks();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus tugas', false);
    }
  };

  const filtered = tasks.filter(t => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      (t.alias || '').toLowerCase().includes(q) ||
      t.task_name.toLowerCase().includes(q) ||
      (t.description || '').toLowerCase().includes(q) ||
      t.task_type.toLowerCase().includes(q)
    );
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* ── TOPBAR (ANVIEO STANDARD) ── */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ClipboardList size={18} color="var(--brand)" />
            <span>Master Tugas (Tasks)</span>
          </div>
          <div className="erp-topbar-sub">
            Hospitality &middot; Housekeeping &middot; Master & Konfigurasi &middot; Katalog tugas pembersihan kamar & area umum
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadTasks} title="Refresh Data">
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
            <Plus size={14} /> Tambah Tugas Baru
          </button>
        </div>
      </div>

      {/* ── SCROLLABLE BODY (ANVIEO STANDARD) ── */}
      <div className="erp-scroll">
        {/* Toast */}
        {toast && (
          <div
            style={{
              position: 'fixed',
              top: 20,
              right: 20,
              zIndex: 9999,
              padding: '10px 18px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Filter Card */}
        <div
          className="erp-card"
          style={{
            marginBottom: 12,
            padding: '12px 16px',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
              Daftar Master Tugas ({tasks.length})
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
              Daftar SOP pekerjaan pembersihan kamar dan area umum hotel
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              type="text"
              className="erp-input"
              placeholder="Cari tugas / alias..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 30, height: 32, fontSize: 12, width: 220 }}
            />
          </div>
        </div>

      {/* Table matching Image 4 */}
      <div
        className="erp-card"
        style={{
          padding: 0,
          overflow: 'hidden',
          border: '1px solid var(--border, #cbd5e1)',
          borderRadius: 6,
        }}
      >
        <table className="erp-table" style={{ fontSize: 12, width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ background: '#f1f5f9' }}>
            <tr>
              <th style={{ width: 100 }}>Alias</th>
              <th style={{ width: 240 }}>Name</th>
              <th>Description</th>
              <th style={{ width: 110 }}>Type</th>
              <th style={{ width: 100, textAlign: 'center' }}>Est. Time</th>
              <th style={{ width: 110, textAlign: 'right' }}>Cost</th>
              <th style={{ width: 90, textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '30px 0', color: '#94a3b8' }}>
                  Tidak ada tugas yang sesuai.
                </td>
              </tr>
            ) : (
              filtered.map(t => (
                <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ fontWeight: 700, color: 'var(--text-main, #1e293b)' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '2px 8px',
                        background: '#e2e8f0',
                        borderRadius: 4,
                        fontSize: 11.5
                      }}
                    >
                      {t.alias || t.task_code}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600 }}>{t.task_name}</td>
                  <td style={{ color: '#64748b', fontSize: 11.5 }}>{t.description || '-'}</td>
                  <td>
                    <span className="chip chip-primary" style={{ fontSize: 10 }}>
                      {t.task_type}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center', fontSize: 11.5 }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Clock size={11} color="#64748b" />
                      <span>{t.estimated_minutes} mnt</span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>
                    Rp {Number(t.cost || 0).toLocaleString('id-ID')}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                      <button
                        className="erp-btn erp-btn-secondary"
                        onClick={() => openEditModal(t)}
                        title="Edit Tugas"
                        style={{ padding: '3px 7px', height: 26 }}
                      >
                        <Edit size={12} />
                      </button>
                      <button
                        className="erp-btn erp-btn-secondary"
                        onClick={() => handleDelete(t)}
                        title="Hapus Tugas"
                        style={{ padding: '3px 7px', height: 26, color: '#ef4444' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── MODAL DIALOG: ADD/EDIT TASK ───────────────────────────────────────── */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            className="erp-card"
            style={{
              width: 400,
              padding: 0,
              borderRadius: 6,
              background: '#fcfcfd',
              border: '1px solid #cbd5e1',
              boxShadow: '0 8px 30px rgba(0,0,0,0.18)',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '10px 14px',
                background: '#eef2f6',
                borderBottom: '1px solid #cbd5e1',
                fontWeight: 700,
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>{modalMode === 'create' ? 'Add New Task' : 'Edit Task'}</span>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSave} style={{ padding: '14px 16px', fontSize: 11.5 }}>
              {/* Alias */}
              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Alias</label>
                <input
                  type="text"
                  className="erp-input"
                  required
                  placeholder="e.g. Clean, Linen, Repla"
                  value={formData.alias}
                  onChange={e => setFormData({ ...formData, alias: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Task Code */}
              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Task Code</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="e.g. CLEAN_DISINF"
                  value={formData.task_code}
                  onChange={e => setFormData({ ...formData, task_code: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Task Name */}
              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Name</label>
                <input
                  type="text"
                  className="erp-input"
                  required
                  placeholder="e.g. Clean, Disinfect and Fresh..."
                  value={formData.task_name}
                  onChange={e => setFormData({ ...formData, task_name: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Task Type */}
              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Task Type</label>
                <select
                  className="erp-select"
                  value={formData.task_type}
                  onChange={e => setFormData({ ...formData, task_type: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                >
                  <option value="BEDROOM">Bedroom</option>
                  <option value="BATHROOM">Bathroom</option>
                  <option value="BALCONY">Balcony / Terrace</option>
                  <option value="KITCHEN">Kitchen / Pantry</option>
                  <option value="PUBLIC_AREA">Lobby & Public Area</option>
                  <option value="BANQUET">Banquet Ballroom & Function</option>
                </select>
              </div>

              {/* Estimated Minutes */}
              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Est. Minutes</label>
                <input
                  type="number"
                  min={1}
                  className="erp-input"
                  value={formData.estimated_minutes}
                  onChange={e => setFormData({ ...formData, estimated_minutes: Number(e.target.value) })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Cost (Rp) */}
              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Cost (Rp)</label>
                <input
                  type="number"
                  min={0}
                  className="erp-input"
                  value={formData.cost}
                  onChange={e => setFormData({ ...formData, cost: Number(e.target.value) })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Description */}
              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', alignItems: 'flex-start', marginBottom: 12 }}>
                <label style={{ color: '#475569', fontWeight: 600, marginTop: 4 }}>Description</label>
                <textarea
                  className="erp-input"
                  rows={3}
                  placeholder="Instruksi SOP kerja, e.g. Use R1,R2,R3,R5..."
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  style={{ fontSize: 11, resize: 'none' }}
                />
              </div>

              {/* Buttons */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 12,
                  borderTop: '1px solid #e2e8f0',
                  paddingTop: 10,
                }}
              >
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  style={{ padding: '5px 22px', fontSize: 11.5, minWidth: 80 }}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-secondary"
                  onClick={() => setIsModalOpen(false)}
                  style={{ padding: '5px 22px', fontSize: 11.5, minWidth: 80 }}
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* End erp-scroll */}
      </div>
    </div>
  );
}
