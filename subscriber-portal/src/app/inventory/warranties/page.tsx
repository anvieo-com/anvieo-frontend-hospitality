'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ShieldCheck, Search, Plus, Edit, Trash2, CheckCircle, AlertCircle, X, Clock } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function MasterWarrantyPage() {
  const [warranties, setWarranties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWarranty, setEditingWarranty] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    duration: 1,
    duration_type: 'months',
    description: '',
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory/warranties');
      setWarranties(Array.isArray(res) ? res : res?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat data garansi', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredWarranties = useMemo(() => {
    return warranties.filter(
      (w) =>
        search === '' ||
        w.name?.toLowerCase().includes(search.toLowerCase()) ||
        w.description?.toLowerCase().includes(search.toLowerCase())
    );
  }, [warranties, search]);

  const handleOpenAdd = () => {
    setEditingWarranty(null);
    setFormData({
      name: '',
      duration: 1,
      duration_type: 'months',
      description: '',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (w: any) => {
    setEditingWarranty(w);
    setFormData({
      name: w.name || '',
      duration: w.duration || 1,
      duration_type: w.duration_type || 'months',
      description: w.description || '',
      is_active: w.is_active !== undefined ? w.is_active : true,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      notify('Nama garansi wajib diisi', false);
      return;
    }

    setSubmitting(true);
    try {
      if (editingWarranty) {
        await api.put(`/inventory/warranties/${editingWarranty.id}`, formData);
        notify('Data garansi berhasil diperbarui');
      } else {
        await api.post('/inventory/warranties', formData);
        notify('Data garansi baru berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan data garansi', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus garansi "${name}"?`)) return;
    try {
      await api.delete(`/inventory/warranties/${id}`);
      notify('Data garansi berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus garansi', false);
    }
  };

  const getDurationLabel = (duration: number, type: string) => {
    const labels: Record<string, string> = {
      days: 'Hari',
      months: 'Bulan',
      years: 'Tahun',
    };
    return `${duration} ${labels[type] || type}`;
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Master Garansi..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 99999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 'var(--radius)',
              background: 'var(--brand-light)',
              color: 'var(--brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={19} />
          </div>
          <div>
            <div className="erp-topbar-title">Master Garansi Produk</div>
            <div className="erp-topbar-sub">
              Kelola periode garansi produk, masa jaminan kesegaran, dan kebijakan purnajual
            </div>
          </div>
        </div>
        <div>
          <button type="button" className="erp-btn erp-btn-primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Tambah Garansi
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div
          className="erp-card"
          style={{
            padding: '14px 16px',
            marginBottom: 16,
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ position: 'relative', flex: 1, minWidth: 240, maxWidth: 420 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-faint)',
              }}
            />
            <input
              type="text"
              placeholder="Cari nama garansi atau deskripsi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginLeft: 'auto' }}>
            Total: <strong style={{ color: 'var(--text-main)' }}>{filteredWarranties.length}</strong> Garansi
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nama Garansi</th>
                  <th style={{ width: 160 }}>Durasi</th>
                  <th>Deskripsi</th>
                  <th style={{ textAlign: 'center', width: 100 }}>Status</th>
                  <th style={{ textAlign: 'center', width: 110 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredWarranties.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '44px 16px', color: 'var(--text-faint)' }}>
                      <ShieldCheck size={36} style={{ margin: '0 auto 8px', opacity: 0.45 }} />
                      <div>Belum ada data garansi ditemukan</div>
                    </td>
                  </tr>
                ) : (
                  filteredWarranties.map((w) => (
                    <tr key={w.id}>
                      <td style={{ fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 6,
                              background: 'var(--brand-light)',
                              color: 'var(--brand)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <ShieldCheck size={14} />
                          </span>
                          <span>{w.name}</span>
                        </div>
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '3px 10px',
                            borderRadius: 6,
                            fontSize: 11.5,
                            fontWeight: 600,
                            background: 'var(--brand-light)',
                            color: 'var(--brand)',
                          }}
                        >
                          <Clock size={12} />
                          {getDurationLabel(w.duration, w.duration_type)}
                        </span>
                      </td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-sub)', maxWidth: 420 }}>
                        {w.description || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: w.is_active ? '#dcfce7' : '#f1f5f9',
                            color: w.is_active ? '#15803d' : '#64748b',
                          }}
                        >
                          {w.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-primary"
                            onClick={() => handleOpenEdit(w)}
                            title="Edit Garansi"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            type="button"
                            className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-danger"
                            onClick={() => handleDelete(w.id, w.name)}
                            title="Hapus Garansi"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 480, width: '92%' }}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                {editingWarranty ? 'Edit Garansi' : 'Tambah Garansi Baru'}
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="erp-modal-body" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="erp-label">Nama Garansi *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Garansi Resmi 1 Tahun"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="erp-input"
                    style={{ width: '100%' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="erp-label">Durasi *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) || 1 })}
                      className="erp-input"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label className="erp-label">Satuan Waktu</label>
                    <select
                      value={formData.duration_type}
                      onChange={(e) => setFormData({ ...formData, duration_type: e.target.value })}
                      className="erp-input"
                      style={{ width: '100%' }}
                    >
                      <option value="days">Hari</option>
                      <option value="months">Bulan</option>
                      <option value="years">Tahun</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="erp-label">Deskripsi / Keterangan</label>
                  <textarea
                    rows={3}
                    placeholder="Keterangan cakupan garansi..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="erp-input"
                    style={{ width: '100%', height: 'auto', paddingTop: 8, paddingBottom: 8 }}
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  />
                  <span>Status Aktif</span>
                </label>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Garansi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
