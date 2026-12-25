'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles, BedDouble, User, Clock, Calendar, Box, Tag,
  Plus, Trash2, CheckCircle, AlertCircle, RefreshCw,
  Search, ShieldCheck, Printer, ArrowRight, Save, Shirt, X
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface InHouseRoom {
  reservation_id: string;
  room_number: string;
  guest_name: string;
  contact_phone?: string;
}

interface LaundryService {
  id: string;
  alias: string;
  name: string;
  is_default: boolean;
}

interface LaundryTier {
  id: string;
  alias: string;
  tier_name: string;
  extra_charge_percent: number;
  is_default: boolean;
}

interface LaundryPackaging {
  id: string;
  alias: string;
  packaging_name: string;
  is_default: boolean;
}

interface LaundryItem {
  id: string;
  code: string;
  alias?: string;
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

interface SelectedOrderItem {
  item_id: string;
  item_code: string;
  item_name: string;
  service_id: string;
  service_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  fabric: string;
  pattern: string;
  color: string;
  special_instructions: string;
}

interface GuestLaundryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function GuestLaundryDrawer({ isOpen, onClose, onSuccess }: GuestLaundryDrawerProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Master options
  const [rooms, setRooms] = useState<InHouseRoom[]>([]);
  const [services, setServices] = useState<LaundryService[]>([]);
  const [tiers, setTiers] = useState<LaundryTier[]>([]);
  const [packagings, setPackagings] = useState<LaundryPackaging[]>([]);
  const [allItems, setAllItems] = useState<LaundryItem[]>([]);

  // Form states
  const [selectedRoomNumber, setSelectedRoomNumber] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestContact, setGuestContact] = useState('');
  const [reservationId, setReservationId] = useState<string | null>(null);
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [orderTime, setOrderTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [selectedTierId, setSelectedTierId] = useState<string>('');
  const [selectedPackagingId, setSelectedPackagingId] = useState<string>('');
  const [selectedDefaultServiceId, setSelectedDefaultServiceId] = useState<string>('');
  const [orderNotes, setOrderNotes] = useState('');

  // Items catalog search & category
  const [itemSearch, setItemSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');

  // Order line items
  const [orderItems, setOrderItems] = useState<SelectedOrderItem[]>([]);

  // Miscellaneous tagging modal
  const [editingItemIdx, setEditingItemIdx] = useState<number | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [roomsData, svcsData, tiersData, pkgsData, itemsData] = await Promise.all([
        api.get('/hotel/laundry/active-inhouse-rooms'),
        api.get('/hotel/laundry/services'),
        api.get('/hotel/laundry/service-tiers'),
        api.get('/hotel/laundry/packaging'),
        api.get('/hotel/laundry/items?visibility=GUEST_LAUNDRY')
      ]);

      setRooms(roomsData || []);
      setServices(svcsData || []);
      setTiers(tiersData || []);
      setPackagings(pkgsData || []);
      setAllItems(itemsData || []);

      // Set defaults
      const defTier = (tiersData || []).find((t: LaundryTier) => t.is_default) || tiersData?.[0];
      if (defTier) setSelectedTierId(defTier.id);

      const defPkg = (pkgsData || []).find((p: LaundryPackaging) => p.is_default) || pkgsData?.[0];
      if (defPkg) setSelectedPackagingId(defPkg.id);

      const defSvc = (svcsData || []).find((s: LaundryService) => s.is_default) || svcsData?.[0];
      if (defSvc) setSelectedDefaultServiceId(defSvc.id);

    } catch (err: any) {
      console.error('Failed to load laundry intake masters:', err);
      notify(err?.message || 'Gagal memuat master data laundry.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadInitialData();
      // Reset form states for new intake
      setSelectedRoomNumber('');
      setGuestName('');
      setGuestContact('');
      setReservationId(null);
      setOrderDate(new Date().toISOString().split('T')[0]);
      setOrderTime(new Date().toTimeString().slice(0, 5));
      setOrderNotes('');
      setOrderItems([]);
    }
  }, [isOpen]);

  // Deduplicate in-house rooms by room_number to guarantee unique dropdown options
  const uniqueRooms = useMemo(() => {
    const seen = new Set<string>();
    const list: InHouseRoom[] = [];
    for (const r of rooms) {
      if (r.room_number && !seen.has(r.room_number)) {
        seen.add(r.room_number);
        list.push(r);
      }
    }
    return list;
  }, [rooms]);

  // Room selection handler
  const handleRoomChange = (roomNo: string) => {
    setSelectedRoomNumber(roomNo);
    const found = uniqueRooms.find(r => r.room_number === roomNo);
    if (found) {
      setGuestName(found.guest_name);
      setGuestContact(found.contact_phone || '');
      setReservationId(found.reservation_id);
    } else {
      setGuestName('');
      setGuestContact('');
      setReservationId(null);
    }
  };

  // Add item from catalog to order
  const handleAddItem = (item: LaundryItem) => {
    const targetServiceId = selectedDefaultServiceId || services[0]?.id;
    const rate = item.rates.find(r => r.service_id === targetServiceId) || item.rates[0];
    const unitPrice = rate ? rate.cost_to_guest : 0;
    const targetServiceName = rate ? rate.service_name : (services.find(s => s.id === targetServiceId)?.name || 'Cuci');

    // Check if item already exists with same service
    const existingIdx = orderItems.findIndex(i => i.item_id === item.id && i.service_id === targetServiceId);
    if (existingIdx >= 0) {
      const updated = [...orderItems];
      updated[existingIdx].quantity += 1;
      updated[existingIdx].total_price = updated[existingIdx].quantity * updated[existingIdx].unit_price;
      setOrderItems(updated);
    } else {
      setOrderItems(prev => [
        ...prev,
        {
          item_id: item.id,
          item_code: item.code,
          item_name: item.item_name,
          service_id: targetServiceId,
          service_name: targetServiceName,
          quantity: 1,
          unit_price: unitPrice,
          total_price: unitPrice,
          fabric: 'Katun',
          pattern: 'Polos',
          color: 'Putih',
          special_instructions: ''
        }
      ]);
    }
  };

  const handleUpdateQuantity = (idx: number, delta: number) => {
    setOrderItems(prev => {
      const updated = [...prev];
      const newQty = updated[idx].quantity + delta;
      if (newQty <= 0) {
        return updated.filter((_, i) => i !== idx);
      }
      updated[idx].quantity = newQty;
      updated[idx].total_price = newQty * updated[idx].unit_price;
      return updated;
    });
  };

  const handleUpdateItemService = (idx: number, serviceId: string) => {
    setOrderItems(prev => {
      const updated = [...prev];
      const targetItem = allItems.find(i => i.id === updated[idx].item_id);
      const svc = services.find(s => s.id === serviceId);
      const rate = targetItem?.rates.find(r => r.service_id === serviceId);

      updated[idx].service_id = serviceId;
      updated[idx].service_name = svc?.name || 'Cuci';
      updated[idx].unit_price = rate ? rate.cost_to_guest : 0;
      updated[idx].total_price = updated[idx].quantity * updated[idx].unit_price;
      return updated;
    });
  };

  const handleRemoveItem = (idx: number) => {
    setOrderItems(prev => prev.filter((_, i) => i !== idx));
  };

  // Pricing calculations
  const subtotal = useMemo(() => {
    return orderItems.reduce((acc, it) => acc + it.total_price, 0);
  }, [orderItems]);

  const selectedTier = useMemo(() => {
    return tiers.find(t => t.id === selectedTierId);
  }, [tiers, selectedTierId]);

  const surchargePercent = selectedTier?.extra_charge_percent || 0;
  const surchargeAmount = (subtotal * surchargePercent) / 100;
  const taxPB1 = (subtotal + surchargeAmount) * 0.10;
  const grandTotal = subtotal + surchargeAmount + taxPB1;

  // Filtered catalog
  const filteredCatalog = useMemo(() => {
    return allItems.filter(item => {
      const matchesSearch = itemSearch === '' ||
        item.item_name.toLowerCase().includes(itemSearch.toLowerCase()) ||
        item.code.toLowerCase().includes(itemSearch.toLowerCase());
      const matchesCategory = selectedCategoryFilter === '' || item.category_id === selectedCategoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [allItems, itemSearch, selectedCategoryFilter]);

  const uniqueCategories = useMemo(() => {
    const map = new Map<string, string>();
    allItems.forEach(i => {
      if (i.category_id && i.category_name) {
        map.set(i.category_id, i.category_name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [allItems]);

  // Submit Handler
  const handleSaveOrder = async () => {
    if (!selectedRoomNumber) {
      notify('Silakan pilih nomor kamar tamu terlebih dahulu.', false);
      return;
    }
    if (!guestName.trim()) {
      notify('Nama tamu wajib diisi.', false);
      return;
    }
    if (orderItems.length === 0) {
      notify('Pilih minimal satu pakaian / item laundry untuk disimpan.', false);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        room_number: selectedRoomNumber,
        guest_name: guestName,
        guest_contact: guestContact,
        reservation_id: reservationId,
        service_tier_id: selectedTierId || null,
        packaging_id: selectedPackagingId || null,
        notes: orderNotes,
        items: orderItems.map(it => ({
          item_id: it.item_id,
          service_id: it.service_id,
          quantity: it.quantity,
          unit_price: it.unit_price,
          fabric: it.fabric,
          pattern: it.pattern,
          color: it.color,
          special_instructions: it.special_instructions
        }))
      };

      const res = await api.post('/hotel/laundry/guest-orders', payload);
      notify(res?.message || 'Pesanan laundry tamu berhasil dibuat!', true);

      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 800);

    } catch (err: any) {
      console.error('Failed to create guest laundry order:', err);
      notify(err?.message || 'Gagal menyimpan pesanan laundry.', false);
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
        <LoadingOverlay loading={loading} text="Memuat data intake Guest Laundry..." />

        {/* Drawer Header */}
        <div className="erp-drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={20} color="var(--brand, #2563eb)" />
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                Form Intake Guest Laundry (95% Slider)
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Front Desk &middot; Input Pesanan Tamu, Pilihan Surcharge, Tagging Pakaian &amp; Billing Folio
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="erp-btn erp-btn-primary"
              onClick={handleSaveOrder}
              disabled={saving || orderItems.length === 0}
              style={{ fontWeight: 700 }}
            >
              <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Pesanan'}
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

            {/* LEFT COLUMN: GUEST & PREFERENCE INFO + ITEM CATALOG */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* CARD 1: Tamu & Detail Layanan */}
              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <BedDouble size={14} color="var(--brand, #2563eb)" />
                  <span style={{ fontWeight: 700, fontSize: 13 }}>Informasi Kamar &amp; Preferensi Layanan Tamu</span>
                </div>
                <div style={{ padding: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                    {/* Room dropdown */}
                    <div className="erp-field">
                      <label className="erp-label" style={{ fontWeight: 700 }}>Nomor Kamar *</label>
                      <select
                        className="erp-select"
                        value={selectedRoomNumber}
                        onChange={e => handleRoomChange(e.target.value)}
                      >
                        <option value="">-- Pilih Kamar In-House --</option>
                        {uniqueRooms.map((r, idx) => (
                          <option key={`laundry-inhouse-rm-${r.room_number}-${r.reservation_id || idx}`} value={r.room_number}>
                            Kamar {r.room_number} - {r.guest_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Guest Name */}
                    <div className="erp-field">
                      <label className="erp-label">Nama Tamu *</label>
                      <input
                        className="erp-input"
                        value={guestName}
                        onChange={e => setGuestName(e.target.value)}
                        placeholder="Terisi otomatis atau ketik nama tamu"
                      />
                    </div>

                    {/* Contact Phone */}
                    <div className="erp-field">
                      <label className="erp-label">No. Telepon / WhatsApp</label>
                      <input
                        className="erp-input"
                        value={guestContact}
                        onChange={e => setGuestContact(e.target.value)}
                        placeholder="0812xxxxxxx"
                      />
                    </div>

                    {/* Order Date */}
                    <div className="erp-field">
                      <label className="erp-label">Tanggal Order</label>
                      <input
                        type="date"
                        className="erp-input"
                        value={orderDate}
                        onChange={e => setOrderDate(e.target.value)}
                      />
                    </div>

                    {/* Order Time */}
                    <div className="erp-field">
                      <label className="erp-label">Waktu Terima</label>
                      <input
                        type="time"
                        className="erp-input"
                        value={orderTime}
                        onChange={e => setOrderTime(e.target.value)}
                      />
                    </div>

                    {/* Service Tier (Express / Normal) */}
                    <div className="erp-field">
                      <label className="erp-label">Tingkat Layanan (Tier)</label>
                      <select
                        className="erp-select"
                        value={selectedTierId}
                        onChange={e => setSelectedTierId(e.target.value)}
                      >
                        {tiers.map(t => (
                          <option key={t.id} value={t.id}>
                            {t.tier_name} {t.extra_charge_percent > 0 ? `(+${t.extra_charge_percent}%)` : '(Reguler)'}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Packaging */}
                    <div className="erp-field">
                      <label className="erp-label">Kemasan Pengembalian (Packaging)</label>
                      <select
                        className="erp-select"
                        value={selectedPackagingId}
                        onChange={e => setSelectedPackagingId(e.target.value)}
                      >
                        {packagings.map(p => (
                          <option key={p.id} value={p.id}>{p.packaging_name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Default Service for new clicks */}
                    <div className="erp-field">
                      <label className="erp-label">Layanan Default Pakaian</label>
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

                  {/* Order Notes */}
                  <div className="erp-field" style={{ marginTop: 12 }}>
                    <label className="erp-label">Catatan Tambahan / Instruksi Khusus Tamu</label>
                    <input
                      className="erp-input"
                      value={orderNotes}
                      onChange={e => setOrderNotes(e.target.value)}
                      placeholder="Contoh: Jangan disetrika terlalu panas, pisahkan kemeja sutra"
                    />
                  </div>
                </div>
              </div>

              {/* CARD 2: Katalog Pakaian / Items */}
              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Shirt size={14} color="var(--brand, #2563eb)" />
                    <span style={{ fontWeight: 700, fontSize: 13 }}>Katalog Pakaian (Klik untuk Tambah ke Keranjang)</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    {filteredCatalog.length} item tersedia
                  </div>
                </div>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 160, position: 'relative' }}>
                      <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                      <input
                        className="erp-input"
                        style={{ paddingLeft: 30, fontSize: 12 }}
                        placeholder="Cari pakaian (Kemeja, Celana, Gaun...)"
                        value={itemSearch}
                        onChange={e => setItemSearch(e.target.value)}
                      />
                    </div>
                    <select
                      className="erp-select"
                      style={{ width: 'auto', fontSize: 12 }}
                      value={selectedCategoryFilter}
                      onChange={e => setSelectedCategoryFilter(e.target.value)}
                    >
                      <option value="">Semua Kategori</option>
                      {uniqueCategories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Catalog Grid */}
                <div style={{ padding: '16px', maxHeight: 380, overflowY: 'auto' }}>
                  {filteredCatalog.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-sub)', fontSize: 13 }}>
                      Tidak ada pakaian yang cocok dengan pencarian Anda.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 10 }}>
                      {filteredCatalog.map(item => {
                        const targetServiceId = selectedDefaultServiceId || services[0]?.id;
                        const rate = item.rates.find(r => r.service_id === targetServiceId) || item.rates[0];
                        const price = rate ? rate.cost_to_guest : 0;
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
                                Rp {price.toLocaleString('id-ID')}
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

            {/* RIGHT COLUMN: ORDER CART & BILLING SUMMARY */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              <div className="erp-card">
                <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Box size={14} color="var(--brand, #2563eb)" />
                    <span style={{ fontWeight: 700, fontSize: 13 }}>Keranjang Cucian Tamu</span>
                  </div>
                  <span className="chip" style={{ fontWeight: 700 }}>
                    {orderItems.reduce((acc, it) => acc + it.quantity, 0)} Pcs Total
                  </span>
                </div>

                <div style={{ padding: '0', overflowX: 'auto' }}>
                  {orderItems.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-sub)' }}>
                      <Shirt size={32} style={{ margin: '0 auto 8px', opacity: 0.3 }} />
                      <div style={{ fontSize: 13, fontWeight: 600 }}>Keranjang Masih Kosong</div>
                      <div style={{ fontSize: 11, marginTop: 4 }}>Klik item pakaian di katalog sebelah kiri untuk menambahkan.</div>
                    </div>
                  ) : (
                    <table className="erp-table" style={{ width: '100%', fontSize: 11.5 }}>
                      <thead>
                        <tr>
                          <th>Pakaian</th>
                          <th style={{ width: 110 }}>Layanan</th>
                          <th style={{ width: 85, textAlign: 'center' }}>Qty</th>
                          <th style={{ width: 95, textAlign: 'right' }}>Harga</th>
                          <th style={{ width: 100, textAlign: 'right' }}>Total</th>
                          <th style={{ width: 70, textAlign: 'center' }}>Tag / Opsi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orderItems.map((item, idx) => (
                          <tr key={`${item.item_id}-${item.service_id}-${idx}`}>
                            <td>
                              <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{item.item_name}</div>
                              <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                                {item.fabric} &middot; {item.pattern} &middot; {item.color}
                              </div>
                            </td>
                            <td>
                              <select
                                className="erp-select"
                                style={{ padding: '2px 6px', fontSize: 11 }}
                                value={item.service_id}
                                onChange={e => handleUpdateItemService(idx, e.target.value)}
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
                                  onClick={() => handleUpdateQuantity(idx, -1)}
                                  style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: 800, padding: '0 4px', fontSize: 12 }}
                                >-</button>
                                <span style={{ fontWeight: 700, minWidth: 16, textAlign: 'center' }}>{item.quantity}</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateQuantity(idx, 1)}
                                  style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: 800, padding: '0 4px', fontSize: 12 }}
                                >+</button>
                              </div>
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>
                              Rp {item.unit_price.toLocaleString('id-ID')}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-main)' }}>
                              Rp {item.total_price.toLocaleString('id-ID')}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <div style={{ display: 'inline-flex', gap: 4 }}>
                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ padding: '2px 6px', fontSize: 10 }}
                                  onClick={() => setEditingItemIdx(idx)}
                                  title="Edit tagging pakaian (kain, motif, warna, cacat awal)"
                                >
                                  <Tag size={11} />
                                </button>
                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ padding: '2px 6px', fontSize: 10, color: '#ef4444' }}
                                  onClick={() => handleRemoveItem(idx)}
                                  title="Hapus pakaian"
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Subtotal & Surcharge & Taxes Calculation */}
                {orderItems.length > 0 && (
                  <div style={{ padding: '16px', background: 'var(--hover)', borderTop: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-sub)' }}>Subtotal Cuci ({orderItems.reduce((acc, it) => acc + it.quantity, 0)} Pcs)</span>
                        <span style={{ fontWeight: 600 }}>Rp {subtotal.toLocaleString('id-ID')}</span>
                      </div>

                      {surchargePercent > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#f59e0b' }}>
                          <span>Surcharge Layanan ({selectedTier?.tier_name} +{surchargePercent}%)</span>
                          <span style={{ fontWeight: 600 }}>+ Rp {surchargeAmount.toLocaleString('id-ID')}</span>
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-sub)' }}>Pajak Daerah (PB1 10%)</span>
                        <span style={{ fontWeight: 600 }}>+ Rp {taxPB1.toLocaleString('id-ID')}</span>
                      </div>

                      <div style={{ borderTop: '1px dashed var(--border)', paddingTop: 8, marginTop: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main)' }}>Grand Total Tagihan</span>
                        <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--brand, #2563eb)' }}>
                          Rp {grandTotal.toLocaleString('id-ID')}
                        </span>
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
            onClick={handleSaveOrder}
            disabled={saving || orderItems.length === 0}
            style={{ fontWeight: 700 }}
          >
            <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Pesanan Laundry'}
          </button>
        </div>
      </div>

      {/* MODAL: MISCELLANEOUS TAGGING (Kain, Motif, Warna, Kerusakan Awal) */}
      {editingItemIdx !== null && orderItems[editingItemIdx] && (
        <div className="erp-overlay" onClick={() => setEditingItemIdx(null)} style={{ zIndex: 10001 }}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                Tagging Fisik Pakaian: {orderItems[editingItemIdx].item_name}
              </div>
              <button className="erp-btn-icon" onClick={() => setEditingItemIdx(null)}>
                &times;
              </button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Jenis Kain / Bahan</label>
                  <select
                    className="erp-select"
                    value={orderItems[editingItemIdx].fabric}
                    onChange={e => {
                      const updated = [...orderItems];
                      updated[editingItemIdx].fabric = e.target.value;
                      setOrderItems(updated);
                    }}
                  >
                    <option value="Katun">Katun (Cotton)</option>
                    <option value="Sutra">Sutra (Silk)</option>
                    <option value="Wol">Wol (Wool)</option>
                    <option value="Poliester">Poliester</option>
                    <option value="Linen">Linen</option>
                    <option value="Denim / Jeans">Denim / Jeans</option>
                    <option value="Chiffon">Sifon (Chiffon)</option>
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Motif Pakaian</label>
                  <select
                    className="erp-select"
                    value={orderItems[editingItemIdx].pattern}
                    onChange={e => {
                      const updated = [...orderItems];
                      updated[editingItemIdx].pattern = e.target.value;
                      setOrderItems(updated);
                    }}
                  >
                    <option value="Polos">Polos (Plain)</option>
                    <option value="Garis-garis">Garis-garis (Stripes)</option>
                    <option value="Kotak-kotak">Kotak-kotak (Checks)</option>
                    <option value="Bunga-bunga">Bunga-bunga (Floral)</option>
                    <option value="Batik / Tradisional">Batik / Etnik</option>
                    <option value="Abstrak">Abstrak</option>
                  </select>
                </div>
              </div>

              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Warna Utama</label>
                  <input
                    className="erp-input"
                    value={orderItems[editingItemIdx].color}
                    onChange={e => {
                      const updated = [...orderItems];
                      updated[editingItemIdx].color = e.target.value;
                      setOrderItems(updated);
                    }}
                    placeholder="Contoh: Putih, Hitam, Biru Dongker"
                  />
                </div>
              </div>

              <div className="erp-field" style={{ marginTop: 10 }}>
                <label className="erp-label">
                  Kondisi Awal / Kerusakan Sebelum Dicuci (BR-LND-005)
                </label>
                <textarea
                  className="erp-input"
                  style={{ height: 60, resize: 'vertical' }}
                  value={orderItems[editingItemIdx].special_instructions}
                  onChange={e => {
                    const updated = [...orderItems];
                    updated[editingItemIdx].special_instructions = e.target.value;
                    setOrderItems(updated);
                  }}
                  placeholder="Catat kancing hilang, sobek kecil, atau noda luntur awal agar tidak terjadi sengketa ganti rugi."
                />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => setEditingItemIdx(null)}
              >
                Selesai Tagging
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
