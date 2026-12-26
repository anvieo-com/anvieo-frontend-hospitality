'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Plus, RefreshCw, Search, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Save, Check, Eye
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { LaundrySupplies, LaundrySupply, supplyError, supplyText } from '@/components/hotel/LaundrySupplies';

interface PackagingType {
  id: string;
  alias: string;
  packaging_name: string;
  is_default: boolean;
  is_active: boolean;
  supplies?: LaundrySupply[] | null;
}

export default function ReturnGarmentsInPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const [packagings, setPackagings] = useState<PackagingType[]>([]);
  const [search, setSearch] = useState('');

  // View Modal
  const [viewPackaging, setViewPackaging] = useState<PackagingType | null>(null);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [alias, setAlias] = useState('');
  const [packagingName, setPackagingName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [supplies, setSupplies] = useState<LaundrySupply[]>([]);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchPackagings = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/laundry/packaging');
      setPackagings(data || []);
    } catch (err: any) {
      console.error('Failed to load packagings:', err);
      notify(err?.message || 'Gagal memuat metode kemasan pengembalian.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackagings();
  }, []);

  const filtered = useMemo(() => {
    return packagings.filter(p => {
      return search === '' ||
        p.packaging_name.toLowerCase().includes(search.toLowerCase()) ||
        p.alias.toLowerCase().includes(search.toLowerCase());
    });
  }, [packagings, search]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setAlias('');
    setPackagingName('');
    setIsDefault(false);
    setSupplies([]);
    setShowModal(true);
  };

  const handleOpenEdit = (p: PackagingType) => {
    setEditingId(p.id);
    setAlias(p.alias);
    setPackagingName(p.packaging_name);
    setIsDefault(p.is_default);
    setSupplies(p.supplies || []);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alias.trim() || !packagingName.trim()) {
      notify('Alias dan Nama Kemasan wajib diisi.', false);
      return;
    }
    if (supplyError(supplies)) {
      notify(supplyError(supplies), false);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        alias: alias.trim().toUpperCase(),
        packaging_name: packagingName.trim(),
        is_default: isDefault,
        is_active: true,
        supplies
      };

      if (editingId) {
        await api.put(`/hotel/laundry/packaging/${editingId}`, payload);
        notify('Kemasan pengembalian berhasil diperbarui.');
      } else {
        await api.post('/hotel/laundry/packaging', payload);
        notify('Kemasan pengembalian baru berhasil ditambahkan.');
      }
      setShowModal(false);
      fetchPackagings();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menyimpan kemasan.'), false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus kemasan "${name}"?`)) return;
    try {
      await api.delete(`/hotel/laundry/packaging/${id}`);
      notify('Kemasan berhasil dihapus.');
      fetchPackagings();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus kemasan.', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat metode kemasan pengembalian..." />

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
            padding: '10px 16px',
            borderRadius: 8,
            background: toast.ok ? '#10b981' : '#ef4444',
            color: '#fff',
            fontWeight: 600,
            fontSize: 13,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          }}
        >
          {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Box size={18} color="var(--brand, #2563eb)" />
            <span>Master Kemasan Pengembalian (Return Garments In)</span>
          </div>
          <div className="erp-topbar-sub">
            Master Data &middot; Laundry &middot; Pilihan Kemasan Pengantaran: Gantungan Baju (Hanger), Laundry Bag, Kotak Lipat (Box)
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchPackagings} title="Refresh">
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate} style={{ fontWeight: 700 }}>
            <Plus size={14} /> Tambah Kemasan
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16 }}>
          <div style={{ position: 'relative', maxWidth: 360 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari kemasan pengantaran..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="erp-card">
          <div className="erp-card-header">
            <span style={{ fontWeight: 700, fontSize: 13 }}>Daftar Kemasan Pengembalian Pakaian ({filtered.length})</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 120 }}>Alias</th>
                  <th style={{ minWidth: 200 }}>Nama Kemasan Pengantaran</th>
                  <th style={{ width: 130, textAlign: 'center' }}>Default Mode</th>
                  <th style={{ width: 195, textAlign: 'center', whiteSpace: 'nowrap' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Belum ada metode kemasan yang terdaftar.
                    </td>
                  </tr>
                ) : (
                  filtered.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--brand)' }}>
                        {p.alias}
                      </td>
                      <td style={{ fontWeight: 600, fontSize: 12.5 }}>
                        {p.packaging_name}
                        {!!p.supplies?.length && <div style={{ fontWeight: 400, fontSize: 11.5, marginTop: 2 }}>Bahan: {p.supplies.map(supplyText).join(', ')}</div>}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {p.is_default ? (
                          <span className="chip chip-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Check size={11} /> Default
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>-</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 5, justifyContent: 'center', alignItems: 'center' }}>
                          <button
                            className="erp-btn erp-btn-secondary"
                            style={{ padding: '3px 8px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => setViewPackaging(p)}
                            title="Lihat Detail Kemasan"
                          >
                            <Eye size={11} /> View
                          </button>
                          <button
                            className="erp-btn"
                            style={{ padding: '3px 8px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => handleOpenEdit(p)}
                            title="Edit Kemasan"
                          >
                            <Edit2 size={11} /> Edit
                          </button>
                          <button
                            className="erp-btn erp-btn-danger"
                            style={{ padding: '3px 8px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            onClick={() => handleDelete(p.id, p.packaging_name)}
                            title="Hapus Kemasan"
                          >
                            <Trash2 size={11} /> Delete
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

      {/* DRAWER CREATE / EDIT KEMASAN (RIGHT SLIDER) */}
      {showModal && (
        <div className="erp-drawer-overlay" onClick={() => setShowModal(false)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '540px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                {editingId ? 'Edit Kemasan Pengembalian' : 'Tambah Kemasan Baru'}
              </div>
              <button className="erp-drawer-close" onClick={() => setShowModal(false)} title="Tutup Slider">&times;</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: '20px' }}>
                <div className="erp-field">
                  <label className="erp-label">Alias (Singkatan) *</label>
                  <input
                    className="erp-input"
                    value={alias}
                    onChange={e => setAlias(e.target.value)}
                    placeholder="Contoh: HAN, BAG, BOX"
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Kemasan *</label>
                  <input
                    className="erp-input"
                    value={packagingName}
                    onChange={e => setPackagingName(e.target.value)}
                    placeholder="Contoh: Gantungan Baju (Hanger)"
                    required
                  />
                </div>

                <div style={{ marginTop: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                    <input
                      type="checkbox"
                      checked={isDefault}
                      onChange={e => setIsDefault(e.target.checked)}
                    />
                    <span><strong>Tandai sebagai Default</strong> (terpilih otomatis saat intake tamu)</span>
                  </label>
                </div>
                <LaundrySupplies rows={supplies} onChange={setSupplies} defaultBasis="PIECE" />
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Kemasan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DRAWER VIEW DETAIL KEMASAN (RIGHT SLIDER) */}
      {viewPackaging && (
        <div className="erp-drawer-overlay" onClick={() => setViewPackaging(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '540px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 16, fontWeight: 700 }}>
                <Eye size={16} style={{ color: 'var(--brand)' }} />
                <span>Detail Kemasan Pengembalian</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setViewPackaging(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase' }}>Kode Alias</div>
                  <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 16, color: 'var(--brand)' }}>{viewPackaging.alias}</div>
                </div>
                <div>
                  {viewPackaging.is_default ? (
                    <span className="chip chip-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Check size={11} /> Default Mode
                    </span>
                  ) : (
                    <span className="chip chip-secondary">Opsional</span>
                  )}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Nama Kemasan Pengantaran</div>
                <div style={{ fontWeight: 600, fontSize: 14, marginTop: 2 }}>{viewPackaging.packaging_name}</div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Bahan dari gudang</div>
                <div style={{ fontSize: 12.5, marginTop: 2 }}>{viewPackaging.supplies?.length ? viewPackaging.supplies.map((s, i) => <div key={i}>{supplyText(s)}</div>) : 'Belum ada takaran.'}</div>
              </div>

              <div style={{ background: 'var(--bg-card-subtle, rgba(0,0,0,0.02))', padding: 10, borderRadius: 6 }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Status Penggunaan</div>
                <div style={{ fontWeight: 600, fontSize: 12, color: viewPackaging.is_active !== false ? '#10b981' : '#ef4444', marginTop: 2 }}>
                  {viewPackaging.is_active !== false ? 'Aktif (Dapat dipilih saat Intake Tamu)' : 'Non-aktif'}
                </div>
              </div>
            </div>
            <div className="erp-drawer-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  const p = viewPackaging;
                  setViewPackaging(null);
                  handleOpenEdit(p);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Edit2 size={13} /> Edit Kemasan
              </button>
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setViewPackaging(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
