'use client';

import React, { useState, useEffect } from 'react';
import {
  Layers, Copy, Plus, Save, Search, RefreshCw, CheckCircle,
  AlertCircle, X, Check, BedDouble, ArrowRight
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface RoomType {
  id: string;
  name: string;
}

interface MinibarItem {
  id: string;
  item_code: string;
  item_name: string;
  category: string;
  unit: string;
}

interface AllocationRecord {
  id: string;
  room_type_id: string;
  item_id: string;
  par_quantity: number;
  item_code: string;
  item_name: string;
  category: string;
  selling_price: number;
  unit: string;
}

export default function MinibarAllocationsPage() {
  const [loading, setLoading] = useState(true);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [items, setItems] = useState<MinibarItem[]>([]);
  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState<string>('');
  const [allocations, setAllocations] = useState<{ [itemId: string]: number }>({});
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Copy-Overwrite Drawer / Modal
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [sourceRoomTypeId, setSourceRoomTypeId] = useState<string>('');
  const [selectedTargetRoomTypes, setSelectedTargetRoomTypes] = useState<string[]>([]);
  const [replaceIfExist, setReplaceIfExist] = useState(true);
  const [copying, setCopying] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadInitial = async () => {
    setLoading(true);
    try {
      const [rtRes, iRes] = await Promise.all([
        api.get('/hotel/room-types'),
        api.get('/hotel/minibar/items'),
      ]);
      setRoomTypes(rtRes || []);
      setItems(iRes || []);
      if (rtRes && rtRes.length > 0) {
        setSelectedRoomTypeId(rtRes[0].id);
        setSourceRoomTypeId(rtRes[0].id);
        if (rtRes.length > 1) {
          setSelectedTargetRoomTypes([rtRes[1].id]);
        }
      }
    } catch (err: any) {
      notify(err.message || 'Gagal memuat tipe kamar & item minibar', false);
    } finally {
      setLoading(false);
    }
  };

  const loadAllocationsForRoomType = async (rtId: string) => {
    if (!rtId) return;
    setLoading(true);
    try {
      const data: AllocationRecord[] = await api.get(`/hotel/minibar/allocations?room_type_id=${rtId}`);
      const map: { [itemId: string]: number } = {};
      data.forEach(a => {
        map[a.item_id] = a.par_quantity;
      });
      setAllocations(map);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat alokasi par stock', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  useEffect(() => {
    if (selectedRoomTypeId) {
      loadAllocationsForRoomType(selectedRoomTypeId);
    }
  }, [selectedRoomTypeId]);

  const handleQtyChange = (itemId: string, qty: number) => {
    setAllocations(prev => ({
      ...prev,
      [itemId]: Math.max(0, qty),
    }));
  };

  const handleSaveAllocations = async () => {
    if (!selectedRoomTypeId) return;
    setSaving(true);
    try {
      const payloadItems = items.map(it => ({
        item_id: it.id,
        par_quantity: allocations[it.id] ?? 0,
      }));

      await api.post('/hotel/minibar/allocations/bulk', {
        room_type_id: selectedRoomTypeId,
        items: payloadItems,
      });

      notify('Alokasi Par Stock minibar berhasil disimpan!');
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan alokasi', false);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyOverwrite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceRoomTypeId || selectedTargetRoomTypes.length === 0) {
      notify('Pilih minimal satu tipe kamar target tujuan', false);
      return;
    }
    setCopying(true);
    try {
      await api.post('/hotel/minibar/allocations/copy-overwrite', {
        source_room_type_id: sourceRoomTypeId,
        target_room_type_ids: selectedTargetRoomTypes,
        replace_if_item_exist: replaceIfExist,
      });
      notify(`Berhasil menyalin par stock minibar ke ${selectedTargetRoomTypes.length} tipe kamar!`);
      setIsCopyModalOpen(false);
      if (selectedTargetRoomTypes.includes(selectedRoomTypeId)) {
        loadAllocationsForRoomType(selectedRoomTypeId);
      }
    } catch (err: any) {
      notify(err.message || 'Gagal menyalin par stock', false);
    } finally {
      setCopying(false);
    }
  };

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={18} color="var(--brand)" />
            <span>Standard Minibar Par Stock Allocations</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Minibar Management &middot; Konfigurasi kuota par level standar barang minibar per tipe kamar hotel
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={() => setIsCopyModalOpen(true)}>
            <Copy size={14} />
            <span>Salin / Timpa ke Tipe Kamar Lain</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleSaveAllocations} disabled={saving}>
            <Save size={14} />
            <span>{saving ? 'Menyimpan...' : 'Simpan Alokasi'}</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {toast && (
          <div
            className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
            style={{
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              borderRadius: 8,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Room type picker */}
        <div className="erp-card" style={{ marginBottom: 16, padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BedDouble size={18} color="var(--brand, #2563eb)" />
              <label style={{ fontWeight: 800, fontSize: 13 }}>Pilih Tipe Kamar:</label>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {roomTypes.map(rt => (
                <button
                  key={rt.id}
                  className={`erp-btn ${selectedRoomTypeId === rt.id ? 'erp-btn-primary' : ''}`}
                  onClick={() => setSelectedRoomTypeId(rt.id)}
                >
                  {rt.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Par levels matrix table */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 800, fontSize: 13.5 }}>
              Daftar Barang &amp; Kuota Par Standar (Kamar {roomTypes.find(r => r.id === selectedRoomTypeId)?.name || 'Kamar'})
            </span>
            <span style={{ fontSize: 11, color: '#64748b' }}>
              Nilai Par adalah jumlah botol/kaleng/bungkus yang wajib tersedia setiap kali kamar dibersihkan
            </span>
          </div>
          <div className="erp-table-responsive">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Kode &amp; Nama Barang</th>
                  <th>Kategori</th>
                  <th>Satuan</th>
                  <th style={{ width: 180, textAlign: 'center' }}>Kuota Par Standar</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '30px 0', color: '#64748b' }}>
                      Belum ada katalog barang minibar.
                    </td>
                  </tr>
                ) : (
                  items.map(it => {
                    const currentPar = allocations[it.id] ?? 0;
                    return (
                      <tr key={it.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--brand, #2563eb)' }}>{it.item_name}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{it.item_code}</div>
                        </td>
                        <td>
                          <span className="chip chip-neutral" style={{ textTransform: 'capitalize', fontSize: 10.5 }}>
                            {it.category.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td style={{ textTransform: 'uppercase', fontSize: 12 }}>{it.unit}</td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              className="erp-btn-icon erp-btn-icon-sm"
                              onClick={() => handleQtyChange(it.id, currentPar - 1)}
                              title="Kurangi Par"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              className="erp-input"
                              style={{ width: 60, textAlign: 'center', fontWeight: 800 }}
                              min={0}
                              value={currentPar}
                              onChange={e => handleQtyChange(it.id, Number(e.target.value))}
                            />
                            <button
                              type="button"
                              className="erp-btn-icon erp-btn-icon-sm"
                              onClick={() => handleQtyChange(it.id, currentPar + 1)}
                              title="Tambah Par"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td style={{ fontSize: 12, color: currentPar > 0 ? '#10b981' : '#94a3b8' }}>
                          {currentPar > 0 ? `Tersedia ${currentPar} ${it.unit} di kamar` : 'Tidak disediakan di tipe kamar ini'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* COPY-OVERWRITE MODAL */}
      {isCopyModalOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsCopyModalOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <h3 style={{ fontSize: 15, fontWeight: 800, margin: 0 }}>
                Salin &amp; Timpa Par Stock Minibar
              </h3>
              <button className="erp-modal-close" onClick={() => setIsCopyModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCopyOverwrite}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <p style={{ fontSize: 12.5, color: '#64748b', margin: 0 }}>
                  Salin konfigurasi kuota par level minibar dari tipe kamar sumber ke satu atau beberapa tipe kamar target.
                </p>
                <div className="erp-field">
                  <label className="erp-label">Tipe Kamar Sumber (Asal):</label>
                  <select
                    className="erp-select"
                    value={sourceRoomTypeId}
                    onChange={e => {
                      const val = e.target.value;
                      setSourceRoomTypeId(val);
                      setSelectedTargetRoomTypes(prev => prev.filter(id => id !== val));
                    }}
                  >
                    {roomTypes.map(rt => (
                      <option key={rt.id} value={rt.id}>
                        {rt.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="erp-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label className="erp-label" style={{ margin: 0 }}>Tipe Kamar Target (Tujuan Salin) *</label>
                    <button
                      type="button"
                      className="erp-btn erp-btn-sm"
                      style={{ fontSize: 11, padding: '2px 8px' }}
                      onClick={() => {
                        const available = roomTypes.filter(rt => rt.id !== sourceRoomTypeId).map(rt => rt.id);
                        setSelectedTargetRoomTypes(available);
                      }}
                    >
                      Pilih Semua Target
                    </button>
                  </div>
                  <div
                    style={{
                      maxHeight: 140,
                      overflowY: 'auto',
                      border: '1px solid var(--border, #e2e8f0)',
                      borderRadius: 8,
                      padding: 10,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      background: 'var(--surface, #ffffff)',
                    }}
                  >
                    {roomTypes
                      .filter(rt => rt.id !== sourceRoomTypeId)
                      .map(rt => {
                        const checked = selectedTargetRoomTypes.includes(rt.id);
                        return (
                          <label
                            key={rt.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              fontSize: 12.5,
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={e => {
                                if (e.target.checked) {
                                  setSelectedTargetRoomTypes(prev => [...prev, rt.id]);
                                } else {
                                  setSelectedTargetRoomTypes(prev => prev.filter(id => id !== rt.id));
                                }
                              }}
                            />
                            <span>{rt.name}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>

                <div className="erp-field" style={{ paddingTop: 4 }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={replaceIfExist}
                      onChange={e => setReplaceIfExist(e.target.checked)}
                    />
                    <span>Replace if item exists (Timpa kuota jika item sudah ada)</span>
                  </label>
                  <p style={{ fontSize: 11, color: '#64748b', margin: '4px 0 0 24px' }}>
                    Jika dicentang, item yang telah ada di kamar tujuan akan ditimpa dengan kuota baru. Jika tidak dicentang, hanya item baru yang akan ditambahkan.
                  </p>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsCopyModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={copying}>
                  {copying ? 'Menyalin...' : `Salin ke ${selectedTargetRoomTypes.length} Tipe Kamar`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
