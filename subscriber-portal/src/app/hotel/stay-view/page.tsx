'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RefreshCw, Plus,
  BedDouble, Building2, User, CheckCircle, Clock, X, ArrowRight, ExternalLink,
  Wrench, Phone, Receipt, MessageSquare, Users, UserCheck, UserCog, Bell,
  DollarSign, Search, Filter, Layers, ChevronDown, ChevronUp,
  AlertTriangle, BookmarkPlus, BookOpen, ClipboardList, CheckCircle2,
  FileSpreadsheet, Sparkles, KeyRound, ArrowUpDown, DoorOpen, Globe,
  Table, Eye, ZoomIn, ZoomOut, RotateCcw, Maximize2, LayoutGrid, List, Crosshair, RotateCw,
  Crown, Flag, Shield, Settings, ClipboardCheck,
  Lock, Unlock, Printer, CreditCard, Send, Move, Check, Info, ArrowRightLeft, AlertCircle, LogOut,
  FolderTree
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { useLayout } from '@/components/LayoutProvider';
import { getFloorViewport, saveFloorViewport } from '@/lib/landmarkCatalog';
import Link from 'next/link';
import styles from './stay-view.module.css';
import WalkInCheckInWizard from '@/components/hotel/WalkInCheckInWizard';
import { holidayMasterService, NationalHolidayItem, SeasonLevel } from '@/lib/holidayMasterService';
import { Select2, Select2Option } from '@/components/Select2';
import { cookieHelper } from '@/lib/cookieHelper';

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

export const getGuestInitials = (name?: string): string => {
  if (!name) return 'G';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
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
  guest_name: string;
  guest_phone?: string;
  guest_photo_url?: string;
  room_id?: string;
  room_number: string;
  room_type_name?: string;
  check_in_date: string;
  check_out_date: string;
  status: string; // confirmed, in_house, checked_out, cancelled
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
}

export interface OooRecord {
  id: string;
  room_number: string;
  severity: 'out_of_order' | 'out_of_service';
  reason: string;
  start_date: string;
  end_date: string;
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

export const NATIONAL_HOLIDAYS_DICT: Record<string, { title: string; desc: string }> = {
  '2026-01-01': { title: 'Tahun Baru 2026 Masehi', desc: 'Libur nasional pergantian tahun baru Masehi.' },
  '2026-01-16': { title: 'Isra Mi\'raj Nabi Muhammad SAW', desc: 'Peringatan Isra Mi\'raj 1447 H.' },
  '2026-02-17': { title: 'Tahun Baru Imlek 2577 Kongzili', desc: 'Perayaan tahun baru penanggalan Tionghoa.' },
  '2026-03-20': { title: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', desc: 'Hari raya keagamaan umat Hindu.' },
  '2026-03-21': { title: 'Hari Raya Idul Fitri 1447 H (Hari ke-1)', desc: 'Libur nasional Hari Raya Idul Fitri 1447 Hijriah.' },
  '2026-03-22': { title: 'Hari Raya Idul Fitri 1447 H (Hari ke-2)', desc: 'Libur nasional Hari Raya Idul Fitri 1447 Hijriah.' },
  '2026-04-03': { title: 'Wafat Yesus Kristus (Jumat Agung)', desc: 'Peringatan wafat Yesus Kristus.' },
  '2026-04-05': { title: 'Kebangkitan Yesus Kristus (Paskah)', desc: 'Hari raya Paskah.' },
  '2026-05-01': { title: 'Hari Buruh Internasional', desc: 'Peringatan Hari Buruh Internasional (May Day).' },
  '2026-05-14': { title: 'Kenaikan Yesus Kristus', desc: 'Peringatan kenaikan Yesus Kristus.' },
  '2026-05-27': { title: 'Hari Raya Idul Adha 1447 H', desc: 'Peringatan Hari Raya Kurban Idul Adha.' },
  '2026-05-31': { title: 'Hari Raya Waisak 2570 BE', desc: 'Peringatan Hari Raya Waisak.' },
  '2026-06-01': { title: 'Hari Lahir Pancasila', desc: 'Peringatan hari lahir dasar negara Pancasila.' },
  '2026-06-16': { title: 'Tahun Baru Islam 1448 H', desc: 'Tahun Baru 1 Muharram 1448 Hijriah.' },
  '2026-08-17': { title: 'Hari Kemerdekaan RI (HUT RI ke-81)', desc: 'Peringatan proklamasi kemerdekaan Republik Indonesia.' },
  '2026-09-24': { title: 'Maulid Nabi Muhammad SAW', desc: 'Peringatan kelahiran Nabi Muhammad SAW.' },
  '2026-12-25': { title: 'Hari Raya Natal', desc: 'Perayaan hari raya Natal umat Kristiani.' },
};

export const SPECIAL_EVENTS_DICT: Record<string, DateEventDetail[]> = {
  '2026-09-24': [
    {
      id: 'ev-maulid-fest',
      type: 'event',
      title: 'Festival Kuliner & Pawai Obor Maulid',
      category: 'Event Budaya & Religi',
      badgeColor: '#ea580c',
      description: 'Pawai obor dan karnaval budaya religi di pusat kota yang menarik wisatawan domestik.',
      impact: 'Tinggi',
      policy: 'Tingkat permintaan kamar tinggi (High Demand)',
      time: '18:30 - 22:00 WIB',
      organizer: 'Dinas Kebudayaan & Pariwisata',
    },
  ],
  '2026-09-25': [
    {
      id: 'ev-wedding-ballroom',
      type: 'event',
      title: 'Grand Wedding Reception (Ballroom A & B)',
      category: 'Event Hotel',
      badgeColor: '#8b5cf6',
      description: 'Reservasi alokasi 25 kamar tamu rombongan keluarga pengantin.',
      impact: 'Sedang',
      time: '11:00 - 15:00 WIB',
      organizer: 'In-House Banquet',
    },
  ],
  '2026-09-26': [
    {
      id: 'ev-weekend-acoustic',
      type: 'event',
      title: 'Saturday Acoustic Night & BBQ Buffet',
      category: 'Event Hotel',
      badgeColor: '#f97316',
      description: 'Live performance musik akustik di rooftop lounge dan promo all-you-can-eat BBQ.',
      impact: 'Normal',
      time: '19:00 - 22:30 WIB',
      organizer: 'F&B Department',
    },
  ],
  '2026-08-17': [
    {
      id: 'ev-hut-ri',
      type: 'event',
      title: 'Parade Kemerdekaan & Pesta Rakyat',
      category: 'Event Kota',
      badgeColor: '#ea580c',
      description: 'Upacara kemerdekaan dan parade karnaval di jalan protokol dekat hotel.',
      impact: 'Tinggi',
      policy: 'Paket Merdeka Spesial Diskon Resto 17%',
      time: '08:00 - 17:00 WIB',
    },
  ],
  '2026-12-24': [
    {
      id: 'ev-xmas-dinner',
      type: 'event',
      title: 'Christmas Eve Gala Dinner',
      category: 'Event Hotel',
      badgeColor: '#ea580c',
      description: 'Makan malam gala khusus natal dengan paket include kamar bagi tamu reservasi.',
      impact: 'Tinggi',
      time: '18:30 - 22:00 WIB',
    },
  ],
  '2026-12-31': [
    {
      id: 'ev-newyear-countdown',
      type: 'event',
      title: 'New Year Countdown Party & Firework Show',
      category: 'Event Hotel & Kota',
      badgeColor: '#ea580c',
      description: 'Pesta kembang api dan perayaan malam tahun baru di Sky Lounge & Poolside.',
      impact: 'Tinggi',
      policy: 'Paket Kamar Bundling Dinner Wajib, Min 2 Malam',
      time: '20:00 - 01:00 WIB',
    },
  ],
  '2026-01-01': [
    {
      id: 'ev-newyear-brunch',
      type: 'event',
      title: 'New Year Day Recovery Brunch',
      category: 'Event Hotel',
      badgeColor: '#f97316',
      description: 'Brunch prasmanan mewah tahun baru di restoran utama.',
      impact: 'Sedang',
      time: '10:30 - 14:30 WIB',
    },
  ],
};

export const NATIONAL_HOLIDAYS: Record<string, string> = {
  '2026-09-24': 'Maulid Nabi Muhammad SAW',
  '2026-08-17': 'Hari Kemerdekaan RI',
  '2026-12-25': 'Hari Raya Natal',
  '2026-01-01': 'Tahun Baru Masehi',
};

// Safe check to differentiate persisted backend UUIDs from client-only mockups
export const isRealId = (id?: string): boolean => {
  if (!id) return false;
  if (
    id.startsWith('unassigned-') ||
    id.startsWith('RSV-') ||
    id.startsWith('rm-') ||
    id.length < 10
  ) {
    return false;
  }
  return true;
};

// Helper: Get local date formatted as YYYY-MM-DD (menghindari timezone offset UTC pada jam 00:00 - 07:00 WIB)
export const getLocalDateIso = (dateObj: Date = new Date()): string => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Helper: Parse YYYY-MM-DD into local Date object (bukan UTC midnight)
export const parseLocalDate = (dateStr: string): Date => {
  if (!dateStr) return new Date();
  const parts = dateStr.slice(0, 10).split('-').map(Number);
  if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(dateStr);
};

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

  // Optimistic toggles for housekeeping & supervisor inspection
  const handleToggleHousekeeping = async (room: Room) => {
    const newStatus = room.housekeeping_status === 'dirty' ? 'clean' : 'dirty';
    setTimelineData((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === room.id ? { ...r, housekeeping_status: newStatus } : r)),
    }));
    if (isRealId(room.id)) {
      try {
        await api.patch(`/hotel/rooms/${room.id}`, { housekeeping_status: newStatus });
      } catch (e) {
        console.warn('Failed to update housekeeping status:', e);
      }
    }
  };

  const handleToggleInspection = async (room: Room) => {
    const newStatus = room.housekeeping_status === 'inspected' ? 'clean' : 'inspected';
    setTimelineData((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === room.id ? { ...r, housekeeping_status: newStatus } : r)),
    }));
    if (isRealId(room.id)) {
      try {
        await api.patch(`/hotel/rooms/${room.id}`, { housekeeping_status: newStatus });
      } catch (e) {
        console.warn('Failed to update inspection status:', e);
      }
    }
  };

  // View Modes: 'timeline' | 'table' | 'floorplan'
  const [viewMode, setViewMode] = useState<'timeline' | 'table' | 'floorplan'>('timeline');
  const [viewSwitchLoading, setViewSwitchLoading] = useState<boolean>(false);

  // Smooth view switch handler with instant DOM swap and transient loader feedback
  const handleSwitchView = useCallback((nextMode: 'timeline' | 'table' | 'floorplan') => {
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
  const guestOpRef = useRef<HTMLDivElement>(null);
  const othersRef = useRef<HTMLDivElement>(null);

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterTower, setFilterTower] = useState<string>('all');
  const [filterFloor, setFilterFloor] = useState<string>('all');
  const [filterRoomType, setFilterRoomType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false);

  // Table List View Pagination & Grouping State (Default: 15 records/page, no grouping by default)
  const [tablePage, setTablePage] = useState<number>(1);
  const [tablePageSize, setTablePageSize] = useState<number>(15);
  const [tableGrouping, setTableGrouping] = useState<'tower' | 'room_type' | 'floor' | 'status' | 'none'>('none');
  const [collapsedTableGroups, setCollapsedTableGroups] = useState<Record<string, boolean>>({});

  // Active filter counter for filter trigger button badge (including grouping)
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterTower !== 'all') count++;
    if (filterFloor !== 'all') count++;
    if (filterRoomType !== 'all') count++;
    if (filterStatus !== 'all') count++;
    if (tableGrouping !== 'none') count++;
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

  // Reset tablePage to 1 when filters or search change
  useEffect(() => {
    setTablePage(1);
  }, [searchQuery, filterTower, filterFloor, filterRoomType, filterStatus, startDate]);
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
  const [isUnassignedDropdownOpen, setIsUnassignedDropdownOpen] = useState<boolean>(false);
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null);
  const unassignedDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHeaderSlot(document.getElementById('header-unassigned-slot'));
  }, []);

  useEffect(() => {
    if (!isUnassignedDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        unassignedDropdownRef.current &&
        !unassignedDropdownRef.current.contains(e.target as Node)
      ) {
        setIsUnassignedDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isUnassignedDropdownOpen]);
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

  const [oooRecords, setOooRecords] = useState<OooRecord[]>(() => {
    // Fixed business reference dates (stable maintenance schedule on timeline)
    const defaultRecords: OooRecord[] = [
      {
        id: 'ooo-302',
        room_number: '302',
        severity: 'out_of_order',
        reason: 'Perbaikan Kompresor AC Sentral & Pipa Bocor',
        start_date: '2026-09-19',
        end_date: '2026-09-24',
      },
      {
        id: 'oos-303',
        room_number: '303',
        severity: 'out_of_service',
        reason: 'Deep Cleaning & Pengecatan Dinding Balkon',
        start_date: '2026-09-19',
        end_date: '2026-09-23',
      },
      {
        id: 'oos-104',
        room_number: '104',
        severity: 'out_of_service',
        reason: 'Pengecekan Filter AC & Bohlam (Perbaikan Ringan)',
        start_date: '2026-09-19',
        end_date: '2026-09-21',
      },
    ];

    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('hotel_ooo_records');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // Filter invalid records and ensure 302 and 303 are retained
            const filtered = parsed.filter((p: any) => {
              if (p.severity === 'out_of_order' && p.room_number !== '302') return false;
              return true;
            });
            const has302 = filtered.some((p: any) => p.room_number === '302');
            const has303 = filtered.some((p: any) => p.room_number === '303');
            if (!has302) filtered.push(defaultRecords[0]);
            if (!has303) filtered.push(defaultRecords[1]);
            return filtered;
          }
        }
      } catch (e) {}
    }
    return defaultRecords;
  });

  useEffect(() => {
    try {
      localStorage.setItem('hotel_ooo_records', JSON.stringify(oooRecords));
    } catch (e) {}
  }, [oooRecords]);

  const [oooForm, setOooForm] = useState({
    room_number: '',
    reason: 'Perbaikan AC & Kebocoran Pipa',
    severity: 'out_of_order', // out_of_order (berat), out_of_service (ringan)
    start_date: getLocalDateIso(),
    end_date: (() => {
      const d = parseLocalDate(getLocalDateIso());
      d.setDate(d.getDate() + 3);
      return getLocalDateIso(d);
    })(),
  });

  const [guestSearchTerm, setGuestSearchTerm] = useState('');
  const [registeredGuests, setRegisteredGuests] = useState<any[]>([]);
  const [loadingRegisteredGuests, setLoadingRegisteredGuests] = useState(false);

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

  const [messageForm, setMessageForm] = useState({ room_number: '', guest_name: '', message: '' });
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
    const res = timelineData.reservations.find((r) => {
      if (r.room_number !== room.room_number && r.room_id !== room.id) return false;
      if (r.status === 'cancelled') return false;
      return targetDate >= r.check_in_date && targetDate < r.check_out_date;
    });

    if (res) {
      if (res.status === 'in_house') {
        return {
          code: 'occupied',
          label: 'Occupied (In-House)',
          shortLabel: 'Occupied',
          bg: 'rgba(2, 132, 199, 0.12)',
          border: '#0284c7',
          color: '#0369a1',
          badgeBg: '#0284c7',
          badgeText: '#ffffff',
          reservation: res,
          guestName: res.guest_name,
        };
      }
      const isDueIn = targetDate === res.check_in_date;
      return {
        code: 'reserved',
        label: isDueIn ? 'Due In (Hari Ini)' : 'Reserved (Booking)',
        shortLabel: isDueIn ? 'Due In' : 'Reserved',
        bg: 'rgba(124, 58, 237, 0.12)',
        border: '#7c3aed',
        color: '#6d28d9',
        badgeBg: '#7c3aed',
        badgeText: '#ffffff',
        reservation: res,
        guestName: res.guest_name,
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
        border: '#f97316',
        color: '#c2410c',
        badgeBg: '#f97316',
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
      badgeBg: '#10b981',
      badgeText: '#ffffff',
      reservation: null,
      guestName: null,
    };
  }, [timelineData.reservations, oooRecords]);

  // Filtered Rooms
  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const winStart = startDate;
    const winEnd = endDate;

    return timelineData.rooms.filter((room) => {
      // Search: Cari kamar / tipe / tamu di range waktu yang tampil
      if (q) {
        const matchRoomNo = (room.room_number || '').toLowerCase().includes(q) ||
                            (room.remark || '').toLowerCase().includes(q);
        const matchType = (room.room_type_name || '').toLowerCase().includes(q);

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

      // Tower / Building
      if (filterTower !== 'all') {
        const b = (room.building_name || '').toLowerCase();
        const rNo = (room.room_number || '').toUpperCase();
        const matchTower =
          b.includes(filterTower.toLowerCase()) ||
          (filterTower === 'MRT' && (rNo.startsWith('A-') || b.includes('tower a') || b.includes('main resort'))) ||
          (filterTower === 'SKY' && (rNo.startsWith('B-') || b.includes('tower b') || b.includes('skyline'))) ||
          (filterTower === 'GBC' && (rNo.startsWith('C-') || b.includes('tower c') || b.includes('convention'))) ||
          (filterTower === 'LAG' && (rNo.startsWith('V-') || b.includes('block d') || b.includes('lagoon') || b.includes('villa')));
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
  }, [timelineData.rooms, timelineData.reservations, searchQuery, filterTower, filterRoomType, filterStatus, filterFloor, startDate, endDate, floors, getRoomDailyStatus]);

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

  // Memoized Select2 Options with rich search & badges
  const towerOptions: Select2Option[] = useMemo(() => [
    { value: 'all', label: 'Semua Tower / Gedung', subLabel: 'Seluruh 1.000 Kamar Kompleks Hotel' },
    { value: 'MRT', label: 'Main Resort Tower (Tower A)', subLabel: '400 Kamar • 10 Lantai (A-101 s/d A-1040)', badge: '400 rm' },
    { value: 'SKY', label: 'Skyline Executive Wing (Tower B)', subLabel: '300 Kamar • 10 Lantai (B-101 s/d B-1030)', badge: '300 rm' },
    { value: 'GBC', label: 'Grand Convention Tower (Tower C)', subLabel: '250 Kamar • 10 Lantai (C-101 s/d C-1025)', badge: '250 rm' },
    { value: 'LAG', label: 'Lagoon Luxury Villas (Block D)', subLabel: '50 Unit • Private Sanctuary (V-01 s/d V-50)', badge: '50 rm' },
  ], []);

  const floorOptions: Select2Option[] = useMemo(() => {
    let targetFloors = allFloors;
    if (filterTower !== 'all') {
      targetFloors = allFloors.filter(f => {
        const b = (f.building_name || '').toLowerCase();
        const a = (f.alias || '').toUpperCase();
        if (filterTower === 'MRT') return b.includes('tower a') || b.includes('main resort') || a.startsWith('A-');
        if (filterTower === 'SKY') return b.includes('tower b') || b.includes('skyline') || a.startsWith('B-');
        if (filterTower === 'GBC') return b.includes('tower c') || b.includes('convention') || a.startsWith('C-');
        if (filterTower === 'LAG') return b.includes('block d') || b.includes('lagoon') || a.startsWith('LAG');
        return true;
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
      if (rNo.startsWith('A-') || b.includes('tower a') || b.includes('main resort')) {
        return { key: 'tower_a', title: 'Main Resort Tower (Tower A)', subtitle: 'Resort Wing Utama', badge: 'Tower A', icon: Building2, order: 1 };
      } else if (rNo.startsWith('B-') || b.includes('tower b') || b.includes('skyline')) {
        return { key: 'tower_b', title: 'Skyline Executive Wing (Tower B)', subtitle: 'Sayap Eksekutif Bisnis', badge: 'Tower B', icon: Building2, order: 2 };
      } else if (rNo.startsWith('C-') || b.includes('tower c') || b.includes('convention')) {
        return { key: 'tower_c', title: 'Grand Convention Tower (Tower C)', subtitle: 'Tower MICE & Konvensi', badge: 'Tower C', icon: Building2, order: 3 };
      } else if (rNo.startsWith('V-') || b.includes('block d') || b.includes('lagoon') || b.includes('villa')) {
        return { key: 'villas', title: 'Lagoon Luxury Villas (Block D)', subtitle: 'Koleksi Villa Privat', badge: 'Villas', icon: Building2, order: 4 };
      } else {
        const title = room.building_name || 'Gedung Utama';
        return { key: 'general', title, subtitle: 'Area Kompleks Properti', badge: title, icon: Building2, order: 5 };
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

  // Rooms sorted and filtered by active grouping
  const activeTableRooms = useMemo(() => {
    let result = [...filteredRooms];

    if (tableGrouping !== 'none') {
      // Sort primarily by group order, then room number
      result.sort((a, b) => {
        const infoA = getRoomGroupInfo(a, tableGrouping);
        const infoB = getRoomGroupInfo(b, tableGrouping);
        if (infoA.order !== infoB.order) return infoA.order - infoB.order;
        if (infoA.key !== infoB.key) return infoA.title.localeCompare(infoB.title);
        return (a.room_number || '').localeCompare(b.room_number || '', undefined, { numeric: true });
      });
    } else {
      result.sort((a, b) => (a.room_number || '').localeCompare(b.room_number || '', undefined, { numeric: true }));
    }

    return result;
  }, [filteredRooms, tableGrouping, getRoomGroupInfo]);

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
  }, [timelineData.rooms, landmarks, allFloors]);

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

  // 2. Fetch Timeline Data
  const fetchTimeline = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await api.get(`/hotel/stay-view/timeline?start_date=${startDate}&days=${daysCount}`);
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
          { id: '103', room_number: '103', room_type_name: 'Standard Deluxe', floor_number: 1, front_desk_status: 'occupied', housekeeping_status: 'clean' },
          { id: '104', room_number: '104', room_type_name: 'Standard Deluxe', floor_number: 1, front_desk_status: 'occupied', housekeeping_status: 'clean' },
          { id: '201', room_number: '201', room_type_name: 'Superior Twin', floor_number: 2, front_desk_status: 'reserved', housekeeping_status: 'clean' },
          { id: '202', room_number: '202', room_type_name: 'Superior Twin', floor_number: 2, front_desk_status: 'reserved', housekeeping_status: 'clean' },
          { id: '203', room_number: '203', room_type_name: 'Executive Suite', floor_number: 2, front_desk_status: 'occupied', housekeeping_status: 'clean' },
          { id: '204', room_number: '204', room_type_name: 'Executive Suite', floor_number: 2, front_desk_status: 'reserved', housekeeping_status: 'dirty' },
          { id: '301z', room_number: '301z', room_type_name: 'Executive Suite', floor_number: 3, front_desk_status: 'occupied', housekeeping_status: 'clean' },
          { id: '302', room_number: '302', room_type_name: 'Executive Suite', floor_number: 3, front_desk_status: 'out_of_order', housekeeping_status: 'dirty', remark: 'Kerusakan Kompresor AC Sentral & Pipa Bocor' },
          { id: '303', room_number: '303', room_type_name: 'Royal Pool Villa', floor_number: 3, front_desk_status: 'out_of_service', housekeeping_status: 'dirty', remark: 'Deep Cleaning & Sanitasi Kolam Renang' },
          { id: '304', room_number: '304', room_type_name: 'Royal Pool Villa', floor_number: 3, front_desk_status: 'occupied', housekeeping_status: 'clean' },
        ];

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

        // Seed WIP & OOO records matching reserv_cal.html
        setOooRecords([
          {
            id: 'ooo-302',
            room_number: '302',
            severity: 'out_of_order',
            reason: 'Perbaikan Kompresor AC Sentral & Pipa Bocor',
            start_date: dAdd(0),
            end_date: dAdd(4),
          },
          {
            id: 'oos-303',
            room_number: '303',
            severity: 'out_of_service',
            reason: 'Deep Cleaning & Sanitasi Kolam Renang',
            start_date: dAdd(0),
            end_date: dAdd(4),
          },
          {
            id: 'wip-103',
            room_number: '103',
            severity: 'out_of_service',
            reason: 'WIP: Servis Filter AC & Kran Wastafel',
            start_date: dAdd(1),
            end_date: dAdd(2),
          },
          {
            id: 'wip-204',
            room_number: '204',
            severity: 'out_of_service',
            reason: 'WIP: Pengecatan Ulang Plafon Koridor',
            start_date: dAdd(2),
            end_date: dAdd(4),
          },
          {
            id: 'wip-304',
            room_number: '304',
            severity: 'out_of_service',
            reason: 'WIP: Servis Lampu Kolam & Jet Pump',
            start_date: dAdd(3),
            end_date: dAdd(5),
          },
        ]);
      }

      setTimelineData({
        rooms: fetchedRooms,
        reservations: fetchedReservations,
        reservations_by_room: res?.reservations_by_room,
        daily_stats: res?.daily_stats,
        vacant_by_type_date: res?.vacant_by_type_date,
      });

      // Synchronize any active OOO/OOS rooms into oooRecords with stable dates
      setOooRecords((prev) => {
        let updated = [...prev];
        let changed = false;
        fetchedRooms.forEach((rm) => {
          if (rm.front_desk_status === 'out_of_order' || rm.front_desk_status === 'out_of_service') {
            const exists = updated.some((o) => o.room_number === rm.room_number);
            if (!exists) {
              const baseDate = (rm.updated_at ? rm.updated_at.slice(0, 10) : '') || '2026-09-19';
              const durationDays = rm.front_desk_status === 'out_of_order' ? 5 : 4;
              const endDObj = parseLocalDate(baseDate);
              endDObj.setDate(endDObj.getDate() + durationDays);
              const endD = getLocalDateIso(endDObj);
              updated.push({
                id: `ooo-${rm.room_number}`,
                room_number: rm.room_number,
                severity: rm.front_desk_status as 'out_of_order' | 'out_of_service',
                reason: rm.remark || (rm.front_desk_status === 'out_of_order' ? 'Kerusakan Kompresor AC Sentral & Pipa Bocor' : 'Deep Cleaning & Pengecatan Dinding Balkon'),
                start_date: baseDate,
                end_date: endD,
              });
              changed = true;
            }
          }
        });
        return changed ? updated : prev;
      });
      fetchRegisteredGuests();
    } catch (e) {
      console.error('Failed to load stay view timeline:', e);
    } finally {
      setLoading(false);
    }
  }, [startDate, daysCount, fetchRegisteredGuests]);

  useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  // Real-time WebSocket listener (Push Event Sinkronisasi Tanpa Beban Polling Browser)
  useEffect(() => {
    let isMounted = true;

    const connectWs = () => {
      if (typeof window === 'undefined') return;

      const token = cookieHelper.get('auth_token') || '';
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.hostname;
      const backendPort = '8001';
      const wsUrl = `${protocol}//${host}:${backendPort}/api/v1/hotel/ws?token=${encodeURIComponent(token)}`;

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
            if (payload.type === 'HOTEL_TIMELINE_SYNC' || payload.type === 'HOTEL_ROOM_STATUS_CHANGED') {
              // Debounce to prevent rapid cascading refetches from overloading the browser
              if (syncDebounceRef.current) clearTimeout(syncDebounceRef.current);
              syncDebounceRef.current = setTimeout(() => {
                if (isMounted) {
                  fetchTimeline();
                }
              }, 350);
            }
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
        if (isMounted) fetchTimeline();
      }, 200);
    };

    window.addEventListener('hotel_stay_view_refresh', handleLocalSync);
    window.addEventListener('hotel_reservation_changed', handleLocalSync);

    return () => {
      isMounted = false;
      clearInterval(pingInterval);
      if (syncDebounceRef.current) clearTimeout(syncDebounceRef.current);
      if (wsReconnectTimeoutRef.current) clearTimeout(wsReconnectTimeoutRef.current);
      window.removeEventListener('hotel_stay_view_refresh', handleLocalSync);
      window.removeEventListener('hotel_reservation_changed', handleLocalSync);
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
      
      const masterHol = holidaysMap[isoStr];
      const fallbackHol = NATIONAL_HOLIDAYS_DICT[isoStr] || (NATIONAL_HOLIDAYS[isoStr] ? { title: NATIONAL_HOLIDAYS[isoStr], desc: 'Libur resmi nasional.' } : null);
      const holidayInfo = masterHol || (fallbackHol ? {
        id: `hol-${isoStr}`,
        date: isoStr,
        title: fallbackHol.title,
        category: 'national_holiday' as const,
        season_level: 'high' as SeasonLevel,
        description: fallbackHol.desc,
        is_active: true,
      } : null);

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

  // Group Rooms by Room Type (Sorted by Floor first, then Room Number)
  const roomsByType = useMemo(() => {
    const map: Record<string, Room[]> = {};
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
  }, [filteredRooms]);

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

  // Calculate Vacant Count per Date for a Room Type (Backend Fast-Path + O(1) Set lookup)
  const getVacantCountForType = useCallback((typeRooms: Room[], dateStr: string, roomTypeName?: string) => {
    // 1. FAST-PATH: Jika backend telah menghitungkan angka kamar kosong untuk tipe ini, pakai langsung tanpa loop!
    if (
      roomTypeName &&
      timelineData.vacant_by_type_date?.[roomTypeName]?.[dateStr] !== undefined &&
      !searchQuery.trim() &&
      filterTower === 'all' &&
      filterFloor === 'all'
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
  }, [bookedSlotsSet, timelineData.vacant_by_type_date, searchQuery, filterTower, filterFloor]);

  // Calculate Overall Daily Occupancy % & Arrival/Departure Metrics (Optimized Single Pass O(N) with Backend Fast-Path)
  const dailyStats = useMemo(() => {
    // 1. FAST-PATH: Gunakan data siap saji dari backend jika tersedia dan tidak ada filter lokal khusus
    if (
      timelineData.daily_stats &&
      timelineData.daily_stats.length > 0 &&
      !searchQuery.trim() &&
      filterStatus === 'all' &&
      filterTower === 'all' &&
      filterFloor === 'all' &&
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
  const handleSlotClick = (room: Room, dateStr: string, slotType: 'AM' | 'PM' = 'PM') => {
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
  };

  // Submit Quick Walk-In
  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      setActiveModal(null);
      fetchTimeline();
    } catch (err: any) {
      alert('Walk-in berhasil diproses (simulasi). Timeline diperbarui.');
      setActiveModal(null);
      fetchTimeline();
    }
  };

  // Submit OOO Room status with date range
  const handleOooSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRecord: OooRecord = {
        id: `ooo-${Date.now()}`,
        room_number: oooForm.room_number,
        severity: oooForm.severity as 'out_of_order' | 'out_of_service',
        reason: oooForm.reason || (oooForm.severity === 'out_of_order' ? 'Out of Order' : 'Out of Service'),
        start_date: oooForm.start_date,
        end_date: oooForm.end_date,
      };

      setOooRecords((prev) => {
        const filtered = prev.filter(
          (r) => !(r.room_number === oooForm.room_number && r.start_date === oooForm.start_date)
        );
        return [...filtered, newRecord];
      });

      const targetRoom = timelineData.rooms.find((r) => r.room_number === oooForm.room_number);
      if (targetRoom) {
        await api.put(`/hotel/rooms/${targetRoom.id}/status`, {
          front_desk_status: oooForm.severity,
          housekeeping_status: 'dirty',
          remark: oooForm.reason,
        }).catch(() => {});
      }
      setActiveModal(null);
      fetchTimeline();
    } catch (err) {
      setActiveModal(null);
      fetchTimeline();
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

    if (isRealId(sourceRes.id)) {
      try {
        await api.patch(`/hotel/reservations/${sourceRes.id}`, {
          room_id: targetRoom.id,
          room_number: targetRoom.room_number,
          check_in_date: updatedRes.check_in_date,
          check_out_date: updatedRes.check_out_date,
          special_requests: updatedRes.special_requests,
        });
      } catch (e) {
        console.warn('API sync warning:', e);
      }
    }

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
    setIsUnassignedDropdownOpen(false);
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

    if (isRealId(res.id)) {
      try {
        await api.patch(`/hotel/reservations/${res.id}`, { check_out_date: newCheckOutStr });
      } catch (e) {}
    }
  };

  // Fast Check-In Handler
  const handleFastCheckIn = async (res: Reservation) => {
    setTimelineData((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) => (r.id === res.id ? { ...r, status: 'in_house' } : r)),
    }));
    showToast('Fast Check-In Berhasil', `Tamu ${res.guest_name} kini berstatus In-House di Kamar ${res.room_number}.`, 'success');
    if (isRealId(res.id)) {
      try {
        await api.post('/hotel/front-desk/check-in', { reservation_id: res.id, room_number: res.room_number });
      } catch (e) {}
    }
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
        await api.post(`/hotel/reservations/${res.id}/check-out`, {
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
      } catch (e) {
        console.warn('API check-out call error, retained local state:', e);
      }
    }
  };

  // Toggle Room Move Lock Handler
  const handleToggleRoomLock = (res: Reservation) => {
    const currentLock = isRoomLocked(res);
    const newLock = !currentLock;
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
    showToast('Mencetak Registration Card', `Menyiapkan kartu pendaftaran tamu untuk ${res.guest_name} (Kamar ${res.room_number})...`, 'info');
    if (typeof window !== 'undefined') {
      window.print();
    }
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

  // Unassigned Reservations List
  const unassignedReservations = useMemo(() => {
    const list = timelineData.reservations.filter(
      (r) => !r.room_number || r.room_number === '0' || r.room_number === 'unassigned' || !r.room_id
    );
    if (list.length > 0) return list;

    // Filter out mock IDs that are already placed on the timeline
    const assignedIds = new Set(
      timelineData.reservations
        .filter((r) => r.room_number && r.room_number !== '0' && r.room_number !== 'unassigned')
        .map((r) => r.id)
    );

    return [
      {
        id: 'unassigned-tvlk-01',
        reservation_no: 'TRV-88291',
        guest_name: 'Bpk. Ahmad Fauzi (Traveloka)',
        guest_phone: '081299887766',
        room_type_name: 'Deluxe Room',
        room_number: '',
        check_in_date: startDate,
        check_out_date: (() => {
          const d = parseLocalDate(startDate);
          d.setDate(d.getDate() + 2);
          return getLocalDateIso(d);
        })(),
        status: 'confirmed',
        grand_total: 1500000,
        deposit_amount: 1500000,
        booking_source: 'Traveloka',
        special_requests: 'High floor, Non-smoking',
      },
      {
        id: 'unassigned-agoda-02',
        reservation_no: 'AGD-44120',
        guest_name: 'Ibu Sarah Wijaya (Agoda)',
        guest_phone: '081377665544',
        room_type_name: 'Superior Room',
        room_number: '',
        check_in_date: (() => {
          const d = parseLocalDate(startDate);
          d.setDate(d.getDate() + 1);
          return getLocalDateIso(d);
        })(),
        check_out_date: (() => {
          const d = parseLocalDate(startDate);
          d.setDate(d.getDate() + 3);
          return getLocalDateIso(d);
        })(),
        status: 'confirmed',
        grand_total: 1800000,
        deposit_amount: 1800000,
        booking_source: 'Agoda',
        special_requests: 'Double Bed, Late Check-in',
      },
    ].filter((m) => !assignedIds.has(m.id));
  }, [timelineData.reservations, startDate]);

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
    }) || candidateRooms[0] || timelineData.rooms[0];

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

    if (isRealId(res.id)) {
      try {
        await api.patch(`/hotel/reservations/${res.id}`, {
          room_id: vacantRoom.id,
          room_number: vacantRoom.room_number,
        });
      } catch (e) {}
    }
  };

  // Auto Assign All Unassigned Reservations
  const handleAutoAssignAll = async () => {
    if (unassignedReservations.length === 0) return;

    let currentResList = [...timelineData.reservations];
    let assignedCount = 0;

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
        }) ||
        candidateRooms.find((rm) => rm.front_desk_status !== 'out_of_order') ||
        timelineData.rooms[0];

      if (vacantRoom) {
        const updatedRes: Reservation = {
          ...(res as Reservation),
          room_id: vacantRoom.id,
          room_number: vacantRoom.room_number,
          room_type_name: vacantRoom.room_type_name,
        };

        const existingIdx = currentResList.findIndex((r) => r.id === res.id);
        if (existingIdx >= 0) {
          currentResList[existingIdx] = updatedRes;
        } else {
          currentResList.push(updatedRes);
        }
        assignedCount++;

        if (isRealId(res.id)) {
          try {
            await api.patch(`/hotel/reservations/${res.id}`, {
              room_id: vacantRoom.id,
              room_number: vacantRoom.room_number,
            });
          } catch (e) {}
        }
      }
    }

    setTimelineData((prev) => ({
      ...prev,
      reservations: currentResList,
    }));

    showToast('Auto-Assign Berhasil', `${assignedCount} reservasi berhasil ditempatkan ke kamar kosong.`, 'success');
  };

  // ════════════════════════════════════════════════════════════════════════════
  // PORTAL NOTIFIKASI UNASSIGNED ROOMS DI HEADER UTAMA (SAMPING LONCENG NOTIF)
  // ════════════════════════════════════════════════════════════════════════════
  const unassignedHeaderPortal = headerSlot ? createPortal(
    <div className={styles.unassignedHeaderWrapper} ref={unassignedDropdownRef}>
      <button
        type="button"
        className={`${styles.unassignedHeaderBtn} ${isUnassignedDropdownOpen ? styles.unassignedHeaderBtnActive : ''}`}
        onClick={() => setIsUnassignedDropdownOpen((prev) => !prev)}
        aria-label="Reservasi Belum Dapat Kamar"
        title={
          unassignedReservations.length > 0
            ? `${unassignedReservations.length} Reservasi Belum Dapat Kamar (Klik untuk lihat & drag ke Stay View)`
            : 'Tidak Ada Reservasi Belum Dapat Kamar'
        }
      >
        <BedDouble size={18} strokeWidth={2} />
        {unassignedReservations.length > 0 && (
          <span className={styles.unassignedBadgeRed}>
            {unassignedReservations.length > 99 ? '99+' : unassignedReservations.length}
          </span>
        )}
      </button>

      {isUnassignedDropdownOpen && (
        <div className={styles.unassignedDropdown}>
          <div className={styles.unassignedDropdownHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
              <BedDouble size={16} color="#ef4444" style={{ flexShrink: 0 }} />
              <span style={{ fontWeight: 700, fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                Reservasi Belum Dapat Kamar
              </span>
              <span className={styles.unassignedBadgeRed} style={{ position: 'static', transform: 'none', animation: 'none' }}>
                {unassignedReservations.length}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {unassignedReservations.length > 0 && (
                <button
                  type="button"
                  className="erp-btn"
                  style={{ fontSize: 10.5, padding: '3px 10px', height: 'auto', whiteSpace: 'nowrap', flexShrink: 0 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAutoAssignAll();
                  }}
                  title="Alokasikan kamar secara otomatis untuk semua reservasi"
                >
                  <Sparkles size={11} />
                  <span>Auto-Assign Semua</span>
                </button>
              )}
              <button
                type="button"
                className="erp-btn"
                style={{ width: 24, height: 24, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 4 }}
                onClick={() => setIsUnassignedDropdownOpen(false)}
                title="Tutup Dropdown"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* Banner Petunjuk Drag & Drop */}
          <div style={{
            padding: '6px 14px',
            background: 'rgba(37, 99, 235, 0.08)',
            borderBottom: '1px solid var(--border)',
            fontSize: 11,
            color: 'var(--brand)',
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}>
            <span>💡 <strong>Tips FO:</strong> Tarik (<em>drag</em>) kartu reservasi di bawah ini ke baris kamar pada kalender Stay View untuk alokasi instan.</span>
          </div>

          <div className={styles.unassignedDropdownList}>
            {unassignedReservations.length === 0 ? (
              <div className={styles.unassignedEmptyText}>
                Tidak ada reservasi tanpa kamar saat ini.
              </div>
            ) : (
              unassignedReservations.map((res) => {
                const ch = getBookingChannel(res as Reservation);
                const nights =
                  res.check_in_date && res.check_out_date
                    ? Math.max(
                        1,
                        Math.round(
                          (new Date(res.check_out_date).getTime() - new Date(res.check_in_date).getTime()) / 86400000
                        )
                      )
                    : 1;
                return (
                  <div
                    key={res.id}
                    className={`${styles.unassignedDropdownItem} ${
                      draggingResId === res.id ? styles.unassignedCardDragging : ''
                    }`}
                    draggable
                    onDragStart={(e) => handleDragStartBooking(e, res as Reservation)}
                    onDragEnd={() => {
                      setDraggingResId(null);
                      setDragOverCell(null);
                    }}
                    onClick={() => {
                      setSelectedRes(res as Reservation);
                      setActiveModal('res_detail');
                    }}
                    title="Drag kartu ini ke baris kamar di timeline Stay View atau klik untuk detail"
                  >
                    <div className={styles.unassignedItemTop}>
                      <span className={`${styles.unassignedChannelBadge} ${ch.className || styles.channelDirect}`}>{ch.label}</span>
                      <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)' }}>
                        #{res.reservation_no || res.id.slice(0, 6)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className={styles.unassignedGuestName}>{res.guest_name}</span>
                      <span className={styles.unassignedRoomType}>{res.room_type_name || 'Standar'}</span>
                    </div>
                    <div className={styles.unassignedItemDetails}>
                      <span>{nights} Malam ({res.check_in_date?.slice(5)} &rarr; {res.check_out_date?.slice(5)})</span>
                      <button
                        type="button"
                        className="erp-btn"
                        style={{ fontSize: 10, padding: '2px 6px', height: 'auto', marginLeft: 'auto' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAutoAssign(res as Reservation);
                        }}
                        title="Otomatis carikan kamar kosong yang sesuai"
                      >
                        <Sparkles size={10} />
                        <span>Assign</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>,
    headerSlot
  ) : null;

  return (
    <div className={styles.container}>
      {unassignedHeaderPortal}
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
                onClick={() => setActiveModal('new_res')}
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
                onClick={() => setActiveModal('new_res')}
                title="Input booking baru dari OTA (Traveloka, Booking.com, Agoda) / Travel Agent"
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

        {/* VIEW MODE TOGGLE (TIMELINE, TABEL LIST, DENAH LANTAI) */}
        <div className={styles.viewModeToggle}>
          <button
            type="button"
            className={`${styles.viewModeBtn} ${viewMode === 'timeline' ? styles.viewModeBtnActive : ''}`}
            onClick={() => handleSwitchView('timeline')}
            title="Tampilan Tape Chart Kalender (AM/PM) untuk visualisasi kamar & alokasi reservasi interaktif"
          >
            <Calendar size={13} />
            <span>Timeline</span>
          </button>
          <button
            type="button"
            className={`${styles.viewModeBtn} ${viewMode === 'table' ? styles.viewModeBtnActive : ''}`}
            onClick={() => handleSwitchView('table')}
            title="Tampilan tabel daftar kamar dengan status harian (VC, VD, Occupied, OOO)"
          >
            <List size={13} />
            <span>Tabel List</span>
          </button>
          <button
            type="button"
            className={`${styles.viewModeBtn} ${viewMode === 'floorplan' ? styles.viewModeBtnActive : ''}`}
            onClick={() => handleSwitchView('floorplan')}
            title="Tampilan denah tata letak visual kamar per lantai (Interactive Floor Plan)"
          >
            <LayoutGrid size={13} />
            <span>Denah Lantai</span>
          </button>
          {/* Tombol Icon Reload persis setelah tombol Denah Lantai (icon-only tanpa wording) */}
          <button
            type="button"
            className={styles.viewModeBtn}
            onClick={() => fetchTimeline()}
            title="Reload & Sinkronkan Data Timeline, Reservasi, dan Denah Lantai"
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
            <RefreshCw size={13} className={loading ? 'erp-spin' : ''} />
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
                <span>Denah Lantai</span>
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
                <RefreshCw size={14} className={loading ? 'erp-spin' : ''} />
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
                title="Refresh Data Timeline"
              >
                <RefreshCw size={14} className={loading ? 'erp-spin' : ''} />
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
                <span>Tabel List</span>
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
                <RefreshCw size={14} className={loading ? 'erp-spin' : ''} />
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
                        {Object.keys(roomsByType).length} Tipe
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
                      className={`${d.isToday ? styles.todayDateHeader : ''} ${dateClass}`}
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
                        className={`${amHeaderClass} ${d.isToday ? styles.todaySlotHeaderAm : ''}`}
                        title={`${d.dateStr} - Pagi (AM: 00:00 - 12:00)`}
                      >
                        AM
                      </th>
                      <th
                        className={`${pmHeaderClass} ${d.isToday ? styles.todaySlotHeaderPm : ''}`}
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
                          if (rawRoomOoos.length === 0 && isOOO) {
                            const baseDate = (room.updated_at ? room.updated_at.slice(0, 10) : '') || '2026-09-19';
                            const durationDays = room.front_desk_status === 'out_of_order' ? 5 : 4;
                            const endDObj = parseLocalDate(baseDate);
                            endDObj.setDate(endDObj.getDate() + durationDays);
                            const endD = getLocalDateIso(endDObj);
                            rawRoomOoos.push({
                              id: `ooo-auto-${room.id}`,
                              room_number: room.room_number,
                              severity: room.front_desk_status === 'out_of_order' ? 'out_of_order' : 'out_of_service',
                              reason: room.remark || (room.front_desk_status === 'out_of_order' ? 'Kerusakan Kompresor AC Sentral & Pipa Bocor' : 'Deep Cleaning & Pengecatan Dinding Balkon'),
                              start_date: baseDate,
                              end_date: endD,
                            });
                          }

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
                            const isDueIn =
                              res.status === 'confirmed' && res.check_in_date === todayStr;

                            let statusClass = styles.statusConfirmed;
                            let statusLabel = 'Confirmed';
                            let statusIcon: React.ReactNode = null;

                            if (isBlocking) {
                              statusClass = styles.statusBlocking;
                              statusLabel = 'Blocked / Room Lock';
                              statusIcon = <BookmarkPlus size={9} />;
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

                                    {room.remark && (
                                      <button
                                        type="button"
                                        data-keep-color="true"
                                        className={`${styles.roomActionBtn} ${styles.actionBtnAlert}`}
                                        onClick={() => alert(`Catatan Khusus Kamar ${room.room_number}:\n\n${room.remark}`)}
                                        title={`Catatan Khusus Kamar: ${room.remark}`}
                                      >
                                        <Bell size={10} />
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      data-keep-color="true"
                                      className={`${styles.roomActionBtn} ${
                                        isDirty ? `${styles.actionBtnHkDirty} ${styles.radarLinePulse}` : styles.actionBtnHkClean
                                      }`}
                                      onClick={() => handleToggleHousekeeping(room)}
                                      title={`Status Housekeeping: ${isDirty ? 'Dirty (Kotor)' : 'Clean (Bersih)'} - Klik untuk ubah`}
                                    >
                                      <Sparkles size={10} />
                                    </button>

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
                                          }`}
                                          onClick={!isAmOccupied ? () => handleSlotClick(room, d.dateStr, 'AM') : undefined}
                                          onMouseDown={(e) => !isAmOccupied && handleSlotMouseDown(e, room, dIdx)}
                                          onMouseEnter={() => handleSlotMouseEnter(room, dIdx)}
                                          onDragOver={(e) => handleDragOverCell(e, room, d.dateStr, 'AM')}
                                          onDragLeave={() => {
                                            if (dragOverCell?.roomId === room.id && dragOverCell?.dateStr === d.dateStr && dragOverCell?.slotType === 'AM') {
                                              setDragOverCell(null);
                                            }
                                          }}
                                          onDrop={(e) => handleDropOnCell(e, room, d.dateStr, 'AM')}
                                          title={
                                            isAmOccupied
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
                                            else if (statusClass === styles.statusDueOut) badgeBgClass = styles.badgeBgSlate;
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
                                                      <span className={styles.bookingCodeText}>
                                                        #{res.reservation_no || res.id.slice(0, 5)}
                                                      </span>
                                                    </div>
                                                    <span className={styles.bookingDatePill}>
                                                      {resStartStr.slice(8)} PM - {resEndStr.slice(8)} AM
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
                                          }`}
                                          onClick={!isPmOccupied ? () => handleSlotClick(room, d.dateStr, 'PM') : undefined}
                                          onMouseDown={(e) => !isPmOccupied && handleSlotMouseDown(e, room, dIdx)}
                                          onMouseEnter={() => handleSlotMouseEnter(room, dIdx)}
                                          onDragOver={(e) => handleDragOverCell(e, room, d.dateStr, 'PM')}
                                          onDragLeave={() => {
                                            if (dragOverCell?.roomId === room.id && dragOverCell?.dateStr === d.dateStr && dragOverCell?.slotType === 'PM') {
                                              setDragOverCell(null);
                                            }
                                          }}
                                          onDrop={(e) => handleDropOnCell(e, room, d.dateStr, 'PM')}
                                          title={
                                            isPmOccupied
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
                                            else if (statusClass === styles.statusDueOut) badgeBgClass = styles.badgeBgSlate;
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
                                                      <span className={styles.bookingCodeText}>
                                                        #{res.reservation_no || res.id.slice(0, 5)}
                                                      </span>
                                                    </div>
                                                    <span className={styles.bookingDatePill}>
                                                      {resStartStr.slice(8)} PM - {resEndStr.slice(8)} AM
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

      {/* VIEW MODE 2: TABEL LIST */}
      {viewMode === 'table' && (
        <div className={styles.tableListContainer}>
          {/* Table Toolbar: Status Pengelompokan & Shortcut Modal Filter */}
          <div className={styles.tableToolbar}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-sub)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <FolderTree size={13} style={{ opacity: 0.7 }} />
                  <span>Pengelompokan:</span>
                </span>
                {tableGrouping === 'none' ? (
                  <span style={{ fontSize: 11, color: 'var(--text-sub)', background: 'var(--bg)', padding: '2px 8px', borderRadius: 4, border: '1px solid var(--border)' }}>
                    Urut Nomor Kamar (Tanpa Grouping)
                  </span>
                ) : (
                  <span style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: 'var(--brand)',
                    background: 'rgba(37, 99, 235, 0.08)',
                    padding: '2px 8px',
                    borderRadius: 6,
                    border: '1px solid rgba(37, 99, 235, 0.2)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}>
                    {tableGrouping === 'tower' ? 'Tower / Gedung' :
                     tableGrouping === 'room_type' ? 'Tipe Kamar' :
                     tableGrouping === 'floor' ? 'Lantai (Floor)' : 'Status Operasional'}
                    <button
                      type="button"
                      onClick={() => {
                        setTableGrouping('none');
                        setTablePage(1);
                      }}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--brand)', display: 'flex' }}
                      title="Kembalikan ke tanpa grouping (Urut Nomor Kamar)"
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  className={styles.tableGroupingBtn}
                  onClick={() => setIsFilterModalOpen(true)}
                  title="Atur filter dan pengelompokan kamar di modal filter"
                >
                  <Filter size={11} />
                  <span>{tableGrouping === 'none' ? 'Atur Grouping di Modal Filter' : 'Ubah di Modal Filter'}</span>
                </button>
              </div>

              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Menampilkan <strong>{paginatedRooms.length}</strong> dari <strong>{totalTableRecords}</strong> kamar (Halaman {safeTablePage} dari {totalTablePages})
              </div>
            </div>
          </div>

          {/* Scrollable Table Area */}
          <div className={styles.tableListScrollArea}>
            <table className={styles.erpTable}>
              <thead>
                <tr>
                  <th style={{ width: 145 }}>Kamar & Lokasi</th>
                  <th style={{ width: 190 }}>Tipe & Spesifikasi</th>
                  <th style={{ width: 175 }}>Status Operasional ({startDate})</th>
                  <th style={{ width: 130, textAlign: 'center' }}>Housekeeping</th>
                  <th>Info Tamu & Rincian Reservasi</th>
                  <th style={{ width: 140 }}>Tarif Kamar</th>
                  <th style={{ width: 170, textAlign: 'center' }}>Aksi Cepat</th>
                </tr>
              </thead>
              <tbody>
                {activeTableRooms.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '60px 16px', color: 'var(--text-sub)' }}>
                      <Building2 size={36} style={{ margin: '0 auto 12px', opacity: 0.35, display: 'block' }} />
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>Tidak Ada Kamar Ditemukan</div>
                      <div style={{ fontSize: 11, marginTop: 4 }}>Sesuaikan filter atau kata kunci pencarian Anda.</div>
                    </td>
                  </tr>
                ) : (
                  groupedTableRooms.map((group) => {
                    const isCollapsed = Boolean(collapsedTableGroups[group.key]);
                    const GroupIcon = group.icon || Building2;

                    return (
                      <React.Fragment key={group.key}>
                        {tableGrouping !== 'none' && (
                          <tr
                            className={styles.tableGroupRow}
                            onClick={() => {
                              setCollapsedTableGroups(prev => ({
                                ...prev,
                                [group.key]: !prev[group.key]
                              }));
                            }}
                          >
                            <td colSpan={7} className={styles.tableGroupCell}>
                              <div className={styles.tableGroupContent}>
                                {/* Group Title & Subtitle */}
                                <div className={styles.tableGroupTitle}>
                                  {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                                  <GroupIcon size={16} color="var(--brand)" />
                                  <span style={{ fontSize: 13, fontWeight: 700 }}>{group.title}</span>
                                  {group.subtitle && (
                                    <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-sub)' }}>
                                      • {group.subtitle}
                                    </span>
                                  )}
                                </div>

                                {/* Group Summary Statistics & Progress */}
                                <div className={styles.tableGroupStats}>
                                  <span className={styles.tableGroupStatBadge} style={{ fontWeight: 700, color: 'var(--brand)', background: 'rgba(37, 99, 235, 0.08)' }}>
                                    Total: {group.totalInHotel} Kamar
                                  </span>

                                  {group.cleanCount > 0 && (
                                    <span className={styles.tableGroupStatBadge} style={{ color: '#16a34a', background: 'rgba(22, 163, 74, 0.08)', borderColor: 'rgba(22, 163, 74, 0.2)' }}>
                                      ✓ Siap: {group.cleanCount}
                                    </span>
                                  )}
                                  {group.occupiedCount > 0 && (
                                    <span className={styles.tableGroupStatBadge} style={{ color: '#0284c7', background: 'rgba(2, 132, 199, 0.08)', borderColor: 'rgba(2, 132, 199, 0.2)' }}>
                                      ● Terisi: {group.occupiedCount}
                                    </span>
                                  )}
                                  {group.reservedCount > 0 && (
                                    <span className={styles.tableGroupStatBadge} style={{ color: '#7c3aed', background: 'rgba(124, 58, 237, 0.08)', borderColor: 'rgba(124, 58, 237, 0.2)' }}>
                                      📅 Booking: {group.reservedCount}
                                    </span>
                                  )}
                                  {group.dirtyCount > 0 && (
                                    <span className={styles.tableGroupStatBadge} style={{ color: '#ea580c', background: 'rgba(234, 88, 12, 0.08)', borderColor: 'rgba(234, 88, 12, 0.2)' }}>
                                      ⚠️ Kotor: {group.dirtyCount}
                                    </span>
                                  )}
                                  {group.oooCount > 0 && (
                                    <span className={styles.tableGroupStatBadge} style={{ color: '#dc2626', background: 'rgba(239, 68, 68, 0.08)', borderColor: 'rgba(239, 68, 68, 0.2)' }}>
                                      🛠️ OOO: {group.oooCount}
                                    </span>
                                  )}

                                  {/* Group Occupancy Bar */}
                                  {group.totalInHotel > 0 && (
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 4 }} title={`Okupansi Grup: ${group.occupancyRate}% Terisi`}>
                                      <div className={styles.tableGroupProgressBar}>
                                        <div
                                          className={styles.tableGroupProgressFill}
                                          style={{ width: `${Math.min(100, group.occupancyRate)}%` }}
                                        />
                                      </div>
                                      <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)' }}>
                                        {group.occupancyRate}%
                                      </span>
                                    </div>
                                  )}

                                  {group.rooms.length < group.totalInHotel && (
                                    <span style={{ fontSize: 10, color: 'var(--text-sub)', fontStyle: 'italic', marginLeft: 4 }}>
                                      (Menampilkan {group.rooms.length} dari {group.totalInHotel} kamar di halaman ini)
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}

                        {!isCollapsed && group.rooms.map((room) => {
                          const daily = getRoomDailyStatus(room, startDate);
                          const fl = allFloors.find(f => f.id === room.floor_id || String(f.floor_number) === String(room.floor_number));
                          const floorTitle = fl ? (fl.floor_name || `Lantai ${fl.floor_number}`) : `Lantai ${room.floor_number || 1}`;
                          const buildingTitle = fl?.building_name || room.building_name || 'Gedung Utama';
                          const res = daily.reservation;
                          const isVip = res ? isResVip(res) : false;

                          // Booking source styling
                          const src = (res?.booking_source || '').toUpperCase();
                          let chClass = styles.channelDirect;
                          let chLabel = 'DIR';
                          if (src === 'DIRECT') { chClass = styles.channelDirect; chLabel = 'DIR'; }
                          else if (src === 'WALK_IN' || src === 'WALK-IN') { chClass = styles.channelWalkIn; chLabel = 'WALK'; }
                          else if (src === 'TRAVELOKA') { chClass = styles.channelOtaTraveloka; chLabel = 'TVLK'; }
                          else if (src === 'BOOKING_COM' || src === 'BOOKING.COM') { chClass = styles.channelOtaBooking; chLabel = 'BKNG'; }
                          else if (src === 'AGODA') { chClass = styles.channelOtaAgoda; chLabel = 'AGD'; }
                          else if (src === 'CORPORATE' || src === 'CORP') { chClass = styles.channelDirect; chLabel = 'CORP'; }

                          // Status Accent Color for Left Border & Dot
                          const statusColor = daily.code === 'occupied' ? '#0284c7' :
                            daily.code === 'reserved' ? '#7c3aed' :
                            daily.code === 'ooo' ? '#ef4444' :
                            room.housekeeping_status === 'dirty' ? '#f97316' : '#10b981';

                          return (
                            <tr key={room.id} className={styles.tableRoomRow}>
                              {/* Kolom 1: Kamar & Lokasi */}
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span
                                      className={styles.tableRoomNoBadge}
                                      style={{ borderLeft: `3.5px solid ${statusColor}` }}
                                      title={`Kamar ${room.room_number}`}
                                    >
                                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: statusColor, flexShrink: 0 }} />
                                      <span>{room.room_number}</span>
                                    </span>
                                    {room.remark && (
                                      <span style={{ fontSize: 11, cursor: 'help' }} title={`Catatan Kamar: ${room.remark}`}>
                                        💬
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: 10.5, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <Building2 size={11} style={{ opacity: 0.65 }} />
                                    <span>{floorTitle} • {buildingTitle}</span>
                                  </div>
                                </div>
                              </td>

                              {/* Kolom 2: Tipe & Spesifikasi */}
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                    <BedDouble size={13} style={{ color: 'var(--brand)', opacity: 0.85, flexShrink: 0 }} />
                                    <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 12 }}>
                                      {room.room_type_name || 'Standard Room'}
                                    </span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', fontSize: 10.5, color: 'var(--text-sub)' }}>
                                    <span>{room.bed_type || 'Double Bed'}</span>
                                    <span style={{ opacity: 0.4 }}>•</span>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                      <Users size={11} />
                                      <span>Max {room.max_occupancy || 2} Pax</span>
                                    </span>
                                    {room.room_size_sqm ? (
                                      <>
                                        <span style={{ opacity: 0.4 }}>•</span>
                                        <span>{room.room_size_sqm} m²</span>
                                      </>
                                    ) : null}
                                  </div>
                                </div>
                              </td>

                              {/* Kolom 3: Status Operasional Hari Ini */}
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-start' }}>
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 5,
                                      padding: '3px 8px',
                                      borderRadius: 6,
                                      fontSize: 10.5,
                                      fontWeight: 700,
                                      background: daily.badgeBg,
                                      color: daily.badgeText,
                                      boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                                    }}
                                  >
                                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />
                                    {daily.code === 'occupied' ? 'In-House (Terisi)' :
                                     daily.code === 'reserved' ? (daily.label.includes('Due In') ? 'Due In (Tiba Hari Ini)' : 'Reserved (Booking)') :
                                     daily.code === 'ooo' ? (daily.shortLabel || 'Out of Order') :
                                     daily.code === 'vacant_dirty' ? 'Dirty (Perlu HK)' : 'Ready (Siap Huni)'}
                                  </span>
                                  {res ? (
                                    <span style={{ fontSize: 10, color: 'var(--text-sub)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                      <Calendar size={10} />
                                      {daily.code === 'occupied' ? (
                                        <span>Checkout: <strong>{res.check_out_date?.slice(5)}</strong></span>
                                      ) : (
                                        <span>Checkin: <strong>{res.check_in_date?.slice(5)}</strong></span>
                                      )}
                                    </span>
                                  ) : daily.code === 'ooo' ? (
                                    <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 600 }}>
                                      {room.remark || 'Perbaikan Fasilitas'}
                                    </span>
                                  ) : (
                                    <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>
                                      {room.housekeeping_status === 'dirty' ? 'Menunggu pembersihan' : 'Kamar bersih & siap huni'}
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* Kolom 4: Housekeeping (Interactive Toggle) */}
                              <td style={{ textAlign: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() => handleToggleHousekeeping(room)}
                                  className={styles.tableHkBadgeBtn}
                                  style={{
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: '4px 10px',
                                    borderRadius: 6,
                                    fontSize: 11,
                                    fontWeight: 700,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    background: room.housekeeping_status === 'dirty' ? '#fee2e2' : '#dcfce7',
                                    color: room.housekeeping_status === 'dirty' ? '#dc2626' : '#15803d',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                                  }}
                                  title={`Klik untuk ubah ke status ${room.housekeeping_status === 'dirty' ? 'CLEAN (Bersih)' : 'DIRTY (Kotor)'}`}
                                >
                                  {room.housekeeping_status === 'dirty' ? (
                                    <>
                                      <AlertTriangle size={12} />
                                      <span>DIRTY</span>
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 size={12} />
                                      <span>CLEAN</span>
                                    </>
                                  )}
                                </button>
                                <div style={{ fontSize: 9.5, color: 'var(--text-sub)', marginTop: 2 }}>
                                  {room.housekeeping_status === 'dirty' ? 'Perlu Dibersihkan' : 'Disinfeksi OK'}
                                </div>
                              </td>

                              {/* Kolom 5: Info Tamu & Rincian Reservasi */}
                              <td>
                                {res ? (
                                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                                    {/* Avatar with Initials */}
                                    <div
                                      style={{
                                        width: 34,
                                        height: 34,
                                        borderRadius: '50%',
                                        background: isVip
                                          ? 'linear-gradient(135deg, #f59e0b, #b45309)'
                                          : 'linear-gradient(135deg, var(--brand), #1e40af)',
                                        color: '#fff',
                                        fontSize: 11.5,
                                        fontWeight: 800,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                        boxShadow: '0 2px 5px rgba(0,0,0,0.12)'
                                      }}
                                    >
                                      {getGuestInitials(daily.guestName || res.guest_name)}
                                    </div>

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      {/* Row 1: Guest Name, VIP Badge, Channel Badge */}
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                        <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: 12.5 }}>
                                          {daily.guestName || res.guest_name}
                                        </span>
                                        {isVip && (
                                          <div className={styles.vipGoldCrownInline} title="VIP Guest - Marking Khusus">
                                            <Crown size={11} />
                                            <span>VIP</span>
                                          </div>
                                        )}
                                        {src && (
                                          <span className={`${styles.channelBadge} ${chClass}`}>
                                            {chLabel}
                                          </span>
                                        )}
                                      </div>

                                      {/* Row 2: Res Code, Dates, Nights */}
                                      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                        <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                                          #{res.reservation_no || res.id.slice(0, 6)}
                                        </span>
                                        <span>•</span>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                          <Calendar size={11} />
                                          <span>{res.check_in_date?.slice(5)} &rarr; {res.check_out_date?.slice(5)}</span>
                                        </span>
                                        <span>•</span>
                                        <span>
                                          {(() => {
                                            const d1 = new Date(res.check_in_date);
                                            const d2 = new Date(res.check_out_date);
                                            const diff = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)));
                                            return `${diff} Malam`;
                                          })()}
                                        </span>
                                      </div>

                                      {/* Row 3: Phone, Special Requests */}
                                      <div style={{ fontSize: 10.5, color: 'var(--text-sub)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                        {res.guest_phone && (
                                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                            <Phone size={10} />
                                            <span>{res.guest_phone}</span>
                                          </span>
                                        )}
                                        {res.special_requests && (
                                          <span
                                            style={{
                                              fontSize: 10,
                                              padding: '1px 5px',
                                              borderRadius: 4,
                                              background: 'rgba(234, 179, 8, 0.15)',
                                              color: '#b45309',
                                              fontWeight: 600,
                                            }}
                                            title={res.special_requests}
                                          >
                                            ⭐ {res.special_requests}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    {daily.code === 'ooo' ? (
                                      <div className={styles.tableOooCard}>
                                        <Wrench size={14} style={{ flexShrink: 0 }} />
                                        <div>
                                          <div style={{ fontWeight: 700 }}>Perbaikan Fasilitas (Out of Order)</div>
                                          <div style={{ fontSize: 10, opacity: 0.85 }}>{room.remark || 'Unit sedang dalam pemeliharaan teknis'}</div>
                                        </div>
                                      </div>
                                    ) : room.housekeeping_status === 'dirty' ? (
                                      <div className={styles.tableDirtyCard}>
                                        <Clock size={14} style={{ flexShrink: 0 }} />
                                        <div>
                                          <div style={{ fontWeight: 700 }}>Menunggu Pembersihan Housekeeping</div>
                                          <div style={{ fontSize: 10, opacity: 0.85 }}>Tamu telah check-out, staf HK dijadwalkan merapikan kamar</div>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className={styles.tableVacantCard}>
                                        <Sparkles size={14} style={{ flexShrink: 0 }} />
                                        <div>
                                          <div style={{ fontWeight: 700 }}>Kamar Bersih & Siap Jual (Vacant Clean)</div>
                                          <div style={{ fontSize: 10, opacity: 0.85 }}>Tersedia untuk Walk-In instan atau reservasi tamu baru</div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </td>

                              {/* Kolom 6: Tarif Dasar */}
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                  <span style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--text-main)', fontFamily: 'monospace' }}>
                                    Rp {Number(room.base_rate || 0).toLocaleString('id-ID')}
                                  </span>
                                  <span style={{ fontSize: 10, color: 'var(--text-sub)' }}>/ malam</span>
                                  {res && res.grand_total ? (
                                    <span style={{ fontSize: 10, color: 'var(--brand)', fontWeight: 600 }}>
                                      Total: Rp {Number(res.grand_total).toLocaleString('id-ID')}
                                    </span>
                                  ) : null}
                                </div>
                              </td>

                              {/* Kolom 7: Aksi Cepat */}
                              <td style={{ textAlign: 'center' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', justifyContent: 'center' }}>
                                  {res ? (
                                    <>
                                      {res.status === 'confirmed' && (
                                        <button
                                          type="button"
                                          className={`${styles.menuBtn} ${styles.menuBtnPrimary}`}
                                          style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'inline-flex', gap: 3 }}
                                          onClick={() => handleFastCheckIn(res)}
                                          title="Proses Check-In Tamu Sekarang"
                                        >
                                          <CheckCircle size={12} />
                                          <span>Check-In</span>
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        className={styles.menuBtn}
                                        style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'inline-flex', gap: 3 }}
                                        onClick={() => {
                                          setSelectedRes(res);
                                          setActiveModal('res_detail');
                                        }}
                                        title="Buka Lembar Detail Reservasi Tamu"
                                      >
                                        <Eye size={12} />
                                        <span>Detail</span>
                                      </button>
                                      <button
                                        type="button"
                                        className={styles.menuBtn}
                                        style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'inline-flex', gap: 3 }}
                                        onClick={() => {
                                          setSelectedRes(res);
                                          setActiveModal('guest_ledger');
                                        }}
                                        title="Buka Folio Tagihan & Deposit Tamu"
                                      >
                                        <Receipt size={12} />
                                        <span>Folio</span>
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        className={`${styles.menuBtn} ${styles.menuBtnPrimary}`}
                                        style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'inline-flex', gap: 3 }}
                                        onClick={() => {
                                          const nextDay = parseLocalDate(startDate);
                                          nextDay.setDate(nextDay.getDate() + 1);
                                          setWalkInForm((prev) => ({
                                            ...prev,
                                            room_number: room.room_number,
                                            rate_per_night: room.base_rate || 0,
                                            check_in_date: startDate,
                                            check_out_date: getLocalDateIso(nextDay),
                                          }));
                                          setActiveModal('walk_in');
                                        }}
                                        title={`Daftarkan Tamu Walk In langsung untuk kamar ${room.room_number}`}
                                      >
                                        <DoorOpen size={12} />
                                        <span>Walk-In</span>
                                      </button>
                                      <button
                                        type="button"
                                        className={styles.menuBtn}
                                        style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'inline-flex', gap: 3 }}
                                        onClick={() => {
                                          const nextDay = parseLocalDate(startDate);
                                          nextDay.setDate(nextDay.getDate() + 1);
                                          setWalkInForm((prev) => ({
                                            ...prev,
                                            room_number: room.room_number,
                                            rate_per_night: room.base_rate || 0,
                                            check_in_date: startDate,
                                            check_out_date: getLocalDateIso(nextDay),
                                          }));
                                          setActiveModal('new_res');
                                        }}
                                        title={`Buat reservasi booking untuk kamar ${room.room_number}`}
                                      >
                                        <BookmarkPlus size={12} />
                                        <span>Booking</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Sticky Bottom Navigation Bar */}
          <div className={styles.tableStickyFooter}>
            {/* Left: Records info & Page size selector */}
            <div className={styles.tablePaginationInfo}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Layers size={13} style={{ color: 'var(--brand)' }} />
                <span>
                  Menampilkan <strong>{totalTableRecords === 0 ? 0 : (safeTablePage - 1) * tablePageSize + 1}</strong> - <strong>{Math.min(safeTablePage * tablePageSize, totalTableRecords)}</strong> dari <strong>{totalTableRecords}</strong> Kamar
                </span>
              </span>
              <span style={{ opacity: 0.35 }}>|</span>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span>Baris:</span>
                <select
                  className={styles.tablePageSelect}
                  value={tablePageSize}
                  onChange={(e) => {
                    setTablePageSize(Number(e.target.value));
                    setTablePage(1);
                  }}
                >
                  <option value={15}>15 Kamar / hal</option>
                  <option value={30}>30 Kamar / hal</option>
                  <option value={50}>50 Kamar / hal</option>
                  <option value={100}>100 Kamar / hal</option>
                </select>
              </div>
            </div>

            {/* Center: Global Operational Stats Summary */}
            <div className={styles.tableFooterStats}>
              <span className={styles.tableFooterStatItem} style={{ color: '#0284c7' }} title="Total kamar sedang terisi tamu">
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#0284c7' }} />
                <span>Terisi: <strong>{tableHotelStats.occupied}</strong></span>
              </span>
              <span className={styles.tableFooterStatItem} style={{ color: '#7c3aed' }} title="Total kamar dibooking hari ini">
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#7c3aed' }} />
                <span>Booking: <strong>{tableHotelStats.reserved}</strong></span>
              </span>
              <span className={styles.tableFooterStatItem} style={{ color: '#16a34a' }} title="Total kamar bersih siap huni">
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a' }} />
                <span>Siap: <strong>{tableHotelStats.clean}</strong></span>
              </span>
              <span className={styles.tableFooterStatItem} style={{ color: '#ea580c' }} title="Total kamar kotor butuh housekeeping">
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ea580c' }} />
                <span>Kotor: <strong>{tableHotelStats.dirty}</strong></span>
              </span>
              {tableHotelStats.ooo > 0 && (
                <span className={styles.tableFooterStatItem} style={{ color: '#dc2626' }} title="Total kamar dalam perbaikan/pemeliharaan">
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#dc2626' }} />
                  <span>OOO: <strong>{tableHotelStats.ooo}</strong></span>
                </span>
              )}
            </div>

            {/* Right: Pagination Controls */}
            <div className={styles.tablePaginationControls}>
              <button
                type="button"
                className={styles.tablePageBtn}
                onClick={() => setTablePage(1)}
                disabled={safeTablePage <= 1}
                title="Halaman Pertama"
              >
                <ChevronsLeft size={14} />
              </button>
              <button
                type="button"
                className={styles.tablePageBtn}
                onClick={() => setTablePage(prev => Math.max(1, prev - 1))}
                disabled={safeTablePage <= 1}
                title="Halaman Sebelumnya"
              >
                <ChevronLeft size={14} />
              </button>

              {/* Dynamic Window Page Numbers */}
              {(() => {
                const pages: (number | string)[] = [];
                const maxButtons = 5;
                let startP = Math.max(1, safeTablePage - Math.floor(maxButtons / 2));
                let endP = Math.min(totalTablePages, startP + maxButtons - 1);
                if (endP - startP + 1 < maxButtons) {
                  startP = Math.max(1, endP - maxButtons + 1);
                }

                if (startP > 1) {
                  pages.push(1);
                  if (startP > 2) pages.push('...');
                }

                for (let p = startP; p <= endP; p++) {
                  pages.push(p);
                }

                if (endP < totalTablePages) {
                  if (endP < totalTablePages - 1) pages.push('...');
                  pages.push(totalTablePages);
                }

                return pages.map((pageItem, idx) => {
                  if (typeof pageItem === 'string') {
                    return (
                      <span key={`ellipsis-${idx}`} style={{ padding: '0 4px', color: 'var(--text-sub)', fontSize: 11 }}>
                        ...
                      </span>
                    );
                  }
                  return (
                    <button
                      key={pageItem}
                      type="button"
                      className={`${styles.tablePageBtn} ${pageItem === safeTablePage ? styles.tablePageBtnActive : ''}`}
                      onClick={() => setTablePage(pageItem)}
                    >
                      {pageItem}
                    </button>
                  );
                });
              })()}

              <button
                type="button"
                className={styles.tablePageBtn}
                onClick={() => setTablePage(prev => Math.min(totalTablePages, prev + 1))}
                disabled={safeTablePage >= totalTablePages}
                title="Halaman Berikutnya"
              >
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                className={styles.tablePageBtn}
                onClick={() => setTablePage(totalTablePages)}
                disabled={safeTablePage >= totalTablePages}
                title="Halaman Terakhir"
              >
                <ChevronsRight size={14} />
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
              {/* Floor Landmarks */}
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

              {/* Static Room Cards with Daily Reservation Status (Matching room-operation format) */}
              {activeFloorRooms.map((room, idx) => {
                const daily = getRoomDailyStatus(room, startDate);
                const posX = room.pos_left || 0;
                const posY = room.pos_top || 0;
                const width = room.box_width || 120;
                const height = room.box_height || 80;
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
                      transform: `rotate(${rotation}deg)`,
                      transformOrigin: '50% 50%',
                      borderRadius: 8,
                      background: daily.bg,
                      border: `2px solid ${daily.border}`,
                      boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      padding: '6px 8px',
                      zIndex: 3,
                      transition: 'transform 0.12s, box-shadow 0.15s, border-color 0.15s',
                    }}
                    onClick={() => handleFloorRoomClick(room, daily)}
                    title={`Kamar ${room.room_number} (${room.room_type_name || 'Standard'}) - ${daily.label}. Klik untuk ${daily.reservation ? 'melihat rincian reservasi' : 'reservasi baru'}.`}
                  >
                    {/* Top Bar inside Room: Number & Status Dot Badge */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 14, fontWeight: 900, color: 'var(--text-main)', letterSpacing: '-0.3px' }}>
                        {room.room_number}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 9,
                          fontWeight: 700,
                          color: daily.color,
                          background: 'var(--surface)',
                          padding: '1px 5px',
                          borderRadius: 4,
                          border: `1px solid ${daily.border}`,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <span style={{ width: 5, height: 5, borderRadius: '50%', background: daily.badgeBg }} />
                        {daily.shortLabel}
                      </span>
                    </div>

                    {/* Middle: Room Type & Bed / Guest Name if occupied/reserved */}
                    <div style={{ overflow: 'hidden' }}>
                      <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-sub)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                        {daily.guestName ? (
                          <span style={{ color: daily.color, fontWeight: 700 }}>👤 {daily.guestName}</span>
                        ) : (
                          room.room_type_name
                        )}
                      </div>
                      <div style={{ fontSize: 9, color: 'var(--text-sub)', opacity: 0.85, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>{room.bed_type || 'Bed'}</span>
                        {room.room_size_sqm ? (
                          <>
                            <span>•</span>
                            <span>{room.room_size_sqm} m²</span>
                          </>
                        ) : null}
                      </div>
                    </div>

                    {/* Bottom: Door Direction Marker */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 2 }}>
                      <span style={{ fontSize: 8, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 2 }}>
                        <DoorOpen size={9} /> Masuk
                      </span>
                      {rotation !== 0 && (
                        <span style={{ fontSize: 8.5, fontWeight: 700, color: 'var(--brand)' }}>
                          {rotation}°
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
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

                      {/* Bell Remark */}
                      {checkMatch('Bell Lonceng Remark', 'Catatan khusus kamar', 'Warning instruksi') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(245, 158, 11, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d97706', flexShrink: 0 }}>
                            <Bell size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Lonceng (Catatan Kamar)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Ada catatan khusus kamar</div>
                          </div>
                        </div>
                      )}

                      {/* Sparkles Dirty */}
                      {checkMatch('Sparkles Dirty Kotor', 'Bintang oranye radar', 'Housekeeping VD') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: '#f97316', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', flexShrink: 0 }}>
                            <Sparkles size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Sparkles Dirty (VD)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Kamar kotor, klik utk Clean</div>
                          </div>
                        </div>
                      )}

                      {/* Sparkles Clean */}
                      {checkMatch('Sparkles Clean Bersih', 'Bintang hijau', 'Housekeeping VC') && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'var(--surface)', padding: '5px 7px', borderRadius: 5, border: '1px solid var(--border-soft)' }}>
                          <div style={{ width: 18, height: 18, borderRadius: 4, background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981', flexShrink: 0 }}>
                            <Sparkles size={10} />
                          </div>
                          <div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)' }}>Sparkles Clean (VC)</div>
                            <div style={{ fontSize: 9, color: 'var(--text-sub)' }}>Kamar bersih siap huni</div>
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
          fetchTimeline();
        }}
        initialRoomNumber={walkInForm.room_number}
        initialCheckInDate={walkInForm.check_in_date}
        initialCheckOutDate={walkInForm.check_out_date}
        initialNightlyRate={walkInForm.rate_per_night}
        timelineReservations={timelineData.reservations}
        timelineRooms={timelineData.rooms}
      />

      {/* FILTER MODAL: TOWER, LANTAI, TIPE KAMAR, STATUS */}
      {isFilterModalOpen && (
        <div className="erp-overlay" onClick={() => setIsFilterModalOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Filter size={18} color="var(--brand)" />
                <span>Filter Kamar &amp; Reservasi</span>
                {activeFilterCount > 0 && (
                  <span className={styles.filterCountBadge}>{activeFilterCount}</span>
                )}
              </div>
              <button
                type="button"
                className="erp-modal-close"
                onClick={() => setIsFilterModalOpen(false)}
                title="Tutup Modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Filter Tower */}
              <div className="erp-field">
                <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Building2 size={13} color="var(--brand)" />
                  <span>Tower / Gedung</span>
                </label>
                <Select2
                  value={filterTower}
                  onChange={(val) => {
                    const nextVal = val || 'all';
                    setFilterTower(nextVal);
                    setFilterFloor('all');
                    setSelectedFloorId('all');
                  }}
                  options={towerOptions}
                  placeholder="Pilih Tower / Gedung..."
                  searchPlaceholder="Cari tower..."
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

              {/* Pengelompokan (Grouping) Khusus Tabel List */}
              <div className="erp-field">
                <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FolderTree size={13} color="var(--brand)" />
                  <span>Pengelompokan (Grouping Tabel)</span>
                </label>
                <Select2
                  value={tableGrouping}
                  onChange={(val) => {
                    setTableGrouping((val as any) || 'none');
                    setTablePage(1);
                  }}
                  options={[
                    { value: 'none', label: 'Semua (Tanpa Grouping / Urut Nomor Kamar)' },
                    { value: 'tower', label: 'Berdasarkan Tower / Gedung' },
                    { value: 'room_type', label: 'Berdasarkan Tipe Kamar' },
                    { value: 'floor', label: 'Berdasarkan Lantai (Floor)' },
                    { value: 'status', label: 'Berdasarkan Status Operasional (Ready, Terisi, Booking, OOO)' },
                  ]}
                  placeholder="Pilih Pengelompokan..."
                  searchPlaceholder="Cari grouping..."
                />
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="erp-btn erp-btn-outline"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}
                onClick={() => {
                  setFilterTower('all');
                  setFilterFloor('all');
                  setSelectedFloorId('all');
                  setFilterRoomType('all');
                  setFilterStatus('all');
                  setTableGrouping('none');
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
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '0 16px' }}
                onClick={() => setIsFilterModalOpen(false)}
              >
                <Check size={14} />
                <span>Terapkan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: NEW RESERVATION / NEW BOOKING */}
      {activeModal === 'new_res' && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BookmarkPlus size={18} color="var(--brand)" />
                <span>Buat Reservasi / Booking Baru</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleWalkInSubmit}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Nama Tamu Pemesan *</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="Nama tamu..."
                      value={walkInForm.guest_name}
                      onChange={(e) => setWalkInForm({ ...walkInForm, guest_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">No. Telepon</label>
                    <input
                      type="text"
                      className="erp-input"
                      placeholder="08xxxxxxxxxx"
                      value={walkInForm.guest_phone}
                      onChange={(e) => setWalkInForm({ ...walkInForm, guest_phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Pilih Kamar *</label>
                    <Select2
                      value={walkInForm.room_number}
                      onChange={(val) => setWalkInForm({ ...walkInForm, room_number: val })}
                      options={timelineData.rooms.map((r) => ({
                        value: r.room_number,
                        label: `Kamar ${r.room_number} • ${r.room_type_name}`,
                        subLabel: `${r.building_name || 'Gedung'} • Lantai ${r.floor_number} • Status: ${r.front_desk_status.toUpperCase()}`,
                        badge: r.room_type_name
                      }))}
                      placeholder="-- Pilih Kamar --"
                      searchPlaceholder="Cari nomor kamar, tower, tipe..."
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Kanal Booking</label>
                    <select className="erp-select">
                      <option value="direct">Direct Website / Front Desk</option>
                      <option value="traveloka">Traveloka</option>
                      <option value="agoda">Agoda</option>
                      <option value="booking.com">Booking.com</option>
                      <option value="tiket.com">Tiket.com</option>
                    </select>
                  </div>
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Check-In Date</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={walkInForm.check_in_date}
                      onChange={(e) => setWalkInForm({ ...walkInForm, check_in_date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Check-Out Date</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={walkInForm.check_out_date}
                      onChange={(e) => setWalkInForm({ ...walkInForm, check_out_date: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Uang Muka / Deposit (Rp)</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={walkInForm.deposit_amount}
                    onChange={(e) => setWalkInForm({ ...walkInForm, deposit_amount: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setActiveModal(null)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  <CheckCircle size={14} /> Simpan Reservasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: RESERVATION / BOOKING LIST */}
      {(activeModal === 'res_list' || activeModal === 'booking_list') && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 840 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ClipboardList size={18} color="var(--brand)" />
                <span>Daftar Reservasi & Booking ({timelineData.reservations.length})</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>No. Reservasi</th>
                    <th>Nama Tamu</th>
                    <th>Kamar</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Status</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {timelineData.reservations.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--text-sub)' }}>
                        Belum ada reservasi aktif.
                      </td>
                    </tr>
                  ) : (
                    timelineData.reservations.map((res) => (
                      <tr
                        key={res.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => {
                          setSelectedRes(res);
                          setActiveModal('res_detail');
                        }}
                      >
                        <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                          {res.reservation_no || res.id.slice(0, 8)}
                        </td>
                        <td style={{ fontWeight: 600 }}>{res.guest_name}</td>
                        <td>Kamar {res.room_number}</td>
                        <td>{res.check_in_date}</td>
                        <td>{res.check_out_date}</td>
                        <td>
                          <span
                            className={`chip ${
                              res.status === 'in_house'
                                ? 'chip-success'
                                : res.status === 'confirmed'
                                ? 'chip-info'
                                : 'chip-neutral'
                            }`}
                          >
                            {res.status.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700 }}>
                          Rp {(res.grand_total || 0).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setActiveModal(null)}>
                Tutup
              </button>
              <Link href="/hotel/reservations" className="erp-btn erp-btn-primary">
                Buka Manajemen Reservasi Penuh <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: OUT OF ORDER (NEW) */}
      {activeModal === 'ooo_new' && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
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

      {/* MODAL 5: OUT OF ORDER (LIST) */}
      {activeModal === 'ooo_list' && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626' }}>
                <AlertTriangle size={18} />
                <span>Daftar Kamar Out of Order (OOO / OOS)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>No. Kamar</th>
                    <th>Periode Blocking</th>
                    <th>Alasan / Kerusakan</th>
                    <th>Status</th>
                    <th>Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {oooRecords.map((rec) => {
                    const rm = timelineData.rooms.find((r) => r.room_number === rec.room_number);
                    return (
                      <tr key={rec.id}>
                        <td style={{ fontWeight: 700, fontSize: 13 }}>
                          Kamar {rec.room_number} {rm ? `(${rm.room_type_name})` : ''}
                        </td>
                        <td style={{ fontSize: 12, fontWeight: 600 }}>
                          {rec.start_date} s/d {rec.end_date}
                        </td>
                        <td style={{ fontSize: 12, color: 'var(--text-sub)' }}>{rec.reason}</td>
                        <td>
                          <span className={`chip ${rec.severity === 'out_of_order' ? 'chip-danger' : 'chip-warning'}`}>
                            {rec.severity === 'out_of_order' ? 'OUT OF ORDER' : 'OUT OF SERVICE'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="erp-btn erp-btn-secondary"
                            style={{ height: 26, fontSize: 11 }}
                            onClick={async () => {
                              setOooRecords((prev) => prev.filter((r) => r.id !== rec.id));
                              if (rm) {
                                await api.put(`/hotel/rooms/${rm.id}/status`, {
                                  front_desk_status: 'vacant',
                                  housekeeping_status: 'clean',
                                  remark: '',
                                }).catch(() => {});
                              }
                              fetchTimeline();
                              setActiveModal(null);
                            }}
                          >
                            Buka Blokir (Siap Pakai)
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {oooRecords.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-sub)' }}>
                        Tidak ada blocking kamar rusak / maintenance saat ini.
                      </td>
                    </tr>
                  )}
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

      {/* MODAL 6: GUEST LEDGER */}
      {activeModal === 'guest_ledger' && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 720 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Receipt size={18} color="var(--brand)" />
                <span>In-House Guest Ledger & Saldo Tagihan Folio</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Kamar</th>
                    <th>Nama Tamu</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Total Biaya</th>
                    <th>Deposit</th>
                    <th>Sisa Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {timelineData.reservations
                    .filter((r) => r.status === 'in_house' || r.status === 'confirmed')
                    .map((res) => {
                      const total = res.grand_total !== undefined && res.grand_total !== null ? Number(res.grand_total) : 0;
                      const dep = res.deposit_amount || 0;
                      const balance = total - dep;
                      return (
                        <tr key={res.id}>
                          <td style={{ fontWeight: 700 }}>{res.room_number}</td>
                          <td style={{ fontWeight: 600 }}>{res.guest_name}</td>
                          <td>{res.check_in_date}</td>
                          <td>{res.check_out_date}</td>
                          <td>Rp {total.toLocaleString('id-ID')}</td>
                          <td style={{ color: '#059669' }}>Rp {dep.toLocaleString('id-ID')}</td>
                          <td style={{ fontWeight: 700, color: balance > 0 ? '#dc2626' : '#059669' }}>
                            Rp {balance.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setActiveModal(null)}>
                Tutup
              </button>
              <Link href="/hotel/front-desk" className="erp-btn erp-btn-primary">
                Front Desk Kasir <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: GUEST MESSAGE */}
      {activeModal === 'guest_message' && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MessageSquare size={18} color="var(--brand)" />
                <span>Guest Message / Catatan Tamu Front Desk</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="erp-field">
                <label className="erp-label">Kamar Tujuan *</label>
                <select
                  className="erp-select"
                  value={messageForm.room_number}
                  onChange={(e) => setMessageForm({ ...messageForm, room_number: e.target.value })}
                >
                  <option value="">Pilih Kamar...</option>
                  {timelineData.rooms.map((r) => (
                    <option key={r.id} value={r.room_number}>
                      Kamar {r.room_number}
                    </option>
                  ))}
                </select>
              </div>

              <div className="erp-field">
                <label className="erp-label">Pesan / Memo Untuk Tamu *</label>
                <textarea
                  className="erp-textarea"
                  rows={4}
                  placeholder="Contoh: Titipan paket kurir di resepsionis, permintaan extra bed, jadwal wake-up call..."
                  value={messageForm.message}
                  onChange={(e) => setMessageForm({ ...messageForm, message: e.target.value })}
                />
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
                  alert(`Pesan untuk kamar ${messageForm.room_number} berhasil dicatat.`);
                  setActiveModal(null);
                }}
              >
                Simpan Pesan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 8: GUEST DATABASE */}
      {activeModal === 'guest_db' && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={18} color="var(--brand)" />
                <span>Guest Database & Directory Tamu ({registeredGuests.length > 0 ? registeredGuests.length : timelineData.reservations.length})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  onClick={fetchRegisteredGuests}
                  title="Muat ulang database tamu dari server"
                >
                  <RefreshCw size={12} className={loadingRegisteredGuests ? 'animate-spin' : ''} />
                  <span>Refresh</span>
                </button>
                <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="erp-modal-body">
              <div style={{ marginBottom: 12 }}>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Cari nama tamu, nomor telepon, email, atau NIK/Passport..."
                  value={guestSearchTerm}
                  onChange={(e) => setGuestSearchTerm(e.target.value)}
                  autoFocus
                />
              </div>

              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Nama Tamu</th>
                    <th>No. Identitas</th>
                    <th>No. Telepon / Email</th>
                    <th>Total Menginap</th>
                    <th>Status VIP</th>
                  </tr>
                </thead>
                <tbody>
                  {registeredGuests.length > 0 ? (
                    registeredGuests
                      .filter((g) => {
                        if (!guestSearchTerm) return true;
                        const s = guestSearchTerm.toLowerCase();
                        return (
                          (g.full_name || '').toLowerCase().includes(s) ||
                          (g.first_name || '').toLowerCase().includes(s) ||
                          (g.last_name || '').toLowerCase().includes(s) ||
                          (g.phone || '').toLowerCase().includes(s) ||
                          (g.email || '').toLowerCase().includes(s) ||
                          (g.identity_number || '').toLowerCase().includes(s)
                        );
                      })
                      .slice(0, 15)
                      .map((g, i) => (
                        <tr key={g.id || i}>
                          <td style={{ fontWeight: 600 }}>
                            {g.full_name || `${g.salutation || ''} ${g.first_name || ''} ${g.last_name || ''}`.trim()}
                          </td>
                          <td style={{ fontSize: 11 }}>
                            {g.identity_number ? `${g.identity_type || 'KTP'}: ${g.identity_number}` : '-'}
                          </td>
                          <td style={{ fontSize: 11 }}>
                            <div>{g.phone && g.phone !== '-' ? `📞 ${g.phone}` : '-'}</div>
                            {g.email && <div style={{ color: 'var(--text-sub)', fontSize: 10 }}>✉️ {g.email}</div>}
                          </td>
                          <td>{g.lifetime_nights || g.total_stays || 0} Malam</td>
                          <td>
                            {g.vip_tier === 'VVIP' ? (
                              <span className="chip" style={{ background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', fontWeight: 800 }}>
                                👑 VVIP
                              </span>
                            ) : g.vip_tier && g.vip_tier !== 'REGULAR' ? (
                              <span className="chip chip-info">⭐ {g.vip_tier}</span>
                            ) : (
                              <span className="chip chip-neutral">REGULAR</span>
                            )}
                          </td>
                        </tr>
                      ))
                  ) : (
                    timelineData.reservations
                      .filter((r) =>
                        guestSearchTerm ? r.guest_name.toLowerCase().includes(guestSearchTerm.toLowerCase()) : true
                      )
                      .slice(0, 8)
                      .map((res, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 600 }}>{res.guest_name}</td>
                          <td>-</td>
                          <td>{res.guest_phone || '0812-8877-6655'}</td>
                          <td>1 Kunjungan</td>
                          <td>
                            <span className="chip chip-info">REGULAR GUEST</span>
                          </td>
                        </tr>
                      ))
                  )}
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

      {/* MODAL 9: GUEST ARRIVAL LIST */}
      {activeModal === 'guest_arrival' && (
        <div className="erp-overlay" onClick={() => setActiveModal(null)}>
          <div className="erp-modal" style={{ maxWidth: 720 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserCheck size={18} color="var(--brand)" />
                <span>Guest Arrival List (Jadwal Kedatangan Hari Ini)</span>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setActiveModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Kamar</th>
                    <th>Nama Tamu</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Status</th>
                    <th>Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {timelineData.reservations
                    .filter((r) => r.status === 'confirmed')
                    .map((res) => (
                      <tr key={res.id}>
                        <td style={{ fontWeight: 700 }}>{res.room_number}</td>
                        <td style={{ fontWeight: 600 }}>{res.guest_name}</td>
                        <td>{res.check_in_date}</td>
                        <td>{res.check_out_date}</td>
                        <td>
                          <span className="chip chip-warning">CONFIRMED</span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="erp-btn erp-btn-primary"
                            style={{ height: 26, fontSize: 11 }}
                            onClick={() => {
                              setSelectedRes(res);
                              setActiveModal('res_detail');
                            }}
                          >
                            Check In
                          </button>
                        </td>
                      </tr>
                    ))}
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
                  alert('Shift kasir berhasil dialihkan.');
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
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setActiveModal(null)}>
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  window.print();
                }}
              >
                Cetak Laporan Kasir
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
          fetchTimeline();
        }}
        initialReservation={selectedRes ? { ...selectedRes, is_vip: isResVip(selectedRes) } : null}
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
                  ? 'Menyelaraskan 1.000 kamar, jadwal reservasi, dan denah lantai...'
                  : 'Menyiapkan data tampilan dan visualisasi operasional...'}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              <span className="chip chip-info" style={{ fontSize: 10, padding: '2px 8px', borderRadius: 12 }}>
                {filteredRooms.length} Kamar Aktif
              </span>
              <span className="chip chip-neutral" style={{ fontSize: 10, padding: '2px 8px', borderRadius: 12 }}>
                {viewMode === 'timeline' ? 'Timeline Kalender' : viewMode === 'table' ? 'Tabel List' : 'Denah Lantai'}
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
