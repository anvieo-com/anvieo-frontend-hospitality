'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Building2, BedDouble, Save, RefreshCw, RotateCw,
  Maximize2, ZoomIn, ZoomOut, Move, Grid, Trash2, Plus,
  Compass, Eye, Check, CheckCircle2, AlertCircle, AlertTriangle,
  Layers, Search, X, ChevronDown, ChevronUp, DoorOpen, SlidersHorizontal,
  Sparkles, ArrowUpDown, Info, Edit3, ShieldAlert, Coffee,
  Tv, Wifi, Bath, Shield, CornerRightDown, Copy, CheckSquare,
  Crosshair, HelpCircle
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useLayout } from '@/components/LayoutProvider';
import {
  getAllLandmarkCatalog,
  getFloorViewport,
  saveFloorViewport,
  BUILTIN_LANDMARK_CATALOG,
  LandmarkCatalogItem as LibLandmarkCatalogItem
} from '@/lib/landmarkCatalog';

interface FloorItem {
  id: string;
  floor_number: number;
  floor_name: string;
  name?: string;
  alias?: string | null;
  building_name?: string | null;
  description?: string | null;
  sort_key?: number;
  rooms_count?: number;
  is_active?: boolean;
}

interface RoomItem {
  id: string;
  room_number: string;
  room_type_id: string;
  room_type_name?: string;
  floor_id?: string | null;
  floor_number?: number | null;
  floor_name?: string | null;
  building_name?: string | null;
  front_desk_status: string; // vacant, occupied, reserved, out_of_order, out_of_service
  housekeeping_status: string; // clean, dirty, inspected, touch_up
  alias?: string | null;
  name?: string | null;
  bed_type?: string | null;
  max_occupancy?: number | null;
  pos_top?: number | null;
  pos_left?: number | null;
  box_width?: number | null;
  box_height?: number | null;
  rotation?: number | null; // 0 to 360 degrees
  room_size_sqm?: number | null;
  amenities?: string[] | null;
  is_active?: boolean;
  is_inactive?: boolean;
  notes?: string | null;
  remark?: string | null;
}

interface RoomTypeItem {
  id: string;
  name: string;
  code: string;
  alias?: string | null;
  room_size_sqm?: number | null;
  bed_type?: string | null;
  amenities?: string[] | null;
}

export type LandmarkType =
  | 'compass'        // 🧭 Kompas Arah Mata Angin
  | 'tree'           // 🌳 Pohon & Penghijauan
  | 'pool'           // 🏊‍♂️ Kolam Renang
  | 'sport_facility' // 🏋️ Fasilitas Olahraga / Gym
  | 'court'          // 🎾 Lapangan Olahraga (Tenis/Basket/Futsal)
  | 'road'           // 🚗 Akses Jalan Raya / Boulevard
  | 'restaurant'     // 🍽️ Restoran & Cafe
  | 'minimarket'     // 🏪 Mini Market / Convenience Store
  | 'parking'        // 🅿️ Area Parkir Kendaraan
  | 'lobby'          // 🏨 Lobi Utama & Drop-off
  | 'garden'         // 🌷 Taman & Gazebo
  | 'lift'           // 🚪 Lift Tamu & Barang
  | 'stairs'         // 🚨 Tangga Darurat
  | 'corridor'       // 🏢 Koridor / Selasar Utama
  | 'linen'          // 🧹 Linen & Housekeeping
  | 'toilet'         // 🚻 Toilet Umum
  | 'security'       // 🛡️ Pos Keamanan
  | 'label'
  | string;

interface LandmarkElement {
  id: string;
  type: LandmarkType;
  label: string;
  floor_id: string;
  pos_left: number;
  pos_top: number;
  box_width: number;
  box_height: number;
  rotation: number;
  color?: string;
  icon?: string;
  notes?: string;
}

export type LandmarkCatalogItem = LibLandmarkCatalogItem;
export const LANDMARK_CATALOG: LandmarkCatalogItem[] = BUILTIN_LANDMARK_CATALOG;

export const getCompassHeading = (deg: number): string => {
  const normalized = ((deg % 360) + 360) % 360;
  if (normalized >= 337.5 || normalized < 22.5) return 'Utara (North)';
  if (normalized >= 22.5 && normalized < 67.5) return 'Timur Laut (NE)';
  if (normalized >= 67.5 && normalized < 112.5) return 'Timur (East)';
  if (normalized >= 112.5 && normalized < 157.5) return 'Tenggara (SE)';
  if (normalized >= 157.5 && normalized < 202.5) return 'Selatan (South)';
  if (normalized >= 202.5 && normalized < 247.5) return 'Barat Daya (SW)';
  if (normalized >= 247.5 && normalized < 292.5) return 'Barat (West)';
  return 'Barat Laut (NW)';
};

export const toCenterAngle = (deg: number): number => {
  const norm = ((Math.round(deg) % 360) + 360) % 360;
  return norm > 180 ? norm - 360 : norm;
};

export default function RoomOperationDrawingPage() {
  const { setSidebarCollapsed } = useLayout();

  // Auto-collapse side menu on mount so the drawing canvas has maximum screen space
  useEffect(() => {
    setSidebarCollapsed(true);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('collapse-sidebar'));
    }
  }, [setSidebarCollapsed]);

  // ── Data States ────────────────────────────────────────────
  const [floors, setFloors] = useState<FloorItem[]>([]);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeItem[]>([]);
  const [landmarks, setLandmarks] = useState<LandmarkElement[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [savingPositions, setSavingPositions] = useState<boolean>(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // ── Floor Filter & Selection ───────────────────────────────
  const [selectedFloorId, setSelectedFloorId] = useState<string>('all');
  const [isFloorDropdownOpen, setIsFloorDropdownOpen] = useState<boolean>(false);
  const [floorSearchQuery, setFloorSearchQuery] = useState<string>('');
  const floorDropdownRef = useRef<HTMLDivElement>(null);

  // ── Auto Arrange Menu Dropdown ─────────────────────────────
  const [isAutoArrangeMenuOpen, setIsAutoArrangeMenuOpen] = useState<boolean>(false);
  const autoArrangeDropdownRef = useRef<HTMLDivElement>(null);

  // ── Dynamic Landmark Catalog (Built-in + Custom Master) ────
  const [landmarkCatalog, setLandmarkCatalog] = useState<LandmarkCatalogItem[]>(BUILTIN_LANDMARK_CATALOG);

  useEffect(() => {
    setLandmarkCatalog(getAllLandmarkCatalog());
    const handleCatalogUpdate = () => {
      setLandmarkCatalog(getAllLandmarkCatalog());
    };
    window.addEventListener('hotel:floorplan:catalog_updated', handleCatalogUpdate);
    return () => window.removeEventListener('hotel:floorplan:catalog_updated', handleCatalogUpdate);
  }, []);

  // ── Add Landmark Dropdown Menu ─────────────────────────────
  const [isAddLandmarkMenuOpen, setIsAddLandmarkMenuOpen] = useState<boolean>(false);
  const [landmarkSearchQuery, setLandmarkSearchQuery] = useState<string>('');
  const [landmarkCategoryFilter, setLandmarkCategoryFilter] = useState<string>('all');
  const addLandmarkDropdownRef = useRef<HTMLDivElement>(null);

  // ── Bottom Panel Object Pickers (Select2 Style) ────────────
  const [isRoomPickerOpen, setIsRoomPickerOpen] = useState<boolean>(false);
  const [roomPickerSearch, setRoomPickerSearch] = useState<string>('');
  const roomPickerRef = useRef<HTMLDivElement>(null);

  const [isLandmarkPickerOpen, setIsLandmarkPickerOpen] = useState<boolean>(false);
  const [landmarkPickerSearch, setLandmarkPickerSearch] = useState<string>('');
  const landmarkPickerRef = useRef<HTMLDivElement>(null);

  // ── Canvas Workspace Controls ──────────────────────────────
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 30, y: 30 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [gridSize, setGridSize] = useState<number>(20);
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [isLegendExpanded, setIsLegendExpanded] = useState<boolean>(false);

  // ── Selected Element for Edit on Canvas (Supports Multi-Select) ──
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(null);
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
  const [selectedLandmarkIds, setSelectedLandmarkIds] = useState<string[]>([]);

  // Dragging & Interaction tracking
  const [dragState, setDragState] = useState<{
    type: 'move_room' | 'resize_room' | 'rotate_room' | 'move_landmark' | 'resize_landmark' | 'rotate_landmark' | 'move_selection' | null;
    id: string | null;
    startX: number;
    startY: number;
    initialLeft: number;
    initialTop: number;
    initialWidth: number;
    initialHeight: number;
    initialRotation: number;
    centerX: number;
    centerY: number;
    initialPositions?: {
      rooms: { [id: string]: { left: number; top: number } };
      landmarks: { [id: string]: { left: number; top: number } };
    };
  }>({
    type: null,
    id: null,
    startX: 0,
    startY: 0,
    initialLeft: 0,
    initialTop: 0,
    initialWidth: 0,
    initialHeight: 0,
    initialRotation: 0,
    centerX: 0,
    centerY: 0,
    initialPositions: undefined
  });

  // ── Edit Room Detail Modal ─────────────────────────────────
  const [selectedRoomForModal, setSelectedRoomForModal] = useState<RoomItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [editForm, setEditForm] = useState<Partial<RoomItem>>({});
  const [savingRoomEdit, setSavingRoomEdit] = useState<boolean>(false);

  // ── Toast Notification ─────────────────────────────────────
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Fetch Initial Data ─────────────────────────────────────
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [floorsRes, roomsRes, roomTypesRes] = await Promise.all([
        api.get('/hotel/floors').catch(() => []),
        api.get('/hotel/rooms').catch(() => []),
        api.get('/hotel/room-types').catch(() => [])
      ]);

      const flList: FloorItem[] = Array.isArray(floorsRes) ? floorsRes : [];
      const rmList: RoomItem[] = Array.isArray(roomsRes) ? roomsRes : [];
      const rtList: RoomTypeItem[] = Array.isArray(roomTypesRes) ? roomTypesRes : [];

      // Enrich rooms
      const enrichedRooms = rmList.map(r => {
        const rt = rtList.find(t => t.id === r.room_type_id);
        const fl = flList.find(f => f.id === r.floor_id || f.floor_number === r.floor_number);
        return {
          ...r,
          room_type_name: r.room_type_name || rt?.name || 'Standard Room',
          room_size_sqm: r.room_size_sqm || rt?.room_size_sqm || 24,
          floor_name: r.floor_name || fl?.floor_name || (r.floor_number != null ? `Lantai ${r.floor_number}` : '-'),
          building_name: r.building_name || fl?.building_name || 'Main Tower',
          amenities: (r.amenities && r.amenities.length > 0) ? r.amenities : (rt?.amenities || ['WiFi', 'AC', 'TV']),
          bed_type: r.bed_type || rt?.bed_type || 'King Bed',
          pos_top: r.pos_top || 0,
          pos_left: r.pos_left || 0,
          box_width: r.box_width || 120,
          box_height: r.box_height || 80,
          rotation: r.rotation || 0,
        };
      });

      // Update rooms_count on floors
      const enrichedFloors = flList.map(f => {
        const count = enrichedRooms.filter(r => r.floor_id === f.id || r.floor_number === f.floor_number).length;
        return { ...f, rooms_count: count };
      });

      setFloors(enrichedFloors);
      setRooms(enrichedRooms);
      setRoomTypes(rtList);

      // Auto-select first floor that has rooms
      if (enrichedFloors.length > 0) {
        const floorWithRooms = enrichedFloors.find(f => (f.rooms_count || 0) > 0) || enrichedFloors[0];
        setSelectedFloorId(prev => (prev === 'all' ? floorWithRooms.id : prev));
      }

      // Load saved landmarks from localStorage
      try {
        const savedLandmarks = localStorage.getItem('hotel_floorplan_landmarks');
        if (savedLandmarks) {
          setLandmarks(JSON.parse(savedLandmarks));
        }
      } catch {
        // ignore
      }

    } catch (err: any) {
      console.error('Failed to load room operation data:', err);
      notify('Gagal memuat data dari server: ' + (err.message || 'Error'), false);
    } finally {
      setLoading(false);
      setHasUnsavedChanges(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Click outside dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (floorDropdownRef.current && !floorDropdownRef.current.contains(e.target as Node)) {
        setIsFloorDropdownOpen(false);
      }
      if (autoArrangeDropdownRef.current && !autoArrangeDropdownRef.current.contains(e.target as Node)) {
        setIsAutoArrangeMenuOpen(false);
      }
      if (addLandmarkDropdownRef.current && !addLandmarkDropdownRef.current.contains(e.target as Node)) {
        setIsAddLandmarkMenuOpen(false);
      }
      if (roomPickerRef.current && !roomPickerRef.current.contains(e.target as Node)) {
        setIsRoomPickerOpen(false);
      }
      if (landmarkPickerRef.current && !landmarkPickerRef.current.contains(e.target as Node)) {
        setIsLandmarkPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── Active Floor & Filtered Rooms ──────────────────────────
  const currentFloor = useMemo(() => {
    if (selectedFloorId === 'all') return null;
    return floors.find(f => f.id === selectedFloorId) || null;
  }, [floors, selectedFloorId]);

  const activeFloorRooms = useMemo(() => {
    return rooms.filter(r => {
      if (selectedFloorId === 'all') return true;
      return (r.floor_id && r.floor_id === selectedFloorId) ||
             (currentFloor && r.floor_number === currentFloor.floor_number);
    });
  }, [rooms, selectedFloorId, currentFloor]);

  const activeFloorLandmarks = useMemo(() => {
    return landmarks.filter(l => selectedFloorId === 'all' || l.floor_id === selectedFloorId);
  }, [landmarks, selectedFloorId]);

  // Filtered rooms for Bottom Panel Select2 picker
  const filteredRoomsForPicker = useMemo(() => {
    if (!roomPickerSearch.trim()) return activeFloorRooms;
    const q = roomPickerSearch.toLowerCase().trim();
    return activeFloorRooms.filter(r =>
      r.room_number.toLowerCase().includes(q) ||
      (r.room_type_name && r.room_type_name.toLowerCase().includes(q)) ||
      (r.front_desk_status && r.front_desk_status.toLowerCase().includes(q)) ||
      (r.housekeeping_status && r.housekeeping_status.toLowerCase().includes(q)) ||
      (r.alias && r.alias.toLowerCase().includes(q)) ||
      (r.name && r.name.toLowerCase().includes(q))
    );
  }, [activeFloorRooms, roomPickerSearch]);

  // Filtered landmarks for Bottom Panel Select2 picker
  const filteredLandmarksForPicker = useMemo(() => {
    if (!landmarkPickerSearch.trim()) return activeFloorLandmarks;
    const q = landmarkPickerSearch.toLowerCase().trim();
    return activeFloorLandmarks.filter(l =>
      l.label.toLowerCase().includes(q) ||
      l.type.toLowerCase().includes(q)
    );
  }, [activeFloorLandmarks, landmarkPickerSearch]);

  // Selected room object on canvas
  const activeSelectedRoom = useMemo(() => {
    if (!selectedRoomId) return null;
    return rooms.find(r => r.id === selectedRoomId) || null;
  }, [rooms, selectedRoomId]);

  // Selected landmark object on canvas
  const activeSelectedLandmark = useMemo(() => {
    if (!selectedLandmarkId) return null;
    return landmarks.find(l => l.id === selectedLandmarkId) || null;
  }, [landmarks, selectedLandmarkId]);

  // ── Multi-selection State Helpers & Actions ──────────────────
  const totalSelectedCount = selectedRoomIds.length + selectedLandmarkIds.length;

  const isAllSelected = useMemo(() => {
    if (activeFloorRooms.length === 0 && activeFloorLandmarks.length === 0) return false;
    const allRoomsSelected = activeFloorRooms.length === 0 || activeFloorRooms.every(r => selectedRoomIds.includes(r.id));
    const allLandmarksSelected = activeFloorLandmarks.length === 0 || activeFloorLandmarks.every(l => selectedLandmarkIds.includes(l.id));
    return allRoomsSelected && allLandmarksSelected;
  }, [activeFloorRooms, activeFloorLandmarks, selectedRoomIds, selectedLandmarkIds]);

  const handleSelectAll = useCallback(() => {
    const roomIds = activeFloorRooms.map(r => r.id);
    const landmarkIds = activeFloorLandmarks.map(l => l.id);
    setSelectedRoomIds(roomIds);
    setSelectedLandmarkIds(landmarkIds);
    setSelectedRoomId(null);
    setSelectedLandmarkId(null);
    notify(`Semua objek (${roomIds.length} Kamar, ${landmarkIds.length} Fasilitas) dipilih.`);
  }, [activeFloorRooms, activeFloorLandmarks]);

  const handleClearSelection = useCallback(() => {
    setSelectedRoomIds([]);
    setSelectedLandmarkIds([]);
    setSelectedRoomId(null);
    setSelectedLandmarkId(null);
  }, []);

  const handleToggleSelectAll = useCallback(() => {
    if (isAllSelected || totalSelectedCount > 0) {
      handleClearSelection();
      notify('Seleksi dibatalkan.');
    } else {
      handleSelectAll();
    }
  }, [isAllSelected, totalSelectedCount, handleClearSelection, handleSelectAll]);

  // Global Keyboard Shortcuts (Ctrl+A / Cmd+A for Select All, Esc to clear)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable;

      if (e.key === 'Escape') {
        handleClearSelection();
        setIsAutoArrangeMenuOpen(false);
        setIsAddLandmarkMenuOpen(false);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        if (!isInput) {
          e.preventDefault();
          handleSelectAll();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSelectAll, handleClearSelection]);

  // Filtered landmark catalog for dropdown (Built-in + Custom Master)
  const filteredLandmarkCatalog = useMemo(() => {
    return landmarkCatalog.filter(item => {
      const matchCat = landmarkCategoryFilter === 'all' || item.category === landmarkCategoryFilter;
      const matchSearch = !landmarkSearchQuery.trim() ||
        item.label.toLowerCase().includes(landmarkSearchQuery.toLowerCase()) ||
        item.desc.toLowerCase().includes(landmarkSearchQuery.toLowerCase()) ||
        item.categoryLabel.toLowerCase().includes(landmarkSearchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [landmarkCatalog, landmarkCategoryFilter, landmarkSearchQuery]);

  // ── Dynamic Layout Framing & Viewport Persistence ───────────
  const prevFloorIdRef = useRef<string>(selectedFloorId);

  // Calculate dynamic layout framing for a given floor to center/fit all rooms & objects
  const calculateDynamicFloorFraming = useCallback((floorId: string) => {
    const floorRooms = rooms.filter(r => {
      if (floorId === 'all') return true;
      return (r.floor_id && r.floor_id === floorId) ||
             (currentFloor && r.floor_number === currentFloor.floor_number);
    });
    const floorLms = landmarks.filter(l => floorId === 'all' || l.floor_id === floorId);

    if (floorRooms.length === 0 && floorLms.length === 0) {
      return { zoom: 1, pan: { x: 40, y: 40 } };
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    floorRooms.forEach(r => {
      const left = r.pos_left || 0;
      const top = r.pos_top || 0;
      const w = r.box_width || 120;
      const h = r.box_height || 80;
      minX = Math.min(minX, left);
      maxX = Math.max(maxX, left + w);
      minY = Math.min(minY, top);
      maxY = Math.max(maxY, top + h);
    });

    floorLms.forEach(l => {
      const left = l.pos_left || 0;
      const top = l.pos_top || 0;
      const w = l.box_width || 100;
      const h = l.box_height || 60;
      minX = Math.min(minX, left);
      maxX = Math.max(maxX, left + w);
      minY = Math.min(minY, top);
      maxY = Math.max(maxY, top + h);
    });

    // Content bounds
    const contentWidth = Math.max(160, maxX - minX);
    const contentHeight = Math.max(120, maxY - minY);

    // Canvas container size
    const container = canvasContainerRef.current;
    const containerWidth = container ? container.clientWidth : 1200;
    const containerHeight = container ? container.clientHeight : 700;

    // Available space inside viewport with generous margin
    const marginX = 80;
    const marginY = 80;
    const availWidth = Math.max(100, containerWidth - marginX * 2);
    const availHeight = Math.max(100, containerHeight - marginY * 2);

    const scaleX = availWidth / contentWidth;
    const scaleY = availHeight / contentHeight;
    const optimalZoom = Math.min(1.2, Math.max(0.4, Number(Math.min(scaleX, scaleY).toFixed(2))));

    // Center in container
    const centeredPanX = Math.round((containerWidth - contentWidth * optimalZoom) / 2 - minX * optimalZoom);
    const centeredPanY = Math.round((containerHeight - contentHeight * optimalZoom) / 2 - minY * optimalZoom);

    return {
      zoom: optimalZoom,
      pan: { x: centeredPanX, y: centeredPanY }
    };
  }, [rooms, landmarks, currentFloor]);

  // Restore saved viewport or apply dynamic framing when switching floors
  useEffect(() => {
    if (!selectedFloorId || rooms.length === 0) return;

    // If floor changed, save previous floor's viewport first
    if (prevFloorIdRef.current && prevFloorIdRef.current !== selectedFloorId) {
      saveFloorViewport(prevFloorIdRef.current, { zoom, panX: pan.x, panY: pan.y });
    }
    prevFloorIdRef.current = selectedFloorId;

    // Load saved viewport for the newly active floor
    const saved = getFloorViewport(selectedFloorId);
    if (saved && typeof saved.zoom === 'number') {
      setZoom(saved.zoom);
      setPan({ x: saved.panX, y: saved.panY });
    } else {
      // No saved viewport yet: calculate dynamic layout framing!
      const dynamicFit = calculateDynamicFloorFraming(selectedFloorId);
      setZoom(dynamicFit.zoom);
      setPan(dynamicFit.pan);
    }
  }, [selectedFloorId, rooms.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-save viewport position & scale on change (debounced)
  useEffect(() => {
    if (!selectedFloorId || loading) return;
    const timer = setTimeout(() => {
      saveFloorViewport(selectedFloorId, { zoom, panX: pan.x, panY: pan.y });
    }, 500);
    return () => clearTimeout(timer);
  }, [zoom, pan, selectedFloorId, loading]);

  // Manual Trigger for Dynamic Layout Framing
  const handleFitDynamicLayout = () => {
    const dynamicFit = calculateDynamicFloorFraming(selectedFloorId);
    setZoom(dynamicFit.zoom);
    setPan(dynamicFit.pan);
    saveFloorViewport(selectedFloorId, {
      zoom: dynamicFit.zoom,
      panX: dynamicFit.pan.x,
      panY: dynamicFit.pan.y
    });
    const floorLabel = currentFloor ? currentFloor.floor_name : 'Semua Lantai';
    notify(`Layout denah ${floorLabel} berhasil disesuaikan dinamis (${Math.round(dynamicFit.zoom * 100)}%)`, true);
  };

  // ── Save All Canvas Positions, Rotations & Viewport ──────────
  const handleSavePositions = async () => {
    setSavingPositions(true);
    try {
      const payloadPositions = activeFloorRooms.map(r => ({
        id: r.id,
        pos_top: Math.round(r.pos_top || 0),
        pos_left: Math.round(r.pos_left || 0),
        box_width: Math.round(r.box_width || 120),
        box_height: Math.round(r.box_height || 80),
        rotation: Math.round(r.rotation || 0)
      }));

      await api.post('/hotel/rooms/canvasing/positions', { positions: payloadPositions });

      // Save landmarks locally per floor
      try {
        localStorage.setItem('hotel_floorplan_landmarks', JSON.stringify(landmarks));
      } catch {
        // ignore
      }

      // Save current floor viewport (zoom & pan) to localStorage
      saveFloorViewport(selectedFloorId, {
        zoom,
        panX: pan.x,
        panY: pan.y
      });

      setHasUnsavedChanges(false);
      const floorLabel = currentFloor ? currentFloor.floor_name : 'Semua Lantai';
      notify(`Tata letak denah kamar & posisi layout framing (${floorLabel}) berhasil disimpan!`, true);
    } catch (err: any) {
      console.error('Error saving canvasing positions:', err);
      notify('Gagal menyimpan posisi denah: ' + (err?.message || 'Error server'), false);
    } finally {
      setSavingPositions(false);
    }
  };

  // ── Auto Arrange Modes ─────────────────────────────────────
  // 1. Grid Matriks Rapi (5 Kolom)
  const handleAutoArrangeGrid = () => {
    const floorLabel = currentFloor ? currentFloor.floor_name : 'Lantai Aktif';
    const sorted = [...activeFloorRooms].sort((a, b) => {
      const numA = parseInt(a.room_number.replace(/\D/g, ''), 10) || 0;
      const numB = parseInt(b.room_number.replace(/\D/g, ''), 10) || 0;
      return numA - numB;
    });

    const COLUMNS = 5;
    const BOX_WIDTH = 130;
    const BOX_HEIGHT = 90;
    const GAP_X = 24;
    const GAP_Y = 24;
    const START_X = 60;
    const START_Y = 80;

    const updated = rooms.map(r => {
      const idx = sorted.findIndex(s => s.id === r.id);
      if (idx === -1) return r;

      const col = idx % COLUMNS;
      const row = Math.floor(idx / COLUMNS);

      return {
        ...r,
        pos_left: START_X + col * (BOX_WIDTH + GAP_X),
        pos_top: START_Y + row * (BOX_HEIGHT + GAP_Y),
        box_width: BOX_WIDTH,
        box_height: BOX_HEIGHT,
        rotation: 0
      };
    });

    setRooms(updated);
    setHasUnsavedChanges(true);
    setIsAutoArrangeMenuOpen(false);
    notify(`Denah kamar (${floorLabel}) berhasil disusun rapi dalam pola Grid Matriks!`, true);
  };

  // 2. Koridor Ganda (2 Sisi: Utara & Selatan)
  const handleAutoArrangeCorridor = () => {
    const floorLabel = currentFloor ? currentFloor.floor_name : 'Lantai Aktif';
    const sorted = [...activeFloorRooms].sort((a, b) => {
      const numA = parseInt(a.room_number.replace(/\D/g, ''), 10) || 0;
      const numB = parseInt(b.room_number.replace(/\D/g, ''), 10) || 0;
      return numA - numB;
    });

    const BOX_WIDTH = 130;
    const BOX_HEIGHT = 90;
    const GAP_X = 24;
    const START_X = 80;

    const updated = rooms.map(r => {
      const targetIdx = sorted.findIndex(s => s.id === r.id);
      if (targetIdx === -1) return r;

      const num = parseInt(r.room_number.replace(/\D/g, ''), 10);
      const isNorth = !isNaN(num) ? num % 2 !== 0 : targetIdx % 2 === 0;
      const colIndex = Math.floor(targetIdx / 2);

      return {
        ...r,
        pos_top: isNorth ? 80 : 330,
        pos_left: START_X + colIndex * (BOX_WIDTH + GAP_X),
        box_width: BOX_WIDTH,
        box_height: BOX_HEIGHT,
        rotation: 0
      };
    });

    setRooms(updated);
    setHasUnsavedChanges(true);
    setIsAutoArrangeMenuOpen(false);
    notify(`Denah kamar (${floorLabel}) berhasil disusun 2 sisi mengapit Koridor!`, true);
  };

  // 3. Reset Semua Sudut / Luruskan (0°)
  const handleResetAllRotations = () => {
    const floorLabel = currentFloor ? currentFloor.floor_name : 'Lantai Aktif';
    setRooms(prev => prev.map(r => {
      const isInCurrent = selectedFloorId === 'all' || r.floor_id === selectedFloorId || (currentFloor && r.floor_number === currentFloor.floor_number);
      if (isInCurrent) {
        return { ...r, rotation: 0 };
      }
      return r;
    }));
    setHasUnsavedChanges(true);
    setIsAutoArrangeMenuOpen(false);
    notify(`Semua sudut kemiringan kamar (${floorLabel}) telah diluruskan ke 0°!`, true);
  };

  // 4. Samakan Ukuran Standar (130 × 90 px)
  const handleResetStandardSizes = () => {
    const floorLabel = currentFloor ? currentFloor.floor_name : 'Lantai Aktif';
    setRooms(prev => prev.map(r => {
      const isInCurrent = selectedFloorId === 'all' || r.floor_id === selectedFloorId || (currentFloor && r.floor_number === currentFloor.floor_number);
      if (isInCurrent) {
        return { ...r, box_width: 130, box_height: 90 };
      }
      return r;
    }));
    setHasUnsavedChanges(true);
    setIsAutoArrangeMenuOpen(false);
    notify(`Dimensi semua kamar (${floorLabel}) disamakan menjadi 130 × 90 px!`, true);
  };

  // ── Update Selected Room from Sticky Bottom Inspector ──────
  const handleUpdateSelectedRoom = (updates: Partial<RoomItem>) => {
    if (!selectedRoomId) return;
    setRooms(prev => prev.map(r => {
      if (r.id === selectedRoomId) {
        return { ...r, ...updates };
      }
      return r;
    }));
    setHasUnsavedChanges(true);
  };

  // ── Center canvas view to a specific room ───────────────────
  const handleCenterCanvasOnRoom = (room: RoomItem) => {
    setSelectedRoomId(room.id);
    setSelectedLandmarkId(null);
    if (room.pos_left != null && room.pos_top != null) {
      setPan({
        x: Math.round(200 - (room.pos_left * zoom)),
        y: Math.round(180 - (room.pos_top * zoom))
      });
    }
  };

  // ── Rotate Selected Room ───────────────────────────────────
  const handleRotateRoom = (angle: number) => {
    if (!selectedRoomId) return;
    setRooms(prev => prev.map(r => {
      if (r.id === selectedRoomId) {
        const newRot = ((r.rotation || 0) + angle + 360) % 360;
        return { ...r, rotation: newRot };
      }
      return r;
    }));
    setHasUnsavedChanges(true);
  };

  const handleSetExactRotation = (degrees: number) => {
    if (!selectedRoomId) return;
    const cleanAngle = ((Math.round(degrees) % 360) + 360) % 360;
    setRooms(prev => prev.map(r => {
      if (r.id === selectedRoomId) {
        return { ...r, rotation: cleanAngle };
      }
      return r;
    }));
    setHasUnsavedChanges(true);
  };

  // ── Add Landmark Element from Catalog ──────────────────────
  const handleAddLandmarkFromCatalog = (item: LandmarkCatalogItem) => {
    const floorId = currentFloor?.id || (floors[0]?.id || 'fl-1');
    // Spawn di tengah viewport kanvas user saat ini tanpa batas semu
    const spawnX = Math.round(-pan.x / zoom + 260);
    const spawnY = Math.round(-pan.y / zoom + 180);

    const newLandmark: LandmarkElement = {
      id: `landmark-${Date.now()}`,
      type: item.type,
      label: item.label,
      floor_id: floorId,
      pos_left: spawnX,
      pos_top: spawnY,
      box_width: item.defaultWidth,
      box_height: item.defaultHeight,
      rotation: 0,
      color: item.color,
      icon: item.icon
    };

    setLandmarks(prev => [...prev, newLandmark]);
    setSelectedLandmarkId(newLandmark.id);
    setSelectedRoomId(null);
    setIsAddLandmarkMenuOpen(false);
    setHasUnsavedChanges(true);
    notify(`Elemen "${item.label}" ditambahkan ke denah.`);
  };

  const handleUpdateSelectedLandmark = (updates: Partial<LandmarkElement>) => {
    if (!selectedLandmarkId) return;
    setLandmarks(prev => prev.map(l => {
      if (l.id === selectedLandmarkId) {
        return { ...l, ...updates };
      }
      return l;
    }));
    setHasUnsavedChanges(true);
  };

  const handleRotateLandmark = (deltaDeg: number) => {
    if (!selectedLandmarkId) return;
    setLandmarks(prev => prev.map(l => {
      if (l.id === selectedLandmarkId) {
        const nextRot = (((l.rotation || 0) + deltaDeg) % 360 + 360) % 360;
        return { ...l, rotation: nextRot };
      }
      return l;
    }));
    setHasUnsavedChanges(true);
  };

  const handleSetExactLandmarkRotation = (degrees: number) => {
    if (!selectedLandmarkId) return;
    const cleanAngle = ((Math.round(degrees) % 360) + 360) % 360;
    setLandmarks(prev => prev.map(l => {
      if (l.id === selectedLandmarkId) {
        return { ...l, rotation: cleanAngle };
      }
      return l;
    }));
    setHasUnsavedChanges(true);
  };

  const handleDuplicateLandmark = (landmark: LandmarkElement) => {
    const duplicated: LandmarkElement = {
      ...landmark,
      id: `landmark-${Date.now()}`,
      label: `${landmark.label} (Salin)`,
      pos_left: landmark.pos_left + 40,
      pos_top: landmark.pos_top + 40
    };
    setLandmarks(prev => [...prev, duplicated]);
    setSelectedLandmarkId(duplicated.id);
    setSelectedRoomId(null);
    setHasUnsavedChanges(true);
    notify(`Elemen "${landmark.label}" berhasil diduplikasi.`);
  };

  const handleDeleteLandmark = (id: string) => {
    setLandmarks(prev => prev.filter(l => l.id !== id));
    if (selectedLandmarkId === id) setSelectedLandmarkId(null);
    setHasUnsavedChanges(true);
    notify('Elemen denah dihapus.');
  };

  // ── Drag & Manipulation Handlers ───────────────────────────
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    // Don't pan if clicking an interactive room, landmark, button, or input
    if (
      target.closest('[data-room-item="true"]') ||
      target.closest('[data-landmark-item="true"]') ||
      target.closest('button') ||
      target.closest('input') ||
      target.closest('select') ||
      target.getAttribute('data-action')
    ) {
      return;
    }

    e.preventDefault();

    // Start canvas dragging / panning across entire workspace
    setIsPanning(true);
    setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    setSelectedRoomId(null);
    setSelectedLandmarkId(null);
    setSelectedRoomIds([]);
    setSelectedLandmarkIds([]);
  };

  const handleCanvasWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      // Zoom in / out with Ctrl + Wheel
      const zoomDelta = e.deltaY < 0 ? 0.08 : -0.08;
      setZoom(z => Math.max(0.4, Math.min(2.5, Number((z + zoomDelta).toFixed(2)))));
    } else {
      // Pan canvas with trackpad or mouse wheel
      setPan(prev => ({
        x: Math.round(prev.x - e.deltaX),
        y: Math.round(prev.y - e.deltaY)
      }));
    }
  };

  const handleRoomMouseDown = (e: React.MouseEvent, room: RoomItem) => {
    e.stopPropagation();
    e.preventDefault();

    const target = e.target as HTMLElement;
    const isResize = target.getAttribute('data-action') === 'resize';
    const isRotate = target.getAttribute('data-action') === 'rotate';

    // Handle shift/ctrl multi-select toggle
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      setSelectedRoomIds(prev =>
        prev.includes(room.id) ? prev.filter(id => id !== room.id) : [...prev, room.id]
      );
      setSelectedRoomId(room.id);
      return;
    }

    // Retain multi-selection if clicking an item already within multi-selection
    const isAlreadySelected = selectedRoomIds.includes(room.id);
    const hasMultiple = (selectedRoomIds.length + selectedLandmarkIds.length) > 1;

    let currentRoomIds = selectedRoomIds;
    let currentLandmarkIds = selectedLandmarkIds;

    if (!isAlreadySelected || !hasMultiple) {
      currentRoomIds = [room.id];
      currentLandmarkIds = [];
      setSelectedRoomIds([room.id]);
      setSelectedLandmarkIds([]);
      setSelectedRoomId(room.id);
      setSelectedLandmarkId(null);
    }

    // Check if clicking resize handle
    if (isResize) {
      setDragState({
        type: 'resize_room',
        id: room.id,
        startX: e.clientX,
        startY: e.clientY,
        initialLeft: room.pos_left || 0,
        initialTop: room.pos_top || 0,
        initialWidth: room.box_width || 120,
        initialHeight: room.box_height || 80,
        initialRotation: room.rotation || 0,
        centerX: 0,
        centerY: 0
      });
      return;
    }

    // Check if clicking rotate handle
    if (isRotate) {
      const roomEl = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setDragState({
        type: 'rotate_room',
        id: room.id,
        startX: e.clientX,
        startY: e.clientY,
        initialLeft: room.pos_left || 0,
        initialTop: room.pos_top || 0,
        initialWidth: room.box_width || 120,
        initialHeight: room.box_height || 80,
        initialRotation: room.rotation || 0,
        centerX: roomEl.left + roomEl.width / 2,
        centerY: roomEl.top + roomEl.height / 2
      });
      return;
    }

    // If multiple objects are selected, drag all of them together
    if (currentRoomIds.length + currentLandmarkIds.length > 1) {
      const initialPositions = {
        rooms: {} as { [id: string]: { left: number; top: number } },
        landmarks: {} as { [id: string]: { left: number; top: number } }
      };
      rooms.forEach(r => {
        if (currentRoomIds.includes(r.id)) {
          initialPositions.rooms[r.id] = { left: r.pos_left ?? 0, top: r.pos_top ?? 0 };
        }
      });
      landmarks.forEach(l => {
        if (currentLandmarkIds.includes(l.id)) {
          initialPositions.landmarks[l.id] = { left: l.pos_left ?? 0, top: l.pos_top ?? 0 };
        }
      });

      setDragState({
        type: 'move_selection',
        id: room.id,
        startX: e.clientX,
        startY: e.clientY,
        initialLeft: room.pos_left || 0,
        initialTop: room.pos_top || 0,
        initialWidth: room.box_width || 120,
        initialHeight: room.box_height || 80,
        initialRotation: room.rotation || 0,
        centerX: 0,
        centerY: 0,
        initialPositions
      });
      return;
    }

    // Normal move single room
    setDragState({
      type: 'move_room',
      id: room.id,
      startX: e.clientX,
      startY: e.clientY,
      initialLeft: room.pos_left || 0,
      initialTop: room.pos_top || 0,
      initialWidth: room.box_width || 120,
      initialHeight: room.box_height || 80,
      initialRotation: room.rotation || 0,
      centerX: 0,
      centerY: 0
    });
  };

  const handleLandmarkMouseDown = (e: React.MouseEvent, landmark: LandmarkElement) => {
    e.stopPropagation();
    e.preventDefault();

    const target = e.target as HTMLElement;
    const isResize = target.getAttribute('data-action') === 'resize';
    const isRotate = target.getAttribute('data-action') === 'rotate-landmark';

    // Handle shift/ctrl multi-select toggle
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      setSelectedLandmarkIds(prev =>
        prev.includes(landmark.id) ? prev.filter(id => id !== landmark.id) : [...prev, landmark.id]
      );
      setSelectedLandmarkId(landmark.id);
      return;
    }

    // Retain multi-selection if clicking an item already within multi-selection
    const isAlreadySelected = selectedLandmarkIds.includes(landmark.id);
    const hasMultiple = (selectedRoomIds.length + selectedLandmarkIds.length) > 1;

    let currentRoomIds = selectedRoomIds;
    let currentLandmarkIds = selectedLandmarkIds;

    if (!isAlreadySelected || !hasMultiple) {
      currentRoomIds = [];
      currentLandmarkIds = [landmark.id];
      setSelectedRoomIds([]);
      setSelectedLandmarkIds([landmark.id]);
      setSelectedLandmarkId(landmark.id);
      setSelectedRoomId(null);
    }

    if (isResize) {
      setDragState({
        type: 'resize_landmark',
        id: landmark.id,
        startX: e.clientX,
        startY: e.clientY,
        initialLeft: landmark.pos_left,
        initialTop: landmark.pos_top,
        initialWidth: landmark.box_width,
        initialHeight: landmark.box_height,
        initialRotation: landmark.rotation || 0,
        centerX: 0,
        centerY: 0
      });
      return;
    }

    if (isRotate) {
      const landmarkEl = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setDragState({
        type: 'rotate_landmark',
        id: landmark.id,
        startX: e.clientX,
        startY: e.clientY,
        initialLeft: landmark.pos_left,
        initialTop: landmark.pos_top,
        initialWidth: landmark.box_width,
        initialHeight: landmark.box_height,
        initialRotation: landmark.rotation || 0,
        centerX: landmarkEl.left + landmarkEl.width / 2,
        centerY: landmarkEl.top + landmarkEl.height / 2
      });
      return;
    }

    // If multiple objects are selected, drag all of them together
    if (currentRoomIds.length + currentLandmarkIds.length > 1) {
      const initialPositions = {
        rooms: {} as { [id: string]: { left: number; top: number } },
        landmarks: {} as { [id: string]: { left: number; top: number } }
      };
      rooms.forEach(r => {
        if (currentRoomIds.includes(r.id)) {
          initialPositions.rooms[r.id] = { left: r.pos_left ?? 0, top: r.pos_top ?? 0 };
        }
      });
      landmarks.forEach(l => {
        if (currentLandmarkIds.includes(l.id)) {
          initialPositions.landmarks[l.id] = { left: l.pos_left ?? 0, top: l.pos_top ?? 0 };
        }
      });

      setDragState({
        type: 'move_selection',
        id: landmark.id,
        startX: e.clientX,
        startY: e.clientY,
        initialLeft: landmark.pos_left,
        initialTop: landmark.pos_top,
        initialWidth: landmark.box_width,
        initialHeight: landmark.box_height,
        initialRotation: landmark.rotation || 0,
        centerX: 0,
        centerY: 0,
        initialPositions
      });
      return;
    }

    setDragState({
      type: 'move_landmark',
      id: landmark.id,
      startX: e.clientX,
      startY: e.clientY,
      initialLeft: landmark.pos_left,
      initialTop: landmark.pos_top,
      initialWidth: landmark.box_width,
      initialHeight: landmark.box_height,
      initialRotation: landmark.rotation || 0,
      centerX: 0,
      centerY: 0
    });
  };

  // Global mouse move and mouse up for fluid dragging
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isPanning) {
        setPan({
          x: e.clientX - panStart.x,
          y: e.clientY - panStart.y
        });
        return;
      }

      if (!dragState.type || !dragState.id) return;

      const deltaX = (e.clientX - dragState.startX) / zoom;
      const deltaY = (e.clientY - dragState.startY) / zoom;

      const snap = (val: number) => {
        if (!snapToGrid) return Math.round(val);
        return Math.round(val / gridSize) * gridSize;
      };

      if (dragState.type === 'move_room') {
        const nextLeft = snap(dragState.initialLeft + deltaX);
        const nextTop = snap(dragState.initialTop + deltaY);

        setRooms(prev => prev.map(r => {
          if (r.id === dragState.id) {
            return { ...r, pos_left: nextLeft, pos_top: nextTop };
          }
          return r;
        }));
        setHasUnsavedChanges(true);
      }

      if (dragState.type === 'resize_room') {
        const nextWidth = Math.max(80, snap(dragState.initialWidth + deltaX));
        const nextHeight = Math.max(50, snap(dragState.initialHeight + deltaY));

        setRooms(prev => prev.map(r => {
          if (r.id === dragState.id) {
            return { ...r, box_width: nextWidth, box_height: nextHeight };
          }
          return r;
        }));
        setHasUnsavedChanges(true);
      }

      if (dragState.type === 'rotate_room') {
        // Calculate angle from center to mouse pointer
        const rad = Math.atan2(e.clientY - dragState.centerY, e.clientX - dragState.centerX);
        let deg = Math.round((rad * 180) / Math.PI + 90);
        deg = (deg + 360) % 360;

        // Snap to 15 degrees if Shift key pressed
        if (e.shiftKey) {
          deg = Math.round(deg / 15) * 15;
        }

        setRooms(prev => prev.map(r => {
          if (r.id === dragState.id) {
            return { ...r, rotation: deg };
          }
          return r;
        }));
        setHasUnsavedChanges(true);
      }

      if (dragState.type === 'move_landmark') {
        const nextLeft = snap(dragState.initialLeft + deltaX);
        const nextTop = snap(dragState.initialTop + deltaY);

        setLandmarks(prev => prev.map(l => {
          if (l.id === dragState.id) {
            return { ...l, pos_left: nextLeft, pos_top: nextTop };
          }
          return l;
        }));
        setHasUnsavedChanges(true);
      }

      if (dragState.type === 'resize_landmark') {
        const nextWidth = Math.max(40, snap(dragState.initialWidth + deltaX));
        const nextHeight = Math.max(30, snap(dragState.initialHeight + deltaY));

        setLandmarks(prev => prev.map(l => {
          if (l.id === dragState.id) {
            return { ...l, box_width: nextWidth, box_height: nextHeight };
          }
          return l;
        }));
        setHasUnsavedChanges(true);
      }

      if (dragState.type === 'rotate_landmark') {
        const rad = Math.atan2(e.clientY - dragState.centerY, e.clientX - dragState.centerX);
        let deg = Math.round((rad * 180) / Math.PI + 90);
        deg = (deg + 360) % 360;

        if (e.shiftKey) {
          deg = Math.round(deg / 15) * 15;
        }

        setLandmarks(prev => prev.map(l => {
          if (l.id === dragState.id) {
            return { ...l, rotation: deg };
          }
          return l;
        }));
        setHasUnsavedChanges(true);
      }

      if (dragState.type === 'move_selection' && dragState.initialPositions) {
        const snapDeltaX = snap(deltaX);
        const snapDeltaY = snap(deltaY);

        const { rooms: initRooms, landmarks: initLandmarks } = dragState.initialPositions;

        setRooms(prev => prev.map(r => {
          if (initRooms[r.id] !== undefined) {
            return {
              ...r,
              pos_left: initRooms[r.id].left + snapDeltaX,
              pos_top: initRooms[r.id].top + snapDeltaY
            };
          }
          return r;
        }));

        setLandmarks(prev => prev.map(l => {
          if (initLandmarks[l.id] !== undefined) {
            return {
              ...l,
              pos_left: initLandmarks[l.id].left + snapDeltaX,
              pos_top: initLandmarks[l.id].top + snapDeltaY
            };
          }
          return l;
        }));
        setHasUnsavedChanges(true);
      }
    };

    const handleMouseUp = () => {
      setIsPanning(false);
      setDragState({
        type: null,
        id: null,
        startX: 0,
        startY: 0,
        initialLeft: 0,
        initialTop: 0,
        initialWidth: 0,
        initialHeight: 0,
        initialRotation: 0,
        centerX: 0,
        centerY: 0,
        initialPositions: undefined
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isPanning, panStart, dragState, zoom, snapToGrid, gridSize]);

  // Status visual color mapper
  const getRoomVisualTheme = (room: RoomItem) => {
    if (room.front_desk_status === 'occupied') {
      return {
        bg: 'rgba(59, 130, 246, 0.12)',
        border: '#3b82f6',
        color: '#2563eb',
        tag: 'Occupied',
        badgeColor: '#3b82f6'
      };
    }
    if (room.front_desk_status === 'out_of_order' || room.front_desk_status === 'out_of_service') {
      return {
        bg: 'rgba(245, 158, 11, 0.12)',
        border: '#f59e0b',
        color: '#d97706',
        tag: 'OOO / Maint',
        badgeColor: '#f59e0b'
      };
    }
    if (room.housekeeping_status === 'dirty') {
      return {
        bg: 'rgba(239, 68, 68, 0.12)',
        border: '#ef4444',
        color: '#dc2626',
        tag: 'Dirty (VD)',
        badgeColor: '#ef4444'
      };
    }
    if (room.housekeeping_status === 'inspected' || room.housekeeping_status === 'clean') {
      return {
        bg: 'rgba(16, 185, 129, 0.12)',
        border: '#10b981',
        color: '#059669',
        tag: 'Ready / Clean',
        badgeColor: '#10b981'
      };
    }
    return {
      bg: 'var(--surface-hover)',
      border: 'var(--border)',
      color: 'var(--text-main)',
      tag: 'Vacant',
      badgeColor: '#94a3b8'
    };
  };

  // ── Open Modal for Room Config Edit ────────────────────────
  const handleOpenRoomConfig = (room: RoomItem) => {
    setSelectedRoomForModal(room);
    setEditForm({
      room_number: room.room_number,
      alias: room.alias || room.room_number,
      room_type_id: room.room_type_id,
      floor_id: room.floor_id,
      floor_number: room.floor_number,
      bed_type: room.bed_type || 'King Bed',
      room_size_sqm: room.room_size_sqm || 24,
      max_occupancy: room.max_occupancy || 2,
      front_desk_status: room.front_desk_status,
      housekeeping_status: room.housekeeping_status,
      notes: room.notes || ''
    });
    setIsEditModalOpen(true);
  };

  const handleSaveRoomModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoomForModal) return;

    setSavingRoomEdit(true);
    try {
      const selectedRt = roomTypes.find(rt => rt.id === editForm.room_type_id);
      const selectedFl = floors.find(f => f.id === editForm.floor_id);

      const payload = {
        room_number: editForm.room_number?.trim() || selectedRoomForModal.room_number,
        alias: editForm.alias || null,
        room_type_id: editForm.room_type_id || selectedRoomForModal.room_type_id,
        floor_id: editForm.floor_id || null,
        floor_number: selectedFl ? selectedFl.floor_number : (editForm.floor_number ?? selectedRoomForModal.floor_number),
        bed_type: editForm.bed_type || selectedRoomForModal.bed_type,
        max_occupancy: Number(editForm.max_occupancy) || 2,
        front_desk_status: editForm.front_desk_status || selectedRoomForModal.front_desk_status,
        housekeeping_status: editForm.housekeeping_status || selectedRoomForModal.housekeeping_status,
        notes: editForm.notes || null,
      };

      await api.put(`/hotel/rooms/${selectedRoomForModal.id}`, payload);

      setRooms(prev => prev.map(r => {
        if (r.id === selectedRoomForModal.id) {
          return {
            ...r,
            ...payload,
            room_type_name: selectedRt?.name || r.room_type_name,
            floor_name: selectedFl?.floor_name || r.floor_name
          };
        }
        return r;
      }));

      notify(`Data kamar ${payload.room_number} berhasil diperbarui!`, true);
      setIsEditModalOpen(false);
    } catch (err: any) {
      notify('Gagal menyimpan detail kamar: ' + (err.message || 'Error'), false);
    } finally {
      setSavingRoomEdit(false);
    }
  };

  // ── Render Specific Visual for Landmark Type ───────────────
  const renderLandmarkContent = (landmark: LandmarkElement) => {
    switch (landmark.type) {
      case 'compass':
        return (
          <div style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            background: 'radial-gradient(circle, var(--surface) 52%, var(--surface-hover) 100%)',
            border: '2.5px solid #ef4444',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.1)',
            overflow: 'hidden'
          }}>
            {/* Compass Rose SVG Dial */}
            <svg viewBox="0 0 100 100" style={{ width: '88%', height: '88%' }}>
              {/* Outer dial ring */}
              <circle cx="50" cy="50" r="46" fill="none" stroke="#ef4444" strokeWidth="2" opacity="0.6" />
              <circle cx="50" cy="50" r="41" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2,3" opacity="0.5" />
              
              {/* Corner crosshairs */}
              <line x1="50" y1="8" x2="50" y2="92" stroke="currentColor" strokeWidth="0.6" opacity="0.3" />
              <line x1="8" y1="50" x2="92" y2="50" stroke="currentColor" strokeWidth="0.6" opacity="0.3" />

              {/* North Needle (Red Arrow - Bold, Sharp & Highly Visible) */}
              <polygon points="50,6 40,50 50,42" fill="#ef4444" stroke="#ffffff" strokeWidth="1" strokeLinejoin="round" />
              <polygon points="50,6 60,50 50,42" fill="#b91c1c" stroke="#ffffff" strokeWidth="1" strokeLinejoin="round" />

              {/* South Needle (Slate/Blue Arrow) */}
              <polygon points="50,94 40,50 50,58" fill="#64748b" stroke="#ffffff" strokeWidth="1" strokeLinejoin="round" />
              <polygon points="50,94 60,50 50,58" fill="#334155" stroke="#ffffff" strokeWidth="1" strokeLinejoin="round" />

              {/* East & West secondary points */}
              <polygon points="90,50 50,45 56,50" fill="#94a3b8" />
              <polygon points="10,50 50,45 44,50" fill="#94a3b8" />

              {/* Center Pivot Pin */}
              <circle cx="50" cy="50" r="4.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />

              {/* Cardinal Labels - Cleanly on dial bezel without covering the arrow */}
              <text x="50" y="16" textAnchor="middle" fontSize="9" fontWeight="900" fill="#ef4444">N</text>
              <text x="50" y="88" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#64748b">S</text>
              <text x="84" y="53" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#64748b">E</text>
              <text x="16" y="53" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#64748b">W</text>
            </svg>

            {/* Heading Angle Badge */}
            <div style={{
              position: 'absolute',
              bottom: 4,
              fontSize: 8.5,
              fontWeight: 800,
              color: '#ef4444',
              background: 'rgba(239, 68, 68, 0.12)',
              padding: '1px 5px',
              borderRadius: 4,
              letterSpacing: 0.2
            }}>
              {landmark.rotation || 0}° {getCompassHeading(landmark.rotation || 0).split(' ')[0]}
            </div>
          </div>
        );

      case 'pool':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 8,
            background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
            border: '2.5px solid #e0f2fe',
            boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.2)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            color: '#ffffff',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', inset: 0, opacity: 0.15, backgroundImage: 'radial-gradient(#fff 20%, transparent 20%)', backgroundSize: '12px 12px' }} />
            <span style={{ fontSize: 22, zIndex: 1 }}>🏊‍♂️</span>
            <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5, zIndex: 1, textShadow: '0 1px 3px rgba(0,0,0,0.4)', textAlign: 'center', padding: '0 6px' }}>
              {landmark.label}
            </span>
          </div>
        );

      case 'court':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 6,
            background: '#15803d',
            border: '2px solid #ffffff',
            boxShadow: '0 3px 8px rgba(0,0,0,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#ffffff',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', inset: 8, border: '1.5px solid rgba(255,255,255,0.7)' }} />
            <div style={{ position: 'absolute', top: '50%', left: 8, right: 8, height: 1.5, background: 'rgba(255,255,255,0.85)' }} />
            <div style={{ position: 'absolute', top: 8, bottom: 8, left: '50%', width: 1.5, background: 'rgba(255,255,255,0.85)' }} />
            <span style={{
              position: 'relative', zIndex: 2,
              background: 'rgba(21, 128, 61, 0.92)', padding: '3px 8px', borderRadius: 4,
              fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5,
              display: 'flex', alignItems: 'center', gap: 6, textAlign: 'center'
            }}>
              🎾 {landmark.label}
            </span>
          </div>
        );

      case 'road':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 4,
            background: '#1e293b',
            borderTop: '2px solid #94a3b8',
            borderBottom: '2px solid #94a3b8',
            boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#f8fafc',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute', top: '50%', left: 0, right: 0, height: 2,
              transform: 'translateY(-50%)',
              backgroundImage: 'repeating-linear-gradient(to right, #facc15 0, #facc15 16px, transparent 16px, transparent 32px)',
              opacity: 0.9
            }} />
            <span style={{
              position: 'relative', zIndex: 2,
              background: 'rgba(30, 41, 59, 0.88)', padding: '2px 8px', borderRadius: 4,
              fontSize: 10.5, fontWeight: 700, color: '#facc15', display: 'flex', alignItems: 'center', gap: 6
            }}>
              🚗 {landmark.label}
            </span>
          </div>
        );

      case 'tree':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: '50%',
            background: 'radial-gradient(circle, #22c55e 25%, #16a34a 70%, #15803d 100%)',
            border: '2.5px solid #86efac',
            boxShadow: '0 4px 10px rgba(22, 163, 74, 0.3)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            color: '#ffffff',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <span style={{ fontSize: 24 }}>🌳</span>
            <span style={{ fontSize: 9.5, fontWeight: 800, color: '#ffffff', textShadow: '0 1px 2px rgba(0,0,0,0.7)', textAlign: 'center', padding: '0 4px' }}>
              {landmark.label}
            </span>
          </div>
        );

      case 'garden':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 8,
            background: 'linear-gradient(135deg, rgba(5, 150, 105, 0.12) 0%, rgba(16, 185, 129, 0.2) 100%)',
            border: '2px dashed #059669',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 6, textAlign: 'center'
          }}>
            <span style={{ fontSize: 20 }}>🌷</span>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#059669' }}>{landmark.label}</span>
          </div>
        );

      case 'sport_facility':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 8,
            background: 'linear-gradient(135deg, rgba(234, 88, 12, 0.1) 0%, rgba(249, 115, 22, 0.18) 100%)',
            border: '2px solid #ea580c',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 6, textAlign: 'center'
          }}>
            <span style={{ fontSize: 20 }}>🏋️</span>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#c2410c' }}>{landmark.label}</span>
          </div>
        );

      case 'restaurant':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 8,
            background: 'linear-gradient(135deg, rgba(217, 119, 6, 0.1) 0%, rgba(245, 158, 11, 0.18) 100%)',
            border: '2px solid #d97706',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 6, textAlign: 'center'
          }}>
            <span style={{ fontSize: 20 }}>🍽️</span>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#b45309' }}>{landmark.label}</span>
          </div>
        );

      case 'minimarket':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 8,
            background: 'linear-gradient(135deg, rgba(13, 148, 136, 0.1) 0%, rgba(20, 184, 166, 0.18) 100%)',
            border: '2px solid #0d9488',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 6, textAlign: 'center'
          }}>
            <span style={{ fontSize: 20 }}>🏪</span>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#0f766e' }}>{landmark.label}</span>
          </div>
        );

      case 'parking':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 6,
            background: 'rgba(100, 116, 139, 0.12)',
            border: '2px dashed #64748b',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 6, position: 'relative'
          }}>
            <span style={{ fontSize: 18 }}>🅿️</span>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#475569' }}>{landmark.label}</span>
          </div>
        );

      case 'lobby':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 8,
            background: 'rgba(180, 83, 9, 0.1)',
            border: '2px solid #b45309',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 6
          }}>
            <span style={{ fontSize: 20 }}>🏨</span>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#92400e' }}>{landmark.label}</span>
          </div>
        );

      case 'security':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 6,
            background: 'rgba(185, 28, 28, 0.1)',
            border: '1.5px solid #b91c1c',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 4
          }}>
            <span style={{ fontSize: 16 }}>🛡️</span>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#b91c1c' }}>{landmark.label}</span>
          </div>
        );

      case 'corridor':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 4,
            background: 'rgba(100, 116, 139, 0.14)',
            border: '1.5px dashed #94a3b8',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '2px 8px'
          }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>
              🏢 {landmark.label}
            </span>
          </div>
        );

      case 'lift':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 6,
            background: 'rgba(99, 102, 241, 0.12)',
            border: '2px solid #6366f1',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 4
          }}>
            <span style={{ fontSize: 18 }}>🚪</span>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#4f46e5' }}>{landmark.label}</span>
          </div>
        );

      case 'stairs':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 6,
            background: 'rgba(239, 68, 68, 0.12)',
            border: '2px solid #ef4444',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 4
          }}>
            <span style={{ fontSize: 18 }}>🚨</span>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#dc2626' }}>{landmark.label}</span>
          </div>
        );

      case 'linen':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 6,
            background: 'rgba(6, 182, 212, 0.12)',
            border: '2px solid #06b6d4',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 4
          }}>
            <span style={{ fontSize: 18 }}>🧹</span>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#0891b2' }}>{landmark.label}</span>
          </div>
        );

      case 'toilet':
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 6,
            background: 'rgba(139, 92, 246, 0.12)',
            border: '2px solid #8b5cf6',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 2, padding: 4
          }}>
            <span style={{ fontSize: 18 }}>🚻</span>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#7c3aed' }}>{landmark.label}</span>
          </div>
        );

      default: {
        const foundIcon = landmark.icon || landmarkCatalog.find(c => c.type === landmark.type)?.icon || '🏛️';
        const color = landmark.color || '#0284c7';
        return (
          <div style={{
            width: '100%', height: '100%',
            borderRadius: 6,
            background: `${color}18`,
            border: `1.5px dashed ${color}`,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: 4, gap: 2, overflow: 'hidden'
          }}>
            <span style={{ fontSize: Math.min(22, Math.max(13, landmark.box_height * 0.28)) }}>
              {foundIcon}
            </span>
            <span style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: color,
              textAlign: 'center',
              lineHeight: 1.2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '92%'
            }}>
              {landmark.label}
            </span>
          </div>
        );
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: 'var(--bg)' }}>
      {/* ══════════════════════════════════════════════════════════ */}
      {/* 1. TOP CONTROL BAR (FLOOR SELECTOR, TOOLS & ACTIONS)     */}
      {/* ══════════════════════════════════════════════════════════ */}
      <header style={{
        height: 56,
        padding: '0 20px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
        zIndex: 80
      }}>
        {/* Left: Floor Selector Dropdown & Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div ref={floorDropdownRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setIsFloorDropdownOpen(v => !v)}
              className="erp-btn erp-btn-secondary"
              style={{
                height: 38,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '0 14px',
                fontWeight: 700,
                fontSize: 13
              }}
            >
              <Building2 size={16} style={{ color: 'var(--brand)' }} />
              <span>{currentFloor ? currentFloor.floor_name : 'Semua Lantai (All Floors)'}</span>
              <span style={{
                fontSize: 10,
                padding: '2px 6px',
                borderRadius: 4,
                background: 'var(--brand-light)',
                color: 'var(--brand)'
              }}>
                {activeFloorRooms.length} Kamar
              </span>
              <ChevronDown size={14} style={{ transform: isFloorDropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>

            {isFloorDropdownOpen && (
              <div style={{
                position: 'absolute',
                top: 'calc(100% + 4px)',
                left: 0,
                width: 280,
                maxHeight: 320,
                background: 'var(--surface)',
                borderRadius: 8,
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-md)',
                overflowY: 'auto',
                zIndex: 100,
                padding: 4
              }}>
                <div
                  onClick={() => { setSelectedFloorId('all'); setIsFloorDropdownOpen(false); }}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    fontSize: 12,
                    fontWeight: selectedFloorId === 'all' ? 700 : 500,
                    background: selectedFloorId === 'all' ? 'var(--brand-light)' : 'transparent',
                    color: selectedFloorId === 'all' ? 'var(--brand)' : 'var(--text-main)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>Semua Lantai (Overview)</span>
                  <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>{rooms.length} Unit</span>
                </div>
                <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
                {floors.map(f => (
                  <div
                    key={f.id}
                    onClick={() => { setSelectedFloorId(f.id); setIsFloorDropdownOpen(false); }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 12,
                      fontWeight: selectedFloorId === f.id ? 700 : 500,
                      background: selectedFloorId === f.id ? 'var(--brand-light)' : 'transparent',
                      color: selectedFloorId === f.id ? 'var(--brand)' : 'var(--text-main)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <div>
                      <div>{f.floor_name}</div>
                      <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{f.alias || `Lantai ${f.floor_number}`}</div>
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: (f.rooms_count || 0) > 0 ? '#10b981' : 'var(--text-faint)' }}>
                      {f.rooms_count || 0} Kamar
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ height: 20, width: 1, background: 'var(--border)' }} />

          {/* Add Landmark Dropdown Menu */}
          <div ref={addLandmarkDropdownRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setIsAddLandmarkMenuOpen(v => !v)}
              className="erp-btn erp-btn-secondary"
              style={{
                height: 38,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '0 12px',
                fontWeight: 700,
                fontSize: 12.5,
                borderRadius: 6,
                background: isAddLandmarkMenuOpen ? 'var(--surface-hover)' : 'var(--surface)',
                borderColor: isAddLandmarkMenuOpen ? 'var(--brand)' : 'var(--border)'
              }}
              title="Tambah Elemen Denah (Kompas, Kolam, Pohon, Jalan, Lapangan, dll)"
            >
              <span style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                background: 'var(--brand-light)',
                color: 'var(--brand)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                fontWeight: 900
              }}>
                +
              </span>
              <span>Tambah Denah</span>
              <ChevronDown size={14} style={{ transform: isAddLandmarkMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', color: 'var(--text-faint)' }} />
            </button>

            {isAddLandmarkMenuOpen && (
              <div style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                width: 380,
                maxHeight: 500,
                background: 'var(--surface)',
                borderRadius: 10,
                border: '1px solid var(--border)',
                boxShadow: '0 12px 32px rgba(0,0,0,0.15)',
                display: 'flex',
                flexDirection: 'column',
                zIndex: 100,
                overflow: 'hidden'
              }}>
                {/* Header Dropdown & Search */}
                <div style={{ padding: '12px 14px 8px', borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-main)' }}>Katalog Elemen Denah</span>
                      <span style={{ fontSize: 10.5, padding: '1px 6px', borderRadius: 4, background: 'var(--brand-light)', color: 'var(--brand)', fontWeight: 700 }}>
                        {landmarkCatalog.length} elemen
                      </span>
                    </div>
                    <span style={{ fontSize: 10, color: 'var(--text-faint)' }}>Klik untuk pasang</span>
                  </div>

                  {/* Search Bar */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 10px',
                    borderRadius: 6,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-hover)'
                  }}>
                    <Search size={13} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
                    <input
                      type="text"
                      placeholder="Cari: kompas, kolam, pohon, jalan, dll..."
                      value={landmarkSearchQuery}
                      onChange={e => setLandmarkSearchQuery(e.target.value)}
                      autoFocus
                      style={{
                        flex: 1,
                        border: 'none',
                        outline: 'none',
                        fontSize: 11.5,
                        background: 'transparent',
                        color: 'var(--text-main)'
                      }}
                    />
                    {landmarkSearchQuery && (
                      <X size={12} style={{ color: 'var(--text-faint)', cursor: 'pointer' }} onClick={() => setLandmarkSearchQuery('')} />
                    )}
                  </div>

                  {/* Category Filter Pills */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    overflowX: 'auto',
                    paddingTop: 8,
                    paddingBottom: 2
                  }}>
                    {[
                      { key: 'all', label: 'Semua' },
                      { key: 'navigasi', label: '🧭 Navigasi' },
                      { key: 'olahraga', label: '🏊‍♂️ Olahraga' },
                      { key: 'alam', label: '🌳 Alam' },
                      { key: 'akses', label: '🚗 Akses' },
                      { key: 'fnb', label: '🍽️ F&B' },
                      { key: 'gedung', label: '🏢 Gedung' },
                      { key: 'layanan', label: '🧹 Layanan' },
                    ].map(cat => (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setLandmarkCategoryFilter(cat.key)}
                        style={{
                          fontSize: 10,
                          fontWeight: landmarkCategoryFilter === cat.key ? 700 : 500,
                          padding: '3px 8px',
                          borderRadius: 4,
                          border: `1px solid ${landmarkCategoryFilter === cat.key ? 'var(--brand)' : 'var(--border)'}`,
                          background: landmarkCategoryFilter === cat.key ? 'var(--brand-light)' : 'transparent',
                          color: landmarkCategoryFilter === cat.key ? 'var(--brand)' : 'var(--text-sub)',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          transition: 'all 0.15s'
                        }}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Catalog List */}
                <div style={{ flex: 1, overflowY: 'auto', maxHeight: 340, padding: 6 }}>
                  {filteredLandmarkCatalog.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-faint)', fontSize: 11.5 }}>
                      Tidak ada elemen denah yang cocok dengan pencarian.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 4 }}>
                      {filteredLandmarkCatalog.map(item => (
                        <div
                          key={item.type}
                          onClick={() => handleAddLandmarkFromCatalog(item)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '8px 10px',
                            borderRadius: 6,
                            cursor: 'pointer',
                            background: 'var(--surface)',
                            border: '1px solid transparent',
                            transition: 'all 0.15s'
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.background = 'var(--surface-hover)';
                            e.currentTarget.style.borderColor = 'var(--border)';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.background = 'var(--surface)';
                            e.currentTarget.style.borderColor = 'transparent';
                          }}
                        >
                          {/* Icon box */}
                          <div style={{
                            width: 34,
                            height: 34,
                            borderRadius: 8,
                            background: `${item.color}15`,
                            border: `1px solid ${item.color}35`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 18,
                            flexShrink: 0
                          }}>
                            {item.icon}
                          </div>

                          {/* Info */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {item.label}
                              </span>
                              <span style={{ fontSize: 9.5, color: 'var(--text-faint)', fontFamily: 'monospace', background: 'var(--surface-hover)', padding: '1px 5px', borderRadius: 4, border: '1px solid var(--border)', flexShrink: 0 }}>
                                {item.defaultWidth}×{item.defaultHeight}
                              </span>
                            </div>
                            <div style={{ fontSize: 10.5, color: 'var(--text-faint)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 1 }}>
                              {item.desc}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Master Elemen Denah shortcut footer */}
                <div style={{
                  padding: '9px 14px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--bg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    Tambah elemen arsitektur / fasilitas baru?
                  </span>
                  <Link
                    href="/hotel/configuration/floor-plan-elements"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: 'var(--brand)',
                      textDecoration: 'none'
                    }}
                  >
                    <Plus size={12} /> Master Elemen Denah
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Actions & Tools */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Snap Grid Toggle */}
          <button
            onClick={() => setSnapToGrid(v => !v)}
            className={`erp-btn ${snapToGrid ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
            style={{ height: 34, padding: '0 10px', fontSize: 11.5 }}
            title="Snap to Grid (20px)"
          >
            <Grid size={13} />
            <span>Snap Grid {snapToGrid ? 'ON' : 'OFF'}</span>
          </button>

          {/* Select All Objects Toggle Button */}
          <button
            type="button"
            onClick={handleToggleSelectAll}
            className={`erp-btn ${isAllSelected || totalSelectedCount > 1 ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
            style={{
              height: 34,
              padding: '0 12px',
              fontSize: 11.5,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
            title="Pilih semua kamar & elemen di lantai ini untuk dipindahkan bersamaan (Ctrl + A)"
          >
            <CheckSquare size={13} />
            <span>{isAllSelected ? 'Lepas Seleksi' : totalSelectedCount > 1 ? `${totalSelectedCount} Terpilih` : 'Pilih Semua Objek'}</span>
          </button>

          {/* Menu Auto Arrange Dropdown */}
          <div ref={autoArrangeDropdownRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setIsAutoArrangeMenuOpen(v => !v)}
              className="erp-btn erp-btn-secondary"
              style={{
                height: 34,
                padding: '0 12px',
                fontSize: 11.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: isAutoArrangeMenuOpen ? 'var(--surface-hover)' : undefined
              }}
              title="Menu tata otomatis tata letak kamar"
            >
              <Sparkles size={14} style={{ color: '#a78bfa' }} />
              <span>Tata Otomatis (Auto Arrange)</span>
              <ChevronDown size={13} style={{ transform: isAutoArrangeMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>

            {isAutoArrangeMenuOpen && (
              <div style={{
                position: 'absolute',
                top: 42,
                right: 0,
                width: 380,
                background: 'var(--surface)',
                borderRadius: 10,
                border: '1px solid var(--border)',
                boxShadow: '0 16px 40px rgba(0,0,0,0.22)',
                padding: '8px 10px',
                zIndex: 250,
                display: 'flex',
                flexDirection: 'column',
                gap: 6
              }}>
                <div style={{
                  padding: '4px 8px 8px',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 2
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={13} style={{ color: '#a78bfa' }} />
                    <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: 0.4 }}>
                      Pilihan Tata Letak Otomatis
                    </span>
                  </div>
                  <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, background: 'var(--surface-hover)', color: 'var(--text-sub)', fontWeight: 600 }}>
                    {activeFloorRooms.length} Kamar
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => { handleAutoArrangeGrid(); setIsAutoArrangeMenuOpen(false); }}
                  className="erp-btn erp-btn-secondary"
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    padding: '8px 10px',
                    border: '1px solid transparent',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    cursor: 'pointer'
                  }}
                >
                  <div style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    background: 'rgba(59, 130, 246, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Grid size={17} style={{ color: '#3b82f6' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                      Susun Grid Matriks (5 Kolom)
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-faint)', whiteSpace: 'nowrap', marginTop: 2 }}>
                      Deretan rapi baris & kolom berjarak 24px
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => { handleAutoArrangeCorridor(); setIsAutoArrangeMenuOpen(false); }}
                  className="erp-btn erp-btn-secondary"
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    padding: '8px 10px',
                    border: '1px solid transparent',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    cursor: 'pointer'
                  }}
                >
                  <div style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    background: 'rgba(16, 185, 129, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <DoorOpen size={17} style={{ color: '#10b981' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                      Susun Koridor 2 Sisi (Utara & Selatan)
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-faint)', whiteSpace: 'nowrap', marginTop: 2 }}>
                      Kamar ganjil di atas, kamar genap di bawah
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => { handleResetAllRotations(); setIsAutoArrangeMenuOpen(false); }}
                  className="erp-btn erp-btn-secondary"
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    padding: '8px 10px',
                    border: '1px solid transparent',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    cursor: 'pointer'
                  }}
                >
                  <div style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    background: 'rgba(245, 158, 11, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <RotateCw size={17} style={{ color: '#f59e0b' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                      Luruskan Semua Sudut (Reset 0°)
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-faint)', whiteSpace: 'nowrap', marginTop: 2 }}>
                      Reset sudut kemiringan seluruh kamar lantai ini
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => { handleResetStandardSizes(); setIsAutoArrangeMenuOpen(false); }}
                  className="erp-btn erp-btn-secondary"
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    padding: '8px 10px',
                    border: '1px solid transparent',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    cursor: 'pointer'
                  }}
                >
                  <div style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    background: 'rgba(139, 92, 246, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Maximize2 size={17} style={{ color: '#8b5cf6' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                      Samakan Ukuran Standar (130 × 90 px)
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-faint)', whiteSpace: 'nowrap', marginTop: 2 }}>
                      Seragamkan dimensi kotak seluruh kamar
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Save Button */}
          <button
            onClick={handleSavePositions}
            disabled={savingPositions}
            className="erp-btn erp-btn-primary"
            style={{
              height: 34,
              padding: '0 14px',
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: hasUnsavedChanges ? '#10b981' : undefined
            }}
          >
            <Save size={14} className={savingPositions ? 'erp-spin' : ''} />
            <span>{savingPositions ? 'Menyimpan...' : hasUnsavedChanges ? 'Simpan Perubahan' : 'Simpan Denah'}</span>
          </button>
        </div>
      </header>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 2. MAIN 2D BLUEPRINT CANVAS AREA                          */}
      {/* ══════════════════════════════════════════════════════════ */}
      <div style={{ position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        
        {/* Canvas Interactive Viewport */}
        <div
          ref={canvasContainerRef}
          onMouseDown={handleCanvasMouseDown}
          onWheel={handleCanvasWheel}
          style={{
            flex: 1,
            minHeight: 0,
            position: 'relative',
            overflow: 'hidden',
            cursor: isPanning ? 'grabbing' : 'grab',
            background: 'var(--bg)',
            userSelect: 'none'
          }}
        >
          {/* Canvas Background Grid Pattern */}
          <div
            data-canvas-bg="true"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              backgroundImage: snapToGrid
                ? 'radial-gradient(var(--border) 1.2px, transparent 1.2px)'
                : 'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
              backgroundSize: snapToGrid ? `${gridSize * zoom}px ${gridSize * zoom}px` : `${40 * zoom}px ${40 * zoom}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`,
              opacity: 0.7
            }}
          />

          {/* Transformable Canvas Workspace Layer */}
          <div
            style={{
              position: 'absolute',
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
              width: 3200,
              height: 2200,
              pointerEvents: 'auto'
            }}
          >
            {/* Architectural Landmarks */}
            {/* Architectural & Facility Landmarks */}
            {activeFloorLandmarks.map(landmark => {
              const isSelected = selectedLandmarkId === landmark.id || selectedLandmarkIds.includes(landmark.id);
              const showHandles = isSelected && (totalSelectedCount <= 1 || selectedLandmarkId === landmark.id);
              const rotation = landmark.rotation || 0;

              return (
                <div
                  key={landmark.id}
                  data-landmark-item="true"
                  onMouseDown={e => handleLandmarkMouseDown(e, landmark)}
                  style={{
                    position: 'absolute',
                    left: landmark.pos_left,
                    top: landmark.pos_top,
                    width: landmark.box_width,
                    height: landmark.box_height,
                    transform: `rotate(${rotation}deg)`,
                    transformOrigin: '50% 50%',
                    cursor: 'move',
                    userSelect: 'none',
                    zIndex: isSelected ? 15 : (landmark.type === 'road' ? 1 : landmark.type === 'corridor' ? 2 : 5)
                  }}
                >
                  {/* Outer container border & selection ring */}
                  <div style={{
                    width: '100%',
                    height: '100%',
                    position: 'relative',
                    borderRadius: landmark.type === 'compass' ? '50%' : landmark.type === 'tree' ? '50%' : landmark.type === 'corridor' ? 4 : 8,
                    boxShadow: isSelected
                      ? '0 0 0 2px #2563eb, 0 8px 24px rgba(37,99,235,0.25)'
                      : '0 2px 6px rgba(0,0,0,0.06)',
                    border: isSelected ? '2px solid #2563eb' : undefined,
                    transition: 'box-shadow 0.15s'
                  }}>
                    {renderLandmarkContent(landmark)}
                  </div>

                  {/* Selection controls: Rotate Handle, Resize Handle, Delete */}
                  {showHandles && (
                    <>
                      {/* Top Pin Rotate Handle with vertical connecting line */}
                      <div
                        data-action="rotate-landmark"
                        style={{
                          position: 'absolute',
                          top: -24,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          background: '#2563eb',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'grab',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                          border: '2px solid #ffffff',
                          zIndex: 25
                        }}
                        title="Tarik untuk memutar kemiringan / arah elemen (0°-360°)"
                      >
                        <RotateCw size={10} style={{ pointerEvents: 'none' }} />
                      </div>
                      <div
                        style={{
                          position: 'absolute',
                          top: -12,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: 1.5,
                          height: 12,
                          background: '#2563eb',
                          pointerEvents: 'none'
                        }}
                      />

                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); handleDeleteLandmark(landmark.id); }}
                        style={{
                          position: 'absolute',
                          top: -8,
                          right: -8,
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          background: '#ef4444',
                          color: '#fff',
                          border: '2px solid #fff',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 10,
                          fontWeight: 900,
                          boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
                          zIndex: 25
                        }}
                        title="Hapus Elemen Denah"
                      >
                        ✕
                      </button>

                      {/* Resize Handle */}
                      <div
                        data-action="resize"
                        style={{
                          position: 'absolute',
                          right: -5,
                          bottom: -5,
                          width: 12,
                          height: 12,
                          borderRadius: 3,
                          background: '#2563eb',
                          border: '2px solid #ffffff',
                          cursor: 'nwse-resize',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
                          zIndex: 25
                        }}
                        title="Tarik untuk mengubah ukuran"
                      />
                    </>
                  )}
                </div>
              );
            })}

            {/* Room Boxes on Canvas */}
            {activeFloorRooms.map(room => {
              const isSelected = selectedRoomId === room.id || selectedRoomIds.includes(room.id);
              const showHandles = isSelected && (totalSelectedCount <= 1 || selectedRoomId === room.id);
              const vt = getRoomVisualTheme(room);
              const rotation = room.rotation || 0;

              return (
                <div
                  key={room.id}
                  data-room-item="true"
                  onMouseDown={e => handleRoomMouseDown(e, room)}
                  style={{
                    position: 'absolute',
                    left: room.pos_left || 0,
                    top: room.pos_top || 0,
                    width: room.box_width || 120,
                    height: room.box_height || 80,
                    transform: `rotate(${rotation}deg)`,
                    transformOrigin: '50% 50%',
                    borderRadius: 8,
                    background: vt.bg,
                    border: `2px solid ${isSelected ? 'var(--brand)' : vt.border}`,
                    boxShadow: isSelected ? '0 0 0 3px rgba(37, 99, 235, 0.25), 0 8px 16px rgba(0,0,0,0.1)' : '0 2px 6px rgba(0,0,0,0.06)',
                    cursor: 'grab',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    zIndex: isSelected ? 10 : 3,
                    transition: dragState.type ? 'none' : 'box-shadow 0.15s, border-color 0.15s'
                  }}
                >
                  {/* Top Bar inside Room: Number & Status Dot */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 14, fontWeight: 900, color: 'var(--text-main)', letterSpacing: '-0.3px' }}>
                      {room.room_number}
                    </span>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 9,
                      fontWeight: 700,
                      color: vt.color,
                      background: 'var(--surface)',
                      padding: '1px 5px',
                      borderRadius: 4,
                      border: `1px solid ${vt.border}`
                    }}>
                      <span style={{ width: 5, height: 5, borderRadius: '50%', background: vt.badgeColor }} />
                      {vt.tag}
                    </span>
                  </div>

                  {/* Middle: Room Type & Bed */}
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-sub)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                      {room.room_type_name}
                    </div>
                    <div style={{ fontSize: 9, color: 'var(--text-faint)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span>{room.bed_type}</span>
                      <span>•</span>
                      <span>{room.room_size_sqm} m²</span>
                    </div>
                  </div>

                  {/* Bottom: Door Direction Marker */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 2 }}>
                    <span style={{ fontSize: 8, color: 'var(--text-faint)', display: 'flex', alignItems: 'center', gap: 2 }}>
                      <DoorOpen size={9} /> Masuk
                    </span>
                    {rotation !== 0 && (
                      <span style={{ fontSize: 8.5, fontWeight: 700, color: 'var(--brand)' }}>
                        {rotation}°
                      </span>
                    )}
                  </div>

                  {/* Selection Overlays & Rotation Knob */}
                  {showHandles && (
                    <>
                      {/* Rotation Handle (Knob above room) */}
                      <div
                        data-action="rotate"
                        style={{
                          position: 'absolute',
                          top: -26,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: 'var(--brand)',
                          color: '#fff',
                          border: '2px solid #fff',
                          boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
                          cursor: 'crosshair',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="Drag untuk memiringkan/memutar sudut kamar"
                      >
                        <RotateCw size={9} />
                      </div>
                      {/* Connecting Line to Rotation Knob */}
                      <div
                        style={{
                          position: 'absolute',
                          top: -10,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: 1.5,
                          height: 10,
                          background: 'var(--brand)'
                        }}
                      />

                      {/* Resize Handle at Bottom-Right */}
                      <div
                        data-action="resize"
                        style={{
                          position: 'absolute',
                          right: -5,
                          bottom: -5,
                          width: 12,
                          height: 12,
                          borderRadius: 2,
                          background: 'var(--brand)',
                          border: '1.5px solid #fff',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                          cursor: 'nwse-resize'
                        }}
                        title="Drag untuk mengubah ukuran kamar"
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Floating Zoom & Pan Control Bar */}
          <div style={{
            position: 'absolute',
            bottom: 20,
            right: 20,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            boxShadow: 'var(--shadow-md)',
            padding: 4,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            zIndex: 30
          }}>
            <button
              onClick={() => setZoom(z => Math.max(0.4, Number((z - 0.1).toFixed(1))))}
              className="erp-btn erp-btn-secondary"
              style={{ width: 28, height: 28, padding: 0 }}
              title="Zoom Out"
            >
              <ZoomOut size={13} />
            </button>
            <span style={{ fontSize: 11, fontWeight: 700, minWidth: 40, textAlign: 'center', color: 'var(--text-main)' }}>
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom(z => Math.min(2.5, Number((z + 0.1).toFixed(1))))}
              className="erp-btn erp-btn-secondary"
              style={{ width: 28, height: 28, padding: 0 }}
              title="Zoom In"
            >
              <ZoomIn size={13} />
            </button>
            <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
            <button
              onClick={handleFitDynamicLayout}
              className="erp-btn erp-btn-secondary"
              style={{ height: 28, padding: '0 8px', fontSize: 10.5, display: 'flex', alignItems: 'center', gap: 4 }}
              title="Tata letak dinamis otomatis menyesuaikan posisi & zoom agar seluruh kamar pas di layar"
            >
              <Crosshair size={12} color="var(--brand)" />
              <span>Fit Dinamis</span>
            </button>
            <button
              onClick={() => { setZoom(1); setPan({ x: 30, y: 30 }); }}
              className="erp-btn erp-btn-secondary"
              style={{ height: 28, padding: '0 8px', fontSize: 10.5 }}
              title="Reset ke skala normal 100% di posisi awal"
            >
              100%
            </button>
          </div>

          {/* Compass Orientation Indicator HUD (Needle Dial Only - No Wording) */}
          {(() => {
            const compassLandmark = activeFloorLandmarks.find(l => l.type === 'compass');
            const headingDegree = compassLandmark?.rotation || 0;
            const headingLabel = getCompassHeading(headingDegree);

            return (
              <div
                onClick={() => {
                  if (compassLandmark) {
                    setSelectedLandmarkId(compassLandmark.id);
                    setSelectedRoomId(null);
                  } else {
                    const catalogCompass = (landmarkCatalog || LANDMARK_CATALOG).find(i => i.type === 'compass');
                    if (catalogCompass) handleAddLandmarkFromCatalog(catalogCompass);
                  }
                }}
                style={{
                  position: 'absolute',
                  top: 18,
                  right: 18,
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, var(--surface) 55%, var(--surface-hover) 100%)',
                  border: compassLandmark ? '2px solid #ef4444' : '1.5px solid var(--border)',
                  boxShadow: compassLandmark ? '0 3px 12px rgba(239, 68, 68, 0.28)' : '0 3px 10px rgba(0, 0, 0, 0.09)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 30,
                  transition: 'all 0.2s ease',
                  userSelect: 'none'
                }}
                title={compassLandmark ? `Arah Kompas: ${headingDegree}° ${headingLabel}. Klik untuk mengatur arah.` : 'Kompas Denah (0° Utara). Klik untuk menambahkan ke lantai ini.'}
              >
                <svg
                  viewBox="0 0 44 44"
                  style={{
                    width: 32,
                    height: 32,
                    transform: `rotate(${headingDegree}deg)`,
                    transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                >
                  {/* Dial Ring & Crosshairs */}
                  <circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.3" strokeDasharray="1.5,3" />
                  <line x1="22" y1="4" x2="22" y2="40" stroke="currentColor" strokeWidth="0.5" opacity="0.25" />
                  <line x1="4" y1="22" x2="40" y2="22" stroke="currentColor" strokeWidth="0.5" opacity="0.25" />

                  {/* North Needle (Red Arrow - Sharp, 3D, High Contrast) */}
                  <polygon points="22,3 17,22 22,18" fill="#ef4444" stroke="#ffffff" strokeWidth="0.8" strokeLinejoin="round" />
                  <polygon points="22,3 27,22 22,18" fill="#b91c1c" stroke="#ffffff" strokeWidth="0.8" strokeLinejoin="round" />

                  {/* South Needle (Slate/Blue Arrow) */}
                  <polygon points="22,41 17,22 22,26" fill="#64748b" stroke="#ffffff" strokeWidth="0.8" strokeLinejoin="round" />
                  <polygon points="22,41 27,22 22,26" fill="#334155" stroke="#ffffff" strokeWidth="0.8" strokeLinejoin="round" />

                  {/* Center Brass Pivot Pin */}
                  <circle cx="22" cy="22" r="2.8" fill="#f59e0b" stroke="#ffffff" strokeWidth="1" />
                </svg>
                {/* Clean North 'N' badge placed on top outer rim */}
                <span style={{
                  position: 'absolute',
                  top: 1,
                  fontSize: 7.5,
                  fontWeight: 900,
                  color: '#ef4444',
                  background: 'var(--surface)',
                  padding: '0 2px',
                  borderRadius: 2,
                  lineHeight: 1,
                  pointerEvents: 'none'
                }}>N</span>
              </div>
            );
          })()}

          {/* Multi-Selection Floating Action Bar */}
          {totalSelectedCount > 1 && (
            <div style={{
              position: 'absolute',
              top: 20,
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'var(--surface)',
              border: '1.5px solid var(--brand)',
              borderRadius: 30,
              boxShadow: '0 8px 28px rgba(37, 99, 235, 0.22)',
              padding: '6px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              zIndex: 35,
              userSelect: 'none'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: 'var(--brand)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  fontWeight: 900
                }}>
                  ✓
                </span>
                <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-main)' }}>
                  {totalSelectedCount} Objek Terpilih
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                  ({selectedRoomIds.length} Kamar{selectedLandmarkIds.length > 0 ? `, ${selectedLandmarkIds.length} Fasilitas` : ''})
                </span>
              </div>

              <div style={{ width: 1, height: 16, background: 'var(--border)' }} />

              <span style={{ fontSize: 11.5, color: 'var(--brand)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                ↔ Tarik objek mana saja untuk memindahkan bersamaan
              </span>

              <div style={{ width: 1, height: 16, background: 'var(--border)' }} />

              <button
                type="button"
                onClick={handleClearSelection}
                className="erp-btn erp-btn-secondary"
                style={{
                  height: 24,
                  padding: '0 8px',
                  fontSize: 10.5,
                  fontWeight: 600,
                  borderRadius: 12,
                  border: '1px solid var(--border)'
                }}
                title="Batalkan seleksi semua objek (Esc)"
              >
                Batal (Esc)
              </button>
            </div>
          )}

          {/* Compact Collapsible Canvas Help & Legend HUD */}
          {!isLegendExpanded ? (
            <button
              type="button"
              onClick={() => setIsLegendExpanded(true)}
              style={{
                position: 'absolute',
                bottom: 20,
                left: 20,
                background: 'var(--surface)',
                backdropFilter: 'blur(8px)',
                border: '1px solid var(--border)',
                borderRadius: 20,
                padding: '6px 14px',
                fontSize: 11.5,
                fontWeight: 600,
                color: 'var(--text-main)',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                boxShadow: '0 4px 14px rgba(0,0,0,0.1)',
                cursor: 'pointer',
                zIndex: 30,
                userSelect: 'none',
                transition: 'all 0.2s ease'
              }}
              title="Klik untuk membuka panduan kontrol & shortcut denah"
            >
              <HelpCircle size={14} color="var(--brand)" />
              <span>Panduan Kontrol & Shortcut</span>
              <span style={{
                fontSize: 10,
                padding: '1px 6px',
                borderRadius: 10,
                background: 'var(--brand-light)',
                color: 'var(--brand)',
                fontWeight: 700
              }}>
                Bantuan
              </span>
              <ChevronUp size={13} style={{ color: 'var(--text-sub)' }} />
            </button>
          ) : (
            <div
              style={{
                position: 'absolute',
                bottom: 20,
                left: 20,
                width: 380,
                maxWidth: 'calc(100% - 40px)',
                background: 'var(--surface)',
                backdropFilter: 'blur(10px)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                boxShadow: '0 12px 32px rgba(0,0,0,0.18)',
                padding: '12px 14px',
                zIndex: 35,
                userSelect: 'none'
              }}
            >
              {/* Header */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 8,
                borderBottom: '1px solid var(--border)',
                marginBottom: 10
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <HelpCircle size={15} color="var(--brand)" />
                  <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-main)' }}>
                    Panduan Kontrol & Shortcut Canvas
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLegendExpanded(false)}
                  style={{
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border)',
                    cursor: 'pointer',
                    color: 'var(--text-main)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3,
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 6
                  }}
                  title="Minimize panel panduan"
                >
                  <span>Tutup</span>
                  <ChevronDown size={13} />
                </button>
              </div>

              {/* Shortcuts Grid */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 11 }}>
                {/* Navigasi */}
                <div>
                  <div style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
                    Navigasi & Framing
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: 10, fontWeight: 700, color: 'var(--brand)', background: 'var(--surface)', padding: '1px 5px', borderRadius: 4, border: '1px solid var(--border)' }}>Ctrl+Scroll</span>
                      <span style={{ color: 'var(--text-main)', fontSize: 10.5 }}>Zoom Canvas</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: 10, fontWeight: 700, color: 'var(--brand)', background: 'var(--surface)', padding: '1px 5px', borderRadius: 4, border: '1px solid var(--border)' }}>Drag Kanvas</span>
                      <span style={{ color: 'var(--text-main)', fontSize: 10.5 }}>Geser Posisi</span>
                    </div>
                  </div>
                </div>

                {/* Seleksi */}
                <div>
                  <div style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
                    Seleksi Objek Bersamaan
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: 10, fontWeight: 700, color: 'var(--brand)', background: 'var(--surface)', padding: '1px 5px', borderRadius: 4, border: '1px solid var(--border)' }}>Ctrl + A</span>
                      <span style={{ color: 'var(--text-main)', fontSize: 10.5 }}>Pilih Semua</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <span style={{ fontFamily: 'monospace', fontSize: 10, fontWeight: 700, color: 'var(--brand)', background: 'var(--surface)', padding: '1px 5px', borderRadius: 4, border: '1px solid var(--border)' }}>Shift+Klik</span>
                      <span style={{ color: 'var(--text-main)', fontSize: 10.5 }}>Multi-Select</span>
                    </div>
                  </div>
                </div>

                {/* Manipulasi */}
                <div>
                  <div style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
                    Manipulasi Denah
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <span style={{ fontSize: 12 }}>🔄</span>
                      <span style={{ color: 'var(--text-main)', fontSize: 10.5 }}>Tarik knob bulat untuk putar (0°-360°)</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', background: 'var(--bg)', borderRadius: 6, border: '1px solid var(--border)' }}>
                      <span style={{ fontSize: 12 }}>📐</span>
                      <span style={{ color: 'var(--text-main)', fontSize: 10.5 }}>Tarik sudut kanan untuk ubah ukuran</span>
                    </div>
                  </div>
                </div>

                {/* Legend Status Kamar */}
                <div style={{ paddingTop: 6, borderTop: '1px dashed var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10.5 }}>
                    <span style={{ color: '#10b981', fontWeight: 700 }}>● Siap Jual (Clean)</span>
                    <span style={{ color: '#3b82f6', fontWeight: 700 }}>● Terisi (Occupied)</span>
                    <span style={{ color: '#ef4444', fontWeight: 700 }}>● Kotor (Dirty)</span>
                    <span style={{ color: '#f59e0b', fontWeight: 700 }}>● Perbaikan (OOO)</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════════════════════ */}
        {/* 3. BOTTOM STICKY DETAIL BOX (KOTAK TERSENDIRI STICKY)      */}
        {/* ══════════════════════════════════════════════════════════ */}
        {activeSelectedLandmark ? (
          /* ────────────────────────────────────────────────────────── */
          /* LANDMARK / FASILITAS ARSITEKTURAL INSPECTOR               */
          /* ────────────────────────────────────────────────────────── */
          <div style={{
            background: 'var(--surface)',
            borderTop: '2px solid var(--brand)',
            boxShadow: '0 -6px 20px rgba(0,0,0,0.08)',
            padding: '10px 18px',
            zIndex: 30,
            flexShrink: 0
          }}>
            {/* Top Row: Landmark Header & Actions */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
              paddingBottom: 6,
              borderBottom: '1px solid var(--border)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  background: activeSelectedLandmark.type === 'compass' ? '#fee2e2' : 'var(--surface-hover)',
                  border: `1.5px solid ${activeSelectedLandmark.type === 'compass' ? '#ef4444' : 'var(--border)'}`,
                  color: activeSelectedLandmark.type === 'compass' ? '#dc2626' : 'var(--text-main)',
                  fontSize: 16,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {LANDMARK_CATALOG.find(c => c.type === activeSelectedLandmark.type)?.icon || '🏛️'}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="text"
                    value={activeSelectedLandmark.label}
                    onChange={e => handleUpdateSelectedLandmark({ label: e.target.value })}
                    style={{
                      fontSize: 13.5,
                      fontWeight: 800,
                      color: 'var(--text-main)',
                      background: 'transparent',
                      border: '1px solid transparent',
                      borderRadius: 4,
                      padding: '2px 6px',
                      maxWidth: 220
                    }}
                    onFocus={e => e.target.style.border = '1px solid var(--border)'}
                    onBlur={e => e.target.style.border = '1px solid transparent'}
                    title="Klik untuk ubah nama elemen"
                  />
                  <span style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 4,
                    background: 'var(--surface-hover)',
                    color: 'var(--text-sub)',
                    textTransform: 'uppercase'
                  }}>
                    {LANDMARK_CATALOG.find(c => c.type === activeSelectedLandmark.type)?.category || 'Elemen Denah'}
                  </span>
                  {activeSelectedLandmark.type === 'compass' && (
                    <span style={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background: '#fee2e2',
                      color: '#b91c1c'
                    }}>
                      🧭 Orientasi: {activeSelectedLandmark.rotation || 0}° {getCompassHeading(activeSelectedLandmark.rotation || 0)}
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => handleDuplicateLandmark(activeSelectedLandmark)}
                  className="erp-btn erp-btn-secondary"
                  style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'flex', alignItems: 'center', gap: 4 }}
                  title="Duplikasi Elemen Denah Ini"
                >
                  <Copy size={12} />
                  <span>Duplikasi</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteLandmark(activeSelectedLandmark.id)}
                  className="erp-btn erp-btn-danger"
                  style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'flex', alignItems: 'center', gap: 4 }}
                  title="Hapus Elemen Denah Ini"
                >
                  <Trash2 size={12} />
                  <span>Hapus</span>
                </button>
                <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
                <button
                  type="button"
                  onClick={() => setSelectedLandmarkId(null)}
                  className="erp-btn erp-btn-secondary"
                  style={{ height: 26, width: 26, padding: 0 }}
                  title="Tutup Panel Elemen"
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            {/* Bottom Row: Landmark Controls Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.6fr 1fr 1fr', gap: 12, alignItems: 'center' }}>
              {/* Kolom 1: Koordinat & Ukuran */}
              <div style={{
                background: 'var(--surface-hover)',
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid var(--border)',
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 6
              }}>
                <div>
                  <label style={{ fontSize: 9, color: 'var(--text-faint)', display: 'block' }}>Pos X (px):</label>
                  <input
                    type="number"
                    value={Math.round(activeSelectedLandmark.pos_left)}
                    onChange={e => handleUpdateSelectedLandmark({ pos_left: Number(e.target.value) || 0 })}
                    style={{ width: '100%', height: 22, fontSize: 11, fontWeight: 700, borderRadius: 4, border: '1px solid var(--border)', padding: '0 4px', background: 'var(--surface)', color: 'var(--text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 9, color: 'var(--text-faint)', display: 'block' }}>Pos Y (px):</label>
                  <input
                    type="number"
                    value={Math.round(activeSelectedLandmark.pos_top)}
                    onChange={e => handleUpdateSelectedLandmark({ pos_top: Number(e.target.value) || 0 })}
                    style={{ width: '100%', height: 22, fontSize: 11, fontWeight: 700, borderRadius: 4, border: '1px solid var(--border)', padding: '0 4px', background: 'var(--surface)', color: 'var(--text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 9, color: 'var(--text-faint)', display: 'block' }}>Lebar (px):</label>
                  <input
                    type="number"
                    value={Math.round(activeSelectedLandmark.box_width)}
                    onChange={e => handleUpdateSelectedLandmark({ box_width: Math.max(40, Number(e.target.value) || 40) })}
                    style={{ width: '100%', height: 22, fontSize: 11, fontWeight: 700, borderRadius: 4, border: '1px solid var(--border)', padding: '0 4px', background: 'var(--surface)', color: 'var(--text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 9, color: 'var(--text-faint)', display: 'block' }}>Tinggi (px):</label>
                  <input
                    type="number"
                    value={Math.round(activeSelectedLandmark.box_height)}
                    onChange={e => handleUpdateSelectedLandmark({ box_height: Math.max(40, Number(e.target.value) || 40) })}
                    style={{ width: '100%', height: 22, fontSize: 11, fontWeight: 700, borderRadius: 4, border: '1px solid var(--border)', padding: '0 4px', background: 'var(--surface)', color: 'var(--text-main)' }}
                  />
                </div>
              </div>

              {/* Kolom 2: Rotasi & Orientasi Denah (Slider Berada di Tengah: -180° s/d +180°) */}
              <div style={{
                background: 'var(--surface-hover)',
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 5
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-faint)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <RotateCw size={10} /> Kemiringan / Rotasi:
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="number"
                      min={-180}
                      max={180}
                      value={toCenterAngle(activeSelectedLandmark.rotation || 0)}
                      onChange={e => handleSetExactLandmarkRotation(Number(e.target.value) || 0)}
                      style={{ width: 44, height: 20, fontSize: 11, fontWeight: 800, textAlign: 'center', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-main)', padding: '0 2px' }}
                      title="Sudut rotasi (-180° s/d +180°)"
                    />
                    <span style={{ fontSize: 10, fontWeight: 800, color: activeSelectedLandmark.type === 'compass' ? '#dc2626' : 'var(--brand)' }}>
                      ° {getCompassHeading(activeSelectedLandmark.rotation || 0)}
                    </span>
                  </div>
                </div>

                {/* Slider Container with Center Zero Indicator */}
                <div style={{ position: 'relative', width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8.5, color: 'var(--text-faint)', padding: '0 2px' }}>
                    <span>⟲ Kiri (-180°)</span>
                    <span style={{ fontWeight: 800, color: (toCenterAngle(activeSelectedLandmark.rotation || 0) === 0) ? 'var(--brand)' : 'var(--text-faint)' }}>
                      ▲ 0° (Tengah)
                    </span>
                    <span>Kanan (+180°) ⟳</span>
                  </div>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    {/* Garis penanda titik tengah 0° */}
                    <div style={{
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: 2,
                      height: 12,
                      background: 'var(--border)',
                      pointerEvents: 'none',
                      zIndex: 1
                    }} />
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      step="1"
                      value={toCenterAngle(activeSelectedLandmark.rotation || 0)}
                      onChange={e => handleSetExactLandmarkRotation(Number(e.target.value))}
                      style={{
                        width: '100%',
                        accentColor: activeSelectedLandmark.type === 'compass' ? '#ef4444' : 'var(--brand)',
                        height: 5,
                        cursor: 'pointer',
                        position: 'relative',
                        zIndex: 2
                      }}
                      title={`Geser kiri untuk memutar berlawanan jarum jam, kanan searah jarum jam (Saat ini: ${toCenterAngle(activeSelectedLandmark.rotation || 0)}°)`}
                    />
                  </div>
                </div>

                {/* Preset Tombol Cepat */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <button onClick={() => handleSetExactLandmarkRotation(-90)} className={`erp-btn ${toCenterAngle(activeSelectedLandmark.rotation || 0) === -90 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Putar Kiri 90°">-90°</button>
                  <button onClick={() => handleSetExactLandmarkRotation(-45)} className={`erp-btn ${toCenterAngle(activeSelectedLandmark.rotation || 0) === -45 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Putar Kiri 45°">-45°</button>
                  <button onClick={() => handleSetExactLandmarkRotation(-15)} className={`erp-btn ${toCenterAngle(activeSelectedLandmark.rotation || 0) === -15 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Putar Kiri 15°">-15°</button>
                  <button onClick={() => handleSetExactLandmarkRotation(0)} className={`erp-btn ${toCenterAngle(activeSelectedLandmark.rotation || 0) === 0 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 6px', fontSize: 9, fontWeight: 800 }} title="Lurus / Netral 0°">0° Tengah</button>
                  <button onClick={() => handleSetExactLandmarkRotation(15)} className={`erp-btn ${toCenterAngle(activeSelectedLandmark.rotation || 0) === 15 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Putar Kanan 15°">+15°</button>
                  <button onClick={() => handleSetExactLandmarkRotation(45)} className={`erp-btn ${toCenterAngle(activeSelectedLandmark.rotation || 0) === 45 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Putar Kanan 45°">+45°</button>
                  <button onClick={() => handleSetExactLandmarkRotation(90)} className={`erp-btn ${toCenterAngle(activeSelectedLandmark.rotation || 0) === 90 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Putar Kanan 90°">+90°</button>
                  {activeSelectedLandmark.type === 'compass' && (
                    <button onClick={() => handleSetExactLandmarkRotation(295)} className={`erp-btn ${activeSelectedLandmark.rotation === 295 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9, color: '#16a34a', fontWeight: 800 }} title="Arah Kiblat Indonesia (~295° NW)">
                      295° Kiblat
                    </button>
                  )}
                </div>
              </div>

              {/* Kolom 3: Info Khusus Elemen */}
              <div style={{
                background: 'var(--surface-hover)',
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 4
              }}>
                <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-faint)', textTransform: 'uppercase' }}>
                  🏛️ Properti Elemen
                </span>
                <div style={{ fontSize: 10, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>Tipe: <b>{activeSelectedLandmark.type}</b></span>
                  {activeSelectedLandmark.type === 'compass' && (
                    <span style={{ color: '#ef4444', fontWeight: 700 }}>Patokan Denah</span>
                  )}
                </div>
                <div style={{ fontSize: 9.5, color: 'var(--text-faint)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {activeSelectedLandmark.type === 'compass' ? 'Jarum merah selalu menunjuk Utara sesuai derajat' : 'Dapat diubah skala & diputar bebas di kanvas'}
                </div>
              </div>

              {/* Kolom 4: Aksi Cepat Elemen */}
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}>
                <button
                  type="button"
                  onClick={() => {
                    const catalogItem = LANDMARK_CATALOG.find(c => c.type === activeSelectedLandmark.type);
                    if (catalogItem) {
                      handleUpdateSelectedLandmark({ box_width: catalogItem.defaultWidth, box_height: catalogItem.defaultHeight });
                    }
                  }}
                  className="erp-btn erp-btn-secondary"
                  style={{ height: 26, fontSize: 10.5, width: '100%' }}
                >
                  Ukuran Katalog Default
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateSelectedLandmark({ rotation: 0 })}
                  className="erp-btn erp-btn-secondary"
                  style={{ height: 26, fontSize: 10.5, width: '100%' }}
                >
                  Luruskan Sudut (0°)
                </button>
              </div>
            </div>
          </div>
        ) : activeSelectedRoom ? (
          /* ────────────────────────────────────────────────────────── */
          /* ROOM DETAIL BOX                                            */
          /* ────────────────────────────────────────────────────────── */
          <div style={{
            background: 'var(--surface)',
            borderTop: '2px solid var(--border)',
            boxShadow: '0 -6px 20px rgba(0,0,0,0.08)',
            padding: '10px 18px',
            zIndex: 30,
            flexShrink: 0
          }}>
            {/* Top Row: Room Header & Actions */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
              paddingBottom: 6,
              borderBottom: '1px solid var(--border)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 6,
                  background: getRoomVisualTheme(activeSelectedRoom).bg,
                  border: `1.5px solid ${getRoomVisualTheme(activeSelectedRoom).border}`,
                  color: getRoomVisualTheme(activeSelectedRoom).color,
                  fontSize: 13,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {activeSelectedRoom.room_number}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-main)' }}>
                    Kamar {activeSelectedRoom.room_number}
                  </span>
                  <span style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 4,
                    background: getRoomVisualTheme(activeSelectedRoom).bg,
                    border: `1px solid ${getRoomVisualTheme(activeSelectedRoom).border}`,
                    color: getRoomVisualTheme(activeSelectedRoom).color,
                    textTransform: 'uppercase'
                  }}>
                    {getRoomVisualTheme(activeSelectedRoom).tag}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    Tipe: <b>{activeSelectedRoom.room_type_name || 'Standard Room'}</b> • Lantai {activeSelectedRoom.floor_name || activeSelectedRoom.floor_number || 1}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => handleOpenRoomConfig(activeSelectedRoom)}
                  className="erp-btn erp-btn-secondary"
                  style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'flex', alignItems: 'center', gap: 4 }}
                  title="Buka Form Edit Detail Kamar Lengkap"
                >
                  <Edit3 size={12} />
                  <span>Detail Kamar</span>
                </button>
                <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
                <button
                  type="button"
                  onClick={() => setSelectedRoomId(null)}
                  className="erp-btn erp-btn-secondary"
                  style={{ height: 26, width: 26, padding: 0 }}
                  title="Tutup Panel Kamar"
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            {/* Bottom Row: Coordinates, Dimensions & Rotation */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.4fr 1.2fr 1fr', gap: 12, alignItems: 'center' }}>
              {/* Kolom 1: Koordinat & Ukuran */}
              <div style={{
                background: 'var(--surface-hover)',
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid var(--border)',
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 6
              }}>
                <div>
                  <label style={{ fontSize: 9, color: 'var(--text-faint)', display: 'block' }}>Pos X (px):</label>
                  <input
                    type="number"
                    value={Math.round(activeSelectedRoom.pos_left || 0)}
                    onChange={e => handleUpdateSelectedRoom({ pos_left: Number(e.target.value) || 0 })}
                    style={{ width: '100%', height: 22, fontSize: 11, fontWeight: 700, borderRadius: 4, border: '1px solid var(--border)', padding: '0 4px', background: 'var(--surface)', color: 'var(--text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 9, color: 'var(--text-faint)', display: 'block' }}>Pos Y (px):</label>
                  <input
                    type="number"
                    value={Math.round(activeSelectedRoom.pos_top || 0)}
                    onChange={e => handleUpdateSelectedRoom({ pos_top: Number(e.target.value) || 0 })}
                    style={{ width: '100%', height: 22, fontSize: 11, fontWeight: 700, borderRadius: 4, border: '1px solid var(--border)', padding: '0 4px', background: 'var(--surface)', color: 'var(--text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 9, color: 'var(--text-faint)', display: 'block' }}>Lebar (px):</label>
                  <input
                    type="number"
                    value={Math.round(activeSelectedRoom.box_width || 130)}
                    onChange={e => handleUpdateSelectedRoom({ box_width: Math.max(70, Number(e.target.value) || 70) })}
                    style={{ width: '100%', height: 22, fontSize: 11, fontWeight: 700, borderRadius: 4, border: '1px solid var(--border)', padding: '0 4px', background: 'var(--surface)', color: 'var(--text-main)' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 9, color: 'var(--text-faint)', display: 'block' }}>Tinggi (px):</label>
                  <input
                    type="number"
                    value={Math.round(activeSelectedRoom.box_height || 90)}
                    onChange={e => handleUpdateSelectedRoom({ box_height: Math.max(50, Number(e.target.value) || 50) })}
                    style={{ width: '100%', height: 22, fontSize: 11, fontWeight: 700, borderRadius: 4, border: '1px solid var(--border)', padding: '0 4px', background: 'var(--surface)', color: 'var(--text-main)' }}
                  />
                </div>
              </div>

              {/* Kolom 2: Rotasi / Kemiringan (Slider Berada di Tengah: -180° s/d +180°) */}
              <div style={{
                background: 'var(--surface-hover)',
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 5
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-faint)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <RotateCw size={10} /> Kemiringan:
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="number"
                      min={-180}
                      max={180}
                      value={toCenterAngle(activeSelectedRoom.rotation || 0)}
                      onChange={e => handleSetExactRotation(Number(e.target.value) || 0)}
                      style={{ width: 44, height: 20, fontSize: 11, fontWeight: 800, textAlign: 'center', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-main)', padding: '0 2px' }}
                      title="Sudut kemiringan (-180° s/d +180°)"
                    />
                    <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--brand)' }}>
                      ° {getCompassHeading(activeSelectedRoom.rotation || 0)}
                    </span>
                  </div>
                </div>

                {/* Slider Container with Center Zero Indicator */}
                <div style={{ position: 'relative', width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8.5, color: 'var(--text-faint)', padding: '0 2px' }}>
                    <span>⟲ Kiri (-180°)</span>
                    <span style={{ fontWeight: 800, color: (toCenterAngle(activeSelectedRoom.rotation || 0) === 0) ? 'var(--brand)' : 'var(--text-faint)' }}>
                      ▲ 0° (Tengah)
                    </span>
                    <span>Kanan (+180°) ⟳</span>
                  </div>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    {/* Garis penanda titik tengah 0° */}
                    <div style={{
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: 2,
                      height: 12,
                      background: 'var(--border)',
                      pointerEvents: 'none',
                      zIndex: 1
                    }} />
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      step="1"
                      value={toCenterAngle(activeSelectedRoom.rotation || 0)}
                      onChange={e => handleSetExactRotation(Number(e.target.value))}
                      style={{
                        width: '100%',
                        accentColor: 'var(--brand)',
                        height: 5,
                        cursor: 'pointer',
                        position: 'relative',
                        zIndex: 2
                      }}
                      title={`Geser kiri untuk memiringkan berlawanan arah jarum jam, kanan searah jarum jam (Saat ini: ${toCenterAngle(activeSelectedRoom.rotation || 0)}°)`}
                    />
                  </div>
                </div>

                {/* Preset Tombol Cepat */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <button onClick={() => handleSetExactRotation(-90)} className={`erp-btn ${toCenterAngle(activeSelectedRoom.rotation || 0) === -90 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Miringkan Kiri 90°">-90°</button>
                  <button onClick={() => handleSetExactRotation(-45)} className={`erp-btn ${toCenterAngle(activeSelectedRoom.rotation || 0) === -45 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Miringkan Kiri 45°">-45°</button>
                  <button onClick={() => handleSetExactRotation(-15)} className={`erp-btn ${toCenterAngle(activeSelectedRoom.rotation || 0) === -15 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Miringkan Kiri 15°">-15°</button>
                  <button onClick={() => handleSetExactRotation(0)} className={`erp-btn ${toCenterAngle(activeSelectedRoom.rotation || 0) === 0 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 6px', fontSize: 9, fontWeight: 800 }} title="Lurus / Netral 0°">0° Tengah</button>
                  <button onClick={() => handleSetExactRotation(15)} className={`erp-btn ${toCenterAngle(activeSelectedRoom.rotation || 0) === 15 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Miringkan Kanan 15°">+15°</button>
                  <button onClick={() => handleSetExactRotation(45)} className={`erp-btn ${toCenterAngle(activeSelectedRoom.rotation || 0) === 45 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Miringkan Kanan 45°">+45°</button>
                  <button onClick={() => handleSetExactRotation(90)} className={`erp-btn ${toCenterAngle(activeSelectedRoom.rotation || 0) === 90 ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ height: 20, padding: '0 4px', fontSize: 9 }} title="Miringkan Kanan 90°">+90°</button>
                </div>
              </div>

              {/* Kolom 3: Status Housekeeping & Front Desk */}
              <div style={{
                background: 'var(--surface-hover)',
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid var(--border)',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                alignItems: 'center'
              }}>
                <div>
                  <label style={{ fontSize: 9, color: 'var(--text-faint)', display: 'block' }}>Housekeeping:</label>
                  <select
                    value={activeSelectedRoom.housekeeping_status}
                    onChange={e => handleUpdateSelectedRoom({ housekeeping_status: e.target.value })}
                    style={{ width: '100%', height: 22, fontSize: 10, borderRadius: 4, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-main)' }}
                  >
                    <option value="clean">Clean</option>
                    <option value="dirty">Dirty</option>
                    <option value="inspected">Inspected</option>
                    <option value="touch_up">Touch Up</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 9, color: 'var(--text-faint)', display: 'block' }}>Front Desk:</label>
                  <select
                    value={activeSelectedRoom.front_desk_status}
                    onChange={e => handleUpdateSelectedRoom({ front_desk_status: e.target.value })}
                    style={{ width: '100%', height: 22, fontSize: 10, borderRadius: 4, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-main)' }}
                  >
                    <option value="vacant">Vacant</option>
                    <option value="occupied">Occupied</option>
                    <option value="reserved">Reserved</option>
                    <option value="out_of_order">OOO</option>
                  </select>
                </div>
              </div>

              {/* Kolom 4: Tombol Aksi Cepat Kamar */}
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}>
                <button
                  type="button"
                  onClick={() => handleUpdateSelectedRoom({ box_width: 130, box_height: 90 })}
                  className="erp-btn erp-btn-secondary"
                  style={{ height: 26, fontSize: 10.5, width: '100%' }}
                >
                  Ukuran Standar (130×90)
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateSelectedRoom({ rotation: 0 })}
                  className="erp-btn erp-btn-secondary"
                  style={{ height: 26, fontSize: 10.5, width: '100%' }}
                >
                  Luruskan Sudut (0°)
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ────────────────────────────────────────────────────────── */
          /* EMPTY STATE (BELUM ADA KAMAR / ELEMEN TERPILIH)           */
          /* ────────────────────────────────────────────────────────── */
          <div style={{
            background: 'var(--surface)',
            borderTop: '2px solid var(--border)',
            boxShadow: '0 -4px 16px rgba(0,0,0,0.06)',
            padding: '8px 18px',
            zIndex: 30,
            flexShrink: 0,
            position: 'relative'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Info size={14} style={{ color: 'var(--brand)' }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                  Panel Pengaturan Denah
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
                  — Pilih kamar atau elemen denah dari dropdown filter atau klik langsung pada objek di kanvas
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11 }}>
                <span style={{ color: '#10b981', fontWeight: 600 }}>● Ready: {activeFloorRooms.filter(r => r.housekeeping_status === 'clean' || r.housekeeping_status === 'inspected').length}</span>
                <span style={{ color: '#3b82f6', fontWeight: 600 }}>● Terisi: {activeFloorRooms.filter(r => r.front_desk_status === 'occupied').length}</span>
                <span style={{ color: '#ef4444', fontWeight: 600 }}>● Kotor: {activeFloorRooms.filter(r => r.housekeeping_status === 'dirty').length}</span>
                <span style={{ color: '#f59e0b', fontWeight: 600 }}>● OOO: {activeFloorRooms.filter(r => r.front_desk_status === 'out_of_order').length}</span>
              </div>
            </div>

            {/* Quick Pickers: Select2 Dropdowns for Rooms and Floor Elements */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative' }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-faint)', whiteSpace: 'nowrap' }}>
                Pilih Objek:
              </span>

              {/* ── SELECT2: PILIH KAMAR ── */}
              <div ref={roomPickerRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsRoomPickerOpen(v => !v);
                    setIsLandmarkPickerOpen(false);
                  }}
                  className="erp-btn erp-btn-secondary"
                  style={{
                    height: 28,
                    padding: '0 10px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: isRoomPickerOpen ? 'var(--surface-hover)' : undefined,
                    borderColor: isRoomPickerOpen ? 'var(--brand)' : undefined
                  }}
                  title="Buka dropdown pencarian kamar (Select2)"
                >
                  <BedDouble size={13} style={{ color: 'var(--brand)' }} />
                  <span>Kamar ({activeFloorRooms.length})</span>
                  <ChevronDown size={12} style={{ transform: isRoomPickerOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', opacity: 0.7 }} />
                </button>

                {isRoomPickerOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 'calc(100% + 8px)',
                      left: 0,
                      width: 320,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      boxShadow: '0 -10px 30px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.08)',
                      zIndex: 300,
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column'
                    }}
                  >
                    {/* Search Input */}
                    <div style={{
                      padding: '8px 10px',
                      background: 'var(--surface-hover)',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}>
                      <Search size={13} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
                      <input
                        autoFocus
                        type="text"
                        value={roomPickerSearch}
                        onChange={e => setRoomPickerSearch(e.target.value)}
                        placeholder="Cari nomor, tipe, status kamar..."
                        style={{
                          border: 'none',
                          background: 'transparent',
                          outline: 'none',
                          fontSize: 11,
                          width: '100%',
                          color: 'var(--text-main)'
                        }}
                      />
                      {roomPickerSearch && (
                        <button
                          type="button"
                          onClick={() => setRoomPickerSearch('')}
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, color: 'var(--text-faint)' }}
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>

                    {/* Results Counter */}
                    <div style={{
                      padding: '4px 10px',
                      fontSize: 9.5,
                      color: 'var(--text-faint)',
                      borderBottom: '1px solid var(--border)',
                      background: 'var(--surface)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span>Menampilkan {filteredRoomsForPicker.length} dari {activeFloorRooms.length} kamar</span>
                      {roomPickerSearch && <span style={{ color: 'var(--brand)', fontWeight: 600 }}>Filter aktif</span>}
                    </div>

                    {/* Scrollable Room List */}
                    <div style={{ maxHeight: 220, overflowY: 'auto', padding: '4px 6px' }}>
                      {filteredRoomsForPicker.length === 0 ? (
                        <div style={{ padding: '16px 12px', textAlign: 'center', color: 'var(--text-faint)', fontSize: 11 }}>
                          Tidak ada kamar yang cocok
                        </div>
                      ) : (
                        filteredRoomsForPicker.map(room => {
                          const theme = getRoomVisualTheme(room);
                          const isSelected = room.id === selectedRoomId;
                          return (
                            <div
                              key={room.id}
                              onClick={() => {
                                handleCenterCanvasOnRoom(room);
                                setSelectedRoomId(room.id);
                                setSelectedLandmarkId(null);
                                setIsRoomPickerOpen(false);
                                setRoomPickerSearch('');
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '6px 8px',
                                borderRadius: 6,
                                cursor: 'pointer',
                                background: isSelected ? 'var(--surface-hover)' : 'transparent',
                                transition: 'background 0.15s ease',
                                marginBottom: 2
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                              onMouseLeave={e => {
                                if (!isSelected) e.currentTarget.style.background = 'transparent';
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <div style={{
                                  padding: '2px 6px',
                                  borderRadius: 4,
                                  background: theme.bg,
                                  color: theme.color,
                                  border: `1px solid ${theme.border}`,
                                  fontSize: 11,
                                  fontWeight: 800
                                }}>
                                  {room.room_number}
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>
                                    {room.room_type_name || 'Standard Room'}
                                  </span>
                                  <span style={{ fontSize: 9.5, color: 'var(--text-faint)' }}>
                                    X: {room.pos_left ?? 0} • Y: {room.pos_top ?? 0}
                                  </span>
                                </div>
                              </div>
                              <div style={{
                                fontSize: 9,
                                fontWeight: 700,
                                padding: '2px 6px',
                                borderRadius: 4,
                                background: theme.bg,
                                color: theme.color,
                                textTransform: 'uppercase'
                              }}>
                                {theme.tag}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* ── SELECT2: PILIH ELEMEN DENAH ── */}
              <div ref={landmarkPickerRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsLandmarkPickerOpen(v => !v);
                    setIsRoomPickerOpen(false);
                  }}
                  className="erp-btn erp-btn-secondary"
                  style={{
                    height: 28,
                    padding: '0 10px',
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: isLandmarkPickerOpen ? 'var(--surface-hover)' : undefined,
                    borderColor: isLandmarkPickerOpen ? '#8b5cf6' : undefined,
                    opacity: activeFloorLandmarks.length === 0 ? 0.6 : 1
                  }}
                  title={activeFloorLandmarks.length === 0 ? 'Belum ada elemen denah di lantai ini' : 'Buka dropdown elemen denah (Select2)'}
                >
                  <Compass size={13} style={{ color: '#8b5cf6' }} />
                  <span>Elemen Denah ({activeFloorLandmarks.length})</span>
                  <ChevronDown size={12} style={{ transform: isLandmarkPickerOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', opacity: 0.7 }} />
                </button>

                {isLandmarkPickerOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 'calc(100% + 8px)',
                      left: 0,
                      width: 320,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      boxShadow: '0 -10px 30px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.08)',
                      zIndex: 300,
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column'
                    }}
                  >
                    {/* Search Input */}
                    <div style={{
                      padding: '8px 10px',
                      background: 'var(--surface-hover)',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}>
                      <Search size={13} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
                      <input
                        autoFocus
                        type="text"
                        value={landmarkPickerSearch}
                        onChange={e => setLandmarkPickerSearch(e.target.value)}
                        placeholder="Cari elemen denah..."
                        style={{
                          border: 'none',
                          background: 'transparent',
                          outline: 'none',
                          fontSize: 11,
                          width: '100%',
                          color: 'var(--text-main)'
                        }}
                      />
                      {landmarkPickerSearch && (
                        <button
                          type="button"
                          onClick={() => setLandmarkPickerSearch('')}
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, color: 'var(--text-faint)' }}
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>

                    {/* Results Counter */}
                    <div style={{
                      padding: '4px 10px',
                      fontSize: 9.5,
                      color: 'var(--text-faint)',
                      borderBottom: '1px solid var(--border)',
                      background: 'var(--surface)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span>Menampilkan {filteredLandmarksForPicker.length} dari {activeFloorLandmarks.length} elemen</span>
                      {landmarkPickerSearch && <span style={{ color: '#8b5cf6', fontWeight: 600 }}>Filter aktif</span>}
                    </div>

                    {/* Scrollable Landmark List */}
                    <div style={{ maxHeight: 220, overflowY: 'auto', padding: '4px 6px' }}>
                      {filteredLandmarksForPicker.length === 0 ? (
                        <div style={{ padding: '16px 12px', textAlign: 'center', color: 'var(--text-faint)', fontSize: 11 }}>
                          {activeFloorLandmarks.length === 0 ? 'Belum ada elemen denah di lantai ini' : 'Tidak ada elemen yang cocok'}
                        </div>
                      ) : (
                        filteredLandmarksForPicker.map(l => {
                          const catalogItem = (landmarkCatalog || LANDMARK_CATALOG).find(c => c.type === l.type);
                          const isSelected = l.id === selectedLandmarkId;
                          return (
                            <div
                              key={l.id}
                              onClick={() => {
                                setSelectedLandmarkId(l.id);
                                setSelectedRoomId(null);
                                setPan({
                                  x: Math.round(300 - l.pos_left * zoom),
                                  y: Math.round(200 - l.pos_top * zoom)
                                });
                                setIsLandmarkPickerOpen(false);
                                setLandmarkPickerSearch('');
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '6px 8px',
                                borderRadius: 6,
                                cursor: 'pointer',
                                background: isSelected ? 'var(--surface-hover)' : 'transparent',
                                transition: 'background 0.15s ease',
                                marginBottom: 2
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
                              onMouseLeave={e => {
                                if (!isSelected) e.currentTarget.style.background = 'transparent';
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 16 }}>{catalogItem?.icon || '🏛️'}</span>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ fontSize: 11, fontWeight: 700, color: l.type === 'compass' ? '#ef4444' : 'var(--text-main)' }}>
                                    {l.label}
                                  </span>
                                  <span style={{ fontSize: 9.5, color: 'var(--text-faint)' }}>
                                    Tipe: {l.type} • X: {l.pos_left} Y: {l.pos_top}
                                  </span>
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                {l.rotation ? (
                                  <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--brand)', background: 'var(--surface-hover)', padding: '1px 5px', borderRadius: 3 }}>
                                    {l.rotation}°
                                  </span>
                                ) : null}
                                {l.type === 'compass' && (
                                  <span style={{ fontSize: 8.5, fontWeight: 800, color: '#b91c1c', background: '#fee2e2', padding: '1px 5px', borderRadius: 3 }}>
                                    KOMPAS
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* 3. MODAL EDIT ROOM DETAIL                                  */}
      {/* ══════════════════════════════════════════════════════════ */}
      {isEditModalOpen && selectedRoomForModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999
        }}>
          <div style={{
            width: 480,
            maxWidth: '90vw',
            background: 'var(--surface)',
            borderRadius: 12,
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-md)',
            overflow: 'hidden'
          }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Edit3 size={16} style={{ color: 'var(--brand)' }} />
                <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-main)' }}>
                  Pengaturan Kamar {selectedRoomForModal.room_number}
                </span>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRoomModal} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', display: 'block', marginBottom: 4 }}>No. Kamar</label>
                  <input
                    className="erp-input"
                    value={editForm.room_number || ''}
                    onChange={e => setEditForm({ ...editForm, room_number: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', display: 'block', marginBottom: 4 }}>Tipe Kamar</label>
                  <select
                    className="erp-select"
                    value={editForm.room_type_id || ''}
                    onChange={e => setEditForm({ ...editForm, room_type_id: e.target.value })}
                  >
                    {roomTypes.map(rt => (
                      <option key={rt.id} value={rt.id}>{rt.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', display: 'block', marginBottom: 4 }}>Status Front Desk</label>
                  <select
                    className="erp-select"
                    value={editForm.front_desk_status || 'vacant'}
                    onChange={e => setEditForm({ ...editForm, front_desk_status: e.target.value })}
                  >
                    <option value="vacant">Vacant (Kosong)</option>
                    <option value="occupied">Occupied (Terisi)</option>
                    <option value="reserved">Reserved (Dipesan)</option>
                    <option value="out_of_order">Out of Order (OOO)</option>
                    <option value="out_of_service">Out of Service</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', display: 'block', marginBottom: 4 }}>Status Housekeeping</label>
                  <select
                    className="erp-select"
                    value={editForm.housekeeping_status || 'clean'}
                    onChange={e => setEditForm({ ...editForm, housekeeping_status: e.target.value })}
                  >
                    <option value="clean">Clean (Bersih)</option>
                    <option value="inspected">Inspected (Siap Jual)</option>
                    <option value="dirty">Dirty (Kotor)</option>
                    <option value="touch_up">Touch Up</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', display: 'block', marginBottom: 4 }}>Tipe Bed</label>
                  <input
                    className="erp-input"
                    value={editForm.bed_type || ''}
                    onChange={e => setEditForm({ ...editForm, bed_type: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', display: 'block', marginBottom: 4 }}>Kapasitas Maksimal</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={editForm.max_occupancy || 2}
                    onChange={e => setEditForm({ ...editForm, max_occupancy: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-faint)', display: 'block', marginBottom: 4 }}>Catatan / Notes</label>
                <textarea
                  className="erp-input"
                  rows={2}
                  value={editForm.notes || ''}
                  onChange={e => setEditForm({ ...editForm, notes: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                <button
                  type="button"
                  className="erp-btn erp-btn-secondary"
                  onClick={() => setIsEditModalOpen(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingRoomEdit}
                  className="erp-btn erp-btn-primary"
                >
                  {savingRoomEdit ? 'Menyimpan...' : 'Simpan Detail'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Toast Notification ──────────────────────────────────────────── */}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          padding: '10px 16px',
          borderRadius: 8,
          fontSize: 12.5,
          fontWeight: 600,
          background: toast.ok ? '#10b981' : '#ef4444',
          color: '#ffffff',
          boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
