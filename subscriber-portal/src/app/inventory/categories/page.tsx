'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Tag, Search, Plus, Edit, Trash2, CheckCircle, AlertCircle, X, FolderTree } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function MasterCategoryPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    parent_id: '',
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory/categories');
      setCategories(Array.isArray(res) ? res : res?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat kategori', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredCategories = useMemo(() => {
    return categories.filter(
      (c) =>
        search === '' ||
        c.name?.toLowerCase().includes(search.toLowerCase()) ||
        c.code?.toLowerCase().includes(search.toLowerCase())
    );
  }, [categories, search]);

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setFormData({
      code: `CAT-${Date.now().toString().slice(-4)}`,
      name: '',
      description: '',
      parent_id: '',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: any) => {
    setEditingCategory(c);
    setFormData({
      code: c.code || '',
      name: c.name || '',
      description: c.description || '',
      parent_id: c.parent_id || '',
      is_active: c.is_active !== undefined ? c.is_active : true,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      notify('Kode dan Nama Kategori wajib diisi', false);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        parent_id: formData.parent_id || null,
      };

      if (editingCategory) {
        await api.put(`/inventory/categories/${editingCategory.id}`, payload);
        notify('Kategori berhasil diperbarui');
      } else {
        await api.post('/inventory/categories', payload);
        notify('Kategori berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan kategori', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (c: any) => {
    if (!confirm(`Hapus kategori "${c.name}" (${c.code})?`)) return;
    try {
      await api.delete(`/inventory/categories/${c.id}`);
      notify('Kategori berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus kategori', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Master Kategori..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}
        >
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />} {toast.msg}
        </div>
      )}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Master Kategori Produk</div>
          <div className="erp-topbar-sub">Klasifikasi hierarki barang persediaan, barang dagangan, dan bahan baku</div>
        </div>
        <div>
          <button className="erp-btn primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Tambah Kategori
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: '14px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Cari kode atau nama kategori..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginLeft: 'auto' }}>
            Total: <strong>{categories.length}</strong> Kategori
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 140 }}>Kode Kategori</th>
                <th>Nama Kategori</th>
                <th>Induk Kategori</th>
                <th>Deskripsi</th>
                <th style={{ textAlign: 'center' }}>Jml Produk</th>
                <th style={{ textAlign: 'center', width: 90 }}>Status</th>
                <th style={{ textAlign: 'center', width: 100 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                    <Tag size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    <div>Belum ada kategori ditemukan</div>
                  </td>
                </tr>
              ) : (
                filteredCategories.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 12 }}>{c.code}</td>
                    <td style={{ fontWeight: 600, color: '#1e293b' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Tag size={13} color="#2563eb" />
                        {c.name}
                      </div>
                    </td>
                    <td>{c.parent_name || <span style={{ color: '#94a3b8' }}>- Utama -</span>}</td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>{c.description || '-'}</td>
                    <td style={{ textAlign: 'center', fontWeight: 600 }}>{c.products_count || 0}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        padding: '2px 6px',
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 600,
                        background: c.is_active ? '#e0f2fe' : '#f1f5f9',
                        color: c.is_active ? '#0369a1' : '#64748b',
                      }}>
                        {c.is_active ? 'Aktif' : 'Non-Aktif'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        <button className="erp-btn icon-only" style={{ padding: 5 }} onClick={() => handleOpenEdit(c)} title="Edit Kategori">
                          <Edit size={13} />
                        </button>
                        <button className="erp-btn icon-only danger" style={{ padding: 5 }} onClick={() => handleDelete(c)} title="Hapus Kategori">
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

      {/* MODAL ADD/EDIT */}
      {isModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 500, width: '90%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                {editingCategory ? `Edit Kategori: ${editingCategory.name}` : 'Tambah Kategori Baru'}
              </div>
              <button className="erp-btn icon-only" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="erp-modal-body" style={{ padding: 20 }}>
                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Kode Kategori *</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    required
                  />
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Nama Kategori *</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="Contoh: Elektronik & Gadget"
                  />
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Induk Kategori (Opsional)</label>
                  <select
                    className="erp-input"
                    value={formData.parent_id}
                    onChange={(e) => setFormData({ ...formData, parent_id: e.target.value })}
                  >
                    <option value="">-- Kategori Utama (Tidak Ada Induk) --</option>
                    {categories
                      .filter((c) => !editingCategory || c.id !== editingCategory.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                  </select>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Deskripsi</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="cat_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  />
                  <label htmlFor="cat_active" style={{ fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                    Kategori Aktif
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
