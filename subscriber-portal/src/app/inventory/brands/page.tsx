'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Award, Search, Plus, Edit, Trash2, CheckCircle, AlertCircle, X, Globe } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function MasterBrandPage() {
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    country_of_origin: '',
    website: '',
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
      const res = await api.get('/inventory/brands');
      setBrands(Array.isArray(res) ? res : res?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat merek', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredBrands = useMemo(() => {
    return brands.filter(
      (b) =>
        search === '' ||
        b.name?.toLowerCase().includes(search.toLowerCase()) ||
        b.code?.toLowerCase().includes(search.toLowerCase()) ||
        b.country_of_origin?.toLowerCase().includes(search.toLowerCase())
    );
  }, [brands, search]);

  const handleOpenAdd = () => {
    setEditingBrand(null);
    setFormData({
      code: `BRD-${Date.now().toString().slice(-4)}`,
      name: '',
      country_of_origin: 'Indonesia',
      website: '',
      description: '',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (b: any) => {
    setEditingBrand(b);
    setFormData({
      code: b.code || '',
      name: b.name || '',
      country_of_origin: b.country_of_origin || '',
      website: b.website || '',
      description: b.description || '',
      is_active: b.is_active !== undefined ? b.is_active : true,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      notify('Kode dan Nama Merek wajib diisi', false);
      return;
    }

    setSubmitting(true);
    try {
      if (editingBrand) {
        await api.put(`/inventory/brands/${editingBrand.id}`, formData);
        notify('Merek berhasil diperbarui');
      } else {
        await api.post('/inventory/brands', formData);
        notify('Merek berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan merek', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (b: any) => {
    if (!confirm(`Hapus merek "${b.name}" (${b.code})?`)) return;
    try {
      await api.delete(`/inventory/brands/${b.id}`);
      notify('Merek berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus merek', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Master Merek..." />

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
          <div className="erp-topbar-title">Master Merek / Brand</div>
          <div className="erp-topbar-sub">Daftar brand produsen & manufaktur barang dagang atau suku cadang</div>
        </div>
        <div>
          <button className="erp-btn primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Tambah Merek
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: '14px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Cari nama merek, kode, negara asal..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginLeft: 'auto' }}>
            Total: <strong>{brands.length}</strong> Merek Terdaftar
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 130 }}>Kode Merek</th>
                <th>Nama Merek / Brand</th>
                <th>Negara Asal</th>
                <th>Website / Tautan</th>
                <th>Deskripsi</th>
                <th style={{ textAlign: 'center', width: 90 }}>Status</th>
                <th style={{ textAlign: 'center', width: 100 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredBrands.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                    <Award size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    <div>Belum ada data merek ditemukan</div>
                  </td>
                </tr>
              ) : (
                filteredBrands.map((b) => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 12 }}>{b.code}</td>
                    <td style={{ fontWeight: 600, color: '#1e293b' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Award size={13} color="#f59e0b" />
                        {b.name}
                      </div>
                    </td>
                    <td>{b.country_of_origin || '-'}</td>
                    <td>
                      {b.website ? (
                        <a
                          href={b.website.startsWith('http') ? b.website : `https://${b.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#2563eb', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}
                        >
                          <Globe size={11} /> {b.website}
                        </a>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>{b.description || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        padding: '2px 6px',
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 600,
                        background: b.is_active ? '#e0f2fe' : '#f1f5f9',
                        color: b.is_active ? '#0369a1' : '#64748b',
                      }}>
                        {b.is_active ? 'Aktif' : 'Non-Aktif'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        <button className="erp-btn icon-only" style={{ padding: 5 }} onClick={() => handleOpenEdit(b)} title="Edit Merek">
                          <Edit size={13} />
                        </button>
                        <button className="erp-btn icon-only danger" style={{ padding: 5 }} onClick={() => handleDelete(b)} title="Hapus Merek">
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
                {editingBrand ? `Edit Merek: ${editingBrand.name}` : 'Tambah Merek Baru'}
              </div>
              <button className="erp-btn icon-only" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="erp-modal-body" style={{ padding: 20 }}>
                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Kode Merek *</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    required
                  />
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Nama Merek / Brand *</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="Contoh: Sony, Samsung, Oxone"
                  />
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Negara Asal</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={formData.country_of_origin}
                    onChange={(e) => setFormData({ ...formData, country_of_origin: e.target.value })}
                    placeholder="Indonesia, Jepang, Jerman, dll"
                  />
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Website Resmi</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://..."
                  />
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
                    id="brand_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  />
                  <label htmlFor="brand_active" style={{ fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                    Merek Aktif
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Merek'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
