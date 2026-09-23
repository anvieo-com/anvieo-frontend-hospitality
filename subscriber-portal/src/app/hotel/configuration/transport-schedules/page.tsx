'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Clock, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Download, Layers, ArrowRight,
  Car, Calendar, DollarSign, AlertTriangle, Check,
  Timer, Compass, MapPin
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import TransportNavTabs from '@/components/hotel/TransportNavTabs';

interface TransportSchedule {
  id: string;
  transport_name_id: string;
  transport_name_code?: string;
  transport_name_title?: string;
  transport_mode_code?: string;
  transport_mode_name?: string;
  operator_type?: 'INTERNAL' | 'PUBLIC';
  license_plate?: string;
  capacity?: number;
  origin_station_id: string;
  origin_station_code?: string;
  origin_station_name?: string;
  origin_city?: string;
  destination_station_id: string;
  destination_station_code?: string;
  destination_station_name?: string;
  destination_city?: string;
  trip_number: string;
  departure_time: string;
  arrival_time: string;
  is_next_day_arrival: boolean;
  transit_duration_minutes: number;
  duration_formatted?: string;
  operating_days: string[];
  fare: number;
  remarks?: string;
  is_active: boolean;
  created_at?: string;
}

interface TransportNameOption {
  id: string;
  code: string;
  name: string;
  transport_mode_id?: string;
  transport_mode_code?: string;
  operator_type?: 'INTERNAL' | 'PUBLIC';
}

interface TransportStationOption {
  id: string;
  code: string;
  name: string;
  city?: string;
  transport_mode_id?: string;
  transport_mode_code?: string;
  is_hub?: boolean;
}

const ALL_DAYS = [
  { key: 'MON', label: 'Sen', full: 'Senin' },
  { key: 'TUE', label: 'Sel', full: 'Selasa' },
  { key: 'WED', label: 'Rab', full: 'Rabu' },
  { key: 'THU', label: 'Kam', full: 'Kamis' },
  { key: 'FRI', label: 'Jum', full: 'Jumat' },
  { key: 'SAT', label: 'Sab', full: 'Sabtu' },
  { key: 'SUN', label: 'Min', full: 'Minggu' },
];

function calculateDurationPreview(dep: string, arr: string, nextDay: boolean) {
  try {
    const [dh, dm] = dep.split(':').map(Number);
    const [ah, am] = arr.split(':').map(Number);
    if (isNaN(dh) || isNaN(dm) || isNaN(ah) || isNaN(am)) return null;

    let depTotal = dh * 60 + dm;
    let arrTotal = ah * 60 + am;
    if (nextDay || arrTotal < depTotal) {
      arrTotal += 24 * 60;
    }
    const diff = arrTotal - depTotal;
    if (diff <= 0) return null;
    const hours = Math.floor(diff / 60);
    const mins = diff % 60;
    return `${hours > 0 ? `${hours} jam ` : ''}${mins > 0 ? `${mins} menit` : hours === 0 ? '0 menit' : ''} (${diff} Menit)`;
  } catch {
    return null;
  }
}

export default function TransportSchedulesPage() {
  const [schedules, setSchedules] = useState<TransportSchedule[]>([]);
  const [transportNames, setTransportNames] = useState<TransportNameOption[]>([]);
  const [stations, setStations] = useState<TransportStationOption[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [nameFilter, setNameFilter] = useState('ALL');
  const [dayFilter, setDayFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Drawer State (Right Slide-Over)
  const [showDrawer, setShowDrawer] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    transport_name_id: '',
    origin_station_id: '',
    destination_station_id: '',
    trip_number: '',
    departure_time: '06:00',
    arrival_time: '07:15',
    is_next_day_arrival: false,
    operating_days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    fare: 0,
    remarks: '',
    is_active: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [schedulesRes, namesRes, stationsRes, summaryRes] = await Promise.all([
        api.get('/hotel-config/transport-schedules'),
        api.get('/hotel-config/transport-names'),
        api.get('/hotel-config/transport-stations'),
        api.get('/hotel-config/transports/summary').catch(() => null),
      ]);
      setSchedules(Array.isArray(schedulesRes) ? schedulesRes : schedulesRes?.items || []);
      setTransportNames(Array.isArray(namesRes) ? namesRes : namesRes?.items || []);
      setStations(Array.isArray(stationsRes) ? stationsRes : stationsRes?.items || []);
      if (summaryRes) setSummary(summaryRes);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat jadwal transportasi', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setForm({
      transport_name_id: transportNames[0]?.id || '',
      origin_station_id: stations[0]?.id || '',
      destination_station_id: stations[1]?.id || '',
      trip_number: 'SHT-' + String(schedules.length + 1).padStart(2, '0'),
      departure_time: '06:00',
      arrival_time: '07:15',
      is_next_day_arrival: false,
      operating_days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      fare: 0,
      remarks: '',
      is_active: true,
    });
    setShowDrawer(true);
  };

  const handleOpenEdit = (item: TransportSchedule) => {
    setIsEditing(true);
    setEditingId(item.id);
    setForm({
      transport_name_id: item.transport_name_id || '',
      origin_station_id: item.origin_station_id || '',
      destination_station_id: item.destination_station_id || '',
      trip_number: item.trip_number || '',
      departure_time: item.departure_time || '06:00',
      arrival_time: item.arrival_time || '07:15',
      is_next_day_arrival: !!item.is_next_day_arrival,
      operating_days: Array.isArray(item.operating_days) && item.operating_days.length > 0
        ? item.operating_days
        : ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      fare: item.fare || 0,
      remarks: item.remarks || '',
      is_active: item.is_active,
    });
    setShowDrawer(true);
  };

  const handleToggleDay = (dayKey: string) => {
    setForm(prev => {
      const exists = prev.operating_days.includes(dayKey);
      let updated: string[];
      if (exists) {
        if (prev.operating_days.length === 1) {
          notify('Minimal harus memilih 1 hari operasional!', false);
          return prev;
        }
        updated = prev.operating_days.filter(d => d !== dayKey);
      } else {
        updated = [...prev.operating_days, dayKey];
      }
      return { ...prev, operating_days: updated };
    });
  };

  const handleQuickDays = (mode: 'ALL' | 'WEEKDAYS' | 'WEEKENDS') => {
    if (mode === 'ALL') {
      setForm(prev => ({ ...prev, operating_days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] }));
    } else if (mode === 'WEEKDAYS') {
      setForm(prev => ({ ...prev, operating_days: ['MON', 'TUE', 'WED', 'THU', 'FRI'] }));
    } else if (mode === 'WEEKENDS') {
      setForm(prev => ({ ...prev, operating_days: ['SAT', 'SUN'] }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.transport_name_id) {
      notify('Pilih armada transportasi terlebih dahulu!', false);
      return;
    }
    if (!form.origin_station_id || !form.destination_station_id) {
      notify('Stasiun asal dan tujuan wajib dipilih!', false);
      return;
    }
    if (form.origin_station_id === form.destination_station_id) {
      notify('Validasi Gagal: Stasiun Asal dan Tujuan tidak boleh sama!', false);
      return;
    }
    if (!form.trip_number.trim()) {
      notify('Nomor Trip / Kode Rute wajib diisi!', false);
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        transport_name_id: form.transport_name_id,
        origin_station_id: form.origin_station_id,
        destination_station_id: form.destination_station_id,
        trip_number: form.trip_number.trim().toUpperCase(),
        departure_time: form.departure_time,
        arrival_time: form.arrival_time,
        is_next_day_arrival: form.is_next_day_arrival,
        operating_days: form.operating_days,
        fare: Number(form.fare) || 0,
        remarks: form.remarks.trim(),
        is_active: form.is_active,
      };

      if (isEditing && editingId) {
        await api.put(`/hotel-config/transport-schedules/${editingId}`, payload);
        notify('Jadwal operasional berhasil diperbarui!');
      } else {
        await api.post('/hotel-config/transport-schedules', payload);
        notify('Jadwal operasional baru berhasil ditambahkan!');
      }
      setShowDrawer(false);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan jadwal transportasi', false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (item: TransportSchedule) => {
    if (!confirm(`Hapus jadwal trip "${item.trip_number}" (${item.origin_station_code || 'Asal'} -> ${item.destination_station_code || 'Tujuan'})?`)) return;
    try {
      setLoading(true);
      await api.delete(`/hotel-config/transport-schedules/${item.id}`);
      notify(`Jadwal ${item.trip_number} berhasil dihapus.`);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal menghapus jadwal', false);
      setLoading(false);
    }
  };

  const handleToggleActive = async (item: TransportSchedule) => {
    try {
      await api.put(`/hotel-config/transport-schedules/${item.id}`, {
        is_active: !item.is_active,
      });
      notify(`Status jadwal ${item.trip_number} diubah menjadi ${!item.is_active ? 'Aktif' : 'Non-Aktif'}.`);
      fetchData();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengubah status', false);
    }
  };

  const handleExportCSV = () => {
    if (filteredSchedules.length === 0) {
      notify('Tidak ada data jadwal untuk diekspor', false);
      return;
    }
    const headers = ['No Trip', 'Armada', 'Asal', 'Tujuan', 'Berangkat', 'Tiba', 'Next Day', 'Durasi', 'Hari', 'Tarif', 'Status'];
    const rows = filteredSchedules.map(s => [
      `"${s.trip_number}"`,
      `"${s.transport_name_title || s.transport_name_code || ''}"`,
      `"${s.origin_station_name || s.origin_station_code || ''}"`,
      `"${s.destination_station_name || s.destination_station_code || ''}"`,
      s.departure_time,
      s.arrival_time,
      s.is_next_day_arrival ? 'Ya' : 'Tidak',
      `"${s.duration_formatted || ''}"`,
      `"${(s.operating_days || []).join(';')}"`,
      s.fare || 0,
      s.is_active ? 'Aktif' : 'Non-Aktif'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Master_Transport_Schedules_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('Daftar jadwal operasional berhasil diekspor ke CSV.');
  };

  const filteredSchedules = useMemo(() => {
    return schedules.filter(s => {
      if (nameFilter !== 'ALL' && s.transport_name_id !== nameFilter) {
        return false;
      }
      if (dayFilter !== 'ALL' && !s.operating_days?.includes(dayFilter)) {
        return false;
      }
      if (statusFilter === 'ACTIVE' && !s.is_active) return false;
      if (statusFilter === 'INACTIVE' && s.is_active) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const tripMatch = (s.trip_number || '').toLowerCase().includes(q);
        const nameMatch = (s.transport_name_title || s.transport_name_code || '').toLowerCase().includes(q);
        const originMatch = (s.origin_station_name || s.origin_station_code || '').toLowerCase().includes(q);
        const destMatch = (s.destination_station_name || s.destination_station_code || '').toLowerCase().includes(q);
        return tripMatch || nameMatch || originMatch || destMatch;
      }
      return true;
    });
  }, [schedules, nameFilter, dayFilter, statusFilter, search]);

  const activeCount = useMemo(() => schedules.filter(s => s.is_active).length, [schedules]);
  const internalRouteCount = useMemo(() => schedules.filter(s => s.operator_type === 'INTERNAL').length, [schedules]);

  const durationPreview = useMemo(() => {
    return calculateDurationPreview(form.departure_time, form.arrival_time, form.is_next_day_arrival);
  }, [form.departure_time, form.arrival_time, form.is_next_day_arrival]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat jadwal operasional transportasi..." />

      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10050 }}
        >
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Pinned Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={18} color="var(--brand)" />
            <span>Jadwal & Rute Operasional Transport</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel Configuration &middot; Miscellaneous &middot; Transport Schedules &middot; Jadwal rutin shuttle keberangkatan/kedatangan, rute transit, durasi, dan hari operasional
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={fetchData}
            title="Muat Ulang Data (Refresh)"
          >
            <RefreshCw size={15} className={loading ? 'erp-spin' : ''} />
          </button>
          <button
            type="button"
            className="erp-btn-icon"
            onClick={handleExportCSV}
            title="Ekspor Data ke CSV"
          >
            <Download size={15} />
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate}>
            <Plus size={14} /> Tambah Jadwal Rute
          </button>
        </div>
      </div>

      {/* Scrollable Content with zero bottom padding for flush footer */}
      <div className="erp-scroll" style={{ padding: 24, paddingBottom: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {/* Navigation Tabs */}
        <TransportNavTabs
          counts={{
            modes: summary?.total_modes,
            stations: summary?.total_stations ?? stations.length,
            names: summary?.total_names ?? transportNames.length,
            schedules: schedules.length,
          }}
        />

        {/* Simpel KPI Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 12 }}>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Total Rute</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{schedules.length}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Jadwal Aktif</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#16a34a' }}>{activeCount}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Rute Shuttle</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#0284c7' }}>{internalRouteCount}</span>
          </div>
          <div className="erp-card" style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-sub)', fontWeight: 500 }}>Armada Siap</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-main)' }}>{transportNames.length}</span>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 240 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari nomor trip (SHT-AM-01, GA-123), nama armada, atau rute stasiun..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="erp-select"
            style={{ width: 190 }}
            value={nameFilter}
            onChange={e => setNameFilter(e.target.value)}
          >
            <option value="ALL">Semua Armada / Carrier</option>
            {transportNames.map(t => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.code})
              </option>
            ))}
          </select>
          <select
            className="erp-select"
            style={{ width: 140 }}
            value={dayFilter}
            onChange={e => setDayFilter(e.target.value)}
          >
            <option value="ALL">Semua Hari</option>
            {ALL_DAYS.map(d => (
              <option key={d.key} value={d.key}>
                {d.full} ({d.label})
              </option>
            ))}
          </select>
          <select
            className="erp-select"
            style={{ width: 130 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Non-Aktif</option>
          </select>
        </div>

        {/* Table Container: Flush with sticky thead and sticky footer (zero bottom margin) */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, margin: 0, marginBottom: 0, borderRadius: '8px 8px 0 0', borderBottom: 'none' }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={14} />
              <span>Daftar Jadwal & Rute Operasional ({filteredSchedules.length})</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Memvalidasi stasiun keberangkatan dan kedatangan tidak boleh sama
            </span>
          </div>

          <div style={{ overflowX: 'auto', overflowY: 'auto', flex: 1, margin: 0, padding: 0 }}>
            <table className="erp-table">
              <thead style={{ position: 'sticky', top: 0, zIndex: 10, margin: 0 }}>
                <tr>
                  <th style={{ width: 130 }}>No. Trip / Rute</th>
                  <th style={{ minWidth: 220 }}>Armada & Operator</th>
                  <th style={{ minWidth: 260 }}>Rute Perjalanan (Asal &rarr; Tujuan)</th>
                  <th style={{ width: 150, textAlign: 'center' }}>Waktu Operasi</th>
                  <th style={{ width: 130, textAlign: 'center' }}>Durasi Transit</th>
                  <th style={{ minWidth: 170 }}>Hari Operasional</th>
                  <th style={{ width: 130, textAlign: 'right' }}>Tarif per Pax</th>
                  <th style={{ width: 90, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredSchedules.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                      Belum ada jadwal perjalanan tercatat. Klik <strong>+ Tambah Jadwal Rute</strong> untuk menyusun jadwal baru.
                    </td>
                  </tr>
                ) : (
                  filteredSchedules.map(item => (
                    <tr key={item.id}>
                      <td>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: 4,
                            background: 'rgba(59, 130, 246, 0.1)',
                            color: 'var(--brand)',
                            fontSize: 12,
                          }}
                        >
                          {item.trip_number}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                          {item.transport_name_title || item.transport_name_code}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                          <span className={`chip ${item.operator_type === 'INTERNAL' ? 'chip-info' : 'chip-purple'}`} style={{ fontSize: 10 }}>
                            {item.operator_type === 'INTERNAL' ? 'Armada Hotel' : 'Operator Publik'}
                          </span>
                          {item.license_plate && (
                            <span style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-sub)' }}>
                              {item.license_plate}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                            {item.origin_station_code || 'Asal'}
                          </span>
                          <ArrowRight size={12} color="var(--brand)" />
                          <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                            {item.destination_station_code || 'Tujuan'}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                          {item.origin_station_name} &rarr; {item.destination_station_name}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>
                          {item.departure_time} &ndash; {item.arrival_time}
                        </div>
                        {item.is_next_day_arrival && (
                          <span className="chip chip-purple" style={{ fontSize: 9, marginTop: 2, padding: '1px 5px' }}>
                            +1 Hari Berikutnya
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '3px 8px',
                            borderRadius: 6,
                            background: 'var(--border)',
                            color: 'var(--text-main)',
                          }}
                        >
                          <Timer size={12} /> {item.duration_formatted || `${item.transit_duration_minutes}m`}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                          {ALL_DAYS.map(day => {
                            const isOp = item.operating_days?.includes(day.key);
                            return (
                              <span
                                key={day.key}
                                style={{
                                  fontSize: 10,
                                  fontWeight: isOp ? 700 : 400,
                                  padding: '2px 5px',
                                  borderRadius: 4,
                                  background: isOp ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                                  color: isOp ? 'var(--brand)' : 'var(--text-faint)',
                                  border: `1px solid ${isOp ? 'rgba(59, 130, 246, 0.3)' : 'var(--border)'}`,
                                }}
                              >
                                {day.label}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: item.fare > 0 ? 'var(--text-main)' : '#16a34a' }}>
                        {item.fare > 0 ? (
                          `Rp ${Number(item.fare).toLocaleString('id-ID')}`
                        ) : (
                          <span className="chip chip-success" style={{ fontSize: 10 }}>
                            Gratis / Inklusif
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(item)}
                          className={`chip ${item.is_active ? 'chip-success' : 'chip-warning'}`}
                          style={{ cursor: 'pointer', border: 'none', background: 'inherit' }}
                          title="Klik untuk ubah status"
                        >
                          {item.is_active ? 'Aktif' : 'Non-Aktif'}
                        </button>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            className="erp-btn-icon"
                            title="Edit Jadwal"
                            onClick={() => handleOpenEdit(item)}
                          >
                            <Edit2 size={13} color="var(--brand)" />
                          </button>
                          <button
                            className="erp-btn-icon"
                            title="Hapus Jadwal"
                            onClick={() => handleDelete(item)}
                            style={{ color: '#ef4444' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div
            className="erp-card-footer"
            style={{
              position: 'sticky',
              bottom: 0,
              zIndex: 10,
              margin: 0,
              marginBottom: 0,
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)',
              padding: '10px 16px',
            }}
          >
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>
              Menampilkan {filteredSchedules.length} dari {schedules.length} jadwal rute
            </span>
          </div>
        </div>
      </div>

      {/* Slide-Over Drawer: Tambah / Edit Jadwal & Rute (Fit Height, MaxWidth 560px) */}
      {showDrawer && (
        <div className="erp-overlay" onClick={() => setShowDrawer(false)}>
          <div
            className="erp-drawer"
            style={{
              maxWidth: 560,
              width: '100%',
              height: '100vh',
              maxHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="erp-drawer-header">
              <div>
                <div className="erp-drawer-title">
                  {isEditing ? 'Perbarui Jadwal Operasional' : 'Tambah Jadwal Operasional Baru'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>
                  Validasi rute stasiun, estimasi durasi transit otomatis, dan hari operasional
                </div>
              </div>
              <button
                className="erp-drawer-close"
                onClick={() => setShowDrawer(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>

            {/* Drawer Body */}
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                {/* 1. Armada & Nomor Trip */}
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Armada Transportasi *</label>
                    <select
                      className="erp-select"
                      value={form.transport_name_id}
                      onChange={e => setForm({ ...form, transport_name_id: e.target.value })}
                      required
                    >
                      <option value="">-- Pilih Armada --</option>
                      {transportNames.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.code}) - {t.operator_type === 'INTERNAL' ? 'Shuttle Hotel' : 'Publik'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="erp-field" style={{ width: 160 }}>
                    <label className="erp-label">Nomor Trip / Penerbangan *</label>
                    <input
                      className="erp-input"
                      placeholder="Misal: SHT-01 / GA-123"
                      value={form.trip_number}
                      onChange={e => setForm({ ...form, trip_number: e.target.value.toUpperCase() })}
                      required
                      style={{ fontFamily: 'monospace', fontWeight: 700 }}
                    />
                  </div>
                </div>

                {/* 2. RUTE PERJALANAN & VALIDASI ASAL != TUJUAN */}
                <div style={{ marginTop: 14, padding: '14px', borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--brand)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <MapPin size={14} /> Penetapan Rute Stasiun & Bandara
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">Stasiun / Titik Asal (Origin) *</label>
                      <select
                        className="erp-select"
                        value={form.origin_station_id}
                        onChange={e => setForm({ ...form, origin_station_id: e.target.value })}
                        required
                      >
                        <option value="">-- Pilih Titik Asal --</option>
                        {stations.map(st => (
                          <option key={st.id} value={st.id}>
                            {st.name} ({st.code}){st.is_hub ? ' ★' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">Stasiun / Titik Tujuan (Destination) *</label>
                      <select
                        className="erp-select"
                        value={form.destination_station_id}
                        onChange={e => setForm({ ...form, destination_station_id: e.target.value })}
                        required
                      >
                        <option value="">-- Pilih Titik Tujuan --</option>
                        {stations.map(st => (
                          <option key={st.id} value={st.id}>
                            {st.name} ({st.code}){st.is_hub ? ' ★' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Warning if Origin === Destination */}
                  {form.origin_station_id && form.destination_station_id && form.origin_station_id === form.destination_station_id && (
                    <div
                      style={{
                        marginTop: 10,
                        padding: '8px 12px',
                        borderRadius: 6,
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        color: '#ef4444',
                        fontSize: 11,
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <AlertTriangle size={14} />
                      <span>Validasi: Titik Asal dan Titik Tujuan tidak boleh sama!</span>
                    </div>
                  )}
                </div>

                {/* 3. WAKTU BERANGKAT & TIBA DENGAN ESTIMASI DURASI */}
                <div style={{ marginTop: 14, padding: '14px', borderRadius: 8, background: 'var(--surface)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Timer size={14} color="var(--brand)" /> Jadwal Waktu (Format 24 Jam)
                  </div>
                  <div className="erp-form-row">
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">Jam Keberangkatan (HH:MM) *</label>
                      <input
                        type="time"
                        className="erp-input"
                        value={form.departure_time}
                        onChange={e => setForm({ ...form, departure_time: e.target.value })}
                        required
                        style={{ fontFamily: 'monospace', fontWeight: 700 }}
                      />
                    </div>
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">Jam Kedatangan (HH:MM) *</label>
                      <input
                        type="time"
                        className="erp-input"
                        value={form.arrival_time}
                        onChange={e => setForm({ ...form, arrival_time: e.target.value })}
                        required
                        style={{ fontFamily: 'monospace', fontWeight: 700 }}
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={form.is_next_day_arrival}
                        onChange={e => setForm({ ...form, is_next_day_arrival: e.target.checked })}
                      />
                      <span style={{ fontWeight: 600, color: form.is_next_day_arrival ? '#9333ea' : 'var(--text-main)' }}>
                        Kedatangan Hari Berikutnya (+1 Next Day Arrival)
                      </span>
                    </label>

                    {durationPreview && (
                      <span style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 700 }}>
                        Estimasi Transit: {durationPreview}
                      </span>
                    )}
                  </div>
                </div>

                {/* 4. HARI OPERASIONAL DENGAN CHIP SELECTOR & QUICK BUTTONS */}
                <div style={{ marginTop: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label className="erp-label" style={{ marginBottom: 0 }}>
                      Hari Operasional Rutin *
                    </label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="erp-btn"
                        style={{ height: 24, fontSize: 10, padding: '0 8px' }}
                        onClick={() => handleQuickDays('ALL')}
                      >
                        Semua Hari
                      </button>
                      <button
                        type="button"
                        className="erp-btn"
                        style={{ height: 24, fontSize: 10, padding: '0 8px' }}
                        onClick={() => handleQuickDays('WEEKDAYS')}
                      >
                        Senin-Jumat
                      </button>
                      <button
                        type="button"
                        className="erp-btn"
                        style={{ height: 24, fontSize: 10, padding: '0 8px' }}
                        onClick={() => handleQuickDays('WEEKENDS')}
                      >
                        Sabtu-Minggu
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginTop: 6 }}>
                    {ALL_DAYS.map(day => {
                      const isSelected = form.operating_days.includes(day.key);
                      return (
                        <button
                          key={day.key}
                          type="button"
                          onClick={() => handleToggleDay(day.key)}
                          style={{
                            padding: '8px 4px',
                            borderRadius: 6,
                            border: `1px solid ${isSelected ? 'var(--brand)' : 'var(--border)'}`,
                            background: isSelected ? 'rgba(59, 130, 246, 0.15)' : 'var(--surface)',
                            color: isSelected ? 'var(--brand)' : 'var(--text-sub)',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 2,
                          }}
                        >
                          <span style={{ fontSize: 12, fontWeight: 700 }}>{day.label}</span>
                          <span style={{ fontSize: 9 }}>{isSelected ? 'Aktif' : 'Off'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 5. TARIF PER PAX & CATATAN DROP-OFF */}
                <div className="erp-form-row" style={{ marginTop: 14 }}>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Tarif Tiket per Orang (IDR)</label>
                    <input
                      type="number"
                      className="erp-input"
                      min={0}
                      step={5000}
                      placeholder="0 (Gratis untuk tamu in-house)"
                      value={form.fare}
                      onChange={e => setForm({ ...form, fare: parseFloat(e.target.value) || 0 })}
                    />
                    <span style={{ fontSize: 10, color: 'var(--text-sub)', marginTop: 2 }}>
                      Isi 0 jika layanan antar-jemput sudah termasuk paket kamar
                    </span>
                  </div>
                </div>

                <div className="erp-field" style={{ marginTop: 12 }}>
                  <label className="erp-label">Catatan / Titik Drop-off Tamu</label>
                  <textarea
                    className="erp-textarea"
                    rows={2}
                    placeholder="Contoh: Tamu dijemput 15 menit sebelum keberangkatan di Lobby Utama..."
                    value={form.remarks}
                    onChange={e => setForm({ ...form, remarks: e.target.value })}
                  />
                </div>

                {/* Status Toggle */}
                <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="schedule_active"
                    checked={form.is_active}
                    onChange={e => setForm({ ...form, is_active: e.target.checked })}
                    style={{ cursor: 'pointer', width: 16, height: 16 }}
                  />
                  <label htmlFor="schedule_active" style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main)', cursor: 'pointer' }}>
                    Jadwal Operasional Aktif & Siap Ditampilkan pada Reservasi Tamu
                  </label>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)}>
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={isSaving || form.origin_station_id === form.destination_station_id}
                >
                  {isSaving ? 'Menyimpan...' : isEditing ? 'Perbarui Jadwal' : 'Simpan Jadwal Baru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
