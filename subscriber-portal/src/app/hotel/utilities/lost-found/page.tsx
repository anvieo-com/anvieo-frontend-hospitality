'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  PackageSearch, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Clock, Calendar, Check,
  Archive, ShieldCheck, UserCheck, AlertTriangle, Download,
  Layers, MapPin, Eye, FileText, Printer, MessageCircle,
  DollarSign, KeyRound, Truck, Home, Sparkles, Building,
  ShieldAlert, Tag, Box, ArrowRight, Phone, Mail, User
} from 'lucide-react';
import { api } from '@/lib/api';
import { hotelTitle, useHotelIdentity } from '@/lib/hotelIdentity';
import LoadingOverlay from '@/components/LoadingOverlay';
import ToolsUtilitiesNavTabs from '@/components/hotel/ToolsUtilitiesNavTabs';

interface LostFoundItem {
  id: string;
  record_type: 'FOUND' | 'LOST';
  item_no: string;
  item_name: string;
  category: string;
  item_description?: string;
  date_reported: string;
  time_reported?: string;
  location?: string;
  room_number?: string;
  guest_name?: string;
  guest_contact?: string;
  reported_by?: string;
  storage_location?: string;
  status: string;

  // eZee Physical Details
  color?: string;
  where_found?: string;
  item_value?: number;
  who_found?: string;

  // Linked Room & Guest
  room_id?: string;
  guest_id?: string;
  reservation_id?: string;
  guest_address?: string;
  guest_city?: string;
  guest_state?: string;
  guest_postal?: string;
  guest_country?: string;
  guest_phone?: string;
  guest_email?: string;

  // Housekeeping (HK) Integration
  hk_attendant_name?: string;
  hk_shift?: string;
  hk_supervisor_name?: string;

  // Front Office (FO) Integration
  fo_officer_name?: string;
  id_card_verified?: string;
  handover_method?: string;

  // Storage Lost & Found Integration
  storage_type?: string;
  storage_bin_rack?: string;
  tag_number?: string;
  retention_expiry_date?: string;
  is_valuable?: boolean;

  // Finance & Courier Integration
  courier_fee?: number;
  courier_charge_to?: string;
  folio_id?: string;
  cash_found_amount?: number;
  finance_deposited?: boolean;
  disposition_type?: string;
  remark?: string;

  // Resolved Information
  returned_by?: string;
  returned_to?: string;
  returned_at?: string;
  return_notes?: string;
  discarded_by?: string;
  discarded_at?: string;
  discard_reason?: string;
  photo_url?: string;
  created_at?: string;
  updated_at?: string;
}

interface HotelRoomOption {
  id: string;
  room_number: string;
  room_type_name?: string;
  front_desk_status?: string;
}

export default function LostFoundPage() {
  const hotel = useHotelIdentity();
  const [activeTab, setActiveTab] = useState<'FOUND' | 'LOST'>('FOUND');
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [rooms, setRooms] = useState<HotelRoomOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Drawer Form State (Add / Edit)
  const [showDrawer, setShowDrawer] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLookingUpRoom, setIsLookingUpRoom] = useState(false);
  const [roomLookupResult, setRoomLookupResult] = useState<any>(null);

  // Form State matching eZee dialog + FO/HK/Storage/Finance links
  const [form, setForm] = useState({
    record_type: 'FOUND' as 'FOUND' | 'LOST',
    item_name: '',
    category: 'Valuables',
    item_description: '',
    date_reported: new Date().toISOString().slice(0, 10),
    time_reported: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    location: '',
    room_number: '',
    room_id: '',
    guest_name: '',
    guest_contact: '',
    reported_by: '',
    storage_location: 'Brankas Front Office #01',
    photo_url: '',

    // Physical fields
    color: '',
    where_found: '',
    item_value: 0,
    who_found: '',

    // Guest Profile
    guest_id: '',
    reservation_id: '',
    guest_address: '',
    guest_city: '',
    guest_state: '',
    guest_postal: '',
    guest_country: 'Indonesia',
    guest_phone: '',
    guest_email: '',

    // HK Integration
    hk_attendant_name: '',
    hk_shift: 'Morning',
    hk_supervisor_name: '',

    // FO Integration
    fo_officer_name: '',
    id_card_verified: '',
    handover_method: 'DIRECT_PICKUP',

    // Storage
    storage_type: 'FO_SAFE',
    storage_bin_rack: 'Rak A-01 / Box 1',
    tag_number: '',
    retention_expiry_date: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
    is_valuable: false,

    // Finance & Courier
    courier_fee: 0,
    courier_charge_to: 'GUEST',
    folio_id: '',
    cash_found_amount: 0,
    finance_deposited: false,
    disposition_type: 'RETURNED_TO_GUEST',
    remark: '',

    // Resolved Status in form
    resolved_mode: 'none' as 'none' | 'return' | 'discard',
    returned_by: '',
    returned_to: '',
    returned_date: new Date().toISOString().slice(0, 10),
    return_notes: '',
    discarded_by: '',
    discarded_date: new Date().toISOString().slice(0, 10),
    discard_reason: '',
  });

  // Modal Resolution State
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolveType, setResolveType] = useState<'return' | 'discard' | 'reward_staff' | 'auction' | 'donate'>('return');
  const [resolveTargetItem, setResolveTargetItem] = useState<LostFoundItem | null>(null);
  const [resolveForm, setResolveForm] = useState({
    returned_by: '',
    returned_to: '',
    returned_date: new Date().toISOString().slice(0, 10),
    id_card_verified: '',
    handover_method: 'DIRECT_PICKUP',
    return_notes: '',
    discarded_by: '',
    discarded_date: new Date().toISOString().slice(0, 10),
    discard_reason: '',
    disposition_type: 'DESTROYED',
    courier_fee: 0,
    courier_charge_to: 'GUEST'
  });

  // Print Tag Modal State
  const [printTagItem, setPrintTagItem] = useState<LostFoundItem | null>(null);

  // Print Receipt Modal State
  const [printReceiptItem, setPrintReceiptItem] = useState<LostFoundItem | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // Load Rooms for dropdown
  const fetchRooms = useCallback(async () => {
    try {
      const res = await api.get('/hotel/rooms');
      if (Array.isArray(res)) {
        setRooms(res);
      } else if (res?.items) {
        setRooms(res.items);
      }
    } catch {
      // ignore
    }
  }, []);

  // Fetch Lost & Found Items
  const fetchLostFound = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('record_type', activeTab);
      if (categoryFilter !== 'all') params.append('category', categoryFilter);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (search) params.append('search', search);

      const res = await api.get(`/hotel/utilities/lost-found?${params.toString()}`);
      if (Array.isArray(res)) {
        setItems(res);
      } else {
        setItems([]);
      }
    } catch (err: any) {
      console.error('Fetch lost found error', err);
      notify('Gagal memuat data Lost & Found', false);
    } finally {
      setLoading(false);
    }
  }, [activeTab, categoryFilter, statusFilter, search]);

  useEffect(() => {
    fetchLostFound();
    fetchRooms();
  }, [fetchLostFound, fetchRooms]);

  // Auto-Lookup Guest in Room on Date
  const handleLookupRoomGuest = async (roomNum: string, targetDateStr: string) => {
    if (!roomNum || roomNum === 'NON_ROOM') {
      setRoomLookupResult(null);
      return;
    }
    setIsLookingUpRoom(true);
    try {
      const res = await api.get(
        `/hotel/utilities/lost-found/lookup-room-guest?room_number=${encodeURIComponent(roomNum)}&target_date=${targetDateStr || ''}`
      );
      if (res?.found) {
        setRoomLookupResult(res);
        setForm(prev => ({
          ...prev,
          guest_name: res.guest_name || prev.guest_name,
          guest_contact: res.guest_phone || prev.guest_contact,
          guest_phone: res.guest_phone || prev.guest_phone,
          guest_email: res.guest_email || prev.guest_email,
          guest_address: res.guest_address || prev.guest_address,
          guest_city: res.guest_city || prev.guest_city,
          guest_state: res.guest_state || prev.guest_state,
          guest_postal: res.guest_postal || prev.guest_postal,
          guest_country: res.guest_country || prev.guest_country,
          guest_id: res.guest_id || prev.guest_id,
          reservation_id: res.reservation_id || prev.reservation_id,
          folio_id: res.folio_id || prev.folio_id,
        }));
        notify(`Tamu kamar ${roomNum} terdeteksi: ${res.guest_name}`);
      } else {
        setRoomLookupResult(null);
      }
    } catch (err) {
      console.error('Room guest lookup failed', err);
      setRoomLookupResult(null);
    } finally {
      setIsLookingUpRoom(false);
    }
  };

  const handleOpenCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setRoomLookupResult(null);
    setForm({
      record_type: activeTab,
      item_name: '',
      category: 'Valuables',
      item_description: '',
      date_reported: new Date().toISOString().slice(0, 10),
      time_reported: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      location: '',
      room_number: '',
      room_id: '',
      guest_name: '',
      guest_contact: '',
      reported_by: '',
      storage_location: activeTab === 'FOUND' ? 'Brankas Front Office #01' : '-',
      photo_url: '',

      color: '',
      where_found: '',
      item_value: 0,
      who_found: '',

      guest_id: '',
      reservation_id: '',
      guest_address: '',
      guest_city: '',
      guest_state: '',
      guest_postal: '',
      guest_country: 'Indonesia',
      guest_phone: '',
      guest_email: '',

      hk_attendant_name: '',
      hk_shift: 'Morning',
      hk_supervisor_name: '',

      fo_officer_name: '',
      id_card_verified: '',
      handover_method: 'DIRECT_PICKUP',

      storage_type: 'FO_SAFE',
      storage_bin_rack: 'Rak A-01 / Box 1',
      tag_number: `TAG-${Date.now().toString().slice(-6)}`,
      retention_expiry_date: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
      is_valuable: false,

      courier_fee: 0,
      courier_charge_to: 'GUEST',
      folio_id: '',
      cash_found_amount: 0,
      finance_deposited: false,
      disposition_type: 'RETURNED_TO_GUEST',
      remark: '',

      resolved_mode: 'none',
      returned_by: '',
      returned_to: '',
      returned_date: new Date().toISOString().slice(0, 10),
      return_notes: '',
      discarded_by: '',
      discarded_date: new Date().toISOString().slice(0, 10),
      discard_reason: '',
    });
    setShowDrawer(true);
  };

  const handleOpenEdit = (item: LostFoundItem) => {
    setIsEditing(true);
    setEditingId(item.id);
    setRoomLookupResult(null);
    setForm({
      record_type: item.record_type,
      item_name: item.item_name,
      category: item.category,
      item_description: item.item_description || '',
      date_reported: item.date_reported,
      time_reported: item.time_reported || '12:00',
      location: item.location || '',
      room_number: item.room_number || '',
      room_id: item.room_id || '',
      guest_name: item.guest_name || '',
      guest_contact: item.guest_contact || '',
      reported_by: item.reported_by || '',
      storage_location: item.storage_location || '',
      photo_url: item.photo_url || '',

      color: item.color || '',
      where_found: item.where_found || '',
      item_value: item.item_value || 0,
      who_found: item.who_found || '',

      guest_id: item.guest_id || '',
      reservation_id: item.reservation_id || '',
      guest_address: item.guest_address || '',
      guest_city: item.guest_city || '',
      guest_state: item.guest_state || '',
      guest_postal: item.guest_postal || '',
      guest_country: item.guest_country || 'Indonesia',
      guest_phone: item.guest_phone || '',
      guest_email: item.guest_email || '',

      hk_attendant_name: item.hk_attendant_name || '',
      hk_shift: item.hk_shift || 'Morning',
      hk_supervisor_name: item.hk_supervisor_name || '',

      fo_officer_name: item.fo_officer_name || '',
      id_card_verified: item.id_card_verified || '',
      handover_method: item.handover_method || 'DIRECT_PICKUP',

      storage_type: item.storage_type || 'FO_SAFE',
      storage_bin_rack: item.storage_bin_rack || '',
      tag_number: item.tag_number || '',
      retention_expiry_date: item.retention_expiry_date || '',
      is_valuable: item.is_valuable || false,

      courier_fee: item.courier_fee || 0,
      courier_charge_to: item.courier_charge_to || 'GUEST',
      folio_id: item.folio_id || '',
      cash_found_amount: item.cash_found_amount || 0,
      finance_deposited: item.finance_deposited || false,
      disposition_type: item.disposition_type || 'RETURNED_TO_GUEST',
      remark: item.remark || '',

      resolved_mode: item.status === 'RETURNED' ? 'return' : item.status === 'DISCARDED' ? 'discard' : 'none',
      returned_by: item.returned_by || '',
      returned_to: item.returned_to || item.guest_name || '',
      returned_date: item.returned_at ? item.returned_at.slice(0, 10) : new Date().toISOString().slice(0, 10),
      return_notes: item.return_notes || '',
      discarded_by: item.discarded_by || '',
      discarded_date: item.discarded_at ? item.discarded_at.slice(0, 10) : new Date().toISOString().slice(0, 10),
      discard_reason: item.discard_reason || '',
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.item_name.trim()) {
      notify('Nama barang wajib diisi!', false);
      return;
    }

    setIsSaving(true);
    try {
      const payload: any = {
        record_type: form.record_type,
        item_name: form.item_name.trim(),
        category: form.category,
        item_description: form.item_description,
        date_reported: form.date_reported,
        time_reported: form.time_reported,
        location: form.location,
        room_number: form.room_number,
        room_id: form.room_id || null,
        guest_name: form.guest_name,
        guest_contact: form.guest_contact || form.guest_phone,
        reported_by: form.reported_by,
        storage_location: form.storage_location,
        photo_url: form.photo_url,

        color: form.color,
        where_found: form.where_found,
        item_value: Number(form.item_value) || 0,
        who_found: form.who_found,

        guest_id: form.guest_id || null,
        reservation_id: form.reservation_id || null,
        guest_address: form.guest_address,
        guest_city: form.guest_city,
        guest_state: form.guest_state,
        guest_postal: form.guest_postal,
        guest_country: form.guest_country,
        guest_phone: form.guest_phone,
        guest_email: form.guest_email,

        hk_attendant_name: form.hk_attendant_name,
        hk_shift: form.hk_shift,
        hk_supervisor_name: form.hk_supervisor_name,

        fo_officer_name: form.fo_officer_name,
        id_card_verified: form.id_card_verified,
        handover_method: form.handover_method,

        storage_type: form.storage_type,
        storage_bin_rack: form.storage_bin_rack,
        tag_number: form.tag_number,
        retention_expiry_date: form.retention_expiry_date || null,
        is_valuable: form.is_valuable,

        courier_fee: Number(form.courier_fee) || 0,
        courier_charge_to: form.courier_charge_to,
        folio_id: form.folio_id || null,
        cash_found_amount: Number(form.cash_found_amount) || 0,
        finance_deposited: form.finance_deposited,
        disposition_type: form.disposition_type,
        remark: form.remark,
      };

      if (isEditing && editingId) {
        await api.put(`/hotel/utilities/lost-found/${editingId}`, payload);
        // If resolved in drawer edit
        if (form.resolved_mode === 'return') {
          await api.post(`/hotel/utilities/lost-found/${editingId}/resolve`, {
            resolution_type: 'return',
            returned_by: form.returned_by,
            returned_to: form.returned_to,
            returned_date: form.returned_date,
            id_card_verified: form.id_card_verified,
            handover_method: form.handover_method,
            return_notes: form.return_notes,
            courier_fee: Number(form.courier_fee) || 0,
            courier_charge_to: form.courier_charge_to
          });
        } else if (form.resolved_mode === 'discard') {
          await api.post(`/hotel/utilities/lost-found/${editingId}/resolve`, {
            resolution_type: 'discard',
            discarded_by: form.discarded_by,
            discarded_date: form.discarded_date,
            discard_reason: form.discard_reason,
            disposition_type: form.disposition_type
          });
        }
        notify('Data Lost & Found berhasil diperbarui');
      } else {
        const created = await api.post('/hotel/utilities/lost-found', payload);
        if (form.resolved_mode === 'return' && created?.id) {
          await api.post(`/hotel/utilities/lost-found/${created.id}/resolve`, {
            resolution_type: 'return',
            returned_by: form.returned_by,
            returned_to: form.returned_to,
            returned_date: form.returned_date,
            id_card_verified: form.id_card_verified,
            handover_method: form.handover_method,
            return_notes: form.return_notes
          });
        }
        notify(`Barang ${form.record_type === 'FOUND' ? 'temuan' : 'laporan kehilangan'} berhasil dicatat`);
      }
      setShowDrawer(false);
      fetchLostFound();
    } catch (err: any) {
      console.error('Save lost found error', err);
      notify(err?.message || 'Gagal menyimpan data barang', false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenResolve = (item: LostFoundItem, type: 'return' | 'discard') => {
    setResolveTargetItem(item);
    setResolveType(type);
    setResolveForm({
      returned_by: '',
      returned_to: item.guest_name || '',
      returned_date: new Date().toISOString().slice(0, 10),
      id_card_verified: item.id_card_verified || '',
      handover_method: item.handover_method || 'DIRECT_PICKUP',
      return_notes: '',
      discarded_by: '',
      discarded_date: new Date().toISOString().slice(0, 10),
      discard_reason: '',
      disposition_type: 'DESTROYED',
      courier_fee: item.courier_fee || 0,
      courier_charge_to: item.courier_charge_to || 'GUEST'
    });
    setResolveModalOpen(true);
  };

  const handleExecuteResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveTargetItem) return;

    try {
      await api.post(`/hotel/utilities/lost-found/${resolveTargetItem.id}/resolve`, {
        resolution_type: resolveType,
        ...resolveForm
      });
      notify(
        resolveType === 'return'
          ? 'Barang berhasil diserahkan ke tamu / kurir ekspedisi'
          : 'Penyelesaian / pemusnahan barang berhasil dibukukan'
      );
      setResolveModalOpen(false);
      fetchLostFound();
    } catch (err: any) {
      notify(err?.message || 'Gagal memproses penyelesaian barang', false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus catatan barang "${name}"?`)) return;
    try {
      await api.delete(`/hotel/utilities/lost-found/${id}`);
      notify('Data barang berhasil dihapus');
      fetchLostFound();
    } catch (err) {
      notify('Gagal menghapus data barang', false);
    }
  };

  const handleSendWhatsApp = (item: LostFoundItem) => {
    const phone = item.guest_phone || item.guest_contact;
    if (!phone) {
      notify('Nomor telepon / WhatsApp tamu belum dicatat!', false);
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const intlPhone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;
    const msg = `Halo Yth. ${item.guest_name || 'Bapak/Ibu'},\n\nKami dari Front Office Hotel menginformasikan bahwa barang Anda berupa *${item.item_name}* (No: ${item.item_no}) yang tertinggal di ${item.room_number ? 'Kamar ' + item.room_number : item.location || 'area hotel'} telah diamankan oleh tim Housekeeping & disimpan di Front Desk.\n\nSilakan konfirmasi jika ingin mengambil langsung di Front Desk atau dikirimkan ke alamat Anda.\n\nTerima kasih,\nDuty Manager & Front Office Team`;
    window.open(`https://wa.me/${intlPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const getStatusBadge = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'IN_CUSTODY':
        return <span className="chip chip-info"><Archive size={11} style={{ marginRight: 4 }} /> Dalam Gudang (In Custody)</span>;
      case 'RETURNED':
        return <span className="chip chip-success"><CheckCircle size={11} style={{ marginRight: 4 }} /> Sudah Diserahkan (Returned)</span>;
      case 'DISCARDED':
        return <span className="chip chip-danger"><Trash2 size={11} style={{ marginRight: 4 }} /> Dimusnahkan (Discarded)</span>;
      case 'RESOLVED':
        return <span className="chip chip-purple"><ShieldCheck size={11} style={{ marginRight: 4 }} /> Selesai Disposisi</span>;
      case 'SEARCHING':
        return <span className="chip chip-warning"><Search size={11} style={{ marginRight: 4 }} /> Dalam Pencarian HK</span>;
      default:
        return <span className="chip chip-purple">{status}</span>;
    }
  };

  // KPI Calculations
  const inCustodyCount = items.filter(i => i.status === 'IN_CUSTODY').length;
  const returnedCount = items.filter(i => i.status === 'RETURNED').length;
  const discardedCount = items.filter(i => i.status === 'DISCARDED' || i.status === 'RESOLVED').length;
  const valuableCount = items.filter(i => i.is_valuable).length;
  const totalCashFound = items.reduce((sum, i) => sum + (Number(i.cash_found_amount) || 0), 0);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat data Lost & Found..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10050 }}
        >
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Topbar: Pinned at top, 64px height */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <PackageSearch size={18} color="var(--brand)" />
            <span>Lost & Found Management</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Utilities &middot; Pelacakan barang tertinggal & hilang terintegrasi Kamar, Tamu, FO, HK, Gudang & Finance
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchLostFound}
            title="Muat Ulang Data (Refresh)"
          >
            <RefreshCw size={15} className={loading ? 'erp-spin' : ''} />
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate}>
            <Plus size={14} /> Catat Barang {activeTab === 'FOUND' ? 'Temuan (Found)' : 'Hilang (Lost)'}
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="erp-scroll" style={{ padding: 24, paddingBottom: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {/* Navigation Tabs */}
        <ToolsUtilitiesNavTabs
          activeCategory="utilities"
          counts={{ lostFound: inCustodyCount }}
        />

        {/* Tab Switcher: Found Information vs Lost Information */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '4px 6px',
            marginBottom: 12
          }}
        >
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => setActiveTab('FOUND')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 16px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: activeTab === 'FOUND' ? 700 : 500,
                border: 'none',
                cursor: 'pointer',
                background: activeTab === 'FOUND' ? 'var(--brand)' : 'transparent',
                color: activeTab === 'FOUND' ? '#ffffff' : 'var(--text-sub)',
                transition: 'all 0.15s ease'
              }}
            >
              <Archive size={14} />
              <span>Found Information (Barang Ditemukan di Properti)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('LOST')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 16px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: activeTab === 'LOST' ? 700 : 500,
                border: 'none',
                cursor: 'pointer',
                background: activeTab === 'LOST' ? 'var(--brand)' : 'transparent',
                color: activeTab === 'LOST' ? '#ffffff' : 'var(--text-sub)',
                transition: 'all 0.15s ease'
              }}
            >
              <Search size={14} />
              <span>Lost Information (Laporan Kehilangan Tamu)</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingRight: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Total Catatan: <strong>{items.length}</strong>
            </span>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 14 }}>
          <div className="erp-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 500 }}>Dalam Gudang / Safe</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--info)' }}>{inCustodyCount}</div>
            </div>
            <Archive size={22} color="var(--info)" style={{ opacity: 0.8 }} />
          </div>

          <div className="erp-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 500 }}>Barang Berharga (Valuables)</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#f59e0b' }}>{valuableCount}</div>
            </div>
            <KeyRound size={22} color="#f59e0b" style={{ opacity: 0.8 }} />
          </div>

          <div className="erp-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 500 }}>Telah Diserahkan (Returned)</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--success)' }}>{returnedCount}</div>
            </div>
            <CheckCircle size={22} color="var(--success)" style={{ opacity: 0.8 }} />
          </div>

          <div className="erp-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 500 }}>Dimusnahkan / Lelang</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--danger)' }}>{discardedCount}</div>
            </div>
            <Trash2 size={22} color="var(--danger)" style={{ opacity: 0.8 }} />
          </div>

          <div className="erp-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)', fontWeight: 500 }}>Uang Tunai Tertinggal (Kas)</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#10b981' }}>
                Rp {totalCashFound.toLocaleString('id-ID')}
              </div>
            </div>
            <DollarSign size={22} color="#10b981" style={{ opacity: 0.8 }} />
          </div>
        </div>

        {/* Filter Bar */}
        <div
          className="erp-card"
          style={{
            padding: '10px 14px',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="erp-input"
              style={{ paddingLeft: 32 }}
              placeholder="Cari barang, no registrasi, no kamar, tamu, atau staf penemu..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <select
            className="erp-select"
            style={{ width: 170 }}
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="all">Semua Kategori</option>
            <option value="Valuables">Barang Berharga (Valuables)</option>
            <option value="Electronics">Elektronik & Gadget</option>
            <option value="Documents">Dokumen & Identitas</option>
            <option value="Jewelry">Perhiasan & Jam</option>
            <option value="Clothing">Pakaian & Sepatu</option>
            <option value="Cash">Uang Tunai / Kas</option>
            <option value="Luggage">Koper & Tas</option>
            <option value="Other">Lainnya</option>
          </select>

          <select
            className="erp-select"
            style={{ width: 160 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="all">Semua Status</option>
            <option value="IN_CUSTODY">Dalam Gudang</option>
            <option value="RETURNED">Sudah Dikembalikan</option>
            <option value="DISCARDED">Dimusnahkan</option>
            <option value="SEARCHING">Sedang Dicari</option>
          </select>
        </div>

        {/* Main Table of Lost & Found Items */}
        <div className="erp-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, padding: 0 }}>
          <div className="erp-table-container" style={{ flex: 1, overflowY: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 120 }}>No. Registrasi</th>
                  <th style={{ width: 100 }}>Tgl / Jam</th>
                  <th>Nama Barang & Deskripsi</th>
                  <th style={{ width: 130 }}>Kamar / Lokasi</th>
                  <th style={{ width: 150 }}>Tamu Terkait</th>
                  <th style={{ width: 140 }}>Penemu (HK/Staf)</th>
                  <th style={{ width: 150 }}>Storage / Tag Fisik</th>
                  <th style={{ width: 130 }}>Status</th>
                  <th style={{ width: 160, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: '36px 0', color: 'var(--text-muted)' }}>
                      Tidak ada data Lost & Found yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  items.map(item => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600, fontSize: 11, fontFamily: 'monospace' }}>
                        {item.item_no}
                        {item.is_valuable && (
                          <div style={{ marginTop: 2 }}>
                            <span className="chip chip-warning" style={{ fontSize: 9, padding: '1px 5px' }}>
                              ★ Valuables
                            </span>
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                        <div>{item.date_reported}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{item.time_reported}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-main)' }}>
                          {item.item_name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                          {item.color && <span style={{ marginRight: 6 }}>Warna: {item.color} &bull;</span>}
                          <span>Kategori: {item.category}</span>
                          {item.item_value && item.item_value > 0 ? (
                            <span style={{ marginLeft: 6, color: '#10b981', fontWeight: 600 }}>
                              (Est: Rp {item.item_value.toLocaleString('id-ID')})
                            </span>
                          ) : null}
                        </div>
                        {item.where_found && (
                          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic', marginTop: 1 }}>
                            Titik temuan: {item.where_found}
                          </div>
                        )}
                      </td>
                      <td>
                        {item.room_number ? (
                          <div>
                            <span className="chip chip-purple" style={{ fontWeight: 700 }}>
                              Kamar {item.room_number}
                            </span>
                            {item.location && item.location !== item.room_number && (
                              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{item.location}</div>
                            )}
                          </div>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>{item.location || 'Area Publik'}</span>
                        )}
                      </td>
                      <td>
                        {item.guest_name ? (
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 12 }}>{item.guest_name}</div>
                            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{item.guest_contact || item.guest_phone || '-'}</div>
                          </div>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic' }}>Belum teridentifikasi</span>
                        )}
                      </td>
                      <td style={{ fontSize: 11 }}>
                        <div style={{ fontWeight: 500 }}>{item.who_found || item.reported_by || '-'}</div>
                        {item.hk_shift && (
                          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Shift HK: {item.hk_shift}</div>
                        )}
                      </td>
                      <td style={{ fontSize: 11 }}>
                        <div style={{ fontWeight: 500 }}>{item.storage_location || item.storage_type || '-'}</div>
                        {item.storage_bin_rack && (
                          <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>{item.storage_bin_rack}</div>
                        )}
                        {item.tag_number && (
                          <div style={{ fontSize: 10, color: 'var(--brand)', fontFamily: 'monospace', fontWeight: 600 }}>
                            {item.tag_number}
                          </div>
                        )}
                      </td>
                      <td>{getStatusBadge(item.status)}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                          {/* WhatsApp Guest */}
                          {(item.guest_phone || item.guest_contact) && (
                            <button
                              type="button"
                              className="erp-btn-icon"
                              title="Hubungi Tamu via WhatsApp"
                              onClick={() => handleSendWhatsApp(item)}
                              style={{ color: '#25D366' }}
                            >
                              <MessageCircle size={14} />
                            </button>
                          )}

                          {/* Print Tag Label */}
                          <button
                            type="button"
                            className="erp-btn-icon"
                            title="Cetak Label Tag Barang Gudang"
                            onClick={() => setPrintTagItem(item)}
                          >
                            <Tag size={14} />
                          </button>

                          {/* Print Receipt Serah Terima */}
                          <button
                            type="button"
                            className="erp-btn-icon"
                            title="Cetak Berita Acara Serah Terima (Tanda Terima Tamu)"
                            onClick={() => setPrintReceiptItem(item)}
                          >
                            <Printer size={14} />
                          </button>

                          {/* Resolve Actions: Return / Discard */}
                          {item.status === 'IN_CUSTODY' && (
                            <>
                              <button
                                type="button"
                                className="erp-btn-icon"
                                title="Serahkan ke Tamu / Pemilik"
                                onClick={() => handleOpenResolve(item, 'return')}
                                style={{ color: 'var(--success)' }}
                              >
                                <Check size={14} />
                              </button>
                              <button
                                type="button"
                                className="erp-btn-icon"
                                title="Musnahkan / Disposisi (Discard)"
                                onClick={() => handleOpenResolve(item, 'discard')}
                                style={{ color: 'var(--danger)' }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}

                          {/* Edit Details */}
                          <button
                            type="button"
                            className="erp-btn-icon"
                            title="Edit Detail Barang"
                            onClick={() => handleOpenEdit(item)}
                          >
                            <Edit2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer Bar */}
          <div
            style={{
              padding: '8px 16px',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11,
              color: 'var(--text-sub)',
              background: 'var(--surface)'
            }}
          >
            <div>
              Menampilkan {items.length} catatan barang {activeTab === 'FOUND' ? 'temuan' : 'hilang'}.
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <span>Brankas FO: <strong>{items.filter(i => i.storage_type === 'FO_SAFE').length}</strong></span>
              <span>Lemari HK B1: <strong>{items.filter(i => i.storage_type === 'HK_STORAGE').length}</strong></span>
              <span>Barang Siap Diserahkan: <strong>{inCustodyCount}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* DRAWER FORM: ADD / EDIT LOST & FOUND (REPLICATING EZEE DIALOG + FO/HK/STORAGE/FINANCE) */}
      {showDrawer && (
        <div className="erp-modal-overlay" style={{ justifyContent: 'flex-end', alignItems: 'stretch', padding: 0 }}>
          <div
            className="erp-drawer"
            style={{
              width: '920px',
              maxWidth: '95vw',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              borderLeft: '1px solid var(--border)',
              boxShadow: '-8px 0 24px rgba(0,0,0,0.2)'
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--surface-header)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <PackageSearch size={18} color="var(--brand)" />
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                  {isEditing ? 'Edit Catatan Lost and Found' : `Add/Edit Lost and Found (${form.record_type})`}
                </h3>
              </div>
              <button
                type="button"
                className="erp-btn-icon"
                onClick={() => setShowDrawer(false)}
                title="Tutup (Close)"
              >
                <X size={16} />
              </button>
            </div>

            {/* Drawer Body Scroll */}
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
                {/* Banner Auto-Lookup Tamu */}
                {roomLookupResult && (
                  <div
                    style={{
                      background: 'rgba(59, 130, 246, 0.08)',
                      border: '1px solid rgba(59, 130, 246, 0.25)',
                      borderRadius: 8,
                      padding: '10px 14px',
                      marginBottom: 16,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <UserCheck size={18} color="var(--info)" />
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                          Tamu Terkoneksi: {roomLookupResult.guest_name} (Kamar {roomLookupResult.room_number})
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          Reservasi #{roomLookupResult.reservation_no} &bull; Check-in: {roomLookupResult.check_in_date} s/d {roomLookupResult.check_out_date} &bull; Status: {roomLookupResult.reservation_status}
                        </div>
                      </div>
                    </div>
                    <span className="chip chip-info" style={{ fontSize: 10 }}>
                      Sinkron FO & PMS
                    </span>
                  </div>
                )}

                {/* 2 MAIN COLUMNS: ITEM INFORMATION (LEFT) vs COMPLAINED BY / GUEST (RIGHT) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 16, marginBottom: 16 }}>
                  {/* LEFT CARD: Item Information */}
                  <div
                    className="erp-card"
                    style={{
                      padding: 14,
                      background: 'var(--surface-header)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        marginBottom: 12,
                        paddingBottom: 6,
                        borderBottom: '1px solid var(--border)',
                        color: 'var(--brand)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <span>Item Information</span>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Spesifikasi Barang Temuan</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Found On (Tanggal)</label>
                        <input
                          type="date"
                          className="erp-input"
                          value={form.date_reported}
                          onChange={e => {
                            setForm({ ...form, date_reported: e.target.value });
                            if (form.room_number) handleLookupRoomGuest(form.room_number, e.target.value);
                          }}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Time (Jam)</label>
                        <input
                          type="time"
                          className="erp-input"
                          value={form.time_reported}
                          onChange={e => setForm({ ...form, time_reported: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="erp-field" style={{ marginBottom: 10 }}>
                      <label className="erp-label">Item Name (Nama Barang) *</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="e.g. iPhone 15 Pro Max, Dompet Kulit, Jam Tangan Rolex"
                        value={form.item_name}
                        onChange={e => setForm({ ...form, item_name: e.target.value })}
                        required
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Category</label>
                        <select
                          className="erp-select"
                          value={form.category}
                          onChange={e => setForm({ ...form, category: e.target.value })}
                        >
                          <option value="Valuables">Barang Berharga (Valuables)</option>
                          <option value="Electronics">Elektronik & Gadget</option>
                          <option value="Documents">Dokumen & Identitas</option>
                          <option value="Jewelry">Perhiasan & Jam</option>
                          <option value="Clothing">Pakaian & Sepatu</option>
                          <option value="Cash">Uang Tunai / Kas</option>
                          <option value="Luggage">Koper & Tas</option>
                          <option value="Other">Lain-Lain</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Color (Warna)</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="e.g. Space Grey / Hitam / Coklat"
                          value={form.color}
                          onChange={e => setForm({ ...form, color: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="erp-field" style={{ marginBottom: 10 }}>
                      <label className="erp-label">Where Found (Lokasi Detail Temuan)</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="e.g. Di bawah tempat tidur, di dalam safety box kamar, di atas meja rias"
                        value={form.where_found}
                        onChange={e => setForm({ ...form, where_found: e.target.value })}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Item Value (Estimasi Nilai Rp)</label>
                        <input
                          type="number"
                          className="erp-input"
                          placeholder="0.00"
                          value={form.item_value}
                          onChange={e => setForm({ ...form, item_value: Number(e.target.value) || 0 })}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">
                          Room (Pilih Kamar) {isLookingUpRoom && <span className="erp-spin">&bull;</span>}
                        </label>
                        <select
                          className="erp-select"
                          value={form.room_number}
                          onChange={e => {
                            const val = e.target.value;
                            setForm({ ...form, room_number: val, location: val ? `Kamar ${val}` : form.location });
                            handleLookupRoomGuest(val, form.date_reported);
                          }}
                        >
                          <option value="">-- Pilih Kamar --</option>
                          <option value="NON_ROOM">Area Publik (Non-Kamar / Lobby / Resto)</option>
                          {rooms.map((r, idx) => (
                            <option key={`lostfound-rm-${r.id || r.room_number}-${idx}`} value={r.room_number}>
                              Kamar {r.room_number} ({r.room_type_name || 'Standar'})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Current (Tamu Kamar Saat Ini)</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Otomatis dari sistem"
                          value={form.guest_name}
                          onChange={e => setForm({ ...form, guest_name: e.target.value })}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Who Found (Petugas Penemu)</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="e.g. Agus Pratama (HK Attendant)"
                          value={form.who_found}
                          onChange={e => setForm({ ...form, who_found: e.target.value, reported_by: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Housekeeping Specific Integration */}
                    <div
                      style={{
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        padding: 8,
                        marginTop: 6
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', marginBottom: 6 }}>
                        Detail Tim Housekeeping (HK)
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div className="erp-field">
                          <label className="erp-label" style={{ fontSize: 10 }}>Shift Penemuan</label>
                          <select
                            className="erp-select"
                            style={{ fontSize: 11 }}
                            value={form.hk_shift}
                            onChange={e => setForm({ ...form, hk_shift: e.target.value })}
                          >
                            <option value="Morning">Morning Shift (Pagi)</option>
                            <option value="Afternoon">Afternoon Shift (Sore)</option>
                            <option value="Night">Night Shift (Malam)</option>
                          </select>
                        </div>
                        <div className="erp-field">
                          <label className="erp-label" style={{ fontSize: 10 }}>Supervisor HK Verifikator</label>
                          <input
                            type="text"
                            className="erp-input"
                            style={{ fontSize: 11 }}
                            placeholder="e.g. Joko Susanto (HK SPV)"
                            value={form.hk_supervisor_name}
                            onChange={e => setForm({ ...form, hk_supervisor_name: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT CARD: Complained By / Guest Info */}
                  <div
                    className="erp-card"
                    style={{
                      padding: 14,
                      background: 'var(--surface-header)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        marginBottom: 12,
                        paddingBottom: 6,
                        borderBottom: '1px solid var(--border)',
                        color: 'var(--brand)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <span>Complained By / Guest</span>
                      <button
                        type="button"
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          background: 'none',
                          border: 'none',
                          color: 'var(--info)',
                          cursor: 'pointer'
                        }}
                        onClick={() => {
                          if (form.room_number) handleLookupRoomGuest(form.room_number, form.date_reported);
                          else notify('Pilih nomor kamar terlebih dahulu', false);
                        }}
                      >
                        Auto-detect dari Kamar
                      </button>
                    </div>

                    <div className="erp-field" style={{ marginBottom: 10 }}>
                      <label className="erp-label">Name (Nama Tamu / Pelapor)</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Nama lengkap tamu"
                        value={form.guest_name}
                        onChange={e => setForm({ ...form, guest_name: e.target.value })}
                      />
                    </div>

                    <div className="erp-field" style={{ marginBottom: 10 }}>
                      <label className="erp-label">Address (Alamat Lengkap)</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Jalan, No Rumah, RT/RW, Kelurahan"
                        value={form.guest_address}
                        onChange={e => setForm({ ...form, guest_address: e.target.value })}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">City (Kota)</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="e.g. Jakarta Selatan"
                          value={form.guest_city}
                          onChange={e => setForm({ ...form, guest_city: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">State / Province (Provinsi)</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="e.g. DKI Jakarta"
                          value={form.guest_state}
                          onChange={e => setForm({ ...form, guest_state: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Postal (Kode Pos)</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="12345"
                          value={form.guest_postal}
                          onChange={e => setForm({ ...form, guest_postal: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Country (Negara)</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={form.guest_country}
                          onChange={e => setForm({ ...form, guest_country: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Phone / WhatsApp *</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="0812xxxx / +62812xxxx"
                          value={form.guest_phone}
                          onChange={e => setForm({ ...form, guest_phone: e.target.value, guest_contact: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Email</label>
                        <input
                          type="email"
                          className="erp-input"
                          placeholder="tamu@example.com"
                          value={form.guest_email}
                          onChange={e => setForm({ ...form, guest_email: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Quick WhatsApp Reminder action in form */}
                    {form.guest_phone && (
                      <div style={{ marginTop: 6 }}>
                        <button
                          type="button"
                          className="erp-btn"
                          style={{
                            width: '100%',
                            background: 'rgba(37, 211, 102, 0.1)',
                            color: '#128C7E',
                            border: '1px solid rgba(37, 211, 102, 0.3)',
                            fontSize: 11
                          }}
                          onClick={() => handleSendWhatsApp(form as any)}
                        >
                          <MessageCircle size={13} /> Kirim Konfirmasi WhatsApp ke Tamu
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* SECTION 2: STORAGE LOST & FOUND & FINANCE INTEGRATION */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                  {/* STORAGE LOST & FOUND */}
                  <div className="erp-card" style={{ padding: 14, background: 'var(--surface-header)' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand)', marginBottom: 10, paddingBottom: 6, borderBottom: '1px solid var(--border)' }}>
                      Storage Lost & Found (Penyimpanan Fisik)
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Storage Location (Lokasi)</label>
                        <select
                          className="erp-select"
                          value={form.storage_type}
                          onChange={e => {
                            const val = e.target.value;
                            setForm({
                              ...form,
                              storage_type: val,
                              storage_location: val === 'FO_SAFE' ? 'Brankas Front Office #01' : val === 'HK_STORAGE' ? 'Gudang Housekeeping B1' : 'Security Safe Vault'
                            });
                          }}
                        >
                          <option value="FO_SAFE">Brankas Front Office (FO Safe)</option>
                          <option value="HK_STORAGE">Gudang Housekeeping B1</option>
                          <option value="SECURITY_VAULT">Security Vault (Brankas Khusus)</option>
                          <option value="GENERAL_BIN">Locker Umum Front Desk</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">No. Rak / Bin / Box</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="e.g. Rak B-02 / Bin 14"
                          value={form.storage_bin_rack}
                          onChange={e => setForm({ ...form, storage_bin_rack: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">No. Tag Fisik / Barcode Label</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={form.tag_number}
                          onChange={e => setForm({ ...form, tag_number: e.target.value })}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Batas Retensi (Exp Date: 90 Hari)</label>
                        <input
                          type="date"
                          className="erp-input"
                          value={form.retention_expiry_date}
                          onChange={e => setForm({ ...form, retention_expiry_date: e.target.value })}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      <input
                        type="checkbox"
                        id="is_valuable_check"
                        checked={form.is_valuable}
                        onChange={e => setForm({ ...form, is_valuable: e.target.checked })}
                      />
                      <label htmlFor="is_valuable_check" style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer' }}>
                        Barang Berharga / Bernilai Tinggi (Wajib disimpan di Brankas Utama)
                      </label>
                    </div>
                  </div>

                  {/* FINANCE & COURIER BILLING */}
                  <div className="erp-card" style={{ padding: 14, background: 'var(--surface-header)' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand)', marginBottom: 10, paddingBottom: 6, borderBottom: '1px solid var(--border)' }}>
                      Finance & Courier Integration
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Uang Tunai Tertinggal (Cash Found)</label>
                        <input
                          type="number"
                          className="erp-input"
                          placeholder="Rp 0"
                          value={form.cash_found_amount}
                          onChange={e => setForm({ ...form, cash_found_amount: Number(e.target.value) || 0 })}
                        />
                      </div>

                      <div className="erp-field" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer', paddingBottom: 8 }}>
                          <input
                            type="checkbox"
                            checked={form.finance_deposited}
                            onChange={e => setForm({ ...form, finance_deposited: e.target.checked })}
                          />
                          Sudah disetor ke Kasir Finance
                        </label>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Ongkos Kirim Kurir (Jika Dikirim)</label>
                        <input
                          type="number"
                          className="erp-input"
                          placeholder="Rp 0"
                          value={form.courier_fee}
                          onChange={e => setForm({ ...form, courier_fee: Number(e.target.value) || 0 })}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Beban Biaya Ongkir Ke</label>
                        <select
                          className="erp-select"
                          value={form.courier_charge_to}
                          onChange={e => setForm({ ...form, courier_charge_to: e.target.value })}
                        >
                          <option value="GUEST">Dibayar Tamu (Transfer / COD)</option>
                          <option value="FOLIO">Masuk Billing Folio Kamar</option>
                          <option value="HOTEL">Ditanggung Hotel (Complimentary)</option>
                        </select>
                      </div>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Folio ID Terkait (Jika di-charge ke Folio)</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="ID Folio Tamu"
                        value={form.folio_id}
                        onChange={e => setForm({ ...form, folio_id: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 3: RESOLVED INFORMATION (eZee screenshot 2) */}
                <div
                  className="erp-card"
                  style={{
                    padding: 14,
                    background: 'var(--surface-header)',
                    border: '1px solid var(--border)',
                    marginBottom: 16
                  }}
                >
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      marginBottom: 10,
                      paddingBottom: 6,
                      borderBottom: '1px solid var(--border)',
                      color: 'var(--brand)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <span>Resolved Information</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Status Serah Terima / Disposisi</span>
                  </div>

                  <div style={{ display: 'flex', gap: 20, marginBottom: 12 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="resolved_mode_radio"
                        checked={form.resolved_mode === 'none'}
                        onChange={() => setForm({ ...form, resolved_mode: 'none' })}
                      />
                      <span>Belum Selesai (Masih di Gudang / In Custody)</span>
                    </label>

                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="resolved_mode_radio"
                        checked={form.resolved_mode === 'return'}
                        onChange={() => setForm({ ...form, resolved_mode: 'return', returned_to: form.guest_name })}
                      />
                      <span>Return By (Serah Terima ke Tamu)</span>
                    </label>

                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="resolved_mode_radio"
                        checked={form.resolved_mode === 'discard'}
                        onChange={() => setForm({ ...form, resolved_mode: 'discard' })}
                      />
                      <span>Discard By (Pemusnahan / Disposisi Retensi)</span>
                    </label>
                  </div>

                  {form.resolved_mode === 'return' && (
                    <div style={{ background: 'var(--surface)', padding: 12, borderRadius: 6, border: '1px solid var(--border)' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr', gap: 10, marginBottom: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Return By (Staf FO Penyerah)</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="e.g. Maya (Duty Manager / FO)"
                            value={form.returned_by}
                            onChange={e => setForm({ ...form, returned_by: e.target.value })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Returned To (Penerima)</label>
                          <input
                            type="text"
                            className="erp-input"
                            value={form.returned_to}
                            onChange={e => setForm({ ...form, returned_to: e.target.value })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">No KTP / Paspor Verifikasi</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="NIK / No Identitas"
                            value={form.id_card_verified}
                            onChange={e => setForm({ ...form, id_card_verified: e.target.value })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Return Date</label>
                          <input
                            type="date"
                            className="erp-input"
                            value={form.returned_date}
                            onChange={e => setForm({ ...form, returned_date: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Return Notes / Bukti Resi Pengiriman</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="e.g. Diambil langsung di lobby / Dikirim via JNE Resi JNE-992100"
                          value={form.return_notes}
                          onChange={e => setForm({ ...form, return_notes: e.target.value })}
                        />
                      </div>
                    </div>
                  )}

                  {form.resolved_mode === 'discard' && (
                    <div style={{ background: 'var(--surface)', padding: 12, borderRadius: 6, border: '1px solid var(--border)' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 10, marginBottom: 10 }}>
                        <div className="erp-field">
                          <label className="erp-label">Discard By (Otorisasi Pimpinan / GM)</label>
                          <input
                            type="text"
                            className="erp-input"
                            placeholder="e.g. General Manager / Executive HK"
                            value={form.discarded_by}
                            onChange={e => setForm({ ...form, discarded_by: e.target.value })}
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Jenis Disposisi</label>
                          <select
                            className="erp-select"
                            value={form.disposition_type}
                            onChange={e => setForm({ ...form, disposition_type: e.target.value })}
                          >
                            <option value="DESTROYED">Dimusnahkan Fisik (Destroyed)</option>
                            <option value="DONATED">Didonasikan ke Sosial / Panti</option>
                            <option value="AUCTIONED">Dilelang ke Karyawan</option>
                            <option value="REWARDED_TO_STAFF">Diberikan ke Staf Penemu (Reward)</option>
                          </select>
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Discard Date</label>
                          <input
                            type="date"
                            className="erp-input"
                            value={form.discarded_date}
                            onChange={e => setForm({ ...form, discarded_date: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Discard Reason (Alasan Otorisasi)</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="e.g. Melewati batas simpan 90 hari, tidak dapat dihubungi, disetujui pemusnahan"
                          value={form.discard_reason}
                          onChange={e => setForm({ ...form, discard_reason: e.target.value })}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* SECTION 4: REMARK (eZee screenshot 2) */}
                <div
                  className="erp-card"
                  style={{
                    padding: 14,
                    background: 'var(--surface-header)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand)', marginBottom: 8 }}>
                    Remark (Catatan Kronologi Lengkap & Kondisi Fisik)
                  </div>
                  <textarea
                    className="erp-input"
                    rows={3}
                    placeholder="Catat kondisi fisik barang (misal ada lecet, retak, no seri IMEI jika gadget, jumlah lembar uang, dll)..."
                    value={form.remark || form.item_description}
                    onChange={e => setForm({ ...form, remark: e.target.value, item_description: e.target.value })}
                  />
                </div>
              </div>

              {/* Drawer Footer Actions */}
              <div
                style={{
                  padding: '14px 20px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 10
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowDrawer(false)}
                >
                  Close (Batal)
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={isSaving}
                  style={{ minWidth: 120 }}
                >
                  {isSaving ? 'Menyimpan...' : 'Save (Simpan Data)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESOLVE POPUP MODAL (QUICK ACTION) */}
      {resolveModalOpen && resolveTargetItem && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: 560 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {resolveType === 'return' ? <CheckCircle size={18} color="var(--success)" /> : <Trash2 size={18} color="var(--danger)" />}
                <h3 className="erp-modal-title">
                  {resolveType === 'return' ? 'Serah Terima Barang ke Tamu / Pemilik' : 'Pemusnahan / Disposisi Barang'}
                </h3>
              </div>
              <button className="erp-btn-icon" onClick={() => setResolveModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleExecuteResolve}>
              <div className="erp-modal-body">
                <div
                  style={{
                    background: 'var(--surface-header)',
                    padding: 10,
                    borderRadius: 6,
                    marginBottom: 12,
                    fontSize: 12
                  }}
                >
                  <div>Barang: <strong>{resolveTargetItem.item_name}</strong> ({resolveTargetItem.item_no})</div>
                  <div>Lokasi Ditemukan: {resolveTargetItem.location || `Kamar ${resolveTargetItem.room_number}`}</div>
                </div>

                {resolveType === 'return' ? (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Return By (Staf FO Penyerah) *</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Nama petugas FO"
                          value={resolveForm.returned_by}
                          onChange={e => setResolveForm({ ...resolveForm, returned_by: e.target.value })}
                          required
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Returned To (Nama Penerima) *</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={resolveForm.returned_to}
                          onChange={e => setResolveForm({ ...resolveForm, returned_to: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">No. KTP / Paspor Penerima</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="NIK / No Passport"
                          value={resolveForm.id_card_verified}
                          onChange={e => setResolveForm({ ...resolveForm, id_card_verified: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Tanggal Penyerahan</label>
                        <input
                          type="date"
                          className="erp-input"
                          value={resolveForm.returned_date}
                          onChange={e => setResolveForm({ ...resolveForm, returned_date: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="erp-field" style={{ marginBottom: 10 }}>
                      <label className="erp-label">Metode Penyerahan</label>
                      <select
                        className="erp-select"
                        value={resolveForm.handover_method}
                        onChange={e => setResolveForm({ ...resolveForm, handover_method: e.target.value })}
                      >
                        <option value="DIRECT_PICKUP">Diambil Langsung di Front Desk</option>
                        <option value="COURIER">Dikirim via Ekspedisi / Kurir</option>
                        <option value="ROOM_DELIVERY">Diantar ke Kamar Tamu</option>
                      </select>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Catatan Serah Terima / No Resi</label>
                      <textarea
                        className="erp-input"
                        rows={2}
                        placeholder="Catat kondisi saat diserahkan atau no resi kurir..."
                        value={resolveForm.return_notes}
                        onChange={e => setResolveForm({ ...resolveForm, return_notes: e.target.value })}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                      <div className="erp-field">
                        <label className="erp-label">Discard By (Otorisasi Pimpinan / GM) *</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Nama GM / Executive Housekeeper"
                          value={resolveForm.discarded_by}
                          onChange={e => setResolveForm({ ...resolveForm, discarded_by: e.target.value })}
                          required
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label">Tanggal Disposisi</label>
                        <input
                          type="date"
                          className="erp-input"
                          value={resolveForm.discarded_date}
                          onChange={e => setResolveForm({ ...resolveForm, discarded_date: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="erp-field" style={{ marginBottom: 10 }}>
                      <label className="erp-label">Jenis Tindakan Disposisi</label>
                      <select
                        className="erp-select"
                        value={resolveForm.disposition_type}
                        onChange={e => setResolveForm({ ...resolveForm, disposition_type: e.target.value })}
                      >
                        <option value="DESTROYED">Dimusnahkan Fisik (Destroyed)</option>
                        <option value="DONATED">Didonasikan ke Lembaga Sosial</option>
                        <option value="AUCTIONED">Dilelang ke Staf Hotel</option>
                        <option value="REWARDED_TO_STAFF">Diberikan ke Staf Penemu (Reward)</option>
                      </select>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label">Alasan Disposisi *</label>
                      <textarea
                        className="erp-input"
                        rows={2}
                        placeholder="Alasan pemusnahan (misal melewati masa retensi 90 hari)..."
                        value={resolveForm.discard_reason}
                        onChange={e => setResolveForm({ ...resolveForm, discard_reason: e.target.value })}
                        required
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setResolveModalOpen(false)}>
                  Batal
                </button>
                <button
                  type="submit"
                  className={`erp-btn ${resolveType === 'return' ? 'erp-btn-primary' : 'erp-btn-danger'}`}
                >
                  {resolveType === 'return' ? 'Konfirmasi Serah Terima' : 'Konfirmasi Pemusnahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINT STICKER TAG MODAL (GUDANG STORAGE) */}
      {printTagItem && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: 440 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Tag size={16} color="var(--brand)" />
                <h3 className="erp-modal-title">Cetak Label Tag Barang Gudang</h3>
              </div>
              <button className="erp-btn-icon" onClick={() => setPrintTagItem(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body">
              <div
                id="printable-tag"
                style={{
                  border: '2px dashed #94a3b8',
                  borderRadius: 8,
                  padding: 16,
                  background: '#ffffff',
                  color: '#0f172a',
                  fontFamily: 'monospace'
                }}
              >
                <div style={{ textAlign: 'center', borderBottom: '1px solid #cbd5e1', paddingBottom: 8, marginBottom: 8 }}>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>{hotelTitle(hotel)}</div>
                  <div style={{ fontSize: 11, fontWeight: 700 }}>LOST & FOUND PHYSICAL TAG</div>
                </div>

                <div style={{ fontSize: 12, lineHeight: 1.6 }}>
                  <div><strong>TAG NO:</strong> {printTagItem.tag_number || printTagItem.item_no}</div>
                  <div><strong>REG NO:</strong> {printTagItem.item_no}</div>
                  <div><strong>BARANG:</strong> {printTagItem.item_name}</div>
                  <div><strong>WARNA:</strong> {printTagItem.color || '-'}</div>
                  <div><strong>KAMAR/LOKASI:</strong> {printTagItem.room_number ? `Kamar ${printTagItem.room_number}` : printTagItem.location}</div>
                  <div><strong>TAMU:</strong> {printTagItem.guest_name || 'Tidak diketahui'}</div>
                  <div><strong>TGL TEMUAN:</strong> {printTagItem.date_reported} ({printTagItem.time_reported})</div>
                  <div><strong>PENEMU:</strong> {printTagItem.who_found || printTagItem.reported_by}</div>
                  <div><strong>RAK/STORAGE:</strong> {printTagItem.storage_bin_rack || printTagItem.storage_location}</div>
                  <div><strong>BATAS RETENSI:</strong> {printTagItem.retention_expiry_date || '+90 Hari'}</div>
                </div>

                <div style={{ textAlign: 'center', marginTop: 12, paddingTop: 8, borderTop: '1px solid #cbd5e1', fontSize: 10, color: '#64748b' }}>
                  *Wajib ditempelkan pada kantong/box penyimpanan fisik
                </div>
              </div>
            </div>

            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setPrintTagItem(null)}>
                Tutup
              </button>
              <button
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  window.print();
                }}
              >
                <Printer size={14} /> Cetak Label Tag
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT HANDOVER RECEIPT MODAL (BERITA ACARA SERAH TERIMA) */}
      {printReceiptItem && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ width: 620 }}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={16} color="var(--brand)" />
                <h3 className="erp-modal-title">Berita Acara Serah Terima Lost & Found</h3>
              </div>
              <button className="erp-btn-icon" onClick={() => setPrintReceiptItem(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body">
              <div
                style={{
                  border: '1px solid #cbd5e1',
                  borderRadius: 6,
                  padding: 20,
                  background: '#ffffff',
                  color: '#0f172a',
                  fontSize: 12,
                  lineHeight: 1.6
                }}
              >
                <div style={{ textAlign: 'center', borderBottom: '2px solid #0f172a', paddingBottom: 10, marginBottom: 14 }}>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{hotelTitle(hotel)}</h2>
                  <div style={{ fontSize: 11, color: '#475569' }}>Departemen Front Office & Housekeeping</div>
                  <h3 style={{ margin: '6px 0 0 0', fontSize: 13, textDecoration: 'underline' }}>
                    FORMULIR SERAH TERIMA BARANG TERTINGGAL (LOST & FOUND)
                  </h3>
                </div>

                <p>Pada hari ini telah diserah-terimakan barang tertinggal dengan rincian sebagai berikut:</p>

                <table style={{ width: '100%', marginBottom: 14, fontSize: 11, borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr>
                      <td style={{ width: 140, padding: '3px 0' }}><strong>Nomor Registrasi</strong></td>
                      <td>: {printReceiptItem.item_no}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '3px 0' }}><strong>Nama Barang</strong></td>
                      <td>: {printReceiptItem.item_name}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '3px 0' }}><strong>Warna / Ciri Fisik</strong></td>
                      <td>: {printReceiptItem.color || '-'}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '3px 0' }}><strong>Ditemukan Di</strong></td>
                      <td>: {printReceiptItem.room_number ? `Kamar ${printReceiptItem.room_number}` : printReceiptItem.location} ({printReceiptItem.where_found || '-'})</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '3px 0' }}><strong>Tanggal Ditemukan</strong></td>
                      <td>: {printReceiptItem.date_reported}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '3px 0' }}><strong>Nama Tamu Pemilik</strong></td>
                      <td>: {printReceiptItem.guest_name || '-'}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '3px 0' }}><strong>No. KTP/Identitas</strong></td>
                      <td>: {printReceiptItem.id_card_verified || '____________________'}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '3px 0' }}><strong>Metode Penyerahan</strong></td>
                      <td>: {printReceiptItem.handover_method || 'Diambil langsung di Front Desk'}</td>
                    </tr>
                  </tbody>
                </table>

                <p style={{ fontSize: 11, color: '#475569', fontStyle: 'italic' }}>
                  Dengan ini penerima menyatakan bahwa barang telah diterima kembali dalam kondisi baik dan lengkap, serta membebaskan pihak hotel dari segala tuntutan di kemudian hari.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 24, textAlign: 'center' }}>
                  <div>
                    <div>Diserahkan Oleh (Pihak Hotel)</div>
                    <div style={{ height: 50 }}></div>
                    <div style={{ fontWeight: 700, borderTop: '1px solid #94a3b8', display: 'inline-block', minWidth: 160, paddingTop: 4 }}>
                      {printReceiptItem.returned_by || 'Front Office Staff'}
                    </div>
                  </div>

                  <div>
                    <div>Diterima Oleh (Tamu / Pemilik)</div>
                    <div style={{ height: 50 }}></div>
                    <div style={{ fontWeight: 700, borderTop: '1px solid #94a3b8', display: 'inline-block', minWidth: 160, paddingTop: 4 }}>
                      {printReceiptItem.returned_to || printReceiptItem.guest_name || 'Tamu / Kuasa'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setPrintReceiptItem(null)}>
                Tutup
              </button>
              <button
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  window.print();
                }}
              >
                <Printer size={14} /> Cetak Dokumen Tanda Terima
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
