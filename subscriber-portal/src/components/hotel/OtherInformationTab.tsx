'use client';

import React, { useState, useMemo } from 'react';
import {
  Printer, Plus, Settings, UserCog, AlertTriangle, Check, X,
  ShieldAlert, BedDouble, FileText, CheckSquare, Square
} from 'lucide-react';

export interface OtherInformationData {
  // Arrival Information
  arrival_mode: string;
  arrival_name: string;
  arrival_no: string;
  arrival_station: string;
  arrival_date: string;
  arrival_date_enabled: boolean;
  arrival_time: string;
  arrival_time_enabled: boolean;
  pickup_date: string;
  pickup_date_enabled: boolean;
  pickup_time: string;
  pickup_time_enabled: boolean;
  arrival_weekday: string;

  // Departure Information
  departure_mode: string;
  departure_name: string;
  departure_no: string;
  departure_station: string;
  departure_date: string;
  departure_date_enabled: boolean;
  departure_time: string;
  departure_time_enabled: boolean;
  dropoff_date: string;
  dropoff_date_enabled: boolean;
  dropoff_time: string;
  dropoff_time_enabled: boolean;
  departure_weekday: string;

  // Visa Information
  visa_serial_no: string;
  visa_no: string;
  visa_date: string;
  visa_date_enabled: boolean;
  visa_issue_place: string;
  arrived_from: string;
  arrival_transportation: string;
  date_of_arrival_in_country: string;
  time_of_arrival_in_country: string;
  purpose_of_visit: string;
  going_to: string;
  depart_transportation: string;
  proposed_duration: number;

  // DNR
  dnr_active: boolean;
  dnr_reasons: string[];
  dnr_custom_reason?: string;

  // Vehicle Information
  vehicle_company: string;
  vehicle_color: string;
  vehicle_model: string;
  vehicle_year: string;
  vehicle_lic_plate: string;
  vehicle_state: string;

  // Guest Preferences
  pref_room_floor: string;
  pref_room_type: string;
  pref_room_no: string;
  pref_smoking: string;
  pref_bed_sheet: string;
  pref_mattress: string;
  pref_quilt: string;
  pref_pillow: string;
  pref_special_notes: string;

  // Audit Trail Metadata
  audit_trail?: any;
}

export interface OtherInformationTabProps {
  roomNumber: string;
  roomTypeName: string;
  floorNumber?: number | string;
  checkInDate: string;
  checkInTime?: string;
  checkOutDate: string;
  checkOutTime?: string;
  nights?: number;
  guestName: string;
  guestIdType?: string;
  guestIdNumber?: string;
  guestPhone?: string;
  guestEmail?: string;
  guestAddress?: string;
  guestNationality?: string;
  readOnly?: boolean;
  data: OtherInformationData;
  onChange: (updated: OtherInformationData) => void;
  onDnrChange?: (isBlocked: boolean, reason: string) => void;
  notify?: (msg: string, isSuccess?: boolean) => void;
}

const DEFAULT_DNR_REASON_OPTIONS = [
  'Mis Behave',
  'Money Not Paid',
  'Stole Inventory',
  'Damage Hotel Property',
  'Noise Disturbance / Parties',
  'Smoking In Non-Smoking Room',
  'Unauthorized Extra Guests'
];

const CAR_COMPANY_OPTIONS = [
  '--N/A--',
  'Toyota',
  'Honda',
  'Daihatsu',
  'Mitsubishi',
  'Suzuki',
  'Hyundai',
  'Wuling',
  'Nissan',
  'Mazda',
  'Mercedes-Benz',
  'BMW',
  'Kia',
  'Isuzu',
  'Other'
];

const CAR_MODEL_OPTIONS: Record<string, string[]> = {
  Toyota: ['--N/A--', 'Avanza', 'Innova', 'Fortuner', 'Alphard', 'Yaris', 'Veloz', 'Calya', 'Corolla'],
  Honda: ['--N/A--', 'Brio', 'HR-V', 'CR-V', 'BR-V', 'City', 'Civic', 'Mobilio'],
  Daihatsu: ['--N/A--', 'Xenia', 'Terios', 'Sigra', 'Ayla', 'Gran Max', 'Rocky'],
  Mitsubishi: ['--N/A--', 'Xpander', 'Pajero Sport', 'Outlander', 'Triton', 'L300'],
  Suzuki: ['--N/A--', 'Ertiga', 'XL7', 'Baleno', 'Jimny', 'Ignis', 'Carry'],
  Hyundai: ['--N/A--', 'Creta', 'Stargazer', 'Ioniq 5', 'Palisade', 'Santa Fe'],
  Wuling: ['--N/A--', 'Air ev', 'Almaz', 'Confero', 'Cortez', 'Binguo EV'],
  Other: ['--N/A--', 'Sedan', 'SUV', 'MPV', 'Hatchback', 'Van', 'Bus', 'Motorcycle']
};

const MODE_OPTIONS = ['Select', 'Flight', 'Train', 'Bus', 'Car', 'Ship / Ferry', 'Walk', 'Other'];

const CARRIER_OPTIONS = [
  'Select',
  'Garuda Indonesia',
  'Lion Air',
  'Citilink',
  'Batik Air',
  'Super Air Jet',
  'AirAsia',
  'Singapore Airlines',
  'Kereta Api Indonesia (KAI)',
  'Bluebird Taxi',
  'Damri Shuttle',
  'Private Car / Rental',
  'Other'
];

const STATION_OPTIONS = [
  'Select',
  'Soekarno-Hatta Int Airport (CGK)',
  'Halim Perdanakusuma (HLP)',
  'Juanda Int Airport (SUB)',
  'Ngurah Rai Int Airport (DPS)',
  'Kualanamu Int Airport (KNO)',
  'Stasiun Gambir',
  'Stasiun Pasar Senen',
  'Stasiun Bandung',
  'Stasiun Surabaya Gubeng',
  'Terminal Bus Terpadu',
  'Pelabuhan Tanjung Priok',
  'Hotel Lobby Pickup',
  'Other'
];

const YEAR_OPTIONS = [
  'Select Year',
  '2026', '2025', '2024', '2023', '2022', '2021', '2020',
  '2019', '2018', '2017', '2016', '2015', '2014', '2013', 'Older'
];

const getWeekday = (dateStr: string): string => {
  if (!dateStr) return '-';
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return '-';
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', { weekday: 'long' });
  } catch {
    return '-';
  }
};

export default function OtherInformationTab({
  roomNumber,
  roomTypeName,
  floorNumber,
  checkInDate,
  checkInTime,
  checkOutDate,
  checkOutTime,
  nights,
  guestName,
  guestIdType,
  guestIdNumber,
  guestPhone,
  guestEmail,
  guestAddress,
  guestNationality,
  readOnly = false,
  data,
  onChange,
  onDnrChange,
  notify
}: OtherInformationTabProps) {
  // Modal states
  const [isVisaPrintOpen, setIsVisaPrintOpen] = useState(false);
  const [isDnrConfigOpen, setIsDnrConfigOpen] = useState(false);
  const [isPrefModalOpen, setIsPrefModalOpen] = useState(false);
  const [dnrReasonList, setDnrReasonList] = useState<string[]>(DEFAULT_DNR_REASON_OPTIONS);
  const [newDnrInput, setNewDnrInput] = useState('');

  // Handle local state updates
  const update = (patch: Partial<OtherInformationData>) => {
    if (readOnly) return;
    const next = { ...data, ...patch };

    // Auto-update weekday if date changed
    if (patch.arrival_date !== undefined) {
      next.arrival_weekday = getWeekday(patch.arrival_date);
    }
    if (patch.departure_date !== undefined) {
      next.departure_weekday = getWeekday(patch.departure_date);
    }

    onChange(next);
  };

  // Toggle DNR reason
  const toggleDnrReason = (reason: string) => {
    if (readOnly) return;
    const current = data.dnr_reasons || [];
    let updated: string[];
    if (current.includes(reason)) {
      updated = current.filter(r => r !== reason);
    } else {
      updated = [...current, reason];
    }
    const isNowBlocked = updated.length > 0;
    update({
      dnr_reasons: updated,
      dnr_active: isNowBlocked
    });

    if (onDnrChange) {
      onDnrChange(isNowBlocked, updated.join(', '));
    }
  };

  // Add custom DNR reason
  const handleAddDnrReason = () => {
    if (!newDnrInput.trim()) return;
    const val = newDnrInput.trim();
    if (!dnrReasonList.includes(val)) {
      setDnrReasonList(prev => [...prev, val]);
    }
    toggleDnrReason(val);
    setNewDnrInput('');
    if (notify) notify(`Alasan DNR "${val}" berhasil ditambahkan.`);
  };

  // Auto-calculated weekdays
  const displayArrivalWeekday = useMemo(() => {
    return getWeekday(data.arrival_date || checkInDate);
  }, [data.arrival_date, checkInDate]);

  const displayDepartureWeekday = useMemo(() => {
    return getWeekday(data.departure_date || checkOutDate);
  }, [data.departure_date, checkOutDate]);

  // Model options based on selected vehicle company
  const currentModelOptions = useMemo(() => {
    return CAR_MODEL_OPTIONS[data.vehicle_company] || CAR_MODEL_OPTIONS['Other'];
  }, [data.vehicle_company]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        overflow: 'hidden',
        boxSizing: 'border-box',
        gap: 6
      }}
    >
      {/* 3-COLUMN COMPACT GRID MATCHING USER SCREENSHOT EXACTLY */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.35fr 1fr',
          gap: 8,
          flex: 1,
          minHeight: 0,
          height: '100%',
          overflow: 'hidden'
        }}
      >
        {/* ============================================================== */}
        {/* KOLOM 1: ARRIVAL INFORMATION & DEPARTURE INFORMATION           */}
        {/* ============================================================== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minHeight: 0, height: '100%' }}>
          {/* BOX 1: ARRIVAL INFORMATION */}
          <div
            className="erp-card"
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              padding: 0,
              overflow: 'hidden',
              borderRadius: 3,
              border: '1px solid var(--border)'
            }}
          >
            <div
              style={{
                padding: '3px 8px',
                background: 'var(--surface-hover)',
                borderBottom: '1px solid var(--border)',
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--text-main)',
                flexShrink: 0
              }}
            >
              Arrival Information
            </div>

            <div
              style={{
                padding: '8px 10px',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
                gap: 5,
                overflowY: 'auto'
              }}
            >
              {/* Mode */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  Mode
                </label>
                <select
                  className="erp-select"
                  value={data.arrival_mode || 'Select'}
                  onChange={e => update({ arrival_mode: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                >
                  {MODE_OPTIONS.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Name (Carrier) */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  Name
                </label>
                <select
                  className="erp-select"
                  value={data.arrival_name || 'Select'}
                  onChange={e => update({ arrival_name: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                >
                  {CARRIER_OPTIONS.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* No. */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  No.
                </label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="e.g. GA-102 / KA-32"
                  value={data.arrival_no || ''}
                  onChange={e => update({ arrival_no: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                />
              </div>

              {/* Station */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  Station
                </label>
                <select
                  className="erp-select"
                  value={data.arrival_station || 'Select'}
                  onChange={e => update({ arrival_station: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                >
                  {STATION_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Arrival Date & Time with Checkboxes */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  Arrival Date
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1, minWidth: 0 }}>
                  <input
                    type="checkbox"
                    checked={data.arrival_date_enabled !== false}
                    onChange={e => update({ arrival_date_enabled: e.target.checked })}
                    disabled={readOnly}
                    title="Enable / Disable Arrival Date"
                    style={{ width: 14, height: 14, flexShrink: 0, cursor: 'pointer', margin: 0 }}
                  />
                  <input
                    type="date"
                    className="erp-input"
                    value={data.arrival_date || checkInDate}
                    onChange={e => update({ arrival_date: e.target.value })}
                    disabled={readOnly || data.arrival_date_enabled === false}
                    style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, padding: '1px 4px', borderRadius: 2 }}
                  />
                  <input
                    type="checkbox"
                    checked={data.arrival_time_enabled !== false}
                    onChange={e => update({ arrival_time_enabled: e.target.checked })}
                    disabled={readOnly}
                    title="Enable / Disable Arrival Time"
                    style={{ width: 14, height: 14, flexShrink: 0, cursor: 'pointer', margin: 0, marginLeft: 2 }}
                  />
                  <input
                    type="time"
                    className="erp-input"
                    value={data.arrival_time || checkInTime || '14:00'}
                    onChange={e => update({ arrival_time: e.target.value })}
                    disabled={readOnly || data.arrival_time_enabled === false}
                    style={{ height: 23, fontSize: 10, width: 62, flexShrink: 0, padding: '1px 3px', borderRadius: 2 }}
                  />
                </div>
              </div>

              {/* Pick Up Date & Time with Checkboxes */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  Pick Up Date
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1, minWidth: 0 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(data.pickup_date_enabled)}
                    onChange={e => update({ pickup_date_enabled: e.target.checked })}
                    disabled={readOnly}
                    title="Aktifkan Fasilitas Penjemputan (Pick-Up)"
                    style={{ width: 14, height: 14, flexShrink: 0, cursor: 'pointer', margin: 0 }}
                  />
                  <input
                    type="date"
                    className="erp-input"
                    value={data.pickup_date || checkInDate}
                    onChange={e => update({ pickup_date: e.target.value })}
                    disabled={readOnly || !data.pickup_date_enabled}
                    style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, padding: '1px 4px', borderRadius: 2 }}
                  />
                  <input
                    type="checkbox"
                    checked={Boolean(data.pickup_time_enabled)}
                    onChange={e => update({ pickup_time_enabled: e.target.checked })}
                    disabled={readOnly}
                    title="Aktifkan Jam Penjemputan"
                    style={{ width: 14, height: 14, flexShrink: 0, cursor: 'pointer', margin: 0, marginLeft: 2 }}
                  />
                  <input
                    type="time"
                    className="erp-input"
                    value={data.pickup_time || '14:00'}
                    onChange={e => update({ pickup_time: e.target.value })}
                    disabled={readOnly || !data.pickup_time_enabled}
                    style={{ height: 23, fontSize: 10, width: 62, flexShrink: 0, padding: '1px 3px', borderRadius: 2 }}
                  />
                </div>
              </div>

              {/* Weekdays Display */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10, color: 'var(--text-sub)' }}>
                <span style={{ fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>Weekdays</span>
                <span style={{ fontWeight: 600, color: 'var(--brand)', paddingLeft: 2 }}>{displayArrivalWeekday}</span>
              </div>
            </div>
          </div>

          {/* BOX 2: DEPARTURE INFORMATION */}
          <div
            className="erp-card"
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              padding: 0,
              overflow: 'hidden',
              borderRadius: 3,
              border: '1px solid var(--border)'
            }}
          >
            <div
              style={{
                padding: '3px 8px',
                background: 'var(--surface-hover)',
                borderBottom: '1px solid var(--border)',
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--text-main)',
                flexShrink: 0
              }}
            >
              Departure Information
            </div>

            <div
              style={{
                padding: '8px 10px',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
                gap: 5,
                overflowY: 'auto'
              }}
            >
              {/* Mode */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  Mode
                </label>
                <select
                  className="erp-select"
                  value={data.departure_mode || 'Select'}
                  onChange={e => update({ departure_mode: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                >
                  {MODE_OPTIONS.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Name (Carrier) */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  Name
                </label>
                <select
                  className="erp-select"
                  value={data.departure_name || 'Select'}
                  onChange={e => update({ departure_name: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                >
                  {CARRIER_OPTIONS.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* No. */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  No.
                </label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="e.g. GA-105 / KA-33"
                  value={data.departure_no || ''}
                  onChange={e => update({ departure_no: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                />
              </div>

              {/* Station */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  Station
                </label>
                <select
                  className="erp-select"
                  value={data.departure_station || 'Select'}
                  onChange={e => update({ departure_station: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                >
                  {STATION_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Departure Dt. & Time with Checkboxes */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  Departure Dt.
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1, minWidth: 0 }}>
                  <input
                    type="checkbox"
                    checked={data.departure_date_enabled !== false}
                    onChange={e => update({ departure_date_enabled: e.target.checked })}
                    disabled={readOnly}
                    title="Enable / Disable Departure Date"
                    style={{ width: 14, height: 14, flexShrink: 0, cursor: 'pointer', margin: 0 }}
                  />
                  <input
                    type="date"
                    className="erp-input"
                    value={data.departure_date || checkOutDate}
                    onChange={e => update({ departure_date: e.target.value })}
                    disabled={readOnly || data.departure_date_enabled === false}
                    style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, padding: '1px 4px', borderRadius: 2 }}
                  />
                  <input
                    type="checkbox"
                    checked={data.departure_time_enabled !== false}
                    onChange={e => update({ departure_time_enabled: e.target.checked })}
                    disabled={readOnly}
                    title="Enable / Disable Departure Time"
                    style={{ width: 14, height: 14, flexShrink: 0, cursor: 'pointer', margin: 0, marginLeft: 2 }}
                  />
                  <input
                    type="time"
                    className="erp-input"
                    value={data.departure_time || checkOutTime || '12:00'}
                    onChange={e => update({ departure_time: e.target.value })}
                    disabled={readOnly || data.departure_time_enabled === false}
                    style={{ height: 23, fontSize: 10, width: 62, flexShrink: 0, padding: '1px 3px', borderRadius: 2 }}
                  />
                </div>
              </div>

              {/* Drop Off Dt. & Time with Checkboxes */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 10, fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>
                  Drop Off Dt.
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1, minWidth: 0 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(data.dropoff_date_enabled)}
                    onChange={e => update({ dropoff_date_enabled: e.target.checked })}
                    disabled={readOnly}
                    title="Aktifkan Fasilitas Pengantaran (Drop-Off)"
                    style={{ width: 14, height: 14, flexShrink: 0, cursor: 'pointer', margin: 0 }}
                  />
                  <input
                    type="date"
                    className="erp-input"
                    value={data.dropoff_date || checkOutDate}
                    onChange={e => update({ dropoff_date: e.target.value })}
                    disabled={readOnly || !data.dropoff_date_enabled}
                    style={{ height: 23, fontSize: 10, flex: 1, minWidth: 0, padding: '1px 4px', borderRadius: 2 }}
                  />
                  <input
                    type="checkbox"
                    checked={Boolean(data.dropoff_time_enabled)}
                    onChange={e => update({ dropoff_time_enabled: e.target.checked })}
                    disabled={readOnly}
                    title="Aktifkan Jam Pengantaran"
                    style={{ width: 14, height: 14, flexShrink: 0, cursor: 'pointer', margin: 0, marginLeft: 2 }}
                  />
                  <input
                    type="time"
                    className="erp-input"
                    value={data.dropoff_time || '12:00'}
                    onChange={e => update({ dropoff_time: e.target.value })}
                    disabled={readOnly || !data.dropoff_time_enabled}
                    style={{ height: 23, fontSize: 10, width: 62, flexShrink: 0, padding: '1px 3px', borderRadius: 2 }}
                  />
                </div>
              </div>

              {/* Weekdays Display */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10, color: 'var(--text-sub)' }}>
                <span style={{ fontWeight: 500, width: 84, minWidth: 84, flexShrink: 0, color: 'var(--text-main)' }}>Weekdays</span>
                <span style={{ fontWeight: 600, color: 'var(--brand)', paddingLeft: 2 }}>{displayDepartureWeekday}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* KOLOM 2: VISA INFORMATION, DNR, VEHICLE INFORMATION            */}
        {/* ============================================================== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minHeight: 0, height: '100%' }}>
          {/* BOX 3: VISA INFORMATION WITH PRINT ICON */}
          <div
            className="erp-card"
            style={{
              flex: 1.45,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              padding: 0,
              overflow: 'hidden',
              borderRadius: 3,
              border: '1px solid var(--border)'
            }}
          >
            <div
              style={{
                padding: '3px 8px',
                background: 'var(--surface-hover)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexShrink: 0
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>
                Visa Information
              </span>
              <button
                type="button"
                onClick={() => setIsVisaPrintOpen(true)}
                title="Preview & Print Police Record / Form C Visa"
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '1px 4px',
                  display: 'flex',
                  alignItems: 'center',
                  color: 'var(--text-sub)',
                  borderRadius: 2
                }}
              >
                <Printer size={13} />
              </button>
            </div>

            {/* TWO SUB-COLUMNS: LEFT (Serial, Visa, Date, Place, Origin) & RIGHT (Arrival in country, Purpose, Destination, Duration) */}
            <div
              style={{
                padding: '8px 10px',
                flex: 1,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                overflowY: 'auto'
              }}
            >
              {/* SUB-KOLOM KIRI VISA */}
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', gap: 5 }}>
                {/* Serial No */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }}>Serial No</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={data.visa_serial_no || ''}
                    onChange={e => update({ visa_serial_no: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                  />
                </div>

                {/* Visa No */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }}>Visa No</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={data.visa_no || ''}
                    onChange={e => update({ visa_no: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                  />
                </div>

                {/* Visa Date */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }}>Visa Date</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1, minWidth: 0 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(data.visa_date_enabled)}
                      onChange={e => update({ visa_date_enabled: e.target.checked })}
                      disabled={readOnly}
                      title="Enable / Disable Visa Date"
                      style={{ width: 14, height: 14, flexShrink: 0, cursor: 'pointer', margin: 0 }}
                    />
                    <input
                      type="date"
                      className="erp-input"
                      value={data.visa_date || ''}
                      onChange={e => update({ visa_date: e.target.value })}
                      disabled={readOnly || !data.visa_date_enabled}
                      style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, padding: '1px 3px', borderRadius: 2 }}
                    />
                  </div>
                </div>

                {/* Visa Issue Place */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }} title="Visa Issue Place">Issue Place</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={data.visa_issue_place || ''}
                    onChange={e => update({ visa_issue_place: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                  />
                </div>

                {/* Arrived From */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }}>Arrived From</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={data.arrived_from || ''}
                    onChange={e => update({ arrived_from: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                  />
                </div>

                {/* Arrival Transportation */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }} title="Arrival Transportation">Arrival Trans.</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={data.arrival_transportation || ''}
                    onChange={e => update({ arrival_transportation: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                  />
                </div>
              </div>

              {/* SUB-KOLOM KANAN VISA */}
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', gap: 5 }}>
                {/* Date of Arrival in */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }} title="Date of Arrival in Country">Arrival Date</label>
                  <input
                    type="date"
                    className="erp-input"
                    value={data.date_of_arrival_in_country || ''}
                    onChange={e => update({ date_of_arrival_in_country: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, padding: '1px 3px', borderRadius: 2 }}
                  />
                </div>

                {/* Time of Arrival in */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }} title="Time of Arrival in Country">Arrival Time</label>
                  <input
                    type="time"
                    className="erp-input"
                    value={data.time_of_arrival_in_country || ''}
                    onChange={e => update({ time_of_arrival_in_country: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, padding: '1px 3px', borderRadius: 2 }}
                  />
                </div>

                {/* Purpose of Visit */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }} title="Purpose of Visit">Visit Purpose</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Holiday / Business / Transit"
                    value={data.purpose_of_visit || ''}
                    onChange={e => update({ purpose_of_visit: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                  />
                </div>

                {/* Going To */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }}>Going To</label>
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Next city / country"
                    value={data.going_to || ''}
                    onChange={e => update({ going_to: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                  />
                </div>

                {/* Depart. Transportation */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }} title="Departure Transportation">Depart Trans.</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={data.depart_transportation || ''}
                    onChange={e => update({ depart_transportation: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                  />
                </div>

                {/* Proposed Duration */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <label style={{ fontSize: 9.5, fontWeight: 500, color: 'var(--text-main)', width: 78, minWidth: 78, flexShrink: 0 }} title="Proposed Duration of Stay (Days)">Duration (D)</label>
                  <input
                    type="number"
                    min={0}
                    className="erp-input"
                    value={data.proposed_duration !== undefined && data.proposed_duration > 0 ? data.proposed_duration : (nights || 0)}
                    onChange={e => update({ proposed_duration: Math.max(0, parseInt(e.target.value || '0', 10)) })}
                    disabled={readOnly}
                    style={{ height: 22, fontSize: 10, flex: 1, minWidth: 0, borderRadius: 2 }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* BOX 4: DNR (DO NOT RENT) */}
          <div
            className="erp-card"
            style={{
              flex: 0.85,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              padding: 0,
              overflow: 'hidden',
              borderRadius: 3,
              border: data.dnr_active ? '1px solid #ef4444' : '1px solid var(--border)',
              background: data.dnr_active ? 'rgba(239, 68, 68, 0.03)' : 'var(--surface)'
            }}
          >
            <div
              style={{
                padding: '3px 8px',
                background: data.dnr_active ? 'rgba(239, 68, 68, 0.12)' : 'var(--surface-hover)',
                borderBottom: data.dnr_active ? '1px solid #ef4444' : '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexShrink: 0
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: data.dnr_active ? '#ef4444' : 'var(--text-main)' }}>
                  DNR
                </span>
                {data.dnr_active && (
                  <span className="chip chip-danger" style={{ fontSize: 8.5, padding: '1px 5px', borderRadius: 2 }}>
                    DO NOT RENT ACTIVE
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsDnrConfigOpen(true)}
                title="Kelola / Tambah Alasan DNR (FDC Configuration)"
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '1px 4px',
                  display: 'flex',
                  alignItems: 'center',
                  color: 'var(--text-sub)',
                  borderRadius: 2
                }}
              >
                <Plus size={13} />
              </button>
            </div>

            <div
              style={{
                padding: '4px 8px',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
                overflowY: 'auto'
              }}
            >
              <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Reason
              </div>

              {/* Checkboxes matching image: Mis Behave, Money Not Paid, Stole Inventory, etc. */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {dnrReasonList.slice(0, 3).map(reason => {
                  const isChecked = (data.dnr_reasons || []).includes(reason);
                  return (
                    <label
                      key={reason}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 10.5,
                        cursor: readOnly ? 'default' : 'pointer',
                        color: isChecked ? '#ef4444' : 'var(--text-main)',
                        fontWeight: isChecked ? 600 : 400
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleDnrReason(reason)}
                        disabled={readOnly}
                        style={{ cursor: readOnly ? 'default' : 'pointer', margin: 0 }}
                      />
                      <span>{reason}</span>
                    </label>
                  );
                })}
                {data.dnr_reasons && data.dnr_reasons.filter(r => !dnrReasonList.slice(0, 3).includes(r)).map(reason => (
                  <label
                    key={reason}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 10.5,
                      cursor: readOnly ? 'default' : 'pointer',
                      color: '#ef4444',
                      fontWeight: 600
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={true}
                      onChange={() => toggleDnrReason(reason)}
                      disabled={readOnly}
                      style={{ cursor: readOnly ? 'default' : 'pointer', margin: 0 }}
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>

              {data.dnr_reasons && data.dnr_reasons.length > 0 && (
                <div style={{ fontSize: 9.5, color: '#ef4444', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <AlertTriangle size={11} color="#ef4444" />
                  <span>Tamu ini akan diblokir &amp; dimunculkan pesan peringatan saat reservasi/check-in.</span>
                </div>
              )}
            </div>
          </div>

          {/* BOX 5: VEHICLE INFORMATION */}
          <div
            className="erp-card"
            style={{
              flex: 1.1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              padding: 0,
              overflow: 'hidden',
              borderRadius: 3,
              border: '1px solid var(--border)'
            }}
          >
            <div
              style={{
                padding: '3px 8px',
                background: 'var(--surface-hover)',
                borderBottom: '1px solid var(--border)',
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--text-main)',
                flexShrink: 0
              }}
            >
              Vehicle Information
            </div>

            <div
              style={{
                padding: '8px 10px',
                flex: 1,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '6px 10px',
                alignItems: 'center',
                alignContent: 'start',
                overflowY: 'auto'
              }}
            >
              {/* Row 1: Company & Color */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ fontSize: 10, fontWeight: 500, minWidth: 48, color: 'var(--text-main)' }}>Company</label>
                <select
                  className="erp-select"
                  value={data.vehicle_company || '--N/A--'}
                  onChange={e => update({ vehicle_company: e.target.value, vehicle_model: '--N/A--' })}
                  disabled={readOnly}
                  style={{ height: 22, fontSize: 10, flex: 1, borderRadius: 2 }}
                >
                  {CAR_COMPANY_OPTIONS.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ fontSize: 10, fontWeight: 500, minWidth: 35, color: 'var(--text-main)' }}>Color</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="e.g. Hitam"
                  value={data.vehicle_color || ''}
                  onChange={e => update({ vehicle_color: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 22, fontSize: 10, flex: 1, borderRadius: 2 }}
                />
              </div>

              {/* Row 2: Model & Year */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ fontSize: 10, fontWeight: 500, minWidth: 48, color: 'var(--text-main)' }}>Model</label>
                <select
                  className="erp-select"
                  value={data.vehicle_model || '--N/A--'}
                  onChange={e => update({ vehicle_model: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 22, fontSize: 10, flex: 1, borderRadius: 2 }}
                >
                  {currentModelOptions.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ fontSize: 10, fontWeight: 500, minWidth: 35, color: 'var(--text-main)' }}>Year</label>
                <select
                  className="erp-select"
                  value={data.vehicle_year || 'Select Year'}
                  onChange={e => update({ vehicle_year: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 22, fontSize: 10, flex: 1, borderRadius: 2 }}
                >
                  {YEAR_OPTIONS.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              {/* Row 3: Lic. Plate & State */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ fontSize: 10, fontWeight: 500, minWidth: 48, color: 'var(--text-main)' }}>Lic. Plate</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="e.g. B 1234 ABC"
                  value={data.vehicle_lic_plate || ''}
                  onChange={e => update({ vehicle_lic_plate: e.target.value.toUpperCase() })}
                  disabled={readOnly}
                  style={{ height: 22, fontSize: 10, flex: 1, borderRadius: 2, textTransform: 'uppercase' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ fontSize: 10, fontWeight: 500, minWidth: 35, color: 'var(--text-main)' }}>State</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="e.g. DKI Jakarta"
                  value={data.vehicle_state || ''}
                  onChange={e => update({ vehicle_state: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 22, fontSize: 10, flex: 1, borderRadius: 2 }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* KOLOM 3: GUEST PREFERENCES (FULL HEIGHT SPAN)                  */}
        {/* ============================================================== */}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, height: '100%' }}>
          {/* BOX 6: GUEST PREFERENCES */}
          <div
            className="erp-card"
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              padding: 0,
              overflow: 'hidden',
              borderRadius: 3,
              border: '1px solid var(--border)'
            }}
          >
            <div
              style={{
                padding: '3px 8px',
                background: 'var(--surface-hover)',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexShrink: 0
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-main)' }}>
                Guest Preferences
              </span>
              <button
                type="button"
                onClick={() => setIsPrefModalOpen(true)}
                title="Kelola Preferensi Tamu (Preferences)"
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '1px 4px',
                  display: 'flex',
                  alignItems: 'center',
                  color: 'var(--brand)',
                  borderRadius: 2
                }}
              >
                <UserCog size={13} />
              </button>
            </div>

            <div
              style={{
                padding: '8px 10px',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
                gap: 8,
                overflowY: 'auto'
              }}
            >
              {/* GROUP 1: ROOM PREFERENCES */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    borderBottom: '1px solid var(--border)',
                    paddingBottom: 2,
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: 'var(--text-main)'
                  }}
                >
                  <BedDouble size={12} color="var(--brand)" /> Room
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, padding: '1px 0' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Room Floor</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                    {floorNumber ? `Lantai ${floorNumber}` : (data.pref_room_floor || '-')}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, padding: '1px 0' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Room Type</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)', textAlign: 'right' }}>
                    {roomTypeName || data.pref_room_type || '-'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, padding: '1px 0' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Room No</span>
                  <span style={{ fontWeight: 700, color: 'var(--brand)' }}>
                    {roomNumber ? `Kamar ${roomNumber}` : (data.pref_room_no || '-')}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, padding: '1px 0' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Smoking</span>
                  <select
                    className="erp-select"
                    value={data.pref_smoking || '-'}
                    onChange={e => update({ pref_smoking: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 21, fontSize: 10, width: 110, padding: '0 4px', borderRadius: 2 }}
                  >
                    <option value="-">-</option>
                    <option value="Non-Smoking">Non-Smoking</option>
                    <option value="Smoking Room">Smoking Room</option>
                    <option value="No Preference">No Preference</option>
                  </select>
                </div>
              </div>

              {/* GROUP 2: ROOM AMENITIES */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    borderBottom: '1px solid var(--border)',
                    paddingBottom: 2,
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: 'var(--text-main)'
                  }}
                >
                  Room Amenities
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, padding: '1px 0' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Bed Sheet</span>
                  <select
                    className="erp-select"
                    value={data.pref_bed_sheet || '-'}
                    onChange={e => update({ pref_bed_sheet: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 21, fontSize: 10, width: 110, padding: '0 4px', borderRadius: 2 }}
                  >
                    <option value="-">-</option>
                    <option value="Cotton Deluxe">Cotton Deluxe</option>
                    <option value="Linen Soft">Linen Soft</option>
                    <option value="Satin Smooth">Satin Smooth</option>
                    <option value="Hypoallergenic">Hypoallergenic</option>
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, padding: '1px 0' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Mattress</span>
                  <select
                    className="erp-select"
                    value={data.pref_mattress || '-'}
                    onChange={e => update({ pref_mattress: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 21, fontSize: 10, width: 110, padding: '0 4px', borderRadius: 2 }}
                  >
                    <option value="-">-</option>
                    <option value="Medium Firm">Medium Firm</option>
                    <option value="Soft Plush">Soft Plush</option>
                    <option value="Firm Orthopedic">Firm Orthopedic</option>
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, padding: '1px 0' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Quilt</span>
                  <select
                    className="erp-select"
                    value={data.pref_quilt || '-'}
                    onChange={e => update({ pref_quilt: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 21, fontSize: 10, width: 110, padding: '0 4px', borderRadius: 2 }}
                  >
                    <option value="-">-</option>
                    <option value="Duvet Warm">Duvet Warm</option>
                    <option value="Light Blanket">Light Blanket</option>
                    <option value="Feather Quilt">Feather Quilt</option>
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, padding: '1px 0' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Pillow</span>
                  <select
                    className="erp-select"
                    value={data.pref_pillow || '-'}
                    onChange={e => update({ pref_pillow: e.target.value })}
                    disabled={readOnly}
                    style={{ height: 21, fontSize: 10, width: 110, padding: '0 4px', borderRadius: 2 }}
                  >
                    <option value="-">-</option>
                    <option value="Goose Feather">Goose Feather</option>
                    <option value="Memory Foam">Memory Foam</option>
                    <option value="Contour Ortho">Contour Ortho</option>
                    <option value="Dacron Soft">Dacron Soft</option>
                  </select>
                </div>
              </div>

              {/* Special Preference Notes */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
                <span style={{ fontSize: 9.5, fontWeight: 600, color: 'var(--text-sub)' }}>Special Preference:</span>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="e.g. Quiet room away from elevator, extra towels"
                  value={data.pref_special_notes || ''}
                  onChange={e => update({ pref_special_notes: e.target.value })}
                  disabled={readOnly}
                  style={{ height: 21, fontSize: 10, borderRadius: 2 }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* MODAL 1: VISA / POLICE RECORD FORM C PREVIEW & PRINT          */}
      {/* ============================================================== */}
      {isVisaPrintOpen && (
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            zIndex: 11000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
          onClick={() => setIsVisaPrintOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: 680,
              maxWidth: '95vw',
              maxHeight: '90vh',
              background: '#ffffff',
              color: '#0f172a',
              borderRadius: 4,
              boxShadow: '0 20px 45px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div
              style={{
                padding: '10px 16px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: '#f8fafc'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={16} color="#2563eb" />
                <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                  Formulir C Kepolisian (Police Record Form C / Visa Information)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsVisaPrintOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}
              >
                <X size={16} color="#64748b" />
              </button>
            </div>

            {/* Document Body (Printable Form C) */}
            <div
              id="printable-visa-form-c"
              data-paper
              data-keep-color
              style={{
                padding: '24px 32px',
                overflowY: 'auto',
                fontSize: 12,
                color: '#1e293b',
                lineHeight: 1.5,
                background: '#ffffff'
              }}
            >
              <div style={{ textAlign: 'center', borderBottom: '2px solid #0f172a', paddingBottom: 10, marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  FORM C / POLICE REGISTRATION RECORD
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 11, color: '#475569' }}>
                  (Under Foreigners Registration Act &amp; Hospitality Regulation)
                </p>
                <div style={{ fontSize: 11, fontWeight: 600, marginTop: 4, color: '#0f172a' }}>
                  HOTEL RECEPTION &amp; FRONT OFFICE MANAGEMENT
                </div>
              </div>

              {/* Data Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5, marginBottom: 16 }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '4px 6px', fontWeight: 600, width: '28%', color: '#475569' }}>Nama Tamu / Guest Name:</td>
                    <td style={{ padding: '4px 6px', fontWeight: 700, color: '#0f172a' }}>{guestName || 'GUEST NAME'}</td>
                    <td style={{ padding: '4px 6px', fontWeight: 600, width: '22%', color: '#475569' }}>Kamar / Room No:</td>
                    <td style={{ padding: '4px 6px', fontWeight: 700, color: '#0f172a' }}>{roomNumber || '-'} ({roomTypeName || 'Deluxe'})</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>No. Identitas / Passport:</td>
                    <td style={{ padding: '4px 6px' }}>{guestIdNumber || '-'} ({guestIdType || 'PASSPORT'})</td>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Kebangsaan / Nationality:</td>
                    <td style={{ padding: '4px 6px' }}>{guestNationality || 'WNA / International'}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Nomor Serial / Serial No:</td>
                    <td style={{ padding: '4px 6px' }}>{data.visa_serial_no || '-'}</td>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Nomor Visa / Visa No:</td>
                    <td style={{ padding: '4px 6px' }}>{data.visa_no || '-'}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Tanggal Visa / Visa Date:</td>
                    <td style={{ padding: '4px 6px' }}>{data.visa_date || '-'}</td>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Tempat Terbit / Issue Place:</td>
                    <td style={{ padding: '4px 6px' }}>{data.visa_issue_place || '-'}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Tiba Dari / Arrived From:</td>
                    <td style={{ padding: '4px 6px' }}>{data.arrived_from || '-'}</td>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Transport Kedatangan:</td>
                    <td style={{ padding: '4px 6px' }}>{data.arrival_transportation || data.arrival_name || '-'}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Tgl Tiba di Negara / Arr. Date:</td>
                    <td style={{ padding: '4px 6px' }}>{data.date_of_arrival_in_country || '-'} {data.time_of_arrival_in_country || ''}</td>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Tujuan / Purpose of Visit:</td>
                    <td style={{ padding: '4px 6px' }}>{data.purpose_of_visit || 'Holiday / Leisure'}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Tujuan Berikutnya / Going To:</td>
                    <td style={{ padding: '4px 6px' }}>{data.going_to || '-'}</td>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Rencana Durasi / Duration:</td>
                    <td style={{ padding: '4px 6px' }}>{data.proposed_duration || 0} Hari / Days</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Check-In Hotel:</td>
                    <td style={{ padding: '4px 6px' }}>{checkInDate} pk {checkInTime || '14:00'}</td>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Check-Out Hotel:</td>
                    <td style={{ padding: '4px 6px' }}>{checkOutDate} pk {checkOutTime || '12:00'}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '4px 6px', fontWeight: 600, color: '#475569' }}>Alamat Tamu / Address:</td>
                    <td colSpan={3} style={{ padding: '4px 6px' }}>{guestAddress || '-'} • Telp: {guestPhone || '-'}</td>
                  </tr>
                </tbody>
              </table>

              {/* Signature block */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, paddingTop: 16 }}>
                <div style={{ textAlign: 'center', width: 200 }}>
                  <div style={{ fontSize: 11, color: '#475569' }}>Tanda Tangan Tamu / Guest Signature</div>
                  <div style={{ height: 50 }}></div>
                  <div style={{ borderTop: '1px solid #94a3b8', fontWeight: 700, fontSize: 11.5, color: '#0f172a' }}>
                    ( {guestName || 'Tamu Terdaftar'} )
                  </div>
                </div>

                <div style={{ textAlign: 'center', width: 200 }}>
                  <div style={{ fontSize: 11, color: '#475569' }}>Petugas Front Desk / Desk Clerk</div>
                  <div style={{ height: 50 }}></div>
                  <div style={{ borderTop: '1px solid #94a3b8', fontWeight: 700, fontSize: 11.5, color: '#0f172a' }}>
                    ( Front Desk Staff )
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Modal Actions */}
            <div
              style={{
                padding: '10px 16px',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                background: '#f8fafc'
              }}
            >
              <button
                type="button"
                className="erp-btn"
                onClick={() => setIsVisaPrintOpen(false)}
                style={{ height: 28, fontSize: 11, padding: '0 12px' }}
              >
                Tutup
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  window.print();
                }}
                style={{ height: 28, fontSize: 11, padding: '0 14px', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Printer size={13} /> Cetak Formulir C (Print)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: DNR CONFIGURATION (FDC CONFIGURATION)                */}
      {/* ============================================================== */}
      {isDnrConfigOpen && (
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(4px)',
            zIndex: 11000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
          onClick={() => setIsDnrConfigOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: 450,
              maxWidth: '95vw',
              background: 'var(--surface)',
              borderRadius: 4,
              boxShadow: '0 20px 45px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div
              style={{
                padding: '10px 16px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface-hover)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={16} color="#ef4444" />
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                  Konfigurasi DNR (Do Not Rent)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsDnrConfigOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}
              >
                <X size={16} color="var(--text-sub)" />
              </button>
            </div>

            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                DNR (Do Not Rent) memuat daftar alasan mengapa tamu tidak diizinkan menginap di kemudian hari.
                Centang alasan untuk mengaktifkan status DNR pada tamu ini.
              </div>

              {/* Tambah Alasan Baru */}
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Ketik alasan DNR baru..."
                  value={newDnrInput}
                  onChange={e => setNewDnrInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleAddDnrReason();
                  }}
                  style={{ height: 28, fontSize: 11.5, flex: 1 }}
                />
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleAddDnrReason}
                  style={{ height: 28, fontSize: 11, padding: '0 12px' }}
                >
                  <Plus size={13} style={{ marginRight: 4 }} /> Tambah
                </button>
              </div>

              {/* List Alasan DNR */}
              <div style={{ border: '1px solid var(--border)', borderRadius: 3, maxHeight: 180, overflowY: 'auto' }}>
                {dnrReasonList.map(reason => {
                  const isChecked = (data.dnr_reasons || []).includes(reason);
                  return (
                    <div
                      key={reason}
                      style={{
                        padding: '6px 10px',
                        borderBottom: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 11.5,
                        cursor: 'pointer',
                        background: isChecked ? 'rgba(239, 68, 68, 0.08)' : 'transparent'
                      }}
                      onClick={() => toggleDnrReason(reason)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {isChecked ? (
                          <CheckSquare size={14} color="#ef4444" />
                        ) : (
                          <Square size={14} color="var(--text-sub)" />
                        )}
                        <span style={{ fontWeight: isChecked ? 600 : 400, color: isChecked ? '#ef4444' : 'var(--text-main)' }}>
                          {reason}
                        </span>
                      </div>
                      {isChecked && (
                        <span className="chip chip-danger" style={{ fontSize: 9, padding: '1px 5px' }}>
                          AKTIF
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                padding: '10px 16px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                background: 'var(--surface-hover)'
              }}
            >
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => setIsDnrConfigOpen(false)}
                style={{ height: 28, fontSize: 11, padding: '0 14px' }}
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: GUEST PREFERENCES CUSTOMIZER                          */}
      {/* ============================================================== */}
      {isPrefModalOpen && (
        <div
          className="erp-modal-overlay"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(4px)',
            zIndex: 11000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
          onClick={() => setIsPrefModalOpen(false)}
        >
          <div
            className="erp-modal"
            style={{
              width: 480,
              maxWidth: '95vw',
              background: 'var(--surface)',
              borderRadius: 4,
              boxShadow: '0 20px 45px rgba(0,0,0,0.4)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div
              style={{
                padding: '10px 16px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--surface-hover)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserCog size={16} color="var(--brand)" />
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
                  Pengaturan Preferensi Tamu ({guestName || 'Tamu'})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsPrefModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}
              >
                <X size={16} color="var(--text-sub)" />
              </button>
            </div>

            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                Pengaturan preferensi ini akan tersimpan pada profil tamu untuk memberikan layanan personal pada kunjungan berikutnya.
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="erp-field" style={{ gap: 4 }}>
                  <label className="erp-label" style={{ fontSize: 11 }}>Smoking Preference</label>
                  <select
                    className="erp-select"
                    value={data.pref_smoking || 'Non-Smoking'}
                    onChange={e => update({ pref_smoking: e.target.value })}
                    style={{ height: 28, fontSize: 11.5 }}
                  >
                    <option value="Non-Smoking">Non-Smoking</option>
                    <option value="Smoking Room">Smoking Room</option>
                    <option value="No Preference">No Preference</option>
                  </select>
                </div>

                <div className="erp-field" style={{ gap: 4 }}>
                  <label className="erp-label" style={{ fontSize: 11 }}>Bed Sheet</label>
                  <select
                    className="erp-select"
                    value={data.pref_bed_sheet || 'Cotton Deluxe'}
                    onChange={e => update({ pref_bed_sheet: e.target.value })}
                    style={{ height: 28, fontSize: 11.5 }}
                  >
                    <option value="Cotton Deluxe">Cotton Deluxe</option>
                    <option value="Linen Soft">Linen Soft</option>
                    <option value="Satin Smooth">Satin Smooth</option>
                    <option value="Hypoallergenic">Hypoallergenic</option>
                  </select>
                </div>

                <div className="erp-field" style={{ gap: 4 }}>
                  <label className="erp-label" style={{ fontSize: 11 }}>Mattress</label>
                  <select
                    className="erp-select"
                    value={data.pref_mattress || 'Medium Firm'}
                    onChange={e => update({ pref_mattress: e.target.value })}
                    style={{ height: 28, fontSize: 11.5 }}
                  >
                    <option value="Medium Firm">Medium Firm</option>
                    <option value="Soft Plush">Soft Plush</option>
                    <option value="Firm Orthopedic">Firm Orthopedic</option>
                  </select>
                </div>

                <div className="erp-field" style={{ gap: 4 }}>
                  <label className="erp-label" style={{ fontSize: 11 }}>Pillow</label>
                  <select
                    className="erp-select"
                    value={data.pref_pillow || 'Goose Feather'}
                    onChange={e => update({ pref_pillow: e.target.value })}
                    style={{ height: 28, fontSize: 11.5 }}
                  >
                    <option value="Goose Feather">Goose Feather</option>
                    <option value="Memory Foam">Memory Foam</option>
                    <option value="Contour Ortho">Contour Ortho</option>
                    <option value="Dacron Soft">Dacron Soft</option>
                  </select>
                </div>
              </div>

              <div className="erp-field" style={{ gap: 4 }}>
                <label className="erp-label" style={{ fontSize: 11 }}>Catatan Preferensi Khusus</label>
                <textarea
                  className="erp-textarea"
                  rows={2}
                  placeholder="Contoh: Kamar tenang jauh dari lift, lantai tinggi, handuk ekstra..."
                  value={data.pref_special_notes || ''}
                  onChange={e => update({ pref_special_notes: e.target.value })}
                  style={{ fontSize: 11.5, padding: 6 }}
                />
              </div>
            </div>

            <div
              style={{
                padding: '10px 16px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'flex-end',
                background: 'var(--surface-hover)'
              }}
            >
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => setIsPrefModalOpen(false)}
                style={{ height: 28, fontSize: 11, padding: '0 14px' }}
              >
                Simpan Preferensi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
