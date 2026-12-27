'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BedDouble, Plus, Search, Edit2, Sparkles, X, Save, RefreshCw,
  Layers, CheckCircle, AlertCircle, KeyRound, Image as ImageIcon,
  Upload, Trash2, Phone, Wifi, Calendar, MapPin, ArrowRightLeft,
  User, CheckSquare, Square, Info, Wind, Tv, Bath, Coffee, Shield,
  Waves, Sun, Briefcase, Shirt, Footprints, Utensils, Smartphone,
  ExternalLink, Filter, Building2
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { Select2 } from '@/components/Select2';

export interface AmenityMasterItem {
  id: string;
  code: string;
  name: string;
  category: string;
  icon_name?: string;
  is_active?: boolean;
}

const AMENITY_CATEGORY_LABELS: Record<string, string> = {
  room: 'Fasilitas Kamar',
  bathroom: 'Kamar Mandi',
  media: 'Elektronik & Media',
  entertainment: 'Hiburan & Rekreasi',
  other: 'Lainnya'
};

function renderAmenityIcon(iconName?: string, size = 14) {
  const key = iconName?.toLowerCase() || '';
  switch (key) {
    case 'wifi': return <Wifi size={size} />;
    case 'wind': return <Wind size={size} />;
    case 'tv': return <Tv size={size} />;
    case 'bath': return <Bath size={size} />;
    case 'coffee': return <Coffee size={size} />;
    case 'shield': return <Shield size={size} />;
    case 'waves': return <Waves size={size} />;
    case 'sparkles': return <Sparkles size={size} />;
    case 'bed': return <BedDouble size={size} />;
    case 'sun': return <Sun size={size} />;
    case 'briefcase': return <Briefcase size={size} />;
    case 'shirt': return <Shirt size={size} />;
    case 'footprints': return <Footprints size={size} />;
    case 'utensils': return <Utensils size={size} />;
    case 'smartphone': return <Smartphone size={size} />;
    default: return <Coffee size={size} />;
  }
}

// Fallback catalog of amenities if master data is loading or empty
const FALLBACK_DEFAULT_AMENITIES = [
  'Air Conditioner (Pendingin Udara)',
  'Smart TV 50 inch',
  'High-Speed Wi-Fi',
  'Complimentary Minibar',
  'Digital Safety Deposit Box',
  'Marble Bathtub',
  'Electric Kettle & Tea Set',
  'Hair Dryer',
  'Luxury Toiletries & Soap',
  'Comfort Slippers',
  'Plush Bathrobe',
  'Private Balcony / Terrace',
  'Work Desk & Ergonomic Chair'
];

const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

const BED_TYPES = [
  'King Bed',
  'Twin Bed (2 Singles)',
  'Queen Bed',
  'Single Bed',
  'Hollywood Twin',
  'Super King'
];

interface RoomFormState {
  room_number: string;
  alias: string;
  name: string;
  room_type_id: string;
  floor_id: string;
  floor_number: number;
  connected_room_id: string;
  owner_id: string;
  sort_key: number;
  is_inactive: boolean;
  pos_top: number;
  pos_left: number;
  box_height: number;
  box_width: number;
  phone_extension: string;
  data_extension: string;
  remark: string;
  housekeeping_days: string[];
  amenities: string[];
  images: string[];
  max_occupancy: number;
  bed_type: string;
  keycard_lock_id: string;
  front_desk_status: string;
  housekeeping_status: string;
}

const initialRoomForm: RoomFormState = {
  room_number: '',
  alias: '',
  name: '',
  room_type_id: '',
  floor_id: '',
  floor_number: 1,
  connected_room_id: '',
  owner_id: '',
  sort_key: 0,
  is_inactive: false,
  pos_top: 0,
  pos_left: 0,
  box_height: 55,
  box_width: 106,
  phone_extension: '',
  data_extension: '',
  remark: '',
  housekeeping_days: [...DAYS_OF_WEEK],
  amenities: ['Air Conditioning (AC)', 'Smart TV LED', 'High Speed WiFi', 'Safe Deposit Box'],
  images: ['', '', '', ''],
  max_occupancy: 2,
  bed_type: 'King Bed',
  keycard_lock_id: '',
  front_desk_status: 'vacant',
  housekeeping_status: 'clean'
};

export default function MasterRoomsPage() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomTypes, setRoomTypes] = useState<any[]>([]);
  const [floors, setFloors] = useState<any[]>([]);
  const [towers, setTowers] = useState<{ id: string; name: string }[]>([]);
  const [masterAmenities, setMasterAmenities] = useState<AmenityMasterItem[]>([]);
  const [roomOwners, setRoomOwners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [floorFilter, setFloorFilter] = useState('');
  const [hkFilter, setHkFilter] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  // Amenities Filter & Search in Form
  const [amenitySearch, setAmenitySearch] = useState('');
  const [amenityCategoryFilter, setAmenityCategoryFilter] = useState('all');

  // Drawer Form State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<RoomFormState>({ ...initialRoomForm });
  const [saving, setSaving] = useState(false);

  // Quick Status Modal State
  const [statusModalRoom, setStatusModalRoom] = useState<any | null>(null);
  const [hkStatusChoice, setHkStatusChoice] = useState('clean');
  const [fdStatusChoice, setFdStatusChoice] = useState('vacant');
  const [statusNotes, setStatusNotes] = useState('');

  // Toast Notification
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Quick Add Modals State
  // 1. Amenity Modal
  const [isAddAmenityModalOpen, setIsAddAmenityModalOpen] = useState(false);
  const [savingAmenity, setSavingAmenity] = useState(false);
  const [newAmenity, setNewAmenity] = useState({
    name: '',
    code: '',
    category: 'room',
    icon_name: 'Coffee',
    description: ''
  });

  // 2. Room Type Modal
  const [isAddRoomTypeModalOpen, setIsAddRoomTypeModalOpen] = useState(false);
  const [savingRoomType, setSavingRoomType] = useState(false);
  const [newRoomType, setNewRoomType] = useState({
    name: '',
    code: '',
    alias: '',
    base_rate: 500000,
    base_capacity_adults: 2,
    bed_type: 'King Bed',
    description: ''
  });

  // 3. Floor Modal
  const [isAddFloorModalOpen, setIsAddFloorModalOpen] = useState(false);
  const [savingFloor, setSavingFloor] = useState(false);
  const [newFloor, setNewFloor] = useState({
    floor_number: 2,
    floor_name: '',
    building_name: '',
    alias: '',
    description: ''
  });

  // 4. Room Owner Modal
  const [isAddOwnerModalOpen, setIsAddOwnerModalOpen] = useState(false);
  const [savingOwner, setSavingOwner] = useState(false);
  const [newOwner, setNewOwner] = useState({
    owner_name: '',
    alias: '',
    phone: '',
    email: '',
    commission_plan: '% of all Nights',
    commission_value: 70.00
  });

  // 5. Bed Type Modal & Dynamic List
  const [bedTypesList, setBedTypesList] = useState<string[]>(BED_TYPES);
  const [isAddBedTypeModalOpen, setIsAddBedTypeModalOpen] = useState(false);
  const [newBedTypeName, setNewBedTypeName] = useState('');

  const fileInputRefs = [
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null)
  ];

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // Quick Add Handlers
  const handleSaveQuickAmenity = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newAmenity.name.trim()) {
      notify('Nama fasilitas wajib diisi', false);
      return;
    }
    setSavingAmenity(true);
    try {
      const code = newAmenity.code.trim() || newAmenity.name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 30);
      const payload = {
        name: newAmenity.name.trim(),
        code: code,
        category: newAmenity.category || 'room',
        icon_name: newAmenity.icon_name || 'Coffee',
        description: newAmenity.description.trim() || undefined,
        is_active: true
      };
      const res = await api.post('/hotel-config/amenities', payload);
      const createdItem: AmenityMasterItem = {
        id: res.id || String(Date.now()),
        code: res.code || payload.code,
        name: res.name || payload.name,
        category: res.category || payload.category,
        icon_name: res.icon_name || payload.icon_name,
        is_active: true
      };
      setMasterAmenities(prev => [createdItem, ...prev]);
      // Automatically select/check in current room form
      setForm(prev => ({
        ...prev,
        amenities: prev.amenities.includes(createdItem.name) ? prev.amenities : [...prev.amenities, createdItem.name]
      }));
      notify(`Fasilitas "${createdItem.name}" berhasil ditambahkan dan dipilih`);
      setNewAmenity({ name: '', code: '', category: 'room', icon_name: 'Coffee', description: '' });
      setIsAddAmenityModalOpen(false);
    } catch (err: any) {
      console.error(err);
      notify(apiErrorMessage(err, 'Gagal menambahkan fasilitas kamar'), false);
    } finally {
      setSavingAmenity(false);
    }
  };

  const handleSaveQuickRoomType = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newRoomType.name.trim()) {
      notify('Nama tipe kamar wajib diisi', false);
      return;
    }
    const code = (newRoomType.code.trim() || newRoomType.alias.trim() || newRoomType.name.trim().slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, '_'));
    setSavingRoomType(true);
    try {
      const payload = {
        name: newRoomType.name.trim(),
        code: code,
        alias: newRoomType.alias.trim() || code,
        base_rate: Number(newRoomType.base_rate) || 500000,
        base_capacity_adults: Number(newRoomType.base_capacity_adults) || 2,
        bed_type: newRoomType.bed_type || 'King Bed',
        description: newRoomType.description.trim() || undefined,
        is_active: true
      };
      const res = await api.post('/hotel/room-types', payload);
      setRoomTypes(prev => [...prev, res]);
      // Automatically select in room form
      setForm(prev => ({
        ...prev,
        room_type_id: res.id
      }));
      notify(`Tipe kamar "${res.name}" berhasil ditambahkan dan dipilih`);
      setNewRoomType({
        name: '',
        code: '',
        alias: '',
        base_rate: 500000,
        base_capacity_adults: 2,
        bed_type: 'King Bed',
        description: ''
      });
      setIsAddRoomTypeModalOpen(false);
    } catch (err: any) {
      console.error(err);
      notify(apiErrorMessage(err, 'Gagal menambahkan tipe kamar'), false);
    } finally {
      setSavingRoomType(false);
    }
  };

  const handleSaveQuickFloor = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const floorNum = Number(newFloor.floor_number);
    if (isNaN(floorNum)) {
      notify('Nomor lantai harus berupa angka', false);
      return;
    }
    const floorName = newFloor.floor_name.trim() || `Lantai ${floorNum}`;
    setSavingFloor(true);
    try {
      const payload = {
        floor_number: floorNum,
        floor_name: floorName,
        building_name: newFloor.building_name || (towers.length === 1 ? towers[0].name : null),
        alias: newFloor.alias.trim() || `L-${floorNum}`,
        description: newFloor.description.trim() || undefined,
        is_active: true
      };
      const res = await api.post('/hotel/floors', payload);
      setFloors(prev => [...prev, res]);
      // Automatically select in room form
      setForm(prev => ({
        ...prev,
        floor_id: res.id,
        floor_number: res.floor_number ?? floorNum
      }));
      notify(`Lantai "${res.floor_name}" berhasil ditambahkan dan dipilih`);
      setNewFloor({
        floor_number: (floors.length > 0 ? Math.max(...floors.map(f => f.floor_number || 1)) + 1 : 2),
        floor_name: '',
        building_name: '',
        alias: '',
        description: ''
      });
      setIsAddFloorModalOpen(false);
    } catch (err: any) {
      console.error(err);
      notify(apiErrorMessage(err, 'Gagal menambahkan lantai'), false);
    } finally {
      setSavingFloor(false);
    }
  };

  const handleSaveQuickOwner = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newOwner.owner_name.trim()) {
      notify('Nama pemilik kamar wajib diisi', false);
      return;
    }
    setSavingOwner(true);
    try {
      const payload = {
        owner_name: newOwner.owner_name.trim(),
        alias: newOwner.alias.trim() || newOwner.owner_name.trim().slice(0, 3).toUpperCase(),
        phone: newOwner.phone.trim() || undefined,
        email: newOwner.email.trim() || undefined,
        commission_plan: newOwner.commission_plan || '% of all Nights',
        commission_value: Number(newOwner.commission_value) || 70,
        is_active: true
      };
      const res = await api.post('/hotel-config/room-owners', payload);
      setRoomOwners(prev => [...prev, res]);
      const selectedOwnerValue = res.owner_name || res.alias || res.id;
      setForm(prev => ({
        ...prev,
        owner_id: selectedOwnerValue
      }));
      notify(`Pemilik unit "${res.owner_name}" berhasil ditambahkan dan dipilih`);
      setNewOwner({
        owner_name: '',
        alias: '',
        phone: '',
        email: '',
        commission_plan: '% of all Nights',
        commission_value: 70.00
      });
      setIsAddOwnerModalOpen(false);
    } catch (err: any) {
      console.error(err);
      notify(apiErrorMessage(err, 'Gagal menambahkan pemilik kamar'), false);
    } finally {
      setSavingOwner(false);
    }
  };

  const handleSaveQuickBedType = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const name = newBedTypeName.trim();
    if (!name) {
      notify('Nama tipe ranjang wajib diisi', false);
      return;
    }
    if (!bedTypesList.includes(name)) {
      setBedTypesList(prev => [...prev, name]);
    }
    setForm(prev => ({ ...prev, bed_type: name }));
    notify(`Tipe ranjang "${name}" berhasil ditambahkan dan dipilih`);
    setNewBedTypeName('');
    setIsAddBedTypeModalOpen(false);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [roomsRes, typesRes, floorsRes, amenitiesRes, ownersRes, towersRes] = await Promise.all([
        api.get(`/hotel/rooms?show_inactive=${showInactive ? 'true' : 'false'}`),
        api.get('/hotel/room-types').catch(() => []),
        api.get('/hotel/floors').catch(() => []),
        api.get('/hotel-config/amenities?include_inactive=false').catch(() => []),
        api.get('/hotel-config/room-owners?include_inactive=false').catch(() => []),
        api.get('/hotel/towers').catch(() => [])
      ]);
      setRooms(Array.isArray(roomsRes) ? roomsRes : []);
      setRoomTypes(Array.isArray(typesRes) ? typesRes : []);
      setFloors(Array.isArray(floorsRes) ? floorsRes : []);
      setTowers(Array.isArray(towersRes) ? towersRes : []);
      setMasterAmenities(Array.isArray(amenitiesRes) ? amenitiesRes : []);
      setRoomOwners(Array.isArray(ownersRes) ? ownersRes : []);
    } catch (e) {
      console.error(e);
      notify('Gagal memuat data master kamar', false);
    } finally {
      setLoading(false);
    }
  }, [showInactive]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle open Drawer Create
  const handleOpenCreate = () => {
    setEditId(null);
    setAmenitySearch('');
    setAmenityCategoryFilter('all');

    // Pick initial default amenities from master data if available
    const initialAmenities = masterAmenities.length > 0
      ? masterAmenities.slice(0, 4).map(a => a.name)
      : ['Air Conditioner (Pendingin Udara)', 'High-Speed Wi-Fi', 'Smart TV 50 inch', 'Digital Safety Deposit Box'];

    setForm({
      ...initialRoomForm,
      room_type_id: roomTypes.length > 0 ? roomTypes[0].id : '',
      floor_id: floors.length > 0 ? floors[0].id : '',
      floor_number: floors.length > 0 ? (floors[0].floor_number || 1) : 1,
      amenities: initialAmenities,
      images: ['', '', '', '']
    });
    setIsDrawerOpen(true);
  };

  // Handle open Drawer Edit
  const handleOpenEdit = (room: any) => {
    setEditId(room.id);
    setAmenitySearch('');
    setAmenityCategoryFilter('all');

    // Normalize images to always have 4 slots
    const rawImages = Array.isArray(room.images) ? room.images : [];
    const paddedImages = [
      rawImages[0] || '',
      rawImages[1] || '',
      rawImages[2] || '',
      rawImages[3] || ''
    ];

    setForm({
      room_number: room.room_number || '',
      alias: room.alias || room.room_number || '',
      name: room.name || room.room_number || '',
      room_type_id: room.room_type_id || (roomTypes[0]?.id || ''),
      floor_id: room.floor_id || '',
      floor_number: room.floor_number || 1,
      connected_room_id: room.connected_room_id || '',
      owner_id: room.owner_id || '',
      sort_key: room.sort_key ?? 0,
      is_inactive: Boolean(room.is_inactive),
      pos_top: room.pos_top ?? 0,
      pos_left: room.pos_left ?? 0,
      box_height: room.box_height ?? 55,
      box_width: room.box_width ?? 106,
      phone_extension: room.phone_extension || '',
      data_extension: room.data_extension || '',
      remark: room.remark || room.notes || '',
      housekeeping_days: Array.isArray(room.housekeeping_days) && room.housekeeping_days.length > 0
        ? room.housekeeping_days
        : [...DAYS_OF_WEEK],
      amenities: Array.isArray(room.amenities) ? room.amenities : [],
      images: paddedImages,
      max_occupancy: room.max_occupancy || 2,
      bed_type: room.bed_type || 'King Bed',
      keycard_lock_id: room.keycard_lock_id || room.rfid_key_id || '',
      front_desk_status: room.front_desk_status || 'vacant',
      housekeeping_status: room.housekeeping_status || 'clean'
    });
    setIsDrawerOpen(true);
  };

  // Client-side Image compression using HTML Canvas
  const handleImageUpload = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      notify('Hanya berkas gambar (JPG, PNG, WebP) yang diperbolehkan', false);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 800;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.75);
          setForm(prev => {
            const nextImages = [...prev.images];
            nextImages[index] = compressedDataUrl;
            return { ...prev, images: nextImages };
          });
          notify(`Slot foto ${index + 1} berhasil diunggah dan dioptimasi`);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveImage = (index: number) => {
    setForm(prev => {
      const nextImages = [...prev.images];
      nextImages[index] = '';
      return { ...prev, images: nextImages };
    });
  };

  // Smart Check & Toggle for Amenities (matching name or code)
  const isAmenityChecked = (item: { code?: string; name: string } | string) => {
    const targetName = typeof item === 'string' ? item : item.name;
    const targetCode = typeof item === 'string' ? '' : (item.code || '');
    return form.amenities.some(a => {
      const lower = a.toLowerCase();
      return lower === targetName.toLowerCase() || (targetCode && lower === targetCode.toLowerCase());
    });
  };

  const handleToggleAmenity = (item: { code?: string; name: string } | string) => {
    const targetName = typeof item === 'string' ? item : item.name;
    const targetCode = typeof item === 'string' ? '' : (item.code || '');

    setForm(prev => {
      const exists = prev.amenities.some(a => {
        const lower = a.toLowerCase();
        return lower === targetName.toLowerCase() || (targetCode && lower === targetCode.toLowerCase());
      });

      let next: string[];
      if (exists) {
        next = prev.amenities.filter(a => {
          const lower = a.toLowerCase();
          return lower !== targetName.toLowerCase() && (!targetCode || lower !== targetCode.toLowerCase());
        });
      } else {
        next = [...prev.amenities, targetName];
      }
      return { ...prev, amenities: next };
    });
  };

  const handleSelectAllFilteredAmenities = () => {
    const targetAmenities = filteredMasterAmenities.length > 0
      ? filteredMasterAmenities
      : FALLBACK_DEFAULT_AMENITIES.map(name => ({ name }));

    const namesToAdd = targetAmenities.map(a => typeof a === 'string' ? a : a.name);
    setForm(prev => {
      const merged = Array.from(new Set([...prev.amenities, ...namesToAdd]));
      return { ...prev, amenities: merged };
    });
  };

  const handleClearAllAmenities = () => {
    setForm(prev => ({ ...prev, amenities: [] }));
  };

  // Toggle Days
  const handleToggleDay = (day: string) => {
    setForm(prev => {
      const exists = prev.housekeeping_days.includes(day);
      const next = exists ? prev.housekeeping_days.filter(d => d !== day) : [...prev.housekeeping_days, day];
      return { ...prev, housekeeping_days: next };
    });
  };

  const handleSelectAllDays = () => {
    setForm(prev => ({ ...prev, housekeeping_days: [...DAYS_OF_WEEK] }));
  };

  const handleClearAllDays = () => {
    setForm(prev => ({ ...prev, housekeeping_days: [] }));
  };

  // Save Room
  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.room_number.trim()) {
      notify('Nomor Kamar (Name) wajib diisi', false);
      return;
    }
    if (!form.room_type_id) {
      notify('Silakan pilih Tipe Kamar', false);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        room_number: form.room_number.trim(),
        name: form.name.trim() || form.room_number.trim(),
        alias: form.alias.trim() || form.room_number.trim(),
        room_type_id: form.room_type_id,
        floor_id: form.floor_id || null,
        floor_number: Number(form.floor_number) || 1,
        connected_room_id: form.connected_room_id || null,
        owner_id: form.owner_id.trim() || null,
        sort_key: Number(form.sort_key) || 0,
        is_inactive: Boolean(form.is_inactive),
        pos_top: Number(form.pos_top) || 0,
        pos_left: Number(form.pos_left) || 0,
        box_height: Number(form.box_height) || 55,
        box_width: Number(form.box_width) || 106,
        phone_extension: form.phone_extension.trim() || null,
        data_extension: form.data_extension.trim() || null,
        remark: form.remark.trim() || null,
        notes: form.remark.trim() || null,
        housekeeping_days: form.housekeeping_days,
        amenities: form.amenities,
        images: form.images.filter(img => Boolean(img)),
        max_occupancy: Number(form.max_occupancy) || 2,
        bed_type: form.bed_type,
        keycard_lock_id: form.keycard_lock_id.trim() || null,
        rfid_key_id: form.keycard_lock_id.trim() || null,
        front_desk_status: form.front_desk_status,
        housekeeping_status: form.housekeeping_status
      };

      if (editId) {
        await api.put(`/hotel/rooms/${editId}`, payload);
        notify(`Kamar ${payload.room_number} berhasil diperbarui`);
      } else {
        await api.post('/hotel/rooms', payload);
        notify(`Kamar ${payload.room_number} berhasil ditambahkan`);
      }

      setIsDrawerOpen(false);
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menyimpan data kamar'), false);
    } finally {
      setSaving(false);
    }
  };

  // Toggle Active/Inactive (Soft Delete)
  const handleToggleInactive = async (room: any) => {
    try {
      await api.patch(`/hotel/rooms/${room.id}/toggle-inactive`, {});
      const willBeInactive = !room.is_inactive;
      notify(
        willBeInactive
          ? `Kamar ${room.room_number} dinonaktifkan (soft delete)`
          : `Kamar ${room.room_number} diaktifkan kembali`
      );
      fetchData();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal mengubah status kamar'), false);
    }
  };

  // Quick Status Modal
  const handleOpenStatusModal = (room: any) => {
    setStatusModalRoom(room);
    setHkStatusChoice(room.housekeeping_status || 'clean');
    setFdStatusChoice(room.front_desk_status || 'vacant');
    setStatusNotes(room.remark || room.notes || '');
  };

  const handleSaveQuickStatus = async () => {
    if (!statusModalRoom) return;
    setSaving(true);
    try {
      await api.put(`/hotel/rooms/${statusModalRoom.id}/status`, {
        housekeeping_status: hkStatusChoice,
        front_desk_status: fdStatusChoice,
        notes: statusNotes
      });
      notify(`Status Kamar ${statusModalRoom.room_number} berhasil diupdate`);
      setStatusModalRoom(null);
      fetchData();
    } catch (e: any) {
      notify(apiErrorMessage(e, 'Gagal mengubah status'), false);
    } finally {
      setSaving(false);
    }
  };

  // Filtered Rooms
  const filteredRooms = useMemo(() => {
    return rooms.filter(r => {
      const q = search.toLowerCase().trim();
      const matchSearch = !q ||
        (r.room_number && r.room_number.toLowerCase().includes(q)) ||
        (r.alias && r.alias.toLowerCase().includes(q)) ||
        (r.name && r.name.toLowerCase().includes(q)) ||
        (r.room_type_name && r.room_type_name.toLowerCase().includes(q));

      const matchType = !typeFilter || r.room_type_id === typeFilter;
      const matchFloor = !floorFilter ||
        (r.floor_id === floorFilter || String(r.floor_number) === floorFilter);
      const matchHk = !hkFilter ||
        (r.housekeeping_status && r.housekeeping_status.toLowerCase() === hkFilter.toLowerCase());

      return matchSearch && matchType && matchFloor && matchHk;
    });
  }, [rooms, search, typeFilter, floorFilter, hkFilter]);

  // Other rooms available for Connect Room dropdown
  const otherRooms = useMemo(() => {
    return rooms.filter(r => r.id !== editId && !r.is_inactive);
  }, [rooms, editId]);

  // Filtered Master Amenities for Form Selection
  const filteredMasterAmenities = useMemo(() => {
    const sourceList: AmenityMasterItem[] = masterAmenities.length > 0
      ? masterAmenities
      : FALLBACK_DEFAULT_AMENITIES.map((name, i) => ({
        id: `fallback-${i}`,
        code: `AMN_${i}`,
        name,
        category: 'room',
        icon_name: 'Coffee',
        is_active: true
      }));

    return sourceList.filter(item => {
      if (item.is_active === false) return false;
      if (amenityCategoryFilter !== 'all' && item.category !== amenityCategoryFilter) return false;
      if (amenitySearch.trim()) {
        const q = amenitySearch.toLowerCase().trim();
        return item.name.toLowerCase().includes(q) || (item.code && item.code.toLowerCase().includes(q));
      }
      return true;
    });
  }, [masterAmenities, amenityCategoryFilter, amenitySearch]);

  // Legacy or custom amenities on current room that don't match any master item
  const customAmenities = useMemo(() => {
    const sourceList = masterAmenities.length > 0
      ? masterAmenities
      : FALLBACK_DEFAULT_AMENITIES.map(name => ({ name, code: '' }));

    const knownKeys = new Set(
      sourceList.flatMap(a => [a.name.toLowerCase(), a.code ? a.code.toLowerCase() : '']).filter(Boolean)
    );

    return form.amenities.filter(a => !knownKeys.has(a.toLowerCase()));
  }, [masterAmenities, form.amenities]);

  return (
    <div className="erp-page">
      {/* Toast Notification */}
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}>
          {toast.ok ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 1. TOPBAR */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BedDouble size={20} color="var(--brand)" />
            <span>Master Room (Kamar Fisik)</span>
          </div>
          <div className="erp-topbar-sub">
            Master Data &middot; Hotel &amp; Rooms &middot; Inventaris Kamar, Visual Map, Interconnecting &amp; Status Operasional
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchData} title="Muat Ulang Data (Refresh)">
            <RefreshCw size={14} className={loading ? 'erp-spin' : ''} /> Muat Ulang
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate} title="Tambah Kamar Fisik Baru">
            <Plus size={14} /> Tambah Kamar Baru
          </button>
        </div>
      </div>

      {/* 2. SCROLL BODY */}
      <div className="erp-scroll">
        {/* Search & Filter Bar */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Live Search */}
          <div style={{ flex: 1, minWidth: 220, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 13 }}
              placeholder="Cari nomor kamar, alias, tipe..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Room Type Filter */}
          <div style={{ width: 195 }}>
            <Select2
              value={typeFilter}
              onChange={val => setTypeFilter(val)}
              options={[
                { value: '', label: '-- Semua Tipe Kamar --' },
                ...roomTypes.map(rt => ({
                  value: rt.id,
                  label: `${rt.name} (${rt.alias || rt.code})`
                }))
              ]}
              allowClear
              placeholder="-- Semua Tipe Kamar --"
              searchPlaceholder="Cari tipe kamar..."
            />
          </div>

          {/* Floor Filter */}
          <div style={{ width: 175 }}>
            <Select2
              value={floorFilter}
              onChange={val => setFloorFilter(val)}
              options={[
                { value: '', label: '-- Semua Lantai --' },
                ...(floors.length > 0 ? floors.map(f => ({
                  value: f.id,
                  label: f.floor_name || `Lantai ${f.floor_number}`
                })) : [
                  { value: '1', label: 'Lantai 1' },
                  { value: '2', label: 'Lantai 2' },
                  { value: '3', label: 'Lantai 3' },
                  { value: '4', label: 'Lantai 4' },
                  { value: '5', label: 'Lantai 5' },
                ])
              ]}
              allowClear
              placeholder="-- Semua Lantai --"
              searchPlaceholder="Cari lantai..."
            />
          </div>

          {/* Housekeeping Status Filter */}
          <div style={{ width: 180 }}>
            <Select2
              value={hkFilter}
              onChange={val => setHkFilter(val)}
              options={[
                { value: '', label: '-- Semua Status HK --' },
                { value: 'clean', label: 'Clean (Bersih)' },
                { value: 'dirty', label: 'Dirty (Kotor)' },
                { value: 'inspected', label: 'Inspected (Inspeksi)' },
                { value: 'touch_up', label: 'Touch Up' },
                { value: 'ooo', label: 'Out of Order (OOO)' },
              ]}
              allowClear
              placeholder="-- Semua Status HK --"
              searchPlaceholder="Cari status HK..."
            />
          </div>

          {/* Show Inactive Checkbox */}
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer', userSelect: 'none', color: 'var(--text-sub)' }}>
            <input
              type="checkbox"
              checked={showInactive}
              onChange={e => setShowInactive(e.target.checked)}
              style={{ cursor: 'pointer', accentColor: 'var(--brand)' }}
            />
            <span>Tampilkan Nonaktif</span>
          </label>
        </div>

        {/* Primary Data Grid Table - Grouped Clean Columns */}
        <div className="erp-card">
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={15} color="var(--brand)" />
              <span>Daftar Kamar Fisik ({filteredRooms.length})</span>
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>
              Data terkelompok rapi &middot; Terproteksi soft-delete
            </span>
          </div>

          <div style={{ overflowX: 'auto', maxHeight: 'calc(100vh - 250px)' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 170 }}>Kamar &amp; Alias</th>
                  <th style={{ width: 220 }}>Tipe &amp; Spesifikasi Unit</th>
                  <th style={{ width: 180, textAlign: 'center' }}>Status FO &amp; HK</th>
                  <th style={{ width: 190 }}>Ekstensi &amp; Kunci</th>
                  <th>Catatan &amp; Riwayat</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredRooms.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 48, color: 'var(--text-faint)' }}>
                      Belum ada kamar fisik terdaftar atau tidak cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredRooms.map(r => {
                    const isInactive = Boolean(r.is_inactive);
                    const foStatus = (r.front_desk_status || 'vacant').toLowerCase();
                    const hkStatus = (r.housekeeping_status || 'clean').toLowerCase();

                    return (
                      <tr
                        key={r.id}
                        style={{
                          opacity: isInactive ? 0.55 : 1,
                          backgroundColor: isInactive ? 'rgba(239, 68, 68, 0.03)' : undefined
                        }}
                      >
                        {/* 1. Kamar & Alias Group */}
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-main)' }}>
                              {r.room_number || r.name}
                            </span>
                            {r.connected_room_number && (
                              <span
                                title={`Terkoneksi (Suite With) dengan kamar ${r.connected_room_number}`}
                                className="chip chip-info"
                                style={{ fontSize: 10, padding: '1px 6px', height: 'auto', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                              >
                                <ArrowRightLeft size={10} /> {r.connected_room_number}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 3, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--brand)' }}>
                              {r.alias || r.room_number}
                            </span>
                            <span>&middot;</span>
                            <span style={{ color: 'var(--text-faint)' }}>Urut #{r.sort_key ?? 0}</span>
                          </div>
                        </td>

                        {/* 2. Tipe & Spesifikasi Unit Group */}
                        <td>
                          <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                            {r.room_type_name || 'Standard Room'}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 3, display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 500 }}>{r.floor_name || `Lantai ${r.floor_number || 1}`}</span>
                            <span>&middot;</span>
                            <span>{r.bed_type || 'King Bed'}</span>
                            <span>&middot;</span>
                            <span style={{ color: 'var(--text-faint)' }}>Max {r.max_occupancy || 2} Pax</span>
                          </div>
                        </td>

                        {/* 3. Status FO & HK Group (Stacked Chips) */}
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <span style={{ fontSize: 10, color: 'var(--text-faint)', minWidth: 20 }}>FO:</span>
                              <span className={`chip ${foStatus === 'occupied'
                                  ? 'chip-info'
                                  : foStatus === 'reserved'
                                    ? 'chip-purple'
                                    : foStatus === 'out_of_order' || foStatus === 'out_of_service'
                                      ? 'chip-danger'
                                      : 'chip-success'
                                }`} style={{ minWidth: 78, justifyContent: 'center' }}>
                                {foStatus.toUpperCase()}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <span style={{ fontSize: 10, color: 'var(--text-faint)', minWidth: 20 }}>HK:</span>
                              <span className={`chip ${hkStatus === 'clean'
                                  ? 'chip-success'
                                  : hkStatus === 'dirty'
                                    ? 'chip-warning'
                                    : hkStatus === 'ooo'
                                      ? 'chip-danger'
                                      : 'chip-purple'
                                }`} style={{ minWidth: 78, justifyContent: 'center' }}>
                                {hkStatus.toUpperCase()}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 4. Ekstensi & Kunci RFID Group */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <Phone size={11} color="var(--text-faint)" />
                              <span style={{ color: 'var(--text-sub)' }}>Ext:</span>
                              <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{r.phone_extension || '-'}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <KeyRound size={11} color="var(--text-faint)" />
                              <span style={{ color: 'var(--text-sub)' }}>RFID:</span>
                              <span style={{ fontFamily: 'monospace', color: 'var(--brand)', fontSize: 10 }}>{r.keycard_lock_id || r.rfid_key_id || '-'}</span>
                            </div>
                            {r.data_extension && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Wifi size={11} color="var(--text-faint)" />
                                <span style={{ color: 'var(--text-sub)' }}>IP:</span>
                                <span style={{ fontFamily: 'monospace', color: 'var(--text-faint)', fontSize: 10 }}>{r.data_extension}</span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* 5. Catatan & Riwayat Group */}
                        <td>
                          <div
                            style={{
                              fontSize: 12,
                              color: 'var(--text-main)',
                              maxWidth: 260,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                            title={r.remark || r.notes || '-'}
                          >
                            {r.remark || r.notes || <span style={{ color: 'var(--text-faint)' }}>Tidak ada catatan</span>}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 3 }}>
                            Dibuat: {r.created_by || 'Admin'} &middot; {r.created_at ? new Date(r.created_at).toLocaleDateString('id-ID') : '-'}
                          </div>
                        </td>

                        {/* 6. Action Buttons Group */}
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
                            {/* Quick Status */}
                            <button
                              className="erp-btn-icon"
                              title="Update Cepat Status FO & HK"
                              onClick={() => handleOpenStatusModal(r)}
                              style={{ width: 28, height: 28 }}
                            >
                              <Sparkles size={13} color="#f59e0b" />
                            </button>

                            {/* Edit */}
                            <button
                              className="erp-btn-icon"
                              title="Edit Detail Kamar Fisik"
                              onClick={() => handleOpenEdit(r)}
                              style={{ width: 28, height: 28 }}
                            >
                              <Edit2 size={13} />
                            </button>

                            {/* Soft Delete / Inactive Toggle */}
                            <button
                              className="erp-btn-icon"
                              title={isInactive ? 'Aktifkan Kembali Kamar' : 'Nonaktifkan Kamar (Soft-Delete)'}
                              onClick={() => handleToggleInactive(r)}
                              style={{
                                width: 28,
                                height: 28,
                                color: isInactive ? 'var(--brand)' : '#ef4444'
                              }}
                            >
                              {isInactive ? <CheckCircle size={13} /> : <Trash2 size={13} />}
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

          <div className="erp-card-footer">
            <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>
              Total: {filteredRooms.length} kamar ditampilkan {showInactive && '(termasuk nonaktif)'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. SLIDE-OVER DRAWER FOR COMPLETE ROOM DETAIL (2-COLUMN GROUPING LAYOUT, NO TABS) */}
      {isDrawerOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsDrawerOpen(false)} style={{ zIndex: 9999 }}>
          <div
            className="erp-drawer"
            style={{ width: '920px', maxWidth: '96vw', position: 'relative', zIndex: 10000 }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="erp-drawer-header">
              <div>
                <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <BedDouble size={18} color="var(--brand)" />
                  <span>{editId ? `Edit Kamar Fisik: ${form.room_number}` : 'Tambah Kamar Fisik Baru'}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Formulir konfigurasi spesifikasi unit lengkap dalam format 2 kolom terorganisir
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {/* Inactive Checkbox in Header */}
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: form.is_inactive ? '#ef4444' : 'var(--text-sub)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.is_inactive}
                    onChange={e => setForm({ ...form, is_inactive: e.target.checked })}
                    style={{ accentColor: '#ef4444' }}
                  />
                  <span>Kamar Nonaktif</span>
                </label>

                <button
                  type="button"
                  className="erp-drawer-close"
                  onClick={() => setIsDrawerOpen(false)}
                  title="Tutup Formulir"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Form Body - 2 Columns Grid Grouping */}
            <form onSubmit={handleSaveRoom} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="erp-drawer-body" style={{ padding: '20px', overflowY: 'auto' }}>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(410px, 1fr))',
                  gap: 16,
                  alignItems: 'start'
                }}>

                  {/* ══════════════════════════════════════════════
                      KOLOM KIRI (LEFT COLUMN)
                      ══════════════════════════════════════════════ */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                    {/* GROUP 1: INFORMASI DASAR KAMAR */}
                    <div className="erp-card">
                      <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px' }}>
                        <Info size={14} color="var(--brand)" />
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                          Informasi Dasar &amp; Lokasi Unit
                        </span>
                      </div>
                      <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div className="erp-form-row">
                          <div className="erp-field">
                            <label className="erp-label">Alias Kamar *</label>
                            <input
                              className="erp-input"
                              placeholder="Misal: STD-101, DLX-204"
                              value={form.alias}
                              onChange={e => setForm({ ...form, alias: e.target.value })}
                              required
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Nomor Kamar (Name) *</label>
                            <input
                              className="erp-input"
                              placeholder="Nomor fisik (101, 202, 403)"
                              value={form.room_number}
                              onChange={e => setForm({
                                ...form,
                                room_number: e.target.value,
                                name: form.name === form.room_number || !form.name ? e.target.value : form.name
                              })}
                              required
                            />
                          </div>
                        </div>

                        <div className="erp-form-row">
                          <div className="erp-field">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                              <label className="erp-label" style={{ margin: 0 }}>Tipe Kamar (Room Type) *</label>
                              <button
                                type="button"
                                className="erp-btn"
                                style={{ height: 20, padding: '0 6px', fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                onClick={() => setIsAddRoomTypeModalOpen(true)}
                                title="Tambah master tipe kamar baru tanpa buka halaman lain"
                              >
                                <Plus size={10} /> Tambah
                              </button>
                            </div>
                            <Select2
                              value={form.room_type_id}
                              onChange={val => setForm({ ...form, room_type_id: val })}
                              options={roomTypes.map(rt => ({
                                value: rt.id,
                                label: `${rt.name} (${rt.alias || rt.code})`,
                                subLabel: `Kapasitas: ${rt.base_occupancy || 2} Orang ${rt.base_price ? `• Rp ${Number(rt.base_price).toLocaleString('id-ID')}` : ''}`
                              }))}
                              placeholder="-- Pilih Tipe Kamar --"
                              searchPlaceholder="Cari tipe kamar..."
                            />
                          </div>
                          <div className="erp-field">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                              <label className="erp-label" style={{ margin: 0 }}>Lantai (Floor)</label>
                              <button
                                type="button"
                                className="erp-btn"
                                style={{ height: 20, padding: '0 6px', fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                onClick={() => {
                                  if (floors.length > 0) {
                                    const maxFloor = Math.max(...floors.map(f => Number(f.floor_number) || 1));
                                    setNewFloor(prev => ({ ...prev, floor_number: maxFloor + 1 }));
                                  }
                                  setIsAddFloorModalOpen(true);
                                }}
                                title="Tambah master lantai baru tanpa buka halaman lain"
                              >
                                <Plus size={10} /> Tambah
                              </button>
                            </div>
                            <Select2
                              value={form.floor_id}
                              onChange={val => {
                                const fl = floors.find(f => f.id === val);
                                setForm({
                                  ...form,
                                  floor_id: val,
                                  floor_number: fl ? (fl.floor_number || 1) : form.floor_number
                                });
                              }}
                              options={floors.map(f => ({
                                value: f.id,
                                label: f.floor_name || `Lantai ${f.floor_number}`,
                                subLabel: `${f.building_name ? `${f.building_name} • ` : ''}Level / Lantai ${f.floor_number}`
                              }))}
                              allowClear
                              placeholder="-- Pilih Lantai --"
                              searchPlaceholder="Cari lantai / gedung..."
                            />
                          </div>
                        </div>

                        <div className="erp-form-row">
                          <div className="erp-field">
                            <label className="erp-label">Nomor Lantai Manual</label>
                            <input
                              type="number"
                              className="erp-input"
                              placeholder="1"
                              value={form.floor_number}
                              onChange={e => setForm({ ...form, floor_number: Number(e.target.value) })}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label">Sort Key (Urutan)</label>
                            <input
                              type="number"
                              className="erp-input"
                              placeholder="0"
                              value={form.sort_key}
                              onChange={e => setForm({ ...form, sort_key: Number(e.target.value) })}
                            />
                          </div>
                        </div>

                        <div className="erp-field">
                          <label className="erp-label">Catatan / Remark</label>
                          <textarea
                            className="erp-input"
                            placeholder="Keterangan spesifikasi khusus kamar..."
                            style={{ height: 60, padding: 8, lineHeight: 1.4 }}
                            value={form.remark}
                            onChange={e => setForm({ ...form, remark: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>

                    {/* GROUP 2: KOORDINAT DENAH VISUAL */}
                    <div className="erp-card">
                      <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <MapPin size={14} color="var(--brand)" />
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                            Koordinat Denah Grafis (Interactive Map)
                          </span>
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--brand)', fontFamily: 'monospace', fontWeight: 600 }}>
                          [{form.pos_left}, {form.pos_top}] &middot; {form.box_width}&times;{form.box_height}px
                        </span>
                      </div>
                      <div style={{ padding: '14px' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 10 }}>
                          Posisi dan dimensi kotak kamar di peta visual lantai hotel:
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                          <div className="erp-field">
                            <label className="erp-label" style={{ fontSize: 11 }}>Top (Y)</label>
                            <input
                              type="number"
                              className="erp-input"
                              value={form.pos_top}
                              onChange={e => setForm({ ...form, pos_top: Number(e.target.value) })}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label" style={{ fontSize: 11 }}>Left (X)</label>
                            <input
                              type="number"
                              className="erp-input"
                              value={form.pos_left}
                              onChange={e => setForm({ ...form, pos_left: Number(e.target.value) })}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label" style={{ fontSize: 11 }}>Height</label>
                            <input
                              type="number"
                              className="erp-input"
                              value={form.box_height}
                              onChange={e => setForm({ ...form, box_height: Number(e.target.value) })}
                            />
                          </div>
                          <div className="erp-field">
                            <label className="erp-label" style={{ fontSize: 11 }}>Width</label>
                            <input
                              type="number"
                              className="erp-input"
                              value={form.box_width}
                              onChange={e => setForm({ ...form, box_width: Number(e.target.value) })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* GROUP 3: ROOM IMAGES (4 SLOTS) */}
                    <div className="erp-card">
                      <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <ImageIcon size={14} color="var(--brand)" />
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                            Galeri Foto Kamar (4 Slot)
                          </span>
                        </div>
                        <span className="chip chip-purple" style={{ fontSize: 10 }}>
                          {form.images.filter(Boolean).length}/4 Foto
                        </span>
                      </div>
                      <div style={{ padding: '14px' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', marginBottom: 12 }}>
                          Otomatis dikompresi sisi browser (Canvas resize max 800px) agar cepat &amp; enteng:
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                          {[0, 1, 2, 3].map(index => {
                            const imgUrl = form.images[index];
                            return (
                              <div
                                key={index}
                                style={{
                                  border: '1px dashed var(--border)',
                                  borderRadius: 6,
                                  padding: 8,
                                  background: 'var(--surface)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  minHeight: 110,
                                  position: 'relative'
                                }}
                              >
                                {imgUrl ? (
                                  <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    <div style={{
                                      width: '100%',
                                      height: 75,
                                      borderRadius: 4,
                                      overflow: 'hidden',
                                      position: 'relative',
                                      border: '1px solid var(--border)'
                                    }}>
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={imgUrl}
                                        alt={`Slot ${index + 1}`}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                      />
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-sub)' }}>
                                        Foto #{index + 1}
                                      </span>
                                      <button
                                        type="button"
                                        className="erp-btn"
                                        style={{ height: 22, padding: '0 6px', fontSize: 10, color: '#ef4444' }}
                                        onClick={() => handleRemoveImage(index)}
                                      >
                                        <Trash2 size={10} /> Hapus
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div style={{ textAlign: 'center', padding: 6 }}>
                                    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-main)', marginBottom: 2 }}>
                                      Slot #{index + 1}
                                    </div>
                                    <button
                                      type="button"
                                      className="erp-btn"
                                      style={{ height: 26, fontSize: 10, padding: '0 8px', marginTop: 4 }}
                                      onClick={() => fileInputRefs[index].current?.click()}
                                    >
                                      <Upload size={11} /> Pilih Foto
                                    </button>
                                  </div>
                                )}

                                <input
                                  type="file"
                                  ref={fileInputRefs[index]}
                                  accept="image/*"
                                  style={{ display: 'none' }}
                                  onChange={e => handleImageUpload(index, e)}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* ══════════════════════════════════════════════
                      KOLOM KANAN (RIGHT COLUMN)
                      ══════════════════════════════════════════════ */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                    {/* GROUP 4: PROPERTI, TELEPHONY & KUNCI RFID */}
                    <div className="erp-card">
                      <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px' }}>
                        <Phone size={14} color="var(--brand)" />
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                          Properti, Jaringan &amp; Akses Kunci
                        </span>
                      </div>
                      <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {/* Connect Room & Owner */}
                        <div className="erp-form-row">
                          <div className="erp-field">
                            <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <ArrowRightLeft size={12} color="var(--brand)" />
                              <span>Connect Room (Suite With)</span>
                            </label>
                            <Select2
                              value={form.connected_room_id}
                              onChange={val => setForm({ ...form, connected_room_id: val })}
                              options={[
                                { value: '', label: '— Tidak Terhubung —' },
                                ...otherRooms.map(or => ({
                                  value: or.id,
                                  label: `Kamar ${or.room_number || or.name} (${or.room_type_name || 'Standard'})`,
                                  subLabel: `Lantai ${or.floor_number || 1} • Status: ${or.front_desk_status || 'vacant'}`
                                }))
                              ]}
                              allowClear
                              placeholder="-- Pilih Kamar Terkoneksi --"
                              searchPlaceholder="Cari nomor kamar..."
                            />
                          </div>

                          <div className="erp-field">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                              <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 4, margin: 0 }}>
                                <User size={12} color="var(--brand)" />
                                <span>Room Owner (Kondotel)</span>
                              </label>
                              <button
                                type="button"
                                className="erp-btn"
                                style={{ height: 20, padding: '0 6px', fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                onClick={() => setIsAddOwnerModalOpen(true)}
                                title="Tambah pemilik unit kondotel tanpa buka halaman lain"
                              >
                                <Plus size={10} /> Tambah
                              </button>
                            </div>
                            <Select2
                              value={form.owner_id}
                              onChange={val => setForm({ ...form, owner_id: val })}
                              options={[
                                { value: '', label: '— Unit Milik Hotel (Tanpa Pemilik) —' },
                                ...roomOwners.map(ro => ({
                                  value: ro.owner_name || ro.alias || ro.id,
                                  label: `${ro.owner_name || ro.alias} (${ro.alias || 'OWN'})`,
                                  subLabel: `${ro.commission_plan || 'Rental Pool'} ${ro.phone ? `• ${ro.phone}` : ''}`,
                                  badge: ro.is_active === false ? 'Nonaktif' : undefined
                                }))
                              ]}
                              allowClear
                              placeholder="-- Pilih Pemilik Kamar --"
                              searchPlaceholder="Cari investor / pemilik unit..."
                            />
                          </div>
                        </div>

                        {/* Phone Extension & Data Extension */}
                        <div className="erp-form-row">
                          <div className="erp-field">
                            <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Phone size={12} color="var(--brand)" />
                              <span>Phone Ext (PABX)</span>
                            </label>
                            <input
                              className="erp-input"
                              placeholder="101, 102"
                              value={form.phone_extension}
                              onChange={e => setForm({ ...form, phone_extension: e.target.value })}
                            />
                          </div>

                          <div className="erp-field">
                            <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <Wifi size={12} color="var(--brand)" />
                              <span>Data Ext (IP / Port)</span>
                            </label>
                            <input
                              className="erp-input"
                              placeholder="192.168.1.101"
                              value={form.data_extension}
                              onChange={e => setForm({ ...form, data_extension: e.target.value })}
                            />
                          </div>
                        </div>

                        {/* Bed Type, Max Occupancy & Keycard */}
                        <div className="erp-form-row">
                          <div className="erp-field">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                              <label className="erp-label" style={{ margin: 0 }}>Tipe Ranjang</label>
                              <button
                                type="button"
                                className="erp-btn"
                                style={{ height: 20, padding: '0 6px', fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                onClick={() => setIsAddBedTypeModalOpen(true)}
                                title="Tambah tipe ranjang baru"
                              >
                                <Plus size={10} /> Tambah
                              </button>
                            </div>
                            <Select2
                              value={form.bed_type}
                              onChange={val => setForm({ ...form, bed_type: val })}
                              options={bedTypesList.map(bt => ({ value: bt, label: bt }))}
                              placeholder="-- Pilih Tipe Ranjang --"
                            />
                          </div>

                          <div className="erp-field" style={{ maxWidth: 120 }}>
                            <label className="erp-label">Kapasitas</label>
                            <input
                              type="number"
                              className="erp-input"
                              min={1}
                              max={10}
                              value={form.max_occupancy}
                              onChange={e => setForm({ ...form, max_occupancy: Number(e.target.value) })}
                            />
                          </div>

                          <div className="erp-field">
                            <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                              <KeyRound size={12} color="var(--brand)" />
                              <span>RFID Key Card ID</span>
                            </label>
                            <input
                              className="erp-input"
                              placeholder="UID Kartu RFID"
                              value={form.keycard_lock_id}
                              onChange={e => setForm({ ...form, keycard_lock_id: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* GROUP 5: FASILITAS KAMAR (ROOM AMENITIES) TERHUBUNG MASTER DATA */}
                    <div className="erp-card">
                      <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Coffee size={14} color="var(--brand)" />
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                            Fasilitas Kamar (Room Amenities)
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="chip chip-purple" style={{ fontSize: 10 }}>
                            {form.amenities.length} Terpilih
                          </span>
                          <button
                            type="button"
                            className="erp-btn erp-btn-primary"
                            style={{ height: 24, padding: '0 10px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                            onClick={() => setIsAddAmenityModalOpen(true)}
                            title="Tambah master fasilitas kamar baru via modal tanpa buka tab baru"
                          >
                            <Plus size={11} /> Tambah Fasilitas Baru
                          </button>
                        </div>
                      </div>

                      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {/* Toolbar: Category Filters & Search */}
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <div style={{ flex: 1, minWidth: 160, position: 'relative' }}>
                            <Search size={12} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                            <input
                              className="erp-input"
                              style={{ height: 28, paddingLeft: 26, fontSize: 11 }}
                              placeholder="Cari fasilitas kamar..."
                              value={amenitySearch}
                              onChange={e => setAmenitySearch(e.target.value)}
                            />
                            {amenitySearch && (
                              <button
                                type="button"
                                onClick={() => setAmenitySearch('')}
                                style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-faint)' }}
                              >
                                <X size={12} />
                              </button>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <button
                              type="button"
                              onClick={handleSelectAllFilteredAmenities}
                              className="erp-btn"
                              style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                              title="Pilih semua yang sedang tampil"
                            >
                              Pilih Semua
                            </button>
                            <button
                              type="button"
                              onClick={handleClearAllAmenities}
                              className="erp-btn"
                              style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                              title="Hapus semua pilihan fasilitas"
                            >
                              Kosongkan
                            </button>
                          </div>
                        </div>

                        {/* Category Filter Pills */}
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                          {[
                            { key: 'all', label: 'Semua Kategori' },
                            { key: 'room', label: 'Kamar' },
                            { key: 'bathroom', label: 'Kamar Mandi' },
                            { key: 'media', label: 'Media & TV' },
                            { key: 'entertainment', label: 'Hiburan' },
                            { key: 'other', label: 'Lainnya' }
                          ].map(cat => {
                            const isActive = amenityCategoryFilter === cat.key;
                            return (
                              <button
                                key={cat.key}
                                type="button"
                                onClick={() => setAmenityCategoryFilter(cat.key)}
                                style={{
                                  padding: '2px 8px',
                                  fontSize: 10,
                                  borderRadius: 12,
                                  border: `1px solid ${isActive ? 'var(--brand)' : 'var(--border)'}`,
                                  background: isActive ? 'var(--brand-light)' : 'transparent',
                                  color: isActive ? 'var(--brand)' : 'var(--text-sub)',
                                  fontWeight: isActive ? 600 : 400,
                                  cursor: 'pointer'
                                }}
                              >
                                {cat.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Master Amenities Interactive Grid */}
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                          gap: 6,
                          maxHeight: 200,
                          overflowY: 'auto',
                          padding: 2
                        }}>
                          {filteredMasterAmenities.length === 0 ? (
                            <div style={{ gridColumn: '1 / -1', padding: '16px 8px', textAlign: 'center', fontSize: 11, color: 'var(--text-faint)' }}>
                              Tidak ditemukan fasilitas dengan kata kunci &quot;{amenitySearch}&quot;.
                            </div>
                          ) : (
                            filteredMasterAmenities.map(amenity => {
                              const isChecked = isAmenityChecked(amenity);
                              const catLabel = AMENITY_CATEGORY_LABELS[amenity.category] || amenity.category;
                              return (
                                <div
                                  key={amenity.id || amenity.code || amenity.name}
                                  onClick={() => handleToggleAmenity(amenity)}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 6,
                                    padding: '6px 10px',
                                    borderRadius: 6,
                                    border: `1px solid ${isChecked ? 'var(--brand)' : 'var(--border)'}`,
                                    background: isChecked ? 'rgba(37, 99, 235, 0.08)' : 'var(--surface)',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease'
                                  }}
                                  title={`${amenity.name} (${catLabel})`}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                                    <span style={{ color: isChecked ? 'var(--brand)' : 'var(--text-sub)', flexShrink: 0, display: 'inline-flex' }}>
                                      {renderAmenityIcon(amenity.icon_name, 14)}
                                    </span>
                                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                      <span style={{
                                        fontSize: 11,
                                        fontWeight: isChecked ? 600 : 400,
                                        color: isChecked ? 'var(--brand)' : 'var(--text-main)',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap'
                                      }}>
                                        {amenity.name}
                                      </span>
                                      <span style={{ fontSize: 9, color: 'var(--text-faint)' }}>
                                        {catLabel}
                                      </span>
                                    </div>
                                  </div>
                                  <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                                    {isChecked ? (
                                      <CheckSquare size={14} color="var(--brand)" />
                                    ) : (
                                      <Square size={14} color="var(--text-faint)" />
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Custom / Legacy Amenities Tag List (if room has amenities outside master data) */}
                        {customAmenities.length > 0 && (
                          <div style={{ borderTop: '1px dashed var(--border)', paddingTop: 8, marginTop: 4 }}>
                            <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-sub)', marginBottom: 4 }}>
                              Fasilitas Tambahan / Kustom:
                            </div>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {customAmenities.map(am => (
                                <span
                                  key={am}
                                  className="chip chip-info"
                                  style={{ fontSize: 10, padding: '2px 6px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                >
                                  <span>{am}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleAmenity(am)}
                                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, color: 'inherit' }}
                                    title="Hapus fasilitas ini"
                                  >
                                    <X size={10} />
                                  </button>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* GROUP 6: JADWAL HOUSEKEEPING & STATUS AWAL */}
                    <div className="erp-card">
                      <div className="erp-card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Calendar size={14} color="var(--brand)" />
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                            Jadwal Housekeeping ({form.housekeeping_days.length} Hari)
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ height: 24, fontSize: 10, padding: '0 8px' }}
                            onClick={handleSelectAllDays}
                          >
                            Semua
                          </button>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ height: 24, fontSize: 10, padding: '0 8px' }}
                            onClick={handleClearAllDays}
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                      <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))', gap: 6 }}>
                          {DAYS_OF_WEEK.map(day => {
                            const isChecked = form.housekeeping_days.includes(day);
                            return (
                              <button
                                key={day}
                                type="button"
                                onClick={() => handleToggleDay(day)}
                                style={{
                                  padding: '6px 4px',
                                  borderRadius: 5,
                                  border: `1px solid ${isChecked ? 'var(--brand)' : 'var(--border)'}`,
                                  background: isChecked ? 'rgba(37, 99, 235, 0.08)' : 'var(--surface)',
                                  color: isChecked ? 'var(--brand)' : 'var(--text-main)',
                                  fontWeight: isChecked ? 700 : 500,
                                  fontSize: 11,
                                  cursor: 'pointer',
                                  textAlign: 'center'
                                }}
                              >
                                {day.substring(0, 3)}
                              </button>
                            );
                          })}
                        </div>

                        <div className="erp-form-row">
                          <div className="erp-field">
                            <label className="erp-label">Default Status FO</label>
                            <Select2
                              value={form.front_desk_status}
                              onChange={val => setForm({ ...form, front_desk_status: val })}
                              options={[
                                { value: 'vacant', label: 'Vacant (Kosong)' },
                                { value: 'occupied', label: 'Occupied (Terisi)' },
                                { value: 'reserved', label: 'Reserved (Dipesan)' },
                              ]}
                            />
                          </div>

                          <div className="erp-field">
                            <label className="erp-label">Default Status HK</label>
                            <Select2
                              value={form.housekeeping_status}
                              onChange={val => setForm({ ...form, housekeeping_status: val })}
                              options={[
                                { value: 'clean', label: 'Clean (Bersih)' },
                                { value: 'dirty', label: 'Dirty (Kotor)' },
                                { value: 'inspected', label: 'Inspected (Inspeksi)' },
                                { value: 'touch_up', label: 'Touch Up' },
                                { value: 'ooo', label: 'Out of Order (OOO)' },
                              ]}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>

                </div>
              </div>

              {/* Drawer Footer */}
              <div className="erp-drawer-footer" style={{ borderTop: '1px solid var(--border)', padding: '12px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                  * Kolom bertanda bintang wajib diisi
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="erp-btn" onClick={() => setIsDrawerOpen(false)}>
                    Batal
                  </button>
                  <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                    <Save size={14} /> {saving ? 'Menyimpan...' : (editId ? 'Perbarui Data Kamar' : 'Simpan Kamar Baru')}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. COMPACT MODAL FOR QUICK STATUS UPDATE */}
      {statusModalRoom && (
        <div className="erp-overlay" onClick={() => setStatusModalRoom(null)} style={{ zIndex: 10000 }}>
          <div className="erp-modal" style={{ maxWidth: 460, position: 'relative', zIndex: 10001 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={16} color="#f59e0b" />
                <span>Update Cepat Status Kamar {statusModalRoom.room_number}</span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setStatusModalRoom(null)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-field">
                  <label className="erp-label">Status Front Desk</label>
                  <Select2
                    value={fdStatusChoice}
                    onChange={val => setFdStatusChoice(val)}
                    options={[
                      { value: 'vacant', label: 'Vacant (Kosong)' },
                      { value: 'occupied', label: 'Occupied (Sedang Dihuni)' },
                      { value: 'reserved', label: 'Reserved (Dipesan)' },
                      { value: 'out_of_order', label: 'Out of Order / Rusak (OOO)' },
                      { value: 'out_of_service', label: 'Out of Service (OOS)' },
                    ]}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Status Housekeeping</label>
                  <Select2
                    value={hkStatusChoice}
                    onChange={val => setHkStatusChoice(val)}
                    options={[
                      { value: 'clean', label: 'Clean (Bersih Siap Jual)' },
                      { value: 'dirty', label: 'Dirty (Kotor Perlu Dibersihkan)' },
                      { value: 'inspected', label: 'Inspected (Telah Diinspeksi SPV)' },
                      { value: 'touch_up', label: 'Touch Up (Perapian Ringan)' },
                      { value: 'ooo', label: 'Out of Order (OOO)' },
                    ]}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Catatan Pembaruan Status</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: AC sudah dibersihkan, siap dijual kembali"
                    value={statusNotes}
                    onChange={e => setStatusNotes(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setStatusModalRoom(null)}>
                Batal
              </button>
              <button className="erp-btn erp-btn-primary" onClick={handleSaveQuickStatus} disabled={saving}>
                <Save size={14} /> Simpan Perubahan Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────── QUICK ADD MODALS (ROOM AMENITY, ROOM TYPE, FLOOR, ROOM OWNER, BED TYPE) ──────────────── */}

      {/* 1. MODAL TAMBAH FASILITAS KAMAR (ROOM AMENITY) */}
      {isAddAmenityModalOpen && (
        <div className="erp-overlay" onClick={() => setIsAddAmenityModalOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 480, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Coffee size={16} color="var(--brand)" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Tambah Fasilitas Kamar (Room Amenity)
                </span>
              </div>
              <button type="button" className="erp-btn-ghost" onClick={() => setIsAddAmenityModalOpen(false)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveQuickAmenity}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama Fasilitas *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Smart TV 55 Inch, Mini Bar, Hair Dryer"
                    value={newAmenity.name}
                    onChange={e => setNewAmenity({ ...newAmenity, name: e.target.value })}
                    autoFocus
                    required
                  />
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Kategori</label>
                    <select
                      className="erp-select"
                      value={newAmenity.category}
                      onChange={e => setNewAmenity({ ...newAmenity, category: e.target.value })}
                    >
                      <option value="room">Fasilitas Kamar (Room)</option>
                      <option value="bathroom">Kamar Mandi (Bathroom)</option>
                      <option value="media">Media & Elektronik</option>
                      <option value="entertainment">Hiburan & Rekreasi</option>
                      <option value="other">Lainnya</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Ikon Fasilitas</label>
                    <select
                      className="erp-select"
                      value={newAmenity.icon_name}
                      onChange={e => setNewAmenity({ ...newAmenity, icon_name: e.target.value })}
                    >
                      <option value="Coffee">Coffee / Minibar</option>
                      <option value="Wifi">Wifi Internet</option>
                      <option value="Tv">TV / Smart TV</option>
                      <option value="Bath">Bath / Bathtub</option>
                      <option value="Wind">Wind / AC</option>
                      <option value="BedDouble">Bed / Ranjang</option>
                      <option value="Waves">Waves / Kolam Renang</option>
                      <option value="Shield">Shield / Brankas</option>
                      <option value="Sun">Sun / Balkon</option>
                      <option value="Briefcase">Briefcase / Meja Kerja</option>
                      <option value="Shirt">Shirt / Lemari & Hanger</option>
                      <option value="Footprints">Footprints / Slippers</option>
                      <option value="Utensils">Utensils / Room Dining</option>
                      <option value="Smartphone">Smartphone / Intercom</option>
                      <option value="Sparkles">Sparkles / Kebersihan</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Kode Singkat (Opsional)</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: TV_55, MINIBAR (Otomatis jika dikosongkan)"
                    value={newAmenity.code}
                    onChange={e => setNewAmenity({ ...newAmenity, code: e.target.value.toUpperCase() })}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi / Keterangan (Opsional)</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Dilengkapi saluran TV kabel dan Netflix"
                    value={newAmenity.description}
                    onChange={e => setNewAmenity({ ...newAmenity, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsAddAmenityModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingAmenity}>
                  <Save size={14} /> {savingAmenity ? 'Menyimpan...' : 'Simpan & Terapkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. MODAL TAMBAH TIPE KAMAR (ROOM TYPE) */}
      {isAddRoomTypeModalOpen && (
        <div className="erp-overlay" onClick={() => setIsAddRoomTypeModalOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 500, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BedDouble size={16} color="var(--brand)" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Tambah Tipe Kamar (Room Type)
                </span>
              </div>
              <button type="button" className="erp-btn-ghost" onClick={() => setIsAddRoomTypeModalOpen(false)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveQuickRoomType}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama Tipe Kamar *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Deluxe King Room, Executive Suite"
                    value={newRoomType.name}
                    onChange={e => setNewRoomType({ ...newRoomType, name: e.target.value })}
                    autoFocus
                    required
                  />
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Kode / Alias *</label>
                    <input
                      className="erp-input"
                      placeholder="DLX-K, EXEC"
                      value={newRoomType.alias}
                      onChange={e => setNewRoomType({ ...newRoomType, alias: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Tarif Dasar / Malam (Rp) *</label>
                    <input
                      type="number"
                      className="erp-input"
                      min={0}
                      step={1}
                      placeholder="500000"
                      value={newRoomType.base_rate}
                      onChange={e => setNewRoomType({ ...newRoomType, base_rate: Number(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Kapasitas Standar Dewasa</label>
                    <input
                      type="number"
                      className="erp-input"
                      min={1}
                      max={10}
                      value={newRoomType.base_capacity_adults}
                      onChange={e => setNewRoomType({ ...newRoomType, base_capacity_adults: Number(e.target.value) })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Tipe Ranjang Utama</label>
                    <select
                      className="erp-select"
                      value={newRoomType.bed_type}
                      onChange={e => setNewRoomType({ ...newRoomType, bed_type: e.target.value })}
                    >
                      {bedTypesList.map(bt => (
                        <option key={bt} value={bt}>{bt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Deskripsi Singkat (Opsional)</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Kamar luas dengan pemandangan kota dan balkon pribadi"
                    value={newRoomType.description}
                    onChange={e => setNewRoomType({ ...newRoomType, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsAddRoomTypeModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingRoomType}>
                  <Save size={14} /> {savingRoomType ? 'Menyimpan...' : 'Simpan & Terapkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. MODAL TAMBAH LANTAI (FLOOR) */}
      {isAddFloorModalOpen && (
        <div className="erp-overlay" onClick={() => setIsAddFloorModalOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 460, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={16} color="var(--brand)" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Tambah Lantai (Floor)
                </span>
              </div>
              <button type="button" className="erp-btn-ghost" onClick={() => setIsAddFloorModalOpen(false)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveQuickFloor}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ maxWidth: 120 }}>
                    <label className="erp-label">No. Lantai *</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={newFloor.floor_number}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setNewFloor({
                          ...newFloor,
                          floor_number: val,
                          floor_name: newFloor.floor_name || `Lantai ${val}`,
                          alias: newFloor.alias || `L-${val}`
                        });
                      }}
                      autoFocus
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Nama Lantai *</label>
                    <input
                      className="erp-input"
                      placeholder="Lantai 2, Lantai 3 - Executive"
                      value={newFloor.floor_name}
                      onChange={e => setNewFloor({ ...newFloor, floor_name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Gedung / Tower</label>
                    <select
                      className="erp-select"
                      value={newFloor.building_name}
                      onChange={e => setNewFloor({ ...newFloor, building_name: e.target.value })}
                    >
                      <option value="">{towers.length ? 'Pilih tower' : 'Belum ada tower'}</option>
                      {towers.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Alias / Kode</label>
                    <input
                      className="erp-input"
                      placeholder="L-02, TW-01"
                      value={newFloor.alias}
                      onChange={e => setNewFloor({ ...newFloor, alias: e.target.value.toUpperCase() })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Keterangan (Opsional)</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Khusus kamar Non-Smoking"
                    value={newFloor.description}
                    onChange={e => setNewFloor({ ...newFloor, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsAddFloorModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingFloor}>
                  <Save size={14} /> {savingFloor ? 'Menyimpan...' : 'Simpan & Terapkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. MODAL TAMBAH ROOM OWNER (KONDOTEL / INVESTOR) */}
      {isAddOwnerModalOpen && (
        <div className="erp-overlay" onClick={() => setIsAddOwnerModalOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 480, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <User size={16} color="var(--brand)" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Tambah Pemilik Unit (Room Owner)
                </span>
              </div>
              <button type="button" className="erp-btn-ghost" onClick={() => setIsAddOwnerModalOpen(false)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveQuickOwner}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Pemilik Unit *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: Budi Santoso, PT Investama"
                      value={newOwner.owner_name}
                      onChange={e => setNewOwner({ ...newOwner, owner_name: e.target.value })}
                      autoFocus
                      required
                    />
                  </div>
                  <div className="erp-field" style={{ maxWidth: 120 }}>
                    <label className="erp-label">Alias / Inisial</label>
                    <input
                      className="erp-input"
                      placeholder="BDS, OWN1"
                      value={newOwner.alias}
                      onChange={e => setNewOwner({ ...newOwner, alias: e.target.value.toUpperCase() })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">No. Telepon / WhatsApp</label>
                    <input
                      className="erp-input"
                      placeholder="08123456789"
                      value={newOwner.phone}
                      onChange={e => setNewOwner({ ...newOwner, phone: e.target.value })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Email</label>
                    <input
                      type="email"
                      className="erp-input"
                      placeholder="pemilik@example.com"
                      value={newOwner.email}
                      onChange={e => setNewOwner({ ...newOwner, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Skema Bagi Hasil (Commission Plan)</label>
                    <select
                      className="erp-select"
                      value={newOwner.commission_plan}
                      onChange={e => setNewOwner({ ...newOwner, commission_plan: e.target.value })}
                    >
                      <option value="% of all Nights">% of all Nights (Bagi Hasil Okupansi)</option>
                      <option value="Rental Pool">Rental Pool (Bagi Hasil Pool)</option>
                      <option value="Net Revenue Share">Net Revenue Share</option>
                      <option value="Flat Fee / Month">Fixed Rental / Month</option>
                    </select>
                  </div>
                  <div className="erp-field" style={{ maxWidth: 120 }}>
                    <label className="erp-label">Nilai / Rasio (%)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      max={100}
                      className="erp-input"
                      value={newOwner.commission_value}
                      onChange={e => setNewOwner({ ...newOwner, commission_value: Number(e.target.value) })}
                    />
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsAddOwnerModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingOwner}>
                  <Save size={14} /> {savingOwner ? 'Menyimpan...' : 'Simpan & Terapkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL TAMBAH TIPE RANJANG (BED TYPE) */}
      {isAddBedTypeModalOpen && (
        <div className="erp-overlay" onClick={() => setIsAddBedTypeModalOpen(false)} style={{ zIndex: 10050 }}>
          <div className="erp-modal" style={{ maxWidth: 420, position: 'relative', zIndex: 10060 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BedDouble size={16} color="var(--brand)" />
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                  Tambah Tipe Ranjang (Bed Type)
                </span>
              </div>
              <button type="button" className="erp-btn-ghost" onClick={() => setIsAddBedTypeModalOpen(false)} style={{ width: 26, height: 26, padding: 0 }}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveQuickBedType}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama Tipe Ranjang Baru *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Bunk Bed (Tingkat), California King, Tatami Futon"
                    value={newBedTypeName}
                    onChange={e => setNewBedTypeName(e.target.value)}
                    autoFocus
                    required
                  />
                  <span style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4 }}>
                    Tipe ranjang baru akan langsung tersedia di opsi pilihan ranjang dan otomatis terpilih.
                  </span>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsAddBedTypeModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <Save size={14} /> Simpan & Terapkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
