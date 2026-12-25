'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Tag, Search, Plus, Edit, Trash2, CheckCircle, AlertCircle, X, Layers } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function MasterSellingPriceGroupPage() {
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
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
      const res = await api.get('/inventory/selling-price-groups');
      setGroups(Array.isArray(res) ? res : res?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat selling price groups', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredGroups = useMemo(() => {
    return groups.filter(
      (g) =>
        search === '' ||
        g.name?.toLowerCase().includes(search.toLowerCase()) ||
        g.description?.toLowerCase().includes(search.toLowerCase())
    );
  }, [groups, search]);

  const handleOpenAdd = () => {
    setEditingGroup(null);
    setFormData({
      name: '',
      description: '',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (g: any) => {
    setEditingGroup(g);
    setFormData({
      name: g.name || '',
      description: g.description || '',
      is_active: g.is_active !== undefined ? g.is_active : true,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      notify('Nama grup harga wajib diisi', false);
      return;
    }

    setSubmitting(true);
    try {
      if (editingGroup) {
        await api.put(`/inventory/selling-price-groups/${editingGroup.id}`, formData);
        notify('Selling price group berhasil diperbarui');
      } else {
        await api.post('/inventory/selling-price-groups', formData);
        notify('Selling price group baru berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan grup harga', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus selling price group "${name}"?`)) return;
    try {
      await api.delete(`/inventory/selling-price-groups/${id}`);
      notify('Selling price group berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus grup harga', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Selling Price Groups..." />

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
              background: '#f3e8ff',
              color: '#7c3aed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Layers size={19} />
          </div>
          <div>
            <div className="erp-topbar-title">Selling Price Groups (Grup Harga Jual)</div>
            <div className="erp-topbar-sub">
              Kelola tingkatan harga jual: In-House Guest, VIP Member, Banquet Corporate, &amp; Wholesale
            </div>
          </div>
        </div>
        <div>
          <button type="button" className="erp-btn erp-btn-primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Tambah Price Group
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
              placeholder="Cari nama grup harga atau deskripsi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginLeft: 'auto' }}>
            Total: <strong style={{ color: 'var(--text-main)' }}>{filteredGroups.length}</strong> Grup Harga
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 280 }}>Nama Grup Harga</th>
                  <th>Deskripsi</th>
                  <th style={{ textAlign: 'center', width: 100 }}>Status</th>
                  <th style={{ textAlign: 'center', width: 110 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredGroups.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '44px 16px', color: 'var(--text-faint)' }}>
                      <Layers size={36} style={{ margin: '0 auto 8px', opacity: 0.45 }} />
                      <div>Belum ada selling price group ditemukan</div>
                    </td>
                  </tr>
                ) : (
                  filteredGroups.map((g) => (
                    <tr key={g.id}>
                      <td style={{ fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 6,
                              background: '#f3e8ff',
                              color: '#7c3aed',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <Tag size={14} />
                          </span>
                          <span>{g.name}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-sub)', maxWidth: 460 }}>
                        {g.description || '-'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: g.is_active ? '#dcfce7' : '#f1f5f9',
                            color: g.is_active ? '#15803d' : '#64748b',
                          }}
                        >
                          {g.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-primary"
                            onClick={() => handleOpenEdit(g)}
                            title="Edit Price Group"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            type="button"
                            className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-danger"
                            onClick={() => handleDelete(g.id, g.name)}
                            title="Hapus Price Group"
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
                {editingGroup ? 'Edit Price Group' : 'Tambah Price Group Baru'}
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="erp-modal-body" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="erp-label">Nama Grup Harga *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: VIP & Loyalty Member / Corporate"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="erp-input"
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label className="erp-label">Deskripsi / Keterangan</label>
                  <textarea
                    rows={3}
                    placeholder="Keterangan peruntukan grup harga..."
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
                  {submitting ? 'Menyimpan...' : 'Simpan Price Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
