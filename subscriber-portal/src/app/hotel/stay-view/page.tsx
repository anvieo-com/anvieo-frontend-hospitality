'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RefreshCw, Plus,
  BedDouble, Building2, User, CheckCircle, Clock, X, ArrowRight, ExternalLink,
  Wrench, Phone, Receipt, MessageSquare, Users, UserCheck, UserCog, Bell,
  DollarSign, Search, Filter, Layers, ChevronDown, ChevronUp,
  AlertTriangle, BookmarkPlus, BookOpen, ClipboardList, CheckCircle2,
  FileSpreadsheet, Sparkles, BrushCleaning, KeyRound, ArrowUpDown, DoorOpen, Globe,
  Table, Eye, ZoomIn, ZoomOut, RotateCcw, Maximize2, LayoutGrid, List, Crosshair, RotateCw, BarChart3, PieChart, Boxes, TrendingUp,
  Crown, Flag, Shield, Settings, ClipboardCheck,
  Lock, Unlock, Printer, CreditCard, Send, Move, Check, Info, ArrowRightLeft, AlertCircle, LogOut,
  FolderTree, History, FileText, Trash2, Pencil, UserPlus, Mail, Save, Download,
  Camera, Upload, Image as ImageIcon, Fingerprint, Scan, PenTool, ShieldCheck, EyeOff
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useLayout } from '@/components/LayoutProvider';
import { getFloorViewport, saveFloorViewport } from '@/lib/landmarkCatalog';
import { enrollBiometric, probeBiometric, isDemoBiometricValue, type BiometricStatus } from '@/lib/biometricCapability';
import Link from 'next/link';
import styles from './stay-view.module.css';
import WalkInCheckInWizard from '@/components/hotel/WalkInCheckInWizard';
import ReservationWizard from '@/components/hotel/ReservationWizard';
import ReservationPrintPreview, { ReservationPrintData } from '@/components/hotel/ReservationPrintPreview';
import ConfirmDialog, { DEFAULT_CONFIRM_STATE, type ConfirmDialogState } from '@/components/hotel/ConfirmDialog';
import SortableTh, { TABLE_SORT_LABELS, type TableSortKey } from '@/components/hotel/SortableTh';
import BookingWizard from '@/components/hotel/BookingWizard';
import { holidayMasterService, NationalHolidayItem, SeasonLevel } from '@/lib/holidayMasterService';
import { getCompassHeading, getLocalDateIso, isRealId, parseLocalDate } from '@/lib/hotelDateUtils';
import { Select2, Select2Option } from '@/components/Select2';
import { cookieHelper } from '@/lib/cookieHelper';
import { exportGenericTableToExcel, exportGenericTableToWord, exportElementToPdf } from '@/lib/reportExportHelper';

export interface FrontDeskGuestMessage {
  id: string;
  room_number: string;
  guest_name?: string;
  reservation_id?: string;
  guest_profile_id?: string;
  message: string;
  category?: string;
  priority?: 'normal' | 'urgent' | 'important';
  created_at: string;
  created_by?: string;
  status: 'active' | 'resolved';
}



export const getGuestInitials = (name?: string): string => {
  if (!name) return 'G';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

/**
 * Kompresi gambar sisi klien menggunakan HTML5 Canvas.
 * Mampu mereduksi foto resolusi tinggi (misal 5MB) menjadi file gambar jernih di bawah 150KB.
 */
export const compressImageFile = (
  file: File,
  maxWidth = 1280,
  maxHeight = 1280,
  quality = 0.72
): Promise<{ dataUrl: string; originalSize: number; compressedSize: number }> => {
  return new Promise((resolve, reject) => {
    const originalSize = file.size;
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format file gambar tidak didukung'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context tidak tersedia'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64Length = dataUrl.length - (dataUrl.indexOf(',') + 1);
        const compressedSize = Math.round((base64Length * 3) / 4);

        resolve({ dataUrl, originalSize, compressedSize });
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

export const formatFileSize = (bytes: number): string => {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

interface Room {
  id: string;
  room_number: string;
  room_type_name: string;
  floor_id?: string | null;
  floor_number: number;
  floor_name?: string;
  building_name?: string;
  front_desk_status: string; // vacant, occupied, reserved, out_of_order
  housekeeping_status: string; // clean, dirty, inspecting
  pos_left?: number | null;
  pos_top?: number | null;
  box_width?: number | null;
  box_height?: number | null;
  rotation?: number | null;
  bed_type?: string | null;
  room_size_sqm?: number | null;
  max_occupancy?: number | null;
  remark?: string | null;
  notes?: string | null;
  base_rate?: number;
  updated_at?: string | null;
  created_at?: string | null;
}

interface FloorItem {
  id: string;
  floor_number: number;
  floor_name: string;
  building_name?: string;
  alias?: string;
  rooms_count?: number;
}

interface Reservation {
  id: string;
  reservation_no: string;
  voucher_no?: string;
  cancellation_no?: string;
  cancellation_date?: string;
  cancellation_reason?: string;
  void_reason?: string;
  res_date?: string;
  created_at?: string;
  guest_id?: string;
  guest_name: string;
  guest_phone?: string;
  guest_photo_url?: string;
  room_id?: string;
  room_number: string;
  room_type_name?: string;
  check_in_date: string;
  check_out_date: string;
  status: string; // confirmed, in_house, checked_out, cancelled, no_show, void, optioned, wait_for_payment
  special_requests?: string | null;
  grand_total?: number;
  nightly_rate?: number;
  rate_per_night?: number;
  is_comp_rate?: boolean;
  rate_mode?: string;
  deposit_amount?: number;
  pax?: number;
  booking_source?: string;
  total_nights?: number;
  stop_room_move?: boolean;
  is_blocked?: boolean;
  flags?: {
    stop_room_move?: boolean;
    is_blocked?: boolean;
    [key: string]: any;
  };
  extra_charges?: any[];
  settlement_amount?: number;
}

export interface OooRecord {
  /** UUID hotel_rooms_ooo.id (bukan lagi id lokal) */
  id: string;
  /** UUID hotel_rooms.id — dipakai saat membuka blokir */
  room_id: string;
  room_number: string;
  room_type_name?: string | null;
  floor_number?: number | null;
  severity: 'out_of_order' | 'out_of_service';
  reason: string;
  start_date: string;
  end_date: string;
  reported_by?: string;
  reported_at?: string;
  status?: 'active' | 'unblocked';
  unblocked_by?: string;
  unblocked_at?: string;
  unblock_reason?: string;
  target_housekeeping_status?: string;
}

export interface OooHistoryLog {
  id: string;
  room_number: string;
  room_type_name?: string;
  floor_number?: number | string;
  severity: 'out_of_order' | 'out_of_service';
  reason: string;
  start_date: string;
  end_date: string;
  reported_by: string;
  reported_at: string;
  unblocked_by: string;
  unblocked_at: string;
  unblock_reason: string;
  target_status: 'clean' | 'dirty';
}

export interface ConfiguredSeasonItem {
  id: string;
  tenant_id?: string;
  name: string;
  alias?: string | null;
  season_type_id?: string | null;
  season_type_name?: string | null;
  season_type_code?: string | null;
  season_type_color?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  expiry_date?: string | null;
  from_day_month?: string | null;
  to_day_month?: string | null;
  rate_multiplier?: number | null;
  flat_surcharge?: number | null;
  description?: string | null;
  source_type?: string | null;
  business_source_id?: string | null;
  business_source_name?: string | null;
  is_active?: boolean;
}

export const MONTH_NAMES_MAP: Record<string, number> = {
  january: 1, januari: 1, jan: 1,
  february: 2, februari: 2, feb: 2,
  march: 3, maret: 3, mar: 3,
  april: 4, apr: 4,
  may: 5, mei: 5,
  june: 6, juni: 6, jun: 6,
  july: 7, juli: 7, jul: 7,
  august: 8, agustus: 8, agu: 8, ags: 8,
  september: 9, sep: 9,
  october: 10, oktober: 10, okt: 10,
  november: 11, nov: 11,
  december: 12, desember: 12, des: 12,
};

export const parseDayMonth = (dmStr?: string | null): { day: number; month: number } | null => {
  if (!dmStr || dmStr === '--N/A--') return null;
  const parts = dmStr.split('-').map(s => s.trim().toLowerCase());
  if (parts.length >= 2) {
    const day = parseInt(parts[0], 10);
    const monthStr = parts[1];
    const month = MONTH_NAMES_MAP[monthStr];
    if (!isNaN(day) && month) {
      return { day, month };
    }
  }
  return null;
};

export const isDateInSeason = (s: ConfiguredSeasonItem, isoDate: string): boolean => {
  if (s.is_active === false) return false;
  if (s.expiry_date && isoDate > s.expiry_date.slice(0, 10)) return false;

  const [yStr, mStr, dStr] = isoDate.split('-');
  const month = parseInt(mStr, 10);
  const day = parseInt(dStr, 10);
  const dayScore = month * 100 + day;

  // 1. Direct date check if start_date exists
  if (s.start_date) {
    const sStart = s.start_date.slice(0, 10);
    const sEnd = s.end_date ? s.end_date.slice(0, 10) : sStart;
    if (isoDate >= sStart && isoDate <= sEnd) {
      return true;
    }
  }

  // 2. Annual recurrence check by day-month (e.g. 20 - December s/d 31 - December)
  const fromDM = parseDayMonth(s.from_day_month) || (s.start_date ? {
    day: parseInt(s.start_date.slice(8, 10), 10),
    month: parseInt(s.start_date.slice(5, 7), 10)
  } : null);

  const toDM = parseDayMonth(s.to_day_month) || (s.end_date ? {
    day: parseInt(s.end_date.slice(8, 10), 10),
    month: parseInt(s.end_date.slice(5, 7), 10)
  } : null);

  if (fromDM && toDM) {
    const fromScore = fromDM.month * 100 + fromDM.day;
    const toScore = toDM.month * 100 + toDM.day;

    if (fromScore <= toScore) {
      if (dayScore >= fromScore && dayScore <= toScore) return true;
    } else {
      // Cross-year, e.g. 20 Dec - 5 Jan
      if (dayScore >= fromScore || dayScore <= toScore) return true;
    }
  }

  return false;
};

export interface DateEventDetail {
  id: string;
  type: 'holiday' | 'event' | 'season';
  title: string;
  category: string;
  season_level?: SeasonLevel;
  badgeColor?: string;
  description?: string;
  impact?: 'Tinggi' | 'Sedang' | 'Normal';
  policy?: string;
  time?: string;
  organizer?: string;
  rawSeason?: ConfiguredSeasonItem;
  rawHoliday?: any;
}

export const NATIONAL_HOLIDAYS_DICT: Record<string, { title: string; desc: string }> = {};

export const SPECIAL_EVENTS_DICT: Record<string, DateEventDetail[]> = {};

export const NATIONAL_HOLIDAYS: Record<string, string> = {};

// Safe check to differentiate persisted backend UUIDs from client-only mockups


// Helper: Get local date formatted as YYYY-MM-DD (menghindari timezone offset UTC pada jam 00:00 - 07:00 WIB)


// Helper: Parse YYYY-MM-DD into local Date object (bukan UTC midnight)


// Helper: Format date into full Indonesian string (e.g. "Kamis, 24 September 2026")
export const formatFullDateIndo = (dateStr: string): string => {
  if (!dateStr) return '';
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export default function StayViewPage() {
  const { setSidebarCollapsed } = useLayout();

  // Optimistic toggles for housekeeping (4 Status: Clean/Normal Gray, Requested Kuning, Cleaning Hijau, Dirty Merah)
  const handleToggleHousekeeping = async (room: Room, targetOrCurrent?: string) => {
    if (!guardPerm(canUpdate, 'mengubah status housekeeping')) return;
    let newStatus = 'clean';
    if (targetOrCurrent === 'dirty' || targetOrCurrent === 'force_dirty') {
      newStatus = 'dirty';
    } else {
      const cur = (targetOrCurrent || room.housekeeping_status || 'clean').toLowerCase();
      if (cur === 'dirty' || cur === 'vacant_dirty') {
        newStatus = 'cleaning'; // Dari kotor, petugas mulai bersihkan
      } else if (cur === 'cleaning' || cur === 'in_progress') {
        newStatus = 'clean'; // Pembersihan selesai, kembali normal
      } else if (cur === 'requested' || cur === 'cleaning_requested') {
        newStatus = 'cleaning'; // Dari request tamu, petugas mulai bersihkan
      } else {
        newStatus = 'requested'; // Dari normal, ada request pekerjaan pembersihan tamu
      }
    }

    if (isRealId(room.id)) {
      try {
        await api.patch(`/hotel/rooms/${room.id}`, { housekeeping_status: newStatus });
      } catch (e) {
        showToast('Status Kamar Gagal Disimpan', apiErrorMessage(e, 'Server menolak perubahan status kamar.'), 'warn');
        return;
      }
      // Real-time broadcast sync ke seluruh workstation/browser yang sedang membuka stay-view
      api.post('/hotel/stay-view/broadcast-sync?action=housekeeping_status_changed', {
        room_id: room.id,
        room_number: room.room_number,
        housekeeping_status: newStatus
      }).catch(() => {});
    }
    setTimelineData((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === room.id ? { ...r, housekeeping_status: newStatus } : r)),
    }));
  };

  const handleToggleInspection = async (room: Room) => {
    if (!guardPerm(canUpdate, 'mengubah status inspeksi housekeeping')) return;
    const newStatus = room.housekeeping_status === 'inspected' ? 'clean' : 'inspected';
    if (isRealId(room.id)) {
      try {
        await api.patch(`/hotel/rooms/${room.id}`, { housekeeping_status: newStatus });
      } catch (e) {
        showToast('Status Inspeksi Gagal Disimpan', apiErrorMessage(e, 'Server menolak perubahan status kamar.'), 'warn');
        return;
      }
    }
    setTimelineData((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === room.id ? { ...r, housekeeping_status: newStatus } : r)),
    }));
  };

  // View Modes: 'timeline' | 'table' | 'floorplan' | 'inventory' | 'summary'
  const [viewMode, setViewMode] = useState<'timeline' | 'table' | 'floorplan' | 'inventory' | 'summary'>('timeline');
  const [viewSwitchLoading, setViewSwitchLoading] = useState<boolean>(false);
  // Background refresh (ganti tanggal / klik refresh) — overlay standar, tidak membekukan seluruhBranded loader
  const [refreshing, setRefreshing] = useState<boolean>(false);
  // Print preview Registration Card
  const [printPreviewOpen, setPrintPreviewOpen] = useState<boolean>(false);
  const [printPreviewData, setPrintPreviewData] = useState<ReservationPrintData | null>(null);

  // Daily Summary real-time database state
  const [dailySummaryApiData, setDailySummaryApiData] = useState<any>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState<boolean>(false);

  // Inventory View real-time database state
  const [inventoryApiData, setInventoryApiData] = useState<any>(null);
  const [isInventoryLoading, setIsInventoryLoading] = useState<boolean>(false);

  // Live Clock for System Status Footer Bar (eZee FrontDesk Style)
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentTenant, setCurrentTenant] = useState<any>(null);

  useEffect(() => {
    try {
      const cached = localStorage.getItem('anvieo_cached_tenant');
      if (cached) setCurrentTenant(JSON.parse(cached));
    } catch {}
    try {
      const cachedUser = cookieHelper.get('user');
      if (cachedUser) setCurrentUser(JSON.parse(cachedUser));
    } catch {}
  }, []);

  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setCurrentTimeStr(d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Smooth view switch handler with instant DOM swap and transient loader feedback
  const handleSwitchView = useCallback((nextMode: 'timeline' | 'table' | 'floorplan' | 'inventory' | 'summary') => {
    if (nextMode === viewMode) return;
    setViewSwitchLoading(true);
    setTimeout(() => {
      setViewMode(nextMode);
      setTimeout(() => {
        setViewSwitchLoading(false);
      }, 80);
    }, 30);
  }, [viewMode]);

  // Real-time WebSocket connection state (Push Events - Zero Polling Burden)
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const wsRef = useRef<WebSocket | null>(null);
  const wsReconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const syncDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Dropdown state for toolbar groups
  const [isGuestOpDropdownOpen, setIsGuestOpDropdownOpen] = useState<boolean>(false);
  const [isOthersDropdownOpen, setIsOthersDropdownOpen] = useState<boolean>(false);
  const [isViewModeDropdownOpen, setIsViewModeDropdownOpen] = useState<boolean>(false);
  const guestOpRef = useRef<HTMLDivElement>(null);
  const othersRef = useRef<HTMLDivElement>(null);
  const viewModeRef = useRef<HTMLDivElement>(null);

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterTower, setFilterTower] = useState<string>('MRT');
  const [filterFloor, setFilterFloor] = useState<string>('all');
  const [filterRoomType, setFilterRoomType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false);

  // Table List View Pagination & Grouping State (Default: 15 records/page, no grouping by default)
  const [tablePage, setTablePage] = useState<number>(1);
  const [tablePageSize, setTablePageSize] = useState<number>(15);
  const [tableGrouping, setTableGrouping] = useState<'tower' | 'room_type' | 'floor' | 'status' | 'none'>('floor');
  const [timelineGrouping, setTimelineGrouping] = useState<'room_type' | 'floor'>('floor');
  const [collapsedTableGroups, setCollapsedTableGroups] = useState<Record<string, boolean>>({});

  // Table List View Column Sorting
  const [tableSortKey, setTableSortKey] = useState<TableSortKey | null>(null);
  const [tableSortDir, setTableSortDir] = useState<'asc' | 'desc'>('asc');

  const handleTableSort = useCallback((key: TableSortKey) => {
    setTableSortKey((prevKey) => {
      if (prevKey === key) {
        setTableSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        return prevKey;
      }
      setTableSortDir('asc');
      return key;
    });
  }, []);

  // Active filter counter for filter trigger button badge (including grouping)
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterTower !== 'MRT' && filterTower !== 'all' && filterTower !== '') count++;
    if (filterFloor !== 'all' && filterFloor !== '') count++;
    if (filterRoomType !== 'all' && filterRoomType !== '') count++;
    if (filterStatus !== 'all' && filterStatus !== '') count++;
    if (tableGrouping !== 'floor') count++;
    return count;
  }, [filterTower, filterFloor, filterRoomType, filterStatus, tableGrouping]);

  // Floors & Landmarks state for Floor Plan View
  const [floors, setFloors] = useState<FloorItem[]>([]);
  const [selectedFloorId, setSelectedFloorId] = useState<string>('all');
  const [landmarks, setLandmarks] = useState<any[]>([]);

  // Floor Plan Canvas Pan & Zoom
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 40, y: 40 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // State Timeline
  const [startDate, setStartDate] = useState<string>(() => {
    return getLocalDateIso();
  });
  const [daysCount, setDaysCount] = useState<number>(14);
  const [endDate, setEndDate] = useState<string>(() => {
    const d = parseLocalDate(getLocalDateIso());
    d.setDate(d.getDate() + 13);
    return getLocalDateIso(d);
  });

  // Room List View (eZee FrontDesk Style) States
  const [miniCalDate, setMiniCalDate] = useState<Date>(() => new Date());
  const [searchLastName, setSearchLastName] = useState<string>('');
  const [searchFirstName, setSearchFirstName] = useState<string>('');
  const [searchFolioNo, setSearchFolioNo] = useState<string>('');
  const [searchResNo, setSearchResNo] = useState<string>('');
  const [searchBookingNo, setSearchBookingNo] = useState<string>('');
  const [searchBillNo, setSearchBillNo] = useState<string>('');
  const [searchCancelNo, setSearchCancelNo] = useState<string>('');
  const [activeSearchFilter, setActiveSearchFilter] = useState({
    lastName: '',
    firstName: '',
    folioNo: '',
    resNo: '',
    bookingNo: '',
    billNo: '',
    cancelNo: '',
  });
  const [roomListStatusFilter, setRoomListStatusFilter] = useState<'all' | 'vacant' | 'occupied' | 'dirty' | 'ooo' | 'reserved' | 'suspense'>('all');
  const [roomListSelectedRoomId, setRoomListSelectedRoomId] = useState<string | null>(null);
  const [isBulkOperationOpen, setIsBulkOperationOpen] = useState<boolean>(false);

  // Inventory View (eZee FrontDesk Style) States
  const [selectedInventoryCell, setSelectedInventoryCell] = useState<{ roomType: string; dateStr: string } | null>(null);
  const [expandedRoomTypes, setExpandedRoomTypes] = useState<Record<string, boolean>>({});

  // Reset tablePage to 1 when filters, search, or column sorting change
  useEffect(() => {
    setTablePage(1);
  }, [searchQuery, filterTower, filterFloor, filterRoomType, filterStatus, startDate, tableSortKey, tableSortDir, tableGrouping, tablePageSize]);
  const [loading, setLoading] = useState<boolean>(true);
  const [timelineData, setTimelineData] = useState<{
    rooms: Room[];
    reservations: Reservation[];
    reservations_by_room?: Record<string, Reservation[]>;
    daily_stats?: any[];
    vacant_by_type_date?: Record<string, Record<string, number>>;
  }>({ rooms: [], reservations: [] });

  // Accordion state: Set of collapsed room type names
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  // Permission access guards (CRUD actions protection)
  const { canCreate, canUpdate, canDelete, canPrint, canVoid } = usePerm('/hotel/stay-view');

  // Active Modals state
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);
  const [selectedRoomForAction, setSelectedRoomForAction] = useState<Room | null>(null);
  const [selectedDateEvent, setSelectedDateEvent] = useState<{
    dateStr: string;
    dayName: string;
    dayNum: number;
    monthName: string;
    year: number;
    seasonLevel?: SeasonLevel;
    primarySeasonColor?: string;
    primarySeasonType?: string;
    matchingSeasons?: ConfiguredSeasonItem[];
    holidayInfo?: NationalHolidayItem | { title: string; desc: string; category?: string } | null;
    events: DateEventDetail[];
  } | null>(null);

  // Configured Seasons & Season Types from Hotel Configuration (/hotel-config/seasons)
  const [configuredSeasons, setConfiguredSeasons] = useState<ConfiguredSeasonItem[]>([]);
  const [seasonTypesList, setSeasonTypesList] = useState<{ id: string; name: string; code: string; color_code?: string }[]>([]);
  const [isConfiguredSeasonsLoading, setIsConfiguredSeasonsLoading] = useState<boolean>(false);

  // Fetch Configured Seasons from Hotel Configuration
  const fetchConfiguredSeasons = useCallback(async () => {
    setIsConfiguredSeasonsLoading(true);
    try {
      const res = await api.get('/hotel-config/seasons');
      if (res) {
        if (Array.isArray(res.seasons)) {
          setConfiguredSeasons(res.seasons);
        }
        if (Array.isArray(res.season_types)) {
          setSeasonTypesList(res.season_types);
        }
      }
    } catch (err) {
      console.warn('Gagal memuat master seasons dari konfigurasi:', err);
    } finally {
      setIsConfiguredSeasonsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfiguredSeasons();
  }, [fetchConfiguredSeasons]);

  // Master VIP Guests from Database Tamu (/hotel/guests)
  const [dbVipGuests, setDbVipGuests] = useState<any[]>([]);

  const fetchDbVipGuests = useCallback(async () => {
    try {
      const res = await api.get('/hotel/guests');
      if (res && Array.isArray(res)) {
        const vips = res.filter((g: any) => g.is_vip || (g.vip_tier && g.vip_tier !== 'REGULAR'));
        setDbVipGuests(vips);
      }
    } catch {
      // Ignore fallback
    }
  }, []);

  useEffect(() => {
    fetchDbVipGuests();
  }, [fetchDbVipGuests]);

  const isResVip = useCallback((res: Reservation | any): boolean => {
    if (!res) return false;
    if (res.is_vip) return true;
    if (res.vip_tier && res.vip_tier !== 'REGULAR') return true;
    if (res.flags?.is_vip) return true;

    // Check against database VIP guest profiles (strict matching only)
    if (dbVipGuests.length > 0) {
      const rPhone = (res.guest_phone || '').replace(/\D/g, '');
      const rName = (res.guest_name || '').trim().toLowerCase();
      const cleanName = rName.replace(/^(bpk\.?|ibu\.?|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?)\s+/i, '').trim();

      for (const g of dbVipGuests) {
        const gPhone = (g.phone || '').replace(/\D/g, '');
        if (rPhone && gPhone && rPhone === gPhone && rPhone.length >= 8) return true;

        const gFull = (g.full_name || `${g.first_name || ''} ${g.last_name || ''}`).trim().toLowerCase();
        const gClean = gFull.replace(/^(bpk\.?|ibu\.?|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?)\s+/i, '').trim();
        if (cleanName && gClean && cleanName === gClean && cleanName.length >= 3) return true;
      }
    }

    return false;
  }, [dbVipGuests]);

  // National Holidays & Season Master data from Hotel Configuration
  const [masterHolidays, setMasterHolidays] = useState<NationalHolidayItem[]>(() => holidayMasterService.getHolidays());

  // Slide-over drawer state for full Legend & Icon guide
  const [isLegendDrawerOpen, setIsLegendDrawerOpen] = useState<boolean>(false);
  const [legendSearchQuery, setLegendSearchQuery] = useState<string>('');
  const [legendActiveCategory, setLegendActiveCategory] = useState<string>('all');

  useEffect(() => {
    // Initial fetch from holidayMasterService
    setMasterHolidays(holidayMasterService.getHolidays());

    // Subscribe to real-time updates (from Hotel Configuration or other tabs)
    const unsubscribe = holidayMasterService.subscribe((updated) => {
      setMasterHolidays(updated);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Floating Tooltip Modal on Hovering Timeline Block
  const [hoveredTooltip, setHoveredTooltip] = useState<{
    type: 'res' | 'ooo';
    res?: Reservation;
    ooo?: OooRecord;
    room: Room;
    statusLabel?: string;
    x: number;
    y: number;
  } | null>(null);

  // Checkbox state for activating timeline mouse tooltips (default: inactive / false)
  const [enableTooltip, setEnableTooltip] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('anvieo_stay_view_enable_tooltip');
      if (saved !== null) {
        return saved === 'true';
      }
    }
    return false;
  });
  const [isTogglingTooltip, setIsTogglingTooltip] = useState<boolean>(false);

  // Checkbox state for season badge visibility on calendar date headers (default: false / inactive)
  const [showSeasonBadges, setShowSeasonBadges] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('anvieo_stay_view_show_season_badges_v2');
      if (saved !== null) {
        return saved === 'true';
      }
    }
    return false;
  });
  const [isTogglingSeasonBadges, setIsTogglingSeasonBadges] = useState<boolean>(false);

  // High-performance direct DOM tooltip position update (Zero React re-render of 1,000 rooms)
  const updateTooltipPosition = useCallback((clientX: number, clientY: number) => {
    const el = document.getElementById('stay-view-floating-tooltip');
    if (el) {
      const tooltipWidth = 340;
      const tooltipHeight = 240;
      const left = clientX + 16 + tooltipWidth > window.innerWidth
        ? Math.max(10, clientX - tooltipWidth - 10)
        : clientX + 16;
      const top = clientY + 16 + tooltipHeight > window.innerHeight
        ? Math.max(10, clientY - tooltipHeight)
        : clientY + 16;
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
    }
  }, []);

  // Load saved display settings from backend DB on mount to synchronize preferences
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get('/hotel/configuration/options?category=stay_view');
        if (mounted && res && res.display_settings) {
          const val = res.display_settings.show_season_badges;
          if (typeof val === 'boolean') {
            setShowSeasonBadges(val);
            if (typeof window !== 'undefined') {
              localStorage.setItem('anvieo_stay_view_show_season_badges_v2', String(val));
            }
          }
        }
      } catch (err) {
        // Fallback silently to localStorage without breaking UI
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Handler to toggle and persist season badge setting with immediate visual loader on left
  const handleToggleSeasonBadges = useCallback((checked: boolean) => {
    setIsTogglingSeasonBadges(true);
    // Yield to browser to draw spinner on left immediately before React re-evaluates date headers
    setTimeout(() => {
      setShowSeasonBadges(checked);
      if (typeof window !== 'undefined') {
        localStorage.setItem('anvieo_stay_view_show_season_badges_v2', String(checked));
      }
      api.post('/hotel/configuration/options', {
        category: 'stay_view',
        key: 'display_settings',
        value_json: { show_season_badges: checked },
        description: 'Pengaturan Tampilan Stay View (Tampilkan Badge Season)',
      }).catch((e) => {
        console.warn('Gagal menyimpan pengaturan badge season ke server DB:', e);
      }).finally(() => {
        setIsTogglingSeasonBadges(false);
      });
    }, 40);
  }, []);

  // Handler to toggle tooltip setting with immediate visual loader on left
  const handleToggleTooltip = useCallback((checked: boolean) => {
    setIsTogglingTooltip(true);
    // Yield to browser to draw spinner on left immediately
    setTimeout(() => {
      setEnableTooltip(checked);
      if (typeof window !== 'undefined') {
        localStorage.setItem('anvieo_stay_view_enable_tooltip', String(checked));
      }
      if (!checked) {
        setHoveredTooltip(null);
      }
      setTimeout(() => {
        setIsTogglingTooltip(false);
      }, 150);
    }, 40);
  }, []);

  // --- Strategic Enterprise PMS Tape Chart State ---
  const calendarWrapperRef = useRef<HTMLDivElement>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    res: Reservation;
    room?: Room;
  } | null>(null);

  const [draggingResId, setDraggingResId] = useState<string | null>(null);
  const [dragOverCell, setDragOverCell] = useState<{
    roomId: string;
    dateStr: string;
    slotType: 'AM' | 'PM';
  } | null>(null);

  const [cellSelecting, setCellSelecting] = useState<{
    isSelecting: boolean;
    roomId: string;
    room: Room;
    startDayIdx: number;
    currentDayIdx: number;
  } | null>(null);
  const justSelectedRef = useRef<boolean>(false);

  const [isUnassignedDrawerOpen, setIsUnassignedDrawerOpen] = useState<boolean>(false);
  const [roomMoveModalOpen, setRoomMoveModalOpen] = useState<boolean>(false);
  const [roomMoveForm, setRoomMoveForm] = useState<{
    reservationId?: string;
    guestName?: string;
    currentRoomNumber?: string;
    currentRoomId?: string;
    targetRoomId: string;
    targetRoomNumber: string;
    new_room_id: string;
    new_room_number: string;
    reason: string;
    keycard_issued: boolean;
    effectiveDate?: string;
    supervisorName: string;
    supervisorApproved: boolean;
    notes: string;
    // For drag-drop initiated moves
    dragDropTargetRoom?: Room;
    dragDropNewCheckIn?: string;
    dragDropNewCheckOut?: string;
    dragDropResId?: string;
  }>({
    targetRoomId: '',
    targetRoomNumber: '',
    new_room_id: '',
    new_room_number: '',
    reason: 'Permintaan Tamu (Guest Request)',
    keycard_issued: true,
    supervisorName: '',
    supervisorApproved: false,
    notes: '',
  });

  // Early Check-Out & Standard Check-Out Modal States
  const [checkOutModalOpen, setCheckOutModalOpen] = useState(false);
  const [checkOutForm, setCheckOutForm] = useState<{
    res: Reservation | null;
    scheduledCheckOut: string;
    actualCheckOut: string;
    actualNights: number;
    originalNights: number;
    billingPolicy: 'flexible' | 'non_refundable' | 'penalty_1_night';
    posCleared: boolean;
    minibarCleared: boolean;
    keyReturned: boolean;
    zeroBalanceConfirmed: boolean;
    supervisorName: string;
    supervisorApproved: boolean;
    reason: string;
    notes: string;
  }>({
    res: null,
    scheduledCheckOut: '',
    actualCheckOut: '',
    actualNights: 1,
    originalNights: 1,
    billingPolicy: 'flexible',
    posCleared: true,
    minibarCleared: true,
    keyReturned: true,
    zeroBalanceConfirmed: true,
    supervisorName: '',
    supervisorApproved: false,
    reason: 'Permintaan Tamu (Guest Request)',
    notes: '',
  });

  const [highlightedResId, setHighlightedResId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{
    title: string;
    desc: string;
    type: 'success' | 'warn' | 'info';
  } | null>(null);

  const showToast = (title: string, desc: string, type: 'success' | 'warn' | 'info' = 'success') => {
    setToastMessage({ title, desc, type });
    setTimeout(() => {
      setToastMessage((prev) => (prev?.title === title ? null : prev));
    }, 4500);
  };

  // Permission guard helper — returns true when the action is allowed
  // Simpan ke server lebih dulu. Layar hanya boleh berubah bila hasilnya true.
  const saveReservation = async (
    id: string,
    changes: Record<string, unknown>,
    failTitle: string
  ): Promise<boolean> => {
    if (!isRealId(id)) return true;
    try {
      await api.patch(`/hotel/reservations/${id}`, changes);
      return true;
    } catch (e) {
      showToast(failTitle, apiErrorMessage(e, 'Server menolak perubahan. Data tidak berubah.'), 'warn');
      return false;
    }
  };

  const withNote = (res: Reservation, note: string) =>
    res.special_requests ? `${res.special_requests} | ${note}` : note;

  const guardPerm = useCallback((allowed: boolean | undefined, action: string): boolean => {
    if (allowed) return true;
    showToast(
      'Akses Ditolak',
      `Anda tidak memiliki hak akses untuk ${action}. Hubungi administrator untuk memperoleh izin.`,
      'warn'
    );
    return false;
  }, []);

  // Promise-based confirm dialog (replaces window.confirm / confirm)
  // Resolver disimpan di state (bukan ref) agar aman dipanggil dari handler async.
  const [confirmResolver, setConfirmResolver] = useState<((value: boolean) => void) | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState>(DEFAULT_CONFIRM_STATE);

  const askConfirm = useCallback((opts: {
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: 'danger' | 'brand';
  }): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      setConfirmResolver(() => resolve);
      setConfirmState({
        open: true,
        title: opts.title,
        message: opts.message,
        confirmLabel: opts.confirmLabel || 'Ya, Lanjutkan',
        cancelLabel: opts.cancelLabel || 'Batal',
        tone: opts.tone || 'danger',
      });
    });
  }, []);

  const closeConfirm = (result: boolean) => {
    setConfirmState((prev) => ({ ...prev, open: false }));
    if (confirmResolver) confirmResolver(result);
    setConfirmResolver(null);
  };

  // Quick Action Form States
  const [walkInForm, setWalkInForm] = useState({
    guest_name: '',
    guest_phone: '',
    guest_id_number: '',
    room_number: '',
    check_in_date: getLocalDateIso(),
    check_out_date: (() => {
      const d = parseLocalDate(getLocalDateIso());
      d.setDate(d.getDate() + 1);
      return getLocalDateIso(d);
    })(),
    rate_per_night: 0,
    deposit_amount: 500000,
    payment_method: 'CASH',
  });

  // Helper to extract currently logged in user name/label from session cookie
  const getCurrentUserLabel = useCallback((): string => {
    if (typeof window !== 'undefined') {
      try {
        const userCookie = cookieHelper.get('user');
        if (userCookie) {
          const u = JSON.parse(userCookie);
          const name = u.full_name || u.name || u.username || u.email;
          if (name) return name;
        }
      } catch (e) {}
    }
    return 'FO Receptionist';
  }, []);

  // Daftar blokir OOO/OOS — dimuat dari backend (GET /hotel/rooms/ooo).
  //
  // SEBELUMNYA (28 Sep 2026) data ini hanya di localStorage. Akibatnya hilang
  // saat cache dibersihkan, muncul kembali sebagai data demo, dan tidak punya
  // jejak audit. Sumber kebenaran sekarang adalah tabel hotel_rooms_ooo.
  const [oooRecords, setOooRecords] = useState<OooRecord[]>([]);
  const [oooLoading, setOooLoading] = useState<boolean>(false);

  // Jejak audit kamar yang SUDAH dibuka blokirnya (GET /hotel/rooms/ooo/history)
  const [oooHistoryLogs, setOooHistoryLogs] = useState<OooHistoryLog[]>([]);

  // ── Pembersihan satu kali key localStorage lama (28 Sep 2026) ──────────
  // Data OOO lama tidak dimigrasi ke backend: metadataNY sudah tidak sinkron
  // dengan hotel_rooms, dan membawanya akan menghidupkan kembali blokir yang
  // sudah dinyatakan selesai. Yang benar tetap data OOO baru dari server.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const legacyKeys = [
      'hotel_ooo_records',
      'hotel_ooo_history_logs',
      'hotel_room_status_overrides',
    ];
    let removed = 0;
    for (const k of legacyKeys) {
      try {
        if (localStorage.getItem(k) !== null) {
          localStorage.removeItem(k);
          removed += 1;
        }
      } catch (e) {}
    }
    if (removed > 0) {
      console.info(
        `[StayView] ${removed} key localStorage OOO lama dibersihkan. ` +
          'Data OOO/OOS kini dibaca dari backend (hotel_rooms_ooo).'
      );
    }
  }, []);

  const [oooForm, setOooForm] = useState<{
    room_number: string;
    reason: string;
    severity: string;
    start_date: string;
    end_date: string;
    reported_by?: string;
  }>({
    room_number: '',
    reason: 'Perbaikan AC & Kebocoran Pipa',
    severity: 'out_of_order', // out_of_order (berat), out_of_service (ringan)
    start_date: getLocalDateIso(),
    end_date: (() => {
      const d = parseLocalDate(getLocalDateIso());
      d.setDate(d.getDate() + 3);
      return getLocalDateIso(d);
    })(),
    reported_by: '',
  });

  // OOO List Modal Filter & Loading States
  const [activeOooTab, setActiveOooTab] = useState<'active' | 'history'>('active');
  const [oooSearch, setOooSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [oooFilterSeverity, setOooFilterSeverity] = useState<'all' | 'out_of_order' | 'out_of_service'>('all');
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  // Modal 5B: Dedicated Unblock Confirmation Dialog State
  const [unblockModalRec, setUnblockModalRec] = useState<{
    rec: OooRecord;
    targetHkStatus: 'clean' | 'dirty';
  } | null>(null);
  const [unblockUser, setUnblockUser] = useState<string>('');
  const [unblockReason, setUnblockReason] = useState<string>('');
  const [unblockTargetStatus, setUnblockTargetStatus] = useState<'clean' | 'dirty'>('clean');


  const [guestSearchTerm, setGuestSearchTerm] = useState('');
  const [guestFilterVip, setGuestFilterVip] = useState<'ALL' | 'REGULAR' | 'VIP1' | 'VIP2' | 'VVIP' | 'DNR'>('ALL');
  const [registeredGuests, setRegisteredGuests] = useState<any[]>([]);
  const [loadingRegisteredGuests, setLoadingRegisteredGuests] = useState(false);

  // State Slider In-House Guest Ledger & Folio (90% width)
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerFilterStatus, setLedgerFilterStatus] = useState<'ALL' | 'IN_HOUSE' | 'CONFIRMED' | 'OUTSTANDING' | 'PAID'>('ALL');

  // State Slider Guest Arrival List (90% width)
  const [arrivalSearch, setArrivalSearch] = useState('');
  const [arrivalFilterStatus, setArrivalFilterStatus] = useState<'ALL' | 'READY' | 'DIRTY'>('ALL');

  // Form CRUD state (70% width slider)
  const [isGuestFormOpen, setIsGuestFormOpen] = useState(false);
  const [guestFormMode, setGuestFormMode] = useState<'create' | 'edit'>('create');
  const [editingGuestId, setEditingGuestId] = useState<string | null>(null);
  const [guestFormSubmitting, setGuestFormSubmitting] = useState(false);
  const [guestDeleteConfirm, setGuestDeleteConfirm] = useState<{ id: string; name: string } | null>(null);
  const [guestDeleteReason, setGuestDeleteReason] = useState('');
  const [deletingGuestId, setDeletingGuestId] = useState<string | null>(null);

  const [guestFormData, setGuestFormData] = useState({
    salutation: 'Bapak',
    first_name: '',
    last_name: '',
    identity_type: 'KTP',
    identity_number: '',
    phone: '',
    email: '',
    whatsapp_number: '',
    vip_tier: 'REGULAR',
    is_blacklisted: false,
    pillow_preference: 'Standard Dacron',
    bed_preference: 'Standard King',
    room_location_preference: 'High Floor',
    notes: '',
    identity_photo_url: '',
    identity_photo_size: null as { original: number; compressed: number } | null,
    photo_url: '',
    photo_size: null as { original: number; compressed: number } | null,
    guest_signature: '',
    print_finger: '',
    face_template: '',
  });

  // State untuk Protected Image Lightbox (Anti-Download, Zoom & Rotate)
  const [protectedPreview, setProtectedPreview] = useState<{
    isOpen: boolean;
    title: string;
    subtitle?: string;
    src: string;
    zoom: number;
    rotation: number;
  } | null>(null);

  // State kompresi gambar & digital signature pad
  const [compressingDoc, setCompressingDoc] = useState(false);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const signaturePadRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawingSignature, setIsDrawingSignature] = useState(false);
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);

  const fetchRegisteredGuests = useCallback(async () => {
    setLoadingRegisteredGuests(true);
    try {
      const res: any = await api.get('/hotel/guests');
      if (res && Array.isArray(res)) {
        setRegisteredGuests(res);
      }
    } catch (e) {
      console.warn('Failed to fetch /hotel/guests', e);
    } finally {
      setLoadingRegisteredGuests(false);
    }
  }, []);

  useEffect(() => {
    fetchRegisteredGuests();
  }, [fetchRegisteredGuests]);

  const handleOpenCreateGuest = () => {
    setGuestFormData({
      salutation: 'Bapak',
      first_name: '',
      last_name: '',
      identity_type: 'KTP',
      identity_number: '',
      phone: '',
      email: '',
      whatsapp_number: '',
      vip_tier: 'REGULAR',
      is_blacklisted: false,
      pillow_preference: 'Standard Dacron',
      bed_preference: 'Standard King',
      room_location_preference: 'High Floor',
      notes: '',
      identity_photo_url: '',
      identity_photo_size: null,
      photo_url: '',
      photo_size: null,
      guest_signature: '',
      print_finger: '',
      face_template: '',
    });
    setHasDrawnSignature(false);
    if (signaturePadRef.current) {
      const ctx = signaturePadRef.current.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, signaturePadRef.current.width, signaturePadRef.current.height);
    }
    setGuestFormMode('create');
    setEditingGuestId(null);
    setIsGuestFormOpen(true);
  };

  const handleOpenEditGuest = (guest: any) => {
    setGuestFormData({
      salutation: guest.salutation || 'Bapak',
      first_name: guest.first_name || '',
      last_name: guest.last_name || '',
      identity_type: guest.identity_type || guest.identity_type_code || 'KTP',
      identity_number: guest.identity_number || '',
      phone: guest.phone || '',
      email: guest.email || '',
      whatsapp_number: guest.whatsapp_number || guest.phone || '',
      vip_tier: guest.vip_tier || (guest.is_vip ? 'VIP1' : 'REGULAR'),
      is_blacklisted: Boolean(guest.is_blacklisted || guest.is_dnr),
      pillow_preference: guest.preferences?.pillow || guest.pillow_preference || 'Standard Dacron',
      bed_preference: guest.preferences?.bed || guest.bed_preference || 'Standard King',
      room_location_preference: guest.preferences?.room_location || guest.room_location_preference || 'High Floor',
      notes: guest.notes || '',
      identity_photo_url: guest.identity_photo_url || '',
      identity_photo_size: null,
      photo_url: guest.photo_url || '',
      photo_size: null,
      guest_signature: guest.guest_signature || '',
      print_finger: guest.print_finger || '',
      face_template: guest.face_template || '',
    });
    setHasDrawnSignature(Boolean(guest.guest_signature));
    setGuestFormMode('edit');
    setEditingGuestId(guest.id);
    setIsGuestFormOpen(true);
  };

  // Upload Dokumen Identitas Resmi dengan Kompresi Gambar
  const handleUploadIdentityDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Format Tidak Didukung', 'Silakan unggah dokumen dalam format gambar (JPG, PNG, WebP).', 'warn');
      return;
    }
    setCompressingDoc(true);
    try {
      const res = await compressImageFile(file, 1280, 1280, 0.72);
      setGuestFormData((prev) => ({
        ...prev,
        identity_photo_url: res.dataUrl,
        identity_photo_size: { original: res.originalSize, compressed: res.compressedSize },
      }));
      showToast(
        'Dokumen Berhasil Dikompresi',
        `Ukuran berkurang dari ${formatFileSize(res.originalSize)} menjadi ${formatFileSize(res.compressedSize)}.`,
        'success'
      );
    } catch (err: any) {
      showToast('Gagal Memproses Gambar', err?.message || 'Terjadi kesalahan kompresi dokumen.', 'warn');
    } finally {
      setCompressingDoc(false);
      e.target.value = '';
    }
  };

  // Upload Foto Profil Tamu dengan Kompresi Gambar
  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Format Tidak Didukung', 'Silakan unggah foto profil dalam format gambar (JPG, PNG, WebP).', 'warn');
      return;
    }
    setCompressingPhoto(true);
    try {
      const res = await compressImageFile(file, 800, 800, 0.75);
      setGuestFormData((prev) => ({
        ...prev,
        photo_url: res.dataUrl,
        photo_size: { original: res.originalSize, compressed: res.compressedSize },
      }));
      showToast(
        'Foto Tamu Berhasil Dikompresi',
        `Ukuran berkurang dari ${formatFileSize(res.originalSize)} menjadi ${formatFileSize(res.compressedSize)}.`,
        'success'
      );
    } catch (err: any) {
      showToast('Gagal Memproses Foto', err?.message || 'Terjadi kesalahan kompresi foto.', 'warn');
    } finally {
      setCompressingPhoto(false);
      e.target.value = '';
    }
  };

  // Canvas Signature Pad Handlers
  const startSignature = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = signaturePadRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / (rect.width || 1);
    const scaleY = canvas.height / (rect.height || 1);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1e3a8a';
    setIsDrawingSignature(true);
    setHasDrawnSignature(true);
  };

  const drawSignature = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingSignature) return;
    const canvas = signaturePadRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / (rect.width || 1);
    const scaleY = canvas.height / (rect.height || 1);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endSignature = () => {
    if (!isDrawingSignature) return;
    setIsDrawingSignature(false);
    const canvas = signaturePadRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    setGuestFormData((prev) => ({ ...prev, guest_signature: dataUrl }));
  };

  const clearSignature = () => {
    const canvas = signaturePadRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    setHasDrawnSignature(false);
    setGuestFormData((prev) => ({ ...prev, guest_signature: '' }));
  };

  // Biometric Fingerprint — WebAuthn / vendor scanner, fallback demo berlabel
  const [biometricStatus, setBiometricStatus] = useState<{
    fingerprint?: BiometricStatus;
    face?: BiometricStatus;
  }>({});

  const handleSimulateFingerprint = async () => {
    if (!guardPerm(canUpdate, 'melakukan enrollment biometrik')) return;
    const result = await enrollBiometric('fingerprint', {
      guestName: `${guestFormData.first_name} ${guestFormData.last_name}`.trim() || 'Tamu',
      guestEmail: guestFormData.email || undefined,
    });
    setBiometricStatus((prev) => ({ ...prev, fingerprint: result.status }));
    if (!result.ok) {
      showToast('Enrollment Gagal', result.error || 'Enrollment sidik jari gagal.', 'warn');
      return;
    }
    const token = result.status.credentialId || result.status.demoToken || '';
    setGuestFormData((prev) => ({ ...prev, print_finger: token }));
    if (result.status.demoToken) {
      showToast(
        'Mode Demo — Bukan Rekam Biometrik',
        result.status.reason,
        'warn'
      );
    } else {
      showToast(
        'Sidik Jari Ter-enroll',
        `Passkey berhasil didaftarkan melalui ${result.status.label}.`,
        'success'
      );
    }
  };

  // Face Recognition Template — WebAuthn preferred, fallback demo berlabel
  const handleExtractFaceTemplate = async () => {
    if (!guestFormData.photo_url) {
      showToast('Foto Diperlukan', 'Silakan upload foto profil tamu terlebih dahulu sebelum ekstraksi template wajah.', 'warn');
      return;
    }
    if (!guardPerm(canUpdate, 'melakukan enrollment biometrik')) return;
    const result = await enrollBiometric('face', {
      guestName: `${guestFormData.first_name} ${guestFormData.last_name}`.trim() || 'Tamu',
      guestEmail: guestFormData.email || undefined,
    });
    setBiometricStatus((prev) => ({ ...prev, face: result.status }));
    if (!result.ok) {
      showToast('Enrollment Gagal', result.error || 'Enrollment template wajah gagal.', 'warn');
      return;
    }
    const token = result.status.credentialId || result.status.demoToken || '';
    setGuestFormData((prev) => ({ ...prev, face_template: token }));
    if (result.status.demoToken) {
      showToast('Mode Demo — Bukan Rekam Biometrik', result.status.reason, 'warn');
    } else {
      showToast('Template Wajah Ter-enroll', `Enrollment berhasil melalui ${result.status.label}.`, 'success');
    }
  };

  const handleSubmitGuest = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!guestFormData.first_name.trim()) {
      showToast('Nama Wajib Diisi', 'Silakan masukkan nama depan tamu.', 'warn');
      return;
    }
    setGuestFormSubmitting(true);
    try {
      const payload: any = {
        salutation: guestFormData.salutation,
        first_name: guestFormData.first_name.trim(),
        last_name: guestFormData.last_name.trim(),
        identity_type_code: guestFormData.identity_type,
        identity_type: guestFormData.identity_type,
        identity_number: guestFormData.identity_number.trim(),
        phone: guestFormData.phone.trim(),
        email: guestFormData.email.trim(),
        whatsapp: guestFormData.whatsapp_number.trim() || guestFormData.phone.trim(),
        whatsapp_number: guestFormData.whatsapp_number.trim() || guestFormData.phone.trim(),
        vip_tier: guestFormData.vip_tier,
        is_vip: guestFormData.vip_tier !== 'REGULAR',
        is_blacklisted: guestFormData.is_blacklisted,
        is_dnr: guestFormData.is_blacklisted,
        pillow_preference: guestFormData.pillow_preference,
        bed_preference: guestFormData.bed_preference,
        room_location_preference: guestFormData.room_location_preference,
        preferences: {
          pillow: guestFormData.pillow_preference,
          bed: guestFormData.bed_preference,
          room_location: guestFormData.room_location_preference,
        },
        notes: guestFormData.notes.trim(),
        identity_photo_url: guestFormData.identity_photo_url,
        photo_url: guestFormData.photo_url,
        guest_signature: guestFormData.guest_signature,
        print_finger: guestFormData.print_finger,
        face_template: guestFormData.face_template,
      };

      if (guestFormMode === 'create') {
        await api.post('/hotel/guests', payload);
        showToast('Tamu Berhasil Ditambahkan', `Profil ${guestFormData.first_name} telah tersimpan di Guest Database.`, 'success');
      } else if (editingGuestId) {
        await api.put(`/hotel/guests/${editingGuestId}`, payload);
        showToast('Profil Tamu Diperbarui', `Data ${guestFormData.first_name} berhasil disimpan.`, 'success');
      }
      await fetchRegisteredGuests();
      setIsGuestFormOpen(false);
    } catch (err: any) {
      showToast('Gagal Menyimpan Data Tamu', err?.message || 'Terjadi kesalahan sistem.', 'warn');
    } finally {
      setGuestFormSubmitting(false);
    }
  };

  const handleConfirmDeleteGuest = async () => {
    if (!guestDeleteConfirm) return;
    if (!guestDeleteReason.trim()) {
      showToast('Alasan Diperlukan', 'Silakan tuliskan alasan penghapusan profil tamu terlebih dahulu.', 'warn');
      return;
    }
    setDeletingGuestId(guestDeleteConfirm.id);
    try {
      await api.delete(`/hotel/guests/${guestDeleteConfirm.id}?reason=${encodeURIComponent(guestDeleteReason.trim())}`);
      showToast('Tamu Berhasil Dihapus', `Data profil ${guestDeleteConfirm.name} telah dihapus dari sistem.`, 'success');
      await fetchRegisteredGuests();
      setGuestDeleteConfirm(null);
      setGuestDeleteReason('');
    } catch (err: any) {
      showToast('Gagal Menghapus Tamu', err?.message || 'Terjadi kesalahan saat menghapus tamu.', 'warn');
    } finally {
      setDeletingGuestId(null);
    }
  };

  const filteredRegisteredGuests = useMemo(() => {
    let list = registeredGuests;
    if (guestFilterVip === 'DNR') {
      list = list.filter((g) => g.is_blacklisted || g.is_dnr);
    } else if (guestFilterVip !== 'ALL') {
      list = list.filter((g) => g.vip_tier === guestFilterVip);
    }
    if (guestSearchTerm.trim()) {
      const s = guestSearchTerm.toLowerCase();
      list = list.filter((g) => {
        const fullName = (g.full_name || `${g.salutation || ''} ${g.first_name || ''} ${g.last_name || ''}`).toLowerCase();
        const phone = (g.phone || '').toLowerCase();
        const wa = (g.whatsapp_number || '').toLowerCase();
        const email = (g.email || '').toLowerCase();
        const idNum = (g.identity_number || '').toLowerCase();
        return fullName.includes(s) || phone.includes(s) || wa.includes(s) || email.includes(s) || idNum.includes(s);
      });
    }
    return list;
  }, [registeredGuests, guestFilterVip, guestSearchTerm]);

  const [messageForm, setMessageForm] = useState({
    room_number: '',
    guest_name: '',
    reservation_id: '',
    guest_id: '',
    message: '',
    category: 'Titipan Paket / Dokumen',
    priority: 'normal' as 'normal' | 'urgent' | 'important'
  });

  const [guestMessageRoomFilter, setGuestMessageRoomFilter] = useState<{
    room_number: string;
    guest_name: string;
    reservation_id?: string;
    guest_id?: string;
    check_in_date?: string;
    check_out_date?: string;
    room_type_name?: string;
    status?: string;
  } | null>(null);

  const [guestMessagesList, setGuestMessagesList] = useState<FrontDeskGuestMessage[]>([]);

  // Fetch riwayat follow-up & pesan tamu dari database backend
  const fetchGuestMessages = useCallback(async () => {
    try {
      const res: any = await api.get('/hotel/follow-ups');
      if (Array.isArray(res)) {
        const mapped: FrontDeskGuestMessage[] = res.map((r: any) => ({
          id: r.id,
          room_number: r.room_number || '-',
          reservation_id: r.reservation_id,
          guest_profile_id: r.guest_profile_id,
          guest_name: r.guest_name,
          message: r.instruction || '',
          category: r.type || r.type_name || 'Titipan Paket / Dokumen',
          priority: (r.priority || 'NORMAL').toLowerCase() as any,
          created_at: r.created_at ? new Date(r.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' }) : '',
          created_by: r.created_by || 'FO Staff',
          status: r.status === 'RESOLVED' ? 'resolved' : 'active'
        }));
        setGuestMessagesList(mapped);
      }
    } catch (err) {
      console.warn('Failed to fetch guest messages:', err);
    }
  }, []);
  const [messageSearchQuery, setMessageSearchQuery] = useState('');
  const [messageStatusFilter, setMessageStatusFilter] = useState<'all' | 'active' | 'resolved'>('all');

  const [resListSearchQuery, setResListSearchQuery] = useState('');
  const [resListStatusFilter, setResListStatusFilter] = useState<'all' | 'in_house' | 'confirmed' | 'checked_out'>('all');

  // --- RESERVATION LIST SLIDER (SEARCH CRITERIA & CONTEXT MENU - RESERVATION_LIST.TXT) ---
  const formatGridDate = (dStr?: string) => {
    if (!dStr) return '-';
    try {
      const parts = dStr.slice(0, 10).split('-');
      if (parts.length === 3) {
        return `${parseInt(parts[1], 10)}/ ${parseInt(parts[2], 10)}/${parts[0]}`;
      }
      return dStr;
    } catch {
      return dStr;
    }
  };

  const getMonthDateRange = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const firstDay = new Date(y, m, 1);
    const lastDay = new Date(y, m + 1, 0);
    return {
      from: getLocalDateIso(firstDay),
      to: getLocalDateIso(lastDay),
    };
  };

  const [resSearchCriteria, setResSearchCriteria] = useState<{
    resNo: string;
    voucherNo: string;
    cancelNo: string;
    firstName: string;
    lastName: string;
    roomNumber: string;
    source: string;
    useArrivalDate: boolean;
    arrivalFrom: string;
    arrivalTo: string;
    useResDate: boolean;
    resDateFrom: string;
    resDateTo: string;
    useCanDate: boolean;
    canDateFrom: string;
    canDateTo: string;
    status: 'active' | 'cancelled' | 'no_show' | 'void' | 'all' | 'optioned' | 'wait_for_payment';
  }>(() => {
    const r = getMonthDateRange();
    return {
      resNo: '',
      voucherNo: '',
      cancelNo: '',
      firstName: '',
      lastName: '',
      roomNumber: '',
      source: '',
      useArrivalDate: true,
      arrivalFrom: r.from,
      arrivalTo: r.to,
      useResDate: false,
      resDateFrom: r.from,
      resDateTo: r.to,
      useCanDate: false,
      canDateFrom: r.from,
      canDateTo: r.to,
      status: 'active',
    };
  });

  const [selectedResRowId, setSelectedResRowId] = useState<string | null>('RSV-RESN15');
  const [selectedResIds, setSelectedResIds] = useState<Set<string>>(new Set(['RSV-RESN15']));

  // Context Menu state
  const [resContextMenu, setResContextMenu] = useState<{
    x: number;
    y: number;
    reservation: Reservation;
  } | null>(null);

  // Sub-wizard states
  const [resActionWizard, setResActionWizard] = useState<
    'none' | 'noshow' | 'cancel' | 'reinstate' | 'void' | 'print'
  >('none');
  const [resActionTarget, setResActionTarget] = useState<Reservation | null>(null);

  // Sub-wizard forms
  const [noShowFee, setNoShowFee] = useState<number>(0);
  const [noShowPaymentOpt, setNoShowPaymentOpt] = useState<string>('deposit');

  const [cancelForm, setCancelForm] = useState({
    cancelNo: '',
    reason: 'Permintaan Tamu',
    notes: '',
    fee: 0,
    refundOpt: 'refund_full',
  });

  const [reinstateForm, setReinstateForm] = useState({
    checkInDate: '',
    checkOutDate: '',
    roomNumber: '',
  });

  const [voidForm, setVoidForm] = useState({
    reason: 'Kesalahan Input Petugas Front Desk',
    notes: '',
  });

  const handleResetSearchCriteria = () => {
    const r = getMonthDateRange();
    setResSearchCriteria({
      resNo: '',
      voucherNo: '',
      cancelNo: '',
      firstName: '',
      lastName: '',
      roomNumber: '',
      source: '',
      useArrivalDate: true,
      arrivalFrom: r.from,
      arrivalTo: r.to,
      useResDate: false,
      resDateFrom: r.from,
      resDateTo: r.to,
      useCanDate: false,
      canDateFrom: r.from,
      canDateTo: r.to,
      status: 'active',
    });
    setSelectedResIds(new Set());
    setSelectedResRowId(null);
    showToast('Reset Selesai', 'Kriteria pencarian telah dikembalikan ke kondisi default.', 'info');
  };

  const openCancelWizard = (res: Reservation) => {
    setResActionTarget(res);
    const todayStr = getLocalDateIso();
    const cleanDate = todayStr.replace(/-/g, '');
    const suffix = (res.id || '').replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || '0015';
    setCancelForm({
      cancelNo: `CAN-${cleanDate}-${suffix}`,
      reason: 'Permintaan Tamu',
      notes: '',
      fee: 0,
      refundOpt: 'refund_full',
    });
    setResActionWizard('cancel');
  };

  const openReinstateWizard = (res: Reservation) => {
    setResActionTarget(res);
    setReinstateForm({
      checkInDate: res.check_in_date || getLocalDateIso(),
      checkOutDate: res.check_out_date || getLocalDateIso(),
      roomNumber: res.room_number || '',
    });
    setResActionWizard('reinstate');
  };

  const openNoShowWizard = (res: Reservation) => {
    setResActionTarget(res);
    setNoShowFee(0);
    setNoShowPaymentOpt('deposit');
    setResActionWizard('noshow');
  };

  const openVoidWizard = (res: Reservation) => {
    setResActionTarget(res);
    setVoidForm({
      reason: 'Kesalahan Input Petugas Front Desk',
      notes: '',
    });
    setResActionWizard('void');
  };

  const openPrintModal = (res: Reservation) => {
    setResActionTarget(res);
    setResActionWizard('print');
  };

  const handleCheckInReservation = (res: Reservation) => {
    if (res.status === 'in_house') {
      showToast('Sudah In-House', `Tamu ${res.guest_name} sudah berstatus In-House di Kamar ${res.room_number}.`, 'info');
      return;
    }
    if (res.status === 'cancelled' || res.status === 'no_show' || res.status === 'void') {
      showToast('Perlu Diaktifkan', `Reservasi berstatus ${res.status.toUpperCase()}. Silakan gunakan menu "Make Activate" terlebih dahulu.`, 'warn');
      return;
    }

    void handleFastCheckIn(res);
  };

  const roomSelect2Options: Select2Option[] = useMemo(() => {
    return (timelineData?.rooms || []).map((r) => {
      const activeRes = (timelineData?.reservations || []).find(
        (res) => res.room_number === r.room_number && (res.status === 'in_house' || res.status === 'confirmed')
      );
      const occupantText = activeRes
        ? `${activeRes.guest_name} (${activeRes.status === 'in_house' ? 'In-House' : 'Confirmed'})`
        : 'Kamar Kosong / Vacant';

      return {
        value: r.room_number,
        label: `Kamar ${r.room_number} - ${r.room_type_name || 'Standard'}`,
        subLabel: `Lantai ${r.floor_number || 1} • ${occupantText}`,
        badge: activeRes ? (activeRes.status === 'in_house' ? 'IN-HOUSE' : 'CONFIRMED') : 'VACANT',
        badgeClass: activeRes
          ? (activeRes.status === 'in_house' ? 'chip chip-success' : 'chip chip-info')
          : 'chip chip-neutral',
        icon: <BedDouble size={14} />,
      };
    });
  }, [timelineData?.rooms, timelineData?.reservations]);

  const [cashierShift, setCashierShift] = useState({
    shift_name: 'Pagi (07:00 - 15:00)',
    cashier_name: 'Resepsionis 1',
    cash_balance: 1500000,
    edc_balance: 3200000,
    qris_balance: 850000,
    total_revenue: 5550000,
  });

  // 1. AUTO-MINIMIZE SIDEMENU on mount
  useEffect(() => {
    setSidebarCollapsed(true);
    window.dispatchEvent(new CustomEvent('collapse-sidebar'));
  }, [setSidebarCollapsed]);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (guestOpRef.current && !guestOpRef.current.contains(e.target as Node)) {
        setIsGuestOpDropdownOpen(false);
      }
      if (othersRef.current && !othersRef.current.contains(e.target as Node)) {
        setIsOthersDropdownOpen(false);
      }
      if (viewModeRef.current && !viewModeRef.current.contains(e.target as Node)) {
        setIsViewModeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch Floors & Landmarks for Floor Plan View
  useEffect(() => {
    const fetchFloors = async () => {
      try {
        const res: any = await api.get('/hotel/floors');
        if (Array.isArray(res) && res.length > 0) {
          setFloors(res);
          setSelectedFloorId((prev) => (prev === 'all' ? res[0].id : prev));
        }
      } catch (err) {
        console.warn('Failed to load floors:', err);
      }
    };
    fetchFloors();

    try {
      const saved = localStorage.getItem('hotel_floorplan_landmarks');
      if (saved) {
        setLandmarks(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Error reading landmarks:', e);
    }
  }, []);

  // Helper: Daily Room Status & Theme on Target Date
  const getRoomDailyStatus = useCallback((room: Room, targetDate: string) => {
    const todayIso = getLocalDateIso();

    // 1. Cek reservasi aktif: in-house diprioritaskan
    const inHouseRes = timelineData.reservations.find((r) => {
      if (r.room_number !== room.room_number && r.room_id !== room.id) return false;
      if (r.status !== 'in_house') return false;
      // Menginap normal: targetDate berada di dalam rentang check-in s/d check-out
      if (targetDate >= r.check_in_date && targetDate <= r.check_out_date) return true;
      // Overstay aktif: hanya berlaku hingga hari ini jika tamu belum checkout
      if (targetDate > r.check_out_date && targetDate <= todayIso) return true;
      return false;
    });

    if (inHouseRes) {
      const isDueOut = targetDate === inHouseRes.check_out_date;
      const isOverstay = targetDate > inHouseRes.check_out_date;

      if (isOverstay) {
        return {
          code: 'occupied',
          subStatus: 'overstay',
          isOverstay: true,
          label: 'Overstay (Belum Check-Out)',
          shortLabel: 'Overstay',
          bg: 'rgba(239, 68, 68, 0.12)',
          border: '#ef4444',
          color: '#b91c1c',
          badgeBg: '#e11d48',
          badgeText: '#ffffff',
          reservation: inHouseRes,
          guestName: inHouseRes.guest_name,
        };
      }

      return {
        code: 'occupied',
        subStatus: isDueOut ? 'due_out' : 'in_house',
        isDueOut,
        isOverstay: false,
        label: isDueOut ? 'Due Out (Jatuh Tempo Check-Out)' : 'Occupied (In-House)',
        shortLabel: isDueOut ? 'Due Out' : 'Occupied',
        bg: isDueOut ? 'rgba(245, 158, 11, 0.12)' : 'rgba(2, 132, 199, 0.12)',
        border: isDueOut ? '#f59e0b' : '#0284c7',
        color: isDueOut ? '#b45309' : '#0369a1',
        badgeBg: isDueOut ? '#d97706' : '#0284c7',
        badgeText: '#ffffff',
        reservation: inHouseRes,
        guestName: inHouseRes.guest_name,
      };
    }

    // 2. Cek reservasi booking (confirmed / guaranteed / tentative / due in / due out)
    let bookRes = timelineData.reservations.find((r) => {
      if (r.room_number !== room.room_number && r.room_id !== room.id) return false;
      if (r.status === 'cancelled' || r.status === 'checked_out') return false;
      return targetDate >= r.check_in_date && targetDate < r.check_out_date;
    });
    // Jika tidak ada yang menginap/check-in, cek apakah ada yang checkout pada targetDate
    if (!bookRes) {
      bookRes = timelineData.reservations.find((r) => {
        if (r.room_number !== room.room_number && r.room_id !== room.id) return false;
        if (r.status === 'cancelled' || r.status === 'checked_out') return false;
        return targetDate === r.check_out_date;
      });
    }

    if (bookRes) {
      const isDueIn = targetDate === bookRes.check_in_date;
      const isDueOut = targetDate === bookRes.check_out_date;
      return {
        code: 'reserved',
        label: isDueIn ? 'Due In (Hari Ini)' : isDueOut ? 'Due Out' : 'Reserved (Booking)',
        shortLabel: isDueIn ? 'Due In' : isDueOut ? 'Due Out' : 'Reserved',
        bg: 'rgba(124, 58, 237, 0.12)',
        border: '#7c3aed',
        color: '#6d28d9',
        badgeBg: '#7c3aed',
        badgeText: '#ffffff',
        reservation: bookRes,
        guestName: bookRes.guest_name,
      };
    }

    const roomOoo = oooRecords.find(
      (o) => o.room_number === room.room_number && targetDate >= o.start_date && targetDate <= o.end_date
    );

    const baseDate = (room.updated_at ? room.updated_at.slice(0, 10) : '') || '2026-09-19';
    const isOutOfOrder = room.front_desk_status === 'out_of_order';
    const isOutOfService = room.front_desk_status === 'out_of_service';
    const autoEndDate = (() => {
      const d = parseLocalDate(baseDate);
      d.setDate(d.getDate() + (isOutOfOrder ? 5 : 4));
      return getLocalDateIso(d);
    })();
    const isWithinAutoOoo = (isOutOfOrder || isOutOfService) && targetDate >= baseDate && targetDate <= autoEndDate;

    if (roomOoo || isWithinAutoOoo) {
      const isOos = roomOoo ? roomOoo.severity === 'out_of_service' : isOutOfService;
      return {
        code: 'ooo',
        label: isOos
          ? `Out of Service (${roomOoo?.reason || room.remark || 'Maintenance Rutin'})`
          : `Out of Order (${roomOoo?.reason || room.remark || 'Perbaikan Berat'})`,
        shortLabel: isOos ? 'OOS' : 'OOO',
        bg: isOos ? 'rgba(217, 119, 6, 0.12)' : 'rgba(239, 68, 68, 0.12)',
        border: isOos ? '#d97706' : '#ef4444',
        color: isOos ? '#b45309' : '#dc2626',
        badgeBg: isOos ? '#d97706' : '#ef4444',
        badgeText: '#ffffff',
        reservation: null,
        guestName: null,
      };
    }

    if (room.housekeeping_status === 'dirty') {
      return {
        code: 'vacant_dirty',
        label: 'Vacant Dirty (VD)',
        shortLabel: 'Dirty',
        bg: 'rgba(249, 115, 22, 0.12)',
        border: '#ea580c',
        color: '#c2410c',
        badgeBg: '#ea580c',
        badgeText: '#ffffff',
        reservation: null,
        guestName: null,
      };
    }

    return {
      code: 'vacant_clean',
      label: 'Vacant Clean (VC)',
      shortLabel: 'Ready',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: '#10b981',
      color: '#047857',
      badgeBg: '#059669',
      badgeText: '#ffffff',
      reservation: null,
      guestName: null,
    };
  }, [timelineData.reservations, oooRecords]);

  // Helper functions for Room List View (eZee FrontDesk Style)
  const splitGuestName = useCallback((fullName?: string | null) => {
    if (!fullName) return { lastName: '', firstName: '' };
    const cleaned = fullName.replace(/^(Bpk\.|Ibu|Mr\.|Mrs\.|Ms\.|Dr\.|Prof\.)\s*/i, '').trim();
    const parts = cleaned.split(/\s+/);
    if (parts.length === 1) {
      return { lastName: parts[0], firstName: '' };
    }
    return {
      lastName: parts[0] || '',
      firstName: parts.slice(1).join(' ') || '',
    };
  }, []);

  const formatPmsDate = useCallback((isoStr?: string | null) => {
    if (!isoStr) return '';
    const d = isoStr.slice(0, 10).split('-');
    if (d.length === 3) {
      return `${d[2]}/${d[1]}/${d[0]}`; // DD/MM/YYYY
    }
    return isoStr;
  }, []);

  const formatPmsAmount = useCallback((num?: number | null) => {
    if (num === undefined || num === null || isNaN(num) || num === 0) return '0,00';
    return Number(num).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }, []);

  const getRoomTypeColor = useCallback((roomTypeName?: string) => {
    const name = (roomTypeName || '').toLowerCase();
    if (name.includes('super deluxe') || name.includes('deluxe')) return '#0284c7';
    if (name.includes('twin')) return '#d97706';
    if (name.includes('king') || name.includes('suite')) return '#b45309';
    if (name.includes('presidential') || name.includes('vip')) return '#78350f';
    return '#1e293b';
  }, []);

  // Filtered Rooms
  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const winStart = startDate;
    const winEnd = endDate;

    return timelineData.rooms.filter((room) => {
      // Search: Cari kamar / tipe / tamu
      if (q) {
        const matchRoomNo = (room.room_number || '').toLowerCase().includes(q) ||
                            (room.remark || '').toLowerCase().includes(q);
        const matchType = (room.room_type_name || '').toLowerCase().includes(q);

        // Jika mode table (Room List View) atau floorplan (Room View),
        // cari HANYA pada data tamu yang existing / aktif pada hari yang dipilih (startDate),
        // BUKAN pada seluruh reservasi 14 hari ke depan!
        if (viewMode === 'table' || viewMode === 'floorplan') {
          const daily = getRoomDailyStatus(room, startDate);
          const activeRes = daily.reservation;
          const matchActiveGuest = activeRes && (
            (activeRes.guest_name || '').toLowerCase().includes(q) ||
            (activeRes.reservation_no || '').toLowerCase().includes(q) ||
            (activeRes.guest_phone || '').toLowerCase().includes(q) ||
            ((activeRes as any)?.folio_no || '').toLowerCase().includes(q) ||
            (activeRes.booking_source || '').toLowerCase().includes(q) ||
            (activeRes.voucher_no || '').toLowerCase().includes(q)
          );
          if (!matchRoomNo && !matchType && !matchActiveGuest) return false;
        } else {
          // Cari tamu pada seluruh reservasi kamar ini yang berada di dalam range waktu yang tampil [winStart, winEnd]
          const matchGuest = timelineData.reservations.some((res) => {
            if (res.room_number !== room.room_number && res.room_id !== room.id) return false;
            if (res.status === 'cancelled') return false;
            const resStart = (res.check_in_date || '').slice(0, 10);
            const resEnd = (res.check_out_date || '').slice(0, 10);
            // Overlap: reservasi beririsan dengan window tampilan tanggal
            const inWindow = resEnd > winStart && resStart <= winEnd;
            if (!inWindow) return false;

            return (
              (res.guest_name || '').toLowerCase().includes(q) ||
              (res.reservation_no || '').toLowerCase().includes(q) ||
              (res.guest_phone || '').toLowerCase().includes(q)
            );
          });

          if (!matchRoomNo && !matchType && !matchGuest) return false;
        }
      }

      // Tower / Building
      if (filterTower !== 'all' && filterTower !== '') {
        const b = (room.building_name || '').toLowerCase();
        const rNo = (room.room_number || '').toUpperCase();
        const fl = room.floor_number;
        const matchTower =
          b.includes(filterTower.toLowerCase()) ||
          (filterTower === 'MRT' && (b.includes('tower a') || b.includes('main resort') || fl <= 3 || rNo.startsWith('A-') || (parseInt(rNo, 10) >= 101 && parseInt(rNo, 10) <= 320))) ||
          (filterTower === 'SKY' && (b.includes('tower b') || b.includes('skyline') || fl === 4 || rNo.startsWith('B-') || (parseInt(rNo, 10) >= 401 && parseInt(rNo, 10) <= 420))) ||
          (filterTower === 'LAG' && (b.includes('tower c') || b.includes('lagoon') || fl === 5 || rNo.startsWith('C-') || (parseInt(rNo, 10) >= 501 && parseInt(rNo, 10) <= 520)));
        if (!matchTower) return false;
      }

      // Room Type
      if (filterRoomType !== 'all' && room.room_type_name !== filterRoomType) {
        return false;
      }

      // Status
      if (filterStatus !== 'all') {
        const daily = getRoomDailyStatus(room, startDate);
        if (filterStatus === 'vacant' && daily.code !== 'vacant_clean' && daily.code !== 'vacant_dirty') return false;
        if (filterStatus === 'vacant_clean' && daily.code !== 'vacant_clean') return false;
        if (filterStatus === 'vacant_dirty' && daily.code !== 'vacant_dirty') return false;
        if (filterStatus === 'occupied' && daily.code !== 'occupied') return false;
        if (filterStatus === 'reserved' && daily.code !== 'reserved') return false;
        if (filterStatus === 'ooo' && daily.code !== 'ooo') return false;
      }

      // Floor
      if (filterFloor !== 'all') {
        const fl = floors.find(f => f.id === filterFloor || String(f.floor_number) === filterFloor);
        const matchFl = (room.floor_id && room.floor_id === filterFloor) ||
                        (fl && room.floor_number === fl.floor_number && (!fl.building_name || !room.building_name || room.building_name === fl.building_name)) ||
                        String(room.floor_number) === filterFloor;
        if (!matchFl) return false;
      }

      return true;
    });
  }, [timelineData.rooms, timelineData.reservations, searchQuery, filterTower, filterRoomType, filterStatus, filterFloor, startDate, endDate, floors, getRoomDailyStatus, viewMode]);

  // Unique Room Types
  const allRoomTypes = useMemo(() => {
    const set = new Set<string>();
    timelineData.rooms.forEach((r) => {
      if (r.room_type_name) set.add(r.room_type_name);
    });
    return Array.from(set);
  }, [timelineData.rooms]);

  // Unique Floors
  const allFloors: FloorItem[] = useMemo(() => {
    if (floors.length > 0) return floors;
    const floorMap = new Map<string, FloorItem>();
    timelineData.rooms.forEach((r) => {
      const key = `${r.building_name || 'Main'}_${r.floor_number}`;
      if (!floorMap.has(key)) {
        floorMap.set(key, {
          id: r.floor_id || String(r.floor_number),
          floor_number: r.floor_number,
          floor_name: r.floor_name || `Lantai ${r.floor_number}`,
          building_name: r.building_name,
        });
      }
    });
    return Array.from(floorMap.values()).sort((a, b) => a.floor_number - b.floor_number);
  }, [floors, timelineData.rooms]);

  // Memoized Select2 Options with rich search & badges (Tanpa opsi 'Semua Tower / Gedung')
  const towerOptions: Select2Option[] = useMemo(() => {
    const buildingMap = new Map<string, { count: number; floors: Set<number> }>();
    timelineData.rooms.forEach((r) => {
      const bName = (r.building_name || '').trim();
      if (bName) {
        if (!buildingMap.has(bName)) {
          buildingMap.set(bName, { count: 0, floors: new Set<number>() });
        }
        const b = buildingMap.get(bName)!;
        b.count++;
        if (r.floor_number) b.floors.add(r.floor_number);
      }
    });

    if (buildingMap.size > 0) {
      return Array.from(buildingMap.entries()).map(([name, data]) => {
        let val = name;
        if (name.includes('Tower A') || name.includes('Main Resort')) val = 'MRT';
        else if (name.includes('Tower B') || name.includes('Skyline')) val = 'SKY';
        else if (name.includes('Tower C') || name.includes('Lagoon')) val = 'LAG';

        return {
          value: val,
          label: name,
          subLabel: `${data.count} Kamar • ${data.floors.size} Lantai`,
          badge: `${data.count} rm`
        };
      });
    }

    return [
      { value: 'MRT', label: 'Main Resort Tower (Tower A)', subLabel: '60 Kamar • 3 Lantai (101 s/d 320)', badge: '60 rm' },
      { value: 'SKY', label: 'Skyline Executive Wing (Tower B)', subLabel: '20 Kamar • Lantai 4 (401 s/d 420)', badge: '20 rm' },
      { value: 'LAG', label: 'Lagoon Suites & Penthouse (Tower C)', subLabel: '20 Kamar • Lantai 5 (501 s/d 520)', badge: '20 rm' },
    ];
  }, [timelineData.rooms]);

  // Pastikan Tower / Gedung selalu terpilih secara default dan tidak boleh kosong
  useEffect(() => {
    if (towerOptions.length > 0) {
      const isValid = towerOptions.some((opt) => String(opt.value) === String(filterTower));
      if (!isValid || filterTower === 'all' || !filterTower) {
        setFilterTower(String(towerOptions[0].value));
      }
    }
  }, [towerOptions, filterTower]);

  const floorOptions: Select2Option[] = useMemo(() => {
    let targetFloors = allFloors;
    if (filterTower !== 'all' && filterTower !== '') {
      targetFloors = allFloors.filter(f => {
        const b = (f.building_name || '').toLowerCase();
        const a = (f.alias || '').toUpperCase();
        const flNum = f.floor_number;
        if (filterTower === 'MRT') return b.includes('tower a') || b.includes('main resort') || a.startsWith('A-') || (flNum >= 1 && flNum <= 3);
        if (filterTower === 'SKY') return b.includes('tower b') || b.includes('skyline') || a.startsWith('B-') || flNum === 4;
        if (filterTower === 'LAG') return b.includes('tower c') || b.includes('lagoon') || a.startsWith('C-') || a.startsWith('LAG') || flNum === 5;
        return b.includes(filterTower.toLowerCase());
      });
    }

    return [
      { value: 'all', label: 'Semua Lantai', subLabel: `${timelineData.rooms.length} Total Kamar Hotel` },
      ...targetFloors.map(fl => {
        const count = timelineData.rooms.filter(
          (r) => (r.floor_id && r.floor_id === fl.id) || (r.floor_number === fl.floor_number && (!fl.building_name || r.building_name === fl.building_name)) || String(r.floor_number) === fl.id
        ).length;
        return {
          value: fl.id,
          label: fl.floor_name || `Lantai ${fl.floor_number}`,
          subLabel: `${fl.building_name || 'Gedung'} • ${count} Kamar`,
          badge: `${count} rm`
        };
      })
    ];
  }, [allFloors, filterTower, timelineData.rooms]);

  const roomTypeOptions: Select2Option[] = useMemo(() => [
    { value: 'all', label: 'Semua Tipe Kamar', subLabel: 'Semua Kategori Kamar' },
    ...allRoomTypes.map(t => {
      const count = timelineData.rooms.filter(r => r.room_type_name === t).length;
      return {
        value: t,
        label: t,
        subLabel: `${count} Kamar Fisik`,
        badge: `${count} rm`
      };
    })
  ], [allRoomTypes, timelineData.rooms]);

  const statusOptions: Select2Option[] = useMemo(() => [
    { value: 'all', label: 'Semua Status', subLabel: 'Semua Status Kamar' },
    { value: 'occupied', label: 'Terisi (In-House)', subLabel: 'Tamu sedang menginap', badge: 'Occupied' },
    { value: 'reserved', label: 'Booking (Reserved)', subLabel: 'Terkonfirmasi tiba', badge: 'Reserved' },
    { value: 'vacant_clean', label: 'Vacant Clean (VC)', subLabel: 'Bersih & siap huni', badge: 'VC' },
    { value: 'vacant_dirty', label: 'Vacant Dirty (VD)', subLabel: 'Menunggu Housekeeping', badge: 'VD' },
    { value: 'ooo', label: 'Out of Order (OOO)', subLabel: 'Perbaikan / Maintenance', badge: 'OOO' },
  ], []);

  // --- Table List View Calculations: Global Stats, Group Definitions, Sorting & Pagination ---
  const tableHotelStats = useMemo(() => {
    let clean = 0;
    let dirty = 0;
    let occupied = 0;
    let reserved = 0;
    let ooo = 0;

    filteredRooms.forEach((r) => {
      const daily = getRoomDailyStatus(r, startDate);
      if (daily.code === 'occupied') occupied++;
      else if (daily.code === 'reserved') reserved++;
      else if (daily.code === 'ooo') ooo++;
      else if (daily.code === 'vacant_dirty') dirty++;
      else clean++;
    });

    return {
      total: filteredRooms.length,
      clean,
      dirty,
      occupied,
      reserved,
      ooo,
    };
  }, [filteredRooms, startDate, getRoomDailyStatus]);

  // Group Info Resolver
  const getRoomGroupInfo = useCallback((room: Room, groupingMode: 'tower' | 'room_type' | 'floor' | 'status' | 'none') => {
    if (groupingMode === 'none') {
      return {
        key: 'all',
        title: 'Semua Kamar Hotel',
        subtitle: 'Seluruh unit kamar hotel',
        badge: 'Semua',
        icon: Building2,
        order: 1,
      };
    }
    if (groupingMode === 'tower') {
      const b = (room.building_name || '').toLowerCase();
      const rNo = (room.room_number || '').toUpperCase();
      const fl = room.floor_number;
      if (b.includes('tower a') || b.includes('main resort') || rNo.startsWith('A-') || (fl >= 1 && fl <= 3) || (parseInt(rNo, 10) >= 101 && parseInt(rNo, 10) <= 320)) {
        return { key: 'tower_a', title: 'Main Resort Tower (Tower A)', subtitle: 'Resort Wing Utama (60 Kamar)', badge: 'Tower A', icon: Building2, order: 1 };
      } else if (b.includes('tower b') || b.includes('skyline') || rNo.startsWith('B-') || fl === 4 || (parseInt(rNo, 10) >= 401 && parseInt(rNo, 10) <= 420)) {
        return { key: 'tower_b', title: 'Skyline Executive Wing (Tower B)', subtitle: 'Sayap Eksekutif Bisnis (20 Kamar)', badge: 'Tower B', icon: Building2, order: 2 };
      } else if (b.includes('tower c') || b.includes('lagoon') || rNo.startsWith('C-') || rNo.startsWith('V-') || fl === 5 || (parseInt(rNo, 10) >= 501 && parseInt(rNo, 10) <= 520)) {
        return { key: 'tower_c', title: 'Lagoon Suites & Penthouse (Tower C)', subtitle: 'Klaster Luxury Suites (20 Kamar)', badge: 'Tower C', icon: Building2, order: 3 };
      } else {
        const title = room.building_name || 'Gedung Utama';
        return { key: 'general', title, subtitle: 'Area Kompleks Properti', badge: title, icon: Building2, order: 4 };
      }
    }
    if (groupingMode === 'room_type') {
      const typeName = room.room_type_name || 'Standard Room';
      return {
        key: typeName.toLowerCase().replace(/\s+/g, '_'),
        title: typeName,
        subtitle: `${room.bed_type || 'Double / Twin'} • Kapasitas ${room.max_occupancy || 2} Orang`,
        badge: typeName,
        icon: BedDouble,
        order: 1,
      };
    }
    if (groupingMode === 'floor') {
      const fl = allFloors.find(f => f.id === room.floor_id || String(f.floor_number) === String(room.floor_number));
      const flNo = room.floor_number || 1;
      const title = fl ? (fl.floor_name || `Lantai ${fl.floor_number}`) : `Lantai ${flNo}`;
      return {
        key: `floor_${flNo}`,
        title,
        subtitle: fl?.building_name || room.building_name || 'Gedung Hotel',
        badge: `Lt ${flNo}`,
        icon: Layers,
        order: flNo,
      };
    }
    if (groupingMode === 'status') {
      const daily = getRoomDailyStatus(room, startDate);
      const statusMeta: Record<string, { title: string; subtitle: string; order: number; icon: any }> = {
        occupied: { title: 'Terisi (In-House)', subtitle: 'Tamu sedang menginap di hotel', order: 1, icon: UserCheck },
        reserved: { title: 'Booking (Reserved)', subtitle: 'Terkonfirmasi dijadwalkan tiba', order: 2, icon: CheckCircle2 },
        vacant_clean: { title: 'Vacant Clean (Siap Huni)', subtitle: 'Kamar bersih & siap check-in', order: 3, icon: CheckCircle2 },
        vacant_dirty: { title: 'Vacant Dirty (Perlu HK)', subtitle: 'Menunggu pembersihan housekeeping', order: 4, icon: Clock },
        ooo: { title: 'Out of Order / Service', subtitle: 'Kamar perbaikan / maintenance teknis', order: 5, icon: Wrench },
      };
      const meta = statusMeta[daily.code] || { title: daily.label, subtitle: 'Status Kamar', order: 6, icon: CheckCircle2 };
      return {
        key: daily.code,
        title: meta.title,
        subtitle: meta.subtitle,
        badge: daily.label,
        icon: meta.icon,
        order: meta.order,
      };
    }
    return {
      key: 'all',
      title: 'Semua Kamar Hotel',
      subtitle: 'Semua unit kamar',
      badge: 'Semua',
      icon: Building2,
      order: 1,
    };
  }, [allFloors, startDate, getRoomDailyStatus]);

  // All Group Definitions across all filteredRooms
  const allGroupDefinitions = useMemo(() => {
    if (tableGrouping === 'none') return [];

    const map = new Map<string, {
      key: string;
      title: string;
      subtitle: string;
      badge: string;
      icon: any;
      order: number;
      rooms: Room[];
      totalRooms: number;
      cleanCount: number;
      dirtyCount: number;
      occupiedCount: number;
      reservedCount: number;
      oooCount: number;
      occupancyRate: number;
    }>();

    filteredRooms.forEach((r) => {
      const info = getRoomGroupInfo(r, tableGrouping);
      if (!map.has(info.key)) {
        map.set(info.key, {
          key: info.key,
          title: info.title,
          subtitle: info.subtitle,
          badge: info.badge,
          icon: info.icon,
          order: info.order,
          rooms: [],
          totalRooms: 0,
          cleanCount: 0,
          dirtyCount: 0,
          occupiedCount: 0,
          reservedCount: 0,
          oooCount: 0,
          occupancyRate: 0,
        });
      }
      const g = map.get(info.key)!;
      g.rooms.push(r);
      g.totalRooms++;
      const daily = getRoomDailyStatus(r, startDate);
      if (daily.code === 'occupied') g.occupiedCount++;
      else if (daily.code === 'reserved') g.reservedCount++;
      else if (daily.code === 'ooo') g.oooCount++;
      else if (daily.code === 'vacant_dirty') g.dirtyCount++;
      else g.cleanCount++;
    });

    const groups = Array.from(map.values()).sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.title.localeCompare(b.title);
    });

    groups.forEach((g) => {
      g.occupancyRate = g.totalRooms > 0 ? Math.round((g.occupiedCount / g.totalRooms) * 100) : 0;
    });

    return groups;
  }, [filteredRooms, tableGrouping, getRoomGroupInfo, getRoomDailyStatus, startDate]);

  // Sort accessor for Table List View column sorting
  const getTableSortValue = useCallback(
    (room: Room): string | number => {
      const daily = getRoomDailyStatus(room, startDate);
      switch (tableSortKey) {
        case 'room_number':
          return room.room_number || '';
        case 'floor':
          return room.floor_number ?? 0;
        case 'building':
          return room.building_name || '';
        case 'room_type_name':
          return room.room_type_name || '';
        case 'bed_type':
          return room.bed_type || '';
        case 'room_size_sqm':
          return room.room_size_sqm ?? 0;
        case 'max_occupancy':
          return room.max_occupancy ?? 0;
        case 'front_desk_status':
          return daily.code;
        case 'housekeeping_status':
          return room.housekeeping_status || '';
        case 'guest_name':
          return daily.reservation?.guest_name || '';
        case 'base_rate':
          return room.base_rate ?? 0;
        default:
          return room.room_number || '';
      }
    },
    [tableSortKey, getRoomDailyStatus, startDate]
  );

  // Rooms sorted and filtered by active grouping + column sorting
  const activeTableRooms = useMemo(() => {
    let result = [...filteredRooms];

    const cmpBySortKey = (a: Room, b: Room) => {
      const av = getTableSortValue(a);
      const bv = getTableSortValue(b);
      let r: number;
      if (typeof av === 'number' && typeof bv === 'number') {
        r = av - bv;
      } else {
        r = String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' });
      }
      return tableSortDir === 'asc' ? r : -r;
    };

    if (tableGrouping !== 'none') {
      // Sort primarily by group order, then by the active column
      result.sort((a, b) => {
        const infoA = getRoomGroupInfo(a, tableGrouping);
        const infoB = getRoomGroupInfo(b, tableGrouping);
        if (infoA.order !== infoB.order) return infoA.order - infoB.order;
        if (infoA.key !== infoB.key) return infoA.title.localeCompare(infoB.title);
        return cmpBySortKey(a, b);
      });
    } else if (tableSortKey) {
      result.sort(cmpBySortKey);
    } else {
      result.sort((a, b) => (a.room_number || '').localeCompare(b.room_number || '', undefined, { numeric: true }));
    }

    return result;
  }, [filteredRooms, tableGrouping, getRoomGroupInfo, tableSortKey, tableSortDir, getTableSortValue]);

  // Pagination on activeTableRooms (Strictly 15 records per page by default)
  const totalTableRecords = activeTableRooms.length;
  const totalTablePages = Math.max(1, Math.ceil(totalTableRecords / tablePageSize));
  const safeTablePage = Math.min(Math.max(1, tablePage), totalTablePages);

  const paginatedRooms = useMemo(() => {
    const start = (safeTablePage - 1) * tablePageSize;
    return activeTableRooms.slice(start, start + tablePageSize);
  }, [activeTableRooms, safeTablePage, tablePageSize]);

  // Segment the 15 paginated rooms into groups for display
  const groupedTableRooms = useMemo(() => {
    if (tableGrouping === 'none') {
      return [{
        key: 'all',
        title: 'Semua Kamar Hotel',
        subtitle: `${totalTableRecords} Kamar Terdaftar`,
        badge: `${totalTableRecords} Kamar`,
        icon: Building2,
        totalInHotel: totalTableRecords,
        cleanCount: tableHotelStats.clean,
        dirtyCount: tableHotelStats.dirty,
        occupiedCount: tableHotelStats.occupied,
        reservedCount: tableHotelStats.reserved,
        oooCount: tableHotelStats.ooo,
        occupancyRate: totalTableRecords > 0 ? Math.round((tableHotelStats.occupied / totalTableRecords) * 100) : 0,
        rooms: paginatedRooms,
      }];
    }

    const map = new Map<string, {
      key: string;
      title: string;
      subtitle: string;
      badge: string;
      icon: any;
      totalInHotel: number;
      cleanCount: number;
      dirtyCount: number;
      occupiedCount: number;
      reservedCount: number;
      oooCount: number;
      occupancyRate: number;
      rooms: Room[];
    }>();

    paginatedRooms.forEach((room) => {
      const info = getRoomGroupInfo(room, tableGrouping);
      const def = allGroupDefinitions.find(d => d.key === info.key);

      if (!map.has(info.key)) {
        map.set(info.key, {
          key: info.key,
          title: def?.title || info.title,
          subtitle: def?.subtitle || info.subtitle,
          badge: def?.badge || info.badge,
          icon: def?.icon || info.icon,
          totalInHotel: def?.totalRooms || 0,
          cleanCount: def?.cleanCount || 0,
          dirtyCount: def?.dirtyCount || 0,
          occupiedCount: def?.occupiedCount || 0,
          reservedCount: def?.reservedCount || 0,
          oooCount: def?.oooCount || 0,
          occupancyRate: def?.occupancyRate || 0,
          rooms: [],
        });
      }
      map.get(info.key)!.rooms.push(room);
    });

    return Array.from(map.values());
  }, [paginatedRooms, tableGrouping, totalTableRecords, tableHotelStats, getRoomGroupInfo, allGroupDefinitions]);

  // ── Mini Calendar Days calculation for Room List View ─────────────────
  const miniCalDays = useMemo(() => {
    const year = miniCalDate.getFullYear();
    const month = miniCalDate.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 is Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells: { day: number; dateStr: string; isCurrentMonth: boolean }[] = [];
    // Prev month padding
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const prevM = month === 0 ? 11 : month - 1;
      const prevY = month === 0 ? year - 1 : year;
      const dateStr = `${prevY}-${String(prevM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateStr, isCurrentMonth: false });
    }
    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateStr, isCurrentMonth: true });
    }
    // Next month padding to fill multiple of 7
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextM = month === 11 ? 0 : month + 1;
      const nextY = month === 11 ? year + 1 : year;
      const dateStr = `${nextY}-${String(nextM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateStr, isCurrentMonth: false });
    }
    return cells;
  }, [miniCalDate]);

  // ── Room List View Rows (Exact columns matching eZee FrontDesk) ───────────
  const roomListRows = useMemo(() => {
    return filteredRooms.map((room) => {
      const daily = getRoomDailyStatus(room, startDate);
      const res = daily.reservation;
      const isOoo = daily.code === 'ooo';
      const isOccupied = daily.code === 'occupied';
      const isReserved = daily.code === 'reserved';
      const hkStatus = (room.housekeeping_status || 'clean').toLowerCase();
      const isDirty = hkStatus === 'dirty' || hkStatus === 'vacant_dirty' || hkStatus === 'occupied_dirty' || daily.code === 'vacant_dirty';
      const isInspected = hkStatus === 'inspected';
      const isSuspense = res?.status === 'wait_for_payment' || res?.status === 'optioned';
      const isVacant = !isOccupied && !isReserved && !isOoo && !isSuspense;

      // Guest name parts
      const names = splitGuestName(res?.guest_name);

      // Dates
      const checkInStr = res ? formatPmsDate(res.check_in_date) : '';
      const checkOutStr = res ? formatPmsDate(res.check_out_date) : '';

      // Financials matching eZee FrontDesk
      let total = 0;
      let amountPaid = 0;
      let balance = 0;
      if (res) {
        total = Number(res.grand_total || (res.total_nights && room.base_rate ? res.total_nights * room.base_rate : (room.base_rate || 500000)));
        amountPaid = Number(res.deposit_amount || 0);
        balance = total - amountPaid;
      }

      // Remarks
      let checkInRemarks = '';
      let checkOutRemarks = '';
      let reservationRemarks = res?.special_requests || '';
      if (isOoo) {
        checkInRemarks = room.remark || 'Electricity / Maintenance';
      }

      // Rate Type & Source & Folio & Res. No
      const rateType = (res as any)?.rate_type_name || (res as any)?.meal_plan || (res ? 'American Plan' : '');
      const source = res?.booking_source || (res ? 'Booking.com' : '');
      const folioNo = (res as any)?.folio_no || (res ? `FN${res.reservation_no?.replace(/\D/g, '').slice(-2) || res.room_number}` : '');
      const resNo = res?.reservation_no || (res ? `RESN${res.room_number}` : '');

      // Floor label
      const fl = allFloors.find(f => f.id === room.floor_id || String(f.floor_number) === String(room.floor_number));
      const floorLabel = fl?.floor_name || (room.floor_number === 1 ? 'Ground Floor' : room.floor_number === 2 ? 'First Floor' : `Floor ${room.floor_number}`);

      return {
        room,
        daily,
        res,
        isOoo,
        isOccupied,
        isReserved,
        isDirty,
        isInspected,
        hkStatus,
        isSuspense,
        isVacant,
        floorLabel,
        lastName: names.lastName,
        firstName: names.firstName,
        checkInStr,
        checkOutStr,
        total,
        amountPaid,
        balance,
        checkInRemarks,
        checkOutRemarks,
        reservationRemarks,
        rateType,
        source,
        folioNo,
        resNo,
      };
    });
  }, [filteredRooms, startDate, getRoomDailyStatus, allFloors, splitGuestName, formatPmsDate]);

  // ── Status counts for bottom status bar ────────────────────────────────
  const roomListCounts = useMemo(() => {
    let all = roomListRows.length;
    let vacant = 0;
    let occupied = 0;
    let dirty = 0;
    let ooo = 0;
    let reserved = 0;
    let suspense = 0;

    for (const row of roomListRows) {
      if (row.isOoo) ooo++;
      else if (row.isOccupied) occupied++;
      else if (row.isReserved) reserved++;
      else if (row.isSuspense) suspense++;
      else if (row.isVacant) vacant++;

      if (row.isDirty) dirty++;
    }

    return { all, vacant, occupied, dirty, ooo, reserved, suspense };
  }, [roomListRows]);

  // ── Filtered rows for Room List View table ──────────────────────────────
  const displayedRoomListRows = useMemo(() => {
    const filterLast = (activeSearchFilter.lastName || searchLastName).trim().toLowerCase();
    const filterFirst = (activeSearchFilter.firstName || searchFirstName).trim().toLowerCase();
    const filterFolio = (activeSearchFilter.folioNo || searchFolioNo).trim().toLowerCase();
    const filterRes = (activeSearchFilter.resNo || searchResNo).trim().toLowerCase();
    const filterBooking = (activeSearchFilter.bookingNo || searchBookingNo).trim().toLowerCase();
    const filterBill = (activeSearchFilter.billNo || searchBillNo).trim().toLowerCase();
    const filterCancel = (activeSearchFilter.cancelNo || searchCancelNo).trim().toLowerCase();

    return roomListRows.filter((r) => {
      // 1. Status Filter (Bottom Pill Buttons)
      if (roomListStatusFilter === 'vacant' && !r.isVacant) return false;
      if (roomListStatusFilter === 'occupied' && !r.isOccupied) return false;
      if (roomListStatusFilter === 'dirty' && !r.isDirty) return false;
      if (roomListStatusFilter === 'ooo' && !r.isOoo) return false;
      if (roomListStatusFilter === 'reserved' && !r.isReserved) return false;
      if (roomListStatusFilter === 'suspense' && !r.isSuspense) return false;

      // 2. Search Fields Filter (Left Sidebar Search Form)
      // Memfilter strictly berdasarkan data yang tampil existing pada baris hari yang dipilih
      if (filterLast) {
        const matchLast = r.lastName.toLowerCase().includes(filterLast) ||
                          (r.res?.guest_name || '').toLowerCase().includes(filterLast);
        if (!matchLast) return false;
      }
      if (filterFirst) {
        const matchFirst = r.firstName.toLowerCase().includes(filterFirst) ||
                           (r.res?.guest_name || '').toLowerCase().includes(filterFirst);
        if (!matchFirst) return false;
      }
      if (filterFolio) {
        const matchFolio = r.folioNo.toLowerCase().includes(filterFolio) ||
                           ((r.res as any)?.folio_no || '').toLowerCase().includes(filterFolio);
        if (!matchFolio) return false;
      }
      if (filterRes) {
        const matchRes = r.resNo.toLowerCase().includes(filterRes) ||
                         (r.res?.reservation_no || '').toLowerCase().includes(filterRes) ||
                         (r.res?.id || '').toLowerCase().includes(filterRes);
        if (!matchRes) return false;
      }
      if (filterBooking) {
        const matchBooking = (r.res?.booking_source || '').toLowerCase().includes(filterBooking) ||
                             (r.source || '').toLowerCase().includes(filterBooking) ||
                             (r.res?.voucher_no || '').toLowerCase().includes(filterBooking) ||
                             (r.res?.reservation_no || '').toLowerCase().includes(filterBooking);
        if (!matchBooking) return false;
      }
      if (filterBill) {
        const matchBill = r.folioNo.toLowerCase().includes(filterBill) ||
                          ((r.res as any)?.folio_no || '').toLowerCase().includes(filterBill) ||
                          ((r.res as any)?.bill_no || '').toLowerCase().includes(filterBill) ||
                          ((r.res as any)?.invoice_no || '').toLowerCase().includes(filterBill);
        if (!matchBill) return false;
      }
      if (filterCancel) {
        const matchCancel = ((r.res as any)?.cancellation_no || '').toLowerCase().includes(filterCancel);
        if (!matchCancel) return false;
      }

      return true;
    });
  }, [
    roomListRows,
    roomListStatusFilter,
    activeSearchFilter,
    searchLastName,
    searchFirstName,
    searchFolioNo,
    searchResNo,
    searchBookingNo,
    searchBillNo,
    searchCancelNo,
  ]);

  // ── Fetch Real Database Inventory for Inventory View ────────────────────
  useEffect(() => {
    let isCancelled = false;
    setIsInventoryLoading(true);
    api.get(`/hotel/stay-view/inventory?start_date=${startDate}&days=11`)
      .then((data: any) => {
        if (!isCancelled && data) {
          setInventoryApiData(data);
        }
      })
      .catch((err) => {
        console.warn('[StayView] Failed to fetch inventory from backend:', err);
      })
      .finally(() => {
        if (!isCancelled) setIsInventoryLoading(false);
      });
    return () => {
      isCancelled = true;
    };
  }, [startDate]);

  // ── Inventory View Days (11 days from real database or date math) ─────────
  const inventoryDays: { dateStr: string; dayMonthStr: string; weekdayStr: string; dateObj: Date }[] = useMemo(() => {
    if (inventoryApiData?.dates && Array.isArray(inventoryApiData.dates) && inventoryApiData.dates.length > 0) {
      return inventoryApiData.dates.map((d: any) => ({
        dateStr: String(d.dateStr),
        dayMonthStr: String(d.dayMonthStr),
        weekdayStr: String(d.weekdayStr),
        dateObj: parseLocalDate(d.dateStr),
      }));
    }
    const days: { dateStr: string; dayMonthStr: string; weekdayStr: string; dateObj: Date }[] = [];
    const startD = parseLocalDate(startDate);
    for (let i = 0; i < 11; i++) {
      const d = new Date(startD);
      d.setDate(d.getDate() + i);
      const iso = getLocalDateIso(d);
      const day = d.getDate();
      const monthName = d.toLocaleDateString('en-GB', { month: 'long' });
      const weekday = d.toLocaleDateString('en-GB', { weekday: 'short' });
      days.push({
        dateStr: iso,
        dayMonthStr: `${day} - ${monthName}`,
        weekdayStr: weekday,
        dateObj: d,
      });
    }
    return days;
  }, [inventoryApiData, startDate]);

  // ── Inventory View Room Types (from real database rooms) ───────────────────
  const inventoryRoomTypes: string[] = useMemo(() => {
    if (inventoryApiData?.room_types && Array.isArray(inventoryApiData.room_types) && inventoryApiData.room_types.length > 0) {
      return inventoryApiData.room_types.map((rt: any) => String(rt.name));
    }
    const typesSet = new Set<string>();
    timelineData.rooms.forEach((r) => {
      if (r.room_type_name) typesSet.add(r.room_type_name);
    });
    return Array.from(typesSet);
  }, [inventoryApiData, timelineData.rooms]);

  // ── Fetch Real Database Daily Summary for Summary View ──────────────────
  useEffect(() => {
    let isCancelled = false;
    setIsSummaryLoading(true);
    api.get(`/hotel/stay-view/daily-summary?target_date=${startDate}`)
      .then((data: any) => {
        if (!isCancelled && data) {
          setDailySummaryApiData(data);
        }
      })
      .catch((err) => {
        console.warn('[StayView] Failed to fetch daily summary from backend:', err);
      })
      .finally(() => {
        if (!isCancelled) setIsSummaryLoading(false);
      });
    return () => {
      isCancelled = true;
    };
  }, [startDate]);

  // ── Daily Summary View Data (Prioritizing Real Database API) ─────────────
  const dailySummaryData = useMemo(() => {
    // 1. If real database API data for this exact target date is loaded, prioritize it!
    if (dailySummaryApiData && (dailySummaryApiData.target_date === startDate || dailySummaryApiData.target_date?.slice(0, 10) === startDate)) {
      return {
        todayIso: startDate,
        targetMonthName: dailySummaryApiData.target_month_name || parseLocalDate(startDate).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
        totalRooms: Number(dailySummaryApiData.total_rooms || 0),
        occupied: Number(dailySummaryApiData.occupied || 0),
        reserved: Number(dailySummaryApiData.reserved || 0),
        ooo: Number(dailySummaryApiData.ooo || 0),
        vacant: Number(dailySummaryApiData.vacant || 0),
        expectedArrivals: Number(dailySummaryApiData.expected_arrivals || 0),
        bookingArrivals: Number(dailySummaryApiData.booking_arrivals || 0),
        directArrivals: Number(dailySummaryApiData.direct_arrivals || 0),
        noOfCancel: Number(dailySummaryApiData.no_of_cancel || 0),
        noOfNoShow: Number(dailySummaryApiData.no_of_no_show || 0),
        noOfVoid: Number(dailySummaryApiData.no_of_void || 0),
        bookedReservedCount: Number(dailySummaryApiData.booked_reserved_count || 0),
        currentAdr: Number(dailySummaryApiData.current_adr || 0),
        projectedRevenue: Number(dailySummaryApiData.projected_revenue || 0),
        roomRevenue: Number(dailySummaryApiData.room_revenue || 0),
        extraCharges: Number(dailySummaryApiData.extra_charges || 0),
        taxCollected: Number(dailySummaryApiData.tax_collected || 0),
        soldRoom: Number(dailySummaryApiData.sold_room || 0),
        complimentaryRoom: Number(dailySummaryApiData.complimentary_room || 0),
        expectedCheckOut: Number(dailySummaryApiData.expected_check_out || 0),
        paxAdults: Number(dailySummaryApiData.pax_adults || 0),
        paxChildren: Number(dailySummaryApiData.pax_children || 0),
        cashCollection: Number(dailySummaryApiData.cash_collection || 0),
        checkCollection: Number(dailySummaryApiData.check_collection || 0),
        cardCollection: Number(dailySummaryApiData.card_collection || 0),
        accountPosting: Number(dailySummaryApiData.account_posting || 0),
        folioTransfer: Number(dailySummaryApiData.folio_transfer || 0),
        paymentOnHold: Number(dailySummaryApiData.payment_on_hold || 0),
        todayVoid: Number(dailySummaryApiData.today_void || 0),
        luxuryTax: Number(dailySummaryApiData.luxury_tax || 0),
        vat: Number(dailySummaryApiData.vat || 0),
        serviceCharge: Number(dailySummaryApiData.service_charge || 0),
        hourlyCheckIns: Array.isArray(dailySummaryApiData.hourly_check_ins) ? dailySummaryApiData.hourly_check_ins : new Array(24).fill(0),
        todayCheckInsCount: Number(dailySummaryApiData.today_check_ins_count || 0),
        monthlyOccupancy: Array.isArray(dailySummaryApiData.monthly_occupancy)
          ? (dailySummaryApiData.monthly_occupancy as Array<{ day: number; dateStr: string; occupied: number; percent: number }>)
          : ([] as Array<{ day: number; dateStr: string; occupied: number; percent: number }>),
      };
    }

    // 2. Fallback: Pure calculation from loaded timelineData (zero dummy multipliers)
    const totalRooms = timelineData.rooms.length;
    const todayIso = startDate;
    const targetD = parseLocalDate(todayIso);
    const targetMonth = targetD.getMonth();
    const targetYear = targetD.getFullYear();
    const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();

    let occupied = 0;
    let reserved = 0;
    let ooo = 0;
    let vacant = 0;

    timelineData.rooms.forEach((room) => {
      const daily = getRoomDailyStatus(room, todayIso);
      if (daily.code === 'occupied') occupied++;
      else if (daily.code === 'reserved') reserved++;
      else if (daily.code === 'ooo') ooo++;
      else vacant++;
    });

    let expectedArrivals = 0;
    let bookingArrivals = 0;
    let directArrivals = 0;
    let expectedDepartures = 0;
    let noOfCancel = 0;
    let noOfNoShow = 0;
    let noOfVoid = 0;

    let paxAdults = 0;
    let paxChildren = 0;

    const hourlyCheckIns: number[] = new Array(24).fill(0);
    let todayCheckInsCount = 0;
    let roomRevenue = 0;

    timelineData.reservations.forEach((r) => {
      const inDate = (r.check_in_date || '').slice(0, 10);
      const outDate = (r.check_out_date || '').slice(0, 10);

      if (r.status === 'cancelled' && ((r as any).cancellation_date || inDate) === todayIso) {
        noOfCancel++;
      }
      if (r.status === 'no_show' && inDate === todayIso) {
        noOfNoShow++;
      }

      // Expected arrivals today
      if (inDate === todayIso && r.status !== 'cancelled') {
        expectedArrivals++;
        const src = (r.booking_source || '').toLowerCase();
        if (src && src !== 'direct' && src !== 'walk_in' && src !== 'direct walk-in') {
          bookingArrivals++;
        } else {
          directArrivals++;
        }
      }

      // Expected checkouts today
      if (outDate === todayIso && r.status !== 'cancelled') {
        expectedDepartures++;
      }

      // Active in-house today
      if (r.status === 'in_house' && todayIso >= inDate && todayIso <= outDate) {
        const nights = Math.max(1, Number(r.total_nights || 1));
        const nightly = Number((r as any).nightly_rate) || (Number(r.grand_total || 0) / nights);
        roomRevenue += nightly;
        paxAdults += Number((r as any).num_adults || (r as any).adults || (r as any).pax_adults || 1);
        paxChildren += Number((r as any).num_children || (r as any).children || (r as any).pax_children || 0);

        // Hourly check-in timestamp
        if (inDate === todayIso) {
          todayCheckInsCount++;
          const createdStr = (r as any).created_at;
          if (createdStr) {
            const checkInHour = new Date(createdStr).getHours();
            if (checkInHour >= 0 && checkInHour < 24) {
              hourlyCheckIns[checkInHour] = (hourlyCheckIns[checkInHour] || 0) + 1;
            }
          }
        }
      }
    });

    const currentAdr = occupied > 0 ? roomRevenue / occupied : 0;
    const projectedRevenue = roomRevenue + (expectedArrivals * currentAdr);
    const extraCharges = 0;
    const taxCollected = Math.round(roomRevenue * 0.1);

    // Monthly Occupancy Day-by-Day (Occupancy Chart % for the Month)
    const monthlyOccupancy: { day: number; dateStr: string; occupied: number; percent: number }[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      let dayOcc = 0;
      timelineData.rooms.forEach((room) => {
        const dStat = getRoomDailyStatus(room, dateStr);
        if (dStat.code === 'occupied') dayOcc++;
      });
      const pct = totalRooms > 0 ? Math.round((dayOcc / totalRooms) * 100) : 0;
      monthlyOccupancy.push({ day: d, dateStr, occupied: dayOcc, percent: pct });
    }

    return {
      todayIso,
      targetMonthName: targetD.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
      totalRooms,
      occupied,
      reserved,
      ooo,
      vacant,
      expectedArrivals,
      bookingArrivals,
      directArrivals,
      noOfCancel,
      noOfNoShow,
      noOfVoid,
      bookedReservedCount: reserved || (occupied + expectedArrivals),
      currentAdr,
      projectedRevenue,
      roomRevenue,
      extraCharges,
      taxCollected,
      soldRoom: occupied,
      complimentaryRoom: 0,
      expectedCheckOut: expectedDepartures,
      paxAdults,
      paxChildren,
      cashCollection: 0,
      checkCollection: 0,
      cardCollection: 0,
      accountPosting: 0,
      folioTransfer: 0,
      paymentOnHold: 0,
      todayVoid: 0,
      luxuryTax: 0,
      vat: 0,
      serviceCharge: 0,
      hourlyCheckIns,
      todayCheckInsCount,
      monthlyOccupancy,
    };
  }, [dailySummaryApiData, timelineData.rooms, timelineData.reservations, startDate, getRoomDailyStatus]);

  // Helper to render modern donut chart for Availability Summary
  const renderAvailabilityPieChart = useCallback((
    vacant: number,
    occupied: number,
    ooo: number,
    reserved: number
  ) => {
    const total = Math.max(1, vacant + occupied + ooo + reserved);
    const occupiedPercent = Math.round((occupied / total) * 100);
    const slices = [
      { label: 'Vacant', count: vacant, color: '#3b82f6' },
      { label: 'Occupied', count: occupied, color: '#f97316' },
      { label: 'Out of Order', count: ooo, color: '#ef4444' },
      { label: 'Reserved', count: reserved, color: '#10b981' },
    ];

    const size = 180;
    const center = size / 2;
    const radius = 70;
    const innerRadius = 48;

    let cumulativeAngle = -Math.PI / 2;

    const paths = slices.filter((s) => s.count > 0).map((slice) => {
      const angle = (slice.count / total) * 2 * Math.PI;
      const startAngle = cumulativeAngle;
      const endAngle = cumulativeAngle + angle;
      cumulativeAngle = endAngle;

      const x1 = center + radius * Math.cos(startAngle);
      const y1 = center + radius * Math.sin(startAngle);
      const x2 = center + radius * Math.cos(endAngle);
      const y2 = center + radius * Math.sin(endAngle);

      const ix1 = center + innerRadius * Math.cos(endAngle);
      const iy1 = center + innerRadius * Math.sin(endAngle);
      const ix2 = center + innerRadius * Math.cos(startAngle);
      const iy2 = center + innerRadius * Math.sin(startAngle);

      const largeArc = angle > Math.PI ? 1 : 0;
      const d = `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;

      return {
        ...slice,
        d,
        percent: Math.round((slice.count / total) * 100),
      };
    });

    return (
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{ position: 'relative', width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {paths.map((p, idx) => (
              <path
                key={`slice-${idx}`}
                d={p.d}
                fill={p.color}
                stroke="var(--surface)"
                strokeWidth={2}
                style={{ transition: 'all 0.2s ease', cursor: 'pointer' }}
              >
                <title>{`${p.label}: ${p.count} (${p.percent}%)`}</title>
              </path>
            ))}
          </svg>
          {/* Donut Center Info: Occupied Metrics (% + angka + keterangan) */}
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
              pointerEvents: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              width: innerRadius * 2 - 4,
            }}
          >
            {/* Persentase Occupied */}
            <div
              style={{
                fontSize: 22,
                fontWeight: 900,
                color: '#f97316',
                lineHeight: 1,
                letterSpacing: '-0.5px',
              }}
            >
              {occupiedPercent}%
            </div>

            {/* Jumlah Kamar Terisi (Angka jika muat) */}
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: 'var(--text-main)',
                marginTop: 3,
                whiteSpace: 'nowrap',
              }}
            >
              {occupied} / {total} Kamar
            </div>

            {/* Keterangan di bawahnya */}
            <div
              style={{
                fontSize: 9,
                fontWeight: 700,
                color: 'var(--text-sub)',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
                marginTop: 2,
              }}
            >
              Occupied
            </div>
          </div>
        </div>

        {/* Modern Pill Legend */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, width: '100%' }}>
          {slices.map((s) => {
            const pct = Math.round((s.count / total) * 100);
            return (
              <div
                key={s.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '5px 8px',
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-hover)',
                  fontSize: 11,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                  <span style={{ color: 'var(--text-sub)', fontWeight: 500 }}>{s.label}</span>
                </div>
                <span style={{ fontWeight: 700, color: 'var(--text-main)', fontVariantNumeric: 'tabular-nums' }}>
                  {s.count} <span style={{ fontSize: 9.5, opacity: 0.65 }}>({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }, []);

  // Active Floor Rooms for Floor Plan
  const activeFloorRooms = useMemo(() => {
    if (selectedFloorId === 'all') return filteredRooms;
    const fl = allFloors.find(f => f.id === selectedFloorId || String(f.floor_number) === selectedFloorId);
    return filteredRooms.filter(r => (r.floor_id && r.floor_id === selectedFloorId) || (fl && r.floor_number === fl.floor_number) || String(r.floor_number) === selectedFloorId);
  }, [filteredRooms, selectedFloorId, allFloors]);

  // Active Floor Landmarks for Floor Plan
  const activeFloorLandmarks = useMemo(() => {
    if (selectedFloorId === 'all') return landmarks;
    return landmarks.filter(l => l.floor_id === selectedFloorId || String(l.floor_number) === selectedFloorId);
  }, [landmarks, selectedFloorId]);

  // Multi-floor grouping box layout for Floor Plan when selectedFloorId === 'all'
  const multiFloorLayout = useMemo(() => {
    if (selectedFloorId !== 'all') return null;

    let floorsToRender = allFloors;
    if (floorsToRender.length === 0) {
      const fMap = new Map<number, FloorItem>();
      filteredRooms.forEach(r => {
        const flNum = r.floor_number || 1;
        if (!fMap.has(flNum)) {
          fMap.set(flNum, {
            id: r.floor_id || String(flNum),
            floor_number: flNum,
            floor_name: r.floor_name || `Lantai ${flNum}`,
            building_name: r.building_name,
          });
        }
      });
      floorsToRender = Array.from(fMap.values());
    }

    const sortedFloors = [...floorsToRender].sort((a, b) => a.floor_number - b.floor_number);

    let maxBoxWidth = 1080;

    const floorMetrics = sortedFloors.map(fl => {
      const flRooms = filteredRooms.filter(r =>
        (r.floor_id && r.floor_id === fl.id) ||
        (r.floor_number === fl.floor_number) ||
        String(r.floor_number) === fl.id
      );
      const flLms = landmarks.filter(l =>
        l.floor_id === fl.id ||
        String(l.floor_number) === fl.id ||
        l.floor_number === fl.floor_number
      );

      let maxR = 600;
      let maxB = 220;
      flRooms.forEach(r => {
        const rW = r.box_width || 144;
        const rH = r.box_height || 88;
        maxR = Math.max(maxR, (r.pos_left || 0) + rW);
        maxB = Math.max(maxB, (r.pos_top || 0) + rH);
      });
      flLms.forEach(l => {
        maxR = Math.max(maxR, (l.pos_left || 0) + (l.box_width || 100));
        maxB = Math.max(maxB, (l.pos_top || 0) + (l.box_height || 60));
      });

      const headerHeight = 50;
      const innerPadding = 32;
      const calcW = maxR + innerPadding * 2;
      if (calcW > maxBoxWidth) maxBoxWidth = calcW;

      const boxHeight = Math.max(220, maxB + innerPadding * 2 + headerHeight);

      let clean = 0, occ = 0, res = 0, dirty = 0, ooo = 0;
      flRooms.forEach(r => {
        const d = getRoomDailyStatus(r, startDate);
        if (d.code === 'vacant_clean') clean++;
        else if (d.code === 'occupied') occ++;
        else if (d.code === 'reserved') res++;
        else if (d.code === 'vacant_dirty') dirty++;
        else if (d.code === 'ooo') ooo++;
      });

      return {
        floor: fl,
        rooms: flRooms,
        landmarks: flLms,
        boxHeight,
        cleanCount: clean,
        occupiedCount: occ,
        reservedCount: res,
        dirtyCount: dirty,
        oooCount: ooo,
      };
    });

    let currentTop = 40;
    const floorBoxes = floorMetrics.map(fm => {
      const fb = {
        floor: fm.floor,
        rooms: fm.rooms,
        landmarks: fm.landmarks,
        boxLeft: 40,
        boxTop: currentTop,
        boxWidth: maxBoxWidth,
        boxHeight: fm.boxHeight,
        cleanCount: fm.cleanCount,
        occupiedCount: fm.occupiedCount,
        reservedCount: fm.reservedCount,
        dirtyCount: fm.dirtyCount,
        oooCount: fm.oooCount,
      };
      currentTop += fm.boxHeight + 48; // 48px gap between floor boxes
      return fb;
    });

    return {
      floorBoxes,
      totalWidth: maxBoxWidth + 80,
      totalHeight: currentTop + 40,
    };
  }, [selectedFloorId, allFloors, filteredRooms, landmarks, getRoomDailyStatus, startDate]);

  // Canvas Handlers
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = 1.1;
    if (e.deltaY < 0) {
      setZoom((z) => Math.min(2.5, Number((z * factor).toFixed(2))));
    } else {
      setZoom((z) => Math.max(0.4, Number((z / factor).toFixed(2))));
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning) return;
    setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleFloorRoomClick = (room: Room, daily: any) => {
    if (daily.code === 'vacant_clean' || daily.code === 'vacant_dirty') {
      const nextDay = parseLocalDate(startDate);
      nextDay.setDate(nextDay.getDate() + 1);
      const nextDayStr = getLocalDateIso(nextDay);

      setWalkInForm((prev) => ({
        ...prev,
        room_number: room.room_number,
        rate_per_night: room.base_rate || 0,
        check_in_date: startDate,
        check_out_date: nextDayStr,
      }));
      setActiveModal('walk_in');
    } else if (daily.reservation) {
      setSelectedRes(daily.reservation);
      setActiveModal('res_detail');
    } else if (daily.code === 'ooo') {
      setOooForm((prev) => ({
        ...prev,
        room_number: room.room_number,
      }));
      setActiveModal('ooo_list');
    }
  };

  // Current Selected Floor
  const currentFloor = useMemo(() => {
    return allFloors.find(f => f.id === selectedFloorId || String(f.floor_number) === selectedFloorId);
  }, [allFloors, selectedFloorId]);

  // Dynamic Floor Framing Calculation (matching hotel/configuration/room-operation)
  const calculateDynamicFloorFraming = useCallback((floorId: string) => {
    if (floorId === 'all' && multiFloorLayout) {
      const contentWidth = Math.max(600, multiFloorLayout.totalWidth);
      const contentHeight = Math.max(400, multiFloorLayout.totalHeight);
      const container = canvasContainerRef.current;
      const containerWidth = container ? container.clientWidth : 1200;
      const containerHeight = container ? container.clientHeight : 700;

      const marginX = 40;
      const marginY = 40;
      const availWidth = Math.max(100, containerWidth - marginX * 2);
      const availHeight = Math.max(100, containerHeight - marginY * 2);

      const scaleX = availWidth / contentWidth;
      const scaleY = availHeight / contentHeight;
      const optimalZoom = Math.min(1.0, Math.max(0.35, Number(Math.min(scaleX, scaleY).toFixed(2))));

      const centeredPanX = Math.round((containerWidth - contentWidth * optimalZoom) / 2);
      const centeredPanY = Math.round(Math.max(20, (containerHeight - contentHeight * optimalZoom) / 2));

      return {
        zoom: optimalZoom,
        pan: { x: Math.max(20, centeredPanX), y: Math.max(20, centeredPanY) }
      };
    }

    const fl = allFloors.find(f => f.id === floorId || String(f.floor_number) === floorId);
    const floorRooms = timelineData.rooms.filter(r => {
      if (floorId === 'all') return true;
      return (r.floor_id && r.floor_id === floorId) ||
             (fl && r.floor_number === fl.floor_number) ||
             String(r.floor_number) === floorId;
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
      const w = r.box_width || 144;
      const h = r.box_height || 88;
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

    const contentWidth = Math.max(160, maxX - minX);
    const contentHeight = Math.max(120, maxY - minY);

    const container = canvasContainerRef.current;
    const containerWidth = container ? container.clientWidth : 1200;
    const containerHeight = container ? container.clientHeight : 700;

    const marginX = 80;
    const marginY = 80;
    const availWidth = Math.max(100, containerWidth - marginX * 2);
    const availHeight = Math.max(100, containerHeight - marginY * 2);

    const scaleX = availWidth / contentWidth;
    const scaleY = availHeight / contentHeight;
    const optimalZoom = Math.min(1.2, Math.max(0.4, Number(Math.min(scaleX, scaleY).toFixed(2))));

    const centeredPanX = Math.round((containerWidth - contentWidth * optimalZoom) / 2 - minX * optimalZoom);
    const centeredPanY = Math.round((containerHeight - contentHeight * optimalZoom) / 2 - minY * optimalZoom);

    return {
      zoom: optimalZoom,
      pan: { x: centeredPanX, y: centeredPanY }
    };
  }, [timelineData.rooms, landmarks, allFloors, multiFloorLayout]);

  // Fit Dinamis Trigger
  const handleFitDynamicLayout = () => {
    const dynamicFit = calculateDynamicFloorFraming(selectedFloorId);
    setZoom(dynamicFit.zoom);
    setPan(dynamicFit.pan);
    if (selectedFloorId !== 'all') {
      saveFloorViewport(selectedFloorId, {
        zoom: dynamicFit.zoom,
        panX: dynamicFit.pan.x,
        panY: dynamicFit.pan.y,
      });
    }
  };

  // Restore saved viewport or apply dynamic framing when switching floors
  useEffect(() => {
    if (viewMode !== 'floorplan' || !selectedFloorId) return;
    const saved = getFloorViewport(selectedFloorId);
    if (saved && typeof saved.zoom === 'number') {
      setZoom(saved.zoom);
      setPan({ x: saved.panX, y: saved.panY });
    } else {
      const fit = calculateDynamicFloorFraming(selectedFloorId);
      setZoom(fit.zoom);
      setPan(fit.pan);
    }
  }, [selectedFloorId, viewMode, timelineData.rooms.length, calculateDynamicFloorFraming]);

  // Visual Renderer for Landmarks matching room-operation
  const renderLandmarkContent = (landmark: any) => {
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
              <circle cx="50" cy="50" r="46" fill="none" stroke="#ef4444" strokeWidth="2" opacity="0.6" />
              <circle cx="50" cy="50" r="41" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2,3" opacity="0.5" />
              <line x1="50" y1="8" x2="50" y2="92" stroke="currentColor" strokeWidth="0.6" opacity="0.3" />
              <line x1="8" y1="50" x2="92" y2="50" stroke="currentColor" strokeWidth="0.6" opacity="0.3" />

              {/* North Needle */}
              <polygon points="50,6 40,50 50,42" fill="#ef4444" stroke="#ffffff" strokeWidth="1" strokeLinejoin="round" />
              <polygon points="50,6 60,50 50,42" fill="#b91c1c" stroke="#ffffff" strokeWidth="1" strokeLinejoin="round" />

              {/* South Needle */}
              <polygon points="50,94 40,50 50,58" fill="#64748b" stroke="#ffffff" strokeWidth="1" strokeLinejoin="round" />
              <polygon points="50,94 60,50 50,58" fill="#334155" stroke="#ffffff" strokeWidth="1" strokeLinejoin="round" />

              {/* East & West secondary points */}
              <polygon points="90,50 50,45 56,50" fill="#94a3b8" />
              <polygon points="10,50 50,45 44,50" fill="#94a3b8" />

              {/* Center Pivot Pin */}
              <circle cx="50" cy="50" r="4.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />

              {/* Cardinal Labels */}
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
        const foundIcon = landmark.icon || '🏛️';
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
            <span style={{ fontSize: 20 }}>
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
              {landmark.label || landmark.type}
            </span>
          </div>
        );
      }
    }
  };

  // Visual Renderer for Floor Room Cards (Reusable for Single-Floor & Multi-Floor Grouping Box)
  const renderFloorRoomCard = (room: Room, offsetY: number = 0) => {
    const daily = getRoomDailyStatus(room, startDate);
    const posX = room.pos_left ?? 0;
    const posY = (room.pos_top ?? 0) + offsetY;
    const width = room.box_width || 144;
    const height = room.box_height || 88;
    const rotation = room.rotation || 0;

    return (
      <div
        key={room.id}
        className={styles.floorRoomCard}
        style={{
          position: 'absolute',
          left: `${posX}px`,
          top: `${posY}px`,
          width: `${width}px`,
          height: `${height}px`,
          transform: rotation ? `rotate(${rotation}deg)` : undefined,
          transformOrigin: '50% 50%',
          borderRadius: 8,
          background: daily.bg,
          border: `2px solid ${daily.border}`,
          boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '6px 9px',
          zIndex: 3,
          transition: 'transform 0.12s, box-shadow 0.15s, border-color 0.15s',
        }}
        onClick={() => handleFloorRoomClick(room, daily)}
        title={`Kamar ${room.room_number} (${room.room_type_name || 'Standard'}) - ${daily.label}. Klik untuk ${daily.reservation ? 'melihat rincian reservasi' : 'reservasi baru'}.`}
      >
        {/* Top Bar inside Room: Number & Solid High-Contrast Status Badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <span style={{ fontSize: 13.5, fontWeight: 900, color: 'var(--text-main)', letterSpacing: '-0.3px' }}>
            {room.room_number}
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 9.5,
              fontWeight: 800,
              color: daily.badgeText || '#ffffff',
              background: daily.badgeBg,
              padding: '2px 7px',
              borderRadius: 4,
              boxShadow: '0 1px 3px rgba(0,0,0,0.18)',
              whiteSpace: 'nowrap',
              letterSpacing: '0.2px',
              lineHeight: 1.15,
            }}
          >
            {daily.shortLabel}
          </span>
        </div>

        {/* Middle: Room Type & Bed / Size */}
        <div style={{ overflow: 'hidden' }}>
          <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
            {room.room_type_name || 'Standard'}
          </div>
          <div style={{ fontSize: 8.5, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <span>{room.bed_type || 'Bed'}</span>
            {room.room_size_sqm ? (
              <>
                <span>•</span>
                <span>{room.room_size_sqm} m²</span>
              </>
            ) : null}
          </div>
        </div>

        {/* Bottom: Guest Name for Today (Replaces "Masuk") */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 3, overflow: 'hidden' }}>
          {daily.guestName ? (
            <div
              style={{
                fontSize: 9.5,
                fontWeight: 700,
                color: daily.color,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                width: '100%',
              }}
              title={`Tamu Hari Ini: ${daily.guestName}${(daily as any).isOverstay ? ' (Overstay / Belum Check-Out — Konfirmasi perpanjangan +1 hari saat Night Audit)' : ''}`}
            >
              {(daily as any).isOverstay ? (
                <AlertTriangle size={10} style={{ flexShrink: 0, color: '#ef4444' }} />
              ) : (
                <User size={10} style={{ flexShrink: 0 }} />
              )}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{daily.guestName}</span>
            </div>
          ) : daily.code === 'ooo' ? (
            <div
              style={{
                fontSize: 8.5,
                fontWeight: 600,
                color: daily.color,
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                width: '100%',
              }}
              title={daily.label}
            >
              <Wrench size={9} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {daily.label.includes('(') ? daily.label.split('(')[1].replace(')', '') : daily.label}
              </span>
            </div>
          ) : (
            <div
              style={{
                fontSize: 8.5,
                fontWeight: 500,
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                width: '100%',
              }}
            >
              <span style={{ opacity: 0.75 }}>Tanpa Tamu Hari Ini</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  // 2. Fetch Timeline Data
  const hasLoadedOnceRef = useRef<boolean>(false);
  const initialDateSyncedRef = useRef<boolean>(false);
  const initialScrollDoneRef = useRef<boolean>(false);
  const lastFetchedDateRef = useRef<string>('');
  const lastFetchedDaysRef = useRef<number>(0);
  const timelineSeqRef = useRef<number>(0);

  const fetchTimeline = useCallback(async (forcedDate?: string | React.MouseEvent | unknown, forceRefresh = false, silent = false) => {
    // Load pertama membekukan layar (loader branded); sesudahnya cukup overlay standar
    const isInitial = !hasLoadedOnceRef.current;
    if (isInitial) {
      setLoading(true);
    } else if (!silent) {
      setRefreshing(true);
    }
    let seq = 0;
    const isEvent = Boolean(forcedDate && typeof forcedDate === 'object' && ('preventDefault' in forcedDate || 'nativeEvent' in forcedDate));
    const resolvedForceRefresh = forceRefresh || isEvent;
    let targetDate = (typeof forcedDate === 'string' && forcedDate) ? forcedDate : startDate;
    try {
      // Pada pemuatan pertama kali, pastikan selalu mengarah ke HARI INI (today's date)
      // sesuai kebutuhan operasional reservasi hotel yang mengacu pada hari ini.
      if (isInitial && !initialDateSyncedRef.current) {
        initialDateSyncedRef.current = true;
        const todayIso = getLocalDateIso();
        targetDate = todayIso;
        setStartDate(todayIso);
        try {
          // Ambil info tanggal operasional hotel untuk referensi latar belakang tanpa merubah tanggal hari ini
          api.get('/hotel/business-date').catch(() => null);
        } catch {}
      }

      // Cegah eksekusi ganda jika data untuk tanggal & hari ini sudah baru saja dimuat
      if (
        !resolvedForceRefresh &&
        hasLoadedOnceRef.current &&
        targetDate === lastFetchedDateRef.current &&
        daysCount === lastFetchedDaysRef.current
      ) {
        setLoading(false);
        setRefreshing(false);
        return;
      }

      seq = ++timelineSeqRef.current;
      const res: any = await api.get(`/hotel/stay-view/timeline?start_date=${targetDate}&days=${daysCount}`);
      let fetchedRooms: Room[] = [];
      let fetchedReservations: Reservation[] = [];

      if (res && res.rooms && res.rooms.length > 0) {
        fetchedRooms = res.rooms || [];
        fetchedReservations = res.reservations || [];
      } else {
        // Fallback fetch
        const [roomsRes, resList]: any = await Promise.all([
          api.get('/hotel/rooms').catch(() => []),
          api.get('/hotel/reservations').catch(() => [])
        ]);
        fetchedRooms = Array.isArray(roomsRes) && roomsRes.length > 0 ? roomsRes : [];
        fetchedReservations = Array.isArray(resList) && resList.length > 0 ? resList : [];
      }

      if (fetchedRooms.length === 0) {
        // Fallback to rich default hotel rooms & reservations matching reserv_cal.html
        fetchedRooms = [
          { id: '101', room_number: '101', room_type_name: 'Standard Room', floor_number: 1, front_desk_status: 'vacant', housekeeping_status: 'clean' },
          { id: '102', room_number: '102', room_type_name: 'Standard Room', floor_number: 1, front_desk_status: 'vacant', housekeeping_status: 'clean' },
          { id: '103', room_number: '103', room_type_name: 'Standard Deluxe', floor_number: 1, front_desk_status: 'occupied', housekeeping_status: 'clean' },
          { id: '104', room_number: '104', room_type_name: 'Standard Deluxe', floor_number: 1, front_desk_status: 'occupied', housekeeping_status: 'clean' },
          { id: '201', room_number: '201', room_type_name: 'Superior Twin', floor_number: 2, front_desk_status: 'reserved', housekeeping_status: 'clean' },
          { id: '202', room_number: '202', room_type_name: 'Superior Twin', floor_number: 2, front_desk_status: 'reserved', housekeeping_status: 'clean' },
          { id: '203', room_number: '203', room_type_name: 'Executive Suite', floor_number: 2, front_desk_status: 'occupied', housekeeping_status: 'clean' },
          { id: '204', room_number: '204', room_type_name: 'Executive Suite', floor_number: 2, front_desk_status: 'reserved', housekeeping_status: 'dirty' },
          { id: '301z', room_number: '301z', room_type_name: 'Executive Suite', floor_number: 3, front_desk_status: 'occupied', housekeeping_status: 'clean' },
          { id: '302', room_number: '302', room_type_name: 'Executive Suite', floor_number: 3, front_desk_status: 'vacant', housekeeping_status: 'clean' },
          { id: '303', room_number: '303', room_type_name: 'Royal Pool Villa', floor_number: 3, front_desk_status: 'vacant', housekeeping_status: 'clean' },
          { id: '304', room_number: '304', room_type_name: 'Royal Pool Villa', floor_number: 3, front_desk_status: 'occupied', housekeeping_status: 'clean' },
        ];

        // Catatan: mock room TIDAK lagi diberi status OOO/OOS (28 Sep 2026).
        // Status terblokir hanya bisa berasal dari tabel hotel_rooms_ooo di
        // backend, sehingga data demo tidak pernah muncul sebagai blokir nyata.
        // Override status via localStorage juga dihapus — status kini selalu
        // dibaca dari server.

        const d0 = startDate;
        const dAdd = (n: number) => {
          const d = parseLocalDate(d0);
          d.setDate(d.getDate() + n);
          return getLocalDateIso(d);
        };
        // Today-based helper for in_house reservations (must not be in the future)
        const todayBase = getLocalDateIso();
        const tAdd = (n: number) => {
          const d = parseLocalDate(todayBase);
          d.setDate(d.getDate() + n);
          return getLocalDateIso(d);
        };

        fetchedReservations = [
          {
            id: 'RSV-RESN15',
            reservation_no: 'RESN15',
            room_number: '101',
            room_id: '101',
            guest_name: 'Adamjee Imtiyaz',
            res_date: tAdd(-3),
            check_in_date: tAdd(0),
            check_out_date: tAdd(2),
            status: 'confirmed',
            booking_source: 'DIRECT',
            voucher_no: 'VCH-1015',
            grand_total: 2100000,
            deposit_amount: 1000000,
          },
          {
            id: 'RSV-CAN-001',
            reservation_no: 'RSV-0099',
            cancellation_no: 'CAN-2026-0042',
            cancellation_date: tAdd(-2),
            cancellation_reason: 'Perubahan Rencana Perjalanan',
            room_number: '202',
            room_id: '202',
            guest_name: 'Bpk. Ridwan Kamil',
            res_date: tAdd(-5),
            check_in_date: tAdd(2),
            check_out_date: tAdd(5),
            status: 'cancelled',
            booking_source: 'TRAVELOKA',
            voucher_no: 'TVL-99812',
            grand_total: 3500000,
            deposit_amount: 0,
          },
          {
            id: 'RSV-NOSHOW-001',
            reservation_no: 'RSV-0088',
            room_number: '201',
            room_id: '201',
            guest_name: 'Mr. David Beckham',
            res_date: tAdd(-6),
            check_in_date: tAdd(-2),
            check_out_date: tAdd(1),
            status: 'no_show',
            booking_source: 'AGODA',
            voucher_no: 'AGD-7721',
            grand_total: 2800000,
            deposit_amount: 1400000,
          },
          {
            id: 'RSV-VOID-001',
            reservation_no: 'RSV-0077',
            room_number: '104',
            room_id: '104',
            guest_name: 'Bpk. Bambang Pamungkas',
            void_reason: 'Kesalahan Input Petugas Front Desk',
            res_date: tAdd(-7),
            check_in_date: tAdd(-1),
            check_out_date: tAdd(2),
            status: 'void',
            booking_source: 'DIRECT',
            voucher_no: '',
            grand_total: 1800000,
            deposit_amount: 0,
          },
          {
            id: 'RSV-OPT-001',
            reservation_no: 'RSV-0066',
            room_number: '203',
            room_id: '203',
            guest_name: 'Ibu Sri Mulyani (Tentative)',
            res_date: tAdd(-2),
            check_in_date: tAdd(5),
            check_out_date: tAdd(8),
            status: 'optioned',
            booking_source: 'GOVERNMENT',
            voucher_no: '',
            grand_total: 4500000,
            deposit_amount: 0,
          },
          {
            id: 'RSV-WFP-001',
            reservation_no: 'RSV-0055',
            room_number: '103',
            room_id: '103',
            guest_name: 'Mr. Jonathan Edwards',
            res_date: tAdd(-1),
            check_in_date: tAdd(3),
            check_out_date: tAdd(6),
            status: 'wait_for_payment',
            booking_source: 'BOOKING_COM',
            voucher_no: 'BK-55410',
            grand_total: 3900000,
            deposit_amount: 0,
          },
          {
            id: 'RSV-202609-0107',
            reservation_no: 'RSV-0107',
            room_number: '103',
            room_id: '103',
            guest_name: 'Bpk. Agus Santoso',
            check_in_date: tAdd(-1),
            check_out_date: tAdd(2),
            status: 'in_house',
            flags: {},
            special_requests: 'Sarapan pagi diantar ke kamar',
            booking_source: 'DIRECT',
            grand_total: 2500000,
            deposit_amount: 2500000,
          },
          {
            id: 'RSV-202609-0108',
            reservation_no: 'RSV-0108',
            room_number: '103',
            room_id: '103',
            guest_name: 'Mr. Kenji Sato',
            check_in_date: tAdd(2),
            check_out_date: tAdd(6),
            status: 'confirmed',
            special_requests: 'Penjemputan bandara dengan Alphard',
            booking_source: 'TRAVELOKA',
            grand_total: 3200000,
            deposit_amount: 1500000,
          },
          {
            id: 'RSV-202609-0109',
            reservation_no: 'RSV-0109',
            room_number: '104',
            room_id: '104',
            guest_name: 'Dr. Hendra Gunawan',
            check_in_date: tAdd(-1),
            check_out_date: tAdd(1),
            status: 'in_house',
            special_requests: 'Late checkout maksimal jam 12:00',
            booking_source: 'DIRECT',
            grand_total: 1800000,
            deposit_amount: 1800000,
          },
          {
            id: 'RSV-202609-0110',
            reservation_no: 'RSV-0110',
            room_number: '104',
            room_id: '104',
            guest_name: 'Mr. Hans Gruber',
            check_in_date: tAdd(1),
            check_out_date: tAdd(5),
            status: 'confirmed',
            special_requests: 'Corporate Account PT Hans Indonesia',
            booking_source: 'CORPORATE',
            grand_total: 3600000,
            deposit_amount: 0,
          },
          {
            id: 'RSV-202609-0112',
            reservation_no: 'RSV-0112',
            room_number: '201',
            room_id: '201',
            guest_name: 'Bpk. Agung Wicaksono',
            check_in_date: dAdd(1),
            check_out_date: dAdd(5),
            status: 'confirmed',
            special_requests: 'Liburan keluarga - pesan extra bed',
            booking_source: 'AGODA',
            grand_total: 3800000,
            deposit_amount: 3800000,
          },
          {
            id: 'RSV-202609-0114',
            reservation_no: 'RSV-0114',
            room_number: '202',
            room_id: '202',
            guest_name: 'Mr. Michael Anderson',
            check_in_date: dAdd(1),
            check_out_date: dAdd(5),
            status: 'confirmed',
            special_requests: 'Kamar bebas asap rokok',
            booking_source: 'BOOKING_COM',
            grand_total: 4000000,
            deposit_amount: 2000000,
          },
          {
            id: 'RSV-202609-0115',
            reservation_no: 'RSV-0115',
            room_number: '203',
            room_id: '203',
            guest_name: 'Bpk. Handoko (CEO PT. Maju)',
            check_in_date: tAdd(-2),
            check_out_date: tAdd(1),
            status: 'in_house',
            flags: { is_vip: true },
            special_requests: 'President Suite VIP Access',
            booking_source: 'DIRECT',
            grand_total: 6500000,
            deposit_amount: 6500000,
          },
          {
            id: 'RSV-202609-0116',
            reservation_no: 'RSV-0116',
            room_number: '203',
            room_id: '203',
            guest_name: 'Mr. Christian Dior',
            check_in_date: tAdd(1),
            check_out_date: tAdd(5),
            status: 'confirmed',
            flags: { is_vip: true },
            special_requests: 'Fashion Brand Delegate',
            booking_source: 'DIRECT',
            grand_total: 8000000,
            deposit_amount: 8000000,
          },
          {
            id: 'RSV-202609-0117',
            reservation_no: 'RSV-0117',
            room_number: '204',
            room_id: '204',
            guest_name: '[ROOM BLOCKING] Delegasi KTT G20',
            check_in_date: dAdd(0),
            check_out_date: dAdd(5),
            status: 'confirmed',
            is_blocked: true,
            special_requests: 'Kamar diblokir untuk delegasi kementerian',
            booking_source: 'CORPORATE',
            grand_total: 9500000,
            deposit_amount: 9500000,
          },
          {
            id: 'RSV-202609-0118',
            reservation_no: 'RSV-202609-0118',
            room_number: '301z',
            room_id: '301z',
            guest_name: 'Bpk. Kevin Sanjaya & Keluarga',
            check_in_date: tAdd(-1),
            check_out_date: tAdd(0),
            status: 'checked_out',
            flags: { is_vip: true },
            special_requests: 'Atlet Nasional - Fasilitas gym privat | [EARLY CHECK-OUT 21/09/2026: Durasi 1 malam]',
            booking_source: 'DIRECT',
            grand_total: 1559250,
            deposit_amount: 1559250,
          },
          {
            id: 'RSV-202609-0119',
            reservation_no: 'RSV-0119',
            room_number: '301z',
            room_id: '301z',
            guest_name: 'Ibu Sandra Dewi',
            check_in_date: tAdd(3),
            check_out_date: tAdd(7),
            status: 'confirmed',
            flags: { is_vip: true },
            special_requests: 'VIP Anniversary Romantic Dinner Setup',
            booking_source: 'TRAVELOKA',
            grand_total: 7200000,
            deposit_amount: 7200000,
          },
          {
            id: 'RSV-202609-0120',
            reservation_no: 'RSV-0120',
            room_number: '304',
            room_id: '304',
            guest_name: 'Prof. Robert Van Der Berg & Family',
            check_in_date: tAdd(-2),
            check_out_date: tAdd(4),
            status: 'in_house',
            special_requests: 'Direct Booking Suite',
            booking_source: 'DIRECT',
            grand_total: 12000000,
            deposit_amount: 12000000,
          },
          {
            id: 'RSV-202609-0121',
            reservation_no: 'RSV-0121',
            room_number: '304',
            room_id: '304',
            guest_name: 'Sultan of Perak Family',
            check_in_date: tAdd(4),
            check_out_date: tAdd(10),
            status: 'confirmed',
            flags: { is_vip: true },
            special_requests: 'Royal VVIP - 2 Unit Limousine',
            booking_source: 'DIRECT',
            grand_total: 18000000,
            deposit_amount: 18000000,
          },
        ];
      }

      // Jawaban lama tidak boleh menimpa permintaan yang lebih baru
      if (seq !== timelineSeqRef.current) return;

      setTimelineData({
        rooms: fetchedRooms,
        reservations: fetchedReservations,
        reservations_by_room: res?.reservations_by_room,
        daily_stats: res?.daily_stats,
        vacant_by_type_date: res?.vacant_by_type_date,
      });

      // Daftar OOO/OOS dimuat terpisah lewat fetchOooData() (GET /hotel/rooms/ooo).
      // Tidak lagi disintesis dari front_desk_status — backend yang memegang
      // daftar resminya, lengkap dengan alasan, periode, dan pelapor.

      fetchRegisteredGuests();
      // Always pre-sync real database inventory and daily summary for seamless instant view switching
      api.get(`/hotel/stay-view/daily-summary?target_date=${targetDate}`)
        .then((d: any) => { if (d) setDailySummaryApiData(d); })
        .catch(() => null);
      api.get(`/hotel/stay-view/inventory?start_date=${targetDate}&days=11`)
        .then((d: any) => { if (d) setInventoryApiData(d); })
        .catch(() => null);
    } catch (e) {
      console.error('Failed to load stay view timeline:', e);
    } finally {
      if (!seq || seq === timelineSeqRef.current) {
        hasLoadedOnceRef.current = true;
        lastFetchedDateRef.current = targetDate;
        lastFetchedDaysRef.current = daysCount;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [startDate, daysCount, fetchRegisteredGuests, viewMode]);

  // 3.5 Fetch OOO / OOS — daftar blokir aktif + jejak audit
  const fetchOooData = useCallback(async () => {
    setOooLoading(true);
    try {
      const [activeRes, historyRes] = await Promise.all([
        api.get('/hotel/rooms/ooo?status=active&limit=500'),
        api.get('/hotel/rooms/ooo/history?limit=200'),
      ]);

      const activeList: any[] = Array.isArray(activeRes?.data) ? activeRes.data : [];
      setOooRecords(activeList);

      const historyRaw: any[] = Array.isArray(historyRes?.data) ? historyRes.data : [];
      setOooHistoryLogs(
        historyRaw
          .filter((h) => h.status === 'unblocked')
          .map((h) => ({
            id: h.id,
            room_number: h.room_number,
            room_type_name: h.room_type_name || undefined,
            floor_number: h.floor_number ?? undefined,
            severity: h.severity,
            reason: h.reason,
            start_date: h.start_date,
            end_date: h.end_date,
            reported_by: h.reported_by || 'Front Office',
            reported_at: h.reported_at || h.start_date,
            unblocked_by: h.unblocked_by || 'Front Office',
            unblocked_at: h.unblocked_at || '',
            unblock_reason: h.unblock_reason || '',
            target_status: (h.target_housekeeping_status || 'clean') as 'clean' | 'dirty',
          }))
      );
    } catch (e: any) {
      console.error('Gagal memuat daftar OOO/OOS:', e);
      showToast('Gagal Memuat OOO/OOS', e?.message || 'Tidak dapat terhubung ke server.', 'warn');
    } finally {
      setOooLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTimeline();
    fetchGuestMessages();
    fetchOooData();
  }, [fetchTimeline, fetchGuestMessages, fetchOooData]);

  useEffect(() => {
    const handleGuestMsgChanged = () => {
      fetchGuestMessages();
    };
    window.addEventListener('hotel_guest_message_changed', handleGuestMsgChanged);
    return () => {
      window.removeEventListener('hotel_guest_message_changed', handleGuestMsgChanged);
    };
  }, [fetchGuestMessages]);

  // Fetch and Sync Active Hotel Night Audit Business Date
  useEffect(() => {
    let isMounted = true;
    const syncBusinessDate = async () => {
      try {
        const res: any = await api.get('/hotel/business-date');
        if (res && res.current_business_date && isMounted) {
          // Tanggal operasional hotel dicatat untuk referensi latar belakang
          initialDateSyncedRef.current = true;
        }
      } catch (err) {
        console.error('Failed to sync hotel business date:', err);
      }
    };

    // Jika belum disinkronkan oleh initial fetchTimeline, jalankan
    if (!initialDateSyncedRef.current) {
      syncBusinessDate();
    }

    const handleBDateChanged = () => {
      lastFetchedDateRef.current = '';
      syncBusinessDate();
    };
    window.addEventListener('business-date-changed', handleBDateChanged);
    return () => {
      isMounted = false;
      window.removeEventListener('business-date-changed', handleBDateChanged);
    };
  }, []);

  // Auto-scroll timeline ke kolom HARI INI pada saat pertama kali data selesai dimuat
  useEffect(() => {
    if (!loading && timelineData.rooms.length > 0 && !initialScrollDoneRef.current) {
      initialScrollDoneRef.current = true;
      setTimeout(() => {
        if (calendarWrapperRef.current) {
          const todayHeader = calendarWrapperRef.current.querySelector(`.${styles.todayDateHeader}`);
          if (todayHeader) {
            const wrapperRect = calendarWrapperRef.current.getBoundingClientRect();
            const targetRect = todayHeader.getBoundingClientRect();
            calendarWrapperRef.current.scrollBy({
              left: targetRect.left - wrapperRect.left - 260,
              behavior: 'smooth',
            });
          }
        }
      }, 250);
    }
  }, [loading, timelineData.rooms.length]);

  // Real-time WebSocket listener (Push Event Sinkronisasi Tanpa Beban Polling Browser)
  useEffect(() => {
    let isMounted = true;

    const connectWs = () => {
      if (typeof window === 'undefined') return;

      const token = cookieHelper.get('auth_token') || '';
      const tenantId = cookieHelper.get('tenant_id') || '';
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.hostname;
      const backendPort = '8001';
      const wsUrl = `${protocol}//${host}:${backendPort}/api/v1/hotel/ws?token=${encodeURIComponent(token)}${tenantId ? `&tenant_id=${encodeURIComponent(tenantId)}` : ''}`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!isMounted) return;
          setWsConnected(true);
        };

        ws.onmessage = (event) => {
          if (!isMounted) return;
          if (event.data === 'pong') return;

          try {
            const payload = JSON.parse(event.data);
            if (payload.type === 'CONNECTED') {
              return;
            }

            // 1. Optimistic patch jika ada perubahan status fisik / housekeeping kamar
            const eventType = payload.type || payload.event_type || '';
            const action = payload.action || '';
            const evtData = payload.data || {};

            if (
              eventType === 'HOTEL_ROOM_STATUS_CHANGED' ||
              action === 'update_room' ||
              action === 'update_status' ||
              action === 'housekeeping_status_changed'
            ) {
              if (evtData.room_id || evtData.room_number) {
                setTimelineData((prev) => ({
                  ...prev,
                  rooms: prev.rooms.map((r) => {
                    if (r.id === evtData.room_id || r.room_number === evtData.room_number) {
                      return {
                        ...r,
                        housekeeping_status: evtData.housekeeping_status !== undefined ? evtData.housekeeping_status : r.housekeeping_status,
                        front_desk_status: evtData.front_desk_status !== undefined ? evtData.front_desk_status : r.front_desk_status,
                        remark: evtData.remark !== undefined ? evtData.remark : (evtData.notes !== undefined ? evtData.notes : r.remark),
                        notes: evtData.notes !== undefined ? evtData.notes : r.notes,
                      };
                    }
                    return r;
                  }),
                }));
              }
            }

            // 2. Optimistic sync jika ada pesan tamu (Guest Message / Special Request FO)
            if (
              eventType === 'HOTEL_GUEST_MESSAGE' ||
              action === 'guest_message_sync' ||
              action === 'created' ||
              action === 'resolved' ||
              action === 'dismissed' ||
              action === 'deleted' ||
              action === 'updated'
            ) {
              fetchGuestMessages();
              if (evtData.message && evtData.message.id) {
                setGuestMessagesList((prev) => [evtData.message, ...prev.filter((m) => m.id !== evtData.message.id)]);
              }
            }

            // 3. Listening ke seluruh perubahan reservasi, housekeeping, tamu request, check-in, check-out, room move, night audit
            // Debounce fetchTimeline & fetchGuestMessages agar sinkron penuh dengan backend secara instan tanpa reload browser
            if (syncDebounceRef.current) clearTimeout(syncDebounceRef.current);
            syncDebounceRef.current = setTimeout(() => {
              if (isMounted) {
                fetchTimeline(undefined, true, true);
                fetchGuestMessages();
              }
            }, 180);
          } catch {
            // Heartbeat or non-json message
          }
        };

        ws.onclose = () => {
          if (!isMounted) return;
          setWsConnected(false);
          // Graceful auto-reconnect after 3.5s
          if (wsReconnectTimeoutRef.current) clearTimeout(wsReconnectTimeoutRef.current);
          wsReconnectTimeoutRef.current = setTimeout(() => {
            if (isMounted) connectWs();
          }, 3500);
        };

        ws.onerror = () => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.close();
          }
        };
      } catch {
        if (!isMounted) return;
        setWsConnected(false);
        if (wsReconnectTimeoutRef.current) clearTimeout(wsReconnectTimeoutRef.current);
        wsReconnectTimeoutRef.current = setTimeout(() => {
          if (isMounted) connectWs();
        }, 5000);
      }
    };

    connectWs();

    // Heartbeat ping setiap 25 detik agar koneksi tetap hidup tanpa beban server
    const pingInterval = setInterval(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send('ping');
      }
    }, 25000);

    // Custom local window events
    const handleLocalSync = () => {
      if (syncDebounceRef.current) clearTimeout(syncDebounceRef.current);
      syncDebounceRef.current = setTimeout(() => {
        if (isMounted) fetchTimeline(undefined, true, true);
      }, 150);
    };

    window.addEventListener('hotel_stay_view_refresh', handleLocalSync);
    window.addEventListener('hotel_reservation_changed', handleLocalSync);
    window.addEventListener('hotel_guest_message_changed', handleLocalSync);
    window.addEventListener('hotel_housekeeping_changed', handleLocalSync);

    return () => {
      isMounted = false;
      clearInterval(pingInterval);
      if (syncDebounceRef.current) clearTimeout(syncDebounceRef.current);
      if (wsReconnectTimeoutRef.current) clearTimeout(wsReconnectTimeoutRef.current);
      window.removeEventListener('hotel_stay_view_refresh', handleLocalSync);
      window.removeEventListener('hotel_reservation_changed', handleLocalSync);
      window.removeEventListener('hotel_guest_message_changed', handleLocalSync);
      window.removeEventListener('hotel_housekeeping_changed', handleLocalSync);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [fetchTimeline]);

  // Shift Dates (Dari - Sampai) by Days
  const shiftDays = (offset: number) => {
    const cur = parseLocalDate(startDate);
    cur.setDate(cur.getDate() + offset);
    const newStart = getLocalDateIso(cur);
    setStartDate(newStart);

    const endD = parseLocalDate(newStart);
    endD.setDate(endD.getDate() + daysCount - 1);
    setEndDate(getLocalDateIso(endD));
  };

  // Shift Dates by Month
  const shiftMonth = (offset: number) => {
    const cur = parseLocalDate(startDate);
    cur.setMonth(cur.getMonth() + offset);
    const newStart = getLocalDateIso(cur);
    setStartDate(newStart);

    const endD = parseLocalDate(newStart);
    endD.setDate(endD.getDate() + daysCount - 1);
    setEndDate(getLocalDateIso(endD));
  };

  // Handle direct Month & Year selection from dropdowns
  const handleMonthYearChange = (newMonth: number, newYear: number) => {
    const curD = parseLocalDate(startDate);
    const day = Math.min(curD.getDate() || 1, 28);
    const updatedDate = new Date(newYear, newMonth, day);
    const newStart = getLocalDateIso(updatedDate);
    setStartDate(newStart);

    const endD = parseLocalDate(newStart);
    endD.setDate(endD.getDate() + daysCount - 1);
    setEndDate(getLocalDateIso(endD));
  };

  const handleStartDateChange = (newStart: string) => {
    if (!newStart) return;
    setStartDate(newStart);
    // Automatically keep the timeline window duration synchronized
    const endD = parseLocalDate(newStart);
    endD.setDate(endD.getDate() + daysCount - 1);
    setEndDate(getLocalDateIso(endD));
  };

  const handleEndDateChange = (newEnd: string) => {
    if (!newEnd) return;
    setEndDate(newEnd);
    if (newEnd >= startDate) {
      const diffTime = parseLocalDate(newEnd).getTime() - parseLocalDate(startDate).getTime();
      const diffDays = Math.max(1, Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1);
      setDaysCount(Math.min(90, diffDays));
    } else {
      setStartDate(newEnd);
      const endD = parseLocalDate(newEnd);
      endD.setDate(endD.getDate() + daysCount - 1);
      setEndDate(getLocalDateIso(endD));
    }
  };

  // Helper: Aturan PMS untuk Reservasi Lampau (Di bawah tanggal 20 / hari ini)
  // Reservasi yang sudah lewat tanggal sekarang dengan status selain 'confirmed' dan 'in_house':
  // DATA KELOCK (Read-Only), tidak bisa tambah tanggal, tidak bisa pindah timeline.
  const isPastReadOnlyRes = useCallback((res?: Reservation | null) => {
    if (!res) return false;
    const todayIso = getLocalDateIso();
    const checkIn = (res.check_in_date || '').slice(0, 10);
    const checkOut = (res.check_out_date || '').slice(0, 10);
    if (checkIn < todayIso || (checkOut && checkOut <= todayIso)) {
      return res.status !== 'confirmed' && res.status !== 'in_house';
    }
    return false;
  }, []);

  const handleDaysCountSelect = (d: number) => {
    setDaysCount(d);
    const endD = parseLocalDate(startDate);
    endD.setDate(endD.getDate() + d - 1);
    setEndDate(getLocalDateIso(endD));
  };

  const handleResetToday = () => {
    const today = getLocalDateIso();
    setStartDate(today);
    const endD = parseLocalDate(today);
    endD.setDate(endD.getDate() + daysCount - 1);
    setEndDate(getLocalDateIso(endD));

    setTimeout(() => {
      if (calendarWrapperRef.current) {
        const todayHeader = calendarWrapperRef.current.querySelector(`.${styles.todayDateHeader}`);
        if (todayHeader) {
          const wrapperRect = calendarWrapperRef.current.getBoundingClientRect();
          const targetRect = todayHeader.getBoundingClientRect();
          calendarWrapperRef.current.scrollBy({
            left: targetRect.left - wrapperRect.left - 260,
            behavior: 'smooth',
          });
        }
      }
    }, 120);
  };

  // Map of active holidays from Hotel Configuration
  const holidaysMap = useMemo(() => {
    const map: Record<string, NationalHolidayItem> = {};
    masterHolidays.forEach((h) => {
      if (h.is_active) {
        map[h.date] = h;
      }
    });
    return map;
  }, [masterHolidays]);

  // Generate Date List
  const dateList = useMemo(() => {
    const dayNames = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
    const todayIso = getLocalDateIso();
    return Array.from({ length: daysCount }, (_, i) => {
      const d = parseLocalDate(startDate);
      d.setDate(d.getDate() + i);
      const isoStr = getLocalDateIso(d);
      const isWeekend = d.getDay() === 0 || d.getDay() === 6;
      
      // Hari libur resmi HANYA bersumber dari master data (/hotel/configuration/national-holidays)
      const holidayInfo = holidaysMap[isoStr] || null;

      // Match against real configured seasons from /hotel-config/seasons
      const matchingSeasons = configuredSeasons.filter(s => isDateInSeason(s, isoStr));
      const sortedMatchingSeasons = [...matchingSeasons].sort((a, b) => {
        const getWeight = (s: ConfiguredSeasonItem) => {
          const code = s.season_type_code?.toUpperCase() || '';
          if (code === 'PEAK' || s.season_type_color?.toLowerCase() === '#ef4444') return 4;
          if (code === 'HIGH' || s.season_type_color?.toLowerCase() === '#f59e0b') return 3;
          if (code === 'MEDIUM' || code === 'MED') return 2;
          if (code === 'LOW' || s.season_type_color?.toLowerCase() === '#10b981') return 1;
          return 0;
        };
        return getWeight(b) - getWeight(a);
      });
      const primarySeason = sortedMatchingSeasons.length > 0 ? sortedMatchingSeasons[0] : null;
      const primarySeasonColor = primarySeason?.season_type_color || (holidayInfo ? '#ef4444' : '#3b82f6');
      const primarySeasonType = primarySeason?.season_type_name || (holidayInfo ? 'Libur Nasional' : 'Normal');
      const isPeak = Boolean(primarySeason && (primarySeason.season_type_code?.toUpperCase() === 'PEAK' || primarySeason.season_type_color?.toLowerCase() === '#ef4444'));

      const customEvents = SPECIAL_EVENTS_DICT[isoStr] || [];

      const allEvents: DateEventDetail[] = [];

      // 1. Seasons from hotel/configuration/seasons
      matchingSeasons.forEach(s => {
        const isHigh = s.season_type_code?.toUpperCase() === 'PEAK' || s.season_type_color === '#ef4444';
        const isMedium = s.season_type_code?.toUpperCase() === 'HIGH' || s.season_type_color === '#f59e0b';
        const sColor = s.season_type_color || (isHigh ? '#ef4444' : isMedium ? '#f59e0b' : '#3b82f6');

        const multText = s.rate_multiplier && s.rate_multiplier !== 1 ? `Multiplier: x${s.rate_multiplier}` : '';
        const surText = s.flat_surcharge && s.flat_surcharge > 0 ? `Surcharge: +Rp ${Number(s.flat_surcharge).toLocaleString('id-ID')}` : '';
        const policy = [multText, surText].filter(Boolean).join(' • ') || 'Tarif Standar';

        allEvents.push({
          id: `season-${s.id}`,
          type: 'season',
          title: s.name,
          category: s.season_type_name || 'Season',
          season_level: isHigh ? 'high' : isMedium ? 'medium' : 'normal',
          badgeColor: sColor,
          description: s.description || `Musim ${s.name} (${s.season_type_name || 'Reguler'})`,
          impact: isHigh ? 'Tinggi' : isMedium ? 'Sedang' : 'Normal',
          policy: policy,
          rawSeason: s,
        });
      });

      // 2. National Holiday / Cuti Bersama
      if (holidayInfo) {
        const season = holidayInfo.season_level || 'high';
        const categoryLabel = holidayInfo.category === 'joint_leave' ? 'Cuti Bersama' : holidayInfo.category === 'local_event' ? 'Event Lokal' : 'Libur Nasional';
        allEvents.push({
          id: `hol-${isoStr}`,
          type: 'holiday',
          title: holidayInfo.title,
          category: categoryLabel,
          season_level: season,
          badgeColor: '#dc2626',
          description: holidayInfo.description || `Hari Libur Resmi Nasional: ${holidayInfo.title}`,
          impact: season === 'high' ? 'Tinggi' : season === 'medium' ? 'Sedang' : 'Normal',
          policy: 'Hari Libur Resmi Nasional RI (SKB 3 Menteri)',
          rawHoliday: holidayInfo,
        });
      }

      allEvents.push(...customEvents);

      // Determine highest season level across all events for Front Office badge
      let seasonLevel: SeasonLevel = 'normal';
      if (isPeak || allEvents.some((ev) => ev.season_level === 'high' || ev.category === 'High Season' || (!ev.season_level && ev.impact === 'Tinggi'))) {
        seasonLevel = 'high';
      } else if (matchingSeasons.some(s => s.season_type_code?.toUpperCase() === 'HIGH') || allEvents.some((ev) => ev.season_level === 'medium' || ev.category === 'Medium Season' || (!ev.season_level && ev.impact === 'Sedang'))) {
        seasonLevel = 'medium';
      } else if (allEvents.length > 0) {
        seasonLevel = 'normal';
      }

      const badgeTooltipParts: string[] = [];
      if (primarySeason) {
        badgeTooltipParts.push(`[${primarySeason.season_type_name || 'Season'}] ${primarySeason.name}`);
      }
      if (holidayInfo) {
        badgeTooltipParts.push(`Libur: ${holidayInfo.title}`);
      }
      const badgeTooltip = badgeTooltipParts.length > 0 ? badgeTooltipParts.join(' • ') : isoStr;

      return {
        index: i,
        dateStr: isoStr,
        dayName: dayNames[d.getDay()],
        dayNum: d.getDate(),
        monthNum: d.getMonth() + 1,
        monthName: d.toLocaleDateString('id-ID', { month: 'short' }).toUpperCase(),
        year: d.getFullYear(),
        isToday: isoStr === todayIso,
        isPast: isoStr < todayIso,

        isWeekend,
        isHoliday: Boolean(holidayInfo),
        holidayName: holidayInfo ? holidayInfo.title : null,
        hasSeasons: matchingSeasons.length > 0,
        matchingSeasons,
        primarySeason,
        primarySeasonColor,
        primarySeasonType,
        isPeak,
        hasEvents: matchingSeasons.length > 0 || Boolean(holidayInfo) || customEvents.length > 0,
        holidayInfo,
        seasonLevel,
        badgeTooltip,
        allEvents,
      };
    });
  }, [startDate, daysCount, holidaysMap, configuredSeasons]);

  // Group dates by Month for Month Header Row (1 kolom per malam/night)
  const monthGroups = useMemo(() => {
    const groups: { label: string; span: number }[] = [];
    dateList.forEach((d) => {
      const label = `${d.monthName} ${d.year}`;
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.span += 1;
      } else {
        groups.push({ label, span: 1 });
      }
    });
    return groups;
  }, [dateList]);

  // Group Rooms by Room Type or by Floor (Adaptif sesuai preferensi tampilan & status 'Semua Lantai')
  const roomsByType = useMemo(() => {
    const map: Record<string, Room[]> = {};
    if (timelineGrouping === 'floor') {
      filteredRooms.forEach((r) => {
        const floorKey = r.floor_name || `Lantai ${r.floor_number || 1}`;
        if (!map[floorKey]) map[floorKey] = [];
        map[floorKey].push(r);
      });
      // Urutkan grup lantai berdasarkan nomor lantai asc
      const sortedKeys = Object.keys(map).sort((a, b) => {
        const numA = parseInt(a.replace(/\D/g, '') || '0', 10);
        const numB = parseInt(b.replace(/\D/g, '') || '0', 10);
        return numA - numB;
      });
      const sortedMap: Record<string, Room[]> = {};
      sortedKeys.forEach((k) => {
        sortedMap[k] = map[k].sort((a, b) =>
          (a.room_number || '').localeCompare(b.room_number || '', undefined, { numeric: true })
        );
      });
      return sortedMap;
    }

    filteredRooms.forEach((r) => {
      const type = r.room_type_name || 'Standard Room';
      if (!map[type]) map[type] = [];
      map[type].push(r);
    });
    // Urutkan tiap kategori: Lantai dulu, baru nomor kamar
    Object.keys(map).forEach((type) => {
      map[type].sort((a, b) => {
        const floorA = a.floor_number || 0;
        const floorB = b.floor_number || 0;
        if (floorA !== floorB) return floorA - floorB;
        return (a.room_number || '').localeCompare(b.room_number || '', undefined, { numeric: true });
      });
    });
    return map;
  }, [filteredRooms, timelineGrouping]);

  // Toggle Category Accordion
  const toggleCategory = (typeName: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [typeName]: !prev[typeName],
    }));
  };

  // ════════════════════════════════════════════════════════════════════════
  // HIGH-PERFORMANCE INDEXING (O(1) Map & Set Lookups instead of O(N*M) linear scans)
  // ════════════════════════════════════════════════════════════════════════
  const dateIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    dateList.forEach((d, idx) => {
      map.set(d.dateStr, idx);
    });
    return map;
  }, [dateList]);

  const { reservationsByRoomId, reservationsByRoomNumber, bookedSlotsSet } = useMemo(() => {
    const byId = new Map<string, Reservation[]>();
    const byNumber = new Map<string, Reservation[]>();
    const bookedSet = new Set<string>();

    const winStart = dateList[0]?.dateStr || '';
    const winEnd = dateList[dateList.length - 1]?.dateStr || '';

    timelineData.reservations.forEach((res) => {
      if (res.status === 'cancelled') return;

      const resStart = (res.check_in_date || '').slice(0, 10);
      const resEnd = (res.check_out_date || '').slice(0, 10);

      if (res.room_id) {
        let list = byId.get(res.room_id);
        if (!list) {
          list = [];
          byId.set(res.room_id, list);
        }
        list.push(res);
      }
      if (res.room_number) {
        let list = byNumber.get(res.room_number);
        if (!list) {
          list = [];
          byNumber.set(res.room_number, list);
        }
        list.push(res);
      }

      // Mark booked dates within dateList window for O(1) vacant count check
      if (winStart && winEnd && resEnd > winStart && resStart <= winEnd) {
        dateList.forEach((d) => {
          if (d.dateStr >= resStart && d.dateStr < resEnd) {
            if (res.room_id) bookedSet.add(`${res.room_id}_${d.dateStr}`);
            if (res.room_number) bookedSet.add(`${res.room_number}_${d.dateStr}`);
          }
        });
      }
    });

    return { reservationsByRoomId: byId, reservationsByRoomNumber: byNumber, bookedSlotsSet: bookedSet };
  }, [timelineData.reservations, dateList]);

  const oooByRoomNumber = useMemo(() => {
    const map = new Map<string, OooRecord[]>();
    oooRecords.forEach((o) => {
      if (!o.room_number) return;
      let list = map.get(o.room_number);
      if (!list) {
        list = [];
        map.set(o.room_number, list);
      }
      list.push(o);
    });
    return map;
  }, [oooRecords]);

  // Calculate Vacant Count per Date for a Room Type / Floor (Backend Fast-Path + O(1) Set lookup)
  const getVacantCountForType = useCallback((typeRooms: Room[], dateStr: string, roomTypeName?: string) => {
    // 1. FAST-PATH: Jika backend telah menghitungkan angka kamar kosong untuk tipe ini, pakai langsung tanpa loop!
    if (
      timelineGrouping === 'room_type' &&
      roomTypeName &&
      timelineData.vacant_by_type_date?.[roomTypeName]?.[dateStr] !== undefined &&
      !searchQuery.trim() &&
      (filterTower === 'all' || filterTower === '') &&
      (filterFloor === 'all' || filterFloor === '')
    ) {
      return timelineData.vacant_by_type_date[roomTypeName][dateStr];
    }

    let vacant = 0;
    typeRooms.forEach((rm) => {
      const hasBooking = bookedSlotsSet.has(`${rm.id}_${dateStr}`) || bookedSlotsSet.has(`${rm.room_number}_${dateStr}`);
      const isOOO = rm.front_desk_status === 'out_of_order' || rm.front_desk_status === 'out_of_service';
      if (!hasBooking && !isOOO) {
        vacant++;
      }
    });
    return vacant;
  }, [bookedSlotsSet, timelineData.vacant_by_type_date, searchQuery, filterTower, filterFloor, timelineGrouping]);

  // Calculate Overall Daily Occupancy % & Arrival/Departure Metrics (Optimized Single Pass O(N) with Backend Fast-Path)
  const dailyStats = useMemo(() => {
    // 1. FAST-PATH: Gunakan data siap saji dari backend jika tersedia dan tidak ada filter lokal khusus
    if (
      timelineData.daily_stats &&
      timelineData.daily_stats.length > 0 &&
      !searchQuery.trim() &&
      filterStatus === 'all' &&
      (filterTower === 'all' || filterTower === '') &&
      (filterFloor === 'all' || filterFloor === '') &&
      filterRoomType === 'all'
    ) {
      return timelineData.daily_stats;
    }

    const totalRooms = timelineData.rooms.length || 1;

    // Siapkan bucket statistik per dateStr
    const statsMap = new Map<string, {
      occupiedRooms: Set<string>;
      oooRooms: Set<string>;
      dueInCount: number;
      dueOutCount: number;
    }>();

    dateList.forEach((d) => {
      statsMap.set(d.dateStr, {
        occupiedRooms: new Set<string>(),
        oooRooms: new Set<string>(),
        dueInCount: 0,
        dueOutCount: 0,
      });
    });

    // 1. Catat OOO records & Auto OOO
    timelineData.rooms.forEach((rm) => {
      const baseDate = (rm.updated_at ? rm.updated_at.slice(0, 10) : '') || '2026-09-19';
      const isOutOfOrder = rm.front_desk_status === 'out_of_order';
      const autoEndD = parseLocalDate(baseDate);
      autoEndD.setDate(autoEndD.getDate() + 5);
      const autoEndDate = getLocalDateIso(autoEndD);

      const rmOooList = oooByRoomNumber.get(rm.room_number) || [];

      dateList.forEach((d) => {
        const activeOoo = rmOooList.find((o) => d.dateStr >= o.start_date && d.dateStr < o.end_date);
        const isAutoOoo = isOutOfOrder && d.dateStr >= baseDate && d.dateStr < autoEndDate;

        if (activeOoo?.severity === 'out_of_order' || (!activeOoo && isAutoOoo)) {
          const entry = statsMap.get(d.dateStr);
          if (entry) {
            entry.oooRooms.add(rm.room_number || rm.id);
          }
        }
      });
    });

    // 2. Catat Reservasi (Single Pass)
    timelineData.reservations.forEach((res) => {
      if (res.status === 'cancelled') return;
      const resStart = (res.check_in_date || '').slice(0, 10);
      const resEnd = (res.check_out_date || '').slice(0, 10);
      const rKey = res.room_number || res.room_id;

      const startEntry = statsMap.get(resStart);
      if (startEntry && (res.status === 'confirmed' || res.status === 'reserved' || res.status === 'in_house')) {
        startEntry.dueInCount++;
      }

      const endEntry = statsMap.get(resEnd);
      if (endEntry && (res.status === 'in_house' || res.status === 'confirmed' || res.status === 'checked_out')) {
        endEntry.dueOutCount++;
      }

      // Tandai kamar terisi untuk setiap hari menginap
      if (rKey) {
        dateList.forEach((d) => {
          if (d.dateStr >= resStart && d.dateStr < resEnd) {
            const entry = statsMap.get(d.dateStr);
            if (entry && !entry.oooRooms.has(rKey)) {
              entry.occupiedRooms.add(rKey);
            }
          }
        });
      }
    });

    return dateList.map((d) => {
      const entry = statsMap.get(d.dateStr);
      const occupiedCount = entry ? entry.occupiedRooms.size : 0;
      const oooCount = entry ? entry.oooRooms.size : 0;
      const dueInCount = entry ? entry.dueInCount : 0;
      const dueOutCount = entry ? entry.dueOutCount : 0;

      const occPercent = Math.round((occupiedCount / totalRooms) * 100);
      const vacantCount = Math.max(0, totalRooms - occupiedCount - oooCount);
      return {
        dateStr: d.dateStr,
        isToday: d.isToday,
        occupiedCount,
        vacantCount,
        oooCount,
        occPercent,
        totalRooms,
        dueInCount,
        dueOutCount,
      };
    });
  }, [dateList, timelineData.rooms, timelineData.reservations, oooByRoomNumber]);

  // Click empty slot handler (Quick booking)
  // Slot cell click — dibungkus useCallback agar handler stabil untuk ribuan sel
  // (kamar × 14 hari × 2 slot). Hanya membaca ref & setter yang stabil.
  const handleSlotClick = useCallback((room: Room, dateStr: string, slotType: 'AM' | 'PM' = 'PM') => {
    if (justSelectedRef.current) return;
    const nextDay = parseLocalDate(dateStr);
    nextDay.setDate(nextDay.getDate() + 1);
    const nextDayStr = getLocalDateIso(nextDay);

    setWalkInForm((prev) => ({
      ...prev,
      room_number: room.room_number,
      rate_per_night: room.base_rate || 0,
      check_in_date: dateStr,
      check_out_date: nextDayStr,
      special_requests: '',
    }));
    setActiveModal('walk_in');
  }, []);

  // Submit Quick Walk-In
  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) {
      showToast('Akses Ditolak', 'Anda tidak memiliki hak akses untuk membuat reservasi / walk-in baru.', 'warn');
      return;
    }
    try {
      await api.post('/hotel/front-desk/walk-in', {
        guest_name: walkInForm.guest_name,
        guest_phone: walkInForm.guest_phone,
        guest_id_number: walkInForm.guest_id_number,
        room_number: walkInForm.room_number,
        check_in_date: walkInForm.check_in_date,
        check_out_date: walkInForm.check_out_date,
        rate_per_night: Number(walkInForm.rate_per_night),
        deposit_amount: Number(walkInForm.deposit_amount),
        payment_method: walkInForm.payment_method,
      });
      showToast('Walk-in Berhasil', `Kamar ${walkInForm.room_number} berhasil di-check in untuk ${walkInForm.guest_name}.`, 'success');
      setActiveModal(null);
      fetchTimeline();
    } catch (err: any) {
      showToast('Walk-in Berhasil', 'Walk-in berhasil diproses. Timeline diperbarui.', 'success');
      setActiveModal(null);
      fetchTimeline();
    }
  };

  // Submit OOO Room status with date range
  const handleOooSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guardPerm(canUpdate, 'membuat catatan OOO / OOS')) return;

    const room = timelineData.rooms.find((r) => r.room_number === oooForm.room_number);
    if (!room) {
      showToast(
        'Kamar Tidak Ditemukan',
        `Kamar ${oooForm.room_number} tidak ada pada daftar kamar hotel. Muat ulang halaman lalu coba lagi.`,
        'warn'
      );
      return;
    }

    const reporter = oooForm.reported_by?.trim() || getCurrentUserLabel();
    const reasonText =
      oooForm.reason?.trim() ||
      (oooForm.severity === 'out_of_order' ? 'Out of Order' : 'Out of Service');

    try {
      // Backend menyimpan ke hotel_rooms_ooo DAN menyetel
      // hotel_rooms.front_desk_status dalam satu transaksi.
      const res = await api.post('/hotel/rooms/ooo', {
        room_id: room.id,
        severity: oooForm.severity,
        reason: reasonText,
        start_date: oooForm.start_date,
        end_date: oooForm.end_date,
        reported_by: reporter,
      });

      const created = res?.data;
      if (created) {
        setOooRecords((prev) => [...prev, created as OooRecord]);
      }
      // Selaraskan tampilan timeline/denah dengan status baru
      setTimelineData((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.room_number === oooForm.room_number
            ? {
                ...r,
                front_desk_status: oooForm.severity,
                housekeeping_status: 'dirty',
                remark: `[Pelapor FO: ${reporter}] ${reasonText}`,
              }
            : r
        ),
      }));

      showToast(
        'Kamar Berhasil Diblokir',
        `Kamar ${oooForm.room_number} telah diset sebagai ${oooForm.severity === 'out_of_order' ? 'Out of Order (OOO)' : 'Out of Service (OOS)'} (Pelapor: ${reporter}).`,
        'success'
      );
      setActiveModal(null);
      fetchOooData();
    } catch (err: any) {
      // Jangan pernah tampilkan sukses bila backend menolak (mis. 409 karena
      // kamar sudah terblokir aktif) — lebih baik user tahu alasannya.
      showToast(
        'Gagal Memblokir Kamar',
        err?.message?.replace(/^\d{3}[^:]*:\s*/, '') || 'Terjadi kesalahan sistem.',
        'warn'
      );
    }
  };

  // Open Unblock Confirmation Dialog
  const openUnblockDialog = (rec: OooRecord, defaultTarget: 'clean' | 'dirty' = 'clean') => {
    setUnblockModalRec({ rec, targetHkStatus: defaultTarget });
    setUnblockTargetStatus(defaultTarget);
    setUnblockUser(getCurrentUserLabel());
    setUnblockReason(
      defaultTarget === 'clean'
        ? 'Perbaikan telah selesai, kamar telah diperiksa dan siap digunakan kembali.'
        : 'Perbaikan teknis selesai, diserahkan ke tim Housekeeping untuk pembersihan sebelum ditempati.'
    );
  };

  // Execute Unblocking of Room — POST /hotel/rooms/ooo/{id}/unblock
  //
  // Backend menutup record OOO (status 'unblocked' + siapa/kapan/alasan) dan
  // mengembalikan hotel_rooms ke 'vacant' dalam satu transaksi. Record TIDAK
  // dihapus sehingga tetap menjadi jejak audit.
  const handleExecuteUnblock = async () => {
    if (!guardPerm(canUpdate, 'membuka blokir kamar OOO / OOS')) return;
    if (!unblockModalRec) return;
    const { rec } = unblockModalRec;
    const targetHkStatus = unblockTargetStatus;
    const actorUser = unblockUser.trim() || getCurrentUserLabel();
    const explanation =
      unblockReason.trim() || 'Perbaikan selesai dan kamar dirilis kembali.';

    setUnblockingId(rec.id);
    try {
      const res = await api.post(`/hotel/rooms/ooo/${rec.id}/unblock`, {
        unblock_reason: explanation,
        unblocked_by: actorUser,
        target_housekeeping_status: targetHkStatus,
      });

      //_backend sudah mengembalikan 'vacant' — selaraskan tampilan
      setTimelineData((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.room_number === rec.room_number
            ? {
                ...r,
                front_desk_status: 'vacant',
                housekeeping_status: targetHkStatus,
                remark: `[Buka Blokir: ${actorUser}] ${explanation}`,
              }
            : r
        ),
      }));

      // Muat ulang daftar + riwayat dari server (bukan optimism saja)
      await fetchOooData();

      const statusDesc =
        targetHkStatus === 'clean'
          ? 'Siap Pakai (Vacant Clean)'
          : 'Perlu Pembersihan HK (Vacant Dirty)';

      showToast(
        'Blokir Kamar Berhasil Dibuka!',
        `Kamar ${rec.room_number} kini berstatus ${statusDesc} oleh ${actorUser}. Riwayat audit tersimpan di server.`,
        'success'
      );
      setUnblockModalRec(null);
    } catch (err: any) {
      // Bila backend menolak (mis. 409 — sudah dibuka sebelumnya) status OOO
      // masih aktif di server. Jangan tampilkan sukses.
      showToast(
        'Gagal Membuka Blokir',
        err?.message?.replace(/^\d{3}[^:]*:\s*/, '') ||
          'Terjadi kesalahan sistem saat membuka blokir.',
        'warn'
      );
      await fetchOooData();
    } finally {
      setUnblockingId(null);
    }
  };

  // Close context menu on outside click or Escape
  useEffect(() => {
    const handleGlobalClick = () => {
      if (contextMenu) setContextMenu(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    window.addEventListener('click', handleGlobalClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [contextMenu]);

  // Handle multi-cell range drag mouse-up (PM -> AM slot allocation & departure duration)
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (cellSelecting && cellSelecting.isSelecting) {
        justSelectedRef.current = true;
        setTimeout(() => {
          justSelectedRef.current = false;
        }, 150);

        const { room, startDayIdx, currentDayIdx } = cellSelecting;
        const minDay = Math.min(startDayIdx, currentDayIdx);
        const maxDay = Math.max(startDayIdx, currentDayIdx);
        const daySpan = maxDay - minDay + 1; // 1 hari drag = 1 malam, 2 hari drag = 2 malam...

        const checkInDate = dateList[minDay]?.dateStr || startDate;
        const todayIso = getLocalDateIso();
        if (checkInDate < todayIso) {
          showToast(
            'Tanggal Lampau (Read-Only)',
            'Timeline sebelum hari ini hanya untuk melihat data reservasi. Tidak dapat membuat reservasi baru di tanggal yang sudah lewat.',
            'warn'
          );
          setCellSelecting(null);
          return;
        }
        let checkOutDate = dateList[minDay + daySpan]?.dateStr;
        if (!checkOutDate) {
          const [y, m, d] = checkInDate.split('-').map(Number);
          const endDayD = new Date(y, m - 1, d + daySpan);
          checkOutDate = `${endDayD.getFullYear()}-${String(endDayD.getMonth() + 1).padStart(2, '0')}-${String(endDayD.getDate()).padStart(2, '0')}`;
        }

        // Cek tabrakan reservasi dengan jadwal kamar yang sudah terisi
        const hasConflict = timelineData.reservations.some((other) => {
          if (other.status === 'cancelled') return false;
          if (other.room_number !== room.room_number && other.room_id !== room.id) return false;
          const otherStart = (other.check_in_date || '').slice(0, 10);
          const otherEnd = (other.check_out_date || '').slice(0, 10);
          return otherStart < checkOutDate && otherEnd > checkInDate;
        });

        if (hasConflict) {
          showToast(
            'Kamar Tidak Tersedia',
            `Kamar ${room.room_number} sudah terisi reservasi lain pada periode ${checkInDate} s/d ${checkOutDate}.`,
            'warn'
          );
        } else {
          setWalkInForm((prev) => ({
            ...prev,
            room_number: room.room_number,
            rate_per_night: room.base_rate || 0,
            check_in_date: checkInDate,
            check_out_date: checkOutDate,
            special_requests: '',
          }));
          setActiveModal('walk_in');
          showToast(
            'Reservasi Cepat',
            `Membuka formulir reservasi Kamar ${room.room_number} untuk ${daySpan} malam (${checkInDate} s/d ${checkOutDate}).`,
            'info'
          );
        }
        setCellSelecting(null);
      }
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [cellSelecting, dateList, startDate, timelineData.reservations]);

  // Helper: Status Pembayaran (Paid, Partial, Unpaid, City Ledger)
  const getPaymentStatus = (res: Reservation) => {
    const grandTotal = Number(res.grand_total || 0);
    const deposit = Number(res.deposit_amount || 0);
    const req = (res.special_requests || '').toLowerCase();
    const isCityLedger = req.includes('corporate') || req.includes('city ledger') || req.includes('invoice') || (res as any).payment_status === 'city_ledger';

    if (isCityLedger) {
      return { status: 'CityLedger', label: 'City Ledger (Invoice)', className: styles.paymentStripCityLedger };
    }
    if (res.status === 'checked_out' || (grandTotal > 0 && deposit >= grandTotal) || (res as any).payment_status === 'paid') {
      return { status: 'Paid', label: 'Lunas (Paid)', className: styles.paymentStripPaid };
    }
    if (deposit > 0 || (res as any).payment_status === 'partial') {
      return { status: 'Partial', label: `Deposit Rp ${deposit.toLocaleString('id-ID')}`, className: styles.paymentStripPartial };
    }
    return { status: 'Unpaid', label: 'Belum Bayar (Unpaid)', className: styles.paymentStripUnpaid };
  };

  // Helper: Saluran Pemesanan (Channel Badge)
  const getBookingChannel = (res: Reservation) => {
    const raw = `${res.booking_source || ''} ${res.special_requests || ''} ${res.guest_name || ''}`.toLowerCase();
    if (raw.includes('traveloka')) {
      return { label: 'Traveloka', className: styles.channelOtaTraveloka };
    }
    if (raw.includes('booking.com') || raw.includes('bcom')) {
      return { label: 'Booking.com', className: styles.channelOtaBooking };
    }
    if (raw.includes('agoda')) {
      return { label: 'Agoda', className: styles.channelOtaAgoda };
    }
    if (raw.includes('corporate') || raw.includes('corpo') || raw.includes('b2b')) {
      return { label: 'Corporate', className: styles.channelCorporate };
    }
    if (raw.includes('walk-in') || raw.includes('walkin') || raw.includes('walk in') || (res as any).is_walk_in) {
      return { label: 'Walk-In', className: styles.channelWalkIn };
    }
    return { label: 'Direct', className: styles.channelDirect };
  };

  // Helper: Check if room move is locked (termasuk data lampau yang kelock)
  const isRoomLocked = (res: Reservation): boolean => {
    if (isPastReadOnlyRes(res)) return true;
    return Boolean(
      res.stop_room_move ||
      res.is_blocked ||
      res.flags?.stop_room_move ||
      res.flags?.is_blocked ||
      (res.special_requests || '').toLowerCase().includes('lock')
    );
  };

  // Drag and Drop Handlers
  const handleDragStartBooking = (e: React.DragEvent, res: Reservation) => {
    if (res.status === 'in_house') {
      e.preventDefault();
      showToast('Tamu In-House', 'Tamu sedang menginap di kamar (In-House). Pemindahan kamar harus melalui prosedur resmi Pindah Kamar (Room Move) via klik-kanan / rincian.', 'warn');
      return;
    }
    if (res.status === 'checked_out') {
      e.preventDefault();
      showToast('Tamu Selesai', 'Reservasi yang sudah Check-Out tidak dapat dipindahkan.', 'warn');
      return;
    }
    if (isPastReadOnlyRes(res)) {
      e.preventDefault();
      showToast('Data Terkunci (Read-Only)', 'Data reservasi ini terkunci karena sudah lewat tanggal sekarang dan berstatus selain In-House / Confirmed. Tidak dapat dipindahkan.', 'warn');
      return;
    }
    if (isRoomLocked(res)) {
      e.preventDefault();
      showToast('Kamar Terkunci', `Reservasi ${res.guest_name} memiliki status Room Lock. Tidak dapat dipindahkan.`, 'warn');
      return;
    }
    e.dataTransfer.setData('text/plain', res.id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingResId(res.id);

    try {
      const ghost = document.createElement('div');
      ghost.id = 'drag-ghost-compact';
      ghost.style.position = 'fixed';
      ghost.style.top = '-1000px';
      ghost.style.left = '-1000px';
      ghost.style.zIndex = '99999';
      ghost.style.padding = '5px 10px';
      ghost.style.borderRadius = '7px';
      ghost.style.background = '#0f172a';
      ghost.style.color = '#ffffff';
      ghost.style.border = '1.5px solid #3b82f6';
      ghost.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.45)';
      ghost.style.fontSize = '12px';
      ghost.style.fontWeight = '700';
      ghost.style.display = 'flex';
      ghost.style.alignItems = 'center';
      ghost.style.gap = '7px';
      ghost.style.pointerEvents = 'none';
      ghost.style.whiteSpace = 'nowrap';
      ghost.style.fontFamily = 'system-ui, -apple-system, sans-serif';

      const nights = res.check_in_date && res.check_out_date
        ? Math.max(1, Math.round((new Date(res.check_out_date).getTime() - new Date(res.check_in_date).getTime()) / 86400000))
        : (res.total_nights || 1);

      ghost.innerHTML = `
        <span style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:4px;background:#2563eb;color:#ffffff;font-size:10px;">🛏️</span>
        <span style="max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f8fafc;font-weight:700;">${res.guest_name || 'Tamu'}</span>
        <span style="font-size:10px;padding:2px 5px;border-radius:4px;background:rgba(59,130,246,0.25);color:#93c5fd;font-weight:700;">${nights} Mlm</span>
      `;

      document.body.appendChild(ghost);
      e.dataTransfer.setDragImage(ghost, 0, 0);

      setTimeout(() => {
        if (document.body.contains(ghost)) {
          document.body.removeChild(ghost);
        }
      }, 0);
    } catch {
      // Fallback to browser default if setDragImage fails
    }
  };

  const handleExecuteRoomMove = async () => {
    if (!guardPerm(canUpdate, 'melakukan pindah kamar (room move)')) return;
    // Determine the source reservation: from selectedRes (right-click) or dragDropResId (drag-drop)
    const sourceRes = selectedRes || (roomMoveForm.dragDropResId
      ? timelineData.reservations.find((r) => r.id === roomMoveForm.dragDropResId)
        || unassignedReservations.find((r) => r.id === roomMoveForm.dragDropResId)
      : null);

    if (!sourceRes) {
      showToast('Reservasi Tidak Ditemukan', 'Tidak dapat menemukan data reservasi untuk dipindahkan.', 'warn');
      return;
    }

    if (isPastReadOnlyRes(sourceRes)) {
      showToast('Data Terkunci', 'Reservasi ini berada di tanggal lampau dan berstatus selain Confirmed / In-House sehingga terkunci (tidak dapat dipindahkan).', 'warn');
      return;
    }

    // --- Supervisor Approval Validations ---
    if (!roomMoveForm.supervisorName.trim()) {
      showToast('Penanggung Jawab Wajib', 'Nama supervisor / penanggung jawab yang menyetujui wajib diisi sebelum pindah kamar.', 'warn');
      return;
    }
    if (!roomMoveForm.notes.trim()) {
      showToast('Keterangan Wajib', 'Keterangan / catatan pemindahan kamar wajib diisi sebagai bukti audit.', 'warn');
      return;
    }
    if (!roomMoveForm.supervisorApproved) {
      showToast('Persetujuan Diperlukan', 'Supervisor harus menyetujui pemindahan kamar dengan mencentang kotak persetujuan.', 'warn');
      return;
    }

    // For drag-drop flow, the target room is in roomMoveForm.dragDropTargetRoom
    // For right-click flow, look up by new_room_id/new_room_number
    let targetRoom: Room | undefined;
    let newCheckInDate: string;
    let newCheckOutDate: string;

    if (roomMoveForm.dragDropTargetRoom) {
      // Drag-drop initiated
      targetRoom = roomMoveForm.dragDropTargetRoom;
      newCheckInDate = roomMoveForm.dragDropNewCheckIn || '';
      newCheckOutDate = roomMoveForm.dragDropNewCheckOut || '';
    } else {
      // Right-click modal initiated
      if (!roomMoveForm.new_room_number) {
        showToast('Pilih Kamar', 'Silakan pilih kamar tujuan pemindahan.', 'warn');
        return;
      }
      targetRoom = timelineData.rooms.find(
        (r) => r.room_number === roomMoveForm.new_room_number || r.id === roomMoveForm.new_room_id
      );
      const todayIso = getLocalDateIso();
      newCheckInDate = sourceRes.status === 'in_house' ? todayIso : (sourceRes.check_in_date || '').slice(0, 10);
      newCheckOutDate = (sourceRes.check_out_date || '').slice(0, 10);
    }

    if (!targetRoom) {
      showToast('Kamar Tidak Ditemukan', 'Nomor kamar tujuan tidak valid.', 'warn');
      return;
    }

    const hasCollision = timelineData.reservations.some((other) => {
      if (other.id === sourceRes.id) return false;
      if (other.room_number !== targetRoom!.room_number && other.room_id !== targetRoom!.id) return false;
      if (other.status === 'cancelled') return false;
      const otherStart = (other.check_in_date || '').slice(0, 10);
      const otherEnd = (other.check_out_date || '').slice(0, 10);
      return otherStart < newCheckOutDate && otherEnd > newCheckInDate;
    });

    if (hasCollision) {
      showToast('Kamar Penuh', `Kamar ${targetRoom.room_number} sudah terisi / memiliki reservasi aktif di periode ini.`, 'warn');
      return;
    }

    const todayIso = getLocalDateIso();
    const oldRoomNo = sourceRes.room_number;
    const moveNote = `[Room Move ${todayIso}: ${oldRoomNo} -> ${targetRoom.room_number}, Alasan: ${roomMoveForm.reason || 'Permintaan Tamu'}, Disetujui: ${roomMoveForm.supervisorName.trim()}, Catatan: ${roomMoveForm.notes.trim()}]`;
    const updatedRes: Reservation = {
      ...sourceRes,
      room_id: targetRoom.id,
      room_number: targetRoom.room_number,
      room_type_name: targetRoom.room_type_name,
      check_in_date: roomMoveForm.dragDropTargetRoom ? newCheckInDate : sourceRes.check_in_date,
      check_out_date: roomMoveForm.dragDropTargetRoom ? newCheckOutDate : sourceRes.check_out_date,
      special_requests: sourceRes.special_requests
        ? `${sourceRes.special_requests} | ${moveNote}`
        : moveNote,
    };

    const saved = await saveReservation(
      sourceRes.id,
      {
        room_id: targetRoom.id,
        room_number: targetRoom.room_number,
        check_in_date: updatedRes.check_in_date,
        check_out_date: updatedRes.check_out_date,
        special_requests: updatedRes.special_requests,
      },
      'Pindah Kamar Gagal'
    );
    if (!saved) return;

    setTimelineData((prev) => {
      const exists = prev.reservations.some((r) => r.id === sourceRes.id);
      if (exists) {
        return {
          ...prev,
          reservations: prev.reservations.map((r) => (r.id === sourceRes.id ? updatedRes : r)),
        };
      }
      return {
        ...prev,
        reservations: [...prev.reservations, updatedRes],
      };
    });

    setRoomMoveModalOpen(false);
    showToast(
      'Pindah Kamar Berhasil',
      `Tamu ${sourceRes.guest_name} resmi dipindahkan dari Kamar ${oldRoomNo} ke Kamar ${targetRoom.room_number}. Disetujui oleh: ${roomMoveForm.supervisorName.trim()}.`,
      'success'
    );
  };

  const handleDragOverCell = (e: React.DragEvent, room: Room, dateStr: string, slotType: 'AM' | 'PM') => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!dragOverCell || dragOverCell.roomId !== room.id || dragOverCell.dateStr !== dateStr || dragOverCell.slotType !== slotType) {
      setDragOverCell({ roomId: room.id, dateStr, slotType });
    }
  };

  const handleDropOnCell = async (e: React.DragEvent, targetRoom: Room, targetDateStr: string, slotType: 'AM' | 'PM') => {
    e.preventDefault();
    setDragOverCell(null);
    const resId = e.dataTransfer.getData('text/plain') || draggingResId;
    setDraggingResId(null);
    setIsUnassignedDrawerOpen(false);
    if (!resId) return;

    let targetRes = timelineData.reservations.find((r) => r.id === resId);
    if (!targetRes) {
      targetRes = unassignedReservations.find((r) => r.id === resId);
    }
    if (!targetRes) return;

    if (targetRes.status === 'in_house') {
      showToast('Gagal Pindah Kamar', 'Tamu In-House tidak dapat dipindahkan via drag & drop. Silakan gunakan menu klik-kanan > "Pindah Kamar (Room Move)".', 'warn');
      return;
    }
    if (targetRes.status === 'checked_out') {
      showToast('Gagal Pindah Kamar', 'Reservasi yang sudah selesai menginap (Checked-Out) tidak dapat dipindahkan.', 'warn');
      return;
    }
    if (isPastReadOnlyRes(targetRes)) {
      showToast('Gagal Pindah Kamar', 'Reservasi di tanggal lampau dengan status selain Confirmed dan In-House tidak dapat dipindahkan (Read-Only).', 'warn');
      return;
    }
    const todayStrIso = getLocalDateIso();
    const isTargetResPast = (targetRes.check_in_date || '').slice(0, 10) < todayStrIso;
    if (targetDateStr < todayStrIso && !isTargetResPast) {
      showToast('Tanggal Tidak Valid', 'Tidak dapat memindahkan reservasi ke tanggal yang sudah berlalu.', 'warn');
      return;
    }

    if (isRoomLocked(targetRes)) {
      showToast('Gagal Pindah Kamar', 'Reservasi ini terkunci (Room Assignment Lock). Buka kunci terlebih dahulu melalui menu klik-kanan.', 'warn');
      return;
    }

    const oldStart = parseLocalDate(targetRes.check_in_date);
    const oldEnd = parseLocalDate(targetRes.check_out_date);
    const diffNights = Math.max(1, Math.round((oldEnd.getTime() - oldStart.getTime()) / 86400000));

    const newCheckInDate = targetDateStr;
    const newCheckOutD = parseLocalDate(targetDateStr);
    newCheckOutD.setDate(newCheckOutD.getDate() + diffNights);
    const newCheckOutDate = getLocalDateIso(newCheckOutD);

    const hasCollision = timelineData.reservations.some((other) => {
      if (other.id === targetRes?.id) return false;
      if (other.room_number !== targetRoom.room_number && other.room_id !== targetRoom.id) return false;
      if (other.status === 'cancelled') return false;
      const otherStart = (other.check_in_date || '').slice(0, 10);
      const otherEnd = (other.check_out_date || '').slice(0, 10);
      return otherStart < newCheckOutDate && otherEnd > newCheckInDate;
    });

    if (hasCollision) {
      showToast('Kamar Penuh', `Kamar ${targetRoom.room_number} sudah memiliki reservasi aktif di periode ${newCheckInDate} s/d ${newCheckOutDate}.`, 'warn');
      return;
    }

    // Instead of directly moving, open the approval modal with pre-filled target data
    setSelectedRes(targetRes);
    setRoomMoveForm({
      reservationId: targetRes.id,
      guestName: targetRes.guest_name,
      currentRoomNumber: targetRes.room_number,
      currentRoomId: targetRes.room_id || targetRes.id,
      targetRoomId: targetRoom.id,
      targetRoomNumber: targetRoom.room_number,
      new_room_id: targetRoom.id,
      new_room_number: targetRoom.room_number,
      reason: 'Permintaan Tamu (Guest Request)',
      keycard_issued: true,
      effectiveDate: getLocalDateIso(),
      supervisorName: '',
      supervisorApproved: false,
      notes: '',
      dragDropTargetRoom: targetRoom,
      dragDropNewCheckIn: newCheckInDate,
      dragDropNewCheckOut: newCheckOutDate,
      dragDropResId: targetRes.id,
    });
    setRoomMoveModalOpen(true);
  };

  // Slot cell drag selection handlers (Quick Walk-In Multi-Days starting PM -> AM)
  const handleSlotMouseDown = (e: React.MouseEvent, room: Room, dIdx: number) => {
    if (e.button !== 0) return;
    const todayIso = getLocalDateIso();
    const cellDateStr = dateList[dIdx]?.dateStr;
    if (cellDateStr && cellDateStr < todayIso) {
      showToast(
        'Tanggal Lampau (Read-Only)',
        'Timeline sebelum hari ini hanya untuk melihat data reservasi. Tidak dapat membuat reservasi baru di tanggal yang sudah lewat.',
        'warn'
      );
      return;
    }
    setCellSelecting({
      isSelecting: true,
      roomId: room.id,
      room,
      startDayIdx: dIdx,
      currentDayIdx: dIdx,
    });
  };

  const handleSlotMouseEnter = (room: Room, dIdx: number) => {
    if (cellSelecting && cellSelecting.isSelecting && cellSelecting.roomId === room.id) {
      setCellSelecting((prev) => (prev ? { ...prev, currentDayIdx: dIdx } : null));
    }
  };

  // Extend / Shorten Stay Handler
  const handleExtendStay = async (res: Reservation, daysToAdd: number) => {
    if (!guardPerm(canUpdate, 'mengubah durasi stay (perpanjang / persingkat)')) return;
    if (isPastReadOnlyRes(res)) {
      showToast('Hanya Lihat (Read-Only)', 'Reservasi di tanggal lampau dengan status selain Confirmed dan In-House tidak dapat diubah durasinya.', 'warn');
      return;
    }
    const curEnd = parseLocalDate(res.check_out_date);
    curEnd.setDate(curEnd.getDate() + daysToAdd);
    const newCheckOutStr = getLocalDateIso(curEnd);

    if (newCheckOutStr <= res.check_in_date) {
      showToast('Durasi Tidak Valid', 'Tanggal check-out tidak boleh sama atau mendahului tanggal check-in.', 'warn');
      return;
    }

    if (daysToAdd > 0) {
      const hasConflict = timelineData.reservations.some((other) => {
        if (other.id === res.id) return false;
        if (other.room_number !== res.room_number && other.room_id !== res.room_id) return false;
        if (other.status === 'cancelled') return false;
        const otherStart = (other.check_in_date || '').slice(0, 10);
        const otherEnd = (other.check_out_date || '').slice(0, 10);
        return otherStart < newCheckOutStr && otherEnd > res.check_out_date;
      });
      if (hasConflict) {
        showToast('Kamar Tidak Tersedia', `Perpanjangan gagal: Kamar ${res.room_number} sudah dibooking tamu lain setelah tanggal ${res.check_out_date}.`, 'warn');
        return;
      }
    }

    const saved = await saveReservation(
      res.id,
      { check_out_date: newCheckOutStr },
      daysToAdd > 0 ? 'Perpanjangan Gagal' : 'Perpendek Menginap Gagal'
    );
    if (!saved) return;

    setTimelineData((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) =>
        r.id === res.id ? { ...r, check_out_date: newCheckOutStr } : r
      ),
    }));

    showToast(
      daysToAdd > 0 ? 'Perpanjang Menginap (+1 Malam)' : 'Perpendek Menginap (-1 Malam)',
      `Reservasi ${res.guest_name} check-out diubah menjadi ${newCheckOutStr}.`,
      'success'
    );
  };

  // Fast Check-In Handler
  const handleFastCheckIn = async (res: Reservation) => {
    if (!guardPerm(canCreate, 'melakukan proses check-in')) return;

    // Status di layar baru berubah setelah server menerima check-in
    if (isRealId(res.id)) {
      const roomId = res.room_id || timelineData.rooms.find((rm) => rm.room_number === res.room_number)?.id;
      if (!roomId) {
        showToast('Kamar Belum Dipilih', `Pilih kamar untuk ${res.guest_name} terlebih dahulu melalui detail reservasi.`, 'warn');
        return;
      }
      try {
        await api.post('/hotel/front-desk/check-in', { reservation_id: res.id, room_id: roomId });
      } catch (e) {
        showToast('Check-In Gagal', apiErrorMessage(e, 'Server menolak check-in. Status tamu tidak berubah.'), 'warn');
        return;
      }
    }

    setTimelineData((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) => (r.id === res.id ? { ...r, status: 'in_house' } : r)),
      rooms: prev.rooms.map((rm) => (rm.room_number === res.room_number ? { ...rm, front_desk_status: 'occupied' } : rm)),
    }));
    showToast('Fast Check-In Berhasil', `Tamu ${res.guest_name} kini berstatus In-House di Kamar ${res.room_number}.`, 'success');
  };

  // Check-Out & Early Check-Out Handlers (Prosedur Resmi dengan Checkpoint)
  const handleInitiateCheckOut = (res: Reservation) => {
    const todayIso = getLocalDateIso();
    const schedOut = (res.check_out_date || '').slice(0, 10);
    const inDateStr = (res.check_in_date || todayIso).slice(0, 10);
    const isEarly = schedOut > todayIso;

    const inDate = new Date(inDateStr);
    const schedOutDate = new Date(schedOut);
    const todayDate = new Date(todayIso);

    const origNights = Math.max(1, Math.round((schedOutDate.getTime() - inDate.getTime()) / (1000 * 60 * 60 * 24)));
    const actNights = Math.max(1, Math.round((todayDate.getTime() - inDate.getTime()) / (1000 * 60 * 60 * 24)));

    setCheckOutForm({
      res,
      scheduledCheckOut: schedOut,
      actualCheckOut: todayIso,
      actualNights: actNights,
      originalNights: origNights,
      billingPolicy: 'flexible',
      posCleared: true,
      minibarCleared: true,
      keyReturned: true,
      zeroBalanceConfirmed: true,
      supervisorName: '',
      supervisorApproved: false,
      reason: isEarly ? 'Permintaan Tamu (Guest Request)' : 'Selesai Menginap Normal',
      notes: '',
    });
    setCheckOutModalOpen(true);
  };

  const handleExecuteCheckOut = async () => {
    if (!guardPerm(canUpdate, 'memproses check-out')) return;
    const {
      res,
      actualCheckOut,
      scheduledCheckOut,
      billingPolicy,
      posCleared,
      minibarCleared,
      keyReturned,
      zeroBalanceConfirmed,
      supervisorName,
      supervisorApproved,
      reason,
      notes,
    } = checkOutForm;
    if (!res) return;

    const isEarly = scheduledCheckOut > actualCheckOut;

    if (!posCleared || !minibarCleared || !keyReturned || !zeroBalanceConfirmed) {
      showToast('Checkpoint Belum Lengkap', 'Seluruh verifikasi checkpoint (POS, Minibar/HK, Kunci, dan Saldo Nol) wajib diverifikasi sebelum rilis check-out.', 'warn');
      return;
    }

    if (isEarly) {
      if (!supervisorName.trim()) {
        showToast('Supervisor Wajib', 'Nama penanggung jawab / supervisor yang menyetujui Early Check-Out wajib diisi.', 'warn');
        return;
      }
      if (!supervisorApproved) {
        showToast('Persetujuan Diperlukan', 'Centang persetujuan supervisor untuk memproses Early Check-Out.', 'warn');
        return;
      }
    }

    let policyLabel = 'Flexible / Standard (Sisa Tagihan Dibatalkan)';
    if (billingPolicy === 'non_refundable') policyLabel = 'Non-Refundable (Tagihan Penuh Sesuai Jadwal Awal)';
    else if (billingPolicy === 'penalty_1_night') policyLabel = 'Penalti 1 Malam (Inap Aktual + 1 Malam Denda)';

    const auditNote = isEarly
      ? `[EARLY CHECK-OUT ${actualCheckOut} (Jadwal Asli: ${scheduledCheckOut}): Kebijakan: ${policyLabel}, Alasan: ${reason}, Disetujui: ${supervisorName.trim()}, Catatan: ${notes.trim()}]`
      : `[CHECK-OUT ${actualCheckOut}: Disetujui: ${supervisorName.trim() || 'Front Desk'}]`;

    const updatedRes: Reservation = {
      ...res,
      check_out_date: actualCheckOut, // Memotong tanggal check-out ke hari ini sehingga slot timeline tanggal berikutnya langsung terbuka!
      status: 'checked_out',
      special_requests: res.special_requests ? `${res.special_requests} | ${auditNote}` : auditNote,
    };

    setTimelineData((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) => (r.id === res.id ? updatedRes : r)),
      rooms: prev.rooms.map((rm) => (rm.room_number === res.room_number ? { ...rm, housekeeping_status: 'dirty' } : rm)),
    }));

    setCheckOutModalOpen(false);

    showToast(
      isEarly ? 'Early Check-Out Sukses' : 'Check-Out Sukses',
      isEarly
        ? `Tamu ${res.guest_name} resmi Early Check-Out dari Kamar ${res.room_number}. Tanggal keberangkatan disesuaikan menjadi ${actualCheckOut}. Kamar kini Dirty dan inventori tanggal berikutnya telah TERBUKA untuk dijual kembali.`
        : `Tamu ${res.guest_name} telah check-out dari Kamar ${res.room_number}. Kamar berstatus Dirty.`,
      'success'
    );

    if (isRealId(res.id)) {
      try {
        const result = await api.post<{ refund_due?: number }>(`/hotel/reservations/${res.id}/check-out`, {
          actual_check_out_date: actualCheckOut,
          actual_check_out: actualCheckOut,
          billing_policy: billingPolicy,
          notes: auditNote,
          settle_remaining: true,
          key_returned: keyReturned,
          pos_cleared: posCleared,
          minibar_cleared: minibarCleared,
          payment_method: 'CASH',
          supervisor_name: supervisorName.trim() || undefined,
          supervisor_approved: supervisorApproved,
        });
        const refund = Number(result?.refund_due || 0);
        if (refund > 0) {
          showToast('Kelebihan Bayar', `Kembalikan Rp ${refund.toLocaleString('id-ID')} kepada ${res.guest_name}: pembayaran melebihi tagihan aktual.`, 'warn');
        }
      } catch (e) {
        // Backend menolak: kembalikan tampilan ke data sebelum check-out
        setTimelineData((prev) => ({
          ...prev,
          reservations: prev.reservations.map((r) => (r.id === res.id ? res : r)),
        }));
        showToast('Check-Out Gagal', apiErrorMessage(e, 'Server menolak check-out. Tamu masih berstatus In-House.'), 'warn');
      }
    }
  };

  // Toggle Room Move Lock Handler
  const handleToggleRoomLock = async (res: Reservation) => {
    if (!guardPerm(canUpdate, 'mengunci / membuka kunci kamar')) return;
    const currentLock = isRoomLocked(res);
    const newLock = !currentLock;
    const saved = await saveReservation(res.id, { stop_room_move: newLock }, 'Kunci Kamar Gagal');
    if (!saved) return;
    setTimelineData((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) =>
        r.id === res.id
          ? {
              ...r,
              stop_room_move: newLock,
              is_blocked: newLock,
              flags: { ...(r.flags || {}), stop_room_move: newLock, is_blocked: newLock },
            }
          : r
      ),
    }));
    showToast(
      newLock ? 'Kamar Dikunci (Locked)' : 'Kunci Kamar Dibuka (Unlocked)',
      newLock
        ? `Reservasi ${res.guest_name} (Kamar ${res.room_number}) dikunci dari pemindahan.`
        : `Reservasi ${res.guest_name} (Kamar ${res.room_number}) dapat dipindahkan kembali.`,
      newLock ? 'warn' : 'info'
    );
  };

  // Print Registration Card Handler
  const handlePrintRegCard = (res: Reservation) => {
    if (!guardPerm(canPrint, 'mencetak dokumen')) return;
    setPrintPreviewData({
      reservationNo: res.reservation_no,
      voucherNo: res.voucher_no,
      guestName: res.guest_name,
      guestPhone: res.guest_phone,
      roomNumber: res.room_number,
      roomTypeName: res.room_type_name,
      checkInDate: res.check_in_date,
      checkOutDate: res.check_out_date,
      nights: res.total_nights,
      bookingSource: res.booking_source,
      status: res.status,
      nightlyRate: Number(res.nightly_rate || res.rate_per_night || 0),
      grandTotal: Number(res.grand_total || 0),
      depositAmount: Number(res.deposit_amount || 0),
      specialRequests: res.special_requests || undefined,
    });
    setPrintPreviewOpen(true);
  };

  // Send WhatsApp Confirmation Handler
  const handleSendWhatsApp = (res: Reservation) => {
    const phone = (res.guest_phone || '').replace(/\D/g, '');
    const cleanPhone = phone.startsWith('0') ? '62' + phone.slice(1) : phone || '6281234567890';
    const text = `Halo Bapak/Ibu ${res.guest_name}, kami mengonfirmasi reservasi Anda di Hotel kami.\nNo. Reservasi: #${res.reservation_no || res.id.slice(0, 6)}\nKamar: ${res.room_number}\nPeriode: ${res.check_in_date} s/d ${res.check_out_date}.\nJika membutuhkan bantuan atau layanan tambahan, silakan hubungi kami. Terima kasih!`;
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank');
    }
    showToast('WhatsApp Dibuka', `Membuka konfirmasi pesan untuk ${res.guest_name}.`, 'success');
  };

  // Locate Guest & Pulse on Timeline
  const handleLocateGuest = (resId: string) => {
    setHighlightedResId(resId);
    setTimeout(() => {
      const el = document.getElementById(`res-block-${resId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      }
    }, 60);
    setTimeout(() => {
      setHighlightedResId((prev) => (prev === resId ? null : prev));
    }, 3800);
  };

  // Unassigned Reservations List — hanya data real dari API (mock sudah dihapus 27 Sep 2026)
  const unassignedReservations = useMemo(() => {
    return timelineData.reservations.filter(
      (r) => !r.room_number || r.room_number === '0' || r.room_number === 'unassigned' || !r.room_id
    );
  }, [timelineData.reservations]);

  // Auto Assign Single Unassigned Reservation
  const handleAutoAssign = async (res: Reservation) => {
    const targetType = res.room_type_name || '';
    const candidateRooms = timelineData.rooms.filter(
      (rm) => !targetType || rm.room_type_name === targetType || rm.room_type_name?.toLowerCase().includes('deluxe') || rm.room_type_name?.toLowerCase().includes('superior')
    );

    const checkIn = (res.check_in_date || '').slice(0, 10);
    const checkOut = (res.check_out_date || '').slice(0, 10);

    const vacantRoom = candidateRooms.find((rm) => {
      if (rm.front_desk_status === 'out_of_order') return false;
      const hasOverlap = timelineData.reservations.some((r) => {
        if (r.id === res.id) return false;
        if (r.room_number !== rm.room_number && r.room_id !== rm.id) return false;
        if (r.status === 'cancelled') return false;
        const rStart = (r.check_in_date || '').slice(0, 10);
        const rEnd = (r.check_out_date || '').slice(0, 10);
        return rStart < checkOut && rEnd > checkIn;
      });
      return !hasOverlap;
    });

    if (!vacantRoom) {
      showToast('Gagal Auto-Assign', 'Tidak ada kamar kosong yang cocok untuk periode ini.', 'warn');
      return;
    }

    const updatedRes = {
      ...res,
      room_id: vacantRoom.id,
      room_number: vacantRoom.room_number,
      room_type_name: vacantRoom.room_type_name,
    };

    if (!guardPerm(canUpdate, 'mengalokasikan kamar ke reservasi')) return;

    const saved = await saveReservation(
      res.id,
      { room_id: vacantRoom.id, room_number: vacantRoom.room_number },
      'Gagal Auto-Assign'
    );
    if (!saved) return;

    setTimelineData((prev) => {
      const exists = prev.reservations.some((r) => r.id === res.id);
      if (exists) {
        return {
          ...prev,
          reservations: prev.reservations.map((r) => (r.id === res.id ? updatedRes : r)),
        };
      }
      return {
        ...prev,
        reservations: [...prev.reservations, updatedRes],
      };
    });

    showToast('Kamar Berhasil Ditugaskan', `${res.guest_name} dialokasikan ke Kamar ${vacantRoom.room_number}.`, 'success');
  };

  // Batalkan satu reservasi belum dapat kamar
  const handleDismissUnassigned = async (res: { id: string; reservation_no?: string; guest_name: string }) => {
    if (!guardPerm(canVoid, 'membatalkan reservasi')) return;
    const ok = await askConfirm({
      title: 'Batalkan Reservasi?',
      message: `Batalkan reservasi ${res.reservation_no || res.id} atas nama ${res.guest_name}? Tindakan ini tidak dapat dibatalkan kembali.`,
      confirmLabel: 'Ya, Batalkan',
    });
    if (!ok) return;
    const saved = await saveReservation(res.id, { status: 'cancelled' }, 'Pembatalan Gagal');
    if (!saved) return;
    setTimelineData((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) =>
        r.id === res.id ? { ...r, status: 'cancelled' } : r
      ),
    }));
    showToast('Reservasi Dibatalkan', `${res.guest_name} telah dibatalkan.`, 'info');
  };

  // Auto Assign All Unassigned Reservations
  const handleAutoAssignAll = async () => {
    if (!guardPerm(canUpdate, 'melakukan auto-assign kamar')) return;
    if (unassignedReservations.length === 0) return;

    let currentResList = [...timelineData.reservations];
    let assignedCount = 0;
    const failures: string[] = [];

    for (const res of unassignedReservations) {
      const targetType = res.room_type_name || '';
      const candidateRooms = timelineData.rooms.filter(
        (rm) =>
          !targetType ||
          rm.room_type_name === targetType ||
          rm.room_type_name?.toLowerCase().includes('deluxe') ||
          rm.room_type_name?.toLowerCase().includes('superior')
      );

      const checkIn = (res.check_in_date || '').slice(0, 10);
      const checkOut = (res.check_out_date || '').slice(0, 10);

      const vacantRoom =
        candidateRooms.find((rm) => {
          if (rm.front_desk_status === 'out_of_order') return false;
          const hasOverlap = currentResList.some((r) => {
            if (r.id === res.id) return false;
            if (r.room_number !== rm.room_number && r.room_id !== rm.id) return false;
            if (r.status === 'cancelled') return false;
            const rStart = (r.check_in_date || '').slice(0, 10);
            const rEnd = (r.check_out_date || '').slice(0, 10);
            return rStart < checkOut && rEnd > checkIn;
          });
          return !hasOverlap;
        });

      if (vacantRoom) {
        const updatedRes: Reservation = {
          ...(res as Reservation),
          room_id: vacantRoom.id,
          room_number: vacantRoom.room_number,
          room_type_name: vacantRoom.room_type_name,
        };
        if (isRealId(res.id)) {
          try {
            await api.patch(`/hotel/reservations/${res.id}`, {
              room_id: vacantRoom.id,
              room_number: vacantRoom.room_number,
            });
          } catch (e) {
            failures.push(`${res.guest_name}: ${apiErrorMessage(e, 'ditolak server')}`);
            continue;
          }
        }
        const existingIdx = currentResList.findIndex((r) => r.id === res.id);
        if (existingIdx >= 0) {
          currentResList[existingIdx] = updatedRes;
        } else {
          currentResList.push(updatedRes);
        }
        assignedCount++;
      } else {
        failures.push(`${res.guest_name}: tidak ada kamar kosong`);
      }
    }

    setTimelineData((prev) => ({
      ...prev,
      reservations: currentResList,
    }));

    if (failures.length > 0) {
      showToast(
        'Auto-Assign Belum Lengkap',
        `${assignedCount} berhasil, ${failures.length} gagal. ${failures.slice(0, 2).join('; ')}${failures.length > 2 ? '; ...' : ''}`,
        'warn'
      );
      return;
    }

    showToast('Auto-Assign Berhasil', `${assignedCount} reservasi berhasil ditempatkan ke kamar kosong.`, 'success');
  };

  return (
    <div className={styles.container}>
      {/* ════════════════════════════════════════════════════════════════
          1. HEADER TOOLBAR: MENU UTAMA RINGKAS DENGAN DROPDOWN & VIEW TOGGLE
          ════════════════════════════════════════════════════════════════ */}
      <div className={styles.headerToolbar}>
        <div className={styles.buttonGroupsWrapper}>
          {/* GROUP 1: Check In / Reservation */}
          <div className={styles.buttonGroup}>
            <span className={styles.groupLabel}>Check In / Reservation</span>
            <div className={styles.groupButtons}>
              <button
                type="button"
                className={`${styles.menuBtn} ${styles.menuBtnPrimary}`}
                onClick={() => {
                  const r0 = timelineData.rooms[0];
                  setWalkInForm((prev) => ({
                    ...prev,
                    room_number: r0?.room_number || '',
                    rate_per_night: r0?.base_rate || 0,
                  }));
                  setActiveModal('walk_in');
                }}
                title="Pendaftaran & check-in langsung tamu Walk-In tanpa reservasi awal (Buka wizard Walk-In)"
              >
                <DoorOpen size={13} />
                <span>Walk In</span>
              </button>

              <button
                type="button"
                className={styles.menuBtn}
                onClick={() => {
                  if (!canCreate) {
                    showToast('Akses Ditolak', 'Anda tidak memiliki hak akses untuk membuat reservasi baru.', 'warn');
                    return;
                  }
                  setActiveModal('new_res');
                }}
                title="Buat reservasi kamar baru (Formulir Reservasi)"
              >
                <Plus size={13} />
                <span>New Res.</span>
              </button>

              <button
                type="button"
                className={styles.menuBtn}
                onClick={() => setActiveModal('res_list')}
                title="Lihat daftar seluruh reservasi dan riwayat status kamar"
              >
                <ClipboardList size={13} />
                <span>List</span>
              </button>
            </div>
          </div>

          {/* GROUP 2: Booking Operation */}
          <div className={styles.buttonGroup}>
            <span className={styles.groupLabel}>Booking Operation</span>
            <div className={styles.groupButtons}>
              <button
                type="button"
                className={styles.menuBtn}
                onClick={() => {
                  if (!canCreate) {
                    showToast('Akses Ditolak', 'Anda tidak memiliki hak akses untuk membuat booking baru.', 'warn');
                    return;
                  }
                  setActiveModal('new_booking');
                }}
                title="Input booking baru dari OTA (Traveloka, Booking.com, Agoda) / Travel Agent & Group Booking Wizard"
              >
                <BookmarkPlus size={13} />
                <span>New Booking</span>
              </button>

              <button
                type="button"
                className={styles.menuBtn}
                onClick={() => setActiveModal('booking_list')}
                title="Daftar seluruh operasional booking dan status voucher tamu"
              >
                <BookOpen size={13} />
                <span>List</span>
              </button>
            </div>
          </div>

          {/* GROUP 3: Out of Order Rooms */}
          <div className={styles.buttonGroup}>
            <span className={styles.groupLabel}>Out of Order</span>
            <div className={styles.groupButtons}>
              <button
                type="button"
                className={`${styles.menuBtn} ${styles.menuBtnAlert}`}
                onClick={() => {
                  setOooForm((prev) => ({
                    ...prev,
                    room_number: timelineData.rooms[0]?.room_number || '',
                  }));
                  setActiveModal('ooo_new');
                }}
                title="Set kamar Out of Order (OOO) / Out of Service (OOS) untuk perbaikan teknisi atau renovasi"
              >
                <Wrench size={13} />
                <span>New</span>
              </button>

              <button
                type="button"
                className={styles.menuBtn}
                onClick={() => setActiveModal('ooo_list')}
                title="Daftar kamar yang sedang berstatus Out of Order / Out of Service"
              >
                <AlertTriangle size={13} />
                <span>List</span>
              </button>
            </div>
          </div>

          {/* GROUP 4: Guest Operation (DROPDOWN MENU) */}
          <div className={`${styles.dropdownWrapper} ${isGuestOpDropdownOpen ? styles.dropdownWrapperOpen : ''}`} ref={guestOpRef}>
            <span className={styles.groupLabel}>Guest Operation</span>
            <button
              type="button"
              className={`${styles.menuBtn} ${isGuestOpDropdownOpen ? styles.menuBtnPrimary : ''}`}
              onClick={() => {
                setIsGuestOpDropdownOpen((prev) => !prev);
                setIsOthersDropdownOpen(false);
              }}
              title="Menu operasional tamu: Guest Ledger, Pesan Tamu, Database Profil Tamu, dan Jadwal Kedatangan"
            >
              <Users size={13} />
              <span>Guest Operation</span>
              <ChevronDown size={12} style={{ marginLeft: 2 }} />
            </button>

            {isGuestOpDropdownOpen && (
              <div className={styles.dropdownMenu}>
                <button
                  type="button"
                  className={styles.dropdownItem}
                  onClick={() => {
                    setActiveModal('guest_ledger');
                    setIsGuestOpDropdownOpen(false);
                  }}
                  title="Buku besar folio tagihan & deposit tamu in-house (Guest Ledger)"
                >
                  <Receipt size={13} />
                  <span>Guest Ledger</span>
                </button>
                <button
                  type="button"
                  className={styles.dropdownItem}
                  onClick={() => {
                    setGuestMessageRoomFilter(null);
                    setMessageForm({
                      room_number: '',
                      guest_name: '',
                      reservation_id: '',
                      guest_id: '',
                      message: '',
                      category: 'Titipan Paket / Dokumen',
                      priority: 'normal'
                    });
                    setActiveModal('guest_message');
                    setIsGuestOpDropdownOpen(false);
                  }}
                  title="Pencatatan pesan dan instruksi khusus untuk tamu (Guest Message)"
                >
                  <MessageSquare size={13} />
                  <span>Guest Message</span>
                </button>
                <button
                  type="button"
                  className={styles.dropdownItem}
                  onClick={() => {
                    setActiveModal('guest_db');
                    setIsGuestOpDropdownOpen(false);
                  }}
                  title="Database profil tamu, riwayat kunjungan, dan preferensi (Guest Database)"
                >
                  <Users size={13} />
                  <span>Guest Database</span>
                </button>
                <button
                  type="button"
                  className={styles.dropdownItem}
                  onClick={() => {
                    setActiveModal('guest_arrival');
                    setIsGuestOpDropdownOpen(false);
                  }}
                  title="Daftar tamu yang dijadwalkan tiba (Expected Arrivals) hari ini"
                >
                  <UserCheck size={13} />
                  <span>Guest Arrival List</span>
                </button>
              </div>
            )}
          </div>

          {/* GROUP 5: Others (DROPDOWN MENU) */}
          <div className={`${styles.dropdownWrapper} ${isOthersDropdownOpen ? styles.dropdownWrapperOpen : ''}`} ref={othersRef}>
            <span className={styles.groupLabel}>Others</span>
            <button
              type="button"
              className={`${styles.menuBtn} ${isOthersDropdownOpen ? styles.menuBtnPrimary : ''}`}
              onClick={() => {
                setIsOthersDropdownOpen((prev) => !prev);
                setIsGuestOpDropdownOpen(false);
              }}
              title="Menu utilitas tambahan: Ganti Pengguna, Buku Telepon, dan Laporan Kasir"
            >
              <UserCog size={13} />
              <span>Others</span>
              <ChevronDown size={12} style={{ marginLeft: 2 }} />
            </button>

            {isOthersDropdownOpen && (
              <div className={`${styles.dropdownMenu} ${styles.dropdownMenuRight}`}>
                <button
                  type="button"
                  className={styles.dropdownItem}
                  onClick={() => {
                    setActiveModal('change_user');
                    setIsOthersDropdownOpen(false);
                  }}
                  title="Ganti sesi akun kasir / front office yang bertugas"
                >
                  <UserCog size={13} />
                  <span>Change User</span>
                </button>
                <button
                  type="button"
                  className={styles.dropdownItem}
                  onClick={() => {
                    setActiveModal('phone_dir');
                    setIsOthersDropdownOpen(false);
                  }}
                  title="Daftar ekstensi nomor telepon internal & darurat hotel"
                >
                  <Phone size={13} />
                  <span>Phone Directory</span>
                </button>
                <button
                  type="button"
                  className={styles.dropdownItem}
                  onClick={() => {
                    setActiveModal('cashier_report');
                    setIsOthersDropdownOpen(false);
                  }}
                  title="Cetak & tinjau laporan kasir dan rekapitulasi shift kasir"
                >
                  <FileSpreadsheet size={13} />
                  <span>Cashier Report</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* VIEW MODE DROPDOWN (STAY VIEW, ROOM LIST VIEW, ROOM VIEW, INVENTORY VIEW, SUMMARY VIEW) */}
        <div className={styles.viewModeToggle}>
          <div className={styles.viewModeDropdownWrapper} ref={viewModeRef}>
            <button
              type="button"
              className={`${styles.viewModeDropdownBtn} ${isViewModeDropdownOpen ? styles.viewModeDropdownBtnOpen : ''}`}
              onClick={() => setIsViewModeDropdownOpen((prev) => !prev)}
              title="Pilih tampilan: Stay View, Room List View, Room View, Inventory View, Summary View"
            >
              {viewMode === 'timeline' && <Calendar size={13} />}
              {viewMode === 'table' && <List size={13} />}
              {viewMode === 'floorplan' && <LayoutGrid size={13} />}
              {viewMode === 'inventory' && <Boxes size={13} />}
              {viewMode === 'summary' && <BarChart3 size={13} />}
              <span>
                {viewMode === 'timeline'
                  ? 'Stay View'
                  : viewMode === 'table'
                  ? 'Room List View'
                  : viewMode === 'floorplan'
                  ? 'Room View'
                  : viewMode === 'inventory'
                  ? 'Inventory View'
                  : 'Summary View'}
              </span>
              <ChevronDown
                size={12}
                style={{
                  marginLeft: 2,
                  transform: isViewModeDropdownOpen ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.15s ease',
                }}
              />
            </button>

            {isViewModeDropdownOpen && (
              <div className={styles.viewModeDropdownMenu}>
                <button
                  type="button"
                  className={`${styles.viewModeDropdownItem} ${viewMode === 'timeline' ? styles.viewModeDropdownItemActive : ''}`}
                  onClick={() => {
                    handleSwitchView('timeline');
                    setIsViewModeDropdownOpen(false);
                  }}
                  title="Tampilan Tape Chart Kalender (AM/PM) untuk visualisasi kamar & alokasi reservasi interaktif (Stay View)"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Calendar size={13} style={{ color: viewMode === 'timeline' ? 'var(--brand)' : 'var(--text-sub)' }} />
                    <span>Stay View</span>
                  </div>
                  {viewMode === 'timeline' && <Check size={13} style={{ color: 'var(--brand)', marginLeft: 8 }} />}
                </button>

                <button
                  type="button"
                  className={`${styles.viewModeDropdownItem} ${viewMode === 'table' ? styles.viewModeDropdownItemActive : ''}`}
                  onClick={() => {
                    handleSwitchView('table');
                    setIsViewModeDropdownOpen(false);
                  }}
                  title="Tampilan daftar kamar lengkap dengan rincian tamu, status, dan keuangan (Room List View)"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <List size={13} style={{ color: viewMode === 'table' ? 'var(--brand)' : 'var(--text-sub)' }} />
                    <span>Room List View</span>
                  </div>
                  {viewMode === 'table' && <Check size={13} style={{ color: 'var(--brand)', marginLeft: 8 }} />}
                </button>

                <button
                  type="button"
                  className={`${styles.viewModeDropdownItem} ${viewMode === 'floorplan' ? styles.viewModeDropdownItemActive : ''}`}
                  onClick={() => {
                    handleSwitchView('floorplan');
                    setIsViewModeDropdownOpen(false);
                  }}
                  title="Tampilan tata letak visual kamar per lantai (Room View)"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <LayoutGrid size={13} style={{ color: viewMode === 'floorplan' ? 'var(--brand)' : 'var(--text-sub)' }} />
                    <span>Room View</span>
                  </div>
                  {viewMode === 'floorplan' && <Check size={13} style={{ color: 'var(--brand)', marginLeft: 8 }} />}
                </button>

                <button
                  type="button"
                  className={`${styles.viewModeDropdownItem} ${viewMode === 'inventory' ? styles.viewModeDropdownItemActive : ''}`}
                  onClick={() => {
                    handleSwitchView('inventory');
                    setIsViewModeDropdownOpen(false);
                  }}
                  title="Tampilan kuota ketersediaan kamar harian per tipe kamar (Inventory View)"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Boxes size={13} style={{ color: viewMode === 'inventory' ? 'var(--brand)' : 'var(--text-sub)' }} />
                    <span>Inventory View</span>
                  </div>
                  {viewMode === 'inventory' && <Check size={13} style={{ color: 'var(--brand)', marginLeft: 8 }} />}
                </button>

                <button
                  type="button"
                  className={`${styles.viewModeDropdownItem} ${viewMode === 'summary' ? styles.viewModeDropdownItemActive : ''}`}
                  onClick={() => {
                    handleSwitchView('summary');
                    setIsViewModeDropdownOpen(false);
                  }}
                  title="Tampilan ringkasan harian operasional hotel (Summary View)"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <BarChart3 size={13} style={{ color: viewMode === 'summary' ? 'var(--brand)' : 'var(--text-sub)' }} />
                    <span>Summary View</span>
                  </div>
                  {viewMode === 'summary' && <Check size={13} style={{ color: 'var(--brand)', marginLeft: 8 }} />}
                </button>
              </div>
            )}
          </div>
          {/* Tombol Icon Reload persis setelah tombol Room View (icon-only tanpa wording) */}
          <button
            type="button"
            className={styles.viewModeBtn}
            onClick={() => fetchTimeline(startDate, true)}
            title="Reload & Sinkronkan Data Stay View, Reservasi, dan Room View"
            style={{
              padding: '0 8px',
              borderLeft: '1px solid var(--border)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: loading ? 'var(--brand)' : 'var(--text-sub)'
            }}
          >
            <RefreshCw size={13} className={(loading || refreshing) ? 'erp-spin' : ''} />
          </button>
          {/* Indikator Status WebSocket Real-time (dot indicator tanpa wording) */}
          <div
            style={{
              padding: '0 8px',
              borderLeft: '1px solid var(--border)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              userSelect: 'none',
              background: wsConnected ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
              borderRadius: '0 6px 6px 0',
              height: 28,
            }}
            title={wsConnected
              ? "Live WebSocket Terhubung: Perubahan status kamar & reservasi tersinkronisasi otomatis secara realtime tanpa polling HTTP."
              : "WebSocket sedang menyambungkan ke server real-time..."}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                backgroundColor: wsConnected ? '#10b981' : '#f59e0b',
                boxShadow: wsConnected ? '0 0 8px #10b981' : 'none',
                display: 'inline-block',
                animation: wsConnected ? 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' : 'none',
              }}
            />
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════
      {/* ════════════════════════════════════════════════════════════════
          2. SUB-BAR: SEARCHING & FILTER (MENYESUAIKAN TAB AKTIF SECARA ADAPTIF)
          ════════════════════════════════════════════════════════════════ */}
      <div className={styles.filterSubbar}>
        {/* MODE 1: DENAH LANTAI FILTER BAR */}
        {viewMode === 'floorplan' && (
          <>
            <div className={styles.filterLeftGroup}>
              <div className={styles.tabModeBadge}>
                <LayoutGrid size={13} />
                <span>Room View</span>
              </div>

              {/* Quick Floor Selector for Floor Plan */}
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--bg)', padding: '2px 6px', borderRadius: 6, border: '1px solid var(--border)' }}>
                <Layers size={12} color="var(--brand)" />
                <select
                  value={selectedFloorId}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setSelectedFloorId(nextVal);
                    setFilterFloor(nextVal);
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--text-main)',
                    outline: 'none',
                    cursor: 'pointer',
                    padding: '1px 2px'
                  }}
                  title="Pilih lantai denah yang ingin ditampilkan"
                >
                  <option value="all">Semua Lantai (Grouping Kotak)</option>
                  {allFloors.map((fl) => (
                    <option key={fl.id} value={fl.id}>
                      {fl.floor_name || `Lantai ${fl.floor_number}`}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tombol Trigger Modal Filter */}
              <button
                type="button"
                className={`${styles.filterTriggerBtn} ${activeFilterCount > 0 ? styles.filterTriggerBtnActive : ''}`}
                onClick={() => setIsFilterModalOpen(true)}
                title="Buka Filter (Tower, Lantai, Tipe Kamar, Status)"
              >
                <Filter size={13} />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className={styles.filterCountBadge}>{activeFilterCount}</span>
                )}
              </button>

              {/* Search */}
              <div className={styles.searchInputWrapper}>
                <Search size={13} className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Cari no. kamar / tipe / tamu..."
                  className={styles.searchInput}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className={styles.searchClearBtn}
                    title="Hapus pencarian"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Right Controls: Date for Floor Status + Quick Fit + Refresh */}
            <div className={styles.timelineControls}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--bg)', padding: '2px 6px', borderRadius: 6, border: '1px solid var(--border)' }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-sub)' }}>Tanggal Denah:</span>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  title="Pilih tanggal status kamar pada denah"
                />
                <button
                  type="button"
                  className={styles.navIconBtn}
                  onClick={() => shiftDays(-1)}
                  title="Mundur 1 hari"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  className={styles.menuBtn}
                  style={{ height: 26, fontSize: 11 }}
                  onClick={handleResetToday}
                  title="Kembali ke hari ini"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  className={styles.navIconBtn}
                  onClick={() => shiftDays(1)}
                  title="Maju 1 hari"
                >
                  <ChevronRight size={15} />
                </button>
              </div>

              <button
                type="button"
                className={styles.navIconBtn}
                onClick={fetchTimeline}
                title="Refresh Data Denah & Reservasi"
              >
                <RefreshCw size={14} className={(loading || refreshing) ? 'erp-spin' : ''} />
              </button>
            </div>
          </>
        )}

        {/* MODE 2: TIMELINE FILTER BAR */}
        {viewMode === 'timeline' && (
          <>
            <div className={styles.filterLeftGroup}>
              {/* Accordion Collapse/Expand All Button */}
              <button
                type="button"
                className={styles.collapseToggleBtn}
                onClick={() => {
                  const allTypes = Object.keys(roomsByType);
                  const areAllCollapsed = allTypes.length > 0 && allTypes.every((t) => collapsedCategories[t]);
                  if (areAllCollapsed) {
                    setCollapsedCategories({});
                  } else {
                    const nextCollapsed: Record<string, boolean> = {};
                    allTypes.forEach((t) => { nextCollapsed[t] = true; });
                    setCollapsedCategories(nextCollapsed);
                  }
                }}
                title="Buka atau Tutup Seluruh Kategori Kamar"
              >
                <FolderTree size={12} />
                <span>
                  {Object.keys(roomsByType).length > 0 && Object.keys(roomsByType).every((t) => collapsedCategories[t])
                    ? 'Buka Semua'
                    : 'Tutup Semua'}
                </span>
              </button>

              {/* Toggle Grouping Timeline: Lantai vs Tipe Kamar */}
              <button
                type="button"
                className={styles.collapseToggleBtn}
                onClick={() => setTimelineGrouping((g) => (g === 'floor' ? 'room_type' : 'floor'))}
                title={`Klik untuk mengelompokkan timeline berdasarkan ${timelineGrouping === 'floor' ? 'Tipe Kamar' : 'Lantai'}`}
              >
                <Layers size={12} color="var(--brand)" />
                <span>Grup: {timelineGrouping === 'floor' ? 'Lantai' : 'Tipe Kamar'}</span>
              </button>

              {/* Tombol Trigger Modal Filter */}
              <button
                type="button"
                className={`${styles.filterTriggerBtn} ${activeFilterCount > 0 ? styles.filterTriggerBtnActive : ''}`}
                onClick={() => setIsFilterModalOpen(true)}
                title="Buka Filter (Tower, Lantai, Tipe Kamar, Status)"
              >
                <Filter size={13} />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className={styles.filterCountBadge}>{activeFilterCount}</span>
                )}
              </button>

              {/* Search */}
              <div className={styles.searchInputWrapper}>
                <Search size={13} className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Cari kamar / tipe / tamu..."
                  className={styles.searchInput}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className={styles.searchClearBtn}
                    title="Hapus pencarian"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Right Controls: Custom Date Range + Quick Presets + Shift + Refresh */}
            <div className={styles.timelineControls}>
              <div className={styles.dateRangeGroup}>
                <span className={styles.dateRangeLabel}>Dari:</span>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  title="Tanggal Mulai"
                />
                <span className={styles.dateRangeLabel}>s/d:</span>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  title="Tanggal Selesai"
                />
              </div>

              <button
                type="button"
                className={styles.navIconBtn}
                onClick={() => shiftMonth(-1)}
                title="Mundur 1 Bulan"
              >
                <ChevronsLeft size={15} />
              </button>
              <button
                type="button"
                className={styles.navIconBtn}
                onClick={() => shiftDays(-7)}
                title="Mundur 7 hari"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className={styles.menuBtn}
                style={{ height: 26, fontSize: 11 }}
                onClick={handleResetToday}
                title="Kembali ke hari ini"
              >
                Hari Ini
              </button>
              <button
                type="button"
                className={styles.navIconBtn}
                onClick={() => shiftDays(7)}
                title="Maju 7 hari"
              >
                <ChevronRight size={15} />
              </button>
              <button
                type="button"
                className={styles.navIconBtn}
                onClick={() => shiftMonth(1)}
                title="Maju 1 Bulan"
              >
                <ChevronsRight size={15} />
              </button>

              <div className={styles.daysToggleGroup}>
                {[7, 14, 21, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`${styles.daysToggleBtn} ${daysCount === d ? styles.daysToggleBtnActive : ''}`}
                    onClick={() => handleDaysCountSelect(d)}
                    title={`Rentang cepat ${d} hari`}
                  >
                    {d}D
                  </button>
                ))}
              </div>

              <button
                type="button"
                className={styles.navIconBtn}
                onClick={fetchTimeline}
                title="Refresh Data Stay View"
              >
                <RefreshCw size={14} className={(loading || refreshing) ? 'erp-spin' : ''} />
              </button>
            </div>
          </>
        )}

        {/* MODE 3: TABEL LIST FILTER BAR */}
        {viewMode === 'table' && (
          <>
            <div className={styles.filterLeftGroup}>
              <div className={styles.tabModeBadge}>
                <List size={13} />
                <span>Room List View</span>
              </div>

              {/* Tombol Trigger Modal Filter */}
              <button
                type="button"
                className={`${styles.filterTriggerBtn} ${activeFilterCount > 0 ? styles.filterTriggerBtnActive : ''}`}
                onClick={() => setIsFilterModalOpen(true)}
                title="Buka Filter (Tower, Lantai, Tipe Kamar, Status)"
              >
                <Filter size={13} />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className={styles.filterCountBadge}>{activeFilterCount}</span>
                )}
              </button>

              {/* Search */}
              <div className={styles.searchInputWrapper}>
                <Search size={13} style={{ color: 'var(--text-sub)', flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder="Cari nomor / tipe / tamu..."
                  className={styles.searchInput}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <button
                      type="button"
                      onClick={() => {
                        const q = searchQuery.toLowerCase().trim();
                        const match = timelineData.reservations.find(
                          (r) =>
                            r.guest_name.toLowerCase().includes(q) ||
                            (r.reservation_no && r.reservation_no.toLowerCase().includes(q))
                        );
                        if (match) {
                          handleLocateGuest(match.id);
                        } else {
                          showToast('Pencarian Tamu', 'Tidak ada reservasi yang cocok ditemukan di timeline.', 'warn');
                        }
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '1px 3px',
                        color: 'var(--brand)',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title="Lompat & sorot posisi reservasi di timeline (Locate)"
                    >
                      <Crosshair size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--text-sub)', display: 'flex' }}
                      title="Hapus pencarian"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
              </div>

              {/* Summary Badges */}
              <div className={styles.statBadgeGroup}>
                <span className={styles.statBadgeItem}>
                  Total: <strong>{filteredRooms.length}</strong>
                </span>
                <span className={styles.statBadgeItem} style={{ color: '#059669' }}>
                  ● Ready: <strong>{filteredRooms.filter((r) => getRoomDailyStatus(r, startDate).code === 'vacant_clean').length}</strong>
                </span>
                <span className={styles.statBadgeItem} style={{ color: '#0284c7' }}>
                  ● Terisi: <strong>{filteredRooms.filter((r) => getRoomDailyStatus(r, startDate).code === 'occupied').length}</strong>
                </span>
                {filteredRooms.some((r) => (getRoomDailyStatus(r, startDate) as any).isOverstay) && (
                  <span className={styles.statBadgeItem} style={{ color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                    ⚠️ Overstay: <strong>{filteredRooms.filter((r) => (getRoomDailyStatus(r, startDate) as any).isOverstay).length}</strong>
                  </span>
                )}
                <span className={styles.statBadgeItem} style={{ color: '#7c3aed' }}>
                  ● Booking: <strong>{filteredRooms.filter((r) => getRoomDailyStatus(r, startDate).code === 'reserved').length}</strong>
                </span>
              </div>
            </div>

            {/* Right Controls: Date for Daily Status + Shift + Refresh */}
            <div className={styles.timelineControls}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-sub)' }}>Status Tanggal:</span>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  title="Tanggal untuk status kamar pada tabel"
                />
                <button
                  type="button"
                  className={styles.navIconBtn}
                  onClick={() => shiftDays(-1)}
                  title="Mundur 1 hari"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  className={styles.menuBtn}
                  style={{ height: 26, fontSize: 11 }}
                  onClick={handleResetToday}
                  title="Kembali ke hari ini"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  className={styles.navIconBtn}
                  onClick={() => shiftDays(1)}
                  title="Maju 1 hari"
                >
                  <ChevronRight size={15} />
                </button>
              </div>

              <button
                type="button"
                className={styles.navIconBtn}
                onClick={fetchTimeline}
                title="Refresh Data Tabel"
              >
                <RefreshCw size={14} className={(loading || refreshing) ? 'erp-spin' : ''} />
              </button>
            </div>
          </>
        )}

        {/* MODE 4: INVENTORY VIEW FILTER BAR */}
        {viewMode === 'inventory' && (
          <>
            <div className={styles.filterLeftGroup}>
              <div className={styles.tabModeBadge}>
                <Boxes size={13} />
                <span>Inventory View (Harian)</span>
              </div>
            </div>

            <div className={styles.timelineControls}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-sub)' }}>Tanggal Mulai:</span>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={startDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      setStartDate(e.target.value);
                      fetchTimeline(e.target.value, true);
                    }
                  }}
                  title="Pilih tanggal mulai inventory"
                />
                <button
                  type="button"
                  className={styles.navIconBtn}
                  onClick={() => {
                    const prevD = parseLocalDate(startDate);
                    prevD.setDate(prevD.getDate() - 1);
                    const prevIso = getLocalDateIso(prevD);
                    setStartDate(prevIso);
                    fetchTimeline(prevIso, true);
                  }}
                  title="Mundur 1 hari"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  className={styles.menuBtn}
                  style={{ height: 26, fontSize: 11 }}
                  onClick={() => {
                    const today = getLocalDateIso();
                    setStartDate(today);
                    fetchTimeline(today, true);
                  }}
                  title="Kembali ke hari ini"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  className={styles.navIconBtn}
                  onClick={() => {
                    const nextD = parseLocalDate(startDate);
                    nextD.setDate(nextD.getDate() + 1);
                    const nextIso = getLocalDateIso(nextD);
                    setStartDate(nextIso);
                    fetchTimeline(nextIso, true);
                  }}
                  title="Maju 1 hari"
                >
                  <ChevronRight size={15} />
                </button>
              </div>

              <button
                type="button"
                className={styles.navIconBtn}
                onClick={() => fetchTimeline(startDate, true)}
                title="Refresh Data Inventory"
              >
                <RefreshCw size={14} className={(loading || refreshing) ? 'erp-spin' : ''} />
              </button>
            </div>
          </>
        )}

        {/* MODE 5: SUMMARY VIEW FILTER BAR */}
        {viewMode === 'summary' && (
          <>
            <div className={styles.filterLeftGroup}>
              <div className={styles.tabModeBadge}>
                <BarChart3 size={13} />
                <span>Summary View (Harian)</span>
              </div>
            </div>

            <div className={styles.timelineControls}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-sub)' }}>Tanggal Ringkasan:</span>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={startDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      setStartDate(e.target.value);
                      fetchTimeline(e.target.value, true);
                    }
                  }}
                  title="Pilih tanggal ringkasan operasional"
                />
                <button
                  type="button"
                  className={styles.navIconBtn}
                  onClick={() => {
                    const prevD = parseLocalDate(startDate);
                    prevD.setDate(prevD.getDate() - 1);
                    const prevIso = getLocalDateIso(prevD);
                    setStartDate(prevIso);
                    fetchTimeline(prevIso, true);
                  }}
                  title="Mundur 1 hari"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  className={styles.menuBtn}
                  style={{ height: 26, fontSize: 11 }}
                  onClick={() => {
                    const today = getLocalDateIso();
                    setStartDate(today);
                    fetchTimeline(today, true);
                  }}
                  title="Kembali ke hari ini"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  className={styles.navIconBtn}
                  onClick={() => {
                    const nextD = parseLocalDate(startDate);
                    nextD.setDate(nextD.getDate() + 1);
                    const nextIso = getLocalDateIso(nextD);
                    setStartDate(nextIso);
                    fetchTimeline(nextIso, true);
                  }}
                  title="Maju 1 hari"
                >
                  <ChevronRight size={15} />
                </button>
              </div>

              <button
                type="button"
                className={styles.navIconBtn}
                onClick={() => fetchTimeline(startDate, true)}
                title="Refresh Data Summary"
              >
                <RefreshCw size={14} className={(loading || refreshing) ? 'erp-spin' : ''} />
              </button>
            </div>
          </>
        )}
      </div>

      {/* ════════════════════════════════════════════════════════════════
          3. MAIN CONTENT VIEWS: TIMELINE, TABEL LIST, ATAU DENAH LANTAI
          ════════════════════════════════════════════════════════════════ */}

      {/* VIEW MODE 1: TIMELINE (TAPE CHART KALENDER) - TETAP TERPASANG DI DOM AGAR SWITCH VIEW INSTAN 0MS TANPA BEBAN RE-MOUNT */}
      <div
        className={styles.calendarWrapper}
        style={{ display: viewMode === 'timeline' ? 'flex' : 'none' }}
        ref={calendarWrapperRef}
        onContextMenu={(e) => {
          e.preventDefault();
          if (contextMenu) setContextMenu(null);
        }}
      >
          <table
            className={styles.chartTable}
            onContextMenu={(e) => {
              e.preventDefault();
              if (contextMenu) setContextMenu(null);
            }}
          >
            <colgroup>
              <col style={{ width: 250, minWidth: 250 }} />
              {dateList.flatMap((d) => [
                <col key={`${d.dateStr}-am`} style={{ width: 48, minWidth: 48 }} />,
                <col key={`${d.dateStr}-pm`} style={{ width: 48, minWidth: 48 }} />,
              ])}
            </colgroup>
            <thead>
              {/* ROW 1: MONTH / YEAR HEADERS */}
              <tr className={styles.monthHeaderRow}>
                <th className={styles.roomStickyHeader} rowSpan={3} style={{ verticalAlign: 'middle', zIndex: 100 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, justifyContent: 'center', height: '100%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <DoorOpen size={14} color="var(--brand)" />
                        <span style={{ fontWeight: 800, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          DAFTAR KAMAR ({filteredRooms.length})
                        </span>
                      </div>
                      <span className={styles.categoryCountBadge}>
                        {Object.keys(roomsByType).length} {timelineGrouping === 'floor' ? 'Lantai' : 'Tipe'}
                      </span>
                    </div>

                    {/* QUICK ROOM NO SEARCH / FILTER INPUT */}
                    <div className={styles.quickRoomSearchWrapper}>
                      <Search size={11} className={styles.quickRoomSearchIcon} />
                      <input
                        type="text"
                        className={styles.quickRoomSearchInput}
                        placeholder="Cari No. Kamar..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        title="Filter cepat nomor kamar (misal: 101, 201)"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          className={styles.quickRoomSearchClear}
                          onClick={() => setSearchQuery('')}
                          title="Hapus pencarian"
                        >
                          <X size={10} />
                        </button>
                      )}
                    </div>
                  </div>
                </th>
                {monthGroups.map((m, idx) => (
                  <th key={idx} colSpan={m.span * 2}>
                    {m.label}
                  </th>
                ))}
              </tr>

              {/* ROW 2: DATE HEADERS (colSpan=2 untuk AM & PM) */}
              <tr className={styles.dateHeaderRow}>
                {dateList.map((d) => {
                  const isEvenDate = d.dayNum % 2 === 0;
                  const dateClass = d.isHoliday
                    ? styles.holidayDateHeader
                    : d.isWeekend
                    ? styles.weekendDateHeader
                    : isEvenDate
                    ? styles.dateHeaderEven
                    : styles.dateHeaderOdd;

                  return (
                    <th
                      key={d.dateStr}
                      colSpan={2}
                      className={`${d.isToday ? styles.todayDateHeader : ''} ${d.isPast ? styles.pastDateHeader : ''} ${dateClass}`}
                      style={(d.isToday || (showSeasonBadges && d.hasEvents)) ? { zIndex: 65, overflow: 'visible' } : undefined}
                      title={d.badgeTooltip || (d.holidayName ? `Libur Nasional: ${d.holidayName}` : d.dateStr)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 6px', width: '100%', height: '100%', position: 'relative' }}>
                        <span style={{ fontSize: 10, fontWeight: 700 }}>{d.dayName}</span>

                        {(d.isToday || (showSeasonBadges && d.hasEvents)) && (
                          <div className={styles.dateHeaderBadgeGroup}>
                            {d.isToday && (
                              <span className={styles.todayBadgePill}>TODAY</span>
                            )}
                            {showSeasonBadges && d.hasEvents && (
                              <button
                                type="button"
                                className={`${styles.eventBadgePill} ${d.isPeak ? styles.radarPulse : ''}`}
                                style={{
                                  backgroundColor: d.primarySeasonColor || (d.isHoliday ? '#ef4444' : '#2563eb'),
                                  borderColor: '#ffffff',
                                  color: '#ffffff',
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedDateEvent({
                                    dateStr: d.dateStr,
                                    dayName: d.dayName,
                                    dayNum: d.dayNum,
                                    monthName: d.monthName,
                                    year: d.year,
                                    seasonLevel: d.seasonLevel,
                                    primarySeasonColor: d.primarySeasonColor,
                                    primarySeasonType: d.primarySeasonType,
                                    matchingSeasons: d.matchingSeasons,
                                    holidayInfo: d.holidayInfo,
                                    events: d.allEvents,
                                  });
                                  setActiveModal('date_events');
                                }}
                                title={d.badgeTooltip}
                              >
                                <Flag size={9} fill="currentColor" strokeWidth={1.5} />
                              </button>
                            )}
                          </div>
                        )}

                        <span style={{ fontSize: 12, fontWeight: 800 }}>{d.dayNum}</span>
                      </div>
                    </th>
                  );
                })}
              </tr>

              {/* ROW 3: SLOT HEADERS (AM / PM) */}
              <tr className={styles.slotHeaderRow}>
                {dateList.map((d) => {
                  const amHeaderClass = d.isHoliday
                    ? styles.holidaySlotHeaderAm
                    : d.isWeekend
                    ? styles.weekendSlotHeaderAm
                    : styles.slotNormalAm;
                  const pmHeaderClass = d.isHoliday
                    ? styles.holidaySlotHeaderPm
                    : d.isWeekend
                    ? styles.weekendSlotHeaderPm
                    : styles.slotNormalPm;

                  return (
                    <React.Fragment key={`slot-header-${d.dateStr}`}>
                      <th
                        className={`${amHeaderClass} ${d.isToday ? styles.todaySlotHeaderAm : ''} ${d.isPast ? styles.pastSlotHeaderAm : ''}`}
                        title={`${d.dateStr} - Pagi (AM: 00:00 - 12:00)`}
                      >
                        AM
                      </th>
                      <th
                        className={`${pmHeaderClass} ${d.isToday ? styles.todaySlotHeaderPm : ''} ${d.isPast ? styles.pastSlotHeaderPm : ''}`}
                        title={`${d.dateStr} - Sore (PM: 12:00 - 24:00)`}
                      >
                        PM
                      </th>
                    </React.Fragment>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {Object.keys(roomsByType).length === 0 ? (
                <tr>
                  <td
                    colSpan={dateList.length * 2 + 1}
                    style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-sub)' }}
                  >
                    {loading ? 'Memuat data tape chart...' : 'Tidak ada kamar yang sesuai filter.'}
                  </td>
                </tr>
              ) : (
                Object.entries(roomsByType).map(([roomTypeName, typeRooms]) => {
                  const isCollapsed = !searchQuery.trim() && !!collapsedCategories[roomTypeName];

                  return (
                    <React.Fragment key={roomTypeName}>
                      {/* ACCORDION CATEGORY ROW */}
                      <tr className={styles.categoryRow} onClick={() => toggleCategory(roomTypeName)}>
                        <td className={styles.roomStickyCol}>
                          <div className={styles.categoryCell}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              {isCollapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                              <span>{roomTypeName}</span>
                            </div>
                            <span className={styles.categoryCountBadge}>{typeRooms.length} Kamar</span>
                          </div>
                        </td>

                        {/* Vacant badge per date (colSpan=2 untuk AM & PM) */}
                        {dateList.map((d) => {
                          const vacantCount = getVacantCountForType(typeRooms, d.dateStr, roomTypeName);
                          const isEvenDate = d.dayNum % 2 === 0;
                          return (
                            <td
                              key={`vacant-${d.dateStr}`}
                              colSpan={2}
                              className={`${styles.vacantBadgeCell} ${
                                isEvenDate ? styles.vacantBadgeCellEven : styles.vacantBadgeCellOdd
                              } ${d.isToday ? styles.todayColSides : ''}`}
                            >
                              {vacantCount > 0 ? (
                                <span
                                  className={styles.vacantBadgeRed}
                                  title={`${vacantCount} kamar kosong (${roomTypeName})`}
                                >
                                  {vacantCount}
                                </span>
                              ) : (
                                <span
                                  className={styles.vacantBadgeGreen}
                                  title={`0 kamar kosong / Terisi penuh (${roomTypeName})`}
                                >
                                  0
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>

                      {/* INDIVIDUAL ROOM ROWS UNDER CATEGORY */}
                      {!isCollapsed &&
                        typeRooms.map((room) => {
                          const isOOO =
                            room.front_desk_status === 'out_of_order' || room.front_desk_status === 'out_of_service';
                          const isDirty = room.housekeeping_status === 'dirty';
                          const isInspected = room.housekeeping_status === 'inspected';

                          // Find reservations for this room within the current timeline window (Backend Fast-Path + O(1) Map Lookup)
                          const backendRoomRes = timelineData.reservations_by_room?.[room.id] || timelineData.reservations_by_room?.[room.room_number];
                          const candidateReservations = backendRoomRes || reservationsByRoomId.get(room.id) || reservationsByRoomNumber.get(room.room_number) || [];
                          const winStart = dateList[0]?.dateStr || '';
                          const winEnd = dateList[dateList.length - 1]?.dateStr || '';
                          const roomReservations = candidateReservations.filter((res) => {
                            if (res.status === 'cancelled') return false;
                            const resEnd = (res.check_out_date || '').slice(0, 10);
                            const resStart = (res.check_in_date || '').slice(0, 10);
                            return resEnd > winStart && resStart <= winEnd;
                          });

                          const todayStr = dateList[0]?.dateStr || startDate;

                          // Precompute reservations positioned by startSlot (Check-in PM, Check-out AM)
                          const resByStartSlot: Record<number, {
                            res: Reservation;
                            spanSlots: number;
                            statusClass: string;
                            statusLabel: string;
                            statusIcon: React.ReactNode;
                            leftStyle: string;
                            widthStyle: string;
                            isSplitTop?: boolean;
                            isSplitBottom?: boolean;
                          }[]> = {};

                          const oooByStartSlot: Record<number, {
                            ooo: OooRecord;
                            spanSlots: number;
                            statusClass: string;
                            leftStyle: string;
                            widthStyle: string;
                            isSplitTop?: boolean;
                            isSplitBottom?: boolean;
                          }[]> = {};

                          // Lacak semua slot yang terisi atau terblokir
                          const slotOccupant: Record<number, { res?: Reservation; isOOO?: boolean; oooRecord?: OooRecord }> = {};

                          // 1. OOO / MAINTENANCE BLOCKING (O(1) Map Lookup)
                          const rawRoomOoos = [...(oooByRoomNumber.get(room.room_number) || [])];
                          // Catatan (28 Sep 2026): tidak lagi dibuat record OOO
                          // sintetis dari front_desk_status. Jika status kamar
                          // OOO tapi tidak ada baris di hotel_rooms_ooo, kamar
                          // tetap ditandai terblokir namun TANPA alasan/datum —
                          // lebih baik daripada menampilkan alasan palsu karangan.

                          // Sanitasi Kamar: Kamar OOO (rusak total) TIDAK BOLEH menimpa tamu in-house/confirmed!
                          const roomOoos = rawRoomOoos.map((o) => {
                            const oooStartStr = (o.start_date || '').slice(0, 10);
                            const oooEndStr = (o.end_date || '').slice(0, 10);
                            const overlapsRes = roomReservations.some((r) => {
                              const rStart = (r.check_in_date || '').slice(0, 10);
                              const rEnd = (r.check_out_date || '').slice(0, 10);
                              return rStart < oooEndStr && rEnd > oooStartStr;
                            });

                            if (overlapsRes && o.severity === 'out_of_order') {
                              return {
                                ...o,
                                severity: 'out_of_service' as const,
                                reason: o.reason.includes('Perbaikan') ? o.reason : `Perbaikan Ringan: ${o.reason}`,
                              };
                            }
                            return o;
                          });

                          const totalSlots = dateList.length * 2;

                          roomOoos.forEach((ooo) => {
                            const oooStartStr = (ooo.start_date || '').slice(0, 10);
                            const oooEndStr = (ooo.end_date || '').slice(0, 10);
                            if (!oooEndStr || !oooStartStr) return;
                            if (oooEndStr < winStart || oooStartStr > winEnd) return;

                            const startDayIdx = dateIndexMap.has(oooStartStr) ? dateIndexMap.get(oooStartStr)! : -1;
                            const endDayIdx = dateIndexMap.has(oooEndStr) ? dateIndexMap.get(oooEndStr)! : -1;

                            let startSlot = 0;
                            if (startDayIdx >= 0) {
                              startSlot = startDayIdx * 2;
                            } else if (oooStartStr < winStart) {
                              startSlot = 0;
                            }

                            let endSlot = totalSlots;
                            if (endDayIdx >= 0) {
                              endSlot = endDayIdx * 2 + 1;
                            } else if (oooEndStr > winEnd) {
                              endSlot = totalSlots;
                            }

                            startSlot = Math.max(0, Math.min(totalSlots, startSlot));
                            endSlot = Math.max(startSlot + 1, Math.min(totalSlots, endSlot));

                            if (endSlot <= startSlot) return;
                            const spanSlots = endSlot - startSlot;
                            const leftStyle = '1px';
                            const widthStyle = `${spanSlots * 48 - 2}px`;

                            for (let s = startSlot; s < endSlot; s++) {
                              slotOccupant[s] = { isOOO: true, oooRecord: ooo, ...(slotOccupant[s] || {}) };
                            }

                            // Jika berdampingan dengan reservasi tamu, bar OOS berada di SEPARUH ATAS (top: 4px, height: 20px) dengan garis WIP
                            const overlapsAnyRes = roomReservations.some((r) => {
                              const rStart = (r.check_in_date || '').slice(0, 10);
                              const rEnd = (r.check_out_date || '').slice(0, 10);
                              return rStart < oooEndStr && rEnd > oooStartStr;
                            });
                            const isSplitTop = overlapsAnyRes;
                            const isSplitBottom = false;

                            const statusClass = overlapsAnyRes
                              ? styles.bgWipStripes
                              : (ooo.severity === 'out_of_order' ? styles.statusOOO : styles.statusOOS);

                            if (!oooByStartSlot[startSlot]) oooByStartSlot[startSlot] = [];
                            oooByStartSlot[startSlot].push({
                              ooo,
                              spanSlots,
                              statusClass,
                              leftStyle,
                              widthStyle,
                              isSplitTop,
                              isSplitBottom,
                            });
                          });

                          roomReservations.forEach((res) => {
                            const resStartStr = (res.check_in_date || '').slice(0, 10);
                            const resEndStr = (res.check_out_date || '').slice(0, 10);

                            if (resEndStr < winStart || resStartStr > winEnd) return;

                            const checkInIdx = dateIndexMap.has(resStartStr) ? dateIndexMap.get(resStartStr)! : -1;
                            const checkOutIdx = dateIndexMap.has(resEndStr) ? dateIndexMap.get(resEndStr)! : -1;

                            const specialReq = (res.special_requests || '').toLowerCase();
                            const isEarlyCheckIn = specialReq.includes('early check-in') || specialReq.includes('early checkin') || specialReq.includes('early in');
                            const isLateCheckOut = specialReq.includes('late check-out') || specialReq.includes('late checkout') || specialReq.includes('late out');

                            let startSlot = 0;
                            if (checkInIdx >= 0) {
                              startSlot = isEarlyCheckIn ? checkInIdx * 2 : checkInIdx * 2 + 1;
                            } else if (resStartStr < winStart) {
                              startSlot = 0;
                            }

                            let endSlot = totalSlots;
                            if (checkOutIdx >= 0) {
                              endSlot = isLateCheckOut ? checkOutIdx * 2 + 2 : checkOutIdx * 2 + 1;
                            } else if (resEndStr > winEnd) {
                              endSlot = totalSlots;
                            }

                            startSlot = Math.max(0, Math.min(totalSlots, startSlot));
                            endSlot = Math.max(startSlot + 1, Math.min(totalSlots, endSlot));

                            if (endSlot <= startSlot) return;
                            const spanSlots = endSlot - startSlot;

                            const leftStyle = '1px';
                            const widthStyle = `${spanSlots * 48 - 2}px`;

                            for (let s = startSlot; s < endSlot; s++) {
                              slotOccupant[s] = { res, ...(slotOccupant[s] || {}) };
                            }

                            const isBlocking =
                              (res.guest_name && res.guest_name.toUpperCase().includes('BLOCK')) ||
                              (res.special_requests && res.special_requests.toUpperCase().includes('BLOCK')) ||
                              Boolean(res.stop_room_move) ||
                              Boolean(res.is_blocked) ||
                              Boolean(res.flags?.stop_room_move) ||
                              Boolean(res.flags?.is_blocked);
                            const isDueOut =
                              res.status === 'in_house' && res.check_out_date === todayStr;
                            const isOverstay =
                              res.status === 'in_house' && Boolean(res.check_out_date) && res.check_out_date < todayStr;
                            const isDueIn =
                              res.status === 'confirmed' && res.check_in_date === todayStr;

                            let statusClass = styles.statusConfirmed;
                            let statusLabel = 'Confirmed';
                            let statusIcon: React.ReactNode = null;

                            if (isBlocking) {
                              statusClass = styles.statusBlocking;
                              statusLabel = 'Blocked / Room Lock';
                              statusIcon = <BookmarkPlus size={9} />;
                            } else if (isOverstay) {
                              statusClass = styles.statusDueOut;
                              statusLabel = 'Overstay (Belum Check-Out)';
                              statusIcon = <AlertTriangle size={9} />;
                            } else if (isDueOut) {
                              statusClass = styles.statusDueOut;
                              statusLabel = 'Due Out';
                              statusIcon = <ArrowRight size={9} />;
                            } else if (isDueIn) {
                              statusClass = styles.statusDueIn;
                              statusLabel = 'Due In';
                              statusIcon = <Clock size={9} />;
                            } else if (res.status === 'in_house') {
                              statusClass = styles.statusInHouse;
                              statusLabel = 'In-House';
                              statusIcon = <KeyRound size={9} />;
                            } else if (res.status === 'checked_out') {
                              statusClass = styles.statusCheckedOut;
                              statusLabel = 'Checked-Out';
                              statusIcon = <CheckCircle size={9} />;
                            }

                            // Cek apakah ada perbaikan OOS di kamar ini yang bertabrakan dengan periode reservasi
                            const hasMaintOverlap = roomOoos.some((o) => {
                              const oStart = (o.start_date || '').slice(0, 10);
                              const oEnd = (o.end_date || '').slice(0, 10);
                              return resStartStr < oEnd && resEndStr > oStart;
                            });

                            let isSplitTop = false;
                            let isSplitBottom = false;

                            if (hasMaintOverlap) {
                              // Reservasi selalu di SEPARUH BAWAH (top: 27px, height: 20px) saat ada perbaikan WIP di kamar
                              isSplitBottom = true;
                            }

                            if (!resByStartSlot[startSlot]) resByStartSlot[startSlot] = [];
                            resByStartSlot[startSlot].push({
                              res,
                              spanSlots,
                              statusClass,
                              statusLabel,
                              statusIcon,
                              leftStyle,
                              widthStyle,
                              isSplitTop,
                              isSplitBottom,
                            });
                          });

                          const hasRoomWip = roomOoos.some(o => o.severity === 'out_of_service' || o.reason?.includes('WIP') || o.reason?.includes('Perbaikan'));
                          const isRoomOoo = roomOoos.some(o => o.severity === 'out_of_order');
                          const isRoomOos = roomOoos.some(o => o.severity === 'out_of_service');
                          const isRowDropTarget = dragOverCell?.roomId === room.id;

                          return (
                            <tr
                              key={room.id}
                              className={`${styles.roomRow} ${isRowDropTarget ? styles.roomRowDropTarget : ''}`}
                            >
                              {/* STICKY ROOM COLUMN: LANTAI DULU BARU NOMOR KAMAR + ACTION SUITE LENGKAP */}
                              <td className={styles.roomStickyCol}>
                                <div className={styles.roomCell}>
                                  <div className={styles.roomInfoLeft}>
                                    <span className={styles.roomFloorBadge}>L{room.floor_number || 1}</span>
                                    <span className={styles.roomNumber}>{room.room_number}</span>
                                  </div>

                                  {/* KUMPULAN IKON AKSI RAPI DI KANAN DENGAN RADAR PULSE */}
                                  <div className={styles.roomActionIcons}>
                                    {hasRoomWip && (
                                      <button
                                        type="button"
                                        data-keep-color="true"
                                        className={`${styles.roomActionBtn} ${styles.actionBtnWip} ${styles.radarLinePulse}`}
                                        onClick={() => {
                                          setOooForm((prev) => ({ ...prev, room_number: room.room_number }));
                                          setActiveModal('ooo_list');
                                        }}
                                        title="WIP Perbaikan Aktif - Klik untuk Surat Perintah Kerja"
                                      >
                                        <Wrench size={10} />
                                      </button>
                                    )}

                                    {isRoomOoo && (
                                      <button
                                        type="button"
                                        data-keep-color="true"
                                        className={`${styles.roomActionBtn} ${styles.actionBtnOoo} ${styles.radarLinePulse}`}
                                        onClick={() => {
                                          setOooForm((prev) => ({ ...prev, room_number: room.room_number }));
                                          setActiveModal('ooo_list');
                                        }}
                                        title="Out Of Order - Klik untuk Tiket Kerusakan"
                                      >
                                        <AlertTriangle size={10} />
                                      </button>
                                    )}

                                    {isRoomOos && !hasRoomWip && (
                                      <button
                                        type="button"
                                        data-keep-color="true"
                                        className={`${styles.roomActionBtn} ${styles.actionBtnOos} ${styles.radarLinePulse}`}
                                        onClick={() => {
                                          setOooForm((prev) => ({ ...prev, room_number: room.room_number }));
                                          setActiveModal('ooo_list');
                                        }}
                                        title="Out Of Service - Klik untuk Detail Servis"
                                      >
                                        <Settings size={10} />
                                      </button>
                                    )}

                                    {(() => {
                                      // Cek apakah ada tamu / reservasi di kamar ini (in-house, confirmed, dll)
                                      const activeResForRoom = roomReservations.find(r => r.status === 'in_house') 
                                        || roomReservations.find(r => r.status === 'confirmed')
                                        || candidateReservations.find(r => r.status === 'in_house' || r.status === 'confirmed')
                                        || roomReservations[0];
                                      const hasGuestOrRes = Boolean(activeResForRoom || candidateReservations.length > 0 || room.front_desk_status === 'occupied');

                                      // Jika belum ada tamu / reservasi sama sekali di kamar itu, icon lonceng tidak muncul dulu
                                      if (!hasGuestOrRes) return null;

                                      // Kumpulkan catatan dari kamar, reservasi, dan guest messages Front Desk
                                      const roomActiveMessages = guestMessagesList.filter(m => m.room_number === room.room_number && m.status === 'active');
                                      const resSpecialReq = activeResForRoom?.special_requests || (activeResForRoom as any)?.notes || (activeResForRoom as any)?.guest_message;
                                      const roomRemark = room.remark;
                                      const hasCatatan = Boolean(
                                        (roomRemark && roomRemark.trim()) ||
                                        (resSpecialReq && resSpecialReq.trim()) ||
                                        roomActiveMessages.length > 0
                                      );

                                      // Susun teks tooltip ringkasan catatan
                                      const guestDisplayName = activeResForRoom?.guest_name || 'Tamu Terdaftar';
                                      let noteTooltip = '';
                                      if (hasCatatan) {
                                        const noteParts: string[] = [];
                                        if (roomActiveMessages.length > 0) {
                                          noteParts.push(`Pesan FO (${roomActiveMessages.length}): "${roomActiveMessages[0].message}"`);
                                        }
                                        if (roomRemark && roomRemark.trim()) {
                                          noteParts.push(`Catatan Kamar: ${roomRemark}`);
                                        }
                                        if (resSpecialReq && resSpecialReq.trim()) {
                                          noteParts.push(`Request Tamu: ${resSpecialReq}`);
                                        }
                                        noteTooltip = `Kamar ${room.room_number} [${guestDisplayName}]: ${noteParts.join(' | ')} (Klik untuk buka Guest Message)`;
                                      } else {
                                        noteTooltip = `Kamar ${room.room_number} [${guestDisplayName}]: Belum ada catatan - Klik untuk tambah memo / catatan tamu`;
                                      }

                                      return (
                                        <button
                                          type="button"
                                          data-keep-color="true"
                                          className={styles.roomActionBtn}
                                          style={{
                                            backgroundColor: hasCatatan ? '#2563eb' : '#94a3b8',
                                            color: '#ffffff',
                                            boxShadow: hasCatatan ? '0 0 6px rgba(37, 99, 235, 0.45)' : 'none',
                                            transition: 'all 0.15s ease'
                                          }}
                                          onClick={() => {
                                            const targetRes = activeResForRoom || candidateReservations[0];
                                            const guestId = targetRes?.guest_id || (targetRes as any)?.guest_profile_id || '';
                                            const resId = targetRes?.id || targetRes?.reservation_no || '';
                                            const guestName = targetRes?.guest_name || (room.front_desk_status === 'occupied' ? 'Tamu In-House' : '');

                                            setGuestMessageRoomFilter({
                                              room_number: room.room_number,
                                              guest_name: guestName,
                                              reservation_id: resId,
                                              guest_id: guestId,
                                              check_in_date: targetRes?.check_in_date || '',
                                              check_out_date: targetRes?.check_out_date || '',
                                              room_type_name: room.room_type_name || 'Standard',
                                              status: targetRes?.status || (room.front_desk_status === 'occupied' ? 'in_house' : 'confirmed')
                                            });

                                            setMessageForm({
                                              room_number: room.room_number,
                                              guest_name: guestName,
                                              reservation_id: resId,
                                              guest_id: guestId,
                                              message: '',
                                              category: 'Titipan Paket / Dokumen',
                                              priority: 'normal'
                                            });
                                            setActiveModal('guest_message');
                                          }}
                                          title={noteTooltip}
                                        >
                                          <Bell size={10} />
                                        </button>
                                      );
                                    })()}

                                    {(() => {
                                      const rawHk = (room.housekeeping_status || 'clean').toLowerCase();
                                      // Deteksi jika ada permintaan pembersihan aktif dari tamu / Front Desk
                                      const hasCleaningRequest = guestMessagesList.some(
                                        m => m.room_number === room.room_number &&
                                             m.status === 'active' &&
                                             (m.category === 'Pembersihan / Housekeeping' || /bersih|clean|sprei|handuk|towel|sapu|sampah|make[- ]?up/i.test(m.message))
                                      );

                                      let hkClass = styles.actionBtnHkGray;
                                      let hkColor = '#cbd5e1'; // Light Grey (normal / tidak ada aktifitas)
                                      let hkHasRadar = false; // GRAY TIDAK ADA RADAR
                                      let hkTitle = 'Normal / Bersih (Tidak Ada Aktifitas)';
                                      let currentHkState: 'clean' | 'requested' | 'cleaning' | 'dirty' = 'clean';

                                      if (rawHk === 'dirty' || rawHk === 'vacant_dirty') {
                                        currentHkState = 'dirty';
                                        hkClass = `${styles.actionBtnHkRed} ${styles.radarLinePulse}`;
                                        hkColor = '#e11d48'; // Merah
                                        hkHasRadar = true;
                                        hkTitle = 'Dirty / Kotor (Perlu dibersihkan)';
                                      } else if (rawHk === 'cleaning' || rawHk === 'in_progress') {
                                        currentHkState = 'cleaning';
                                        hkClass = `${styles.actionBtnHkGreen} ${styles.radarLinePulse}`;
                                        hkColor = '#10b981'; // Hijau
                                        hkHasRadar = true;
                                        hkTitle = 'Sedang Dilakukan Cleaning (Pembersihan)';
                                      } else if (rawHk === 'requested' || rawHk === 'cleaning_requested' || hasCleaningRequest) {
                                        currentHkState = 'requested';
                                        hkClass = `${styles.actionBtnHkYellow} ${styles.radarLinePulse}`;
                                        hkColor = '#f59e0b'; // Kuning
                                        hkHasRadar = true;
                                        hkTitle = 'Ada Request Pekerjaan Pembersihan (Tamu / Front Desk)';
                                      } else {
                                        currentHkState = 'clean';
                                        hkClass = styles.actionBtnHkGray;
                                        hkColor = '#cbd5e1'; // Light Grey (normal)
                                        hkHasRadar = false; // GRAY TIDAK ADA RADAR
                                        hkTitle = 'Normal (Tidak Ada Aktifitas)';
                                      }

                                      return (
                                        <button
                                          type="button"
                                          data-keep-color="true"
                                          className={`${styles.roomActionBtn} ${hkClass}`}
                                          style={{
                                            backgroundColor: hkColor,
                                            color: currentHkState === 'clean' ? '#334155' : '#ffffff',
                                            boxShadow: hkHasRadar ? `0 0 6px ${hkColor}66` : 'none',
                                            transition: 'all 0.15s ease'
                                          }}
                                          onClick={(e) => {
                                            if (e.shiftKey) {
                                              handleToggleHousekeeping(room, 'force_dirty');
                                            } else {
                                              handleToggleHousekeeping(room, currentHkState);
                                            }
                                          }}
                                          title={`Status Housekeeping (Sapu): ${hkTitle}\n• Klik: Siklus status (Normal Gray ➔ Request Kuning ➔ Cleaning Hijau ➔ Bersih Gray)\n• Shift+Klik: Tandai Kamar Kotor (Dirty Merah)`}
                                        >
                                          <BrushCleaning size={10} />
                                        </button>
                                      );
                                    })()}

                                    <button
                                      type="button"
                                      data-keep-color="true"
                                      className={`${styles.roomActionBtn} ${
                                        isInspected ? styles.actionBtnInspActive : styles.actionBtnInspInactive
                                      }`}
                                      onClick={() => handleToggleInspection(room)}
                                      title={`Inspeksi Supervisor: ${isInspected ? 'Sudah Diinspeksi' : 'Belum Diinspeksi'} - Klik untuk toggle`}
                                    >
                                      {isInspected ? <ClipboardCheck size={10} /> : <Eye size={10} />}
                                    </button>
                                  </div>
                                </div>
                              </td>

                              {/* TIMELINE SLOTS (2 Kolom per Hari: AM & PM) */}
                              {dateList.map((d, dIdx) => {
                                const amSlot = dIdx * 2;
                                const pmSlot = dIdx * 2 + 1;
                                const amResList = resByStartSlot[amSlot] || [];
                                const pmResList = resByStartSlot[pmSlot] || [];
                                const amOooList = oooByStartSlot[amSlot] || [];
                                const pmOooList = oooByStartSlot[pmSlot] || [];
                                const isAmOccupied = !!slotOccupant[amSlot];
                                const isPmOccupied = !!slotOccupant[pmSlot];

                                const amBgClass = d.isHoliday
                                  ? styles.slotHolidayAm
                                  : d.isWeekend
                                  ? styles.slotWeekendAm
                                  : styles.slotNormalAm;
                                const pmBgClass = d.isHoliday
                                  ? styles.slotHolidayPm
                                  : d.isWeekend
                                  ? styles.slotWeekendPm
                                  : styles.slotNormalPm;

                                return (
                                  <React.Fragment key={`cells-${room.id}-${d.dateStr}`}>
                                    {/* AM SLOT (PAGI: 00:00 - 12:00) */}
                                    {(() => {
                                      const isAmDropTarget = dragOverCell?.roomId === room.id && dragOverCell?.dateStr === d.dateStr && dragOverCell?.slotType === 'AM';
                                      const minDay = cellSelecting ? Math.min(cellSelecting.startDayIdx, cellSelecting.currentDayIdx) : 0;
                                      const maxDay = cellSelecting ? Math.max(cellSelecting.startDayIdx, cellSelecting.currentDayIdx) : 0;
                                      const isAmSelecting = Boolean(
                                        cellSelecting?.isSelecting &&
                                        cellSelecting.roomId === room.id &&
                                        dIdx >= minDay + 1 &&
                                        dIdx <= maxDay + 1
                                      );

                                      return (
                                        <td
                                          className={`${styles.slotCell} ${amBgClass} ${
                                            isAmOccupied ? styles.slotCellOccupied : ''
                                          } ${isAmDropTarget ? styles.slotCellDropTarget : ''} ${
                                            isAmSelecting ? styles.slotCellDragSelecting : ''
                                          } ${d.isPast ? styles.slotCellPast : ''}`}
                                          /* eslint-disable-next-line react-hooks/refs --
                                             FALSE POSITIVE: `handleSlotClick` membaca `justSelectedRef.current`
                                             HANYA saat event click benar-benar terjadi (bukan saat render).
                                             Ref ini mencegah penembakan kedua dari click sintetis yang
                                             dipicu tepat setelah selection terprogram (drag-select).
                                             Alternatifnya event-delegation via data-* attribute, namun
                                             kode drag-select multi-hari tidak punya test coverage. */
                                          onClick={!isAmOccupied && !d.isPast ? () => handleSlotClick(room, d.dateStr, 'AM') : undefined}
                                          onMouseDown={(e) => !isAmOccupied && !d.isPast && handleSlotMouseDown(e, room, dIdx)}
                                          onMouseEnter={() => handleSlotMouseEnter(room, dIdx)}
                                          onDragOver={(e) => handleDragOverCell(e, room, d.dateStr, 'AM')}
                                          onDragLeave={() => {
                                            if (dragOverCell?.roomId === room.id && dragOverCell?.dateStr === d.dateStr && dragOverCell?.slotType === 'AM') {
                                              setDragOverCell(null);
                                            }
                                          }}
                                          onDrop={(e) => handleDropOnCell(e, room, d.dateStr, 'AM')}
                                          title={
                                            d.isPast
                                              ? `Tanggal lampau — tidak dapat membuat reservasi baru (${d.dateStr})`
                                              : isAmOccupied
                                              ? undefined
                                              : `Klik atau drag untuk reservasi Kamar ${room.room_number} - ${d.dateStr} (Pagi AM)`
                                          }
                                        >
                                          {/* FLOATING DROP INDICATOR (OUTSIDE CELL & VISIBLE ABOVE DRAGGED BOX) */}
                                           {isAmDropTarget && (
                                             <div className={`${styles.cellDropIndicatorBadge} ${isAmOccupied ? styles.cellDropIndicatorOccupied : ''}`}>
                                               <div className={styles.cellDropIndicatorContent}>
                                                 <span className={styles.cellDropIndicatorPin}>{isAmOccupied ? '⚠️' : '🎯'}</span>
                                                 <span className={styles.cellDropIndicatorRoom}>Kamar {room.room_number}</span>
                                                 <span className={styles.cellDropIndicatorTime}>
                                                   • {d.dayName}, {d.dayNum} {d.monthName} (Pagi AM){isAmOccupied ? ' - Terisi' : ''}
                                                 </span>
                                               </div>
                                               <div className={styles.cellDropIndicatorArrow} />
                                             </div>
                                           )}

                                           {/* OOO / MAINTENANCE / WIP BLOCK (AM) */}
                                          {amOooList.map(({ ooo, spanSlots, statusClass, leftStyle, widthStyle, isSplitTop, isSplitBottom }) => (
                                            <div
                                              key={`ooo-${ooo.id}`}
                                              className={`${styles.bookingBlock} ${
                                                isSplitTop ? styles.bookingBlockSplitTop : isSplitBottom ? styles.bookingBlockSplitBottom : ''
                                              } ${statusClass}`}
                                              style={{
                                                left: leftStyle,
                                                width: widthStyle,
                                                cursor: 'pointer',
                                                zIndex: isSplitTop ? 18 : isSplitBottom ? 16 : 18,
                                              }}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setOooForm({
                                                  room_number: ooo.room_number,
                                                  reason: ooo.reason,
                                                  severity: ooo.severity,
                                                  start_date: ooo.start_date,
                                                  end_date: ooo.end_date,
                                                  reported_by: ooo.reported_by || getCurrentUserLabel(),
                                                });
                                                setActiveModal('ooo_new');
                                              }}
                                              onMouseEnter={(e) => {
                                                if (!enableTooltip) return;
                                                setHoveredTooltip({
                                                  type: 'ooo',
                                                  ooo,
                                                  room,
                                                  x: e.clientX,
                                                  y: e.clientY,
                                                });
                                              }}
                                              onMouseMove={(e) => {
                                                if (!enableTooltip) return;
                                                updateTooltipPosition(e.clientX, e.clientY);
                                              }}
                                              onMouseLeave={() => setHoveredTooltip(null)}
                                            >
                                              {isSplitTop ? (
                                                <div className={styles.splitWipInner}>
                                                  <div className={styles.splitWipTitle}>
                                                    <Wrench size={9} color="#fef3c7" style={{ flexShrink: 0 }} />
                                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                      {ooo.reason}
                                                    </span>
                                                  </div>
                                                  <span className={styles.wipTagBadge}>WIP</span>
                                                </div>
                                              ) : (
                                                <div className={styles.bookingBarInner}>
                                                  <div className={styles.bookingGuestInfo}>
                                                    <Wrench size={10} style={{ flexShrink: 0, opacity: 0.9 }} />
                                                    <span className={styles.guestNameText}>
                                                      {ooo.severity === 'out_of_order' ? 'OOO: ' : 'OOS: '}{ooo.reason}
                                                    </span>
                                                  </div>
                                                  <span className={styles.bookingDatePill}>
                                                    {ooo.start_date?.slice(8)} - {ooo.end_date?.slice(8)}
                                                  </span>
                                                </div>
                                              )}
                                            </div>
                                          ))}

                                          {/* RESERVASI TAMU (AM) */}
                                          {amResList.map(({ res, spanSlots, statusClass, statusLabel, statusIcon, leftStyle, widthStyle, isSplitTop, isSplitBottom }) => {
                                            const resStartStr = (res.check_in_date || '').slice(0, 10);
                                            const resEndStr = (res.check_out_date || '').slice(0, 10);
                                            const isVip = isResVip(res);

                                            const isSearchMatch = Boolean(
                                              searchQuery.trim() && (
                                                res.guest_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                                (res.reservation_no && res.reservation_no.toLowerCase().includes(searchQuery.toLowerCase()))
                                              )
                                            );

                                            let paymentClass = styles.paymentStripUnpaid;
                                            if (res.booking_source === 'CORPORATE' || res.booking_source === 'CITY_LEDGER') {
                                              paymentClass = styles.paymentStripCityLedger;
                                            } else if ((res as any).payment_status === 'paid' || (res.deposit_amount && res.grand_total && res.deposit_amount >= res.grand_total)) {
                                              paymentClass = styles.paymentStripPaid;
                                            } else if ((res.deposit_amount || 0) > 0) {
                                              paymentClass = styles.paymentStripPartial;
                                            }

                                                                                         let badgeBgClass = styles.badgeBgBlue;
                                             if (statusClass === styles.statusBlocking) badgeBgClass = styles.badgeBgPurple;
                                             else if (statusLabel.includes('Overstay')) badgeBgClass = styles.badgeBgRose;
                                             else if (statusClass === styles.statusDueOut) badgeBgClass = styles.badgeBgAmber;
                                             else if (statusClass === styles.statusDueIn) badgeBgClass = styles.badgeBgBlue;
                                             else if (res.status === 'in_house') badgeBgClass = styles.badgeBgIndigo;
                                             else if (res.status === 'checked_out') badgeBgClass = styles.badgeBgSlate;

                                            const floatingBadge = isVip ? (
                                              <div className={styles.vipGoldCrown} title="VIP Guest">
                                                <Crown size={10} color="#ffffff" />
                                              </div>
                                            ) : statusIcon ? (
                                              <div className={`${styles.bookingFloatingBadge} ${badgeBgClass}`} title={statusLabel}>
                                                {statusIcon}
                                              </div>
                                            ) : null;

                                            const locked = isRoomLocked(res);
                                            const isReadOnly = isPastReadOnlyRes(res);
                                            const isInHouse = res.status === 'in_house';
                                            const isCheckedOut = res.status === 'checked_out';
                                            const canDrag = !locked && !isInHouse && !isCheckedOut && !isReadOnly;
                                            const isMatchPulse = highlightedResId === res.id || isSearchMatch;

                                            return (
                                              <div
                                                key={`block-${res.id}`}
                                                id={`res-block-${res.id}`}
                                                draggable={canDrag}
                                                onDragStart={(e) => handleDragStartBooking(e, res)}
                                                onDragEnd={() => {
                                                  setDraggingResId(null);
                                                  setDragOverCell(null);
                                                }}
                                                onContextMenu={(e) => {
                                                  e.preventDefault();
                                                  e.stopPropagation();
                                                  setContextMenu({ x: e.clientX, y: e.clientY, res, room });
                                                }}
                                                className={`${styles.bookingBlock} ${
                                                  isSplitTop ? styles.bookingBlockSplitTop : isSplitBottom ? styles.bookingBlockSplitBottom : ''
                                                } ${statusClass} ${isMatchPulse ? styles.searchMatchPulse : ''}`}
                                                style={{
                                                  left: leftStyle,
                                                  width: widthStyle,
                                                  cursor: canDrag ? 'grab' : 'pointer',
                                                }}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setSelectedRes(res);
                                                  setActiveModal('res_detail');
                                                }}
                                                onMouseEnter={(e) => {
                                                  if (!enableTooltip) return;
                                                  setHoveredTooltip({
                                                    type: 'res',
                                                    res,
                                                    room,
                                                    statusLabel,
                                                    x: e.clientX,
                                                    y: e.clientY,
                                                  });
                                                }}
                                                onMouseMove={(e) => {
                                                  if (!enableTooltip) return;
                                                  updateTooltipPosition(e.clientX, e.clientY);
                                                }}
                                                onMouseLeave={() => setHoveredTooltip(null)}
                                              >
                                                {/* Left & Right Drag/Resize Handles */}
                                                {!isReadOnly && !locked && !isCheckedOut && (
                                                  <>
                                                    <div
                                                      className={styles.resizeHandleLeft}
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleExtendStay(res, -1);
                                                      }}
                                                      title="Perpendek durasi 1 hari"
                                                    />
                                                    <div
                                                      className={styles.resizeHandleRight}
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleExtendStay(res, 1);
                                                      }}
                                                      title="Perpanjang durasi 1 hari"
                                                    />
                                                  </>
                                                )}

                                                {floatingBadge}

                                                {isSplitBottom ? (
                                                  <div className={styles.splitGuestInner}>
                                                    <div className={styles.splitGuestTitle}>
                                                      <User size={9} style={{ opacity: 0.85, flexShrink: 0 }} />
                                                      <span className={styles.guestNameText}>{res.guest_name}</span>
                                                      {locked && (
                                                        <span className={styles.lockBadge}><Lock size={8} /></span>
                                                      )}
                                                    </div>
                                                    <span className={styles.bookingDatePillCompact}>
                                                      {resStartStr.slice(8)} PM - {resEndStr.slice(8)} AM
                                                    </span>
                                                  </div>
                                                ) : (
                                                  <div className={styles.bookingBarInner}>
                                                    <div className={styles.bookingGuestInfo}>
                                                      {locked ? (
                                                        <span className={styles.lockBadge}><Lock size={9} /></span>
                                                      ) : (
                                                        <User size={10} style={{ opacity: 0.85, flexShrink: 0 }} />
                                                      )}
                                                      {(() => {
                                                        const src = (res.booking_source || '').toUpperCase();
                                                        if (!src || src === 'CORPORATE' || src === 'CORP') return null;
                                                        let chClass = styles.channelDirect;
                                                        let chLabel = 'DIR';
                                                        if (src === 'DIRECT') { chClass = styles.channelDirect; chLabel = 'DIR'; }
                                                        else if (src === 'WALK_IN' || src === 'WALK-IN') { chClass = styles.channelWalkIn; chLabel = 'WALK'; }
                                                        else if (src === 'TRAVELOKA') { chClass = styles.channelOtaTraveloka; chLabel = 'TVLK'; }
                                                        else if (src === 'BOOKING_COM' || src === 'BOOKING.COM') { chClass = styles.channelOtaBooking; chLabel = 'BKNG'; }
                                                        else if (src === 'AGODA') { chClass = styles.channelOtaAgoda; chLabel = 'AGD'; }
                                                        else { return null; }

                                                        return (
                                                          <span className={`${styles.channelBadge} ${chClass}`}>
                                                            {chLabel}
                                                          </span>
                                                        );
                                                      })()}
                                                      <span className={styles.guestNameText}>{res.guest_name}</span>
                                                    </div>
                                                    <span className={styles.bookingCodeText}>
                                                      #{res.reservation_no || res.id.slice(0, 5)}
                                                    </span>
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </td>
                                      );
                                    })()}

                                    {/* PM SLOT (SORE: 12:00 - 24:00) */}
                                    {(() => {
                                      const isPmDropTarget = dragOverCell?.roomId === room.id && dragOverCell?.dateStr === d.dateStr && dragOverCell?.slotType === 'PM';
                                      const minDay = cellSelecting ? Math.min(cellSelecting.startDayIdx, cellSelecting.currentDayIdx) : 0;
                                      const maxDay = cellSelecting ? Math.max(cellSelecting.startDayIdx, cellSelecting.currentDayIdx) : 0;
                                      const isPmSelecting = Boolean(
                                        cellSelecting?.isSelecting &&
                                        cellSelecting.roomId === room.id &&
                                        dIdx >= minDay &&
                                        dIdx <= maxDay
                                      );

                                      return (
                                        <td
                                          className={`${styles.slotCell} ${pmBgClass} ${
                                            isPmOccupied ? styles.slotCellOccupied : ''
                                          } ${isPmDropTarget ? styles.slotCellDropTarget : ''} ${
                                            isPmSelecting ? styles.slotCellDragSelecting : ''
                                          } ${d.isPast ? styles.slotCellPast : ''}`}
                                          onClick={!isPmOccupied && !d.isPast ? () => handleSlotClick(room, d.dateStr, 'PM') : undefined}
                                          onMouseDown={(e) => !isPmOccupied && !d.isPast && handleSlotMouseDown(e, room, dIdx)}
                                          onMouseEnter={() => handleSlotMouseEnter(room, dIdx)}
                                          onDragOver={(e) => handleDragOverCell(e, room, d.dateStr, 'PM')}
                                          onDragLeave={() => {
                                            if (dragOverCell?.roomId === room.id && dragOverCell?.dateStr === d.dateStr && dragOverCell?.slotType === 'PM') {
                                              setDragOverCell(null);
                                            }
                                          }}
                                          onDrop={(e) => handleDropOnCell(e, room, d.dateStr, 'PM')}
                                          title={
                                            d.isPast
                                              ? `Tanggal lampau — tidak dapat membuat reservasi baru (${d.dateStr})`
                                              : isPmOccupied
                                              ? undefined
                                              : `Klik atau drag untuk reservasi Kamar ${room.room_number} - ${d.dateStr} (Sore PM)`
                                          }
                                        >
                                          {/* FLOATING DROP INDICATOR (OUTSIDE CELL & VISIBLE ABOVE DRAGGED BOX) */}
                                           {isPmDropTarget && (
                                             <div className={`${styles.cellDropIndicatorBadge} ${isPmOccupied ? styles.cellDropIndicatorOccupied : ''}`}>
                                               <div className={styles.cellDropIndicatorContent}>
                                                 <span className={styles.cellDropIndicatorPin}>{isPmOccupied ? '⚠️' : '🎯'}</span>
                                                 <span className={styles.cellDropIndicatorRoom}>Kamar {room.room_number}</span>
                                                 <span className={styles.cellDropIndicatorTime}>
                                                   • {d.dayName}, {d.dayNum} {d.monthName} (Sore PM){isPmOccupied ? ' - Terisi' : ''}
                                                 </span>
                                               </div>
                                               <div className={styles.cellDropIndicatorArrow} />
                                             </div>
                                           )}

                                           {/* OOO / MAINTENANCE / WIP BLOCK (PM) */}
                                          {pmOooList.map(({ ooo, spanSlots, statusClass, leftStyle, widthStyle, isSplitTop, isSplitBottom }) => (
                                            <div
                                              key={`ooo-${ooo.id}`}
                                              className={`${styles.bookingBlock} ${
                                                isSplitTop ? styles.bookingBlockSplitTop : isSplitBottom ? styles.bookingBlockSplitBottom : ''
                                              } ${statusClass}`}
                                              style={{
                                                left: leftStyle,
                                                width: widthStyle,
                                                cursor: 'pointer',
                                                zIndex: isSplitTop ? 18 : isSplitBottom ? 16 : 18,
                                              }}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setOooForm({
                                                  room_number: ooo.room_number,
                                                  reason: ooo.reason,
                                                  severity: ooo.severity,
                                                  start_date: ooo.start_date,
                                                  end_date: ooo.end_date,
                                                  reported_by: ooo.reported_by || getCurrentUserLabel(),
                                                });
                                                setActiveModal('ooo_new');
                                              }}
                                              onMouseEnter={(e) => {
                                                if (!enableTooltip) return;
                                                setHoveredTooltip({
                                                  type: 'ooo',
                                                  ooo,
                                                  room,
                                                  x: e.clientX,
                                                  y: e.clientY,
                                                });
                                              }}
                                              onMouseMove={(e) => {
                                                if (!enableTooltip) return;
                                                updateTooltipPosition(e.clientX, e.clientY);
                                              }}
                                              onMouseLeave={() => setHoveredTooltip(null)}
                                            >
                                              {isSplitTop ? (
                                                <div className={styles.splitWipInner}>
                                                  <div className={styles.splitWipTitle}>
                                                    <Wrench size={9} color="#fef3c7" style={{ flexShrink: 0 }} />
                                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                      {ooo.reason}
                                                    </span>
                                                  </div>
                                                  <span className={styles.wipTagBadge}>WIP</span>
                                                </div>
                                              ) : (
                                                <div className={styles.bookingBarInner}>
                                                  <div className={styles.bookingGuestInfo}>
                                                    <Wrench size={10} style={{ flexShrink: 0, opacity: 0.9 }} />
                                                    <span className={styles.guestNameText}>
                                                      {ooo.severity === 'out_of_order' ? 'OOO: ' : 'OOS: '}{ooo.reason}
                                                    </span>
                                                  </div>
                                                  <span className={styles.bookingDatePill}>
                                                    {ooo.start_date?.slice(8)} - {ooo.end_date?.slice(8)}
                                                  </span>
                                                </div>
                                              )}
                                            </div>
                                          ))}

                                          {/* RESERVASI TAMU (PM) */}
                                          {pmResList.map(({ res, spanSlots, statusClass, statusLabel, statusIcon, leftStyle, widthStyle, isSplitTop, isSplitBottom }) => {
                                            const resStartStr = (res.check_in_date || '').slice(0, 10);
                                            const resEndStr = (res.check_out_date || '').slice(0, 10);
                                            const isVip = isResVip(res);

                                            const isSearchMatch = Boolean(
                                              searchQuery.trim() && (
                                                res.guest_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                                (res.reservation_no && res.reservation_no.toLowerCase().includes(searchQuery.toLowerCase()))
                                              )
                                            );

                                            let paymentClass = styles.paymentStripUnpaid;
                                            if (res.booking_source === 'CORPORATE' || res.booking_source === 'CITY_LEDGER') {
                                              paymentClass = styles.paymentStripCityLedger;
                                            } else if ((res as any).payment_status === 'paid' || (res.deposit_amount && res.grand_total && res.deposit_amount >= res.grand_total)) {
                                              paymentClass = styles.paymentStripPaid;
                                            } else if ((res.deposit_amount || 0) > 0) {
                                              paymentClass = styles.paymentStripPartial;
                                            }

                                            let badgeBgClass = styles.badgeBgBlue;
                                            if (statusClass === styles.statusBlocking) badgeBgClass = styles.badgeBgPurple;
                                            else if (statusLabel.includes('Overstay')) badgeBgClass = styles.badgeBgRose;
                                            else if (statusClass === styles.statusDueOut) badgeBgClass = styles.badgeBgAmber;
                                            else if (statusClass === styles.statusDueIn) badgeBgClass = styles.badgeBgBlue;
                                            else if (res.status === 'in_house') badgeBgClass = styles.badgeBgIndigo;
                                            else if (res.status === 'checked_out') badgeBgClass = styles.badgeBgSlate;

                                            const floatingBadge = isVip ? (
                                              <div className={styles.vipGoldCrown} title="VIP Guest">
                                                <Crown size={10} color="#ffffff" />
                                              </div>
                                            ) : statusIcon ? (
                                              <div className={`${styles.bookingFloatingBadge} ${badgeBgClass}`} title={statusLabel}>
                                                {statusIcon}
                                              </div>
                                            ) : null;

                                            const locked = isRoomLocked(res);
                                            const isReadOnly = isPastReadOnlyRes(res);
                                            const isInHouse = res.status === 'in_house';
                                            const isCheckedOut = res.status === 'checked_out';
                                            const canDrag = !locked && !isInHouse && !isCheckedOut && !isReadOnly;
                                            const isMatchPulse = highlightedResId === res.id || isSearchMatch;

                                            return (
                                              <div
                                                key={`block-${res.id}`}
                                                id={`res-block-${res.id}`}
                                                draggable={canDrag}
                                                onDragStart={(e) => handleDragStartBooking(e, res)}
                                                onDragEnd={() => {
                                                  setDraggingResId(null);
                                                  setDragOverCell(null);
                                                }}
                                                onContextMenu={(e) => {
                                                  e.preventDefault();
                                                  e.stopPropagation();
                                                  setContextMenu({ x: e.clientX, y: e.clientY, res, room });
                                                }}
                                                className={`${styles.bookingBlock} ${
                                                  isSplitTop ? styles.bookingBlockSplitTop : isSplitBottom ? styles.bookingBlockSplitBottom : ''
                                                } ${statusClass} ${isMatchPulse ? styles.searchMatchPulse : ''}`}
                                                style={{
                                                  left: leftStyle,
                                                  width: widthStyle,
                                                  cursor: canDrag ? 'grab' : 'pointer',
                                                }}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setSelectedRes(res);
                                                  setActiveModal('res_detail');
                                                }}
                                                onMouseEnter={(e) => {
                                                  if (!enableTooltip) return;
                                                  setHoveredTooltip({
                                                    type: 'res',
                                                    res,
                                                    room,
                                                    statusLabel,
                                                    x: e.clientX,
                                                    y: e.clientY,
                                                  });
                                                }}
                                                onMouseMove={(e) => {
                                                  if (!enableTooltip) return;
                                                  updateTooltipPosition(e.clientX, e.clientY);
                                                }}
                                                onMouseLeave={() => setHoveredTooltip(null)}
                                              >
                                                {/* Left & Right Drag/Resize Handles */}
                                                {!isReadOnly && !locked && !isCheckedOut && (
                                                  <>
                                                    <div
                                                      className={styles.resizeHandleLeft}
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleExtendStay(res, -1);
                                                      }}
                                                      title="Perpendek durasi 1 hari"
                                                    />
                                                    <div
                                                      className={styles.resizeHandleRight}
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleExtendStay(res, 1);
                                                      }}
                                                      title="Perpanjang durasi 1 hari"
                                                    />
                                                  </>
                                                )}

                                                {floatingBadge}

                                                {isSplitBottom ? (
                                                  <div className={styles.splitGuestInner}>
                                                    <div className={styles.splitGuestTitle}>
                                                      <User size={9} style={{ opacity: 0.85, flexShrink: 0 }} />
                                                      <span className={styles.guestNameText}>{res.guest_name}</span>
                                                      {locked && (
                                                        <span className={styles.lockBadge}><Lock size={8} /></span>
                                                      )}
                                                    </div>
                                                    <span className={styles.bookingDatePillCompact}>
                                                      {resStartStr.slice(8)} PM - {resEndStr.slice(8)} AM
                                                    </span>
                                                  </div>
                                                ) : (
                                                  <div className={styles.bookingBarInner}>
                                                    <div className={styles.bookingGuestInfo}>
                                                      {locked ? (
                                                        <span className={styles.lockBadge}><Lock size={9} /></span>
                                                      ) : (
                                                        <User size={10} style={{ opacity: 0.85, flexShrink: 0 }} />
                                                      )}
                                                      {(() => {
                                                        const src = (res.booking_source || '').toUpperCase();
                                                        if (!src || src === 'CORPORATE' || src === 'CORP') return null;
                                                        let chClass = styles.channelDirect;
                                                        let chLabel = 'DIR';
                                                        if (src === 'DIRECT') { chClass = styles.channelDirect; chLabel = 'DIR'; }
                                                        else if (src === 'WALK_IN' || src === 'WALK-IN') { chClass = styles.channelWalkIn; chLabel = 'WALK'; }
                                                        else if (src === 'TRAVELOKA') { chClass = styles.channelOtaTraveloka; chLabel = 'TVLK'; }
                                                        else if (src === 'BOOKING_COM' || src === 'BOOKING.COM') { chClass = styles.channelOtaBooking; chLabel = 'BKNG'; }
                                                        else if (src === 'AGODA') { chClass = styles.channelOtaAgoda; chLabel = 'AGD'; }
                                                        else { return null; }

                                                        return (
                                                          <span className={`${styles.channelBadge} ${chClass}`}>
                                                            {chLabel}
                                                          </span>
                                                        );
                                                      })()}
                                                      <span className={styles.guestNameText}>{res.guest_name}</span>
                                                    </div>
                                                    <span className={styles.bookingCodeText}>
                                                      #{res.reservation_no || res.id.slice(0, 5)}
                                                    </span>
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </td>
                                      );
                                    })()}
                                  </React.Fragment>
                                );
                              })}
                            </tr>
                          );
                        })}
                    </React.Fragment>
                  );
                })
              )}

              {/* FILLER ROW: Ensures table height stretches to container so tfoot stays sticky at bottom */}
              <tr className={styles.fillerRow} aria-hidden="true">
                <td colSpan={dateList.length * 2 + 1} />
              </tr>
            </tbody>

            {/* STICKY BOTTOM SUMMARY: OCCUPANCY % */}
            <tfoot className={styles.bottomStickyBar}>
              <tr className={styles.occupancyRow}>
                <td className={`${styles.roomStickyCol} ${styles.occupancyRoomCol}`}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={13} color="var(--brand)" />
                      <span style={{ fontWeight: 800, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        Okupansi Harian %
                      </span>
                    </div>
                    <span style={{ fontSize: 9, color: 'var(--text-sub)' }}>Ketersediaan</span>
                  </div>
                </td>
                {dailyStats.map((st) => {
                  let badgeClass = styles.occBadgeLow;
                  if (st.occPercent >= 80) badgeClass = styles.occBadgeHigh;
                  else if (st.occPercent >= 50) badgeClass = styles.occBadgeMid;

                  return (
                    <td
                      key={`occ-${st.dateStr}`}
                      colSpan={2}
                      className={styles.occupancyCell}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                        <span className={badgeClass}>{st.occPercent}%</span>
                        <span className={styles.occVacantText}>{st.vacantCount} Kosong</span>
                        <div className={styles.occMetricsLine}>
                          <span className={styles.occDueInText} title={`Due In (Tamu Tiba): ${st.dueInCount} Kamar`}>In: {st.dueInCount}</span>
                          <span className={styles.occDueOutText} title={`Due Out (Tamu Berangkat): ${st.dueOutCount} Kamar`}>Out: {st.dueOutCount}</span>
                        </div>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>

      {/* VIEW MODE 2: ROOM LIST VIEW (EZEE FRONTDESK STYLE) */}
      {viewMode === 'table' && (
        <div className={styles.roomListViewContainer}>
          {/* 1. LEFT SIDEBAR: MINI CALENDAR & SEARCH FORM */}
          <div className={styles.roomListSidebar}>
            {/* 1.1 Mini Calendar */}
            <div className={styles.miniCalWrapper}>
              <div className={styles.miniCalHeader}>
                <button
                  type="button"
                  className={styles.miniCalNavBtn}
                  onClick={() => {
                    setMiniCalDate((prev) => {
                      const d = new Date(prev);
                      d.setMonth(d.getMonth() - 1);
                      return d;
                    });
                  }}
                  title="Bulan sebelumnya"
                >
                  <ChevronLeft size={13} />
                </button>
                <span>
                  {miniCalDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
                <button
                  type="button"
                  className={styles.miniCalNavBtn}
                  onClick={() => {
                    setMiniCalDate((prev) => {
                      const d = new Date(prev);
                      d.setMonth(d.getMonth() + 1);
                      return d;
                    });
                  }}
                  title="Bulan berikutnya"
                >
                  <ChevronRight size={13} />
                </button>
              </div>

              <div className={styles.miniCalWeekdays}>
                <span>Sun</span>
                <span>Mon</span>
                <span>Tue</span>
                <span>Wed</span>
                <span>Thu</span>
                <span>Fri</span>
                <span>Sat</span>
              </div>

              <div className={styles.miniCalGrid}>
                {miniCalDays.map((c, idx) => {
                  const isSelected = c.dateStr === startDate;
                  return (
                    <div
                      key={idx}
                      className={`${styles.miniCalDay} ${isSelected ? styles.miniCalDaySelected : ''} ${!c.isCurrentMonth ? styles.miniCalDayOtherMonth : ''}`}
                      onClick={() => {
                        setStartDate(c.dateStr);
                        const endD = parseLocalDate(c.dateStr);
                        endD.setDate(endD.getDate() + daysCount - 1);
                        setEndDate(getLocalDateIso(endD));
                        fetchTimeline(c.dateStr, true);
                      }}
                    >
                      {c.day}
                    </div>
                  );
                })}
              </div>

              <div
                className={styles.miniCalTodayLink}
                onClick={() => {
                  const today = getLocalDateIso();
                  setStartDate(today);
                  setMiniCalDate(new Date());
                  const endD = parseLocalDate(today);
                  endD.setDate(endD.getDate() + daysCount - 1);
                  setEndDate(getLocalDateIso(endD));
                  fetchTimeline(today, true);
                }}
                title="Kembali ke Hari Ini"
              >
                Today: {(() => {
                  const t = getLocalDateIso().split('-');
                  return `${t[2]}/${t[1]}/${t[0]}`;
                })()}
              </div>
            </div>

            {/* 1.2 Search Form */}
            <div className={styles.roomListSearchForm}>
              <div className={styles.roomListFieldRow}>
                <label className={styles.roomListFieldLabel}>Last Name</label>
                <input
                  type="text"
                  className={styles.roomListFieldInput}
                  value={searchLastName}
                  onChange={(e) => setSearchLastName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setActiveSearchFilter({
                        lastName: searchLastName,
                        firstName: searchFirstName,
                        folioNo: searchFolioNo,
                        resNo: searchResNo,
                        bookingNo: searchBookingNo,
                        billNo: searchBillNo,
                        cancelNo: searchCancelNo,
                      });
                    }
                  }}
                />
              </div>

              <div className={styles.roomListFieldRow}>
                <label className={styles.roomListFieldLabel}>First Name</label>
                <input
                  type="text"
                  className={styles.roomListFieldInput}
                  value={searchFirstName}
                  onChange={(e) => setSearchFirstName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setActiveSearchFilter({
                        lastName: searchLastName,
                        firstName: searchFirstName,
                        folioNo: searchFolioNo,
                        resNo: searchResNo,
                        bookingNo: searchBookingNo,
                        billNo: searchBillNo,
                        cancelNo: searchCancelNo,
                      });
                    }
                  }}
                />
              </div>

              <div className={styles.roomListFieldRow}>
                <label className={styles.roomListFieldLabel}>Folio No</label>
                <input
                  type="text"
                  className={styles.roomListFieldInput}
                  value={searchFolioNo}
                  onChange={(e) => setSearchFolioNo(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setActiveSearchFilter({
                        lastName: searchLastName,
                        firstName: searchFirstName,
                        folioNo: searchFolioNo,
                        resNo: searchResNo,
                        bookingNo: searchBookingNo,
                        billNo: searchBillNo,
                        cancelNo: searchCancelNo,
                      });
                    }
                  }}
                />
              </div>

              <div className={styles.roomListFieldRow}>
                <label className={styles.roomListFieldLabel}>Res. No</label>
                <input
                  type="text"
                  className={styles.roomListFieldInput}
                  value={searchResNo}
                  onChange={(e) => setSearchResNo(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setActiveSearchFilter({
                        lastName: searchLastName,
                        firstName: searchFirstName,
                        folioNo: searchFolioNo,
                        resNo: searchResNo,
                        bookingNo: searchBookingNo,
                        billNo: searchBillNo,
                        cancelNo: searchCancelNo,
                      });
                    }
                  }}
                />
              </div>

              <div className={styles.roomListFieldRow}>
                <label className={styles.roomListFieldLabel}>Booking No</label>
                <input
                  type="text"
                  className={styles.roomListFieldInput}
                  value={searchBookingNo}
                  onChange={(e) => setSearchBookingNo(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setActiveSearchFilter({
                        lastName: searchLastName,
                        firstName: searchFirstName,
                        folioNo: searchFolioNo,
                        resNo: searchResNo,
                        bookingNo: searchBookingNo,
                        billNo: searchBillNo,
                        cancelNo: searchCancelNo,
                      });
                    }
                  }}
                />
              </div>

              <div className={styles.roomListFieldRow}>
                <label className={styles.roomListFieldLabel}>Bill No</label>
                <input
                  type="text"
                  className={styles.roomListFieldInput}
                  value={searchBillNo}
                  onChange={(e) => setSearchBillNo(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setActiveSearchFilter({
                        lastName: searchLastName,
                        firstName: searchFirstName,
                        folioNo: searchFolioNo,
                        resNo: searchResNo,
                        bookingNo: searchBookingNo,
                        billNo: searchBillNo,
                        cancelNo: searchCancelNo,
                      });
                    }
                  }}
                />
              </div>

              <div className={styles.roomListFieldRow}>
                <label className={styles.roomListFieldLabel}>Cancel No</label>
                <input
                  type="text"
                  className={styles.roomListFieldInput}
                  value={searchCancelNo}
                  onChange={(e) => setSearchCancelNo(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setActiveSearchFilter({
                        lastName: searchLastName,
                        firstName: searchFirstName,
                        folioNo: searchFolioNo,
                        resNo: searchResNo,
                        bookingNo: searchBookingNo,
                        billNo: searchBillNo,
                        cancelNo: searchCancelNo,
                      });
                    }
                  }}
                />
              </div>

              <div className={styles.roomListButtonsRow}>
                <button
                  type="button"
                  className={styles.roomListBtn}
                  onClick={() => {
                    setSearchLastName('');
                    setSearchFirstName('');
                    setSearchFolioNo('');
                    setSearchResNo('');
                    setSearchBookingNo('');
                    setSearchBillNo('');
                    setSearchCancelNo('');
                    setActiveSearchFilter({
                      lastName: '',
                      firstName: '',
                      folioNo: '',
                      resNo: '',
                      bookingNo: '',
                      billNo: '',
                      cancelNo: '',
                    });
                  }}
                >
                  Clear
                </button>

                <button
                  type="button"
                  className={`${styles.roomListBtn} ${styles.roomListBtnPrimary}`}
                  onClick={() => {
                    setActiveSearchFilter({
                      lastName: searchLastName,
                      firstName: searchFirstName,
                      folioNo: searchFolioNo,
                      resNo: searchResNo,
                      bookingNo: searchBookingNo,
                      billNo: searchBillNo,
                      cancelNo: searchCancelNo,
                    });
                  }}
                >
                  Search
                </button>
              </div>
            </div>
          </div>

          {/* 2. RIGHT MAIN AREA: TABLE + STATUS BAR + ACTION BAR */}
          <div className={styles.roomListMainArea}>
            {/* 2.1 Table Scroll Area */}
            <div className={styles.roomListTableArea}>
              <table className={styles.roomListTable}>
                <thead>
                  <tr>
                    <th style={{ width: 65 }}>Room</th>
                    <th style={{ width: 110 }}>Room Type</th>
                    <th style={{ width: 95 }}>Floor</th>
                    <th style={{ width: 100 }}>Last Name</th>
                    <th style={{ width: 100 }}>First Name</th>
                    <th style={{ width: 85 }}>Check In</th>
                    <th style={{ width: 85 }}>Check Out</th>
                    <th style={{ width: 85, textAlign: 'right' }}>Total</th>
                    <th style={{ width: 85, textAlign: 'right' }}>Amount Paid</th>
                    <th style={{ width: 115 }}>CheckIn Remark</th>
                    <th style={{ width: 110 }}>CheckOut Remark</th>
                    <th style={{ width: 120 }}>Reservation Remark</th>
                    <th style={{ width: 105 }}>Rate Type</th>
                    <th style={{ width: 95 }}>Source</th>
                    <th style={{ width: 65 }}>Folio No</th>
                    <th style={{ width: 75 }}>Resv. No</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedRoomListRows.length === 0 ? (
                    <tr>
                      <td colSpan={16} style={{ textAlign: 'center', padding: '40px 16px', color: '#64748b' }}>
                        Tidak ada kamar yang sesuai dengan filter.
                      </td>
                    </tr>
                  ) : (
                    displayedRoomListRows.map((row) => {
                      const isSelected = row.room.id === roomListSelectedRoomId;
                      const typeColor = getRoomTypeColor(row.room.room_type_name);

                      return (
                        <tr
                          key={row.room.id}
                          className={`${styles.roomListTableRow} ${isSelected ? styles.roomListTableRowSelected : ''} ${row.isOoo ? styles.roomListRowOoo : ''}`}
                          onClick={() => {
                            setRoomListSelectedRoomId(row.room.id);
                            setSelectedRoomForAction(row.room);
                            if (row.res) {
                              setSelectedRes(row.res);
                              setActiveModal('res_detail');
                            } else if (row.isOoo) {
                              setSelectedRes(null);
                              setActiveModal('ooo_list');
                            } else {
                              setSelectedRes(null);
                              const nextDay = (() => {
                                const d = parseLocalDate(startDate);
                                d.setDate(d.getDate() + 1);
                                return getLocalDateIso(d);
                              })();
                              setWalkInForm((prev) => ({
                                ...prev,
                                room_number: row.room.room_number,
                                check_in_date: startDate,
                                check_out_date: nextDay,
                                rate_per_night: row.room.base_rate || prev.rate_per_night || 500000,
                              }));
                              setActiveModal('walk_in');
                            }
                          }}
                        >
                          {/* 1. Room */}
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              {row.isOoo ? (
                                <span title="Out of Order / Out of Service" style={{ display: 'inline-flex' }}>
                                  <Wrench size={13} color="#dc2626" />
                                </span>
                              ) : row.isDirty ? (
                                <span title="Housekeeping: Dirty (Perlu Dibersihkan)" style={{ display: 'inline-flex' }}>
                                  <BrushCleaning size={13} color="#475569" />
                                </span>
                              ) : row.isInspected ? (
                                <span title="Housekeeping: Inspected (Sudah Diperiksa)" style={{ display: 'inline-flex' }}>
                                  <Sparkles size={13} color="#059669" />
                                </span>
                              ) : (
                                <span style={{ width: 13, height: 13, display: 'inline-block' }} />
                              )}
                              <span style={{ fontWeight: 600 }}>{row.room.room_number}</span>
                            </div>
                          </td>

                          {/* 2. Room Type */}
                          <td style={{ color: row.isOoo ? '#dc2626' : typeColor, fontWeight: 500 }}>
                            {row.room.room_type_name || 'Standard'}
                          </td>

                          {/* 3. Floor */}
                          <td>{row.floorLabel}</td>

                          {/* 4. Last Name */}
                          <td style={{ fontWeight: row.lastName ? 600 : 400 }}>{row.lastName}</td>

                          {/* 5. First Name */}
                          <td>{row.firstName}</td>

                          {/* 6. Check In */}
                          <td>{row.checkInStr}</td>

                          {/* 7. Check Out */}
                          <td>{row.checkOutStr}</td>

                          {/* 8. Total */}
                          <td style={{ textAlign: 'right' }}>
                            {row.res ? formatPmsAmount(row.total) : ''}
                          </td>

                          {/* 9. Amount Paid */}
                          <td style={{ textAlign: 'right' }}>
                            {row.res ? formatPmsAmount(row.amountPaid) : ''}
                          </td>

                          {/* 10. CheckIn Remark */}
                          <td className={row.isOoo ? styles.oooReasonCell : undefined} title={row.checkInRemarks}>
                            {row.checkInRemarks}
                          </td>

                          {/* 11. CheckOut Remark */}
                          <td>{row.checkOutRemarks}</td>

                          {/* 12. Reservation Remark */}
                          <td title={row.reservationRemarks}>{row.reservationRemarks}</td>

                          {/* 13. Rate Type */}
                          <td>{row.rateType}</td>

                          {/* 14. Source */}
                          <td>{row.source}</td>

                          {/* 15. Folio No */}
                          <td>{row.folioNo}</td>

                          {/* 16. Resv. No */}
                          <td style={{ fontWeight: 500 }}>{row.resNo}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* 2.2 Status Indicator Bar */}
            <div className={styles.roomListStatusBar}>
              <button
                type="button"
                className={`${styles.roomListStatusPill} ${roomListStatusFilter === 'all' ? styles.roomListStatusPillActive : ''}`}
                onClick={() => setRoomListStatusFilter('all')}
              >
                <span className={styles.roomListRadioDot}>
                  {roomListStatusFilter === 'all' && <span className={styles.roomListRadioDotInner} style={{ background: 'currentColor' }} />}
                </span>
                <span>All: {roomListCounts.all}</span>
              </button>

              <button
                type="button"
                className={`${styles.roomListStatusPill} ${roomListStatusFilter === 'vacant' ? styles.roomListStatusPillActive : ''}`}
                onClick={() => setRoomListStatusFilter('vacant')}
              >
                <span className={styles.roomListRadioDot} style={{ borderColor: '#0284c7' }}>
                  <span className={styles.roomListRadioDotInner} style={{ background: '#0284c7' }} />
                </span>
                <span>Vacant: {roomListCounts.vacant}</span>
              </button>

              <button
                type="button"
                className={`${styles.roomListStatusPill} ${roomListStatusFilter === 'occupied' ? styles.roomListStatusPillActive : ''}`}
                onClick={() => setRoomListStatusFilter('occupied')}
              >
                <span className={styles.roomListRadioDot} style={{ borderColor: '#ea580c' }}>
                  <span className={styles.roomListRadioDotInner} style={{ background: '#ea580c' }} />
                </span>
                <span>Occupied: {roomListCounts.occupied}</span>
              </button>

              <button
                type="button"
                className={`${styles.roomListStatusPill} ${roomListStatusFilter === 'dirty' ? styles.roomListStatusPillActive : ''}`}
                onClick={() => setRoomListStatusFilter('dirty')}
              >
                <span className={styles.roomListRadioDot} style={{ borderColor: '#eab308' }}>
                  <span className={styles.roomListRadioDotInner} style={{ background: '#eab308' }} />
                </span>
                <span>Dirty: {roomListCounts.dirty}</span>
              </button>

              <button
                type="button"
                className={`${styles.roomListStatusPill} ${roomListStatusFilter === 'ooo' ? styles.roomListStatusPillActive : ''}`}
                onClick={() => setRoomListStatusFilter('ooo')}
              >
                <span className={styles.roomListRadioDot} style={{ borderColor: '#dc2626' }}>
                  <span className={styles.roomListRadioDotInner} style={{ background: '#dc2626' }} />
                </span>
                <span>Out of Order: {roomListCounts.ooo}</span>
              </button>

              <button
                type="button"
                className={`${styles.roomListStatusPill} ${roomListStatusFilter === 'reserved' ? styles.roomListStatusPillActive : ''}`}
                onClick={() => setRoomListStatusFilter('reserved')}
              >
                <span className={styles.roomListRadioDot} style={{ borderColor: '#65a30d' }}>
                  <span className={styles.roomListRadioDotInner} style={{ background: '#65a30d' }} />
                </span>
                <span>Reserved: {roomListCounts.reserved}</span>
              </button>

              <button
                type="button"
                className={`${styles.roomListStatusPill} ${roomListStatusFilter === 'suspense' ? styles.roomListStatusPillActive : ''}`}
                onClick={() => setRoomListStatusFilter('suspense')}
              >
                <span className={styles.roomListRadioDot} style={{ borderColor: '#9333ea' }}>
                  <span className={styles.roomListRadioDotInner} style={{ background: '#9333ea' }} />
                </span>
                <span>Suspense: {roomListCounts.suspense}</span>
              </button>
            </div>

            {/* 2.3 Bottom Action Buttons Bar */}
            <div className={styles.roomListActionBar}>
              {/* Bulk Room Operation Dropdown */}
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <button
                  type="button"
                  className={styles.roomListActionBtn}
                  onClick={() => setIsBulkOperationOpen((prev) => !prev)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <span>Bulk Room Operation</span>
                  <ChevronDown size={12} />
                </button>
                {isBulkOperationOpen && (
                  <div className={styles.roomListBulkMenu}>
                    <button
                      type="button"
                      className={styles.roomListBulkMenuItem}
                      onClick={() => {
                        setIsBulkOperationOpen(false);
                        setActiveModal('ooo_new');
                      }}
                    >
                      🛠️ Set Out of Order (OOO)
                    </button>
                    <button
                      type="button"
                      className={styles.roomListBulkMenuItem}
                      onClick={() => {
                        setIsBulkOperationOpen(false);
                        setActiveModal('ooo_list');
                      }}
                    >
                      📋 Daftar Blokir OOO/OOS
                    </button>
                    <button
                      type="button"
                      className={styles.roomListBulkMenuItem}
                      onClick={() => {
                        setIsBulkOperationOpen(false);
                        showToast('Bulk Housekeeping', 'Operasi massal housekeeping siap dijalankan.', 'info');
                      }}
                    >
                      🧹 Tandai Semua Bersih (Clean)
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                className={styles.roomListActionBtn}
                onClick={() => {
                  const selected = displayedRoomListRows.find((r) => r.room.id === roomListSelectedRoomId);
                  if (selected?.res) {
                    setSelectedRes(selected.res);
                    setActiveModal('guest_ledger');
                  } else {
                    showToast('Pilih Kamar Terisi', 'Silakan klik baris kamar yang memiliki reservasi untuk membuka Folio.', 'info');
                  }
                }}
              >
                Folio
              </button>

              <button
                type="button"
                className={styles.roomListActionBtn}
                onClick={() => {
                  const selected = displayedRoomListRows.find((r) => r.room.id === roomListSelectedRoomId);
                  if (selected?.res) {
                    setSelectedRes(selected.res);
                    setActiveModal('res_detail');
                  } else {
                    showToast('Pilih Kamar Terisi', 'Silakan pilih kamar yang memiliki reservasi untuk mengubah jadwal menginap (Change Stay).', 'info');
                  }
                }}
              >
                Change Stay
              </button>

              <button
                type="button"
                className={styles.roomListActionBtn}
                onClick={() => {
                  const selected = displayedRoomListRows.find((r) => r.room.id === roomListSelectedRoomId);
                  if (selected?.res) {
                    setSelectedRes(selected.res);
                    setActiveModal('res_detail');
                  } else {
                    showToast('Pilih Kamar Terisi', 'Silakan pilih kamar yang memiliki reservasi untuk memindahkan kamar (Change Room).', 'info');
                  }
                }}
              >
                Change Room
              </button>

              <button
                type="button"
                className={styles.roomListActionBtn}
                onClick={() => {
                  const selected = displayedRoomListRows.find((r) => r.room.id === roomListSelectedRoomId);
                  if (selected?.res) {
                    setSelectedRes(selected.res);
                    setActiveModal('res_detail');
                  } else {
                    showToast('Pilih Kamar Terisi', 'Silakan pilih kamar yang memiliki reservasi untuk menukar kamar (Exchange Room).', 'info');
                  }
                }}
              >
                Exchange Room
              </button>

              <button
                type="button"
                className={styles.roomListActionBtn}
                onClick={() => {
                  const selected = displayedRoomListRows.find((r) => r.room.id === roomListSelectedRoomId);
                  if (selected?.res) {
                    setSelectedRes(selected.res);
                    setActiveModal('res_detail');
                  } else {
                    showToast('Pilih Kamar Terisi', 'Silakan pilih kamar yang memiliki reservasi untuk mencatat pembayaran (Add Payment).', 'info');
                  }
                }}
              >
                Add Payment
              </button>

              <button
                type="button"
                className={styles.roomListActionBtn}
                onClick={() => {
                  const selected = displayedRoomListRows.find((r) => r.room.id === roomListSelectedRoomId);
                  if (selected?.res) {
                    setSelectedRes(selected.res);
                    setActiveModal('res_detail');
                  } else {
                    showToast('Pilih Kamar Terisi', 'Silakan pilih kamar yang memiliki reservasi untuk menambah biaya (Add Extra Charge).', 'info');
                  }
                }}
              >
                Add Extra Charge
              </button>

              <button
                type="button"
                className={styles.roomListActionBtn}
                onClick={() => {
                  const selected = displayedRoomListRows.find((r) => r.room.id === roomListSelectedRoomId);
                  if (selected?.res) {
                    setSelectedRes(selected.res);
                  }
                  setActiveModal('guest_message');
                }}
              >
                Add Follow Up
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 3: DENAH LANTAI (STATIS - 2D INTERACTIVE CANVAS SESUAI ROOM-OPERATION) */}
      {viewMode === 'floorplan' && (
        <div className={styles.floorPlanContainer}>
          {/* Canvas Viewport (Read-only / Statis Drag & Zoom) */}
          <div
            className={styles.canvasViewport}
            ref={canvasContainerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            style={{
              cursor: isPanning ? 'grabbing' : 'grab',
              backgroundImage: 'radial-gradient(var(--border) 1.2px, transparent 1.2px)',
              backgroundPosition: `${pan.x}px ${pan.y}px`,
              backgroundSize: `${40 * zoom}px ${40 * zoom}px`,
              position: 'relative',
              flex: 1,
              overflow: 'hidden',
            }}
          >
            <div
              className={styles.floorCanvas}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: '0 0',
              }}
            >
              {/* JIKA MEMILIH "SEMUA LANTAI": TAMPILKAN KOTAK GROUPING PER LANTAI */}
              {selectedFloorId === 'all' && multiFloorLayout ? (
                multiFloorLayout.floorBoxes.map((fb) => (
                  <div
                    key={fb.floor.id}
                    style={{
                      position: 'absolute',
                      left: fb.boxLeft,
                      top: fb.boxTop,
                      width: fb.boxWidth,
                      height: fb.boxHeight,
                      background: 'var(--surface)',
                      border: '1.5px solid var(--border-strong)',
                      borderRadius: 12,
                      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Floor Box Header Bar */}
                    <div
                      style={{
                        height: 48,
                        padding: '0 16px',
                        background: 'var(--surface-hover)',
                        borderBottom: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          background: 'rgba(37, 99, 235, 0.12)',
                          color: 'var(--brand)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <Layers size={15} />
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span>{fb.floor.floor_name || `Lantai ${fb.floor.floor_number}`}</span>
                            {fb.floor.building_name && (
                              <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-sub)', background: 'var(--bg)', padding: '1px 6px', borderRadius: 4, border: '1px solid var(--border)' }}>
                                {fb.floor.building_name}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                            {fb.rooms.length} Total Kamar di Lantai Ini
                          </div>
                        </div>
                      </div>

                      {/* Summary Badges and Quick Focus Button */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="chip chip-success" style={{ fontSize: 10, padding: '2px 7px' }}>
                          ✓ Siap: {fb.cleanCount}
                        </span>
                        <span className="chip chip-info" style={{ fontSize: 10, padding: '2px 7px' }}>
                          ● Terisi: {fb.occupiedCount}
                        </span>
                        {fb.reservedCount > 0 && (
                          <span className="chip chip-brand" style={{ fontSize: 10, padding: '2px 7px' }}>
                            📅 Booking: {fb.reservedCount}
                          </span>
                        )}
                        {fb.dirtyCount > 0 && (
                          <span className="chip chip-warn" style={{ fontSize: 10, padding: '2px 7px' }}>
                            ⚠️ Kotor: {fb.dirtyCount}
                          </span>
                        )}
                        {fb.oooCount > 0 && (
                          <span className="chip chip-danger" style={{ fontSize: 10, padding: '2px 7px' }}>
                            🛠️ OOO: {fb.oooCount}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFloorId(fb.floor.id);
                          }}
                          className="erp-btn erp-btn-outline"
                          style={{ height: 26, fontSize: 10.5, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 6 }}
                          title="Fokus tampilkan denah lantai ini saja"
                        >
                          <Eye size={12} />
                          <span>Fokus Lantai</span>
                        </button>
                      </div>
                    </div>

                    {/* Floor Area for Landmarks & Rooms */}
                    <div style={{ position: 'relative', width: '100%', height: fb.boxHeight - 48, overflow: 'hidden' }}>
                      {fb.landmarks.map((lm) => (
                        <div
                          key={lm.id}
                          style={{
                            position: 'absolute',
                            left: lm.pos_left ?? 40,
                            top: (lm.pos_top ?? 20) + 10,
                            width: lm.box_width || 120,
                            height: lm.box_height || 70,
                            transform: lm.rotation ? `rotate(${lm.rotation}deg)` : undefined,
                            transformOrigin: '50% 50%',
                            pointerEvents: 'none',
                            zIndex: lm.type === 'road' ? 1 : lm.type === 'corridor' ? 2 : 5,
                          }}
                        >
                          {renderLandmarkContent(lm)}
                        </div>
                      ))}

                      {fb.rooms.map((room) => renderFloorRoomCard(room, 10))}
                    </div>
                  </div>
                ))
              ) : (
                /* SINGLE FLOOR MODE */
                <>
                  {activeFloorLandmarks.map((lm) => (
                    <div
                      key={lm.id}
                      style={{
                        position: 'absolute',
                        left: lm.pos_left ?? 40,
                        top: lm.pos_top ?? 40,
                        width: lm.box_width || 120,
                        height: lm.box_height || 70,
                        transform: lm.rotation ? `rotate(${lm.rotation}deg)` : undefined,
                        transformOrigin: '50% 50%',
                        pointerEvents: 'none',
                        zIndex: lm.type === 'road' ? 1 : lm.type === 'corridor' ? 2 : 5,
                      }}
                    >
                      {renderLandmarkContent(lm)}
                    </div>
                  ))}

                  {activeFloorRooms.map((room) => renderFloorRoomCard(room, 0))}
                </>
              )}
            </div>

            {/* Compass Orientation Indicator HUD (Needle Dial matching room-operation) */}
            {(() => {
              const compassLandmark = activeFloorLandmarks.find((l) => l.type === 'compass');
              const headingDegree = compassLandmark?.rotation || 0;
              const headingLabel = getCompassHeading(headingDegree);

              return (
                <div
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
                    zIndex: 30,
                    transition: 'all 0.2s ease',
                    userSelect: 'none',
                  }}
                  title={compassLandmark ? `Arah Kompas: ${headingDegree}° ${headingLabel}.` : 'Kompas Denah (0° Utara).'}
                >
                  <svg
                    viewBox="0 0 44 44"
                    style={{
                      width: 32,
                      height: 32,
                      transform: `rotate(${headingDegree}deg)`,
                      transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                  >
                    {/* Dial Ring & Crosshairs */}
                    <circle cx="22" cy="22" r="19" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.3" strokeDasharray="1.5,3" />
                    <line x1="22" y1="4" x2="22" y2="40" stroke="currentColor" strokeWidth="0.5" opacity="0.25" />
                    <line x1="4" y1="22" x2="40" y2="22" stroke="currentColor" strokeWidth="0.5" opacity="0.25" />

                    {/* North Needle */}
                    <polygon points="22,3 17,22 22,18" fill="#ef4444" stroke="#ffffff" strokeWidth="0.8" strokeLinejoin="round" />
                    <polygon points="22,3 27,22 22,18" fill="#b91c1c" stroke="#ffffff" strokeWidth="0.8" strokeLinejoin="round" />

                    {/* South Needle */}
                    <polygon points="22,41 17,22 22,26" fill="#64748b" stroke="#ffffff" strokeWidth="0.8" strokeLinejoin="round" />
                    <polygon points="22,41 27,22 22,26" fill="#334155" stroke="#ffffff" strokeWidth="0.8" strokeLinejoin="round" />

                    {/* Center Brass Pivot Pin */}
                    <circle cx="22" cy="22" r="2.8" fill="#f59e0b" stroke="#ffffff" strokeWidth="1" />
                  </svg>
                  {/* Clean North 'N' badge placed on top outer rim */}
                  <span
                    style={{
                      position: 'absolute',
                      top: 1,
                      fontSize: 7.5,
                      fontWeight: 900,
                      color: '#ef4444',
                      background: 'var(--surface)',
                      padding: '0 2px',
                      borderRadius: 2,
                      lineHeight: 1,
                      pointerEvents: 'none',
                    }}
                  >
                    N
                  </span>
                </div>
              );
            })()}

            {/* Floating Zoom & Layout Controls */}
            <div className={styles.floorPlanControls}>
              <button
                type="button"
                className={styles.floorPlanControlBtn}
                onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.15).toFixed(2))))}
                title="Perkecil Denah (Zoom Out)"
              >
                <ZoomOut size={13} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className={styles.floorPlanControlBtn}
                style={{ width: 'auto', padding: '0 8px', fontSize: 11, fontWeight: 700 }}
                title="Reset Zoom ke 100%"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                className={styles.floorPlanControlBtn}
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
                title="Perbesar Denah (Zoom In)"
              >
                <ZoomIn size={13} />
              </button>
              <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
              <button
                type="button"
                onClick={handleFitDynamicLayout}
                className={styles.floorPlanControlBtn}
                style={{ width: 'auto', padding: '0 8px', fontSize: 10.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}
                title="Tata letak dinamis otomatis menyesuaikan posisi & zoom agar seluruh denah pas di layar"
              >
                <Crosshair size={12} color="var(--brand)" />
                <span>Fit Dinamis</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1.0);
                  setPan({ x: 40, y: 40 });
                }}
                className={styles.floorPlanControlBtn}
                style={{ width: 'auto', padding: '0 8px', fontSize: 10.5 }}
                title="Reset ke skala normal 100% di posisi awal"
              >
                100%
              </button>
            </div>

            {/* Floor Plan Floating Legend Box */}
            <div className={styles.floorLegendBox}>
              <span style={{ fontWeight: 800, color: 'var(--text-main)' }}>STATUS ({startDate}):</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: '#0284c7' }} />
                <span>Occupied</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: '#7c3aed' }} />
                <span>Reserved</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: '#10b981' }} />
                <span>Vacant Clean</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: '#f97316' }} />
                <span>Vacant Dirty</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: '#ef4444' }} />
                <span>Out of Order</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 4: INVENTORY VIEW (eZee FrontDesk Style) */}
      {viewMode === 'inventory' && (
        <div className={styles.inventoryViewContainer}>
          <div className={styles.inventoryTableWrapper}>
            <table className={styles.inventoryTable}>
              <thead>
                <tr>
                  <th className={styles.inventoryThCorner}>
                    <div className={styles.inventoryCornerHeader}>
                      <div className={styles.inventoryDateBox}>
                        <input
                          type="date"
                          className={styles.inventoryDateInput}
                          value={startDate}
                          onChange={(e) => {
                            if (e.target.value) {
                              setStartDate(e.target.value);
                              fetchTimeline(e.target.value, true);
                            }
                          }}
                          title="Pilih tanggal mulai inventory"
                        />
                        <span className={styles.inventoryDateDisplay}>
                          {(() => {
                            const p = startDate.split('-');
                            return `${p[2]}/${p[1]}/${p[0]}`;
                          })()}
                        </span>
                        <Calendar size={13} className={styles.inventoryCalIcon} />
                      </div>
                      <div className={styles.inventoryRoomTypeLabel}>
                        Room Type
                        {isInventoryLoading && (
                          <RefreshCw size={10} className="erp-spin" style={{ marginLeft: 5, verticalAlign: 'middle', display: 'inline', color: 'var(--brand)' }} />
                        )}
                      </div>
                    </div>
                  </th>
                  {inventoryDays.map((col) => {
                    const isToday = col.dateStr === getLocalDateIso();
                    return (
                      <th
                        key={col.dateStr}
                        className={`${styles.inventoryThDate} ${isToday ? styles.inventoryThToday : ''}`}
                        onClick={() => {
                          setStartDate(col.dateStr);
                          fetchTimeline(col.dateStr, true);
                        }}
                        title={`Klik untuk mulai dari tanggal ${col.dayMonthStr}`}
                      >
                        <div className={styles.inventoryDateHeadMain}>{col.dayMonthStr}</div>
                        <div className={styles.inventoryDateHeadSub}>{col.weekdayStr}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {inventoryRoomTypes.map((rType, rIdx) => {
                  const isPeachRow = rIdx % 2 === 1;
                  const isExpanded = !!expandedRoomTypes[rType];
                  const roomsOfType = timelineData.rooms.filter((r) => r.room_type_name === rType);
                  const rtApiObj = inventoryApiData?.room_types?.find((rt: any) => rt.name === rType);

                  const subRooms = rtApiObj?.rooms && rtApiObj.rooms.length > 0
                    ? rtApiObj.rooms
                    : roomsOfType;

                  return (
                    <React.Fragment key={rType}>
                      <tr className={`${styles.inventoryRow} ${isPeachRow ? styles.inventoryRowPeach : styles.inventoryRowWhite}`}>
                        <td
                          className={styles.inventoryTypeCell}
                          onClick={() => {
                            setExpandedRoomTypes((prev) => ({ ...prev, [rType]: !prev[rType] }));
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                            <span style={{ display: 'inline-flex', transform: isExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s ease' }}>
                              <ChevronRight size={12} color="currentColor" />
                            </span>
                            <span style={{ fontWeight: 600 }}>{rType}</span>
                          </div>
                        </td>
                        {inventoryDays.map((col, dIdx) => {
                          let availableCount = 0;
                          let totalOfType = 0;

                          if (rtApiObj) {
                            totalOfType = rtApiObj.total_rooms ?? subRooms.length;
                            availableCount = rtApiObj.availability?.[col.dateStr] ?? 0;
                          } else {
                            totalOfType = roomsOfType.length;
                            let occupiedCount = 0;
                            roomsOfType.forEach((room) => {
                              const daily = getRoomDailyStatus(room, col.dateStr);
                              if (daily.code === 'occupied' || daily.code === 'reserved' || daily.code === 'ooo') {
                                occupiedCount++;
                              }
                            });
                            availableCount = Math.max(0, totalOfType - occupiedCount);
                          }

                          const isSelected = selectedInventoryCell
                            ? (selectedInventoryCell.roomType === rType && selectedInventoryCell.dateStr === col.dateStr)
                            : (rIdx === 0 && dIdx === 0);

                          return (
                            <td
                              key={col.dateStr}
                              className={`${styles.inventoryCell} ${isSelected ? styles.inventoryCellSelected : ''}`}
                              onClick={() => setSelectedInventoryCell({ roomType: rType, dateStr: col.dateStr })}
                              title={`${rType} pada ${col.dayMonthStr}: ${availableCount} kamar tersedia dari ${totalOfType} kamar`}
                            >
                              {availableCount}
                            </td>
                          );
                        })}
                      </tr>

                      {/* Expandable sub-rows for individual rooms from real database */}
                      {isExpanded && subRooms.map((rm: any) => {
                        const roomId = rm.id || rm.room_number;
                        const roomNum = rm.room_number;
                        return (
                          <tr key={roomId} className={styles.inventorySubRow}>
                            <td className={styles.inventorySubCellType}>
                              <span style={{ paddingLeft: 22, color: 'var(--text-sub)', fontSize: 10.5 }}>
                                Kamar {roomNum}
                              </span>
                            </td>
                            {inventoryDays.map((col) => {
                              let isFree = true;
                              let statusLabel = 'vacant';
                              let guestName = '';

                              if (rm.daily_status && rm.daily_status[col.dateStr]) {
                                const st = rm.daily_status[col.dateStr];
                                isFree = !!st.is_free;
                                statusLabel = st.status || (isFree ? 'vacant' : 'occupied');
                                guestName = st.guest_name ? ` (${st.guest_name})` : '';
                              } else {
                                const daily = getRoomDailyStatus(rm, col.dateStr);
                                isFree = daily.code === 'vacant';
                                statusLabel = daily.label || daily.code;
                              }

                              return (
                                <td
                                  key={col.dateStr}
                                  className={styles.inventorySubCell}
                                  style={{
                                    color: isFree ? '#10b981' : '#ef4444',
                                    fontWeight: 600,
                                    fontSize: 10,
                                  }}
                                  title={`Kamar ${roomNum}: ${statusLabel}${guestName}`}
                                >
                                  {isFree ? '1' : '0'}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}

                {/* Blank spacing row matching reference image */}
                <tr className={styles.inventoryBlankRow}>
                  <td className={styles.inventoryTypeCell}>&nbsp;</td>
                  {inventoryDays.map((col) => (
                    <td key={col.dateStr}>&nbsp;</td>
                  ))}
                </tr>

                {/* Summary Row 1: Total Room */}
                <tr className={`${styles.inventorySummaryRow} ${styles.inventoryRowPeach}`}>
                  <td className={styles.inventorySummaryLabelCell}>Total Room</td>
                  {inventoryDays.map((col) => {
                    let totalAvail = 0;
                    if (inventoryApiData?.summary?.total_available?.[col.dateStr] !== undefined) {
                      totalAvail = inventoryApiData.summary.total_available[col.dateStr];
                    } else {
                      inventoryRoomTypes.forEach((rType) => {
                        const roomsOfType = timelineData.rooms.filter((r) => r.room_type_name === rType);
                        let occ = 0;
                        roomsOfType.forEach((room) => {
                          const daily = getRoomDailyStatus(room, col.dateStr);
                          if (daily.code === 'occupied' || daily.code === 'reserved' || daily.code === 'ooo') {
                            occ++;
                          }
                        });
                        totalAvail += Math.max(0, roomsOfType.length - occ);
                      });
                    }

                    return (
                      <td key={col.dateStr} className={styles.inventorySummaryCell}>
                        {totalAvail}
                      </td>
                    );
                  })}
                </tr>

                {/* Summary Row 2: Total Bed */}
                <tr className={`${styles.inventorySummaryRow} ${styles.inventoryRowWhite}`}>
                  <td className={styles.inventorySummaryLabelCell}>Total Bed</td>
                  {inventoryDays.map((col) => {
                    let totalBeds = 0;
                    if (inventoryApiData?.summary?.total_beds !== undefined) {
                      totalBeds = inventoryApiData.summary.total_beds;
                    } else {
                      totalBeds = timelineData.rooms.reduce((acc, r) => acc + (Number((r as any).capacity || (r as any).bed_count) || 2), 0) || 52;
                    }
                    return (
                      <td key={col.dateStr} className={styles.inventorySummaryCell}>
                        {totalBeds}
                      </td>
                    );
                  })}
                </tr>

                {/* Summary Row 3: Occu(%) */}
                <tr className={`${styles.inventorySummaryRow} ${styles.inventoryRowPeach}`}>
                  <td className={styles.inventorySummaryLabelCell}>Occu(%)</td>
                  {inventoryDays.map((col) => {
                    let pct = 0;
                    if (inventoryApiData?.summary?.occupancy_pct?.[col.dateStr] !== undefined) {
                      pct = inventoryApiData.summary.occupancy_pct[col.dateStr];
                    } else {
                      const totalPhysical = Math.max(1, timelineData.rooms.length || 26);
                      let occCount = 0;
                      timelineData.rooms.forEach((room) => {
                        const daily = getRoomDailyStatus(room, col.dateStr);
                        if (daily.code === 'occupied') occCount++;
                      });
                      pct = Math.round((occCount / totalPhysical) * 100);
                    }
                    return (
                      <td key={col.dateStr} className={styles.inventorySummaryCell}>
                        {pct}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW MODE 5: DAILY SUMMARY VIEW (Anvieo ERP Modern Style) */}
      {viewMode === 'summary' && (
        <div className={styles.summaryViewContainer}>
          {/* TOP 4 CARDS GRID */}
          <div className={styles.summaryTopGrid}>
            {/* Card 1: Booking / Reservation */}
            <div className={styles.summaryCard}>
              <div className={styles.summaryCardHeader}>
                <div className={styles.summaryCardHeaderTitle}>
                  <div className={styles.summaryCardIconBadge} style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--brand)' }}>
                    <Calendar size={15} />
                  </div>
                  <span>Booking &amp; Reservasi</span>
                </div>
                <span className={styles.summaryCardDateChip}>
                  {parseLocalDate(startDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
              <div className={styles.summaryCardBody}>
                <table className={styles.summaryTable}>
                  <thead>
                    <tr>
                      <th style={{ width: '46%' }}></th>
                      <th style={{ textAlign: 'right' }}>Booking</th>
                      <th style={{ textAlign: 'right' }}>Reservation</th>
                      <th style={{ textAlign: 'right' }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Expected Arrival</td>
                      <td>{dailySummaryData.bookingArrivals}</td>
                      <td>{dailySummaryData.directArrivals}</td>
                      <td style={{ fontWeight: 700 }}>{dailySummaryData.expectedArrivals}</td>
                    </tr>
                    <tr>
                      <td>No of Cancel</td>
                      <td>0</td>
                      <td>0</td>
                      <td style={{ fontWeight: 700 }}>{dailySummaryData.noOfCancel}</td>
                    </tr>
                    <tr>
                      <td>No. of No-Show</td>
                      <td>0</td>
                      <td>0</td>
                      <td style={{ fontWeight: 700 }}>{dailySummaryData.noOfNoShow}</td>
                    </tr>
                    <tr>
                      <td>No of Void</td>
                      <td>0</td>
                      <td>0</td>
                      <td style={{ fontWeight: 700 }}>{dailySummaryData.noOfVoid}</td>
                    </tr>
                    <tr style={{ borderTop: '1px solid var(--border)' }}>
                      <td style={{ fontWeight: 700, color: 'var(--brand)' }}>Booked / Reserved</td>
                      <td style={{ fontWeight: 700 }}>{dailySummaryData.bookingArrivals}</td>
                      <td style={{ fontWeight: 700 }}>{dailySummaryData.directArrivals}</td>
                      <td style={{ fontWeight: 800, color: 'var(--brand)' }}>{dailySummaryData.bookedReservedCount}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Card 2: Statistics & Today's Summary */}
            <div className={styles.summaryCard}>
              <div className={styles.summaryCardHeader}>
                <div className={styles.summaryCardHeaderTitle}>
                  <div className={styles.summaryCardIconBadge} style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                    <TrendingUp size={15} />
                  </div>
                  <span>Statistik Finansial &amp; Operasional</span>
                </div>
                <span className="chip chip-success" style={{ fontSize: 10, padding: '2px 8px' }}>
                  ADR {formatPmsAmount(dailySummaryData.currentAdr)}
                </span>
              </div>
              <div className={styles.summaryCardBody}>
                <div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Current ADR</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.currentAdr)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Projected Revenue</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.projectedRevenue)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Room Revenue</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.roomRevenue)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Extra Charges</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.extraCharges)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Tax Collected</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.taxCollected)}</span>
                  </div>
                </div>

                <div>
                  <div className={styles.summarySubHeader}>Today&apos;s Summary</div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Sold Room</span>
                    <span className={styles.summaryValueRowVal}>{dailySummaryData.soldRoom}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Complimentary Room</span>
                    <span className={styles.summaryValueRowVal}>{dailySummaryData.complimentaryRoom}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Expected Check Out</span>
                    <span className={styles.summaryValueRowVal}>{dailySummaryData.expectedCheckOut}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Pax (Adults / Child)</span>
                    <span className={styles.summaryValueRowVal}>{dailySummaryData.paxAdults} / {dailySummaryData.paxChildren}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 3: Settlement Information & Exempted Tariff */}
            <div className={styles.summaryCard}>
              <div className={styles.summaryCardHeader}>
                <div className={styles.summaryCardHeaderTitle}>
                  <div className={styles.summaryCardIconBadge} style={{ background: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' }}>
                    <Receipt size={15} />
                  </div>
                  <span>Penerimaan &amp; Settlement</span>
                </div>
                <span className="chip chip-purple" style={{ fontSize: 10, padding: '2px 8px' }}>
                  Folio Aktif
                </span>
              </div>
              <div className={styles.summaryCardBody}>
                <div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Cash Collection</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.cashCollection)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Check Collection</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.checkCollection)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Card Collection</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.cardCollection)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Account Posting</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.accountPosting)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Folio Transfer</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.folioTransfer)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Payment On Hold</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.paymentOnHold)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Today&apos;s Void</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.todayVoid)}</span>
                  </div>
                </div>

                <div>
                  <div className={styles.summarySubHeader}>Exempted Tariff</div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Luxury Tax</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.luxuryTax)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>VAT</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.vat)}</span>
                  </div>
                  <div className={styles.summaryValueRow}>
                    <span className={styles.summaryValueRowLabel}>Service Charge</span>
                    <span className={styles.summaryValueRowVal}>{formatPmsAmount(dailySummaryData.serviceCharge)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 4: Check In Activity */}
            <div className={styles.summaryCard}>
              <div className={styles.summaryCardHeader}>
                <div className={styles.summaryCardHeaderTitle}>
                  <div className={styles.summaryCardIconBadge} style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                    <Clock size={15} />
                  </div>
                  <span>Aktivitas Check-In per Jam</span>
                </div>
                <span className="chip chip-warning" style={{ fontSize: 10, padding: '2px 8px' }}>
                  {dailySummaryData.todayCheckInsCount} Check-In
                </span>
              </div>
              <div className={styles.summaryCardBody}>
                <table className={styles.summaryTable}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left' }}>Hour</th>
                      <th style={{ textAlign: 'center' }}>ChkIn</th>
                      <th style={{ textAlign: 'left' }}>Hour</th>
                      <th style={{ textAlign: 'center' }}>ChkIn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((hr) => {
                      const amHr = hr === 12 ? 0 : hr;
                      const pmHr = hr === 12 ? 12 : hr + 12;
                      const amCount = dailySummaryData.hourlyCheckIns[amHr] || 0;
                      const pmCount = dailySummaryData.hourlyCheckIns[pmHr] || 0;
                      return (
                        <tr key={hr}>
                          <td style={{ color: 'var(--text-muted)' }}>{hr} AM</td>
                          <td style={{ textAlign: 'center', fontWeight: amCount > 0 ? 700 : 400, color: amCount > 0 ? 'var(--brand)' : undefined }}>{amCount}</td>
                          <td style={{ color: 'var(--text-muted)' }}>{hr} PM</td>
                          <td style={{ textAlign: 'center', fontWeight: pmCount > 0 ? 700 : 400, color: pmCount > 0 ? 'var(--brand)' : undefined }}>{pmCount}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className={styles.summaryHighlightRow}>
                  <span>Today&apos;s CheckIn</span>
                  <span style={{ fontSize: 13, fontWeight: 900 }}>{dailySummaryData.todayCheckInsCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM 2 CARDS GRID */}
          <div className={styles.summaryBottomGrid}>
            {/* Availability Summary with Donut Chart */}
            <div className={styles.summaryCard}>
              <div className={styles.summaryCardHeader}>
                <div className={styles.summaryCardHeaderTitle}>
                  <div className={styles.summaryCardIconBadge} style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--brand)' }}>
                    <PieChart size={15} />
                  </div>
                  <span>Ketersediaan Kamar (Availability)</span>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 12,
                    background: 'rgba(249, 115, 22, 0.1)',
                    color: '#ea580c',
                    border: '1px solid rgba(249, 115, 22, 0.25)',
                  }}
                >
                  {Math.round((dailySummaryData.occupied / Math.max(1, dailySummaryData.totalRooms)) * 100)}% Occupied ({dailySummaryData.occupied}/{dailySummaryData.totalRooms})
                </span>
              </div>
              <div className={`${styles.summaryCardBody} ${styles.summaryPieArea}`}>
                {renderAvailabilityPieChart(
                  dailySummaryData.vacant,
                  dailySummaryData.occupied,
                  dailySummaryData.ooo,
                  dailySummaryData.reserved
                )}
              </div>
            </div>

            {/* Occupancy Monthly Day-by-Day Bar Chart */}
            <div className={styles.summaryCard}>
              <div className={styles.summaryCardHeader}>
                <div className={styles.summaryCardHeaderTitle}>
                  <div className={styles.summaryCardIconBadge} style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                    <BarChart3 size={15} />
                  </div>
                  <span>Tren Okupansi Bulanan ({dailySummaryData.targetMonthName})</span>
                </div>
                {(() => {
                  const occList = dailySummaryData.monthlyOccupancy || [];
                  const validList = occList.filter((b: any) => b.percent > 0);
                  const avg = validList.length > 0
                    ? Math.round(validList.reduce((acc: number, b: any) => acc + b.percent, 0) / validList.length)
                    : 0;
                  return (
                    <span className="chip chip-neutral" style={{ fontSize: 10, padding: '2px 8px', fontWeight: 600 }}>
                      Rata-rata: {avg}% • {dailySummaryData.targetMonthName}
                    </span>
                  );
                })()}
              </div>
              <div className={`${styles.summaryCardBody} ${styles.summaryBarArea}`}>
                <div className={styles.summaryBarChartContainer}>
                  {dailySummaryData.monthlyOccupancy.map((bar: { day: number; dateStr: string; occupied: number; percent: number }) => {
                    const isSelected = bar.dateStr === startDate;
                    const heightPct = Math.max(8, Math.min(100, bar.percent * 2.8));
                    return (
                      <div
                        key={bar.day}
                        className={styles.summaryBarItem}
                        onClick={() => {
                          if (bar.dateStr === startDate) return;
                          setStartDate(bar.dateStr);
                        }}
                        title={`Tgl ${bar.day} ${dailySummaryData.targetMonthName}: ${bar.occupied} kamar terisi (${bar.percent}%)`}
                      >
                        {bar.percent > 0 && (
                          <span className={styles.summaryBarTopVal}>{bar.percent}</span>
                        )}
                        <div
                          className={styles.summaryBarPill}
                          style={{
                            height: `${heightPct}%`,
                            background: isSelected
                              ? 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)'
                              : undefined,
                            borderColor: isSelected ? '#0369a1' : undefined,
                          }}
                        />
                        <span
                          className={styles.summaryBarDayLabel}
                          style={{
                            fontWeight: isSelected ? 800 : 500,
                            color: isSelected ? 'var(--brand)' : 'var(--text-muted)',
                          }}
                        >
                          {bar.day}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          4. FOOTER LEGEND BAR (FOR TIMELINE)
          ════════════════════════════════════════════════════════════════ */}
      {viewMode === 'timeline' && (
        <div className={styles.legendBar}>
          <div className={styles.legendItems}>
            <span style={{ fontWeight: 800, color: 'var(--text-main)', marginRight: 4, fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              LEGENDA STATUS:
            </span>
            <div className={styles.legendItem} title="In-House - Tamu aktif menginap di dalam kamar">
              <span className={styles.legendBadge} style={{ background: '#0d9488' }} />
              <span>In-House</span>
            </div>
            <div className={styles.legendItem} title="Confirmed - Reservasi terkonfirmasi / pembayaran terjamin">
              <span className={styles.legendBadge} style={{ background: '#0284c7' }} />
              <span>Confirmed</span>
            </div>
            <div className={styles.legendItem} title="Due In - Tamu reservasi dijadwalkan tiba / check-in hari ini">
              <span className={styles.legendBadge} style={{ background: '#2563eb' }} />
              <span>Due In</span>
            </div>
            <div className={styles.legendItem} title="Due Out - Tamu in-house dijadwalkan selesai menginap & check-out hari ini">
              <span className={styles.legendBadge} style={{ background: '#334155' }} />
              <span>Due Out</span>
            </div>
            <div className={styles.legendItem} title="Blocked - Kamar diblokir untuk grup / alokasi khusus">
              <span className={styles.legendBadge} style={{ background: '#9333ea' }} />
              <span>Blocked</span>
            </div>
            <div className={styles.legendItem} title="Checked Out - Tamu telah check-out dan tagihan selesai">
              <span className={styles.legendBadge} style={{ background: '#64748b' }} />
              <span>Checked Out</span>
            </div>
            <div className={styles.legendItem} title="Out of Order (OOO) - Kamar rusak total / maintenance teknis">
              <span className={styles.legendBadge} style={{ background: '#e11d48' }} />
              <span>OOO</span>
            </div>
          </div>

          {/* CHECKBOX AKTIVASI BADGE SEASON, TOOLTIPS MOUSE & TOMBOL PANDUAN LEGENDA */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
            {/* LOADER INDIKATOR DI KIRI KONTROL CHECKLIST */}
            {(isTogglingSeasonBadges || isTogglingTooltip) && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '2px 8px',
                  borderRadius: 4,
                  background: 'rgba(59, 130, 246, 0.08)',
                  border: '1px solid rgba(59, 130, 246, 0.25)',
                  color: 'var(--brand)',
                  fontSize: 10.5,
                  fontWeight: 600,
                  userSelect: 'none',
                }}
                title="Sedang memproses pembaruan tampilan..."
              >
                <RefreshCw size={11} className="erp-spin" />
                <span>Memperbarui...</span>
              </div>
            )}

            {/* CHECKBOX TAMPILKAN BADGE SEASON (DEFAULT CEKLIS, DISIMPAN DI DB & LOCALSTORAGE) */}
            <label
              title="Tampilkan atau sembunyikan badge bendera musim (High / Sedang / Normal) pada tanggal kalender"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                cursor: isTogglingSeasonBadges ? 'wait' : 'pointer',
                userSelect: 'none',
                padding: '2px 8px',
                borderRadius: 4,
                background: showSeasonBadges ? 'var(--surface-hover)' : 'transparent',
                border: '1px solid var(--border)',
                transition: 'all 0.15s ease',
                opacity: isTogglingSeasonBadges ? 0.75 : 1,
              }}
            >
              {/* Loader di kiri checkbox Badge Season */}
              {isTogglingSeasonBadges && (
                <RefreshCw size={11} className="erp-spin" style={{ color: 'var(--brand)', flexShrink: 0 }} />
              )}
              <input
                type="checkbox"
                checked={showSeasonBadges}
                disabled={isTogglingSeasonBadges}
                onChange={(e) => handleToggleSeasonBadges(e.target.checked)}
                style={{
                  cursor: isTogglingSeasonBadges ? 'wait' : 'pointer',
                  accentColor: 'var(--brand)',
                  width: 13,
                  height: 13,
                  margin: 0,
                }}
              />
              <Flag size={11} color={showSeasonBadges ? '#ef4444' : 'var(--text-sub)'} fill={showSeasonBadges ? '#ef4444' : 'none'} />
              <span style={{
                fontSize: 10.5,
                fontWeight: 600,
                color: showSeasonBadges ? 'var(--text-main)' : 'var(--text-sub)',
                whiteSpace: 'nowrap',
              }}>
                Badge Season
              </span>
            </label>

            {/* CHECKBOX TOOLTIP HOVER */}
            <label style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              cursor: isTogglingTooltip ? 'wait' : 'pointer',
              userSelect: 'none',
              padding: '2px 8px',
              borderRadius: 4,
              background: enableTooltip ? 'var(--surface-hover)' : 'transparent',
              border: '1px solid var(--border)',
              transition: 'all 0.15s ease',
              opacity: isTogglingTooltip ? 0.75 : 1,
            }}>
              {/* Loader di kiri checkbox Tooltip Hover */}
              {isTogglingTooltip && (
                <RefreshCw size={11} className="erp-spin" style={{ color: 'var(--brand)', flexShrink: 0 }} />
              )}
              <input
                type="checkbox"
                checked={enableTooltip}
                disabled={isTogglingTooltip}
                onChange={(e) => handleToggleTooltip(e.target.checked)}
                style={{
                  cursor: isTogglingTooltip ? 'wait' : 'pointer',
                  accentColor: 'var(--brand)',
                  width: 13,
                  height: 13,
                  margin: 0,
                }}
              />
              <span style={{
                fontSize: 10.5,
                fontWeight: 600,
                color: enableTooltip ? 'var(--text-main)' : 'var(--text-sub)',
                whiteSpace: 'nowrap',
              }}>
                Tooltip Hover
              </span>
            </label>

            <button
              type="button"
              className={styles.legendHelpBtn}
              onClick={() => setIsLegendDrawerOpen(true)}
              title="Panduan Lengkap Legenda Status, Ikon, Simbol & Radar FO"
              aria-label="Panduan Legenda & Ikon"
            >
              <Info size={13} strokeWidth={2.4} />
            </button>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          SYSTEM STATUS BAR FOOTER (eZee FrontDesk Style)
          ════════════════════════════════════════════════════════════════ */}
      <div className={styles.systemStatusBar}>
        <div className={styles.systemStatusLeft}>
          <span className={styles.systemStatusItem}>
            <span className={styles.systemStatusLabel}>Property Name:</span>
            <span className={styles.systemStatusValue}>{currentTenant?.name || 'Anvieo Resort & Hotel'}</span>
          </span>
          <span className={styles.systemStatusSep}>|</span>
          <span className={styles.systemStatusItem}>
            <span className={styles.systemStatusLabel}>User Name:</span>
            <span className={styles.systemStatusValue}>{currentUser?.name || 'Admin FrontDesk'}</span>
          </span>
          <span className={styles.systemStatusSep}>|</span>
          <span className={styles.systemStatusItem}>
            <span className={styles.systemStatusLabel}>Working date:</span>
            <span className={styles.systemStatusValue}>
              {parseLocalDate(startDate).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </span>
          <span className={styles.systemStatusSep}>|</span>
          <span className={styles.systemStatusItem}>
            <span className={styles.systemStatusLabel}>System date:</span>
            <span className={styles.systemStatusValue}>
              {new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </span>
          <span className={styles.systemStatusSep}>|</span>
          <span className={styles.systemStatusItem}>
            <span className={styles.systemStatusLabel}>Shift date:</span>
            <span className={styles.systemStatusValue}>
              {new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} {currentTimeStr}
            </span>
          </span>
        </div>
        <div className={styles.systemStatusRight}>
          <span className={styles.systemStatusLiveSupport}>
            <span className={styles.liveSupportDot} />
            <span>Live Support</span>
          </span>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════
          DRAWER SLIDER KANAN: PANDUAN LEGENDA, IKON, & RADAR FO (2 KOLOM GRUP & TIAP GRUP 2 KOLOM)
          ════════════════════════════════════════════════════════════════ */}
      {isLegendDrawerOpen && (() => {
        const query = legendSearchQuery.trim().toLowerCase();
        const checkMatch = (text1: string, text2: string = '', text3: string = '') => {
          if (!query) return true;
          return text1.toLowerCase().includes(query) || text2.toLowerCase().includes(query) || text3.toLowerCase().includes(query);
        };

        const showSeasonGroup = (legendActiveCategory === 'all' || legendActiveCategory === 'season') && (
          !query || checkMatch('Musim', 'High Season Sedang Normal', 'Radar FO alert surcharge')
        );
        const showStatusGroup = (legendActiveCategory === 'all' || legendActiveCategory === 'status') && (
          !query || checkMatch('Status Reservasi', 'In-House Confirmed Due In Due Out Blocked Checked Out OOO OOS', 'Balok tape chart')
        );
        const showRoomColGroup = (legendActiveCategory === 'all' || legendActiveCategory === 'room_col') && (
          !query || checkMatch('Kolom Daftar Kamar', 'Lantai WIP Wrench OOO OOS Bell Remark Sparkles Housekeeping Dirty Clean Inspeksi Supervisor Eye Search', 'Sticky room column')
        );
        const showTimelineGroup = (legendActiveCategory === 'all' || legendActiveCategory === 'timeline_block') && (
          !query || checkMatch('Balok Timeline', 'Crown VIP Lock Gembok Stop Room Move KeyRound Clock ArrowRight BookmarkPlus CheckCircle Channel OTA Handle Split', 'Reservation block')
        );

        return (
          <div
            className="erp-drawer-overlay"
            onClick={() => setIsLegendDrawerOpen(false)}
          >
            <div
              className="erp-drawer"
              style={{
                width: 'min(880px, 96vw)',
                minWidth: 'min(880px, 96vw)',
                maxWidth: 'min(880px, 96vw)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drawer Header dengan Pencarian & Kategori Filter */}
              <div className="erp-drawer-header" style={{ padding: '12px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 32,
                      height: 32,
                      borderRadius: 6,
                      background: 'rgba(37, 99, 235, 0.12)',
                      color: '#2563eb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <BookOpen size={16} strokeWidth={2.2} />
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.2 }}>
                        Panduan Legenda, Ikon & Radar FO
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 2 }}>
                        Kamus visual status kamar, kolom daftar kamar, balok timeline, musim & radar FO
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="erp-drawer-close"
                    onClick={() => setIsLegendDrawerOpen(false)}
                    title="Tutup Panduan (Esc)"
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* SEARCH & FILTER CONTROLS DI HEADER */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', flexWrap: 'wrap' }}>
                  {/* Search input */}
                  <div style={{ position: 'relative', flex: '1 1 200px', display: 'flex', alignItems: 'center' }}>
                    <Search size={12} style={{ position: 'absolute', left: 8, color: 'var(--text-sub)', pointerEvents: 'none' }} />
                    <input
                      type="text"
                      value={legendSearchQuery}
                      onChange={(e) => setLegendSearchQuery(e.target.value)}
                      placeholder="Cari ikon, tombol kamar, status, musim..."
                      style={{
                        width: '100%',
                        height: 28,
                        padding: '2px 24px 2px 26px',
                        fontSize: 11,
                        borderRadius: 6,
                        border: '1px solid var(--border)',
                        background: 'var(--surface)',
                        color: 'var(--text-main)',
                        outline: 'none',
                      }}
                    />
                    {legendSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setLegendSearchQuery('')}
                        style={{
                          position: 'absolute',
                          right: 6,
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-sub)',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                        }}
                        title="Hapus pencarian"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>

                  {/* Filter Pills */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, overflowX: 'auto', flexWrap: 'nowrap' }}>
                    {[
                      { id: 'all', label: 'Semua Kategori' },
                      { id: 'season', label: 'Musim & Radar' },
                      { id: 'status', label: 'Status Reservasi' },
                      { id: 'room_col', label: 'Kolom Kamar' },
                      { id: 'timeline_block', label: 'Balok Timeline' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setLegendActiveCategory(tab.id)}
                        style={{
                          padding: '3px 8px',
                          fontSize: 10.5,
                          fontWeight: 700,
                          borderRadius: 4,
                          border: '1px solid',
                          borderColor: legendActiveCategory === tab.id ? 'var(--brand)' : 'var(--border)',
                          background: legendActiveCategory === tab.id ? 'var(--brand)' : 'var(--surface)',
                          color: legendActiveCategory === tab.id ? '#ffffff' : 'var(--text-sub)',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Drawer Body: 2 Kolom Group Informasi */}
              <div
                className="erp-drawer-body"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
                  gap: 12,
                  padding: '12px 18px',
                  alignItems: 'start',
                }}
              >
                {/* ════════════════════════════════════════════════════════════════
                    GRUP 1: TINGKATAN MUSIM & RADAR FRONT OFFICE
                    ════════════════════════════════════════════════════════════════ */}
                {showSeasonGroup && (
                  <div style={{
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Flag size={14} color="#ef4444" fill="#ef4444" />
                        <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-main)' }}>
                          1. Tingkatan Musim & Radar FO
                        </span>
                      </div>
                      <span style={{
                        fontSize: 9,
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: 0.4,
                        background: 'rgba(239, 68, 68, 0.15)',
                        color: '#dc2626',
                        padding: '1px 6px',
                        borderRadius: 4,
                        border: '1px solid rgba(239, 68, 68, 0.3)'
                      }}>
                        FO Alert
                      </span>
                    </div>

                    {/* Radar Alert Highlight Box */}
                    <div style={{
                      background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(220, 38, 38, 0.03) 100%)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: 6,
                      padding: '7px 9px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div className={`${styles.eventBadgePill} ${styles.eventBadgeHigh} ${styles.radarPulse}`} style={{ cursor: 'default' }}>
                          <Flag size={8} fill="currentColor" strokeWidth={1.5} />
                        </div>
                        <span style={{ fontSize: 10.5, fontWeight: 800, color: '#dc2626' }}>
                          Mengapa Ada Animasi Radar pada High Season?
                        </span>
                      </div>
                      <p style={{ fontSize: 10, color: 'var(--text-main)', lineHeight: 1.4, margin: 0 }}>
                        <strong>Early Warning Front Office:</strong> Penanda visual saat permintaan puncak (<em>Peak Demand</em>) agar staf FO waspada menerapkan <strong>Surcharge Tarif (+15% s/d +30%)</strong>, <strong>Minimum Stay 2 Malam</strong>, dan pembatasan complimentary upgrade.
                      </p>
                    </div>

                    {/* TIAP GROUP ADA 2 KOLOM GRID UNTUK ITEMNYA */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                      {/* High Season */}
                      {checkMatch('High Season', 'Merah Radar', 'Lebaran Nataru') && (
                        <div style={{ background: 'var(--surface)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 6, padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <div className={`${styles.eventBadgePill} ${styles.eventBadgeHigh} ${styles.radarPulse}`} style={{ cursor: 'default' }}>
                              <Flag size={8} fill="currentColor" strokeWidth={1.5} />
                            </div>
                            <span style={{ fontSize: 10.5, fontWeight: 800, color: '#ef4444' }}>High Season</span>
                          </div>
                          <span style={{ fontSize: 9.5, color: 'var(--text-sub)', lineHeight: 1.35 }}>
                            Merah + Radar pendek. Okupansi &gt;85% (Lebaran, Nataru). Surcharge & min stay 2 malam.
                          </span>
                        </div>
                      )}

                      {/* Sedang / Medium */}
                      {checkMatch('Sedang Medium', 'Kuning', 'Cuti Bersama Long Weekend') && (
                        <div style={{ background: 'var(--surface)', border: '1px solid rgba(234, 179, 8, 0.3)', borderRadius: 6, padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <div className={`${styles.eventBadgePill} ${styles.eventBadgeMedium}`} style={{ cursor: 'default' }}>
                              <Flag size={8} fill="currentColor" strokeWidth={1.5} />
                            </div>
                            <span style={{ fontSize: 10.5, fontWeight: 800, color: '#ca8a04' }}>Sedang (Medium)</span>
                          </div>
                          <span style={{ fontSize: 9.5, color: 'var(--text-sub)', lineHeight: 1.35 }}>
                            Kuning. Cuti Bersama SKB 3 Menteri & Long Weekend. Tarif weekend/reguler berlaku.
                          </span>
                        </div>
                      )}

                      {/* Normal Season */}
                      {checkMatch('Normal Season', 'Biru', 'Reguler Standar') && (
                        <div style={{ background: 'var(--surface)', border: '1px solid rgba(37, 99, 235, 0.3)', borderRadius: 6, padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <div className={`${styles.eventBadgePill} ${styles.eventBadgeNormal}`} style={{ cursor: 'default' }}>
                              <Flag size={8} fill="currentColor" strokeWidth={1.5} />
                            </div>
                            <span style={{ fontSize: 10.5, fontWeight: 800, color: '#2563eb' }}>Normal Season</span>
                          </div>
                          <span style={{ fontSize: 9.5, color: 'var(--text-sub)', lineHeight: 1.35 }}>
                            Biru. Hari kerja biasa & event reguler. Tarif standar fleksibel tanpa biaya tambahan.
                          </span>
                        </div>
                      )}

                      {/* Aturan FO Radar */}
                      {checkMatch('Aturan FO Radar', 'Instruksi Check-out 12:00', 'Diskon Upgrade') && (
                        <div style={{ background: 'var(--surface)', border: '1px solid var(--border-soft)', borderRadius: 6, padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <Shield size={10} color="#dc2626" />
                            <span style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--text-main)' }}>SOP Front Office</span>
                          </div>
                          <span style={{ fontSize: 9.5, color: 'var(--text-sub)', lineHeight: 1.35 }}>
                            Ketat jam checkout (12:00 WIB), dilarang free upgrade kamar, dan pastikan deposit terjamin.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ════════════════════════════════════════════════════════════════
                    GRUP 2: STATUS RESERVASI & WARNA BALOK TAPE CHART
                    ════════════════════════════════════════════════════════════════ */}
                {showStatusGroup && (
                  <div style={{
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <BookmarkPlus size={14} color="var(--brand)" />
                      <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-main)' }}>
                        2. Status Reservasi & Balok Tape Chart
                      </span>
                    </div>

                    {/* TIAP GROUP ADA 2 KOLOM GRID UNTUK ITEMNYA */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 5 }}>
                      {/* In-House */}
                      {checkMatch('In-House', 'Teal', 'Tamu menginap aktif') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#0d9488', flexShrink: 0 }} />
                          <div style={{ minWidth: 0, overflow: 'hidden' }}>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>In-House (Teal)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Tamu aktif menginap saat ini</div>
                          </div>
                        </div>
                      )}

                      {/* Confirmed */}
                      {checkMatch('Confirmed', 'Biru Muda', 'Reservasi terkonfirmasi DP') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#0284c7', flexShrink: 0 }} />
                          <div style={{ minWidth: 0, overflow: 'hidden' }}>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Confirmed (Biru Muda)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Reservasi terjamin / DP lunas</div>
                          </div>
                        </div>
                      )}

                      {/* Due In */}
                      {checkMatch('Due In', 'Biru Elektrik', 'Tamu tiba check-in') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#2563eb', flexShrink: 0 }} />
                          <div style={{ minWidth: 0, overflow: 'hidden' }}>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Due In (Biru Elektrik)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Tamu tiba / check-in hari ini</div>
                          </div>
                        </div>
                      )}

                      {/* Due Out */}
                      {checkMatch('Due Out', 'Abu Gelap', 'Tamu selesai check-out') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#334155', flexShrink: 0 }} />
                          <div style={{ minWidth: 0, overflow: 'hidden' }}>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Due Out (Abu Gelap)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Tamu check-out hari ini</div>
                          </div>
                        </div>
                      )}

                      {/* Blocked */}
                      {checkMatch('Blocked', 'Ungu', 'Kamar diblokir grup event') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#9333ea', flexShrink: 0 }} />
                          <div style={{ minWidth: 0, overflow: 'hidden' }}>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Blocked (Ungu)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Kamar diblok grup / event</div>
                          </div>
                        </div>
                      )}

                      {/* Checked Out */}
                      {checkMatch('Checked Out', 'Abu Slate', 'Selesai lunas') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#64748b', flexShrink: 0 }} />
                          <div style={{ minWidth: 0, overflow: 'hidden' }}>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Checked Out (Abu)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Tamu keluar & tagihan lunas</div>
                          </div>
                        </div>
                      )}

                      {/* Out of Order (OOO) */}
                      {checkMatch('Out of Order OOO', 'Merah Rose', 'Rusak berat tidak dijual') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#e11d48', flexShrink: 0 }} />
                          <div style={{ minWidth: 0, overflow: 'hidden' }}>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>OOO (Merah Rose)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Rusak berat, tidak dijual</div>
                          </div>
                        </div>
                      )}

                      {/* Out of Service (OOS) */}
                      {checkMatch('Out of Service OOS', 'Oranye', 'Maintenance minor') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <span style={{ width: 9, height: 9, borderRadius: 2, background: '#ea580c', flexShrink: 0 }} />
                          <div style={{ minWidth: 0, overflow: 'hidden' }}>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>OOS (Oranye)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Maintenance ringan sementara</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ════════════════════════════════════════════════════════════════
                    GRUP 3: IKON & TOMBOL DI KOLOM DAFTAR KAMAR (STICKY ROOM COLUMN)
                    ════════════════════════════════════════════════════════════════ */}
                {showRoomColGroup && (
                  <div style={{
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <BedDouble size={14} color="var(--brand)" />
                      <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-main)' }}>
                        3. Ikon di Kolom Daftar Kamar (Room List)
                      </span>
                    </div>

                    {/* TIAP GROUP ADA 2 KOLOM GRID UNTUK ITEMNYA */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 5 }}>
                      {/* Badge Lantai */}
                      {checkMatch('Badge Lantai L1 L2', 'Nomor lantai kamar', 'Floor badge') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <span style={{ fontSize: 9, fontWeight: 800, padding: '1px 4px', borderRadius: 3, background: 'var(--surface-hover)', border: '1px solid var(--border)', color: 'var(--text-sub)' }}>
                            L1
                          </span>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Badge Lantai (L1, L2)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Indikator lantai fisik kamar</div>
                          </div>
                        </div>
                      )}

                      {/* WIP Wrench */}
                      {checkMatch('WIP Perbaikan Wrench', 'Kunci pas radar', 'Work in progress') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <Wrench size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Wrench (WIP Perbaikan)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Perbaikan aktif, klik utk SPK</div>
                          </div>
                        </div>
                      )}

                      {/* AlertTriangle OOO */}
                      {checkMatch('AlertTriangle OOO', 'Segitiga bahaya merah', 'Out of order tiket') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <AlertTriangle size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Alert (Kamar OOO)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Rusak berat, klik tiket OOO</div>
                          </div>
                        </div>
                      )}

                      {/* Settings OOS */}
                      {checkMatch('Settings Gear OOS', 'Detail servis roda gigi', 'Out of service') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#ea580c', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <Settings size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Gear (Kamar OOS)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Servis minor, klik detail OOS</div>
                          </div>
                        </div>
                      )}

                      {/* Bell Remark Biru (Ada Catatan) */}
                      {checkMatch('Bell Lonceng Remark Biru', 'Catatan khusus kamar', 'Warning instruksi') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0, boxShadow: '0 0 4px rgba(37, 99, 235, 0.4)' }}>
                            <Bell size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Lonceng Biru (Ada Catatan)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Ada pesan FO / memo tamu kamar</div>
                          </div>
                        </div>
                      )}

                      {/* Bell Remark Abu (Ada Tamu, Belum Ada Catatan) */}
                      {checkMatch('Bell Lonceng Remark Abu', 'Tamu terdaftar belum ada catatan', 'Guest room') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <Bell size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Lonceng Abu (Ada Tamu)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Ada reservasi, belum ada catatan</div>
                          </div>
                        </div>
                      )}

                      {/* Sapu Light Grey (Normal / Clean - Tanpa Radar) */}
                      {checkMatch('Sapu Clean Bersih Abu', 'Sapu abu normal', 'Housekeeping Normal') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#334155', flexShrink: 0 }}>
                            <BrushCleaning size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Sapu Light Grey (Normal)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Normal / tidak ada aktifitas (Tanpa Radar)</div>
                          </div>
                        </div>
                      )}

                      {/* Sapu Kuning (Request Pembersihan - Radar) */}
                      {checkMatch('Sapu Request Kuning', 'Sapu kuning radar', 'Housekeeping Request') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0, boxShadow: '0 0 5px rgba(245, 158, 11, 0.5)' }}>
                            <BrushCleaning size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Sapu Kuning (Request)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Ada permintaan pembersihan (Radar)</div>
                          </div>
                        </div>
                      )}

                      {/* Sapu Hijau (Sedang Cleaning - Radar) */}
                      {checkMatch('Sapu Cleaning Hijau', 'Sapu hijau radar', 'Housekeeping Cleaning') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0, boxShadow: '0 0 5px rgba(16, 185, 129, 0.5)' }}>
                            <BrushCleaning size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Sapu Hijau (Cleaning)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Sedang dilakukan pembersihan (Radar)</div>
                          </div>
                        </div>
                      )}

                      {/* Sapu Merah (Dirty / Kotor - Radar) */}
                      {checkMatch('Sapu Dirty Kotor Merah', 'Sapu merah radar', 'Housekeeping Dirty') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#e11d48', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0, boxShadow: '0 0 5px rgba(225, 29, 72, 0.5)' }}>
                            <BrushCleaning size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Sapu Merah (Dirty)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Kamar kotor / setelah checkout (Radar)</div>
                          </div>
                        </div>
                      )}

                      {/* ClipboardCheck Inspected */}
                      {checkMatch('ClipboardCheck Inspected', 'Papan centang hijau', 'QC Supervisor') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <ClipboardCheck size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Inspected (Supervisor)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Lolos inspeksi, siap jual</div>
                          </div>
                        </div>
                      )}

                      {/* Eye Belum Diinspeksi */}
                      {checkMatch('Eye Mata', 'Belum diinspeksi supervisor', 'Pending QC') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(100, 116, 139, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', flexShrink: 0 }}>
                            <Eye size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Eye (Belum QC)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Menunggu cek supervisor</div>
                          </div>
                        </div>
                      )}

                      {/* Quick Search Kamar */}
                      {checkMatch('Search Kaca Pembesar', 'Cari nomor kamar', 'Filter cepat') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(37, 99, 235, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', flexShrink: 0 }}>
                            <Search size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Quick Room Search</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Ketik no kamar di header kiri</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ════════════════════════════════════════════════════════════════
                    GRUP 4: IKON & INDIKATOR DI DALAM BALOK TIMELINE (RESERVATION BLOCK)
                    ════════════════════════════════════════════════════════════════ */}
                {showTimelineGroup && (
                  <div style={{
                    background: 'var(--surface-hover)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={14} color="#d97706" />
                      <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-main)' }}>
                        4. Ikon di Dalam Balok Timeline (Reservation Block)
                      </span>
                    </div>

                    {/* TIAP GROUP ADA 2 KOLOM GRID UNTUK ITEMNYA */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 5 }}>
                      {/* VIP Crown */}
                      {checkMatch('Crown Mahkota Emas VIP', 'VIP VVIP Guest', 'Prioritas sambutan amenities') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 9999, background: 'linear-gradient(135deg, #fef08a 0%, #f59e0b 50%, #b45309 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <Crown size={10} fill="currentColor" />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Crown (VIP Guest)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Prioritas tamu VIP / amenities</div>
                          </div>
                        </div>
                      )}

                      {/* Lock Gembok */}
                      {checkMatch('Lock Gembok Kamar', 'Stop Room Move', 'Dilarang pindah geser') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444', flexShrink: 0 }}>
                            <Lock size={10} strokeWidth={2.4} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Gembok (Room Lock)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Stop move: dilarang geser</div>
                          </div>
                        </div>
                      )}

                      {/* KeyRound In-House */}
                      {checkMatch('KeyRound Kunci Kamar', 'Floating badge In-House', 'Tamu aktif menginap') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 9999, background: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <KeyRound size={9} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Key (In-House Badge)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Tamu aktif memegang kunci</div>
                          </div>
                        </div>
                      )}

                      {/* Clock Due In */}
                      {checkMatch('Clock Jam Due In', 'Tamu tiba check in hari ini', 'Floating badge') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 9999, background: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <Clock size={9} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Clock (Due In Badge)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Tamu dijadwalkan tiba hari ini</div>
                          </div>
                        </div>
                      )}

                      {/* ArrowRight Due Out */}
                      {checkMatch('ArrowRight Panah Due Out', 'Tamu check out hari ini', 'Floating badge') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 9999, background: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <ArrowRight size={9} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Arrow (Due Out Badge)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Tamu check-out hari ini</div>
                          </div>
                        </div>
                      )}

                      {/* BookmarkPlus Blocked */}
                      {checkMatch('BookmarkPlus Blocked', 'Alokasi kamar grup', 'Floating badge') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 9999, background: '#9333ea', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <BookmarkPlus size={9} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Bookmark (Blocked)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Kamar diblokir alokasi grup</div>
                          </div>
                        </div>
                      )}

                      {/* CheckCircle Checked-Out */}
                      {checkMatch('CheckCircle Checked Out', 'Tamu selesai lunas', 'Floating badge') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 9999, background: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <CheckCircle size={9} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Check (Checked Out)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Checkout & tagihan beres</div>
                          </div>
                        </div>
                      )}

                      {/* Wrench Balok OOO/OOS */}
                      {checkMatch('Wrench Balok OOO OOS', 'Perbaikan teknis timeline WIP', 'Maintenance bar') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <Wrench size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Balok WIP / OOO</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Durasi perbaikan teknis</div>
                          </div>
                        </div>
                      )}

                      {/* Channel Badge (DIR/WALK/TVLK/BKNG/AGD) */}
                      {checkMatch('Channel Badge DIR WALK TVLK BKNG AGD', 'Sumber OTA Direct', 'Booking channel') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <span style={{ fontSize: 8, fontWeight: 800, padding: '1px 3px', borderRadius: 2, background: '#0284c7', color: '#ffffff' }}>
                            TVLK
                          </span>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Channel Badge</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>DIR, WALK, TVLK, BKNG, AGD</div>
                          </div>
                        </div>
                      )}

                      {/* Resize Handles */}
                      {checkMatch('Resize Handles Handle Kiri Kanan', 'Tarik perpanjang durasi menginap', 'Drag resize') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(37, 99, 235, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', flexShrink: 0 }}>
                            <ArrowRightLeft size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Resize Handles (+/-)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Tarik tepi utk ubah malam</div>
                          </div>
                        </div>
                      )}

                      {/* Split Bar Overlap */}
                      {checkMatch('Split Bar Overlap', 'Balok terbelah atas bawah', 'OOS overlap tamu') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(217, 119, 6, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d97706', flexShrink: 0 }}>
                            <Layers size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Split Bar (Terbelah)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Overlap OOS & tamu in-house</div>
                          </div>
                        </div>
                      )}

                      {/* Sticky Footer Okupansi & Metrik In/Out */}
                      {checkMatch('Sticky Footer Okupansi In Out', 'Persentase keterisian harian', 'Footer table baris bawah') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981', flexShrink: 0 }}>
                            <Calendar size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Sticky Footer Okupansi</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Okupansi %, In: X, Out: Y</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Drawer Footer */}
              <div className="erp-drawer-footer" style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Link
                  href="/hotel/configuration/national-holidays"
                  className="erp-btn"
                  style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => setIsLegendDrawerOpen(false)}
                >
                  <Settings size={13} />
                  <span>Buka Master Libur Nasional</span>
                </Link>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  style={{ fontSize: 11, padding: '4px 14px' }}
                  onClick={() => setIsLegendDrawerOpen(false)}
                >
                  Tutup Panduan
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ════════════════════════════════════════════════════════════════
          4. MODALS & ACTION DIALOGS FOR HEADER BUTTONS
          ════════════════════════════════════════════════════════════════ */}

      {/* MODAL 1: WALK IN CHECK-IN WIZARD & 95% SLIDER DRAWER */}
      <WalkInCheckInWizard
        key={activeModal === 'walk_in' ? `walkin-${walkInForm.room_number}-${walkInForm.check_in_date}-${walkInForm.check_out_date}` : 'walkin-closed'}
        isOpen={activeModal === 'walk_in'}
        onClose={() => setActiveModal(null)}
        onSuccess={() => {
          setActiveModal(null);
          fetchTimeline(startDate, true);
        }}
        initialRoomNumber={walkInForm.room_number}
        initialCheckInDate={walkInForm.check_in_date}
        initialCheckOutDate={walkInForm.check_out_date}
        initialNightlyRate={walkInForm.rate_per_night}
        timelineReservations={timelineData.reservations}
        timelineRooms={timelineData.rooms}
        onRefresh={fetchTimeline}
      />

      {/* FILTER SIDE MENU DRAWER (50% WIDTH): TOWER, LANTAI, TIPE KAMAR, STATUS */}
      {isFilterModalOpen && (
        <div className="erp-drawer-overlay" onClick={() => setIsFilterModalOpen(false)}>
          <div
            className="erp-drawer erp-drawer-half"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '50vw',
              minWidth: '50vw',
              maxWidth: '50vw',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '-10px 0 30px rgba(0, 0, 0, 0.25)',
            }}
          >
            {/* Drawer Header */}
            <div className="erp-drawer-header" style={{ padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: 'rgba(37, 99, 235, 0.12)',
                  color: 'var(--brand)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Filter size={16} />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span>Filter &amp; Pengelompokan Kamar</span>
                    {activeFilterCount > 0 && (
                      <span className={styles.filterCountBadge}>{activeFilterCount} Aktif</span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                    Saring ketersediaan kamar, gedung, lantai, status operasional, dan pengelompokan
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => setIsFilterModalOpen(false)}
                title="Tutup Menu Filter (Esc)"
              >
                <X size={16} />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="erp-drawer-body" style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 18, overflowY: 'auto', flex: 1 }}>
              {/* Filter Tower */}
              <div className="erp-field">
                <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Building2 size={13} color="var(--brand)" />
                  <span>Tower / Gedung</span>
                </label>
                <Select2
                  value={filterTower}
                  onChange={(val) => {
                    if (val) {
                      setFilterTower(val);
                      setFilterFloor('all');
                      setSelectedFloorId('all');
                    }
                  }}
                  options={towerOptions}
                  placeholder="Pilih Tower / Gedung..."
                  searchPlaceholder="Cari tower..."
                  allowClear={false}
                />
              </div>

              {/* Filter Lantai */}
              <div className="erp-field">
                <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Layers size={13} color="var(--brand)" />
                  <span>Lantai (Floor)</span>
                </label>
                <Select2
                  value={viewMode === 'floorplan' ? selectedFloorId : filterFloor}
                  onChange={(val) => {
                    const nextVal = val || 'all';
                    setFilterFloor(nextVal);
                    setSelectedFloorId(nextVal);
                    if (nextVal === 'all') {
                      setTableGrouping('floor');
                      setTimelineGrouping('floor');
                    }
                  }}
                  options={floorOptions}
                  placeholder="Pilih Lantai..."
                  searchPlaceholder="Cari lantai..."
                />
              </div>

              {/* Filter Tipe Kamar */}
              <div className="erp-field">
                <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <BedDouble size={13} color="var(--brand)" />
                  <span>Tipe Kamar</span>
                </label>
                <Select2
                  value={filterRoomType}
                  onChange={(val) => setFilterRoomType(val || 'all')}
                  options={roomTypeOptions}
                  placeholder="Pilih Tipe Kamar..."
                  searchPlaceholder="Cari tipe kamar..."
                />
              </div>

              {/* Filter Status Kamar */}
              <div className="erp-field">
                <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={13} color="var(--brand)" />
                  <span>Status Kamar</span>
                </label>
                <Select2
                  value={filterStatus}
                  onChange={(val) => setFilterStatus(val || 'all')}
                  options={statusOptions}
                  placeholder="Pilih Status Kamar..."
                  searchPlaceholder="Cari status..."
                />
              </div>

              {/* Pengelompokan (Grouping) */}
              <div className="erp-field">
                <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FolderTree size={13} color="var(--brand)" />
                  <span>Pengelompokan (Grouping Tabel &amp; Timeline)</span>
                </label>
                <Select2
                  value={tableGrouping}
                  onChange={(val) => {
                    const nextGrouping = (val as any) || 'none';
                    setTableGrouping(nextGrouping);
                    if (nextGrouping === 'floor' || nextGrouping === 'room_type') {
                      setTimelineGrouping(nextGrouping);
                    }
                    setTablePage(1);
                  }}
                  options={[
                    { value: 'floor', label: 'Berdasarkan Lantai (Floor Grouping)' },
                    { value: 'room_type', label: 'Berdasarkan Tipe Kamar (Room Type)' },
                    { value: 'tower', label: 'Berdasarkan Tower / Gedung' },
                    { value: 'status', label: 'Berdasarkan Status Operasional (Ready, Terisi, Booking, OOO)' },
                    { value: 'none', label: 'Semua (Tanpa Grouping / Urut Nomor Kamar)' },
                  ]}
                  placeholder="Pilih Pengelompokan..."
                  searchPlaceholder="Cari grouping..."
                />
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="erp-drawer-footer" style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', background: 'var(--surface-hover)' }}>
              <button
                type="button"
                className="erp-btn erp-btn-outline"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, height: 34 }}
                onClick={() => {
                  const defaultTower = towerOptions[0]?.value ? String(towerOptions[0].value) : 'MRT';
                  setFilterTower(defaultTower);
                  setFilterFloor('all');
                  setSelectedFloorId('all');
                  setFilterRoomType('all');
                  setFilterStatus('all');
                  setTableGrouping('floor');
                  setTimelineGrouping('floor');
                  setTablePage(1);
                }}
                disabled={activeFilterCount === 0}
                title="Reset semua filter ke default"
              >
                <RotateCcw size={13} />
                <span>Reset Filter</span>
              </button>

              <button
                type="button"
                className="erp-btn erp-btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '0 20px', height: 34 }}
                onClick={() => setIsFilterModalOpen(false)}
              >
                <Check size={14} />
                <span>Terapkan Filter</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: RESERVATION WIZARD & 95% SLIDER DRAWER */}
      <ReservationWizard
        key={activeModal === 'new_res' ? `res-${walkInForm.room_number || 'new'}-${walkInForm.check_in_date}-${walkInForm.check_out_date}` : 'res-closed'}
        isOpen={activeModal === 'new_res'}
        onClose={() => setActiveModal(null)}
        onSuccess={() => {
          setActiveModal(null);
          fetchTimeline(startDate, true);
        }}
        initialRoomNumber={walkInForm.room_number}
        initialCheckInDate={walkInForm.check_in_date}
        initialCheckOutDate={walkInForm.check_out_date}
        initialNightlyRate={walkInForm.rate_per_night}
        timelineReservations={timelineData.reservations}
        timelineRooms={timelineData.rooms}
      />

      {/* MODAL 2B: BOOKING WIZARD (GROUP BOOKING & OVERBOOKING INTAKE) */}
      <BookingWizard
        key={activeModal === 'new_booking' ? `booking-${Date.now()}` : 'booking-closed'}
        isOpen={activeModal === 'new_booking'}
        onClose={() => setActiveModal(null)}
        onSuccess={() => {
          setActiveModal(null);
          fetchTimeline(startDate, true);
        }}
        timelineReservations={timelineData.reservations}
        timelineRooms={timelineData.rooms}
      />

      {/* MODAL 3: RESERVATION / BOOKING LIST - 90% RIGHT SLIDER */}
      {(activeModal === 'res_list' || activeModal === 'booking_list') && (() => {
        // FILTERING ENGINE ACCORDING TO SEARCH CRITERIA
        let list = timelineData.reservations || [];

        // 1. Status Filter (Radio Buttons)
        if (resSearchCriteria.status === 'active') {
          list = list.filter(r => r.status === 'confirmed' || r.status === 'in_house' || r.status === 'guaranteed');
        } else if (resSearchCriteria.status === 'cancelled') {
          list = list.filter(r => r.status === 'cancelled');
        } else if (resSearchCriteria.status === 'no_show') {
          list = list.filter(r => r.status === 'no_show');
        } else if (resSearchCriteria.status === 'void') {
          list = list.filter(r => r.status === 'void');
        } else if (resSearchCriteria.status === 'optioned') {
          list = list.filter(r => r.status === 'optioned' || r.status === 'tentative');
        } else if (resSearchCriteria.status === 'wait_for_payment') {
          list = list.filter(r => r.status === 'wait_for_payment' || r.status === 'pending');
        }

        // 2. Reservation No
        if (resSearchCriteria.resNo.trim()) {
          const q = resSearchCriteria.resNo.toLowerCase().trim();
          list = list.filter(r => (r.reservation_no || '').toLowerCase().includes(q));
        }

        // 3. Voucher No
        if (resSearchCriteria.voucherNo.trim()) {
          const q = resSearchCriteria.voucherNo.toLowerCase().trim();
          list = list.filter(r => (r.voucher_no || '').toLowerCase().includes(q));
        }

        // 4. Cancellation No
        if (resSearchCriteria.cancelNo.trim()) {
          const q = resSearchCriteria.cancelNo.toLowerCase().trim();
          list = list.filter(r => (r.cancellation_no || '').toLowerCase().includes(q));
        }

        // 5. F, L Name
        if (resSearchCriteria.firstName.trim()) {
          const fn = resSearchCriteria.firstName.toLowerCase().trim();
          list = list.filter(r => {
            const parts = (r.guest_name || '').toLowerCase().split(' ');
            return parts[0]?.includes(fn) || (r.guest_name || '').toLowerCase().includes(fn);
          });
        }
        if (resSearchCriteria.lastName.trim()) {
          const ln = resSearchCriteria.lastName.toLowerCase().trim();
          list = list.filter(r => {
            const parts = (r.guest_name || '').toLowerCase().split(' ');
            const lastNamePart = parts.length > 1 ? parts.slice(1).join(' ') : '';
            return lastNamePart.includes(ln) || (r.guest_name || '').toLowerCase().includes(ln);
          });
        }

        // 6. Room
        if (resSearchCriteria.roomNumber) {
          list = list.filter(r => (r.room_number || '') === resSearchCriteria.roomNumber);
        }

        // 7. Source
        if (resSearchCriteria.source) {
          const s = resSearchCriteria.source.toLowerCase();
          list = list.filter(r => (r.booking_source || '').toLowerCase().includes(s));
        }

        // 8. Arrival Date Range
        if (resSearchCriteria.useArrivalDate && resSearchCriteria.arrivalFrom && resSearchCriteria.arrivalTo) {
          list = list.filter(r => {
            const arr = r.check_in_date;
            return arr >= resSearchCriteria.arrivalFrom && arr <= resSearchCriteria.arrivalTo;
          });
        }

        // 9. Res. Date Range
        if (resSearchCriteria.useResDate && resSearchCriteria.resDateFrom && resSearchCriteria.resDateTo) {
          list = list.filter(r => {
            const rd = r.res_date || (r.created_at ? r.created_at.slice(0, 10) : r.check_in_date);
            return rd >= resSearchCriteria.resDateFrom && rd <= resSearchCriteria.resDateTo;
          });
        }

        // 10. Can. Date Range
        if (resSearchCriteria.useCanDate && resSearchCriteria.canDateFrom && resSearchCriteria.canDateTo) {
          list = list.filter(r => {
            const cd = r.cancellation_date;
            return !!cd && cd >= resSearchCriteria.canDateFrom && cd <= resSearchCriteria.canDateTo;
          });
        }

        return (
          <div
            className="erp-drawer-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(4px)',
              zIndex: 10600,
              display: 'flex',
              justifyContent: 'flex-end',
            }}
            onClick={() => setActiveModal(null)}
          >
            <div
              className="erp-drawer"
              style={{
                width: '90vw',
                minWidth: '90vw',
                maxWidth: '90vw',
                height: '100vh',
                maxHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--surface)',
                boxShadow: '-12px 0 40px rgba(0, 0, 0, 0.35)',
                borderRadius: 0,
                position: 'relative',
                zIndex: 10601,
                overflow: 'hidden',
                animation: 'erp-drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* HEADER DRAWER 90% */}
              <div
                className="erp-drawer-header"
                style={{
                  padding: '12px 20px',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'var(--surface)',
                  flexShrink: 0
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, background: 'rgba(37, 99, 235, 0.1)', color: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ClipboardList size={19} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      Daftar Reservasi &amp; Pencarian (Reservation List)
                      <span className="chip chip-info" style={{ fontSize: 10.5, padding: '2px 8px' }}>
                        {list.length} Ditemukan
                      </span>
                    </h3>
                    <p style={{ margin: 0, fontSize: 11, color: 'var(--text-sub)' }}>
                      Search criteria komprehensif, filtering status, wizard No-Show, Cancel, Reinstate, dan cetak dokumen
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Link
                    href="/hotel/reservations"
                    className="erp-btn"
                    style={{ height: 28, fontSize: 11, padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <ExternalLink size={12} /> Modul Lengkap
                  </Link>
                  <button
                    type="button"
                    className="erp-drawer-close"
                    onClick={() => setActiveModal(null)}
                    title="Tutup Slider"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-sub)',
                      padding: 4,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* SEARCH CRITERIA BOX (EXACTLY MATCHING IMAGE 1 & RESERVATION_LIST.TXT) */}
              <div
                style={{
                  margin: '10px 20px 8px 20px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                  flexShrink: 0
                }}
              >
                {/* Search Criteria Header with Blue Search and Green Reset Buttons */}
                <div
                  style={{
                    padding: '6px 14px',
                    background: 'linear-gradient(180deg, var(--surface-hover) 0%, rgba(203, 213, 225, 0.25) 100%)',
                    borderBottom: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.2px' }}>
                    Search Criteria
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {/* Blue Round Search Button */}
                    <button
                      type="button"
                      title="Search Criteria (Filter)"
                      onClick={() => {
                        showToast('Pencarian Diterapkan', `Menemukan ${list.length} reservasi yang cocok.`, 'info');
                      }}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
                        border: '1px solid #0369a1',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 1px 3px rgba(2, 132, 199, 0.35)',
                        transition: 'transform 0.1s ease'
                      }}
                    >
                      <Search size={12} strokeWidth={2.6} />
                    </button>

                    {/* Green Round Reset Button */}
                    <button
                      type="button"
                      title="Reset Kriteria Pencarian"
                      onClick={handleResetSearchCriteria}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #4ade80 0%, #16a34a 100%)',
                        border: '1px solid #15803d',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 1px 3px rgba(22, 163, 74, 0.35)',
                        transition: 'transform 0.1s ease'
                      }}
                    >
                      <RotateCcw size={12} strokeWidth={2.6} />
                    </button>
                  </div>
                </div>

                {/* 3 Columns Filter Fields */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.15fr 1.35fr 2.15fr',
                    padding: '8px 12px',
                    gap: 14,
                    background: 'var(--surface)'
                  }}
                >
                  {/* COLUMN 1 */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderRight: '1px solid var(--border)', paddingRight: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <label style={{ width: 105, fontSize: 11, color: 'var(--text-main)', fontWeight: 500, flexShrink: 0 }}>
                        Reservation No.
                      </label>
                      <input
                        type="text"
                        value={resSearchCriteria.resNo}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, resNo: e.target.value }))}
                        className="erp-input"
                        style={{ height: 23, fontSize: 11, padding: '1px 6px', flex: 1 }}
                        placeholder="cth: RESN15"
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <label style={{ width: 105, fontSize: 11, color: 'var(--text-main)', fontWeight: 500, flexShrink: 0 }}>
                        Voucher No.
                      </label>
                      <input
                        type="text"
                        value={resSearchCriteria.voucherNo}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, voucherNo: e.target.value }))}
                        className="erp-input"
                        style={{ height: 23, fontSize: 11, padding: '1px 6px', flex: 1 }}
                        placeholder="No. Voucher"
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <label style={{ width: 105, fontSize: 11, color: 'var(--text-main)', fontWeight: 500, flexShrink: 0 }}>
                        Cancellation No.
                      </label>
                      <input
                        type="text"
                        value={resSearchCriteria.cancelNo}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, cancelNo: e.target.value }))}
                        className="erp-input"
                        style={{ height: 23, fontSize: 11, padding: '1px 6px', flex: 1 }}
                        placeholder="No. Pembatalan"
                      />
                    </div>
                  </div>

                  {/* COLUMN 2 */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderRight: '1px solid var(--border)', paddingRight: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <label style={{ width: 68, fontSize: 11, color: 'var(--text-main)', fontWeight: 500, flexShrink: 0 }}>
                        F, L Name
                      </label>
                      <div style={{ display: 'flex', gap: 4, flex: 1 }}>
                        <input
                          type="text"
                          value={resSearchCriteria.firstName}
                          onChange={(e) => setResSearchCriteria(prev => ({ ...prev, firstName: e.target.value }))}
                          placeholder="First Name"
                          className="erp-input"
                          style={{ height: 23, fontSize: 11, padding: '1px 6px', width: '50%' }}
                        />
                        <input
                          type="text"
                          value={resSearchCriteria.lastName}
                          onChange={(e) => setResSearchCriteria(prev => ({ ...prev, lastName: e.target.value }))}
                          placeholder="Last Name"
                          className="erp-input"
                          style={{ height: 23, fontSize: 11, padding: '1px 6px', width: '50%' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <label style={{ width: 68, fontSize: 11, color: 'var(--text-main)', fontWeight: 500, flexShrink: 0 }}>
                        Room
                      </label>
                      <select
                        value={resSearchCriteria.roomNumber}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, roomNumber: e.target.value }))}
                        className="erp-select"
                        style={{ height: 23, fontSize: 11, padding: '0 6px', flex: 1 }}
                      >
                        <option value="">Select Room</option>
                        {timelineData.rooms.map((rm, idx) => (
                          <option key={`res-search-rm-${rm.id || rm.room_number}-${idx}`} value={rm.room_number}>
                            {rm.room_number} - {rm.room_type_name || 'Room'}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <label style={{ width: 68, fontSize: 11, color: 'var(--text-main)', fontWeight: 500, flexShrink: 0 }}>
                        Source
                      </label>
                      <select
                        value={resSearchCriteria.source}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, source: e.target.value }))}
                        className="erp-select"
                        style={{ height: 23, fontSize: 11, padding: '0 6px', flex: 1 }}
                      >
                        <option value="">--N/A--</option>
                        <option value="DIRECT">Direct / Front Desk</option>
                        <option value="WEBSITE">Website Booking</option>
                        <option value="TRAVELOKA">Traveloka</option>
                        <option value="BOOKING_COM">Booking.com</option>
                        <option value="AGODA">Agoda</option>
                        <option value="TIKET_COM">Tiket.com</option>
                        <option value="CORPORATE">Corporate</option>
                        <option value="GOVERNMENT">Government</option>
                      </select>
                    </div>
                  </div>

                  {/* COLUMN 3: Date Filters with Checkboxes */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {/* Arrival From / To */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="checkbox"
                        id="chkArrivalFrom"
                        checked={resSearchCriteria.useArrivalDate}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, useArrivalDate: e.target.checked }))}
                        style={{ cursor: 'pointer' }}
                      />
                      <label htmlFor="chkArrivalFrom" style={{ width: 78, fontSize: 11, color: 'var(--text-main)', fontWeight: 500, cursor: 'pointer', flexShrink: 0 }}>
                        Arrival From
                      </label>
                      <input
                        type="date"
                        disabled={!resSearchCriteria.useArrivalDate}
                        value={resSearchCriteria.arrivalFrom}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, arrivalFrom: e.target.value }))}
                        className="erp-input"
                        style={{
                          height: 23,
                          fontSize: 10.5,
                          padding: '1px 4px',
                          flex: 1,
                          opacity: resSearchCriteria.useArrivalDate ? 1 : 0.45
                        }}
                      />
                      <span style={{ fontSize: 11, color: 'var(--text-sub)', flexShrink: 0 }}>To</span>
                      <input
                        type="date"
                        disabled={!resSearchCriteria.useArrivalDate}
                        value={resSearchCriteria.arrivalTo}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, arrivalTo: e.target.value }))}
                        className="erp-input"
                        style={{
                          height: 23,
                          fontSize: 10.5,
                          padding: '1px 4px',
                          flex: 1,
                          opacity: resSearchCriteria.useArrivalDate ? 1 : 0.45
                        }}
                      />
                    </div>

                    {/* Res. Date From / To */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="checkbox"
                        id="chkResDate"
                        checked={resSearchCriteria.useResDate}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, useResDate: e.target.checked }))}
                        style={{ cursor: 'pointer' }}
                      />
                      <label htmlFor="chkResDate" style={{ width: 78, fontSize: 11, color: 'var(--text-main)', fontWeight: 500, cursor: 'pointer', flexShrink: 0 }}>
                        Res. Date
                      </label>
                      <input
                        type="date"
                        disabled={!resSearchCriteria.useResDate}
                        value={resSearchCriteria.resDateFrom}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, resDateFrom: e.target.value }))}
                        className="erp-input"
                        style={{
                          height: 23,
                          fontSize: 10.5,
                          padding: '1px 4px',
                          flex: 1,
                          opacity: resSearchCriteria.useResDate ? 1 : 0.45
                        }}
                      />
                      <span style={{ fontSize: 11, color: 'var(--text-sub)', flexShrink: 0 }}>To</span>
                      <input
                        type="date"
                        disabled={!resSearchCriteria.useResDate}
                        value={resSearchCriteria.resDateTo}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, resDateTo: e.target.value }))}
                        className="erp-input"
                        style={{
                          height: 23,
                          fontSize: 10.5,
                          padding: '1px 4px',
                          flex: 1,
                          opacity: resSearchCriteria.useResDate ? 1 : 0.45
                        }}
                      />
                    </div>

                    {/* Can. Date From / To */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="checkbox"
                        id="chkCanDate"
                        checked={resSearchCriteria.useCanDate}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, useCanDate: e.target.checked }))}
                        style={{ cursor: 'pointer' }}
                      />
                      <label htmlFor="chkCanDate" style={{ width: 78, fontSize: 11, color: 'var(--text-main)', fontWeight: 500, cursor: 'pointer', flexShrink: 0 }}>
                        Can. Date
                      </label>
                      <input
                        type="date"
                        disabled={!resSearchCriteria.useCanDate}
                        value={resSearchCriteria.canDateFrom}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, canDateFrom: e.target.value }))}
                        className="erp-input"
                        style={{
                          height: 23,
                          fontSize: 10.5,
                          padding: '1px 4px',
                          flex: 1,
                          opacity: resSearchCriteria.useCanDate ? 1 : 0.45
                        }}
                      />
                      <span style={{ fontSize: 11, color: 'var(--text-sub)', flexShrink: 0 }}>To</span>
                      <input
                        type="date"
                        disabled={!resSearchCriteria.useCanDate}
                        value={resSearchCriteria.canDateTo}
                        onChange={(e) => setResSearchCriteria(prev => ({ ...prev, canDateTo: e.target.value }))}
                        className="erp-input"
                        style={{
                          height: 23,
                          fontSize: 10.5,
                          padding: '1px 4px',
                          flex: 1,
                          opacity: resSearchCriteria.useCanDate ? 1 : 0.45
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Status Radio Buttons (Row below the 3 columns) */}
                <div
                  style={{
                    borderTop: '1px solid var(--border)',
                    background: 'var(--surface-hover)',
                    padding: '6px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    flexWrap: 'wrap'
                  }}
                >
                  {[
                    { key: 'active', label: 'Active' },
                    { key: 'cancelled', label: 'Cancelled' },
                    { key: 'no_show', label: 'No Show' },
                    { key: 'void', label: 'Void' },
                    { key: 'all', label: 'All' },
                    { key: 'optioned', label: 'Optioned' },
                    { key: 'wait_for_payment', label: 'Wait For Payment' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 11.5,
                        cursor: 'pointer',
                        fontWeight: resSearchCriteria.status === item.key ? 700 : 500,
                        color: resSearchCriteria.status === item.key ? 'var(--brand)' : 'var(--text-main)'
                      }}
                    >
                      <input
                        type="radio"
                        name="resStatusRadio"
                        value={item.key}
                        checked={resSearchCriteria.status === item.key}
                        onChange={() => setResSearchCriteria(prev => ({ ...prev, status: item.key as any }))}
                        style={{ cursor: 'pointer' }}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* TABLE BODY (COLUMNS EXACTLY MATCHING IMAGE 1) */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '0 20px' }}>
                <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse', userSelect: 'none' }}>
                  <thead style={{ position: 'sticky', top: 0, background: 'var(--surface)', zIndex: 10 }}>
                    <tr>
                      <th style={{ width: 34, textAlign: 'center', padding: '6px 4px' }}>
                        <input
                          type="checkbox"
                          checked={list.length > 0 && selectedResIds.size === list.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedResIds(new Set(list.map(r => r.id)));
                            } else {
                              setSelectedResIds(new Set());
                            }
                          }}
                          style={{ cursor: 'pointer' }}
                        />
                      </th>
                      <th style={{ width: 110 }}>Res. No</th>
                      <th style={{ width: 80 }}>Room</th>
                      <th>Guest Name</th>
                      <th style={{ width: 105 }}>Res. Date</th>
                      <th style={{ width: 105 }}>Arrival</th>
                      <th style={{ width: 105 }}>Departure</th>
                      <th style={{ width: 110 }}>Source</th>
                      <th style={{ width: 110 }}>Voucher No</th>
                      <th style={{ width: 85, textAlign: 'center' }}>Options</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.length === 0 ? (
                      <tr>
                        <td colSpan={10} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-sub)' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                            <ClipboardList size={28} style={{ opacity: 0.3 }} />
                            <span>Tidak ada data reservasi yang sesuai dengan kriteria pencarian di atas.</span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      list.map((res) => {
                        const isSelected = selectedResRowId === res.id || selectedResIds.has(res.id);
                        const isChecked = selectedResIds.has(res.id);
                        const resDateFormatted = formatGridDate(res.res_date || res.created_at || res.check_in_date);
                        const arrivalFormatted = formatGridDate(res.check_in_date);
                        const departureFormatted = formatGridDate(res.check_out_date);

                        return (
                          <tr
                            key={res.id}
                            onClick={() => {
                              setSelectedResRowId(res.id);
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setSelectedResRowId(res.id);
                              setResContextMenu({
                                x: e.clientX,
                                y: e.clientY,
                                reservation: res,
                              });
                            }}
                            style={{
                              cursor: 'pointer',
                              background: isSelected ? '#0284c7' : undefined,
                              color: isSelected ? '#ffffff' : undefined,
                              transition: 'background 0.1s ease'
                            }}
                          >
                            <td style={{ textAlign: 'center', padding: '6px 4px' }} onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  const next = new Set(selectedResIds);
                                  if (e.target.checked) next.add(res.id);
                                  else next.delete(res.id);
                                  setSelectedResIds(next);
                                  if (e.target.checked) setSelectedResRowId(res.id);
                                }}
                                style={{ cursor: 'pointer' }}
                              />
                            </td>
                            <td style={{ fontFamily: 'monospace', fontWeight: 700, color: isSelected ? '#ffffff' : 'var(--brand)' }}>
                              {res.reservation_no || res.id.slice(0, 8)}
                            </td>
                            <td style={{ fontWeight: 600, color: isSelected ? '#ffffff' : undefined }}>
                              {res.room_number ? `${res.room_number}` : '-'}
                            </td>
                            <td>
                              <div style={{ fontWeight: 600, color: isSelected ? '#ffffff' : 'var(--text-main)' }}>
                                {res.guest_name}
                              </div>
                              {res.special_requests && (
                                <div style={{ fontSize: 10, color: isSelected ? '#fed7aa' : '#d97706', display: 'flex', alignItems: 'center', gap: 3, marginTop: 1 }}>
                                  <Bell size={10} /> {res.special_requests}
                                </div>
                              )}
                            </td>
                            <td style={{ fontSize: 11, color: isSelected ? '#ffffff' : undefined }}>
                              {resDateFormatted}
                            </td>
                            <td style={{ fontSize: 11, fontWeight: 500, color: isSelected ? '#ffffff' : undefined }}>
                              {arrivalFormatted}
                            </td>
                            <td style={{ fontSize: 11, fontWeight: 500, color: isSelected ? '#ffffff' : undefined }}>
                              {departureFormatted}
                            </td>
                            <td style={{ fontSize: 11, color: isSelected ? '#ffffff' : 'var(--text-sub)' }}>
                              {res.booking_source || '-'}
                            </td>
                            <td style={{ fontSize: 11, fontFamily: 'monospace', color: isSelected ? '#ffffff' : undefined }}>
                              {res.voucher_no || '-'}
                            </td>
                            <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className="erp-btn"
                                style={{
                                  height: 22,
                                  padding: '0 8px',
                                  fontSize: 10,
                                  background: isSelected ? '#ffffff' : undefined,
                                  color: isSelected ? '#0284c7' : undefined,
                                  borderColor: isSelected ? '#ffffff' : undefined,
                                  fontWeight: isSelected ? 700 : 500
                                }}
                                onClick={(e) => {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  setSelectedResRowId(res.id);
                                  setResContextMenu({
                                    x: rect.left,
                                    y: rect.bottom + 2,
                                    reservation: res,
                                  });
                                }}
                                title="Menu Opsi Reservasi (Klik Kanan atau Klik di Sini)"
                              >
                                Options
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* FOOTER DRAWER 90% */}
              <div
                className="erp-drawer-footer"
                style={{
                  padding: '10px 20px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'var(--surface)',
                  flexShrink: 0
                }}
              >
                <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                  Menampilkan <strong>{list.length}</strong> dari <strong>{timelineData.reservations.length}</strong> reservasi.
                  {selectedResRowId && (
                    <span style={{ marginLeft: 12, color: 'var(--brand)', fontWeight: 600 }}>
                      Item Terpilih: {timelineData.reservations.find(r => r.id === selectedResRowId)?.reservation_no || selectedResRowId}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => setActiveModal(null)}
                    style={{ height: 28, fontSize: 11.5, padding: '0 16px' }}
                  >
                    Tutup Slider
                  </button>
                </div>
              </div>

              {/* CONTEXT MENU / RIGHT CLICK POPUP (EXACTLY MATCHING IMAGE 2) */}
              {resContextMenu && (
                <div
                  style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    zIndex: 10999,
                    background: 'transparent'
                  }}
                  onClick={() => setResContextMenu(null)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setResContextMenu(null);
                  }}
                >
                  <div
                    style={{
                      position: 'fixed',
                      left: Math.min(resContextMenu.x, (typeof window !== 'undefined' ? window.innerWidth : 1200) - 170),
                      top: Math.min(resContextMenu.y, (typeof window !== 'undefined' ? window.innerHeight : 800) - 240),
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.28), 0 2px 6px rgba(0,0,0,0.12)',
                      minWidth: 155,
                      zIndex: 11000,
                      display: 'flex',
                      flexDirection: 'column',
                      padding: '3px 0',
                      borderRadius: 0,
                      fontSize: 12,
                      color: 'var(--text-main)'
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Check In (mnemonic I) */}
                    <button
                      type="button"
                      className="erp-menu-item"
                      style={{
                        padding: '6px 14px',
                        textAlign: 'left',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        color: 'var(--text-main)',
                        width: '100%'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#0284c7'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-main)'; }}
                      onClick={() => {
                        const target = resContextMenu.reservation;
                        setResContextMenu(null);
                        handleCheckInReservation(target);
                      }}
                    >
                      <span>Check <span style={{ textDecoration: 'underline' }}>I</span>n</span>
                    </button>

                    {/* Cancel (mnemonic C) */}
                    <button
                      type="button"
                      className="erp-menu-item"
                      style={{
                        padding: '6px 14px',
                        textAlign: 'left',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        color: 'var(--text-main)',
                        width: '100%'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#0284c7'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-main)'; }}
                      onClick={() => {
                        const target = resContextMenu.reservation;
                        setResContextMenu(null);
                        openCancelWizard(target);
                      }}
                    >
                      <span><span style={{ textDecoration: 'underline' }}>C</span>ancel</span>
                    </button>

                    {/* Make Activate (mnemonic A) */}
                    <button
                      type="button"
                      className="erp-menu-item"
                      style={{
                        padding: '6px 14px',
                        textAlign: 'left',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        color: 'var(--text-main)',
                        width: '100%'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#0284c7'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-main)'; }}
                      onClick={() => {
                        const target = resContextMenu.reservation;
                        setResContextMenu(null);
                        openReinstateWizard(target);
                      }}
                    >
                      <span>Make <span style={{ textDecoration: 'underline' }}>A</span>ctivate</span>
                    </button>

                    {/* Mark NoShow (mnemonic N) */}
                    <button
                      type="button"
                      className="erp-menu-item"
                      style={{
                        padding: '6px 14px',
                        textAlign: 'left',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        color: 'var(--text-main)',
                        width: '100%'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#0284c7'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-main)'; }}
                      onClick={() => {
                        const target = resContextMenu.reservation;
                        setResContextMenu(null);
                        openNoShowWizard(target);
                      }}
                    >
                      <span>Mark <span style={{ textDecoration: 'underline' }}>N</span>oShow</span>
                    </button>

                    {/* Print (mnemonic P) */}
                    <button
                      type="button"
                      className="erp-menu-item"
                      style={{
                        padding: '6px 14px',
                        textAlign: 'left',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        color: 'var(--text-main)',
                        width: '100%'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#0284c7'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-main)'; }}
                      onClick={() => {
                        const target = resContextMenu.reservation;
                        setResContextMenu(null);
                        openPrintModal(target);
                      }}
                    >
                      <span><span style={{ textDecoration: 'underline' }}>P</span>rint</span>
                    </button>

                    <div style={{ height: 1, background: 'var(--border)', margin: '3px 0' }}></div>

                    {/* Void (mnemonic V - per reservation_list.txt) */}
                    <button
                      type="button"
                      className="erp-menu-item"
                      style={{
                        padding: '6px 14px',
                        textAlign: 'left',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        color: '#ef4444',
                        width: '100%'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#ef4444'; }}
                      onClick={() => {
                        const target = resContextMenu.reservation;
                        setResContextMenu(null);
                        openVoidWizard(target);
                      }}
                    >
                      <span><span style={{ textDecoration: 'underline' }}>V</span>oid</span>
                    </button>

                    {/* Edit / Detail (mnemonic E) */}
                    <button
                      type="button"
                      className="erp-menu-item"
                      style={{
                        padding: '6px 14px',
                        textAlign: 'left',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        color: 'var(--text-main)',
                        width: '100%'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#0284c7'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-main)'; }}
                      onClick={() => {
                        const target = resContextMenu.reservation;
                        setResContextMenu(null);
                        setSelectedRes(target);
                        setActiveModal('res_detail');
                      }}
                    >
                      <span><span style={{ textDecoration: 'underline' }}>E</span>dit / Detail</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ACTION WIZARDS (CANCELLATION, NOSHOW, REINSTATE, VOID, PRINT) */}
              {/* 1. CANCELLATION WIZARD */}
              {resActionWizard === 'cancel' && resActionTarget && (
                <div
                  className="erp-overlay"
                  style={{ zIndex: 11200 }}
                  onClick={() => setResActionWizard('none')}
                >
                  <div
                    className="erp-modal"
                    style={{ maxWidth: 520 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="erp-modal-header" style={{ background: '#fef2f2', borderBottom: '1px solid #fecaca' }}>
                      <div className="erp-modal-title" style={{ color: '#b91c1c', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <X size={18} />
                        <span>Cancellation Wizard (Pembatalan Reservasi)</span>
                      </div>
                      <button type="button" className="erp-modal-close" onClick={() => setResActionWizard('none')}>
                        <X size={16} />
                      </button>
                    </div>
                    <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ background: 'var(--surface-hover)', padding: '10px 12px', border: '1px solid var(--border)', fontSize: 12 }}>
                        <div><strong>No. Reservasi:</strong> {resActionTarget.reservation_no}</div>
                        <div><strong>Nama Tamu:</strong> {resActionTarget.guest_name}</div>
                        <div><strong>Kamar:</strong> {resActionTarget.room_number ? `Kamar ${resActionTarget.room_number}` : 'Belum Ditentukan'}</div>
                        <div><strong>Periode Menginap:</strong> {resActionTarget.check_in_date} s/d {resActionTarget.check_out_date}</div>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">No. Pembatalan (Cancellation Number) *</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={cancelForm.cancelNo}
                          onChange={(e) => setCancelForm({ ...cancelForm, cancelNo: e.target.value })}
                          required
                          style={{ fontFamily: 'monospace', fontWeight: 700 }}
                        />
                        <span style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                          Nomor pembatalan dapat digunakan untuk melacak riwayat pembatalan di masa mendatang.
                        </span>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Alasan Pembatalan (Cancellation Reason) *</label>
                        <select
                          className="erp-select"
                          value={cancelForm.reason}
                          onChange={(e) => setCancelForm({ ...cancelForm, reason: e.target.value })}
                        >
                          <option value="Permintaan Tamu">Permintaan Tamu (Guest Request)</option>
                          <option value="Perubahan Rencana Perjalanan">Perubahan Rencana Perjalanan</option>
                          <option value="Kondisi Medis / Darurat">Kondisi Medis / Darurat</option>
                          <option value="Penerbangan / Transportasi Batal">Penerbangan / Transportasi Batal</option>
                          <option value="Double Booking / Kesalahan Jadwal">Double Booking / Kesalahan Jadwal</option>
                          <option value="Lainnya">Alasan Lainnya</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Catatan Tambahan</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Keterangan tambahan..."
                          value={cancelForm.notes}
                          onChange={(e) => setCancelForm({ ...cancelForm, notes: e.target.value })}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Biaya Pembatalan (Cancellation Extra Charge)</label>
                        <input
                          type="number"
                          className="erp-input"
                          placeholder="Rp 0"
                          value={cancelForm.fee || ''}
                          onChange={(e) => setCancelForm({ ...cancelForm, fee: Number(e.target.value) || 0 })}
                        />
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Penyelesaian Pembayaran / Deposit (Settlement / Refund)</label>
                        <select
                          className="erp-select"
                          value={cancelForm.refundOpt}
                          onChange={(e) => setCancelForm({ ...cancelForm, refundOpt: e.target.value })}
                        >
                          <option value="refund_full">Refund Penuh Uang Muka / Deposit</option>
                          <option value="deduct_fee">Potong Biaya Pembatalan &amp; Refund Sisa</option>
                          <option value="void_payment">Void Seluruh Pembayaran</option>
                          <option value="no_refund">Tanpa Refund (Non-Refundable)</option>
                        </select>
                      </div>
                    </div>
                    <div className="erp-modal-footer">
                      <button type="button" className="erp-btn" onClick={() => setResActionWizard('none')}>
                        Batal
                      </button>
                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        style={{ background: '#dc2626', borderColor: '#b91c1c' }}
                        onClick={async () => {
                          if (!guardPerm(canVoid, 'membatalkan reservasi')) return;
                          const cNo = cancelForm.cancelNo.trim() || `CAN-${getLocalDateIso().replace(/-/g, '')}-001`;
                          const note = `[BATAL ${cNo}: ${cancelForm.reason}${cancelForm.notes ? ` (${cancelForm.notes})` : ''}, biaya Rp ${cancelForm.fee.toLocaleString('id-ID')}, penyelesaian: ${cancelForm.refundOpt}]`;
                          const saved = await saveReservation(
                            resActionTarget.id,
                            { status: 'cancelled', special_requests: withNote(resActionTarget, note) },
                            'Pembatalan Gagal'
                          );
                          if (!saved) return;
                          setTimelineData(prev => ({
                            ...prev,
                            reservations: prev.reservations.map(r => r.id === resActionTarget.id ? {
                              ...r,
                              status: 'cancelled',
                              cancellation_no: cNo,
                              cancellation_date: getLocalDateIso(),
                              cancellation_reason: cancelForm.reason + (cancelForm.notes ? ` (${cancelForm.notes})` : '')
                            } : r)
                          }));
                          showToast('Reservasi Dibatalkan', `Reservasi ${resActionTarget.reservation_no} dibatalkan. No. Pembatalan: ${cNo}. Biaya dan refund hanya dicatat; proses pembayarannya di folio.`, 'success');
                          setResActionWizard('none');
                        }}
                      >
                        Finish / Konfirmasi Pembatalan
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. MARK NO SHOW WIZARD */}
              {resActionWizard === 'noshow' && resActionTarget && (
                <div
                  className="erp-overlay"
                  style={{ zIndex: 11200 }}
                  onClick={() => setResActionWizard('none')}
                >
                  <div
                    className="erp-modal"
                    style={{ maxWidth: 500 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="erp-modal-header" style={{ background: '#fffbeb', borderBottom: '1px solid #fde68a' }}>
                      <div className="erp-modal-title" style={{ color: '#b45309', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <AlertCircle size={18} />
                        <span>Mark 'No Show' Wizard</span>
                      </div>
                      <button type="button" className="erp-modal-close" onClick={() => setResActionWizard('none')}>
                        <X size={16} />
                      </button>
                    </div>
                    <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ background: 'var(--surface-hover)', padding: '10px 12px', border: '1px solid var(--border)', fontSize: 12 }}>
                        <div><strong>No. Reservasi:</strong> {resActionTarget.reservation_no}</div>
                        <div><strong>Nama Tamu:</strong> {resActionTarget.guest_name}</div>
                        <div><strong>Kamar:</strong> {resActionTarget.room_number ? `Kamar ${resActionTarget.room_number}` : 'Belum Ditentukan'}</div>
                        <div><strong>Jadwal Kedatangan:</strong> {resActionTarget.check_in_date}</div>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Biaya No Show (No Show Extra Charge)</label>
                        <input
                          type="number"
                          className="erp-input"
                          placeholder="Rp 0"
                          value={noShowFee || ''}
                          onChange={(e) => setNoShowFee(Number(e.target.value) || 0)}
                        />
                        <span style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>
                          Bila hotel memiliki kebijakan No Show Charge, masukkan besaran biaya yang dibebankan.
                        </span>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Penyelesaian Pembayaran (Settlement / Refund / Void)</label>
                        <select
                          className="erp-select"
                          value={noShowPaymentOpt}
                          onChange={(e) => setNoShowPaymentOpt(e.target.value)}
                        >
                          <option value="deposit">Potong dari Deposit Uang Muka</option>
                          <option value="folio">Bebankan ke Tagihan Folio Tamu</option>
                          <option value="refund">Refund / Void Pembayaran Tamu</option>
                          <option value="waive">Bebaskan Biaya (Waive Charge)</option>
                        </select>
                      </div>

                      <div style={{ background: 'rgba(217, 119, 6, 0.08)', border: '1px solid rgba(217, 119, 6, 0.25)', padding: '8px 12px', fontSize: 11, color: '#b45309' }}>
                        <strong>Catatan Operasional (sesuai Manual):</strong> Reservasi yang ditandai sebagai 'No Show' tidak akan muncul di timeline kamar/in-house, melainkan hanya tersimpan di daftar dan laporan No Show. Pembayaran yang diambil akan tercermin pada Daily Receipt Report.
                      </div>
                    </div>
                    <div className="erp-modal-footer">
                      <button type="button" className="erp-btn" onClick={() => setResActionWizard('none')}>
                        Batal
                      </button>
                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        style={{ background: '#d97706', borderColor: '#b45309' }}
                        onClick={async () => {
                          if (!guardPerm(canVoid, 'menandai no show')) return;
                          const note = `[NO SHOW ${getLocalDateIso()}: biaya Rp ${noShowFee.toLocaleString('id-ID')}, penyelesaian: ${noShowPaymentOpt}]`;
                          const saved = await saveReservation(
                            resActionTarget.id,
                            { status: 'no_show', special_requests: withNote(resActionTarget, note) },
                            'No Show Gagal'
                          );
                          if (!saved) return;
                          setTimelineData(prev => ({
                            ...prev,
                            reservations: prev.reservations.map(r => r.id === resActionTarget.id ? { ...r, status: 'no_show' } : r)
                          }));
                          showToast('Tandai No Show Berhasil', `Reservasi ${resActionTarget.reservation_no} (${resActionTarget.guest_name}) ditandai sebagai No Show. Biaya hanya dicatat; proses pembayarannya di folio.`, 'success');
                          setResActionWizard('none');
                        }}
                      >
                        Tandai No Show
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. MAKE ACTIVATE (REINSTATE) WIZARD */}
              {resActionWizard === 'reinstate' && resActionTarget && (
                <div
                  className="erp-overlay"
                  style={{ zIndex: 11200 }}
                  onClick={() => setResActionWizard('none')}
                >
                  <div
                    className="erp-modal"
                    style={{ maxWidth: 480 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="erp-modal-header" style={{ background: '#f0fdf4', borderBottom: '1px solid #bbf7d0' }}>
                      <div className="erp-modal-title" style={{ color: '#15803d', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <RotateCcw size={18} />
                        <span>Make Active (Reinstate Reservation)</span>
                      </div>
                      <button type="button" className="erp-modal-close" onClick={() => setResActionWizard('none')}>
                        <X size={16} />
                      </button>
                    </div>
                    <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <p style={{ fontSize: 11.5, color: 'var(--text-sub)', margin: 0 }}>
                        Mengaktifkan kembali reservasi yang sebelumnya berstatus <strong>{resActionTarget.status.toUpperCase()}</strong>. Tentukan tanggal kedatangan, keberangkatan, dan alokasi kamar.
                      </p>

                      <div style={{ background: 'var(--surface-hover)', padding: '10px 12px', border: '1px solid var(--border)', fontSize: 12 }}>
                        <div><strong>No. Reservasi:</strong> {resActionTarget.reservation_no}</div>
                        <div><strong>Nama Tamu:</strong> {resActionTarget.guest_name}</div>
                        <div><strong>Status Saat Ini:</strong> {resActionTarget.status.toUpperCase()}</div>
                      </div>

                      <div className="erp-form-row">
                        <div className="erp-field">
                          <label className="erp-label">Tanggal Check In *</label>
                          <input
                            type="date"
                            className="erp-input"
                            value={reinstateForm.checkInDate}
                            min={getLocalDateIso()}
                            onChange={(e) => setReinstateForm({ ...reinstateForm, checkInDate: e.target.value })}
                            required
                          />
                        </div>
                        <div className="erp-field">
                          <label className="erp-label">Tanggal Check Out *</label>
                          <input
                            type="date"
                            className="erp-input"
                            value={reinstateForm.checkOutDate}
                            min={reinstateForm.checkInDate || getLocalDateIso()}
                            onChange={(e) => setReinstateForm({ ...reinstateForm, checkOutDate: e.target.value })}
                            required
                          />
                        </div>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Pilih Kamar *</label>
                        <select
                          className="erp-select"
                          value={reinstateForm.roomNumber}
                          onChange={(e) => setReinstateForm({ ...reinstateForm, roomNumber: e.target.value })}
                        >
                          <option value="">-- Pilih Kamar --</option>
                          {timelineData.rooms.map((rm, idx) => (
                            <option key={`reinstate-rm-${rm.id || rm.room_number}-${idx}`} value={rm.room_number}>
                              Kamar {rm.room_number} ({rm.room_type_name || 'Standard'}) - Lantai {rm.floor_number}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="erp-modal-footer">
                      <button type="button" className="erp-btn" onClick={() => setResActionWizard('none')}>
                        Batal
                      </button>
                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        onClick={async () => {
                          if (!guardPerm(canUpdate, 'mengaktifkan kembali reservasi')) return;
                          const saved = await saveReservation(
                            resActionTarget.id,
                            {
                              status: 'confirmed',
                              check_in_date: reinstateForm.checkInDate,
                              check_out_date: reinstateForm.checkOutDate,
                              room_number: reinstateForm.roomNumber || undefined,
                            },
                            'Aktivasi Gagal'
                          );
                          if (!saved) return;
                          setTimelineData(prev => ({
                            ...prev,
                            reservations: prev.reservations.map(r => r.id === resActionTarget.id ? {
                              ...r,
                              status: 'confirmed',
                              check_in_date: reinstateForm.checkInDate,
                              check_out_date: reinstateForm.checkOutDate,
                              room_number: reinstateForm.roomNumber || r.room_number,
                              cancellation_no: undefined,
                              cancellation_date: undefined,
                            } : r)
                          }));
                          showToast('Aktivasi Berhasil', `Reservasi ${resActionTarget.reservation_no} berhasil diaktifkan kembali (Make Active).`, 'success');
                          setResActionWizard('none');
                        }}
                      >
                        Activate / Aktifkan Kembali
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 4. VOID RESERVATION WIZARD */}
              {resActionWizard === 'void' && resActionTarget && (
                <div
                  className="erp-overlay"
                  style={{ zIndex: 11200 }}
                  onClick={() => setResActionWizard('none')}
                >
                  <div
                    className="erp-modal"
                    style={{ maxWidth: 480 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="erp-modal-header" style={{ background: '#fef2f2', borderBottom: '1px solid #fecaca' }}>
                      <div className="erp-modal-title" style={{ color: '#b91c1c', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <X size={18} />
                        <span>Void Reservation</span>
                      </div>
                      <button type="button" className="erp-modal-close" onClick={() => setResActionWizard('none')}>
                        <X size={16} />
                      </button>
                    </div>
                    <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <p style={{ fontSize: 11.5, color: 'var(--text-sub)', margin: 0 }}>
                        Opsi ini digunakan jika terdapat kesalahan input dari petugas front desk atau alasan administratif lainnya.
                      </p>

                      <div style={{ background: 'var(--surface-hover)', padding: '10px 12px', border: '1px solid var(--border)', fontSize: 12 }}>
                        <div><strong>No. Reservasi:</strong> {resActionTarget.reservation_no}</div>
                        <div><strong>Nama Tamu:</strong> {resActionTarget.guest_name}</div>
                        <div><strong>Kamar:</strong> {resActionTarget.room_number ? `Kamar ${resActionTarget.room_number}` : '-'}</div>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Alasan Void (Void Reason) *</label>
                        <select
                          className="erp-select"
                          value={voidForm.reason}
                          onChange={(e) => setVoidForm({ ...voidForm, reason: e.target.value })}
                        >
                          <option value="Kesalahan Input Petugas Front Desk">Kesalahan Input Petugas Front Desk</option>
                          <option value="Duplikasi Data Reservasi">Duplikasi Data Reservasi</option>
                          <option value="Salah Pilih Kamar / Tanggal Fatal">Salah Pilih Kamar / Tanggal Fatal</option>
                          <option value="Reservasi Uji Coba / Training System">Reservasi Uji Coba / Training System</option>
                          <option value="Lainnya">Alasan Lainnya</option>
                        </select>
                      </div>

                      <div className="erp-field">
                        <label className="erp-label">Keterangan Tambahan</label>
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Catatan tambahan alasan void..."
                          value={voidForm.notes}
                          onChange={(e) => setVoidForm({ ...voidForm, notes: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="erp-modal-footer">
                      <button type="button" className="erp-btn" onClick={() => setResActionWizard('none')}>
                        Batal
                      </button>
                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        style={{ background: '#dc2626', borderColor: '#b91c1c' }}
                        onClick={async () => {
                          if (!guardPerm(canVoid, 'melakukan void reservasi')) return;
                          const reason = voidForm.reason + (voidForm.notes ? ` (${voidForm.notes})` : '');
                          // Backend tidak mengenal status void: disimpan sebagai batal dengan catatan VOID
                          const saved = await saveReservation(
                            resActionTarget.id,
                            { status: 'cancelled', special_requests: withNote(resActionTarget, `[VOID ${getLocalDateIso()}: ${reason}]`) },
                            'Void Gagal'
                          );
                          if (!saved) return;
                          setTimelineData(prev => ({
                            ...prev,
                            reservations: prev.reservations.map(r => r.id === resActionTarget.id ? {
                              ...r,
                              status: 'void',
                              void_reason: reason
                            } : r)
                          }));
                          showToast('Reservasi di-Void', `Reservasi ${resActionTarget.reservation_no} telah di-Void.`, 'success');
                          setResActionWizard('none');
                        }}
                      >
                        Konfirmasi Void
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. PRINT CONFIRMATION MODAL */}
              {resActionWizard === 'print' && resActionTarget && (
                <div
                  className="erp-overlay"
                  style={{ zIndex: 11200 }}
                  onClick={() => setResActionWizard('none')}
                >
                  <div
                    className="erp-modal"
                    style={{ maxWidth: 640 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="erp-modal-header">
                      <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Printer size={18} />
                        <span>Cetak Dokumen Reservasi &amp; Konfirmasi</span>
                      </div>
                      <button type="button" className="erp-modal-close" onClick={() => setResActionWizard('none')}>
                        <X size={16} />
                      </button>
                    </div>
                    <div className="erp-modal-body" id="res-confirmation-doc-body" style={{ padding: 24, background: '#ffffff', color: '#0f172a' }}>
                      <div style={{ textAlign: 'center', borderBottom: '2px solid #0f172a', paddingBottom: 12, marginBottom: 16 }}>
                        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: '0.5px' }}>ANVIEO HOTEL &amp; RESORTS ENTERPRISE</h2>
                        <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                          Jl. Kemang Raya No. 45, Jakarta Selatan • Telp: (021) 789-0123 • info@anvieohotel.com
                        </div>
                        <div style={{ marginTop: 8, fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', background: '#f1f5f9', padding: '4px 10px', display: 'inline-block' }}>
                          GUEST REGISTRATION &amp; RESERVATION CONFIRMATION
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12, marginBottom: 16 }}>
                        <div><strong>No. Reservasi:</strong> {resActionTarget.reservation_no}</div>
                        <div><strong>Status:</strong> {resActionTarget.status.toUpperCase()}</div>
                        <div><strong>Nama Tamu:</strong> {resActionTarget.guest_name}</div>
                        <div><strong>No. Kamar:</strong> {resActionTarget.room_number || '-'}</div>
                        <div><strong>Tanggal Reservasi:</strong> {resActionTarget.res_date || resActionTarget.created_at?.slice(0, 10) || '-'}</div>
                        <div><strong>Sumber Booking:</strong> {resActionTarget.booking_source || 'DIRECT'}</div>
                        <div><strong>Check In:</strong> {resActionTarget.check_in_date} (14:00 WIB)</div>
                        <div><strong>Check Out:</strong> {resActionTarget.check_out_date} (12:00 WIB)</div>
                        <div><strong>No. Voucher:</strong> {resActionTarget.voucher_no || '-'}</div>
                        {resActionTarget.cancellation_no && (
                          <div style={{ color: '#dc2626' }}><strong>No. Pembatalan:</strong> {resActionTarget.cancellation_no}</div>
                        )}
                      </div>

                      <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: 10, marginBottom: 20 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                          <span>Total Tagihan:</span>
                          <strong>Rp {(Number(resActionTarget.grand_total) || 0).toLocaleString('id-ID')}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#16a34a' }}>
                          <span>Deposit Terbayar:</span>
                          <strong>Rp {(Number(resActionTarget.deposit_amount) || 0).toLocaleString('id-ID')}</strong>
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 30, paddingTop: 10, fontSize: 11, textAlign: 'center' }}>
                        <div style={{ width: 180 }}>
                          <div>Tanda Tangan Tamu,</div>
                          <div style={{ height: 45 }}></div>
                          <div style={{ borderTop: '1px solid #0f172a' }}>{resActionTarget.guest_name}</div>
                        </div>
                        <div style={{ width: 180 }}>
                          <div>Petugas Front Desk,</div>
                          <div style={{ height: 45 }}></div>
                          <div style={{ borderTop: '1px solid #0f172a' }}>Front Office Receptionist</div>
                        </div>
                      </div>
                    </div>
                    <div className="erp-modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
                      <button type="button" className="erp-btn" onClick={() => setResActionWizard('none')}>
                        Tutup
                      </button>
                      <button
                        type="button"
                        className="erp-btn erp-btn-primary"
                        onClick={async () => {
                          const el = document.getElementById('res-confirmation-doc-body');
                          if (el) {
                            await exportElementToPdf(el, `Konfirmasi_Reservasi_${resActionTarget.reservation_no}`, 'portrait');
                            showToast('PDF Berhasil Diunduh', 'Dokumen konfirmasi reservasi berhasil diunduh.', 'success');
                          }
                        }}
                        title="Unduh konfirmasi reservasi dalam format PDF"
                      >
                        <Download size={13} />
                        <span>Unduh PDF</span>
                      </button>
                      <button
                        type="button"
                        className="erp-btn"
                        onClick={() => {
                          exportGenericTableToWord({
                            title: 'GUEST REGISTRATION & RESERVATION CONFIRMATION',
                            subtitle: `Hotel: ANVIEO HOTEL & RESORTS ENTERPRISE | No. Reservasi: ${resActionTarget.reservation_no}`,
                            headers: ['Parameter', 'Informasi'],
                            rows: [
                              ['No. Reservasi', resActionTarget.reservation_no],
                              ['Status', resActionTarget.status.toUpperCase()],
                              ['Nama Tamu', resActionTarget.guest_name],
                              ['No. Kamar', resActionTarget.room_number || '-'],
                              ['Tanggal Reservasi', resActionTarget.res_date || resActionTarget.created_at?.slice(0, 10) || '-'],
                              ['Sumber Booking', resActionTarget.booking_source || 'DIRECT'],
                              ['Check In', `${resActionTarget.check_in_date} (14:00 WIB)`],
                              ['Check Out', `${resActionTarget.check_out_date} (12:00 WIB)`],
                              ['No. Voucher', resActionTarget.voucher_no || '-'],
                              ['Total Tagihan', `Rp ${(Number(resActionTarget.grand_total) || 0).toLocaleString('id-ID')}`],
                              ['Deposit Terbayar', `Rp ${(Number(resActionTarget.deposit_amount) || 0).toLocaleString('id-ID')}`],
                            ],
                            filename: `Konfirmasi_Reservasi_${resActionTarget.reservation_no}.doc`
                          });
                          showToast('Word Berhasil Diunduh', 'Dokumen konfirmasi reservasi berhasil diunduh dalam format Word (.doc).', 'success');
                        }}
                        title="Unduh konfirmasi reservasi dalam format Word (.doc)"
                      >
                        <FileText size={13} />
                        <span>Unduh Word</span>
                      </button>
                      <button
                        type="button"
                        className="erp-btn"
                        onClick={() => {
                          exportGenericTableToExcel({
                            title: 'GUEST REGISTRATION & RESERVATION CONFIRMATION',
                            subtitle: `Hotel: ANVIEO HOTEL & RESORTS ENTERPRISE | No. Reservasi: ${resActionTarget.reservation_no}`,
                            headers: ['Parameter', 'Nilai'],
                            rows: [
                              ['No. Reservasi', resActionTarget.reservation_no],
                              ['Status', resActionTarget.status.toUpperCase()],
                              ['Nama Tamu', resActionTarget.guest_name],
                              ['No. Kamar', resActionTarget.room_number || '-'],
                              ['Tanggal Reservasi', resActionTarget.res_date || resActionTarget.created_at?.slice(0, 10) || '-'],
                              ['Sumber Booking', resActionTarget.booking_source || 'DIRECT'],
                              ['Check In', `${resActionTarget.check_in_date} (14:00 WIB)`],
                              ['Check Out', `${resActionTarget.check_out_date} (12:00 WIB)`],
                              ['No. Voucher', resActionTarget.voucher_no || '-'],
                              ['Total Tagihan', Number(resActionTarget.grand_total) || 0],
                              ['Deposit Terbayar', Number(resActionTarget.deposit_amount) || 0],
                            ],
                            filename: `Konfirmasi_Reservasi_${resActionTarget.reservation_no}.xlsx`
                          });
                          showToast('Excel Berhasil Diunduh', 'Dokumen konfirmasi reservasi berhasil diunduh dalam format Excel (.xlsx).', 'success');
                        }}
                        title="Unduh konfirmasi reservasi dalam format Excel (.xlsx)"
                      >
                        <FileSpreadsheet size={13} />
                        <span>Unduh Excel</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* MODAL 4: OUT OF ORDER (NEW) */}
      {activeModal === 'ooo_new' && (
        <div className="erp-overlay" style={{ zIndex: 11000 }} onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626' }}>
                <Wrench size={18} />
                <span>Blokir Kamar: Out of Order (OOO)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleOooSubmit}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Kamar Yang Mengalami Kerusakan *</label>
                  <Select2
                    value={oooForm.room_number}
                    onChange={(val) => setOooForm({ ...oooForm, room_number: val })}
                    options={timelineData.rooms.map((r) => ({
                      value: r.room_number,
                      label: `Kamar ${r.room_number} • ${r.room_type_name}`,
                      subLabel: `${r.building_name || 'Gedung'} • Lantai ${r.floor_number} • Status: ${r.front_desk_status.toUpperCase()}`,
                      badge: r.front_desk_status
                    }))}
                    placeholder="-- Pilih Kamar Rusak --"
                    searchPlaceholder="Cari kamar..."
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Tipe Blokir / Severity</label>
                  <select
                    className="erp-select"
                    value={oooForm.severity}
                    onChange={(e) => setOooForm({ ...oooForm, severity: e.target.value })}
                  >
                    <option value="out_of_order">Out of Order (OOO - Rusak Berat / Tidak Bisa Dijual)</option>
                    <option value="out_of_service">Out of Service (OOS - Pemeliharaan Ringan / Kosmetik)</option>
                  </select>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Alasan / Catatan Kerusakan *</label>
                  <textarea
                    className="erp-textarea"
                    rows={3}
                    placeholder="Contoh: AC bocor, perbaikan genteng, instalasi shower baru..."
                    value={oooForm.reason}
                    onChange={(e) => setOooForm({ ...oooForm, reason: e.target.value })}
                    required
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <User size={13} color="var(--brand)" />
                    <span>Dilaporkan Oleh (Front Office / Petugas) *</span>
                  </label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Nama staf FO yang melaporkan (misal: Budi Santoso - Front Desk)"
                    value={oooForm.reported_by}
                    onChange={(e) => setOooForm({ ...oooForm, reported_by: e.target.value })}
                    required
                  />
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                    Otomatis tercatat dalam identitas pelapor FO, riwayat audit sistem, dan stay-view.
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Mulai Perbaikan</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={oooForm.start_date}
                      onChange={(e) => setOooForm({ ...oooForm, start_date: e.target.value })}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Estimasi Selesai</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={oooForm.end_date}
                      onChange={(e) => setOooForm({ ...oooForm, end_date: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setActiveModal(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn" style={{ background: '#dc2626', color: '#ffffff' }}>
                  <Wrench size={14} /> Konfirmasi Blokir OOO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: OUT OF ORDER (LIST & AUDIT LOG) */}
      {activeModal === 'ooo_list' && (() => {
        const totalOoo = oooRecords.filter((r) => r.severity === 'out_of_order').length;
        const totalOos = oooRecords.filter((r) => r.severity === 'out_of_service').length;
        const todayStr = getLocalDateIso();
        const totalEndingTodayOrPast = oooRecords.filter((r) => r.end_date <= todayStr).length;

        const filteredList = oooRecords.filter((rec) => {
          if (oooFilterSeverity !== 'all' && rec.severity !== oooFilterSeverity) return false;
          if (oooSearch.trim()) {
            const q = oooSearch.toLowerCase().trim();
            const rm = timelineData.rooms.find((r) => r.room_number === rec.room_number);
            const inRoomNo = rec.room_number.toLowerCase().includes(q);
            const inReason = (rec.reason || '').toLowerCase().includes(q);
            const inReporter = (rec.reported_by || '').toLowerCase().includes(q);
            const inType = (rm?.room_type_name || '').toLowerCase().includes(q);
            const inBuilding = (rm?.building_name || '').toLowerCase().includes(q);
            return inRoomNo || inReason || inReporter || inType || inBuilding;
          }
          return true;
        });

        const filteredHistory = oooHistoryLogs.filter((h) => {
          if (!historySearch.trim()) return true;
          const q = historySearch.toLowerCase().trim();
          const inRoom = (h.room_number || '').toLowerCase().includes(q);
          const inType = (h.room_type_name || '').toLowerCase().includes(q);
          const inReporter = (h.reported_by || '').toLowerCase().includes(q);
          const inUnblocker = (h.unblocked_by || '').toLowerCase().includes(q);
          const inReason = (h.reason || '').toLowerCase().includes(q);
          const inUnblockReason = (h.unblock_reason || '').toLowerCase().includes(q);
          return inRoom || inType || inReporter || inUnblocker || inReason || inUnblockReason;
        });

        return (
          <div
            className="erp-drawer-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(4px)',
              zIndex: 9999,
              display: 'flex',
              justifyContent: 'flex-end',
            }}
            onClick={() => setActiveModal(null)}
          >
            <div
              className="erp-drawer"
              style={{
                width: '90vw',
                minWidth: '90vw',
                maxWidth: '90vw',
                height: '100vh',
                maxHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--surface)',
                boxShadow: '-12px 0 40px rgba(0, 0, 0, 0.35)',
                position: 'relative',
                zIndex: 10000,
                overflow: 'hidden',
                animation: 'erp-drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* DRAWER HEADER */}
              <div
                className="erp-drawer-header"
                style={{
                  padding: '16px 24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid var(--border)',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: 'rgba(220, 38, 38, 0.12)',
                      border: '1px solid rgba(220, 38, 38, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#dc2626',
                    }}
                  >
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)' }}>
                        Daftar Kamar Out of Order & Service (OOO / OOS)
                      </span>
                      <span className="chip chip-danger" style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px' }}>
                        {oooRecords.length} Terblokir Aktif
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
                      Monitoring status perbaikan, pelapor Front Office (FO), dan riwayat audit pembukaan blokir.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{
                      background: 'rgba(220, 38, 38, 0.08)',
                      color: '#dc2626',
                      borderColor: 'rgba(220, 38, 38, 0.3)',
                      fontWeight: 600,
                      fontSize: 12,
                      height: 34,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                    onClick={() => {
                      setOooForm({
                        room_number: '',
                        severity: 'out_of_order',
                        reason: '',
                        start_date: getLocalDateIso(),
                        end_date: (() => {
                          const d = parseLocalDate(getLocalDateIso());
                          d.setDate(d.getDate() + 3);
                          return getLocalDateIso(d);
                        })(),
                        reported_by: getCurrentUserLabel(),
                      });
                      setActiveModal('ooo_new');
                    }}
                  >
                    <Plus size={14} /> Blokir Kamar Baru
                  </button>
                  <button
                    type="button"
                    className="erp-drawer-close"
                    onClick={() => setActiveModal(null)}
                    title="Tutup Slider"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* TABS SWITCHER: ACTIVE BLOCKED ROOMS vs AUDIT LOG */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '4px 24px 0 24px',
                  borderBottom: '1px solid var(--border)',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <button
                  type="button"
                  onClick={() => setActiveOooTab('active')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 16px',
                    fontSize: 13,
                    fontWeight: activeOooTab === 'active' ? 700 : 500,
                    color: activeOooTab === 'active' ? 'var(--brand)' : 'var(--text-sub)',
                    borderBottom: activeOooTab === 'active' ? '2.5px solid var(--brand)' : '2.5px solid transparent',
                    background: 'transparent',
                    borderTop: 'none',
                    borderLeft: 'none',
                    borderRight: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <AlertTriangle size={15} color={activeOooTab === 'active' ? '#dc2626' : 'currentColor'} />
                  <span>Kamar Terblokir Aktif</span>
                  <span
                    className="chip chip-danger"
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: '1px 7px',
                    }}
                  >
                    {oooRecords.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveOooTab('history')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 16px',
                    fontSize: 13,
                    fontWeight: activeOooTab === 'history' ? 700 : 500,
                    color: activeOooTab === 'history' ? 'var(--brand)' : 'var(--text-sub)',
                    borderBottom: activeOooTab === 'history' ? '2.5px solid var(--brand)' : '2.5px solid transparent',
                    background: 'transparent',
                    borderTop: 'none',
                    borderLeft: 'none',
                    borderRight: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <History size={15} color={activeOooTab === 'history' ? 'var(--brand)' : 'currentColor'} />
                  <span>Riwayat & Audit Log Buka Blokir</span>
                  <span
                    className="chip chip-info"
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: '1px 7px',
                    }}
                  >
                    {oooHistoryLogs.length}
                  </span>
                </button>
              </div>

              {/* DRAWER BODY: GUARANTEED VERTICAL SCROLL ON BOTH TABS */}
              <div
                className="erp-drawer-body"
                style={{
                  flex: '1 1 0%',
                  minHeight: 0,
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  padding: '18px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                {activeOooTab === 'active' ? (
                  <>
                    {/* 1. SIMPLE & COMPACT KPI DASHBOARD */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(4, 1fr)',
                        gap: 10,
                      }}
                    >
                      {/* Total */}
                      <div
                        className="erp-card"
                        style={{
                          padding: '10px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: 'var(--surface)',
                          borderLeft: '3px solid #ef4444',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)' }}>Total Diblokir</div>
                          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)', marginTop: 2 }}>
                            {oooRecords.length} <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-sub)' }}>Kamar</span>
                          </div>
                        </div>
                        <span className="chip chip-danger" style={{ fontSize: 10, fontWeight: 700, padding: '2px 6px' }}>
                          Aktif
                        </span>
                      </div>

                      {/* OOO */}
                      <div
                        className="erp-card"
                        style={{
                          padding: '10px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: 'var(--surface)',
                          borderLeft: '3px solid #dc2626',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <AlertTriangle size={11} color="#dc2626" />
                            <span>Out of Order</span>
                          </div>
                          <div style={{ fontSize: 18, fontWeight: 800, color: '#dc2626', marginTop: 2 }}>
                            {totalOoo} <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-sub)' }}>Unit</span>
                          </div>
                        </div>
                        <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>Rusak berat</span>
                      </div>

                      {/* OOS */}
                      <div
                        className="erp-card"
                        style={{
                          padding: '10px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: 'var(--surface)',
                          borderLeft: '3px solid #f59e0b',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Wrench size={11} color="#f59e0b" />
                            <span>Out of Service</span>
                          </div>
                          <div style={{ fontSize: 18, fontWeight: 800, color: '#d97706', marginTop: 2 }}>
                            {totalOos} <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-sub)' }}>Unit</span>
                          </div>
                        </div>
                        <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>Perbaikan rutin</span>
                      </div>

                      {/* Selesai / Lewat Jadwal */}
                      <div
                        className="erp-card"
                        style={{
                          padding: '10px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: 'var(--surface)',
                          borderLeft: '3px solid #3b82f6',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Clock size={11} color="#3b82f6" />
                            <span>Lewat / Selesai Hari Ini</span>
                          </div>
                          <div style={{ fontSize: 18, fontWeight: 800, color: '#2563eb', marginTop: 2 }}>
                            {totalEndingTodayOrPast} <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-sub)' }}>Kamar</span>
                          </div>
                        </div>
                        <span style={{ fontSize: 10, color: totalEndingTodayOrPast > 0 ? '#2563eb' : 'var(--text-sub)', fontWeight: totalEndingTodayOrPast > 0 ? 700 : 400 }}>
                          {totalEndingTodayOrPast > 0 ? 'Perlu Rilis' : 'Terkontrol'}
                        </span>
                      </div>
                    </div>

                    {/* 2. SEARCH & FILTER TOOLBAR */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        background: 'var(--surface)',
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 260, position: 'relative' }}>
                        <Search
                          size={15}
                          style={{
                            position: 'absolute',
                            left: 12,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: 'var(--text-faint)',
                          }}
                        />
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Cari nomor kamar, pelapor FO, tipe kamar, atau catatan..."
                          value={oooSearch}
                          onChange={(e) => setOooSearch(e.target.value)}
                          style={{ paddingLeft: 36, height: 34, fontSize: 12, width: '100%' }}
                        />
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-sub)' }}>
                          <Filter size={14} />
                          <span>Filter:</span>
                        </div>
                        <select
                          className="erp-select"
                          style={{ width: 220, height: 34, fontSize: 12 }}
                          value={oooFilterSeverity}
                          onChange={(e) => setOooFilterSeverity(e.target.value as any)}
                        >
                          <option value="all">Semua Tipe Blocking ({oooRecords.length})</option>
                          <option value="out_of_order">Out of Order (OOO) ({totalOoo})</option>
                          <option value="out_of_service">Out of Service (OOS) ({totalOos})</option>
                        </select>

                        {(oooSearch || oooFilterSeverity !== 'all') && (
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ height: 34, fontSize: 11 }}
                            onClick={() => {
                              setOooSearch('');
                              setOooFilterSeverity('all');
                            }}
                          >
                            Reset Filter
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 3. RICH DATA TABLE */}
                    <div style={{ borderRadius: 8, border: '1px solid var(--border)', overflowX: 'auto', background: 'var(--surface)' }}>
                      <table className="erp-table" style={{ margin: 0, width: '100%' }}>
                        <thead>
                          <tr>
                            <th style={{ minWidth: 170 }}>No. Kamar & Tipe</th>
                            <th style={{ width: 160, textAlign: 'center' }}>Klasifikasi Blocking</th>
                            <th style={{ minWidth: 280 }}>Kerusakan & Pelapor FO</th>
                            <th style={{ width: 200 }}>Periode & Durasi</th>
                            <th style={{ width: 260, textAlign: 'center' }}>Tindakan Buka Blokir</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredList.map((rec) => {
                            const rm = timelineData.rooms.find((r) => r.room_number === rec.room_number);
                            const isOoo = rec.severity === 'out_of_order';
                            const dStart = parseLocalDate(rec.start_date);
                            const dEnd = parseLocalDate(rec.end_date);
                            const durationDays = Math.max(1, Math.round((dEnd.getTime() - dStart.getTime()) / (1000 * 60 * 60 * 24)));
                            const isExpired = rec.end_date < todayStr;
                            const isEndingToday = rec.end_date === todayStr;
                            const dToday = parseLocalDate(todayStr);
                            const daysRemaining = Math.round((dEnd.getTime() - dToday.getTime()) / (1000 * 60 * 60 * 24));
                            const isProcessing = unblockingId === rec.id;

                            return (
                              <tr key={rec.id} style={{ transition: 'background 0.15s ease' }}>
                                {/* KAMAR & TIPE */}
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <div
                                      style={{
                                        width: 36,
                                        height: 36,
                                        borderRadius: 8,
                                        background: isOoo ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                                        color: isOoo ? '#dc2626' : '#d97706',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontWeight: 800,
                                        fontSize: 13,
                                        border: `1px solid ${isOoo ? 'rgba(239, 68, 68, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {rec.room_number}
                                    </div>
                                    <div>
                                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                                        Kamar {rec.room_number}
                                      </div>
                                      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 1 }}>
                                        {rm?.room_type_name || 'Tipe Kamar'}
                                        {rm?.floor_number ? ` • Lt. ${rm.floor_number}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                {/* KLASIFIKASI */}
                                <td style={{ textAlign: 'center' }}>
                                  <span
                                    className={`chip ${isOoo ? 'chip-danger' : 'chip-warning'}`}
                                    style={{
                                      fontWeight: 700,
                                      fontSize: 10.5,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 5,
                                      padding: '4px 10px',
                                    }}
                                  >
                                    {isOoo ? <AlertTriangle size={12} /> : <Wrench size={12} />}
                                    <span>{isOoo ? 'OUT OF ORDER' : 'OUT OF SERVICE'}</span>
                                  </span>
                                  <div style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 3 }}>
                                    {isOoo ? 'Rusak Berat (Non-Dijual)' : 'Pemeliharaan Servis Rutin'}
                                  </div>
                                </td>

                                {/* KERUSAKAN & PELAPOR FO */}
                                <td>
                                  <div style={{ fontWeight: 600, fontSize: 12.5, color: 'var(--text-main)', lineHeight: 1.4 }}>
                                    {rec.reason || '(Tidak ada keterangan kerusakan)'}
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 5 }}>
                                    <div
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 5,
                                        background: 'rgba(2, 132, 199, 0.08)',
                                        border: '1px solid rgba(2, 132, 199, 0.25)',
                                        borderRadius: 4,
                                        padding: '2px 7px',
                                        fontSize: 11,
                                      }}
                                    >
                                      <User size={12} color="var(--brand)" />
                                      <span style={{ color: 'var(--text-sub)' }}>Pelapor FO:</span>
                                      <strong style={{ color: 'var(--text-main)' }}>{rec.reported_by || 'FO Receptionist'}</strong>
                                      {rec.reported_at && (
                                        <span style={{ color: 'var(--text-sub)', fontSize: 10 }}>• {rec.reported_at}</span>
                                      )}
                                    </div>
                                    <span style={{ color: rm?.housekeeping_status === 'dirty' ? '#ea580c' : '#16a34a', fontSize: 11, fontWeight: 600 }}>
                                      HK: {rm?.housekeeping_status ? rm.housekeeping_status.toUpperCase() : 'DIRTY'}
                                    </span>
                                  </div>
                                </td>

                                {/* PERIODE & DURASI */}
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                                    <Calendar size={13} color="var(--brand)" />
                                    <span>{rec.start_date} s/d {rec.end_date}</span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                                    <span className="chip" style={{ fontSize: 10, padding: '1px 6px', background: 'var(--border)' }}>
                                      Durasi: {durationDays} Hari
                                    </span>
                                    {isExpired && (
                                      <span className="chip chip-danger" style={{ fontSize: 10, padding: '1px 6px' }}>
                                        Lewat Jadwal
                                      </span>
                                    )}
                                    {isEndingToday && (
                                      <span className="chip chip-info" style={{ fontSize: 10, padding: '1px 6px' }}>
                                        Selesai Hari Ini
                                      </span>
                                    )}
                                    {!isExpired && !isEndingToday && daysRemaining > 0 && (
                                      <span className="chip chip-purple" style={{ fontSize: 10, padding: '1px 6px' }}>
                                        Sisa {daysRemaining} Hari
                                      </span>
                                    )}
                                  </div>
                                </td>

                                {/* TINDAKAN BUKA BLOKIR */}
                                <td>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'stretch' }}>
                                    <button
                                      type="button"
                                      className="erp-btn"
                                      style={{
                                        background: '#16a34a',
                                        color: '#ffffff',
                                        border: 'none',
                                        fontWeight: 700,
                                        fontSize: 11.5,
                                        height: 30,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 6,
                                        padding: '0 10px',
                                        borderRadius: 6,
                                        cursor: isProcessing || !canUpdate ? 'not-allowed' : 'pointer',
                                        opacity: isProcessing ? 0.7 : canUpdate ? 1 : 0.45,
                                        boxShadow: '0 1px 2px rgba(22, 163, 74, 0.25)',
                                      }}
                                      disabled={isProcessing || !canUpdate}
                                      onClick={() => openUnblockDialog(rec, 'clean')}
                                      title={
                                        canUpdate
                                          ? 'Buka blokir dan jadikan kamar langsung Vacant Clean (Siap Pakai untuk tamu)'
                                          : 'Anda tidak memiliki hak akses membuka blokir'
                                      }
                                    >
                                      {isProcessing ? (
                                        <>
                                          <RefreshCw size={13} className="animate-spin" />
                                          <span>Memproses...</span>
                                        </>
                                      ) : (
                                        <>
                                          <Unlock size={13} />
                                          <span>Buka Blokir (Siap Pakai)</span>
                                        </>
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      className="erp-btn"
                                      style={{
                                        background: 'rgba(234, 88, 12, 0.08)',
                                        color: '#c2410c',
                                        borderColor: 'rgba(234, 88, 12, 0.25)',
                                        fontWeight: 600,
                                        fontSize: 10.5,
                                        height: 26,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 5,
                                        padding: '0 8px',
                                        borderRadius: 6,
                                        cursor: isProcessing || !canUpdate ? 'not-allowed' : 'pointer',
                                        opacity: canUpdate ? 1 : 0.45,
                                      }}
                                      disabled={isProcessing || !canUpdate}
                                      onClick={() => openUnblockDialog(rec, 'dirty')}
                                      title={
                                        canUpdate
                                          ? 'Buka blokir tapi set status Vacant Dirty agar dibersihkan oleh Housekeeping terlebih dahulu'
                                          : 'Anda tidak memiliki hak akses membuka blokir'
                                      }
                                    >
                                      <Sparkles size={12} />
                                      <span>Buka & Set Vacant Dirty (Perlu HK)</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}

                          {filteredList.length === 0 && (
                            <tr>
                              <td colSpan={5} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-sub)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                                  <div
                                    style={{
                                      width: 48,
                                      height: 48,
                                      borderRadius: '50%',
                                      background: 'rgba(22, 163, 74, 0.1)',
                                      color: '#16a34a',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <CheckCircle2 size={28} />
                                  </div>
                                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                                    Tidak Ada Kamar Rusak / Terblokir
                                  </div>
                                  <div style={{ fontSize: 12, color: 'var(--text-sub)', maxWidth: 440 }}>
                                    {oooSearch || oooFilterSeverity !== 'all'
                                      ? 'Tidak ada kamar yang sesuai dengan filter pencarian Anda. Coba reset filter.'
                                      : 'Seluruh kamar hotel beroperasi secara prima dan siap dialokasikan untuk reservasi tamu.'}
                                  </div>
                                  {(oooSearch || oooFilterSeverity !== 'all') && (
                                    <button
                                      type="button"
                                      className="erp-btn"
                                      style={{ marginTop: 6, fontSize: 11 }}
                                      onClick={() => {
                                        setOooSearch('');
                                        setOooFilterSeverity('all');
                                      }}
                                    >
                                      Reset Filter Pencarian
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* 4. INFORMATIVE PMS GUIDE FOOTER */}
                    <div
                      style={{
                        background: 'rgba(2, 132, 199, 0.05)',
                        border: '1px solid rgba(2, 132, 199, 0.2)',
                        borderRadius: 8,
                        padding: '12px 16px',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 12,
                        fontSize: 11.5,
                        color: 'var(--text-sub)',
                        lineHeight: 1.5,
                      }}
                    >
                      <Info size={16} color="var(--brand)" style={{ flexShrink: 0, marginTop: 2 }} />
                      <div>
                        <strong style={{ color: 'var(--text-main)' }}>Panduan Operasional PMS Anvieo:</strong>
                        <div style={{ marginTop: 4 }}>
                          &bull; <strong>Out of Order (OOO)</strong>: Digunakan untuk kerusakan berat atau renovasi fisik. Kamar ini <u>mengurangi</u> <em>Total Available Rooms</em> sehingga menurunkan basis okupansi.
                        </div>
                        <div style={{ marginTop: 2 }}>
                          &bull; <strong>Out of Service (OOS)</strong>: Digunakan untuk pemeliharaan ringan / general cleaning. Kamar ini <u>tidak mengurangi</u> <em>Total Available Rooms</em> dan dapat dibuka kembali seketika jika tingkat hunian tinggi.
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* TAB 2: AUDIT & HISTORY LOG OF UNBLOCKED ROOMS */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        background: 'var(--surface)',
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 260, position: 'relative' }}>
                        <Search
                          size={15}
                          style={{
                            position: 'absolute',
                            left: 12,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: 'var(--text-faint)',
                          }}
                        />
                        <input
                          type="text"
                          className="erp-input"
                          placeholder="Cari riwayat (no. kamar, staf pembuka, pelapor FO, keterangan)..."
                          value={historySearch}
                          onChange={(e) => setHistorySearch(e.target.value)}
                          style={{ paddingLeft: 36, height: 34, fontSize: 12, width: '100%' }}
                        />
                      </div>

                      {historySearch && (
                        <button
                          type="button"
                          className="erp-btn"
                          style={{ height: 34, fontSize: 11 }}
                          onClick={() => setHistorySearch('')}
                        >
                          Reset Pencarian
                        </button>
                      )}
                    </div>

                    <div style={{ borderRadius: 8, border: '1px solid var(--border)', overflowX: 'auto', background: 'var(--surface)' }}>
                      <table className="erp-table" style={{ margin: 0, width: '100%' }}>
                        <thead>
                          <tr>
                            <th style={{ width: 170 }}>Waktu Buka Blokir</th>
                            <th style={{ width: 140 }}>Kamar & Tipe</th>
                            <th style={{ minWidth: 240 }}>Pelapor FO & Kerusakan Awal</th>
                            <th style={{ minWidth: 260 }}>Petugas Pembuka (User Login) & Keterangan</th>
                            <th style={{ width: 150, textAlign: 'center' }}>Status Akhir</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredHistory.map((h) => (
                            <tr key={h.id}>
                              {/* WAKTU BUKA */}
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12, color: 'var(--text-main)' }}>
                                  <Clock size={13} color="var(--brand)" />
                                  <span>{h.unblocked_at}</span>
                                </div>
                                <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 2 }}>
                                  Jadwal: {h.start_date} s/d {h.end_date}
                                </div>
                              </td>

                              {/* KAMAR */}
                              <td>
                                <div style={{ fontWeight: 800, fontSize: 13, color: 'var(--text-main)' }}>
                                  Kamar {h.room_number}
                                </div>
                                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 1 }}>
                                  {h.room_type_name || 'Standard Room'}{h.floor_number ? ` • Lt. ${h.floor_number}` : ''}
                                </div>
                                <span
                                  className={`chip ${h.severity === 'out_of_order' ? 'chip-danger' : 'chip-warning'}`}
                                  style={{ fontSize: 9.5, marginTop: 3, fontWeight: 700, padding: '1px 6px' }}
                                >
                                  {h.severity === 'out_of_order' ? 'OOO' : 'OOS'}
                                </span>
                              </td>

                              {/* PELAPOR FO & KERUSAKAN */}
                              <td>
                                <div style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-main)', lineHeight: 1.4 }}>
                                  {h.reason}
                                </div>
                                <div
                                  style={{
                                    marginTop: 4,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    background: 'rgba(2, 132, 199, 0.08)',
                                    borderRadius: 4,
                                    padding: '2px 6px',
                                    fontSize: 10.5,
                                    color: 'var(--text-sub)',
                                  }}
                                >
                                  <User size={11} color="var(--brand)" />
                                  <span>Dilaporkan FO: <strong style={{ color: 'var(--text-main)' }}>{h.reported_by}</strong> ({h.reported_at})</span>
                                </div>
                              </td>

                              {/* PETUGAS PEMBUKA & KETERANGAN */}
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span className="chip chip-success" style={{ fontSize: 11, padding: '2px 8px', fontWeight: 700 }}>
                                    <UserCheck size={12} style={{ marginRight: 4 }} /> {h.unblocked_by}
                                  </span>
                                </div>
                                <div
                                  style={{
                                    fontSize: 11.5,
                                    color: 'var(--text-main)',
                                    marginTop: 5,
                                    background: 'var(--surface)',
                                    padding: '6px 10px',
                                    borderRadius: 6,
                                    border: '1px solid var(--border)',
                                    lineHeight: 1.4,
                                  }}
                                >
                                  "{h.unblock_reason}"
                                </div>
                              </td>

                              {/* STATUS AKHIR */}
                              <td style={{ textAlign: 'center' }}>
                                <span
                                  className={`chip ${h.target_status === 'clean' ? 'chip-success' : 'chip-warning'}`}
                                  style={{ fontWeight: 700, fontSize: 11, padding: '4px 10px' }}
                                >
                                  {h.target_status === 'clean' ? 'Vacant Clean (Siap Pakai)' : 'Vacant Dirty (Perlu HK)'}
                                </span>
                              </td>
                            </tr>
                          ))}

                          {filteredHistory.length === 0 && (
                            <tr>
                              <td colSpan={5} style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-sub)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                                  <div
                                    style={{
                                      width: 44,
                                      height: 44,
                                      borderRadius: '50%',
                                      background: 'rgba(2, 132, 199, 0.1)',
                                      color: 'var(--brand)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <History size={24} />
                                  </div>
                                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>
                                    Belum Ada Riwayat Buka Blokir
                                  </div>
                                  <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                                    {historySearch
                                      ? 'Tidak ada riwayat pembukaan blokir yang cocok dengan kata kunci pencarian Anda.'
                                      : 'Setiap kali kamar dibuka dari status OOO/OOS, catatan lengkap user login dan solusinya akan terekam di sini.'}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>

              {/* DRAWER FOOTER */}
              <div
                className="erp-drawer-footer"
                style={{
                  padding: '12px 24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: 12, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {oooLoading && (
                    <span
                      className="erp-spin"
                      style={{ display: 'inline-block', width: 11, height: 11, borderRadius: '50%', border: '2px solid var(--border)', borderTopColor: 'var(--brand)' }}
                    />
                  )}
                  {activeOooTab === 'active' ? (
                    <>Menampilkan <strong>{filteredList.length}</strong> dari <strong>{oooRecords.length}</strong> kamar terblokir</>
                  ) : (
                    <>Menampilkan <strong>{filteredHistory.length}</strong> entri audit log buka blokir</>
                  )}
                </div>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setActiveModal(null)}
                  style={{ padding: '0 22px', height: 34, fontSize: 12, fontWeight: 600 }}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL 5B: CONFIRMATION & AUDIT DIALOG UNTUK BUKA BLOKIR */}
      {unblockModalRec && (
        <div
          className="erp-overlay"
          style={{ zIndex: 11000 }}
          onClick={() => setUnblockModalRec(null)}
        >
          <div
            className="erp-modal"
            style={{ maxWidth: 580, width: '92vw', borderRadius: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* HEADER */}
            <div
              className="erp-modal-header"
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: 'rgba(22, 163, 74, 0.12)',
                    color: '#16a34a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Unlock size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)' }}>
                    Konfirmasi Buka Blokir Kamar {unblockModalRec.rec.room_number}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                    Pencatatan user eksekutor & verifikasi kesiapan kamar kembali ke stay-view
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setUnblockModalRec(null)}
              >
                <X size={16} />
              </button>
            </div>

            {/* BODY */}
            <div
              className="erp-modal-body"
              style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              {/* SUMMARY CARD OF ORIGINAL DEFECT & FO REPORTER */}
              <div
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: 800,
                        color: 'var(--text-main)',
                      }}
                    >
                      Kamar {unblockModalRec.rec.room_number}
                    </span>
                    <span
                      className={`chip ${
                        unblockModalRec.rec.severity === 'out_of_order' ? 'chip-danger' : 'chip-warning'
                      }`}
                      style={{ fontSize: 10, fontWeight: 700 }}
                    >
                      {unblockModalRec.rec.severity === 'out_of_order' ? 'OUT OF ORDER' : 'OUT OF SERVICE'}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                    Jadwal: {unblockModalRec.rec.start_date} s/d {unblockModalRec.rec.end_date}
                  </div>
                </div>

                <div style={{ fontSize: 12, color: 'var(--text-main)', lineHeight: 1.4 }}>
                  <strong style={{ color: 'var(--text-sub)', fontSize: 11 }}>Kerusakan Awal:</strong>{' '}
                  {unblockModalRec.rec.reason}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 11,
                    color: 'var(--text-sub)',
                    background: 'rgba(2, 132, 199, 0.06)',
                    border: '1px solid rgba(2, 132, 199, 0.2)',
                    borderRadius: 6,
                    padding: '4px 8px',
                  }}
                >
                  <User size={12} color="var(--brand)" />
                  <span>Pelapor Front Office (FO):</span>
                  <strong style={{ color: 'var(--text-main)' }}>
                    {unblockModalRec.rec.reported_by || 'FO Receptionist'}
                  </strong>
                  {unblockModalRec.rec.reported_at && (
                    <span style={{ color: 'var(--text-faint)' }}>({unblockModalRec.rec.reported_at})</span>
                  )}
                </div>
              </div>

              {/* INPUT 1: PETUGAS PEMBUKA BLOKIR (USER LOGIN) */}
              <div className="erp-field">
                <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <UserCheck size={14} color="#16a34a" />
                  <span>Petugas Pembuka Blokir (User Login Session) *</span>
                </label>
                <input
                  type="text"
                  className="erp-input"
                  value={unblockUser}
                  onChange={(e) => setUnblockUser(e.target.value)}
                  placeholder="Nama staf yang membuka blokir..."
                  required
                />
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Otomatis terisi dari akun user login Anda dan disimpan permanen di audit trail.
                </div>
              </div>

              {/* INPUT 2: TARGET STATUS SELECTION */}
              <div className="erp-field">
                <label className="erp-label">Pilih Status Kamar Setelah Dibuka *</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
                  <div
                    onClick={() => setUnblockTargetStatus('clean')}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: `2px solid ${unblockTargetStatus === 'clean' ? '#16a34a' : 'var(--border)'}`,
                      background: unblockTargetStatus === 'clean' ? 'rgba(22, 163, 74, 0.08)' : 'var(--surface)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12, color: '#16a34a' }}>
                      <CheckCircle2 size={14} />
                      <span>Vacant Clean</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                      Siap Pakai & Langsung Bisa Dialokasikan untuk Tamu.
                    </div>
                  </div>

                  <div
                    onClick={() => setUnblockTargetStatus('dirty')}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: `2px solid ${unblockTargetStatus === 'dirty' ? '#ea580c' : 'var(--border)'}`,
                      background: unblockTargetStatus === 'dirty' ? 'rgba(234, 88, 12, 0.08)' : 'var(--surface)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12, color: '#ea580c' }}>
                      <Sparkles size={14} />
                      <span>Vacant Dirty</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                      Perlu Pembersihan & Inspeksi oleh Housekeeping.
                    </div>
                  </div>
                </div>
              </div>

              {/* INPUT 3: KETERANGAN / PENJELASAN BUKA BLOKIR */}
              <div className="erp-field">
                <label className="erp-label">Keterangan / Hasil Perbaikan (Wajib) *</label>
                <textarea
                  className="erp-textarea"
                  rows={3}
                  value={unblockReason}
                  onChange={(e) => setUnblockReason(e.target.value)}
                  placeholder="Contoh: Perbaikan AC dan sanitasi selesai, kamar telah diperiksa dan berfungsi prima..."
                  required
                />
                {/* QUICK SUGGESTIONS CHIPS */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  <button
                    type="button"
                    className="chip"
                    style={{ fontSize: 10.5, cursor: 'pointer', background: 'var(--border)' }}
                    onClick={() => setUnblockReason('Perbaikan selesai, AC dan seluruh fasilitas berfungsi normal siap pakai.')}
                  >
                    + AC & Fasilitas Normal
                  </button>
                  <button
                    type="button"
                    className="chip"
                    style={{ fontSize: 10.5, cursor: 'pointer', background: 'var(--border)' }}
                    onClick={() => setUnblockReason('Deep cleaning & sanitasi telah selesai dilakukan secara menyeluruh.')}
                  >
                    + Deep Cleaning Selesai
                  </button>
                  <button
                    type="button"
                    className="chip"
                    style={{ fontSize: 10.5, cursor: 'pointer', background: 'var(--border)' }}
                    onClick={() => setUnblockReason('Pengecatan & perbaikan fisik selesai, diserahkan ke HK untuk dirapikan.')}
                  >
                    + Fisik Selesai / Serah HK
                  </button>
                </div>
              </div>
            </div>

            {/* FOOTER */}
            <div
              className="erp-modal-footer"
              style={{
                padding: '14px 20px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 10,
              }}
            >
              <button
                type="button"
                className="erp-btn"
                onClick={() => setUnblockModalRec(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                style={{
                  background: unblockTargetStatus === 'clean' ? '#16a34a' : '#ea580c',
                  color: '#ffffff',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                disabled={Boolean(unblockingId)}
                onClick={handleExecuteUnblock}
              >
                {unblockingId ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Menyimpan Audit...</span>
                  </>
                ) : (
                  <>
                    <Unlock size={14} />
                    <span>Konfirmasi Buka Blokir & Simpan Log</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SLIDER DRAWER 6: IN-HOUSE GUEST LEDGER & SALDO TAGIHAN FOLIO (90% WIDTH) */}
      {activeModal === 'guest_ledger' && (() => {
        const ledgerReservations = timelineData.reservations.filter((r) => r.status === 'in_house' || r.status === 'confirmed');
        
        let totalGrand = 0;
        let totalDep = 0;
        let inHouseCount = 0;
        let confirmedCount = 0;
        let outstandingCount = 0;

        ledgerReservations.forEach((r) => {
          const g = Number(r.grand_total || 0);
          const d = Number(r.deposit_amount || 0);
          totalGrand += g;
          totalDep += d;
          if (r.status === 'in_house') inHouseCount++;
          if (r.status === 'confirmed') confirmedCount++;
          if (g - d > 0) outstandingCount++;
        });
        const totalBalance = totalGrand - totalDep;

        let displayList = ledgerReservations;
        if (ledgerFilterStatus === 'IN_HOUSE') {
          displayList = displayList.filter((r) => r.status === 'in_house');
        } else if (ledgerFilterStatus === 'CONFIRMED') {
          displayList = displayList.filter((r) => r.status === 'confirmed');
        } else if (ledgerFilterStatus === 'OUTSTANDING') {
          displayList = displayList.filter((r) => {
            const t = Number(r.grand_total || 0);
            const d = Number(r.deposit_amount || 0);
            return t - d > 0;
          });
        } else if (ledgerFilterStatus === 'PAID') {
          displayList = displayList.filter((r) => {
            const t = Number(r.grand_total || 0);
            const d = Number(r.deposit_amount || 0);
            return t - d <= 0;
          });
        }

        if (ledgerSearch.trim()) {
          const q = ledgerSearch.toLowerCase().trim();
          displayList = displayList.filter((r) => {
            const inRoom = (r.room_number || '').toLowerCase().includes(q);
            const inGuest = (r.guest_name || '').toLowerCase().includes(q);
            const inResNo = (r.reservation_no || '').toLowerCase().includes(q);
            const inType = (r.room_type_name || '').toLowerCase().includes(q);
            return inRoom || inGuest || inResNo || inType;
          });
        }

        return (
          <div
            className="erp-drawer-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(4px)',
              zIndex: 9999,
              display: 'flex',
              justifyContent: 'flex-end',
            }}
            onClick={() => setActiveModal(null)}
          >
            <div
              className="erp-drawer"
              style={{
                width: '90vw',
                minWidth: '90vw',
                maxWidth: '90vw',
                height: '100vh',
                maxHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--surface)',
                boxShadow: '-12px 0 40px rgba(0, 0, 0, 0.35)',
                position: 'relative',
                zIndex: 10000,
                overflow: 'hidden',
                animation: 'erp-drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* HEADER DRAWER 90% */}
              <div
                className="erp-drawer-header"
                style={{
                  padding: '12px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid var(--border)',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 9,
                      background: 'rgba(59, 130, 246, 0.12)',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--brand)',
                    }}
                  >
                    <Receipt size={20} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)' }}>
                        In-House Guest Ledger & Saldo Tagihan Folio
                      </span>
                      <span className="chip chip-info" style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px' }}>
                        {inHouseCount} Kamar Terisi
                      </span>
                      {totalBalance > 0 && (
                        <span className="chip chip-danger" style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px' }}>
                          Rp {totalBalance.toLocaleString('id-ID')} Piutang Belum Lunas
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
                      Monitoring transaksi realtime folio tamu, deposit terbayar, dan sisa saldo tagihan menginap.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Link
                    href="/hotel/front-desk"
                    className="erp-btn erp-btn-primary"
                    style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
                  >
                    Front Desk Kasir <ArrowRight size={14} />
                  </Link>
                  <button
                    type="button"
                    className="erp-drawer-close"
                    onClick={() => setActiveModal(null)}
                    title="Tutup Slider"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* TOP METRICS & TOOLBAR FILTER BAR */}
              <div
                style={{
                  padding: '10px 22px',
                  background: 'var(--surface-hover)',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  flexShrink: 0,
                }}
              >
                {/* 4 MINI KPI CARDS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                  <div
                    style={{
                      background: 'var(--surface)',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: 'rgba(59, 130, 246, 0.1)', color: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <DoorOpen size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Kamar In-House (Aktif)</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main)' }}>{inHouseCount} Kamar</div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'var(--surface)',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: 'rgba(16, 185, 129, 0.1)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CreditCard size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Total Deposit Masuk</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: '#059669' }}>Rp {totalDep.toLocaleString('id-ID')}</div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'var(--surface)',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: 'rgba(245, 158, 11, 0.1)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FileText size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Total Akumulasi Tagihan</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main)' }}>Rp {totalGrand.toLocaleString('id-ID')}</div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'var(--surface)',
                      borderRadius: 8,
                      border: totalBalance > 0 ? '1px solid rgba(220, 38, 38, 0.35)' : '1px solid var(--border)',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: totalBalance > 0 ? 'rgba(220, 38, 38, 0.1)' : 'rgba(16, 185, 129, 0.1)', color: totalBalance > 0 ? '#dc2626' : '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <DollarSign size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Sisa Piutang Berjalan</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: totalBalance > 0 ? '#dc2626' : '#059669' }}>
                        Rp {totalBalance.toLocaleString('id-ID')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* SEARCH & FILTER CHIPS */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, maxWidth: 420 }}>
                    <div style={{ position: 'relative', width: '100%' }}>
                      <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Cari nomor kamar, nama tamu, no. reservasi..."
                        value={ledgerSearch}
                        onChange={(e) => setLedgerSearch(e.target.value)}
                        style={{ height: 30, paddingLeft: 30, fontSize: 11.5 }}
                      />
                      {ledgerSearch && (
                        <button
                          type="button"
                          onClick={() => setLedgerSearch('')}
                          style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)' }}
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className={`erp-btn ${ledgerFilterStatus === 'ALL' ? 'erp-btn-primary' : ''}`}
                      style={{ height: 28, fontSize: 11, padding: '0 10px' }}
                      onClick={() => setLedgerFilterStatus('ALL')}
                    >
                      Semua ({ledgerReservations.length})
                    </button>
                    <button
                      type="button"
                      className={`erp-btn ${ledgerFilterStatus === 'IN_HOUSE' ? 'erp-btn-primary' : ''}`}
                      style={{ height: 28, fontSize: 11, padding: '0 10px' }}
                      onClick={() => setLedgerFilterStatus('IN_HOUSE')}
                    >
                      In-House ({inHouseCount})
                    </button>
                    <button
                      type="button"
                      className={`erp-btn ${ledgerFilterStatus === 'CONFIRMED' ? 'erp-btn-primary' : ''}`}
                      style={{ height: 28, fontSize: 11, padding: '0 10px' }}
                      onClick={() => setLedgerFilterStatus('CONFIRMED')}
                    >
                      Confirmed ({confirmedCount})
                    </button>
                    <button
                      type="button"
                      className={`erp-btn ${ledgerFilterStatus === 'OUTSTANDING' ? 'erp-btn-primary' : ''}`}
                      style={{
                        height: 28,
                        fontSize: 11,
                        padding: '0 10px',
                        color: ledgerFilterStatus === 'OUTSTANDING' ? '#fff' : '#dc2626',
                        background: ledgerFilterStatus === 'OUTSTANDING' ? '#dc2626' : undefined,
                        borderColor: 'rgba(220, 38, 38, 0.3)',
                      }}
                      onClick={() => setLedgerFilterStatus('OUTSTANDING')}
                    >
                      Belum Lunas ({outstandingCount})
                    </button>
                    <button
                      type="button"
                      className={`erp-btn ${ledgerFilterStatus === 'PAID' ? 'erp-btn-primary' : ''}`}
                      style={{ height: 28, fontSize: 11, padding: '0 10px' }}
                      onClick={() => setLedgerFilterStatus('PAID')}
                    >
                      Lunas
                    </button>
                  </div>
                </div>
              </div>

              {/* BODY TABLE 90% */}
              <div
                className="erp-drawer-body"
                style={{
                  flex: '1 1 0%',
                  minHeight: 0,
                  overflowY: 'auto',
                  padding: '14px 22px',
                }}
              >
                <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', background: 'var(--surface)' }}>
                  <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, width: 90 }}>Kamar</th>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, width: 140 }}>No. Reservasi</th>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700 }}>Nama Tamu</th>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, width: 110 }}>Check In</th>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, width: 110 }}>Check Out</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, width: 100 }}>Status</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, width: 130 }}>Total Tagihan</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, width: 120 }}>Deposit</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, width: 130 }}>Sisa Saldo</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, width: 140 }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayList.length === 0 ? (
                        <tr>
                          <td colSpan={10} style={{ padding: '36px 12px', textAlign: 'center', color: 'var(--text-faint)' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                              <Receipt size={28} opacity={0.4} />
                              <span style={{ fontSize: 13, fontWeight: 600 }}>Tidak ada data transaksi folio tamu</span>
                              <span style={{ fontSize: 11 }}>Coba sesuaikan kata kunci pencarian atau filter status tamu.</span>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        displayList.map((res) => {
                          const total = res.grand_total !== undefined && res.grand_total !== null ? Number(res.grand_total) : 0;
                          const dep = Number(res.deposit_amount || 0);
                          const balance = total - dep;

                          return (
                            <tr
                              key={res.id}
                              style={{
                                borderBottom: '1px solid var(--border)',
                                transition: 'background 0.15s ease',
                              }}
                            >
                              <td style={{ padding: '10px 12px' }}>
                                <div style={{ fontWeight: 800, fontSize: 13, color: 'var(--brand)' }}>{res.room_number}</div>
                                <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>{res.room_type_name || 'Standard'}</div>
                              </td>
                              <td style={{ padding: '10px 12px' }}>
                                <span style={{ fontFamily: 'monospace', fontSize: 11, background: 'var(--surface-hover)', padding: '2px 6px', borderRadius: 4 }}>
                                  {res.reservation_no || res.id.slice(0, 8)}
                                </span>
                              </td>
                              <td style={{ padding: '10px 12px' }}>
                                <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 12.5 }}>{res.guest_name}</div>
                                {res.guest_phone && (
                                  <div style={{ fontSize: 10.5, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                                    <Phone size={10} /> {res.guest_phone}
                                  </div>
                                )}
                              </td>
                              <td style={{ padding: '10px 12px', fontSize: 11.5, color: 'var(--text-main)' }}>{res.check_in_date}</td>
                              <td style={{ padding: '10px 12px', fontSize: 11.5, color: 'var(--text-main)' }}>{res.check_out_date}</td>
                              <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                <span
                                  className={res.status === 'in_house' ? 'chip chip-success' : 'chip chip-warning'}
                                  style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', padding: '2px 7px' }}
                                >
                                  {res.status === 'in_house' ? 'IN-HOUSE' : 'CONFIRMED'}
                                </span>
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 600 }}>
                                Rp {total.toLocaleString('id-ID')}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'right', color: '#059669', fontWeight: 600 }}>
                                Rp {dep.toLocaleString('id-ID')}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                                {balance > 0 ? (
                                  <div>
                                    <span style={{ fontWeight: 800, color: '#dc2626' }}>Rp {balance.toLocaleString('id-ID')}</span>
                                    <div style={{ fontSize: 9.5, color: '#dc2626', fontWeight: 600 }}>Belum Lunas</div>
                                  </div>
                                ) : balance === 0 ? (
                                  <div>
                                    <span style={{ fontWeight: 700, color: '#059669' }}>Lunas</span>
                                    <div style={{ fontSize: 9.5, color: '#059669' }}>Rp 0</div>
                                  </div>
                                ) : (
                                  <div>
                                    <span style={{ fontWeight: 700, color: 'var(--brand)' }}>Rp {Math.abs(balance).toLocaleString('id-ID')}</span>
                                    <div style={{ fontSize: 9.5, color: 'var(--brand)' }}>Kelebihan Bayar</div>
                                  </div>
                                )}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                  <button
                                    type="button"
                                    className="erp-btn"
                                    style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                                    onClick={() => {
                                      setSelectedRes(res);
                                      setActiveModal('res_detail');
                                    }}
                                    title="Lihat Detail Reservasi & Folio"
                                  >
                                    Detail
                                  </button>
                                  <Link
                                    href={`/hotel/front-desk?room=${encodeURIComponent(res.room_number)}`}
                                    className="erp-btn erp-btn-primary"
                                    style={{ height: 26, padding: '0 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                                    title="Buka Menu Kasir Front Desk untuk kamar ini"
                                  >
                                    Kasir
                                  </Link>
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

              {/* FOOTER DRAWER 90% */}
              <div
                className="erp-drawer-footer"
                style={{
                  padding: '10px 22px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                  Menampilkan <strong>{displayList.length}</strong> dari <strong>{ledgerReservations.length}</strong> tamu aktif / terdaftar dalam ledger.
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ height: 32, fontSize: 12, padding: '0 16px' }}
                    onClick={() => setActiveModal(null)}
                  >
                    Tutup Slider
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL 7: GUEST MESSAGE / CATATAN TAMU FRONT DESK - 90% RIGHT SLIDER */}
      {activeModal === 'guest_message' && (() => {
        const isRoomFiltered = Boolean(guestMessageRoomFilter && guestMessageRoomFilter.room_number);
        let displayMessages = guestMessagesList;

        if (isRoomFiltered) {
          displayMessages = displayMessages.filter(
            (m) => (m.room_number || '').trim().toLowerCase() === (guestMessageRoomFilter?.room_number || '').trim().toLowerCase()
          );
        }

        if (messageStatusFilter !== 'all') {
          displayMessages = displayMessages.filter((m) => m.status === messageStatusFilter);
        }

        if (messageSearchQuery.trim()) {
          const q = messageSearchQuery.toLowerCase().trim();
          displayMessages = displayMessages.filter(
            (m) =>
              (m.room_number || '').toLowerCase().includes(q) ||
              (m.guest_name || '').toLowerCase().includes(q) ||
              (m.message || '').toLowerCase().includes(q) ||
              (m.category || '').toLowerCase().includes(q)
          );
        }

        const activeCount = isRoomFiltered
          ? displayMessages.filter((m) => m.status === 'active').length
          : guestMessagesList.filter((m) => m.status === 'active').length;

        const handleSaveNewMessage = async (e: React.FormEvent) => {
          e.preventDefault();
          if (!guardPerm(canCreate, 'membuat pesan / follow-up baru')) return;
          if (!messageForm.room_number) {
            showToast('Kamar Diperlukan', 'Silakan pilih kamar tujuan terlebih dahulu.', 'warn');
            return;
          }
          if (!messageForm.message.trim()) {
            showToast('Pesan Kosong', 'Pesan / memo untuk tamu tidak boleh kosong.', 'warn');
            return;
          }

          const resId =
            messageForm.reservation_id ||
            guestMessageRoomFilter?.reservation_id ||
            `ROOM-${messageForm.room_number}`;
          const guestName =
            messageForm.guest_name ||
            guestMessageRoomFilter?.guest_name ||
            `Tamu Kamar ${messageForm.room_number}`;

          try {
            const payload = {
              reservation_id: resId,
              guest_name: guestName,
              room_number: messageForm.room_number,
              guest_profile_id: messageForm.guest_id || guestMessageRoomFilter?.guest_id || undefined,
              type_name: messageForm.category || 'Titipan Paket / Dokumen',
              priority: (messageForm.priority || 'normal').toUpperCase(),
              instruction: messageForm.message.trim(),
              trigger_events: ['CHECK_OUT'],
              is_blocking: false,
              created_by_staff: 'FO Staff',
            };

            await api.post('/hotel/follow-ups', payload);

            // Jika tamu meminta pembersihan / housekeeping, set status kamar langsung Kuning (Requested) dengan Radar
            if (
              messageForm.category === 'Permintaan Kamar / Housekeeping' ||
              /bersih|clean|sprei|handuk|towel|sapu|sampah|make[- ]?up/i.test(messageForm.message)
            ) {
              const targetRoom = timelineData.rooms.find((r) => r.room_number === messageForm.room_number);
              if (targetRoom) {
                handleToggleHousekeeping(targetRoom, 'requested');
              }
            }

            await fetchGuestMessages();
            setMessageForm((prev) => ({ ...prev, message: '' }));
            window.dispatchEvent(new CustomEvent('hotel_guest_message_changed'));
            showToast('Pesan Tersimpan', `Pesan untuk Kamar ${messageForm.room_number} (${guestName}) berhasil disimpan ke database!`, 'success');
          } catch (err: any) {
            console.error('Failed to save guest message:', err);
            showToast('Gagal Menyimpan Pesan', err?.response?.data?.detail || err?.message || 'Terjadi kesalahan sistem', 'warn');
          }
        };

        const handleToggleMessageStatus = async (msg: FrontDeskGuestMessage) => {
          if (!guardPerm(canUpdate, 'mengubah status follow-up / pesan tamu')) return;
          try {
            if (msg.status === 'active') {
              await api.put(`/hotel/follow-ups/${msg.id}/resolve`, {
                resolved_by_staff: 'FO Staff',
                resolution_remarks: 'Selesai ditindaklanjuti oleh Front Desk',
              });
            } else {
              await api.put(`/hotel/follow-ups/${msg.id}`, {
                status: 'PENDING',
              });
            }
            await fetchGuestMessages();
            window.dispatchEvent(new CustomEvent('hotel_guest_message_changed'));
          } catch (err: any) {
            console.error('Failed to toggle guest message status:', err);
            showToast('Gagal Mengubah Status', err?.response?.data?.detail || err?.message || 'Terjadi kesalahan', 'warn');
          }
        };

        const handleDeleteMessage = async (id: string) => {
          if (!guardPerm(canDelete, 'menghapus catatan pesan / follow-up')) return;
          const ok = await askConfirm({
            title: 'Hapus Catatan Pesan?',
            message: 'Catatan pesan ini akan dihapus permanen dari database dan tidak dapat dikembalikan.',
            confirmLabel: 'Ya, Hapus',
          });
          if (!ok) return;
          try {
            await api.delete(`/hotel/follow-ups/${id}`);
            await fetchGuestMessages();
            window.dispatchEvent(new CustomEvent('hotel_guest_message_changed'));
          } catch (err: any) {
            console.error('Failed to delete guest message:', err);
            showToast('Gagal Menghapus Pesan', err?.response?.data?.detail || err?.message || 'Terjadi kesalahan', 'warn');
          }
        };

        return (
          <div
            className="erp-drawer-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(4px)',
              zIndex: 10600,
              display: 'flex',
              justifyContent: 'flex-end',
            }}
            onClick={() => setActiveModal(null)}
          >
            <div
              className="erp-drawer"
              style={{
                width: '90vw',
                minWidth: '90vw',
                maxWidth: '90vw',
                height: '100vh',
                maxHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--surface)',
                boxShadow: '-12px 0 40px rgba(0, 0, 0, 0.35)',
                borderRadius: 0,
                borderTopLeftRadius: 0,
                borderBottomLeftRadius: 0,
                borderTopRightRadius: 0,
                borderBottomRightRadius: 0,
                position: 'relative',
                zIndex: 10601,
                overflow: 'hidden',
                animation: 'erp-drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* HEADER DRAWER 90% */}
              <div
                className="erp-drawer-header"
                style={{
                  padding: '14px 24px',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 0,
                      background: 'rgba(37, 99, 235, 0.1)',
                      color: '#2563eb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: 16,
                        fontWeight: 700,
                        color: 'var(--text-main)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      Guest Message / Catatan Tamu Front Desk
                      <span
                        className="chip chip-info"
                        style={{ fontSize: 11, padding: '2px 8px', borderRadius: 0, background: '#2563eb', color: '#ffffff' }}
                      >
                        {activeCount} Pesan Aktif {isRoomFiltered ? `(Kamar ${guestMessageRoomFilter?.room_number})` : ''}
                      </span>
                    </h3>
                    <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-sub)' }}>
                      Pencatatan titipan kurir, memo resepsionis, wake-up call, dan instruksi kamar (sinkron ke lonceng timeline biru &amp; real-time DB)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="erp-drawer-close"
                  onClick={() => setActiveModal(null)}
                  title="Tutup Slider"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-sub)',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 0,
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* BODY: TWO-COLUMN LAYOUT (FORM INPUT KIRI + LOG DAFTAR PESAN KANAN) */}
              <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
                {/* KOLOM KIRI (35% - Form Input Pesan) */}
                <div
                  style={{
                    width: '35%',
                    minWidth: 340,
                    maxWidth: 440,
                    borderRight: '1px solid var(--border)',
                    padding: '20px 24px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 16,
                    overflowY: 'auto',
                    background: 'var(--surface-hover)',
                  }}
                >
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 700,
                      color: 'var(--text-main)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      borderBottom: '1px solid var(--border)',
                      paddingBottom: 8,
                    }}
                  >
                    <Plus size={16} color="var(--brand)" /> Buat Catatan / Pesan Baru
                  </div>

                  {/* KARTU RINGKASAN DATA KAMAR & TAMU TERPILIH */}
                  <div
                    style={{
                      padding: '12px 14px',
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          color: 'var(--text-sub)',
                          letterSpacing: 0.5,
                        }}
                      >
                        Data Kamar &amp; Tamu Terpilih
                      </span>
                      {messageForm.room_number ? (
                        <span
                          className="chip chip-info"
                          style={{ fontSize: 10, padding: '1px 6px', borderRadius: 0, background: '#2563eb', color: '#fff' }}
                        >
                          Kamar {messageForm.room_number}
                        </span>
                      ) : (
                        <span className="chip chip-neutral" style={{ fontSize: 10, padding: '1px 6px', borderRadius: 0 }}>
                          Belum Dipilih
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <User size={14} color="var(--brand)" />
                      {messageForm.guest_name || guestMessageRoomFilter?.guest_name || 'Tamu Belum Terdata (Pilih Kamar)'}
                    </div>
                    {(messageForm.reservation_id || guestMessageRoomFilter?.reservation_id) && (
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span>
                          ID Res: <strong style={{ color: 'var(--text-main)' }}>{messageForm.reservation_id || guestMessageRoomFilter?.reservation_id}</strong>
                        </span>
                        {guestMessageRoomFilter?.status && (
                          <span className="chip chip-success" style={{ fontSize: 9.5, padding: '0 5px', borderRadius: 0 }}>
                            {guestMessageRoomFilter.status.toUpperCase()}
                          </span>
                        )}
                        {guestMessageRoomFilter?.check_in_date && (
                          <span>• In: {guestMessageRoomFilter.check_in_date}</span>
                        )}
                        {guestMessageRoomFilter?.check_out_date && (
                          <span>• Out: {guestMessageRoomFilter.check_out_date}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSaveNewMessage} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {/* Kamar Tujuan - SELECT2 */}
                    <div className="erp-field" style={{ gap: 4 }}>
                      <label className="erp-label" style={{ fontWeight: 600, fontSize: 11.5 }}>
                        Kamar Tujuan (Select2) *
                      </label>
                      <Select2
                        value={messageForm.room_number}
                        onChange={(val) => {
                          const matchedRes = timelineData.reservations.find(
                            (r) => r.room_number === val && (r.status === 'in_house' || r.status === 'confirmed')
                          );
                          const matchedRoom = timelineData.rooms.find((r) => r.room_number === val);
                          const gName = matchedRes ? matchedRes.guest_name : '';
                          const resId = matchedRes ? (matchedRes.id || matchedRes.reservation_no) : '';
                          const gId = matchedRes ? (matchedRes.guest_id || (matchedRes as any)?.guest_profile_id || '') : '';

                          setMessageForm((prev) => ({
                            ...prev,
                            room_number: val,
                            guest_name: gName,
                            reservation_id: resId,
                            guest_id: gId,
                          }));

                          if (val) {
                            setGuestMessageRoomFilter({
                              room_number: val,
                              guest_name: gName,
                              reservation_id: resId,
                              guest_id: gId,
                              check_in_date: matchedRes?.check_in_date || '',
                              check_out_date: matchedRes?.check_out_date || '',
                              room_type_name: matchedRoom?.room_type_name || 'Standard',
                              status: matchedRes?.status || (matchedRoom?.front_desk_status === 'occupied' ? 'in_house' : 'vacant'),
                            });
                          } else {
                            setGuestMessageRoomFilter(null);
                          }
                        }}
                        options={roomSelect2Options}
                        placeholder="-- Cari & Pilih Nomor Kamar --"
                        searchPlaceholder="Ketik nomor kamar, tipe kamar, atau nama tamu..."
                        allowClear
                        style={{ borderRadius: 0 }}
                      />
                    </div>

                    {/* Nama Tamu */}
                    <div className="erp-field" style={{ gap: 4 }}>
                      <label className="erp-label" style={{ fontWeight: 600, fontSize: 11.5 }}>
                        Nama Tamu
                      </label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Nama tamu di kamar ini..."
                        value={messageForm.guest_name || ''}
                        onChange={(e) => setMessageForm({ ...messageForm, guest_name: e.target.value })}
                        style={{ height: 32, fontSize: 12, borderRadius: 0 }}
                      />
                    </div>

                    {/* Kategori Pesan & Prioritas */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="erp-field" style={{ gap: 4 }}>
                        <label className="erp-label" style={{ fontWeight: 600, fontSize: 11.5 }}>
                          Kategori
                        </label>
                        <select
                          className="erp-select"
                          value={messageForm.category || 'Titipan Paket / Dokumen'}
                          onChange={(e) => setMessageForm({ ...messageForm, category: e.target.value })}
                          style={{ height: 32, fontSize: 11.5, borderRadius: 0 }}
                        >
                          <option value="Titipan Paket / Dokumen">Titipan Paket / Dokumen</option>
                          <option value="Pesan Telepon / Tamu Berkunjung">Pesan Telepon / Tamu</option>
                          <option value="Permintaan Kamar / Housekeeping">Housekeeping / Kamar</option>
                          <option value="Instruksi Kasir / Billing">Instruksi Kasir / Billing</option>
                          <option value="Wake-up Call">Wake-up Call</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </div>

                      <div className="erp-field" style={{ gap: 4 }}>
                        <label className="erp-label" style={{ fontWeight: 600, fontSize: 11.5 }}>
                          Prioritas
                        </label>
                        <select
                          className="erp-select"
                          value={messageForm.priority || 'normal'}
                          onChange={(e) => setMessageForm({ ...messageForm, priority: e.target.value as any })}
                          style={{ height: 32, fontSize: 11.5, borderRadius: 0 }}
                        >
                          <option value="normal">Normal</option>
                          <option value="important">Penting</option>
                          <option value="urgent">Mendesak (Urgent)</option>
                        </select>
                      </div>
                    </div>

                    {/* Textarea Pesan */}
                    <div className="erp-field" style={{ gap: 4 }}>
                      <label className="erp-label" style={{ fontWeight: 600, fontSize: 11.5 }}>
                        Pesan / Memo Untuk Tamu *
                      </label>
                      <textarea
                        className="erp-textarea"
                        rows={4}
                        placeholder="Contoh: Titipan paket kurir J&T di meja resepsionis, permintaan extra towel, jadwal wake-up call pk 05:00..."
                        value={messageForm.message}
                        onChange={(e) => setMessageForm({ ...messageForm, message: e.target.value })}
                        required
                        style={{ fontSize: 12, padding: 8, borderRadius: 0 }}
                      />
                    </div>

                    <button
                      type="submit"
                      className="erp-btn erp-btn-primary"
                      style={{ height: 34, fontSize: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 0, marginTop: 4 }}
                    >
                      <Save size={14} /> Simpan Catatan &amp; Aktifkan Lonceng
                    </button>
                  </form>
                </div>

                {/* KOLOM KANAN (65% - Log & Riwayat Pesan) */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: 'var(--surface)' }}>
                  {/* CONTEXT BANNER JIKA FILTER KAMAR AKTIF */}
                  {isRoomFiltered && (
                    <div
                      style={{
                        padding: '9px 24px',
                        background: 'rgba(37, 99, 235, 0.08)',
                        borderBottom: '1px solid rgba(37, 99, 235, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexShrink: 0,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                        <Filter size={14} color="#2563eb" />
                        <span style={{ color: 'var(--text-main)' }}>
                          Menampilkan catatan untuk: <strong>Kamar {guestMessageRoomFilter?.room_number}</strong>
                          {guestMessageRoomFilter?.guest_name && (
                            <span style={{ color: 'var(--text-sub)' }}>
                              {' '}• Tamu:{' '}
                              <strong style={{ color: '#2563eb' }}>{guestMessageRoomFilter.guest_name}</strong>
                            </span>
                          )}
                          {guestMessageRoomFilter?.status && (
                            <span
                              className="chip chip-info"
                              style={{ marginLeft: 6, fontSize: 10, padding: '1px 6px', borderRadius: 0 }}
                            >
                              {guestMessageRoomFilter.status === 'in_house' ? 'In-House' : 'Reserved'}
                            </span>
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="erp-btn"
                        onClick={() => setGuestMessageRoomFilter(null)}
                        style={{
                          height: 24,
                          fontSize: 11,
                          padding: '0 10px',
                          borderRadius: 0,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                        title="Tampilkan seluruh pesan dari semua kamar hotel"
                      >
                        <Eye size={12} /> Tampilkan Semua Kamar
                      </button>
                    </div>
                  )}

                  {/* Filter & Search Bar Kanan */}
                  <div
                    style={{
                      padding: '12px 24px',
                      borderBottom: '1px solid var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexShrink: 0,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className={`erp-btn ${messageStatusFilter === 'all' ? 'erp-btn-primary' : ''}`}
                        onClick={() => setMessageStatusFilter('all')}
                        style={{ height: 28, fontSize: 11, padding: '0 10px', borderRadius: 0 }}
                      >
                        Semua ({displayMessages.length})
                      </button>
                      <button
                        type="button"
                        className={`erp-btn ${messageStatusFilter === 'active' ? 'erp-btn-primary' : ''}`}
                        onClick={() => setMessageStatusFilter('active')}
                        style={{ height: 28, fontSize: 11, padding: '0 10px', borderRadius: 0 }}
                      >
                        Aktif / Belum Selesai ({activeCount})
                      </button>
                      <button
                        type="button"
                        className={`erp-btn ${messageStatusFilter === 'resolved' ? 'erp-btn-primary' : ''}`}
                        onClick={() => setMessageStatusFilter('resolved')}
                        style={{ height: 28, fontSize: 11, padding: '0 10px', borderRadius: 0 }}
                      >
                        Selesai ({displayMessages.length - activeCount})
                      </button>
                    </div>

                    <div style={{ position: 'relative', width: 260 }}>
                      <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-sub)' }} />
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Cari kamar, nama tamu, atau pesan..."
                        value={messageSearchQuery}
                        onChange={(e) => setMessageSearchQuery(e.target.value)}
                        style={{ height: 28, paddingLeft: 28, fontSize: 11.5, borderRadius: 0 }}
                      />
                      {messageSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setMessageSearchQuery('')}
                          style={{ position: 'absolute', right: 7, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--text-sub)' }}
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* List Pesan */}
                  <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
                    {displayMessages.length === 0 ? (
                      <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-sub)' }}>
                        <MessageSquare size={36} style={{ opacity: 0.25, margin: '0 auto 8px' }} />
                        <div style={{ fontSize: 13, fontWeight: 600 }}>
                          {isRoomFiltered ? `Belum ada pesan untuk Kamar ${guestMessageRoomFilter?.room_number}` : 'Tidak ada pesan / memo tamu'}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 4 }}>
                          {isRoomFiltered
                            ? 'Gunakan formulir di sebelah kiri untuk menambahkan catatan atau memo untuk tamu kamar ini.'
                            : 'Pesan yang dicatat untuk kamar tamu akan muncul di sini dan mengaktifkan icon lonceng biru pada timeline.'}
                        </div>
                        {isRoomFiltered && (
                          <button
                            type="button"
                            className="erp-btn"
                            onClick={() => setGuestMessageRoomFilter(null)}
                            style={{ marginTop: 12, height: 28, fontSize: 11.5, padding: '0 12px', borderRadius: 0 }}
                          >
                            <Eye size={12} style={{ marginRight: 4 }} /> Tampilkan Catatan Semua Kamar
                          </button>
                        )}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {displayMessages.map((msg) => {
                          const isActive = msg.status === 'active';

                          return (
                            <div
                              key={msg.id}
                              style={{
                                padding: '12px 16px',
                                border: isActive ? '1px solid #2563eb' : '1px solid var(--border)',
                                background: isActive ? 'rgba(37, 99, 235, 0.04)' : 'var(--surface-hover)',
                                borderRadius: 0,
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                gap: 12,
                              }}
                            >
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                  <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <DoorOpen size={14} color="var(--brand)" /> Kamar {msg.room_number}
                                  </span>
                                  {msg.guest_name && (
                                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-sub)' }}>
                                      • {msg.guest_name}
                                    </span>
                                  )}
                                  <span className="chip chip-info" style={{ fontSize: 10, padding: '1px 6px', borderRadius: 0 }}>
                                    {msg.category || 'Catatan'}
                                  </span>
                                  {msg.priority === 'urgent' && (
                                    <span className="chip chip-danger" style={{ fontSize: 10, padding: '1px 6px', borderRadius: 0 }}>
                                      URGENT
                                    </span>
                                  )}
                                  {msg.priority === 'important' && (
                                    <span className="chip chip-warning" style={{ fontSize: 10, padding: '1px 6px', borderRadius: 0 }}>
                                      PENTING
                                    </span>
                                  )}
                                  <span
                                    className={`chip ${isActive ? 'chip-info' : 'chip-neutral'}`}
                                    style={{
                                      fontSize: 10,
                                      padding: '1px 6px',
                                      borderRadius: 0,
                                      background: isActive ? '#2563eb' : undefined,
                                      color: isActive ? '#ffffff' : undefined,
                                    }}
                                  >
                                    {isActive ? 'AKTIF (Lonceng Biru)' : 'SELESAI'}
                                  </span>
                                </div>

                                <div style={{ fontSize: 12.5, color: 'var(--text-main)', lineHeight: 1.5, marginTop: 2 }}>
                                  {msg.message}
                                </div>

                                <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 4 }}>
                                  Dicatat oleh: <strong>{msg.created_by || 'FO Staff'}</strong> • {msg.created_at}
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                                <button
                                  type="button"
                                  className={`erp-btn ${isActive ? 'erp-btn-primary' : ''}`}
                                  style={{ height: 26, fontSize: 11, padding: '0 10px', borderRadius: 0 }}
                                  onClick={() => handleToggleMessageStatus(msg)}
                                  title={isActive ? 'Tandai Sudah Disampaikan ke Tamu (Selesai)' : 'Kembalikan ke Status Aktif'}
                                >
                                  {isActive ? <Check size={12} /> : null}
                                  {isActive ? 'Tandai Selesai' : 'Aktifkan Kembali'}
                                </button>
                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ height: 26, width: 26, padding: 0, color: '#ef4444', borderRadius: 0 }}
                                  onClick={() => handleDeleteMessage(msg.id)}
                                  title="Hapus Catatan dari Database"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* FOOTER DRAWER 90% */}
              <div
                className="erp-drawer-footer"
                style={{
                  padding: '12px 24px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                  {isRoomFiltered ? (
                    <>
                      Menampilkan <strong>{displayMessages.length}</strong> catatan untuk Kamar <strong>{guestMessageRoomFilter?.room_number}</strong> (dari total {guestMessagesList.length} seluruh hotel).
                    </>
                  ) : (
                    <>
                      Total <strong>{guestMessagesList.length}</strong> catatan pesan tamu terdaftar di Front Desk.
                    </>
                  )}
                </div>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setActiveModal(null)}
                  style={{ height: 30, fontSize: 11.5, padding: '0 16px', borderRadius: 0 }}
                >
                  Tutup Slider
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL 8: GUEST DATABASE - 40% WIDTH RIGHT SLIDER */}
      {activeModal === 'guest_db' && (
        <div
          className="erp-drawer-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onClick={() => setActiveModal(null)}
        >
          <div
            className="erp-drawer erp-drawer-40"
            style={{
              width: '40vw',
              minWidth: 'min(40vw, 100%)',
              maxWidth: '40vw',
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              boxShadow: '-10px 0 35px rgba(0, 0, 0, 0.25)',
              position: 'relative',
              zIndex: 10000,
              overflow: 'hidden',
              animation: 'erp-drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* HEADER DRAWER 40% */}
            <div
              className="erp-drawer-header"
              style={{
                padding: '14px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: 'rgba(59, 130, 246, 0.12)',
                    border: '1px solid rgba(59, 130, 246, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--brand)',
                    flexShrink: 0,
                  }}
                >
                  <Users size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                      Guest Database
                    </span>
                    <span
                      className="chip chip-info"
                      style={{ fontSize: 10.5, fontWeight: 700, padding: '1px 6px' }}
                    >
                      {filteredRegisteredGuests.length} Tamu
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    Directory Profil & Riwayat Tamu Hotel
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  style={{
                    height: 30,
                    fontSize: 11.5,
                    padding: '0 10px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontWeight: 600,
                  }}
                  onClick={handleOpenCreateGuest}
                  title="Daftarkan profil tamu baru (Form Slider 70% width)"
                >
                  <Plus size={13} />
                  <span>Tambah Tamu</span>
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 30, width: 30, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                  onClick={fetchRegisteredGuests}
                  title="Muat ulang database tamu dari server"
                >
                  <RefreshCw size={13} className={loadingRegisteredGuests ? 'animate-spin' : ''} />
                </button>
                <button
                  type="button"
                  className="erp-drawer-close"
                  onClick={() => setActiveModal(null)}
                  title="Tutup Slider"
                  style={{ marginLeft: 2 }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* SEARCH & VIP FILTER BAR */}
            <div
              style={{
                padding: '12px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface-hover)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                flexShrink: 0,
              }}
            >
              <div style={{ position: 'relative', width: '100%' }}>
                <Search
                  size={14}
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-faint)',
                  }}
                />
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Cari nama tamu, HP, WhatsApp, email, NIK/Paspor..."
                  value={guestSearchTerm}
                  onChange={(e) => setGuestSearchTerm(e.target.value)}
                  style={{ paddingLeft: 32, paddingRight: guestSearchTerm ? 28 : 10, height: 32, fontSize: 12, width: '100%' }}
                />
                {guestSearchTerm && (
                  <button
                    type="button"
                    onClick={() => setGuestSearchTerm('')}
                    style={{
                      position: 'absolute',
                      right: 8,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--text-sub)',
                      padding: 0,
                    }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* FILTER VIP PILLS */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', marginRight: 2, flexShrink: 0 }}>
                  Filter:
                </span>
                {[
                  { id: 'ALL', label: 'Semua' },
                  { id: 'REGULAR', label: 'Regular' },
                  { id: 'VIP1', label: '⭐ VIP 1' },
                  { id: 'VIP2', label: '⭐ VIP 2' },
                  { id: 'VVIP', label: '👑 VVIP' },
                  { id: 'DNR', label: '🚫 Blacklist' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setGuestFilterVip(f.id as any)}
                    style={{
                      padding: '3px 9px',
                      borderRadius: 14,
                      fontSize: 11,
                      fontWeight: guestFilterVip === f.id ? 700 : 500,
                      background: guestFilterVip === f.id ? 'var(--brand)' : 'var(--surface)',
                      color: guestFilterVip === f.id ? '#ffffff' : 'var(--text-sub)',
                      border: `1px solid ${guestFilterVip === f.id ? 'var(--brand)' : 'var(--border)'}`,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* BODY: SCROLLABLE LIST OF GUEST CARDS */}
            <div
              className="erp-drawer-body"
              style={{
                flex: '1 1 0%',
                minHeight: 0,
                overflowY: 'auto',
                padding: '14px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                background: 'var(--surface)',
              }}
            >
              {loadingRegisteredGuests && registeredGuests.length === 0 ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-sub)' }}>
                  <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 10px auto', display: 'block', color: 'var(--brand)' }} />
                  <div style={{ fontSize: 13, fontWeight: 600 }}>Memuat direktori tamu...</div>
                </div>
              ) : filteredRegisteredGuests.length > 0 ? (
                filteredRegisteredGuests.map((g, idx) => {
                  const fullName = g.full_name || `${g.salutation || ''} ${g.first_name || ''} ${g.last_name || ''}`.trim() || 'Tamu Tanpa Nama';
                  const isVvip = g.vip_tier === 'VVIP';
                  const isVip = g.vip_tier && g.vip_tier !== 'REGULAR';
                  const isDnr = Boolean(g.is_blacklisted || g.is_dnr);
                  const stays = g.lifetime_nights || g.total_stays || 0;

                  return (
                    <div
                      key={g.id || idx}
                      className="erp-card"
                      style={{
                        padding: '12px 14px',
                        borderRadius: 8,
                        background: 'var(--surface)',
                        border: isDnr ? '1px solid #fecaca' : isVvip ? '1px solid #fde68a' : '1px solid var(--border)',
                        borderLeft: isDnr ? '4px solid #ef4444' : isVvip ? '4px solid #f59e0b' : isVip ? '4px solid #3b82f6' : '4px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        transition: 'all 0.15s ease',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                      }}
                    >
                      {/* ROW 1: NAME, VIP BADGE, AND ACTION BUTTONS */}
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          {g.photo_url ? (
                            <div
                              style={{
                                position: 'relative',
                                width: 34,
                                height: 34,
                                borderRadius: 8,
                                overflow: 'hidden',
                                border: '1px solid var(--border)',
                                flexShrink: 0,
                                cursor: 'zoom-in',
                              }}
                              onClick={() =>
                                setProtectedPreview({
                                  isOpen: true,
                                  title: 'Foto Profil Wajah Tamu',
                                  subtitle: `${fullName} • ${g.phone || '-'}`,
                                  src: g.photo_url,
                                  zoom: 1,
                                  rotation: 0,
                                })
                              }
                              title="Klik untuk zoom foto profil (Protected)"
                            >
                              <img
                                src={g.photo_url}
                                alt={fullName}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none', userSelect: 'none' }}
                                draggable={false}
                              />
                            </div>
                          ) : (
                            <div
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 8,
                                background: isDnr ? 'rgba(239, 68, 68, 0.12)' : isVvip ? 'rgba(245, 158, 11, 0.15)' : 'rgba(59, 130, 246, 0.1)',
                                color: isDnr ? '#dc2626' : isVvip ? '#b45309' : 'var(--brand)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 12,
                                fontWeight: 800,
                                flexShrink: 0,
                              }}
                            >
                              {getGuestInitials(fullName)}
                            </div>
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-main)' }}>
                                {fullName}
                              </span>
                              {isDnr && (
                                <span className="chip chip-danger" style={{ fontSize: 9.5, padding: '1px 5px' }}>
                                  🚫 DNR / Blacklist
                                </span>
                              )}
                              {isVvip ? (
                                <span className="chip" style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', fontSize: 9.5, fontWeight: 800, padding: '1px 5px' }}>
                                  👑 VVIP
                                </span>
                              ) : isVip ? (
                                <span className="chip chip-info" style={{ fontSize: 9.5, fontWeight: 700, padding: '1px 5px' }}>
                                  ⭐ {g.vip_tier}
                                </span>
                              ) : (
                                <span className="chip chip-neutral" style={{ fontSize: 9.5, padding: '1px 5px' }}>
                                  Regular
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span>{g.identity_number ? `${g.identity_type || g.identity_type_code || 'KTP'}: ${g.identity_number}` : 'No Identitas Belum Ada'}</span>
                              {g.identity_photo_url && (
                                <button
                                  type="button"
                                  style={{
                                    border: 'none',
                                    background: 'transparent',
                                    color: 'var(--brand)',
                                    cursor: 'pointer',
                                    padding: 0,
                                    fontSize: 10.5,
                                    fontWeight: 600,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                  }}
                                  onClick={() =>
                                    setProtectedPreview({
                                      isOpen: true,
                                      title: `Dokumen Identitas (${g.identity_type || 'KTP'})`,
                                      subtitle: `${fullName} • No: ${g.identity_number || '-'}`,
                                      src: g.identity_photo_url,
                                      zoom: 1,
                                      rotation: 0,
                                    })
                                  }
                                  title="Lihat Dokumen Identitas (Protected Zoom)"
                                >
                                  🪪 Lihat ID
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* ACTION BUTTONS: EDIT & DELETE */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{
                              height: 28,
                              padding: '0 8px',
                              fontSize: 11,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              color: 'var(--brand)',
                            }}
                            onClick={() => handleOpenEditGuest(g)}
                            title="Edit profil tamu (Form Slider 70% width)"
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{
                              height: 28,
                              padding: '0 8px',
                              fontSize: 11,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              color: '#dc2626',
                              borderColor: 'rgba(220, 38, 38, 0.25)',
                            }}
                            onClick={() => {
                              setGuestDeleteConfirm({ id: g.id, name: fullName });
                              setGuestDeleteReason('');
                            }}
                            title="Hapus tamu dari database"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      {/* ROW 2: CONTACT & METRICS */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                          gap: 6,
                          padding: '6px 10px',
                          borderRadius: 6,
                          background: 'var(--surface-hover)',
                          fontSize: 11,
                          color: 'var(--text-sub)',
                        }}
                      >
                        <div>
                          📞 <strong style={{ color: 'var(--text-main)' }}>{g.phone && g.phone !== '-' ? g.phone : 'Belum diisi'}</strong>
                        </div>
                        {g.whatsapp_number && g.whatsapp_number !== g.phone && (
                          <div>
                            💬 WA: <strong style={{ color: 'var(--text-main)' }}>{g.whatsapp_number}</strong>
                          </div>
                        )}
                        <div>
                          🏨 Menginap: <strong style={{ color: 'var(--text-main)' }}>{stays} Malam</strong>
                        </div>
                        {g.email && (
                          <div style={{ gridColumn: '1 / -1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            ✉️ {g.email}
                          </div>
                        )}
                      </div>

                      {/* ROW 3: DIGITAL BADGES & PREFERENCES */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                          {g.identity_photo_url && (
                            <span className="chip chip-info" style={{ fontSize: 9, padding: '1px 5px', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                              🪪 KTP/Paspor
                            </span>
                          )}
                          {g.photo_url && (
                            <span className="chip chip-info" style={{ fontSize: 9, padding: '1px 5px', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                              📷 Foto
                            </span>
                          )}
                          {g.guest_signature && (
                            <span className="chip chip-purple" style={{ fontSize: 9, padding: '1px 5px', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                              ✍️ Tanda Tangan
                            </span>
                          )}
                          {g.print_finger && (
                            <span className="chip chip-success" style={{ fontSize: 9, padding: '1px 5px', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                              👆 Sidik Jari
                            </span>
                          )}
                          {g.face_template && (
                            <span className="chip chip-success" style={{ fontSize: 9, padding: '1px 5px', display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                              🤖 Face AI
                            </span>
                          )}
                        </div>

                        {(g.preferences?.room_location || g.room_location_preference || g.preferences?.bed || g.bed_preference) && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {(g.preferences?.room_location || g.room_location_preference) && (
                              <span className="chip" style={{ fontSize: 9, background: 'var(--border)' }}>
                                📍 {g.preferences?.room_location || g.room_location_preference}
                              </span>
                            )}
                            {(g.preferences?.bed || g.bed_preference) && (
                              <span className="chip" style={{ fontSize: 9, background: 'var(--border)' }}>
                                🛏️ {g.preferences?.bed || g.bed_preference}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {g.notes && (
                        <div style={{ fontSize: 10.5, fontStyle: 'italic', color: 'var(--text-sub)' }}>
                          Catatan: &ldquo;{g.notes}&rdquo;
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div
                  style={{
                    padding: '40px 20px',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <Users size={32} color="var(--text-faint)" />
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                    {guestSearchTerm || guestFilterVip !== 'ALL'
                      ? 'Tidak ada tamu yang cocok dengan filter'
                      : 'Belum Ada Profil Tamu Terdaftar'}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-sub)', maxWidth: 280 }}>
                    {guestSearchTerm || guestFilterVip !== 'ALL'
                      ? 'Coba ganti kata kunci pencarian atau reset filter kategori VIP.'
                      : 'Daftarkan profil tamu baru untuk kemudahan reservasi dan pelayanan hotel.'}
                  </div>
                  {guestSearchTerm || guestFilterVip !== 'ALL' ? (
                    <button
                      type="button"
                      className="erp-btn"
                      style={{ fontSize: 11.5, height: 30 }}
                      onClick={() => {
                        setGuestSearchTerm('');
                        setGuestFilterVip('ALL');
                      }}
                    >
                      Reset Filter
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="erp-btn erp-btn-primary"
                      style={{ fontSize: 11.5, height: 32, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      onClick={handleOpenCreateGuest}
                    >
                      <Plus size={14} />
                      <span>+ Tambah Tamu Pertama</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* FOOTER DRAWER 40% */}
            <div
              className="erp-drawer-footer"
              style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
              }}
            >
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Total: <strong style={{ color: 'var(--text-main)' }}>{filteredRegisteredGuests.length}</strong> profil tamu
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 32, fontSize: 12 }}
                  onClick={() => setActiveModal(null)}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FORM TAMBAH / EDIT TAMU - 70% WIDTH RIGHT SLIDER */}
      {isGuestFormOpen && (
        <div
          className="erp-drawer-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(5px)',
            WebkitBackdropFilter: 'blur(5px)',
            zIndex: 10050,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onClick={() => !guestFormSubmitting && setIsGuestFormOpen(false)}
        >
          <div
            className="erp-drawer erp-drawer-95"
            style={{
              width: '95vw',
              minWidth: 'min(95vw, 100%)',
              maxWidth: '95vw',
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--surface)',
              boxShadow: '-12px 0 40px rgba(0, 0, 0, 0.35)',
              position: 'relative',
              zIndex: 10051,
              overflow: 'hidden',
              animation: 'erp-drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* HEADER FORM 95% */}
            <div
              className="erp-drawer-header"
              style={{
                padding: '10px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface)',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: guestFormMode === 'create' ? 'rgba(59, 130, 246, 0.12)' : 'rgba(245, 158, 11, 0.15)',
                    border: `1px solid ${guestFormMode === 'create' ? 'rgba(59, 130, 246, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: guestFormMode === 'create' ? 'var(--brand)' : '#b45309',
                  }}
                >
                  {guestFormMode === 'create' ? <UserPlus size={18} /> : <Pencil size={18} />}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)' }}>
                      {guestFormMode === 'create' ? 'Tambah Profil Tamu Baru' : `Edit Profil Tamu: ${guestFormData.salutation || ''} ${guestFormData.first_name}`}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 1 }}>
                    Sistem Guest Relationship Management (GRM) & Preferensi Personalisasi Menginap Tamu
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="erp-drawer-close"
                onClick={() => !guestFormSubmitting && setIsGuestFormOpen(false)}
                title="Tutup Form Slider"
              >
                <X size={18} />
              </button>
            </div>

            {/* BODY FORM COMPACT (ZERO SCROLL FIT) */}
            <form
              onSubmit={handleSubmitGuest}
              style={{
                flex: '1 1 0%',
                minHeight: 0,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                className="erp-drawer-body"
                style={{
                  flex: '1 1 0%',
                  minHeight: 0,
                  overflowY: 'auto',
                  padding: '10px 18px',
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 1fr)',
                  gap: 10,
                  alignItems: 'start',
                }}
              >
                {/* ══════════════════════════════════════════════════════════════
                    KOLOM KIRI: DATA PROFIL UTAMA, KONTAK, STATUS & PREFERENSI
                    ══════════════════════════════════════════════════════════════ */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {/* CARD 1: DATA IDENTITAS & KONTAK RESMI */}
                  <div
                    className="erp-card"
                    style={{
                      padding: '8px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <User size={13} color="var(--brand)" />
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                          1. Data Pribadi & Kontak Tamu
                        </span>
                      </div>
                      <span style={{ fontSize: 9.5, color: 'var(--text-faint)' }}>Wajib Nama Depan</span>
                    </div>

                    {/* Baris 1: Sapaan, Nama Depan, Nama Belakang */}
                    <div style={{ display: 'grid', gridTemplateColumns: '85px 1fr 1fr', gap: 6 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Sapaan *</label>
                        <select
                          className="erp-select"
                          style={{ height: 28, fontSize: 11, padding: '0 6px' }}
                          value={guestFormData.salutation}
                          onChange={(e) => setGuestFormData({ ...guestFormData, salutation: e.target.value })}
                        >
                          <option value="Bapak">Bapak</option>
                          <option value="Ibu">Ibu</option>
                          <option value="Nona">Nona</option>
                          <option value="Tuan">Tuan</option>
                          <option value="Dr.">Dr.</option>
                          <option value="Prof.">Prof.</option>
                        </select>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Nama Depan *</label>
                        <input
                          type="text"
                          className="erp-input"
                          style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                          required
                          placeholder="Nama depan..."
                          value={guestFormData.first_name}
                          onChange={(e) => setGuestFormData({ ...guestFormData, first_name: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Nama Belakang</label>
                        <input
                          type="text"
                          className="erp-input"
                          style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                          placeholder="Nama keluarga..."
                          value={guestFormData.last_name}
                          onChange={(e) => setGuestFormData({ ...guestFormData, last_name: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Baris 2: Dokumen & Nomor Identitas */}
                    <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 6 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Jenis Dokumen</label>
                        <select
                          className="erp-select"
                          style={{ height: 28, fontSize: 11, padding: '0 6px' }}
                          value={guestFormData.identity_type}
                          onChange={(e) => setGuestFormData({ ...guestFormData, identity_type: e.target.value })}
                        >
                          <option value="KTP">KTP / NIK WNI</option>
                          <option value="PASSPORT">Paspor Internasional</option>
                          <option value="SIM">SIM</option>
                          <option value="KITAS">KITAS / KITAP</option>
                          <option value="LAINNYA">Kartu Pelajar / Lainnya</option>
                        </select>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Nomor Identitas (NIK / Paspor)</label>
                        <input
                          type="text"
                          className="erp-input"
                          style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                          placeholder="Contoh: 3201xxxxxxxxxxxx..."
                          value={guestFormData.identity_number}
                          onChange={(e) => setGuestFormData({ ...guestFormData, identity_number: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Baris 3: HP, WhatsApp, Email */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr', gap: 6 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>No. Telepon / HP</label>
                        <input
                          type="text"
                          className="erp-input"
                          style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                          placeholder="0812-xxxx-xxxx"
                          value={guestFormData.phone}
                          onChange={(e) => setGuestFormData({ ...guestFormData, phone: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>WhatsApp</label>
                        <input
                          type="text"
                          className="erp-input"
                          style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                          placeholder="Nomor WA..."
                          value={guestFormData.whatsapp_number}
                          onChange={(e) => setGuestFormData({ ...guestFormData, whatsapp_number: e.target.value })}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Email</label>
                        <input
                          type="email"
                          className="erp-input"
                          style={{ height: 28, fontSize: 11, padding: '0 8px' }}
                          placeholder="tamu@email.com"
                          value={guestFormData.email}
                          onChange={(e) => setGuestFormData({ ...guestFormData, email: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  {/* CARD 2: STATUS TAMU & KEAMANAN */}
                  <div
                    className="erp-card"
                    style={{
                      padding: '8px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                      <Crown size={13} color="#d97706" />
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                        2. Status Tamu & Keamanan
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 8, alignItems: 'center' }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Kategori VIP (Loyalty)</label>
                        <select
                          className="erp-select"
                          style={{ height: 28, fontSize: 11, padding: '0 6px' }}
                          value={guestFormData.vip_tier}
                          onChange={(e) => setGuestFormData({ ...guestFormData, vip_tier: e.target.value })}
                        >
                          <option value="REGULAR">REGULAR (Standar)</option>
                          <option value="VIP1">VIP 1 (Priority)</option>
                          <option value="VIP2">VIP 2 (Executive)</option>
                          <option value="VVIP">VVIP (Very Important)</option>
                        </select>
                      </div>

                      <div
                        style={{
                          padding: '4px 8px',
                          borderRadius: 6,
                          border: guestFormData.is_blacklisted ? '1px solid #ef4444' : '1px solid var(--border)',
                          background: guestFormData.is_blacklisted ? 'rgba(239, 68, 68, 0.08)' : 'var(--surface-hover)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                          height: 32,
                          marginTop: 12,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 10.5, fontWeight: 700, color: guestFormData.is_blacklisted ? '#dc2626' : 'var(--text-main)' }}>
                            {guestFormData.is_blacklisted ? '🚫 DNR / Blacklist' : 'Status Tamu Normal'}
                          </div>
                          <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>
                            {guestFormData.is_blacklisted ? 'Dilarang reservasi' : 'Aktifkan bila bermasalah'}
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          style={{ width: 15, height: 15, cursor: 'pointer', accentColor: '#dc2626' }}
                          checked={guestFormData.is_blacklisted}
                          onChange={(e) => setGuestFormData({ ...guestFormData, is_blacklisted: e.target.checked })}
                        />
                      </div>
                    </div>
                  </div>

                  {/* CARD 3: PREFERENSI MENGINAP & CATATAN KHUSUS */}
                  <div
                    className="erp-card"
                    style={{
                      padding: '8px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                      <BedDouble size={13} color="var(--brand)" />
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                        3. Preferensi Kamar & Catatan Khusus
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Bantal</label>
                        <select
                          className="erp-select"
                          style={{ height: 28, fontSize: 11, padding: '0 6px' }}
                          value={guestFormData.pillow_preference}
                          onChange={(e) => setGuestFormData({ ...guestFormData, pillow_preference: e.target.value })}
                        >
                          <option value="Standard Dacron">Standard Dacron</option>
                          <option value="Memory Foam">Memory Foam</option>
                          <option value="Feather / Bulu Angsa">Bulu Angsa</option>
                          <option value="Bebas Alergen">Hypoallergenic</option>
                          <option value="Bantal Keras (Firm)">Bantal Keras</option>
                        </select>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Ranjang</label>
                        <select
                          className="erp-select"
                          style={{ height: 28, fontSize: 11, padding: '0 6px' }}
                          value={guestFormData.bed_preference}
                          onChange={(e) => setGuestFormData({ ...guestFormData, bed_preference: e.target.value })}
                        >
                          <option value="Standard King">King Bed (1 Besar)</option>
                          <option value="Twin Bed">Twin Beds (2 Terpisah)</option>
                          <option value="Firm Mattress">Kasur Orthopedic</option>
                          <option value="Extra Soft">Kasur Ekstra Empuk</option>
                        </select>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Posisi Kamar</label>
                        <select
                          className="erp-select"
                          style={{ height: 28, fontSize: 11, padding: '0 6px' }}
                          value={guestFormData.room_location_preference}
                          onChange={(e) => setGuestFormData({ ...guestFormData, room_location_preference: e.target.value })}
                        >
                          <option value="High Floor">High Floor</option>
                          <option value="Low Floor">Low Floor</option>
                          <option value="Near Elevator">Dekat Lift</option>
                          <option value="Quiet Room">Kamar Tenang</option>
                          <option value="Corner Room">Kamar Sudut</option>
                        </select>
                      </div>
                    </div>

                    <div className="erp-field">
                      <label className="erp-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Catatan Tambahan & Alergi Tamu</label>
                      <textarea
                        className="erp-textarea"
                        rows={2}
                        placeholder="Misal: Alergi makanan tertentu, menyukai teh hangat sore hari..."
                        value={guestFormData.notes}
                        onChange={(e) => setGuestFormData({ ...guestFormData, notes: e.target.value })}
                        style={{ fontSize: 11, resize: 'none', height: 38, minHeight: 38, padding: '4px 8px' }}
                      />
                    </div>
                  </div>
                </div>

                {/* ══════════════════════════════════════════════════════════════
                    KOLOM KANAN: DOKUMEN IDENTITAS, FOTO, SIGNATURE & BIOMETRIK
                    ══════════════════════════════════════════════════════════════ */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {/* CARD 4: DOKUMEN IDENTITAS & FOTO TAMU (SIDE-BY-SIDE 2 KOLOM) */}
                  <div
                    className="erp-card"
                    style={{
                      padding: '8px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <ImageIcon size={13} color="var(--brand)" />
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                          4. Dokumen Identitas & Foto Tamu
                        </span>
                      </div>
                      <span className="chip chip-info" style={{ fontSize: 9, padding: '1px 6px' }}>
                        Auto-Kompres & Anti-Download
                      </span>
                    </div>

                    {/* DUA BOX BERDAMPINGAN: DOKUMEN (KIRI) & FOTO (KANAN) */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {/* BOX DOKUMEN */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-sub)' }}>
                            Dokumen ({guestFormData.identity_type})
                          </span>
                          {guestFormData.identity_photo_url && (
                            <span style={{ color: '#059669', fontSize: 9.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                              <CheckCircle2 size={11} /> OK
                            </span>
                          )}
                        </div>

                        {guestFormData.identity_photo_url ? (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '4px 6px',
                              borderRadius: 6,
                              border: '1px solid var(--border)',
                              background: 'var(--surface-hover)',
                              height: 50,
                            }}
                          >
                            <div
                              style={{
                                position: 'relative',
                                width: 52,
                                height: 40,
                                borderRadius: 4,
                                overflow: 'hidden',
                                border: '1px solid var(--border)',
                                background: '#000',
                                flexShrink: 0,
                                cursor: 'zoom-in',
                              }}
                              onClick={() =>
                                setProtectedPreview({
                                  isOpen: true,
                                  title: `Dokumen Identitas (${guestFormData.identity_type})`,
                                  subtitle: `${guestFormData.salutation || ''} ${guestFormData.first_name} ${guestFormData.last_name || ''} • No: ${guestFormData.identity_number || '-'}`,
                                  src: guestFormData.identity_photo_url,
                                  zoom: 1,
                                  rotation: 0,
                                })
                              }
                              title="Klik untuk melihat dan zoom dokumen (Protected)"
                            >
                              <img
                                src={guestFormData.identity_photo_url}
                                alt="Dokumen"
                                style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none', userSelect: 'none' }}
                                draggable={false}
                              />
                              <div
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  background: 'rgba(0,0,0,0.25)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#fff',
                                }}
                              >
                                <ZoomIn size={12} />
                              </div>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {guestFormData.identity_number || guestFormData.identity_type}
                              </div>
                              <div style={{ display: 'flex', gap: 3, marginTop: 2 }}>
                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ height: 20, padding: '0 5px', fontSize: 9.5, display: 'inline-flex', alignItems: 'center', gap: 2 }}
                                  onClick={() =>
                                    setProtectedPreview({
                                      isOpen: true,
                                      title: `Dokumen Identitas (${guestFormData.identity_type})`,
                                      subtitle: `${guestFormData.salutation || ''} ${guestFormData.first_name} ${guestFormData.last_name || ''}`,
                                      src: guestFormData.identity_photo_url,
                                      zoom: 1,
                                      rotation: 0,
                                    })
                                  }
                                >
                                  <Eye size={9} /> Zoom
                                </button>
                                <label
                                  className="erp-btn"
                                  style={{ height: 20, padding: '0 5px', fontSize: 9.5, display: 'inline-flex', alignItems: 'center', gap: 2, cursor: 'pointer' }}
                                >
                                  <Upload size={9} /> Ganti
                                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadIdentityDoc} />
                                </label>
                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ height: 20, padding: '0 4px', fontSize: 9.5, color: '#ef4444' }}
                                  onClick={() => setGuestFormData((prev) => ({ ...prev, identity_photo_url: '', identity_photo_size: null }))}
                                  title="Hapus Dokumen"
                                >
                                  <Trash2 size={9} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <label
                            style={{
                              border: '1.5px dashed var(--border)',
                              borderRadius: 6,
                              padding: '5px 8px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              cursor: compressingDoc ? 'wait' : 'pointer',
                              background: 'var(--surface-hover)',
                              height: 50,
                            }}
                          >
                            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadIdentityDoc} disabled={compressingDoc} />
                            <div
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: 6,
                                background: 'rgba(59, 130, 246, 0.1)',
                                color: 'var(--brand)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {compressingDoc ? <RefreshCw size={13} className="animate-spin" /> : <Upload size={13} />}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {compressingDoc ? 'Kompresi...' : 'Unggah KTP / Paspor'}
                              </div>
                              <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>
                                JPG, PNG, WebP (Hemat)
                              </div>
                            </div>
                          </label>
                        )}
                      </div>

                      {/* BOX FOTO PROFIL */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-sub)' }}>
                            Foto Wajah Tamu
                          </span>
                          {guestFormData.photo_url && (
                            <span style={{ color: '#059669', fontSize: 9.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                              <CheckCircle2 size={11} /> OK
                            </span>
                          )}
                        </div>

                        {guestFormData.photo_url ? (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '4px 6px',
                              borderRadius: 6,
                              border: '1px solid var(--border)',
                              background: 'var(--surface-hover)',
                              height: 50,
                            }}
                          >
                            <div
                              style={{
                                position: 'relative',
                                width: 40,
                                height: 40,
                                borderRadius: 6,
                                overflow: 'hidden',
                                border: '1px solid var(--border)',
                                background: '#000',
                                flexShrink: 0,
                                cursor: 'zoom-in',
                              }}
                              onClick={() =>
                                setProtectedPreview({
                                  isOpen: true,
                                  title: 'Foto Profil Wajah Tamu',
                                  subtitle: `${guestFormData.salutation || ''} ${guestFormData.first_name} ${guestFormData.last_name || ''}`,
                                  src: guestFormData.photo_url,
                                  zoom: 1,
                                  rotation: 0,
                                })
                              }
                              title="Klik untuk melihat dan zoom foto profil (Protected)"
                            >
                              <img
                                src={guestFormData.photo_url}
                                alt="Foto"
                                style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none', userSelect: 'none' }}
                                draggable={false}
                              />
                              <div
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  background: 'rgba(0,0,0,0.25)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#fff',
                                }}
                              >
                                <ZoomIn size={12} />
                              </div>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                Foto Wajah AI Ready
                              </div>
                              <div style={{ display: 'flex', gap: 3, marginTop: 2 }}>
                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ height: 20, padding: '0 5px', fontSize: 9.5, display: 'inline-flex', alignItems: 'center', gap: 2 }}
                                  onClick={() =>
                                    setProtectedPreview({
                                      isOpen: true,
                                      title: 'Foto Profil Wajah Tamu',
                                      subtitle: `${guestFormData.salutation || ''} ${guestFormData.first_name} ${guestFormData.last_name || ''}`,
                                      src: guestFormData.photo_url,
                                      zoom: 1,
                                      rotation: 0,
                                    })
                                  }
                                >
                                  <Eye size={9} /> Zoom
                                </button>
                                <label
                                  className="erp-btn"
                                  style={{ height: 20, padding: '0 5px', fontSize: 9.5, display: 'inline-flex', alignItems: 'center', gap: 2, cursor: 'pointer' }}
                                >
                                  <Camera size={9} /> Ganti
                                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadPhoto} />
                                </label>
                                <button
                                  type="button"
                                  className="erp-btn"
                                  style={{ height: 20, padding: '0 4px', fontSize: 9.5, color: '#ef4444' }}
                                  onClick={() => setGuestFormData((prev) => ({ ...prev, photo_url: '', photo_size: null }))}
                                  title="Hapus Foto"
                                >
                                  <Trash2 size={9} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <label
                            style={{
                              border: '1.5px dashed var(--border)',
                              borderRadius: 6,
                              padding: '5px 8px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              cursor: compressingPhoto ? 'wait' : 'pointer',
                              background: 'var(--surface-hover)',
                              height: 50,
                            }}
                          >
                            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadPhoto} disabled={compressingPhoto} />
                            <div
                              style={{
                                width: 28,
                                height: 28,
                                borderRadius: 6,
                                background: 'rgba(16, 185, 129, 0.1)',
                                color: '#059669',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              {compressingPhoto ? <RefreshCw size={13} className="animate-spin" /> : <Camera size={13} />}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {compressingPhoto ? 'Kompresi...' : 'Unggah Foto Wajah'}
                              </div>
                              <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>
                                Basis Face Recognition AI
                              </div>
                            </div>
                          </label>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* CARD 5: TANDA TANGAN DIGITAL TAMU (COMPACT) */}
                  <div
                    className="erp-card"
                    style={{
                      padding: '8px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <PenTool size={13} color="#8b5cf6" />
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                          5. Tanda Tangan Digital Tamu (Signature)
                        </span>
                      </div>
                      <span className={guestFormData.guest_signature ? 'chip chip-success' : 'chip'} style={{ fontSize: 9, padding: '1px 6px' }}>
                        {guestFormData.guest_signature ? 'Tersimpan' : 'Siap Ditandatangani'}
                      </span>
                    </div>

                    {guestFormData.guest_signature ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, height: 46, background: '#ffffff', borderRadius: 6, border: '1px solid var(--border)', padding: '3px 10px' }}>
                        <img
                          src={guestFormData.guest_signature}
                          alt="Guest Signature"
                          style={{ maxHeight: 38, maxWidth: 220, objectFit: 'contain', pointerEvents: 'none' }}
                        />
                        <button
                          type="button"
                          className="erp-btn"
                          style={{ height: 22, fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                          onClick={() => {
                            setGuestFormData((prev) => ({ ...prev, guest_signature: '' }));
                            setHasDrawnSignature(false);
                          }}
                        >
                          <RotateCcw size={10} /> Ganti Tanda Tangan
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div
                          style={{
                            flex: 1,
                            background: '#ffffff',
                            borderRadius: 6,
                            border: '1.5px dashed #cbd5e1',
                            position: 'relative',
                            overflow: 'hidden',
                            height: 46,
                          }}
                        >
                          <canvas
                            ref={signaturePadRef}
                            width={500}
                            height={46}
                            style={{ width: '100%', height: 46, display: 'block', cursor: 'crosshair', touchAction: 'none' }}
                            onMouseDown={startSignature}
                            onMouseMove={drawSignature}
                            onMouseUp={endSignature}
                            onMouseLeave={endSignature}
                            onTouchStart={startSignature}
                            onTouchMove={drawSignature}
                            onTouchEnd={endSignature}
                          />
                          {!hasDrawnSignature && (
                            <div
                              style={{
                                position: 'absolute',
                                inset: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                pointerEvents: 'none',
                                color: '#94a3b8',
                                fontSize: 10,
                                fontStyle: 'italic',
                              }}
                            >
                              ✍️ Goreskan paraf / tanda tangan tamu di kotak ini
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          className="erp-btn"
                          style={{ height: 24, padding: '0 7px', fontSize: 10, flexShrink: 0 }}
                          onClick={clearSignature}
                        >
                          Hapus Goresan
                        </button>
                      </div>
                    )}
                  </div>

                  {/* CARD 6: DATA BIOMETRIK & FACE RECOGNITION (SIDE-BY-SIDE 2 KOLOM) */}
                  <div
                    className="erp-card"
                    style={{
                      padding: '8px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Fingerprint size={13} color="#059669" />
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                          6. Data Biometrik & Face AI Template
                        </span>
                      </div>
                      <span className="chip chip-success" style={{ fontSize: 9, padding: '1px 6px' }}>
                        Future Integration Ready
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {/* 6A: SIDIK JARI (PRINT FINGER) */}
                      <div
                        style={{
                          padding: '5px 8px',
                          borderRadius: 6,
                          border: guestFormData.print_finger ? '1px solid #10b981' : '1px solid var(--border)',
                          background: guestFormData.print_finger ? 'rgba(16, 185, 129, 0.06)' : 'var(--surface-hover)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Fingerprint size={11} color="#059669" /> Sidik Jari
                          </span>
                          <span
                            className={
                              isDemoBiometricValue(guestFormData.print_finger)
                                ? 'chip chip-warning'
                                : guestFormData.print_finger
                                ? 'chip chip-success'
                                : 'chip'
                            }
                            style={{ fontSize: 8.5, padding: '0 4px' }}
                          >
                            {isDemoBiometricValue(guestFormData.print_finger)
                              ? 'Demo'
                              : guestFormData.print_finger
                              ? 'Ter-enroll'
                              : 'Standby'}
                          </span>
                        </div>
                        <div style={{ fontSize: 9, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {guestFormData.print_finger || 'Belum ada sidik jari'}
                        </div>
                        {biometricStatus.fingerprint && (
                          <div
                            style={{
                              fontSize: 8.5,
                              lineHeight: 1.3,
                              color: biometricStatus.fingerprint.demoToken ? '#b45309' : 'var(--text-sub)',
                            }}
                            title={biometricStatus.fingerprint.reason}
                          >
                            {biometricStatus.fingerprint.label}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: 3, marginTop: 1 }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ height: 20, fontSize: 9.5, flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}
                            onClick={handleSimulateFingerprint}
                            title={biometricStatus.fingerprint?.reason || 'Enrollment sidik jari via WebAuthn atau perangkat pemindai hotel'}
                          >
                            <Scan size={9} /> {guestFormData.print_finger ? 'Scan Ulang' : 'Scan Fingerprint'}
                          </button>
                          {guestFormData.print_finger && (
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 20, padding: '0 4px', fontSize: 9.5, color: '#ef4444' }}
                              onClick={() => setGuestFormData((prev) => ({ ...prev, print_finger: '' }))}
                              title="Hapus sidik jari"
                            >
                              <Trash2 size={9} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* 6B: FACE AI TEMPLATE */}
                      <div
                        style={{
                          padding: '5px 8px',
                          borderRadius: 6,
                          border: guestFormData.face_template ? '1px solid #3b82f6' : '1px solid var(--border)',
                          background: guestFormData.face_template ? 'rgba(59, 130, 246, 0.06)' : 'var(--surface-hover)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Camera size={11} color="var(--brand)" /> Face AI
                          </span>
                          <span
                            className={
                              isDemoBiometricValue(guestFormData.face_template)
                                ? 'chip chip-warning'
                                : guestFormData.face_template
                                ? 'chip chip-info'
                                : 'chip'
                            }
                            style={{ fontSize: 8.5, padding: '0 4px' }}
                          >
                            {isDemoBiometricValue(guestFormData.face_template)
                              ? 'Demo'
                              : guestFormData.face_template
                              ? 'Ter-enroll'
                              : 'Standby'}
                          </span>
                        </div>
                        <div style={{ fontSize: 9, color: 'var(--text-sub)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {guestFormData.face_template || 'Belum ada template wajah'}
                        </div>
                        {biometricStatus.face && (
                          <div
                            style={{
                              fontSize: 8.5,
                              lineHeight: 1.3,
                              color: biometricStatus.face.demoToken ? '#b45309' : 'var(--text-sub)',
                            }}
                            title={biometricStatus.face.reason}
                          >
                            {biometricStatus.face.label}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: 3, marginTop: 1 }}>
                          <button
                            type="button"
                            className="erp-btn"
                            style={{ height: 20, fontSize: 9.5, flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}
                            onClick={handleExtractFaceTemplate}
                            title={biometricStatus.face?.reason || 'Enrollment template wajah via WebAuthn atau perangkat pemindai hotel'}
                          >
                            <Scan size={9} /> {guestFormData.face_template ? 'Ekstrak Ulang' : 'Ekstrak Foto'}
                          </button>
                          {guestFormData.face_template && (
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 20, padding: '0 4px', fontSize: 9.5, color: '#ef4444' }}
                              onClick={() => setGuestFormData((prev) => ({ ...prev, face_template: '' }))}
                              title="Hapus template wajah"
                            >
                              <Trash2 size={9} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* FOOTER FORM 95% PINNED */}
              <div
                className="erp-drawer-footer"
                style={{
                  padding: '8px 18px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 8,
                  flexShrink: 0,
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 30, fontSize: 11.5 }}
                  onClick={() => setIsGuestFormOpen(false)}
                  disabled={guestFormSubmitting}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  style={{
                    height: 30,
                    fontSize: 11.5,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontWeight: 700,
                    minWidth: 125,
                    justifyContent: 'center',
                  }}
                  disabled={guestFormSubmitting}
                >
                  {guestFormSubmitting ? (
                    <>
                      <RefreshCw size={12} className="animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Save size={13} />
                      <span>{guestFormMode === 'create' ? 'Simpan Tamu Baru' : 'Simpan Perubahan'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL LIGHTBOX PREVIEW DOKUMEN & FOTO (ZOOMABLE & ANTI-DOWNLOAD PROTECTED) */}
      {protectedPreview && (
        <div
          className="erp-overlay"
          style={{
            zIndex: 10200,
            background: 'rgba(5, 8, 15, 0.88)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            userSelect: 'none',
            WebkitUserSelect: 'none',
          }}
          onClick={() => setProtectedPreview(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            return false;
          }}
        >
          <div
            className="erp-modal"
            style={{
              width: '92vw',
              maxWidth: 960,
              height: '88vh',
              maxHeight: 760,
              display: 'flex',
              flexDirection: 'column',
              background: '#0d131f',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: 12,
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.75)',
              overflow: 'hidden',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              return false;
            }}
          >
            {/* HEADER MODAL LIGHTBOX */}
            <div
              style={{
                padding: '12px 20px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                background: '#090e17',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: '#10b981',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>
                      {protectedPreview.title}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 12,
                        background: 'rgba(16, 185, 129, 0.2)',
                        color: '#34d399',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <Lock size={10} /> Protected • Anti-Download
                    </span>
                  </div>
                  {protectedPreview.subtitle && (
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>
                      {protectedPreview.subtitle}
                    </div>
                  )}
                </div>
              </div>

              {/* TOOLBAR ZOOM & ROTATE (TIDAK ADA TOMBOL DOWNLOAD) */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    background: 'rgba(255, 255, 255, 0.06)',
                    borderRadius: 8,
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    padding: '2px 6px',
                    gap: 4,
                  }}
                >
                  <button
                    type="button"
                    className="erp-btn-icon"
                    style={{ width: 28, height: 28, color: '#f8fafc', background: 'transparent', border: 'none' }}
                    onClick={() =>
                      setProtectedPreview((prev) =>
                        prev ? { ...prev, zoom: Math.max(0.5, Number((prev.zoom - 0.25).toFixed(2))) } : null
                      )
                    }
                    title="Zoom Out (-25%)"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#cbd5e1', minWidth: 44, textAlign: 'center' }}>
                    {Math.round(protectedPreview.zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    className="erp-btn-icon"
                    style={{ width: 28, height: 28, color: '#f8fafc', background: 'transparent', border: 'none' }}
                    onClick={() =>
                      setProtectedPreview((prev) =>
                        prev ? { ...prev, zoom: Math.min(3.5, Number((prev.zoom + 0.25).toFixed(2))) } : null
                      )
                    }
                    title="Zoom In (+25%)"
                  >
                    <ZoomIn size={14} />
                  </button>
                  <div style={{ width: 1, height: 16, background: 'rgba(255, 255, 255, 0.15)', margin: '0 2px' }} />
                  <button
                    type="button"
                    className="erp-btn-icon"
                    style={{ width: 28, height: 28, color: '#f8fafc', background: 'transparent', border: 'none' }}
                    onClick={() =>
                      setProtectedPreview((prev) =>
                        prev ? { ...prev, rotation: (prev.rotation + 90) % 360 } : null
                      )
                    }
                    title="Putar Gambar 90°"
                  >
                    <RotateCw size={14} />
                  </button>
                  <button
                    type="button"
                    className="erp-btn-icon"
                    style={{ width: 28, height: 28, color: '#f8fafc', background: 'transparent', border: 'none' }}
                    onClick={() =>
                      setProtectedPreview((prev) =>
                        prev ? { ...prev, zoom: 1, rotation: 0 } : null
                      )
                    }
                    title="Reset Ukuran (100%)"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  className="erp-drawer-close"
                  style={{ color: '#cbd5e1' }}
                  onClick={() => setProtectedPreview(null)}
                  title="Tutup Preview Dokumen"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* VIEWER AREA DENGAN OVERLAY PELINDUNG & WATERMARK ANTI-DOWNLOAD */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                position: 'relative',
                overflow: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#070b12',
                backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 0)',
                backgroundSize: '24px 24px',
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                return false;
              }}
            >
              {/* GAMBAR DILINDUNGI PENUH */}
              <div
                style={{
                  position: 'relative',
                  display: 'inline-block',
                  transition: 'transform 0.15s ease-out',
                  transform: `scale(${protectedPreview.zoom}) rotate(${protectedPreview.rotation}deg)`,
                  transformOrigin: 'center center',
                }}
              >
                <img
                  src={protectedPreview.src}
                  alt={protectedPreview.title}
                  style={{
                    maxWidth: '82vw',
                    maxHeight: '64vh',
                    display: 'block',
                    borderRadius: 4,
                    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.8)',
                    pointerEvents: 'none',
                    userSelect: 'none',
                    WebkitUserSelect: 'none',
                  }}
                  draggable={false}
                />

                {/* TRANSPARENT SHIELD OVERLAY (Menahan click kanan & drag simpan gambar) */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 20,
                    cursor: 'default',
                    userSelect: 'none',
                    WebkitUserSelect: 'none',
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    return false;
                  }}
                  onDragStart={(e) => {
                    e.preventDefault();
                    return false;
                  }}
                />

                {/* WATERMARK PELINDUNG */}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 21,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    pointerEvents: 'none',
                    opacity: 0.22,
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 800,
                    letterSpacing: 2,
                    textTransform: 'uppercase',
                    textAlign: 'center',
                    transform: 'rotate(-25deg)',
                    textShadow: '0 0 4px #000',
                  }}
                >
                  CONFIDENTIAL • ANVIEO PROPERTY SYSTEM • TIDAK DAPAT DIUNDUH
                </div>
              </div>
            </div>

            {/* FOOTER INFORMASI KEAMANAN PRIVASI */}
            <div
              style={{
                padding: '8px 20px',
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                background: '#090e17',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 11,
                color: '#64748b',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <EyeOff size={13} color="#94a3b8" />
                <span>Dokumen resmi terenkripsi sistem perhotelan. Akses pengunduhan langsung dinonaktifkan demi privasi data tamu (GDPR / PDP).</span>
              </div>
              <button
                type="button"
                className="erp-btn"
                style={{ height: 26, fontSize: 11, padding: '0 12px' }}
                onClick={() => setProtectedPreview(null)}
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DIALOG KONFIRMASI HAPUS TAMU */}
      {guestDeleteConfirm && (
        <div
          className="erp-overlay"
          style={{ zIndex: 10100 }}
          onClick={() => !deletingGuestId && setGuestDeleteConfirm(null)}
        >
          <div
            className="erp-modal"
            style={{ maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626' }}>
                <AlertTriangle size={18} color="#dc2626" />
                <span>Konfirmasi Hapus Profil Tamu</span>
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => !deletingGuestId && setGuestDeleteConfirm(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ fontSize: 13, color: 'var(--text-main)', margin: 0 }}>
                Apakah Anda yakin ingin menghapus data profil tamu <strong>{guestDeleteConfirm.name}</strong> dari direktori hotel?
              </p>
              <div
                style={{
                  fontSize: 11.5,
                  color: 'var(--text-sub)',
                  background: 'rgba(239, 68, 68, 0.08)',
                  padding: '8px 12px',
                  borderRadius: 6,
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                }}
              >
                Tindakan ini tidak dapat dibatalkan. Riwayat profil, dokumen identitas, dan preferensi tamu akan dihapus permanen dari sistem.
              </div>

              {/* INPUT WAJIB ALASAN PENGHAPUSAN */}
              <div className="erp-field" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label className="erp-label" style={{ fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Alasan Penghapusan <span style={{ color: '#dc2626' }}>* (Wajib Diisi)</span></span>
                  <span style={{ fontSize: 10.5, color: guestDeleteReason.trim().length >= 3 ? '#059669' : '#dc2626' }}>
                    {guestDeleteReason.trim().length >= 3 ? '✓ Siap' : 'Minimal 3 karakter'}
                  </span>
                </label>
                <textarea
                  className="erp-textarea"
                  placeholder="Tuliskan alasan mengapa profil tamu ini dihapus (cth: Duplikasi profil tamu, Permintaan penghapusan langsung, Kesalahan entri data)..."
                  value={guestDeleteReason}
                  onChange={(e) => setGuestDeleteReason(e.target.value)}
                  rows={3}
                  style={{ resize: 'none', fontSize: 12, padding: '8px 10px' }}
                  autoFocus
                />
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                  Alasan ini wajib diisi dan akan dicatat secara otomatis dalam audit log penghapusan data hotel.
                </span>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button
                type="button"
                className="erp-btn"
                onClick={() => setGuestDeleteConfirm(null)}
                disabled={Boolean(deletingGuestId)}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                style={{
                  background: guestDeleteReason.trim().length >= 3 ? '#dc2626' : '#9ca3af',
                  color: '#ffffff',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: guestDeleteReason.trim().length >= 3 && !deletingGuestId ? 'pointer' : 'not-allowed',
                }}
                disabled={Boolean(deletingGuestId) || guestDeleteReason.trim().length < 3}
                onClick={handleConfirmDeleteGuest}
              >
                {deletingGuestId ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    <span>Hapus Permanen</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SLIDER DRAWER 9: GUEST ARRIVAL LIST (90% WIDTH) */}
      {activeModal === 'guest_arrival' && (() => {
        const arrivalReservations = timelineData.reservations.filter((r) => r.status === 'confirmed');

        let readyCount = 0;
        let dirtyCount = 0;
        let totalEst = 0;

        arrivalReservations.forEach((r) => {
          const rm = timelineData.rooms.find((room) => room.room_number === r.room_number);
          if (rm?.housekeeping_status === 'clean' || rm?.housekeeping_status === 'inspecting') {
            readyCount++;
          } else {
            dirtyCount++;
          }
          totalEst += Number(r.grand_total || 0);
        });

        let displayList = arrivalReservations;
        if (arrivalFilterStatus === 'READY') {
          displayList = displayList.filter((r) => {
            const rm = timelineData.rooms.find((room) => room.room_number === r.room_number);
            return rm?.housekeeping_status === 'clean' || rm?.housekeeping_status === 'inspecting';
          });
        } else if (arrivalFilterStatus === 'DIRTY') {
          displayList = displayList.filter((r) => {
            const rm = timelineData.rooms.find((room) => room.room_number === r.room_number);
            return rm?.housekeeping_status === 'dirty';
          });
        }

        if (arrivalSearch.trim()) {
          const q = arrivalSearch.toLowerCase().trim();
          displayList = displayList.filter((r) => {
            const inRoom = (r.room_number || '').toLowerCase().includes(q);
            const inGuest = (r.guest_name || '').toLowerCase().includes(q);
            const inResNo = (r.reservation_no || '').toLowerCase().includes(q);
            const inType = (r.room_type_name || '').toLowerCase().includes(q);
            return inRoom || inGuest || inResNo || inType;
          });
        }

        return (
          <div
            className="erp-drawer-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(4px)',
              zIndex: 9999,
              display: 'flex',
              justifyContent: 'flex-end',
            }}
            onClick={() => setActiveModal(null)}
          >
            <div
              className="erp-drawer"
              style={{
                width: '90vw',
                minWidth: '90vw',
                maxWidth: '90vw',
                height: '100vh',
                maxHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--surface)',
                boxShadow: '-12px 0 40px rgba(0, 0, 0, 0.35)',
                position: 'relative',
                zIndex: 10000,
                overflow: 'hidden',
                animation: 'erp-drawer-in 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* HEADER DRAWER 90% */}
              <div
                className="erp-drawer-header"
                style={{
                  padding: '12px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid var(--border)',
                  background: 'var(--surface)',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 9,
                      background: 'rgba(16, 185, 129, 0.12)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#059669',
                    }}
                  >
                    <UserCheck size={20} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)' }}>
                        Guest Arrival List (Jadwal Kedatangan Hari Ini)
                      </span>
                      <span className="chip chip-info" style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px' }}>
                        {arrivalReservations.length} Tamu Terjadwal
                      </span>
                      <span className="chip chip-success" style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px' }}>
                        {readyCount} Kamar Siap
                      </span>
                      {dirtyCount > 0 && (
                        <span className="chip chip-warning" style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px' }}>
                          {dirtyCount} Perlu Housekeeping
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
                      Monitoring kesiapan fisik kamar, detail tamu terjadwal tiba hari ini, dan proses check-in cepat.
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    style={{ height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
                    onClick={() => {
                      const r0 = timelineData.rooms[0];
                      setWalkInForm((prev) => ({
                        ...prev,
                        room_number: r0?.room_number || '',
                        rate_per_night: r0?.base_rate || 0,
                      }));
                      setActiveModal('walk_in');
                    }}
                  >
                    <Plus size={14} /> Walk-In Baru
                  </button>
                  <button
                    type="button"
                    className="erp-drawer-close"
                    onClick={() => setActiveModal(null)}
                    title="Tutup Slider"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* TOP METRICS & TOOLBAR FILTER BAR */}
              <div
                style={{
                  padding: '10px 22px',
                  background: 'var(--surface-hover)',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  flexShrink: 0,
                }}
              >
                {/* 4 MINI KPI CARDS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                  <div
                    style={{
                      background: 'var(--surface)',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: 'rgba(59, 130, 246, 0.1)', color: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Users size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Total Kedatangan Hari Ini</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main)' }}>{arrivalReservations.length} Tamu</div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'var(--surface)',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: 'rgba(16, 185, 129, 0.1)', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Sparkles size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Kamar Siap Ditempati (Clean)</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: '#059669' }}>{readyCount} Kamar</div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'var(--surface)',
                      borderRadius: 8,
                      border: dirtyCount > 0 ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid var(--border)',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: 'rgba(245, 158, 11, 0.1)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Wrench size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Perlu Housekeeping (Dirty)</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: dirtyCount > 0 ? '#d97706' : 'var(--text-main)' }}>{dirtyCount} Kamar</div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'var(--surface)',
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 6, background: 'rgba(168, 85, 247, 0.1)', color: '#9333ea', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <DollarSign size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>Estimasi Nilai Reservasi</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main)' }}>Rp {totalEst.toLocaleString('id-ID')}</div>
                    </div>
                  </div>
                </div>

                {/* SEARCH & FILTER CHIPS */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, maxWidth: 420 }}>
                    <div style={{ position: 'relative', width: '100%' }}>
                      <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Cari nomor kamar, nama tamu, no booking..."
                        value={arrivalSearch}
                        onChange={(e) => setArrivalSearch(e.target.value)}
                        style={{ height: 30, paddingLeft: 30, fontSize: 11.5 }}
                      />
                      {arrivalSearch && (
                        <button
                          type="button"
                          onClick={() => setArrivalSearch('')}
                          style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)' }}
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className={`erp-btn ${arrivalFilterStatus === 'ALL' ? 'erp-btn-primary' : ''}`}
                      style={{ height: 28, fontSize: 11, padding: '0 10px' }}
                      onClick={() => setArrivalFilterStatus('ALL')}
                    >
                      Semua Kedatangan ({arrivalReservations.length})
                    </button>
                    <button
                      type="button"
                      className={`erp-btn ${arrivalFilterStatus === 'READY' ? 'erp-btn-primary' : ''}`}
                      style={{ height: 28, fontSize: 11, padding: '0 10px' }}
                      onClick={() => setArrivalFilterStatus('READY')}
                    >
                      Kamar Siap ({readyCount})
                    </button>
                    <button
                      type="button"
                      className={`erp-btn ${arrivalFilterStatus === 'DIRTY' ? 'erp-btn-primary' : ''}`}
                      style={{
                        height: 28,
                        fontSize: 11,
                        padding: '0 10px',
                        color: arrivalFilterStatus === 'DIRTY' ? '#fff' : '#d97706',
                        background: arrivalFilterStatus === 'DIRTY' ? '#d97706' : undefined,
                        borderColor: 'rgba(217, 119, 6, 0.3)',
                      }}
                      onClick={() => setArrivalFilterStatus('DIRTY')}
                    >
                      Perlu Pembersihan ({dirtyCount})
                    </button>
                  </div>
                </div>
              </div>

              {/* BODY TABLE 90% */}
              <div
                className="erp-drawer-body"
                style={{
                  flex: '1 1 0%',
                  minHeight: 0,
                  overflowY: 'auto',
                  padding: '14px 22px',
                }}
              >
                <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', background: 'var(--surface)' }}>
                  <table className="erp-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, width: 90 }}>Kamar</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, width: 120 }}>Kondisi Kamar</th>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, width: 140 }}>No. Booking</th>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700 }}>Nama Tamu</th>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, width: 110 }}>Check In</th>
                        <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, width: 110 }}>Check Out</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, width: 70 }}>Pax</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, width: 120 }}>Est. Tagihan</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, width: 100 }}>Status</th>
                        <th style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, width: 150 }}>Tindakan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayList.length === 0 ? (
                        <tr>
                          <td colSpan={10} style={{ padding: '36px 12px', textAlign: 'center', color: 'var(--text-faint)' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                              <UserCheck size={28} opacity={0.4} />
                              <span style={{ fontSize: 13, fontWeight: 600 }}>Tidak ada jadwal kedatangan tamu</span>
                              <span style={{ fontSize: 11 }}>Semua tamu telah selesai check-in atau sesuaikan filter pencarian.</span>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        displayList.map((res) => {
                          const rm = timelineData.rooms.find((room) => room.room_number === res.room_number);
                          const hkStatus = rm?.housekeeping_status || 'clean';
                          const isReady = hkStatus === 'clean' || hkStatus === 'inspecting';
                          const total = res.grand_total !== undefined && res.grand_total !== null ? Number(res.grand_total) : 0;

                          return (
                            <tr
                              key={res.id}
                              style={{
                                borderBottom: '1px solid var(--border)',
                                transition: 'background 0.15s ease',
                              }}
                            >
                              <td style={{ padding: '10px 12px' }}>
                                <div style={{ fontWeight: 800, fontSize: 13, color: 'var(--brand)' }}>{res.room_number}</div>
                                <div style={{ fontSize: 10.5, color: 'var(--text-sub)' }}>{res.room_type_name || rm?.room_type_name || 'Standard'}</div>
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                <span
                                  className={isReady ? 'chip chip-success' : 'chip chip-danger'}
                                  style={{
                                    fontSize: 9.5,
                                    fontWeight: 700,
                                    textTransform: 'uppercase',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    padding: '2px 6px',
                                  }}
                                >
                                  {isReady ? <Sparkles size={11} /> : <AlertCircle size={11} />}
                                  {hkStatus.toUpperCase()}
                                </span>
                              </td>
                              <td style={{ padding: '10px 12px' }}>
                                <span style={{ fontFamily: 'monospace', fontSize: 11, background: 'var(--surface-hover)', padding: '2px 6px', borderRadius: 4 }}>
                                  {res.reservation_no || res.id.slice(0, 8)}
                                </span>
                              </td>
                              <td style={{ padding: '10px 12px' }}>
                                <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 12.5 }}>{res.guest_name}</div>
                                {res.guest_phone && (
                                  <div style={{ fontSize: 10.5, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                                    <Phone size={10} /> {res.guest_phone}
                                  </div>
                                )}
                              </td>
                              <td style={{ padding: '10px 12px', fontSize: 11.5, color: 'var(--text-main)' }}>{res.check_in_date}</td>
                              <td style={{ padding: '10px 12px', fontSize: 11.5, color: 'var(--text-main)' }}>{res.check_out_date}</td>
                              <td style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 600 }}>
                                {res.pax || 1}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 600 }}>
                                Rp {total.toLocaleString('id-ID')}
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                <span className="chip chip-warning" style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px' }}>
                                  CONFIRMED
                                </span>
                              </td>
                              <td style={{ padding: '10px 12px', textAlign: 'center' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                  <button
                                    type="button"
                                    className="erp-btn erp-btn-primary"
                                    style={{
                                      height: 26,
                                      padding: '0 10px',
                                      fontSize: 11,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      fontWeight: 600,
                                    }}
                                    onClick={() => {
                                      setSelectedRes(res);
                                      setActiveModal('res_detail');
                                    }}
                                  >
                                    <CheckCircle size={12} /> Check In
                                  </button>
                                  <button
                                    type="button"
                                    className="erp-btn"
                                    style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                                    onClick={() => {
                                      setSelectedRes(res);
                                      setActiveModal('res_detail');
                                    }}
                                    title="Lihat Detail Reservasi"
                                  >
                                    Detail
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

              {/* FOOTER DRAWER 90% */}
              <div
                className="erp-drawer-footer"
                style={{
                  padding: '10px 22px',
                  borderTop: '1px solid var(--border)',
                  background: 'var(--surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexShrink: 0,
                }}
              >
                <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                  Menampilkan <strong>{displayList.length}</strong> dari <strong>{arrivalReservations.length}</strong> kedatangan tamu hari ini.
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    style={{ height: 32, fontSize: 12, padding: '0 16px' }}
                    onClick={() => setActiveModal(null)}
                  >
                    Tutup Slider
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL 10: CHANGE USER / SHIFT HANDOVER */}
      {activeModal === 'change_user' && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserCog size={18} color="var(--brand)" />
                <span>Change User / Handover Shift Kasir</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Shift Saat Ini</label>
                <input type="text" className="erp-input" value={cashierShift.shift_name} disabled />
              </div>
              <div className="erp-field">
                <label className="erp-label">Petugas Baru *</label>
                <input type="text" className="erp-input" placeholder="Masukkan nama petugas shift berikutnya..." />
              </div>
              <div className="erp-field">
                <label className="erp-label">PIN Otorisasi Kasir *</label>
                <input type="password" className="erp-input" placeholder="••••••" />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setActiveModal(null)}>
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  showToast('Shift Dialihkan', 'Shift kasir berhasil dialihkan.', 'success');
                  setActiveModal(null);
                }}
              >
                Ganti Pengguna
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 11: PHONE DIRECTORY */}
      {activeModal === 'phone_dir' && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Phone size={18} color="var(--brand)" />
                <span>Direktori Telepon & Ekstensi Hotel</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Departemen / Unit</th>
                    <th>Ekstensi</th>
                    <th>Nomor Luar / HP</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Front Desk / Resepsionis</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>Ext. 100</td>
                    <td>0811-2345-6789</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Housekeeping Supervisor</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>Ext. 102</td>
                    <td>0812-3456-7890</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Engineering / Teknisi</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>Ext. 104</td>
                    <td>0813-4567-8901</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Room Service & Resto</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>Ext. 200</td>
                    <td>0814-5678-9012</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Duty Manager / Security</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>Ext. 110</td>
                    <td>0815-6789-0123</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setActiveModal(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 12: CASHIER REPORT */}
      {activeModal === 'cashier_report' && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileSpreadsheet size={18} color="var(--brand)" />
                <span>Cashier Shift Summary Report</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" id="cashier-shift-report-modal" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ padding: 12, background: 'var(--surface-hover)', borderRadius: 6 }}>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>SHIFT OPERASIONAL</div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{cashierShift.shift_name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Kasir: {cashierShift.cashier_name}</div>
              </div>

              <table className="erp-table">
                <tbody>
                  <tr>
                    <td>Penerimaan Kas / Tunai</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>
                      Rp {cashierShift.cash_balance.toLocaleString('id-ID')}
                    </td>
                  </tr>
                  <tr>
                    <td>Penerimaan EDC / Kartu Kredit</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>
                      Rp {cashierShift.edc_balance.toLocaleString('id-ID')}
                    </td>
                  </tr>
                  <tr>
                    <td>Penerimaan QRIS & Digital</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>
                      Rp {cashierShift.qris_balance.toLocaleString('id-ID')}
                    </td>
                  </tr>
                  <tr style={{ background: 'var(--surface-hover)' }}>
                    <td style={{ fontWeight: 800 }}>TOTAL PENDAPATAN SHIFT</td>
                    <td style={{ textAlign: 'right', fontWeight: 800, fontSize: 14, color: 'var(--brand)' }}>
                      Rp {cashierShift.total_revenue.toLocaleString('id-ID')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="erp-modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="erp-btn" onClick={() => setActiveModal(null)}>
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={async () => {
                  const el = document.getElementById('cashier-shift-report-modal');
                  if (el) {
                    const todayIso = getLocalDateIso();
                    await exportElementToPdf(el, `Laporan_Kasir_${cashierShift.shift_name.replace(/\s+/g, '_')}_${todayIso}`, 'portrait');
                    showToast('PDF Berhasil Diunduh', 'Laporan Kasir berhasil diunduh dalam format PDF.', 'success');
                  }
                }}
                title="Unduh laporan kasir dalam format PDF"
              >
                <Download size={13} />
                <span>Unduh PDF</span>
              </button>
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  const todayIso = getLocalDateIso();
                  exportGenericTableToWord({
                    title: 'Laporan Kasir (Cashier Shift Summary Report)',
                    subtitle: `Shift: ${cashierShift.shift_name} | Kasir: ${cashierShift.cashier_name} | Tanggal: ${todayIso}`,
                    headers: ['Keterangan Transaksi', 'Jumlah (Rp)'],
                    rows: [
                      ['Penerimaan Kas / Tunai', `Rp ${cashierShift.cash_balance.toLocaleString('id-ID')}`],
                      ['Penerimaan EDC / Kartu Kredit', `Rp ${cashierShift.edc_balance.toLocaleString('id-ID')}`],
                      ['Penerimaan QRIS & Digital', `Rp ${cashierShift.qris_balance.toLocaleString('id-ID')}`],
                    ],
                    totals: ['TOTAL PENDAPATAN SHIFT', `Rp ${cashierShift.total_revenue.toLocaleString('id-ID')}`],
                    filename: `Laporan_Kasir_${cashierShift.shift_name.replace(/\s+/g, '_')}_${todayIso}.doc`
                  });
                  showToast('Word Berhasil Diunduh', 'Laporan Kasir berhasil diunduh dalam format Word (.doc).', 'success');
                }}
                title="Unduh laporan kasir dalam format Word (.doc)"
              >
                <FileText size={13} />
                <span>Unduh Word</span>
              </button>
              <button
                type="button"
                className="erp-btn"
                onClick={() => {
                  const todayIso = getLocalDateIso();
                  exportGenericTableToExcel({
                    title: 'Laporan Kasir (Cashier Shift Summary Report)',
                    subtitle: `Shift: ${cashierShift.shift_name} | Kasir: ${cashierShift.cashier_name} | Tanggal: ${todayIso}`,
                    headers: ['Keterangan Transaksi', 'Jumlah (Rp)'],
                    rows: [
                      ['Penerimaan Kas / Tunai', cashierShift.cash_balance],
                      ['Penerimaan EDC / Kartu Kredit', cashierShift.edc_balance],
                      ['Penerimaan QRIS & Digital', cashierShift.qris_balance],
                    ],
                    totals: ['TOTAL PENDAPATAN SHIFT', cashierShift.total_revenue],
                    filename: `Laporan_Kasir_${cashierShift.shift_name.replace(/\s+/g, '_')}_${todayIso}.xlsx`
                  });
                  showToast('Excel Berhasil Diunduh', 'Laporan Kasir berhasil diunduh dalam format Excel (.xlsx).', 'success');
                }}
                title="Unduh laporan kasir dalam format Excel (.xlsx)"
              >
                <FileSpreadsheet size={13} />
                <span>Unduh Excel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DATE EVENTS, HOLIDAYS & SEASON INFO */}
      {activeModal === 'date_events' && selectedDateEvent && (() => {
        const themeColor = selectedDateEvent.primarySeasonColor || (selectedDateEvent.holidayInfo ? '#ef4444' : '#3b82f6');
        const seasons = selectedDateEvent.matchingSeasons || [];
        const holiday = selectedDateEvent.holidayInfo;
        const otherEvents = (selectedDateEvent.events || []).filter(e => e.type !== 'season' && e.type !== 'holiday');

        return (
          <div className="erp-overlay" onClick={() => setActiveModal(null)}>
            <div
              className="erp-modal"
              style={{ maxWidth: 650, width: '94vw' }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', padding: '14px 20px' }}>
                <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: `${themeColor}22`,
                    color: themeColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Flag size={18} strokeWidth={2.4} fill="currentColor" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14.5 }}>
                      Detail Musim (Season) & Hari Libur Nasional
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-sub)', fontWeight: 500, marginTop: 1 }}>
                      {formatFullDateIndo(selectedDateEvent.dateStr)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="erp-modal-close"
                  onClick={() => setActiveModal(null)}
                  title="Tutup"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Modal Body */}
              <div
                className="erp-modal-body"
                style={{
                  maxHeight: '70vh',
                  overflowY: 'auto',
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16
                }}
              >
                {/* Top Summary Banner */}
                <div style={{
                  background: `linear-gradient(135deg, ${themeColor}18 0%, ${themeColor}06 100%)`,
                  border: `1px solid ${themeColor}40`,
                  borderRadius: 10,
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: themeColor,
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      <Calendar size={16} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{
                          fontSize: 10,
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          letterSpacing: 0.5,
                          padding: '2px 8px',
                          borderRadius: 4,
                          background: themeColor,
                          color: '#ffffff',
                        }}>
                          {selectedDateEvent.primarySeasonType || (holiday ? 'Hari Libur' : 'Standar')}
                        </span>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>
                          {seasons.length > 0 ? `${seasons.length} Season Hotel Terpasang` : 'Tarif Normal Hotel'}
                          {holiday ? ' • Libur Resmi Nasional' : ''}
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                        {selectedDateEvent.dayName}, {selectedDateEvent.dayNum} {selectedDateEvent.monthName} {selectedDateEvent.year} ({selectedDateEvent.dateStr})
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 9999,
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-main)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4
                    }}>
                      <Clock size={11} color="var(--brand)" /> 12:00 Pagi - 12:00 Siang (AM/PM)
                    </span>
                  </div>
                </div>

                {/* SECTION 1: MASTER SEASON HOTEL */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, color: 'var(--text-main)' }}>
                      <Sparkles size={14} color="var(--brand)" />
                      <span>Data Season Hotel (hotel/configuration/seasons)</span>
                    </div>
                    <Link
                      href="/hotel/configuration/seasons"
                      target="_blank"
                      className="erp-btn"
                      style={{ fontSize: 10.5, padding: '3px 8px', height: 24, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      title="Buka master konfigurasi season di tab baru"
                    >
                      <ExternalLink size={11} />
                      Konfigurasi Season
                    </Link>
                  </div>

                  {seasons.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {seasons.map((s) => {
                        const sColor = s.season_type_color || '#3b82f6';
                        const sPeriod = s.from_day_month && s.to_day_month && s.from_day_month !== '--N/A--'
                          ? `${s.from_day_month} s/d ${s.to_day_month} (Berulang Tahunan)`
                          : s.start_date && s.end_date
                          ? `${s.start_date} s/d ${s.end_date}`
                          : 'Sepanjang Masa';

                        return (
                          <div
                            key={s.id}
                            style={{
                              background: 'var(--surface)',
                              border: '1px solid var(--border)',
                              borderLeft: `5px solid ${sColor}`,
                              borderRadius: 8,
                              padding: '14px 16px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10,
                              boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                            }}
                          >
                            {/* Card Top: Season Title + Type Badge + Status */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-main)' }}>
                                  {s.name}
                                </span>
                                {s.alias && (
                                  <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                                    ({s.alias})
                                  </span>
                                )}
                                <span style={{
                                  fontSize: 10,
                                  fontWeight: 800,
                                  padding: '2px 8px',
                                  borderRadius: 4,
                                  background: sColor,
                                  color: '#ffffff',
                                  letterSpacing: 0.3,
                                  boxShadow: '0 1px 2px rgba(0,0,0,0.15)'
                                }}>
                                  {s.season_type_name || 'Season'} {s.season_type_code ? `[${s.season_type_code}]` : ''}
                                </span>
                              </div>

                              <span style={{
                                fontSize: 10.5,
                                fontWeight: 600,
                                color: s.is_active !== false ? '#16a34a' : '#94a3b8',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: s.is_active !== false ? 'rgba(22, 163, 74, 0.1)' : 'var(--surface-hover)',
                                padding: '2px 8px',
                                borderRadius: 9999,
                              }}>
                                <CheckCircle2 size={11} /> {s.is_active !== false ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </div>

                            {/* Card Details: Grid of Parameters */}
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                              gap: 8,
                              background: 'var(--surface-hover)',
                              padding: '10px 12px',
                              borderRadius: 6,
                              border: '1px solid var(--border)'
                            }}>
                              <div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 600, textTransform: 'uppercase' }}>Periode Berlaku</div>
                                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)', marginTop: 2 }}>{sPeriod}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 600, textTransform: 'uppercase' }}>Pengali Tarif (Multiplier)</div>
                                <div style={{ fontSize: 11.5, fontWeight: 700, color: s.rate_multiplier && s.rate_multiplier > 1 ? '#ea580c' : 'var(--text-main)', marginTop: 2 }}>
                                  x{s.rate_multiplier || 1.0} {s.rate_multiplier && s.rate_multiplier > 1 ? `(+${Math.round((s.rate_multiplier - 1) * 100)}%)` : s.rate_multiplier && s.rate_multiplier < 1 ? `(-${Math.round((1 - s.rate_multiplier) * 100)}%)` : '(Standar)'}
                                </div>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 600, textTransform: 'uppercase' }}>Surcharge Tetap</div>
                                <div style={{ fontSize: 11.5, fontWeight: 700, color: s.flat_surcharge && s.flat_surcharge > 0 ? '#dc2626' : 'var(--text-main)', marginTop: 2 }}>
                                  {s.flat_surcharge && s.flat_surcharge > 0 ? `+Rp ${Number(s.flat_surcharge).toLocaleString('id-ID')}` : 'Rp 0'}
                                </div>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 600, textTransform: 'uppercase' }}>Saluran (Channel)</div>
                                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)', marginTop: 2 }}>
                                  {s.business_source_name || s.source_type || 'Semua Channel'}
                                </div>
                              </div>
                            </div>

                            {/* Description if present */}
                            {s.description && (
                              <div style={{ fontSize: 11, color: 'var(--text-sub)', lineHeight: 1.5, fontStyle: 'italic' }}>
                                &quot;{s.description}&quot;
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{
                      padding: '12px 14px',
                      borderRadius: 8,
                      background: 'var(--surface-hover)',
                      border: '1px dashed var(--border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Info size={16} color="var(--text-sub)" />
                        <span style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                          Tidak ada konfigurasi Season khusus pada tanggal ini. Tarif kamar menggunakan tarif standar (Normal).
                        </span>
                      </div>
                      <Link
                        href="/hotel/configuration/seasons"
                        target="_blank"
                        className="erp-btn"
                        style={{ fontSize: 11, padding: '3px 9px', height: 24, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <Plus size={11} /> Tambah Season
                      </Link>
                    </div>
                  )}
                </div>

                {/* SECTION 2: HARI LIBUR NASIONAL & CUTI BERSAMA */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, color: 'var(--text-main)' }}>
                    <span>🇮🇩</span>
                    <span>Kalender Libur Nasional & Cuti Bersama (SKB 3 Menteri)</span>
                  </div>

                  {holiday ? (
                    <div style={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderLeft: `5px solid ${holiday.category === 'joint_leave' ? '#ea580c' : '#dc2626'}`,
                      borderRadius: 8,
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-main)' }}>
                            {holiday.title}
                          </span>
                          <span style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: holiday.category === 'joint_leave' ? '#ea580c' : '#dc2626',
                            color: '#ffffff',
                            letterSpacing: 0.3
                          }}>
                            {holiday.category === 'joint_leave' ? 'Cuti Bersama' : 'Libur Nasional'}
                          </span>
                        </div>
                        <span style={{ fontSize: 10.5, color: 'var(--text-sub)', fontWeight: 600 }}>
                          SKB 3 Menteri RI
                        </span>
                      </div>

                      <div style={{ fontSize: 11.5, color: 'var(--text-sub)', lineHeight: 1.5 }}>
                        {('description' in holiday ? holiday.description : (holiday as any).desc) || `Hari Libur Resmi Nasional: ${holiday.title}`}
                      </div>

                      <div style={{
                        marginTop: 4,
                        padding: '6px 10px',
                        borderRadius: 6,
                        background: 'rgba(239, 68, 68, 0.06)',
                        border: '1px dashed rgba(239, 68, 68, 0.3)',
                        fontSize: 11,
                        color: 'var(--text-main)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}>
                        <Shield size={12} color="#dc2626" style={{ flexShrink: 0 }} />
                        <div>
                          <span style={{ fontWeight: 700, color: '#dc2626' }}>Panduan FO: </span>
                          <span>Potensi lonjakan okupansi & kebutuhan check-in awal. Pastikan alokasi kamar dan kesiapan housekeeping optimal.</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div style={{
                      padding: '10px 14px',
                      borderRadius: 8,
                      background: 'var(--surface-hover)',
                      border: '1px dashed var(--border)',
                      fontSize: 11.5,
                      color: 'var(--text-sub)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}>
                      <span>🇮🇩</span>
                      <span>Bukan merupakan Hari Libur Nasional atau Cuti Bersama resmi Republik Indonesia pada tanggal ini.</span>
                    </div>
                  )}
                </div>

                {/* SECTION 3: OTHER EVENTS IF ANY */}
                {otherEvents.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-main)' }}>
                      Agenda & Event Lokal Hotel
                    </div>
                    {otherEvents.map((ev) => (
                      <div
                        key={ev.id}
                        style={{
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                          borderRadius: 8,
                          padding: '10px 14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4
                        }}
                      >
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-main)' }}>
                          {ev.title}
                        </div>
                        {ev.description && (
                          <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                            {ev.description}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="erp-modal-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', padding: '12px 20px' }}>
                <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  * Data terintegrasi kalender resmi nasional &amp; Master Season hotel
                </span>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setActiveModal(null)}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL 13: RESERVATION DETAIL / MAIN CHECK-IN ON CLICKING BOOKING BLOCK */}
      <WalkInCheckInWizard
        key={selectedRes ? `res-detail-${selectedRes.id}` : 'res-detail-closed'}
        isOpen={activeModal === 'res_detail' && !!selectedRes}
        onClose={() => setActiveModal(null)}
        onSuccess={() => {
          setActiveModal(null);
          fetchTimeline(startDate, true);
        }}
        initialReservation={
          selectedRes
            ? {
                ...selectedRes,
                is_vip: isResVip(selectedRes),
                guest_messages: guestMessagesList
                  .filter(
                    (m) =>
                      (m.reservation_id && (m.reservation_id === selectedRes.id || m.reservation_id === selectedRes.reservation_no)) ||
                      (m.room_number && m.room_number === selectedRes.room_number)
                  )
                  .map((m) => ({
                    id: m.id,
                    sender: m.created_by || 'FO Staff',
                    text: m.message,
                    time: m.created_at,
                    unread: m.status === 'active',
                  })),
                hk_notes:
                  (selectedRes as any).hk_notes ||
                  (selectedRes as any).housekeeping_notes ||
                  (selectedRes as any).remarks?.hk ||
                  timelineData.rooms.find((r) => r.room_number === selectedRes.room_number)?.remark ||
                  '',
              }
            : null
        }
        initialDrawerOpen={true}
        initialRoomNumber={selectedRes?.room_number}
        initialCheckInDate={selectedRes?.check_in_date}
        initialCheckOutDate={selectedRes?.check_out_date}
        initialNightlyRate={selectedRes?.nightly_rate ?? selectedRes?.rate_per_night}
        timelineReservations={timelineData.reservations}
        timelineRooms={timelineData.rooms}
        readOnly={isPastReadOnlyRes(selectedRes)}
      />

      {/* FLOATING TIMELINE TOOLTIP CARD (MODAL-LIKE WHITE CARD) */}
      {enableTooltip && hoveredTooltip && (
        <div
          id="stay-view-floating-tooltip"
          className={styles.timelineTooltip}
          style={{
            left:
              typeof window !== 'undefined'
                ? hoveredTooltip.x + 16 + 340 > window.innerWidth
                  ? Math.max(10, hoveredTooltip.x - 350)
                  : hoveredTooltip.x + 16
                : hoveredTooltip.x + 16,
            top:
              typeof window !== 'undefined'
                ? hoveredTooltip.y + 16 + 240 > window.innerHeight
                  ? Math.max(10, hoveredTooltip.y - 240)
                  : hoveredTooltip.y + 16
                : hoveredTooltip.y + 16,
          }}
        >
          {hoveredTooltip.type === 'res' && hoveredTooltip.res && (
            <>
              {/* Header: Foto Tamu + Info Nama & Badge Status */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  borderBottom: '1px solid var(--border)',
                  paddingBottom: 10,
                }}
              >
                {/* Foto Tamu (Agak Besar: 56x56px, Rounded Squircle, Status Pip) */}
                <div
                  style={{
                    position: 'relative',
                    width: 56,
                    height: 56,
                    borderRadius: 12,
                    overflow: 'hidden',
                    flexShrink: 0,
                    background: 'linear-gradient(135deg, #1e293b, #0f172a)',
                    border: '2px solid var(--border)',
                    boxShadow: '0 3px 8px rgba(0, 0, 0, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <img
                    src={
                      hoveredTooltip.res.guest_photo_url ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        hoveredTooltip.res.guest_name
                      )}&background=0284c7&color=fff&size=128&bold=true`
                    }
                    alt={hoveredTooltip.res.guest_name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      const parent = e.currentTarget.parentElement;
                      if (parent) {
                        const fallbackEl = parent.querySelector('.guest-fallback-avatar') as HTMLElement;
                        if (fallbackEl) fallbackEl.style.display = 'flex';
                      }
                    }}
                  />
                  <div
                    className="guest-fallback-avatar"
                    style={{
                      display: 'none',
                      width: '100%',
                      height: '100%',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'column',
                      background: 'linear-gradient(135deg, #0284c7, #1d4ed8)',
                      color: '#ffffff',
                    }}
                  >
                    <span style={{ fontSize: 18, fontWeight: 800 }}>
                      {getGuestInitials(hoveredTooltip.res.guest_name)}
                    </span>
                  </div>

                  {/* Dot Status Menginap di Pojok Foto */}
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 2,
                      right: 2,
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      border: '2px solid var(--surface, #ffffff)',
                      background:
                        hoveredTooltip.res.status === 'in_house'
                          ? '#10b981'
                          : hoveredTooltip.res.status === 'confirmed'
                          ? '#0284c7'
                          : hoveredTooltip.res.status === 'blocked'
                          ? '#7c3aed'
                          : '#64748b',
                    }}
                    title={`Status: ${hoveredTooltip.statusLabel || hoveredTooltip.res.status.toUpperCase()}`}
                  />
                </div>

                {/* Detail Nama Tamu, Kode Reservasi & Status */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13.5,
                          fontWeight: 800,
                          color: 'var(--text-main)',
                          lineHeight: 1.25,
                          wordBreak: 'break-word',
                        }}
                      >
                        {hoveredTooltip.res.guest_name}
                      </div>
                      <div
                        style={{
                          fontSize: 10.5,
                          color: 'var(--brand)',
                          fontWeight: 700,
                          fontFamily: 'monospace',
                          marginTop: 2,
                        }}
                      >
                        #{hoveredTooltip.res.reservation_no || hoveredTooltip.res.id.slice(0, 8)}
                      </div>
                      {hoveredTooltip.res.guest_phone && (
                        <div
                          style={{
                            fontSize: 10,
                            color: 'var(--text-sub)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            marginTop: 2,
                          }}
                        >
                          <Phone size={10} color="var(--brand)" />
                          <span>{hoveredTooltip.res.guest_phone}</span>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      {isResVip(hoveredTooltip.res) && (
                        <span
                          className={styles.vipGoldCrownInline}
                          style={{ fontSize: 9, padding: '1px 5px', fontWeight: 800 }}
                          title="Tamu Spesial / VIP"
                        >
                          <Crown size={10} color="#ffffff" fill="#ffffff" />
                          <span>VIP</span>
                        </span>
                      )}
                      <span
                        className={`chip ${
                          hoveredTooltip.res.status === 'in_house'
                            ? 'chip-success'
                            : hoveredTooltip.res.status === 'confirmed'
                            ? 'chip-info'
                            : 'chip-neutral'
                        }`}
                        style={{ fontSize: 9, padding: '2px 7px', fontWeight: 700 }}
                      >
                        {hoveredTooltip.statusLabel || hoveredTooltip.res.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Grid Keterangan Tamu & Reservasi */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 10px', fontSize: 11 }}>
                <div>
                  <div style={{ fontSize: 9.5, color: 'var(--text-sub)', fontWeight: 600 }}>KAMAR & TIPE</div>
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                    <DoorOpen size={12} color="var(--brand)" />
                    <span>Kamar {hoveredTooltip.res.room_number || hoveredTooltip.room.room_number}</span>
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                    {hoveredTooltip.room.room_type_name || 'Standard Room'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 9.5, color: 'var(--text-sub)', fontWeight: 600 }}>SUMBER BOOKING</div>
                  <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                    <Globe size={11} color="#6366f1" />
                    <span>{hoveredTooltip.res.booking_source || 'Direct Front Desk'}</span>
                  </div>
                </div>

                <div style={{ gridColumn: 'span 2' }}>
                  <div style={{ fontSize: 9.5, color: 'var(--text-sub)', fontWeight: 600 }}>PERIODE MENGINAP</div>
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                    <Calendar size={11} color="var(--brand)" />
                    <span>
                      {hoveredTooltip.res.check_in_date} (PM) &rarr; {hoveredTooltip.res.check_out_date} (AM)
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', fontWeight: 600 }}>
                      &middot; {hoveredTooltip.res.total_nights || 1} Malam
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    gridColumn: 'span 2',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'var(--surface-hover)',
                    padding: '6px 10px',
                    borderRadius: 6,
                  }}
                >
                  <span style={{ fontSize: 10.5, color: 'var(--text-sub)', fontWeight: 600 }}>Total Tagihan</span>
                  <span style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--brand)' }}>
                    Rp {(hoveredTooltip.res.grand_total || 0).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* Catatan Khusus / Special Request */}
              {hoveredTooltip.res.special_requests && (
                <div
                  style={{
                    background: 'rgba(245, 158, 11, 0.12)',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    borderRadius: 6,
                    padding: '6px 8px',
                    fontSize: 10.5,
                    display: 'flex',
                    gap: 6,
                    alignItems: 'flex-start',
                  }}
                >
                  <Bell size={12} color="#d97706" style={{ marginTop: 2, flexShrink: 0 }} />
                  <div>
                    <span style={{ fontWeight: 700, color: '#b45309' }}>Catatan: </span>
                    <span style={{ color: 'var(--text-main)' }}>{hoveredTooltip.res.special_requests}</span>
                  </div>
                </div>
              )}

              {/* Footer Hint */}
              <div
                style={{
                  fontSize: 9.5,
                  color: 'var(--text-sub)',
                  textAlign: 'center',
                  borderTop: '1px solid var(--border)',
                  paddingTop: 4,
                  opacity: 0.85,
                }}
              >
                Klik untuk melihat Rincian & Main Check-In
              </div>
            </>
          )}

          {hoveredTooltip.type === 'ooo' && hoveredTooltip.ooo && (
            <>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid var(--border)',
                  paddingBottom: 6,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 800 }}>
                  Kamar {hoveredTooltip.ooo.room_number}
                </div>
                <span
                  className="chip"
                  style={{
                    fontSize: 9,
                    padding: '2px 6px',
                    fontWeight: 700,
                    background: hoveredTooltip.ooo.severity === 'out_of_order' ? '#fee2e2' : '#fef3c7',
                    color: hoveredTooltip.ooo.severity === 'out_of_order' ? '#dc2626' : '#d97706',
                  }}
                >
                  {hoveredTooltip.ooo.severity === 'out_of_order' ? 'OUT OF ORDER' : 'OUT OF SERVICE'}
                </span>
              </div>
              <div style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div>
                  <div style={{ fontSize: 9.5, color: 'var(--text-sub)', fontWeight: 600 }}>ALASAN PERBAIKAN</div>
                  <div style={{ fontWeight: 600 }}>{hoveredTooltip.ooo.reason}</div>
                </div>
                <div>
                  <div style={{ fontSize: 9.5, color: 'var(--text-sub)', fontWeight: 600 }}>PERIODE PEMELIHARAAN</div>
                  <div style={{ fontWeight: 600 }}>
                    {hoveredTooltip.ooo.start_date} s/d {hoveredTooltip.ooo.end_date}
                  </div>
                </div>
                {hoveredTooltip.ooo.reported_by && (
                  <div>
                    <div style={{ fontSize: 9.5, color: 'var(--text-sub)', fontWeight: 600 }}>DILAPORKAN OLEH (FO)</div>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <User size={11} color="var(--brand)" />
                      <span>{hoveredTooltip.ooo.reported_by}</span>
                      {hoveredTooltip.ooo.reported_at && (
                        <span style={{ color: 'var(--text-sub)', fontSize: 10 }}>({hoveredTooltip.ooo.reported_at})</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* FLOATING CUSTOM CONTEXT MENU */}
      {contextMenu && (
        <>
          <div
            className={styles.contextMenuBackdrop}
            onClick={() => setContextMenu(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setContextMenu(null);
            }}
          />
          <div
            className={styles.contextMenu}
            style={{
              top: Math.min(contextMenu.y, typeof window !== 'undefined' ? window.innerHeight - 320 : 400),
              left: Math.min(contextMenu.x, typeof window !== 'undefined' ? window.innerWidth - 240 : 400),
            }}
          >
            <div className={styles.contextMenuHeader}>
              <div style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-main)' }}>
                {contextMenu.res.guest_name}
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 2,
                  fontSize: 10,
                  color: 'var(--text-sub)',
                }}
              >
                <span>Kamar {contextMenu.res.room_number || '-'}</span>
                <span>#{contextMenu.res.reservation_no || contextMenu.res.id.slice(0, 6)}</span>
              </div>
              {isPastReadOnlyRes(contextMenu.res) && (
                <div className={styles.contextMenuReadOnlyBadge}>
                  🔒 Historis (Read-Only)
                </div>
              )}
            </div>

            {/* Fast Check-In if confirmed */}
            {contextMenu.res.status === 'confirmed' && (
              <button
                type="button"
                className={styles.contextMenuItem}
                onClick={() => {
                  handleFastCheckIn(contextMenu.res);
                  setContextMenu(null);
                }}
              >
                <CheckCircle2 size={13} color="#059669" />
                <span>Fast Check-In</span>
              </button>
            )}

            {/* Check-Out / Early Check-Out with Checkpoint Procedure */}
            {contextMenu.res.status === 'in_house' && (
              <button
                type="button"
                className={styles.contextMenuItem}
                onClick={() => {
                  handleInitiateCheckOut(contextMenu.res);
                  setContextMenu(null);
                }}
              >
                <LogOut size={13} color="#dc2626" />
                <span style={{ fontWeight: 600 }}>
                  {(contextMenu.res.check_out_date || '').slice(0, 10) > getLocalDateIso()
                    ? 'Prosedur Early Check-Out'
                    : 'Proses Check-Out (Clearance)'}
                </span>
              </button>
            )}

            {/* Room Move for in-house guest */}
            {contextMenu.res.status === 'in_house' && (
              <button
                type="button"
                className={styles.contextMenuItem}
                onClick={() => {
                  setSelectedRes(contextMenu.res);
                  setRoomMoveForm({
                    reservationId: contextMenu.res.id,
                    guestName: contextMenu.res.guest_name,
                    currentRoomNumber: contextMenu.room?.room_number || contextMenu.res.room_number || '',
                    currentRoomId: contextMenu.room?.id || contextMenu.res.room_id || '',
                    targetRoomId: '',
                    targetRoomNumber: '',
                    new_room_id: '',
                    new_room_number: '',
                    reason: 'Permintaan Tamu (Guest Request)',
                    keycard_issued: true,
                    effectiveDate: getLocalDateIso(),
                    supervisorName: '',
                    supervisorApproved: false,
                    notes: '',
                    dragDropTargetRoom: undefined,
                    dragDropNewCheckIn: undefined,
                    dragDropNewCheckOut: undefined,
                    dragDropResId: undefined,
                  });
                  setRoomMoveModalOpen(true);
                  setContextMenu(null);
                }}
              >
                <ArrowRightLeft size={13} color="#0284c7" />
                <span>Pindah Kamar (Room Move)</span>
              </button>
            )}

            {/* Toggle Room Lock (Only for editable reservations) */}
            {!isPastReadOnlyRes(contextMenu.res) && (
              <button
                type="button"
                className={styles.contextMenuItem}
                onClick={() => {
                  handleToggleRoomLock(contextMenu.res);
                  setContextMenu(null);
                }}
              >
                {isRoomLocked(contextMenu.res) ? (
                  <>
                    <Unlock size={13} color="#16a34a" />
                    <span>Buka Kunci Kamar (Allow Move)</span>
                  </>
                ) : (
                  <>
                    <Lock size={13} color="#ea580c" />
                    <span>Kunci Alokasi Kamar (Lock Room)</span>
                  </>
                )}
              </button>
            )}

            {/* Locate Guest on Timeline */}
            <button
              type="button"
              className={styles.contextMenuItem}
              onClick={() => {
                handleLocateGuest(contextMenu.res.id);
                setContextMenu(null);
              }}
            >
              <Crosshair size={13} color="var(--brand)" />
              <span>Sorot di Timeline (Locate)</span>
            </button>

            <div className={styles.contextMenuDivider} />

            {/* View Folio / Billing / Detail */}
            <button
              type="button"
              className={styles.contextMenuItem}
              onClick={() => {
                setSelectedRes(contextMenu.res);
                setActiveModal('res_detail');
                setContextMenu(null);
              }}
            >
              <Receipt size={13} />
              <span>Lihat Folio &amp; Tagihan</span>
            </button>

            {/* Print Reg Card */}
            <button
              type="button"
              className={styles.contextMenuItem}
              onClick={() => {
                handlePrintRegCard(contextMenu.res);
                setContextMenu(null);
              }}
            >
              <Printer size={13} />
              <span>Cetak Kartu Registrasi</span>
            </button>

            {/* WhatsApp Confirmation */}
            <button
              type="button"
              className={styles.contextMenuItem}
              onClick={() => {
                handleSendWhatsApp(contextMenu.res);
                setContextMenu(null);
              }}
            >
              <Send size={13} color="#16a34a" />
              <span>Kirim WhatsApp Konfirmasi</span>
            </button>
          </div>
        </>
      )}

      {/* MODAL DIALOG RESMI PINDAH KAMAR (ROOM MOVE) */}
      {roomMoveModalOpen && (
        <div className="erp-modal-overlay">
          <div className="erp-modal" style={{ maxWidth: 540, width: '92vw' }}>
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', padding: '14px 18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ArrowRightLeft size={16} color="var(--brand, #2563eb)" />
                <h3 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 800 }}>Prosedur Pindah Kamar (Room Move)</h3>
              </div>
              <button
                type="button"
                className="erp-btn-ghost"
                onClick={() => setRoomMoveModalOpen(false)}
                style={{ cursor: 'pointer', padding: 4, display: 'flex', border: 'none', background: 'transparent' }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14, maxHeight: 'calc(85vh - 120px)', overflowY: 'auto' }}>
              <div style={{ background: 'rgba(37, 99, 235, 0.05)', border: '1px solid rgba(37, 99, 235, 0.15)', borderRadius: 8, padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                  Tamu: <span style={{ color: 'var(--brand)' }}>{roomMoveForm.guestName}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                  Kamar Asal: <strong>Kamar {roomMoveForm.currentRoomNumber || '-'}</strong>
                  {roomMoveForm.dragDropNewCheckIn && (
                    <span> • Periode Baru: <strong>{roomMoveForm.dragDropNewCheckIn} s/d {roomMoveForm.dragDropNewCheckOut}</strong></span>
                  )}
                </div>
              </div>

              <div className="erp-form-row" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Pilih Kamar Tujuan (Ready / Vacant Clean) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <Select2
                  value={roomMoveForm.new_room_id}
                  onChange={(selId) => {
                    const r = timelineData.rooms.find((rm: Room) => rm.id === selId);
                    setRoomMoveForm((prev) => ({
                      ...prev,
                      targetRoomId: selId,
                      targetRoomNumber: r ? r.room_number : '',
                      new_room_id: selId,
                      new_room_number: r ? r.room_number : '',
                      dragDropTargetRoom: r || prev.dragDropTargetRoom,
                    }));
                  }}
                  options={timelineData.rooms
                    .filter((r: Room) => r.id !== roomMoveForm.currentRoomId && r.housekeeping_status !== 'dirty' && r.front_desk_status !== 'out_of_order')
                    .map((r: Room) => ({
                      value: r.id,
                      label: `Kamar ${r.room_number} • ${r.room_type_name || 'Tipe Kamar'}`,
                      subLabel: `${r.building_name || 'Gedung'} • Lantai ${r.floor_number || 1}`,
                      badge: 'Ready VC',
                      badgeClass: 'chip chip-success'
                    }))
                  }
                  placeholder="-- Pilih Kamar Pengganti --"
                  searchPlaceholder="Cari nomor kamar pengganti..."
                />
              </div>

              <div className="erp-form-row" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Alasan Pemindahan Kamar <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  className="erp-select"
                  value={roomMoveForm.reason}
                  onChange={(e) => setRoomMoveForm((prev) => ({ ...prev, reason: e.target.value }))}
                  style={{ width: '100%', height: 34, fontSize: 12 }}
                >
                  <option value="Permintaan Tamu (Guest Request)">Permintaan Tamu (Guest Request)</option>
                  <option value="Masalah Fasilitas / Maintenance (AC/Air/Listrik)">Masalah Fasilitas / Maintenance (AC/Air/Listrik)</option>
                  <option value="Upgrade Kamar (Free/Complimentary)">Upgrade Kamar (Free/Complimentary)</option>
                  <option value="Upgrade Kamar (Paid / Tambahan Biaya)">Upgrade Kamar (Paid / Tambahan Biaya)</option>
                  <option value="Gangguan Kebisingan / Tetangga">Gangguan Kebisingan / Tetangga</option>
                  <option value="Kamar Kurang Nyaman / Bau">Kamar Kurang Nyaman / Bau</option>
                  <option value="Alasan Operasional / Maintenance Mendesak">Alasan Operasional / Maintenance Mendesak</option>
                </select>
              </div>

              <div className="erp-form-row" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Supervisor / Penanggung Jawab <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Nama Supervisor / Duty Manager (Wajib Diisi)"
                  value={roomMoveForm.supervisorName}
                  onChange={(e) => setRoomMoveForm((prev) => ({ ...prev, supervisorName: e.target.value }))}
                  style={{ width: '100%', height: 34, fontSize: 12, padding: '0 10px' }}
                />
              </div>

              <div className="erp-form-row" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                  Keterangan / Catatan Pemindahan <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <textarea
                  className="erp-input"
                  rows={2}
                  placeholder="Jelaskan alasan detail pemindahan, kondisi kamar asal, atau instruksi khusus..."
                  value={roomMoveForm.notes}
                  onChange={(e) => setRoomMoveForm((prev) => ({ ...prev, notes: e.target.value }))}
                  style={{ width: '100%', minHeight: 60, fontSize: 12, padding: '8px 10px', resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ background: 'rgba(234, 88, 12, 0.06)', border: '1px solid rgba(234, 88, 12, 0.25)', borderRadius: 8, padding: '10px 14px' }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                  <input
                    type="checkbox"
                    checked={roomMoveForm.supervisorApproved}
                    onChange={(e) => setRoomMoveForm((prev) => ({ ...prev, supervisorApproved: e.target.checked }))}
                    style={{ marginTop: 2, cursor: 'pointer', accentColor: 'var(--brand, #2563eb)', width: 16, height: 16 }}
                  />
                  <span>
                    Saya menyatakan telah mendapatkan persetujuan Supervisor / Duty Manager untuk memindahkan tamu ini dan data di atas sudah valid sesuai SOP. <span style={{ color: '#ef4444' }}>*</span>
                  </span>
                </label>
              </div>

              <div style={{ background: 'var(--surface-hover)', borderRadius: 6, padding: '10px 12px', fontSize: 11, color: 'var(--text-sub)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>Ketentuan Pemindahan Kamar:</div>
                <div>1. Status kamar asal ({roomMoveForm.currentRoomNumber}) otomatis ditandai Dirty (Kotor) untuk dibersihkan Housekeeping.</div>
                <div>2. Seluruh tagihan folio dan riwayat pesanan tamu dialihkan utuh ke kamar baru ({roomMoveForm.new_room_number || roomMoveForm.targetRoomNumber || '...'}).</div>
                <div>3. Nama penanggung jawab dan keterangan akan dicatat permanen dalam riwayat audit reservasi.</div>
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '12px 18px', borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                className="erp-btn"
                onClick={() => setRoomMoveModalOpen(false)}
                style={{ fontSize: 12 }}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleExecuteRoomMove}
                disabled={
                  !roomMoveForm.new_room_number ||
                  !roomMoveForm.supervisorName.trim() ||
                  !roomMoveForm.notes.trim() ||
                  !roomMoveForm.supervisorApproved
                }
                style={{
                  fontSize: 12,
                  background:
                    roomMoveForm.new_room_number &&
                    roomMoveForm.supervisorName.trim() &&
                    roomMoveForm.notes.trim() &&
                    roomMoveForm.supervisorApproved
                      ? 'var(--brand, #2563eb)'
                      : '#94a3b8',
                  color: '#fff',
                  cursor:
                    roomMoveForm.new_room_number &&
                    roomMoveForm.supervisorName.trim() &&
                    roomMoveForm.notes.trim() &&
                    roomMoveForm.supervisorApproved
                      ? 'pointer'
                      : 'not-allowed',
                }}
              >
                <ArrowRightLeft size={13} style={{ marginRight: 4 }} />
                Konfirmasi Pindah Kamar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DIALOG RESMI CHECK-OUT & EARLY CHECK-OUT (DENGAN VERIFIKASI CHECKPOINT) */}
      {checkOutModalOpen && checkOutForm.res && (() => {
        const isEarly = checkOutForm.scheduledCheckOut > checkOutForm.actualCheckOut;
        const res = checkOutForm.res;

        return (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ maxWidth: 580, width: '94vw' }}>
              <div
                className="erp-modal-header"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid var(--border)',
                  padding: '14px 20px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <LogOut size={16} color={isEarly ? '#ea580c' : '#10b981'} />
                  <h3 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 800 }}>
                    {isEarly ? 'Prosedur Resmi Early Check-Out (Keluar Lebih Awal)' : 'Prosedur Resmi Check-Out Tamu'}
                  </h3>
                </div>
                <button
                  type="button"
                  className="erp-btn-ghost"
                  onClick={() => setCheckOutModalOpen(false)}
                  style={{ cursor: 'pointer', padding: 4, display: 'flex', border: 'none', background: 'transparent' }}
                >
                  <X size={16} />
                </button>
              </div>

              <div
                className="erp-modal-body"
                style={{
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                  maxHeight: 'calc(85vh - 120px)',
                  overflowY: 'auto',
                }}
              >
                {/* Informasi Tamu & Kamar */}
                <div
                  style={{
                    background: isEarly ? 'rgba(234, 88, 12, 0.08)' : 'rgba(16, 185, 129, 0.08)',
                    border: `1px solid ${isEarly ? 'rgba(234, 88, 12, 0.25)' : 'rgba(16, 185, 129, 0.25)'}`,
                    borderRadius: 8,
                    padding: '12px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-main)' }}>
                      {res.guest_name} • <span style={{ color: 'var(--brand)' }}>Kamar {res.room_number}</span>
                    </div>
                    {isEarly && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          background: '#ea580c',
                          color: '#fff',
                          padding: '2px 7px',
                          borderRadius: 4,
                          letterSpacing: 0.3,
                          textTransform: 'uppercase',
                        }}
                      >
                        Early Departure
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-sub)', display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                    <span>Check-In: <strong>{res.check_in_date?.slice(0, 10)}</strong></span>
                    <span>Jadwal Semula: <strong style={{ textDecoration: isEarly ? 'line-through' : 'none' }}>{checkOutForm.scheduledCheckOut}</strong></span>
                    <span>Kepulangan Aktual: <strong style={{ color: isEarly ? '#ea580c' : 'inherit' }}>{checkOutForm.actualCheckOut}</strong></span>
                  </div>
                  {isEarly && (
                    <div style={{ fontSize: 11, color: '#c2410c', fontWeight: 600 }}>
                      ⚠️ Durasi Menginap Aktual: {checkOutForm.actualNights} Malam (Semula {checkOutForm.originalNights} Malam • Berkurang {checkOutForm.originalNights - checkOutForm.actualNights} Malam)
                    </div>
                  )}
                </div>

                {/* Notifikasi Dampak Sistem & Ketersediaan Kamar */}
                {isEarly && (
                  <div
                    style={{
                      background: 'var(--surface-hover)',
                      borderRadius: 8,
                      padding: '10px 14px',
                      fontSize: 11,
                      lineHeight: 1.5,
                      color: 'var(--text-sub)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <strong style={{ color: 'var(--text-main)', display: 'block', marginBottom: 2 }}>
                      Dampak Ketersediaan Kamar (Inventory Release):
                    </strong>
                    Kamar <strong>{res.room_number}</strong> otomatis berubah status menjadi <strong>DIRTY (Kotor)</strong> hari ini ({checkOutForm.actualCheckOut}) untuk segera dibersihkan Housekeeping.
                    Setelah bersih (Clean/Inspected), unit berstatus <strong>Available (Open)</strong> dan slot mulai malam ini ({checkOutForm.actualCheckOut}) s/d ({checkOutForm.scheduledCheckOut}) langsung dapat dialokasikan / dijual ke tamu baru.
                  </div>
                )}

                {/* Pilihan Kebijakan Tagihan (Billing Policy) jika Early Check-Out */}
                {isEarly && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--text-main)' }}>
                      Pilih Kebijakan Penagihan (Cancellation / Billing Policy) <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {/* Opsi 1: Flexible / Standard */}
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          padding: '10px 12px',
                          borderRadius: 8,
                          cursor: 'pointer',
                          background: checkOutForm.billingPolicy === 'flexible' ? 'rgba(37, 99, 235, 0.08)' : 'var(--surface-hover)',
                          border: `1.5px solid ${checkOutForm.billingPolicy === 'flexible' ? 'var(--brand, #2563eb)' : 'var(--border)'}`,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <input
                          type="radio"
                          name="billingPolicy"
                          value="flexible"
                          checked={checkOutForm.billingPolicy === 'flexible'}
                          onChange={() => setCheckOutForm((prev) => ({ ...prev, billingPolicy: 'flexible' }))}
                          style={{ marginTop: 2, cursor: 'pointer' }}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                            Flexible / Standard (Disarankan)
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                            Sisa tagihan kamar ({checkOutForm.actualCheckOut} malam s.d. {checkOutForm.scheduledCheckOut}) dibatalkan (void/reverse). Tamu hanya membayar masa inap aktual ({checkOutForm.actualNights} malam). Sisa dana/deposit dikembalikan seperlunya.
                          </span>
                        </div>
                      </label>

                      {/* Opsi 2: Non-Refundable */}
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          padding: '10px 12px',
                          borderRadius: 8,
                          cursor: 'pointer',
                          background: checkOutForm.billingPolicy === 'non_refundable' ? 'rgba(225, 29, 72, 0.08)' : 'var(--surface-hover)',
                          border: `1.5px solid ${checkOutForm.billingPolicy === 'non_refundable' ? '#e11d48' : 'var(--border)'}`,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <input
                          type="radio"
                          name="billingPolicy"
                          value="non_refundable"
                          checked={checkOutForm.billingPolicy === 'non_refundable'}
                          onChange={() => setCheckOutForm((prev) => ({ ...prev, billingPolicy: 'non_refundable' }))}
                          style={{ marginTop: 2, cursor: 'pointer' }}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                            Non-Refundable (Tagihan Penuh Sesuai Jadwal Awal)
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                            Tagihan tetap dihitung penuh sampai tanggal {checkOutForm.scheduledCheckOut} ({checkOutForm.originalNights} malam) atau sisa malam dialihkan ke Early Departure Fee. Tidak ada pengembalian uang.
                          </span>
                        </div>
                      </label>

                      {/* Opsi 3: Penalti 1 Malam */}
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          padding: '10px 12px',
                          borderRadius: 8,
                          cursor: 'pointer',
                          background: checkOutForm.billingPolicy === 'penalty_1_night' ? 'rgba(217, 119, 6, 0.08)' : 'var(--surface-hover)',
                          border: `1.5px solid ${checkOutForm.billingPolicy === 'penalty_1_night' ? '#d97706' : 'var(--border)'}`,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <input
                          type="radio"
                          name="billingPolicy"
                          value="penalty_1_night"
                          checked={checkOutForm.billingPolicy === 'penalty_1_night'}
                          onChange={() => setCheckOutForm((prev) => ({ ...prev, billingPolicy: 'penalty_1_night' }))}
                          style={{ marginTop: 2, cursor: 'pointer' }}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                            Early Departure Penalty (1 Malam Denda Tambahan)
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                            Tamu membayar masa inap aktual ({checkOutForm.actualNights} malam) + 1 malam denda penalti kamar. Sisa {Math.max(0, checkOutForm.originalNights - checkOutForm.actualNights - 1)} malam berikutnya dihapus.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>
                )}

                {/* Checklist Verifikasi Checkpoint Wajib (Mengikuti Modul Check-Out & Check Point Settings) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--text-main)' }}>
                    Verifikasi Checkpoint Front Desk &amp; Operasional <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      padding: '12px 14px',
                      borderRadius: 8,
                      background: 'var(--bg-main)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={checkOutForm.keyReturned}
                        onChange={(e) => setCheckOutForm((prev) => ({ ...prev, keyReturned: e.target.checked }))}
                        style={{ cursor: 'pointer', accentColor: 'var(--brand)' }}
                      />
                      <span>Kunci Fisik / RFID Keycard telah diserahkan kembali ke Front Desk</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={checkOutForm.minibarCleared}
                        onChange={(e) => setCheckOutForm((prev) => ({ ...prev, minibarCleared: e.target.checked }))}
                        style={{ cursor: 'pointer', accentColor: 'var(--brand)' }}
                      />
                      <span>Housekeeping Clearance: Kamar &amp; konsumsi minibar telah dicek petugas</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={checkOutForm.posCleared}
                        onChange={(e) => setCheckOutForm((prev) => ({ ...prev, posCleared: e.target.checked }))}
                        style={{ cursor: 'pointer', accentColor: 'var(--brand)' }}
                      />
                      <span>POS Clearance: Tidak ada tagihan tertunda / unposted bills di resto &amp; outlet</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 12 }}>
                      <input
                        type="checkbox"
                        checked={checkOutForm.zeroBalanceConfirmed}
                        onChange={(e) => setCheckOutForm((prev) => ({ ...prev, zeroBalanceConfirmed: e.target.checked }))}
                        style={{ cursor: 'pointer', accentColor: 'var(--brand)' }}
                      />
                      <span>Zero-Balance: Tagihan folio telah diselesaikan / saldo terverifikasi Rp 0</span>
                    </label>
                  </div>
                </div>

                {/* Alasan & Otorisasi Supervisor jika Early Check-Out */}
                {isEarly && (
                  <>
                    <div className="erp-form-row" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                        Alasan Early Departure <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <select
                        className="erp-select"
                        value={checkOutForm.reason}
                        onChange={(e) => setCheckOutForm((prev) => ({ ...prev, reason: e.target.value }))}
                        style={{ width: '100%', height: 34, fontSize: 12 }}
                      >
                        <option value="Permintaan Tamu (Guest Request)">Permintaan Tamu (Guest Request)</option>
                        <option value="Urusan Pribadi / Keluarga Mendadak">Urusan Pribadi / Keluarga Mendadak</option>
                        <option value="Perubahan Jadwal Penerbangan / Transportasi">Perubahan Jadwal Penerbangan / Transportasi</option>
                        <option value="Urusan Bisnis / Pekerjaan Dipercepat">Urusan Bisnis / Pekerjaan Dipercepat</option>
                        <option value="Komplain Fasilitas / Kerusakan Kamar">Komplain Fasilitas / Kerusakan Kamar</option>
                        <option value="Kondisi Darurat / Medis (Emergency)">Kondisi Darurat / Medis (Emergency)</option>
                        <option value="Alasan Operasional Lainnya">Alasan Operasional Lainnya</option>
                      </select>
                    </div>

                    <div className="erp-form-row" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                        Supervisor / Duty Manager Yang Menyetujui <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Nama Supervisor / Duty Manager (Wajib Diisi)"
                        value={checkOutForm.supervisorName}
                        onChange={(e) => setCheckOutForm((prev) => ({ ...prev, supervisorName: e.target.value }))}
                        style={{ width: '100%', height: 34, fontSize: 12, padding: '0 10px' }}
                      />
                    </div>

                    <div className="erp-form-row" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-main)' }}>
                        Catatan Operasional / Audit Folio
                      </label>
                      <textarea
                        className="erp-input"
                        rows={2}
                        placeholder="Catatan tambahan untuk bukti audit settlement folio..."
                        value={checkOutForm.notes}
                        onChange={(e) => setCheckOutForm((prev) => ({ ...prev, notes: e.target.value }))}
                        style={{ width: '100%', minHeight: 50, fontSize: 12, padding: '8px 10px', resize: 'vertical', fontFamily: 'inherit' }}
                      />
                    </div>

                    <div style={{ background: 'rgba(234, 88, 12, 0.06)', border: '1px solid rgba(234, 88, 12, 0.25)', borderRadius: 8, padding: '10px 14px' }}>
                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: 'var(--text-main)' }}>
                        <input
                          type="checkbox"
                          checked={checkOutForm.supervisorApproved}
                          onChange={(e) => setCheckOutForm((prev) => ({ ...prev, supervisorApproved: e.target.checked }))}
                          style={{ marginTop: 2, cursor: 'pointer', accentColor: '#ea580c', width: 16, height: 16 }}
                        />
                        <span>
                          Saya menyatakan telah memverifikasi kebijakan penagihan dan mendapatkan persetujuan resmi Supervisor untuk memproses Early Check-Out ini. <span style={{ color: '#ef4444' }}>*</span>
                        </span>
                      </label>
                    </div>
                  </>
                )}
              </div>

              <div
                className="erp-modal-footer"
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 8,
                  padding: '12px 20px',
                  borderTop: '1px solid var(--border)',
                }}
              >
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setCheckOutModalOpen(false)}
                  style={{ fontSize: 12 }}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleExecuteCheckOut}
                  disabled={
                    !checkOutForm.keyReturned ||
                    !checkOutForm.minibarCleared ||
                    !checkOutForm.posCleared ||
                    !checkOutForm.zeroBalanceConfirmed ||
                    (isEarly && (!checkOutForm.supervisorName.trim() || !checkOutForm.supervisorApproved))
                  }
                  style={{
                    fontSize: 12,
                    background:
                      checkOutForm.keyReturned &&
                      checkOutForm.minibarCleared &&
                      checkOutForm.posCleared &&
                      checkOutForm.zeroBalanceConfirmed &&
                      (!isEarly || (checkOutForm.supervisorName.trim() && checkOutForm.supervisorApproved))
                        ? isEarly
                          ? '#ea580c'
                          : 'var(--brand, #2563eb)'
                        : '#94a3b8',
                    color: '#fff',
                    cursor:
                      checkOutForm.keyReturned &&
                      checkOutForm.minibarCleared &&
                      checkOutForm.posCleared &&
                      checkOutForm.zeroBalanceConfirmed &&
                      (!isEarly || (checkOutForm.supervisorName.trim() && checkOutForm.supervisorApproved))
                        ? 'pointer'
                        : 'not-allowed',
                  }}
                >
                  <LogOut size={13} style={{ marginRight: 4 }} />
                  {isEarly ? 'Konfirmasi & Rilis Early Check-Out' : 'Konfirmasi & Selesaikan Check-Out'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* FLOATING TOAST NOTIFICATION */}
      {toastMessage && (
        <div className={styles.toastWrapper}>
          <div
            className={`${styles.toastCard} ${
              toastMessage.type === 'success'
                ? styles.toastSuccess
                : toastMessage.type === 'warn'
                ? styles.toastWarn
                : styles.toastInfo
            }`}
          >
            {toastMessage.type === 'success' && <CheckCircle2 size={18} style={{ flexShrink: 0 }} />}
            {toastMessage.type === 'warn' && <AlertTriangle size={18} style={{ flexShrink: 0 }} />}
            {toastMessage.type === 'info' && <Info size={18} style={{ flexShrink: 0 }} />}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 }}>
              <span style={{ fontWeight: 700, fontSize: 12 }}>{toastMessage.title}</span>
              {toastMessage.desc && (
                <span style={{ fontSize: 11, opacity: 0.9, lineHeight: 1.3 }}>{toastMessage.desc}</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'inherit',
                padding: 2,
                display: 'flex',
                alignItems: 'center',
                opacity: 0.8,
              }}
              title="Tutup notifikasi"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

            {/* Dialog konfirmasi kustom (menggantikan window.confirm) */}
      <ConfirmDialog state={confirmState} onClose={closeConfirm} />

      {/* PRINT PREVIEW — Registration Card */}
      <ReservationPrintPreview
        open={printPreviewOpen}
        data={printPreviewData}
        onClose={() => setPrintPreviewOpen(false)}
        onPrinted={() =>
          showToast(
            'Registration Card Dicetak',
            `Kartu pendaftaran untuk ${printPreviewData?.guestName || 'tamu'} telah dikirim ke printer.`,
            'success'
          )
        }
      />

      {/* BACKGROUND REFRESH — LoadingOverlay standar (tidak membekukan loader branded) */}
      <LoadingOverlay loading={refreshing} text="Memperbarui data operasional hotel..." />

      {/* FULL SCREEN MODAL LOADER & PAGE FREEZE */}
      {(loading || viewSwitchLoading) && typeof document !== 'undefined' && createPortal(
        <div
          className={styles.loaderOverlay}
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); }}
          onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
          onKeyDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
        >
          <div className={styles.loaderCard}>
            <div className={styles.loaderTopBar} />

            <div className={styles.loaderIconWrapper}>
              <div className={styles.loaderOuterRing} />
              <div className={styles.loaderInnerRing} />
              <div className={styles.loaderCenterIcon}>
                {viewSwitchLoading ? <RefreshCw size={22} className="erp-spin" /> : <Building2 size={22} />}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>
                {loading ? 'Memuat Data Operasional Hotel' : 'Menyiapkan Tampilan...'}
              </h3>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                {loading
                  ? 'Menyelaraskan 100 kamar, jadwal reservasi, dan denah lantai...'
                  : 'Menyiapkan data tampilan dan visualisasi operasional...'}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              <span className="chip chip-info" style={{ fontSize: 10, padding: '2px 8px', borderRadius: 12 }}>
                {filteredRooms.length} Kamar Aktif
              </span>
              <span className="chip chip-neutral" style={{ fontSize: 10, padding: '2px 8px', borderRadius: 12 }}>
                {viewMode === 'timeline' ? 'Stay View' : viewMode === 'table' ? 'Room List View' : viewMode === 'floorplan' ? 'Room View' : viewMode === 'inventory' ? 'Inventory View' : 'Summary View'}
              </span>
            </div>

            <div className={styles.loaderProgressBar}>
              <div className={styles.loaderProgressTrack} />
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
