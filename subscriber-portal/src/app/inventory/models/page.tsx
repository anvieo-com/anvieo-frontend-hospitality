'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Layers, Search, Plus, Edit, Trash2, CheckCircle, AlertCircle, X, Award } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function MasterModelPage() {
  const [models, setModels] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModel, setEditingModel] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    brand_id: '',
    code: '',
    name: '',
    model_year: new Date().getFullYear(),
    specifications: '',
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, bRes] = await Promise.all([
        api.get('/inventory/models'),
        api.get('/inventory/brands'),
      ]);
      setModels(Array.isArray(mRes) ? mRes : mRes?.data || []);
      setBrands(Array.isArray(bRes) ? bRes : bRes?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat model produk', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      const matchSearch =
        search === '' ||
        m.name?.toLowerCase().includes(search.toLowerCase()) ||
        m.code?.toLowerCase().includes(search.toLowerCase()) ||
        m.brand_name?.toLowerCase().includes(search.toLowerCase());

      const matchBrand = !selectedBrand || m.brand_id === selectedBrand;
      return matchSearch && matchBrand;
    });
  }, [models, search, selectedBrand]);

  const handleOpenAdd = () => {
    setEditingModel(null);
    setFormData({
      brand_id: brands[0]?.id || '',
      code: `MDL-${Date.now().toString().slice(-4)}`,
      name: '',
      model_year: new Date().getFullYear(),
      specifications: '',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (m: any) => {
    setEditingModel(m);
    setFormData({
      brand_id: m.brand_id || '',
      code: m.code || '',
      name: m.name || '',
      model_year: m.model_year || new Date().getFullYear(),
      specifications: m.specifications || '',
      is_active: m.is_active !== undefined ? m.is_active : true,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      notify('Kode dan Nama Model wajib diisi', false);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        brand_id: formData.brand_id || null,
        model_year: formData.model_year ? Number(formData.model_year) : null,
      };

      if (editingModel) {
        await api.put(`/inventory/models/${editingModel.id}`, payload);
        notify('Model berhasil diperbarui');
      } else {
        await api.post('/inventory/models', payload);
        notify('Model berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan model', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (m: any) => {
    if (!confirm(`Hapus model "${m.name}" (${m.code})?`)) return;
    try {
      await api.delete(`/inventory/models/${m.id}`);
      notify('Model berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus model', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Master Model..." />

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
          <div className="erp-topbar-title">Master Model / Tipe Produk</div>
          <div className="erp-topbar-sub">Spesifikasi tipe/seri produk berdasarkan masing-masing merek manufaktur</div>
        </div>
        <div>
          <button className="erp-btn primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Tambah Model
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: '14px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Cari kode atau nama model/tipe..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>

          <select
            className="erp-input"
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            style={{ width: 200 }}
          >
            <option value="">Semua Merek</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          {selectedBrand && (
            <button className="erp-btn secondary" onClick={() => setSelectedBrand('')}>
              Reset Filter
            </button>
          )}

          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginLeft: 'auto' }}>
            Total: <strong>{models.length}</strong> Model
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 130 }}>Kode Model</th>
                <th>Merek Terkait</th>
                <th>Nama Model / Seri</th>
                <th style={{ textAlign: 'center' }}>Tahun Rilis</th>
                <th>Spesifikasi Pokok</th>
                <th style={{ textAlign: 'center', width: 90 }}>Status</th>
                <th style={{ textAlign: 'center', width: 100 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredModels.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                    <Layers size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    <div>Belum ada data model/tipe ditemukan</div>
                  </td>
                </tr>
              ) : (
                filteredModels.map((m) => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 12 }}>{m.code}</td>
                    <td style={{ fontWeight: 600 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: 10, fontSize: 11 }}>
                        <Award size={11} /> {m.brand_name || '-'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: '#1e293b' }}>{m.name}</td>
                    <td style={{ textAlign: 'center', fontFamily: 'monospace' }}>{m.model_year || '-'}</td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>{m.specifications || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        padding: '2px 6px',
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 600,
                        background: m.is_active ? '#e0f2fe' : '#f1f5f9',
                        color: m.is_active ? '#0369a1' : '#64748b',
                      }}>
                        {m.is_active ? 'Aktif' : 'Non-Aktif'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        <button className="erp-btn icon-only" style={{ padding: 5 }} onClick={() => handleOpenEdit(m)} title="Edit Model">
                          <Edit size={13} />
                        </button>
                        <button className="erp-btn icon-only danger" style={{ padding: 5 }} onClick={() => handleDelete(m)} title="Hapus Model">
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
                {editingModel ? `Edit Model: ${editingModel.name}` : 'Tambah Model Baru'}
              </div>
              <button className="erp-btn icon-only" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="erp-modal-body" style={{ padding: 20 }}>
                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Merek Terkait</label>
                  <select
                    className="erp-input"
                    value={formData.brand_id}
                    onChange={(e) => setFormData({ ...formData, brand_id: e.target.value })}
                  >
                    <option value="">-- Pilih Merek --</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Kode Model *</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Tahun Model / Seri</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.model_year}
                      onChange={(e) => setFormData({ ...formData, model_year: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Nama Model / Seri *</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="Contoh: Seri Pro Max 2026"
                  />
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Spesifikasi Ringkas</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={formData.specifications}
                    onChange={(e) => setFormData({ ...formData, specifications: e.target.value })}
                    placeholder="Warna, dimensi, voltase, dll..."
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="mod_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  />
                  <label htmlFor="mod_active" style={{ fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                    Model Aktif
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Model'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
