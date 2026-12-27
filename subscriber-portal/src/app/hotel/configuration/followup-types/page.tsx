'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { 
  Bell, Plus, Edit2, Trash2, RefreshCw, Search, CheckCircle2, 
  AlertCircle, X, Check, ArrowRight, ExternalLink, Shield,
  Layers, Clock, Copy
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { apiErrorMessage } from '@/lib/api';

interface FollowUpType {
  id: string;
  code: string;
  alias?: string;
  name: string;
  hex_color: string;
  icon?: string;
  description?: string;
  sort_order: number;
  is_active: boolean;
  active_tasks_count?: number;
}

export default function FollowupTypesConfigurationPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [types, setTypes] = useState<FollowUpType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    id: '',
    code: '',
    alias: '',
    name: '',
    hex_color: '#3B82F6',
    icon: 'Bell',
    description: '',
    sort_order: 0,
    is_active: true
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchTypes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/hotel/follow-ups/types');
      if (Array.isArray(res)) {
        setTypes(res);
      }
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal memuat master tipe follow-up'), false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTypes();
  }, [fetchTypes]);

  const filteredTypes = types.filter(t => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.code.toLowerCase().includes(q) ||
      (t.alias && t.alias.toLowerCase().includes(q)) ||
      (t.description && t.description.toLowerCase().includes(q))
    );
  });

  const handleOpenCreate = () => {
    setIsEditing(false);
    setForm({
      id: '',
      code: '',
      alias: '',
      name: '',
      hex_color: '#3B82F6',
      icon: 'Bell',
      description: '',
      sort_order: types.length + 1,
      is_active: true
    });
    setShowModal(true);
  };

  const handleOpenEdit = (t: FollowUpType) => {
    setIsEditing(true);
    setForm({
      id: t.id,
      code: t.code,
      alias: t.alias || t.code,
      name: t.name,
      hex_color: t.hex_color || '#3B82F6',
      icon: t.icon || 'Bell',
      description: t.description || '',
      sort_order: t.sort_order,
      is_active: t.is_active
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      notify('Kode dan Nama kategori wajib diisi!', false);
      return;
    }
    try {
      if (isEditing && form.id) {
        await api.put(`/hotel/follow-ups/types/${form.id}`, form);
        notify(`Tipe "${form.name}" berhasil diperbarui!`);
      } else {
        await api.post('/hotel/follow-ups/types', form);
        notify(`Tipe baru "${form.name}" berhasil ditambahkan!`);
      }
      setShowModal(false);
      fetchTypes();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menyimpan tipe follow-up'), false);
    }
  };

  const handleDelete = async (t: FollowUpType) => {
    if (!confirm(`Hapus tipe follow-up "${t.name}" (${t.code})?`)) return;
    try {
      await api.delete(`/hotel/follow-ups/types/${t.id}`);
      notify(`Tipe "${t.name}" berhasil dihapus.`);
      fetchTypes();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menghapus tipe'), false);
    }
  };

  return (
    <div className="erp-page">
      {/* Toast */}
      {toast && (
        <div 
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`} 
          style={{ 
            position: 'fixed', 
            top: 24, 
            right: 24, 
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 18px',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            background: toast.ok ? '#065f46' : '#991b1b',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: 13
          }}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <Bell size={18} />
            </div>
            <div>
              <span style={{ fontSize: 17, fontWeight: 800 }}>Follow-up Types (Konfigurasi Master)</span>
              <span className="chip" style={{ marginLeft: 10, fontSize: 11 }}>Master Setup</span>
            </div>
          </div>
          <div className="erp-topbar-sub" style={{ marginTop: 2 }}>
            Hotel Configuration &middot; Configuration Tab &middot; Others &middot; Kategori & Penanda Warna Pengingat Tamu
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn erp-btn-icon"
            onClick={fetchTypes}
            disabled={loading}
            title="Segarkan Data"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>

          <Link
            href="/hotel/follow-up"
            className="erp-btn erp-btn-icon"
            title="Buka Menu Operasional Harian"
            style={{ color: 'var(--brand)' }}
          >
            <ExternalLink size={15} />
          </Link>

          <button 
            type="button" 
            className="erp-btn erp-btn-primary" 
            onClick={handleOpenCreate}
            style={{ fontWeight: 700 }}
          >
            <Plus size={15} />
            <span>Tambah Kategori Baru</span>
          </button>
        </div>
      </div>

      {/* Scroll Body */}
      <div className="erp-scroll">
        {/* Banner Info */}
        <div style={{
          background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
          border: '1px solid #bfdbfe',
          borderRadius: 8,
          padding: '14px 18px',
          marginBottom: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 13, color: '#1e40af' }}>
              ℹ️ Perbedaan Modul Konfigurasi vs Operasional:
            </div>
            <div style={{ fontSize: 12, color: '#1e3a8a', marginTop: 2, lineHeight: 1.4 }}>
              Halaman ini mengatur <b>master katalog kategori dan warna visual</b>.
              Untuk mencatat, memantau antrean per shift, dan menyelesaikan pengingat tamu harian, gunakan <b>Menu Follow Up</b> di Front Desk.
            </div>
          </div>
          <Link href="/hotel/follow-up" className="erp-btn erp-btn-primary" style={{ background: '#2563eb', color: '#ffffff', fontWeight: 800, whiteSpace: 'nowrap' }}>
            Ke Menu Follow Up &rarr;
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12, width: '100%' }}
              placeholder="Cari kategori follow-up (nama, kode, alias)..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        <div className="erp-card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 60 }}>Warna</th>
                <th style={{ width: 110 }}>Kode / Alias</th>
                <th style={{ width: 220 }}>Nama Kategori</th>
                <th>Deskripsi SOP</th>
                <th style={{ width: 130, textAlign: 'center' }}>Tugas Aktif</th>
                <th style={{ width: 100 }}>Status</th>
                <th style={{ width: 100, textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredTypes.map(t => (
                <tr key={t.id}>
                  <td>
                    <div style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: t.hex_color || '#3b82f6',
                      border: '1px solid rgba(0,0,0,0.12)',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.06)'
                    }} />
                  </td>
                  <td>
                    <span style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: 12, color: '#1d4ed8' }}>
                      {t.alias || t.code}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                      {t.name}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-faint)' }}>
                      Code: {t.code}
                    </div>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                    {t.description || '-'}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{
                      background: (t.active_tasks_count || 0) > 0 ? '#fee2e2' : 'var(--bg-sub, #f1f5f9)',
                      color: (t.active_tasks_count || 0) > 0 ? '#b91c1c' : 'var(--text-sub)',
                      fontWeight: 700,
                      fontSize: 11,
                      padding: '2px 8px',
                      borderRadius: 10
                    }}>
                      {t.active_tasks_count || 0} Tugas
                    </span>
                  </td>
                  <td>
                    <span style={{
                      display: 'inline-block',
                      padding: '2px 7px',
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      background: t.is_active ? '#dcfce7' : '#f1f5f9',
                      color: t.is_active ? '#15803d' : '#64748b'
                    }}>
                      {t.is_active ? 'Aktif' : 'Non-Aktif'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                      <button
                        type="button"
                        className="erp-btn"
                        style={{ padding: '4px 6px' }}
                        onClick={() => handleOpenEdit(t)}
                        title="Edit Tipe"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        type="button"
                        className="erp-btn"
                        style={{ padding: '4px 6px', color: '#dc2626' }}
                        onClick={() => handleDelete(t)}
                        title="Hapus Tipe"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {mounted && showModal && typeof document !== 'undefined' && createPortal(
        <div
          className="erp-modal-overlay"
          onClick={() => setShowModal(false)}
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
            padding: 20,
          }}
        >
          <div
            className="erp-modal"
            onClick={(e) => e.stopPropagation()}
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
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
            }}
          >
            <div
              className="erp-modal-header"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={18} color="var(--brand)" />
                <span className="erp-modal-title" style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-main)' }}>
                  {isEditing ? 'Edit Tipe Follow-Up' : 'Tambah Tipe Follow-Up Baru'}
                </span>
              </div>
              <button 
                type="button"
                className="erp-btn" 
                style={{ padding: '4px 8px', height: 28, width: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onClick={() => setShowModal(false)}
              >
                <X size={15} />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              style={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              <div
                className="erp-modal-body"
                style={{
                  padding: '20px',
                  overflowY: 'auto',
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Kode Singkat (Code) *</label>
                    <input
                      className="erp-input"
                      style={{ fontWeight: 700, textTransform: 'uppercase' }}
                      value={form.code}
                      onChange={e => setForm({ ...form, code: e.target.value })}
                      placeholder="Misal: PAYMENT"
                      required
                    />
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Alias</label>
                    <input
                      className="erp-input"
                      style={{ fontWeight: 700, textTransform: 'uppercase' }}
                      value={form.alias}
                      onChange={e => setForm({ ...form, alias: e.target.value })}
                      placeholder="Misal: PAY"
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Kategori *</label>
                  <input
                    className="erp-input"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="Misal: Payment & Deposit"
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Warna Penanda (Hex)</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="color"
                        style={{ width: 36, height: 36, padding: 0, border: 'none', borderRadius: 4, cursor: 'pointer' }}
                        value={form.hex_color}
                        onChange={e => setForm({ ...form, hex_color: e.target.value })}
                      />
                      <input
                        className="erp-input"
                        style={{ width: '100%', fontWeight: 700 }}
                        value={form.hex_color}
                        onChange={e => setForm({ ...form, hex_color: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Urutan Sortir</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={form.sort_order}
                      onChange={e => setForm({ ...form, sort_order: parseInt(e.target.value, 10) || 0 })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi SOP</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    placeholder="Instruksi SOP standar ketika kategori ini digunakan..."
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <input
                    type="checkbox"
                    id="type_active_cfg"
                    style={{ width: 16, height: 16, cursor: 'pointer' }}
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <label htmlFor="type_active_cfg" style={{ fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                    Status Aktif (Ditampilkan di pilihan front desk)
                  </label>
                </div>
              </div>

              <div
                className="erp-modal-footer"
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: 8,
                  padding: '14px 20px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" style={{ fontWeight: 700 }}>
                  {isEditing ? 'Simpan Perubahan' : 'Tambah Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
