'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Scale, Search, Plus, Edit, Trash2, CheckCircle, AlertCircle, X, ArrowRightLeft } from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function MasterUOMPage() {
  const [uoms, setUoms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUom, setEditingUom] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    category: 'Unit',
    is_base_unit: false,
    ratio_to_base: 1.0,
    decimals: 0,
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory/uom');
      setUoms(Array.isArray(res) ? res : res?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat satuan', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredUoms = useMemo(() => {
    return uoms.filter(
      (u) =>
        search === '' ||
        u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.code?.toLowerCase().includes(search.toLowerCase()) ||
        u.category?.toLowerCase().includes(search.toLowerCase())
    );
  }, [uoms, search]);

  const handleOpenAdd = () => {
    setEditingUom(null);
    setFormData({
      code: '',
      name: '',
      category: 'Unit',
      is_base_unit: false,
      ratio_to_base: 1.0,
      decimals: 0,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (u: any) => {
    setEditingUom(u);
    setFormData({
      code: u.code || '',
      name: u.name || '',
      category: u.category || 'Unit',
      is_base_unit: u.is_base_unit || false,
      ratio_to_base: u.ratio_to_base || 1.0,
      decimals: u.decimals || 0,
      is_active: u.is_active !== undefined ? u.is_active : true,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      notify('Kode dan Nama Satuan wajib diisi', false);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        ratio_to_base: Number(formData.ratio_to_base),
        decimals: Number(formData.decimals),
      };

      if (editingUom) {
        await api.put(`/inventory/uom/${editingUom.id}`, payload);
        notify('Satuan berhasil diperbarui');
      } else {
        await api.post('/inventory/uom', payload);
        notify('Satuan berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan satuan', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (u: any) => {
    if (!confirm(`Hapus satuan "${u.name}" (${u.code})?`)) return;
    try {
      await api.delete(`/inventory/uom/${u.id}`);
      notify('Satuan berhasil dihapus');
      loadData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus satuan', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Master Satuan..." />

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
          <div className="erp-topbar-title">Master Satuan (UOM) & Konversi</div>
          <div className="erp-topbar-sub">Unit of Measure untuk pengadaan, penyimpanan, dan penjualan (Pcs, Box, Lusin, Kg, Karton)</div>
        </div>
        <div>
          <button className="erp-btn primary" onClick={handleOpenAdd}>
            <Plus size={14} /> Tambah Satuan
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: '14px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Cari kode satuan, nama, atau kategori..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="erp-input"
              style={{ paddingLeft: 34, width: '100%' }}
            />
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-faint)', marginLeft: 'auto' }}>
            Total: <strong>{uoms.length}</strong> Satuan
          </div>
        </div>

        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 120 }}>Kode Satuan</th>
                <th>Nama Satuan</th>
                <th>Kategori Dimensi</th>
                <th style={{ textAlign: 'center' }}>Satuan Dasar?</th>
                <th style={{ textAlign: 'right' }}>Rasio ke Satuan Dasar</th>
                <th style={{ textAlign: 'center' }}>Desimal</th>
                <th style={{ textAlign: 'center', width: 90 }}>Status</th>
                <th style={{ textAlign: 'center', width: 100 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredUoms.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                    <Scale size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                    <div>Belum ada data satuan ditemukan</div>
                  </td>
                </tr>
              ) : (
                filteredUoms.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 12 }}>{u.code}</td>
                    <td style={{ fontWeight: 600, color: '#1e293b' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Scale size={13} color="#0284c7" />
                        {u.name}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: 11, background: '#f1f5f9', padding: '2px 8px', borderRadius: 10 }}>
                        {u.category || 'Unit'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {u.is_base_unit ? (
                        <span style={{ fontSize: 11, background: '#dcfce7', color: '#16a34a', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>
                          ✓ Ya (Dasar)
                        </span>
                      ) : (
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>Turunan</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                        <ArrowRightLeft size={11} color="#64748b" />
                        1 {u.code} = {u.ratio_to_base} Base
                      </div>
                    </td>
                    <td style={{ textAlign: 'center', fontFamily: 'monospace' }}>{u.decimals ?? 0}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{
                        padding: '2px 6px',
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 600,
                        background: u.is_active ? '#e0f2fe' : '#f1f5f9',
                        color: u.is_active ? '#0369a1' : '#64748b',
                      }}>
                        {u.is_active ? 'Aktif' : 'Non-Aktif'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        <button className="erp-btn icon-only" style={{ padding: 5 }} onClick={() => handleOpenEdit(u)} title="Edit Satuan">
                          <Edit size={13} />
                        </button>
                        <button className="erp-btn icon-only danger" style={{ padding: 5 }} onClick={() => handleDelete(u)} title="Hapus Satuan">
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
                {editingUom ? `Edit Satuan: ${editingUom.code}` : 'Tambah Satuan Baru'}
              </div>
              <button className="erp-btn icon-only" onClick={() => setIsModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="erp-modal-body" style={{ padding: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Kode Satuan *</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      required
                      placeholder="PCS, BOX, CTN, KG"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Kategori Satuan</label>
                    <select
                      className="erp-input"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    >
                      <option value="Unit">Unit / Satuan Buah</option>
                      <option value="Weight">Berat (Weight)</option>
                      <option value="Volume">Volume / Cairan</option>
                      <option value="Length">Panjang / Dimensi</option>
                      <option value="Packaging">Kemasan / Packaging</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Nama Satuan Lengkap *</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="Pieces, Box (Isi 12), Karton, Kilogram"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Rasio Konversi ke Base Unit</label>
                    <input
                      type="number"
                      step="any"
                      className="erp-input"
                      value={formData.ratio_to_base}
                      onChange={(e) => setFormData({ ...formData, ratio_to_base: Number(e.target.value) })}
                      required
                    />
                    <span style={{ fontSize: 10, color: '#64748b' }}>Contoh: 1 Box = 12 Pcs (rasio = 12)</span>
                  </div>

                  <div>
                    <label className="erp-label">Presisi Desimal</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.decimals}
                      onChange={(e) => setFormData({ ...formData, decimals: Number(e.target.value) })}
                      min="0"
                      max="4"
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="is_base_unit"
                    checked={formData.is_base_unit}
                    onChange={(e) => setFormData({ ...formData, is_base_unit: e.target.checked })}
                  />
                  <label htmlFor="is_base_unit" style={{ fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                    Merupakan Satuan Dasar Terkecil (Base Unit)
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="uom_active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  />
                  <label htmlFor="uom_active" style={{ fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                    Satuan Aktif
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Satuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
