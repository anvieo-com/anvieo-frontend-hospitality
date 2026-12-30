'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { LeafletMouseEvent, Map as LeafletMap, Marker, TileLayer } from 'leaflet';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import { placementFields, usePlacementLists } from '@/lib/placement';
import {
  Pencil, Plus, Loader2, MapPin, X, Check, RefreshCw, FileText,
  Trash2, ChevronLeft, ChevronRight,
  AlertTriangle, CheckCircle2, AlertCircle, ExternalLink, Mountain, PersonStanding, Route
} from 'lucide-react';
import { useBadge } from '@/components/BadgeProvider';
import { usePerm } from '@/components/PermissionGate';
import PointBranchDialog, { type NewBranchPayload } from '@/components/PointBranchDialog';
import { ATTENDANCE_MAP_TILES, MAP_MARKER_ASSETS } from '@/lib/localAssets';
import { INDONESIA_TIMEZONES, timezoneOfProvince } from '@/lib/indonesiaTimezone';
import { fmt } from '@/lib/styles';
import styles from '../absensi.module.css';

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  pending: { color: '#854d0e', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  approved: { color: '#166534', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  rejected: { color: '#991b1b', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
};

/** Titik yang berlaku: titik yang disetujui, atau koordinat cabang. */
interface AttendancePoint {
  id: string;
  kind: 'approved' | 'branch';
  nama_lokasi: string | null;
  alamat: string | null;
  lat: number | null;
  long: number | null;
  timezone: string | null;
  phone: string | null;
  pic: string | null;
  reason: string | null;
  id_cabang: string | null;
  cabang_name: string | null;
}

interface AttendanceLocationRequest {
  id: string;
  status: string;
  nama_lokasi: string | null;
  employee_id: string | null;
  employee_name: string | null;
  alamat: string | null;
  pic: string | null;
  phone: string | null;
  lat: number | null;
  long: number | null;
  timezone: string | null;
  reason: string | null;
  rejection_reason: string | null;
  radius: number | null;
  id_organisasi: string | null;
  id_wilayah: string | null;
  id_cabang: string | null;
}

const TABS = [['request', 'Request'], ['points', 'Semua Titik']] as const;
type Tab = typeof TABS[number][0];
const PAGE_SIZE = 15;

const DEFAULT_CENTER: [number, number] = [-2.5, 118.0];

function MapPicker({ lat, lng, onMove }: { lat: number; lng: number; onMove: (lat: number, lng: number) => void }) {
  const mapRef = useRef<LeafletMap>(null);
  const markerRef = useRef<Marker>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<{ satellite: TileLayer; normal: TileLayer; roads: TileLayer; contour: TileLayer }>(null);
  const [baseMap, setBaseMap] = useState<'satellite' | 'normal'>('satellite');
  const [showRoads, setShowRoads] = useState(false);
  const [showContour, setShowContour] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  // Peta Normal sudah memuat jalan, jadi lapisan jalan hanya untuk satelit.
  const roadsShown = showRoads && baseMap === 'satellite';
  const hasPoint = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const streetViewUrl = hasPoint
    ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${encodeURIComponent(`${lat},${lng}`)}`
    : null;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;
    (async () => {
      const L = await import('leaflet');
      if (cancelled) return;
      await import('leaflet/dist/leaflet.css');
      if (cancelled || !containerRef.current) return;

      const position: [number, number] = hasPoint ? [lat, lng] : DEFAULT_CENTER;
      const map = L.map(containerRef.current).setView(position, hasPoint ? 17 : 5);
      const { satellite, normal, roads, contour } = ATTENDANCE_MAP_TILES;
      layersRef.current = {
        satellite: L.tileLayer(satellite.url, satellite.options),
        normal: L.tileLayer(normal.url, normal.options),
        roads: L.tileLayer(roads.url, roads.options),
        contour: L.tileLayer(contour.url, contour.options),
      };

      const icon = L.icon({
        ...MAP_MARKER_ASSETS,
        iconSize: [25, 41], iconAnchor: [12, 41],
      });

      const marker = L.marker(position, { draggable: true, icon }).addTo(map);
      marker.on('dragend', () => {
        const p = marker.getLatLng();
        onMove(p.lat, p.lng);
      });

      map.on('click', (e: LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        onMove(e.latlng.lat, e.latlng.lng);
      });

      mapRef.current = map;
      markerRef.current = marker;
      setMapReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      layersRef.current = null;
      setMapReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!mapReady || !map || !layers) return;

    const visible = {
      satellite: baseMap === 'satellite',
      normal: baseMap === 'normal',
      roads: roadsShown,
      contour: showContour,
    };
    for (const name of ['satellite', 'normal', 'roads', 'contour'] as const) {
      if (visible[name]) layers[name].addTo(map);
      else layers[name].remove();
    }
  }, [mapReady, baseMap, roadsShown, showContour]);

  useEffect(() => {
    if (hasPoint) markerRef.current?.setLatLng([lat, lng]);
  }, [hasPoint, lat, lng]);

  return (
    <div className={styles.mapFrame} data-base-map={baseMap}>
      <div ref={containerRef} style={{ width: '100%', height: '100%', minHeight: 400, zIndex: 1 }} />
      <div className={styles.mapLayers} role="group" aria-label="Kontrol peta">
        <button type="button" className={styles.mapTextButton} title="Citra satelit" aria-pressed={baseMap === 'satellite'} data-keep-color={baseMap === 'satellite' ? '' : undefined} onClick={() => setBaseMap('satellite')}>Satelit</button>
        <button type="button" className={styles.mapTextButton} title="Peta biasa" aria-pressed={baseMap === 'normal'} data-keep-color={baseMap === 'normal' ? '' : undefined} onClick={() => setBaseMap('normal')}>Normal</button>
        <span className={styles.mapDivider} aria-hidden="true" />
        <button
          type="button"
          className={styles.mapTextButton}
          title={baseMap === 'normal' ? 'Peta Normal sudah menampilkan jalan' : 'Tampilkan atau sembunyikan jalan'}
          aria-pressed={roadsShown} data-keep-color={roadsShown ? '' : undefined}
          disabled={baseMap === 'normal'}
          onClick={() => setShowRoads(active => !active)}
        >
          <Route size={16} aria-hidden="true" />Jalan
        </button>
        <button type="button" className={styles.mapTextButton} title="Tampilkan atau sembunyikan kontur (mulai zoom 11)" aria-pressed={showContour} data-keep-color={showContour ? '' : undefined} onClick={() => setShowContour(active => !active)}>
          <Mountain size={16} aria-hidden="true" />Kontur
        </button>
        <span className={styles.mapDivider} aria-hidden="true" />
        {streetViewUrl ? (
          <a href={streetViewUrl} target="_blank" rel="noopener noreferrer" aria-label="Buka Google Street View di tab baru" title="Buka Google Street View di tab baru">
            <PersonStanding size={19} aria-hidden="true" />
            <ExternalLink className={styles.mapControlBadge} size={11} aria-hidden="true" />
          </a>
        ) : (
          <button type="button" disabled aria-label="Buka Google Street View di tab baru" title="Pilih titik di peta untuk membuka Google Street View">
            <PersonStanding size={19} aria-hidden="true" />
            <ExternalLink className={styles.mapControlBadge} size={11} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function TitikAbsensiPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/absensi/titik-absensi');
  const { badgeCounts, refreshBadges } = useBadge();
  const canEditBranch = usePerm('/settings/branches').canUpdate;
  const canEditProperty = usePerm('/hotel/configuration/property-info').canUpdate;
  const canEditPoint = (point: AttendancePoint) => canUpdate && (point.kind === 'approved' || canEditBranch || canEditProperty);
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<AttendanceLocationRequest[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('request');
  const [page, setPage] = useState(1);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const [points, setPoints] = useState<AttendancePoint[]>([]);
  const [pointsLoading, setPointsLoading] = useState(true);
  const [pointsError, setPointsError] = useState('');
  const [editPoint, setEditPoint] = useState<AttendancePoint | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [viewItem, setViewItem] = useState<AttendanceLocationRequest | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [approving, setApproving] = useState<AttendanceLocationRequest | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'success' | 'primary';
    onConfirm: () => Promise<void> | void;
    loading?: boolean;
  } | null>(null);

  const placementLists = usePlacementLists();

  const [form, setForm] = useState({
    nama_lokasi: '', id_organisasi: '', id_wilayah: '', id_cabang: '',
    pic: '', phone: '', alamat: '', lat: '', long: '', timezone: '', reason: '', radius: '20',
  });

  const fetchPoints = useCallback(async () => {
    setPointsLoading(true);
    setPointsError('');
    try {
      const data = await apiRequest<AttendancePoint[]>('/hrm/attendance-points');
      setPoints(Array.isArray(data) ? data : []);
    } catch (err) {
      setPointsError(apiErrorMessage(err, 'Gagal memuat titik absensi.'));
    } finally {
      setPointsLoading(false);
    }
  }, []);

  const fetchRequests = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AttendanceLocationRequest[]>('/hrm/attendance-location-requests');
      const items = Array.isArray(data) ? data : [];
      setRequests(items);
      setSelectedIds(previous => {
        if (!previous.size) return previous;
        const remaining = new Set(items.map(item => item.id));
        return new Set([...previous].filter(id => remaining.has(id)));
      });
      if (!silent) refreshBadges();
    } catch (err) {
      setError(apiErrorMessage(err, 'Gagal memuat request titik absensi.'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [refreshBadges]);

  useEffect(() => { fetchPoints(); fetchRequests(); }, [fetchPoints, fetchRequests]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const reverseGeocode = async (lat: number, lng: number) => {
    setGeoLoading(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
        headers: { 'Accept-Language': 'id' }
      });
      const data = await res.json();
      if (data.display_name && editPoint?.kind !== 'branch') {
        setForm(f => ({ ...f, alamat: data.display_name }));
      }
      const timezone = timezoneOfProvince(data.address?.['ISO3166-2-lvl4']);
      if (timezone) setForm(f => ({ ...f, timezone }));
    } catch {} finally { setGeoLoading(false); }
  };

  const handleMapMove = (lat: number, lng: number) => {
    setForm(f => ({ ...f, lat: lat.toFixed(6), long: lng.toFixed(6) }));
    reverseGeocode(lat, lng);
  };

  const openCreate = () => {
    setForm({
      nama_lokasi: '', id_organisasi: '', id_wilayah: '', id_cabang: '',
      pic: '', phone: '', alamat: '', lat: '', long: '', timezone: '', reason: '', radius: '20',
    });
    setViewItem(null);
    setEditPoint(null);
    setShowDrawer(true);
  };

  const openPoint = (point: AttendancePoint) => {
    setForm({
      nama_lokasi: point.nama_lokasi || '', id_organisasi: '', id_wilayah: '', id_cabang: point.id_cabang || '',
      pic: point.pic || '', phone: point.phone || '', alamat: point.alamat || '',
      lat: point.lat?.toString() || '', long: point.long?.toString() || '',
      timezone: point.timezone || '', reason: point.reason || '', radius: '',
    });
    setViewItem(null);
    setEditPoint(point);
    setShowDrawer(true);
  };

  const openView = (item: AttendanceLocationRequest) => {
    setForm({
      nama_lokasi: item.nama_lokasi || '', id_organisasi: item.id_organisasi?.toString() || '',
      id_wilayah: item.id_wilayah?.toString() || '', id_cabang: item.id_cabang?.toString() || '',
      pic: item.pic || '', phone: item.phone || '', alamat: item.alamat || '',
      lat: item.lat?.toString() || '', long: item.long?.toString() || '',
      timezone: item.timezone || '', reason: item.reason || '', radius: item.radius?.toString() || '20',
    });
    setViewItem(item);
    setEditPoint(null);
    setShowDrawer(true);
  };

  const handleSave = async () => {
    if (!form.lat || !form.long) { setToast({ message: 'Lat/Long wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      if (editPoint) {
        const position = { lat: Number(form.lat), long: Number(form.long), timezone: form.timezone || null };
        await apiRequest(`/hrm/attendance-points/${editPoint.kind}/${editPoint.id}`, {
          method: 'PUT',
          body: JSON.stringify(editPoint.kind === 'branch' ? position : {
            ...position, nama_lokasi: form.nama_lokasi, alamat: form.alamat || null, id_cabang: form.id_cabang || null,
            pic: form.pic || null, phone: form.phone || null, reason: form.reason || null,
          }),
        });
        setToast({ message: 'Titik absensi berhasil disimpan!', type: 'success' });
        setShowDrawer(false);
        fetchPoints();
        return;
      }
      const payload: any = {
        lat: parseFloat(form.lat), long: parseFloat(form.long),
        radius: form.radius ? parseFloat(form.radius) : null,
        reason: form.reason || null, nama_lokasi: form.nama_lokasi || null,
        alamat: form.alamat || null, pic: form.pic || null, phone: form.phone || null,
        timezone: form.timezone || null,
        id_organisasi: form.id_organisasi || null,
        id_wilayah: form.id_wilayah || null,
        id_cabang: form.id_cabang || null,
      };
      if (!viewItem) {
        try {
          const empRes = await apiRequest('/hrm/employees/me');
          if (empRes?.id) payload.employee_id = empRes.id;
        } catch {}
        if (!payload.employee_id) {
          setToast({ message: 'Tidak dapat menemukan data karyawan. Pastikan Anda sudah terdaftar.', type: 'error' });
          setSaving(false);
          return;
        }
        await apiRequest('/hrm/attendance-location-requests', { method: 'POST', body: JSON.stringify(payload) });
      } else {
        await apiRequest(`/hrm/attendance-location-requests/${viewItem.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      }
      setToast({ message: 'Data berhasil disimpan!', type: 'success' });
      setShowDrawer(false);
      fetchRequests();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menyimpan'), type: 'error' });
      if (String(err.message || '').includes('404')) { fetchRequests(); }
    } finally { setSaving(false); }
  };

  const handleApprove = (id: string) => {
    const item = requests.find(r => r.id === id);
    if (!item) return;
    const missing = [];
    if (!item.nama_lokasi) missing.push('Nama Lokasi');
    if (!item.lat || !item.long) missing.push('Latitude/Longitude');
    if (!item.timezone) missing.push('Timezone');
    if (!item.id_organisasi) missing.push('Unit Bisnis');
    if (!item.id_cabang) missing.push('Cabang');
    if (missing.length > 0) {
      setToast({ message: `Lengkapi data berikut: ${missing.join(', ')}`, type: 'error' });
      return;
    }
    setApproving(item);
  };

  const submitApproval = async (asBranch: NewBranchPayload | null) => {
    if (!approving) return;
    try {
      await apiRequest(`/hrm/attendance-location-requests/${approving.id}`, {
        method: 'PUT', body: JSON.stringify({ status: 'approved', ...(asBranch ? { as_branch: asBranch } : {}) }),
      });
    } catch (err) {
      // Pengajuannya mungkin sudah diputuskan orang lain; pesan server tetap tampil di dialog.
      fetchRequests();
      throw err;
    }
    setApproving(null);
    setToast({ message: asBranch ? `Cabang ${asBranch.name} berhasil dibuat!` : 'Request disetujui & lokasi ditambahkan!', type: 'success' });
    fetchPoints(); fetchRequests();
  };

  const openReject = (id: string) => {
    setRejectId(id);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) { setToast({ message: 'Keterangan penolakan wajib diisi!', type: 'error' }); return; }
    try {
      await apiRequest(`/hrm/attendance-location-requests/${rejectId}`, { method: 'PUT', body: JSON.stringify({ status: 'rejected', rejection_reason: rejectReason.trim() }) });
      setToast({ message: 'Request ditolak.', type: 'success' });
      setShowRejectModal(false);
      setRejectId(null);
      setRejectReason('');
      fetchRequests();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal', type: 'error' });
      if (String(err.message || '').includes('404')) { fetchRequests(); }
    }
  };

  const handleDelete = (id: string) => {
    const item = requests.find(r => r.id === id);
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Request Titik Absensi',
      message: `Apakah Anda yakin ingin menghapus request lokasi "${item?.nama_lokasi || 'ini'}"? Tindakan ini tidak dapat dibatalkan.`,
      confirmText: 'Hapus',
      type: 'danger',
      onConfirm: async () => {
        try {
          await apiRequest(`/hrm/attendance-location-requests/${id}`, { method: 'DELETE' });
          setToast({ message: 'Data berhasil dihapus!', type: 'success' });
          setSelectedIds(prev => { const n = new Set(prev); n.delete(id); return n; });
          setConfirmModal(null);
          fetchRequests();
        } catch (err: any) {
          setToast({ message: err.message || 'Gagal menghapus', type: 'error' });
          if (String(err.message || '').includes('404')) { fetchRequests(); }
          setConfirmModal(null);
        }
      }
    });
  };

  const handleDeletePoint = (point: AttendancePoint) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Titik Absensi',
      message: `Titik "${point.nama_lokasi || 'Tanpa nama'}" akan dihapus dari daftar titik absensi. Lanjutkan?`,
      confirmText: 'Hapus',
      type: 'danger',
      onConfirm: async () => {
        try {
          await apiRequest(`/hrm/attendance-points/approved/${point.id}`, { method: 'DELETE' });
          setToast({ message: 'Titik absensi berhasil dihapus!', type: 'success' });
        } catch (err) {
          setToast({ message: apiErrorMessage(err, 'Gagal menghapus titik absensi.'), type: 'error' });
        }
        setConfirmModal(null);
        fetchPoints();
      },
    });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const togglePageSelection = () => {
    setSelectedIds(previous => {
      const next = new Set(previous);
      for (const request of pageRequests) {
        if (allPageRequestsSelected) next.delete(request.id);
        else next.add(request.id);
      }
      return next;
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setConfirmModal({
      isOpen: true,
      title: `Hapus ${selectedIds.size} Data Terpilih`,
      message: `Apakah Anda yakin ingin menghapus ${selectedIds.size} request yang dipilih? Tindakan ini bersifat permanen.`,
      confirmText: `Hapus ${selectedIds.size} Data`,
      type: 'danger',
      onConfirm: async () => {
        setBulkDeleting(true);
        try {
          await apiRequest('/hrm/attendance-location-requests/bulk-delete', { method: 'POST', body: JSON.stringify({ ids: Array.from(selectedIds) }) });
          setToast({ message: `${selectedIds.size} data berhasil dihapus!`, type: 'success' });
          setSelectedIds(new Set());
          setConfirmModal(null);
          fetchRequests();
        } catch (err: any) {
          setToast({ message: err.message || 'Gagal', type: 'error' });
          setConfirmModal(null);
        } finally {
          setBulkDeleting(false);
        }
      }
    });
  };

  const query = searchQuery.trim().toLowerCase();
  const matchesSearch = (...values: (string | null)[]) =>
    !query || values.some(value => value?.toLowerCase().includes(query));
  const filteredRequests = requests.filter(request =>
    (!statusFilter || request.status === statusFilter) &&
    matchesSearch(request.nama_lokasi, request.employee_name, request.pic, request.alamat));
  const filteredPoints = points.filter(point =>
    matchesSearch(point.nama_lokasi, point.cabang_name, point.pic, point.alamat));
  const showingRequests = activeTab === 'request';
  const listLoading = showingRequests ? loading : pointsLoading;
  const listError = showingRequests ? error : pointsError;
  const totalRows = showingRequests ? filteredRequests.length : filteredPoints.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  if (page !== currentPage) setPage(currentPage);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageEnd = Math.min(pageStart + PAGE_SIZE, totalRows);
  const pageRequests = filteredRequests.slice(pageStart, pageEnd);
  const pagePoints = filteredPoints.slice(pageStart, pageEnd);
  const canSelectRequests = showingRequests && canDelete;
  const allPageRequestsSelected = pageRequests.length > 0 && pageRequests.every(request => selectedIds.has(request.id));
  const somePageRequestsSelected = pageRequests.some(request => selectedIds.has(request.id));
  const branchPoint = editPoint?.kind === 'branch';
  const pendingCount = requests.filter(r => r.status === 'pending').length;

  useEffect(() => {
    if (tableScrollRef.current) tableScrollRef.current.scrollTop = 0;
  }, [activeTab, currentPage, searchQuery, statusFilter]);

  const resetListPosition = () => {
    setPage(1);
    setSelectedIds(new Set());
  };

  // Pengajuan dari HP karyawan mengubah badge lewat push; daftar di layar ini ikut dimuat ulang.
  const pushedCount = badgeCounts['/hrm/absensi/titik-absensi'];
  useEffect(() => {
    if (!loading && pushedCount !== undefined && pushedCount !== pendingCount) fetchRequests(true);
  }, [pushedCount]);

  return (
    <div className="erp-page">
      <div className="erp-topbar" style={{ height: 'auto', minHeight: 56, padding: '8px 24px', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <h1 className="erp-topbar-title">Titik Absensi</h1>
          <p className="erp-topbar-sub">Kelola titik lokasi absensi karyawan</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {selectedIds.size > 0 && canDelete && (
            <button type="button" className="erp-btn erp-btn-sm erp-btn-danger" onClick={handleBulkDelete} disabled={bulkDeleting || loading || !!error}>
              {bulkDeleting ? <Loader2 size={12} className="erp-spin" /> : <Trash2 size={12} />}Hapus {selectedIds.size} Terpilih
            </button>
          )}
          <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" disabled={listLoading}
            onClick={() => { if (showingRequests) fetchRequests(); else fetchPoints(); }}>
            <RefreshCw size={12} aria-hidden="true" />Refresh
          </button>
          {canCreate && (
            <button type="button" className="erp-btn erp-btn-sm erp-btn-primary" onClick={openCreate}><Plus size={13} aria-hidden="true" />Buat Request</button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="erp-attendance-tabs">
        {TABS.map(([tab, label]) => (
          <button key={tab} type="button" aria-pressed={activeTab === tab}
            onClick={() => { if (tab !== activeTab) { setActiveTab(tab); resetListPosition(); } }}>
            {label}{tab === 'points' && points.length > 0 ? ` (${points.length})` : ''}
            {tab === 'request' && pendingCount > 0 && (
              <span data-keep-color="true" title={`${pendingCount} request menunggu persetujuan`}
                style={{ background: '#ef4444', color: '#ffffff', fontSize: 10, fontWeight: 700, lineHeight: '16px', minWidth: 18, padding: '1px 6px', borderRadius: 10, marginLeft: 6, display: 'inline-block', textAlign: 'center' }}>
                {pendingCount > 99 ? '99+' : pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <aside style={{ width: 224, background: 'var(--surface)', borderRight: '1px solid var(--border)', padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flexShrink: 0, overflowY: 'auto' }}>
          <div className="erp-card-label"><FileText size={12} aria-hidden="true" />Filter</div>
          <label className="erp-field">
            <span className="erp-label">Cari</span>
            <input type="search" className="erp-input" placeholder="Nama lokasi / PIC..." value={searchQuery}
              onChange={event => { setSearchQuery(event.target.value); resetListPosition(); }} />
          </label>
          {showingRequests && (
            <label className="erp-field">
              <span className="erp-label">Status</span>
              <select className="erp-select" value={statusFilter}
                onChange={event => { setStatusFilter(event.target.value); resetListPosition(); }}>
                <option value="">Semua Status</option>
                <option value="pending">Menunggu</option>
                <option value="approved">Disetujui</option>
                <option value="rejected">Ditolak</option>
              </select>
            </label>
          )}
          <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary"
            onClick={() => { setSearchQuery(''); setStatusFilter(''); resetListPosition(); }}>
            <RefreshCw size={12} aria-hidden="true" />Reset Filter
          </button>
        </aside>

        <section className="erp-card" aria-label={showingRequests ? 'Daftar request titik absensi' : 'Daftar semua titik absensi'}
          style={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', margin: 12 }}>
          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
            <LoadingOverlay loading={listLoading} text="Memuat data..." />
            <div ref={tableScrollRef} style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
              <table className="erp-table erp-table-compact" style={{ minWidth: 650 }}>
                <thead>
                  <tr>
                    {canSelectRequests && (
                      <th scope="col" style={{ width: 36 }}>
                        <input type="checkbox" aria-label="Pilih semua request di halaman ini"
                          checked={allPageRequestsSelected} disabled={listLoading || !!listError || !pageRequests.length}
                          ref={input => { if (input) input.indeterminate = somePageRequestsSelected && !allPageRequestsSelected; }}
                          onChange={togglePageSelection} />
                      </th>
                    )}
                    <th scope="col">Lokasi</th>
                    <th scope="col">Koordinat</th>
                    <th scope="col">{showingRequests ? 'Status' : 'Jenis Titik'}</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {!listLoading && (listError || totalRows === 0) ? (
                    <tr>
                      <td colSpan={canSelectRequests ? 5 : 4}>
                        <div className="erp-empty" role={listError ? 'alert' : undefined} style={{ minHeight: 160, textAlign: 'center' }}>
                          <MapPin size={32} aria-hidden="true" />
                          <p>{listError || (
                            showingRequests
                              ? (query || statusFilter ? 'Tidak ada request yang cocok dengan filter.' : 'Belum ada request titik absensi.')
                              : (query ? 'Tidak ada titik yang cocok dengan pencarian.' : 'Belum ada titik absensi.')
                          )}</p>
                        </div>
                      </td>
                    </tr>
                  ) : showingRequests ? pageRequests.map(request => {
                    const status = STATUS_CONFIG[request.status] || STATUS_CONFIG.pending;
                    const name = request.nama_lokasi || request.employee_name || 'Tanpa nama';
                    return (
                      <tr key={request.id} style={{ backgroundColor: selectedIds.has(request.id) ? 'var(--brand-light)' : undefined }}>
                        {canSelectRequests && (
                          <td><input type="checkbox" aria-label={`Pilih request ${name}`} checked={selectedIds.has(request.id)}
                            onChange={() => toggleSelect(request.id)} /></td>
                        )}
                        <td style={{ overflowWrap: 'anywhere' }}>
                          <strong>{name}</strong>
                          {request.pic && <div style={{ color: 'var(--text-sub)' }}>PIC: {request.pic}</div>}
                          {request.alamat && <div style={{ color: 'var(--text-sub)' }}>{request.alamat}</div>}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {request.lat != null && request.long != null ? `${request.lat.toFixed(6)}, ${request.long.toFixed(6)}` : 'Belum ada koordinat'}
                          {request.timezone && <div style={{ color: 'var(--text-sub)' }}>{request.timezone}</div>}
                        </td>
                        <td style={{ overflowWrap: 'anywhere' }}>
                          <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 800, whiteSpace: 'nowrap', background: status.bg, color: status.color, border: `1px solid ${status.border}` }}>{status.label}</span>
                          {request.rejection_reason && <div style={{ marginTop: 4 }}>Alasan ditolak: {request.rejection_reason}</div>}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4, whiteSpace: 'nowrap' }}>
                            <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" onClick={() => openView(request)}>Detail</button>
                            {canUpdate && request.status === 'pending' && (
                              <>
                                <button type="button" className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-success" title="Setujui request" aria-label="Setujui request" onClick={() => handleApprove(request.id)}><Check size={14} /></button>
                                <button type="button" className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-danger" title="Tolak request" aria-label="Tolak request" onClick={() => openReject(request.id)}><X size={14} /></button>
                              </>
                            )}
                            {canDelete && (
                              <button type="button" className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-danger" title="Hapus request" aria-label="Hapus request" onClick={() => handleDelete(request.id)}><Trash2 size={14} /></button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  }) : pagePoints.map(point => (
                    <tr key={`${point.kind}-${point.id}`}>
                      <td style={{ overflowWrap: 'anywhere' }}>
                        <strong>{point.nama_lokasi || 'Tanpa nama'}</strong>
                        {point.kind === 'approved' && point.cabang_name && <div style={{ color: 'var(--text-sub)' }}>{point.cabang_name}</div>}
                        {point.pic && <div style={{ color: 'var(--text-sub)' }}>PIC: {point.pic}</div>}
                        {point.alamat && <div style={{ color: 'var(--text-sub)' }}>{point.alamat}</div>}
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {point.lat != null && point.long != null ? `${point.lat.toFixed(6)}, ${point.long.toFixed(6)}` : 'Belum ada koordinat'}
                        {point.timezone && <div style={{ color: 'var(--text-sub)' }}>{point.timezone}</div>}
                      </td>
                      <td title={point.kind === 'branch' ? 'Koordinat dari data cabang aktif' : undefined}>
                        {point.kind === 'branch' ? 'Titik cabang' : 'Titik tambahan'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, whiteSpace: 'nowrap' }}>
                          {canEditPoint(point) && (
                            <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" onClick={() => openPoint(point)}><Pencil size={12} aria-hidden="true" />Edit</button>
                          )}
                          {canDelete && point.kind === 'approved' && (
                            <button type="button" className="erp-btn-icon erp-btn-icon-sm erp-btn-icon-danger" title="Hapus titik absensi" aria-label="Hapus titik absensi" onClick={() => handleDeletePoint(point)}><Trash2 size={14} /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <footer className="erp-card-footer" style={{ flexShrink: 0, flexWrap: 'wrap', gap: 8, fontSize: 12 }}>
            <span aria-live="polite">
              {listLoading ? 'Memuat data…' : listError ? 'Data gagal dimuat' : totalRows === 0 ? '0 data' : `${fmt(pageStart + 1)}–${fmt(pageEnd)} dari ${fmt(totalRows)} data`}
            </span>
            <nav aria-label="Paginasi titik absensi" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" aria-label="Halaman sebelumnya"
                disabled={listLoading || !!listError || currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <span aria-live="polite">Halaman {fmt(currentPage)} / {fmt(totalPages)}</span>
              <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" aria-label="Halaman berikutnya"
                disabled={listLoading || !!listError || currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </nav>
          </footer>
        </section>
      </div>

      {showDrawer && createPortal(
        <div className="erp-drawer-overlay">
          <div className="erp-drawer erp-drawer-90" role="dialog" aria-modal="true" aria-labelledby="attendance-location-drawer-title">
            <div className="erp-drawer-header" style={{ padding: '10px 20px', flexShrink: 0 }}>
              <h3 id="attendance-location-drawer-title" style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{editPoint ? 'Edit Titik Absensi' : viewItem ? 'Detail Titik Absensi' : 'Buat Request Titik Absensi'}</h3>
              <button type="button" className="erp-drawer-close" aria-label="Tutup" onClick={() => setShowDrawer(false)}><X size={20} /></button>
            </div>

            <div className="erp-drawer-body" style={{ padding: 0, overflow: 'auto', display: 'flex' }}>
              {/* LEFT: MAP — 60% */}
              <div style={{ width: '60%', borderRight: '1px solid var(--border)', minWidth: 0, flexShrink: 0 }}>
                <MapPicker
                  lat={form.lat ? Number(form.lat) : NaN}
                  lng={form.long ? Number(form.long) : NaN}
                  onMove={handleMapMove}
                />
              </div>

              {/* RIGHT: FORM — 40% */}
              <div style={{ width: '40%', padding: 20, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', minWidth: 0 }}>
                {branchPoint && (
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-sub)' }}>Ini titik cabang: yang berubah di sini hanya koordinat dan timezone. Nama dan alamatnya diubah di Pengaturan Cabang.</p>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Nama Gudang / Lokasi</label>
                  <input className="erp-input" value={form.nama_lokasi} disabled={branchPoint} onChange={e => setForm({ ...form, nama_lokasi: e.target.value })} placeholder="Cth: Gudang Mitra Maklom PB" />
                </div>

                {!branchPoint && placementFields(placementLists, { organisasi: form.id_organisasi, wilayah: form.id_wilayah, cabang: form.id_cabang, gudang: '' })
                  .filter(field => field.level !== 'gudang' && (!editPoint || field.level === 'cabang'))
                  .map(field => (
                    <div className="erp-field" key={field.level}>
                      <label className="erp-label">{field.label}</label>
                      <select className="erp-select" value={field.value} onChange={e => {
                        const next = field.pick(e.target.value);
                        const branch = placementLists.cabang.find(item => String(item.id) === next.cabang);
                        setForm({
                          ...form, id_organisasi: next.organisasi, id_wilayah: next.wilayah, id_cabang: next.cabang,
                          timezone: form.timezone || branch?.timezone || '',
                        });
                      }}>
                        <option value="">Pilih {field.label}</option>
                        {field.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                  ))}

                {!branchPoint && <>
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, fontSize: 10, fontWeight: 800, color: 'var(--text-title)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Informasi Kontak</div>

                  <div style={{ display: 'flex', gap: 12 }}>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>PIC (Penanggung Jawab)</label>
                      <input className="erp-input" value={form.pic} onChange={e => setForm({ ...form, pic: e.target.value })} placeholder="Nama PIC" />
                    </div>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>No. Telp / WA</label>
                      <input className="erp-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="0812xxxx" />
                    </div>
                  </div>
                </>}

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, fontSize: 10, fontWeight: 800, color: 'var(--text-title)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Lokasi Gudang</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Alamat</label>
                  <textarea className="erp-input" style={{ minHeight: 60, resize: 'vertical' }} value={form.alamat} disabled={branchPoint} onChange={e => setForm({ ...form, alamat: e.target.value })} placeholder="Alamat otomatis dari peta..." />
                  {geoLoading && <span style={{ fontSize: 10, color: 'var(--brand)' }}>Mendeteksi alamat...</span>}
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Latitude</label>
                    <input className="erp-input" value={form.lat} disabled placeholder="-4.144169" />
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Longitude</label>
                    <input className="erp-input" value={form.long} disabled placeholder="121.907896" />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Timezone</label>
                    <select className="erp-select" aria-label="Timezone" value={form.timezone} onChange={e => setForm({ ...form, timezone: e.target.value })}>
                      <option value="">Pilih timezone</option>
                      {INDONESIA_TIMEZONES.map(zone => <option key={zone.value} value={zone.value}>{zone.label}</option>)}
                      {form.timezone && !INDONESIA_TIMEZONES.some(zone => zone.value === form.timezone) && <option value={form.timezone}>{form.timezone}</option>}
                    </select>
                  </div>
                  {!editPoint && (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Radius (meter)</label>
                      <input className="erp-input" type="number" value={form.radius} onChange={e => setForm({ ...form, radius: e.target.value })} placeholder="20" />
                    </div>
                  )}
                </div>

                {!branchPoint && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Keterangan</label>
                    <textarea className="erp-input" style={{ minHeight: 60, resize: 'vertical' }} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Keterangan tambahan..." />
                  </div>
                )}
              </div>
            </div>

            <div className="erp-drawer-footer" style={{ padding: '12px 20px', gap: 10, flexShrink: 0 }}>
              <span style={{ marginRight: 'auto', alignSelf: 'center', fontSize: 11, color: 'var(--text-sub)' }}>Klik pada peta atau geser marker untuk memilih lokasi.</span>
              <button className="erp-btn" onClick={() => setShowDrawer(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <><Loader2 size={13} className="erp-spin" />Menyimpan...</> : 'Simpan'}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {approving && (
        <PointBranchDialog
          mode="approve"
          place={{ ...approving, cabang_name: placementLists.cabang.find(item => String(item.id) === String(approving.id_cabang))?.name }}
          onClose={() => setApproving(null)}
          onSubmit={submitApproval}
        />
      )}

      {showRejectModal && typeof document !== 'undefined' && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }} onClick={() => setShowRejectModal(false)}>
          <div style={{ background: 'white', borderRadius: 16, width: 420, maxHeight: '80vh', overflow: 'auto', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Tolak Request</h3>
              <button onClick={() => setShowRejectModal(false)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, width: 28, height: 28, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#64748b' }}>×</button>
            </div>
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Keterangan Penolakan *</label>
                <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={4} placeholder="Wajib diisi: alasan penolakan..." style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, color: '#1e293b', outline: 'none', resize: 'none' }} />
              </div>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={() => setShowRejectModal(false)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: '#475569', cursor: 'pointer' }}>Batal</button>
              <button onClick={handleReject} style={{ background: '#ef4444', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: 'white', cursor: 'pointer' }}>Tolak Request</button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL */}
      {confirmModal && confirmModal.isOpen && typeof document !== 'undefined' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15,23,42,0.5)',
            backdropFilter: 'blur(4px)',
          }}
          onClick={() => setConfirmModal(null)}
        >
          <div
            style={{
              background: 'white',
              borderRadius: 16,
              width: 440,
              maxWidth: '92vw',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '22px 24px 16px 24px', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  background:
                    confirmModal.type === 'danger'
                      ? '#fee2e2'
                      : confirmModal.type === 'success'
                      ? '#dcfce7'
                      : '#e0e7ff',
                  color:
                    confirmModal.type === 'danger'
                      ? '#dc2626'
                      : confirmModal.type === 'success'
                      ? '#16a34a'
                      : '#4f46e5',
                }}
              >
                {confirmModal.type === 'danger' ? (
                  <AlertTriangle size={22} />
                ) : confirmModal.type === 'success' ? (
                  <CheckCircle2 size={22} />
                ) : (
                  <AlertCircle size={22} />
                )}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
                  {confirmModal.title}
                </h3>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>
                  {confirmModal.message}
                </p>
                {confirmModal.type === 'danger' && (
                  <p style={{ margin: '8px 0 0', fontSize: 11, color: '#ef4444', fontWeight: 600 }}>
                    Tindakan ini bersifat permanen dan tidak dapat dibatalkan.
                  </p>
                )}
              </div>
            </div>

            <div
              style={{
                padding: '14px 24px',
                background: '#f8fafc',
                borderTop: '1px solid #f1f5f9',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
              }}
            >
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#475569',
                  background: 'white',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer',
                }}
              >
                {confirmModal.cancelText || 'Batal'}
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                disabled={confirmModal.loading || bulkDeleting}
                style={{
                  padding: '8px 18px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  color: 'white',
                  border: 'none',
                  background:
                    confirmModal.type === 'danger'
                      ? '#ef4444'
                      : confirmModal.type === 'success'
                      ? '#16a34a'
                      : '#2563eb',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {confirmModal.loading || bulkDeleting ? <Loader2 size={13} className="erp-spin" /> : null}
                {confirmModal.confirmText || 'Konfirmasi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && createPortal(
        <div role={toast.type === 'error' ? 'alert' : 'status'} style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 10001 }}>
          <div style={{
            padding: '14px 20px',
            borderRadius: 8,
            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
            fontSize: 14,
            fontWeight: 500,
            minWidth: 300,
            background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2',
            color: toast.type === 'success' ? '#166534' : '#991b1b',
            borderLeft: `4px solid ${toast.type === 'success' ? '#10b981' : '#ef4444'}`,
          }}>
            {toast.message}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
