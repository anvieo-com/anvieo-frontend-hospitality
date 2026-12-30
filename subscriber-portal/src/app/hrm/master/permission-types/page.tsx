'use client';

import React, { useState, useEffect, useCallback } from 'react';
import LoadingOverlay from "@/components/LoadingOverlay";
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, FileText, X, CheckCircle, AlertCircle, Camera } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function MasterPermissionTypesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    requires_photo: false,
    is_active: true,
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/master/permission-types');

  const endpoint = '/hrm/master/tipe-ijin';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint);
      setItems(Array.isArray(data) ? data : []);
      setLoadError('');
    } catch (err) {
      setLoadError(apiErrorMessage(err, 'Data tipe izin gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openAdd = () => {
    setEditId(null);
    setForm({
      code: '',
      name: '',
      description: '',
      requires_photo: false,
      is_active: true,
    });
    setShowModal(true);
  };

  const openEdit = (item: any) => {
    setEditId(item.id);
    setForm({
      code: item.code || '',
      name: item.name || '',
      description: item.description || '',
      requires_photo: item.requires_photo ?? false,
      is_active: item.is_active ?? true,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      setToast({ message: 'Nama tipe izin wajib diisi!', type: 'error' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(), // kosong = dibuat server dari namanya
        name: form.name.trim(),
        description: form.description.trim() || null,
        requires_photo: form.requires_photo,
        is_active: form.is_active,
      };

      if (editId) {
        await apiRequest(`${endpoint}/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(payload) });
      }

      setToast({ message: 'Data tipe izin berhasil disimpan!', type: 'success' });
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menyimpan data'), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Hapus tipe izin "${name}"? Pilihannya hilang dari formulir di portal dan aplikasi karyawan. Pengajuan lama tidak berubah.`)) return;
    try {
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setToast({ message: 'Data berhasil dihapus!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menghapus data'), type: 'error' });
    }
  };

  const filtered = items.filter((item: any) =>
    !search ||
    (item.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.code || '').toLowerCase().includes(search.toLowerCase()) ||
    (item.description || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Master Tipe Izin</div>
          <div className="erp-topbar-sub">Tipe yang aktif menjadi pilihan jenis ijin di portal dan aplikasi karyawan</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-sub, #94a3b8)' }} />
            <input
              className="erp-input"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari tipe izin..."
              style={{ paddingLeft: 32, width: 220 }}
            />
          </div>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" style={{ whiteSpace: 'nowrap', flexShrink: 0 }} onClick={openAdd}>
              <Plus size={14} /> Tambah Tipe Izin
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {loading ? (
            <LoadingOverlay loading text="Memuat data tipe izin..." />
          ) : loadError ? (
            <div className="erp-empty" style={{ padding: 40, textAlign: 'center', color: 'var(--text-sub)' }}>
              <p style={{ fontWeight: 700, margin: '0 0 4px', color: 'var(--text-main)' }}>Tipe izin belum bisa dimuat</p>
              <p style={{ fontSize: 12, margin: '0 0 12px' }}>{loadError}</p>
              <button className="erp-btn" onClick={fetchData}>Coba lagi</button>
            </div>
          ) : filtered.length === 0 && search ? (
            <div className="erp-empty" style={{ padding: 40, textAlign: 'center', color: 'var(--text-sub)' }}>
              Tidak ada tipe izin yang cocok dengan &quot;{search}&quot;.
            </div>
          ) : filtered.length === 0 ? (
            <div className="erp-empty" style={{ padding: 40, textAlign: 'center', color: 'var(--text-sub)' }}>
              <FileText size={36} style={{ marginBottom: 8, opacity: 0.5 }} />
              <p style={{ fontWeight: 700, margin: '0 0 4px', color: 'var(--text-main)' }}>Belum Ada Tipe Izin</p>
              <p style={{ fontSize: 12, margin: 0 }}>Klik &quot;Tambah Tipe Izin&quot; untuk menambahkan jenis izin baru.</p>
            </div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>No</th>
                  <th>Kode</th>
                  <th>Nama Tipe Izin</th>
                  <th>Deskripsi</th>
                  <th style={{ textAlign: 'center' }}>Wajib Foto / Bukti</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th style={{ width: 100, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any, idx: number) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td>
                      <code style={{ fontSize: 11, background: 'var(--surface-hover, #f1f5f9)', padding: '2px 6px', borderRadius: 4, color: 'var(--brand, #2563eb)' }}>
                        {item.code || '-'}
                      </code>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>{item.name || '—'}</td>
                    <td style={{ color: 'var(--text-sub)', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.description || '—'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${item.requires_photo ? 'chip-warning' : 'chip-info'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        {item.requires_photo ? <><Camera size={11} /> Wajib Foto</> : 'Opsional'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className={`chip ${item.is_active ? 'chip-success' : 'chip-danger'}`}>
                        {item.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        {canUpdate && (
                          <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit">
                            <Edit2 size={13} color="#3b82f6" />
                          </button>
                        )}
                        {canDelete && (
                          <button className="erp-btn-icon" onClick={() => handleDelete(item.id, item.name)} title="Hapus">
                            <Trash2 size={13} color="#ef4444" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>{filtered.length} tipe izin terdaftar</span>
      </div>

      {/* Modal Add / Edit */}
      {showModal && (
        <div className="erp-overlay" onClick={() => setShowModal(false)}>
          <div className="erp-modal" style={{ width: 440, maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{editId ? 'Edit' : 'Tambah'} Tipe Izin</span>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Nama Tipe Izin <span style={{ color: '#ef4444' }}>*</span></label>
                  <input
                    className="erp-input"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Datang Terlambat, Izin Sakit"
                  />
                </div>
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Kode (Opsional)</label>
                  <input
                    className="erp-input"
                    value={form.code}
                    onChange={e => setForm({ ...form, code: e.target.value })}
                    placeholder="Contoh: LATE, SICK, EARLY_OUT"
                  />
                </div>
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Deskripsi</label>
                  <textarea
                    className="erp-textarea"
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    placeholder="Penjelasan ketentuan tipe izin..."
                    rows={3}
                  />
                </div>
              </div>
              <div className="erp-form-row" style={{ display: 'flex', gap: 20 }}>
                <div className="erp-field" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    className="erp-checkbox"
                    checked={form.requires_photo}
                    onChange={e => setForm({ ...form, requires_photo: e.target.checked })}
                    id="requires_photo"
                  />
                  <label className="erp-label" htmlFor="requires_photo" style={{ margin: 0, cursor: 'pointer' }}>
                    Wajib Bukti Foto
                  </label>
                </div>
                <div className="erp-field" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    className="erp-checkbox"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                    id="is_active_perm"
                  />
                  <label className="erp-label" htmlFor="is_active_perm" style={{ margin: 0, cursor: 'pointer' }}>
                    Status Aktif
                  </label>
                </div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px',
          background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
          borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b',
        }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
