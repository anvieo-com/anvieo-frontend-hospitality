'use client';
import LoadingOverlay from "@/components/LoadingOverlay";
import { useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest } from '@/lib/api';
import Select from 'react-select';
import {
  Plus, Search, Loader2, MapPin, X, Check, RefreshCw, FileText,
  Trash2, User, Navigation, Building2, Phone, Clock, Globe,
  AlertTriangle, CheckCircle2, AlertCircle
} from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';
import { MAP_TILE_URL, MAP_ATTRIBUTION, MAP_MARKER_ASSETS } from '@/lib/localAssets';

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  pending: { color: '#854d0e', bg: '#fef9c3', border: '#fde68a', label: 'Menunggu' },
  approved: { color: '#166534', bg: '#dcfce7', border: '#bbf7d0', label: 'Disetujui' },
  rejected: { color: '#991b1b', bg: '#fee2e2', border: '#fca5a5', label: 'Ditolak' },
};

const DEFAULT_CENTER: [number, number] = [-2.5, 118.0];

function MapPicker({ lat, lng, onMove }: { lat: number; lng: number; onMove: (lat: number, lng: number) => void }) {
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current || leafletRef.current) return;
    let cancelled = false;
    (async () => {
      const L = await import('leaflet');
      if (cancelled) return;
      await import('leaflet/dist/leaflet.css');
      if (cancelled || !containerRef.current) return;
      leafletRef.current = L;

      const map = L.map(containerRef.current!).setView([lat || DEFAULT_CENTER[0], lng || DEFAULT_CENTER[1]], lat ? 15 : 5);
      L.tileLayer(MAP_TILE_URL, {
        attribution: MAP_ATTRIBUTION,
      }).addTo(map);

      const icon = L.icon({
        ...MAP_MARKER_ASSETS,
        iconSize: [25, 41], iconAnchor: [12, 41],
      });

      const marker = L.marker([lat || DEFAULT_CENTER[0], lng || DEFAULT_CENTER[1]], { draggable: true, icon }).addTo(map);
      marker.on('dragend', () => {
        const p = marker.getLatLng();
        onMove(p.lat, p.lng);
      });

      map.on('click', (e: any) => {
        marker.setLatLng(e.latlng);
        onMove(e.latlng.lat, e.latlng.lng);
      });

      mapRef.current = map;
      markerRef.current = marker;
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      leafletRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (markerRef.current && lat && lng) {
      markerRef.current.setLatLng([lat, lng]);
    }
  }, [lat, lng]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%', minHeight: 400, borderRadius: 8, zIndex: 1 }} />;
}

export default function TitikAbsensiPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hrm/absensi/titik-absensi');
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'request' | 'history'>('request');
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [viewItem, setViewItem] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showRejectModal, setShowRejectModal] = useState(false);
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

  const [masters, setMasters] = useState({ organisasi: [], wilayah: [], cabang: [] });

  const [form, setForm] = useState({
    nama_lokasi: '', id_organisasi: '', id_wilayah: '', id_cabang: '',
    pic: '', phone: '', alamat: '', lat: '', long: '', timezone: '', reason: '', radius: '100',
  });

  const fetchRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest('/hrm/attendance-location-requests');
      setRequests(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data');
    } finally { setLoading(false); }
  };

  const fetchMasters = async () => {
    try {
      const [orgRes, wilRes, cabRes] = await Promise.all([
        apiRequest('/hrm/masters/organisasi').catch(() => []),
        apiRequest('/hrm/masters/wilayah').catch(() => []),
        apiRequest('/hrm/masters/cabang').catch(() => []),
      ]);
      setMasters({ organisasi: orgRes || [], wilayah: wilRes || [], cabang: cabRes || [] });
    } catch {}
  };

  useEffect(() => { fetchRequests(); fetchMasters(); fetchHistory(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const fetchHistory = async () => {
    try {
      const data = await apiRequest('/hrm/attendance-location-history').catch(() => []);
      setHistory(Array.isArray(data) ? data : []);
    } catch { setHistory([]); }
  };

  const reverseGeocode = async (lat: number, lng: number) => {
    setGeoLoading(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
        headers: { 'Accept-Language': 'id' }
      });
      const data = await res.json();
      if (data.display_name) {
        setForm(f => ({ ...f, alamat: data.display_name }));
      }
      if (data.timezone) {
        setForm(f => ({ ...f, timezone: data.timezone }));
      } else {
        try {
          const tzRes = await fetch(`https://timeapi.io/api/TimeZone/coordinate?latitude=${lat}&longitude=${lng}`);
          const tzData = await tzRes.json();
          if (tzData.timeZone) setForm(f => ({ ...f, timezone: tzData.timeZone }));
        } catch {}
      }
    } catch {} finally { setGeoLoading(false); }
  };

  const handleMapMove = (lat: number, lng: number) => {
    setForm(f => ({ ...f, lat: lat.toFixed(6), long: lng.toFixed(6) }));
    reverseGeocode(lat, lng);
  };

  const openCreate = () => {
    setForm({
      nama_lokasi: '', id_organisasi: '', id_wilayah: '', id_cabang: '',
      pic: '', phone: '', alamat: '', lat: '', long: '', timezone: '', reason: '', radius: '100',
    });
    setViewItem(null);
    setShowDrawer(true);
  };

  const openView = async (item: any) => {
    setForm({
      nama_lokasi: item.nama_lokasi || '', id_organisasi: item.id_organisasi?.toString() || '',
      id_wilayah: item.id_wilayah?.toString() || '', id_cabang: item.id_cabang?.toString() || '',
      pic: item.pic || '', phone: item.phone || '', alamat: item.alamat || '',
      lat: item.lat?.toString() || '', long: item.long?.toString() || '',
      timezone: item.timezone || '', reason: item.reason || '', radius: item.radius?.toString() || '100',
    });
    setViewItem(item);
    setShowDrawer(true);
    if (masters.organisasi.length === 0) await fetchMasters();
  };

  const handleSave = async () => {
    if (!form.lat || !form.long) { setToast({ message: 'Lat/Long wajib diisi!', type: 'error' }); return; }
    setSaving(true);
    try {
      const payload: any = {
        lat: parseFloat(form.lat), long: parseFloat(form.long),
        radius: form.radius ? parseFloat(form.radius) : null,
        reason: form.reason || null, nama_lokasi: form.nama_lokasi || null,
        alamat: form.alamat || null, pic: form.pic || null, phone: form.phone || null,
        timezone: form.timezone || null,
        id_organisasi: form.id_organisasi ? parseInt(form.id_organisasi) : null,
        id_wilayah: form.id_wilayah ? parseInt(form.id_wilayah) : null,
        id_cabang: form.id_cabang ? parseInt(form.id_cabang) : null,
      };
      if (!viewItem) {
        try {
          const empRes = await apiRequest('/hrm/employees/me');
          if (empRes?.id) payload.employee_id = empRes.id;
        } catch {}
        if (!payload.employee_id) {
          const empList = await apiRequest('/hrm/employees?limit=1');
          if (empList?.items?.[0]?.id) payload.employee_id = empList.items[0].id;
        }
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
      setToast({ message: err.message || 'Gagal menyimpan', type: 'error' });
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
    if (!item.id_wilayah) missing.push('Wilayah');
    if (!item.id_cabang) missing.push('Cabang');
    if (missing.length > 0) {
      setToast({ message: `Lengkapi data berikut: ${missing.join(', ')}`, type: 'error' });
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: 'Setujui Titik Absensi',
      message: `Apakah Anda yakin ingin menyetujui request lokasi "${item.nama_lokasi || 'ini'}"? Lokasi akan otomatis ditambahkan ke daftar master gudang / titik absensi.`,
      confirmText: 'Setujui Request',
      type: 'success',
      onConfirm: async () => {
        try {
          await apiRequest(`/hrm/attendance-location-requests/${id}`, { method: 'PUT', body: JSON.stringify({ status: 'approved' }) });
          setToast({ message: 'Request disetujui & lokasi ditambahkan!', type: 'success' });
          setConfirmModal(null);
          fetchRequests(); fetchHistory();
        } catch (err: any) {
          setToast({ message: err.message || 'Gagal menyetujui', type: 'error' });
          if (String(err.message || '').includes('404')) { fetchRequests(); fetchHistory(); }
          setConfirmModal(null);
        }
      }
    });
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
      fetchRequests(); fetchHistory();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal', type: 'error' });
      if (String(err.message || '').includes('404')) { fetchRequests(); fetchHistory(); }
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

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const toggleSelectAll = () => {
    const source = activeTab === 'request' ? filtered : history;
    if (selectedIds.size === source.length) { setSelectedIds(new Set()); }
    else { setSelectedIds(new Set(source.map((r: any) => r.id))); }
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setConfirmModal({
      isOpen: true,
      title: `Hapus ${selectedIds.size} Data Terpilih`,
      message: `Apakah Anda yakin ingin menghapus ${selectedIds.size} data yang dipilih dari tab ${activeTab === 'request' ? 'Request' : 'History'}? Tindakan ini bersifat permanen.`,
      confirmText: `Hapus ${selectedIds.size} Data`,
      type: 'danger',
      onConfirm: async () => {
        setBulkDeleting(true);
        try {
          const endpoint = activeTab === 'request' ? '/hrm/attendance-location-requests/bulk-delete' : '/hrm/attendance-location-history/bulk-delete';
          await apiRequest(endpoint, { method: 'POST', body: JSON.stringify({ ids: Array.from(selectedIds) }) });
          setToast({ message: `${selectedIds.size} data berhasil dihapus!`, type: 'success' });
          setSelectedIds(new Set());
          setConfirmModal(null);
          if (activeTab === 'request') fetchRequests(); else fetchHistory();
        } catch (err: any) {
          setToast({ message: err.message || 'Gagal', type: 'error' });
          setConfirmModal(null);
        } finally {
          setBulkDeleting(false);
        }
      }
    });
  };

  const filtered = requests.filter(r => {
    const q = searchQuery.toLowerCase();
    const matchSearch = !searchQuery || r.nama_lokasi?.toLowerCase().includes(q) || r.employee_name?.toLowerCase().includes(q) || r.pic?.toLowerCase().includes(q) || r.alamat?.toLowerCase().includes(q);
    const matchStatus = !statusFilter || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const formatDateTime = (d?: string) => d ? new Date(d).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

  const orgOptions = masters.organisasi.map((o: any) => ({ value: o.id, label: o.name }));
  const selectedOrg = masters.organisasi.find((o: any) => String(o.id) === String(form.id_organisasi)) as any;
  const selectedWil = masters.wilayah.find((w: any) => String(w.id) === String(form.id_wilayah)) as any;

  const wilOptions = masters.wilayah
    .filter((w: any) => {
      if (!form.id_organisasi) return true;
      return selectedOrg && w.jenis_bisnis === selectedOrg.name;
    })
    .map((w: any) => ({ value: w.id, label: w.name }));

  const cabOptions = masters.cabang
    .filter((c: any) => {
      if (!form.id_wilayah) return true;
      return selectedWil && c.id_prov === selectedWil.id_prov && c.jenis_bisnis === selectedWil.jenis_bisnis;
    })
    .map((c: any) => ({ value: c.id, label: c.name }));

  const ensureOption = (options: any[], value: string) => {
    if (!value) return options;
    if (options.some(o => String(o.value) === String(value))) return options;
    const master = [...masters.organisasi, ...masters.wilayah, ...masters.cabang].find((m: any) => String(m.id) === String(value)) as any;
    return [{ value: Number(value), label: master?.name || `ID: ${value}` }, ...options];
  };

  const finalOrgOptions = ensureOption(orgOptions, form.id_organisasi);
  const finalWilOptions = ensureOption(wilOptions, form.id_wilayah);
  const finalCabOptions = ensureOption(cabOptions, form.id_cabang);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 48px)', overflow: 'hidden', background: 'white' }}>
      <div style={{ background: 'white', padding: '10px 28px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>Request Titik Absensi</h1>
          <p style={{ color: '#64748b', margin: '2px 0 0', fontSize: 11 }}>Kelola titik lokasi absensi karyawan</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {selectedIds.size > 0 && canDelete && (
            <button onClick={handleBulkDelete} disabled={bulkDeleting} style={{ background: '#ef4444', border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 700, color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
              {bulkDeleting ? <Loader2 size={12} className="erp-spin" /> : <Trash2 size={12} />}Hapus {selectedIds.size} Terpilih
            </button>
          )}
          <button onClick={() => { fetchRequests(); fetchHistory(); }} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 12px', fontSize: 11, fontWeight: 700, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}><RefreshCw size={12} />Refresh</button>
          {canCreate && (
            <button onClick={openCreate} style={{ background: '#2563eb', border: 'none', borderRadius: 8, padding: '7px 14px', fontSize: 11, fontWeight: 700, color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}><Plus size={13} />Buat Request</button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background: 'white', padding: '0 28px', borderBottom: '1px solid #e2e8f0', display: 'flex', gap: 4, flexShrink: 0 }}>
        {(['request', 'history'] as const).map(tab => (
          <button key={tab} onClick={() => { setActiveTab(tab); setSelectedIds(new Set()); }}
            style={{ padding: '8px 14px', fontSize: 12, fontWeight: 600, border: 'none', background: 'none',
              borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent',
              color: activeTab === tab ? '#2563eb' : '#64748b', cursor: 'pointer', transition: 'all 0.15s', marginBottom: -1 }}>
            {tab === 'request' ? 'Request' : 'History'}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div style={{ width: 240, background: '#f8fafc', borderRight: '1px solid #e2e8f0', padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flexShrink: 0, overflowY: 'auto' }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 5 }}><FileText size={12} />Filter</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Cari</span>
            <div style={{ display: 'flex', alignItems: 'center', background: 'white', border: '1px solid #cbd5e1', padding: '6px 10px', borderRadius: 6, gap: 6 }}>
              <Search size={14} style={{ color: '#64748b' }} />
              <input type="text" placeholder="Nama lokasi / PIC..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ background: 'transparent', border: 'none', fontSize: 12, outline: 'none', width: '100%', color: '#1e293b' }} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Status</span>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, background: 'white', color: '#1e293b', outline: 'none', cursor: 'pointer' }}>
              <option value="">Semua Status</option>
              <option value="pending">Menunggu</option>
              <option value="approved">Disetujui</option>
              <option value="rejected">Ditolak</option>
            </select>
          </div>
          <button onClick={() => { setSearchQuery(''); setStatusFilter(''); }} style={{ marginTop: 8, background: 'white', border: '1px solid #cbd5e1', padding: 7, borderRadius: 6, fontWeight: 600, fontSize: 11, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}><RefreshCw size={11} />Reset Filter</button>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#f8fafc' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', position: 'relative' }}>
            {loading ? (
                <LoadingOverlay loading text="Memuat data..." />
              ) : activeTab === 'request' ? (
              filtered.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <MapPin size={40} /><h3 style={{ color: '#1e293b', fontSize: 14, fontWeight: 800, margin: '10px 0 4px' }}>Belum Ada Request</h3><p style={{ fontSize: 12 }}>Belum ada permintaan titik absensi.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
                    <input type="checkbox" checked={selectedIds.size === filtered.length && filtered.length > 0} onChange={toggleSelectAll} style={{ width: 14, height: 14, cursor: 'pointer' }} />
                    <span style={{ fontSize: 11, color: '#64748b' }}>Pilih Semua</span>
                  </div>
                  {filtered.map(req => {
                    const sc = STATUS_CONFIG[req.status] || STATUS_CONFIG.pending;
                    return (
                      <div key={req.id} style={{ background: 'white', border: selectedIds.has(req.id) ? '2px solid #2563eb' : '1px solid #e2e8f0', borderRadius: 12, overflow: 'visible', display: 'flex', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', padding: '0 8px', flexShrink: 0 }}>
                          <input type="checkbox" checked={selectedIds.has(req.id)} onChange={() => toggleSelect(req.id)} style={{ width: 14, height: 14, cursor: 'pointer' }} />
                        </div>
                        <div style={{ width: 4, background: sc.color, flexShrink: 0 }} />
                        <div style={{ flex: 1, padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <MapPin size={16} style={{ color: '#2563eb' }} />
                              <div>
                                <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{req.nama_lokasi || req.employee_name || '-'}</div>
                                {req.pic && <div style={{ fontSize: 11, color: '#64748b' }}>PIC: {req.pic}</div>}
                              </div>
                            </div>
                            <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 800, textTransform: 'uppercase', background: sc.bg, color: sc.color, border: `1px solid ${sc.border}` }}>{sc.label}</span>
                          </div>
                          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 11, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}><Navigation size={12} style={{ color: '#ef4444' }} />{req.lat?.toFixed(6)}, {req.long?.toFixed(6)}</span>
                            {req.alamat && <span style={{ fontSize: 11, color: '#64748b', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.alamat}</span>}
                            {req.timezone && <span style={{ fontSize: 11, color: '#64748b', display: 'flex', alignItems: 'center', gap: 3 }}><Clock size={10} />{req.timezone}</span>}
                          </div>
                          {req.rejection_reason && (
                            <div style={{ fontSize: 11, color: '#991b1b', background: '#fef2f2', padding: '6px 10px', borderRadius: 6, border: '1px solid #fecaca' }}>Alasan ditolak: {req.rejection_reason}</div>
                          )}
                          <div style={{ display: 'flex', gap: 6, borderTop: '1px solid #f1f5f9', paddingTop: 8 }}>
                            {canUpdate && req.status === 'pending' && (
                              <>
                                <button onClick={() => handleApprove(req.id)} style={{ background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#166534', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}><Check size={10} />Setujui</button>
                                <button onClick={() => openReject(req.id)} style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#991b1b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}><X size={10} />Tolak</button>
                              </>
                            )}
                            <button onClick={() => openView(req)} style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}><MapPin size={10} />Detail</button>
                            {canDelete && (
                              <button onClick={() => handleDelete(req.id)} style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: '4px 10px', fontSize: 10, fontWeight: 700, color: '#dc2626', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3, marginLeft: 'auto' }}><Trash2 size={10} />Hapus</button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              history.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, color: '#94a3b8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <FileText size={40} /><h3 style={{ color: '#1e293b', fontSize: 14, fontWeight: 800, margin: '10px 0 4px' }}>Belum Ada History</h3><p style={{ fontSize: 12 }}>Belum ada riwayat proses request.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
                    <input type="checkbox" checked={selectedIds.size === history.length && history.length > 0} onChange={toggleSelectAll} style={{ width: 14, height: 14, cursor: 'pointer' }} />
                    <span style={{ fontSize: 11, color: '#64748b' }}>Pilih Semua</span>
                  </div>
                  {history.map((h: any) => {
                    const isApproved = h.action === 'approved';
                    return (
                      <div key={h.id} style={{ background: 'white', border: selectedIds.has(h.id) ? '2px solid #2563eb' : '1px solid #e2e8f0', borderRadius: 12, overflow: 'visible', display: 'flex', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', padding: '0 8px', flexShrink: 0 }}>
                          <input type="checkbox" checked={selectedIds.has(h.id)} onChange={() => toggleSelect(h.id)} style={{ width: 14, height: 14, cursor: 'pointer' }} />
                        </div>
                        <div style={{ width: 4, background: isApproved ? '#166534' : '#991b1b', flexShrink: 0 }} />
                        <div style={{ flex: 1, padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>{h.nama_lokasi || h.employee_name || '-'}</div>
                            <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 10, fontWeight: 800, textTransform: 'uppercase', background: isApproved ? '#dcfce7' : '#fee2e2', color: isApproved ? '#166534' : '#991b1b' }}>{isApproved ? 'Disetujui' : 'Ditolak'}</span>
                          </div>
                          {h.rejection_reason && <div style={{ fontSize: 11, color: '#991b1b' }}>Alasan: {h.rejection_reason}</div>}
                          <div style={{ fontSize: 10, color: '#94a3b8' }}>{formatDateTime(h.created_at)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {showDrawer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ width: '80%', background: 'white', height: '100vh', boxShadow: '-8px 0 24px rgba(0,0,0,0.12)', display: 'flex', flexDirection: 'column', animation: 'slideIn 0.25s ease-out' }}>
            <div style={{ padding: '10px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', flexShrink: 0 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{viewItem ? 'Detail Titik Absensi' : 'Buat Request Titik Absensi'}</h3>
              <button onClick={() => setShowDrawer(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}><X size={20} /></button>
            </div>

            <div style={{ flex: 1, overflow: 'auto', display: 'flex' }}>
              {/* LEFT: MAP — 60% */}
              <div style={{ width: '60%', borderRight: '1px solid #e2e8f0', padding: 16, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0, flexShrink: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 5 }}><Globe size={12} />Pilih Lokasi di Peta</div>
                <div style={{ flex: 1, borderRadius: 8, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                  <MapPicker
                    lat={form.lat ? parseFloat(form.lat) : DEFAULT_CENTER[0]}
                    lng={form.long ? parseFloat(form.long) : DEFAULT_CENTER[1]}
                    onMove={handleMapMove}
                  />
                </div>
                <p style={{ fontSize: 10, color: '#94a3b8', margin: 0 }}>Klik pada peta atau geser marker untuk memilih lokasi.</p>
              </div>

              {/* RIGHT: FORM — 40% */}
              <div style={{ width: '40%', padding: 20, display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', minWidth: 0 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Nama Gudang / Lokasi</label>
                  <input className="erp-input" value={form.nama_lokasi} onChange={e => setForm({ ...form, nama_lokasi: e.target.value })} placeholder="Cth: Gudang Mitra Maklom PB" />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Unit Bisnis</label>
                    <Select
                      options={[{ value: '', label: 'Pilih Unit Bisnis' }, ...finalOrgOptions]}
                      value={form.id_organisasi ? finalOrgOptions.find(o => String(o.value) === String(form.id_organisasi)) || null : null}
                      onChange={(opt: any) => setForm({ ...form, id_organisasi: opt?.value?.toString() || '', id_wilayah: '', id_cabang: '' })}
                    isSearchable placeholder="Cari unit bisnis..."
                    menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined} menuPosition="fixed"
                    styles={{ control: (b) => ({ ...b, borderColor: '#cbd5e1', boxShadow: 'none', fontSize: 11, minHeight: '32px', padding: '0 2px' }), singleValue: (b) => ({ ...b, fontSize: 11 }), placeholder: (b) => ({ ...b, fontSize: 11 }), option: (b) => ({ ...b, fontSize: 11, padding: '4px 8px' }), menu: (b) => ({ ...b, fontSize: 11 }), menuPortal: (b) => ({ ...b, zIndex: 99999 }) }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Wilayah</label>
                    <Select
                      options={[{ value: '', label: 'Pilih Wilayah' }, ...finalWilOptions]}
                      value={form.id_wilayah ? finalWilOptions.find(w => String(w.value) === String(form.id_wilayah)) || null : null}
                      onChange={(opt: any) => setForm({ ...form, id_wilayah: opt?.value?.toString() || '', id_cabang: '' })}
                      isSearchable isDisabled={!form.id_organisasi} placeholder="Cari wilayah..."
                      menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined} menuPosition="fixed"
                      styles={{ control: (b) => ({ ...b, borderColor: '#cbd5e1', boxShadow: 'none', fontSize: 11, minHeight: '32px', padding: '0 2px' }), singleValue: (b) => ({ ...b, fontSize: 11 }), placeholder: (b) => ({ ...b, fontSize: 11 }), option: (b) => ({ ...b, fontSize: 11, padding: '4px 8px' }), menu: (b) => ({ ...b, fontSize: 11 }), menuPortal: (b) => ({ ...b, zIndex: 99999 }) }}
                    />
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Cabang</label>
                    <Select
                      options={[{ value: '', label: 'Pilih Cabang' }, ...finalCabOptions]}
                      value={form.id_cabang ? finalCabOptions.find(c => String(c.value) === String(form.id_cabang)) || null : null}
                      onChange={(opt: any) => setForm({ ...form, id_cabang: opt?.value?.toString() || '' })}
                      isSearchable isDisabled={!form.id_wilayah} placeholder="Cari cabang..."
                      menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined} menuPosition="fixed"
                      styles={{ control: (b) => ({ ...b, borderColor: '#cbd5e1', boxShadow: 'none', fontSize: 11, minHeight: '32px', padding: '0 2px' }), singleValue: (b) => ({ ...b, fontSize: 11 }), placeholder: (b) => ({ ...b, fontSize: 11 }), option: (b) => ({ ...b, fontSize: 11, padding: '4px 8px' }), menu: (b) => ({ ...b, fontSize: 11 }), menuPortal: (b) => ({ ...b, zIndex: 99999 }) }}
                    />
                  </div>
                </div>

                <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 12, fontSize: 10, fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Informasi Kontak</div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>PIC (Penanggung Jawab)</label>
                    <input className="erp-input" value={form.pic} onChange={e => setForm({ ...form, pic: e.target.value })} placeholder="Nama PIC" />
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>No. Telp / WA</label>
                    <input className="erp-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="0812xxxx" />
                  </div>
                </div>

                <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 12, fontSize: 10, fontWeight: 800, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Lokasi Gudang</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Alamat</label>
                  <textarea className="erp-input" style={{ minHeight: 60, resize: 'vertical' }} value={form.alamat} onChange={e => setForm({ ...form, alamat: e.target.value })} placeholder="Alamat otomatis dari peta..." />
                  {geoLoading && <span style={{ fontSize: 10, color: '#2563eb' }}>Mendeteksi alamat...</span>}
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Latitude</label>
                    <input className="erp-input" value={form.lat} disabled placeholder="-4.144169" style={{ background: '#f8fafc', color: '#64748b' }} />
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Longitude</label>
                    <input className="erp-input" value={form.long} disabled placeholder="121.907896" style={{ background: '#f8fafc', color: '#64748b' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Timezone</label>
                    <input className="erp-input" value={form.timezone} disabled placeholder="Auto-detect" style={{ background: '#f8fafc', color: '#64748b' }} />
                  </div>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Radius (meter)</label>
                    <input className="erp-input" type="number" value={form.radius} onChange={e => setForm({ ...form, radius: e.target.value })} placeholder="100" />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Keterangan</label>
                  <textarea className="erp-input" style={{ minHeight: 60, resize: 'vertical' }} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Keterangan tambahan..." />
                </div>
              </div>
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'flex-end', gap: 10, flexShrink: 0 }}>
              <button className="erp-btn" onClick={() => setShowDrawer(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <><Loader2 size={13} className="erp-spin" />Menyimpan...</> : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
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

      {toast && <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999 }}><div style={{ padding: '14px 20px', borderRadius: 8, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontSize: 14, fontWeight: 500, minWidth: 300, background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', color: toast.type === 'success' ? '#166534' : '#991b1b', borderLeft: `4px solid ${toast.type === 'success' ? '#10b981' : '#ef4444'}` }}>{toast.message}</div></div>}
    </div>
  );
}
