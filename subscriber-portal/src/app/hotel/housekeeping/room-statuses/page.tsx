'use client';

import React, { useState, useEffect } from 'react';
import {
  Layers, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Edit, Trash2, X, Check, Eye, Bell
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface RoomStatusItem {
  id: string;
  alias: string;
  status_code: string;
  name: string;
  name_secondary?: string;
  description?: string;
  display_color: string;
  visible_in_hk_view: boolean;
  notify_frontdesk_on_checkin: boolean;
  notify_frontdesk_on_checkout: boolean;
  is_system_default: boolean;
}

export default function RoomStatusesPage() {
  const [loading, setLoading] = useState(true);
  const [statuses, setStatuses] = useState<RoomStatusItem[]>([]);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Modal Dialog matching Image 2
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    alias: '',
    status_code: '',
    name: '',
    name_secondary: '',
    description: '',
    display_color: '#00ff66',
    visible_in_hk_view: true,
    notify_frontdesk_on_checkin: true,
    notify_frontdesk_on_checkout: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadStatuses = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/housekeeping/statuses');
      setStatuses(data || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat daftar status kamar', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatuses();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingId(null);
    setFormData({
      alias: '',
      status_code: '',
      name: '',
      name_secondary: '',
      description: '',
      display_color: '#00ff66',
      visible_in_hk_view: true,
      notify_frontdesk_on_checkin: true,
      notify_frontdesk_on_checkout: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (st: RoomStatusItem) => {
    setModalMode('edit');
    setEditingId(st.id);
    setFormData({
      alias: st.alias || st.status_code,
      status_code: st.status_code,
      name: st.name,
      name_secondary: st.name_secondary || '',
      description: st.description || '',
      display_color: st.display_color || '#00ff66',
      visible_in_hk_view: st.visible_in_hk_view !== false,
      notify_frontdesk_on_checkin: !!st.notify_frontdesk_on_checkin,
      notify_frontdesk_on_checkout: !!st.notify_frontdesk_on_checkout,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) {
      notify('Nama status wajib diisi', false);
      return;
    }

    const payload = {
      ...formData,
      status_code: formData.status_code || formData.alias || formData.name.slice(0, 4).toUpperCase(),
    };

    try {
      if (modalMode === 'create') {
        await api.post('/hotel/housekeeping/statuses', payload);
        notify('Status kamar baru berhasil disimpan!');
      } else if (editingId) {
        await api.put(`/hotel/housekeeping/statuses/${editingId}`, payload);
        notify('Perubahan status kamar berhasil disimpan!');
      }
      setIsModalOpen(false);
      loadStatuses();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan status kamar', false);
    }
  };

  const handleDelete = async (st: RoomStatusItem) => {
    if (!window.confirm(`Hapus status kamar "${st.name}" (${st.alias})?`)) return;
    try {
      await api.delete(`/hotel/housekeeping/statuses/${st.id}`);
      notify(`Status ${st.name} berhasil dihapus!`);
      loadStatuses();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus status kamar', false);
    }
  };

  const filtered = statuses.filter(s => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      (s.alias || '').toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      (s.description || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* ── TOPBAR (ANVIEO STANDARD) ── */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={18} color="var(--brand)" />
            <span>Master Room Status</span>
          </div>
          <div className="erp-topbar-sub">
            Hospitality &middot; Housekeeping &middot; Master & Konfigurasi &middot; Konfigurasi status fisik & kesiapan kamar
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadStatuses} title="Refresh Data">
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
            <Plus size={14} /> Tambah Status Kamar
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
              Daftar Status Kamar ({statuses.length})
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
              Status fisik dan operasional kamar untuk integrasi Front Desk dan Housekeeping View
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              type="text"
              className="erp-input"
              placeholder="Cari status / alias..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 30, height: 32, fontSize: 12, width: 220 }}
            />
          </div>
        </div>

      {/* Table matching Image 3 */}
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
              <th style={{ width: 220 }}>Name</th>
              <th>Description</th>
              <th style={{ width: 80, textAlign: 'center' }}>Color</th>
              <th style={{ width: 110, textAlign: 'center' }}>Show on HK</th>
              <th style={{ width: 160, textAlign: 'center' }}>Front Desk Alerts</th>
              <th style={{ width: 100, textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '30px 0', color: '#94a3b8' }}>
                  Tidak ada room status yang sesuai.
                </td>
              </tr>
            ) : (
              filtered.map(st => (
                <tr key={st.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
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
                      {st.alias || st.status_code}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600 }}>{st.name}</td>
                  <td style={{ color: '#64748b', fontSize: 11.5 }}>{st.description || '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 22,
                        height: 22,
                        background: st.display_color || '#10b981',
                        borderRadius: 4,
                        border: '1px solid rgba(0,0,0,0.1)'
                      }}
                      title={st.display_color}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {st.visible_in_hk_view ? (
                      <span className="chip chip-success" style={{ fontSize: 10 }}>Visible</span>
                    ) : (
                      <span className="chip chip-neutral" style={{ fontSize: 10 }}>Hidden</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                      {st.notify_frontdesk_on_checkin && (
                        <span className="chip chip-primary" style={{ fontSize: 9.5 }} title="Notify Front Desk on Check In">
                          Check-In
                        </span>
                      )}
                      {st.notify_frontdesk_on_checkout && (
                        <span className="chip chip-warning" style={{ fontSize: 9.5 }} title="Notify Front Desk on Check Out">
                          Check-Out
                        </span>
                      )}
                      {!st.notify_frontdesk_on_checkin && !st.notify_frontdesk_on_checkout && (
                        <span style={{ color: '#94a3b8', fontSize: 11 }}>-</span>
                      )}
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                      <button
                        className="erp-btn erp-btn-secondary"
                        onClick={() => openEditModal(st)}
                        title="Edit Status"
                        style={{ padding: '3px 7px', height: 26 }}
                      >
                        <Edit size={12} />
                      </button>
                      <button
                        className="erp-btn erp-btn-secondary"
                        onClick={() => handleDelete(st)}
                        title="Hapus Status"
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

      {/* ── MODAL DIALOG: EXACT AS IMAGE 2 ("Room Status Information") ──────── */}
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
              width: 360,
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
              <span>Room Status Information</span>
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
              <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Alias</label>
                <input
                  type="text"
                  className="erp-input"
                  required
                  placeholder="e.g. CR4G"
                  value={formData.alias}
                  onChange={e => setFormData({ ...formData, alias: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Name (Primary) */}
              <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Name</label>
                <input
                  type="text"
                  className="erp-input"
                  required
                  placeholder="e.g. Clean and ready for guest"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Name (Multilingual / Secondary) */}
              <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Name (Alt)</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="limpios y listos para los huéspedes"
                  value={formData.name_secondary}
                  onChange={e => setFormData({ ...formData, name_secondary: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Description */}
              <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'flex-start', marginBottom: 12 }}>
                <label style={{ color: '#475569', fontWeight: 600, marginTop: 4 }}>Description</label>
                <textarea
                  className="erp-input"
                  rows={2}
                  placeholder="Deskripsi status kamar..."
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  style={{ fontSize: 11, resize: 'none' }}
                />
              </div>

              {/* Display Settings Group */}
              <div
                style={{
                  borderTop: '1px solid #cbd5e1',
                  paddingTop: 8,
                  marginBottom: 10,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 11.5, color: '#334155', marginBottom: 6 }}>
                  Display Settings
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', marginBottom: 8 }}>
                  <label style={{ color: '#475569', fontWeight: 600 }}>Color</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="color"
                      value={formData.display_color}
                      onChange={e => setFormData({ ...formData, display_color: e.target.value })}
                      style={{ width: 40, height: 26, padding: 0, border: 'none', cursor: 'pointer', borderRadius: 3 }}
                    />
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.display_color}
                      onChange={e => setFormData({ ...formData, display_color: e.target.value })}
                      style={{ width: 85, height: 26, fontSize: 11 }}
                    />
                  </div>
                </div>

                <div style={{ paddingLeft: 90 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 11 }}>
                    <input
                      type="checkbox"
                      checked={formData.visible_in_hk_view}
                      onChange={e => setFormData({ ...formData, visible_in_hk_view: e.target.checked })}
                    />
                    <span>Show on housekeeping view</span>
                  </label>
                </div>
              </div>

              {/* Front Desk Settings Group */}
              <div
                style={{
                  borderTop: '1px solid #cbd5e1',
                  paddingTop: 8,
                  marginBottom: 14,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 11.5, color: '#334155', marginBottom: 6 }}>
                  Front Desk Settings
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingLeft: 90, fontSize: 11 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={formData.notify_frontdesk_on_checkin}
                      onChange={e => setFormData({ ...formData, notify_frontdesk_on_checkin: e.target.checked })}
                    />
                    <span>Notify Front Desk on Check In</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={formData.notify_frontdesk_on_checkout}
                      onChange={e => setFormData({ ...formData, notify_frontdesk_on_checkout: e.target.checked })}
                    />
                    <span>Notify Front Desk on Check Out</span>
                  </label>
                </div>
              </div>

              {/* Buttons: [ Save ] [ Close ] as shown in Image 2 */}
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
