'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Warehouse, Search, Plus, Edit, Trash2, CheckCircle, AlertCircle, 
  X, MapPin, Layers, Box, ChevronRight, User, ShieldCheck, Grid 
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

const TYPES: Record<string, string> = {
  Main: 'Gudang utama', Central: 'Gudang utama', Branch: 'Gudang cabang', Transit: 'Hub / depo', Retail: 'Outlet', Store: 'Toko', Quarantine: 'Karantina',
  In_Transit: 'Sistem: di perjalanan', In_Room: 'Sistem: minibar kamar',
};
const isSystem = (w: any) => w.type === 'In_Transit' || w.type === 'In_Room';

export default function MasterWarehousePage() {
  const [locations, setLocations] = useState<{ id: string; name: string }[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Selected warehouse for Bins drawer/modal
  const [selectedWarehouse, setSelectedWarehouse] = useState<any>(null);
  const [bins, setBins] = useState<any[]>([]);
  const [loadingBins, setLoadingBins] = useState(false);

  // Warehouse Modal
  const [isWhModalOpen, setIsWhModalOpen] = useState(false);
  const [editingWh, setEditingWh] = useState<any>(null);

  // Bin Modal
  const [isBinModalOpen, setIsBinModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form State Warehouse
  const [whForm, setWhForm] = useState({
    code: '',
    name: '',
    type: 'Central',
    branch_id: '',
    capacity_cbm: 1000,
    address: '',
    manager_name: '',
    phone: '',
    is_active: true,
  });

  // Form State Bin
  const [binForm, setBinForm] = useState({
    code: '',
    aisle: 'A',
    rack: '01',
    shelf: '1',
    bin: '01',
    max_weight_kg: 500,
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const loadWarehouses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory/warehouses');
      setWarehouses(Array.isArray(res) ? res : res?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat gudang', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWarehouses();
    api.get('/inventory/warehouse-locations').then((res: any) => setLocations(res?.data || [])).catch(() => setLocations([]));
  }, [loadWarehouses]);

  const loadBins = async (whId: string) => {
    setLoadingBins(true);
    try {
      const res = await api.get(`/inventory/warehouses/${whId}/bins`);
      setBins(Array.isArray(res) ? res : res?.data || []);
    } catch (e: any) {
      notify(e?.message || 'Gagal memuat rak/bin', false);
    } finally {
      setLoadingBins(false);
    }
  };

  const handleSelectWarehouse = (wh: any) => {
    setSelectedWarehouse(wh);
    loadBins(wh.id);
  };

  const filteredWarehouses = useMemo(() => {
    return warehouses.filter(
      (w) =>
        search === '' ||
        w.name?.toLowerCase().includes(search.toLowerCase()) ||
        w.code?.toLowerCase().includes(search.toLowerCase()) ||
        w.manager_name?.toLowerCase().includes(search.toLowerCase()) ||
        w.address?.toLowerCase().includes(search.toLowerCase())
    );
  }, [warehouses, search]);

  const handleOpenAddWh = () => {
    setEditingWh(null);
    setWhForm({
      code: `GDG-${Date.now().toString().slice(-4)}`,
      name: '',
      type: 'Central',
      branch_id: '',
      capacity_cbm: 1000,
      address: '',
      manager_name: '',
      phone: '',
      is_active: true,
    });
    setIsWhModalOpen(true);
  };

  const handleOpenEditWh = (w: any) => {
    setEditingWh(w);
    setWhForm({
      code: w.code || '',
      name: w.name || '',
      type: w.type || 'Central',
      branch_id: w.branch_id || '',
      capacity_cbm: w.capacity_cbm || 1000,
      address: w.address || '',
      manager_name: w.manager_name || '',
      phone: w.phone || '',
      is_active: w.is_active !== undefined ? w.is_active : true,
    });
    setIsWhModalOpen(true);
  };

  const handleSaveWh = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whForm.name.trim() || !whForm.code.trim()) {
      notify('Kode dan Nama Gudang wajib diisi', false);
      return;
    }

    setSubmitting(true);
    const payload = { ...whForm, branch_id: whForm.branch_id || null };
    try {
      if (editingWh) {
        await api.put(`/inventory/warehouses/${editingWh.id}`, payload);
        notify('Gudang berhasil diperbarui');
      } else {
        await api.post('/inventory/warehouses', payload);
        notify('Gudang baru berhasil ditambahkan');
      }
      setIsWhModalOpen(false);
      loadWarehouses();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan gudang', false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteWh = async (w: any) => {
    if (!confirm(`Hapus gudang "${w.name}" (${w.code})?`)) return;
    try {
      await api.delete(`/inventory/warehouses/${w.id}`);
      notify('Gudang berhasil dihapus');
      if (selectedWarehouse?.id === w.id) {
        setSelectedWarehouse(null);
      }
      loadWarehouses();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus gudang', false);
    }
  };

  const handleOpenAddBin = () => {
    if (!selectedWarehouse) return;
    setBinForm({
      code: `BIN-${selectedWarehouse.code}-${Date.now().toString().slice(-4)}`,
      aisle: 'A',
      rack: '01',
      shelf: '1',
      bin: '01',
      max_weight_kg: 500,
      is_active: true,
    });
    setIsBinModalOpen(true);
  };

  const handleSaveBin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!binForm.code.trim()) {
      notify('Kode Bin wajib diisi', false);
      return;
    }

    setSubmitting(true);
    try {
      await api.post(`/inventory/warehouses/${selectedWarehouse.id}/bins`, binForm);
      notify('Bin/Rak berhasil ditambahkan');
      setIsBinModalOpen(false);
      loadBins(selectedWarehouse.id);
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan bin', false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Master Gudang & Lokasi Bin..." />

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
          <div className="erp-topbar-title">Master Gudang & Rak/Bin Lokasi</div>
          <div className="erp-topbar-sub">Gudang di satu lokasi maupun beda lokasi, beserta rak penyimpanannya</div>
        </div>
        <div>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenAddWh}>
            <Plus size={14} /> Tambah Gudang
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: selectedWarehouse ? '1.2fr 1fr' : '1fr', gap: 16 }}>
          {/* LEFT: WAREHOUSES TABLE */}
          <div>
            <div className="erp-card" style={{ padding: '14px 16px', marginBottom: 14, display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  type="text"
                  placeholder="Cari gudang, alamat, atau kepala gudang..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="erp-input"
                  style={{ paddingLeft: 34, width: '100%' }}
                />
              </div>
            </div>

            <div className="erp-card" style={{ overflow: 'hidden' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th style={{ width: 110 }}>Kode</th>
                    <th>Nama Gudang</th>
                    <th>Tipe</th>
                    <th>Kepala Gudang</th>
                    <th style={{ textAlign: 'right' }}>Kapasitas (m³)</th>
                    <th style={{ textAlign: 'center' }}>Rak/Bin</th>
                    <th style={{ textAlign: 'center', width: 90 }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWarehouses.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                        <Warehouse size={36} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                        <div>Belum ada data gudang</div>
                      </td>
                    </tr>
                  ) : (
                    filteredWarehouses.map((w) => {
                      const isSelected = selectedWarehouse?.id === w.id;
                      return (
                        <tr
                          key={w.id}
                          style={{
                            background: isSelected ? 'rgba(37, 99, 235, 0.06)' : undefined,
                            cursor: 'pointer',
                          }}
                          onClick={() => handleSelectWarehouse(w)}
                        >
                          <td style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 12 }}>{w.code}</td>
                          <td>
                            <div style={{ fontWeight: 600, color: '#1e293b' }}>{w.name}</div>
                            <div style={{ fontSize: 11, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <MapPin size={10} /> {[w.branch_name || 'Lokasi belum dipilih', w.address].filter(Boolean).join(' · ')}
                            </div>
                          </td>
                          <td>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: 10,
                              fontSize: 10,
                              fontWeight: 700,
                              background: w.type === 'Central' || w.type === 'Main' ? '#dbeafe' : w.type === 'Branch' ? '#fef3c7' : '#fee2e2',
                              color: w.type === 'Central' || w.type === 'Main' ? '#1d4ed8' : w.type === 'Branch' ? '#b45309' : '#b91c1c',
                            }}>
                              {TYPES[w.type] || w.type || 'Gudang utama'}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontSize: 12, fontWeight: 500 }}>{w.manager_name || '-'}</div>
                            <div style={{ fontSize: 10, color: '#94a3b8' }}>{w.phone || ''}</div>
                          </td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                            {w.capacity_cbm ? `${w.capacity_cbm.toLocaleString()} m³` : '-'}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <span style={{
                              fontSize: 11,
                              padding: '2px 8px',
                              borderRadius: 12,
                              background: '#f1f5f9',
                              fontWeight: 600,
                              color: '#334155',
                            }}>
                              {w.bins_count || 0} Bin
                            </span>
                          </td>
                          <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: isSystem(w) ? 'none' : 'flex', gap: 4, justifyContent: 'center' }}>
                              <button className="erp-btn icon-only" style={{ padding: 5 }} onClick={() => handleOpenEditWh(w)} title="Edit Gudang">
                                <Edit size={13} />
                              </button>
                              <button className="erp-btn icon-only danger" style={{ padding: 5 }} onClick={() => handleDeleteWh(w)} title="Hapus Gudang">
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* RIGHT: BINS / RACKS MANAGEMENT */}
          {selectedWarehouse && (
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Grid size={16} color="#2563eb" />
                    Tata Letak Bin: {selectedWarehouse.name}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>
                    Kode Gudang: {selectedWarehouse.code} • {bins.length} Lokasi Bin/Rak
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="erp-btn erp-btn-primary" style={{ fontSize: 11, padding: '5px 10px' }} onClick={handleOpenAddBin}>
                    <Plus size={12} /> Tambah Bin
                  </button>
                  <button className="erp-btn icon-only" onClick={() => setSelectedWarehouse(null)} title="Tutup Detail">
                    <X size={14} />
                  </button>
                </div>
              </div>

              {loadingBins ? (
                <div style={{ padding: 30, textAlign: 'center', color: '#94a3b8' }}>Memuat lokasi bin...</div>
              ) : bins.length === 0 ? (
                <div style={{ padding: 30, textAlign: 'center', color: '#94a3b8' }}>
                  <Box size={32} style={{ margin: '0 auto 6px', opacity: 0.5 }} />
                  <div>Belum ada data Bin/Rak di gudang ini</div>
                  <button className="erp-btn secondary" style={{ marginTop: 10, fontSize: 11 }} onClick={handleOpenAddBin}>
                    Tambah Bin Pertama
                  </button>
                </div>
              ) : (
                <div style={{ maxHeight: 520, overflowY: 'auto' }}>
                  <table className="erp-table" style={{ fontSize: 11 }}>
                    <thead>
                      <tr>
                        <th>Kode Bin</th>
                        <th>Lorong (Aisle)</th>
                        <th>Rak</th>
                        <th>Tingkat (Shelf)</th>
                        <th style={{ textAlign: 'right' }}>Max Beban</th>
                        <th style={{ textAlign: 'center' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bins.map((b) => (
                        <tr key={b.id}>
                          <td style={{ fontWeight: 700, fontFamily: 'monospace', color: '#2563eb' }}>{b.code}</td>
                          <td>Lorong {b.aisle}</td>
                          <td>Rak {b.rack}</td>
                          <td>Level {b.shelf} (Bin {b.bin})</td>
                          <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{b.max_weight_kg ? `${b.max_weight_kg} Kg` : '-'}</td>
                          <td style={{ textAlign: 'center' }}>
                            <span style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              fontSize: 9,
                              fontWeight: 600,
                              background: b.is_active ? '#dcfce7' : '#fee2e2',
                              color: b.is_active ? '#15803d' : '#b91c1c',
                            }}>
                              {b.is_active ? 'Siap' : 'Penuh'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* MODAL GUDANG */}
      {isWhModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 550, width: '90%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                {editingWh ? `Edit Gudang: ${editingWh.name}` : 'Tambah Gudang Baru'}
              </div>
              <button className="erp-btn icon-only" onClick={() => setIsWhModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveWh}>
              <div className="erp-modal-body" style={{ padding: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Kode Gudang *</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={whForm.code}
                      onChange={(e) => setWhForm({ ...whForm, code: e.target.value.toUpperCase() })}
                      required
                      placeholder="WH-01"
                    />
                  </div>
                  <div>
                    <label className="erp-label">Tipe Gudang</label>
                    <select
                      className="erp-input"
                      value={whForm.type}
                      onChange={(e) => setWhForm({ ...whForm, type: e.target.value })}
                    >
                      <option value={whForm.type === 'Main' ? 'Main' : 'Central'}>Gudang utama</option>
                      <option value="Branch">Gudang cabang / bagian</option>
                      <option value="Retail">Outlet</option>
                      <option value="Store">Toko</option>
                      <option value="Transit">Hub / depo</option>
                      <option value="Quarantine">Karantina / QC</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label" htmlFor="wh-branch">Lokasi (cabang)</label>
                  <select id="wh-branch" className="erp-input" style={{ width: '100%' }} value={whForm.branch_id} onChange={(e) => setWhForm({ ...whForm, branch_id: e.target.value })}>
                    <option value="">Belum dipilih</option>
                    {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                  <div className="erp-field-desc">Transfer ke gudang di lokasi lain harus dikirim dulu, lalu diterima di tujuan.</div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Nama Gudang *</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={whForm.name}
                    onChange={(e) => setWhForm({ ...whForm, name: e.target.value })}
                    required
                    placeholder="Contoh: Gudang Utama Logistik Jakarta"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Kepala / Manager Gudang</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={whForm.manager_name}
                      onChange={(e) => setWhForm({ ...whForm, manager_name: e.target.value })}
                      placeholder="Nama Supervisor"
                    />
                  </div>
                  <div>
                    <label className="erp-label">No. Telepon / HP</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={whForm.phone}
                      onChange={(e) => setWhForm({ ...whForm, phone: e.target.value })}
                      placeholder="081..."
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Kapasitas Volume (m³ / CBM)</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={whForm.capacity_cbm}
                    onChange={(e) => setWhForm({ ...whForm, capacity_cbm: Number(e.target.value) })}
                  />
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Alamat Lengkap</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    value={whForm.address}
                    onChange={(e) => setWhForm({ ...whForm, address: e.target.value })}
                    placeholder="Kawasan Pergudangan..."
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="wh_active"
                    checked={whForm.is_active}
                    onChange={(e) => setWhForm({ ...whForm, is_active: e.target.checked })}
                  />
                  <label htmlFor="wh_active" style={{ fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                    Gudang Aktif Beroperasi
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsWhModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Gudang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL BIN */}
      {isBinModalOpen && selectedWarehouse && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 450, width: '90%' }}>
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Tambah Lokasi Bin di {selectedWarehouse.name}</div>
              <button className="erp-btn icon-only" onClick={() => setIsBinModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveBin}>
              <div className="erp-modal-body" style={{ padding: 20 }}>
                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Kode Bin / Label Barcode *</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={binForm.code}
                    onChange={(e) => setBinForm({ ...binForm, code: e.target.value.toUpperCase() })}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Lorong (Aisle)</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={binForm.aisle}
                      onChange={(e) => setBinForm({ ...binForm, aisle: e.target.value.toUpperCase() })}
                      placeholder="A, B, C..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Nomor Rak</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={binForm.rack}
                      onChange={(e) => setBinForm({ ...binForm, rack: e.target.value })}
                      placeholder="01, 02..."
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                  <div>
                    <label className="erp-label">Tingkat (Shelf / Level)</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={binForm.shelf}
                      onChange={(e) => setBinForm({ ...binForm, shelf: e.target.value })}
                      placeholder="1, 2, 3..."
                    />
                  </div>
                  <div>
                    <label className="erp-label">Kotak / Bin</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={binForm.bin}
                      onChange={(e) => setBinForm({ ...binForm, bin: e.target.value })}
                      placeholder="01, 02..."
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label className="erp-label">Kapasitas Beban Maksimum (Kg)</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={binForm.max_weight_kg}
                    onChange={(e) => setBinForm({ ...binForm, max_weight_kg: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 20px' }}>
                <button type="button" className="erp-btn secondary" onClick={() => setIsBinModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Bin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
