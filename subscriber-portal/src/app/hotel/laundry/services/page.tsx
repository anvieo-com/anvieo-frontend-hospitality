'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles, Plus, RefreshCw, Search, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Save, Check, Eye
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { LaundrySupplies, LaundrySupply, supplyError, supplyText } from '@/components/hotel/LaundrySupplies';

interface LaundryService {
  id: string;
  alias: string;
  name: string;
  description?: string;
  is_default: boolean;
  is_active: boolean;
  sort_order: number;
  supplies?: LaundrySupply[] | null;
}

export default function LaundryServicesPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const [services, setServices] = useState<LaundryService[]>([]);
  const [search, setSearch] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [alias, setAlias] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);
  const [supplies, setSupplies] = useState<LaundrySupply[]>([]);
  const [viewService, setViewService] = useState<LaundryService | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchServices = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/laundry/services');
      setServices(data || []);
    } catch (err: any) {
      console.error('Failed to load services:', err);
      notify(err?.message || 'Gagal memuat jasa laundry.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const filtered = useMemo(() => {
    return services.filter(s => {
      return search === '' ||
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.alias.toLowerCase().includes(search.toLowerCase());
    });
  }, [services, search]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setAlias('');
    setName('');
    setDescription('');
    setIsDefault(false);
    setSortOrder(services.length + 1);
    setSupplies([]);
    setShowModal(true);
  };

  const handleOpenEdit = (s: LaundryService) => {
    setEditingId(s.id);
    setAlias(s.alias);
    setName(s.name);
    setDescription(s.description || '');
    setIsDefault(s.is_default);
    setSortOrder(s.sort_order);
    setSupplies(s.supplies || []);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alias.trim() || !name.trim()) {
      notify('Alias dan Nama Jasa wajib diisi.', false);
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
        name: name.trim(),
        description: description.trim() || null,
        is_default: isDefault,
        is_active: true,
        sort_order: sortOrder,
        supplies
      };

      if (editingId) {
        await api.put(`/hotel/laundry/services/${editingId}`, payload);
        notify('Jasa laundry berhasil diperbarui.');
      } else {
        await api.post('/hotel/laundry/services', payload);
        notify('Jasa laundry baru berhasil ditambahkan.');
      }
      setShowModal(false);
      fetchServices();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menyimpan jasa laundry.'), false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, svcName: string) => {
    if (!confirm(`Hapus jenis jasa laundry "${svcName}"?`)) return;
    try {
      await api.delete(`/hotel/laundry/services/${id}`);
      notify('Jasa laundry berhasil dihapus.');
      fetchServices();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus jasa laundry.', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat jasa laundry..." />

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
            <Sparkles size={18} color="var(--brand, #2563eb)" />
            <span>Master Jenis Jasa Laundry (Laundry Services)</span>
          </div>
          <div className="erp-topbar-sub">
            Master Data &middot; Laundry &middot; Cuci Basah (Washing), Setrika (Ironing), Cuci Kering (Dry Cleaning), Pressing
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchServices} title="Refresh">
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate} style={{ fontWeight: 700 }}>
            <Plus size={14} /> Tambah Jasa Baru
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {/* Search */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16 }}>
          <div style={{ position: 'relative', maxWidth: 360 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari alias atau nama jasa..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Daftar Layanan Jasa Laundry ({filtered.length})</span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 100 }}>Alias</th>
                  <th style={{ minWidth: 180 }}>Nama Jasa</th>
                  <th>Keterangan / Deskripsi Operasional</th>
                  <th style={{ width: 130, textAlign: 'center' }}>Default Service</th>
                  <th style={{ width: 190, textAlign: 'center', whiteSpace: 'nowrap' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Belum ada jasa laundry yang terdaftar.
                    </td>
                  </tr>
                ) : (
                  filtered.map(s => (
                    <tr key={s.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--brand)' }}>
                        {s.alias}
                      </td>
                      <td style={{ fontWeight: 600, fontSize: 12.5 }}>
                        {s.name}
                      </td>
                      <td style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                        {s.description || '-'}
                        {!!s.supplies?.length && <div style={{ color: 'var(--text-main)', marginTop: 2 }}>Bahan: {s.supplies.map(supplyText).join(', ')}</div>}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {s.is_default ? (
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
                            style={{ padding: '3px 7px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                            onClick={() => setViewService(s)}
                            title="Lihat Detail Jasa"
                          >
                            <Eye size={11} /> View
                          </button>
                          <button
                            className="erp-btn"
                            style={{ padding: '3px 7px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                            onClick={() => handleOpenEdit(s)}
                            title="Edit Jasa"
                          >
                            <Edit2 size={11} /> Edit
                          </button>
                          <button
                            className="erp-btn erp-btn-danger"
                            style={{ padding: '3px 7px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                            onClick={() => handleDelete(s.id, s.name)}
                            title="Hapus Jasa"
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

      {/* DRAWER CREATE / EDIT JASA (RIGHT SLIDER) */}
      {showModal && (
        <div className="erp-drawer-overlay" onClick={() => setShowModal(false)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '560px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ fontSize: 16, fontWeight: 700 }}>
                {editingId ? 'Edit Jasa Laundry' : 'Tambah Jasa Laundry Baru'}
              </div>
              <button className="erp-drawer-close" onClick={() => setShowModal(false)} title="Tutup Slider">&times;</button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: '20px' }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Alias (Kode Singkat) *</label>
                    <input
                      className="erp-input"
                      value={alias}
                      onChange={e => setAlias(e.target.value)}
                      placeholder="Contoh: WAS, IRO, DRY"
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Urutan Sortir</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={sortOrder}
                      onChange={e => setSortOrder(parseInt(e.target.value) || 0)}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Jasa Laundry *</label>
                  <input
                    className="erp-input"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Contoh: Cuci Basah (Washing)"
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi Operasional</label>
                  <input
                    className="erp-input"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Contoh: Pencucian dengan deterjen higienis dan pewangi segar."
                  />
                </div>

                <div style={{ marginTop: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                    <input
                      type="checkbox"
                      checked={isDefault}
                      onChange={e => setIsDefault(e.target.checked)}
                    />
                    <span><strong>Tandai sebagai Default Service</strong> (otomatis terpilih saat input pesanan baru, dan takarannya dipakai untuk linen harian)</span>
                  </label>
                </div>
                <LaundrySupplies rows={supplies} onChange={setSupplies} defaultBasis="KG" />
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Jasa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DRAWER VIEW DETAIL JASA (RIGHT SLIDER) */}
      {viewService && (
        <div className="erp-drawer-overlay" onClick={() => setViewService(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '560px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 16, fontWeight: 700 }}>
                <Eye size={16} style={{ color: 'var(--brand)' }} />
                <span>Detail Layanan Jasa Laundry</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setViewService(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase' }}>Kode Alias</div>
                  <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 16, color: 'var(--brand)' }}>{viewService.alias}</div>
                </div>
                <div>
                  {viewService.is_default ? (
                    <span className="chip chip-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Check size={11} /> Default Service
                    </span>
                  ) : (
                    <span className="chip chip-secondary">Standard</span>
                  )}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Nama Layanan</div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{viewService.name}</div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Keterangan / Deskripsi Operasional</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-sub)', marginTop: 2 }}>{viewService.description || 'Tidak ada catatan.'}</div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Bahan dari gudang</div>
                <div style={{ fontSize: 12.5, marginTop: 2 }}>{viewService.supplies?.length ? viewService.supplies.map((s, i) => <div key={i}>{supplyText(s)}</div>) : 'Belum ada takaran.'}</div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, background: 'var(--bg-card-subtle, rgba(0,0,0,0.02))', padding: 10, borderRadius: 6 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Urutan Tampilan</div>
                  <div style={{ fontWeight: 600, fontSize: 12 }}>{viewService.sort_order}</div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Status</div>
                  <div style={{ fontWeight: 600, fontSize: 12, color: viewService.is_active !== false ? '#10b981' : '#ef4444' }}>
                    {viewService.is_active !== false ? 'Aktif' : 'Non-aktif'}
                  </div>
                </div>
              </div>
            </div>
            <div className="erp-drawer-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  const s = viewService;
                  setViewService(null);
                  handleOpenEdit(s);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Edit2 size={13} /> Edit Jasa
              </button>
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setViewService(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
