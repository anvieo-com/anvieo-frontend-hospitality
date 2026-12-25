'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2, Plus, Trash2, CheckCircle, AlertCircle, RefreshCw,
  Search, ShieldCheck, ArrowRight, Save, Shirt, Tag, Layers, X
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface LaundryService {
  id: string;
  alias: string;
  name: string;
  is_default: boolean;
}

interface LaundryItem {
  id: string;
  code: string;
  item_name: string;
  category_id?: string;
  category_name?: string;
  visibility: string;
  rates: Array<{
    service_id: string;
    service_name: string;
    cost_to_guest: number;
    cost_to_hotel: number;
  }>;
}

interface SelectedHotelItem {
  item_id: string;
  item_code: string;
  item_name: string;
  service_id: string;
  service_name: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  fabric: string;
  pattern: string;
  color: string;
  special_instructions: string;
}

interface HotelLaundryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function HotelLaundryDrawer({ isOpen, onClose, onSuccess }: HotelLaundryDrawerProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Master options
  const [services, setServices] = useState<LaundryService[]>([]);
  const [allItems, setAllItems] = useState<LaundryItem[]>([]);

  // Form states
  const [department, setDepartment] = useState('Housekeeping');
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [orderTime, setOrderTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [orderNotes, setOrderNotes] = useState('');
  const [selectedDefaultServiceId, setSelectedDefaultServiceId] = useState('');

  // Catalog search
  const [search, setSearch] = useState('');

  // Selected items
  const [selectedItems, setSelectedItems] = useState<SelectedHotelItem[]>([]);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [svcsData, itemsData] = await Promise.all([
        api.get('/hotel/laundry/services'),
        api.get('/hotel/laundry/items?visibility=HOTEL_LAUNDRY')
      ]);
      setServices(svcsData || []);
      setAllItems(itemsData || []);

      const defSvc = (svcsData || []).find((s: LaundryService) => s.is_default) || svcsData?.[0];
      if (defSvc) setSelectedDefaultServiceId(defSvc.id);
    } catch (err: any) {
      console.error('Failed to load hotel laundry masters:', err);
      notify(err?.message || 'Gagal memuat master data.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
      setDepartment('Housekeeping');
      setOrderDate(new Date().toISOString().split('T')[0]);
      setOrderTime(new Date().toTimeString().slice(0, 5));
      setOrderNotes('');
      setSelectedItems([]);
    }
  }, [isOpen]);

  const handleAddItem = (item: LaundryItem) => {
    const targetServiceId = selectedDefaultServiceId || services[0]?.id;
    const rate = item.rates.find(r => r.service_id === targetServiceId) || item.rates[0];
    const unitCost = rate ? rate.cost_to_hotel : 0;
    const targetServiceName = rate ? rate.service_name : (services.find(s => s.id === targetServiceId)?.name || 'Cuci');

    const existingIdx = selectedItems.findIndex(i => i.item_id === item.id && i.service_id === targetServiceId);
    if (existingIdx >= 0) {
      const updated = [...selectedItems];
      updated[existingIdx].quantity += 1;
      updated[existingIdx].total_cost = updated[existingIdx].quantity * updated[existingIdx].unit_cost;
      setSelectedItems(updated);
    } else {
      setSelectedItems(prev => [
        ...prev,
        {
          item_id: item.id,
          item_code: item.code,
          item_name: item.item_name,
          service_id: targetServiceId,
          service_name: targetServiceName,
          quantity: 1,
          unit_cost: unitCost,
          total_cost: unitCost,
          fabric: 'Standard',
          pattern: 'Polos',
          color: 'Putih',
          special_instructions: ''
        }
      ]);
    }
  };

  const handleUpdateQty = (idx: number, delta: number) => {
    setSelectedItems(prev => {
      const updated = [...prev];
      const newQty = updated[idx].quantity + delta;
      if (newQty <= 0) return updated.filter((_, i) => i !== idx);
      updated[idx].quantity = newQty;
      updated[idx].total_cost = newQty * updated[idx].unit_cost;
      return updated;
    });
  };

  const handleRemoveItem = (idx: number) => {
    setSelectedItems(prev => prev.filter((_, i) => i !== idx));
  };

  const totalCost = useMemo(() => {
    return selectedItems.reduce((acc, it) => acc + it.total_cost, 0);
  }, [selectedItems]);

  const filteredCatalog = useMemo(() => {
    return allItems.filter(item => {
      return search === '' ||
        item.item_name.toLowerCase().includes(search.toLowerCase()) ||
        item.code.toLowerCase().includes(search.toLowerCase());
    });
  }, [allItems, search]);

  const handleSaveHotelOrder = async () => {
    if (selectedItems.length === 0) {
      notify('Pilih minimal satu item pencucian internal.', false);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        department,
        notes: orderNotes,
        items: selectedItems.map(it => ({
          item_id: it.item_id,
          service_id: it.service_id,
          quantity: it.quantity,
          unit_price: it.unit_cost,
          fabric: it.fabric,
          pattern: it.pattern,
          color: it.color,
          special_instructions: it.special_instructions
        }))
      };

      const res = await api.post('/hotel/laundry/hotel-orders', payload);
      notify(res?.message || 'Pesanan laundry internal hotel berhasil dibuat!', true);

      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 800);
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan pesanan laundry internal.', false);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="erp-drawer-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="erp-drawer"
        onClick={e => e.stopPropagation()}
        style={{ width: '95vw', maxWidth: '95vw', minWidth: '95vw' }}
      >
        <LoadingOverlay loading={loading} text="Memuat data Hotel Laundry..." />

        {/* Drawer Header */}
        <div className="erp-drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Building2 size={20} color="var(--brand, #2563eb)" />
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                Form Intake Hotel Laundry (95% Slider)
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Front Desk &middot; Laundry &middot; Pencucian Seragam Staf, Linen F&amp;B &amp; Alokasi Biaya Internal
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="erp-btn erp-btn-primary"
              onClick={handleSaveHotelOrder}
              disabled={saving || selectedItems.length === 0}
              style={{ fontWeight: 700 }}
            >
              <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Cucian Hotel'}
            </button>
            <button className="erp-drawer-close" onClick={onClose} title="Tutup Slider">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: 20 }}>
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
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              }}
            >
              {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
              <span>{toast.msg}</span>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1.05fr 0.95fr', gap: 16 }}>

            {/* LEFT COLUMN: DEPT & CATALOG */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* CARD 1: Department Info */}
              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building2 size={14} color="var(--brand, #2563eb)" />
                  <span style={{ fontWeight: 700, fontSize: 13 }}>Detail Departemen Pemesan</span>
                </div>
                <div style={{ padding: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontWeight: 700 }}>Departemen Internal *</label>
                      <select
                        className="erp-select"
                        value={department}
                        onChange={e => setDepartment(e.target.value)}
                      >
                        <option value="Housekeeping">Housekeeping (Tata Graha)</option>
                        <option value="F&B Service">F&amp;B Service (Restoran / Banquet)</option>
                        <option value="Kitchen / Culinary">Kitchen / Kitchen Stewarding</option>
                        <option value="Front Office">Front Office (Seragam Front Desk)</option>
                        <option value="Engineering">Engineering / Maintenance</option>
                        <option value="Spa & Wellness">Spa, Gym &amp; Pool Facilities</option>
                        <option value="Security">Security &amp; Safety</option>
                        <option value="Management">Executive Management</option>
                      </select>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Tanggal Order</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={orderDate}
                        onChange={e => setOrderDate(e.target.value)}
                      />
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Waktu Terima</label>
                      <input
                        type="time"
                        className="erp-input"
                        value={orderTime}
                        onChange={e => setOrderTime(e.target.value)}
                      />
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Layanan Default</label>
                      <select
                        className="erp-select"
                        value={selectedDefaultServiceId}
                        onChange={e => setSelectedDefaultServiceId(e.target.value)}
                      >
                        {services.map(s => (
                          <option key={s.id} value={s.id}>{s.name} ({s.alias})</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="erp-field" style={{ marginTop: 12 }}>
                    <label className="erp-label">Catatan Order Internal</label>
                    <input
                      className="erp-input"
                      value={orderNotes}
                      onChange={e => setOrderNotes(e.target.value)}
                      placeholder="Contoh: Seragam banquet untuk event gala dinner besok malam"
                    />
                  </div>
                </div>
              </div>

              {/* CARD 2: Catalog */}
              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Shirt size={14} color="var(--brand, #2563eb)" />
                    <span style={{ fontWeight: 700, fontSize: 13 }}>Katalog Item Hotel &amp; Linen</span>
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>{filteredCatalog.length} item</span>
                </div>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ position: 'relative' }}>
                    <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                    <input
                      className="erp-input"
                      style={{ paddingLeft: 30, fontSize: 12 }}
                      placeholder="Cari item seragam / linen internal hotel..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ padding: '16px', maxHeight: 380, overflowY: 'auto' }}>
                  {filteredCatalog.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-sub)' }}>
                      Tidak ada item pencucian hotel ditemukan.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 10 }}>
                      {filteredCatalog.map(item => {
                        const targetServiceId = selectedDefaultServiceId || services[0]?.id;
                        const rate = item.rates.find(r => r.service_id === targetServiceId) || item.rates[0];
                        const cost = rate ? rate.cost_to_hotel : 0;
                        const svcName = rate ? rate.service_name : (services.find(s => s.id === targetServiceId)?.name || 'Cuci');

                        return (
                          <div
                            key={item.id}
                            className="erp-card"
                            onClick={() => handleAddItem(item)}
                            style={{
                              padding: '10px 12px',
                              cursor: 'pointer',
                              border: '1px solid var(--border)',
                              transition: 'all 0.15s ease',
                              background: 'var(--surface)'
                            }}
                            onMouseEnter={e => {
                              e.currentTarget.style.borderColor = 'var(--brand, #2563eb)';
                              e.currentTarget.style.transform = 'translateY(-2px)';
                              e.currentTarget.style.boxShadow = '0 4px 12px rgba(37,99,235,0.12)';
                            }}
                            onMouseLeave={e => {
                              e.currentTarget.style.borderColor = 'var(--border)';
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = 'none';
                            }}
                          >
                            <div style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 600 }}>{item.code}</div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginTop: 2 }}>{item.item_name}</div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                              <span className="chip" style={{ fontSize: 10, padding: '1px 6px' }}>{svcName}</span>
                              <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--brand, #2563eb)' }}>
                                Rp {cost.toLocaleString('id-ID')}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: ITEMS IN CART & TOTAL COST */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Layers size={14} color="var(--brand, #2563eb)" />
                    <span style={{ fontWeight: 700, fontSize: 13 }}>Rincian Pencucian Internal</span>
                  </div>
                  <span className="chip" style={{ fontWeight: 700 }}>
                    {selectedItems.reduce((acc, it) => acc + it.quantity, 0)} Pcs
                  </span>
                </div>

                <div style={{ padding: '0', overflowX: 'auto' }}>
                  {selectedItems.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-sub)' }}>
                      <Shirt size={32} style={{ margin: '0 auto 8px', opacity: 0.3 }} />
                      <div style={{ fontSize: 13, fontWeight: 600 }}>Belum Ada Item Terpilih</div>
                      <div style={{ fontSize: 11, marginTop: 4 }}>Klik item di katalog sebelah kiri untuk menambahkan.</div>
                    </div>
                  ) : (
                    <table className="erp-table" style={{ width: '100%', fontSize: 11.5 }}>
                      <thead>
                        <tr>
                          <th>Item / Seragam</th>
                          <th style={{ width: 110 }}>Layanan</th>
                          <th style={{ width: 85, textAlign: 'center' }}>Qty</th>
                          <th style={{ width: 95, textAlign: 'right' }}>Biaya Unit</th>
                          <th style={{ width: 100, textAlign: 'right' }}>Total Biaya</th>
                          <th style={{ width: 50, textAlign: 'center' }}>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedItems.map((item, idx) => (
                          <tr key={`${item.item_id}-${item.service_id}-${idx}`}>
                            <td>
                              <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{item.item_name}</div>
                              <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{item.item_code}</div>
                            </td>
                            <td>
                              <select
                                className="erp-select"
                                style={{ padding: '2px 6px', fontSize: 11 }}
                                value={item.service_id}
                                onChange={e => {
                                  const svcId = e.target.value;
                                  const updated = [...selectedItems];
                                  const targetItem = allItems.find(i => i.id === updated[idx].item_id);
                                  const svc = services.find(s => s.id === svcId);
                                  const rate = targetItem?.rates.find(r => r.service_id === svcId);
                                  updated[idx].service_id = svcId;
                                  updated[idx].service_name = svc?.name || 'Cuci';
                                  updated[idx].unit_cost = rate ? rate.cost_to_hotel : 0;
                                  updated[idx].total_cost = updated[idx].quantity * updated[idx].unit_cost;
                                  setSelectedItems(updated);
                                }}
                              >
                                {services.map(s => (
                                  <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                              </select>
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--hover)', padding: '2px 4px', borderRadius: 4 }}>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateQty(idx, -1)}
                                  style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: 800, padding: '0 4px', fontSize: 12 }}
                                >-</button>
                                <span style={{ fontWeight: 700, minWidth: 16, textAlign: 'center' }}>{item.quantity}</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateQty(idx, 1)}
                                  style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: 800, padding: '0 4px', fontSize: 12 }}
                                >+</button>
                              </div>
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>
                              Rp {item.unit_cost.toLocaleString('id-ID')}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-main)' }}>
                              Rp {item.total_cost.toLocaleString('id-ID')}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <button
                                type="button"
                                className="erp-btn"
                                style={{ padding: '2px 6px', fontSize: 10, color: '#ef4444' }}
                                onClick={() => handleRemoveItem(idx)}
                              >
                                <Trash2 size={11} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {selectedItems.length > 0 && (
                  <div style={{ padding: '16px', background: 'var(--hover)', borderTop: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Alokasi Biaya Operasional</div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>Dept: {department}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Total Biaya Internal</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--brand, #2563eb)' }}>
                          Rp {totalCost.toLocaleString('id-ID')}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="erp-drawer-footer">
          <button className="erp-btn" onClick={onClose} disabled={saving}>
            Batal
          </button>
          <button
            className="erp-btn erp-btn-primary"
            onClick={handleSaveHotelOrder}
            disabled={saving || selectedItems.length === 0}
            style={{ fontWeight: 700 }}
          >
            <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Cucian Hotel'}
          </button>
        </div>
      </div>
    </div>
  );
}
