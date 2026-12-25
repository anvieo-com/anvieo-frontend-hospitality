'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Sliders, Search, Plus, Edit, Trash2, CheckCircle, AlertCircle, X, Tag } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function MasterVariationPage() {
  const [variations, setVariations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVariation, setEditingVariation] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState<{
    name: string;
    values: string[];
    is_active: boolean;
  }>({
    name: '',
    values: [],
    is_active: true,
  });

  const [valueInput, setValueInput] = useState('');

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory/variations');
      setVariations(Array.isArray(res) ? res : res?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat template variasi', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredVariations = useMemo(() => {
    return variations.filter(
      (v) =>
        search === '' ||
        v.name?.toLowerCase().includes(search.toLowerCase()) ||
        v.values?.some((val: string) => val.toLowerCase().includes(search.toLowerCase()))
    );
  }, [variations, search]);

  const handleOpenAdd = () => {
    setEditingVariation(null);
    setFormData({
      name: '',
      values: [],
      is_active: true,
    });
    setValueInput('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (v: any) => {
    setEditingVariation(v);
    setFormData({
      name: v.name || '',
      values: Array.isArray(v.values) ? [...v.values] : [],
      is_active: v.is_active !== undefined ? v.is_active : true,
    });
    setValueInput('');
    setIsModalOpen(true);
  };

  const handleAddValue = () => {
    const trimmed = valueInput.trim();
    if (!trimmed) return;
    if (formData.values.includes(trimmed)) {
      notify(`Nilai "${trimmed}" sudah ada`, false);
      return;
    }
    setFormData({ ...formData, values: [...formData.values, trimmed] });
    setValueInput('');
  };

  const handleRemoveValue = (idx: number) => {
    const updated = [...formData.values];
    updated.splice(idx, 1);
    setFormData({ ...formData, values: updated });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      notify('Nama variasi wajib diisi', false);
      return;
    }
    if (formData.values.length === 0) {
      notify('Tambahkan minimal 1 nilai variasi (contoh: Lavender, Lemongrass atau S, M, L)', false);
      return;
    }

    setSubmitting(true);
    try {
      if (editingVariation) {
        await api.put(`/inventory/variations/${editingVariation.id}`, formData);
        notify('Template variasi berhasil diperbarui');
      } else {
        await api.post('/inventory/variations', formData);
        notify('Template variasi baru berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan template variasi', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus template variasi "${name}"?`)) return;
    try {
      await api.delete(`/inventory/variations/${id}`);
      notify('Template variasi berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus template variasi', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Template Variasi..." />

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
              background: 'var(--warning-light)',
              color: 'var(--warning)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Sliders size={19} />
          </div>
          <div>
            <div className="erp-topbar-title">Master Variasi Produk</div>
            <div className="erp-topbar-sub">
              Template varian produk seperti Aroma, Ukuran, Rasa, Kemasan, dan Warna
            </div>
          </div>
        </div>
        <div>
          <button type="button" className="erp-btn erp-btn-primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Tambah Variasi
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
              placeholder="Cari nama variasi atau nilai varian..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginLeft: 'auto' }}>
            Total: <strong style={{ color: 'var(--text-main)' }}>{filteredVariations.length}</strong> Template Variasi
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 260 }}>Nama Variasi</th>
                  <th>Daftar Nilai (Values)</th>
                  <th style={{ textAlign: 'center', width: 100 }}>Status</th>
                  <th style={{ textAlign: 'center', width: 110 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredVariations.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '44px 16px', color: 'var(--text-faint)' }}>
                      <Sliders size={36} style={{ margin: '0 auto 8px', opacity: 0.45 }} />
                      <div>Belum ada template variasi ditemukan</div>
                    </td>
                  </tr>
                ) : (
                  filteredVariations.map((v) => (
                    <tr key={v.id}>
                      <td style={{ fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 6,
                              background: 'var(--warning-light)',
                              color: '#d97706',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <Sliders size={14} />
                          </span>
                          <span>{v.name}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {Array.isArray(v.values) && v.values.length > 0 ? (
                            v.values.map((val: string, idx: number) => (
                              <span
                                key={idx}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '3px 9px',
                                  borderRadius: 6,
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  background: 'var(--warning-light)',
                                  color: '#b45309',
                                  border: '1px solid rgba(245, 158, 11, 0.25)',
                                }}
                              >
                                <Tag size={10} />
                                {val}
                              </span>
                            ))
                          ) : (
                            <span style={{ fontSize: 12, color: 'var(--text-faint)', fontStyle: 'italic' }}>
                              Belum ada nilai
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: v.is_active ? '#dcfce7' : '#f1f5f9',
                            color: v.is_active ? '#15803d' : '#64748b',
                          }}
                        >
                          {v.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                          <button
                            type="button"
                            className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-warning"
                            onClick={() => handleOpenEdit(v)}
                            title="Edit Variasi"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            type="button"
                            className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-danger"
                            onClick={() => handleDelete(v.id, v.name)}
                            title="Hapus Variasi"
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
          <div className="erp-modal" style={{ maxWidth: 500, width: '92%' }}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                {editingVariation ? 'Edit Template Variasi' : 'Tambah Template Variasi'}
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="erp-modal-body" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label className="erp-label">Nama Variasi *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Aroma Essential Oil, Ukuran Linen, Rasa"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="erp-input"
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label className="erp-label">Nilai Variasi (Values) *</label>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                    <input
                      type="text"
                      placeholder="Ketik nilai lalu tekan Tambah (misal: Lavender)"
                      value={valueInput}
                      onChange={(e) => setValueInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddValue();
                        }
                      }}
                      className="erp-input"
                      style={{ flex: 1 }}
                    />
                    <button
                      type="button"
                      onClick={handleAddValue}
                      className="erp-btn erp-btn-secondary"
                    >
                      Tambah
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                      padding: 12,
                      borderRadius: 8,
                      border: '1px dashed var(--border)',
                      background: 'var(--bg-secondary)',
                      minHeight: 54,
                    }}
                  >
                    {formData.values.length === 0 ? (
                      <span style={{ fontSize: 12, color: 'var(--text-faint)', fontStyle: 'italic' }}>
                        Belum ada nilai yang ditambahkan
                      </span>
                    ) : (
                      formData.values.map((val, idx) => (
                        <span
                          key={idx}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '4px 10px',
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            background: 'var(--warning-light)',
                            color: '#b45309',
                            border: '1px solid rgba(245, 158, 11, 0.3)',
                          }}
                        >
                          <span>{val}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveValue(idx)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              padding: 0,
                              color: '#b45309',
                            }}
                            title="Hapus nilai"
                          >
                            <X size={13} />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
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
                  {submitting ? 'Menyimpan...' : 'Simpan Variasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
